import { PortalShell } from '@/components/portal-shell';
import { requirePortalUser } from '@/server/portal-user';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await requirePortalUser();
  return <PortalShell role={user.role} name={user.name}>{children}</PortalShell>;
}
