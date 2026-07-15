import { db } from '@/lib/db';

export function employeeScope(userId: string) {
  return {
    payslip: { userId },
    ledger: { beneficiaryId: userId },
    lead: { OR: [{ operationsId: userId }, { salesOwnerId: userId }] },
    allocationMember: { userId }
  };
}

export async function getCompanySnapshot() {
  const [receipts, pendingLedger, payrollRuns, refunds, approvals] = await Promise.all([
    db.receipt.aggregate({ _sum: { amountCents: true } }),
    db.commissionLedger.aggregate({ where: { status: 'PENDING' }, _sum: { amountCents: true }, _count: true }),
    db.payrollRun.count({ where: { status: { not: 'FINALIZED' } } }),
    db.refund.count(),
    db.approval.findMany({ where: { status: 'PENDING' }, orderBy: { createdAt: 'desc' }, take: 6 })
  ]);
  return { receiptsCents: receipts._sum.amountCents ?? 0, pendingCommissionCents: pendingLedger._sum.amountCents ?? 0, pendingCommissionCount: pendingLedger._count, pendingPayrollRuns: payrollRuns, refundCount: refunds, approvals };
}

export async function getManagementSnapshot() {
  const [pendingInvalidations, pendingTransfers, pendingAllocations, pendingApprovals, leads] = await Promise.all([
    db.leadInvalidation.count({ where: { status: 'SUBMITTED' } }),
    db.transfer.count({ where: { status: 'SUBMITTED' } }),
    db.technicalAllocation.count({ where: { status: { in: ['SUBMITTED', 'PENDING_FINANCE'] } } }),
    db.approval.findMany({ where: { status: 'PENDING' }, orderBy: { createdAt: 'desc' }, take: 8 }),
    db.lead.findMany({ where: { status: { in: ['PENDING', 'INVALIDATION_PENDING'] } }, orderBy: { updatedAt: 'desc' }, take: 6 })
  ]);
  return { pendingInvalidations, pendingTransfers, pendingAllocations, pendingApprovals, leads };
}

export async function getEmployeeSnapshot(userId: string) {
  const scope = employeeScope(userId);
  const [payslips, ledgers, leads, allocations] = await Promise.all([
    db.payslip.findMany({ where: scope.payslip, include: { payrollRun: true }, orderBy: { payrollRun: { createdAt: 'desc' } }, take: 6 }),
    db.commissionLedger.findMany({ where: scope.ledger, include: { order: { include: { customer: true } }, receipt: true, refund: true }, orderBy: { createdAt: 'desc' }, take: 10 }),
    db.lead.findMany({ where: scope.lead, orderBy: { updatedAt: 'desc' }, take: 8 }),
    db.technicalAllocationMember.findMany({ where: { ...scope.allocationMember, confirmedAt: null }, include: { allocation: { include: { order: { include: { customer: true } } } } }, orderBy: { allocation: { createdAt: 'desc' } }, take: 6 })
  ]);
  return { payslips, ledgers, leads, allocations };
}
