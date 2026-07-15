import { describe, expect, it } from 'vitest';
import { toStoredRuleDefinition } from './rule-form';

describe('salary rule form', () => {
  it('converts a rate card without exposing JSON', () => {
    expect(toStoredRuleDefinition({
      baseType: 'CONFIRMED_RECEIPT', method: 'FIXED_RATE', businessType: 'OPERATIONS', ratePercent: '5', fixedAmountYuan: '', tiers: [], beneficiaries: [{ userId: 'u1', sharePercent: '100' }]
    })).toEqual({
      baseType: 'CONFIRMED_RECEIPT', method: 'FIXED_RATE', rateBps: 500, conditions: { businessType: 'OPERATIONS' }, beneficiaries: [{ userId: 'u1', shareBps: 10000 }]
    });
  });
});
