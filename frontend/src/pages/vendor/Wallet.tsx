import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Wallet as WalletIcon,
  TrendingUp,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { getWalletMe, requestWithdrawal } from '../../api/wallet';

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-warning/10 text-warning',
  processing: 'bg-primary/10 text-primary',
  completed: 'bg-success/10 text-success',
  rejected: 'bg-destructive/10 text-destructive',
  failed: 'bg-destructive/10 text-destructive',
};

export default function WalletPage() {
  const qc = useQueryClient();
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['wallet'],
    queryFn: getWalletMe,
  });

  const withdrawMut = useMutation({
    mutationFn: () =>
      requestWithdrawal({ amount: Number(amount), payout_phone: phone }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wallet'] });
      toast.success('Withdrawal requested — admin will review');
      setAmount('');
    },
    onError: (e: Error) => toast.error(e.message || 'Request failed'),
  });

  if (isLoading) {
    return <div className="h-40 bg-card border border-border rounded-lg animate-pulse" />;
  }
  if (!data) return <div className="text-muted-foreground">No wallet data.</div>;

  const acc = data.account;
  const ledger = data.ledger ?? [];
  const payouts = data.payouts ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Wallet</h1>
        <p className="text-sm text-muted-foreground">
          Your earnings, withdrawals, and complete transaction history.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<WalletIcon size={18} />}
          label="Available balance"
          value={`KES ${Number(acc.available_balance).toLocaleString()}`}
          color="text-success"
        />
        <StatCard
          icon={<Clock size={18} />}
          label="Pending earnings"
          value={`KES ${Number(acc.pending_balance).toLocaleString()}`}
          color="text-warning"
        />
        <StatCard
          icon={<TrendingUp size={18} />}
          label="Total earned"
          value={`KES ${Number(acc.total_earned).toLocaleString()}`}
          color="text-primary"
        />
        <StatCard
          icon={<ArrowUpRight size={18} />}
          label="Total withdrawn"
          value={`KES ${Number(acc.total_withdrawn).toLocaleString()}`}
          color="text-muted-foreground"
        />
      </div>

      <div className="bg-card border border-border rounded-lg p-4 space-y-4">
        <h2 className="font-semibold">Request withdrawal</h2>
        <p className="text-xs text-muted-foreground">
          Minimum 500 KES. Funds are available after orders are delivered.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">Amount (KES)</label>
            <input
              type="number"
              min={500}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="500"
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Payout phone (M-Pesa)</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="2547XXXXXXXX"
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={() => withdrawMut.mutate()}
              disabled={!amount || !phone || withdrawMut.isPending}
              className="w-full bg-primary text-primary-foreground py-2 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50"
            >
              {withdrawMut.isPending ? 'Requesting...' : 'Request withdrawal'}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-lg p-4">
        <h2 className="font-semibold mb-3">Payout history</h2>
        {payouts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No withdrawal requests yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground bg-muted/50">
                <tr>
                  <th className="text-left px-3 py-2">Date</th>
                  <th className="text-left px-3 py-2">Amount</th>
                  <th className="text-left px-3 py-2">Net</th>
                  <th className="text-left px-3 py-2">Phone</th>
                  <th className="text-left px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.id} className="border-t border-border">
                    <td className="px-3 py-2 text-xs">{new Date(p.created_at).toLocaleDateString()}</td>
                    <td className="px-3 py-2">KES {Number(p.amount).toLocaleString()}</td>
                    <td className="px-3 py-2">KES {Number(p.net_amount).toLocaleString()}</td>
                    <td className="px-3 py-2 text-xs">{p.payout_phone}</td>
                    <td className="px-3 py-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[p.status] ?? ''}`}>
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-card border border-border rounded-lg p-4">
        <h2 className="font-semibold mb-3">Transaction history</h2>
        {ledger.length === 0 ? (
          <p className="text-sm text-muted-foreground">No transactions yet.</p>
        ) : (
          <div className="space-y-2">
            {ledger.map((l) => (
              <div key={l.id} className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0">
                <div>
                  <div className="font-medium capitalize">{l.transaction_type.replace(/_/g, ' ')}</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(l.created_at).toLocaleString()}
                    {l.description && ` · ${l.description}`}
                  </div>
                </div>
                <div className={`font-medium ${Number(l.amount) >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {Number(l.amount) >= 0 ? '+' : ''}KES {Number(l.amount).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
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