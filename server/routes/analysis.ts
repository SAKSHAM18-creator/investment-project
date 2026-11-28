import { Router } from 'express';
import { db } from '../database.js';
import { buildUserPortfolioSummary } from '../services/portfolioService.js';
import { generateInvestmentAnalysis } from '../services/recommendation.js';
import {
  type AuthenticatedRequest,
  isValidRiskTolerance,
  parsePositiveNumber,
  requireAuth,
  sanitizeString,
} from '../utils/security.js';

const router = Router();

async function resolveDbUserId(req: AuthenticatedRequest): Promise<number> {
  const { dbId } = await db.getOrCreateUserByUid({
    uid: req.firebaseUid!,
    email: req.userEmail || '',
    name: req.userName || 'Investor',
  });
  return dbId;
}

router.post('/risk', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const symbol = sanitizeString(req.body?.symbol, 20);
    if (symbol) {
      const asset = await db.findInvestmentBySymbol(symbol);
      if (!asset) {
        res.status(404).json({ error: `Symbol '${symbol}' not found.` });
        return;
      }
      res.json({
        symbol: asset.symbol,
        name: asset.name,
        riskMetrics: asset.riskMetrics,
      });
      return;
    }

    const userId = await resolveDbUserId(req);
    const summary = await buildUserPortfolioSummary(userId);
    res.json({
      portfolioRiskMetrics: summary.portfolioRiskMetrics,
      diversificationScore: summary.diversificationScore,
      allocationByCategory: summary.allocationByCategory,
      allocationBySector: summary.allocationBySector,
      equityCurve: summary.equityCurve,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to compute risk metrics.';
    res.status(500).json({ error: message });
  }
});

router.post('/recommendations', requireAuth, async (req: AuthenticatedRequest, res) => {
  const investmentAmount = parsePositiveNumber(req.body?.investmentAmount);
  const riskTolerance = isValidRiskTolerance(req.body?.riskTolerance)
    ? req.body.riskTolerance
    : 'Moderate';
  const rawHorizon = Number(req.body?.investmentHorizon);
  const investmentHorizon =
    Number.isFinite(rawHorizon) && rawHorizon >= 1 && rawHorizon <= 50 ? Math.round(rawHorizon) : 5;

  if (!investmentAmount || investmentAmount < 100 || investmentAmount > 100_000_000) {
    res.status(400).json({
      error: 'Simulated investment amount must be between $100 and $100,000,000.',
    });
    return;
  }

  try {
    const userId = await resolveDbUserId(req);
    const allAssets = await db.getAllInvestments();
    const benchmarkAsset = (await db.findInvestmentBySymbol('SPY')) || allAssets[0];

    const analysis = await generateInvestmentAnalysis({
      investmentAmount,
      riskTolerance,
      investmentHorizon,
      allAssets,
      benchmarkAsset,
    });

    const saved = await db.saveAnalysis(userId, analysis);
    res.json({ analysis: saved });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to generate recommendations.';
    res.status(500).json({ error: message });
  }
});

router.get('/history', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = await resolveDbUserId(req);
    const history = await db.getUserAnalysisHistory(userId);
    res.json({ history });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load analysis history.';
    res.status(500).json({ error: message });
  }
});

router.get('/performance', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = await resolveDbUserId(req);
    const summary = await buildUserPortfolioSummary(userId);
    res.json({
      totalValue: summary.totalValue,
      totalInvested: summary.totalInvested,
      overallReturnPct: summary.overallReturnPct,
      totalProfitLoss: summary.totalProfitLoss,
      riskScore: summary.riskScore,
      diversificationScore: summary.diversificationScore,
      equityCurve: summary.equityCurve,
      portfolioRiskMetrics: summary.portfolioRiskMetrics,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load performance metrics.';
    res.status(500).json({ error: message });
  }
});

export default router;
