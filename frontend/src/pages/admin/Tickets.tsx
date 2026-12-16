import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { adminListTickets, adminUpdateTicketStatus } from '../../api/support';
import { toast } from 'sonner';

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-warning/10 text-warning',
  in_progress: 'bg-primary/10 text-primary',
  resolved: 'bg-success/10 text-success',
  closed: 'bg-muted text-muted-foreground',
};

export default function AdminTickets() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<'open' | 'in_progress' | 'resolved' | 'closed' | 'all'>('open');

  const { data, isLoading } = useQuery({
    queryKey: ['adminTickets', status],
    queryFn: () => adminListTickets(status),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, st }: { id: string; st: string }) => adminUpdateTicketStatus(id, st),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['adminTickets'] });
      toast.success('Ticket updated');
    },
  });

  const items = data?.items ?? [];

  return (
    <div className="container py-6">
      <h1 className="text-2xl font-bold mb-4">Support Tickets</h1>

      <div className="flex gap-2 mb-4 flex-wrap">
        {(['open', 'in_progress', 'resolved', 'closed', 'all'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`text-xs px-3 py-1.5 rounded-full border ${
              status === s
                ? 'bg-primary text-primary-foreground border-primary'
                : 'border-border text-muted-foreground'
            }`}
          >
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="h-40 bg-card border border-border rounded-lg animate-pulse" />
      ) : items.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-lg">
          No tickets in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((t) => (
            <div key={t.id} className="bg-card border border-border rounded-lg p-4">
              <div className="flex justify-between gap-4 flex-wrap">
                <Link to={`/support/${t.id}`} className="flex-1 min-w-0">
                  <div className="font-medium text-sm">{t.subject}</div>
                  <div className="text-xs text-muted-foreground">
                    {t.ticket_number} · {t.user?.email} · {t.category}
                  </div>
                </Link>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[t.status] ?? ''}`}>
                    {t.status.replace('_', ' ')}
                  </span>
                  <select
                    value={t.status}
                    onChange={(e) => updateMut.mutate({ id: t.id, st: e.target.value })}
                    className="text-xs border border-border rounded px-2 py-1 bg-background"
                  >
                    <option value="open">open</option>
                    <option value="in_progress">in_progress</option>
                    <option value="resolved">resolved</option>
                    <option value="closed">closed</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}