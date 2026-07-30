import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'BridgeDemo2026';

async function main() {
  console.log('Seeding development data...');

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  await prisma.auditLog.deleteMany();
  await prisma.donation.deleteMany();
  await prisma.campaignUpdate.deleteMany();
  await prisma.consentRecord.deleteMany();
  await prisma.beneficiaryPrivateProfile.deleteMany();
  await prisma.beneficiary.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  const umuryango = await prisma.organization.create({
    data: {
      name: 'Umuryango Girls Initiative',
      registrationNo: 'RW-NGO-2019-4471',
      country: 'Rwanda',
      city: 'Kigali',
      contactEmail: 'hello@umuryango.example',
      website: 'https://umuryango.example',
      mission:
        'Keeping girls in secondary school in Gasabo and Kicukiro through school fees, ' +
        'menstrual health supplies, and after-school tutoring.',
      status: 'VERIFIED',
      verifiedAt: new Date()
    }
  });

  const tumaini = await prisma.organization.create({
    data: {
      name: 'Tumaini Child Support Network',
      registrationNo: 'KE-NGO-2021-0912',
      country: 'Kenya',
      city: 'Kisumu',
      contactEmail: 'admin@tumaini.example',
      mission:
        'Community-run foster placement and school reintegration for children who have lost ' +
        'a primary caregiver in Kisumu county.',
      status: 'PENDING'
    }
  });

  const platformAdmin = await prisma.user.create({
    data: {
      email: 'admin@bridgeforhope.org',
      passwordHash,
      fullName: 'Platform Administrator',
      role: 'PLATFORM_ADMIN'
    }
  });

  const ngoAdmin = await prisma.user.create({
    data: {
      email: 'grace@umuryango.example',
      passwordHash,
      fullName: 'Grace Uwase',
      role: 'NGO_ADMIN',
      organizationId: umuryango.id
    }
  });

  await prisma.user.create({
    data: {
      email: 'peter@tumaini.example',
      passwordHash,
      fullName: 'Peter Otieno',
      role: 'NGO_ADMIN',
      organizationId: tumaini.id
    }
  });

  const donor = await prisma.user.create({
    data: {
      email: 'donor@example.com',
      passwordHash,
      fullName: 'Aline Mukamana',
      role: 'DONOR',
      locale: 'EN'
    }
  });

  const schoolFees = await prisma.campaign.create({
    data: {
      slug: 'keep-40-girls-in-school-2026',
      title: 'Keep 40 girls in school through 2026',
      summary:
        'School fees, uniforms and exam registration for 40 girls in Gasabo who are at risk ' +
        'of dropping out this term.',
      description:
        'Forty girls in our tutoring programme have unpaid fees for the coming term. Without ' +
        'them they will be sent home before national exams.\n\n' +
        'This campaign covers three terms of fees, one uniform set, exam registration and a ' +
        'termly supply of sanitary products per girl. Costs are published per girl and we post ' +
        'a spending update at the close of every term.\n\n' +
        'Funds are released to the schools directly. Receipts are uploaded to the campaign ' +
        'updates feed.',
      category: 'Education',
      goalAmount: 8400000,
      raisedAmount: 3120000,
      currency: 'RWF',
      status: 'PUBLISHED',
      organizationId: umuryango.id,
      startsAt: new Date('2026-01-15'),
      endsAt: new Date('2026-12-15')
    }
  });

  const healthKits = await prisma.campaign.create({
    data: {
      slug: 'menstrual-health-supplies-kicukiro',
      title: 'A year of menstrual health supplies in Kicukiro',
      summary:
        'Reusable kits and health sessions for 220 students across four schools, cutting the ' +
        'days of class missed each month.',
      description:
        'Students in our four partner schools miss an average of four days of class a month ' +
        'for lack of supplies.\n\n' +
        'Each kit covers roughly eighteen months. The budget also funds a termly session run ' +
        'by a school nurse, and a small stock held by each school office for emergencies.\n\n' +
        'We report attendance figures for participating classes at the end of each term so the ' +
        'effect is measurable rather than assumed.',
      category: 'Health',
      goalAmount: 4600000,
      raisedAmount: 4600000,
      currency: 'RWF',
      status: 'FUNDED',
      organizationId: umuryango.id
    }
  });

  await prisma.campaign.create({
    data: {
      slug: 'tutoring-centre-equipment-draft',
      title: 'Equip the Remera after-school tutoring centre',
      summary: 'Desks, lighting and twelve refurbished laptops for the evening study centre.',
      description:
        'The centre currently runs at half capacity because there is nowhere for the second ' +
        'group to sit. This covers furniture, wiring and refurbished machines from a local supplier.',
      category: 'Education',
      goalAmount: 2200000,
      currency: 'RWF',
      status: 'DRAFT',
      organizationId: umuryango.id
    }
  });

  await prisma.campaignUpdate.createMany({
    data: [
      {
        campaignId: schoolFees.id,
        title: 'Term one fees cleared for 18 girls',
        body:
          'We paid term one fees for the first 18 girls this week. Receipts from both schools ' +
          'are on file and available to any donor who asks. Fourteen girls are still short of ' +
          'the full term amount.',
        spentSoFar: 1890000
      },
      {
        campaignId: healthKits.id,
        title: 'All 220 kits distributed',
        body:
          'Distribution finished across the four schools. The first attendance comparison is ' +
          'due at the end of next term.',
        spentSoFar: 4600000
      }
    ]
  });

  const beneficiary = await prisma.beneficiary.create({
    data: {
      publicAlias: 'Student A',
      ageBand: '14-16',
      district: 'Gasabo',
      needSummary:
        'Senior three student, fees unpaid for two terms after her guardian lost work. ' +
        'Ranked in the top quarter of her class.',
      organizationId: umuryango.id,
      campaignId: schoolFees.id,
      privateProfile: {
        create: {
          givenName: 'Sample',
          familyName: 'Record',
          dateOfBirth: new Date('2010-04-11'),
          guardianName: 'Sample Guardian',
          guardianPhone: '+250780000000',
          homeAddress: 'Gasabo, Kigali',
          notes: 'Placeholder record for development only. Do not use real child data in seeds.'
        }
      }
    }
  });

  await prisma.consentRecord.create({
    data: {
      beneficiaryId: beneficiary.id,
      guardianName: 'Sample Guardian',
      relationship: 'Aunt',
      status: 'GRANTED',
      scope: 'Anonymised case summary may appear on the campaign page. No photographs.',
      grantedAt: new Date(),
      expiresAt: new Date('2027-06-30'),
      recordedByUser: ngoAdmin.id
    }
  });

  await prisma.donation.createMany({
    data: [
      {
        reference: 'BFH-SEED-000001',
        amount: 250000,
        currency: 'RWF',
        status: 'SUCCESSFUL',
        message: 'From one Gasabo family to another.',
        paidAt: new Date('2026-02-02'),
        donorId: donor.id,
        campaignId: schoolFees.id
      },
      {
        reference: 'BFH-SEED-000002',
        amount: 1000000,
        currency: 'RWF',
        status: 'SUCCESSFUL',
        isAnonymous: true,
        paidAt: new Date('2026-03-19'),
        donorId: donor.id,
        campaignId: healthKits.id
      },
      {
        reference: 'BFH-SEED-000003',
        amount: 75000,
        currency: 'RWF',
        status: 'PENDING',
        donorId: donor.id,
        campaignId: schoolFees.id
      }
    ]
  });

  await prisma.auditLog.create({
    data: {
      actorId: platformAdmin.id,
      action: 'ORGANIZATION_VERIFIED',
      entityType: 'Organization',
      entityId: umuryango.id,
      metadata: { verificationNotes: 'Registration certificate and 2025 audit checked.' }
    }
  });

  console.log('\nSeed complete. Demo accounts (password: %s)', DEMO_PASSWORD);
  console.table([
    { role: 'Platform admin', email: 'admin@bridgeforhope.org' },
    { role: 'NGO admin (verified org)', email: 'grace@umuryango.example' },
    { role: 'NGO admin (pending org)', email: 'peter@tumaini.example' },
    { role: 'Donor', email: 'donor@example.com' }
  ]);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
