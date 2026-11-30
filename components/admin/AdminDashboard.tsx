// Detailed Glass + Motion Admin Dashboard (UI Reference: crm-zentech)
import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { apiRequest } from '../../services/api';
import type { Order, Customer, ContactMessage } from '../../types';
import type { AdminSection } from '../../pages/AdminPage';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../ui/shadcn';
import {
  DollarSign,
  ShoppingBag,
  Users,
  FileText,
  Package,
  MessageSquare,
  Settings,
  ArrowRight,
  ListFilter,
  Activity,
  CreditCard,
  Globe,
} from 'lucide-react';

interface MonthlyPoint {
  key: string;
  label: string;
  orders: number;
  paid: number;
  revenue: number;
}

interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  guestOrders: number;
  customerOrders: number;
  totalCustomers: number;
  registeredCustomers: number;
  guestCustomers: number;
  paidInvoices: number;
  pendingInvoices: number;
  totalInvoices: number;
  totalPackages: number;
  visiblePackages: number;
  unreadContacts: number;
  totalContacts: number;
  statusBreakdown: Record<string, number>;
  monthlySeries: MonthlyPoint[];
  recentOrders: Order[];
  recentCustomers: Customer[];
  recentContacts: ContactMessage[];
  recentActivity: { id: string; type: string; text: string }[];
}

const STATUS_ROWS = [
  { key: 'PENDING', label: 'Pending', dot: 'bg-[#e4842f]' },
  { key: 'CONFIRMED', label: 'Confirmed', dot: 'bg-[#2460d9]' },
  { key: 'PROCESSING', label: 'Processing', dot: 'bg-[#8d65d9]' },
  { key: 'COMPLETED', label: 'Completed', dot: 'bg-[#20a38b]' },
  { key: 'CANCELLED', label: 'Cancelled', dot: 'bg-[#d95d70]' },
  { key: 'REFUNDED', label: 'Refunded', dot: 'bg-[#7c3aed]' },
];

