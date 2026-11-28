import { Router } from 'express';
import { db } from '../database.js';
import { buildUserPortfolioSummary } from '../services/portfolioService.js';
import {
  type AuthenticatedRequest,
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

router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = await resolveDbUserId(req);
    const summary = await buildUserPortfolioSummary(userId);
    res.json({ portfolio: summary });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load portfolio.';
    res.status(500).json({ error: message });
  }
});

router.post('/add', requireAuth, async (req: AuthenticatedRequest, res) => {
  const symbol = sanitizeString(req.body?.symbol, 20).toUpperCase();
  const quantityInput = parsePositiveNumber(req.body?.quantity);
  const dollarAmountInput = parsePositiveNumber(req.body?.dollarAmount);
  const customPrice = parsePositiveNumber(req.body?.purchasePrice);

  try {
    const userId = await resolveDbUserId(req);
    const asset = await db.findInvestmentBySymbol(symbol);
    if (!asset) {
      res.status(404).json({ error: `Asset '${symbol}' was not found in the catalog.` });
      return;
    }

    const purchasePrice = customPrice ?? asset.currentPrice;
    let quantity = quantityInput;

    if (!quantity && dollarAmountInput) {
      quantity = dollarAmountInput / purchasePrice;
    }

    if (!quantity || quantity <= 0 || quantity > 1_000_000) {
      res.status(400).json({
        error: 'Please enter a valid positive quantity or simulated dollar amount.',
      });
      return;
    }

    await db.addPortfolioItem({
      userId,
      investmentId: asset.id,
      symbol: asset.symbol,
      assetName: asset.name,
      quantity,
      purchasePrice,
    });

    const summary = await buildUserPortfolioSummary(userId);
    res.status(201).json({ portfolio: summary });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to add holding.';
    res.status(500).json({ error: message });
  }
});

router.post('/apply-batch', requireAuth, async (req: AuthenticatedRequest, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  if (items.length === 0 || items.length > 20) {
    res.status(400).json({ error: 'Provide between 1 and 20 valid allocation items.' });
    return;
  }

  try {
    const userId = await resolveDbUserId(req);
    let addedCount = 0;
    for (const raw of items) {
      const symbol = sanitizeString(raw?.symbol, 20).toUpperCase();
      const dollarAmount = parsePositiveNumber(raw?.allocatedAmount);
      const asset = await db.findInvestmentBySymbol(symbol);
      if (!asset || !dollarAmount) continue;
      const quantity = dollarAmount / asset.currentPrice;
      if (quantity > 0) {
        await db.addPortfolioItem({
          userId,
          investmentId: asset.id,
          symbol: asset.symbol,
          assetName: asset.name,
          quantity,
          purchasePrice: asset.currentPrice,
        });
        addedCount++;
      }
    }

    if (addedCount === 0) {
      res.status(400).json({ error: 'No valid allocation items could be simulated.' });
      return;
    }

    const summary = await buildUserPortfolioSummary(userId);
    res.status(201).json({ portfolio: summary, addedCount });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to apply allocations.';
    res.status(500).json({ error: message });
  }
});

router.delete('/:investmentId', requireAuth, async (req: AuthenticatedRequest, res) => {
  const portfolioItemId = sanitizeString(req.params.investmentId, 60);
  try {
    const userId = await resolveDbUserId(req);
    const removed = await db.removePortfolioItem(userId, portfolioItemId);
    if (!removed) {
      res.status(404).json({ error: 'Portfolio holding not found or unauthorized.' });
      return;
    }
    const summary = await buildUserPortfolioSummary(userId);
    res.json({ portfolio: summary });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to remove holding.';
    res.status(500).json({ error: message });
  }
});

export default router;
