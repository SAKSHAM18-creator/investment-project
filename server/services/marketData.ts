import type { AssetCategory, InvestmentAsset, PricePoint } from '../../src/types.js';
import { computeAssetRiskMetrics } from './riskAnalysis.js';

interface AssetBlueprint {
  id: string;
  symbol: string;
  name: string;
  category: AssetCategory;
  sector: string;
  expectedHorizon: string;
  expenseRatio?: number;
  dividendYield?: number;
  description: string;
  basePrice: number;
  monthlyReturns: number[]; // 24 monthly returns
}

const MONTH_DATES: string[] = [
  '2024-12-01', '2025-01-01', '2025-02-01', '2025-03-01', '2025-04-01', '2025-05-01',
  '2025-06-01', '2025-07-01', '2025-08-01', '2025-09-01', '2025-10-01', '2025-11-01',
  '2025-12-01', '2026-01-01', '2026-02-01', '2026-03-01', '2026-04-01', '2026-05-01',
  '2026-06-01', '2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01',
];

function buildPriceSeries(basePrice: number, monthlyReturns: number[]): PricePoint[] {
  const series: PricePoint[] = [];
  let price = basePrice;
  series.push({ date: MONTH_DATES[0], price: Number(price.toFixed(2)) });
  for (let i = 1; i < MONTH_DATES.length; i++) {
    const r = monthlyReturns[i - 1] ?? 0.008;
    price = price * (1 + r);
    series.push({ date: MONTH_DATES[i], price: Number(price.toFixed(2)) });
  }
  return series;
}

