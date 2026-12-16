import 'dotenv/config';

function required(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: Number(process.env.PORT ?? 4000),
  SUPABASE_URL: required('SUPABASE_URL', 'https://placeholder.supabase.co'),
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY ?? '',
  JWT_SECRET: required('JWT_SECRET', 'dev-insecure-secret-change-me'),
  FRONTEND_URL: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  BACKEND_URL: process.env.BACKEND_URL ?? 'http://localhost:4000',
  INTASEND_API_KEY: process.env.INTASEND_API_KEY ?? '',
  INTASEND_PUBLISHABLE_KEY: process.env.INTASEND_PUBLISHABLE_KEY ?? '',
  INTASEND_WEBHOOK_SECRET: process.env.INTASEND_WEBHOOK_SECRET ?? '',
  INTASEND_ENVIRONMENT: (process.env.INTASEND_ENVIRONMENT ?? 'sandbox') as
    | 'sandbox'
    | 'production',
  // NEW: email sending
  RESEND_API_KEY: process.env.RESEND_API_KEY ?? '',
  EMAIL_FROM: process.env.EMAIL_FROM ?? 'Marketplace <onboarding@resend.dev>',
} as const;