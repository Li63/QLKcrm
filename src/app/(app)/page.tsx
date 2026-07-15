import { requirePortalUser } from '@/server/portal-user';
import { redirect } from 'next/navigation';

export default async function HomePage() {
  const user = await requirePortalUser();
  redirect(user.defaultPortal);
}
