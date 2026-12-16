import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';
import { ok, fail } from '../utils/http';

const router = Router();
router.use(requireAuth);

// GET /api/notifications
router.get('/', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .select('*')
    .eq('user_id', req.user!.id)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) return fail(res, error.message, 500);
  const unread = (data ?? []).filter((n) => !n.is_read).length;
  return ok(res, { items: data ?? [], unread });
});

// POST /api/notifications/:id/read
router.post('/:id/read', async (req, res) => {
  const { error } = await supabaseAdmin
    .from('notifications')
    .update({ is_read: true })
    .eq('id', req.params.id)
    .eq('user_id', req.user!.id);

  if (error) return fail(res, error.message, 500);
  return ok(res, { read: true });
});

// POST /api/notifications/read-all
router.post('/read-all', async (req, res) => {
  const { error } = await supabaseAdmin
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', req.user!.id)
    .eq('is_read', false);

  if (error) return fail(res, error.message, 500);
  return ok(res, { read: true });
});

export default router;