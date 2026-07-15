import { db } from '@/lib/db';
import { PayrollWorkbench } from '@/components/payroll-workbench';
import { requirePortalUser } from '@/server/portal-user';
import { StatusBadge } from '@/components/status-badge';

export const dynamic = 'force-dynamic';

export default async function PayrollPage() {
  const user = await requirePortalUser();
  const employee = ['SALES', 'OPERATIONS', 'TECH'].includes(user.role);
  if (employee) {
    const slips = await db.payslip.findMany({ where: { userId: user.id }, include: { payrollRun: true }, orderBy: { payrollRun: { createdAt: 'desc' } } });
    return <><header className="page-header"><div><p className="eyebrow">员工端 · 个人薪资</p><h1>我的工资单</h1><p>仅展示本人参与的工资核算和对应金额。</p></div></header><section className="panel"><table><thead><tr><th>核算月份</th><th>固定薪资</th><th>提成</th><th>调整</th><th>应发</th><th>状态</th></tr></thead><tbody>{slips.map((slip) => <tr key={slip.id}><td>{slip.payrollRun.month}</td><td className="num">¥{(slip.fixedCents / 100).toFixed(2)}</td><td className="num">¥{(slip.commissionCents / 100).toFixed(2)}</td><td className="num">¥{(slip.adjustmentCents / 100).toFixed(2)}</td><td className="num"><b>¥{(slip.totalCents / 100).toFixed(2)}</b></td><td><StatusBadge status={slip.payrollRun.status} /></td></tr>)}{slips.length === 0 && <tr><td colSpan={6}><small>暂无个人工资单。</small></td></tr>}</tbody></table></section></>;
  }
  const runs = await db.payrollRun.findMany({ include: { payslips: { include: { user: { select: { name: true } } } } }, orderBy: { month: 'desc' } });
  return <><header className="page-header"><div><p className="eyebrow">公司端 · 月度结算</p><h1>工资核算</h1><p>汇总待结算提成流水，按主管、人事/财务、老板终审顺序锁定。</p></div></header><PayrollWorkbench runs={runs} /></>;
}
