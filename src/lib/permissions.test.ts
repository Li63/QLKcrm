import { describe, expect, it } from 'vitest';
import { hasPermission } from './permissions';

const sales = { id: 'sales', role: 'SALES' as const, departmentId: null };
const owner = { id: 'owner', role: 'OWNER' as const, departmentId: null };

describe('permission matrix', () => {
  it('lets sales work customer records without exposing audit logs', () => {
    expect(hasPermission(sales, 'customer')).toBe(true);
    expect(hasPermission(sales, 'audit')).toBe(false);
    expect(hasPermission(owner, 'audit')).toBe(true);
  });
});
