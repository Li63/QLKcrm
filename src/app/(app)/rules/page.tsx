import { db } from '@/lib/db';
import { auth } from '@/auth';
import { RuleWorkbench } from '@/components/rule-workbench';
import { requirePortalUser } from '@/server/portal-user';
export const dynamic = 'force-dynamic';
export default async function RulesPage() {
  await requirePortalUser('/company');
  const [rules, session, users] = await Promise.all([db.commissionRuleVersion.findMany({ orderBy: [{ name: 'asc' }, { version: 'desc' }] }), auth(), db.user.findMany({ where: { active: true }, select: { id: true, name: true, role: true }, orderBy: { name: 'asc' } })]);
  const user = await db.user.findUnique({ where: { email: session?.user?.email ?? '' } });
  if (!user) return null;
  return <><header className="page-header"><div><p className="eyebrow">受控配置</p><h1>薪酬规则中心</h1><p>规则按版本管理：草稿 → 模拟 → 审批 → 生效；已生效版本不可直接编辑。</p></div></header><RuleWorkbench rules={rules} users={users} defaultUserId={user.id} /></>;
}
