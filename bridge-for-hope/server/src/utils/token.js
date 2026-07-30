import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { env } from '../config/env.js';

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      organizationId: user.organizationId ?? null
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.secret);
}

export function generateReference(prefix = 'BFH') {
  const stamp = Date.now().toString(36).toUpperCase();
  const noise = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${stamp}-${noise}`;
}
