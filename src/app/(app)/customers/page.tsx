import { db } from '@/lib/db';
import { requirePortalUser } from '@/server/portal-user';
import { CustomerWorkbench } from '@/components/customer-workbench';
import { requirePermission } from '@/lib/permissions';
export const dynamic = 'force-dynamic';
export default async function CustomersPage() { const user = await requirePortalUser(); requirePermission(user, 'customer'); const customers = await db.customer.findMany({ where: user.role === 'SALES' ? { currentOwnerId: user.id } : undefined, include: { contacts: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }] }, followUps: { orderBy: { happenedAt: 'desc' }, take: 5 } }, orderBy: { updatedAt: 'desc' } }); return <><header className="page-header"><div><p className="eyebrow">客户 360°</p><h1>联系人、跟进与续费</h1><p>统一管理客户联系人、下一次跟进、资料附件和临期续费。</p></div></header><CustomerWorkbench customers={customers} canSyncRenewals={['OWNER', 'HR', 'MANAGER'].includes(user.role)} /></>; }
