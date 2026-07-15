import Link from 'next/link';
import { getEmployeeSnapshot } from '@/server/portal-data';
import { requirePortalUser } from '@/server/portal-user';
import { StatusBadge } from '@/components/status-badge';

function money(cents: number) { return `¥${(cents / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}`; }

export const dynamic = 'force-dynamic';
export default async function EmployeePortalPage() {
  const user = await requirePortalUser('/employee');
  const data = await getEmployeeSnapshot(user.id);
  const latestPayslip = data.payslips[0]; const estimated = data.ledgers.filter((item) => item.status === 'PENDING').reduce((sum, item) => sum + item.amountCents, 0);
  return <><header className="portal-header"><div><p className="eyebrow">员工端 · 我的工作</p><h1>你好，{user.name}</h1><p>查看个人薪资、提成来源和需要你处理的业务事项。</p></div><Link className="primary-button" href="/payroll">查看我的工资单</Link></header><section className="metric-grid portal-kpis"><article className="metric-card"><span>待结算提成</span><strong className="num">{money(estimated)}</strong><small>将在后续工资批次汇总</small></article><article className="metric-card"><span>最近工资单</span><strong className="num">{latestPayslip ? money(latestPayslip.totalCents) : '—'}</strong><small>{latestPayslip ? latestPayslip.payrollRun.month : '暂无已生成工资单'}</small></article><article className="metric-card"><span>我的待确认分配</span><strong>{data.allocations.length}</strong><small className="warning">请尽快确认自己的角色权重</small></article></section><section className="content-grid"><article className="panel"><div className="panel-heading"><div><h2>我的提成明细</h2><p>含退款冲正与待结算项目。</p></div></div><table><thead><tr><th>来源</th><th>金额</th><th>状态</th></tr></thead><tbody>{data.ledgers.map((item) => <tr key={item.id}><td>{item.order?.customer.name ?? (item.refund ? '退款冲正' : '业务提成')}</td><td className="num">{money(item.amountCents)}</td><td><StatusBadge status={item.status} /></td></tr>)}{data.ledgers.length === 0 && <tr><td colSpan={3}><small>暂无提成流水。</small></td></tr>}</tbody></table></article><article className="panel"><h2>我的待办</h2><ul className="simple-list">{data.allocations.map((member) => <li key={member.id}><b>{member.allocation.order.customer.name}</b><span>技术分配 · {member.weightBps / 100}%</span></li>)}{data.leads.map((lead) => <li key={lead.id}><b>{lead.companyName || lead.name}</b><span>我的客资 · {lead.status}</span></li>)}{data.allocations.length === 0 && data.leads.length === 0 && <li><small>当前没有待办事项。</small></li>}</ul><Link className="text-button" href="/leads">进入我的业务</Link></article></section></>;
}
