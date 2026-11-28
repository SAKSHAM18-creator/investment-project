import { and, desc, eq } from 'drizzle-orm';
import { db as pgDb } from '../src/db/index.ts';
import {
  analysisHistory,
  financialGoals,
  investments,
  portfolioHoldings,
  transactions,
  users,
} from '../src/db/schema.ts';
import type {
  AssetCategory,
  FinancialGoal,
  InvestmentAsset,
  InvestmentExperience,
  RecommendationAnalysis,
  RiskTolerance,
  TransactionRecord,
  UserProfile,
} from '../src/types.ts';
import { buildSeedInvestments } from './services/marketData.js';
import { SANDBOX_UID } from './utils/security.js';

export interface StoredPortfolioItem {
  id: string;
  userId: number;
  investmentId: string;
  symbol: string;
  quantity: number;
  purchasePrice: number;
  purchaseDate: string;
}

let investmentsSeededPromise: Promise<void> | null = null;

function toUserProfile(row: typeof users.$inferSelect): UserProfile {
  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    riskTolerance: (row.riskTolerance as RiskTolerance) || 'Moderate',
    investmentExperience: (row.investmentExperience as InvestmentExperience) || 'Beginner',
    investmentGoals: row.investmentGoals,
    investmentHorizon: row.investmentHorizon,
    createdAt: row.createdAt.toISOString(),
  };
}

function toInvestmentAsset(row: typeof investments.$inferSelect): InvestmentAsset {
  return {
    id: row.id,
    symbol: row.symbol,
    name: row.name,
    category: row.category as AssetCategory,
    sector: row.sector,
    expectedHorizon: row.expectedHorizon,
    currentPrice: row.currentPrice,
    previousClose: row.previousClose,
    dayChangePct: row.dayChangePct,
    expenseRatio: row.expenseRatio ?? undefined,
    dividendYield: row.dividendYield ?? undefined,
    description: row.description,
    historicalPrices: row.historicalPrices,
    riskMetrics: row.riskMetrics,
    dataSource:
      row.dataSource === 'Yahoo Finance Live'
        ? 'Yahoo Finance Live'
        : 'Simulated Reference Dataset',
    lastUpdated: row.lastUpdated.toISOString(),
  };
}

export async function ensureInvestmentsSeeded(): Promise<void> {
  if (!investmentsSeededPromise) {
    investmentsSeededPromise = (async () => {
      try {
        const existing = await pgDb.select({ id: investments.id }).from(investments).limit(1);
        if (existing.length === 0) {
          const seeds = buildSeedInvestments();
          await pgDb
            .insert(investments)
            .values(
              seeds.map((s) => ({
                id: s.id,
                symbol: s.symbol,
                name: s.name,
                category: s.category,
                sector: s.sector,
                expectedHorizon: s.expectedHorizon,
                currentPrice: s.currentPrice,
                previousClose: s.previousClose,
                dayChangePct: s.dayChangePct,
                expenseRatio: s.expenseRatio ?? null,
                dividendYield: s.dividendYield ?? null,
                description: s.description,
                historicalPrices: s.historicalPrices,
                riskMetrics: s.riskMetrics,
                dataSource: s.dataSource,
                lastUpdated: new Date(s.lastUpdated),
              })),
            )
            .onConflictDoNothing();
        }
      } catch (err) {
        investmentsSeededPromise = null;
        console.error('Failed to seed investments catalog:', err);
        throw new Error('Unable to initialize investment catalog.', { cause: err });
      }
    })();
  }
  return investmentsSeededPromise;
}

