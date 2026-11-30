import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAdmin } from '../middleware/auth';

const router = Router();

// GET /api/invoices
router.get('/', requireAdmin, async (_req, res) => {
  try {
    const invoices = await prisma.invoice.findMany({
      include: { items: true, payments: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load invoices' });
  }
});

// POST /api/invoices
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { customerId, customerName, issueDate, dueDate, items = [] } = req.body;
    if (!customerName || !items.length) {
      return res.status(400).json({ error: 'Customer name and items are required' });
    }
    const count = await prisma.invoice.count();
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(101 + count).padStart(3, '0')}`;
    const today = new Date().toISOString().split('T')[0];

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        customerId: customerId || null,
        customerName: String(customerName),
        issueDate: issueDate || today,
        dueDate: dueDate || today,
        status: 'Pending',
        items: {
          create: items.map((i: any) => ({
            description: String(i.description || 'Service'),
            quantity: Number(i.quantity) || 1,
            price: Number(i.price) || 0,
          })),
        },
      },
      include: { items: true, payments: true },
    });

    res.status(201).json(invoice);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create invoice' });
  }
});

// POST /api/invoices/:id/payments
router.post('/:id/payments', requireAdmin, async (req, res) => {
  try {
    const { date, amount, method = 'Credit Card', transactionId } = req.body;
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: { items: true, payments: true },
    });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    await prisma.invoicePayment.create({
      data: {
        invoiceId: invoice.id,
        date: date || new Date().toISOString().split('T')[0],
        amount: Number(amount),
        method,
        transactionId: transactionId || null,
      },
    });

    const totalPaid = invoice.payments.reduce((s, p) => s + p.amount, 0) + Number(amount);
    const totalDue = invoice.items.reduce((s, i) => s + i.quantity * i.price, 0);

    const updated = await prisma.invoice.update({
      where: { id: invoice.id },
      data: {
        status: totalPaid >= totalDue ? 'Paid' : invoice.status,
      },
      include: { items: true, payments: true },
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to record payment' });
  }
});

// PUT /api/invoices/:id - Edit invoice
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { customerName, issueDate, dueDate, status, items } = req.body;
    const existing = await prisma.invoice.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Invoice not found' });

    if (Array.isArray(items)) {
      await prisma.invoiceItem.deleteMany({ where: { invoiceId: existing.id } });
    }

    const updated = await prisma.invoice.update({
      where: { id: existing.id },
      data: {
        customerName: customerName !== undefined ? String(customerName) : undefined,
        issueDate: issueDate !== undefined ? String(issueDate) : undefined,
        dueDate: dueDate !== undefined ? String(dueDate) : undefined,
        status: status !== undefined ? String(status) : undefined,
        ...(Array.isArray(items)
          ? {
              items: {
                create: items.map((i: any) => ({
                  description: String(i.description || 'Service'),
                  quantity: Number(i.quantity) || 1,
                  price: Number(i.price) || 0,
                })),
              },
            }
          : {}),
      },
      include: { items: true, payments: true },
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update invoice' });
  }
});

// DELETE /api/invoices/:id
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await prisma.invoice.delete({ where: { id: req.params.id } });
    res.json({ message: 'Invoice deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete invoice' });
  }
});

export default router;
