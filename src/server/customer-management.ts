import { db } from '@/lib/db';
import type { Actor } from '@/lib/auth';
import { requirePermission } from '@/lib/permissions';
import { writeAudit } from './audit';

export function normalizeContactValue(value: string) {
  return value.trim().toLowerCase().replace(/[\s\-()]/g, '');
}

export function duplicateContactMessage(kind: 'phone' | 'email') {
  return kind === 'phone' ? 'DUPLICATE_CUSTOMER_PHONE' : 'DUPLICATE_CUSTOMER_EMAIL';
}

function validDate(value: string | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) throw new Error('DATE_INVALID');
  return date;
}

async function assertCustomerScope(actor: Actor, customerId: string) {
  const customer = await db.customer.findUnique({ where: { id: customerId }, select: { currentOwnerId: true } });
  if (!customer) throw new Error('CUSTOMER_NOT_FOUND');
  if (actor.role === 'SALES' && customer.currentOwnerId !== actor.id) throw new Error('FORBIDDEN');
}

export async function createCustomerContact(actor: Actor, input: { customerId: string; name: string; phone?: string; email?: string; wechat?: string; isPrimary?: boolean }) {
  requirePermission(actor, 'customer');
  if (!input.customerId || !input.name?.trim() || (!input.phone?.trim() && !input.email?.trim() && !input.wechat?.trim())) throw new Error('CONTACT_FIELDS_INVALID');
  await assertCustomerScope(actor, input.customerId);
  const phoneNormalized = input.phone?.trim() ? normalizeContactValue(input.phone) : null;
  const emailNormalized = input.email?.trim() ? normalizeContactValue(input.email) : null;
  if (phoneNormalized && await db.customerContact.findUnique({ where: { phoneNormalized } })) throw new Error(duplicateContactMessage('phone'));
  if (emailNormalized && await db.customerContact.findUnique({ where: { emailNormalized } })) throw new Error(duplicateContactMessage('email'));
  const contact = await db.$transaction(async (tx) => {
    if (input.isPrimary) await tx.customerContact.updateMany({ where: { customerId: input.customerId }, data: { isPrimary: false } });
    return tx.customerContact.create({ data: { customerId: input.customerId, name: input.name.trim(), phone: input.phone?.trim() || null, phoneNormalized, email: input.email?.trim().toLowerCase() || null, emailNormalized, wechat: input.wechat?.trim() || null, isPrimary: Boolean(input.isPrimary) } });
  });
  await writeAudit({ actorId: actor.id, targetType: 'CUSTOMER_CONTACT', targetId: contact.id, action: 'CREATE', after: contact });
  return contact;
}

export async function createFollowUp(actor: Actor, input: { customerId?: string; leadId?: string; content: string; happenedAt?: string; nextAt?: string }) {
  requirePermission(actor, 'customer');
  if (!input.content?.trim() || Number(Boolean(input.customerId)) + Number(Boolean(input.leadId)) !== 1) throw new Error('FOLLOW_UP_FIELDS_INVALID');
  if (input.customerId) await assertCustomerScope(actor, input.customerId);
  if (input.leadId && actor.role === 'SALES') { const lead = await db.lead.findUnique({ where: { id: input.leadId }, select: { salesOwnerId: true } }); if (!lead) throw new Error('LEAD_NOT_FOUND'); if (lead.salesOwnerId !== actor.id) throw new Error('FORBIDDEN'); }
  const followUp = await db.followUp.create({ data: { customerId: input.customerId || null, leadId: input.leadId || null, ownerId: actor.id, content: input.content.trim(), happenedAt: validDate(input.happenedAt) || new Date(), nextAt: validDate(input.nextAt) } });
  if (input.leadId && followUp.nextAt) await db.lead.update({ where: { id: input.leadId }, data: { nextFollowUpAt: followUp.nextAt } });
  await writeAudit({ actorId: actor.id, targetType: 'FOLLOW_UP', targetId: followUp.id, action: 'CREATE', after: followUp });
  return followUp;
}

export async function syncRenewalTasks(actor: Actor, days = 90) {
  requirePermission(actor, 'governance');
  const dueBefore = new Date(); dueBefore.setDate(dueBefore.getDate() + Math.max(1, Math.min(365, days)));
  const contracts = await db.contract.findMany({ where: { status: 'ACTIVE', endsAt: { lte: dueBefore, gte: new Date() } }, include: { customer: true } });
  const tasks = await db.$transaction(contracts.map((contract) => db.renewalTask.upsert({ where: { contractId: contract.id }, update: { dueAt: contract.endsAt, ownerId: contract.customer.currentOwnerId }, create: { contractId: contract.id, customerId: contract.customerId, dueAt: contract.endsAt, ownerId: contract.customer.currentOwnerId } })));
  await Promise.all(tasks.filter((task) => task.ownerId).map(async (task) => {
    const content = `合同将在 ${task.dueAt.toLocaleDateString('zh-CN')} 到期，请及时跟进。`;
    const exists = await db.notification.findFirst({ where: { userId: task.ownerId!, title: '续费待办已生成', content, readAt: null } });
    if (!exists) await db.notification.create({ data: { userId: task.ownerId!, title: '续费待办已生成', content, href: '/customers' } });
  }));
  await writeAudit({ actorId: actor.id, targetType: 'RENEWAL_TASK', targetId: 'SYNC', action: 'SYNC', after: { count: tasks.length, days } });
  return tasks;
}
