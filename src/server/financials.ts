import { db } from '@/lib/db';
import { requireRole, type Actor } from '@/lib/auth';
import { calculateRule } from '@/domain/payroll/rules';
import { reverseForRefund } from '@/domain/payroll/ledger';
import { toCalculationRule, validateRuleDefinition, type StoredRuleDefinition } from './rules';
import { writeAudit } from './audit';
import { validateRefundRequest } from './financial-validation';

type WeightedMember = { userId: string; weightBps: number };

export function distributeByWeight(totalCents: number, members: WeightedMember[]) {
  if (!members.length || members.reduce((sum, member) => sum + member.weightBps, 0) !== 10000) throw new Error('ALLOCATION_WEIGHT_INVALID');
  let assigned = 0;
  return members.map((member, index) => {
    const amountCents = index === members.length - 1 ? totalCents - assigned : Math.floor(totalCents * member.weightBps / 10000);
    assigned += amountCents;
    return { userId: member.userId, amountCents };
  });
}

async function matchingActiveRules(businessType: string, occurredAt: Date) {
  const records = await db.commissionRuleVersion.findMany({ where: { status: 'ACTIVE', effectiveFrom: { lte: occurredAt } } });
  return records.map((record) => ({ record, definition: validateRuleDefinition(JSON.parse(record.definitionJson)) })).filter(({ definition }) => !definition.conditions.businessType || definition.conditions.businessType === businessType);
}

export async function recordReceipt(actor: Actor, input: { orderId: string; amountCents: number; confirmedAt?: string; idempotencyKey?: string }) {
  requireRole(actor, ['OWNER', 'HR']);
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) throw new Error('RECEIPT_AMOUNT_INVALID');
  const confirmedAt = input.confirmedAt ? new Date(input.confirmedAt) : new Date();
  if (Number.isNaN(confirmedAt.valueOf())) throw new Error('RECEIPT_DATE_INVALID');
  const idempotencyKey = input.idempotencyKey?.trim() || crypto.randomUUID();
  return db.$transaction(async (tx) => {
    const duplicate = await tx.receipt.findUnique({ where: { idempotencyKey } });
    if (duplicate) return { receipt: duplicate, ledgerCount: 0, duplicate: true };
    const order = await tx.order.findUnique({ where: { id: input.orderId }, include: { contract: { include: { transfers: true } } } });
    if (!order) throw new Error('ORDER_NOT_FOUND');
    if (order.status === 'REFUNDED') throw new Error('ORDER_REFUNDED');
    const priorReceipts = await tx.receipt.aggregate({ where: { orderId: order.id }, _sum: { amountCents: true } });
    if ((priorReceipts._sum.amountCents ?? 0) + input.amountCents > order.amountCents) throw new Error('RECEIPT_EXCEEDS_ORDER_AMOUNT');
    const receipt = await tx.receipt.create({ data: { orderId: order.id, amountCents: input.amountCents, confirmedAt, idempotencyKey } });
    const ledgers: { beneficiaryId: string; amountCents: number; ruleVersionId?: string; snapshotJson: string }[] = [];
    const transfer = order.contract?.transfers.find((item) => item.status === 'APPROVED' && item.effectiveFrom && item.effectiveUntil && item.effectiveFrom <= confirmedAt && item.effectiveUntil >= confirmedAt);
    for (const { record, definition } of await matchingActiveRules(order.businessType, confirmedAt)) {
      if (definition.baseType !== 'CONFIRMED_RECEIPT') continue;
      const amount = calculateRule({ confirmedReceiptCents: input.amountCents, businessType: order.businessType as 'OPERATIONS' | 'SOFTWARE', occurredAt: confirmedAt }, toCalculationRule(record)).amountCents;
      const recipients = transfer && order.businessType === 'OPERATIONS' ? [{ userId: transfer.fromUserId, shareBps: 5000 }, { userId: transfer.toUserId, shareBps: 5000 }] : definition.beneficiaries;
      ledgers.push(...distributeByWeight(amount, recipients.map((item) => ({ userId: item.userId, weightBps: item.shareBps }))).map((item) => ({ beneficiaryId: item.userId, amountCents: item.amountCents, ruleVersionId: record.id, snapshotJson: JSON.stringify({ receipt, rule: record.id, definition, transferId: transfer?.id ?? null }) })));
    }
    if (order.businessType === 'SOFTWARE') {
      const allocations = await tx.technicalAllocation.findMany({ where: { orderId: order.id, status: 'APPROVED', effectiveFrom: { lte: confirmedAt } }, include: { members: true }, orderBy: { effectiveFrom: 'desc' }, take: 1 });
      const allocation = allocations[0];
      if (allocation) ledgers.push(...distributeByWeight(Math.floor(input.amountCents * 300 / 10000), allocation.members.map((member) => ({ userId: member.userId, weightBps: member.weightBps }))).map((item) => ({ beneficiaryId: item.userId, amountCents: item.amountCents, snapshotJson: JSON.stringify({ receipt, technicalAllocationId: allocation.id, rateBps: 300 }) })));
    }
    if (ledgers.length) await tx.commissionLedger.createMany({ data: ledgers.map((ledger) => ({ ...ledger, orderId: order.id, receiptId: receipt.id, occurredAt: confirmedAt })) });
    await writeAudit({ actorId: actor.id, targetType: 'RECEIPT', targetId: receipt.id, action: 'CONFIRM', after: { receipt, ledgerCount: ledgers.length } }, tx);
    return { receipt, ledgerCount: ledgers.length };
  });
}

