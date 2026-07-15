import { db } from '@/lib/db';
import { SetupWorkbench } from '@/components/setup-workbench';
import { requirePortalUser } from '@/server/portal-user';

export const dynamic = 'force-dynamic';
export default async function SetupPage() {
  await requirePortalUser('/company');
  const [users, customers] = await Promise.all([
    db.user.findMany({ select: { id: true, name: true, role: true }, orderBy: { name: 'asc' } }),
    db.customer.findMany({ select: { id: true, name: true, contracts: { select: { id: true, code: true } } }, orderBy: { name: 'asc' } })
  ]);
  return <><header className="page-header"><div><p className="eyebrow">基础资料</p><h1>员工、客户与订单</h1><p>先在这里建立员工和业务订单，再完成回款、交接、技术分配及工资核算。</p></div></header><SetupWorkbench users={users} customers={customers} /></>;
}
