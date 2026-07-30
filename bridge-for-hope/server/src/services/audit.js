import { prisma } from '../lib/prisma.js';

// Records access to sensitive records. Failures are swallowed on purpose:
// an audit write must never block the request that triggered it, but it is
// logged so the gap is visible.
export async function recordAudit({ actorId, action, entityType, entityId, ipAddress, metadata }) {
  try {
    await prisma.auditLog.create({
      data: { actorId, action, entityType, entityId, ipAddress, metadata }
    });
  } catch (error) {
    console.error('[audit] failed to write entry', { action, entityType, entityId, error });
  }
}
