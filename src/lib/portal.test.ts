import { describe, expect, it } from 'vitest';
import { canAccessPortal, portalForRole } from './portal';

describe('portal access policy', () => {
  it('routes company roles to the company portal', () => {
    expect(portalForRole('OWNER')).toBe('/company');
    expect(portalForRole('HR')).toBe('/company');
  });

  it('routes managers and contributors to their own portals', () => {
    expect(portalForRole('MANAGER')).toBe('/management');
    expect(portalForRole('SALES')).toBe('/employee');
    expect(portalForRole('OPERATIONS')).toBe('/employee');
    expect(portalForRole('TECH')).toBe('/employee');
  });

  it('does not allow employees to enter the company portal', () => {
    expect(canAccessPortal('SALES', '/company')).toBe(false);
    expect(canAccessPortal('MANAGER', '/management')).toBe(true);
  });
});
