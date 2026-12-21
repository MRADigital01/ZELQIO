import { createClient } from '@supabase/supabase-js';
import { env, configured } from '../config/env.js';

export const supabaseAuth = configured.supabaseAuth
  ? createClient(env.supabaseUrl, env.supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
  : null;

export const supabaseAdmin = configured.supabase
  ? createClient(env.supabaseUrl, env.supabaseServiceRoleKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
  : null;

export function requireSupabaseAdmin() {
  if (!supabaseAdmin) {
    const error = new Error('Supabase is not configured. Add the Supabase values to backend .env or the deployment environment.');
    error.code = 'SUPABASE_NOT_CONFIGURED';
    error.status = 503;
    throw error;
  }
  return supabaseAdmin;
}
