import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';
import { ok, fail } from '../utils/http';
import { STORAGE_BUCKETS, ensureBucketExists } from '../config/storage';

const router = Router();
router.use(requireAuth);

const signSchema = z.object({
  bucket: z.enum([
    STORAGE_BUCKETS.PRODUCT_IMAGES,
    STORAGE_BUCKETS.STORE_ASSETS,
    STORAGE_BUCKETS.VENDOR_DOCS,
  ]),
  filename: z.string().min(1).max(200),
});

// POST /api/uploads/sign — returns signed URL for direct upload from browser
router.post('/sign', async (req, res) => {
  const parsed = signSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 'Invalid upload request', 400);

  const { bucket, filename } = parsed.data;
  await ensureBucketExists(bucket, true);

  const ext = filename.split('.').pop() || 'bin';
  const path = `${req.user!.id}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;

  const { data, error } = await supabaseAdmin.storage
    .from(bucket)
    .createSignedUploadUrl(path);

  if (error || !data) {
    return fail(res, error?.message ?? 'Could not create upload URL', 500);
  }

  // Public URL (works because bucket is public)
  const { data: publicUrlData } = supabaseAdmin.storage
    .from(bucket)
    .getPublicUrl(path);

  return ok(res, {
    upload_url: data.signedUrl,
    token: data.token,
    path,
    public_url: publicUrlData.publicUrl,
    bucket,
  });
});

export default router;