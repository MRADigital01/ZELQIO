import { Router } from 'express';
import { configured, publicConfig } from '../config/env.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'zelqio', status: 'running', timestamp: new Date().toISOString() });
});

router.get('/config', (_req, res) => {
  res.json({ ok: true, config: publicConfig(), capabilities: { ownerVault: configured.owner, savedData: configured.supabase, seoMetrics: configured.moz || configured.ahrefs } });
});

export default router;
