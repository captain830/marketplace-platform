import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  getVendorProducts,
  createVendorProduct,
  updateVendorProduct,
  deleteVendorProduct,
} from '../../api/vendor';
import type { VendorProduct } from '../../api/vendor';
import { getCategories } from '../../api/marketplace';
import { UploadButton } from '../../components/vendor/UploadButton';

export default function VendorProducts() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<VendorProduct | null>(null);
  const [creating, setCreating] = useState(false);

  const { data: products = [] as VendorProduct[], isLoading } = useQuery({
    queryKey: ['vendorProducts'],
    queryFn: getVendorProducts,
    staleTime: 30_000,
  });

  const { data: categories = [] as any[] } = useQuery({
  queryKey: ['categories'],
  queryFn: getCategories,
  staleTime: 5 * 60_000,
});

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteVendorProduct(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vendorProducts'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      toast.success('Product deleted');
    },
    onError: (e: Error) => toast.error(e.message || 'Delete failed'),
  });

  const toggleMut = useMutation({
    mutationFn: (p: VendorProduct) =>
      updateVendorProduct(p.id, { is_active: !p.is_active }),
    onSuccess: (_, p) => {
      qc.invalidateQueries({ queryKey: ['vendorProducts'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      toast.success(p.is_active ? 'Product unpublished' : 'Product published');
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Products</h1>
        <button
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm hover:opacity-90"
        >
          <Plus size={16} /> Add product
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-card border border-border rounded-md animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-lg">
          <p className="mb-3">No products yet.</p>
          <button
            onClick={() => setCreating(true)}
            className="text-primary hover:underline text-sm"
          >
            Add your first product
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto bg-card border border-border rounded-lg">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground bg-muted/50">
              <tr>
                <th className="text-left px-4 py-2">Product</th>
                <th className="text-left px-4 py-2">Price</th>
                <th className="text-left px-4 py-2">Stock</th>
                <th className="text-left px-4 py-2">Status</th>
                <th className="text-right px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-muted overflow-hidden shrink-0">
                        {p.primary_image && (
                          <img
                            src={p.primary_image.url}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium line-clamp-1">{p.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {p.category?.name ?? '—'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    KES {p.price.toLocaleString()}
                    {p.compare_at_price && (
                      <span className="text-xs text-muted-foreground line-through ml-2">
                        {p.compare_at_price.toLocaleString()}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {p.stock > 0 ? (
                      <span>{p.stock}</span>
                    ) : (
                      <span className="text-destructive">Out</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {p.is_active ? (
                      <span className="text-xs bg-success/10 text-success px-2 py-0.5 rounded-full">
                        Active
                      </span>
                    ) : (
                      <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => toggleMut.mutate(p)}
                        disabled={toggleMut.isPending}
                        className="p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                        title={p.is_active ? 'Unpublish' : 'Publish'}
                      >
                        {p.is_active ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                      <button
                        onClick={() => setEditing(p)}
                        className="p-1.5 text-muted-foreground hover:text-primary"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete "${p.name}"?`)) {
                            deleteMut.mutate(p.id);
                          }
                        }}
                        disabled={deleteMut.isPending}
                        className="p-1.5 text-muted-foreground hover:text-destructive disabled:opacity-40"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(creating || editing) && (
        <ProductModal
          product={editing}
          categories={categories}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function ProductModal({
  product,
  categories,
  onClose,
}: {
  product: VendorProduct | null;
  categories: any[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState('');
  const [imageUrl, setImageUrl] = useState(product?.primary_image?.url ?? '');

  const [form, setForm] = useState({
    name: product?.name ?? '',
    description: product?.description ?? '',
    category_id: product?.category?.id ?? '',
    price: product?.price?.toString() ?? '',
    compare_at_price: product?.compare_at_price?.toString() ?? '',
    stock: product?.stock?.toString() ?? '0',
    brand: product?.brand ?? '',
    sku: product?.sku ?? '',
    is_active: product?.is_active ?? true,
  });

  function update<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const saveMut = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = {
        name: form.name,
        description: form.description || undefined,
        category_id: form.category_id || null,
        price: Number(form.price),
        compare_at_price:
          form.compare_at_price && Number(form.compare_at_price) > 0
            ? Number(form.compare_at_price)
            : null,
        stock: Number(form.stock),
        brand: form.brand || undefined,
        sku: form.sku || undefined,
        is_active: form.is_active,
        image_url: imageUrl || undefined,
      };

      if (product) {
        return updateVendorProduct(product.id, payload);
      }
      return createVendorProduct(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vendorProducts'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      toast.success(product ? 'Product updated' : 'Product created');
      onClose();
    },
    onError: (e: Error) => {
      setError(e.message || 'Save failed');
      toast.error(e.message || 'Save failed');
    },
  });

  const flatCategories = categories.flatMap((c: any) => [
    { id: c.id, name: c.name },
    ...(c.children ?? []).map((ch: any) => ({ id: ch.id, name: `— ${ch.name}` })),
  ]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    saveMut.mutate();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
        <h2 className="text-lg font-bold mb-4">
          {product ? 'Edit product' : 'Add product'}
        </h2>

        {error && (
          <div className="mb-4 text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Category</label>
              <select
                value={form.category_id}
                onChange={(e) => update('category_id', e.target.value)}
                className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
              >
                <option value="">— None —</option>
                {flatCategories.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Brand</label>
              <input
                value={form.brand}
                onChange={(e) => update('brand', e.target.value)}
                className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Price (KES) *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => update('price', e.target.value)}
                className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">
                Compare price{' '}
                <span className="text-xs text-muted-foreground">(original)</span>
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.compare_at_price}
                onChange={(e) => update('compare_at_price', e.target.value)}
                placeholder="≥ price"
                className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
              />
              {form.compare_at_price &&
                form.price &&
                Number(form.compare_at_price) > 0 &&
                Number(form.compare_at_price) < Number(form.price) && (
                  <p className="text-xs text-destructive mt-1">Must be ≥ price</p>
                )}
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Stock *</label>
              <input
                type="number"
                required
                min="0"
                value={form.stock}
                onChange={(e) => update('stock', e.target.value)}
                className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">SKU</label>
            <input
              value={form.sku}
              onChange={(e) => update('sku', e.target.value)}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => update('is_active', e.target.checked)}
            />
            Published (visible in marketplace)
          </label>

          <div className="border border-border rounded-md p-3 space-y-2">
            <label className="text-sm font-medium block">Primary image</label>
            <div className="flex gap-2 items-center flex-wrap">
              <UploadButton
                bucket="product-images"
                label="Upload image"
                onUploaded={(url) => setImageUrl(url)}
              />
              <span className="text-xs text-muted-foreground">
                or paste URL below
              </span>
            </div>
            <input
              type="url"
              placeholder="https://..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-xs"
            />
            {imageUrl && (
              <img
                src={imageUrl}
                alt=""
                className="w-24 h-24 rounded-md object-cover border border-border"
              />
            )}
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm border border-border rounded-md hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveMut.isPending}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:opacity-90 disabled:opacity-60"
            >
              {saveMut.isPending && <Loader2 size={14} className="animate-spin" />}
              {saveMut.isPending
                ? 'Saving...'
                : product
                  ? 'Save changes'
                  : 'Create product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}