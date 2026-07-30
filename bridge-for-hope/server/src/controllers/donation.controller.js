import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/http-error.js';
import { generateReference } from '../utils/token.js';
import { publicDonation, toNumber } from '../utils/serialize.js';
import { createPaymentLink, verifyTransaction, isValidWebhookSignature } from '../services/payments.js';
import { sendDonationReceipt } from '../services/email.js';
import { recordAudit } from '../services/audit.js';
import { env } from '../config/env.js';

// Marks a donation paid and moves the campaign total in one transaction so a
// duplicate webhook can never double-count the same reference.
async function settleDonation(reference, providerTxId) {
  return prisma.$transaction(async (tx) => {
    const donation = await tx.donation.findUnique({
      where: { reference },
      include: { campaign: true, donor: true }
    });

    if (!donation) throw HttpError.notFound('Unknown donation reference.');
    if (donation.status === 'SUCCESSFUL') return { donation, alreadySettled: true };

    const updated = await tx.donation.update({
      where: { id: donation.id },
      data: { status: 'SUCCESSFUL', paidAt: new Date(), providerTxId },
      include: { campaign: true, donor: true }
    });

    await tx.campaign.update({
      where: { id: donation.campaignId },
      data: { raisedAmount: { increment: donation.amount } }
    });

    return { donation: updated, alreadySettled: false };
  });
}

export async function createDonation(req, res, next) {
  try {
    const { campaignId, amount, currency, isAnonymous, message } = req.body;

    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
      include: { organization: true }
    });

    if (!campaign || campaign.status !== 'PUBLISHED') {
      throw HttpError.badRequest('That campaign is not accepting donations right now.');
    }
    if (campaign.organization.status !== 'VERIFIED') {
      throw HttpError.badRequest('That organisation is not currently verified.');
    }

    const donation = await prisma.donation.create({
      data: {
        reference: generateReference('BFH'),
        amount,
        currency,
        isAnonymous,
        message,
        campaignId,
        donorId: req.user.id
      }
    });

    const { paymentLink, mocked } = await createPaymentLink({
      donation,
      campaign,
      donor: req.user,
      redirectUrl: `${env.clientOrigin}/donations/callback`
    });

    res.status(201).json({
      donation: publicDonation({ ...donation, campaign }),
      paymentLink,
      mocked
    });
  } catch (error) {
    next(error);
  }
}

// Called by the browser after Flutterwave redirects back. The webhook is the
// authoritative path; this exists so the donor sees an immediate result.
export async function confirmDonation(req, res, next) {
  try {
    const { tx_ref: reference, transaction_id: transactionId, status } = req.body;
    if (!reference) throw HttpError.badRequest('Missing payment reference.');

    if (status && status !== 'successful' && status !== 'completed') {
      await prisma.donation.updateMany({
        where: { reference, status: 'PENDING' },
        data: { status: 'FAILED' }
      });
      return res.json({ status: 'FAILED' });
    }

    const verification = await verifyTransaction(transactionId);
    if (verification.status !== 'successful') {
      await prisma.donation.updateMany({
        where: { reference, status: 'PENDING' },
        data: { status: 'FAILED' }
      });
      return res.json({ status: 'FAILED' });
    }

    const { donation, alreadySettled } = await settleDonation(reference, String(transactionId));

    if (!alreadySettled && donation.donor?.email) {
      await sendDonationReceipt(donation, donation.campaign, donation.donor.email).catch((error) =>
        console.error('[email] receipt failed', error)
      );
    }

    res.json({ status: 'SUCCESSFUL', donation: publicDonation(donation) });
  } catch (error) {
    next(error);
  }
}

export async function handleWebhook(req, res, next) {
  try {
    if (!env.useMockIntegrations && !isValidWebhookSignature(req)) {
      throw HttpError.unauthorized('Invalid webhook signature.');
    }

    const event = req.body;
    const reference = event?.data?.tx_ref;
    const providerTxId = event?.data?.id ? String(event.data.id) : null;

    if (event?.event === 'charge.completed' && event?.data?.status === 'successful' && reference) {
      const { donation, alreadySettled } = await settleDonation(reference, providerTxId);
      if (!alreadySettled && donation.donor?.email) {
        await sendDonationReceipt(donation, donation.campaign, donation.donor.email).catch(
          (error) => console.error('[email] receipt failed', error)
        );
      }
      await recordAudit({
        action: 'DONATION_SETTLED',
        entityType: 'Donation',
        entityId: donation.id,
        metadata: { reference, providerTxId }
      });
    }

    // Always 200 so the provider stops retrying a payload we understood.
    res.status(200).json({ received: true });
  } catch (error) {
    next(error);
  }
}

export async function listMyDonations(req, res, next) {
  try {
    const donations = await prisma.donation.findMany({
      where: { donorId: req.user.id },
      include: { campaign: true, donor: true },
      orderBy: { createdAt: 'desc' }
    });

    const totalGiven = donations
      .filter((donation) => donation.status === 'SUCCESSFUL')
      .reduce((sum, donation) => sum + toNumber(donation.amount), 0);

    res.json({
      data: donations.map(publicDonation),
      summary: {
        totalGiven,
        campaignsSupported: new Set(
          donations.filter((d) => d.status === 'SUCCESSFUL').map((d) => d.campaignId)
        ).size
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function listOrganizationDonations(req, res, next) {
  try {
    const organizationId =
      req.user.role === 'PLATFORM_ADMIN'
        ? (req.validatedQuery?.organizationId ?? undefined)
        : req.user.organizationId;

    const donations = await prisma.donation.findMany({
      where: {
        status: 'SUCCESSFUL',
        campaign: organizationId ? { organizationId } : undefined
      },
      include: { campaign: true, donor: true },
      orderBy: { paidAt: 'desc' },
      take: 200
    });

    res.json({ data: donations.map(publicDonation) });
  } catch (error) {
    next(error);
  }
}