const ActivityAreaChart: React.FC<{ series: MonthlyPoint[] }> = ({ series }) => {
  const [range, setRange] = useState<3 | 6 | 12>(6);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const months = series.slice(-range);
  const maxVal = Math.max(4, ...months.map((m) => m.orders));
  const step = Math.max(1, Math.ceil(maxVal / 4));
  const chartHeight = 155;
  const x = (i: number) => (i * 600) / Math.max(1, months.length - 1);
  const y = (val: number) => chartHeight - (val / (step * 4)) * chartHeight;

  const pathFor = (key: 'orders' | 'paid') =>
    months.map((m, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(m[key])}`).join(' ');

  const activeMonth = activeIdx !== null ? months[activeIdx] : months[months.length - 1];

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2">
        <div>
          <CardTitle>Order & Payment Activity</CardTitle>
          <CardDescription>Monthly order volume and paid conversion across the storefront</CardDescription>
        </div>
        <div className="inline-flex p-1 gap-0.5 rounded-xl bg-[#eaf1fd] self-start sm:self-auto">
          {([3, 6, 12] as const).map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                setActiveIdx(null);
                setRange(val);
              }}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                range === val
                  ? 'bg-white text-[#2254ae] shadow-xs'
                  : 'text-[#425b7b] hover:text-[#15253e]'
              }`}
            >
              {val} mo
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="pt-2">
        <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-[#425b7b] mb-3">
          <span className="inline-flex items-center gap-1.5">
            <i className="w-2.5 h-2.5 rounded-xs bg-[#5389f5]" /> Total Orders
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="w-2.5 h-2.5 rounded-xs bg-[#ef8948]" /> Paid Orders
          </span>
          {activeMonth && (
            <span className="ml-auto text-[#182d4c] font-bold">
              {activeMonth.label} · {activeMonth.orders} orders · {activeMonth.paid} paid · $
              {activeMonth.revenue.toLocaleString()}
            </span>
          )}
        </div>

        <div className="grid grid-cols-[32px_minmax(0,1fr)] gap-2 items-start">
          <div className="h-[155px] flex flex-col justify-between text-right text-[10px] text-[#61728b] -mt-1">
            {[4, 3, 2, 1, 0].map((i) => (
              <span key={i}>{i * step}</span>
            ))}
          </div>
          <div>
            <svg viewBox="0 0 600 155" preserveAspectRatio="none" className="w-full h-[155px] overflow-visible block">
              <defs>
                <linearGradient id="syn-orders-area" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#5590ff" stopOpacity="0.42" />
                  <stop offset="1" stopColor="#5590ff" stopOpacity="0.03" />
                </linearGradient>
                <linearGradient id="syn-paid-area" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#ff974e" stopOpacity="0.34" />
                  <stop offset="1" stopColor="#ff974e" stopOpacity="0.03" />
                </linearGradient>
              </defs>
              {[0, 1, 2, 3, 4].map((i) => (
                <line
                  key={i}
                  x1="0"
                  x2="600"
                  y1={(i * chartHeight) / 4}
                  y2={(i * chartHeight) / 4}
                  stroke="#e5ebf4"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {months.length > 0 && (
                <>
                  <path d={`${pathFor('orders')} L 600 155 L 0 155 Z`} fill="url(#syn-orders-area)" />
                  <path d={pathFor('orders')} stroke="#5389f5" fill="none" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                  <path d={`${pathFor('paid')} L 600 155 L 0 155 Z`} fill="url(#syn-paid-area)" />
                  <path d={pathFor('paid')} stroke="#ef8948" fill="none" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                </>
              )}
              {activeIdx !== null && (
                <line
                  x1={x(activeIdx)}
                  x2={x(activeIdx)}
                  y1="0"
                  y2="155"
                  stroke="#425b7b"
                  strokeDasharray="4 3"
                  opacity="0.6"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </svg>
            <div className="flex justify-between mt-2">
              {months.map((m, idx) => (
                <button
                  key={m.key}
                  type="button"
                  onPointerEnter={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                  className={`text-[11px] px-1 py-0.5 rounded transition-colors cursor-pointer ${
                    activeIdx === idx ? 'text-[#2460d9] font-bold' : 'text-[#61728b] hover:text-[#15253e]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

interface AdminDashboardProps {
  onNavigate?: (section: AdminSection) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    apiRequest<DashboardStats>('/settings/dashboard-stats')
      .then(setStats)
      .catch(() => {});
  }, []);

  const kpis = [
    {
      title: 'Recorded Revenue',
      value: `$${(stats?.totalRevenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      note: `${stats?.paidInvoices ?? 0} paid · ${stats?.pendingInvoices ?? 0} pending invoices`,
      icon: DollarSign,
      iconBg: 'bg-[#e8f0ff] text-[#275cc0]',
      borderTop: 'border-t-[3px] border-t-[#2460d9]',
      bgStyle: { background: 'linear-gradient(145deg, #f3f7ff 0%, #ffffff 65%)' },
      target: 'Orders' as AdminSection,
    },
    {
      title: 'Total Orders',
      value: String(stats?.totalOrders ?? 0),
      note: `${stats?.customerOrders ?? 0} Customer · ${stats?.guestOrders ?? 0} Guest`,
      icon: ShoppingBag,
      iconBg: 'bg-[#fff0e6] text-[#ad460f]',
      borderTop: 'border-t-[3px] border-t-[#f37e35]',
      bgStyle: { background: 'linear-gradient(145deg, #fff7f1 0%, #ffffff 65%)' },
      target: 'Orders' as AdminSection,
    },
    {
      title: 'Customers',
      value: String(stats?.totalCustomers ?? 0),
      note: `${stats?.registeredCustomers ?? 0} Registered · ${stats?.guestCustomers ?? 0} Guest`,
      icon: Users,
      iconBg: 'bg-[#e4f5f3] text-[#08766b]',
      borderTop: 'border-t-[3px] border-t-[#0d9488]',
      bgStyle: { background: 'linear-gradient(145deg, #f0fbf9 0%, #ffffff 65%)' },
      target: 'Customers' as AdminSection,
    },
    {
      title: 'Active Packages',
      value: `${stats?.visiblePackages ?? 0} / ${stats?.totalPackages ?? 0}`,
      note: `${stats?.unreadContacts ?? 0} unread contact messages`,
      icon: Package,
      iconBg: 'bg-[#efecff] text-[#6341bd]',
      borderTop: 'border-t-[3px] border-t-[#7c3aed]',
      bgStyle: { background: 'linear-gradient(145deg, #f7f4ff 0%, #ffffff 65%)' },
      target: 'Packages' as AdminSection,
    },
  ];

  const quickModules: { label: string; desc: string; count: string; icon: React.ElementType; section: AdminSection; color: string }[] = [
    {
      label: 'Orders & Fulfillment',
      desc: 'Manage guest/customer orders & refunds',
      count: `${stats?.pendingOrders ?? 0} pending`,
      icon: ShoppingBag,
      section: 'Orders',
      color: 'text-[#2460d9] bg-[#e8f0ff]',
    },
    {
      label: 'Invoices & Billing',
      desc: 'Auto-generated on order completion',
      count: `${stats?.totalInvoices ?? 0} invoices`,
      icon: FileText,
      section: 'Invoices',
      color: 'text-[#08766b] bg-[#e4f5f3]',
    },
    {
      label: 'Storefront Packages',
      desc: 'Toggle web visibility & pricing',
      count: `${stats?.visiblePackages ?? 0} visible`,
      icon: Globe,
      section: 'Packages',
      color: 'text-[#6341bd] bg-[#efecff]',
    },
    {
      label: 'Square Gateway & Tax',
      desc: 'Sandbox / Live credentials & tax rate',
      count: 'Configure',
      icon: CreditCard,
      section: 'Settings',
      color: 'text-[#ad460f] bg-[#fff0e6]',
    },
  ];

  return (
    <div className="space-y-6 w-full">
      {/* 4 Glass Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => (
          <motion.div
            key={kpi.title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -3 }}
            transition={{ duration: 0.22, delay: idx * 0.04 }}
            onClick={() => onNavigate?.(kpi.target)}
            className="cursor-pointer"
          >
            <Card className={`${kpi.borderTop} h-full hover:shadow-md transition-shadow`} style={kpi.bgStyle}>
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold text-[#49617e]">{kpi.title}</span>
                  <span className={`w-9 h-9 rounded-[10px] grid place-items-center shrink-0 ${kpi.iconBg}`}>
                    <kpi.icon className="h-[18px] w-[18px]" />
                  </span>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#15253e] tracking-tight my-2 tabular-nums">
                  {kpi.value}
                </div>
                <p className="text-xs text-[#61728b]">{kpi.note}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Activity Area Chart + Order Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <ActivityAreaChart series={stats?.monthlySeries || []} />
        </div>
        <div className="lg:col-span-4">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle>Order Status</CardTitle>
                <CardDescription>Current fulfillment breakdown</CardDescription>
              </div>
              <span className="w-9 h-9 rounded-[10px] bg-[#e8f0ff] text-[#275cc0] grid place-items-center shrink-0">
                <ListFilter className="h-[18px] w-[18px]" />
              </span>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="divide-y divide-[#edf1f7]">
                {STATUS_ROWS.map((row) => {
                  const count = stats?.statusBreakdown?.[row.key] ?? 0;
                  return (
                    <button
                      key={row.key}
                      type="button"
                      onClick={() => onNavigate?.('Orders')}
                      className="w-full py-2.5 px-2 flex items-center justify-between text-xs hover:bg-[#f3f7ff] rounded-lg transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 text-[#4d6381] font-medium">
                        <span className={`w-2 h-2 rounded-full ${row.dot}`} />
                        {row.label}
                      </span>
                      <strong className="text-[#182d4c] tabular-nums">{count}</strong>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick Management Modules Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {quickModules.map((mod) => (
          <motion.button
            key={mod.label}
            type="button"
            whileHover={{ y: -2 }}
            onClick={() => onNavigate?.(mod.section)}
            className="text-left rounded-2xl border border-white/90 bg-white/80 backdrop-blur-md p-4 shadow-[0_1px_2px_rgba(28,58,91,0.06)] hover:bg-white transition-all flex items-start gap-3.5 cursor-pointer"
          >
            <span className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${mod.color}`}>
              <mod.icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-[#182d4c] truncate">{mod.label}</span>
                <Badge variant="secondary">{mod.count}</Badge>
              </div>
              <p className="text-xs text-[#61728b] mt-1 line-clamp-1">{mod.desc}</p>
            </div>
          </motion.button>
        ))}
      </div>

      {/* Recent Orders + Recent Customers & Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>Latest guest & registered customer orders</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => onNavigate?.('Orders')}>
              All Orders <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!stats?.recentOrders?.length ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-[#61728b]">
                      No orders yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  stats.recentOrders.map((ord) => (
                    <TableRow
                      key={ord.id}
                      className="cursor-pointer"
                      onClick={() => onNavigate?.('Orders')}
                    >
                      <TableCell className="font-bold text-[#2254ae] whitespace-nowrap">
                        {ord.orderNumber}
                      </TableCell>
                      <TableCell>
                        <p className="font-semibold text-[#182d4c]">{ord.customerName}</p>
                        <p className="text-[11px] text-[#61728b]">{ord.isGuest ? 'Guest' : 'Customer'}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={ord.status === 'COMPLETED' ? 'success' : ord.status === 'PENDING' ? 'warning' : 'info'}>
                          {ord.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={ord.paymentStatus === 'PAID' ? 'success' : 'warning'}>
                          {ord.paymentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-bold text-[#15253e] tabular-nums">
                        ${ord.total.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="xl:col-span-4 space-y-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#f37e35]" />
                  <span>Live Activity</span>
                </CardTitle>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onNavigate?.('Contacts')}>
                <MessageSquare className="h-3.5 w-3.5" />
                <span>{stats?.unreadContacts ?? 0}</span>
              </Button>
            </CardHeader>
            <CardContent className="pt-0">
              <ul className="space-y-3">
                {stats?.recentActivity?.length ? (
                  stats.recentActivity.slice(0, 6).map((item) => (
                    <li key={item.id} className="flex items-start gap-2.5 text-xs text-[#304969]">
                      <span
                        className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                          item.type === 'invoice-paid'
                            ? 'bg-emerald-500'
                            : item.type === 'customer-added'
                            ? 'bg-[#2460d9]'
                            : 'bg-[#f37e35]'
                        }`}
                      />
                      <span className="leading-relaxed">{item.text}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-xs text-[#61728b] py-4 text-center">No recent activity.</li>
                )}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle>Newest Customers</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => onNavigate?.('Customers')}>
                View all
              </Button>
            </CardHeader>
            <CardContent className="pt-0 space-y-2.5">
              {stats?.recentCustomers?.length ? (
                stats.recentCustomers.slice(0, 4).map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#182d4c] truncate">{c.name}</p>
                      <p className="text-[11px] text-[#61728b] truncate">{c.email}</p>
                    </div>
                    <Badge variant={c.customerType === 'GUEST' ? 'secondary' : 'info'}>
                      ${(c.totalSpent || 0).toFixed(0)}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[#61728b] text-center py-3">No customers yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
