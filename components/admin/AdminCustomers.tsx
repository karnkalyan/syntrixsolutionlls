// AdminCustomers: Full-Width Shadcn Table + Pagination + Action Dropdown + Page-Based Navigation
import React, { useState, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSiteData } from '../../context/SiteDataContext';
import { apiRequest } from '../../services/api';
import type { Customer, CustomerStatus, CustomerType } from '../../types';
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
  Plus,
  Edit,
  Trash2,
  Search,
  Eye,
  Download,
  Users,
  UserCheck,
  User,
  DollarSign,
  ArrowLeft,
  ShoppingBag,
  CheckCircle2,
} from 'lucide-react';

const statusVariant = (status?: string) => {
  switch (status) {
    case 'VIP': return 'warning' as const;
    case 'ACTIVE': return 'success' as const;
    case 'BLOCKED': return 'destructive' as const;
    default: return 'secondary' as const;
  }
};

const emptyForm = {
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

const AdminCustomers: React.FC = () => {
  const { customers, addCustomer, updateCustomer, deleteCustomer } = useSiteData();
  const [view, setView] = useState<'list' | 'form' | 'detail'>('list');
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [formData, setFormData] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (typeFilter !== 'ALL' && (c.customerType || 'REGISTERED') !== typeFilter) return false;
      if (statusFilter !== 'ALL' && (c.status || 'ACTIVE') !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          (c.company || '').toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q) ||
          (c.tags || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [customers, search, typeFilter, statusFilter]);

  const pagination = usePagination(filteredCustomers, 10);

  const openAddPage = () => {
    setEditingCustomer(null);
    setFormData(emptyForm);
    setError('');
    setView('form');
  };

  const openEditPage = (customer: Customer) => {
    setEditingCustomer(customer);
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
    setError('');
    setView('form');
  };

  const openDetailPage = async (customer: Customer) => {
    setDetailCustomer(customer);
    setView('detail');
    setLoadingDetail(true);
    try {
      const full = await apiRequest<Customer>(`/customers/${customer.id}`);
      setDetailCustomer(full);
    } catch {
      // keep existing
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, formData);
      } else {
        await addCustomer(formData);
      }
      setView('list');
    } catch (err: any) {
      setError(err?.message || 'Failed to save customer');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this customer?')) {
      try {
        await deleteCustomer(id);
        if (detailCustomer?.id === id) setView('list');
      } catch (err: any) {
        alert(err?.message || 'Failed to delete customer');
      }
    }
  };

  const handleExportCSV = () => {
    const headers = ['Name', 'Email', 'Company', 'Phone', 'Type', 'Status', 'Orders', 'Total Spent', 'Registered Date'];
    const rows = filteredCustomers.map((c) => [
      `"${c.name}"`,
      c.email,
      `"${c.company || ''}"`,
      `"${c.phone || ''}"`,
      c.customerType || 'REGISTERED',
      c.status || 'ACTIVE',
      c.ordersCount ?? 0,
      (c.totalSpent || 0).toFixed(2),
      c.registeredDate,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `syntrix-customers-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const registeredCount = customers.filter((c) => (c.customerType || 'REGISTERED') === 'REGISTERED').length;
  const guestCount = customers.filter((c) => c.customerType === 'GUEST').length;
  const totalLtv = customers.reduce((s, c) => s + (c.totalSpent || 0), 0);

  return (
    <AnimatePresence mode="wait">
      {view === 'form' ? (
        <PageTransition key="cust-form" className="space-y-6">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => setView('list')}>
              <ArrowLeft className="h-4 w-4" />
              Back to Customers
            </Button>
            <div>
              <h2 className="text-xl font-bold text-[#15253e]">
                {editingCustomer ? `Edit ${editingCustomer.name}` : 'Add New Customer'}
              </h2>
              <p className="text-xs text-[#61728b]">Manage customer contact, billing address, status, and CRM notes.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Contact & Address</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Full Name *</Label>
                    <Input required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                  </div>
                  <div>
                    <Label>Email *</Label>
                    <Input required type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                  </div>
                  <div>
                    <Label>Company</Label>
                    <Input value={formData.company} onChange={(e) => setFormData({ ...formData, company: e.target.value })} />
                  </div>
                  <div>
                    <Label>Phone</Label>
                    <Input type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                  </div>
                </div>
                <div>
                  <Label>Street Address</Label>
                  <Input value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <Label>City</Label>
                    <Input value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} />
                  </div>
                  <div>
                    <Label>State</Label>
                    <Input value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })} />
                  </div>
                  <div>
                    <Label>ZIP</Label>
                    <Input value={formData.zipCode} onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })} />
                  </div>
                  <div>
                    <Label>Country</Label>
                    <Input value={formData.country} onChange={(e) => setFormData({ ...formData, country: e.target.value })} />
                  </div>
                </div>
                <div>
                  <Label>Website</Label>
                  <Input value={formData.website} onChange={(e) => setFormData({ ...formData, website: e.target.value })} placeholder="https://" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Classification & Notes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Customer Type</Label>
                  <Select
                    value={formData.customerType}
                    onChange={(e) => setFormData({ ...formData, customerType: e.target.value as CustomerType })}
                  >
                    <option value="REGISTERED">Registered</option>
                    <option value="GUEST">Guest</option>
                  </Select>
                </div>
                <div>
                  <Label>Account Status</Label>
                  <Select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as CustomerStatus })}
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="VIP">VIP</option>
                    <option value="INACTIVE">Inactive</option>
                    <option value="BLOCKED">Blocked</option>
                  </Select>
                </div>
                <div>
                  <Label>Tags</Label>
                  <Input
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    placeholder="VIP, Enterprise, AMC"
                  />
                </div>
                <div>
                  <Label>CRM Notes</Label>
                  <Textarea
                    rows={3}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  />
                </div>
                <div className="pt-2 space-y-2">
                  <Button type="submit" variant="destructive" disabled={saving} className="w-full">
                    <CheckCircle2 className="h-4 w-4" />
                    {saving ? 'Saving...' : editingCustomer ? 'Save Changes' : 'Add Customer'}
                  </Button>
                  <Button variant="outline" onClick={() => setView('list')} className="w-full">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </PageTransition>
      ) : view === 'detail' && detailCustomer ? (
        <PageTransition key="cust-detail" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setView('list')}>
                <ArrowLeft className="h-4 w-4" />
                Back to Customers
              </Button>
              <div className="flex items-center gap-3">
                <img
                  src={detailCustomer.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(detailCustomer.name)}&background=102243&color=fff`}
                  alt={detailCustomer.name}
                  className="h-10 w-10 rounded-xl object-cover border"
                />
                <div>
                  <h2 className="text-xl font-bold text-[#15253e]">{detailCustomer.name}</h2>
                  <p className="text-xs text-[#61728b]">{detailCustomer.email}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => openEditPage(detailCustomer)}>
                <Edit className="h-4 w-4" /> Edit Customer
              </Button>
              <Button variant="destructive" size="sm" onClick={() => handleDelete(detailCustomer.id)}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Profile Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex gap-2">
                  <Badge variant={detailCustomer.customerType === 'GUEST' ? 'secondary' : 'info'}>
                    {detailCustomer.customerType || 'REGISTERED'}
                  </Badge>
                  <Badge variant={statusVariant(detailCustomer.status)}>{detailCustomer.status || 'ACTIVE'}</Badge>
                </div>
                <div className="pt-2 space-y-2">
                  <p><span className="text-[#61728b]">Company:</span> <strong>{detailCustomer.company || '—'}</strong></p>
                  <p><span className="text-[#61728b]">Phone:</span> <strong>{detailCustomer.phone || '—'}</strong></p>
                  <p><span className="text-[#61728b]">Website:</span> <strong>{detailCustomer.website || '—'}</strong></p>
                  <p><span className="text-[#61728b]">Address:</span> <strong>{detailCustomer.address || '—'} {detailCustomer.city} {detailCustomer.state}</strong></p>
                  <p><span className="text-[#61728b]">Tags:</span> <strong>{detailCustomer.tags || '—'}</strong></p>
                  <p className="pt-2 text-base">
                    <span className="text-[#61728b] text-sm">Lifetime Spend: </span>
                    <strong className="text-[#D52036]">${(detailCustomer.totalSpent || 0).toFixed(2)}</strong>
                  </p>
                </div>
                {detailCustomer.notes && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
                    <strong>Notes:</strong> {detailCustomer.notes}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-[#2460d9]" />
                  <span>Order History ({detailCustomer.orders?.length || 0})</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingDetail ? (
                  <p className="text-sm text-[#61728b] py-6 text-center">Loading order history...</p>
                ) : !detailCustomer.orders || detailCustomer.orders.length === 0 ? (
                  <p className="text-sm text-[#61728b] py-8 text-center">No orders placed by this customer yet.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order #</TableHead>
                        <TableHead>Items Ordered</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Payment</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detailCustomer.orders.map((ord) => (
                        <TableRow key={ord.id}>
                          <TableCell className="font-bold text-[#2254ae] whitespace-nowrap">{ord.orderNumber}</TableCell>
                          <TableCell>
                            {ord.items && ord.items.length > 0 ? (
                              <div className="space-y-1">
                                {ord.items.map((it) => (
                                  <div key={it.id} className="text-xs text-[#182d4c]">
                                    <span className="font-semibold">{it.title}</span>{' '}
                                    <span className="text-[#61728b]">
                                      × {it.quantity} (${it.unitPrice.toFixed(2)}/{it.period})
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-[#61728b]">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-xs text-[#61728b] whitespace-nowrap">{new Date(ord.createdAt).toLocaleDateString()}</TableCell>
                          <TableCell><Badge variant="info">{ord.status}</Badge></TableCell>
                          <TableCell><Badge variant={ord.paymentStatus === 'PAID' ? 'success' : 'warning'}>{ord.paymentStatus}</Badge></TableCell>
                          <TableCell className="text-right font-bold whitespace-nowrap tabular-nums">${ord.total.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </PageTransition>
      ) : (
        <PageTransition key="cust-list" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 flex justify-between items-center">
                <div>
                  <p className="text-xs font-semibold text-[#61728b] uppercase">Total Customers</p>
                  <p className="text-2xl font-extrabold text-[#15253e] mt-1 tabular-nums">{customers.length}</p>
                </div>
                <div className="p-2.5 bg-[#e8f0ff] rounded-xl text-[#275cc0]"><Users className="h-5 w-5" /></div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex justify-between items-center">
                <div>
                  <p className="text-xs font-semibold text-[#61728b] uppercase">Registered</p>
                  <p className="text-2xl font-extrabold text-[#15253e] mt-1 tabular-nums">{registeredCount}</p>
                </div>
                <div className="p-2.5 bg-[#e4f5f3] rounded-xl text-[#08766b]"><UserCheck className="h-5 w-5" /></div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex justify-between items-center">
                <div>
                  <p className="text-xs font-semibold text-[#61728b] uppercase">Guests</p>
                  <p className="text-2xl font-extrabold text-[#15253e] mt-1 tabular-nums">{guestCount}</p>
                </div>
                <div className="p-2.5 bg-[#fff0e6] rounded-xl text-[#ad460f]"><User className="h-5 w-5" /></div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex justify-between items-center">
                <div>
                  <p className="text-xs font-semibold text-[#61728b] uppercase">Lifetime Spend</p>
                  <p className="text-2xl font-extrabold text-[#15253e] mt-1 tabular-nums">
                    ${totalLtv.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="p-2.5 bg-[#efecff] rounded-xl text-[#6341bd]"><DollarSign className="h-5 w-5" /></div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Customer Directory</CardTitle>
                <CardDescription>Manage registered & guest customer profiles, status, and lifetime value.</CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleExportCSV}>
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </Button>
                <Button variant="destructive" size="sm" onClick={openAddPage}>
                  <Plus className="h-4 w-4" /> Add Customer
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative">
                  <Search className="h-4 w-4 text-[#61728b] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="Search name, email, company, tags..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                  <option value="ALL">All Customer Types</option>
                  <option value="REGISTERED">Registered</option>
                  <option value="GUEST">Guest</option>
                </Select>
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="ALL">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="VIP">VIP</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="BLOCKED">Blocked</option>
                </Select>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead className="text-center">Orders</TableHead>
                    <TableHead className="text-right">Total Spent</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagination.paginatedItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-10 text-[#61728b]">No customers found.</TableCell>
                    </TableRow>
                  ) : (
                    pagination.paginatedItems.map((customer) => (
                      <TableRow key={customer.id}>
                        <TableCell>
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <img
                              src={customer.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(customer.name)}&background=102243&color=fff`}
                              alt={customer.name}
                              className="h-9 w-9 rounded-xl object-cover border shrink-0"
                            />
                            <div className="min-w-0">
                              <button
                                onClick={() => openDetailPage(customer)}
                                className="font-bold text-[#2254ae] hover:underline text-left cursor-pointer truncate block"
                              >
                                {customer.name}
                              </button>
                              <p className="text-xs text-[#61728b] truncate">{customer.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={customer.customerType === 'GUEST' ? 'secondary' : 'info'}>
                            {customer.customerType || 'REGISTERED'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusVariant(customer.status)}>{customer.status || 'ACTIVE'}</Badge>
                        </TableCell>
                        <TableCell className="text-[#425b7b]">{customer.company || '—'}</TableCell>
                        <TableCell className="text-center font-semibold tabular-nums">{customer.ordersCount ?? 0}</TableCell>
                        <TableCell className="text-right font-bold text-[#15253e] whitespace-nowrap tabular-nums">
                          ${(customer.totalSpent || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <ActionDropdown
                            items={[
                              { label: 'View 360° Profile', icon: Eye, onClick: () => openDetailPage(customer) },
                              { label: 'Edit Customer', icon: Edit, onClick: () => openEditPage(customer) },
                              {
                                label: 'Delete Customer',
                                icon: Trash2,
                                destructive: true,
                                separatorBefore: true,
                                onClick: () => handleDelete(customer.id),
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
                noun="customers"
              />
            </CardContent>
          </Card>
        </PageTransition>
      )}
    </AnimatePresence>
  );
};

export default AdminCustomers;
