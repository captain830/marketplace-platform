import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { getOrderById, openDispute } from '../../api/orders';

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-warning/10 text-warning',
  accepted: 'bg-primary/10 text-primary',
  processing: 'bg-primary/10 text-primary',
  shipped: 'bg-accent/10 text-accent',
  delivered: 'bg-success/10 text-success',
  cancelled: 'bg-destructive/10 text-destructive',
};

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading, error } = useQuery({
    queryKey: ['order', id],
    queryFn: () => getOrderById(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="h-64 bg-card border border-border rounded-lg animate-pulse" />
      </div>
    );
  }
  if (error || !order) {
    return (
      <div className="container py-16 text-center">
        <p className="text-muted-foreground mb-4">Order not found.</p>
        <Link to="/orders" className="text-primary hover:underline">Back to orders</Link>
      </div>
    );
  }

  return (
    <div className="container py-6">
      <Link to="/orders" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-4">
        <ArrowLeft size={14} /> Back to orders
      </Link>

      <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
        <div>
          <h1 className="text-2xl font-bold">{order.order_number}</h1>
          <p className="text-sm text-muted-foreground">
            Placed {new Date(order.created_at).toLocaleString()}
          </p>
        </div>
        <span className="text-sm bg-primary/10 text-primary px-3 py-1 rounded-full">
          {order.status.replace('_', ' ')}
        </span>
      </div>

      {order.status === 'paid' && (
        <div className="mb-4 flex gap-2">
          <button
            onClick={() => {
              const reason = prompt('Describe the issue:');
              if (reason && reason.length >= 10) {
                openDispute({ order_id: order.id, reason: 'issue', description: reason })
                  .then(() => toast.success('Dispute opened — admin will review'))
                  .catch((e: Error) => toast.error(e.message));
              } else if (reason) {
                toast.error('Please describe the issue in at least 10 characters');
              }
            }}
            className="text-sm border border-border px-3 py-1.5 rounded-md hover:bg-muted"
          >
            Report an issue
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {order.vendor_orders.map((vo) => (
            <div key={vo.id} className="bg-card border border-border rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center justify-between flex-wrap gap-2">
                <div>
                  <div className="font-medium text-sm">{vo.store?.name ?? 'Store'}</div>
                  <div className="text-xs text-muted-foreground">{vo.store?.phone ?? ''}</div>
                </div>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    STATUS_COLORS[vo.status] ?? 'bg-muted text-muted-foreground'
                  }`}
                >
                  {vo.status}
                </span>
              </div>
              <ul className="divide-y divide-border">
                {vo.items.map((it) => (
                  <li key={it.id} className="p-4 flex gap-3 items-center">
                    <div className="w-14 h-14 rounded bg-muted overflow-hidden shrink-0">
                      {it.product_image && (
                        <img src={it.product_image} alt={it.product_name} className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium line-clamp-2">{it.product_name}</div>
                      <div className="text-xs text-muted-foreground">
                        {it.quantity} × KES {it.unit_price.toLocaleString()}
                      </div>
                    </div>
                    <div className="text-sm font-medium whitespace-nowrap">
                      KES {it.line_total.toLocaleString()}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="px-4 py-3 border-t border-border bg-muted/30 text-xs flex justify-between flex-wrap gap-2">
                <span className="text-muted-foreground">
                  Subtotal: KES {vo.subtotal.toLocaleString()}
                  {vo.delivery_fee > 0 && ` · Delivery: KES ${vo.delivery_fee.toLocaleString()}`}
                </span>
                {vo.tracking_number && (
                  <span className="text-muted-foreground">
                    Tracking: <span className="text-foreground font-mono">{vo.tracking_number}</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-card border border-border rounded-lg p-4 space-y-3 sticky top-24">
            <h2 className="font-semibold">Summary</h2>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>KES {order.subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Delivery</span>
              <span>KES {order.delivery_total.toLocaleString()}</span>
            </div>
            <div className="border-t border-border pt-3 flex justify-between font-bold">
              <span>Total</span>
              <span>KES {order.total.toLocaleString()}</span>
            </div>
            <div className="border-t border-border pt-3 text-xs space-y-1">
              <div className="font-medium text-foreground">Delivering to</div>
              <div className="text-muted-foreground">{order.customer_name}</div>
              <div className="text-muted-foreground">{order.customer_phone}</div>
              <div className="text-muted-foreground">{order.delivery_address}</div>
              {order.delivery_city && <div className="text-muted-foreground">{order.delivery_city}</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}