import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { optionalAuth, requireAuth, requireAdmin, AuthRequest } from '../middleware/auth';
import { chargeSquarePayment, refundSquarePayment } from '../services/square';
import { OrderStatus, PaymentStatus } from '@prisma/client';

const router = Router();

async function generateOrderNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.order.count();
  const num = 1001 + count + Math.floor(Math.random() * 50);
  return `ORD-${year}-${num}`;
}

async function recalculateCustomerStats(customerId: string | null) {
  if (!customerId) return;
  const orders = await prisma.order.findMany({
    where: { customerId },
  });
  const totalSpent = orders
    .filter((o) => o.paymentStatus === 'PAID' || o.paymentStatus === 'PARTIALLY_REFUNDED')
    .reduce((sum, o) => sum + Math.max(0, o.total - o.refundedAmount), 0);

  await prisma.customer.update({
    where: { id: customerId },
    data: {
      totalSpent,
      ordersCount: orders.length,
    },
  });
}

async function ensureInvoiceForOrder(orderId: string) {
  const existing = await prisma.invoice.findFirst({
    where: { orderId },
    include: { items: true, payments: true },
  });
  if (existing) return existing;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order) return null;

  const invCount = await prisma.invoice.count();
  const invoiceNumber = `INV-${new Date().getFullYear()}-${String(101 + invCount).padStart(3, '0')}`;
  const today = new Date().toISOString().split('T')[0];
  const due = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];

  return prisma.invoice.create({
    data: {
      invoiceNumber,
      customerId: order.customerId,
      customerName: order.customerName,
      orderId: order.id,
      issueDate: today,
      dueDate: due,
      status: order.paymentStatus === 'PAID' ? 'Paid' : 'Pending',
      items: {
        create: order.items.map((i) => ({
          description: `${i.title} (${i.period})`,
          quantity: i.quantity,
          price: i.unitPrice,
        })),
      },
      payments:
        order.paymentStatus === 'PAID'
          ? {
              create: [
                {
                  date: today,
                  amount: order.total,
                  method: order.paymentMethod === 'SQUARE' ? 'Credit Card' : 'Other',
                  transactionId: order.squarePaymentId || order.orderNumber,
                },
              ],
            }
          : undefined,
    },
    include: { items: true, payments: true },
  });
}

