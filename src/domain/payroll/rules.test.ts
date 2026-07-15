import { describe, expect, it } from 'vitest';
import { calculateRule, type RuleDefinition } from './rules';

const progressiveRule: RuleDefinition = {
  id: 'sales-progressive-v1',
  status: 'ACTIVE',
  effectiveFrom: new Date('2026-07-01'),
  baseType: 'CONFIRMED_RECEIPT',
  method: 'PROGRESSIVE_TIER',
  conditions: { businessType: 'OPERATIONS' },
  tiers: [
    { upToCents: 300000, rateBps: 600 },
    { upToCents: null, rateBps: 900 }
  ]
};

describe('calculateRule', () => {
  it('calculates progressive tiers using confirmed receipt cents', () => {
    expect(
      calculateRule(
        { confirmedReceiptCents: 500000, businessType: 'OPERATIONS', occurredAt: new Date('2026-07-10') },
        progressiveRule
      ).amountCents
    ).toBe(36000);
  });

  it('does not apply an inactive or future rule', () => {
    expect(
      calculateRule(
        { confirmedReceiptCents: 500000, businessType: 'OPERATIONS', occurredAt: new Date('2026-06-30') },
        progressiveRule
      )
    ).toEqual({ amountCents: 0, matched: false });
  });

  it('does not apply a rule to another business type', () => {
    expect(
      calculateRule(
        { confirmedReceiptCents: 500000, businessType: 'SOFTWARE', occurredAt: new Date('2026-07-10') },
        progressiveRule
      )
    ).toEqual({ amountCents: 0, matched: false });
  });

  it('supports fixed amount, fixed rate and full-tier methods with caps', () => {
    const input = { confirmedReceiptCents: 500000, businessType: 'SOFTWARE' as const, occurredAt: new Date('2026-07-10') };
    const base = { id: 'rule', status: 'ACTIVE' as const, effectiveFrom: new Date('2026-07-01'), baseType: 'CONFIRMED_RECEIPT' as const, conditions: {} };

    expect(calculateRule(input, { ...base, method: 'FIXED_AMOUNT', fixedAmountCents: 30000 }).amountCents).toBe(30000);
    expect(calculateRule(input, { ...base, method: 'FIXED_RATE', rateBps: 300 }).amountCents).toBe(15000);
    expect(calculateRule(input, { ...base, method: 'FULL_TIER', tiers: [{ upToCents: 300000, rateBps: 600 }, { upToCents: null, rateBps: 900 }], capCents: 40000 }).amountCents).toBe(40000);
  });
});
