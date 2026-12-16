export interface InitiatePaymentParams {
  amount: number;
  currency: string;
  phone: string;           // for M-Pesa
  email?: string;          // for cards / receipts
  orderNumber: string;     // used as the "reference"
  userId: string;
  paymentId: string;       // our internal payment id — sent as merchant reference
  callbackUrl: string;     // where the provider posts the webhook
  narration?: string;
}

export interface InitiatePaymentResult {
  providerReference: string;  // IntaSend's tracking id
  status: 'pending' | 'processing' | 'successful' | 'failed';
  raw: unknown;               // raw provider response for storage
}

export interface VerifyPaymentResult {
  providerReference: string;
  status: 'pending' | 'processing' | 'successful' | 'failed' | 'cancelled';
  amount: number;
  currency: string;
  phone?: string;
  paidAt?: string;
  raw: unknown;
}

export interface InitiatePayoutParams {
  amount: number;
  currency: string;
  phone: string;
  reference: string;
  narration?: string;
}

export interface InitiatePayoutResult {
  providerReference: string;
  status: 'pending' | 'processing' | 'successful' | 'failed';
  raw: unknown;
}

export interface PaymentProvider {
  readonly name: string;
  initiatePayment(params: InitiatePaymentParams): Promise<InitiatePaymentResult>;
  verifyPayment(providerReference: string): Promise<VerifyPaymentResult>;
  verifyWebhook(signature: string, rawBody: string): boolean;
  initiatePayout(params: InitiatePayoutParams): Promise<InitiatePayoutResult>;
  getTransactionStatus(providerReference: string): Promise<VerifyPaymentResult>;
}