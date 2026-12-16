import { intasendProvider } from './intasend';
import type { PaymentProvider } from './provider';

const providers: Record<string, PaymentProvider> = {
  intasend: intasendProvider,
};

export function getProvider(name: string): PaymentProvider {
  const p = providers[name];
  if (!p) throw new Error(`Unknown payment provider: ${name}`);
  return p;
}

export const DEFAULT_PROVIDER = 'intasend';

export type { PaymentProvider } from './provider';