import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Role } from '@/lib/auth';
import { ThemeToggle } from './theme-toggle';

type NavItem = { href: string; label: string };
const company: NavItem[] = [{ href: '/company', label: '经营大盘' }, { href: '/rules', label: '薪酬规则' }, { href: '/payroll', label: '工资核算' }, { href: '/receipts', label: '回款与退款' }, { href: '/setup', label: '基础资料' }];
const management: NavItem[] = [{ href: '/management', label: '团队工作台' }, { href: '/leads', label: '客资与裁决' }, { href: '/transfers', label: '客户交接' }, { href: '/allocations', label: '技术分配' }];
const employee: NavItem[] = [{ href: '/employee', label: '我的工作' }, { href: '/leads', label: '我的客资' }, { href: '/allocations', label: '我的技术分配' }, { href: '/payroll', label: '我的工资单' }];

function navForRole(role: Role): NavItem[] { return role === 'OWNER' || role === 'HR' ? company : role === 'MANAGER' ? management : employee; }
function portalLabel(role: Role) { return role === 'OWNER' || role === 'HR' ? '公司端' : role === 'MANAGER' ? '管理端' : '员工端'; }

export function PortalShell({ role, name, children }: { role: Role; name: string; children: ReactNode }) {
  const items = navForRole(role);
  return <div className="portal-shell"><aside className="sidebar"><Link className="brand" href={items[0].href}><span className="brand-dot" />GEO 销售 CRM</Link><p className="brand-sub">薪酬核算与业务协同</p><p className="nav-group">{portalLabel(role)}</p><nav aria-label="主导航">{items.map((item) => <Link key={item.href} className="nav-link" href={item.href}>{item.label}</Link>)}</nav><div className="sidebar-user"><strong>{name}</strong><span>{portalLabel(role)} · {role}</span></div></aside><main className="portal-main"><header className="topbar"><div><b>{portalLabel(role)}</b><small>GEO CRM</small></div><div className="topbar-actions"><ThemeToggle /><span className="user-avatar" aria-label={name}>{name.slice(0, 1)}</span></div></header><div className="main-content">{children}</div></main></div>;
}
