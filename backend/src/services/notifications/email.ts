import { Resend } from 'resend';
import { env } from '../../config/env';

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
}) {
  if (!resend) {
    console.warn('[email] RESEND_API_KEY not set — skipping send');
    return;
  }
  try {
    await resend.emails.send({
      from: env.EMAIL_FROM,
      to: params.to,
      subject: params.subject,
      html: params.html,
    });
  } catch (e) {
    console.error('[email] send failed:', e);
  }
}

export function orderConfirmationHtml(
  orderNumber: string,
  total: number,
  currency: string
) {
  return `
    <div style="font-family:Inter,sans-serif;max-width:600px;margin:0 auto;padding:24px">
      <h2 style="color:#2563EB">Order Confirmed</h2>
      <p>Thank you for your order <strong>${orderNumber}</strong>.</p>
      <p>Total: <strong>${currency} ${total.toLocaleString()}</strong></p>
      <p>We'll notify you when your order ships.</p>
      <a href="https://marketplace-platform-black.vercel.app/orders" style="display:inline-block;margin-top:16px;padding:10px 20px;background:#2563EB;color:#fff;border-radius:6px;text-decoration:none">View your order</a>
      <p style="color:#64748B;font-size:12px;margin-top:32px">Marketplace · Secure shopping</p>
    </div>
  `;
}