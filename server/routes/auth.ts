import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { requireAuth, signToken, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/auth/register (Customer Registration)
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone = '', company = '', address = '', city = '', state = '', zipCode = '', country = 'United States' } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name: String(name).trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'CUSTOMER',
        phone: String(phone || ''),
        company: String(company || ''),
        address: String(address || ''),
      },
    });

    // Link or create Customer record (if they previously checked out as a guest, upgrade to REGISTERED!)
    const existingCustomer = await prisma.customer.findUnique({ where: { email: normalizedEmail } });
    let customer;
    if (existingCustomer) {
      customer = await prisma.customer.update({
        where: { id: existingCustomer.id },
        data: {
          userId: user.id,
          name: user.name,
          phone: phone || existingCustomer.phone,
          company: company || existingCustomer.company,
          address: address || existingCustomer.address,
          city: city || existingCustomer.city,
          state: state || existingCustomer.state,
          zipCode: zipCode || existingCustomer.zipCode,
          country: country || existingCustomer.country,
          customerType: 'REGISTERED',
        },
      });
    } else {
      customer = await prisma.customer.create({
        data: {
          userId: user.id,
          name: user.name,
          email: normalizedEmail,
          phone: String(phone || ''),
          company: String(company || ''),
          address: String(address || ''),
          city: String(city || ''),
          state: String(state || ''),
          zipCode: String(zipCode || ''),
          country: String(country || 'United States'),
          customerType: 'REGISTERED',
          status: 'ACTIVE',
          avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=D52036&color=fff`,
        },
      });
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        company: user.company,
        address: user.address,
        customerId: customer.id,
      },
    });
  } catch (err: any) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login (Admin & Customer Login)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { customer: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.customer?.status === 'BLOCKED') {
      return res.status(403).json({ error: 'Your account has been suspended. Please contact support.' });
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || user.customer?.phone || '',
        company: user.company || user.customer?.company || '',
        address: user.address || user.customer?.address || '',
        city: user.customer?.city || '',
        state: user.customer?.state || '',
        zipCode: user.customer?.zipCode || '',
        country: user.customer?.country || 'United States',
        customerId: user.customer?.id || null,
      },
    });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { customer: true },
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || user.customer?.phone || '',
        company: user.company || user.customer?.company || '',
        address: user.address || user.customer?.address || '',
        city: user.customer?.city || '',
        state: user.customer?.state || '',
        zipCode: user.customer?.zipCode || '',
        country: user.customer?.country || 'United States',
        customerId: user.customer?.id || null,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load profile' });
  }
});

// PUT /api/auth/profile
router.put('/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { name, phone, company, address, city, state, zipCode, country } = req.body;
    const updatedUser = await prisma.user.update({
      where: { id: req.user!.userId },
      data: {
        name: name !== undefined ? String(name).trim() : undefined,
        phone: phone !== undefined ? String(phone) : undefined,
        company: company !== undefined ? String(company) : undefined,
        address: address !== undefined ? String(address) : undefined,
      },
      include: { customer: true },
    });

    if (updatedUser.customer) {
      await prisma.customer.update({
        where: { id: updatedUser.customer.id },
        data: {
          name: updatedUser.name,
          phone: phone !== undefined ? String(phone) : undefined,
          company: company !== undefined ? String(company) : undefined,
          address: address !== undefined ? String(address) : undefined,
          city: city !== undefined ? String(city) : undefined,
          state: state !== undefined ? String(state) : undefined,
          zipCode: zipCode !== undefined ? String(zipCode) : undefined,
          country: country !== undefined ? String(country) : undefined,
        },
      });
    }

    res.json({
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        phone: updatedUser.phone,
        company: updatedUser.company,
        address: updatedUser.address,
        city: city ?? updatedUser.customer?.city ?? '',
        state: state ?? updatedUser.customer?.state ?? '',
        zipCode: zipCode ?? updatedUser.customer?.zipCode ?? '',
        country: country ?? updatedUser.customer?.country ?? 'United States',
        customerId: updatedUser.customer?.id || null,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (currentPassword) {
      const ok = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!ok) return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to change password' });
  }
});

export default router;
