import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Filter, X } from 'lucide-react';
import { getCategories, getProducts } from '../../api/marketplace';
import { ProductCard } from '../../components/shared/ProductCard';
import { usePageTitle } from '../../hooks/usePageTitle';

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(params.get('q') ?? '');

  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const sort = params.get('sort') ?? 'newest';
  const inStock = params.get('in_stock') === 'true';
  const minPrice = params.get('min_price') ?? '';
  const maxPrice = params.get('max_price') ?? '';
  const page = Number(params.get('page') ?? '1');

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const queryObj: any = {
    q: q || undefined,
    category: category || undefined,
    sort,
    page,
    limit: 12,
  };
  if (inStock) queryObj.in_stock = true;
  if (minPrice) queryObj.min_price = Number(minPrice);
  if (maxPrice) queryObj.max_price = Number(maxPrice);

  const { data, isLoading } = useQuery({
  queryKey: ['products', queryObj],
  queryFn: () => getProducts(queryObj),
  placeholderData: (prev) => prev,
});

  function updateParam(key: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value === null || value === '') next.delete(key);
    else next.set(key, value);
    next.delete('page');
    setParams(next);
  }

  function clearAll() {
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    setParams(next);
  }
usePageTitle(
  q ? `Search: ${q}` : category ? `Category: ${category}` : 'Products'
);
  const totalPages = data ? Math.ceil(data.total / data.limit) : 0;
  const hasActiveFilters = Boolean(category || inStock || minPrice || maxPrice);

  return (
    <div className="container py-6">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl md:text-2xl font-bold">
            {q ? `Results for "${q}"` : 'All products'}
          </h1>
          {data && (
            <p className="text-sm text-muted-foreground">
              {data.total} product{data.total === 1 ? '' : 's'} found
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            className="md:hidden inline-flex items-center gap-1 text-sm border border-border px-3 py-2 rounded-md"
            onClick={() => setMobileFiltersOpen(true)}
          >
            <Filter size={14} /> Filters
          </button>
          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="text-sm border border-border rounded-md px-3 py-2 bg-background"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="popular">Most popular</option>
            <option value="rating">Highest rated</option>
          </select>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Sidebar */}
        <aside
          className={`
            ${
              mobileFiltersOpen
                ? 'fixed inset-0 z-50 bg-card overflow-y-auto p-4'
                : 'hidden'
            }
            md:block md:static md:bg-transparent md:p-0 md:w-64 md:shrink-0 md:overflow-visible
          `}
        >
          <div className="md:hidden flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold">Filters</h3>
            <button onClick={() => setMobileFiltersOpen(false)}>
              <X size={20} />
            </button>
          </div>

          <div className="space-y-6">
            {/* Search */}
            <div>
              <h4 className="text-sm font-medium mb-2">Search</h4>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') updateParam('q', searchInput);
                }}
                placeholder="Search..."
                className="w-full text-sm border border-border rounded-md px-3 py-2 bg-background"
              />
            </div>

            {/* Categories */}
            <div>
              <h4 className="text-sm font-medium mb-2">Categories</h4>
              <ul className="space-y-1">
                <li>
                  <button
                    onClick={() => updateParam('category', null)}
                    className={`text-sm ${
                      !category ? 'text-primary font-medium' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    All
                  </button>
                </li>
                {categories.map((c) => (
                  <li key={c.id}>
                    <button
                      onClick={() => updateParam('category', c.slug)}
                      className={`text-sm ${
                        category === c.slug
                          ? 'text-primary font-medium'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {c.name}
                    </button>
                    {c.children && c.children.length > 0 && (
                      <ul className="pl-4 mt-1 space-y-1">
                        {c.children.map((ch) => (
                          <li key={ch.id}>
                            <button
                              onClick={() => updateParam('category', ch.slug)}
                              className={`text-sm ${
                                category === ch.slug
                                  ? 'text-primary font-medium'
                                  : 'text-muted-foreground hover:text-foreground'
                              }`}
                            >
                              {ch.name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Price */}
            <div>
              <h4 className="text-sm font-medium mb-2">Price range (KES)</h4>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => updateParam('min_price', e.target.value)}
                  className="w-full text-sm border border-border rounded-md px-2 py-1.5 bg-background"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => updateParam('max_price', e.target.value)}
                  className="w-full text-sm border border-border rounded-md px-2 py-1.5 bg-background"
                />
              </div>
            </div>

            {/* In stock */}
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) =>
                  updateParam('in_stock', e.target.checked ? 'true' : null)
                }
              />
              In stock only
            </label>

            {hasActiveFilters && (
              <button
                onClick={clearAll}
                className="text-sm text-primary hover:underline"
              >
                Clear all filters
              </button>
            )}

            <button
              className="md:hidden w-full bg-primary text-primary-foreground py-2 rounded-md"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Apply filters
            </button>
          </div>
        </aside>

        {/* Grid */}
        <div className="flex-1 min-w-0">
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-card border border-border rounded-lg h-64 animate-pulse"
                />
              ))}
            </div>
          ) : !data || data.items.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground">
              <p className="mb-2">No products match your filters.</p>
              <button
                onClick={clearAll}
                className="text-primary hover:underline text-sm"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {data.items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    disabled={page <= 1}
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.set('page', String(page - 1));
                      setParams(next);
                    }}
                    className="px-3 py-1.5 text-sm border border-border rounded-md disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.set('page', String(page + 1));
                      setParams(next);
                    }}
                    className="px-3 py-1.5 text-sm border border-border rounded-md disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}