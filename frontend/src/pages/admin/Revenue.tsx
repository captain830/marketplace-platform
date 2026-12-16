import { useQuery } from '@tanstack/react-query';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { DollarSign, TrendingUp, CreditCard, Star, Megaphone } from 'lucide-react';
import { getOwnerRevenueDashboard } from '../../api/revenue';

export default function AdminRevenue() {
  const { data, isLoading } = useQuery({
    queryKey: ['ownerRevenue'],
    queryFn: getOwnerRevenueDashboard,
  });

  if (isLoading) {
    return <div className="container py-8"><div className="h-64 bg-card border border-border rounded-lg animate-pulse" /></div>;
  }

  if (!data) {
    return <div className="container py-8 text-muted-foreground">No revenue data yet.</div>;
  }

  return (
    <div className="container py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Owner Revenue</h1>
        <p className="text-sm text-muted-foreground">
          All money the platform has earned — commissions, subscriptions, featured listings, ads.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<DollarSign size={18} />}
          label="Total revenue"
          value={`KES ${data.total_revenue.toLocaleString()}`}
          color="text-primary"
        />
        <StatCard
          icon={<TrendingUp size={18} />}
          label="GMV (all orders)"
          value={`KES ${data.gmv.toLocaleString()}`}
          color="text-foreground"
        />
        <StatCard
          icon={<CreditCard size={18} />}
          label="From commissions"
          value={`KES ${data.breakdown.commissions.toLocaleString()}`}
          color="text-success"
        />
        <StatCard
          icon={<Star size={18} />}
          label="From subscriptions"
          value={`KES ${data.breakdown.subscriptions.toLocaleString()}`}
          color="text-accent"
        />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-2 gap-4">
        <StatCard
          icon={<Star size={18} />}
          label="Featured listings"
          value={`KES ${data.breakdown.featured_listings.toLocaleString()}`}
          color="text-warning"
        />
        <StatCard
          icon={<Megaphone size={18} />}
          label="Advertising"
          value={`KES ${data.breakdown.advertising.toLocaleString()}`}
          color="text-secondary"
        />
      </div>

      <div className="bg-card border border-border rounded-lg p-4">
        <h2 className="font-semibold mb-4">Last 30 days</h2>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={data.daily} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              tickFormatter={(v) => v.slice(5)}
            />
            <YAxis
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              tickFormatter={(v) => `KES ${v}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: 6,
                fontSize: 12,
              }}
              formatter={(value, name) => {
  const num = Number(value) || 0;
  return [`KES ${num.toLocaleString()}`, String(name)];
}}
            />
            <Line
              type="monotone"
              dataKey="total"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="commission"
              stroke="hsl(var(--success))"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="subs"
              stroke="hsl(var(--accent))"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <div className={`flex items-center gap-2 text-xs ${color}`}>
        {icon}
        <span className="uppercase tracking-wide">{label}</span>
      </div>
      <div className="text-xl font-bold mt-2">{value}</div>
    </div>
  );
}