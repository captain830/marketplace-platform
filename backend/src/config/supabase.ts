import { createClient } from '@supabase/supabase-js';
import { env } from './env';

// Admin client: bypasses RLS, only for server-side privileged operations
export const supabaseAdmin = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

// Anon client: respects RLS, for verifying user tokens
export const supabaseAnon = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_ANON_KEY
);