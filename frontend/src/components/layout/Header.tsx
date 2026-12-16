import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Search, Heart, User, LogOut, Menu, X, ShoppingCart } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import { getCategories } from '../../api/marketplace';
import { getCart } from '../../api/cart';

export function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
    staleTime: 5 * 60 * 1000,
  });

  const { data: cart } = useQuery({
    queryKey: ['cart'],
    queryFn: getCart,
    enabled: !!user,
  });

  const cartCount = cart?.items?.reduce((sum, it) => sum + it.quantity, 0) ?? 0;

  function onSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigate(`/products?q=${encodeURIComponent(search.trim())}`);
  }

  return (
    <header className="border-b border-border bg-card sticky top-0 z-40">
      <div className="container flex items-center gap-4 h-16">
        <button
          className="md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <Link to="/" className="text-xl font-bold text-primary shrink-0">
          Marketplace
        </Link>

        <form onSubmit={onSearchSubmit} className="hidden md:flex flex-1 max-w-xl">
          <div className="relative w-full">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="text"
              placeholder="Search products, brands, stores..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-3">
          <Link
            to="/wishlist"
            className="text-foreground hover:text-primary"
            aria-label="Wishlist"
          >
            <Heart size={20} />
          </Link>

          <Link
            to="/cart"
            className="text-foreground hover:text-primary relative"
            aria-label={`Cart (${cartCount} items)`}
          >
            <ShoppingCart size={20} />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 text-[10px] font-bold bg-destructive text-destructive-foreground rounded-full flex items-center justify-center">
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2 text-sm text-foreground hover:text-primary"
              >
                <User size={20} />
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {user.email}
                </span>
              </button>

              {userMenuOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-56 bg-card border border-border rounded-md shadow-lg py-1 z-50"
                  onMouseLeave={() => setUserMenuOpen(false)}
                >
                  <div className="px-3 py-2 text-xs text-muted-foreground border-b border-border">
                    Signed in as{' '}
                    <span className="block text-foreground font-medium truncate">
                      {user.email}
                    </span>
                  </div>

                  <Link
                    to="/orders"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-3 py-2 text-sm hover:bg-muted"
                  >
                    My orders
                  </Link>

                  <Link
                    to="/wishlist"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-3 py-2 text-sm hover:bg-muted"
                  >
                    Wishlist
                  </Link>

                  <Link
                    to="/vendor"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-3 py-2 text-sm hover:bg-muted"
                  >
                    {user.role === 'customer' ? 'Become a vendor' : 'Vendor Dashboard'}
                  </Link>

                  {['admin', 'super_admin'].includes(user.role) && (
                    <>
                      <Link
                        to="/admin/vendors"
                        onClick={() => setUserMenuOpen(false)}
                        className="block px-3 py-2 text-sm hover:bg-muted"
                      >
                        Admin · Vendors
                      </Link>
                      <Link
                        to="/admin/revenue"
                        onClick={() => setUserMenuOpen(false)}
                        className="block px-3 py-2 text-sm hover:bg-muted"
                      >
                        Admin · Revenue
                      </Link>
                    </>
                  )}

                  <button
                    onClick={async () => {
                      await logout();
                      setUserMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-muted flex items-center gap-2 border-t border-border mt-1"
                  >
                    <LogOut size={14} /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="text-sm text-foreground hover:text-primary">
                Sign in
              </Link>
              <Link
                to="/register"
                className="text-sm bg-primary text-primary-foreground px-3 py-1.5 rounded-md hover:opacity-90"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>

      <nav className="hidden md:block border-t border-border bg-background/60">
        <div className="container flex items-center gap-5 h-10 overflow-x-auto scrollbar-thin">
          <NavLink
            to="/products"
            end
            className={({ isActive }) =>
              `text-xs font-medium whitespace-nowrap ${
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`
            }
          >
            All products
          </NavLink>
          {categories.map((cat) => (
            <NavLink
              key={cat.id}
              to={`/products?category=${cat.slug}`}
              className="text-xs font-medium whitespace-nowrap text-muted-foreground hover:text-foreground"
            >
              {cat.name}
            </NavLink>
          ))}
        </div>
      </nav>

      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-card px-4 py-3 space-y-2">
          <form onSubmit={onSearchSubmit} className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-border rounded-md bg-background text-sm"
            />
          </form>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link
              to="/products"
              onClick={() => setMobileOpen(false)}
              className="text-xs bg-muted px-3 py-1.5 rounded-full"
            >
              All products
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                to={`/products?category=${c.slug}`}
                onClick={() => setMobileOpen(false)}
                className="text-xs bg-muted px-3 py-1.5 rounded-full"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}