import { auth } from '@/auth';
import { db } from '@/lib/db';
import { roles, type Role } from '@/lib/auth';
import { portalForRole, type Portal } from '@/lib/portal';
import { redirect } from 'next/navigation';

export async function requirePortalUser(portal?: Portal) {
  const session = await auth();
  if (!session?.user?.email) redirect('/login');
  const user = await db.user.findUnique({ where: { email: session.user.email } });
  if (!user || !user.active || !roles.includes(user.role as Role)) redirect('/login');
  const role = user.role as Role;
  const defaultPortal = portalForRole(role);
  if (portal && portal !== defaultPortal) redirect(defaultPortal);
  return { ...user, role, defaultPortal };
}
