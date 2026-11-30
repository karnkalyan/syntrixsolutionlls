import React, { useState, useEffect } from 'react';
import PageHero from '../components/PageHero';
import { useCart } from '../context/CartContext';
import { useAuth } from '../hooks/useAuth';
import { apiRequest } from '../services/api';
import SquarePaymentForm, { SquareTokenResult } from '../components/SquarePaymentForm';
import type { Order, Page, SquarePublicConfig } from '../types';
import {
  ShoppingBag,
  UserCheck,
  User as UserIcon,
  CreditCard,
  FileText,
  CheckCircle2,
  Plus,
  Minus,
  Trash2,
  Printer,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

interface CheckoutPageProps {
  setCurrentPage: (page: Page) => void;
}

const CheckoutPage: React.FC<CheckoutPageProps> = ({ setCurrentPage }) => {
  const { items, subtotal, updateQuantity, removeFromCart, clearCart } = useCart();
  const { user, login, register } = useAuth();

  // Checkout mode: 'guest' | 'customer'
  const [checkoutMode, setCheckoutMode] = useState<'guest' | 'customer'>(user ? 'customer' : 'guest');
  const [customerAuthTab, setCustomerAuthTab] = useState<'login' | 'register'>('login');

  // Inline customer login/register form
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authCompany, setAuthCompany] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Billing / Shipping / Contact form
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCompany, setCustomerCompany] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [country, setCountry] = useState('United States');
  const [notes, setNotes] = useState('');

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState<'SQUARE' | 'INVOICE'>('SQUARE');
  const [squareConfig, setSquareConfig] = useState<SquarePublicConfig | null>(null);
  const [configError, setConfigError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  useEffect(() => {
    setConfigError('');
    apiRequest<SquarePublicConfig>('/payments/square/config')
      .then(setSquareConfig)
      .catch((err) => {
        setConfigError(
          err?.message || 'Unable to reach backend API server (port 5000). Please run "npm run dev" or "npm run server".'
        );
      });
  }, []);

  useEffect(() => {
    if (user) {
      setCheckoutMode('customer');
      setCustomerName((prev) => prev || user.name || '');
      setCustomerEmail((prev) => prev || user.email || '');
      setCustomerPhone((prev) => prev || user.phone || '');
      setCustomerCompany((prev) => prev || user.company || '');
      setBillingAddress((prev) => prev || user.address || '');
      setCity((prev) => prev || user.city || '');
      setState((prev) => prev || user.state || '');
      setZipCode((prev) => prev || user.zipCode || '');
      setCountry((prev) => prev || user.country || 'United States');
    }
  }, [user]);

  const taxRate = squareConfig?.taxRate || 0;
  const tax = Number(((subtotal * taxRate) / 100).toFixed(2));
  const total = Number((subtotal + tax).toFixed(2));

  const handleInlineAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res =
        customerAuthTab === 'login'
          ? await login(authEmail, authPassword)
          : await register({
              name: authName,
              email: authEmail,
              password: authPassword,
              phone: authPhone,
              company: authCompany,
            });
      if (!res.success) {
        setAuthError(res.error || 'Authentication failed');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const validateBilling = () => {
    if (!customerName.trim() || !customerEmail.trim()) {
      setError('Please enter your full name and email address.');
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(customerEmail)) {
      setError('Please enter a valid email address.');
      return false;
    }
    if (items.length === 0) {
      setError('Your cart is empty.');
      return false;
    }
    return true;
  };

  const submitOrder = async (squareToken?: SquareTokenResult) => {
    if (!validateBilling()) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: Order }>('/orders/checkout', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({
            packageId: i.packageId,
            title: i.title,
            description: i.description,
            period: i.period,
            quantity: i.quantity,
            unitPrice: i.price,
          })),
          isGuest: checkoutMode === 'guest' && !user,
          customerName,
          customerEmail,
          customerPhone,
          customerCompany,
          billingAddress,
          shippingAddress: billingAddress,
          city,
          state,
          zipCode: squareToken?.postalCode || zipCode,
          country,
          notes,
          paymentMethod,
          squareSourceId: squareToken?.sourceId,
          cardBrand: squareToken?.cardBrand,
          cardLast4: squareToken?.cardLast4,
        }),
      });
      setCompletedOrder(res.order);
      clearCart();
      window.scrollTo(0, 0);
    } catch (err: any) {
      setError(err?.message || 'Unable to complete order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Order Confirmation View
  if (completedOrder) {
    return (
      <>
        <PageHero
          title="Order Confirmed!"
          subtitle={`Thank you, ${completedOrder.customerName}. Your order ${completedOrder.orderNumber} has been received.`}
        />
        <section className="py-16 bg-gray-50">
          <div className="container mx-auto px-6 max-w-3xl">
            <div id="order-to-print" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle2 className="h-7 w-7 text-green-600" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Order {completedOrder.orderNumber}</h2>
                    <p className="text-sm text-gray-500">
                      {completedOrder.isGuest ? 'Guest Checkout' : 'Customer Account Checkout'} &bull;{' '}
                      {new Date(completedOrder.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold self-start sm:self-center ${
                    completedOrder.paymentStatus === 'PAID'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {completedOrder.paymentStatus}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div className="bg-gray-50 p-4 rounded-xl">
                  <h4 className="font-bold text-gray-800 mb-2">Customer & Billing</h4>
                  <p className="font-semibold text-gray-900">{completedOrder.customerName}</p>
                  <p className="text-gray-600">{completedOrder.customerEmail}</p>
                  {completedOrder.customerPhone && <p className="text-gray-600">{completedOrder.customerPhone}</p>}
                  {completedOrder.customerCompany && <p className="text-gray-600">{completedOrder.customerCompany}</p>}
                  {completedOrder.billingAddress && (
                    <p className="text-gray-600 mt-1">
                      {completedOrder.billingAddress}
                      {completedOrder.city ? `, ${completedOrder.city}` : ''}
                      {completedOrder.state ? `, ${completedOrder.state}` : ''} {completedOrder.zipCode}
                    </p>
                  )}
                </div>
                <div className="bg-gray-50 p-4 rounded-xl">
                  <h4 className="font-bold text-gray-800 mb-2">Payment Details</h4>
                  <p className="text-gray-700">
                    Method: <span className="font-semibold">{completedOrder.paymentMethod}</span>
                  </p>
                  {completedOrder.squarePaymentId && (
                    <p className="text-gray-700 break-all">
                      Square Tx ID: <span className="font-mono text-xs">{completedOrder.squarePaymentId}</span>
                    </p>
                  )}
                  {completedOrder.squareCardLast4 && (
                    <p className="text-gray-700">
                      Card: {completedOrder.squareCardBrand || 'Card'} ending in •••• {completedOrder.squareCardLast4}
                    </p>
                  )}
                  <p className="text-gray-700 mt-1">
                    Order Status: <span className="font-semibold text-[#D52036]">{completedOrder.status}</span>
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-gray-800 mb-3">Order Items</h4>
                <div className="border border-gray-100 rounded-xl overflow-hidden">
                  {completedOrder.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between items-center p-4 border-b last:border-b-0 border-gray-100 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-gray-900">{item.title}</p>
                        <p className="text-xs text-gray-500">
                          Qty {item.quantity} × ${item.unitPrice.toFixed(2)}/{item.period}
                        </p>
                      </div>
                      <span className="font-bold text-gray-900">${item.totalPrice.toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="bg-gray-50 p-4 space-y-1 text-sm">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal</span>
                      <span>${completedOrder.subtotal.toFixed(2)}</span>
                    </div>
                    {completedOrder.tax > 0 && (
                      <div className="flex justify-between text-gray-600">
                        <span>Tax</span>
                        <span>${completedOrder.tax.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-200">
                      <span>Total</span>
                      <span className="text-[#D52036]">${completedOrder.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2 no-print">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-2 bg-gray-100 text-gray-800 font-semibold py-2.5 px-5 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  Print Receipt
                </button>
                <button
                  onClick={() => {
                    if (user) {
                      setCurrentPage('Account');
                    } else {
                      try {
                        sessionStorage.setItem(
                          'lastOrderTrack',
                          JSON.stringify({
                            orderNumber: completedOrder.orderNumber,
                            email: completedOrder.customerEmail,
                          })
                        );
                      } catch {
                        // ignore
                      }
                      window.location.hash = `/track-order?orderNumber=${encodeURIComponent(
                        completedOrder.orderNumber
                      )}&email=${encodeURIComponent(completedOrder.customerEmail)}`;
                    }
                  }}
                  className="flex items-center gap-2 bg-[#D52036] text-white font-semibold py-2.5 px-5 rounded-lg hover:bg-red-700 transition-colors cursor-pointer"
                >
                  <span>{user ? 'View in My Orders' : 'Track This Order'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setCurrentPage('Packages')}
                  className="ml-auto text-sm font-semibold text-gray-600 hover:text-[#D52036] cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHero
        title="Checkout"
        subtitle="Complete your order as a Guest or Registered Customer with secure Square payments."
      />
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-6">
          {items.length === 0 ? (
            <div className="max-w-xl mx-auto bg-white rounded-2xl shadow-md p-10 text-center">
              <ShoppingBag className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Your cart is empty</h2>
              <p className="text-gray-500 mb-6">Add a service package to your cart before checking out.</p>
              <button
                onClick={() => setCurrentPage('Packages')}
                className="bg-[#D52036] text-white font-bold py-3 px-6 rounded-xl hover:bg-red-700 transition-colors"
              >
                Explore Packages
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Checkout Mode + Billing + Payment */}
              <div className="lg:col-span-7 space-y-6">
                {/* Step 1: Guest vs Customer Checkout */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">1. Checkout Type</h3>
                  {user ? (
                    <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-xl">
                      <div className="flex items-center gap-3">
                        <UserCheck className="h-6 w-6 text-green-600" />
                        <div>
                          <p className="font-bold text-green-900">Signed in as {user.name}</p>
                          <p className="text-xs text-green-700">{user.email} &bull; Order will be saved to your account</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold bg-green-200 text-green-900 px-2.5 py-1 rounded-full">
                        Customer Checkout
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <button
                          type="button"
                          onClick={() => setCheckoutMode('guest')}
                          className={`p-4 rounded-xl border-2 text-left transition-all ${
                            checkoutMode === 'guest'
                              ? 'border-[#D52036] bg-red-50/40'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-bold text-gray-900">
                            <UserIcon className="h-4 w-4 text-[#D52036]" />
                            <span>Guest Checkout</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">Fast checkout without creating an account</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCheckoutMode('customer')}
                          className={`p-4 rounded-xl border-2 text-left transition-all ${
                            checkoutMode === 'customer'
                              ? 'border-[#D52036] bg-red-50/40'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-bold text-gray-900">
                            <UserCheck className="h-4 w-4 text-[#D52036]" />
                            <span>Customer Checkout</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">Sign in or register to track all orders</p>
                        </button>
                      </div>

                      {checkoutMode === 'customer' && (
                        <div className="mt-4 p-5 bg-gray-50 rounded-xl border border-gray-200">
                          <div className="flex gap-4 border-b border-gray-200 pb-3 mb-4">
                            <button
                              type="button"
                              onClick={() => {
                                setCustomerAuthTab('login');
                                setAuthError('');
                              }}
                              className={`text-sm font-bold pb-1 ${
                                customerAuthTab === 'login'
                                  ? 'text-[#D52036] border-b-2 border-[#D52036]'
                                  : 'text-gray-500'
                              }`}
                            >
                              Existing Customer Sign In
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCustomerAuthTab('register');
                                setAuthError('');
                              }}
                              className={`text-sm font-bold pb-1 ${
                                customerAuthTab === 'register'
                                  ? 'text-[#D52036] border-b-2 border-[#D52036]'
                                  : 'text-gray-500'
                              }`}
                            >
                              Create Customer Account
                            </button>
                          </div>
                          {authError && (
                            <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg mb-3">{authError}</p>
                          )}
                          <form onSubmit={handleInlineAuth} className="space-y-3">
                            {customerAuthTab === 'register' && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input
                                  type="text"
                                  required
                                  placeholder="Full Name *"
                                  value={authName}
                                  onChange={(e) => setAuthName(e.target.value)}
                                  className="p-2.5 bg-white border border-gray-300 rounded-lg text-sm"
                                />
                                <input
                                  type="text"
                                  placeholder="Company (Optional)"
                                  value={authCompany}
                                  onChange={(e) => setAuthCompany(e.target.value)}
                                  className="p-2.5 bg-white border border-gray-300 rounded-lg text-sm"
                                />
                              </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <input
                                type="email"
                                required
                                placeholder="Email Address *"
                                value={authEmail}
                                onChange={(e) => setAuthEmail(e.target.value)}
                                className="p-2.5 bg-white border border-gray-300 rounded-lg text-sm"
                              />
                              <input
                                type="password"
                                required
                                placeholder="Password *"
                                value={authPassword}
                                onChange={(e) => setAuthPassword(e.target.value)}
                                className="p-2.5 bg-white border border-gray-300 rounded-lg text-sm"
                              />
                            </div>
                            {customerAuthTab === 'register' && (
                              <input
                                type="tel"
                                placeholder="Phone Number"
                                value={authPhone}
                                onChange={(e) => setAuthPhone(e.target.value)}
                                className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-sm"
                              />
                            )}
                            <button
                              type="submit"
                              disabled={authBusy}
                              className="bg-gray-900 text-white text-sm font-bold py-2.5 px-5 rounded-lg hover:bg-black disabled:opacity-60"
                            >
                              {authBusy
                                ? 'Please wait...'
                                : customerAuthTab === 'login'
                                ? 'Sign In & Continue'
                                : 'Create Account & Continue'}
                            </button>
                          </form>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Step 2: Customer & Billing Details */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
                  <h3 className="text-lg font-bold text-gray-900">2. Contact & Billing Details</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="John Smith"
                        className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#D52036]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="john@company.com"
                        className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#D52036]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+1 (510) 555-0199"
                        className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#D52036]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Company</label>
                      <input
                        type="text"
                        value={customerCompany}
                        onChange={(e) => setCustomerCompany(e.target.value)}
                        placeholder="Company LLC"
                        className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#D52036]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Billing Address</label>
                    <input
                      type="text"
                      value={billingAddress}
                      onChange={(e) => setBillingAddress(e.target.value)}
                      placeholder="Street address, suite, etc."
                      className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#D52036]"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      placeholder="City"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="p-2.5 border border-gray-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      placeholder="State"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="p-2.5 border border-gray-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      placeholder="ZIP Code"
                      value={zipCode}
                      onChange={(e) => setZipCode(e.target.value)}
                      className="p-2.5 border border-gray-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="p-2.5 border border-gray-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Order / Project Notes</label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Any special requirements, domain name, or preferred kickoff time..."
                      className="w-full p-2.5 border border-gray-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                {/* Step 3: Payment Method (Square Payment Gateway) */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                  <h3 className="text-lg font-bold text-gray-900">3. Payment Method</h3>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('SQUARE')}
                      className={`p-3.5 rounded-xl border-2 flex items-center gap-2.5 font-semibold text-sm transition-all ${
                        paymentMethod === 'SQUARE'
                          ? 'border-[#D52036] bg-red-50/40 text-gray-900'
                          : 'border-gray-200 text-gray-600'
                      }`}
                    >
                      <CreditCard className="h-5 w-5 text-[#D52036]" />
                      <span>Square Card Payment</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('INVOICE')}
                      className={`p-3.5 rounded-xl border-2 flex items-center gap-2.5 font-semibold text-sm transition-all ${
                        paymentMethod === 'INVOICE'
                          ? 'border-[#D52036] bg-red-50/40 text-gray-900'
                          : 'border-gray-200 text-gray-600'
                      }`}
                    >
                      <FileText className="h-5 w-5 text-[#D52036]" />
                      <span>Pay by Invoice</span>
                    </button>
                  </div>

                  {error && (
                    <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {paymentMethod === 'SQUARE' ? (
                    configError ? (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{configError}</span>
                      </div>
                    ) : (
                      <SquarePaymentForm
                        config={squareConfig}
                        amount={total}
                        submitting={submitting}
                        defaultName={customerName}
                        defaultEmail={customerEmail}
                        defaultPostalCode={zipCode}
                        onTokenize={(tokenRes) => submitOrder(tokenRes)}
                        onError={(msg) => setError(msg)}
                      />
                    )
                  ) : (
                    <div className="space-y-4">
                      <p className="text-sm text-gray-600 bg-gray-50 p-4 rounded-xl">
                        Place your order now and our billing team will email an official invoice to{' '}
                        <strong>{customerEmail || 'your email'}</strong> with bank transfer & card payment options.
                      </p>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => submitOrder()}
                        className="w-full bg-[#D52036] text-white font-bold py-3.5 px-6 rounded-xl hover:bg-red-700 disabled:opacity-60 transition-colors shadow-md"
                      >
                        {submitting ? 'Placing Order...' : `Place Order ($${total.toFixed(2)})`}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Order Summary */}
              <div className="lg:col-span-5 lg:sticky lg:top-28">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
                  <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
                    Order Summary ({items.reduce((s, i) => s + i.quantity, 0)} items)
                  </h3>
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {items.map((item) => (
                      <div key={item.id} className="flex gap-3 pb-3 border-b border-gray-100 last:border-b-0">
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-14 h-14 rounded-lg object-cover border border-gray-200 flex-shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-gray-900 truncate">{item.title}</p>
                          <p className="text-xs text-gray-500">
                            ${item.price.toFixed(2)} / {item.period}
                          </p>
                          <div className="flex items-center justify-between mt-2">
                            <div className="flex items-center border border-gray-200 rounded-md">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                className="p-1 text-gray-600 hover:bg-gray-100"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                className="p-1 text-gray-600 hover:bg-gray-100"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-gray-900">
                                ${(item.price * item.quantity).toFixed(2)}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeFromCart(item.id)}
                                className="text-gray-400 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-gray-100 pt-4 space-y-2 text-sm">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal</span>
                      <span>${subtotal.toFixed(2)}</span>
                    </div>
                    {taxRate > 0 && (
                      <div className="flex justify-between text-gray-600">
                        <span>Tax ({taxRate}%)</span>
                        <span>${tax.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-lg font-extrabold text-gray-900 pt-2 border-t border-gray-200">
                      <span>Total</span>
                      <span className="text-[#D52036]">${total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default CheckoutPage;
