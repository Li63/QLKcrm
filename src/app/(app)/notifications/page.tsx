import { db } from '@/lib/db';
import { requirePortalUser } from '@/server/portal-user';
import { NotificationActions } from '@/components/governance-workbench';
export const dynamic = 'force-dynamic';
export default async function NotificationsPage() { const user = await requirePortalUser(); const notifications = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 100 }); return <><header className="page-header"><div><p className="eyebrow">个人工作台</p><h1>通知中心</h1><p>续费、审批和业务待办会发送到这里。</p></div></header><section className="panel"><ul className="simple-list">{notifications.map((item) => <li key={item.id}><b>{item.title}{!item.readAt ? ' · 未读' : ''}</b><span>{item.content}</span><span>{item.createdAt.toLocaleString('zh-CN')} <NotificationActions id={item.id} /></span></li>)}{!notifications.length && <li>暂无通知</li>}</ul></section></>; }
