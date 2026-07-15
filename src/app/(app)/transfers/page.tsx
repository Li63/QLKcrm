import { db } from '@/lib/db';
import { TransferWorkbench } from '@/components/transfer-workbench';
import { requirePortalUser } from '@/server/portal-user';
import { redirect } from 'next/navigation';
export const dynamic = 'force-dynamic';
export default async function TransfersPage() {
  const user = await requirePortalUser();
  if (['SALES', 'OPERATIONS', 'TECH'].includes(user.role)) redirect('/employee');
  const [contracts, users, transfers] = await Promise.all([
    db.contract.findMany({ where: { orders: { some: { businessType: 'OPERATIONS' } } }, include: { customer: { select: { name: true } } } }),
    db.user.findMany({ where: { active: true }, select: { id: true, name: true, role: true } }),
    db.transfer.findMany({ include: { contract: { include: { customer: { select: { name: true } } } } }, orderBy: { createdAt: 'desc' } })
  ]);
  return <><header className="page-header"><div><p className="eyebrow">代运营续费</p><h1>客户交接</h1><p>三项交接证据齐全并审批后，合同周期内原销售与接手销售各 50%。</p></div></header><TransferWorkbench contracts={contracts} users={users} transfers={transfers} /></>;
}
