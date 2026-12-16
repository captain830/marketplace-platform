import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { getCart } from '../../api/cart';
import { submitCheckout } from '../../api/orders';
import { initiatePayment } from '../../api/payments';
import { useAuth } from '../../hooks/useAuth';

export default function Checkout() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data: cart, isLoading } = useQuery({ queryKey: ['cart'], queryFn: getCart });

  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: user?.email ?? '',
    delivery_address: '',
    delivery_city: '',
    delivery_notes: '',
  });

  const [paymentMethod, setPaymentMethod] = useState<'mpesa' | 'card'>('mpesa');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [paying, setPaying] = useState(false);

  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="h-64 bg-card border border-border rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container py-16 text-center">
        <p className="text-muted-foreground mb-4">Your cart is empty.</p>
        <Link to="/products" className="text-primary hover:underline">Browse products</Link>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPaying(true);
    try {
      const order = await submitCheckout(form);
      qc.invalidateQueries({ queryKey: ['cart'] });
      qc.invalidateQueries({ queryKey: ['orders'] });

      const payRes = await initiatePayment(
        order.id,
        paymentMethod,
        paymentMethod === 'mpesa' ? mpesaPhone || form.customer_phone : undefined
      );

      toast.success(payRes.data.message || 'Payment initiated');
      navigate(`/orders/${order.id}/pending`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setPaying(false);
    }
  }

  return (
    <div className="container py-6">
      <h1 className="text-2xl font-bold mb-6">Checkout</h1>
      <form onSubmit={onSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <section className="bg-card border border-border rounded-lg p-4 space-y-4">
            <h2 className="font-semibold">Delivery details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium block mb-1">Full name *</label>
                <input
                  required
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Phone *</label>
                <input
                  required
                  value={form.customer_phone}
                  onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                  className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Email</label>
              <input
                type="email"
                value={form.customer_email}
                onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Delivery address *</label>
              <textarea
                required
                rows={2}
                value={form.delivery_address}
                onChange={(e) => setForm({ ...form, delivery_address: e.target.value })}
                className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium block mb-1">City</label>
                <input
                  value={form.delivery_city}
                  onChange={(e) => setForm({ ...form, delivery_city: e.target.value })}
                  className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Notes</label>
                <input
                  value={form.delivery_notes}
                  onChange={(e) => setForm({ ...form, delivery_notes: e.target.value })}
                  className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
                />
              </div>
            </div>
          </section>

          <section className="bg-card border border-border rounded-lg p-4">
            <h2 className="font-semibold mb-3">Order items</h2>
            <ul className="space-y-3">
              {cart.groups.map((g) => (
                <li key={g.store_id}>
                  <div className="text-xs text-muted-foreground mb-1">{g.store_name}</div>
                  <ul className="space-y-2">
                    {g.items.map((it) => {
                      const p = it.product;
                      if (!p) return null;
                      return (
                        <li key={it.id} className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded bg-muted overflow-hidden shrink-0">
                            {p.primary_image && (
                              <img src={p.primary_image.url} alt="" className="w-full h-full object-cover" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium line-clamp-1">{p.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {it.quantity} × KES {p.price.toLocaleString()}
                            </div>
                          </div>
                          <div className="text-sm font-medium">
                            KES {(it.quantity * p.price).toLocaleString()}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-card border border-border rounded-lg p-4 sticky top-24 space-y-3">
            <h2 className="font-semibold">Summary</h2>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>KES {cart.subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Delivery</span>
              <span className="text-muted-foreground text-xs">Calculated at order</span>
            </div>

            <div className="border border-border rounded-md p-3 space-y-3">
              <label className="text-sm font-medium block">Payment method</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('mpesa')}
                  className={`flex-1 text-sm py-2 rounded-md border ${
                    paymentMethod === 'mpesa'
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-border'
                  }`}
                >
                  M-Pesa
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`flex-1 text-sm py-2 rounded-md border ${
                    paymentMethod === 'card'
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-border'
                  }`}
                >
                  Card
                </button>
              </div>
              {paymentMethod === 'mpesa' && (
                <div>
                  <label className="text-sm font-medium block mb-1">M-Pesa phone number</label>
                  <input
                    value={mpesaPhone}
                    onChange={(e) => setMpesaPhone(e.target.value)}
                    placeholder="2547XXXXXXXX"
                    className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={paying}
              className="w-full inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground py-2.5 rounded-md font-medium hover:opacity-90 disabled:opacity-60"
            >
              {paying && <Loader2 size={14} className="animate-spin" />}
              {paying ? 'Initiating payment...' : 'Place order & pay'}
            </button>

            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <ShieldCheck size={12} /> Secure checkout · M-Pesa STK push
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}