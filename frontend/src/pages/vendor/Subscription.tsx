import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Crown } from 'lucide-react';
import { toast } from 'sonner';
import {
  getSubscriptionPlans,
  getVendorSubscription,
  subscribeToPlan,
} from '../../api/revenue';

export default function Subscription() {
  const qc = useQueryClient();

  const { data: plans = [], isLoading: plansLoading } = useQuery({
    queryKey: ['subscriptionPlans'],
    queryFn: getSubscriptionPlans,
    staleTime: 5 * 60_000,
  });

  const { data: current, isLoading: currentLoading } = useQuery({
    queryKey: ['vendorSubscription'],
    queryFn: getVendorSubscription,
  });

  const subscribeMut = useMutation({
    mutationFn: ({ code, cycle }: { code: string; cycle: 'monthly' | 'annual' }) =>
      subscribeToPlan(code, cycle),
    onSuccess: (res, vars) => {
      qc.invalidateQueries({ queryKey: ['vendorSubscription'] });
      const sub = res.data.subscription;
      if (sub.status === 'active') {
        toast.success(`Subscribed to ${vars.code}`);
      } else {
        toast.success('Subscription pending — payment required');
      }
    },
    onError: (e: Error) => toast.error(e.message || 'Could not subscribe'),
  });

  if (plansLoading || currentLoading) {
    return <div className="h-40 bg-card border border-border rounded-lg animate-pulse" />;
  }

  const currentSub = current?.subscription;
  const currentPlanCode = currentSub?.plan?.code;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Subscription</h1>
        <p className="text-sm text-muted-foreground">
          Choose a plan to unlock more products, lower commissions, and advanced tools.
        </p>
      </div>

      {currentSub && (
        <div className="bg-card border border-border rounded-lg p-4 flex items-center gap-3">
          <Crown className="text-primary" size={20} />
          <div className="flex-1">
            <div className="font-medium">
              Current plan: {currentSub.plan?.name ?? 'Unknown'}
            </div>
            <div className="text-xs text-muted-foreground">
              Status: <span className="capitalize">{currentSub.status}</span>
              {currentSub.current_period_end && (
                <> · Renews {new Date(currentSub.current_period_end).toLocaleDateString()}</>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((plan) => {
          const isCurrent = currentPlanCode === plan.code && currentSub?.status === 'active';
          return (
            <div
              key={plan.id}
              className={`bg-card border rounded-lg p-4 flex flex-col ${
                isCurrent ? 'border-primary shadow-md' : 'border-border'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold">{plan.name}</h3>
                {isCurrent && (
                  <span className="text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                    Current
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mb-3 min-h-[2.5rem]">
                {plan.description ?? ''}
              </p>
              <div className="mb-3">
                <div className="text-2xl font-bold">
                  KES {plan.monthly_price.toLocaleString()}
                  <span className="text-xs font-normal text-muted-foreground">/mo</span>
                </div>
                {plan.annual_price > 0 && (
                  <div className="text-xs text-muted-foreground">
                    or KES {plan.annual_price.toLocaleString()}/year
                  </div>
                )}
              </div>

              <ul className="space-y-1.5 text-xs flex-1">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 size={14} className="text-success shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() =>
                  subscribeMut.mutate({ code: plan.code, cycle: 'monthly' })
                }
                disabled={isCurrent || subscribeMut.isPending}
                className="mt-4 w-full bg-primary text-primary-foreground py-2 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50"
              >
                {isCurrent
                  ? 'Current plan'
                  : subscribeMut.isPending
                    ? 'Processing...'
                    : plan.monthly_price === 0
                      ? 'Activate free'
                      : 'Choose plan'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}