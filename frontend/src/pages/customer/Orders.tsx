import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Package } from 'lucide-react';
import { getOrders } from '../../api/orders';

const STATUS_COLORS: Record<string, string> = {
  pending_payment: 'bg-warning/10 text-warning',
  paid: 'bg-primary/10 text-primary',
  processing: 'bg-primary/10 text-primary',
  completed: 'bg-success/10 text-success',
  cancelled: 'bg-destructive/10 text-destructive',
  refunded: 'bg-muted text-muted-foreground',
};

export default function Orders() {
  const { data, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => getOrders(1, 50),
  });

  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="h-40 bg-card border border-border rounded-lg animate-pulse" />
      </div>
    );
  }

  const items = data?.items ?? [];
  if (items.length === 0) {
    return (
      <div className="container py-16 text-center">
        <Package size={48} className="mx-auto text-muted-foreground mb-4" />
        <h1 className="text-xl font-bold mb-2">No orders yet</h1>
        <p className="text-muted-foreground mb-6">Orders you place will appear here.</p>
        <Link to="/products" className="text-primary hover:underline">Start shopping</Link>
      </div>
    );
  }

  return (
    <div className="container py-6">
      <h1 className="text-2xl font-bold mb-6">My Orders</h1>
      <div className="space-y-3">
        {items.map((o) => (
          <Link
            key={o.id}
            to={`/orders/${o.id}`}
            className="block bg-card border border-border rounded-lg p-4 hover:border-primary transition-colors"
          >
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <div className="font-semibold text-sm">{o.order_number}</div>
                <div className="text-xs text-muted-foreground">
                  {new Date(o.created_at).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-semibold">KES {o.total.toLocaleString()}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    STATUS_COLORS[o.status] ?? 'bg-muted text-muted-foreground'
                  }`}
                >
                  {o.status.replace('_', ' ')}
                </span>
              </div>
            </div>
            {o.vendor_orders.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {o.vendor_orders.map((vo) => (
                  <span
                    key={vo.id}
                    className="inline-flex items-center gap-1 bg-muted px-2 py-0.5 rounded-full text-muted-foreground"
                  >
                    {vo.store?.name ?? 'Store'} · {vo.status}
                  </span>
                ))}
              </div>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}