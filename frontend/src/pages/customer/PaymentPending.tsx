import { useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Loader2, CheckCircle2, XCircle, Smartphone } from 'lucide-react';
import { getPaymentStatus } from '../../api/payments';
import { getOrderById } from '../../api/orders';

export default function PaymentPending() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();

  const { data: payment } = useQuery({
    queryKey: ['paymentStatus', orderId],
    queryFn: () => getPaymentStatus(orderId!),
    enabled: !!orderId,
    refetchInterval: (query) => {
      const status = query.state.data?.data?.status;
      if (status === 'successful' || status === 'failed' || status === 'cancelled') return false;
      return 3000;
    },
  });

  const { data: order } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => getOrderById(orderId!),
    enabled: !!orderId,
  });

  useEffect(() => {
    if (payment?.data?.status === 'successful') {
      setTimeout(() => navigate(`/orders/${orderId}`, { replace: true }), 1500);
    }
  }, [payment?.data?.status, navigate, orderId]);

  const status = payment?.data?.status ?? 'processing';

  return (
    <div className="container py-10 max-w-lg text-center">
      {(status === 'processing' || status === 'pending') && (
        <>
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Smartphone size={32} className="text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Check your phone</h1>
          <p className="text-muted-foreground mb-6">
            Enter your M-Pesa PIN to complete payment. This page updates automatically.
          </p>
          <div className="bg-card border border-border rounded-lg p-4 space-y-2 text-left">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Order</span>
              <span className="font-medium">{order?.order_number}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-medium">KES {order?.total?.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Status</span>
              <span className="text-primary font-medium flex items-center gap-1">
                <Loader2 size={12} className="animate-spin" /> Waiting
              </span>
            </div>
          </div>
        </>
      )}

      {status === 'successful' && (
        <>
          <CheckCircle2 size={64} className="text-success mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Payment confirmed</h1>
          <p className="text-muted-foreground">Redirecting to your order...</p>
        </>
      )}

      {(status === 'failed' || status === 'cancelled') && (
        <>
          <XCircle size={64} className="text-destructive mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Payment failed</h1>
          <p className="text-muted-foreground mb-6">
            {payment?.data?.failure_reason || 'The payment was not completed.'}
          </p>
          <Link
            to={`/orders/${orderId}`}
            className="inline-block bg-primary text-primary-foreground px-5 py-2.5 rounded-md"
          >
            View order
          </Link>
        </>
      )}
    </div>
  );
}