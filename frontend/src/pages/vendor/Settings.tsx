import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getVendorMe, updateVendorSettings } from '../../api/vendor';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

export default function VendorSettings() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['vendorMe'],
    queryFn: getVendorMe,
    retry: false,
  });

  const [form, setForm] = useState({
    payout_phone: '',
    default_delivery_fee: '200',
    free_delivery_threshold: '',
    return_policy: '',
    shipping_policy: '',
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    const st = data?.vendor?.settings;
    if (st) {
      setForm({
        payout_phone: st.payout_phone ?? '',
        default_delivery_fee: String(st.default_delivery_fee ?? 200),
        free_delivery_threshold: st.free_delivery_threshold?.toString() ?? '',
        return_policy: st.return_policy ?? '',
        shipping_policy: st.shipping_policy ?? '',
      });
    }
  }, [data]);

  if (isLoading) {
    return (
      <div className="h-40 bg-card border border-border rounded-lg animate-pulse" />
    );
  }
  if (!data?.vendor) {
    return (
        <div className="text-center py-16 border border-dashed border-border rounded-lg">
        <p className="text-muted-foreground mb-4">
            You don't have a vendor account on this user.
        </p>
        <Link
            to="/vendor/register"
            className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm inline-block"
        >
            Apply to become a vendor
        </Link>
        </div>
    );
    }

async function save() {
  setErr('');
  setMsg('');
  try {
    await updateVendorSettings({
      payout_phone: form.payout_phone,
      default_delivery_fee: Number(form.default_delivery_fee),
      free_delivery_threshold: form.free_delivery_threshold
        ? Number(form.free_delivery_threshold)
        : null,
      return_policy: form.return_policy,
      shipping_policy: form.shipping_policy,
    });
    qc.invalidateQueries({ queryKey: ['vendorMe'] });
    toast.success('Settings updated');
    setMsg('Settings updated');
  } catch (e) {
    const m = e instanceof Error ? e.message : 'Save failed';
    setErr(m);
    toast.error(m);
  }
}

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">Settings</h1>

      {msg && (
        <div className="text-sm text-success bg-success/10 border border-success/30 rounded-md px-3 py-2">
          {msg}
        </div>
      )}
      {err && (
        <div className="text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2">
          {err}
        </div>
      )}

      <section className="bg-card border border-border rounded-lg p-6 space-y-4">
        <h2 className="font-semibold">Payout & delivery</h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">
              Payout phone (M-Pesa)
            </label>
            <input
              value={form.payout_phone}
              onChange={(e) =>
                setForm({ ...form, payout_phone: e.target.value })
              }
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">
              Default delivery fee (KES)
            </label>
            <input
              type="number"
              min="0"
              value={form.default_delivery_fee}
              onChange={(e) =>
                setForm({ ...form, default_delivery_fee: e.target.value })
              }
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">
              Free delivery over (KES)
            </label>
            <input
              type="number"
              min="0"
              value={form.free_delivery_threshold}
              onChange={(e) =>
                setForm({ ...form, free_delivery_threshold: e.target.value })
              }
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">Return policy</label>
          <textarea
            rows={3}
            value={form.return_policy}
            onChange={(e) =>
              setForm({ ...form, return_policy: e.target.value })
            }
            className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
          />
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">
            Shipping policy
          </label>
          <textarea
            rows={3}
            value={form.shipping_policy}
            onChange={(e) =>
              setForm({ ...form, shipping_policy: e.target.value })
            }
            className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
          />
        </div>

        <button
          onClick={save}
          className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm hover:opacity-90"
        >
          Save settings
        </button>
      </section>
    </div>
  );
}