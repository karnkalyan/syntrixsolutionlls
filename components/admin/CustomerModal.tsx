import React, { useState, useEffect } from 'react';
import type { Customer, CustomerStatus, CustomerType } from '../../types';
import { useSiteData } from '../../context/SiteDataContext';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

interface CustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null;
}

const initialCustomerState = {
  name: '',
  company: '',
  email: '',
  phone: '',
  website: '',
  address: '',
  city: '',
  state: '',
  zipCode: '',
  country: 'United States',
  avatarUrl: '',
  customerType: 'REGISTERED' as CustomerType,
  status: 'ACTIVE' as CustomerStatus,
  tags: '',
  notes: '',
};

const CustomerModal: React.FC<CustomerModalProps> = ({ isOpen, onClose, customer }) => {
  const { addCustomer, updateCustomer } = useSiteData();
  const [formData, setFormData] = useState(initialCustomerState);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    if (customer) {
      setFormData({
        name: customer.name || '',
        company: customer.company || '',
        email: customer.email || '',
        phone: customer.phone || '',
        website: customer.website || '',
        address: customer.address || '',
        city: customer.city || '',
        state: customer.state || '',
        zipCode: customer.zipCode || '',
        country: customer.country || 'United States',
        avatarUrl: customer.avatarUrl || '',
        customerType: customer.customerType || 'REGISTERED',
        status: customer.status || 'ACTIVE',
        tags: customer.tags || '',
        notes: customer.notes || '',
      });
    } else {
      setFormData(initialCustomerState);
    }
  }, [customer, isOpen]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (customer) {
        await updateCustomer(customer.id, formData);
      } else {
        await addCustomer(formData);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save customer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
            initial={{ scale: 0.95, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={handleSubmit} className="flex flex-col h-full">
              <div className="p-5 border-b flex justify-between items-center flex-shrink-0">
                <h2 className="text-xl font-bold text-gray-800">
                  {customer ? 'Edit Customer' : 'Add New Customer'}
                </h2>
                <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-gray-100">
                  <X />
                </button>
              </div>
              <div className="p-5 space-y-4 overflow-y-auto flex-grow text-sm">
                {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-xs">{error}</div>}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="font-semibold text-xs text-gray-700 block mb-1">Full Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-xs text-gray-700 block mb-1">Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="font-semibold text-xs text-gray-700 block mb-1">Company</label>
                    <input
                      type="text"
                      name="company"
                      value={formData.company}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-xs text-gray-700 block mb-1">Phone</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="font-semibold text-xs text-gray-700 block mb-1">Customer Type</label>
                    <select
                      name="customerType"
                      value={formData.customerType}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded-lg bg-white"
                    >
                      <option value="REGISTERED">Registered</option>
                      <option value="GUEST">Guest</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-xs text-gray-700 block mb-1">Account Status</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded-lg bg-white"
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="VIP">VIP</option>
                      <option value="INACTIVE">Inactive</option>
                      <option value="BLOCKED">Blocked</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-xs text-gray-700 block mb-1">Address</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <input type="text" name="city" placeholder="City" value={formData.city} onChange={handleChange} className="p-2 border border-gray-300 rounded-lg" />
                  <input type="text" name="state" placeholder="State" value={formData.state} onChange={handleChange} className="p-2 border border-gray-300 rounded-lg" />
                  <input type="text" name="zipCode" placeholder="ZIP" value={formData.zipCode} onChange={handleChange} className="p-2 border border-gray-300 rounded-lg" />
                  <input type="text" name="country" placeholder="Country" value={formData.country} onChange={handleChange} className="p-2 border border-gray-300 rounded-lg" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="font-semibold text-xs text-gray-700 block mb-1">Website</label>
                    <input type="text" name="website" value={formData.website} onChange={handleChange} className="w-full p-2 border border-gray-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="font-semibold text-xs text-gray-700 block mb-1">Tags (comma separated)</label>
                    <input type="text" name="tags" placeholder="VIP, Enterprise, AMC" value={formData.tags} onChange={handleChange} className="w-full p-2 border border-gray-300 rounded-lg" />
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-xs text-gray-700 block mb-1">CRM Notes</label>
                  <textarea name="notes" rows={2} value={formData.notes} onChange={handleChange} className="w-full p-2 border border-gray-300 rounded-lg" />
                </div>
              </div>
              <div className="p-4 bg-gray-50 border-t flex justify-end space-x-3 flex-shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-gray-200 text-gray-800 font-semibold text-sm py-2 px-4 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#D52036] text-white font-semibold text-sm py-2 px-5 rounded-lg hover:bg-red-700 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Customer'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CustomerModal;
