import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, XCircle, AlertTriangle } from 'lucide-react';
import { getVendorMe } from '../../api/vendor';

export default function VendorOverview() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['vendorMe'],
    queryFn: getVendorMe,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="bg-card border border-border rounded-lg h-40 animate-pulse" />
    );
  }

  if (error || !data?.vendor) {
    return (
      <div className="text-center py-16 border border-dashed border-border rounded-lg">
        <p className="text-muted-foreground mb-4">
          You don't have a vendor application yet.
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

  const v = data.vendor;
  const store = v.store ?? null;
  const settings = v.settings ?? null;

  const checklist = [
    { done: true, label: 'Profile complete' },
    { done: !!store, label: 'Store created' },
    { done: v.status === 'approved', label: 'Vendor approved' },
    { done: !!settings?.payout_phone, label: 'Payout phone set' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Vendor Dashboard</h1>
        <p className="text-sm text-muted-foreground">{v.business_name}</p>
      </div>

      <StatusBanner status={v.status} reason={v.rejection_reason} />

      {v.status !== 'approved' && (
        <div className="bg-card border border-border rounded-lg p-4">
          <h2 className="text-sm font-semibold mb-3">Getting started</h2>
          <ul className="space-y-2 text-sm">
            {checklist.map((c, i) => (
              <li key={i} className="flex items-center gap-2">
                {c.done ? (
                  <CheckCircle2 size={16} className="text-success" />
                ) : (
                  <Clock size={16} className="text-muted-foreground" />
                )}
                <span
                  className={
                    c.done ? 'text-foreground' : 'text-muted-foreground'
                  }
                >
                  {c.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Products" value="—" />
        <StatCard label="Pending orders" value="—" />
        <StatCard label="Total sales" value="—" />
        <StatCard label="Available earnings" value="—" />
      </div>

      {store && (
        <div className="bg-card border border-border rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground">Your store</div>
            <div className="font-medium">{store.name}</div>
            <div className="text-xs text-muted-foreground">
              /stores/{store.slug}
            </div>
          </div>
          <Link
            to={`/stores/${store.slug}`}
            className="text-sm text-primary hover:underline"
          >
            View storefront
          </Link>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Live stats will appear once orders exist. Checkout & payments are added
        in Phase 4–5.
      </p>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-xl font-bold mt-1">{value}</div>
    </div>
  );
}

function StatusBanner({
  status,
  reason,
}: {
  status: string;
  reason: string | null;
}) {
  if (status === 'approved') {
    return (
      <div className="flex items-center gap-3 bg-success/10 border border-success/30 text-success rounded-lg px-4 py-3 text-sm">
        <CheckCircle2 size={18} />
        Your vendor account is approved. You can list products.
      </div>
    );
  }
  if (status === 'pending') {
    return (
      <div className="flex items-center gap-3 bg-warning/10 border border-warning/30 text-warning rounded-lg px-4 py-3 text-sm">
        <Clock size={18} />
        Your application is pending review.
      </div>
    );
  }
  if (status === 'rejected') {
    return (
      <div className="bg-destructive/10 border border-destructive/30 text-destructive rounded-lg px-4 py-3 text-sm">
        <div className="flex items-center gap-2 font-medium mb-1">
          <XCircle size={18} /> Application rejected
        </div>
        {reason && <p className="text-xs">{reason}</p>}
      </div>
    );
  }
  if (status === 'suspended') {
    return (
      <div className="flex items-center gap-3 bg-destructive/10 border border-destructive/30 text-destructive rounded-lg px-4 py-3 text-sm">
        <AlertTriangle size={18} /> Your store has been suspended.
      </div>
    );
  }
  return null;
}