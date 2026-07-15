import { db } from '@/lib/db';
import { AllocationWorkbench } from '@/components/allocation-workbench';
import { requirePortalUser } from '@/server/portal-user';
import { StatusBadge } from '@/components/status-badge';

export const dynamic = 'force-dynamic';
export default async function AllocationsPage() {
  const user = await requirePortalUser();
  const employee = ['SALES', 'OPERATIONS', 'TECH'].includes(user.role);
  if (employee) {
    const memberships = await db.technicalAllocationMember.findMany({ where: { userId: user.id }, include: { allocation: { include: { order: { include: { customer: true } } } } }, orderBy: { allocation: { createdAt: 'desc' } } });
    return <><header className="page-header"><div><p className="eyebrow">员工端 · 个人分配</p><h1>我的技术分配</h1><p>仅展示您被分配到的软件项目；确认后才可参与后续回款提成。</p></div></header><section className="panel"><table><thead><tr><th>客户订单</th><th>角色</th><th>权重</th><th>状态</th></tr></thead><tbody>{memberships.map((item) => <tr key={item.id}><td>{item.allocation.order.customer.name} · {item.allocation.order.code}</td><td>{item.roleLabel}</td><td className="num">{item.weightBps / 100}%</td><td><StatusBadge status={item.confirmedAt ? 'APPROVED' : 'PENDING'} /></td></tr>)}{memberships.length === 0 && <tr><td colSpan={4}><small>暂无分配到您的技术项目。</small></td></tr>}</tbody></table></section></>;
  }
  const [orders, users, allocations] = await Promise.all([
    db.order.findMany({ where: { businessType: 'SOFTWARE' }, include: { customer: { select: { name: true } } } }),
    db.user.findMany({ where: { active: true }, select: { id: true, name: true, role: true } }),
    db.technicalAllocation.findMany({ include: { order: { include: { customer: { select: { name: true } } } }, members: true }, orderBy: { createdAt: 'desc' } })
  ]);
  return <><header className="page-header"><div><p className="eyebrow">管理端 · 软件项目</p><h1>技术提成分配</h1><p>主管提报、成员确认、人事/财务审批后，按角色权重分配每笔软件回款的 3%。</p></div></header><AllocationWorkbench orders={orders} users={users} allocations={allocations} /></>;
}
