import { db } from '@/lib/db';
import { requirePortalUser } from '@/server/portal-user';
import { requirePermission } from '@/lib/permissions';
import { ApprovalActions } from '@/components/governance-workbench';
export const dynamic = 'force-dynamic';
export default async function ApprovalsPage() { const user = await requirePortalUser(); requirePermission(user, 'governance'); const approvals = await db.approval.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }); return <><header className="page-header"><div><p className="eyebrow">治理中心</p><h1>审批中心</h1><p>审批处理全程记录到审计中心。</p></div></header><section className="panel"><table><thead><tr><th>业务对象</th><th>节点</th><th>状态</th><th>意见</th><th>操作</th></tr></thead><tbody>{approvals.map((item) => <tr key={item.id}><td>{item.targetType}<br /><small>{item.targetId}</small></td><td>{item.stage}</td><td>{item.status}</td><td>{item.comment || '—'}</td><td>{item.status === 'PENDING' ? <ApprovalActions id={item.id} /> : '已处理'}</td></tr>)}{!approvals.length && <tr><td colSpan={5}>暂无待审批事项</td></tr>}</tbody></table></section></>; }
