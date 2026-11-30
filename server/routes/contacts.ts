import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAdmin } from '../middleware/auth';

const router = Router();

// POST /api/contacts - Public contact form submit
router.post('/', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required' });
    }
    const created = await prisma.contactMessage.create({
      data: {
        name: String(name).trim(),
        email: String(email).trim(),
        subject: String(subject || 'General Inquiry'),
        message: String(message),
        date: new Date().toISOString().split('T')[0],
        isRead: false,
      },
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit contact message' });
  }
});

// GET /api/contacts - Admin list
router.get('/', requireAdmin, async (_req, res) => {
  try {
    const contacts = await prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load contact messages' });
  }
});

// PATCH /api/contacts/:id
router.patch('/:id', requireAdmin, async (req, res) => {
  try {
    const updated = await prisma.contactMessage.update({
      where: { id: req.params.id },
      data: { isRead: Boolean(req.body.isRead) },
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update message' });
  }
});

// DELETE /api/contacts/:id
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await prisma.contactMessage.delete({ where: { id: req.params.id } });
    res.json({ message: 'Contact message deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

export default router;
