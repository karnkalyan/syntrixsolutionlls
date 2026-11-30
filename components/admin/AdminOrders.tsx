// AdminOrders: Full-Width Shadcn Table + Pagination + Action Dropdown + Working Print Receipt + Auto-Invoice
import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { apiRequest } from '../../services/api';
import { useSiteData } from '../../context/SiteDataContext';
import type { Order, OrderStatus, PaymentStatus } from '../../types';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Textarea,
  Select,
  Label,
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  ActionDropdown,
  TablePagination,
  usePagination,
  PageTransition,
} from '../ui/shadcn';
import {
  Search,
  Plus,
  Eye,
  Edit,
  Trash2,
  Download,
  RefreshCw,
  CreditCard,
  FileText,
  ArrowLeft,
  RotateCcw,
  ShoppingBag,
  DollarSign,
  Clock,
  Users,
  CheckCircle2,
  Printer,
} from 'lucide-react';

const ORDER_STATUSES: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PROCESSING', 'COMPLETED', 'CANCELLED', 'REFUNDED'];
const PAYMENT_STATUSES: PaymentStatus[] = ['UNPAID', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'];

const statusVariant = (status: OrderStatus) => {
  switch (status) {
    case 'COMPLETED': return 'success' as const;
    case 'CONFIRMED': return 'info' as const;
    case 'PROCESSING': return 'info' as const;
    case 'PENDING': return 'warning' as const;
    case 'REFUNDED': return 'purple' as const;
    default: return 'secondary' as const;
  }
};

const paymentVariant = (status: PaymentStatus) => {
  switch (status) {
    case 'PAID': return 'success' as const;
    case 'UNPAID': return 'warning' as const;
    case 'FAILED': return 'destructive' as const;
    case 'REFUNDED':
    case 'PARTIALLY_REFUNDED': return 'purple' as const;
    default: return 'secondary' as const;
  }
};

const AdminOrders: React.FC = () => {
  const { customers, packages, refreshCustomers, refreshInvoices } = useSiteData();
  const [view, setView] = useState<'list' | 'detail' | 'create'>('list');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [checkoutTypeFilter, setCheckoutTypeFilter] = useState('ALL');

  // Detail page state
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [editStatus, setEditStatus] = useState<OrderStatus>('PENDING');
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>('UNPAID');
  const [editAdminNotes, setEditAdminNotes] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [savingUpdate, setSavingUpdate] = useState(false);

  // Refund state
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refunding, setRefunding] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  // Create page state
  const [newCustomerId, setNewCustomerId] = useState('');
  const [newIsGuest, setNewIsGuest] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newPaymentMethod, setNewPaymentMethod] = useState('INVOICE');
  const [newPaymentStatus, setNewPaymentStatus] = useState<PaymentStatus>('UNPAID');
  const [newStatus, setNewStatus] = useState<OrderStatus>('PENDING');
  const [newNotes, setNewNotes] = useState('');
  const [newItems, setNewItems] = useState<
    { title: string; unitPrice: number; quantity: number; period: string; packageId?: string }[]
  >([{ title: '', unitPrice: 0, quantity: 1, period: 'mo' }]);
  const [creating, setCreating] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (paymentFilter !== 'ALL') params.set('paymentStatus', paymentFilter);
      if (checkoutTypeFilter !== 'ALL') params.set('checkoutType', checkoutTypeFilter);
      const data = await apiRequest<Order[]>(`/orders?${params.toString()}`);
      setOrders(data);
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, paymentFilter, checkoutTypeFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const pagination = usePagination(orders, 10);

  const openOrderDetailPage = (order: Order, triggerPrint = false) => {
    setSelectedOrder(order);
    setEditStatus(order.status);
    setEditPaymentStatus(order.paymentStatus);
    setEditAdminNotes(order.adminNotes || '');
    setStatusNote('');
    setRefundAmount(Math.max(0, order.total - order.refundedAmount).toFixed(2));
    setRefundReason('');
    setActionMessage('');
    setView('detail');
    if (triggerPrint) {
      setTimeout(() => window.print(), 250);
    }
  };

  const handlePrintOrder = () => {
    window.print();
  };

  const handleSaveOrderUpdate = async () => {
    if (!selectedOrder) return;
    setSavingUpdate(true);
    setActionMessage('');
    try {
      const updated = await apiRequest<Order & { autoGeneratedInvoice?: { invoiceNumber: string } | null }>(
        `/orders/${selectedOrder.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: editStatus,
            paymentStatus: editPaymentStatus,
            adminNotes: editAdminNotes,
            statusNote,
          }),
        }
      );
      setSelectedOrder(updated);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setStatusNote('');
      if (updated.autoGeneratedInvoice) {
        setActionMessage(
          `Order updated to COMPLETED. Invoice ${updated.autoGeneratedInvoice.invoiceNumber} was automatically created!`
        );
        refreshInvoices();
      } else {
        setActionMessage('Order updated successfully.');
      }
      refreshCustomers();
    } catch (err: any) {
      setActionMessage(err?.message || 'Failed to update order.');
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleRefund = async () => {
    if (!selectedOrder) return;
    if (!window.confirm(`Issue a refund of $${refundAmount} for ${selectedOrder.orderNumber}?`)) return;
    setRefunding(true);
    setActionMessage('');
    try {
      const updated = await apiRequest<Order>(`/orders/${selectedOrder.id}/refund`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(refundAmount),
          reason: refundReason || 'Admin refund',
        }),
      });
      setSelectedOrder(updated);
      setEditStatus(updated.status);
      setEditPaymentStatus(updated.paymentStatus);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setActionMessage('Refund processed successfully.');
      refreshCustomers();
    } catch (err: any) {
      setActionMessage(err?.message || 'Refund failed.');
    } finally {
      setRefunding(false);
    }
  };

  const handleGenerateInvoice = async (orderId: string) => {
    setActionMessage('');
    try {
      const inv = await apiRequest<any>(`/orders/${orderId}/generate-invoice`, { method: 'POST' });
      setActionMessage(`Invoice ${inv.invoiceNumber} is ready in the Invoices section.`);
      refreshInvoices();
    } catch (err: any) {
      setActionMessage(err?.message || 'Failed to generate invoice.');
    }
  };

  const handleDeleteOrder = async (id: string, orderNumber: string) => {
    if (!window.confirm(`Permanently delete order ${orderNumber}?`)) return;
    try {
      await apiRequest(`/orders/${id}`, { method: 'DELETE' });
      setOrders((prev) => prev.filter((o) => o.id !== id));
      if (selectedOrder?.id === id) {
        setSelectedOrder(null);
        setView('list');
      }
      refreshCustomers();
    } catch (err: any) {
      alert(err?.message || 'Delete failed');
    }
  };

  const handleExportCSV = () => {
    const headers = ['Order Number', 'Date', 'Customer', 'Email', 'Type', 'Status', 'Payment Status', 'Method', 'Square Tx ID', 'Total'];
    const rows = orders.map((o) => [
      o.orderNumber,
      new Date(o.createdAt).toISOString().split('T')[0],
      `"${o.customerName}"`,
      o.customerEmail,
      o.isGuest ? 'Guest' : 'Customer',
      o.status,
      o.paymentStatus,
      o.paymentMethod,
      o.squarePaymentId || '',
      o.total.toFixed(2),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `syntrix-orders-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectExistingCustomer = (custId: string) => {
    setNewCustomerId(custId);
    const c = customers.find((x) => x.id === custId);
    if (c) {
      setNewName(c.name);
      setNewEmail(c.email);
      setNewPhone(c.phone || '');
      setNewCompany(c.company || '');
      setNewAddress(c.address || '');
      setNewIsGuest(c.customerType === 'GUEST');
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = newItems.filter((i) => i.title.trim() && i.unitPrice >= 0);
    if (!validItems.length) {
      alert('Please select at least one package/item.');
      return;
    }
    setCreating(true);
    try {
      await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerId: newCustomerId || undefined,
          isGuest: newIsGuest,
          customerName: newName,
          customerEmail: newEmail,
          customerPhone: newPhone,
          customerCompany: newCompany,
          billingAddress: newAddress,
          paymentMethod: newPaymentMethod,
          paymentStatus: newPaymentStatus,
          status: newStatus,
          notes: newNotes,
          items: validItems,
        }),
      });
      setView('list');
      setNewCustomerId('');
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewCompany('');
      setNewAddress('');
      setNewNotes('');
      setNewItems([{ title: '', unitPrice: 0, quantity: 1, period: 'mo' }]);
      loadOrders();
      refreshCustomers();
      refreshInvoices();
    } catch (err: any) {
      alert(err?.message || 'Failed to create order');
    } finally {
      setCreating(false);
    }
  };

  const totalRevenue = orders
    .filter((o) => o.paymentStatus === 'PAID' || o.paymentStatus === 'PARTIALLY_REFUNDED')
    .reduce((s, o) => s + Math.max(0, o.total - o.refundedAmount), 0);
  const pendingCount = orders.filter((o) => o.status === 'PENDING' || o.status === 'PROCESSING').length;
  const guestCount = orders.filter((o) => o.isGuest).length;
  const registeredCount = orders.length - guestCount;

  return (
    <AnimatePresence mode="wait">
      {/* FULL-PAGE ORDER DETAIL + PRINTABLE ORDER RECEIPT */}
      {view === 'detail' && selectedOrder ? (
        <PageTransition key="order-detail" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setView('list')}>
                <ArrowLeft className="h-4 w-4" />
                Back to Orders
              </Button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-[#15253e]">{selectedOrder.orderNumber}</h2>
                  <Badge variant={statusVariant(selectedOrder.status)}>{selectedOrder.status}</Badge>
                  <Badge variant={paymentVariant(selectedOrder.paymentStatus)}>{selectedOrder.paymentStatus}</Badge>
                </div>
                <p className="text-xs text-[#61728b] mt-0.5">
                  {selectedOrder.isGuest ? 'Guest Checkout' : 'Registered Customer'} · Placed{' '}
                  {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => handleGenerateInvoice(selectedOrder.id)}>
                <FileText className="h-4 w-4" />
                Generate Invoice
              </Button>
              <Button variant="default" size="sm" onClick={handlePrintOrder}>
                <Printer className="h-4 w-4" />
                Print Order
              </Button>
            </div>
          </div>

          {actionMessage && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm flex items-center gap-2 no-print">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{actionMessage}</span>
            </div>
          )}

          {/* Dedicated Printable Order Receipt (visible on Print via #order-to-print CSS) */}
          <div id="order-to-print" className="hidden print:block bg-white text-slate-900 p-8">
            <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6 mb-6">
              <div>
                <img src="/logo.png" alt="Syntrix Solutions LLC" className="h-12 w-auto object-contain mb-2" />
                <p className="text-xs text-slate-600">1001 Hensley St Ste H, Richmond, CA 94801</p>
                <p className="text-xs text-slate-600">syntrixsolutionsllc@gmail.com · +1 (510) 850-7000</p>
              </div>
              <div className="text-right">
                <h1 className="text-2xl font-extrabold uppercase tracking-wide text-slate-900">Order Receipt</h1>
                <p className="text-sm font-bold text-[#D52036] mt-1">{selectedOrder.orderNumber}</p>
                <p className="text-xs text-slate-500 mt-1">Date: {new Date(selectedOrder.createdAt).toLocaleDateString()}</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Status: <strong>{selectedOrder.status}</strong> · Payment: <strong>{selectedOrder.paymentStatus}</strong>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 mb-6 text-xs">
              <div>
                <h3 className="font-bold uppercase text-slate-500 mb-1">Billed To</h3>
                <p className="font-bold text-sm text-slate-900">{selectedOrder.customerName}</p>
                <p>{selectedOrder.customerEmail}</p>
                {selectedOrder.customerPhone && <p>{selectedOrder.customerPhone}</p>}
                {selectedOrder.customerCompany && <p>{selectedOrder.customerCompany}</p>}
                {selectedOrder.billingAddress && (
                  <p>
                    {selectedOrder.billingAddress}
                    {selectedOrder.city ? `, ${selectedOrder.city}` : ''}
                    {selectedOrder.state ? `, ${selectedOrder.state}` : ''} {selectedOrder.zipCode}
                  </p>
                )}
              </div>
              <div className="text-right">
                <h3 className="font-bold uppercase text-slate-500 mb-1">Payment Information</h3>
                <p>Method: <strong>{selectedOrder.paymentMethod}</strong></p>
                {selectedOrder.squarePaymentId && <p>Square Tx ID: {selectedOrder.squarePaymentId}</p>}
                {selectedOrder.squareCardLast4 && (
                  <p>Card: {selectedOrder.squareCardBrand || 'Card'} •••• {selectedOrder.squareCardLast4}</p>
                )}
              </div>
            </div>

            <table className="w-full text-left border-collapse text-xs mb-6">
              <thead>
                <tr className="border-b-2 border-slate-300 bg-slate-50">
                  <th className="py-2.5 px-3 font-bold">Item / Package</th>
                  <th className="py-2.5 px-3 text-center font-bold">Qty</th>
                  <th className="py-2.5 px-3 text-right font-bold">Unit Price</th>
                  <th className="py-2.5 px-3 text-right font-bold">Total</th>
                </tr>
              </thead>
              <tbody>
                {selectedOrder.items.map((item) => (
                  <tr key={item.id} className="border-b border-slate-200">
                    <td className="py-2.5 px-3 font-medium">
                      {item.title} <span className="text-slate-500">({item.period})</span>
                    </td>
                    <td className="py-2.5 px-3 text-center">{item.quantity}</td>
                    <td className="py-2.5 px-3 text-right">${item.unitPrice.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right font-semibold">${item.totalPrice.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="w-64 ml-auto text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal:</span>
                <span>${selectedOrder.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Tax:</span>
                <span>${selectedOrder.tax.toFixed(2)}</span>
              </div>
              {selectedOrder.refundedAmount > 0 && (
                <div className="flex justify-between text-purple-700">
                  <span>Refunded:</span>
                  <span>-${selectedOrder.refundedAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold border-t-2 border-slate-900 pt-2">
                <span>Total:</span>
                <span>${selectedOrder.total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Interactive Screen Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 no-print">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Order Items</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item</TableHead>
                        <TableHead className="text-center">Qty</TableHead>
                        <TableHead className="text-right">Unit Price</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedOrder.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <p className="font-semibold text-[#182d4c]">{item.title}</p>
                            <p className="text-xs text-[#61728b]">Billing: {item.period}</p>
                          </TableCell>
                          <TableCell className="text-center">{item.quantity}</TableCell>
                          <TableCell className="text-right">${item.unitPrice.toFixed(2)}</TableCell>
                          <TableCell className="text-right font-semibold">${item.totalPrice.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <div className="mt-4 pt-4 border-t border-[#edf1f7] space-y-1.5 text-sm max-w-xs ml-auto">
                    <div className="flex justify-between text-[#61728b]">
                      <span>Subtotal</span>
                      <span>${selectedOrder.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[#61728b]">
                      <span>Tax</span>
                      <span>${selectedOrder.tax.toFixed(2)}</span>
                    </div>
                    {selectedOrder.refundedAmount > 0 && (
                      <div className="flex justify-between text-purple-700 font-medium">
                        <span>Refunded</span>
                        <span>-${selectedOrder.refundedAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-bold text-[#15253e] pt-2 border-t">
                      <span>Total</span>
                      <span className="text-[#D52036]">${selectedOrder.total.toFixed(2)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Update Fulfillment & Payment</CardTitle>
                  <CardDescription>
                    Setting status to <strong>COMPLETED</strong> automatically creates an Invoice for this order.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Order Status</Label>
                      <Select value={editStatus} onChange={(e) => setEditStatus(e.target.value as OrderStatus)}>
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <Label>Payment Status</Label>
                      <Select value={editPaymentStatus} onChange={(e) => setEditPaymentStatus(e.target.value as PaymentStatus)}>
                        {PAYMENT_STATUSES.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label>Timeline Note (Optional)</Label>
                    <Input
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="e.g., Onboarding completed & credentials sent"
                    />
                  </div>
                  <div>
                    <Label>Internal Admin Notes</Label>
                    <Textarea
                      rows={3}
                      value={editAdminNotes}
                      onChange={(e) => setEditAdminNotes(e.target.value)}
                      placeholder="Private notes visible only to admins..."
                    />
                  </div>
                  <Button variant="destructive" onClick={handleSaveOrderUpdate} disabled={savingUpdate}>
                    {savingUpdate ? 'Saving Changes...' : 'Save Order Changes'}
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Order Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 border-l-2 border-[#dfe7f3] pl-4 ml-2">
                    {selectedOrder.statusHistory?.map((h) => (
                      <div key={h.id} className="relative">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#2460d9] absolute -left-[21px] top-1.5 ring-4 ring-white" />
                        <p className="text-sm font-semibold text-[#182d4c]">{h.status}</p>
                        <p className="text-xs text-[#425b7b]">{h.note}</p>
                        <p className="text-[11px] text-[#61728b] mt-0.5">
                          {new Date(h.createdAt).toLocaleString()} · {h.changedBy}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Customer Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="font-semibold text-[#182d4c]">{selectedOrder.customerName}</p>
                  <p className="text-[#425b7b]">{selectedOrder.customerEmail}</p>
                  {selectedOrder.customerPhone && <p className="text-[#425b7b]">{selectedOrder.customerPhone}</p>}
                  {selectedOrder.customerCompany && <p className="text-[#425b7b]">{selectedOrder.customerCompany}</p>}
                  {selectedOrder.billingAddress && (
                    <p className="text-[#61728b] pt-1">
                      {selectedOrder.billingAddress}
                      {selectedOrder.city ? `, ${selectedOrder.city}` : ''}
                      {selectedOrder.state ? `, ${selectedOrder.state}` : ''} {selectedOrder.zipCode}
                    </p>
                  )}
                  {selectedOrder.notes && (
                    <div className="mt-3 p-3 bg-[#f6f8fd] rounded-xl text-xs text-[#425b7b]">
                      <strong>Customer Note:</strong> {selectedOrder.notes}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-[#2460d9]" />
                    <span>Square Payment</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p>Method: <strong>{selectedOrder.paymentMethod}</strong></p>
                  {selectedOrder.squarePaymentId && (
                    <p className="text-xs break-all">
                      Square Tx ID: <code className="bg-[#eaf1fd] text-[#2254ae] px-1.5 py-0.5 rounded">{selectedOrder.squarePaymentId}</code>
                    </p>
                  )}
                  {selectedOrder.squareCardLast4 && (
                    <p>Card: {selectedOrder.squareCardBrand || 'Card'} •••• {selectedOrder.squareCardLast4}</p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-purple-200/80 bg-purple-50/40">
                <CardHeader>
                  <CardTitle className="text-purple-950 flex items-center gap-2">
                    <RotateCcw className="h-4 w-4" />
                    <span>Issue Refund</span>
                  </CardTitle>
                  <CardDescription className="text-purple-700">
                    Refundable balance: ${Math.max(0, selectedOrder.total - selectedOrder.refundedAmount).toFixed(2)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <Label>Amount (USD)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Reason</Label>
                    <Input
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                      placeholder="Refund reason"
                    />
                  </div>
                  <Button
                    onClick={handleRefund}
                    disabled={refunding || selectedOrder.total - selectedOrder.refundedAmount <= 0}
                    className="w-full bg-purple-700 hover:bg-purple-800 text-white"
                  >
                    {refunding ? 'Processing Refund...' : 'Process Refund'}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </PageTransition>
      ) : view === 'create' ? (
        /* FULL-PAGE CREATE MANUAL ORDER */
        <PageTransition key="order-create" className="space-y-6">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => setView('list')}>
              <ArrowLeft className="h-4 w-4" />
              Back to Orders
            </Button>
            <div>
              <h2 className="text-xl font-bold text-[#15253e]">Create Manual Order</h2>
              <p className="text-xs text-[#61728b]">Create an order for an existing customer or guest.</p>
            </div>
          </div>

          <form onSubmit={handleCreateOrder} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Customer & Items</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Select Existing Customer (Optional)</Label>
                  <Select value={newCustomerId} onChange={(e) => handleSelectExistingCustomer(e.target.value)}>
                    <option value="">-- Enter new or guest customer manually --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.email})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Customer Name *</Label>
                    <Input required value={newName} onChange={(e) => setNewName(e.target.value)} />
                  </div>
                  <div>
                    <Label>Email *</Label>
                    <Input required type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
                  </div>
                  <div>
                    <Label>Phone</Label>
                    <Input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
                  </div>
                  <div>
                    <Label>Company</Label>
                    <Input value={newCompany} onChange={(e) => setNewCompany(e.target.value)} />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-[#425b7b]">
                  <input type="checkbox" checked={newIsGuest} onChange={(e) => setNewIsGuest(e.target.checked)} />
                  Mark as Guest Checkout Order
                </label>

                <div className="pt-3 border-t space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="mb-0">Line Items</Label>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setNewItems((prev) => [...prev, { title: '', unitPrice: 0, quantity: 1, period: 'mo' }])}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Item
                    </Button>
                  </div>
                  {newItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <div className="sm:col-span-6">
                        <Select
                          value={item.title}
                          onChange={(e) => {
                            const pkg = packages.find((p) => p.title === e.target.value);
                            setNewItems((prev) =>
                              prev.map((it, i) =>
                                i === idx
                                  ? {
                                      ...it,
                                      title: e.target.value,
                                      unitPrice: pkg ? pkg.price : it.unitPrice,
                                      period: pkg ? pkg.period : it.period,
                                      packageId: pkg?.id,
                                    }
                                  : it
                              )
                            );
                          }}
                        >
                          <option value="">Select package...</option>
                          {packages.map((p) => (
                            <option key={p.id || p.title} value={p.title}>
                              {p.title} (${p.price})
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div className="sm:col-span-2">
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) =>
                            setNewItems((prev) => prev.map((it, i) => (i === idx ? { ...it, quantity: Number(e.target.value) || 1 } : it)))
                          }
                          placeholder="Qty"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Input
                          type="number"
                          step="0.01"
                          value={item.unitPrice}
                          onChange={(e) =>
                            setNewItems((prev) => prev.map((it, i) => (i === idx ? { ...it, unitPrice: Number(e.target.value) || 0 } : it)))
                          }
                          placeholder="Price"
                        />
                      </div>
                      <div className="sm:col-span-1 text-right">
                        {newItems.length > 1 && (
                          <Button size="icon" variant="ghost" onClick={() => setNewItems((prev) => prev.filter((_, i) => i !== idx))}>
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Order Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Payment Method</Label>
                  <Select value={newPaymentMethod} onChange={(e) => setNewPaymentMethod(e.target.value)}>
                    <option value="INVOICE">Invoice</option>
                    <option value="SQUARE">Square</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="MANUAL">Manual</option>
                  </Select>
                </div>
                <div>
                  <Label>Payment Status</Label>
                  <Select value={newPaymentStatus} onChange={(e) => setNewPaymentStatus(e.target.value as PaymentStatus)}>
                    {PAYMENT_STATUSES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </Select>
                </div>
                <div>
                  <Label>Order Status</Label>
                  <Select value={newStatus} onChange={(e) => setNewStatus(e.target.value as OrderStatus)}>
                    {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </Select>
                </div>
                <div>
                  <Label>Notes</Label>
                  <Textarea rows={3} value={newNotes} onChange={(e) => setNewNotes(e.target.value)} />
                </div>
                <div className="pt-2 space-y-2">
                  <Button type="submit" variant="destructive" disabled={creating} className="w-full">
                    {creating ? 'Creating Order...' : 'Create Order'}
                  </Button>
                  <Button variant="outline" onClick={() => setView('list')} className="w-full">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </PageTransition>
      ) : (
        /* LIST VIEW */
        <PageTransition key="order-list" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 flex justify-between items-center">
                <div>
                  <p className="text-xs font-semibold text-[#61728b] uppercase">Total Orders</p>
                  <p className="text-2xl font-extrabold text-[#15253e] mt-1 tabular-nums">{orders.length}</p>
                </div>
                <div className="p-2.5 bg-[#e8f0ff] rounded-xl text-[#275cc0]"><ShoppingBag className="h-5 w-5" /></div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex justify-between items-center">
                <div>
                  <p className="text-xs font-semibold text-[#61728b] uppercase">Paid Revenue</p>
                  <p className="text-2xl font-extrabold text-[#15253e] mt-1 tabular-nums">
                    ${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="p-2.5 bg-[#e4f5f3] rounded-xl text-[#08766b]"><DollarSign className="h-5 w-5" /></div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex justify-between items-center">
                <div>
                  <p className="text-xs font-semibold text-[#61728b] uppercase">Pending / Active</p>
                  <p className="text-2xl font-extrabold text-[#15253e] mt-1 tabular-nums">{pendingCount}</p>
                </div>
                <div className="p-2.5 bg-[#fff0e6] rounded-xl text-[#ad460f]"><Clock className="h-5 w-5" /></div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex justify-between items-center">
                <div>
                  <p className="text-xs font-semibold text-[#61728b] uppercase">Customer / Guest</p>
                  <p className="text-2xl font-extrabold text-[#15253e] mt-1 tabular-nums">{registeredCount} / {guestCount}</p>
                </div>
                <div className="p-2.5 bg-[#efecff] rounded-xl text-[#6341bd]"><Users className="h-5 w-5" /></div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Order Management</CardTitle>
                <CardDescription>
                  Manage orders, Square payments, refunds, and automatic invoice creation on completion.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={loadOrders}>
                  <RefreshCw className="h-3.5 w-3.5" /> Refresh
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportCSV}>
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </Button>
                <Button variant="destructive" size="sm" onClick={() => setView('create')}>
                  <Plus className="h-4 w-4" /> Create Order
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="relative">
                  <Search className="h-4 w-4 text-[#61728b] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="Search order #, email, Square ID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="ALL">All Order Statuses</option>
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
                <Select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
                  <option value="ALL">All Payment Statuses</option>
                  {PAYMENT_STATUSES.map((p) => <option key={p} value={p}>{p}</option>)}
                </Select>
                <Select value={checkoutTypeFilter} onChange={(e) => setCheckoutTypeFilter(e.target.value)}>
                  <option value="ALL">All Checkout Types</option>
                  <option value="CUSTOMER">Registered Customer</option>
                  <option value="GUEST">Guest Checkout</option>
                </Select>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-10 text-[#61728b]">Loading orders...</TableCell>
                    </TableRow>
                  ) : pagination.paginatedItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-10 text-[#61728b]">No orders found.</TableCell>
                    </TableRow>
                  ) : (
                    pagination.paginatedItems.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="whitespace-nowrap">
                          <button
                            onClick={() => openOrderDetailPage(order)}
                            className="font-bold text-[#2254ae] hover:underline text-left cursor-pointer"
                          >
                            {order.orderNumber}
                          </button>
                          <p className="text-[11px] text-[#61728b]">{new Date(order.createdAt).toLocaleDateString()}</p>
                        </TableCell>
                        <TableCell>
                          <p className="font-semibold text-[#182d4c]">{order.customerName}</p>
                          <p className="text-xs text-[#61728b]">{order.customerEmail}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant={order.isGuest ? 'secondary' : 'info'}>
                            {order.isGuest ? 'Guest' : 'Customer'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-[#425b7b]">
                          {order.items.length} item(s)
                          <p className="truncate max-w-[160px] text-[#61728b]">{order.items[0]?.title}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusVariant(order.status)}>{order.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={paymentVariant(order.paymentStatus)}>{order.paymentStatus}</Badge>
                          <p className="text-[11px] text-[#61728b] mt-0.5">
                            {order.paymentMethod}
                            {order.squareCardLast4 ? ` •••• ${order.squareCardLast4}` : ''}
                          </p>
                        </TableCell>
                        <TableCell className="text-right font-bold text-[#15253e] whitespace-nowrap tabular-nums">
                          ${order.total.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <ActionDropdown
                            items={[
                              { label: 'View Details', icon: Eye, onClick: () => openOrderDetailPage(order) },
                              { label: 'Edit / Update Status', icon: Edit, onClick: () => openOrderDetailPage(order) },
                              { label: 'Print Order Receipt', icon: Printer, onClick: () => openOrderDetailPage(order, true) },
                              { label: 'Generate Invoice', icon: FileText, onClick: () => handleGenerateInvoice(order.id) },
                              {
                                label: 'Delete Order',
                                icon: Trash2,
                                destructive: true,
                                separatorBefore: true,
                                onClick: () => handleDeleteOrder(order.id, order.orderNumber),
                              },
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              <TablePagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.totalItems}
                pageSize={pagination.pageSize}
                onPageChange={pagination.setPage}
                onPageSizeChange={pagination.setPageSize}
                noun="orders"
              />
            </CardContent>
          </Card>
        </PageTransition>
      )}
    </AnimatePresence>
  );
};

export default AdminOrders;
