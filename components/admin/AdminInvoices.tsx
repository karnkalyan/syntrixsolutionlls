// AdminInvoices: Full-Width Shadcn Table + Pagination + View, Edit, Delete, Record Payment
import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSiteData } from '../../context/SiteDataContext';
import { apiRequest } from '../../services/api';
import type { Invoice, Payment } from '../../types';
import InvoiceTemplate from './InvoiceTemplate';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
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
import { DollarSign, Plus, ArrowLeft, Eye, Edit, Trash2, CheckCircle2, FileText } from 'lucide-react';

const AdminInvoices: React.FC = () => {
  const { invoices, customers, addPaymentToInvoice, refreshInvoices } = useSiteData();
  const [view, setView] = useState<'list' | 'template' | 'payment' | 'form'>('list');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);

  // Payment form state
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [payMethod, setPayMethod] = useState<'Credit Card' | 'Bank Transfer' | 'Other'>('Credit Card');
  const [payTxId, setPayTxId] = useState('');
  const [savingPay, setSavingPay] = useState(false);

  // Create / Edit invoice form state
  const [invCustomerId, setInvCustomerId] = useState('');
  const [invCustomerName, setInvCustomerName] = useState('');
  const [invIssueDate, setInvIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [invDueDate, setInvDueDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
  );
  const [invStatus, setInvStatus] = useState<'Pending' | 'Paid' | 'Overdue'>('Pending');
  const [invItems, setInvItems] = useState([{ description: '', quantity: 1, price: 0 }]);
  const [savingInv, setSavingInv] = useState(false);

  const pagination = usePagination(invoices, 10);

  const openCreatePage = () => {
    setEditingInvoice(null);
    setInvCustomerId('');
    setInvCustomerName('');
    setInvIssueDate(new Date().toISOString().split('T')[0]);
    setInvDueDate(new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]);
    setInvStatus('Pending');
    setInvItems([{ description: '', quantity: 1, price: 0 }]);
    setView('form');
  };

  const openEditPage = (inv: Invoice) => {
    setEditingInvoice(inv);
    setInvCustomerId(inv.customerId || '');
    setInvCustomerName(inv.customerName);
    setInvIssueDate(inv.issueDate);
    setInvDueDate(inv.dueDate);
    setInvStatus(inv.status);
    setInvItems(
      inv.items.length > 0
        ? inv.items.map((i) => ({ description: i.description, quantity: i.quantity, price: i.price }))
        : [{ description: '', quantity: 1, price: 0 }]
    );
    setView('form');
  };

  const openPaymentPage = (inv: Invoice) => {
    setSelectedInvoice(inv);
    const totalDue = inv.items.reduce((s, i) => s + i.quantity * i.price, 0);
    const totalPaid = (inv.payments || []).reduce((s, p) => s + p.amount, 0);
    setPayAmount(Math.max(0, totalDue - totalPaid).toFixed(2));
    setPayDate(new Date().toISOString().split('T')[0]);
    setPayMethod('Credit Card');
    setPayTxId('');
    setView('payment');
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    setSavingPay(true);
    try {
      const payment: Payment = {
        date: payDate,
        amount: Number(payAmount) || 0,
        method: payMethod,
        transactionId: payTxId || undefined,
      };
      await addPaymentToInvoice(selectedInvoice.id, payment);
      setView('list');
      setSelectedInvoice(null);
    } finally {
      setSavingPay(false);
    }
  };

  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = invItems.filter((i) => i.description.trim());
    if (!invCustomerName.trim() || !validItems.length) return;
    setSavingInv(true);
    try {
      if (editingInvoice) {
        await apiRequest(`/invoices/${editingInvoice.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            customerName: invCustomerName.trim(),
            issueDate: invIssueDate,
            dueDate: invDueDate,
            status: invStatus,
            items: validItems,
          }),
        });
      } else {
        await apiRequest('/invoices', {
          method: 'POST',
          body: JSON.stringify({
            customerId: invCustomerId || undefined,
            customerName: invCustomerName.trim(),
            issueDate: invIssueDate,
            dueDate: invDueDate,
            items: validItems,
          }),
        });
      }
      await refreshInvoices();
      setView('list');
    } catch (err: any) {
      alert(err?.message || 'Failed to save invoice');
    } finally {
      setSavingInv(false);
    }
  };

  const handleDeleteInvoice = async (inv: Invoice) => {
    if (!window.confirm(`Delete invoice ${inv.invoiceNumber}?`)) return;
    try {
      await apiRequest(`/invoices/${inv.id}`, { method: 'DELETE' });
      await refreshInvoices();
    } catch (err: any) {
      alert(err?.message || 'Failed to delete invoice');
    }
  };

  if (view === 'template' && selectedInvoice) {
    return (
      <PageTransition>
        <InvoiceTemplate
          invoice={selectedInvoice}
          onBack={() => {
            setSelectedInvoice(null);
            setView('list');
          }}
        />
      </PageTransition>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {view === 'payment' && selectedInvoice ? (
        <PageTransition key="inv-payment" className="space-y-6 max-w-2xl">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => setView('list')}>
              <ArrowLeft className="h-4 w-4" /> Back to Invoices
            </Button>
            <div>
              <h2 className="text-lg font-bold text-[#15253e]">Record Payment — {selectedInvoice.invoiceNumber}</h2>
              <p className="text-xs text-[#61728b]">Customer: {selectedInvoice.customerName}</p>
            </div>
          </div>

          <Card>
            <CardContent className="p-5">
              <form onSubmit={handleSavePayment} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Payment Amount (USD) *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Payment Date *</Label>
                    <Input type="date" required value={payDate} onChange={(e) => setPayDate(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Payment Method</Label>
                    <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value as any)}>
                      <option value="Credit Card">Credit Card (Square)</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Other">Other</option>
                    </Select>
                  </div>
                  <div>
                    <Label>Transaction ID (Optional)</Label>
                    <Input
                      value={payTxId}
                      onChange={(e) => setPayTxId(e.target.value)}
                      placeholder="e.g., sq_pay_..."
                    />
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="submit" variant="destructive" disabled={savingPay}>
                    <CheckCircle2 className="h-4 w-4" />
                    {savingPay ? 'Recording...' : 'Record Payment'}
                  </Button>
                  <Button variant="outline" onClick={() => setView('list')}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </PageTransition>
      ) : view === 'form' ? (
        <PageTransition key="inv-form" className="space-y-6">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => setView('list')}>
              <ArrowLeft className="h-4 w-4" /> Back to Invoices
            </Button>
            <div>
              <h2 className="text-lg font-bold text-[#15253e]">
                {editingInvoice ? `Edit Invoice ${editingInvoice.invoiceNumber}` : 'Create New Invoice'}
              </h2>
              <p className="text-xs text-[#61728b]">Manage invoice billing details and line items.</p>
            </div>
          </div>

          <Card>
            <CardContent className="p-5">
              <form onSubmit={handleSaveInvoice} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {!editingInvoice && (
                    <div>
                      <Label>Select Customer (Optional)</Label>
                      <Select
                        value={invCustomerId}
                        onChange={(e) => {
                          setInvCustomerId(e.target.value);
                          const c = customers.find((x) => x.id === e.target.value);
                          if (c) setInvCustomerName(c.name);
                        }}
                      >
                        <option value="">-- Enter manually --</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.email})
                          </option>
                        ))}
                      </Select>
                    </div>
                  )}
                  <div>
                    <Label>Customer Name *</Label>
                    <Input required value={invCustomerName} onChange={(e) => setInvCustomerName(e.target.value)} />
                  </div>
                  <div>
                    <Label>Issue Date</Label>
                    <Input type="date" value={invIssueDate} onChange={(e) => setInvIssueDate(e.target.value)} />
                  </div>
                  <div>
                    <Label>Due Date</Label>
                    <Input type="date" value={invDueDate} onChange={(e) => setInvDueDate(e.target.value)} />
                  </div>
                  {editingInvoice && (
                    <div>
                      <Label>Status</Label>
                      <Select value={invStatus} onChange={(e) => setInvStatus(e.target.value as any)}>
                        <option value="Pending">Pending</option>
                        <option value="Paid">Paid</option>
                        <option value="Overdue">Overdue</option>
                      </Select>
                    </div>
                  )}
                </div>

                <div className="space-y-3 pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <Label className="mb-0">Invoice Line Items</Label>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setInvItems((prev) => [...prev, { description: '', quantity: 1, price: 0 }])}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Row
                    </Button>
                  </div>
                  {invItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <div className="sm:col-span-6">
                        <Input
                          required
                          placeholder="Service / Package description"
                          value={item.description}
                          onChange={(e) =>
                            setInvItems((prev) => prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it)))
                          }
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) =>
                            setInvItems((prev) => prev.map((it, i) => (i === idx ? { ...it, quantity: Number(e.target.value) || 1 } : it)))
                          }
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Input
                          type="number"
                          step="0.01"
                          value={item.price}
                          onChange={(e) =>
                            setInvItems((prev) => prev.map((it, i) => (i === idx ? { ...it, price: Number(e.target.value) || 0 } : it)))
                          }
                        />
                      </div>
                      <div className="sm:col-span-1 text-right">
                        {invItems.length > 1 && (
                          <Button size="icon" variant="ghost" onClick={() => setInvItems((prev) => prev.filter((_, i) => i !== idx))}>
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3 pt-2">
                  <Button type="submit" variant="destructive" disabled={savingInv}>
                    <FileText className="h-4 w-4" />
                    {savingInv ? 'Saving...' : editingInvoice ? 'Update Invoice' : 'Create Invoice'}
                  </Button>
                  <Button variant="outline" onClick={() => setView('list')}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </PageTransition>
      ) : (
        <PageTransition key="inv-list" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Invoices</CardTitle>
                <CardDescription>
                  Invoices are auto-created whenever an order is marked COMPLETED, or you can create one manually.
                </CardDescription>
              </div>
              <Button variant="destructive" size="sm" onClick={openCreatePage}>
                <Plus className="h-4 w-4" /> Create Invoice
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Issue Date</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagination.paginatedItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-[#61728b]">
                        No invoices yet. Complete an order or create an invoice manually.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pagination.paginatedItems.map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell className="whitespace-nowrap">
                          <button
                            onClick={() => {
                              setSelectedInvoice(invoice);
                              setView('template');
                            }}
                            className="font-bold text-[#2254ae] hover:underline cursor-pointer"
                          >
                            {invoice.invoiceNumber}
                          </button>
                        </TableCell>
                        <TableCell className="font-semibold text-[#182d4c]">{invoice.customerName}</TableCell>
                        <TableCell className="text-[#61728b] whitespace-nowrap">{invoice.issueDate}</TableCell>
                        <TableCell className="text-[#61728b] whitespace-nowrap">{invoice.dueDate}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              invoice.status === 'Paid'
                                ? 'success'
                                : invoice.status === 'Pending'
                                ? 'warning'
                                : 'destructive'
                            }
                          >
                            {invoice.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-bold text-[#15253e] whitespace-nowrap tabular-nums">
                          ${invoice.items.reduce((sum, item) => sum + item.quantity * item.price, 0).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <ActionDropdown
                            items={[
                              {
                                label: 'View / Print',
                                icon: Eye,
                                onClick: () => {
                                  setSelectedInvoice(invoice);
                                  setView('template');
                                },
                              },
                              {
                                label: 'Edit Invoice',
                                icon: Edit,
                                onClick: () => openEditPage(invoice),
                              },
                              {
                                label: 'Record Payment',
                                icon: DollarSign,
                                onClick: () => openPaymentPage(invoice),
                              },
                              {
                                label: 'Delete Invoice',
                                icon: Trash2,
                                destructive: true,
                                separatorBefore: true,
                                onClick: () => handleDeleteInvoice(invoice),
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
                noun="invoices"
              />
            </CardContent>
          </Card>
        </PageTransition>
      )}
    </AnimatePresence>
  );
};

export default AdminInvoices;
