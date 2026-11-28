import { Router } from 'express';
import { db } from '../database.js';
import { fetchYahooFinanceHistory } from '../services/marketData.js';
import { computeAssetRiskMetrics } from '../services/riskAnalysis.js';
import { sanitizeString } from '../utils/security.js';

const router = Router();

router.get('/stocks', async (_req, res) => {
  try {
    const all = await db.getAllInvestments();
    res.json({ stocks: all.filter((i) => i.category === 'Stock') });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load stocks.';
    res.status(500).json({ error: message });
  }
});

router.get('/mutual-funds', async (_req, res) => {
  try {
    const all = await db.getAllInvestments();
    res.json({
      mutualFunds: all.filter((i) => i.category === 'Mutual Fund' || i.category === 'ETF'),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load mutual funds.';
    res.status(500).json({ error: message });
  }
});

router.get('/historical/:symbol', async (req, res) => {
  try {
    const symbol = sanitizeString(req.params.symbol, 20).toUpperCase();
    const asset = await db.findInvestmentBySymbol(symbol);
    if (!asset) {
      res.status(404).json({ error: `Symbol '${symbol}' not found.` });
      return;
    }

    const live = await fetchYahooFinanceHistory(symbol);
    if (live) {
      const benchmark = (await db.findInvestmentBySymbol('SPY')) || asset;
      const riskMetrics = computeAssetRiskMetrics(live.prices, benchmark.historicalPrices);
      const dayChangePct =
        live.previousClose > 0
          ? Number((((live.currentPrice - live.previousClose) / live.previousClose) * 100).toFixed(2))
          : asset.dayChangePct;

      const updated = {
        ...asset,
        currentPrice: live.currentPrice,
        previousClose: live.previousClose,
        dayChangePct,
        historicalPrices: live.prices,
        riskMetrics,
        dataSource: 'Yahoo Finance Live' as const,
        lastUpdated: new Date().toISOString(),
      };
      await db.updateInvestment(updated);
      res.json({ investment: updated });
      return;
    }

    res.json({ investment: asset });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to refresh market history.';
    res.status(500).json({ error: message });
  }
});

export default router;
