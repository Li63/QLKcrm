import { describe, expect, it } from 'vitest';
import { financialMonthBounds, refundCapacityCents, validateRefundRequest } from './financial-validation';

describe('financial validation', () => {
  it('calculates remaining refundable amount from confirmed receipts', () => {
    expect(refundCapacityCents(120_000, 45_000)).toBe(75_000);
  });

  it('rejects a refund above the confirmed and unrefunded balance', () => {
    expect(() => validateRefundRequest({ requestedCents: 75_001, confirmedCents: 120_000, refundedCents: 45_000 })).toThrow('REFUND_EXCEEDS_CONFIRMED_RECEIPTS');
  });

  it('uses business occurrence dates for a payroll month', () => {
    expect(financialMonthBounds('2026-07')).toEqual({
      start: new Date('2026-07-01T00:00:00.000Z'),
      end: new Date('2026-08-01T00:00:00.000Z')
    });
  });
});
