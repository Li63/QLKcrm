import { db } from '@/lib/db';
import { requireRole, type Actor } from '@/lib/auth';
import { calculateRule, type RuleDefinition } from '@/domain/payroll/rules';
import { writeAudit } from './audit';

export type StoredRuleDefinition = Omit<RuleDefinition, 'id' | 'status' | 'effectiveFrom'> & { beneficiaries: { userId: string; shareBps: number }[] };

const methods = ['FIXED_AMOUNT', 'FIXED_RATE', 'FULL_TIER', 'PROGRESSIVE_TIER'];
const bases = ['CONFIRMED_RECEIPT', 'VALID_LEAD_COUNT', 'FIXED'];
const businesses = ['OPERATIONS', 'SOFTWARE'];

export function validateRuleDefinition(value: unknown): StoredRuleDefinition {
  const input = value as Partial<StoredRuleDefinition>;
  if (!input || !bases.includes(input.baseType ?? '') || !methods.includes(input.method ?? '')) throw new Error('RULE_DEFINITION_INVALID');
  if (!input.conditions || (input.conditions.businessType && !businesses.includes(input.conditions.businessType))) throw new Error('RULE_CONDITION_INVALID');
  if (!Array.isArray(input.beneficiaries) || input.beneficiaries.length === 0 || input.beneficiaries.some((item) => !item.userId || !Number.isInteger(item.shareBps) || item.shareBps <= 0) || input.beneficiaries.reduce((total, item) => total + item.shareBps, 0) !== 10000) throw new Error('BENEFICIARY_SHARE_INVALID');
  if (input.method === 'FIXED_AMOUNT' && (!Number.isInteger(input.fixedAmountCents) || (input.fixedAmountCents ?? -1) < 0)) throw new Error('FIXED_AMOUNT_INVALID');
  if (input.method === 'FIXED_RATE' && (!Number.isInteger(input.rateBps) || (input.rateBps ?? -1) < 0)) throw new Error('RATE_INVALID');
  if ((input.method === 'FULL_TIER' || input.method === 'PROGRESSIVE_TIER') && (!input.tiers?.length || input.tiers.some((tier) => !Number.isInteger(tier.rateBps) || tier.rateBps < 0))) throw new Error('TIERS_INVALID');
  return input as StoredRuleDefinition;
}

export function toCalculationRule(record: { id: string; status: string; effectiveFrom: Date; definitionJson: string }): RuleDefinition {
  const definition = validateRuleDefinition(JSON.parse(record.definitionJson));
  return { ...definition, id: record.id, status: record.status as RuleDefinition['status'], effectiveFrom: record.effectiveFrom };
}

export async function createRule(actor: Actor, input: { name: string; effectiveFrom: string; definition: unknown }) {
  requireRole(actor, ['OWNER', 'HR']);
  if (!input.name?.trim()) throw new Error('RULE_NAME_REQUIRED');
  const definition = validateRuleDefinition(input.definition);
  const effectiveFrom = new Date(input.effectiveFrom);
  if (Number.isNaN(effectiveFrom.valueOf())) throw new Error('EFFECTIVE_DATE_INVALID');
  const highest = await db.commissionRuleVersion.aggregate({ where: { name: input.name.trim() }, _max: { version: true } });
  const record = await db.commissionRuleVersion.create({ data: { name: input.name.trim(), version: (highest._max.version ?? 0) + 1, effectiveFrom, definitionJson: JSON.stringify(definition) } });
  await writeAudit({ actorId: actor.id, targetType: 'RULE', targetId: record.id, action: 'CREATE_DRAFT', after: record });
  return record;
}

export async function simulateStoredRule(actor: Actor, id: string, samples: { beneficiaryId: string; confirmedReceiptCents: number; businessType: 'OPERATIONS' | 'SOFTWARE'; occurredAt: string }[]) {
  requireRole(actor, ['OWNER', 'HR', 'MANAGER']);
  const record = await db.commissionRuleVersion.findUnique({ where: { id } });
  if (!record) throw new Error('RULE_NOT_FOUND');
  if (record.status !== 'DRAFT' && record.status !== 'SIMULATED') throw new Error('RULE_NOT_SIMULATABLE');
  const calculationRule = { ...toCalculationRule(record), status: 'ACTIVE' as const };
  const output = samples.map((sample) => ({ ...sample, result: calculateRule({ ...sample, occurredAt: new Date(sample.occurredAt) }, calculationRule) }));
  await db.commissionRuleVersion.update({ where: { id }, data: { status: 'SIMULATED' } });
  await writeAudit({ actorId: actor.id, targetType: 'RULE', targetId: id, action: 'SIMULATE', after: output });
  return output;
}

export async function submitRule(actor: Actor, id: string) {
  requireRole(actor, ['OWNER', 'HR']);
  const record = await db.commissionRuleVersion.findUnique({ where: { id } });
  if (!record) throw new Error('RULE_NOT_FOUND');
  if (record.status !== 'SIMULATED') throw new Error('RULE_SIMULATION_REQUIRED');
  const updated = await db.commissionRuleVersion.update({ where: { id }, data: { status: 'PENDING_APPROVAL' } });
  await db.approval.create({ data: { targetType: 'RULE', targetId: id, stage: 'OWNER_FINAL' } });
  await writeAudit({ actorId: actor.id, targetType: 'RULE', targetId: id, action: 'SUBMIT_APPROVAL' });
  return updated;
}

export async function approveRule(actor: Actor, id: string) {
  requireRole(actor, ['OWNER']);
  const record = await db.commissionRuleVersion.findUnique({ where: { id } });
  if (!record) throw new Error('RULE_NOT_FOUND');
  if (record.status !== 'PENDING_APPROVAL') throw new Error('RULE_NOT_PENDING_APPROVAL');
  const updated = await db.$transaction(async (tx) => {
    await tx.commissionRuleVersion.updateMany({ where: { name: record.name, status: 'ACTIVE' }, data: { status: 'RETIRED' } });
    await tx.approval.updateMany({ where: { targetType: 'RULE', targetId: id, stage: 'OWNER_FINAL', status: 'PENDING' }, data: { status: 'APPROVED', actorId: actor.id } });
    return tx.commissionRuleVersion.update({ where: { id }, data: { status: 'ACTIVE', approvedAt: new Date() } });
  });
  await writeAudit({ actorId: actor.id, targetType: 'RULE', targetId: id, action: 'APPROVE', after: updated });
  return updated;
}