export const db = {
  async getOrCreateUserByUid(input: {
    uid: string;
    email: string;
    name: string;
  }): Promise<{ dbId: number; profile: UserProfile }> {
    try {
      await ensureInvestmentsSeeded();
      const [existing] = await pgDb.select().from(users).where(eq(users.uid, input.uid)).limit(1);
      if (existing) {
        return { dbId: existing.id, profile: toUserProfile(existing) };
      }

      const [upserted] = await pgDb
        .insert(users)
        .values({
          uid: input.uid,
          name: input.name,
          email: input.email,
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: { email: input.email },
        })
        .returning();

      return { dbId: upserted.id, profile: toUserProfile(upserted) };
    } catch (err) {
      console.error('Database error in getOrCreateUserByUid:', err);
      throw new Error('Unable to load or create investor profile.', { cause: err });
    }
  },

  async getOrCreateDemoSandboxUser(): Promise<{ dbId: number; profile: UserProfile }> {
    try {
      await ensureInvestmentsSeeded();
      const [existing] = await pgDb
        .select()
        .from(users)
        .where(eq(users.uid, SANDBOX_UID))
        .limit(1);

      if (existing) {
        return { dbId: existing.id, profile: toUserProfile(existing) };
      }

      const [created] = await pgDb
        .insert(users)
        .values({
          uid: SANDBOX_UID,
          name: 'Aarav Mehta (Paper Sandbox)',
          email: 'sandbox@wealthwise-paper.local',
          riskTolerance: 'Moderate',
          investmentExperience: 'Intermediate',
          investmentGoals: 'Long-term balanced wealth compounding and retirement planning',
          investmentHorizon: 10,
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: { email: 'sandbox@wealthwise-paper.local' },
        })
        .returning();

      const existingHoldings = await pgDb
        .select({ id: portfolioHoldings.id })
        .from(portfolioHoldings)
        .where(eq(portfolioHoldings.userId, created.id))
        .limit(1);

      if (existingHoldings.length === 0) {
        const starterPositions = [
          { symbol: 'VTI', qty: 24, priceFactor: 0.89 },
          { symbol: 'VFIAX', qty: 14, priceFactor: 0.91 },
          { symbol: 'MSFT', qty: 11, priceFactor: 0.86 },
          { symbol: 'BND', qty: 55, priceFactor: 0.97 },
          { symbol: 'NVDA', qty: 28, priceFactor: 0.78 },
        ];

        for (const pos of starterPositions) {
          const asset = await this.findInvestmentBySymbol(pos.symbol);
          if (asset) {
            const buyPrice = Number((asset.currentPrice * pos.priceFactor).toFixed(2));
            await this.addPortfolioItem({
              userId: created.id,
              investmentId: asset.id,
              symbol: asset.symbol,
              assetName: asset.name,
              quantity: pos.qty,
              purchasePrice: buyPrice,
            });
          }
        }

        await this.createGoal({
          userId: created.id,
          goalName: 'Financial Independence Reserve',
          targetAmount: 100000,
          investmentDurationYears: 10,
        });
        await this.createGoal({
          userId: created.id,
          goalName: 'Home Downpayment Portfolio',
          targetAmount: 45000,
          investmentDurationYears: 4,
        });
      }

      return { dbId: created.id, profile: toUserProfile(created) };
    } catch (err) {
      console.error('Database error in getOrCreateDemoSandboxUser:', err);
      throw new Error('Unable to provision paper sandbox workspace.', { cause: err });
    }
  },

  async updateUserProfile(
    userId: number,
    updates: Partial<{
      name: string;
      riskTolerance: RiskTolerance;
      investmentExperience: InvestmentExperience;
      investmentGoals: string;
      investmentHorizon: number;
    }>,
  ): Promise<UserProfile | null> {
    try {
      const [updated] = await pgDb
        .update(users)
        .set({
          ...(updates.name !== undefined ? { name: updates.name } : {}),
          ...(updates.riskTolerance !== undefined ? { riskTolerance: updates.riskTolerance } : {}),
          ...(updates.investmentExperience !== undefined
            ? { investmentExperience: updates.investmentExperience }
            : {}),
          ...(updates.investmentGoals !== undefined
            ? { investmentGoals: updates.investmentGoals }
            : {}),
          ...(updates.investmentHorizon !== undefined
            ? { investmentHorizon: updates.investmentHorizon }
            : {}),
        })
        .where(eq(users.id, userId))
        .returning();

      return updated ? toUserProfile(updated) : null;
    } catch (err) {
      console.error('Database error in updateUserProfile:', err);
      throw new Error('Unable to update investor profile.', { cause: err });
    }
  },

  async getAllInvestments(): Promise<InvestmentAsset[]> {
    try {
      await ensureInvestmentsSeeded();
      const rows = await pgDb.select().from(investments);
      return rows.map(toInvestmentAsset);
    } catch (err) {
      console.error('Database error in getAllInvestments:', err);
      throw new Error('Unable to load investment catalog.', { cause: err });
    }
  },

  async findInvestmentBySymbol(symbol: string): Promise<InvestmentAsset | undefined> {
    try {
      await ensureInvestmentsSeeded();
      const upper = symbol.trim().toUpperCase();
      const [row] = await pgDb
        .select()
        .from(investments)
        .where(eq(investments.symbol, upper))
        .limit(1);
      return row ? toInvestmentAsset(row) : undefined;
    } catch (err) {
      console.error('Database error in findInvestmentBySymbol:', err);
      throw new Error('Unable to look up investment asset.', { cause: err });
    }
  },

  async updateInvestment(updated: InvestmentAsset): Promise<void> {
    try {
      await pgDb
        .update(investments)
        .set({
          currentPrice: updated.currentPrice,
          previousClose: updated.previousClose,
          dayChangePct: updated.dayChangePct,
          historicalPrices: updated.historicalPrices,
          riskMetrics: updated.riskMetrics,
          dataSource: updated.dataSource,
          lastUpdated: new Date(updated.lastUpdated),
        })
        .where(eq(investments.id, updated.id));
    } catch (err) {
      console.error('Database error in updateInvestment:', err);
      throw new Error('Unable to update market quote.', { cause: err });
    }
  },

  async getUserPortfolioItems(userId: number): Promise<StoredPortfolioItem[]> {
    try {
      const rows = await pgDb
        .select()
        .from(portfolioHoldings)
        .where(eq(portfolioHoldings.userId, userId));
      return rows.map((r) => ({
        id: String(r.id),
        userId: r.userId,
        investmentId: r.investmentId,
        symbol: r.symbol,
        quantity: r.quantity,
        purchasePrice: r.purchasePrice,
        purchaseDate: r.purchaseDate.toISOString(),
      }));
    } catch (err) {
      console.error('Database error in getUserPortfolioItems:', err);
      throw new Error('Unable to load portfolio holdings.', { cause: err });
    }
  },

  async addPortfolioItem(input: {
    userId: number;
    investmentId: string;
    symbol: string;
    assetName: string;
    quantity: number;
    purchasePrice: number;
  }): Promise<StoredPortfolioItem> {
    try {
      return await pgDb.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(portfolioHoldings)
          .where(
            and(
              eq(portfolioHoldings.userId, input.userId),
              eq(portfolioHoldings.investmentId, input.investmentId),
            ),
          )
          .limit(1);

        let saved: typeof portfolioHoldings.$inferSelect;
        if (existing) {
          const totalOldCost = existing.quantity * existing.purchasePrice;
          const totalNewCost = input.quantity * input.purchasePrice;
          const combinedQty = Number((existing.quantity + input.quantity).toFixed(4));
          const avgPrice = Number(((totalOldCost + totalNewCost) / combinedQty).toFixed(2));
          const [updated] = await tx
            .update(portfolioHoldings)
            .set({ quantity: combinedQty, purchasePrice: avgPrice })
            .where(eq(portfolioHoldings.id, existing.id))
            .returning();
          saved = updated;
        } else {
          const [inserted] = await tx
            .insert(portfolioHoldings)
            .values({
              userId: input.userId,
              investmentId: input.investmentId,
              symbol: input.symbol,
              quantity: Number(input.quantity.toFixed(4)),
              purchasePrice: Number(input.purchasePrice.toFixed(2)),
            })
            .returning();
          saved = inserted;
        }

        await tx.insert(transactions).values({
          userId: input.userId,
          investmentId: input.investmentId,
          asset: input.assetName,
          symbol: input.symbol,
          transactionType: 'BUY',
          quantity: Number(input.quantity.toFixed(4)),
          price: Number(input.purchasePrice.toFixed(2)),
          totalAmount: Number((input.quantity * input.purchasePrice).toFixed(2)),
        });

        return {
          id: String(saved.id),
          userId: saved.userId,
          investmentId: saved.investmentId,
          symbol: saved.symbol,
          quantity: saved.quantity,
          purchasePrice: saved.purchasePrice,
          purchaseDate: saved.purchaseDate.toISOString(),
        };
      });
    } catch (err) {
      console.error('Database error in addPortfolioItem:', err);
      throw new Error('Unable to record simulated purchase.', { cause: err });
    }
  },

  async removePortfolioItem(userId: number, portfolioItemId: string): Promise<boolean> {
    const numericId = Number(portfolioItemId);
    if (!Number.isInteger(numericId) || numericId <= 0) return false;

    try {
      return await pgDb.transaction(async (tx) => {
        const [removed] = await tx
          .delete(portfolioHoldings)
          .where(and(eq(portfolioHoldings.id, numericId), eq(portfolioHoldings.userId, userId)))
          .returning();

        if (!removed) return false;

        const [asset] = await tx
          .select()
          .from(investments)
          .where(eq(investments.id, removed.investmentId))
          .limit(1);

        const sellPrice = asset ? asset.currentPrice : removed.purchasePrice;
        await tx.insert(transactions).values({
          userId,
          investmentId: removed.investmentId,
          asset: asset?.name || removed.symbol,
          symbol: removed.symbol,
          transactionType: 'SELL',
          quantity: removed.quantity,
          price: sellPrice,
          totalAmount: Number((removed.quantity * sellPrice).toFixed(2)),
        });

        return true;
      });
    } catch (err) {
      console.error('Database error in removePortfolioItem:', err);
      throw new Error('Unable to close simulated position.', { cause: err });
    }
  },

  async getUserTransactions(userId: number): Promise<TransactionRecord[]> {
    try {
      const rows = await pgDb
        .select()
        .from(transactions)
        .where(eq(transactions.userId, userId))
        .orderBy(desc(transactions.timestamp))
        .limit(25);

      return rows.map((r) => ({
        id: String(r.id),
        userId: String(r.userId),
        asset: r.asset,
        symbol: r.symbol,
        transactionType: r.transactionType === 'SELL' ? 'SELL' : 'BUY',
        quantity: r.quantity,
        price: r.price,
        totalAmount: r.totalAmount,
        timestamp: r.timestamp.toISOString(),
      }));
    } catch (err) {
      console.error('Database error in getUserTransactions:', err);
      throw new Error('Unable to load transaction history.', { cause: err });
    }
  },

  async saveAnalysis(userId: number, analysis: RecommendationAnalysis): Promise<RecommendationAnalysis> {
    try {
      const [inserted] = await pgDb
        .insert(analysisHistory)
        .values({
          userId,
          investmentAmount: analysis.investmentAmount,
          riskTolerance: analysis.riskTolerance,
          investmentHorizon: analysis.investmentHorizon,
          expectedPortfolioCagr: analysis.expectedPortfolioCagr,
          expectedPortfolioVolatility: analysis.expectedPortfolioVolatility,
          expectedPortfolioSharpe: analysis.expectedPortfolioSharpe,
          projectedRiskScore: analysis.projectedRiskScore,
          diversificationNote: analysis.diversificationNote,
          aiSummary: analysis.aiSummary,
          aiError: analysis.aiError,
          allocations: analysis.allocations,
          disclaimer: analysis.disclaimer,
        })
        .returning();

      return {
        ...analysis,
        id: String(inserted.id),
        analysisDate: inserted.analysisDate.toISOString(),
      };
    } catch (err) {
      console.error('Database error in saveAnalysis:', err);
      throw new Error('Unable to save investment analysis.', { cause: err });
    }
  },

  async getUserAnalysisHistory(userId: number): Promise<RecommendationAnalysis[]> {
    try {
      const rows = await pgDb
        .select()
        .from(analysisHistory)
        .where(eq(analysisHistory.userId, userId))
        .orderBy(desc(analysisHistory.analysisDate))
        .limit(15);

      return rows.map((r) => ({
        id: String(r.id),
        investmentAmount: r.investmentAmount,
        riskTolerance: (r.riskTolerance as RiskTolerance) || 'Moderate',
        investmentHorizon: r.investmentHorizon,
        expectedPortfolioCagr: r.expectedPortfolioCagr,
        expectedPortfolioVolatility: r.expectedPortfolioVolatility,
        expectedPortfolioSharpe: r.expectedPortfolioSharpe,
        projectedRiskScore: r.projectedRiskScore,
        diversificationNote: r.diversificationNote,
        aiSummary: r.aiSummary,
        aiError: r.aiError,
        allocations: r.allocations,
        disclaimer: r.disclaimer,
        analysisDate: r.analysisDate.toISOString(),
      }));
    } catch (err) {
      console.error('Database error in getUserAnalysisHistory:', err);
      throw new Error('Unable to load analysis history.', { cause: err });
    }
  },

  async getUserGoals(userId: number): Promise<FinancialGoal[]> {
    try {
      const rows = await pgDb
        .select()
        .from(financialGoals)
        .where(eq(financialGoals.userId, userId))
        .orderBy(desc(financialGoals.createdAt));

      return rows.map((r) => ({
        id: String(r.id),
        userId: String(r.userId),
        goalName: r.goalName,
        targetAmount: r.targetAmount,
        investmentDurationYears: r.investmentDurationYears,
        createdAt: r.createdAt.toISOString(),
      }));
    } catch (err) {
      console.error('Database error in getUserGoals:', err);
      throw new Error('Unable to load financial goals.', { cause: err });
    }
  },

  async createGoal(input: {
    userId: number;
    goalName: string;
    targetAmount: number;
    investmentDurationYears: number;
  }): Promise<FinancialGoal> {
    try {
      const [inserted] = await pgDb
        .insert(financialGoals)
        .values({
          userId: input.userId,
          goalName: input.goalName,
          targetAmount: Number(input.targetAmount.toFixed(2)),
          investmentDurationYears: input.investmentDurationYears,
        })
        .returning();

      return {
        id: String(inserted.id),
        userId: String(inserted.userId),
        goalName: inserted.goalName,
        targetAmount: inserted.targetAmount,
        investmentDurationYears: inserted.investmentDurationYears,
        createdAt: inserted.createdAt.toISOString(),
      };
    } catch (err) {
      console.error('Database error in createGoal:', err);
      throw new Error('Unable to create financial goal.', { cause: err });
    }
  },

  async deleteGoal(userId: number, goalId: string): Promise<boolean> {
    const numericId = Number(goalId);
    if (!Number.isInteger(numericId) || numericId <= 0) return false;
    try {
      const deleted = await pgDb
        .delete(financialGoals)
        .where(and(eq(financialGoals.id, numericId), eq(financialGoals.userId, userId)))
        .returning({ id: financialGoals.id });
      return deleted.length > 0;
    } catch (err) {
      console.error('Database error in deleteGoal:', err);
      throw new Error('Unable to delete financial goal.', { cause: err });
    }
  },
};
