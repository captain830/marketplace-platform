import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getVendorOrders,
  updateVendorOrderStatus,
} from '../../api/vendorOrders';
import type { VendorOrder } from '../../api/vendorOrders';

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-warning/10 text-warning',
  accepted: 'bg-primary/10 text-primary',
  processing: 'bg-primary/10 text-primary',
  shipped: 'bg-accent/10 text-accent',
  delivered: 'bg-success/10 text-success',
  cancelled: 'bg-destructive/10 text-destructive',
};

const NEXT_STATUS: Record<string, VendorOrder['status'] | null> = {
  pending: 'accepted',
  accepted: 'processing',
  processing: 'shipped',
  shipped: 'delivered',
  delivered: null,
  cancelled: null,
};

export default function VendorOrdersPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<'all' | VendorOrder['status']>('all');

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['vendorOrders'],
    queryFn: getVendorOrders,
    staleTime: 30_000,
  });

  const statusMut = useMutation({
    mutationFn: (args: {
      id: string;
      status?: VendorOrder['status'];
      tracking_number?: string;
    }) =>
      updateVendorOrderStatus(args.id, {
        status: args.status as any,
        tracking_number: args.tracking_number,
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['vendorOrders'] });
      toast.success(
        vars.status ? `Order marked ${vars.status}` : 'Tracking updated'
      );
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const visible =
    filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Orders</h1>

      <div className="flex gap-2 mb-4 flex-wrap">
        {(
          [
            'all',
            'pending',
            'accepted',
            'processing',
            'shipped',
            'delivered',
            'cancelled',
          ] as const
        ).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`text-xs px-3 py-1.5 rounded-full border ${
              filter === s
                ? 'bg-primary text-primary-foreground border-primary'
                : 'border-border text-muted-foreground'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 bg-card border border-border rounded-lg animate-pulse"
            />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-lg">
          No orders in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((vo) => {
            const next = NEXT_STATUS[vo.status];
            return (
              <div
                key={vo.id}
                className="bg-card border border-border rounded-lg overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="font-semibold text-sm">
                      {vo.order?.order_number ?? '—'}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {vo.order &&
                        new Date(vo.order.created_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        STATUS_COLORS[vo.status] ??
                        'bg-muted text-muted-foreground'
                      }`}
                    >
                      {vo.status}
                    </span>
                    {next && (
                      <button
                        onClick={() =>
                          statusMut.mutate({ id: vo.id, status: next })
                        }
                        disabled={statusMut.isPending}
                        className="text-xs bg-primary text-primary-foreground px-3 py-1.5 rounded-md hover:opacity-90 disabled:opacity-50"
                      >
                        Mark {next}
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  {vo.order && (
                    <div className="text-xs text-muted-foreground space-y-0.5">
                      <div>
                        <span className="text-foreground font-medium">
                          {vo.order.customer_name}
                        </span>{' '}
                        · {vo.order.customer_phone}
                      </div>
                      <div>{vo.order.delivery_address}</div>
                      {vo.order.delivery_city && (
                        <div>{vo.order.delivery_city}</div>
                      )}
                      {vo.order.delivery_notes && (
                        <div className="italic">
                          Note: {vo.order.delivery_notes}
                        </div>
                      )}
                    </div>
                  )}

                  <ul className="divide-y divide-border border border-border rounded-md">
                    {vo.items.map((it) => (
                      <li
                        key={it.id}
                        className="p-3 flex items-center gap-3"
                      >
                        <div className="w-12 h-12 rounded bg-muted overflow-hidden shrink-0">
                          {it.product_image && (
                            <img
                              src={it.product_image}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium line-clamp-1">
                            {it.product_name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {it.quantity} × KES{' '}
                            {it.unit_price.toLocaleString()}
                          </div>
                        </div>
                        <div className="text-sm font-medium whitespace-nowrap">
                          KES {it.line_total.toLocaleString()}
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-4 text-xs">
                    <span>
                      Subtotal:{' '}
                      <span className="font-medium">
                        KES {vo.subtotal.toLocaleString()}
                      </span>
                    </span>
                    <span>
                      Delivery:{' '}
                      <span className="font-medium">
                        KES {vo.delivery_fee.toLocaleString()}
                      </span>
                    </span>
                    <span>
                      Commission (
                      {vo.commission_amount > 0
                        ? Math.round((vo.commission_amount / vo.subtotal) * 100)
                        : 0}
                      %):{' '}
                      <span className="text-destructive">
                        KES {vo.commission_amount.toLocaleString()}
                      </span>
                    </span>
                    <span>
                      You earn:{' '}
                      <span className="text-success font-semibold">
                        KES {vo.vendor_net.toLocaleString()}
                      </span>
                    </span>
                  </div>

                  {/* Tracking input */}
                  <div className="pt-3 border-t border-border">
                    <label className="text-xs font-medium text-muted-foreground block mb-1">
                      Tracking number (optional)
                    </label>
                    <input
                      defaultValue={vo.tracking_number ?? ''}
                      placeholder="e.g. 1Z999AA10123456784"
                      className="w-full border border-border rounded-md px-3 py-1.5 bg-background text-xs"
                      onBlur={(e) => {
                        const val = e.target.value.trim();
                        if (val !== (vo.tracking_number ?? '')) {
                          statusMut.mutate({
                            id: vo.id,
                            tracking_number: val,
                          });
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}