import Link from 'next/link';
import { getManagementSnapshot } from '@/server/portal-data';
import { requirePortalUser } from '@/server/portal-user';
import { StatusBadge } from '@/components/status-badge';

export const dynamic = 'force-dynamic';
export default async function ManagementPortalPage() {
  await requirePortalUser('/management');
  const data = await getManagementSnapshot();
  return <><header className="portal-header"><div><p className="eyebrow">管理端 · 团队协作</p><h1>团队工作台</h1><p>聚焦客资裁决、交接与技术分配，避免审批遗漏。</p></div><Link className="primary-button" href="/leads">处理待裁决客资</Link></header><section className="metric-grid portal-kpis"><article className="metric-card"><span>待裁决无效客资</span><strong>{data.pendingInvalidations}</strong><small className="warning">包含申诉与证据链</small></article><article className="metric-card"><span>待审批客户交接</span><strong>{data.pendingTransfers}</strong><small>仅代运营续费适用</small></article><article className="metric-card"><span>待确认技术分配</span><strong>{data.pendingAllocations}</strong><small>权重合计必须为 100%</small></article></section><section className="content-grid"><article className="panel"><div className="panel-heading"><div><h2>待办审批</h2><p>审批动作均保留审计记录。</p></div></div><table><thead><tr><th>对象</th><th>阶段</th><th>状态</th></tr></thead><tbody>{data.pendingApprovals.map((item) => <tr key={item.id}><td>{item.targetType}</td><td>{item.stage}</td><td><StatusBadge status={item.status} /></td></tr>)}{data.pendingApprovals.length === 0 && <tr><td colSpan={3}><small>暂无待办审批。</small></td></tr>}</tbody></table></article><article className="panel"><h2>待跟进客资</h2><ul className="simple-list">{data.leads.map((lead) => <li key={lead.id}><b>{lead.companyName || lead.name}</b><span>{lead.source} · {lead.status}</span></li>)}{data.leads.length === 0 && <li><small>暂无待跟进客资。</small></li>}</ul><Link className="text-button" href="/leads">进入客资与裁决</Link></article></section></>;
}
