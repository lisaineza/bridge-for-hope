import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/http-error.js';
import { publicUser, toNumber } from '../utils/serialize.js';
import { sendOrganizationStatusEmail } from '../services/email.js';
import { recordAudit } from '../services/audit.js';

export async function listOrganizations(req, res, next) {
  try {
    const organizations = await prisma.organization.findMany({
      include: {
        _count: { select: { campaigns: true, admins: true, beneficiaries: true } }
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }]
    });
    res.json({ data: organizations });
  } catch (error) {
    next(error);
  }
}

export async function reviewOrganization(req, res, next) {
  try {
    const { status, verificationNotes } = req.body;

    const organization = await prisma.organization.update({
      where: { id: req.params.id },
      data: {
        status,
        verificationNotes,
        verifiedAt: status === 'VERIFIED' ? new Date() : null
      }
    });

    // Suspending an organisation pulls its campaigns out of public view.
    if (status === 'SUSPENDED' || status === 'REJECTED') {
      await prisma.campaign.updateMany({
        where: { organizationId: organization.id, status: 'PUBLISHED' },
        data: { status: 'CLOSED' }
      });
    }

    await sendOrganizationStatusEmail(organization, status, verificationNotes).catch((error) =>
      console.error('[email] org status failed', error)
    );

    await recordAudit({
      actorId: req.user.id,
      action: `ORGANIZATION_${status}`,
      entityType: 'Organization',
      entityId: organization.id,
      ipAddress: req.ip,
      metadata: { verificationNotes: verificationNotes ?? null }
    });

    res.json({ organization });
  } catch (error) {
    next(error);
  }
}

export async function listUsers(_req, res, next) {
  try {
    const users = await prisma.user.findMany({
      include: { organization: true },
      orderBy: { createdAt: 'desc' },
      take: 200
    });
    res.json({ data: users.map(publicUser) });
  } catch (error) {
    next(error);
  }
}

export async function createStaffUser(req, res, next) {
  try {
    const { email, password, fullName, role, organizationId } = req.body;

    if (role === 'NGO_ADMIN' && !organizationId) {
      throw HttpError.badRequest('An NGO administrator must be linked to an organisation.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, passwordHash, fullName, role, organizationId },
      include: { organization: true }
    });

    await recordAudit({
      actorId: req.user.id,
      action: 'STAFF_USER_CREATED',
      entityType: 'User',
      entityId: user.id,
      ipAddress: req.ip,
      metadata: { role }
    });

    res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function setUserActive(req, res, next) {
  try {
    if (req.params.id === req.user.id) {
      throw HttpError.badRequest('You cannot deactivate your own account.');
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: Boolean(req.body.isActive) },
      include: { organization: true }
    });

    await recordAudit({
      actorId: req.user.id,
      action: user.isActive ? 'USER_REACTIVATED' : 'USER_DEACTIVATED',
      entityType: 'User',
      entityId: user.id,
      ipAddress: req.ip
    });

    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function getPlatformStats(_req, res, next) {
  try {
    const [orgCounts, campaignCount, userCount, settled, pendingOrgs] = await Promise.all([
      prisma.organization.groupBy({ by: ['status'], _count: true }),
      prisma.campaign.count({ where: { status: 'PUBLISHED' } }),
      prisma.user.count(),
      prisma.donation.aggregate({
        where: { status: 'SUCCESSFUL' },
        _sum: { amount: true },
        _count: true
      }),
      prisma.organization.count({ where: { status: 'PENDING' } })
    ]);

    res.json({
      organizationsByStatus: Object.fromEntries(
        orgCounts.map((row) => [row.status, row._count])
      ),
      publishedCampaigns: campaignCount,
      users: userCount,
      totalRaised: toNumber(settled._sum.amount) ?? 0,
      donationCount: settled._count,
      pendingVerifications: pendingOrgs
    });
  } catch (error) {
    next(error);
  }
}

export async function getOrganizationStats(req, res, next) {
  try {
    const organizationId =
      req.user.role === 'PLATFORM_ADMIN' ? req.query.organizationId : req.user.organizationId;

    if (!organizationId) throw HttpError.badRequest('No organisation selected.');

    const [campaigns, settled, beneficiaries] = await Promise.all([
      prisma.campaign.groupBy({
        by: ['status'],
        where: { organizationId },
        _count: true
      }),
      prisma.donation.aggregate({
        where: { status: 'SUCCESSFUL', campaign: { organizationId } },
        _sum: { amount: true },
        _count: true
      }),
      prisma.beneficiary.count({ where: { organizationId } })
    ]);

    res.json({
      campaignsByStatus: Object.fromEntries(campaigns.map((row) => [row.status, row._count])),
      totalRaised: toNumber(settled._sum.amount) ?? 0,
      donationCount: settled._count,
      beneficiaries
    });
  } catch (error) {
    next(error);
  }
}

export async function listAuditLog(_req, res, next) {
  try {
    const entries = await prisma.auditLog.findMany({
      include: { actor: true },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    res.json({
      data: entries.map((entry) => ({
        id: entry.id,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        ipAddress: entry.ipAddress,
        metadata: entry.metadata,
        createdAt: entry.createdAt,
        actor: entry.actor ? { id: entry.actor.id, fullName: entry.actor.fullName } : null
      }))
    });
  } catch (error) {
    next(error);
  }
}
