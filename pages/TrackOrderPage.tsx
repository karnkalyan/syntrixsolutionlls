import React, { useState, useEffect, useCallback } from 'react';
import PageHero from '../components/PageHero';
import { apiRequest } from '../services/api';
import type { Order } from '../types';
import { Search, Package, CheckCircle2, Clock, AlertCircle } from 'lucide-react';

const TrackOrderPage: React.FC = () => {
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchOrder = useCallback(async (ordNum: string, em: string) => {
    if (!ordNum.trim() || !em.trim()) return;
    setError('');
    setOrder(null);
    setLoading(true);
    try {
      const data = await apiRequest<Order>(
        `/orders/track?orderNumber=${encodeURIComponent(ordNum.trim())}&email=${encodeURIComponent(em.trim())}`
      );
      setOrder(data);
    } catch (err: any) {
      setError(err?.message || 'Order not found. Please check your order number and email.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-fill and auto-track from URL hash query params (?orderNumber=...&email=...) or sessionStorage
  useEffect(() => {
    const hashQuery = window.location.hash.split('?')[1] || '';
    const params = new URLSearchParams(hashQuery);
    let initialOrder = params.get('orderNumber') || '';
    let initialEmail = params.get('email') || '';

    if (!initialOrder || !initialEmail) {
      try {
        const saved = sessionStorage.getItem('lastOrderTrack');
        if (saved) {
          const parsed = JSON.parse(saved);
          initialOrder = initialOrder || parsed.orderNumber || '';
          initialEmail = initialEmail || parsed.email || '';
        }
      } catch {
        // ignore
      }
    }

    if (initialOrder) setOrderNumber(initialOrder);
    if (initialEmail) setEmail(initialEmail);

    if (initialOrder && initialEmail) {
      fetchOrder(initialOrder, initialEmail);
    }
  }, [fetchOrder]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchOrder(orderNumber, email);
  };

  return (
    <>
      <PageHero
        title="Track Your Order"
        subtitle="Enter your order number and email address to check real-time order status and payment details."
      />
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-6 max-w-3xl">
          <form
            onSubmit={handleTrack}
            className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 md:p-8 mb-8"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Order Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., ORD-2026-1002"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#D52036]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#D52036]"
                />
              </div>
            </div>
            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full md:w-auto flex items-center justify-center gap-2 bg-[#D52036] text-white font-bold py-2.5 px-6 rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span>{loading ? 'Searching...' : 'Track Order'}</span>
            </button>
          </form>

          {order && (
            <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 md:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">{order.orderNumber}</h2>
                  <p className="text-sm text-gray-500">
                    Placed on {new Date(order.createdAt).toLocaleString()} &bull;{' '}
                    {order.isGuest ? 'Guest Order' : 'Registered Customer'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                    {order.status}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      order.paymentStatus === 'PAID'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {order.paymentStatus}
                  </span>
                </div>
              </div>

              {/* Status Timeline */}
              <div>
                <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#D52036]" /> Order Timeline
                </h3>
                <div className="space-y-3 border-l-2 border-gray-200 pl-4 ml-2">
                  {order.statusHistory.map((h) => (
                    <div key={h.id} className="relative">
                      <CheckCircle2 className="h-4 w-4 text-green-600 absolute -left-[25px] top-0.5 bg-white" />
                      <p className="text-sm font-bold text-gray-800">{h.status}</p>
                      <p className="text-xs text-gray-600">{h.note}</p>
                      <p className="text-[11px] text-gray-400">
                        {new Date(h.createdAt).toLocaleString()} &bull; {h.changedBy}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Items */}
              <div>
                <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                  <Package className="h-4 w-4 text-[#D52036]" /> Items Ordered
                </h3>
                <div className="border border-gray-100 rounded-xl overflow-hidden">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between p-4 border-b last:border-b-0 text-sm">
                      <div>
                        <p className="font-semibold text-gray-900">{item.title}</p>
                        <p className="text-xs text-gray-500">
                          Qty {item.quantity} × ${item.unitPrice.toFixed(2)}/{item.period}
                        </p>
                      </div>
                      <span className="font-bold">${item.totalPrice.toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="bg-gray-50 p-4 flex justify-between font-bold text-gray-900">
                    <span>Total</span>
                    <span className="text-[#D52036]">${order.total.toFixed(2)}</span>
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

export default TrackOrderPage;
