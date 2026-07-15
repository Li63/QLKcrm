import { describe, expect, it } from 'vitest';
import { reverseForRefund } from './ledger';

describe('reverseForRefund', () => {
  it('creates negative entries using original beneficiaries and split ratios', () => {
    const reversal = reverseForRefund(
      { id: 'refund-1', amountCents: 100000 },
      [
        { id: 'ledger-a', beneficiaryId: 'a', amountCents: 6000, paid: true },
        { id: 'ledger-b', beneficiaryId: 'b', amountCents: 4000, paid: true }
      ]
    );

    expect(reversal).toEqual([
      { beneficiaryId: 'a', amountCents: -6000, sourceLedgerId: 'ledger-a', sourceRefundId: 'refund-1', status: 'PENDING' },
      { beneficiaryId: 'b', amountCents: -4000, sourceLedgerId: 'ledger-b', sourceRefundId: 'refund-1', status: 'PENDING' }
    ]);
  });

  it('cancels unpaid entries instead of creating a negative payment', () => {
    const reversal = reverseForRefund(
      { id: 'refund-1', amountCents: 100000 },
      [{ id: 'ledger-c', beneficiaryId: 'c', amountCents: 5000, paid: false }]
    );

    expect(reversal).toEqual([
      { beneficiaryId: 'c', amountCents: 0, sourceLedgerId: 'ledger-c', sourceRefundId: 'refund-1', status: 'CANCELLED' }
    ]);
  });
});
