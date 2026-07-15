import { db } from '@/lib/db';
import { hashPassword } from '@/lib/password';
import { requireRole, roles, type Actor, type Role } from '@/lib/auth';
import { writeAudit } from './audit';

export async function createUser(actor: Actor, input: { name: string; email: string; password: string; role: string; departmentId?: string }) {
  requireRole(actor, ['OWNER', 'HR']);
  if (!input.name?.trim() || !input.email?.includes('@') || input.password.length < 8 || !roles.includes(input.role as Role)) throw new Error('USER_FIELDS_INVALID');
  const user = await db.user.create({ data: { name: input.name.trim(), email: input.email.trim().toLowerCase(), passwordHash: await hashPassword(input.password), role: input.role, departmentId: input.departmentId || null } });
  await writeAudit({ actorId: actor.id, targetType: 'USER', targetId: user.id, action: 'CREATE', after: { ...user, passwordHash: undefined } });
  return { id: user.id, name: user.name, email: user.email, role: user.role, active: user.active };
}

export async function createCustomer(actor: Actor, input: { name: string; leadId?: string; currentOwnerId?: string }) {
  requireRole(actor, ['OWNER', 'MANAGER', 'SALES']);
  if (!input.name?.trim()) throw new Error('CUSTOMER_NAME_REQUIRED');
  const customer = await db.customer.create({ data: { name: input.name.trim(), leadId: input.leadId || null, currentOwnerId: input.currentOwnerId || actor.id } });
  await writeAudit({ actorId: actor.id, targetType: 'CUSTOMER', targetId: customer.id, action: 'CREATE', after: customer });
  return customer;
}

export async function createContract(actor: Actor, input: { customerId: string; code?: string; startsAt: string; endsAt: string }) {
  requireRole(actor, ['OWNER', 'MANAGER', 'SALES']);
  const startsAt = new Date(input.startsAt), endsAt = new Date(input.endsAt);
  if (Number.isNaN(startsAt.valueOf()) || Number.isNaN(endsAt.valueOf()) || endsAt <= startsAt) throw new Error('CONTRACT_PERIOD_INVALID');
  const contract = await db.contract.create({ data: { customerId: input.customerId, code: input.code?.trim() || `CT-${Date.now()}`, startsAt, endsAt } });
  await writeAudit({ actorId: actor.id, targetType: 'CONTRACT', targetId: contract.id, action: 'CREATE', after: contract });
  return contract;
}

export async function createOrder(actor: Actor, input: { customerId: string; contractId?: string; code?: string; businessType: 'OPERATIONS' | 'SOFTWARE'; amountCents: number }) {
  requireRole(actor, ['OWNER', 'MANAGER', 'SALES']);
  const amountCents = Number(input.amountCents);
  if ((input.businessType !== 'OPERATIONS' && input.businessType !== 'SOFTWARE') || !Number.isInteger(amountCents) || amountCents <= 0) throw new Error('ORDER_FIELDS_INVALID');
  const order = await db.order.create({ data: { customerId: input.customerId, contractId: input.contractId || null, code: input.code?.trim() || `OD-${Date.now()}`, businessType: input.businessType, amountCents } });
  await writeAudit({ actorId: actor.id, targetType: 'ORDER', targetId: order.id, action: 'CREATE', after: order });
  return order;
}