const ASSET_BLUEPRINTS: AssetBlueprint[] = [
  {
    id: 'inv_spy',
    symbol: 'SPY',
    name: 'SPDR S&P 500 ETF Trust',
    category: 'ETF',
    sector: 'Broad Market Index',
    expectedHorizon: '5+ Years',
    expenseRatio: 0.09,
    dividendYield: 1.32,
    description: 'Tracks the S&P 500 large-cap US equity benchmark across 500 leading companies.',
    basePrice: 468.2,
    monthlyReturns: [0.021, 0.016, -0.014, 0.028, 0.019, 0.024, -0.008, 0.015, -0.022, 0.031, 0.025, 0.018, 0.012, -0.019, 0.029, 0.017, 0.021, -0.011, 0.019, 0.024, -0.015, 0.026, 0.018],
  },
  {
    id: 'inv_qqq',
    symbol: 'QQQ',
    name: 'Invesco QQQ Trust (Nasdaq-100)',
    category: 'ETF',
    sector: 'Large-Cap Growth & Tech',
    expectedHorizon: '5+ Years',
    expenseRatio: 0.20,
    dividendYield: 0.61,
    description: 'Concentrated exposure to the 100 largest non-financial companies listed on Nasdaq.',
    basePrice: 398.4,
    monthlyReturns: [0.034, 0.026, -0.029, 0.044, 0.031, 0.038, -0.018, 0.024, -0.039, 0.049, 0.036, 0.027, 0.022, -0.033, 0.045, 0.029, 0.032, -0.024, 0.034, 0.037, -0.028, 0.041, 0.029],
  },
  {
    id: 'inv_vti',
    symbol: 'VTI',
    name: 'Vanguard Total Stock Market ETF',
    category: 'ETF',
    sector: 'Total US Equity',
    expectedHorizon: '5+ Years',
    expenseRatio: 0.03,
    dividendYield: 1.38,
    description: 'Broad-market diversification across large-, mid-, and small-cap US equities.',
    basePrice: 235.1,
    monthlyReturns: [0.020, 0.015, -0.016, 0.027, 0.018, 0.023, -0.009, 0.014, -0.023, 0.030, 0.024, 0.017, 0.013, -0.018, 0.028, 0.016, 0.020, -0.012, 0.018, 0.022, -0.014, 0.025, 0.017],
  },
  {
    id: 'inv_bnd',
    symbol: 'BND',
    name: 'Vanguard Total Bond Market ETF',
    category: 'ETF',
    sector: 'Investment Grade Fixed Income',
    expectedHorizon: '1–3 Years',
    expenseRatio: 0.03,
    dividendYield: 4.18,
    description: 'Core US investment-grade taxable bond exposure for capital preservation and income stability.',
    basePrice: 71.4,
    monthlyReturns: [0.004, 0.005, 0.002, -0.004, 0.006, 0.005, 0.007, 0.003, 0.008, -0.003, 0.004, 0.005, 0.003, 0.006, -0.002, 0.005, 0.004, 0.007, 0.003, 0.002, 0.006, 0.004, 0.005],
  },
  {
    id: 'inv_vxus',
    symbol: 'VXUS',
    name: 'Vanguard Total International Stock ETF',
    category: 'ETF',
    sector: 'Global Ex-US Equity',
    expectedHorizon: '5+ Years',
    expenseRatio: 0.07,
    dividendYield: 3.05,
    description: 'Geographic diversification across developed European, Pacific, and emerging international markets.',
    basePrice: 57.2,
    monthlyReturns: [0.011, 0.008, -0.018, 0.019, 0.012, 0.014, -0.015, 0.009, -0.024, 0.021, 0.015, 0.008, 0.007, -0.017, 0.022, 0.011, 0.014, -0.014, 0.013, 0.016, -0.019, 0.019, 0.012],
  },
  {
    id: 'inv_vfiax',
    symbol: 'VFIAX',
    name: 'Vanguard 500 Index Fund Admiral',
    category: 'Mutual Fund',
    sector: 'Large-Cap Blend Index',
    expectedHorizon: '5+ Years',
    expenseRatio: 0.04,
    dividendYield: 1.35,
    description: 'Low-cost index mutual fund mirroring S&P 500 constituents for long-horizon compounding.',
    basePrice: 432.5,
    monthlyReturns: [0.021, 0.016, -0.014, 0.028, 0.019, 0.024, -0.008, 0.015, -0.021, 0.031, 0.025, 0.018, 0.012, -0.019, 0.029, 0.017, 0.021, -0.010, 0.019, 0.024, -0.015, 0.026, 0.018],
  },
  {
    id: 'inv_fxaix',
    symbol: 'FXAIX',
    name: 'Fidelity 500 Index Mutual Fund',
    category: 'Mutual Fund',
    sector: 'Large-Cap Blend Index',
    expectedHorizon: '5+ Years',
    expenseRatio: 0.015,
    dividendYield: 1.37,
    description: 'Ultra-low expense mutual fund designed for systematic core equity accumulation.',
    basePrice: 168.4,
    monthlyReturns: [0.021, 0.016, -0.014, 0.028, 0.020, 0.024, -0.008, 0.015, -0.022, 0.031, 0.025, 0.018, 0.013, -0.019, 0.029, 0.017, 0.021, -0.011, 0.019, 0.024, -0.015, 0.026, 0.018],
  },
  {
    id: 'inv_vbalx',
    symbol: 'VBIAX',
    name: 'Vanguard Balanced Index Fund (60/40)',
    category: 'Mutual Fund',
    sector: 'Balanced Equity & Bond',
    expectedHorizon: '3–5 Years',
    expenseRatio: 0.07,
    dividendYield: 2.38,
    description: 'Classic 60% US equity and 40% investment-grade bond balanced mutual fund.',
    basePrice: 45.8,
    monthlyReturns: [0.014, 0.011, -0.008, 0.016, 0.013, 0.016, -0.002, 0.010, -0.009, 0.017, 0.016, 0.012, 0.009, -0.009, 0.017, 0.012, 0.014, -0.004, 0.012, 0.015, -0.006, 0.017, 0.012],
  },
  {
    id: 'inv_aapl',
    symbol: 'AAPL',
    name: 'Apple Inc.',
    category: 'Stock',
    sector: 'Consumer Technology',
    expectedHorizon: '3–5 Years',
    dividendYield: 0.48,
    description: 'Global hardware, silicon, and high-margin digital services ecosystem leader.',
    basePrice: 186.5,
    monthlyReturns: [0.026, 0.019, -0.034, 0.038, 0.022, 0.041, -0.019, 0.029, -0.028, 0.045, 0.031, 0.021, 0.017, -0.026, 0.039, 0.024, 0.028, -0.016, 0.031, 0.027, -0.021, 0.035, 0.022],
  },
  {
    id: 'inv_msft',
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    category: 'Stock',
    sector: 'Enterprise Cloud & AI',
    expectedHorizon: '5+ Years',
    dividendYield: 0.72,
    description: 'Enterprise cloud infrastructure, productivity software, and applied AI platform leader.',
    basePrice: 374.0,
    monthlyReturns: [0.031, 0.022, -0.021, 0.039, 0.027, 0.033, -0.012, 0.023, -0.029, 0.041, 0.028, 0.024, 0.019, -0.022, 0.036, 0.025, 0.029, -0.014, 0.027, 0.031, -0.018, 0.034, 0.024],
  },
  {
    id: 'inv_nvda',
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    category: 'Stock',
    sector: 'Semiconductors & AI Compute',
    expectedHorizon: '5+ Years',
    dividendYield: 0.03,
    description: 'Accelerated GPU compute, data-center networking, and AI training infrastructure pioneer.',
    basePrice: 54.8,
    monthlyReturns: [0.088, 0.064, -0.062, 0.095, 0.052, 0.071, -0.074, 0.058, -0.082, 0.104, 0.069, 0.045, 0.054, -0.068, 0.089, 0.048, 0.061, -0.052, 0.074, 0.066, -0.059, 0.082, 0.049],
  },
  {
    id: 'inv_googl',
    symbol: 'GOOGL',
    name: 'Alphabet Inc. (Class A)',
    category: 'Stock',
    sector: 'Digital Platforms & Cloud',
    expectedHorizon: '3–5 Years',
    dividendYield: 0.45,
    description: 'Global search, digital advertising, YouTube media, and enterprise cloud infrastructure.',
    basePrice: 138.2,
    monthlyReturns: [0.028, 0.021, -0.027, 0.042, 0.025, 0.031, -0.021, 0.022, -0.031, 0.038, 0.026, 0.019, 0.016, -0.025, 0.037, 0.022, 0.027, -0.018, 0.025, 0.029, -0.022, 0.033, 0.021],
  },
  {
    id: 'inv_jnj',
    symbol: 'JNJ',
    name: 'Johnson & Johnson',
    category: 'Stock',
    sector: 'Defensive Healthcare',
    expectedHorizon: '3–5 Years',
    dividendYield: 3.12,
    description: 'Diversified pharmaceutical and med-tech leader with defensive cash-flow resilience.',
    basePrice: 156.0,
    monthlyReturns: [0.008, 0.006, -0.005, 0.011, 0.007, 0.009, 0.003, 0.008, -0.009, 0.012, 0.009, 0.006, 0.005, -0.006, 0.010, 0.007, 0.008, 0.002, 0.009, 0.007, -0.005, 0.011, 0.008],
  },
  {
    id: 'inv_jpm',
    symbol: 'JPM',
    name: 'JPMorgan Chase & Co.',
    category: 'Stock',
    sector: 'Financial Services',
    expectedHorizon: '3–5 Years',
    dividendYield: 2.25,
    description: 'Leading global diversified banking, commercial lending, and asset management institution.',
    basePrice: 169.5,
    monthlyReturns: [0.024, 0.018, -0.015, 0.029, 0.021, 0.022, -0.011, 0.017, -0.024, 0.033, 0.026, 0.019, 0.014, -0.016, 0.027, 0.018, 0.023, -0.012, 0.021, 0.024, -0.014, 0.028, 0.019],
  },
];

