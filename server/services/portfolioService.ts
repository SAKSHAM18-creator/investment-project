import type { PortfolioHolding, PortfolioSummary } from '../../src/types.js';
import { db } from '../database.js';
import { computePortfolioSeriesMetrics } from './riskAnalysis.js';

export async function buildUserPortfolioSummary(userId: number): Promise<PortfolioSummary> {
  const [rawItems, transactions, allInvestments] = await Promise.all([
    db.getUserPortfolioItems(userId),
    db.getUserTransactions(userId),
    db.getAllInvestments(),
  ]);

  const assetById = new Map(allInvestments.map((a) => [a.id, a]));
  const assetBySymbol = new Map(allInvestments.map((a) => [a.symbol.toUpperCase(), a]));
  const benchmark = assetBySymbol.get('SPY') || allInvestments[0];

  let totalValue = 0;
  let totalInvested = 0;

  const partialHoldings = rawItems
    .map((item) => {
      const asset = assetById.get(item.investmentId) || assetBySymbol.get(item.symbol.toUpperCase());
      if (!asset) return null;
      const investedAmount = item.quantity * item.purchasePrice;
      const currentValue = item.quantity * asset.currentPrice;
      totalInvested += investedAmount;
      totalValue += currentValue;
      return { item, asset, investedAmount, currentValue };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const holdings: PortfolioHolding[] = partialHoldings.map(
    ({ item, asset, investedAmount, currentValue }) => {
      const profitLoss = currentValue - investedAmount;
      const profitLossPct = investedAmount > 0 ? (profitLoss / investedAmount) * 100 : 0;
      const weightPct = totalValue > 0 ? (currentValue / totalValue) * 100 : 0;
      return {
        id: item.id,
        userId: String(item.userId),
        investmentId: asset.id,
        symbol: asset.symbol,
        assetName: asset.name,
        category: asset.category,
        sector: asset.sector,
        quantity: item.quantity,
        purchasePrice: item.purchasePrice,
        currentPrice: asset.currentPrice,
        investedAmount: Number(investedAmount.toFixed(2)),
        currentValue: Number(currentValue.toFixed(2)),
        profitLoss: Number(profitLoss.toFixed(2)),
        profitLossPct: Number(profitLossPct.toFixed(2)),
        weightPct: Number(weightPct.toFixed(1)),
        purchaseDate: item.purchaseDate,
        riskScore: asset.riskMetrics.riskScore,
      };
    },
  );

  const categoryMap = new Map<string, number>();
  const sectorMap = new Map<string, number>();
  for (const h of holdings) {
    categoryMap.set(h.category, (categoryMap.get(h.category) || 0) + h.currentValue);
    sectorMap.set(h.sector, (sectorMap.get(h.sector) || 0) + h.currentValue);
  }

  const allocationByCategory = Array.from(categoryMap.entries()).map(([category, value]) => ({
    category,
    value: Number(value.toFixed(2)),
    pct: totalValue > 0 ? Number(((value / totalValue) * 100).toFixed(1)) : 0,
  }));

  const allocationBySector = Array.from(sectorMap.entries()).map(([sector, value]) => ({
    sector,
    value: Number(value.toFixed(2)),
    pct: totalValue > 0 ? Number(((value / totalValue) * 100).toFixed(1)) : 0,
  }));

  let hhi = 0;
  for (const h of holdings) {
    const w = totalValue > 0 ? h.currentValue / totalValue : 0;
    hhi += w * w;
  }
  const diversificationScore =
    holdings.length <= 1 ? (holdings.length === 1 ? 18 : 0) : Math.round((1 - hhi) * 100);

  const weightedAssets = partialHoldings.map(({ asset, currentValue }) => ({
    weight: totalValue > 0 ? currentValue / totalValue : 0,
    prices: asset.historicalPrices,
  }));

  const { riskMetrics: portfolioRiskMetrics, equityCurve } = benchmark
    ? computePortfolioSeriesMetrics(weightedAssets, benchmark.historicalPrices, totalValue)
    : { riskMetrics: null, equityCurve: [] };

  const totalProfitLoss = totalValue - totalInvested;
  const overallReturnPct = totalInvested > 0 ? (totalProfitLoss / totalInvested) * 100 : 0;

  return {
    totalValue: Number(totalValue.toFixed(2)),
    totalInvested: Number(totalInvested.toFixed(2)),
    overallReturnPct: Number(overallReturnPct.toFixed(2)),
    totalProfitLoss: Number(totalProfitLoss.toFixed(2)),
    riskScore: portfolioRiskMetrics?.riskScore ?? 0,
    diversificationScore,
    holdingsCount: holdings.length,
    holdings,
    allocationByCategory,
    allocationBySector,
    portfolioRiskMetrics,
    equityCurve,
    recentTransactions: transactions.slice(0, 20),
  };
}
