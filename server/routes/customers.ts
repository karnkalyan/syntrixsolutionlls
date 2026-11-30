import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAdmin } from '../middleware/auth';

const router = Router();

// GET /api/customers - Admin list with search & filters
router.get('/', requireAdmin, async (req, res) => {
  try {
    const { search, type, status } = req.query;
    const where: any = {};

    if (type && type !== 'ALL') {
      where.customerType = String(type);
    }
    if (status && status !== 'ALL') {
      where.status = String(status);
    }
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { name: { contains: q } },
        { email: { contains: q } },
        { company: { contains: q } },
        { phone: { contains: q } },
        { tags: { contains: q } },
      ];
    }

    const customers = await prisma.customer.findMany({
      where,
      include: {
        _count: {
          select: { orders: true, invoices: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = customers.map((c) => ({
      ...c,
      registeredDate: c.registeredDate.toISOString().split('T')[0],
      ordersCount: c._count.orders,
      invoicesCount: c._count.invoices,
    }));

    res.json(formatted);
  } catch (err) {
    console.error('List customers error:', err);
    res.status(500).json({ error: 'Failed to load customers' });
  }
});

// GET /api/customers/:id - Customer 360 detail (profile + orders + invoices)
router.get('/:id', requireAdmin, async (req, res) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        orders: {
          include: { items: true, payments: true },
          orderBy: { createdAt: 'desc' },
        },
        invoices: {
          include: { items: true, payments: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    res.json({
      ...customer,
      registeredDate: customer.registeredDate.toISOString().split('T')[0],
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load customer details' });
  }
});

// POST /api/customers - Create new customer
router.post('/', requireAdmin, async (req, res) => {
  try {
    const {
      name,
      email,
      company = '',
      phone = '',
      website = '',
      address = '',
      city = '',
      state = '',
      zipCode = '',
      country = 'United States',
      avatarUrl = '',
      customerType = 'REGISTERED',
      status = 'ACTIVE',
      notes = '',
      tags = '',
    } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await prisma.customer.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(409).json({ error: 'A customer with this email already exists' });
    }

    const customer = await prisma.customer.create({
      data: {
        name: String(name).trim(),
        email: normalizedEmail,
        company: String(company || ''),
        phone: String(phone || ''),
        website: String(website || ''),
        address: String(address || ''),
        city: String(city || ''),
        state: String(state || ''),
        zipCode: String(zipCode || ''),
        country: String(country || 'United States'),
        avatarUrl:
          avatarUrl ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(String(name).trim())}&background=D52036&color=fff`,
        customerType,
        status,
        notes: String(notes || ''),
        tags: String(tags || ''),
      },
    });

    res.status(201).json({
      ...customer,
      registeredDate: customer.registeredDate.toISOString().split('T')[0],
    });
  } catch (err: any) {
    console.error('Create customer error:', err);
    res.status(500).json({ error: 'Failed to create customer' });
  }
});

// PUT /api/customers/:id - Update customer
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const {
      name,
      email,
      company,
      phone,
      website,
      address,
      city,
      state,
      zipCode,
      country,
      avatarUrl,
      customerType,
      status,
      notes,
      tags,
    } = req.body;

    const updated = await prisma.customer.update({
      where: { id: req.params.id },
      data: {
        name: name !== undefined ? String(name).trim() : undefined,
        email: email !== undefined ? String(email).trim().toLowerCase() : undefined,
        company: company !== undefined ? String(company) : undefined,
        phone: phone !== undefined ? String(phone) : undefined,
        website: website !== undefined ? String(website) : undefined,
        address: address !== undefined ? String(address) : undefined,
        city: city !== undefined ? String(city) : undefined,
        state: state !== undefined ? String(state) : undefined,
        zipCode: zipCode !== undefined ? String(zipCode) : undefined,
        country: country !== undefined ? String(country) : undefined,
        avatarUrl: avatarUrl !== undefined ? String(avatarUrl) : undefined,
        customerType: customerType !== undefined ? customerType : undefined,
        status: status !== undefined ? status : undefined,
        notes: notes !== undefined ? String(notes) : undefined,
        tags: tags !== undefined ? String(tags) : undefined,
      },
    });

    res.json({
      ...updated,
      registeredDate: updated.registeredDate.toISOString().split('T')[0],
    });
  } catch (err: any) {
    console.error('Update customer error:', err);
    res.status(500).json({ error: 'Failed to update customer' });
  }
});

// DELETE /api/customers/:id
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await prisma.customer.delete({ where: { id: req.params.id } });
    res.json({ message: 'Customer deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete customer' });
  }
});

export default router;
