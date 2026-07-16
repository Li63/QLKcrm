import type { Actor, Role } from './auth';

export const permissionMatrix = {
  customer: ['OWNER', 'HR', 'MANAGER', 'SALES', 'OPERATIONS'],
  governance: ['OWNER', 'HR', 'MANAGER'],
  audit: ['OWNER', 'HR'],
  attachment: ['OWNER', 'HR', 'MANAGER', 'SALES', 'TECH', 'OPERATIONS'],
  notification: ['OWNER', 'HR', 'MANAGER', 'SALES', 'TECH', 'OPERATIONS'],
} satisfies Record<string, Role[]>;

export type Permission = keyof typeof permissionMatrix;

export function hasPermission(actor: Actor, permission: Permission) {
  return (permissionMatrix[permission] as readonly Role[]).includes(actor.role);
}

export function requirePermission(actor: Actor, permission: Permission) {
  if (!hasPermission(actor, permission)) throw new Error('FORBIDDEN');
}
