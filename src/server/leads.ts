import { db } from '@/lib/db';
import { requireRole, type Actor } from '@/lib/auth';
import { writeAudit } from './audit';
import { awardValidLead } from './financials';

export type InvalidationInput = { reason: string; contactCheckResult: string; touches: string[] };

export function validateInvalidation(input: InvalidationInput): void {
  if (!input.reason.trim()) throw new Error('INVALIDATION_REASON_REQUIRED');
  if (!input.contactCheckResult.trim()) throw new Error('CONTACT_CHECK_REQUIRED');
  if (!input.touches.some((touch) => touch.trim())) throw new Error('TOUCH_REQUIRED');
}

export async function createLead(actor: Actor, input: { name: string; phone: string; source: string; companyName?: string; salesOwnerId?: string }) {
  requireRole(actor, ['OWNER', 'MANAGER', 'OPERATIONS']);
  if (!input.name.trim() || !input.phone.trim() || !input.source.trim()) throw new Error('LEAD_FIELDS_REQUIRED');

  const lead = await db.lead.create({
    data: {
      name: input.name.trim(), phone: input.phone.trim(), source: input.source.trim(),
      companyName: input.companyName?.trim() || null, operationsId: actor.role === 'OPERATIONS' ? actor.id : null,
      salesOwnerId: input.salesOwnerId || null
    }
  });
  await writeAudit({ actorId: actor.id, targetType: 'LEAD', targetId: lead.id, action: 'CREATE', after: lead });
  return lead;
}

export async function submitInvalidation(actor: Actor, leadId: string, input: InvalidationInput) {
  requireRole(actor, ['OWNER', 'MANAGER', 'SALES']);
  validateInvalidation(input);
  const lead = await db.lead.findUnique({ where: { id: leadId } });
  if (!lead) throw new Error('LEAD_NOT_FOUND');
  if (actor.role === 'SALES' && lead.salesOwnerId !== actor.id) throw new Error('FORBIDDEN');
  if (lead.status === 'VALID_CONFIRMED') throw new Error('LEAD_ALREADY_CONFIRMED_VALID');

  const invalidation = await db.$transaction(async (tx) => {
    await tx.leadTouch.createMany({ data: input.touches.filter((note) => note.trim()).map((note) => ({ leadId, note: note.trim() })) });
    await tx.lead.update({ where: { id: leadId }, data: { status: 'INVALIDATION_PENDING' } });
    return tx.leadInvalidation.upsert({
      where: { leadId },
      create: { leadId, reason: input.reason.trim(), contactCheckResult: input.contactCheckResult.trim(), submittedById: actor.id },
      update: { reason: input.reason.trim(), contactCheckResult: input.contactCheckResult.trim(), status: 'SUBMITTED', submittedById: actor.id, decisionReason: null, decidedAt: null }
    });
  });
  await writeAudit({ actorId: actor.id, targetType: 'LEAD_INVALIDATION', targetId: invalidation.id, action: 'SUBMIT', after: input });
  return invalidation;
}

export async function appealInvalidation(actor: Actor, leadId: string, content: string) {
  requireRole(actor, ['OWNER', 'MANAGER', 'OPERATIONS']);
  if (!content.trim()) throw new Error('APPEAL_CONTENT_REQUIRED');
  const lead = await db.lead.findUnique({ where: { id: leadId }, include: { invalidation: true } });
  if (!lead?.invalidation) throw new Error('INVALIDATION_NOT_FOUND');
  if (actor.role === 'OPERATIONS' && lead.operationsId !== actor.id) throw new Error('FORBIDDEN');
  const appeal = await db.leadAppeal.create({ data: { invalidationId: lead.invalidation.id, content: content.trim() } });
  await writeAudit({ actorId: actor.id, targetType: 'LEAD_APPEAL', targetId: appeal.id, action: 'SUBMIT', after: appeal });
  return appeal;
}

export async function decideInvalidation(actor: Actor, leadId: string, decision: 'VALID' | 'INVALID', reason: string) {
  requireRole(actor, ['OWNER', 'MANAGER']);
  if (!reason.trim()) throw new Error('DECISION_REASON_REQUIRED');
  const record = await db.leadInvalidation.findUnique({ where: { leadId } });
  if (!record) throw new Error('INVALIDATION_NOT_FOUND');
  const result = await db.$transaction(async (tx) => {
    const invalidation = await tx.leadInvalidation.update({ where: { leadId }, data: { status: decision, decisionReason: reason.trim(), decidedAt: new Date() } });
    const lead = await tx.lead.update({ where: { id: leadId }, data: { status: decision === 'VALID' ? 'VALID_CONFIRMED' : 'INVALID' } });
    await tx.leadAppeal.updateMany({ where: { invalidationId: record.id, status: 'SUBMITTED' }, data: { status: 'DECIDED', decision, decisionReason: reason.trim() } });
    return { invalidation, lead };
  });
  await writeAudit({ actorId: actor.id, targetType: 'LEAD_INVALIDATION', targetId: record.id, action: `DECIDE_${decision}`, before: record, after: result });
  if (decision === 'VALID') await awardValidLead(actor, leadId);
  return result;
}
