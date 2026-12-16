import { useQuery } from '@tanstack/react-query';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar,
} from 'recharts';
import { DollarSign, ShoppingBag, CheckCircle2 } from 'lucide-react';
import { getVendorAnalytics } from '../../api/analytics';

export default function VendorAnalytics() {
  const { data, isLoading } = useQuery({
    queryKey: ['vendorAnalytics'],
    queryFn: getVendorAnalytics,
  });

  if (isLoading) {
    return <div className="h-64 bg-card border border-border rounded-lg animate-pulse" />;
  }
  if (!data) return <div className="text-muted-foreground">No analytics data.</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Analytics</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card icon={<DollarSign size={16} />} label="Revenue (30d)" value={`KES ${data.total_revenue.toLocaleString()}`} />
        <Card icon={<ShoppingBag size={16} />} label="Orders (30d)" value={String(data.total_orders)} />
        <Card icon={<CheckCircle2 size={16} />} label="Delivered" value={String(data.completed_orders)} />
      </div>

      <div className="bg-card border border-border rounded-lg p-4">
        <h2 className="font-semibold mb-4">Daily revenue</h2>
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

      <div className="bg-card border border-border rounded-lg p-4">
        <h2 className="font-semibold mb-4">Top products</h2>
        {data.top_products.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sales yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={Math.max(200, data.top_products.length * 40)}>
            <BarChart data={data.top_products} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis type="number" tick={{ fontSize: 10 }} />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 10 }}
                width={180}
              />
              <Tooltip />
              <Bar dataKey="revenue" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

function Card({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase">
        {icon} {label}
      </div>
      <div className="text-xl font-bold mt-2">{value}</div>
    </div>
  );
}