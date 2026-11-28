import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.js';
import { adminAuth } from '../lib/firebase-admin.js';
import type { InvestmentExperience, RiskTolerance } from '../../src/types.js';

export const SANDBOX_UID = 'sandbox_paper_demo';

export interface SandboxTokenPayload {
  sub: string;
  mode: 'sandbox';
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  firebaseUid?: string;
  userEmail?: string;
  userName?: string;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signSandboxToken(): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadObj: SandboxTokenPayload = {
    sub: SANDBOX_UID,
    mode: 'sandbox',
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
  };
  const payload = base64UrlEncode(JSON.stringify(payloadObj));
  const data = `${header}.${payload}`;
  const sig = base64UrlEncode(
    crypto.createHmac('sha256', config.sessionSecret).update(data).digest(),
  );
  return `${data}.${sig}`;
}

export function verifySandboxToken(token: string): SandboxTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, sig] = parts;
    const data = `${header}.${payload}`;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', config.sessionSecret).update(data).digest(),
    );
    const sigBuf = Buffer.from(sig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const parsed = JSON.parse(base64UrlDecode(payload)) as SandboxTokenPayload;
    if (
      parsed.sub !== SANDBOX_UID ||
      parsed.mode !== 'sandbox' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();

  // Check if paper-trading sandbox token
  const sandboxPayload = verifySandboxToken(token);
  if (sandboxPayload) {
    req.firebaseUid = SANDBOX_UID;
    req.userEmail = 'sandbox@wealthwise-paper.local';
    req.userName = 'Aarav Mehta (Paper Sandbox)';
    next();
    return;
  }

  // Verify Firebase ID Token
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUid = decoded.uid;
    req.userEmail = decoded.email || `${decoded.uid}@firebase.user`;
    req.userName = decoded.name || decoded.email?.split('@')[0] || 'Investor';
    next();
  } catch {
    res.status(401).json({ error: 'Your session has expired or is invalid. Please sign in again.' });
  }
}

export function sanitizeString(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function isValidRiskTolerance(val: unknown): val is RiskTolerance {
  return val === 'Conservative' || val === 'Moderate' || val === 'Aggressive';
}

export function isValidExperience(val: unknown): val is InvestmentExperience {
  return val === 'Beginner' || val === 'Intermediate' || val === 'Advanced';
}

export function parsePositiveNumber(val: unknown): number | null {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}
