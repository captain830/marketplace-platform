import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { vendorApply } from '../../api/vendor';
import { toast } from 'sonner';

export default function RegisterVendor() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    business_name: '',
    business_email: '',
    business_phone: '',
    description: '',
    store_name: '',
    store_description: '',
    store_city: '',
  });

  function update(k: keyof typeof form, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await vendorApply(form);
      qc.invalidateQueries({ queryKey: ['vendorMe'] });
      navigate('/vendor');
      toast.success('Application submitted');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Application failed');
      toast.error(err instanceof Error ? err.message : 'Application failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container py-8 max-w-2xl">
      <h1 className="text-2xl font-bold mb-2">Become a vendor</h1>
      <p className="text-muted-foreground mb-6">
        Tell us about your business. Once approved, you'll have a store and be
        able to list products.
      </p>

      {error && (
        <div className="mb-4 text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4 bg-card border border-border rounded-lg p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Business details
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">Business name *</label>
            <input
              required
              value={form.business_name}
              onChange={(e) => update('business_name', e.target.value)}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Business phone *</label>
            <input
              required
              value={form.business_phone}
              onChange={(e) => update('business_phone', e.target.value)}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">Business email</label>
          <input
            type="email"
            value={form.business_email}
            onChange={(e) => update('business_email', e.target.value)}
            className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
          />
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">About your business</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
          />
        </div>

        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground pt-4">
          Store details
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">Store name *</label>
            <input
              required
              value={form.store_name}
              onChange={(e) => update('store_name', e.target.value)}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">City</label>
            <input
              value={form.store_city}
              onChange={(e) => update('store_city', e.target.value)}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">Store description</label>
          <textarea
            rows={3}
            value={form.store_description}
            onChange={(e) => update('store_description', e.target.value)}
            className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-primary text-primary-foreground py-2.5 rounded-md font-medium hover:opacity-90 disabled:opacity-60"
        >
          {loading ? 'Submitting...' : 'Submit application'}
        </button>
      </form>
    </div>
  );
}