import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/http-error.js';
import { publicBeneficiary } from '../utils/serialize.js';
import { assertOrganizationAccess } from '../middleware/auth.js';
import { recordAudit } from '../services/audit.js';

export async function listBeneficiaries(req, res, next) {
  try {
    const where =
      req.user.role === 'PLATFORM_ADMIN' ? {} : { organizationId: req.user.organizationId };

    const beneficiaries = await prisma.beneficiary.findMany({
      where,
      include: { consentRecords: { orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      data: beneficiaries.map((beneficiary) => ({
        ...publicBeneficiary(beneficiary),
        consentStatus: beneficiary.consentRecords[0]?.status ?? 'PENDING',
        hasActiveConsent: beneficiary.consentRecords.some(
          (record) =>
            record.status === 'GRANTED' && (!record.expiresAt || record.expiresAt > new Date())
        )
      }))
    });
  } catch (error) {
    next(error);
  }
}

export async function createBeneficiary(req, res, next) {
  try {
    const { privateProfile, ...publicFields } = req.body;

    if (!req.user.organizationId && req.user.role !== 'PLATFORM_ADMIN') {
      throw HttpError.badRequest('This account is not linked to an organisation.');
    }

    const beneficiary = await prisma.beneficiary.create({
      data: {
        ...publicFields,
        organizationId: req.user.organizationId,
        privateProfile: privateProfile ? { create: privateProfile } : undefined
      }
    });

    await recordAudit({
      actorId: req.user.id,
      action: 'BENEFICIARY_CREATED',
      entityType: 'Beneficiary',
      entityId: beneficiary.id,
      ipAddress: req.ip
    });

    res.status(201).json({ beneficiary: publicBeneficiary(beneficiary) });
  } catch (error) {
    next(error);
  }
}

// Returns identifying details. Restricted to staff of the owning organisation
// and written to the audit log on every call.
export async function getPrivateProfile(req, res, next) {
  try {
    const beneficiary = await prisma.beneficiary.findUnique({
      where: { id: req.params.id },
      include: { privateProfile: true, consentRecords: true }
    });

    if (!beneficiary) throw HttpError.notFound('That record does not exist.');
    assertOrganizationAccess(req.user, beneficiary.organizationId);

    await recordAudit({
      actorId: req.user.id,
      action: 'BENEFICIARY_PRIVATE_PROFILE_VIEWED',
      entityType: 'Beneficiary',
      entityId: beneficiary.id,
      ipAddress: req.ip,
      metadata: { reason: req.query.reason ?? null }
    });

    res.json({
      beneficiary: publicBeneficiary(beneficiary),
      privateProfile: beneficiary.privateProfile,
      consentRecords: beneficiary.consentRecords
    });
  } catch (error) {
    next(error);
  }
}

export async function recordConsent(req, res, next) {
  try {
    const beneficiary = await prisma.beneficiary.findUnique({ where: { id: req.params.id } });
    if (!beneficiary) throw HttpError.notFound('That record does not exist.');
    assertOrganizationAccess(req.user, beneficiary.organizationId);

    const consent = await prisma.consentRecord.create({
      data: {
        ...req.body,
        grantedAt: req.body.status === 'GRANTED' ? new Date() : null,
        beneficiaryId: beneficiary.id,
        recordedByUser: req.user.id
      }
    });

    await recordAudit({
      actorId: req.user.id,
      action: `CONSENT_${req.body.status}`,
      entityType: 'Beneficiary',
      entityId: beneficiary.id,
      ipAddress: req.ip
    });

    res.status(201).json({ consent });
  } catch (error) {
    next(error);
  }
}

export async function withdrawConsent(req, res, next) {
  try {
    const consent = await prisma.consentRecord.findUnique({
      where: { id: req.params.id },
      include: { beneficiary: true }
    });
    if (!consent) throw HttpError.notFound('That consent record does not exist.');
    assertOrganizationAccess(req.user, consent.beneficiary.organizationId);

    const updated = await prisma.consentRecord.update({
      where: { id: consent.id },
      data: { status: 'WITHDRAWN', withdrawnAt: new Date() }
    });

    await recordAudit({
      actorId: req.user.id,
      action: 'CONSENT_WITHDRAWN',
      entityType: 'Beneficiary',
      entityId: consent.beneficiaryId,
      ipAddress: req.ip
    });

    res.json({ consent: updated });
  } catch (error) {
    next(error);
  }
}
