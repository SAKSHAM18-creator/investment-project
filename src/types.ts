export type RiskTolerance = 'Conservative' | 'Moderate' | 'Aggressive';
export type InvestmentExperience = 'Beginner' | 'Intermediate' | 'Advanced';
export type AssetCategory = 'Stock' | 'Mutual Fund' | 'ETF';
export type RiskLevel = 'Low' | 'Moderate' | 'High';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  riskTolerance: RiskTolerance;
  investmentExperience: InvestmentExperience;
  investmentGoals: string;
  investmentHorizon: number; // in years
  createdAt: string;
}

export interface PricePoint {
  date: string; // YYYY-MM-DD
  price: number;
}

export interface RiskMetrics {
  cagr: number; // decimal, e.g., 0.142 for 14.2%
  annualizedReturn: number;
  monthlyMeanReturn: number;
  dailyMeanReturn: number;
  standardDeviation: number; // monthly std dev
  annualizedVolatility: number; // annualized std dev
  beta: number;
  sharpeRatio: number;
  maxDrawdown: number; // negative decimal, e.g. -0.185
  riskScore: number; // 0-100
  riskLevel: RiskLevel;
  scoreBreakdown: {
    volatilityComponent: number;
    drawdownComponent: number;
    betaComponent: number;
    formulaNote: string;
  };
}

export interface InvestmentAsset {
  id: string;
  symbol: string;
  name: string;
  category: AssetCategory;
  sector: string;
  expectedHorizon: string;
  currentPrice: number;
  previousClose: number;
  dayChangePct: number;
  expenseRatio?: number;
  dividendYield?: number;
  description: string;
  historicalPrices: PricePoint[];
  riskMetrics: RiskMetrics;
  dataSource: 'Yahoo Finance Live' | 'Simulated Reference Dataset';
  lastUpdated: string;
}

export interface PortfolioHolding {
  id: string;
  userId: string;
  investmentId: string;
  symbol: string;
  assetName: string;
  category: AssetCategory;
  sector: string;
  quantity: number;
  purchasePrice: number;
  currentPrice: number;
  investedAmount: number;
  currentValue: number;
  profitLoss: number;
  profitLossPct: number;
  weightPct: number;
  purchaseDate: string;
  riskScore: number;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  asset: string;
  symbol: string;
  transactionType: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  totalAmount: number;
  timestamp: string;
}

export interface PortfolioSummary {
  totalValue: number;
  totalInvested: number;
  overallReturnPct: number;
  totalProfitLoss: number;
  riskScore: number;
  diversificationScore: number;
  holdingsCount: number;
  holdings: PortfolioHolding[];
  allocationByCategory: { category: string; value: number; pct: number }[];
  allocationBySector: { sector: string; value: number; pct: number }[];
  portfolioRiskMetrics: RiskMetrics | null;
  equityCurve: { date: string; portfolioValue: number; benchmarkValue: number; drawdownPct: number }[];
  recentTransactions: TransactionRecord[];
}

export interface RecommendedAllocation {
  investmentId: string;
  symbol: string;
  name: string;
  category: AssetCategory;
  sector: string;
  weightPct: number;
  allocatedAmount: number;
  estimatedShares: number;
  currentPrice: number;
  cagr: number;
  annualizedVolatility: number;
  sharpeRatio: number;
  riskScore: number;
  rationale: string;
}

export interface RecommendationAnalysis {
  id: string;
  investmentAmount: number;
  riskTolerance: RiskTolerance;
  investmentHorizon: number;
  expectedPortfolioCagr: number;
  expectedPortfolioVolatility: number;
  expectedPortfolioSharpe: number;
  projectedRiskScore: number;
  diversificationNote: string;
  aiSummary: string | null;
  aiError: string | null;
  allocations: RecommendedAllocation[];
  disclaimer: string;
  analysisDate: string;
}

export interface FinancialGoal {
  id: string;
  userId: string;
  goalName: string;
  targetAmount: number;
  investmentDurationYears: number;
  createdAt: string;
}
