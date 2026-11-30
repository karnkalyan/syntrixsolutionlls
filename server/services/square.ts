import crypto from 'crypto';
import { prisma } from '../lib/prisma';

const SQUARE_API_VERSION = '2025-01-23';

export interface SquareConfig {
  environment: 'sandbox' | 'production';
  applicationId: string;
  locationId: string;
  accessToken: string;
  configured: boolean;
}

export async function getSquareConfig(): Promise<SquareConfig> {
  const settings = await prisma.appSetting.findMany({
    where: {
      key: {
        in: ['squareEnvironment', 'squareApplicationId', 'squareLocationId', 'squareAccessToken'],
      },
    },
  });

  const map = new Map<string, string>();
  for (const s of settings) {
    map.set(s.key, s.value);
  }

  const environment = (
    (map.get('squareEnvironment') || process.env.SQUARE_ENVIRONMENT || 'sandbox').toLowerCase() === 'production'
      ? 'production'
      : 'sandbox'
  ) as 'sandbox' | 'production';
  const applicationId = (map.get('squareApplicationId') || process.env.SQUARE_APPLICATION_ID || '').trim();
  const locationId = (map.get('squareLocationId') || process.env.SQUARE_LOCATION_ID || '').trim();
  const accessToken = (map.get('squareAccessToken') || process.env.SQUARE_ACCESS_TOKEN || '').trim();

  const configured = Boolean(applicationId && locationId && accessToken);

  return {
    environment,
    applicationId,
    locationId,
    accessToken,
    configured,
  };
}

function getSquareBaseUrl(environment: 'sandbox' | 'production') {
  return environment === 'production'
    ? 'https://connect.squareup.com'
    : 'https://connect.squareupsandbox.com';
}

export interface SquareChargeInput {
  sourceId: string;
  amount: number; // in dollars, e.g. 499.00
  currency?: string;
  referenceId: string;
  buyerEmail?: string;
  postalCode?: string;
  note?: string;
  cardBrand?: string;
  cardLast4?: string;
}

export interface SquareChargeResult {
  success: boolean;
  mode: 'live' | 'sandbox';
  paymentId?: string;
  orderId?: string;
  receiptUrl?: string;
  cardBrand?: string;
  cardLast4?: string;
  raw?: any;
  error?: string;
}

