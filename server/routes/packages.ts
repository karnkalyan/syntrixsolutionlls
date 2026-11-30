import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAdmin } from '../middleware/auth';

const router = Router();

// GET /api/packages - Public list of packages
router.get('/', async (_req, res) => {
  try {
    const packages = await prisma.package.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    res.json(packages);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load packages' });
  }
});

// POST /api/packages - Admin create package
router.post('/', requireAdmin, async (req, res) => {
  try {
    const {
      title,
      description,
      features = [],
      price,
      period = 'mo',
      imageUrl = '',
      iconName = 'Package',
      isActive = true,
    } = req.body;
    if (!title || price === undefined) {
      return res.status(400).json({ error: 'Title and price are required' });
    }
    const slug = String(title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const created = await prisma.package.create({
      data: {
        slug: `${slug}-${Date.now().toString().slice(-4)}`,
        title: String(title).trim(),
        description: String(description || ''),
        features: Array.isArray(features) ? features : [],
        price: Number(price),
        period: String(period || 'mo'),
        imageUrl: String(imageUrl || ''),
        iconName: String(iconName || 'Package'),
        isActive: Boolean(isActive),
      },
    });
    res.status(201).json(created);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to create package' });
  }
});

// PUT /api/packages/:id - Admin update package
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { title, description, features, price, period, imageUrl, iconName, isActive } = req.body;
    const updated = await prisma.package.update({
      where: { id: req.params.id },
      data: {
        title: title !== undefined ? String(title).trim() : undefined,
        description: description !== undefined ? String(description) : undefined,
        features: features !== undefined ? features : undefined,
        price: price !== undefined ? Number(price) : undefined,
        period: period !== undefined ? String(period) : undefined,
        imageUrl: imageUrl !== undefined ? String(imageUrl) : undefined,
        iconName: iconName !== undefined ? String(iconName) : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined,
      },
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update package' });
  }
});

// DELETE /api/packages/:id
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await prisma.package.delete({ where: { id: req.params.id } });
    res.json({ message: 'Package deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete package' });
  }
});

export default router;
