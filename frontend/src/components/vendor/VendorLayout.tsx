import { NavLink, Outlet, Link } from 'react-router-dom';
import { LayoutDashboard, Package, Store, Settings, ArrowLeft, ClipboardList, Crown, Star, Wallet, BarChart3 } from 'lucide-react';

const navItems = [
  { to: '/vendor', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/vendor/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/vendor/orders', label: 'Orders', icon: ClipboardList },
  { to: '/vendor/products', label: 'Products', icon: Package },
  { to: '/vendor/wallet', label: 'Wallet', icon: Wallet },
  { to: '/vendor/subscription', label: 'Subscription', icon: Crown },
  { to: '/vendor/featured', label: 'Featured', icon: Star },
  { to: '/vendor/store', label: 'Store', icon: Store },
  { to: '/vendor/settings', label: 'Settings', icon: Settings },
];

export function VendorLayout() {
  return (
    <div className="min-h-screen flex bg-background">
      <aside className="w-56 bg-card border-r border-border hidden md:block">
        <div className="p-4 border-b border-border">
          <Link
            to="/"
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
          >
            <ArrowLeft size={14} /> Back to marketplace
          </Link>
          <div className="mt-2 font-bold text-primary">Vendor Panel</div>
        </div>
        <nav className="p-2 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-md text-sm ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-foreground hover:bg-muted'
                }`
              }
            >
              <item.icon size={16} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="md:hidden border-b border-border bg-card p-3 flex gap-2 overflow-x-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `text-xs px-3 py-1.5 rounded-full border whitespace-nowrap ${
                  isActive
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-border'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </header>
        <main className="p-4 md:p-6 max-w-6xl mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}