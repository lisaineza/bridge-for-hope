// Prisma returns Decimal instances, which JSON.stringify turns into objects.
// These helpers keep money as a plain number at the API boundary.

export function toNumber(value) {
  if (value === null || value === undefined) return null;
  return typeof value === 'number' ? value : Number(value.toString());
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone ?? null,
    role: user.role,
    locale: user.locale,
    organizationId: user.organizationId ?? null,
    organization: user.organization
      ? { id: user.organization.id, name: user.organization.name, status: user.organization.status }
      : null,
    createdAt: user.createdAt
  };
}

export function publicCampaign(campaign) {
  if (!campaign) return null;
  return {
    id: campaign.id,
    slug: campaign.slug,
    title: campaign.title,
    summary: campaign.summary,
    description: campaign.description,
    category: campaign.category,
    goalAmount: toNumber(campaign.goalAmount),
    raisedAmount: toNumber(campaign.raisedAmount),
    currency: campaign.currency,
    coverImageUrl: campaign.coverImageUrl,
    status: campaign.status,
    startsAt: campaign.startsAt,
    endsAt: campaign.endsAt,
    createdAt: campaign.createdAt,
    organization: campaign.organization
      ? {
          id: campaign.organization.id,
          name: campaign.organization.name,
          country: campaign.organization.country,
          status: campaign.organization.status
        }
      : undefined,
    donorCount: campaign._count?.donations
  };
}

export function publicDonation(donation) {
  if (!donation) return null;
  return {
    id: donation.id,
    reference: donation.reference,
    amount: toNumber(donation.amount),
    currency: donation.currency,
    status: donation.status,
    isAnonymous: donation.isAnonymous,
    message: donation.message,
    paidAt: donation.paidAt,
    createdAt: donation.createdAt,
    campaign: donation.campaign
      ? { id: donation.campaign.id, slug: donation.campaign.slug, title: donation.campaign.title }
      : undefined,
    donor:
      donation.isAnonymous || !donation.donor
        ? null
        : { id: donation.donor.id, fullName: donation.donor.fullName }
  };
}

// Public shape only. The private profile relation is deliberately never
// included here so it cannot leak through a forgotten `include`.
export function publicBeneficiary(beneficiary) {
  if (!beneficiary) return null;
  return {
    id: beneficiary.id,
    publicAlias: beneficiary.publicAlias,
    ageBand: beneficiary.ageBand,
    district: beneficiary.district,
    needSummary: beneficiary.needSummary,
    organizationId: beneficiary.organizationId,
    campaignId: beneficiary.campaignId,
    createdAt: beneficiary.createdAt
  };
}
