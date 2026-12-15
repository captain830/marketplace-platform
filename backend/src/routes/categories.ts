import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { ok, fail } from '../utils/http';

const router = Router();

// GET /api/categories — hierarchical tree of active categories
router.get('/', async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from('categories')
    .select('id, name, slug, description, image_url, parent_id, sort_order')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) return fail(res, error.message, 500);

  const rows = data ?? [];
  const parents = rows.filter((c) => !c.parent_id);
  const children = rows.filter((c) => c.parent_id);

  const tree = parents.map((p) => ({
    ...p,
    children: children.filter((c) => c.parent_id === p.id),
  }));

  return ok(res, tree);
});

// GET /api/categories/:slug
router.get('/:slug', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('categories')
    .select('id, name, slug, description, image_url, parent_id')
    .eq('slug', req.params.slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!data) return fail(res, 'Category not found', 404);
  return ok(res, data);
});

export default router;