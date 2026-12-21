import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import systemRoutes from './routes/system.js';
import authRoutes from './routes/auth.js';
import chatRoutes from './routes/chat.js';
import workspaceRoutes from './routes/workspace.js';
import ownerRoutes from './routes/owner.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false, frameguard: false }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(morgan('tiny'));
  app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 100, standardHeaders: 'draft-8', legacyHeaders: false }));
  app.use('/api', systemRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/workspace', workspaceRoutes);
  app.use('/api/owner', ownerRoutes);
  app.get('/manus-routes.json', (_req, res) => res.json({ routes: [{ path: '/', title: 'ZELQIO' }, { path: '/login', title: 'Login' }, { path: '/app', title: 'Assistant' }] }));
  app.use(express.static(path.join(root, 'frontend'), { extensions: ['html'] }));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(root, 'frontend', 'index.html'));
  });
  app.use((error, _req, res, _next) => {
    const status = Number(error.status) >= 400 ? Number(error.status) : 500;
    const code = error.code || 'INTERNAL_ERROR';
    if (status >= 500) console.error(error);
    res.status(status).json({ ok: false, code, error: error.message || 'Unexpected server error.' });
  });
  return app;
}