// POST /api/orders/checkout - Guest Checkout & Customer Checkout + Square Payment
router.post('/checkout', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const {
      items,
      isGuest = true,
      customerName,
      customerEmail,
      customerPhone = '',
      customerCompany = '',
      billingAddress = '',
      shippingAddress = '',
      city = '',
      state = '',
      zipCode = '',
      country = 'United States',
      notes = '',
      paymentMethod = 'SQUARE',
      squareSourceId,
      cardBrand,
      cardLast4,
      discount = 0,
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty. Please add at least one item.' });
    }
    if (!customerName || !customerEmail) {
      return res.status(400).json({ error: 'Customer name and email are required.' });
    }

    const normalizedEmail = String(customerEmail).trim().toLowerCase();

    // Load tax rate from settings
    const taxSetting = await prisma.appSetting.findUnique({ where: { key: 'taxRate' } });
    const taxRate = taxSetting ? parseFloat(taxSetting.value) || 0 : 0;

    // Validate & price items
    const preparedItems = [];
    let subtotal = 0;

    for (const rawItem of items) {
      const qty = Math.max(1, parseInt(rawItem.quantity, 10) || 1);
      let pkg = null;
      if (rawItem.packageId) {
        pkg = await prisma.package.findUnique({ where: { id: rawItem.packageId } });
      } else if (rawItem.title) {
        pkg = await prisma.package.findUnique({ where: { title: rawItem.title } });
      }

      const unitPrice = pkg ? pkg.price : Number(rawItem.unitPrice ?? rawItem.price ?? 0);
      const totalPrice = Number((unitPrice * qty).toFixed(2));
      subtotal += totalPrice;

      preparedItems.push({
        packageId: pkg?.id || null,
        title: pkg?.title || String(rawItem.title || 'Service Package'),
        description: pkg?.description || String(rawItem.description || ''),
        period: pkg?.period || String(rawItem.period || 'mo'),
        quantity: qty,
        unitPrice,
        totalPrice,
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    const discountAmount = Math.min(subtotal, Math.max(0, Number(discount) || 0));
    const taxable = Math.max(0, subtotal - discountAmount);
    const tax = Number(((taxable * taxRate) / 100).toFixed(2));
    const total = Number((taxable + tax).toFixed(2));

    // Determine Customer record (Registered vs Guest)
    const loggedInUser = req.user;
    const checkoutAsGuest = !loggedInUser && Boolean(isGuest);
    let customer = await prisma.customer.findUnique({ where: { email: normalizedEmail } });

    if (loggedInUser) {
      const dbUser = await prisma.user.findUnique({
        where: { id: loggedInUser.userId },
        include: { customer: true },
      });
      if (dbUser?.customer) {
        customer = await prisma.customer.update({
          where: { id: dbUser.customer.id },
          data: {
            name: String(customerName).trim(),
            phone: String(customerPhone || dbUser.customer.phone),
            company: String(customerCompany || dbUser.customer.company),
            address: String(billingAddress || dbUser.customer.address),
            city: String(city || dbUser.customer.city),
            state: String(state || dbUser.customer.state),
            zipCode: String(zipCode || dbUser.customer.zipCode),
            country: String(country || dbUser.customer.country),
          },
        });
      } else if (!customer) {
        customer = await prisma.customer.create({
          data: {
            userId: loggedInUser.role === 'CUSTOMER' ? loggedInUser.userId : null,
            name: String(customerName).trim(),
            email: normalizedEmail,
            phone: String(customerPhone || ''),
            company: String(customerCompany || ''),
            address: String(billingAddress || ''),
            city: String(city || ''),
            state: String(state || ''),
            zipCode: String(zipCode || ''),
            country: String(country || 'United States'),
            customerType: 'REGISTERED',
            status: 'ACTIVE',
            avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(String(customerName).trim())}&background=D52036&color=fff`,
          },
        });
      }
    } else if (!customer) {
      customer = await prisma.customer.create({
        data: {
          name: String(customerName).trim(),
          email: normalizedEmail,
          phone: String(customerPhone || ''),
          company: String(customerCompany || ''),
          address: String(billingAddress || ''),
          city: String(city || ''),
          state: String(state || ''),
          zipCode: String(zipCode || ''),
          country: String(country || 'United States'),
          customerType: 'GUEST',
          status: 'ACTIVE',
          tags: 'Guest Checkout',
          avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(String(customerName).trim())}&background=4B5563&color=fff`,
        },
      });
    }

    const orderNumber = await generateOrderNumber();

    // Process Square Payment if SQUARE selected
    let orderStatus: OrderStatus = OrderStatus.PENDING;
    let paymentStatus: PaymentStatus = PaymentStatus.UNPAID;
    let squareResult: Awaited<ReturnType<typeof chargeSquarePayment>> | null = null;

    if (paymentMethod === 'SQUARE') {
      if (!squareSourceId) {
        return res.status(400).json({ error: 'Square payment token (sourceId) is required.' });
      }
      squareResult = await chargeSquarePayment({
        sourceId: String(squareSourceId),
        amount: total,
        currency: 'USD',
        referenceId: orderNumber,
        buyerEmail: normalizedEmail,
        postalCode: zipCode ? String(zipCode).trim() : undefined,
        note: `Order ${orderNumber} - ${customerName}`,
        cardBrand,
        cardLast4,
      });

      if (!squareResult.success) {
        return res.status(402).json({
          error: squareResult.error || 'Square payment was declined. Please check your card details.',
          details: squareResult.raw,
        });
      }

      orderStatus = OrderStatus.CONFIRMED;
      paymentStatus = PaymentStatus.PAID;
    }

    const order = await prisma.order.create({
      data: {
        orderNumber,
        customerId: customer.id,
        isGuest: checkoutAsGuest,
        customerName: String(customerName).trim(),
        customerEmail: normalizedEmail,
        customerPhone: String(customerPhone || ''),
        customerCompany: String(customerCompany || ''),
        billingAddress: String(billingAddress || ''),
        shippingAddress: String(shippingAddress || billingAddress || ''),
        city: String(city || ''),
        state: String(state || ''),
        zipCode: String(zipCode || ''),
        country: String(country || 'United States'),
        subtotal,
        tax,
        discount: discountAmount,
        total,
        status: orderStatus,
        paymentStatus,
        paymentMethod,
        squarePaymentId: squareResult?.paymentId || null,
        squareOrderId: squareResult?.orderId || null,
        squareReceiptUrl: squareResult?.receiptUrl || null,
        squareCardBrand: squareResult?.cardBrand || null,
        squareCardLast4: squareResult?.cardLast4 || null,
        notes: String(notes || ''),
        items: {
          create: preparedItems,
        },
        payments: squareResult?.success
          ? {
              create: [
                {
                  amount: total,
                  currency: 'USD',
                  method: 'SQUARE',
                  status: 'COMPLETED',
                  transactionId: squareResult.paymentId || null,
                  squarePaymentId: squareResult.paymentId || null,
                  receiptUrl: squareResult.receiptUrl || null,
                  cardBrand: squareResult.cardBrand || null,
                  cardLast4: squareResult.cardLast4 || null,
                  rawResponse: squareResult.raw || undefined,
                },
              ],
            }
          : undefined,
        statusHistory: {
          create: [
            {
              status: OrderStatus.PENDING,
              note: checkoutAsGuest ? 'Guest checkout order placed' : 'Customer checkout order placed',
              changedBy: customerName,
            },
            ...(squareResult?.success
              ? [
                  {
                    status: OrderStatus.CONFIRMED,
                    note: `Paid via Square (${squareResult.mode} mode) - ID: ${squareResult.paymentId}`,
                    changedBy: 'Square Gateway',
                  },
                ]
              : []),
          ],
        },
      },
      include: {
        items: true,
        payments: true,
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });

    await recalculateCustomerStats(customer.id);

    res.status(201).json({
      order,
      paymentMode: squareResult?.mode || 'invoice',
    });
  } catch (err: any) {
    console.error('Checkout error:', err);
    res.status(500).json({ error: err?.message || 'Checkout failed' });
  }
});

// GET /api/orders/track?orderNumber=...&email=... (Public Guest/Customer Order Tracking)
router.get('/track', async (req, res) => {
  try {
    const orderNumber = String(req.query.orderNumber || '').trim();
    const email = String(req.query.email || '').trim().toLowerCase();

    if (!orderNumber || !email) {
      return res.status(400).json({ error: 'Order number and email are required' });
    }

    const order = await prisma.order.findFirst({
      where: {
        orderNumber,
        customerEmail: email,
      },
      include: {
        items: true,
        payments: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'No order found matching that order number and email.' });
    }

    res.json(order);
  } catch (err) {
    res.status(500).json({ error: 'Failed to track order' });
  }
});

// GET /api/orders/my-orders (Logged-in Customer Orders)
router.get('/my-orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { customer: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const orders = await prisma.order.findMany({
      where: {
        OR: [
          ...(user.customer ? [{ customerId: user.customer.id }] : []),
          { customerEmail: user.email },
        ],
      },
      include: {
        items: true,
        payments: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load your orders' });
  }
});

// GET /api/orders - Admin list all orders with search & filters
router.get('/', requireAdmin, async (req, res) => {
  try {
    const { search, status, paymentStatus, checkoutType } = req.query;
    const where: any = {};

    if (status && status !== 'ALL') {
      where.status = String(status);
    }
    if (paymentStatus && paymentStatus !== 'ALL') {
      where.paymentStatus = String(paymentStatus);
    }
    if (checkoutType === 'GUEST') {
      where.isGuest = true;
    } else if (checkoutType === 'CUSTOMER') {
      where.isGuest = false;
    }
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { orderNumber: { contains: q } },
        { customerName: { contains: q } },
        { customerEmail: { contains: q } },
        { customerCompany: { contains: q } },
        { squarePaymentId: { contains: q } },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: true,
        payments: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
        customer: {
          select: { id: true, name: true, email: true, customerType: true, status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(orders);
  } catch (err) {
    console.error('List orders error:', err);
    res.status(500).json({ error: 'Failed to load orders' });
  }
});

// POST /api/orders - Admin Create Manual Order
router.post('/', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const {
      customerId,
      isGuest = false,
      customerName,
      customerEmail,
      customerPhone = '',
      customerCompany = '',
      billingAddress = '',
      shippingAddress = '',
      city = '',
      state = '',
      zipCode = '',
      country = 'United States',
      items = [],
      discount = 0,
      tax = 0,
      status = 'PENDING',
      paymentStatus = 'UNPAID',
      paymentMethod = 'INVOICE',
      notes = '',
      adminNotes = '',
    } = req.body;

    if (!customerName || !customerEmail || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Customer name, email, and at least one item are required.' });
    }

    const normalizedEmail = String(customerEmail).trim().toLowerCase();
    let resolvedCustomerId = customerId || null;

    if (!resolvedCustomerId) {
      let existingCust = await prisma.customer.findUnique({ where: { email: normalizedEmail } });
      if (!existingCust) {
        existingCust = await prisma.customer.create({
          data: {
            name: String(customerName).trim(),
            email: normalizedEmail,
            phone: String(customerPhone || ''),
            company: String(customerCompany || ''),
            address: String(billingAddress || ''),
            city: String(city || ''),
            state: String(state || ''),
            zipCode: String(zipCode || ''),
            country: String(country || 'United States'),
            customerType: isGuest ? 'GUEST' : 'REGISTERED',
            avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(String(customerName).trim())}&background=D52036&color=fff`,
          },
        });
      }
      resolvedCustomerId = existingCust.id;
    }

    const preparedItems = items.map((it: any) => {
      const qty = Math.max(1, parseInt(it.quantity, 10) || 1);
      const unitPrice = Number(it.unitPrice ?? it.price ?? 0);
      return {
        packageId: it.packageId || null,
        title: String(it.title || 'Custom Item'),
        description: String(it.description || ''),
        period: String(it.period || 'one-time'),
        quantity: qty,
        unitPrice,
        totalPrice: Number((qty * unitPrice).toFixed(2)),
      };
    });

    const subtotal = Number(preparedItems.reduce((s: number, i: any) => s + i.totalPrice, 0).toFixed(2));
    const discountNum = Math.max(0, Number(discount) || 0);
    const taxNum = Math.max(0, Number(tax) || 0);
    const total = Number(Math.max(0, subtotal - discountNum + taxNum).toFixed(2));
    const orderNumber = await generateOrderNumber();

    const order = await prisma.order.create({
      data: {
        orderNumber,
        customerId: resolvedCustomerId,
        isGuest: Boolean(isGuest),
        customerName: String(customerName).trim(),
        customerEmail: normalizedEmail,
        customerPhone: String(customerPhone || ''),
        customerCompany: String(customerCompany || ''),
        billingAddress: String(billingAddress || ''),
        shippingAddress: String(shippingAddress || billingAddress || ''),
        city: String(city || ''),
        state: String(state || ''),
        zipCode: String(zipCode || ''),
        country: String(country || 'United States'),
        subtotal,
        tax: taxNum,
        discount: discountNum,
        total,
        status,
        paymentStatus,
        paymentMethod,
        notes: String(notes || ''),
        adminNotes: String(adminNotes || ''),
        items: { create: preparedItems },
        statusHistory: {
          create: [
            {
              status,
              note: 'Manual order created by Admin',
              changedBy: req.user?.name || 'Admin',
            },
          ],
        },
      },
      include: {
        items: true,
        payments: true,
        statusHistory: true,
      },
    });

    await recalculateCustomerStats(resolvedCustomerId);

    let autoGeneratedInvoice = null;
    if (order.status === OrderStatus.COMPLETED) {
      autoGeneratedInvoice = await ensureInvoiceForOrder(order.id);
    }

    res.status(201).json({ ...order, autoGeneratedInvoice });
  } catch (err: any) {
    console.error('Create manual order error:', err);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// PATCH /api/orders/:id - Admin update order status, payment status, notes
router.patch('/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const existing = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Order not found' });

    const { status, paymentStatus, adminNotes, notes, statusNote } = req.body;

    const updated = await prisma.order.update({
      where: { id: existing.id },
      data: {
        status: status || undefined,
        paymentStatus: paymentStatus || undefined,
        adminNotes: adminNotes !== undefined ? String(adminNotes) : undefined,
        notes: notes !== undefined ? String(notes) : undefined,
        ...(status && status !== existing.status
          ? {
              statusHistory: {
                create: {
                  status,
                  note: statusNote || `Status updated from ${existing.status} to ${status}`,
                  changedBy: req.user?.name || 'Admin',
                },
              },
            }
          : {}),
      },
      include: {
        items: true,
        payments: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    await recalculateCustomerStats(existing.customerId);

    // Auto-create invoice when order is marked COMPLETED
    let autoGeneratedInvoice = null;
    if (updated.status === OrderStatus.COMPLETED) {
      autoGeneratedInvoice = await ensureInvoiceForOrder(updated.id);
    }

    res.json({ ...updated, autoGeneratedInvoice });
  } catch (err) {
    console.error('Update order error:', err);
    res.status(500).json({ error: 'Failed to update order' });
  }
});

// POST /api/orders/:id/refund - Admin Refund via Square or Manual
router.post('/:id/refund', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { payments: true },
    });
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const maxRefundable = Number((order.total - order.refundedAmount).toFixed(2));
    if (maxRefundable <= 0) {
      return res.status(400).json({ error: 'This order has already been fully refunded.' });
    }

    const amount = req.body.amount ? Math.min(maxRefundable, Number(req.body.amount)) : maxRefundable;
    const reason = String(req.body.reason || 'Admin initiated refund');

    let refundId: string | undefined;
    if (order.squarePaymentId) {
      const sqRes = await refundSquarePayment({
        paymentId: order.squarePaymentId,
        amount,
        currency: order.currency,
        reason,
      });
      if (!sqRes.success) {
        return res.status(400).json({ error: sqRes.error || 'Square refund failed' });
      }
      refundId = sqRes.refundId;
    }

    const newRefundedAmount = Number((order.refundedAmount + amount).toFixed(2));
    const isFullRefund = newRefundedAmount >= order.total;

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        refundedAmount: newRefundedAmount,
        paymentStatus: isFullRefund ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED,
        status: isFullRefund ? OrderStatus.REFUNDED : order.status,
        payments: {
          create: {
            amount: -amount,
            currency: order.currency,
            method: order.paymentMethod,
            status: 'REFUNDED',
            transactionId: refundId || `manual_ref_${Date.now()}`,
            squarePaymentId: order.squarePaymentId,
            squareRefundId: refundId || null,
          },
        },
        statusHistory: {
          create: {
            status: isFullRefund ? OrderStatus.REFUNDED : order.status,
            note: `Refunded $${amount.toFixed(2)} (${reason})${refundId ? ` - Ref: ${refundId}` : ''}`,
            changedBy: req.user?.name || 'Admin',
          },
        },
      },
      include: {
        items: true,
        payments: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    await recalculateCustomerStats(order.customerId);
    res.json(updated);
  } catch (err) {
    console.error('Refund error:', err);
    res.status(500).json({ error: 'Refund failed' });
  }
});

// POST /api/orders/:id/generate-invoice - Generate Invoice from Order
router.post('/:id/generate-invoice', requireAdmin, async (req, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { items: true },
    });
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const existing = await prisma.invoice.findFirst({ where: { orderId: order.id }, include: { items: true, payments: true } });
    if (existing) return res.json(existing);

    const invCount = await prisma.invoice.count();
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(101 + invCount).padStart(3, '0')}`;
    const today = new Date().toISOString().split('T')[0];
    const due = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        customerId: order.customerId,
        customerName: order.customerName,
        orderId: order.id,
        issueDate: today,
        dueDate: due,
        status: order.paymentStatus === 'PAID' ? 'Paid' : 'Pending',
        items: {
          create: order.items.map((i) => ({
            description: `${i.title} (${i.period})`,
            quantity: i.quantity,
            price: i.unitPrice,
          })),
        },
        payments:
          order.paymentStatus === 'PAID'
            ? {
                create: [
                  {
                    date: today,
                    amount: order.total,
                    method: order.paymentMethod === 'SQUARE' ? 'Credit Card' : 'Other',
                    transactionId: order.squarePaymentId || order.orderNumber,
                  },
                ],
              }
            : undefined,
      },
      include: { items: true, payments: true },
    });

    res.status(201).json(invoice);
  } catch (err) {
    console.error('Generate invoice error:', err);
    res.status(500).json({ error: 'Failed to generate invoice' });
  }
});

// DELETE /api/orders/:id
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const order = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!order) return res.status(404).json({ error: 'Order not found' });

    await prisma.order.delete({ where: { id: order.id } });
    await recalculateCustomerStats(order.customerId);
    res.json({ message: 'Order deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete order' });
  }
});

export default router;