// STRICT Square Payments API v2 Charge (NO local simulation fallback)
export async function chargeSquarePayment(input: SquareChargeInput): Promise<SquareChargeResult> {
  const config = await getSquareConfig();
  const mode = config.environment === 'production' ? 'live' : 'sandbox';

  if (!config.configured) {
    return {
      success: false,
      mode,
      error:
        'Square Payment Gateway is not configured. Please add your Square Application ID, Location ID, and Access Token in .env or Admin Settings.',
    };
  }

  if (!input.sourceId || !String(input.sourceId).trim()) {
    return {
      success: false,
      mode,
      error: 'Missing Square payment token (source_id) from Square Web Payments SDK.',
    };
  }

  const amountCents = Math.round(input.amount * 100);
  if (amountCents <= 0) {
    return {
      success: false,
      mode,
      error: 'Payment amount must be greater than $0.00.',
    };
  }

  const currency = (input.currency || 'USD').toUpperCase();
  const baseUrl = getSquareBaseUrl(config.environment);

  try {
    const response = await fetch(`${baseUrl}/v2/payments`, {
      method: 'POST',
      headers: {
        'Square-Version': SQUARE_API_VERSION,
        Authorization: `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        idempotency_key: crypto.randomUUID(),
        source_id: String(input.sourceId).trim(),
        amount_money: {
          amount: amountCents,
          currency,
        },
        location_id: config.locationId,
        reference_id: input.referenceId,
        buyer_email_address: input.buyerEmail || undefined,
        billing_address: input.postalCode
          ? { postal_code: String(input.postalCode).trim(), country: 'US' }
          : undefined,
        note: input.note || `Syntrix Solutions Order ${input.referenceId}`,
        autocomplete: true,
      }),
    });

    const data: any = await response.json().catch(() => ({}));

    if (!response.ok || data.errors) {
      const errMsg =
        data?.errors?.map((e: any) => e.detail || e.code).join('; ') ||
        `Square API rejected payment (HTTP ${response.status})`;
      return {
        success: false,
        mode,
        error: errMsg,
        raw: data,
      };
    }

    const payment = data.payment;
    if (!payment || (payment.status !== 'COMPLETED' && payment.status !== 'APPROVED')) {
      return {
        success: false,
        mode,
        error: `Square payment was not completed (status: ${payment?.status || 'UNKNOWN'}).`,
        raw: data,
      };
    }

    return {
      success: true,
      mode,
      paymentId: payment.id,
      orderId: payment.order_id,
      receiptUrl: payment.receipt_url,
      cardBrand: payment.card_details?.card?.card_brand || input.cardBrand || 'CARD',
      cardLast4: payment.card_details?.card?.last_4 || input.cardLast4 || '',
      raw: payment,
    };
  } catch (err: any) {
    return {
      success: false,
      mode,
      error: err?.message || 'Unable to connect to Square Payments API.',
    };
  }
}

// STRICT Square Refunds API v2
export async function refundSquarePayment(params: {
  paymentId: string;
  amount: number;
  currency?: string;
  reason?: string;
}): Promise<{ success: boolean; refundId?: string; error?: string; raw?: any }> {
  const config = await getSquareConfig();
  if (!config.configured) {
    return {
      success: false,
      error: 'Square Payment Gateway is not configured. Cannot process Square refund.',
    };
  }

  const amountCents = Math.round(params.amount * 100);
  const currency = (params.currency || 'USD').toUpperCase();
  const baseUrl = getSquareBaseUrl(config.environment);

  try {
    const response = await fetch(`${baseUrl}/v2/refunds`, {
      method: 'POST',
      headers: {
        'Square-Version': SQUARE_API_VERSION,
        Authorization: `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        idempotency_key: crypto.randomUUID(),
        payment_id: params.paymentId,
        amount_money: {
          amount: amountCents,
          currency,
        },
        reason: params.reason || 'Customer refund request',
      }),
    });

    const data: any = await response.json().catch(() => ({}));
    if (!response.ok || data.errors) {
      const errMsg =
        data?.errors?.map((e: any) => e.detail || e.code).join('; ') ||
        `Square refund failed (HTTP ${response.status})`;
      return { success: false, error: errMsg, raw: data };
    }

    return {
      success: true,
      refundId: data.refund?.id,
      raw: data.refund,
    };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Unable to connect to Square Refund API.' };
  }
}

// Verify Square Credentials against Square Locations API
export async function verifySquareConnection(): Promise<{
  success: boolean;
  environment: 'sandbox' | 'production';
  locationName?: string;
  locationStatus?: string;
  currency?: string;
  error?: string;
}> {
  const config = await getSquareConfig();
  if (!config.configured) {
    return {
      success: false,
      environment: config.environment,
      error: 'Missing Square Application ID, Location ID, or Access Token.',
    };
  }

  const baseUrl = getSquareBaseUrl(config.environment);
  try {
    const response = await fetch(`${baseUrl}/v2/locations/${encodeURIComponent(config.locationId)}`, {
      method: 'GET',
      headers: {
        'Square-Version': SQUARE_API_VERSION,
        Authorization: `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    const data: any = await response.json().catch(() => ({}));
    if (!response.ok || data.errors) {
      const errMsg =
        data?.errors?.map((e: any) => e.detail || e.code).join('; ') ||
        `Square verification failed (HTTP ${response.status})`;
      return { success: false, environment: config.environment, error: errMsg };
    }

    return {
      success: true,
      environment: config.environment,
      locationName: data.location?.name,
      locationStatus: data.location?.status,
      currency: data.location?.currency,
    };
  } catch (err: any) {
    return {
      success: false,
      environment: config.environment,
      error: err?.message || 'Unable to reach Square API.',
    };
  }
}
