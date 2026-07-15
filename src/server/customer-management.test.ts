import { describe, expect, it } from 'vitest';
import { normalizeContactValue, duplicateContactMessage } from './customer-management';

describe('customer management', () => {
  it('normalizes Chinese phone numbers for duplicate detection', () => {
    expect(normalizeContactValue(' 138-0013-8000 ')).toBe('13800138000');
  });
  it('explains duplicate contact conflicts', () => {
    expect(duplicateContactMessage('phone')).toBe('DUPLICATE_CUSTOMER_PHONE');
  });
});
