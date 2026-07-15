import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'GEO销售CRM', description: '薪酬驱动 CRM' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
