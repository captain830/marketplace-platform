import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  adminListRefunds,
  adminApproveRefund,
  adminRejectRefund,
} from '../../api/refunds';

export default function AdminRefunds() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['adminRefunds', status],
    queryFn: () => adminListRefunds(status),
  });

  const approveMut = useMutation({
    mutationFn: adminApproveRefund,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['adminRefunds'] });
      toast.success('Refund approved');
    },
  });

  const rejectMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      adminRejectRefund(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['adminRefunds'] });
      toast.success('Refund rejected');
      setRejecting(null);
      setReason('');
    },
  });

  return (
    <div className="container py-6">
      <h1 className="text-2xl font-bold mb-4">Refund Requests</h1>

      <div className="flex gap-2 mb-4 flex-wrap">
        {(['pending', 'approved', 'rejected', 'all'] as const).map((s) => (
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
          No refunds in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <div key={r.id} className="bg-card border border-border rounded-lg p-4">
              <div className="flex justify-between gap-4 flex-wrap">
                <div>
                  <div className="font-medium">{r.user?.email ?? 'Customer'}</div>
                  <div className="text-xs text-muted-foreground">
                    Order {r.order?.order_number} · {new Date(r.created_at).toLocaleString()}
                  </div>
                  <div className="text-sm mt-2">Reason: {r.reason}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold">KES {r.amount.toLocaleString()}</div>
                  <span
                    className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full ${
                      r.status === 'pending'
                        ? 'bg-warning/10 text-warning'
                        : r.status === 'approved'
                        ? 'bg-success/10 text-success'
                        : 'bg-destructive/10 text-destructive'
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
              </div>
              {r.status === 'pending' && (
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => approveMut.mutate(r.id)}
                    disabled={approveMut.isPending}
                    className="inline-flex items-center gap-1 bg-primary text-primary-foreground px-3 py-1.5 rounded-md text-xs"
                  >
                    <Check size={12} /> Approve
                  </button>
                  <button
                    onClick={() => setRejecting(r.id)}
                    className="inline-flex items-center gap-1 bg-destructive text-destructive-foreground px-3 py-1.5 rounded-md text-xs"
                  >
                    <X size={12} /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-lg p-6 max-w-md w-full">
            <h3 className="font-bold mb-2">Reject refund</h3>
            <textarea
              rows={3}
              placeholder="Reason..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm mb-3"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRejecting(null)} className="px-3 py-1.5 text-sm border border-border rounded-md">
                Cancel
              </button>
              <button
                onClick={() =>
                  reason.trim().length >= 3 &&
                  rejectMut.mutate({ id: rejecting, reason })
                }
                disabled={rejectMut.isPending || reason.trim().length < 3}
                className="px-3 py-1.5 text-sm bg-destructive text-destructive-foreground rounded-md"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}