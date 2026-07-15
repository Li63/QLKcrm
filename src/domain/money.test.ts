import { describe, expect, it } from 'vitest';
import { formatCents, toCents } from './money';

describe('money', () => {
  it('stores decimal yuan as integer cents', () => {
    expect(toCents('152.05')).toBe(15205);
    expect(formatCents(15205)).toBe('¥152.05');
  });
});
