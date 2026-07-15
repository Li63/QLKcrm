import type { Role } from './auth';

export type Portal = '/company' | '/management' | '/employee';

const companyRoles: Role[] = ['OWNER', 'HR'];
const managementRoles: Role[] = ['MANAGER'];

export function portalForRole(role: Role): Portal {
  if (companyRoles.includes(role)) return '/company';
  if (managementRoles.includes(role)) return '/management';
  return '/employee';
}

export function canAccessPortal(role: Role, portal: Portal): boolean {
  return portalForRole(role) === portal;
}
