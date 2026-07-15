import { describe, expect, it } from 'vitest';
import { employeeScope } from './portal-data';

describe('employeeScope', () => {
  it('binds every personal record filter to the authenticated employee', () => {
    expect(employeeScope('employee-1')).toEqual({
      payslip: { userId: 'employee-1' },
      ledger: { beneficiaryId: 'employee-1' },
      lead: { OR: [{ operationsId: 'employee-1' }, { salesOwnerId: 'employee-1' }] },
      allocationMember: { userId: 'employee-1' }
    });
  });
});
