import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAdmin } from '../middleware/auth';

const router = Router();

// GET /api/settings - Admin get all settings
router.get('/', requireAdmin, async (_req, res) => {
  try {
    const rows = await prisma.appSetting.findMany();
    const settings: Record<string, string> = {};
    for (const r of rows) {
      settings[r.key] = r.value;
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load settings' });
  }
});

// PUT /api/settings - Admin update settings (including Square Gateway keys & auto-fetch Location ID)
router.put('/', requireAdmin, async (req, res) => {
  try {
    const body: Record<string, string> = { ...(req.body || {}) };

    // Auto-fetch Square Location ID from Square API if Access Token is provided but Location ID is empty
    const sqToken = String(body.squareAccessToken || '').trim();
    const sqLoc = String(body.squareLocationId || '').trim();
    if (sqToken && !sqLoc) {
      const env = String(body.squareEnvironment || 'sandbox').toLowerCase();
      const baseUrl = env === 'production' ? 'https://connect.squareup.com' : 'https://connect.squareupsandbox.com';
      try {
        const locRes = await fetch(`${baseUrl}/v2/locations`, {
          method: 'GET',
          headers: {
            'Square-Version': '2025-01-23',
            Authorization: `Bearer ${sqToken}`,
            'Content-Type': 'application/json',
          },
        });
        const locData: any = await locRes.json().catch(() => ({}));
        const activeLoc =
          locData?.locations?.find((l: any) => l.status === 'ACTIVE') || locData?.locations?.[0];
        if (activeLoc?.id) {
          body.squareLocationId = activeLoc.id;
        }
      } catch {
        // leave empty if unreachable
      }
    }

    const entries = Object.entries(body);
    for (const [key, val] of entries) {
      await prisma.appSetting.upsert({
        where: { key },
        update: { value: String(val ?? '') },
        create: { key, value: String(val ?? '') },
      });
    }
    const rows = await prisma.appSetting.findMany();
    const settings: Record<string, string> = {};
    for (const r of rows) settings[r.key] = r.value;
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save settings' });
  }
});

// GET /api/settings/dashboard-stats - Detailed Admin Dashboard analytics from MySQL
router.get('/dashboard-stats', requireAdmin, async (_req, res) => {
  try {
    const [orders, customers, invoices, packages, contacts] = await Promise.all([
      prisma.order.findMany({
        include: { items: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.customer.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.invoice.findMany({ include: { items: true } }),
      prisma.package.findMany(),
      prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' } }),
    ]);

    const paidOrders = orders.filter((o) => o.paymentStatus === 'PAID' || o.paymentStatus === 'PARTIALLY_REFUNDED');
    const totalRevenue = paidOrders.reduce((sum, o) => sum + Math.max(0, o.total - o.refundedAmount), 0);
    const pendingOrders = orders.filter((o) => o.status === 'PENDING' || o.status === 'PROCESSING').length;
    const completedOrders = orders.filter((o) => o.status === 'COMPLETED').length;
    const guestOrders = orders.filter((o) => o.isGuest).length;
    const customerOrders = orders.filter((o) => !o.isGuest).length;

    // Order status breakdown
    const statusMap: Record<string, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      PROCESSING: 0,
      COMPLETED: 0,
      CANCELLED: 0,
      REFUNDED: 0,
    };
    for (const o of orders) {
      statusMap[o.status] = (statusMap[o.status] || 0) + 1;
    }

    // Monthly series (last 12 months)
    const now = new Date();
    const monthlySeries = Array.from({ length: 12 }, (_, idx) => {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + idx, 1));
      const key = d.toISOString().slice(0, 7);
      const label = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
      const monthOrders = orders.filter((o) => o.createdAt.toISOString().slice(0, 7) === key);
      const revenue = monthOrders
        .filter((o) => o.paymentStatus === 'PAID' || o.paymentStatus === 'PARTIALLY_REFUNDED')
        .reduce((s, o) => s + Math.max(0, o.total - o.refundedAmount), 0);
      return {
        key,
        label,
        orders: monthOrders.length,
        paid: monthOrders.filter((o) => o.paymentStatus === 'PAID').length,
        revenue: Number(revenue.toFixed(2)),
      };
    });

    const recentActivity = [
      ...orders.slice(0, 6).map((o) => ({
        id: o.id,
        type: o.paymentStatus === 'PAID' ? 'invoice-paid' : 'invoice-generated',
        text: `Order ${o.orderNumber} ($${o.total.toFixed(2)}) by ${o.customerName} (${o.isGuest ? 'Guest' : 'Customer'}) — ${o.status}`,
        createdAt: o.createdAt,
      })),
      ...customers.slice(0, 3).map((c) => ({
        id: c.id,
        type: 'customer-added',
        text: `Customer ${c.name} (${c.customerType}) joined`,
        createdAt: c.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8);

    res.json({
      totalRevenue,
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      guestOrders,
      customerOrders,
      totalCustomers: customers.length,
      registeredCustomers: customers.filter((c) => c.customerType === 'REGISTERED').length,
      guestCustomers: customers.filter((c) => c.customerType === 'GUEST').length,
      paidInvoices: invoices.filter((i) => i.status === 'Paid').length,
      pendingInvoices: invoices.filter((i) => i.status !== 'Paid').length,
      totalInvoices: invoices.length,
      totalPackages: packages.length,
      visiblePackages: packages.filter((p) => p.isActive).length,
      unreadContacts: contacts.filter((c) => !c.isRead).length,
      totalContacts: contacts.length,
      statusBreakdown: statusMap,
      monthlySeries,
      recentOrders: orders.slice(0, 6),
      recentCustomers: customers.slice(0, 5),
      recentContacts: contacts.slice(0, 4),
      recentActivity,
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    res.status(500).json({ error: 'Failed to load dashboard stats' });
  }
});

export default router;
