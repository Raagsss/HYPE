import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Uses the configured public Supabase project URL and publishable anon key.
// Never place a service_role key in client-side code.
const DEFAULT_SUPABASE_URL = 'https://hifmxqisidoatnzkacsv.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_SEKI8fhgkbuQP_EYqMj23A_V7GYDmro';

export const SUPABASE_URL = (
  import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL
).trim();

export const SUPABASE_ANON_KEY = (
  import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY
).trim();

export const isSupabaseConfigured =
  /^https?:\/\/.+/.test(SUPABASE_URL) &&
  !SUPABASE_URL.includes('YOUR_') &&
  Boolean(SUPABASE_ANON_KEY) &&
  !SUPABASE_ANON_KEY.startsWith('YOUR_');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
