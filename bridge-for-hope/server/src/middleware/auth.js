import { prisma } from '../lib/prisma.js';
import { verifyAccessToken } from '../utils/token.js';
import { HttpError } from '../utils/http-error.js';

function readToken(req) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  if (req.cookies?.bfh_token) return req.cookies.bfh_token;
  return null;
}

export async function authenticate(req, _res, next) {
  try {
    const token = readToken(req);
    if (!token) throw HttpError.unauthorized();

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw HttpError.unauthorized('Your session has expired. Sign in again.');
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { organization: true }
    });

    if (!user || !user.isActive) {
      throw HttpError.unauthorized('This account is no longer active.');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

// Attaches req.user when a token is present but never rejects the request.
// Used on public campaign routes so a signed-in donor sees their own state.
export async function optionalAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) return next();
  try {
    const payload = verifyAccessToken(token);
    req.user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { organization: true }
    });
  } catch {
    req.user = undefined;
  }
  next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(HttpError.unauthorized());
    if (!roles.includes(req.user.role)) return next(HttpError.forbidden());
    next();
  };
}

// An NGO admin may only touch rows belonging to their own organisation.
// A platform admin bypasses the check.
export function assertOrganizationAccess(user, organizationId) {
  if (user.role === 'PLATFORM_ADMIN') return;
  if (!user.organizationId || user.organizationId !== organizationId) {
    throw HttpError.forbidden('That record belongs to a different organisation.');
  }
}
