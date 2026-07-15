import { describe, expect, it } from 'vitest';
import { validateRuleDefinition } from './rules';

const rule = {
  baseType: 'CONFIRMED_RECEIPT', method: 'FIXED_RATE', rateBps: 500,
  conditions: { businessType: 'OPERATIONS' }, beneficiaries: [{ userId: 'u1', shareBps: 10000 }]
};

describe('validateRuleDefinition', () => {
  it('requires recipient shares to add up to 100%', () => {
    expect(() => validateRuleDefinition({ ...rule, beneficiaries: [{ userId: 'u1', shareBps: 9000 }] })).toThrow('BENEFICIARY_SHARE_INVALID');
  });

  it('accepts a controlled rule configuration', () => {
    expect(validateRuleDefinition(rule)).toMatchObject({ method: 'FIXED_RATE', beneficiaries: [{ userId: 'u1', shareBps: 10000 }] });
  });
});
