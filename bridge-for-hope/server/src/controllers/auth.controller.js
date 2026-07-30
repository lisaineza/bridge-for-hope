import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { signAccessToken } from '../utils/token.js';
import { publicUser } from '../utils/serialize.js';
import { HttpError } from '../utils/http-error.js';
import { sendWelcomeEmail } from '../services/email.js';
import { recordAudit } from '../services/audit.js';
import { isProduction } from '../config/env.js';

const COOKIE_NAME = 'bfh_token';

function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

export async function register(req, res, next) {
  try {
    const { email, password, fullName, phone, locale, organization } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw HttpError.conflict('An account with that email already exists.');

    const passwordHash = await bcrypt.hash(password, 12);

    // Registering with organisation details creates an NGO admin whose
    // organisation starts as PENDING. They cannot publish until a platform
    // admin verifies it.
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName,
        phone,
        locale,
        role: organization ? 'NGO_ADMIN' : 'DONOR',
        organization: organization
          ? { create: { ...organization, status: 'PENDING' } }
          : undefined
      },
      include: { organization: true }
    });

    await sendWelcomeEmail(user).catch((error) => console.error('[email] welcome failed', error));
    await recordAudit({
      actorId: user.id,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      ipAddress: req.ip
    });

    const token = signAccessToken(user);
    setSessionCookie(res, token);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email },
      include: { organization: true }
    });

    // Same message for both branches so the endpoint cannot be used to
    // enumerate which emails have accounts.
    const invalid = HttpError.unauthorized('That email and password combination is not valid.');
    if (!user) {
      await bcrypt.compare(password, '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv');
      throw invalid;
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) throw invalid;
    if (!user.isActive) throw HttpError.forbidden('This account has been deactivated.');

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const token = signAccessToken(user);
    setSessionCookie(res, token);
    res.json({ token, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function logout(_req, res) {
  res.clearCookie(COOKIE_NAME);
  res.status(204).end();
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function updateProfile(req, res, next) {
  try {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: req.body,
      include: { organization: true }
    });
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}
