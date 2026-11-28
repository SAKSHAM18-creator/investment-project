import { config } from '../config.js';
import type { PricePoint, RiskLevel, RiskMetrics } from '../../src/types.js';

export function computeMonthlyReturns(prices: PricePoint[]): number[] {
  const returns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    const prev = prices[i - 1].price;
    const curr = prices[i].price;
    if (prev > 0) {
      returns.push((curr - prev) / prev);
    }
  }
  return returns;
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

export function sampleStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const sumSq = values.reduce((acc, v) => acc + (v - avg) ** 2, 0);
  return Math.sqrt(sumSq / (values.length - 1));
}

export function covariance(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len < 2) return 0;
  const aSlice = a.slice(a.length - len);
  const bSlice = b.slice(b.length - len);
  const meanA = mean(aSlice);
  const meanB = mean(bSlice);
  let total = 0;
  for (let i = 0; i < len; i++) {
    total += (aSlice[i] - meanA) * (bSlice[i] - meanB);
  }
  return total / (len - 1);
}

export function calculateMaxDrawdown(prices: PricePoint[]): number {
  if (prices.length < 2) return 0;
  let peak = prices[0].price;
  let maxDd = 0;
  for (const pt of prices) {
    if (pt.price > peak) {
      peak = pt.price;
    }
    if (peak > 0) {
      const dd = (pt.price - peak) / peak;
      if (dd < maxDd) {
        maxDd = dd;
      }
    }
  }
  return maxDd; // negative decimal, e.g. -0.18
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Computes full quantitative risk & return metrics from a monthly price series
 * against a benchmark price series (S&P 500 proxy).
 */
export function computeAssetRiskMetrics(
  prices: PricePoint[],
  benchmarkPrices: PricePoint[],
): RiskMetrics {
  const monthlyReturns = computeMonthlyReturns(prices);
  const benchmarkReturns = computeMonthlyReturns(benchmarkPrices);

  const months = Math.max(monthlyReturns.length, 1);
  const years = months / 12;

  const startPrice = prices[0]?.price || 1;
  const endPrice = prices[prices.length - 1]?.price || startPrice;

  const cagr = startPrice > 0 && years > 0 ? Math.pow(endPrice / startPrice, 1 / years) - 1 : 0;
  const monthlyMeanReturn = mean(monthlyReturns);
  const annualizedReturn = Math.pow(1 + monthlyMeanReturn, 12) - 1;
  const dailyMeanReturn = Math.pow(1 + monthlyMeanReturn, 1 / 21) - 1;

  const stdDev = sampleStdDev(monthlyReturns);
  const annualizedVolatility = stdDev * Math.sqrt(12);

  const benchVar = sampleStdDev(benchmarkReturns) ** 2;
  const beta = benchVar > 0 ? covariance(monthlyReturns, benchmarkReturns) / benchVar : 1;

  const sharpeRatio =
    annualizedVolatility > 0
      ? (cagr - config.riskFreeRate) / annualizedVolatility
      : 0;

  const maxDrawdown = calculateMaxDrawdown(prices);

  // Transparent 0-100 Risk Score:
  // 45% Annualized Volatility (0% -> 0 pts, 45%+ -> 45 pts)
  // 30% Max Drawdown magnitude (0% -> 0 pts, 45%+ -> 30 pts)
  // 25% Beta exposure (0 -> 0 pts, 2.0+ -> 25 pts)
  const volatilityComponent = clamp((annualizedVolatility / 0.45) * 45, 0, 45);
  const drawdownComponent = clamp((Math.abs(maxDrawdown) / 0.45) * 30, 0, 30);
  const betaComponent = clamp((Math.max(beta, 0) / 2.0) * 25, 0, 25);

  const riskScore = Math.round(clamp(volatilityComponent + drawdownComponent + betaComponent, 2, 99));

  let riskLevel: RiskLevel = 'Moderate';
  if (riskScore < 34) {
    riskLevel = 'Low';
  } else if (riskScore >= 65) {
    riskLevel = 'High';
  }

  return {
    cagr: Number(cagr.toFixed(4)),
    annualizedReturn: Number(annualizedReturn.toFixed(4)),
    monthlyMeanReturn: Number(monthlyMeanReturn.toFixed(5)),
    dailyMeanReturn: Number(dailyMeanReturn.toFixed(6)),
    standardDeviation: Number(stdDev.toFixed(4)),
    annualizedVolatility: Number(annualizedVolatility.toFixed(4)),
    beta: Number(beta.toFixed(2)),
    sharpeRatio: Number(sharpeRatio.toFixed(2)),
    maxDrawdown: Number(maxDrawdown.toFixed(4)),
    riskScore,
    riskLevel,
    scoreBreakdown: {
      volatilityComponent: Number(volatilityComponent.toFixed(1)),
      drawdownComponent: Number(drawdownComponent.toFixed(1)),
      betaComponent: Number(betaComponent.toFixed(1)),
      formulaNote:
        'Weighted historical composite: 45% annualized volatility + 30% max drawdown severity + 25% market beta vs S&P 500. Measures past variability and does not guarantee future performance.',
    },
  };
}

/**
 * Computes portfolio-level metrics from weighted asset series, including real diversification credit.
 */
export function computePortfolioSeriesMetrics(
  weightedAssets: { weight: number; prices: PricePoint[] }[],
  benchmarkPrices: PricePoint[],
  totalValue: number,
): {
  riskMetrics: RiskMetrics | null;
  equityCurve: { date: string; portfolioValue: number; benchmarkValue: number; drawdownPct: number }[];
} {
  if (weightedAssets.length === 0 || benchmarkPrices.length === 0 || totalValue <= 0) {
    return { riskMetrics: null, equityCurve: [] };
  }

  const len = Math.min(
    benchmarkPrices.length,
    ...weightedAssets.map((a) => a.prices.length),
  );
  if (len < 2) {
    return { riskMetrics: null, equityCurve: [] };
  }

  const alignedBench = benchmarkPrices.slice(benchmarkPrices.length - len);
  const startBench = alignedBench[0].price;

  // Build normalized portfolio price index (starting at 100) using weighted monthly returns
  const portfolioPrices: PricePoint[] = [];
  let indexVal = 100;
  portfolioPrices.push({ date: alignedBench[0].date, price: indexVal });

  for (let i = 1; i < len; i++) {
    let monthlyPortfolioRet = 0;
    for (const asset of weightedAssets) {
      const slice = asset.prices.slice(asset.prices.length - len);
      const prev = slice[i - 1].price;
      const curr = slice[i].price;
      if (prev > 0) {
        monthlyPortfolioRet += asset.weight * ((curr - prev) / prev);
      }
    }
    indexVal = indexVal * (1 + monthlyPortfolioRet);
    portfolioPrices.push({
      date: alignedBench[i].date,
      price: indexVal,
    });
  }

  const riskMetrics = computeAssetRiskMetrics(portfolioPrices, alignedBench);

  // Scale equity curve so final point equals current totalValue
  const endIndex = portfolioPrices[portfolioPrices.length - 1].price;
  const endBench = alignedBench[alignedBench.length - 1].price;
  const scaleFactor = endIndex > 0 ? totalValue / endIndex : 1;
  const benchScale = startBench > 0 ? (portfolioPrices[0].price * scaleFactor) / startBench : 1;

  let peakVal = 0;
  const equityCurve = portfolioPrices.map((pt, idx) => {
    const val = Number((pt.price * scaleFactor).toFixed(2));
    if (val > peakVal) peakVal = val;
    const drawdownPct = peakVal > 0 ? Number((((val - peakVal) / peakVal) * 100).toFixed(2)) : 0;
    const benchmarkValue = Number((alignedBench[idx].price * benchScale).toFixed(2));
    return {
      date: pt.date,
      portfolioValue: val,
      benchmarkValue,
      drawdownPct,
    };
  });

  return { riskMetrics, equityCurve };
}
