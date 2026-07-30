import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.js';
import {
  campaignCreateSchema,
  campaignUpdateSchema,
  campaignProgressSchema,
  campaignQuerySchema,
  idParamSchema,
  slugParamSchema
} from '../validators/schemas.js';
import {
  listCampaigns,
  getCampaign,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  addCampaignUpdate
} from '../controllers/campaign.controller.js';

const router = Router();

router.get('/', optionalAuth, validate({ query: campaignQuerySchema }), listCampaigns);
router.get('/:slug', optionalAuth, validate({ params: slugParamSchema }), getCampaign);

router.post(
  '/',
  authenticate,
  requireRole('NGO_ADMIN', 'PLATFORM_ADMIN'),
  validate({ body: campaignCreateSchema }),
  createCampaign
);

router.patch(
  '/:id',
  authenticate,
  requireRole('NGO_ADMIN', 'PLATFORM_ADMIN'),
  validate({ params: idParamSchema, body: campaignUpdateSchema }),
  updateCampaign
);

router.delete(
  '/:id',
  authenticate,
  requireRole('NGO_ADMIN', 'PLATFORM_ADMIN'),
  validate({ params: idParamSchema }),
  deleteCampaign
);

router.post(
  '/:id/updates',
  authenticate,
  requireRole('NGO_ADMIN', 'PLATFORM_ADMIN'),
  validate({ params: idParamSchema, body: campaignProgressSchema }),
  addCampaignUpdate
);

export default router;
