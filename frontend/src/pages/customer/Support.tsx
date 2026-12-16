import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { LifeBuoy, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { getMyTickets, createTicket } from '../../api/support';

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-warning/10 text-warning',
  in_progress: 'bg-primary/10 text-primary',
  resolved: 'bg-success/10 text-success',
  closed: 'bg-muted text-muted-foreground',
};

export default function SupportPage() {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    subject: '',
    category: 'general',
    priority: 'normal',
    message: '',
  });

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['myTickets'],
    queryFn: getMyTickets,
  });

  const createMut = useMutation({
    mutationFn: () => createTicket(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['myTickets'] });
      toast.success('Ticket created — we will respond soon');
      setCreating(false);
      setForm({ subject: '', category: 'general', priority: 'normal', message: '' });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="container py-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Support</h1>
          <p className="text-sm text-muted-foreground">
            Need help? Open a ticket and our team will respond.
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:opacity-90"
        >
          <Plus size={16} /> New ticket
        </button>
      </div>

      {creating && (
        <div className="bg-card border border-border rounded-lg p-4 space-y-3 mb-6">
          <input
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            placeholder="Subject"
            className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="border border-border rounded-md px-3 py-2 bg-background text-sm"
            >
              <option value="general">General</option>
              <option value="order">Order</option>
              <option value="payment">Payment</option>
              <option value="refund">Refund</option>
              <option value="vendor">Vendor</option>
              <option value="account">Account</option>
            </select>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="border border-border rounded-md px-3 py-2 bg-background text-sm"
            >
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <textarea
            rows={5}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            placeholder="Describe your issue..."
            className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
          />
          <div className="flex gap-2">
            <button
              onClick={() => createMut.mutate()}
              disabled={!form.subject || !form.message || createMut.isPending}
              className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium"
            >
              {createMut.isPending ? 'Creating...' : 'Create ticket'}
            </button>
            <button
              onClick={() => setCreating(false)}
              className="border border-border px-4 py-2 rounded-md text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="h-40 bg-card border border-border rounded-lg animate-pulse" />
      ) : tickets.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-lg">
          <LifeBuoy size={48} className="mx-auto mb-3 opacity-40" />
          No tickets yet.
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <Link
              key={t.id}
              to={`/support/${t.id}`}
              className="block bg-card border border-border rounded-lg p-4 hover:border-primary transition"
            >
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm">{t.subject}</div>
                  <div className="text-xs text-muted-foreground">
                    {t.ticket_number} · {t.category}
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[t.status] ?? ''}`}>
                  {t.status.replace('_', ' ')}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}