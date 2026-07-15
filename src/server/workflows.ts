import { db } from '@/lib/db';
import { requireRole, type Actor } from '@/lib/auth';
import { writeAudit } from './audit';

type TransferEvidence = { handoverChecklistDone: boolean; customerIntroDone: boolean; materialsDelivered: boolean };
type TechnicalMemberInput = { userId: string; roleLabel: string; weightBps: number };

export function validateTransferEvidence(input: TransferEvidence) {
  if (!input.handoverChecklistDone || !input.customerIntroDone || !input.materialsDelivered) throw new Error('TRANSFER_EVIDENCE_INCOMPLETE');
}
export function validateTechnicalMembers(members: TechnicalMemberInput[]) {
  if (!members.length || members.some((member) => !member.userId || !member.roleLabel.trim() || !Number.isInteger(member.weightBps) || member.weightBps <= 0) || members.reduce((total, member) => total + member.weightBps, 0) !== 10000) throw new Error('ALLOCATION_WEIGHT_INVALID');
}

export async function createTransfer(actor: Actor, input: { contractId: string; fromUserId: string; toUserId: string } & TransferEvidence) {
  requireRole(actor, ['OWNER', 'MANAGER']);
  validateTransferEvidence(input);
  if (input.fromUserId === input.toUserId) throw new Error('TRANSFER_OWNER_SAME');
  const contract = await db.contract.findUnique({ where: { id: input.contractId }, include: { orders: true } });
  if (!contract) throw new Error('CONTRACT_NOT_FOUND');
  if (!contract.orders.some((order) => order.businessType === 'OPERATIONS')) throw new Error('TRANSFER_ONLY_OPERATIONS');
  const transfer = await db.transfer.create({ data: { ...input, submittedById: actor.id } });
  await db.approval.create({ data: { targetType: 'TRANSFER', targetId: transfer.id, stage: 'MANAGER' } });
  await writeAudit({ actorId: actor.id, targetType: 'TRANSFER', targetId: transfer.id, action: 'SUBMIT', after: transfer });
  return transfer;
}

export async function approveTransfer(actor: Actor, transferId: string) {
  requireRole(actor, ['OWNER', 'MANAGER']);
  const transfer = await db.transfer.findUnique({ where: { id: transferId }, include: { contract: true } });
  if (!transfer) throw new Error('TRANSFER_NOT_FOUND');
  if (transfer.status !== 'SUBMITTED') throw new Error('TRANSFER_NOT_PENDING');
  validateTransferEvidence(transfer);
  const updated = await db.$transaction(async (tx) => {
    await tx.approval.updateMany({ where: { targetType: 'TRANSFER', targetId: transferId, status: 'PENDING' }, data: { status: 'APPROVED', actorId: actor.id } });
    return tx.transfer.update({ where: { id: transferId }, data: { status: 'APPROVED', effectiveFrom: transfer.contract.startsAt, effectiveUntil: transfer.contract.endsAt } });
  });
  await writeAudit({ actorId: actor.id, targetType: 'TRANSFER', targetId: transferId, action: 'APPROVE', after: updated });
  return updated;
}

export async function createTechnicalAllocation(actor: Actor, input: { orderId: string; effectiveFrom: string; members: TechnicalMemberInput[] }) {
  requireRole(actor, ['OWNER', 'MANAGER']);
  validateTechnicalMembers(input.members);
  const effectiveFrom = new Date(input.effectiveFrom);
  if (Number.isNaN(effectiveFrom.valueOf())) throw new Error('EFFECTIVE_DATE_INVALID');
  const order = await db.order.findUnique({ where: { id: input.orderId } });
  if (!order) throw new Error('ORDER_NOT_FOUND');
  if (order.businessType !== 'SOFTWARE') throw new Error('ALLOCATION_ONLY_SOFTWARE');
  const allocation = await db.technicalAllocation.create({ data: { orderId: input.orderId, effectiveFrom, members: { create: input.members } } });
  await db.approval.create({ data: { targetType: 'TECHNICAL_ALLOCATION', targetId: allocation.id, stage: 'MEMBER_CONFIRMATION' } });
  await writeAudit({ actorId: actor.id, targetType: 'TECHNICAL_ALLOCATION', targetId: allocation.id, action: 'SUBMIT', after: allocation });
  return allocation;
}

export async function confirmTechnicalAllocation(actor: Actor, allocationId: string) {
  const member = await db.technicalAllocationMember.findFirst({ where: { allocationId, userId: actor.id } });
  if (!member) throw new Error('NOT_ALLOCATION_MEMBER');
  await db.technicalAllocationMember.update({ where: { id: member.id }, data: { confirmedAt: new Date() } });
  const members = await db.technicalAllocationMember.findMany({ where: { allocationId } });
  if (members.every((item) => item.confirmedAt)) await db.technicalAllocation.update({ where: { id: allocationId }, data: { status: 'PENDING_FINANCE' } });
  await writeAudit({ actorId: actor.id, targetType: 'TECHNICAL_ALLOCATION', targetId: allocationId, action: 'MEMBER_CONFIRM' });
}

export async function approveTechnicalAllocation(actor: Actor, allocationId: string) {
  requireRole(actor, ['OWNER', 'HR']);
  const allocation = await db.technicalAllocation.findUnique({ where: { id: allocationId }, include: { members: true } });
  if (!allocation) throw new Error('ALLOCATION_NOT_FOUND');
  if (allocation.status !== 'PENDING_FINANCE' || !allocation.members.every((member) => member.confirmedAt)) throw new Error('ALLOCATION_MEMBER_CONFIRMATION_REQUIRED');
  const updated = await db.$transaction(async (tx) => {
    await tx.approval.updateMany({ where: { targetType: 'TECHNICAL_ALLOCATION', targetId: allocationId, status: 'PENDING' }, data: { status: 'APPROVED', actorId: actor.id } });
    return tx.technicalAllocation.update({ where: { id: allocationId }, data: { status: 'APPROVED' } });
  });
  await writeAudit({ actorId: actor.id, targetType: 'TECHNICAL_ALLOCATION', targetId: allocationId, action: 'FINANCE_APPROVE', after: updated });
  return updated;
}