export async function recordRefund(actor: Actor, input: { orderId: string; amountCents: number; refundedAt?: string; idempotencyKey?: string }) {
  requireRole(actor, ['OWNER', 'HR']);
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) throw new Error('REFUND_AMOUNT_INVALID');
  const idempotencyKey = input.idempotencyKey?.trim() || crypto.randomUUID();
  return db.$transaction(async (tx) => {
    const duplicate = await tx.refund.findUnique({ where: { idempotencyKey } });
    if (duplicate) return { refund: duplicate, cancelledCount: 0, reversalCount: 0, duplicate: true };
    const order = await tx.order.findUnique({ where: { id: input.orderId } });
    if (!order) throw new Error('ORDER_NOT_FOUND');
    if (order.status === 'REFUNDED') throw new Error('ORDER_ALREADY_REFUNDED');
    const [confirmed, refunded] = await Promise.all([
      tx.receipt.aggregate({ where: { orderId: order.id }, _sum: { amountCents: true } }),
      tx.refund.aggregate({ where: { orderId: order.id }, _sum: { amountCents: true } })
    ]);
    validateRefundRequest({ requestedCents: input.amountCents, confirmedCents: confirmed._sum.amountCents ?? 0, refundedCents: refunded._sum.amountCents ?? 0 });
    const refundedAt = input.refundedAt ? new Date(input.refundedAt) : new Date();
    if (Number.isNaN(refundedAt.valueOf())) throw new Error('REFUND_DATE_INVALID');
    const refund = await tx.refund.create({ data: { orderId: order.id, amountCents: input.amountCents, refundedAt, idempotencyKey } });
    const original = await tx.commissionLedger.findMany({ where: { orderId: order.id, amountCents: { gt: 0 }, status: { in: ['PENDING', 'PAID'] } } });
    const reversals = reverseForRefund(refund, original.map((ledger) => ({ id: ledger.id, beneficiaryId: ledger.beneficiaryId, amountCents: ledger.amountCents, paid: ledger.status === 'PAID' })));
    const fullyRefunded = (refunded._sum.amountCents ?? 0) + input.amountCents >= (confirmed._sum.amountCents ?? 0);
    await tx.order.update({ where: { id: order.id }, data: { status: fullyRefunded ? 'REFUNDED' : 'ACTIVE' } });
    await tx.commissionLedger.updateMany({ where: { id: { in: original.filter((ledger) => ledger.status === 'PENDING').map((ledger) => ledger.id) } }, data: { status: 'CANCELLED' } });
    if (reversals.length) await tx.commissionLedger.createMany({ data: reversals.filter((item) => item.status === 'PENDING').map((item) => ({ beneficiaryId: item.beneficiaryId, amountCents: item.amountCents, status: 'PENDING', snapshotJson: JSON.stringify({ reversalOf: item.sourceLedgerId, refundId: refund.id }), orderId: order.id, refundId: refund.id, occurredAt: refundedAt })) });
    await writeAudit({ actorId: actor.id, targetType: 'REFUND', targetId: refund.id, action: 'REVERSE_COMMISSION', after: { refund, reversals } }, tx);
    return { refund, cancelledCount: reversals.filter((item) => item.status === 'CANCELLED').length, reversalCount: reversals.filter((item) => item.status === 'PENDING').length };
  });
}

export async function awardValidLead(actor: Actor, leadId: string) {
  const lead = await db.lead.findUnique({ where: { id: leadId } });
  if (!lead) throw new Error('LEAD_NOT_FOUND');
  const active = await matchingActiveRules('OPERATIONS', new Date());
  const entries = active.flatMap(({ record, definition }) => {
    if (definition.baseType !== 'VALID_LEAD_COUNT') return [];
    const amount = calculateRule({ confirmedReceiptCents: 1, businessType: 'OPERATIONS', occurredAt: new Date() }, toCalculationRule(record)).amountCents;
    return distributeByWeight(amount, definition.beneficiaries.map((item) => ({ userId: item.userId, weightBps: item.shareBps }))).map((item) => ({ beneficiaryId: item.userId, amountCents: item.amountCents, status: 'PENDING', ruleVersionId: record.id, snapshotJson: JSON.stringify({ leadId, base: 'VALID_LEAD_COUNT' }) }));
  });
  if (entries.length) await db.commissionLedger.createMany({ data: entries });
  await writeAudit({ actorId: actor.id, targetType: 'LEAD', targetId: leadId, action: 'AWARD_VALID_LEAD', after: { count: entries.length } });
  return entries.length;
}
