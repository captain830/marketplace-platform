import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, X} from 'lucide-react';
import { toast } from 'sonner';
import {
  adminListPayouts,
  adminApprovePayout,
  adminRejectPayout,
  adminCompletePayout,
} from '../../api/wallet';

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-warning/10 text-warning',
  processing: 'bg-primary/10 text-primary',
  completed: 'bg-success/10 text-success',
  rejected: 'bg-destructive/10 text-destructive',
};

export default function AdminPayouts() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<'pending' | 'processing' | 'completed' | 'rejected' | 'all'>('pending');
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['adminPayouts', status],
    queryFn: () => adminListPayouts(status),
  });

  const approveMut = useMutation({
    mutationFn: adminApprovePayout,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['adminPayouts'] });
      toast.success('Payout approved — move to processing');
    },
    onError: (e: Error) => toast.error(e.message || 'Approve failed'),
  });

  const rejectMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => adminRejectPayout(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['adminPayouts'] });
      toast.success('Payout rejected — balance refunded');
      setRejecting(null);
      setReason('');
    },
    onError: (e: Error) => toast.error(e.message || 'Reject failed'),
  });

  const completeMut = useMutation({
    mutationFn: (id: string) => adminCompletePayout(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['adminPayouts'] });
      toast.success('Payout completed');
    },
    onError: (e: Error) => toast.error(e.message || 'Complete failed'),
  });

  const items = data?.items ?? [];

  return (
    <div className="container py-6">
      <h1 className="text-2xl font-bold mb-4">Payout Requests</h1>

      <div className="flex gap-2 mb-4 flex-wrap">
        {(['pending', 'processing', 'completed', 'rejected', 'all'] as const).map((s) => (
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
          No payouts in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((p) => (
            <div key={p.id} className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <div className="font-medium">{p.vendor?.business_name ?? 'Vendor'}</div>
                  <div className="text-xs text-muted-foreground">
                    {p.vendor?.business_email} · {p.payout_phone}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Requested {new Date(p.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold">KES {Number(p.amount).toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground">
                    Fee KES {Number(p.fee).toLocaleString()} · Net KES {Number(p.net_amount).toLocaleString()}
                  </div>
                  <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[p.status] ?? ''}`}>
                    {p.status}
                  </span>
                </div>
              </div>

              {p.admin_notes && (
                <div className="mt-2 text-xs text-muted-foreground italic">
                  Notes: {p.admin_notes}
                </div>
              )}

              <div className="flex gap-2 mt-3">
                {p.status === 'pending' && (
                  <>
                    <button
                      onClick={() => approveMut.mutate(p.id)}
                      disabled={approveMut.isPending}
                      className="inline-flex items-center gap-1 bg-primary text-primary-foreground px-3 py-1.5 rounded-md text-xs"
                    >
                      <Check size={12} /> Approve
                    </button>
                    <button
                      onClick={() => setRejecting(p.id)}
                      className="inline-flex items-center gap-1 bg-destructive text-destructive-foreground px-3 py-1.5 rounded-md text-xs"
                    >
                      <X size={12} /> Reject
                    </button>
                  </>
                )}
                {p.status === 'processing' && (
                  <button
                    onClick={() => completeMut.mutate(p.id)}
                    disabled={completeMut.isPending}
                    className="inline-flex items-center gap-1 bg-success text-success-foreground px-3 py-1.5 rounded-md text-xs"
                  >
                    <Check size={12} /> Mark completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-lg p-6 max-w-md w-full">
            <h3 className="font-bold mb-2">Reject payout</h3>
            <textarea
              rows={3}
              placeholder="Reason for rejection..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm mb-3"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRejecting(null)}
                className="px-3 py-1.5 text-sm border border-border rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  reason.trim().length >= 3 && rejectMut.mutate({ id: rejecting, reason })
                }
                disabled={rejectMut.isPending || reason.trim().length < 3}
                className="px-3 py-1.5 text-sm bg-destructive text-destructive-foreground rounded-md disabled:opacity-50"
              >
                {rejectMut.isPending ? 'Rejecting...' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}