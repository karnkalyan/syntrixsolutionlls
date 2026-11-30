import React, { useEffect, useState } from 'react';
import PageHero from '../components/PageHero';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../context/CartContext';
import { apiRequest } from '../services/api';
import type { Order, Page } from '../types';
import { Package, User, LogOut, RefreshCw, CheckCircle2, CreditCard } from 'lucide-react';

interface CustomerPortalPageProps {
  setCurrentPage: (page: Page) => void;
}

const CustomerPortalPage: React.FC<CustomerPortalPageProps> = ({ setCurrentPage }) => {
  const { user, logout, updateProfile } = useAuth();
  const { addToCart } = useCart();
  const [activeTab, setActiveTab] = useState<'orders' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile fields
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [company, setCompany] = useState(user?.company || '');
  const [address, setAddress] = useState(user?.address || '');
  const [city, setCity] = useState(user?.city || '');
  const [state, setState] = useState(user?.state || '');
  const [zipCode, setZipCode] = useState(user?.zipCode || '');
  const [country, setCountry] = useState(user?.country || 'United States');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    if (!user) {
      setCurrentPage('Auth');
      return;
    }
    apiRequest<Order[]>('/orders/my-orders')
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [user, setCurrentPage]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg('');
    const res = await updateProfile({ name, phone, company, address, city, state, zipCode, country });
    setSaving(false);
    setSaveMsg(res.success ? 'Profile updated successfully!' : res.error || 'Failed to update profile');
  };

  const handleReorder = (order: Order) => {
    order.items.forEach((item) => {
      addToCart(
        {
          id: item.packageId || item.title,
          packageId: item.packageId || undefined,
          title: item.title,
          description: item.description,
          price: item.unitPrice,
          period: item.period,
        },
        item.quantity
      );
    });
  };

  if (!user) return null;

  return (
    <>
      <PageHero
        title={`Welcome, ${user.name}`}
        subtitle="Manage your orders, view Square payment receipts, and update your customer profile."
      />
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-6 max-w-5xl">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex gap-2 bg-white p-1.5 rounded-xl shadow-xs border border-gray-200">
              <button
                onClick={() => setActiveTab('orders')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-colors ${
                  activeTab === 'orders' ? 'bg-[#D52036] text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Package className="h-4 w-4" />
                My Orders ({orders.length})
              </button>
              <button
                onClick={() => setActiveTab('profile')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-colors ${
                  activeTab === 'profile' ? 'bg-[#D52036] text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <User className="h-4 w-4" />
                Profile & Billing
              </button>
            </div>

            <div className="flex items-center gap-3">
              {user.role === 'ADMIN' && (
                <button
                  onClick={() => setCurrentPage('Admin')}
                  className="bg-gray-900 text-white text-sm font-semibold py-2.5 px-4 rounded-lg hover:bg-black"
                >
                  Open Admin Panel
                </button>
              )}
              <button
                onClick={() => {
                  logout();
                  setCurrentPage('Home');
                }}
                className="flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-red-600 bg-white border border-gray-200 py-2.5 px-4 rounded-lg"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>

          {activeTab === 'orders' ? (
            loading ? (
              <div className="bg-white rounded-2xl p-12 text-center text-gray-500">Loading your orders...</div>
            ) : orders.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-gray-100">
                <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-gray-800">No orders yet</h3>
                <p className="text-sm text-gray-500 mb-6">Explore our packages and place your first order.</p>
                <button
                  onClick={() => setCurrentPage('Packages')}
                  className="bg-[#D52036] text-white font-bold py-2.5 px-6 rounded-xl hover:bg-red-700"
                >
                  Browse Packages
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">{order.orderNumber}</h3>
                        <p className="text-xs text-gray-500">
                          {new Date(order.createdAt).toLocaleString()} &bull; {order.paymentMethod}
                          {order.squareCardLast4 ? ` (•••• ${order.squareCardLast4})` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                          {order.status}
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            order.paymentStatus === 'PAID'
                              ? 'bg-green-100 text-green-800'
                              : order.paymentStatus === 'REFUNDED'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {order.paymentStatus}
                        </span>
                        <span className="text-lg font-extrabold text-[#D52036] ml-2">
                          ${order.total.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm">
                          <span className="text-gray-700">
                            {item.title} <span className="text-gray-400">× {item.quantity}</span>
                          </span>
                          <span className="font-semibold text-gray-900">${item.totalPrice.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        {order.squarePaymentId && (
                          <span className="flex items-center gap-1">
                            <CreditCard className="h-3.5 w-3.5 text-green-600" />
                            Square ID: <code className="font-mono">{order.squarePaymentId}</code>
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => handleReorder(order)}
                        className="flex items-center gap-1.5 text-xs font-bold text-[#D52036] hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Reorder Items
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8 max-w-2xl space-y-4"
            >
              <h3 className="text-xl font-bold text-gray-900 mb-2">Customer Profile</h3>
              {saveMsg && (
                <div className="p-3 bg-green-50 text-green-800 rounded-lg text-sm flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  {saveMsg}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 rounded-lg text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full p-2.5 border border-gray-200 bg-gray-100 rounded-lg text-sm text-gray-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Company</label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Street Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm"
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
                  placeholder="ZIP"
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
              <button
                type="submit"
                disabled={saving}
                className="bg-[#D52036] text-white font-bold py-2.5 px-6 rounded-lg hover:bg-red-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
};

export default CustomerPortalPage;
