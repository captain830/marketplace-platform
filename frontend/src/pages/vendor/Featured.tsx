import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Star, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getVendorProducts } from '../../api/vendor';
import { getVendorFeatured, purchaseFeatured } from '../../api/revenue';

const PLACEMENTS = [
  { code: 'home', label: 'Homepage' },
  { code: 'category', label: 'Category page' },
  { code: 'search', label: 'Search results' },
] as const;

const PRICING: Record<string, number> = {
  home: 500,
  category: 300,
  search: 200,
};

export default function Featured() {
  const qc = useQueryClient();
  const [productId, setProductId] = useState('');
  const [placement, setPlacement] = useState<'home' | 'category' | 'search'>('home');
  const [days, setDays] = useState(7);

  const { data: products = [] } = useQuery({
    queryKey: ['vendorProducts'],
    queryFn: getVendorProducts,
  });

  const { data: featured = [], isLoading } = useQuery({
    queryKey: ['vendorFeatured'],
    queryFn: getVendorFeatured,
  });

  const amount = PRICING[placement] * days;

  const purchaseMut = useMutation({
    mutationFn: () =>
      purchaseFeatured({ product_id: productId, placement, days, amount }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vendorFeatured'] });
      toast.success('Featured listing created — pending payment');
      setProductId('');
    },
    onError: (e: Error) => toast.error(e.message || 'Purchase failed'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Featured Listings</h1>
        <p className="text-sm text-muted-foreground">
          Pay to boost your products to premium placements across the marketplace.
        </p>
      </div>

      <div className="bg-card border border-border rounded-lg p-4 space-y-4">
        <h2 className="font-semibold">New featured listing</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">Product</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            >
              <option value="">— Select a product —</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Placement</label>
            <select
              value={placement}
              onChange={(e) => setPlacement(e.target.value as any)}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            >
              {PLACEMENTS.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.label} — KES {PRICING[p.code]}/day
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Days</label>
            <input
              type="number"
              min={1}
              max={90}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-4">
          <div>
            <div className="text-xs text-muted-foreground">Total cost</div>
            <div className="text-2xl font-bold">KES {amount.toLocaleString()}</div>
          </div>
          <button
            onClick={() => purchaseMut.mutate()}
            disabled={!productId || purchaseMut.isPending}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            {purchaseMut.isPending && <Loader2 size={14} className="animate-spin" />}
            {purchaseMut.isPending ? 'Creating...' : 'Create featured listing'}
          </button>
        </div>
      </div>

      <div>
        <h2 className="font-semibold mb-3">Your featured listings</h2>
        {isLoading ? (
          <div className="h-40 bg-card border border-border rounded-lg animate-pulse" />
        ) : featured.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
            No featured listings yet.
          </div>
        ) : (
          <div className="space-y-3">
            {featured.map((f) => (
              <div
                key={f.id}
                className="bg-card border border-border rounded-lg p-4 flex items-center gap-4"
              >
                <div className="w-16 h-16 rounded bg-muted overflow-hidden shrink-0">
                  {f.product?.images?.[0] && (
                    <img
                      src={f.product.images[0].url}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm">{f.product?.name ?? '—'}</div>
                  <div className="text-xs text-muted-foreground">
                    {f.placement} · {new Date(f.starts_at).toLocaleDateString()} →{' '}
                    {new Date(f.ends_at).toLocaleDateString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium">
                    KES {f.amount.toLocaleString()}
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      f.status === 'active'
                        ? 'bg-success/10 text-success'
                        : f.status === 'pending'
                          ? 'bg-warning/10 text-warning'
                          : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {f.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}