import { Router } from 'express';
import { getSquareConfig, verifySquareConnection } from '../services/square';
import { requireAdmin } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();

// GET /api/payments/square/config - Public safe config for frontend Square Web Payments SDK
router.get('/square/config', async (_req, res) => {
  try {
    const config = await getSquareConfig();
    const taxSetting = await prisma.appSetting.findUnique({ where: { key: 'taxRate' } });
    const taxRate = taxSetting ? parseFloat(taxSetting.value) || 0 : 0;

    res.json({
      environment: config.environment,
      applicationId: config.applicationId,
      locationId: config.locationId,
      configured: config.configured,
      sdkUrl:
        config.environment === 'production'
          ? 'https://web.squarecdn.com/v1/square.js'
          : 'https://sandbox.web.squarecdn.com/v1/square.js',
      taxRate,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load Square payment configuration' });
  }
});

// POST /api/payments/square/verify - Admin verify Square Sandbox/Production credentials
router.post('/square/verify', requireAdmin, async (_req, res) => {
  try {
    const result = await verifySquareConnection();
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Verification failed' });
  }
});

export default router;
