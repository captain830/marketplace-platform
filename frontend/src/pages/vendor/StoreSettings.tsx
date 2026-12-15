import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getVendorMe, updateVendorStore } from '../../api/vendor';
import { UploadButton } from '../../components/vendor/UploadButton';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

export default function StoreSettings() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['vendorMe'],
    queryFn: getVendorMe,
    retry: false,
  });

  const [form, setForm] = useState({
    name: '',
    description: '',
    logo_url: '',
    banner_url: '',
    phone: '',
    email: '',
    address: '',
    city: '',
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    const s = data?.vendor?.store;
    if (s) {
      setForm({
        name: s.name ?? '',
        description: s.description ?? '',
        logo_url: s.logo_url ?? '',
        banner_url: s.banner_url ?? '',
        phone: s.phone ?? '',
        email: s.email ?? '',
        address: s.address ?? '',
        city: s.city ?? '',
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
    await updateVendorStore(form);
    qc.invalidateQueries({ queryKey: ['vendorMe'] });
    toast.success('Store updated');
    setMsg('Store updated');
  } catch (e) {
    const m = e instanceof Error ? e.message : 'Save failed';
    setErr(m);
    toast.error(m);
  }
}

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">Store profile</h1>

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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">Store name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">City</label>
            <input
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">Description</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
            className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Email</label>
            <input
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">Address</label>
          <input
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">Logo</label>
            <div className="flex gap-2 items-center">
              <UploadButton
                bucket="store-assets"
                label="Upload logo"
                onUploaded={(url) =>
                  setForm((f) => ({ ...f, logo_url: url }))
                }
              />
              {form.logo_url && (
                <img
                  src={form.logo_url}
                  alt=""
                  className="w-12 h-12 rounded-md object-cover border border-border"
                />
              )}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Banner</label>
            <div className="flex gap-2 items-center">
              <UploadButton
                bucket="store-assets"
                label="Upload banner"
                onUploaded={(url) =>
                  setForm((f) => ({ ...f, banner_url: url }))
                }
              />
              {form.banner_url && (
                <img
                  src={form.banner_url}
                  alt=""
                  className="w-20 h-12 rounded-md object-cover border border-border"
                />
              )}
            </div>
          </div>
        </div>

        <button
          onClick={save}
          className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm hover:opacity-90"
        >
          Save store
        </button>
      </section>
    </div>
  );
}