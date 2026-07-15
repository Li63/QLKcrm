export const roles = ['OWNER', 'MANAGER', 'SALES', 'TECH', 'OPERATIONS', 'HR'] as const;

export type Role = (typeof roles)[number];

export type Actor = {
  id: string;
  role: Role;
  departmentId: string | null;
};

export function canAccessEmployee(actor: Actor, employeeId: string): boolean {
  return actor.id === employeeId || ['OWNER', 'HR', 'MANAGER'].includes(actor.role);
}

export function requireRole(actor: Actor, allowedRoles: Role[]): void {
  if (!allowedRoles.includes(actor.role)) throw new Error('FORBIDDEN');
}
