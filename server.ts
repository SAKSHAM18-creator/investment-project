import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './server/config.js';
import authRouter from './server/routes/auth.js';
import usersRouter from './server/routes/users.js';
import investmentsRouter from './server/routes/investments.js';
import marketRouter from './server/routes/market.js';
import portfolioRouter from './server/routes/portfolio.js';
import analysisRouter from './server/routes/analysis.js';

async function createApp() {
  const app = express();

  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'WealthWise-AI' });
  });

  // Modular REST API routes
  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/investments', investmentsRouter);
  app.use('/api/market', marketRouter);
  app.use('/api/portfolio', portfolioRouter);
  app.use('/api/analysis', analysisRouter);

  // API 404 handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(config.port, '0.0.0.0', () => {
    console.log(`WealthWise-AI server running on http://0.0.0.0:${config.port}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start WealthWise-AI server:', err);
  process.exit(1);
});
