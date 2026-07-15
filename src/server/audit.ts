import { db } from '@/lib/db';

export type AuditEntry = {
  actorId?: string;
  targetType: string;
  targetId: string;
  action: string;
  before?: unknown;
  after?: unknown;
};

export async function writeAudit(entry: AuditEntry) {
  return db.auditLog.create({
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
