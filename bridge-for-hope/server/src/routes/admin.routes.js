import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  organizationReviewSchema,
  createStaffSchema,
  idParamSchema
} from '../validators/schemas.js';
import {
  listOrganizations,
  reviewOrganization,
  listUsers,
  createStaffUser,
  setUserActive,
  getPlatformStats,
  getOrganizationStats,
  listAuditLog
} from '../controllers/admin.controller.js';

const router = Router();

router.get(
  '/stats/organization',
  authenticate,
  requireRole('NGO_ADMIN', 'PLATFORM_ADMIN'),
  getOrganizationStats
);

router.use(authenticate, requireRole('PLATFORM_ADMIN'));

router.get('/organizations', listOrganizations);
router.patch(
  '/organizations/:id',
  validate({ params: idParamSchema, body: organizationReviewSchema }),
  reviewOrganization
);

router.get('/users', listUsers);
router.post('/users', validate({ body: createStaffSchema }), createStaffUser);
router.patch('/users/:id/active', validate({ params: idParamSchema }), setUserActive);

router.get('/stats', getPlatformStats);
router.get('/audit-log', listAuditLog);

export default router;
