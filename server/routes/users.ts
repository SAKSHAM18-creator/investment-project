import { Router } from 'express';
import { db } from '../database.js';
import {
  type AuthenticatedRequest,
  isValidExperience,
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

router.put('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  const name = sanitizeString(req.body?.name, 80);
  const investmentGoals = sanitizeString(req.body?.investmentGoals, 240);
  const horizon = Number(req.body?.investmentHorizon);

  if (name && name.length < 2) {
    res.status(400).json({ error: 'Name must be at least 2 characters.' });
    return;
  }
  if (req.body?.riskTolerance !== undefined && !isValidRiskTolerance(req.body.riskTolerance)) {
    res.status(400).json({ error: 'Invalid risk tolerance level.' });
    return;
  }
  if (
    req.body?.investmentExperience !== undefined &&
    !isValidExperience(req.body.investmentExperience)
  ) {
    res.status(400).json({ error: 'Invalid investment experience level.' });
    return;
  }

  try {
    const userId = await resolveDbUserId(req);
    const updated = await db.updateUserProfile(userId, {
      ...(name ? { name } : {}),
      ...(req.body?.riskTolerance ? { riskTolerance: req.body.riskTolerance } : {}),
      ...(req.body?.investmentExperience
        ? { investmentExperience: req.body.investmentExperience }
        : {}),
      ...(investmentGoals ? { investmentGoals } : {}),
      ...(Number.isFinite(horizon) && horizon >= 1 && horizon <= 50
        ? { investmentHorizon: Math.round(horizon) }
        : {}),
    });

    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    res.json({ user: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save profile.';
    res.status(500).json({ error: message });
  }
});

router.get('/goals', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = await resolveDbUserId(req);
    const goals = await db.getUserGoals(userId);
    res.json({ goals });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load goals.';
    res.status(500).json({ error: message });
  }
});

router.post('/goals', requireAuth, async (req: AuthenticatedRequest, res) => {
  const goalName = sanitizeString(req.body?.goalName, 100);
  const targetAmount = parsePositiveNumber(req.body?.targetAmount);
  const duration = Number(req.body?.investmentDurationYears);

  if (!goalName || goalName.length < 2) {
    res.status(400).json({ error: 'Please provide a goal name.' });
    return;
  }
  if (!targetAmount || targetAmount > 100_000_000) {
    res.status(400).json({ error: 'Please enter a valid positive target amount.' });
    return;
  }
  if (!Number.isFinite(duration) || duration < 1 || duration > 60) {
    res.status(400).json({ error: 'Investment duration must be between 1 and 60 years.' });
    return;
  }

  try {
    const userId = await resolveDbUserId(req);
    const goal = await db.createGoal({
      userId,
      goalName,
      targetAmount,
      investmentDurationYears: Math.round(duration),
    });
    res.status(201).json({ goal });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to create goal.';
    res.status(500).json({ error: message });
  }
});

router.delete('/goals/:goalId', requireAuth, async (req: AuthenticatedRequest, res) => {
  const goalId = sanitizeString(req.params.goalId, 60);
  try {
    const userId = await resolveDbUserId(req);
    const deleted = await db.deleteGoal(userId, goalId);
    if (!deleted) {
      res.status(404).json({ error: 'Goal not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to delete goal.';
    res.status(500).json({ error: message });
  }
});

export default router;
