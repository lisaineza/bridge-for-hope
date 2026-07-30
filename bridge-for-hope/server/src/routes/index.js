import { Router } from 'express';
import authRoutes from './auth.routes.js';
import campaignRoutes from './campaigns.routes.js';
import donationRoutes from './donations.routes.js';
import beneficiaryRoutes from './beneficiaries.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/campaigns', campaignRoutes);
router.use('/donations', donationRoutes);
router.use('/beneficiaries', beneficiaryRoutes);
router.use('/admin', adminRoutes);

export default router;
