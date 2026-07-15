export type OriginalLedgerEntry = {
  id: string;
  beneficiaryId: string;
  amountCents: number;
  paid: boolean;
};

export type Refund = { id: string; amountCents: number };

export type RefundResolution = {
  beneficiaryId: string;
  amountCents: number;
  sourceLedgerId: string;
  sourceRefundId: string;
  status: 'PENDING' | 'CANCELLED';
};

export function reverseForRefund(refund: Refund, entries: OriginalLedgerEntry[]): RefundResolution[] {
  return entries.map((entry) => ({
    beneficiaryId: entry.beneficiaryId,
    amountCents: entry.paid ? -entry.amountCents : 0,
    sourceLedgerId: entry.id,
    sourceRefundId: refund.id,
    status: entry.paid ? 'PENDING' : 'CANCELLED'
  }));
}
