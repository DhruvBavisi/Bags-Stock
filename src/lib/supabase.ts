import { createClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.SUPABASE_URL?.trim();
const rawAnonKey = import.meta.env.SUPABASE_ANON_KEY?.trim();

export const hasSupabaseEnv = Boolean(rawUrl && rawAnonKey);

const url = rawUrl || 'https://example.supabase.co';
const anonKey = rawAnonKey || 'public-anon-key-placeholder';

if (!hasSupabaseEnv && typeof window !== 'undefined') {
  console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY. Add them to a .env file to enable Supabase features.');
}

export const supabase = createClient(url, anonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
