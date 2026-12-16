import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getSettings, updateSettings } from '../../api/settings';

export default function AdminSettings() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['platformSettings'], queryFn: getSettings });

  const [form, setForm] = useState({
    marketplace_name: '',
    default_commission_rate: '10',
    currency: 'KES',
    tax_rate: '0',
    min_withdrawal_amount: '500',
    withdrawal_fee: '0',
    support_email: '',
    support_phone: '',
  });

  useEffect(() => {
    if (data) {
      setForm({
        marketplace_name: data.marketplace_name ?? '',
        default_commission_rate: String(data.default_commission_rate ?? 10),
        currency: data.currency ?? 'KES',
        tax_rate: String(data.tax_rate ?? 0),
        min_withdrawal_amount: String(data.min_withdrawal_amount ?? 500),
        withdrawal_fee: String(data.withdrawal_fee ?? 0),
        support_email: data.support_email ?? '',
        support_phone: data.support_phone ?? '',
      });
    }
  }, [data]);

  const saveMut = useMutation({
    mutationFn: () =>
      updateSettings({
        marketplace_name: form.marketplace_name,
        default_commission_rate: Number(form.default_commission_rate),
        currency: form.currency,
        tax_rate: Number(form.tax_rate),
        min_withdrawal_amount: Number(form.min_withdrawal_amount),
        withdrawal_fee: Number(form.withdrawal_fee),
        support_email: form.support_email,
        support_phone: form.support_phone,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['platformSettings'] });
      toast.success('Settings updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="container py-8"><div className="h-40 bg-card border border-border rounded-lg animate-pulse" /></div>;

  return (
    <div className="container py-6 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Platform Settings</h1>
      <div className="bg-card border border-border rounded-lg p-6 space-y-4">
        <div>
          <label className="text-sm font-medium block mb-1">Marketplace name</label>
          <input value={form.marketplace_name} onChange={(e) => setForm({ ...form, marketplace_name: e.target.value })} className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">Default commission %</label>
            <input type="number" step="0.1" min="0" max="100" value={form.default_commission_rate} onChange={(e) => setForm({ ...form, default_commission_rate: e.target.value })} className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Currency</label>
            <input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">Tax %</label>
            <input type="number" value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: e.target.value })} className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Min withdrawal</label>
            <input type="number" value={form.min_withdrawal_amount} onChange={(e) => setForm({ ...form, min_withdrawal_amount: e.target.value })} className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Withdrawal fee</label>
            <input type="number" value={form.withdrawal_fee} onChange={(e) => setForm({ ...form, withdrawal_fee: e.target.value })} className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">Support email</label>
            <input value={form.support_email} onChange={(e) => setForm({ ...form, support_email: e.target.value })} className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Support phone</label>
            <input value={form.support_phone} onChange={(e) => setForm({ ...form, support_phone: e.target.value })} className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm" />
          </div>
        </div>
        <button onClick={() => saveMut.mutate()} disabled={saveMut.isPending} className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-60">
          {saveMut.isPending ? 'Saving...' : 'Save settings'}
        </button>
      </div>
    </div>
  );
}