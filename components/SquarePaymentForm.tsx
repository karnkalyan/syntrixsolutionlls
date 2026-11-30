import React, { useEffect, useRef, useState } from 'react';
import { CreditCard, Lock, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import type { SquarePublicConfig } from '../types';

declare global {
  interface Window {
    Square?: any;
  }
}

export interface SquareTokenResult {
  sourceId: string;
  cardBrand: string;
  cardLast4: string;
  cardholderName: string;
  postalCode: string;
}

interface SquarePaymentFormProps {
  config: SquarePublicConfig | null;
  amount: number;
  submitting: boolean;
  defaultName?: string;
  defaultEmail?: string;
  defaultPostalCode?: string;
  onTokenize: (result: SquareTokenResult) => void;
  onError: (msg: string) => void;
}

const SquarePaymentForm: React.FC<SquarePaymentFormProps> = ({
  config,
  amount,
  submitting,
  defaultName = '',
  defaultEmail = '',
  defaultPostalCode = '',
  onTokenize,
  onError,
}) => {
  const cardContainerRef = useRef<HTMLDivElement>(null);
  const cardInstanceRef = useRef<any>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkLoading, setSdkLoading] = useState(false);
  const [sdkError, setSdkError] = useState('');
  const [tokenizing, setTokenizing] = useState(false);

  const [cardholderName, setCardholderName] = useState(defaultName);
  const [postalCode, setPostalCode] = useState(defaultPostalCode);

  useEffect(() => {
    if (defaultName && !cardholderName) setCardholderName(defaultName);
  }, [defaultName, cardholderName]);

  useEffect(() => {
    if (defaultPostalCode && !postalCode) setPostalCode(defaultPostalCode);
  }, [defaultPostalCode, postalCode]);

  useEffect(() => {
    setSdkReady(false);
    setSdkError('');

    if (!config) return;
    if (!config.configured || !config.applicationId || !config.locationId) {
      return;
    }

    let cancelled = false;
    setSdkLoading(true);

    const initSquare = async () => {
      try {
        const existingScript = document.querySelector<HTMLScriptElement>('script[data-square-sdk="true"]');
        if (existingScript && existingScript.src !== config.sdkUrl) {
          existingScript.remove();
          delete window.Square;
        }

        if (!window.Square) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = config.sdkUrl;
            script.async = true;
            script.dataset.squareSdk = 'true';
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Failed to load Square Web Payments SDK script.'));
            document.body.appendChild(script);
          });
        }

        if (cancelled || !window.Square || !cardContainerRef.current) return;

        const payments = window.Square.payments(config.applicationId, config.locationId);
        const card = await payments.card({
          postalCode: defaultPostalCode || undefined,
          style: {
            '.input-container': {
              borderColor: '#d1d5db',
              borderRadius: '8px',
            },
            '.input-container.is-focus': {
              borderColor: '#D52036',
            },
            '.input-container.is-error': {
              borderColor: '#dc2626',
            },
            input: {
              backgroundColor: '#ffffff',
              color: '#111827',
              fontSize: '14px',
              fontFamily: 'helvetica neue, sans-serif',
            },
            'input::placeholder': {
              color: '#9ca3af',
            },
            '.message-text': {
              color: '#dc2626',
            },
          },
        });

        cardContainerRef.current.innerHTML = '';
        await card.attach(cardContainerRef.current);
        cardInstanceRef.current = card;
        if (!cancelled) {
          setSdkReady(true);
        }
      } catch (err: any) {
        if (!cancelled) {
          setSdkError(
            err?.message ||
              'Unable to initialize Square Web Payments SDK. Verify your Square Application ID and Location ID.'
          );
        }
      } finally {
        if (!cancelled) {
          setSdkLoading(false);
        }
      }
    };

    initSquare();

    return () => {
      cancelled = true;
      if (cardInstanceRef.current?.destroy) {
        try {
          cardInstanceRef.current.destroy();
        } catch {
          // ignore cleanup errors
        }
        cardInstanceRef.current = null;
      }
    };
  }, [config]);

  const handlePayClick = async () => {
    onError('');

    if (!config?.configured || !cardInstanceRef.current) {
      onError('Square card payment is unavailable until Square API credentials are configured.');
      return;
    }

    const nameTrimmed = cardholderName.trim();
    if (!nameTrimmed) {
      onError('Please enter the name on the card.');
      return;
    }

    const zipTrimmed = postalCode.trim();
    if (!zipTrimmed || zipTrimmed.length < 3) {
      onError('Please enter your billing ZIP / Postal code (e.g., 94103).');
      return;
    }

    setTokenizing(true);
    try {
      const nameParts = nameTrimmed.split(/\s+/);
      const givenName = nameParts[0] || nameTrimmed;
      const familyName = nameParts.slice(1).join(' ') || givenName;

      // Official Square Web Payments SDK SCA / Buyer Verification details
      // Solves CARD_DECLINED_VERIFICATION_REQUIRED and ADDRESS_VERIFICATION_FAILURE
      const verificationDetails = {
        amount: amount.toFixed(2),
        currencyCode: 'USD',
        intent: 'CHARGE',
        customerInitiated: true,
        sellerKeyedIn: false,
        billingContact: {
          givenName,
          familyName,
          email: defaultEmail || undefined,
          postalCode: zipTrimmed,
          countryCode: 'US',
        },
      };

      const result = await cardInstanceRef.current.tokenize(verificationDetails);
      if (result.status === 'OK' && result.token) {
        onTokenize({
          sourceId: result.token,
          cardBrand: result.details?.card?.brand || 'CARD',
          cardLast4: result.details?.card?.last4 || '',
          cardholderName: nameTrimmed,
          postalCode: zipTrimmed,
        });
      } else {
        const msg =
          result.errors?.map((e: any) => e.message).join(', ') ||
          'Card verification failed. Please check your card number, expiration date, CVV, and postal code.';
        onError(msg);
      }
    } catch (err: any) {
      onError(err?.message || 'Square card tokenization failed.');
    } finally {
      setTokenizing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2.5 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-[#D52036]" />
          <span className="font-bold text-gray-900">Credit / Debit Card</span>
        </div>
        <span className="text-xs font-semibold text-gray-500 flex items-center gap-1">
          <Lock className="h-3.5 w-3.5 text-emerald-600" />
          Powered by Square
        </span>
      </div>

      {!config ? (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-600 flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-[#D52036]" />
          <span>Loading payment gateway...</span>
        </div>
      ) : !config.configured ? (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Card payments are currently unavailable</p>
            <p className="text-xs text-red-600 mt-1">
              Square Payment Gateway credentials have not been configured yet. Please select{' '}
              <strong>Pay by Invoice</strong> or configure Square API keys in Admin Settings.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {sdkError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{sdkError}</span>
            </div>
          )}

          {/* Structured Cardholder Name & Billing ZIP row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Name on Card *
              </label>
              <input
                type="text"
                required
                value={cardholderName}
                onChange={(e) => setCardholderName(e.target.value)}
                placeholder="John Doe"
                className="w-full h-10 px-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#D52036]/20 focus:border-[#D52036]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Billing ZIP / Postal *
              </label>
              <input
                type="text"
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="94103"
                className="w-full h-10 px-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#D52036]/20 focus:border-[#D52036]"
              />
            </div>
          </div>

          {/* Square PCI-Compliant Card Input Container (Card Number, MM/YY, CVV, Postal) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-gray-700">
                Card Number, Expiry (MM/YY) & CVV *
              </label>
              <span className="text-[11px] text-gray-400">Encrypted by Square</span>
            </div>
            <div className="relative">
              <div ref={cardContainerRef} id="square-card-container" className="min-h-[60px]" />
              {sdkLoading && !sdkReady && !sdkError && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/90 rounded-lg border border-gray-200 text-xs text-gray-500 gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#D52036]" />
                  <span>Loading secure Square card fields...</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={submitting || tokenizing || !config?.configured || !sdkReady}
        onClick={handlePayClick}
        className="w-full flex items-center justify-center gap-2 bg-[#D52036] text-white font-bold py-3 px-5 rounded-xl hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer"
      >
        <Lock className="h-4 w-4" />
        <span>
          {submitting || tokenizing
            ? 'Processing with Square...'
            : `Pay $${amount.toFixed(2)}`}
        </span>
      </button>

      <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
        <ShieldCheck className="h-4 w-4 text-green-600" />
        <span>256-bit SSL encrypted checkout powered by Square</span>
      </div>
    </div>
  );
};

export default SquarePaymentForm;
