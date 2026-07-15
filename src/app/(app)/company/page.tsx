import Link from 'next/link';
import { getCompanySnapshot } from '@/server/portal-data';
import { requirePortalUser } from '@/server/portal-user';
import { StatusBadge } from '@/components/status-badge';

function money(cents: number) { return `¥${(cents / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}`; }

export const dynamic = 'force-dynamic';
export default async function CompanyPortalPage() {
  await requirePortalUser('/company');
  const data = await getCompanySnapshot();
  return <>
    <header className="portal-header"><div><p className="eyebrow">公司端 · 实时经营</p><h1>经营与薪酬总览</h1><p>掌握回款、待结算提成、工资审批与退款冲正风险。</p></div><Link className="primary-button" href="/payroll">进入工资核算</Link></header>
    <section className="metric-grid portal-kpis"><article className="metric-card"><span>累计确认回款</span><strong className="num">{money(data.receiptsCents)}</strong><small className="positive">以已确认到账为准</small></article><article className="metric-card"><span>待结算提成</span><strong className="num">{money(data.pendingCommissionCents)}</strong><small>{data.pendingCommissionCount} 笔流水待进入工资单</small></article><article className="metric-card"><span>待处理工资批次</span><strong className="num">{data.pendingPayrollRuns}</strong><small className="warning">需按审批链推进</small></article><article className="metric-card"><span>退款与冲正</span><strong className="num">{data.refundCount}</strong><small className="negative">退款会停止后续提成</small></article></section>
    <section className="content-grid"><article className="panel"><div className="panel-heading"><div><h2>待审批事项</h2><p>优先处理会影响当月发薪的数据。</p></div><Link className="text-button" href="/payroll">查看工资批次</Link></div><table><thead><tr><th>审批类型</th><th>阶段</th><th>状态</th></tr></thead><tbody>{data.approvals.map((item) => <tr key={item.id}><td>{item.targetType}</td><td>{item.stage}</td><td><StatusBadge status={item.status} /></td></tr>)}{data.approvals.length === 0 && <tr><td colSpan={3}><small>当前没有待审批事项。</small></td></tr>}</tbody></table></article><article className="panel action-panel"><h2>常用入口</h2><p>规则先模拟再审批；回款确认后才生成提成流水。</p><div className="action-links"><Link href="/rules">薪酬规则中心</Link><Link href="/receipts">确认回款与退款</Link><Link href="/setup">维护基础资料</Link></div></article></section>
  </>;
}
