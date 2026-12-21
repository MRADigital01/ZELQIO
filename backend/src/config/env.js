import 'dotenv/config';

const placeholder = (value) => !value || value.includes('YOUR_') || value.includes('example.com');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),
  appBaseUrl: process.env.APP_BASE_URL || 'http://localhost:3000',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  geminiFallbackApiKey: process.env.GEMINI_FALLBACK_API_KEY || '',
  geminiFallbackModel: process.env.GEMINI_FALLBACK_MODEL || '',
  ownerEmail: (process.env.OWNER_EMAIL || '').trim().toLowerCase(),
  mozAccessId: process.env.MOZ_ACCESS_ID || '',
  mozSecretKey: process.env.MOZ_SECRET_KEY || '',
  ahrefsApiKey: process.env.AHREFS_API_KEY || '',
  sessionCookieName: process.env.SESSION_COOKIE_NAME || 'zelqio_access_token',
  sessionCookieSecure: process.env.SESSION_COOKIE_SECURE === 'true'
};

export const configured = {
  supabase: !placeholder(env.supabaseUrl) && !placeholder(env.supabaseAnonKey) && !placeholder(env.supabaseServiceRoleKey),
  supabaseAuth: !placeholder(env.supabaseUrl) && !placeholder(env.supabaseAnonKey),
  gemini: !placeholder(env.geminiApiKey),
  geminiFallback: !placeholder(env.geminiFallbackApiKey) && Boolean(env.geminiFallbackModel),
  moz: Boolean(env.mozAccessId && env.mozSecretKey),
  ahrefs: Boolean(env.ahrefsApiKey),
  owner: Boolean(env.ownerEmail && !env.ownerEmail.includes('example.com'))
};

export function publicConfig() {
  return {
    product: 'ZELQIO',
    description: 'Intelligent AI Assistant',
    creator: 'Muhammad Rafay Abubakar',
    brand: 'MRA Digital',
    providers: {
      supabase: configured.supabaseAuth,
      gemini: configured.gemini,
      voiceInput: true,
      speechOutput: true
    },
    setupNeeded: Object.entries(configured).filter(([, ready]) => !ready).map(([name]) => name)
  };
}
