import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Store as StoreIcon } from 'lucide-react';
import { getStoreBySlug } from '../../api/marketplace';
import { ProductCard } from '../../components/shared/ProductCard';
import { usePageTitle } from '../../hooks/usePageTitle';

export default function StorePage() {
  const { slug } = useParams<{ slug: string }>();

  const { data, isLoading, error } = useQuery({
    queryKey: ['store', slug],
    queryFn: () => getStoreBySlug(slug!),
    enabled: !!slug,
  });

  // ✅ Rules of Hooks: call unconditionally at the top
  usePageTitle(data?.store.name);

  if (isLoading) {
    return (
      <div className="container py-10">
        <div className="h-48 bg-muted rounded-lg animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container py-20 text-center">
        <p className="text-muted-foreground mb-4">Store not found.</p>
        <Link to="/" className="text-primary hover:underline">
          Back home
        </Link>
      </div>
    );
  }

  const { store, products } = data;

  return (
    <div>
      <div className="relative h-40 md:h-56 bg-gradient-to-br from-primary to-accent overflow-hidden">
        {store.banner_url && (
          <img
            src={store.banner_url}
            alt={store.name}
            className="w-full h-full object-cover opacity-60"
          />
        )}
      </div>

      <div className="container -mt-10 relative">
        <div className="bg-card border border-border rounded-lg p-4 flex items-center gap-4">
          <div className="w-16 h-16 rounded-md overflow-hidden bg-muted flex items-center justify-center shrink-0">
            {store.logo_url ? (
              <img src={store.logo_url} alt={store.name} className="w-full h-full object-cover" />
            ) : (
              <StoreIcon size={28} className="text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="text-lg md:text-xl font-bold">{store.name}</h1>
            {store.city && (
              <div className="text-xs text-muted-foreground">{store.city}</div>
            )}
          </div>
        </div>
      </div>

      {store.description && (
        <div className="container mt-4">
          <p className="text-sm text-muted-foreground max-w-2xl">{store.description}</p>
        </div>
      )}

      <div className="container py-8">
        <h2 className="text-lg font-bold mb-4">
          Products ({products.length})
        </h2>
        {products.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            This store hasn't listed any products yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}