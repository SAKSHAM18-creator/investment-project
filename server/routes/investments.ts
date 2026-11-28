import { Router } from 'express';
import { db } from '../database.js';
import { sanitizeString } from '../utils/security.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const category = sanitizeString(req.query.category, 30);
    const risk = sanitizeString(req.query.risk, 30);
    const q = sanitizeString(req.query.q, 80).toLowerCase();

    let items = await db.getAllInvestments();
    if (category && category !== 'All') {
      items = items.filter((i) => i.category === category);
    }
    if (risk && risk !== 'All') {
      items = items.filter((i) => i.riskMetrics.riskLevel === risk);
    }
    if (q) {
      items = items.filter(
        (i) =>
          i.symbol.toLowerCase().includes(q) ||
          i.name.toLowerCase().includes(q) ||
          i.sector.toLowerCase().includes(q),
      );
    }

    res.json({ investments: items });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load investments.';
    res.status(500).json({ error: message });
  }
});

router.post('/search', async (req, res) => {
  try {
    const query = sanitizeString(req.body?.query, 80).toLowerCase();
    const category = sanitizeString(req.body?.category, 30);
    const riskLevel = sanitizeString(req.body?.riskLevel, 30);

    let items = await db.getAllInvestments();
    if (category && category !== 'All') {
      items = items.filter((i) => i.category === category);
    }
    if (riskLevel && riskLevel !== 'All') {
      items = items.filter((i) => i.riskMetrics.riskLevel === riskLevel);
    }
    if (query) {
      items = items.filter(
        (i) =>
          i.symbol.toLowerCase().includes(query) ||
          i.name.toLowerCase().includes(query) ||
          i.sector.toLowerCase().includes(query),
      );
    }

    res.json({ investments: items });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to search investments.';
    res.status(500).json({ error: message });
  }
});

router.get('/:symbol', async (req, res) => {
  try {
    const symbol = sanitizeString(req.params.symbol, 20);
    const asset = await db.findInvestmentBySymbol(symbol);
    if (!asset) {
      res.status(404).json({ error: `Investment symbol '${symbol}' not found.` });
      return;
    }
    res.json({ investment: asset });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load investment.';
    res.status(500).json({ error: message });
  }
});

export default router;
