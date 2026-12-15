import { Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '../config/supabase';

export interface AuthUser {
  id: string;
  email: string;
  role: 'super_admin' | 'admin' | 'vendor' | 'customer';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing authorization token' });
  }

  const token = authHeader.slice(7);

  // Verify the JWT using admin client (works with service role key)
  const { data, error } = await supabaseAdmin.auth.getUser(token);

  if (error || !data.user) {
    console.log('[auth] token verify failed:', error?.message);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  // Fetch role from profiles
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('role, is_active')
    .eq('id', data.user.id)
    .single();

  if (profileError || !profile) {
    console.log('[auth] profile lookup failed:', {
      userId: data.user.id,
      profileError: profileError?.message,
    });
    return res.status(403).json({ error: 'Profile not found' });
  }

  if (!profile.is_active) {
    return res.status(403).json({ error: 'Account is suspended' });
  }

  req.user = {
    id: data.user.id,
    email: data.user.email!,
    role: profile.role,
  };

  next();
}

export function requireRole(...roles: AuthUser['role'][]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}