import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  adminListDisputes,
  adminResolveDispute,
} from '../../api/refunds';

export default function AdminDisputes() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<'open' | 'resolved' | 'all'>('open');
  const [resolving, setResolving] = useState<string | null>(null);
  const [resolution, setResolution] = useState('refund_full');
  const [refundAmount, setRefundAmount] = useState('');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['adminDisputes', status],
    queryFn: () => adminListDisputes(status),
  });

  const resolveMut = useMutation({
    mutationFn: (id: string) =>
      adminResolveDispute(id, {
        resolution,
        refund_amount: refundAmount ? Number(refundAmount) : undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['adminDisputes'] });
      toast.success('Dispute resolved');
      setResolving(null);
      setRefundAmount('');
    },
  });

  return (
    <div className="container py-6">
      <h1 className="text-2xl font-bold mb-4">Order Disputes</h1>

      <div className="flex gap-2 mb-4">
        {(['open', 'resolved', 'all'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`text-xs px-3 py-1.5 rounded-full border ${
              status === s
                ? 'bg-primary text-primary-foreground border-primary'
                : 'border-border text-muted-foreground'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="h-40 bg-card border border-border rounded-lg animate-pulse" />
      ) : items.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-lg">
          No disputes in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((d) => (
            <div key={d.id} className="bg-card border border-border rounded-lg p-4">
              <div className="flex justify-between gap-4 flex-wrap">
                <div>
                  <div className="font-medium">{d.user?.email}</div>
                  <div className="text-xs text-muted-foreground">
                    Order {d.order?.order_number} · {new Date(d.created_at).toLocaleString()}
                  </div>
                  <div className="text-sm mt-2 font-medium">{d.reason}</div>
                  <p className="text-sm text-muted-foreground mt-1">{d.description}</p>
                </div>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full h-fit ${
                    d.status === 'resolved' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                  }`}
                >
                  {d.status}
                </span>
              </div>

              {d.status !== 'resolved' && (
                <div className="mt-3">
                  {resolving === d.id ? (
                    <div className="space-y-2 border border-border rounded-md p-3">
                      <select
                        value={resolution}
                        onChange={(e) => setResolution(e.target.value)}
                        className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
                      >
                        <option value="refund_full">Refund full</option>
                        <option value="refund_partial">Refund partial</option>
                        <option value="reject">Reject</option>
                        <option value="replacement">Replacement</option>
                        <option value="split">Split</option>
                      </select>
                      {(resolution === 'refund_partial' || resolution === 'split') && (
                        <input
                          type="number"
                          placeholder="Refund amount"
                          value={refundAmount}
                          onChange={(e) => setRefundAmount(e.target.value)}
                          className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
                        />
                      )}
                      <div className="flex gap-2">
                        <button
                          onClick={() => resolveMut.mutate(d.id)}
                          className="bg-primary text-primary-foreground px-3 py-1.5 rounded-md text-sm"
                        >
                          Resolve
                        </button>
                        <button
                          onClick={() => setResolving(null)}
                          className="border border-border px-3 py-1.5 rounded-md text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setResolving(d.id)}
                      className="text-sm bg-primary text-primary-foreground px-3 py-1.5 rounded-md"
                    >
                      Resolve dispute
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}