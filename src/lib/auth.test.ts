import { describe, expect, it } from 'vitest';
import { canAccessEmployee, requireRole, type Actor } from './auth';

describe('authorization', () => {
  it('does not allow a sales user to read another employee payslip', () => {
    const actor: Actor = { id: 'sales-a', role: 'SALES', departmentId: 'sales' };
    expect(canAccessEmployee(actor, 'sales-b')).toBe(false);
  });

  it('rejects a role outside the allowed roles', () => {
    const actor: Actor = { id: 'sales-a', role: 'SALES', departmentId: 'sales' };
    expect(() => requireRole(actor, ['HR', 'OWNER'])).toThrow('FORBIDDEN');
  });
});
