import { env } from '../config/env.js';
import { supabaseAuth } from '../services/supabase.js';

function authError(message, code = 'AUTH_REQUIRED', status = 401) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  return error;
}

export async function requireUser(req, _res, next) {
  try {
    if (!supabaseAuth) throw authError('Account features are not configured yet. Add Supabase values in the private backend environment.', 'AUTH_NOT_CONFIGURED', 503);
    const header = req.get('authorization') || '';
    const bearer = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const token = bearer || req.cookies?.[env.sessionCookieName];
    if (!token) throw authError('Please log in before using this feature.');
    const { data, error } = await supabaseAuth.auth.getUser(token);
    if (error || !data?.user) throw authError('Your session has expired. Please log in again.', 'SESSION_EXPIRED');
    req.accessToken = token;
    req.user = data.user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireOwner(req, _res, next) {
  if (!req.user) return next(authError('Owner access requires a signed-in account.'));
  const isOwner = Boolean(env.ownerEmail && req.user.email?.toLowerCase() === env.ownerEmail);
  if (!isOwner) return next(authError('This private area is available only to the configured owner account.', 'OWNER_ONLY', 403));
  next();
}

export function setSessionCookie(res, token) {
  res.cookie(env.sessionCookieName, token, {
    httpOnly: true,
    sameSite: env.sessionCookieSecure ? 'none' : 'lax',
    secure: env.sessionCookieSecure,
    maxAge: 1000 * 60 * 60 * 24 * 7,
    path: '/'
  });
}
