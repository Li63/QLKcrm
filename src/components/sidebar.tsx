import Link from 'next/link';

const items = [
  ['▦', '薪酬总览', '/'], ['◉', '基础资料', '/setup'], ['◌', '客资与裁决', '/leads'],
  ['◈', '薪酬规则中心', '/rules'], ['￥', '回款与退款', '/receipts'], ['⇄', '客户交接', '/transfers'],
  ['⚙', '技术分配', '/allocations'], ['▣', '工资核算', '/payroll']
];

export function Sidebar() {
  return <aside className="sidebar"><div className="brand"><span className="brand-dot" />GEO 销售 CRM</div><p className="brand-sub">薪酬核算与业务协同</p><nav aria-label="主导航">{items.map(([icon, label, href]) => <Link key={href} className="nav-link" href={href}><span aria-hidden="true">{icon}</span><span>{label}</span></Link>)}</nav><div className="sidebar-user"><strong>公司端 · 超级管理员</strong><span>薪酬规则与终审权限</span></div></aside>;
}