export function buildSeedInvestments(): InvestmentAsset[] {
  const spyBlueprint = ASSET_BLUEPRINTS[0];
  const spyPrices = buildPriceSeries(spyBlueprint.basePrice, spyBlueprint.monthlyReturns);
  const nowIso = new Date().toISOString();

  return ASSET_BLUEPRINTS.map((bp) => {
    const historicalPrices = buildPriceSeries(bp.basePrice, bp.monthlyReturns);
    const currentPrice = historicalPrices[historicalPrices.length - 1].price;
    const previousClose = historicalPrices[historicalPrices.length - 2].price;
    const dayChangePct = Number((((currentPrice - previousClose) / previousClose) * 100 * 0.25).toFixed(2));
    const riskMetrics = computeAssetRiskMetrics(historicalPrices, spyPrices);

    return {
      id: bp.id,
      symbol: bp.symbol,
      name: bp.name,
      category: bp.category,
      sector: bp.sector,
      expectedHorizon: bp.expectedHorizon,
      currentPrice,
      previousClose,
      dayChangePct,
      expenseRatio: bp.expenseRatio,
      dividendYield: bp.dividendYield,
      description: bp.description,
      historicalPrices,
      riskMetrics,
      dataSource: 'Simulated Reference Dataset',
      lastUpdated: nowIso,
    };
  });
}

/**
 * Attempts to fetch live 2-year monthly history from Yahoo Finance chart API.
 * Returns updated price points & current price if reachable, or null if offline/blocked.
 */
export async function fetchYahooFinanceHistory(
  symbol: string,
): Promise<{ currentPrice: number; previousClose: number; prices: PricePoint[] } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=2y&interval=1mo`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'WealthWise-AI/1.0' },
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      chart?: {
        result?: Array<{
          meta?: { regularMarketPrice?: number; chartPreviousClose?: number };
          timestamp?: number[];
          indicators?: { adjclose?: Array<{ adjclose?: Array<number | null> }>; quote?: Array<{ close?: Array<number | null> }> };
        }>;
      };
    };
    const result = json.chart?.result?.[0];
    if (!result || !result.timestamp || result.timestamp.length < 6) return null;

    const closes = result.indicators?.adjclose?.[0]?.adjclose || result.indicators?.quote?.[0]?.close;
    if (!closes) return null;

    const prices: PricePoint[] = [];
    for (let i = 0; i < result.timestamp.length; i++) {
      const c = closes[i];
      if (typeof c === 'number' && Number.isFinite(c) && c > 0) {
        const dt = new Date(result.timestamp[i] * 1000).toISOString().slice(0, 10);
        prices.push({ date: dt, price: Number(c.toFixed(2)) });
      }
    }
    if (prices.length < 6) return null;

    const currentPrice = Number(
      (result.meta?.regularMarketPrice || prices[prices.length - 1].price).toFixed(2),
    );
    const previousClose = Number(
      (result.meta?.chartPreviousClose || prices[prices.length - 2].price).toFixed(2),
    );
    return { currentPrice, previousClose, prices };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
