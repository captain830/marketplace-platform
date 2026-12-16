import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PriceTag } from './PriceTag';
import { StarRating } from './StarRating';
import { useAuth } from '../../hooks/useAuth';
import {
  addToWishlist,
  removeFromWishlist,
  getWishlist,
} from '../../api/marketplace';
import type { ProductListItem } from '../../types/marketplace';

export function ProductCard({
  product,
  isWishlisted: isWishlistedProp,
}: {
  product: ProductListItem;
  isWishlisted?: boolean;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const wishlistQ = useQuery({
    queryKey: ['wishlist'],
    queryFn: getWishlist,
    enabled: !!user,
  });

  const isWishlisted =
    isWishlistedProp ??
    wishlistQ.data?.some((w) => w.product_id === product.id) ??
    false;

  const addMut = useMutation({
    mutationFn: () => addToWishlist(product.id),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ['wishlist'] });
      const prev = qc.getQueryData<any[]>(['wishlist']);
      qc.setQueryData<any[]>(['wishlist'], (old) => [
        ...(old ?? []),
        {
          id: `temp-${product.id}`,
          product_id: product.id,
          created_at: new Date().toISOString(),
          product,
        },
      ]);
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(['wishlist'], ctx.prev);
      toast.error(e.message || 'Could not add to wishlist');
    },
  });

  const removeMut = useMutation({
    mutationFn: () => removeFromWishlist(product.id),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ['wishlist'] });
      const prev = qc.getQueryData<any[]>(['wishlist']);
      qc.setQueryData<any[]>(['wishlist'], (old) =>
        (old ?? []).filter((w) => w.product_id !== product.id)
      );
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(['wishlist'], ctx.prev);
      toast.error(e.message || 'Could not remove from wishlist');
    },
  });

  const imageUrl =
    product.primary_image?.url ??
    `https://placehold.co/600x600/E2E8F0/64748B?text=${encodeURIComponent(
      product.name.slice(0, 20)
    )}`;

  const outOfStock = product.stock <= 0;

  return (
    <div className="group bg-card border border-border rounded-lg overflow-hidden hover:shadow-md transition-shadow">
      <div className="relative">
        <Link to={`/products/${product.slug}`} className="block">
          <div className="aspect-square bg-muted overflow-hidden">
            <img
              src={imageUrl}
              alt={product.primary_image?.alt ?? product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              loading="lazy"
            />
          </div>
        </Link>

        {product.is_featured && (
          <span className="absolute top-2 left-2 text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded font-medium">
            Featured
          </span>
        )}

        {outOfStock && (
          <span className="absolute top-2 right-2 text-[10px] bg-destructive text-destructive-foreground px-2 py-0.5 rounded font-medium">
            Out of stock
          </span>
        )}

        {user && (
          <button
            type="button"
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            onClick={(e) => {
              e.preventDefault();
              if (isWishlisted) removeMut.mutate();
              else addMut.mutate();
            }}
            className={`absolute bottom-2 right-2 rounded-full p-2 border transition ${
              isWishlisted
                ? 'bg-destructive border-destructive text-white scale-110 shadow-md'
                : 'bg-card/90 backdrop-blur border-border hover:bg-card'
            }`}
          >
            <Heart
              size={16}
              className={isWishlisted ? 'fill-white text-white' : 'text-muted-foreground'}
            />
          </button>
        )}
      </div>

      <div className="p-3 space-y-1.5">
        <Link to={`/products/${product.slug}`}>
          <h3 className="text-sm font-medium text-foreground line-clamp-2 hover:text-primary">
            {product.name}
          </h3>
        </Link>

        {product.store && (
          <Link
            to={`/stores/${product.store.slug}`}
            className="text-xs text-muted-foreground hover:text-primary block truncate"
          >
            {product.store.name}
          </Link>
        )}

        <PriceTag
          price={product.price}
          compareAt={product.compare_at_price}
          currency={product.currency}
        />

        <StarRating value={product.rating_avg} count={product.rating_count} />
      </div>
    </div>
  );
}