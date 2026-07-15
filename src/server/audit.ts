import { db } from '@/lib/db';
import type { Prisma } from '@prisma/client';

export type AuditEntry = {
  actorId?: string;
  targetType: string;
  targetId: string;
  action: string;
  before?: unknown;
  after?: unknown;
};

type AuditClient = Pick<Prisma.TransactionClient, 'auditLog'>;

export async function writeAudit(entry: AuditEntry, client: AuditClient = db) {
  return client.auditLog.create({
    data: {
      actorId: entry.actorId,
      targetType: entry.targetType,
      targetId: entry.targetId,
      action: entry.action,
      beforeJson: entry.before === undefined ? null : JSON.stringify(entry.before),
      afterJson: entry.after === undefined ? null : JSON.stringify(entry.after)
    }
  });
}
