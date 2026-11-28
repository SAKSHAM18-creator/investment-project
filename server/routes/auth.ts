import { Router } from 'express';
import { db } from '../database.js';
import { type AuthenticatedRequest, requireAuth, signSandboxToken } from '../utils/security.js';

const router = Router();

router.post('/demo', async (_req, res) => {
  try {
    const { profile } = await db.getOrCreateDemoSandboxUser();
    const token = signSandboxToken();
    res.json({
      token,
      user: profile,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to start paper sandbox.';
    res.status(500).json({ error: message });
  }
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { profile } = await db.getOrCreateUserByUid({
      uid: req.firebaseUid!,
      email: req.userEmail || '',
      name: req.userName || 'Investor',
    });
    res.json({ user: profile });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load user profile.';
    res.status(500).json({ error: message });
  }
});

export default router;
