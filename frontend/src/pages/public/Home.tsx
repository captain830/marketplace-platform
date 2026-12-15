import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ShoppingBag, Truck, ShieldCheck } from 'lucide-react';
import { getProducts, getCategories } from '../../api/marketplace';
import { ProductCard } from '../../components/shared/ProductCard';

export default function Home() {
  const { data: featured } = useQuery({
    queryKey: ['products', 'featured'],
    queryFn: () => getProducts({ featured: true, limit: 8 }),
  });

  const { data: newest } = useQuery({
    queryKey: ['products', 'newest'],
    queryFn: () => getProducts({ sort: 'newest', limit: 8 }),
  });

  const { data: popular } = useQuery({
    queryKey: ['products', 'popular'],
    queryFn: () => getProducts({ sort: 'popular', limit: 4 }),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary to-accent text-primary-foreground">
        <div className="container py-16 md:py-24">
          <div className="max-w-2xl">
            <h1 className="text-3xl md:text-5xl font-bold mb-4">
              Everything you need, from vendors you trust
            </h1>
            <p className="text-base md:text-lg opacity-90 mb-6">
              Shop across thousands of products from independent stores —
              all in one marketplace.
            </p>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 bg-background text-primary font-medium px-5 py-2.5 rounded-md hover:opacity-90"
            >
              Start shopping <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Trust badges */}
      <section className="border-b border-border">
        <div className="container py-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="flex items-center gap-3">
            <Truck size={20} className="text-primary" />
            <span>Fast delivery across Kenya</span>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck size={20} className="text-primary" />
            <span>Secure M-Pesa & card payments</span>
          </div>
          <div className="flex items-center gap-3">
            <ShoppingBag size={20} className="text-primary" />
            <span>Verified vendors, quality products</span>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container py-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">Shop by category</h2>
          <Link to="/products" className="text-sm text-primary hover:underline">
            View all
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/products?category=${cat.slug}`}
              className="bg-card border border-border rounded-lg p-4 text-center hover:border-primary transition-colors"
            >
              <div className="text-sm font-medium text-foreground">{cat.name}</div>
              <div className="text-xs text-muted-foreground mt-1">
                {cat.children?.length ? `${cat.children.length} subcategories` : 'Explore'}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="container py-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">Featured products</h2>
          <Link
            to="/products?featured=true"
            className="text-sm text-primary hover:underline"
          >
            View all
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {(featured?.items ?? []).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* New arrivals */}
      <section className="container py-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">New arrivals</h2>
          <Link to="/products" className="text-sm text-primary hover:underline">
            View all
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {(newest?.items ?? []).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Popular */}
      {popular && popular.items.length > 0 && (
        <section className="container py-10">
          <h2 className="text-xl font-bold mb-6">Popular this week</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {popular.items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}