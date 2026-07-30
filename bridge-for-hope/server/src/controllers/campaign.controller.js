import { prisma } from '../lib/prisma.js';
import { publicCampaign, toNumber } from '../utils/serialize.js';
import { HttpError } from '../utils/http-error.js';
import { assertOrganizationAccess } from '../middleware/auth.js';

function slugify(title) {
  const base = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base}-${Date.now().toString(36)}`;
}

export async function listCampaigns(req, res, next) {
  try {
    const { q, category, status, page, pageSize } = req.validatedQuery;
    const isStaff = req.user && req.user.role !== 'DONOR';

    const where = {
      // Donors and anonymous visitors only ever see published campaigns from
      // verified organisations.
      ...(isStaff
        ? { ...(status ? { status } : {}) }
        : { status: 'PUBLISHED', organization: { status: 'VERIFIED' } }),
      ...(req.user?.role === 'NGO_ADMIN' ? { organizationId: req.user.organizationId } : {}),
      ...(category ? { category } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { summary: { contains: q, mode: 'insensitive' } }
            ]
          }
        : {})
    };

    const [total, campaigns] = await Promise.all([
      prisma.campaign.count({ where }),
      prisma.campaign.findMany({
        where,
        include: { organization: true, _count: { select: { donations: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      })
    ]);

    res.json({
      data: campaigns.map(publicCampaign),
      meta: { total, page, pageSize, pageCount: Math.ceil(total / pageSize) }
    });
  } catch (error) {
    next(error);
  }
}

export async function getCampaign(req, res, next) {
  try {
    const campaign = await prisma.campaign.findUnique({
      where: { slug: req.params.slug },
      include: {
        organization: true,
        updates: { orderBy: { createdAt: 'desc' } },
        _count: { select: { donations: true } }
      }
    });

    if (!campaign) throw HttpError.notFound('That campaign does not exist.');

    const isStaff = req.user && req.user.role !== 'DONOR';
    if (campaign.status !== 'PUBLISHED' && !isStaff) {
      throw HttpError.notFound('That campaign does not exist.');
    }

    const recentDonations = await prisma.donation.findMany({
      where: { campaignId: campaign.id, status: 'SUCCESSFUL' },
      include: { donor: true },
      orderBy: { paidAt: 'desc' },
      take: 8
    });

    res.json({
      campaign: publicCampaign(campaign),
      updates: campaign.updates,
      recentDonations: recentDonations.map((donation) => ({
        id: donation.id,
        amount: toNumber(donation.amount),
        currency: donation.currency,
        message: donation.message,
        paidAt: donation.paidAt,
        donorName: donation.isAnonymous ? null : (donation.donor?.fullName ?? null)
      }))
    });
  } catch (error) {
    next(error);
  }
}

export async function createCampaign(req, res, next) {
  try {
    const organizationId =
      req.user.role === 'PLATFORM_ADMIN' ? req.body.organizationId : req.user.organizationId;

    if (!organizationId) {
      throw HttpError.badRequest('This account is not linked to an organisation.');
    }

    const organization = await prisma.organization.findUnique({ where: { id: organizationId } });
    if (!organization) throw HttpError.notFound('Organisation not found.');

    const campaign = await prisma.campaign.create({
      data: { ...req.body, slug: slugify(req.body.title), organizationId },
      include: { organization: true }
    });

    res.status(201).json({ campaign: publicCampaign(campaign) });
  } catch (error) {
    next(error);
  }
}

export async function updateCampaign(req, res, next) {
  try {
    const existing = await prisma.campaign.findUnique({ where: { id: req.params.id } });
    if (!existing) throw HttpError.notFound('That campaign does not exist.');
    assertOrganizationAccess(req.user, existing.organizationId);

    // Publishing is gated on the organisation having passed verification.
    if (req.body.status === 'PUBLISHED') {
      const organization = await prisma.organization.findUnique({
        where: { id: existing.organizationId }
      });
      if (organization.status !== 'VERIFIED') {
        throw HttpError.forbidden(
          'Your organisation must be verified before a campaign can be published.'
        );
      }
    }

    const campaign = await prisma.campaign.update({
      where: { id: req.params.id },
      data: req.body,
      include: { organization: true }
    });

    res.json({ campaign: publicCampaign(campaign) });
  } catch (error) {
    next(error);
  }
}

export async function deleteCampaign(req, res, next) {
  try {
    const existing = await prisma.campaign.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { donations: true } } }
    });
    if (!existing) throw HttpError.notFound('That campaign does not exist.');
    assertOrganizationAccess(req.user, existing.organizationId);

    if (existing._count.donations > 0) {
      throw HttpError.conflict(
        'This campaign has donations against it. Close it instead of deleting it.'
      );
    }

    await prisma.campaign.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function addCampaignUpdate(req, res, next) {
  try {
    const campaign = await prisma.campaign.findUnique({ where: { id: req.params.id } });
    if (!campaign) throw HttpError.notFound('That campaign does not exist.');
    assertOrganizationAccess(req.user, campaign.organizationId);

    const update = await prisma.campaignUpdate.create({
      data: { ...req.body, campaignId: campaign.id }
    });

    res.status(201).json({ update });
  } catch (error) {
    next(error);
  }
}
