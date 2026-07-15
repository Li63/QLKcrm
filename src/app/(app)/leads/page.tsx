import { db } from '@/lib/db';
import { LeadCreateForm, InvalidationForm, DecisionForm } from '@/components/lead-workbench';
import { StatusBadge } from '@/components/status-badge';
import { requirePortalUser } from '@/server/portal-user';

export const dynamic = 'force-dynamic';

export default async function LeadsPage() {
  const user = await requirePortalUser();
  const employee = ['SALES', 'OPERATIONS', 'TECH'].includes(user.role);
  const leads = await db.lead.findMany({ where: employee ? { OR: [{ operationsId: user.id }, { salesOwnerId: user.id }] } : undefined, include: { invalidation: true, touches: true, operationsOwner: { select: { name: true } } }, orderBy: { createdAt: 'desc' } });
  const canCreate = ['OWNER', 'MANAGER', 'OPERATIONS'].includes(user.role);
  const canInvalidate = ['OWNER', 'MANAGER', 'SALES'].includes(user.role);
  const canDecide = ['OWNER', 'MANAGER'].includes(user.role);
  return <>
    <header className="page-header"><div><p className="eyebrow">{employee ? '员工端 · 我的客资' : '管理端 · 客资质量闭环'}</p><h1>客资与无效裁决</h1><p>无效标记必须保留原因、联系方式校验和触达证据；裁决会进入审计记录。</p></div></header>
    {canCreate && <section className="panel"><div className="panel-heading"><div><h2>录入客资</h2><p>运营录入后，可由销售提交无效标记。</p></div></div><LeadCreateForm /></section>}
    <section className="panel"><div className="panel-heading"><h2>{employee ? '我的客资列表' : '客资列表'}</h2><small>{leads.length} 条</small></div><table><thead><tr><th>客资</th><th>来源</th><th>无效证据</th><th>状态</th><th>操作</th></tr></thead><tbody>{leads.map((lead) => <tr key={lead.id}><td><b>{lead.companyName || lead.name}</b><br /><small>{lead.name} · {lead.phone}</small></td><td>{lead.source}</td><td>{lead.invalidation ? <small>{lead.invalidation.reason}<br />{lead.invalidation.contactCheckResult} · {lead.touches.length} 条触达</small> : <small>—</small>}</td><td><StatusBadge status={lead.status} /></td><td>{lead.status === 'PENDING' && canInvalidate ? <InvalidationForm leadId={lead.id} /> : lead.status === 'INVALIDATION_PENDING' && canDecide ? <DecisionForm leadId={lead.id} /> : <small>已完成或无权限</small>}</td></tr>)}{leads.length === 0 && <tr><td colSpan={5}><small>没有符合当前权限范围的客资。</small></td></tr>}</tbody></table></section>
  </>;
}
