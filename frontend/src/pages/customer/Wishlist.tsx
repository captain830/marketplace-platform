import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getWishlist, removeFromWishlist } from '../../api/marketplace';
import { PriceTag } from '../../components/shared/PriceTag';

export default function Wishlist() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: getWishlist,
  });

  const removeMut = useMutation({
    mutationFn: (productId: string) => removeFromWishlist(productId),
    onMutate: async (productId: string) => {
      // Cancel refetches so they don't overwrite our optimistic update
      await qc.cancelQueries({ queryKey: ['wishlist'] });
      const prev = qc.getQueryData<any[]>(['wishlist']);

      // Immediately remove the item from cache — 0ms, no waiting
      qc.setQueryData<any[]>(['wishlist'], (old) =>
        (old ?? []).filter((w) => w.product_id !== productId)
      );

      return { prev };
    },
    onError: (e: Error, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(['wishlist'], ctx.prev);
      toast.error(e.message || 'Could not remove from wishlist');
    },
    onSuccess: () => toast.success('Removed from wishlist'),
  });

  return (
    <div className="container py-6">
      <h1 className="text-xl md:text-2xl font-bold mb-6">My wishlist</h1>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card border border-border rounded-lg h-24 animate-pulse" />
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="mb-4">Your wishlist is empty.</p>
          <Link to="/products" className="text-primary hover:underline">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {data.map((it) => {
            if (!it.product) return null;
            const p = it.product;
            return (
              <div
                key={it.id}
                className="bg-card border border-border rounded-lg p-3 flex items-center gap-4"
              >
                <Link to={`/products/${p.slug}`} className="shrink-0">
                  <div className="w-20 h-20 rounded-md bg-muted overflow-hidden">
                    <img
                      src={
                        p.primary_image?.url ??
                        'https://placehold.co/200x200/E2E8F0/64748B?text=No+Image'
                      }
                      alt={p.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </Link>
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/products/${p.slug}`}
                    className="text-sm font-medium hover:text-primary line-clamp-1"
                  >
                    {p.name}
                  </Link>
                  {p.store && (
                    <Link
                      to={`/stores/${p.store.slug}`}
                      className="text-xs text-muted-foreground hover:text-primary block"
                    >
                      {p.store.name}
                    </Link>
                  )}
                  <div className="mt-1">
                    <PriceTag
                      price={p.price}
                      compareAt={p.compare_at_price}
                      currency={p.currency}
                    />
                  </div>
                </div>
                <button
                  onClick={() => removeMut.mutate(p.id)}
                  disabled={removeMut.isPending}
                  className="text-muted-foreground hover:text-destructive p-2 disabled:opacity-40 transition"
                  aria-label="Remove from wishlist"
                  title="Remove from wishlist"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}