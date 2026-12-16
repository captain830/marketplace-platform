import { useQuery } from '@tanstack/react-query';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { Users, Store, Package, DollarSign } from 'lucide-react';
import { getAdminAnalytics } from '../../api/analytics';

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['adminAnalytics'],
    queryFn: getAdminAnalytics,
  });

  if (isLoading) {
    return <div className="container py-8"><div className="h-64 bg-card border border-border rounded-lg animate-pulse" /></div>;
  }
  if (!data) return <div className="container py-8 text-muted-foreground">No data.</div>;

  return (
    <div className="container py-6 space-y-6">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat icon={<DollarSign size={16} />} label="GMV (30d)" value={`KES ${data.total_gmv_30d.toLocaleString()}`} />
        <Stat icon={<Store size={16} />} label="Active vendors" value={`${data.vendors.approved} / ${data.vendors.total}`} />
        <Stat icon={<Package size={16} />} label="Active products" value={`${data.products.active} / ${data.products.total}`} />
        <Stat icon={<Users size={16} />} label="Customers" value={String(data.customers)} />
      </div>

      <div className="bg-card border border-border rounded-lg p-4">
        <h2 className="font-semibold mb-4">Daily GMV (30d)</h2>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={data.daily}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="date" tickFormatter={(v) => v.slice(5)} tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip />
            <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase">
        {icon} {label}
      </div>
      <div className="text-xl font-bold mt-2">{value}</div>
    </div>
  );
}