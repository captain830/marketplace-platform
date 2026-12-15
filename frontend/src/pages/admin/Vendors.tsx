import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import {
  adminListVendors,
  adminApproveVendor,
  adminRejectVendor,
  adminSuspendVendor,
} from '../../api/vendor';
import type { AdminVendor } from '../../api/vendor';

export default function AdminVendors() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected' | 'suspended' | 'all'>('pending');
  const [rejecting, setRejecting] = useState<AdminVendor | null>(null);
  const [reason, setReason] = useState('');

  const { data: vendors = [], isLoading } = useQuery({
    queryKey: ['adminVendors', status],
    queryFn: () => adminListVendors(status),
  });

  const approveMut = useMutation({
    mutationFn: adminApproveVendor,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['adminVendors'] }),
  });
  const rejectMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => adminRejectVendor(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['adminVendors'] });
      setRejecting(null);
      setReason('');
    },
  });
  const suspendMut = useMutation({
    mutationFn: (id: string) => adminSuspendVendor(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['adminVendors'] }),
  });

  return (
    <div className="container py-6">
      <h1 className="text-2xl font-bold mb-4">Vendor applications</h1>

      <div className="flex gap-2 mb-4">
        {(['pending', 'approved', 'rejected', 'suspended', 'all'] as const).map((s) => (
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
      ) : vendors.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-lg">
          No {status} vendors.
        </div>
      ) : (
        <div className="space-y-3">
          {vendors.map((v) => (
            <div key={v.id} className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h3 className="font-bold">{v.business_name}</h3>
                  <div className="text-xs text-muted-foreground">
                    {v.user?.email} · {v.business_phone}
                  </div>
                  {v.store && (
                    <div className="text-xs mt-1">
                      Store: <span className="text-foreground font-medium">{v.store.name}</span>{' '}
                      ({v.store.city ?? '—'})
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground mt-1">
                    Applied {new Date(v.created_at).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex gap-2">
                  {v.status === 'pending' && (
                    <>
                      <button
                        onClick={() => approveMut.mutate(v.id)}
                        disabled={approveMut.isPending}
                        className="text-sm bg-success text-success-foreground px-3 py-1.5 rounded-md"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => setRejecting(v)}
                        className="text-sm bg-destructive text-destructive-foreground px-3 py-1.5 rounded-md"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {v.status === 'approved' && (
                    <button
                      onClick={() => suspendMut.mutate(v.id)}
                      className="text-sm border border-destructive text-destructive px-3 py-1.5 rounded-md"
                    >
                      Suspend
                    </button>
                  )}
                  {v.status === 'suspended' && (
                    <button
                      onClick={() => approveMut.mutate(v.id)}
                      className="text-sm bg-success text-success-foreground px-3 py-1.5 rounded-md"
                    >
                      Re-approve
                    </button>
                  )}
                </div>
              </div>

              {v.rejection_reason && (
                <div className="mt-2 text-xs text-destructive">
                  Reason: {v.rejection_reason}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-lg p-6 max-w-md w-full">
            <h3 className="font-bold mb-2">Reject {rejecting.business_name}</h3>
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
                  reason.trim().length >= 3 &&
                  rejectMut.mutate({ id: rejecting.id, reason })
                }
                disabled={rejectMut.isPending || reason.trim().length < 3}
                className="px-3 py-1.5 text-sm bg-destructive text-destructive-foreground rounded-md disabled:opacity-50"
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