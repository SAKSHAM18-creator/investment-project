import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import type { PricePoint, RecommendedAllocation, RiskMetrics } from '../types.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  riskTolerance: text('risk_tolerance').notNull().default('Moderate'),
  investmentExperience: text('investment_experience').notNull().default('Beginner'),
  investmentGoals: text('investment_goals')
    .notNull()
    .default('Long-term diversified wealth building'),
  investmentHorizon: integer('investment_horizon').notNull().default(5),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const investments = pgTable('investments', {
  id: text('id').primaryKey(),
  symbol: text('symbol').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  sector: text('sector').notNull(),
  expectedHorizon: text('expected_horizon').notNull(),
  currentPrice: doublePrecision('current_price').notNull(),
  previousClose: doublePrecision('previous_close').notNull(),
  dayChangePct: doublePrecision('day_change_pct').notNull(),
  expenseRatio: doublePrecision('expense_ratio'),
  dividendYield: doublePrecision('dividend_yield'),
  description: text('description').notNull(),
  historicalPrices: jsonb('historical_prices').$type<PricePoint[]>().notNull(),
  riskMetrics: jsonb('risk_metrics').$type<RiskMetrics>().notNull(),
  dataSource: text('data_source').notNull().default('Simulated Reference Dataset'),
  lastUpdated: timestamp('last_updated').defaultNow().notNull(),
});

export const portfolioHoldings = pgTable(
  'portfolio_holdings',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    investmentId: text('investment_id')
      .references(() => investments.id, { onDelete: 'cascade' })
      .notNull(),
    symbol: text('symbol').notNull(),
    quantity: doublePrecision('quantity').notNull(),
    purchasePrice: doublePrecision('purchase_price').notNull(),
    purchaseDate: timestamp('purchase_date').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('portfolio_user_inv_idx').on(table.userId, table.investmentId)],
);

export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  investmentId: text('investment_id')
    .references(() => investments.id, { onDelete: 'cascade' })
    .notNull(),
  asset: text('asset').notNull(),
  symbol: text('symbol').notNull(),
  transactionType: text('transaction_type').notNull(),
  quantity: doublePrecision('quantity').notNull(),
  price: doublePrecision('price').notNull(),
  totalAmount: doublePrecision('total_amount').notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

export const analysisHistory = pgTable('analysis_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  investmentAmount: doublePrecision('investment_amount').notNull(),
  riskTolerance: text('risk_tolerance').notNull(),
  investmentHorizon: integer('investment_horizon').notNull(),
  expectedPortfolioCagr: doublePrecision('expected_portfolio_cagr').notNull(),
  expectedPortfolioVolatility: doublePrecision('expected_portfolio_volatility').notNull(),
  expectedPortfolioSharpe: doublePrecision('expected_portfolio_sharpe').notNull(),
  projectedRiskScore: integer('projected_risk_score').notNull(),
  diversificationNote: text('diversification_note').notNull(),
  aiSummary: text('ai_summary'),
  aiError: text('ai_error'),
  allocations: jsonb('allocations').$type<RecommendedAllocation[]>().notNull(),
  disclaimer: text('disclaimer').notNull(),
  analysisDate: timestamp('analysis_date').defaultNow().notNull(),
});

export const financialGoals = pgTable('financial_goals', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  goalName: text('goal_name').notNull(),
  targetAmount: doublePrecision('target_amount').notNull(),
  investmentDurationYears: integer('investment_duration_years').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  holdings: many(portfolioHoldings),
  transactions: many(transactions),
  analyses: many(analysisHistory),
  goals: many(financialGoals),
}));

export const portfolioHoldingsRelations = relations(portfolioHoldings, ({ one }) => ({
  user: one(users, {
    fields: [portfolioHoldings.userId],
    references: [users.id],
  }),
  investment: one(investments, {
    fields: [portfolioHoldings.investmentId],
    references: [investments.id],
  }),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, {
    fields: [transactions.userId],
    references: [users.id],
  }),
  investment: one(investments, {
    fields: [transactions.investmentId],
    references: [investments.id],
  }),
}));

export const analysisHistoryRelations = relations(analysisHistory, ({ one }) => ({
  user: one(users, {
    fields: [analysisHistory.userId],
    references: [users.id],
  }),
}));

export const financialGoalsRelations = relations(financialGoals, ({ one }) => ({
  user: one(users, {
    fields: [financialGoals.userId],
    references: [users.id],
  }),
}));
