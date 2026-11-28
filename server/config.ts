import crypto from 'node:crypto';
import path from 'node:path';

export const config = {
  port: Number(process.env.PORT) || 3000,
  sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  dataDir: path.resolve(process.cwd(), 'data'),
  dbFile: path.resolve(process.cwd(), 'data', 'wealthwise_db.json'),
  riskFreeRate: 0.0425, // 4.25% annualized US Treasury proxy
};
