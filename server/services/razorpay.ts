import crypto from 'node:crypto';
import { config } from '../config.js';

export interface RazorpayOrderResult {
  providerOrderId: string;
  keyId: string;
  amountPaise: number;
  currency: string;
  mode: 'live_api' | 'local_test_simulator';
}

/**
 * Creates a Razorpay order in test mode.
 * If RAZORPAY_KEY_SECRET is configured, calls Razorpay Orders API directly.
 * Otherwise uses an explicit local test-mode simulator with HMAC-SHA256 verification.
 */
export async function createRazorpayOrder(params: {
  amountPaise: number;
  receipt: string;
}): Promise<RazorpayOrderResult> {
  if (config.razorpayKeySecret && config.razorpayKeyId.startsWith('rzp_')) {
    const auth = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: params.amountPaise,
        currency: 'INR',
        receipt: params.receipt,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Razorpay order creation failed: ${response.status} ${errText}`);
    }

    const data = (await response.json()) as { id: string; amount: number; currency: string };
    return {
      providerOrderId: data.id,
      keyId: config.razorpayKeyId,
      amountPaise: data.amount,
      currency: data.currency,
      mode: 'live_api',
    };
  }

  return {
    providerOrderId: `order_test_${crypto.randomBytes(8).toString('hex')}`,
    keyId: config.razorpayKeyId,
    amountPaise: params.amountPaise,
    currency: 'INR',
    mode: 'local_test_simulator',
  };
}

export function getRazorpayVerificationSecret(): string {
  // Uses configured RAZORPAY_KEY_SECRET or derived test-mode secret (never exposed to client)
  return (
    config.razorpayKeySecret ||
    crypto.createHmac('sha256', config.sessionSecret).update('razorpay-test-sim').digest('hex')
  );
}

/**
 * Generates a valid Razorpay test signature ONLY for local test-mode simulation endpoints
 * when RAZORPAY_KEY_SECRET is not configured.
 */
export function signSimulatedTestPayment(orderId: string, paymentId: string): string {
  const secret = getRazorpayVerificationSecret();
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}

export function verifyRazorpaySignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const secret = getRazorpayVerificationSecret();
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest('hex');

  const actualBuf = Buffer.from(params.razorpaySignature, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}
