import { db } from '@/lib/db';
import { FinanceWorkbench } from '@/components/finance-workbench';
import { StatusBadge } from '@/components/status-badge';
import { requirePortalUser } from '@/server/portal-user';
export const dynamic = 'force-dynamic';
export default async function ReceiptsPage() {
  await requirePortalUser('/company');
  const [orders, receipts, refunds] = await Promise.all([
    db.order.findMany({ include: { customer: { select: { name: true } } }, orderBy: { createdAt: 'desc' } }),
    db.receipt.findMany({ include: { order: { include: { customer: true } } }, orderBy: { confirmedAt: 'desc' }, take: 20 }),
    db.refund.findMany({ include: { order: { include: { customer: true } } }, orderBy: { refundedAt: 'desc' }, take: 20 })
  ]);
  return <><header className="page-header"><div><p className="eyebrow">资金确认</p><h1>回款与退款</h1><p>仅确认到账后计提；退款立即停止该订单后续提成并自动生成取消或冲正流水。</p></div></header><FinanceWorkbench orders={orders} /><section className="panel"><div className="panel-heading"><h2>最近资金记录</h2></div><table><thead><tr><th>客户 / 订单</th><th>类型</th><th>金额（分）</th><th>状态</th></tr></thead><tbody>{[...receipts.map((item) => ({ ...item, type: '回款', at: item.confirmedAt })), ...refunds.map((item) => ({ ...item, type: '退款', at: item.refundedAt }))].sort((a, b) => b.at.valueOf() - a.at.valueOf()).map((item) => <tr key={item.id}><td>{item.order.customer.name}<br /><small>{item.order.code}</small></td><td>{item.type}</td><td>{item.amountCents}</td><td><StatusBadge status={item.type === '退款' ? 'REFUNDED' : 'ACTIVE'} /></td></tr>)}</tbody></table></section></>;
}
