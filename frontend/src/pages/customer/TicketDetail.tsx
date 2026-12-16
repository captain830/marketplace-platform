import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Send } from 'lucide-react';
import { toast } from 'sonner';
import { getTicket, sendTicketMessage } from '../../api/support';
import { useAuth } from '../../hooks/useAuth';

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [message, setMessage] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => getTicket(id!),
    enabled: !!id,
  });

  const sendMut = useMutation({
    mutationFn: () => sendTicketMessage(id!, message),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ticket', id] });
      setMessage('');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="container py-8">Loading...</div>;
  if (!data) return <div className="container py-8">Ticket not found</div>;

  const { ticket, messages } = data;

  return (
    <div className="container py-6 max-w-3xl">
      <Link to="/support" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-4">
        <ArrowLeft size={14} /> Back to tickets
      </Link>

      <div className="bg-card border border-border rounded-lg p-4 mb-4">
        <div className="font-bold">{ticket.subject}</div>
        <div className="text-xs text-muted-foreground">
          {ticket.ticket_number} · {ticket.category} · Priority {ticket.priority}
        </div>
      </div>

      <div className="space-y-3 mb-6">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`p-3 rounded-lg border ${
              m.sender_id === user?.id
                ? 'bg-primary/5 border-primary/30 ml-8'
                : 'bg-card border-border mr-8'
            }`}
          >
            <div className="text-xs text-muted-foreground mb-1">
              {m.sender?.full_name || m.sender?.email || 'User'} ·{' '}
              {new Date(m.created_at).toLocaleString()}
            </div>
            <div className="text-sm whitespace-pre-wrap">{m.message}</div>
          </div>
        ))}
      </div>

      {ticket.status !== 'closed' && (
        <div className="bg-card border border-border rounded-lg p-3 flex gap-2">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Reply..."
            className="flex-1 border border-border rounded-md px-3 py-2 bg-background text-sm"
            onKeyDown={(e) => e.key === 'Enter' && message && sendMut.mutate()}
          />
          <button
            onClick={() => message && sendMut.mutate()}
            disabled={!message || sendMut.isPending}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm inline-flex items-center gap-1 disabled:opacity-50"
          >
            <Send size={14} /> Send
          </button>
        </div>
      )}
    </div>
  );
}