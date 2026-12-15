import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import {
  getCart,
  updateCartItem,
  removeCartItem,
} from '../../api/cart';
import type { CartResponse } from '../../api/cart';
import { PriceTag } from '../../components/shared/PriceTag';

function recompute(items: CartResponse['items'], oldGroups: CartResponse['groups']) {
  const subtotal = items.reduce(
    (s, it) => s + (it.product ? it.product.price * it.quantity : 0),
    0
  );
  const groups = oldGroups
    .map((g) => {
      const gItems = items.filter((it) =>
        g.items.some((orig) => orig.id === it.id)
      );
      return {
        ...g,
        items: gItems,
        subtotal: gItems.reduce(
          (s, it) => s + (it.product ? it.product.price * it.quantity : 0),
          0
        ),
      };
    })
    .filter((g) => g.items.length > 0);
  return { subtotal, groups };
}

export default function Cart() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['cart'], queryFn: getCart });

  const updateMut = useMutation({
    mutationFn: ({ id, qty }: { id: string; qty: number }) =>
      updateCartItem(id, qty),
    onMutate: async ({ id, qty }) => {
      await qc.cancelQueries({ queryKey: ['cart'] });
      const prev = qc.getQueryData<CartResponse>(['cart']);
      if (prev) {
        const items = prev.items.map((it) =>
          it.id === id ? { ...it, quantity: qty } : it
        );
        const { subtotal, groups } = recompute(items, prev.groups);
        qc.setQueryData<CartResponse>(['cart'], {
          ...prev,
          items,
          groups,
          subtotal,
        });
      }
      return { prev };
    },
    onError: (e: Error, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['cart'], ctx.prev);
      toast.error(e.message || 'Update failed');
    },
  });

  const removeMut = useMutation({
    mutationFn: (id: string) => removeCartItem(id),
    onMutate: async (id: string) => {
      await qc.cancelQueries({ queryKey: ['cart'] });
      const prev = qc.getQueryData<CartResponse>(['cart']);
      if (prev) {
        const items = prev.items.filter((it) => it.id !== id);
        const { subtotal, groups } = recompute(items, prev.groups);
        qc.setQueryData<CartResponse>(['cart'], {
          ...prev,
          items,
          groups,
          subtotal,
        });
      }
      return { prev };
    },
    onError: (e: Error, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['cart'], ctx.prev);
      toast.error(e.message || 'Remove failed');
    },
    onSuccess: () => toast.success('Item removed'),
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
        <ShoppingBag size={48} className="mx-auto text-muted-foreground mb-4" />
        <h1 className="text-xl font-bold mb-2">Your cart is empty</h1>
        <p className="text-muted-foreground mb-6">
          Browse products and add items to get started.
        </p>
        <Link
          to="/products"
          className="inline-block bg-primary text-primary-foreground px-5 py-2.5 rounded-md"
        >
          Start shopping
        </Link>
      </div>
    );
  }

  const groups = data?.groups ?? [];
  const subtotal = data?.subtotal ?? 0;

  return (
    <div className="container py-6">
      <h1 className="text-2xl font-bold mb-6">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {groups.map((group) => (
            <div
              key={group.store_id}
              className="bg-card border border-border rounded-lg overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center justify-between">
                <Link
                  to={`/stores/${group.items[0]?.product?.store?.slug ?? ''}`}
                  className="font-medium text-sm hover:text-primary"
                >
                  {group.store_name}
                </Link>
                <span className="text-xs text-muted-foreground">
                  {group.items.length} item{group.items.length === 1 ? '' : 's'}
                </span>
              </div>

              <ul className="divide-y divide-border">
                {group.items.map((item) => {
                  const p = item.product;
                  if (!p) return null;
                  return (
                    <li key={item.id} className="p-4 flex gap-4">
                      <Link to={`/products/${p.slug}`} className="shrink-0">
                        <div className="w-20 h-20 rounded-md bg-muted overflow-hidden">
                          <img
                            src={
                              p.primary_image?.url ??
                              'https://placehold.co/200x200/E2E8F0/64748B?text=No+Image'
                            }
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </Link>
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/products/${p.slug}`}
                          className="text-sm font-medium hover:text-primary line-clamp-2"
                        >
                          {p.name}
                        </Link>
                        <div className="mt-1">
                          <PriceTag
                            price={p.price}
                            compareAt={p.compare_at_price}
                            currency={p.currency}
                          />
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center border border-border rounded-md overflow-hidden">
                          <button
                            onClick={() =>
                              updateMut.mutate({
                                id: item.id,
                                qty: Math.max(1, item.quantity - 1),
                              })
                            }
                            className="px-2 py-1 hover:bg-muted"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="px-3 py-1 text-xs min-w-[2rem] text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              updateMut.mutate({
                                id: item.id,
                                qty: item.quantity + 1,
                              })
                            }
                            disabled={item.quantity >= p.stock}
                            className="px-2 py-1 hover:bg-muted disabled:opacity-40"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                        <button
                          onClick={() => removeMut.mutate(item.id)}
                          className="text-muted-foreground hover:text-destructive text-xs inline-flex items-center gap-1"
                        >
                          <Trash2 size={12} /> Remove
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-card border border-border rounded-lg p-4 sticky top-24 space-y-3">
            <h2 className="font-semibold">Order Summary</h2>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">KES {subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Delivery</span>
              <span className="text-muted-foreground text-xs">
                Calculated at checkout
              </span>
            </div>
            <div className="border-t border-border pt-3 flex justify-between">
              <span className="font-semibold">Estimated total</span>
              <span className="font-bold">KES {subtotal.toLocaleString()}</span>
            </div>
            <Link
              to="/checkout"
              className="block text-center bg-primary text-primary-foreground py-2.5 rounded-md font-medium hover:opacity-90"
            >
              Proceed to checkout
            </Link>
            <Link
              to="/products"
              className="block text-center text-sm text-muted-foreground hover:text-primary"
            >
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}