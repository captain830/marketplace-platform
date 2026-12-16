import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  Heart,
  Store,
  Package,
  ShieldCheck,
  Truck,
  ShoppingCart,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getProductBySlug,
  addToWishlist,
  removeFromWishlist,
  getWishlist,
} from '../../api/marketplace';
import { PriceTag } from '../../components/shared/PriceTag';
import { StarRating } from '../../components/shared/StarRating';
import { ProductCard } from '../../components/shared/ProductCard';
import { useAuth } from '../../hooks/useAuth';
import { addToCart } from '../../api/cart';
import { ProductReviews } from '../../components/shared/ProductReviews';
import { usePageTitle } from '../../hooks/usePageTitle';

export default function ProductDetails() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const { data, isLoading, error } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => getProductBySlug(slug!),
    enabled: !!slug,
  });

  // ✅ Rules of Hooks: must be called unconditionally, at the top
  usePageTitle(data?.product.name);

  const wishlistQ = useQuery({
    queryKey: ['wishlist'],
    queryFn: getWishlist,
    enabled: !!user,
  });

  const isWishlisted =
    wishlistQ.data?.some((w) => w.product_id === data?.product.id) ?? false;

  const addToCartMut = useMutation({
    mutationFn: () => addToCart(data!.product.id, quantity),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ['cart'] });
      const prev = qc.getQueryData(['cart']);
      if (data?.product) {
        const { optimisticAddToCartCache } = await import('../../api/cart');
        optimisticAddToCartCache(
          qc,
          {
            id: data.product.id,
            name: data.product.name,
            slug: data.product.slug,
            price: data.product.price,
            compare_at_price: data.product.compare_at_price,
            currency: data.product.currency,
            stock: data.product.stock,
            is_active: true,
            store: data.product.store
              ? {
                  id: data.product.store.id,
                  name: data.product.store.name,
                  slug: data.product.store.slug,
                  status: data.product.store.status,
                  vendor_id: '',
                }
              : null,
            primary_image: data.product.images[0] ?? null,
          },
          quantity
        );
      }
      return { prev };
    },
    onSuccess: () => {
      toast.success(`Added to cart: ${data!.product.name}`, {
        action: { label: 'View cart', onClick: () => navigate('/cart') },
      });
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(['cart'], ctx.prev);
      toast.error(e.message || 'Could not add to cart');
    },
  });

  function buyNow() {
    addToCartMut.mutate(undefined, {
      onSuccess: () => navigate('/checkout'),
    });
  }

  const addWishMut = useMutation({
    mutationFn: () => addToWishlist(data!.product.id),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ['wishlist'] });
      const prev = qc.getQueryData<any[]>(['wishlist']);
      qc.setQueryData<any[]>(['wishlist'], (old) => [
        ...(old ?? []),
        {
          id: `temp-${data!.product.id}`,
          product_id: data!.product.id,
          created_at: new Date().toISOString(),
          product: data!.product,
        },
      ]);
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(['wishlist'], ctx.prev);
      toast.error(e.message || 'Could not add to wishlist');
    },
    onSuccess: () => toast.success('Added to wishlist'),
  });

  const removeWishMut = useMutation({
    mutationFn: () => removeFromWishlist(data!.product.id),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ['wishlist'] });
      const prev = qc.getQueryData<any[]>(['wishlist']);
      qc.setQueryData<any[]>(['wishlist'], (old) =>
        (old ?? []).filter((w) => w.product_id !== data!.product.id)
      );
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(['wishlist'], ctx.prev);
      toast.error(e.message || 'Could not remove from wishlist');
    },
    onSuccess: () => toast.success('Removed from wishlist'),
  });

  if (isLoading) {
    return (
      <div className="container py-10">
        <div className="bg-card border border-border rounded-lg h-96 animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container py-20 text-center">
        <p className="text-muted-foreground mb-4">Product not found.</p>
        <Link to="/products" className="text-primary hover:underline">
          Back to products
        </Link>
      </div>
    );
  }

  const { product, related } = data;

  const images = product.images.length
    ? product.images
    : [
        {
          url: `https://placehold.co/600x600/E2E8F0/64748B?text=${encodeURIComponent(
            product.name
          )}`,
          alt: product.name,
          is_primary: true,
        },
      ];

  const currentImage = images[selectedImage] ?? images[0];
  const outOfStock = product.stock <= 0;

  return (
    <div className="container py-6">
      <nav className="text-xs text-muted-foreground mb-4 flex items-center gap-1 flex-wrap">
        <Link to="/" className="hover:text-primary">Home</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-primary">Products</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              to={`/products?category=${product.category.slug}`}
              className="hover:text-primary"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-foreground">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <div className="aspect-square bg-muted rounded-lg overflow-hidden border border-border">
            <img
              src={currentImage.url}
              alt={currentImage.alt ?? product.name}
              className="w-full h-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 mt-3 overflow-x-auto">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`w-16 h-16 rounded-md overflow-hidden border-2 ${
                    i === selectedImage ? 'border-primary' : 'border-border'
                  }`}
                >
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">
              {product.name}
            </h1>
            <div className="mt-2 flex items-center gap-3">
              <StarRating value={product.rating_avg} count={product.rating_count} />
              {product.brand && (
                <span className="text-sm text-muted-foreground">
                  Brand: <span className="text-foreground">{product.brand}</span>
                </span>
              )}
            </div>
          </div>

          <PriceTag
            price={product.price}
            compareAt={product.compare_at_price}
            currency={product.currency}
          />

          <div className="flex items-center gap-2 text-sm">
            {outOfStock ? (
              <span className="text-destructive font-medium">Out of stock</span>
            ) : (
              <span className="text-success font-medium">
                In stock ({product.stock} available)
              </span>
            )}
          </div>

          {product.description && (
            <p className="text-sm text-muted-foreground leading-relaxed">
              {product.description}
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
            <div className="flex items-center border border-border rounded-md overflow-hidden">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2 hover:bg-muted"
              >
                −
              </button>
              <span className="px-4 py-2 text-sm min-w-[2.5rem] text-center">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                className="px-3 py-2 hover:bg-muted"
              >
                +
              </button>
            </div>

            <button
              disabled={outOfStock || addToCartMut.isPending}
              onClick={() => addToCartMut.mutate()}
              className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50 flex-1"
            >
              <ShoppingCart size={16} />
              {addToCartMut.isPending
                ? 'Adding...'
                : outOfStock
                  ? 'Out of stock'
                  : 'Add to cart'}
            </button>

            <button
              disabled={outOfStock || addToCartMut.isPending}
              onClick={buyNow}
              className="inline-flex items-center justify-center border border-primary text-primary px-5 py-2.5 rounded-md text-sm font-medium hover:bg-primary/5 disabled:opacity-50"
            >
              Buy now
            </button>

            {user && (
              <button
                onClick={() =>
                  isWishlisted ? removeWishMut.mutate() : addWishMut.mutate()
                }
                disabled={addWishMut.isPending || removeWishMut.isPending}
                className="inline-flex items-center gap-2 border border-border px-4 py-2 rounded-md text-sm hover:bg-muted disabled:opacity-50"
              >
                <Heart
                  size={16}
                  className={isWishlisted ? 'fill-destructive text-destructive' : ''}
                />
                {isWishlisted ? 'Wishlisted' : 'Wishlist'}
              </button>
            )}
          </div>

          {product.sku && (
            <div className="text-xs text-muted-foreground">SKU: {product.sku}</div>
          )}

          {product.store && (
            <div className="bg-card border border-border rounded-lg p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Store size={20} className="text-primary" />
                <div>
                  <div className="text-sm font-medium">{product.store.name}</div>
                  {product.store.city && (
                    <div className="text-xs text-muted-foreground">
                      {product.store.city}
                    </div>
                  )}
                </div>
              </div>
              <Link
                to={`/stores/${product.store.slug}`}
                className="text-sm text-primary hover:underline"
              >
                Visit store
              </Link>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Truck size={16} className="text-primary" /> Delivery across Kenya
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-primary" /> Secure payment
            </div>
            <div className="flex items-center gap-2">
              <Package size={16} className="text-primary" /> Verified seller
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-xl font-bold mb-4">Related products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Customer reviews */}
      <ProductReviews productId={product.id} />
    </div>
  );
}