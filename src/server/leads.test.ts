import { describe, expect, it } from 'vitest';
import { validateInvalidation } from './leads';

describe('validateInvalidation', () => {
  it('requires a reason, contact check and at least one touch record', () => {
    expect(() => validateInvalidation({ reason: '', contactCheckResult: '号码为空号', touches: ['已外呼'] })).toThrow('INVALIDATION_REASON_REQUIRED');
    expect(() => validateInvalidation({ reason: '号码无效', contactCheckResult: '', touches: ['已外呼'] })).toThrow('CONTACT_CHECK_REQUIRED');
    expect(() => validateInvalidation({ reason: '号码无效', contactCheckResult: '号码为空号', touches: [] })).toThrow('TOUCH_REQUIRED');
  });

  it('accepts complete evidence', () => {
    expect(validateInvalidation({ reason: '号码无效', contactCheckResult: '号码为空号', touches: ['2026-07-15 外呼，无人接听'] })).toBeUndefined();
  });
});
