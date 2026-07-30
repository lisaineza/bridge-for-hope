import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  beneficiaryCreateSchema,
  consentCreateSchema,
  idParamSchema
} from '../validators/schemas.js';
import {
  listBeneficiaries,
  createBeneficiary,
  getPrivateProfile,
  recordConsent,
  withdrawConsent
} from '../controllers/beneficiary.controller.js';

const router = Router();

// Every route here is staff-only. There is no public beneficiary endpoint.
router.use(authenticate, requireRole('NGO_ADMIN', 'PLATFORM_ADMIN'));

router.get('/', listBeneficiaries);
router.post('/', validate({ body: beneficiaryCreateSchema }), createBeneficiary);
router.get('/:id/private', validate({ params: idParamSchema }), getPrivateProfile);
router.post(
  '/:id/consent',
  validate({ params: idParamSchema, body: consentCreateSchema }),
  recordConsent
);
router.post('/consent/:id/withdraw', validate({ params: idParamSchema }), withdrawConsent);

export default router;
