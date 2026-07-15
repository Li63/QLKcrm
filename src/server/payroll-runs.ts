import { db } from '@/lib/db';
import { requireRole, type Actor } from '@/lib/auth';
import { writeAudit } from './audit';

const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

export async function createPayrollRun(actor: Actor, month: string) {
  requireRole(actor, ['OWNER', 'HR']);
  if (!monthPattern.test(month)) throw new Error('PAYROLL_MONTH_INVALID');
  const exists = await db.payrollRun.findUnique({ where: { month } });
  if (exists) throw new Error('PAYROLL_RUN_EXISTS');
  const end = new Date(`${month}-01T00:00:00.000Z`); end.setUTCMonth(end.getUTCMonth() + 1);
  const ledgers = await db.commissionLedger.findMany({ where: { status: 'PENDING', payrollRunId: null, createdAt: { lt: end } } });
  const byUser = ledgers.reduce<Record<string, number>>((output, ledger) => ({ ...output, [ledger.beneficiaryId]: (output[ledger.beneficiaryId] ?? 0) + ledger.amountCents }), {});
  const run = await db.$transaction(async (tx) => {
    const created = await tx.payrollRun.create({ data: { month, payslips: { create: Object.entries(byUser).map(([userId, commissionCents]) => ({ userId, commissionCents, totalCents: commissionCents })) } } });
    if (ledgers.length) await tx.commissionLedger.updateMany({ where: { id: { in: ledgers.map((ledger) => ledger.id) } }, data: { payrollRunId: created.id } });
    await tx.approval.create({ data: { targetType: 'PAYROLL_RUN', targetId: created.id, stage: 'MANAGER_REVIEW' } });
    return created;
  });
  await writeAudit({ actorId: actor.id, targetType: 'PAYROLL_RUN', targetId: run.id, action: 'CREATE', after: { month, ledgerCount: ledgers.length } });
  return run;
}

export async function approvePayrollRun(actor: Actor, payrollRunId: string) {
  const run = await db.payrollRun.findUnique({ where: { id: payrollRunId } });
  if (!run) throw new Error('PAYROLL_RUN_NOT_FOUND');
  const transition = run.status === 'DRAFT'
    ? { roles: ['OWNER', 'MANAGER'] as const, status: 'MANAGER_APPROVED', stage: 'MANAGER_REVIEW', next: 'HR_REVIEW' }
    : run.status === 'MANAGER_APPROVED'
      ? { roles: ['OWNER', 'HR'] as const, status: 'HR_APPROVED', stage: 'HR_REVIEW', next: 'OWNER_FINAL' }
      : run.status === 'HR_APPROVED'
        ? { roles: ['OWNER'] as const, status: 'FINALIZED', stage: 'OWNER_FINAL', next: null }
        : null;
  if (!transition) throw new Error('PAYROLL_RUN_NOT_APPROVABLE');
  requireRole(actor, [...transition.roles]);
  const updated = await db.$transaction(async (tx) => {
    await tx.approval.updateMany({ where: { targetType: 'PAYROLL_RUN', targetId: run.id, stage: transition.stage, status: 'PENDING' }, data: { status: 'APPROVED', actorId: actor.id } });
    if (transition.next) await tx.approval.create({ data: { targetType: 'PAYROLL_RUN', targetId: run.id, stage: transition.next } });
    const result = await tx.payrollRun.update({ where: { id: run.id }, data: { status: transition.status } });
    if (transition.status === 'FINALIZED') {
      await tx.payslip.updateMany({ where: { payrollRunId: run.id }, data: { lockedAt: new Date() } });
      await tx.commissionLedger.updateMany({ where: { payrollRunId: run.id, status: 'PENDING' }, data: { status: 'PAID' } });
    }
    return result;
  });
  await writeAudit({ actorId: actor.id, targetType: 'PAYROLL_RUN', targetId: run.id, action: `APPROVE_${transition.status}`, after: updated });
  return updated;
}
