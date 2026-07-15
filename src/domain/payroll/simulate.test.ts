import { describe, expect, it } from 'vitest';
import { simulateRule } from './simulate';
import type { RuleDefinition } from './rules';

const rule: RuleDefinition = {
  id: 'technical-3-percent',
  status: 'ACTIVE',
  effectiveFrom: new Date('2026-07-01'),
  baseType: 'CONFIRMED_RECEIPT',
  method: 'FIXED_RATE',
  rateBps: 300,
  conditions: { businessType: 'SOFTWARE' }
};

describe('simulateRule', () => {
  it('summarizes matching receipt commissions by beneficiary and team total', () => {
    const result = simulateRule(
      [
        { beneficiaryId: 'tech-a', confirmedReceiptCents: 100000, businessType: 'SOFTWARE' as const, occurredAt: new Date('2026-07-05') },
        { beneficiaryId: 'tech-b', confirmedReceiptCents: 200000, businessType: 'SOFTWARE' as const, occurredAt: new Date('2026-07-06') },
        { beneficiaryId: 'tech-a', confirmedReceiptCents: 500000, businessType: 'OPERATIONS' as const, occurredAt: new Date('2026-07-06') }
      ],
      rule
    );

    expect(result.teamTotalCents).toBe(9000);
    expect(result.byBeneficiary).toEqual({ 'tech-a': 3000, 'tech-b': 6000 });
  });
});
