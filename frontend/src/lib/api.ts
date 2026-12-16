import { supabase } from './supabase';

// Fallback URL for production — used if Vercel env var wasn't baked into the build.
// This guarantees the deployed site talks to the Render backend even if env vars are misconfigured.
const PRODUCTION_API_BASE = 'https://marketplace-platform-llij.onrender.com/api';
const DEV_API_BASE = 'http://localhost:4000/api';

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  (import.meta.env.PROD ? PRODUCTION_API_BASE : DEV_API_BASE);

// Sanity: warn if production build somehow points to localhost
if (import.meta.env.PROD && API_BASE.includes('localhost')) {
  console.warn('[api] PRODUCTION build is pointing at localhost — check Vercel env vars');
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();

  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (session?.access_token) {
    headers.set('Authorization', `Bearer ${session.access_token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message = data?.error || `Request failed (${res.status})`;
    throw new Error(typeof message === 'string' ? message : JSON.stringify(message));
  }

  return data as T;
}