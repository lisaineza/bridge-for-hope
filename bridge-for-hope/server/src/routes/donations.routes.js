import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { donationCreateSchema } from '../validators/schemas.js';
import {
  createDonation,
  confirmDonation,
  handleWebhook,
  listMyDonations,
  listOrganizationDonations
} from '../controllers/donation.controller.js';

const router = Router();

router.post('/', authenticate, validate({ body: donationCreateSchema }), createDonation);
router.post('/confirm', authenticate, confirmDonation);
router.get('/mine', authenticate, listMyDonations);
router.get(
  '/organization',
  authenticate,
  requireRole('NGO_ADMIN', 'PLATFORM_ADMIN'),
  listOrganizationDonations
);

// Called by Flutterwave, not by the browser. No authenticate middleware —
// the request is verified by its signature instead.
router.post('/webhook', handleWebhook);

export default router;
