import { Router } from 'express';
import { z } from 'zod';
import { supabaseAuth } from '../services/supabase.js';
import { env } from '../config/env.js';
import { requireUser, setSessionCookie } from '../middleware/auth.js';
import { asyncRoute, parseBody } from '../utils/http.js';

const router = Router();
const credentialsSchema = z.object({ email: z.string().email(), password: z.string().min(8).max(128), name: z.string().trim().min(1).max(80).optional() });

function ensureAuth() {
  if (!supabaseAuth) {
    const error = new Error('Supabase Auth is not configured. Follow MY_SETUP_GUIDE_ROMAN_URDU.md before creating an account.');
    error.code = 'AUTH_NOT_CONFIGURED';
    error.status = 503;
    throw error;
  }
}

router.post('/signup', asyncRoute(async (req, res) => {
  ensureAuth();
  const input = parseBody(credentialsSchema, req);
  const { data, error } = await supabaseAuth.auth.signUp({ email: input.email, password: input.password, options: { data: { display_name: input.name || '' } } });
  if (error) { error.status = 400; throw error; }
  if (data.session?.access_token) setSessionCookie(res, data.session.access_token);
  res.status(201).json({ ok: true, user: data.user, session: data.session ? { access_token: data.session.access_token, expires_at: data.session.expires_at } : null, message: data.session ? 'Account created.' : 'Account created. Check your email to confirm it, then log in.' });
}));

router.post('/login', asyncRoute(async (req, res) => {
  ensureAuth();
  const input = parseBody(credentialsSchema.omit({ name: true }), req);
  const { data, error } = await supabaseAuth.auth.signInWithPassword({ email: input.email, password: input.password });
  if (error || !data.session) { const authError = new Error(error?.message || 'Login failed.'); authError.status = 401; authError.code = 'LOGIN_FAILED'; throw authError; }
  setSessionCookie(res, data.session.access_token);
  res.json({ ok: true, user: data.user, session: { access_token: data.session.access_token, expires_at: data.session.expires_at } });
}));

router.post('/logout', (req, res) => {
  res.clearCookie(env.sessionCookieName, { httpOnly: true, sameSite: env.sessionCookieSecure ? 'none' : 'lax', secure: env.sessionCookieSecure, path: '/' });
  res.json({ ok: true });
});

router.get('/me', requireUser, (req, res) => {
  res.json({ ok: true, user: { id: req.user.id, email: req.user.email, metadata: req.user.user_metadata || {} } });
});

export default router;
