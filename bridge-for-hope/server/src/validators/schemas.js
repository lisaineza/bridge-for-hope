import { z } from 'zod';

const password = z
  .string()
  .min(10, 'Use at least 10 characters')
  .regex(/[a-z]/, 'Include a lowercase letter')
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/[0-9]/, 'Include a number');

export const registerSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password,
  fullName: z.string().min(2, 'Enter your full name').max(120),
  phone: z.string().min(7).max(20).optional(),
  locale: z.enum(['EN', 'FR', 'RW']).default('EN'),
  // Donors self-register. NGO admins are created by a platform admin, so the
  // role is not accepted from the client here.
  organization: z
    .object({
      name: z.string().min(2).max(160),
      registrationNo: z.string().min(2).max(80),
      country: z.string().min(2).max(80),
      city: z.string().max(80).optional(),
      website: z.string().url().optional(),
      contactEmail: z.string().email(),
      mission: z.string().min(20, 'Describe the mission in at least 20 characters')
    })
    .optional()
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Enter your password')
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  phone: z.string().min(7).max(20).nullish(),
  locale: z.enum(['EN', 'FR', 'RW']).optional()
});

export const campaignCreateSchema = z.object({
  title: z.string().min(6, 'Give the campaign a clear title').max(160),
  summary: z.string().min(20).max(300),
  description: z.string().min(50, 'Describe the plan in at least 50 characters'),
  category: z.string().min(2).max(60),
  goalAmount: z.coerce.number().positive('Set a goal above zero'),
  currency: z.string().length(3).default('RWF'),
  coverImageUrl: z.string().url().nullish(),
  startsAt: z.coerce.date().nullish(),
  endsAt: z.coerce.date().nullish(),
  // Only read when a platform admin creates a campaign on an NGO's behalf.
  // For an NGO admin the value is taken from their own account instead.
  organizationId: z.string().uuid().optional()
});

export const campaignUpdateSchema = campaignCreateSchema
  .omit({ organizationId: true })
  .partial()
  .extend({
    status: z.enum(['DRAFT', 'PUBLISHED', 'FUNDED', 'CLOSED']).optional()
  });

export const campaignProgressSchema = z.object({
  title: z.string().min(4).max(160),
  body: z.string().min(20),
  spentSoFar: z.coerce.number().nonnegative().nullish()
});

export const campaignQuerySchema = z.object({
  q: z.string().max(120).optional(),
  category: z.string().max(60).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'FUNDED', 'CLOSED']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12)
});

export const donationCreateSchema = z.object({
  campaignId: z.string().uuid('Pick a campaign'),
  amount: z.coerce.number().positive('Enter an amount above zero'),
  currency: z.string().length(3).default('RWF'),
  isAnonymous: z.boolean().default(false),
  message: z.string().max(500).nullish()
});

export const beneficiaryCreateSchema = z.object({
  publicAlias: z.string().min(2).max(80),
  ageBand: z.string().min(1).max(20),
  district: z.string().min(2).max(80),
  needSummary: z.string().min(20),
  campaignId: z.string().uuid().nullish(),
  privateProfile: z
    .object({
      givenName: z.string().min(1).max(80),
      familyName: z.string().min(1).max(80),
      dateOfBirth: z.coerce.date(),
      guardianName: z.string().min(2).max(120),
      guardianPhone: z.string().min(7).max(20),
      homeAddress: z.string().min(4).max(240),
      notes: z.string().max(2000).nullish()
    })
    .optional()
});

export const consentCreateSchema = z.object({
  guardianName: z.string().min(2).max(120),
  relationship: z.string().min(2).max(60),
  scope: z.string().min(4).max(200),
  documentUrl: z.string().url().nullish(),
  status: z.enum(['PENDING', 'GRANTED', 'WITHDRAWN', 'EXPIRED']).default('PENDING'),
  expiresAt: z.coerce.date().nullish()
});

export const organizationReviewSchema = z.object({
  status: z.enum(['VERIFIED', 'SUSPENDED', 'REJECTED', 'PENDING']),
  verificationNotes: z.string().max(1000).nullish()
});

export const createStaffSchema = z.object({
  email: z.string().email(),
  password,
  fullName: z.string().min(2).max(120),
  role: z.enum(['NGO_ADMIN', 'PLATFORM_ADMIN']),
  organizationId: z.string().uuid().nullish()
});

export const idParamSchema = z.object({ id: z.string().uuid('Unrecognised identifier') });
export const slugParamSchema = z.object({ slug: z.string().min(1).max(200) });
