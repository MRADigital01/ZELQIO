import { Router } from 'express';
import { requireOwner, requireUser } from '../middleware/auth.js';
import { requireSupabaseAdmin } from '../services/supabase.js';
import { configured } from '../config/env.js';
import { asyncRoute } from '../utils/http.js';

const router = Router();
router.use(requireUser, requireOwner);

router.get('/seo/status', asyncRoute(async (req, res) => {
  const { data, error } = await requireSupabaseAdmin().from('seo_records').select('id,target,notes,created_at,updated_at').eq('owner_user_id', req.user.id).order('updated_at', { ascending: false }).limit(100);
  if (error) throw error;
  res.json({ ok: true, providerStatus: { moz: configured.moz ? 'configured' : 'unavailable', ahrefs: configured.ahrefs ? 'configured' : 'unavailable' }, records: data || [], disclaimer: 'Metrics are shown only when the corresponding provider is configured. ZELQIO never invents SEO values.' });
}));

export default router;
