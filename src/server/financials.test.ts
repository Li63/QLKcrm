import { describe, expect, it } from 'vitest';
import { distributeByWeight } from './financials';

describe('distributeByWeight', () => {
  it('allocates the full technical commission by role weight', () => {
    expect(distributeByWeight(300, [{ userId: 'a', weightBps: 6000 }, { userId: 'b', weightBps: 4000 }])).toEqual([
      { userId: 'a', amountCents: 180 }, { userId: 'b', amountCents: 120 }
    ]);
  });
  it('rejects weights that are not 100%', () => expect(() => distributeByWeight(300, [{ userId: 'a', weightBps: 9000 }])).toThrow('ALLOCATION_WEIGHT_INVALID'));
});
