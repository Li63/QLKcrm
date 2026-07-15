import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PortalShell } from './portal-shell';

describe('PortalShell', () => {
  it('shows company navigation for company users', () => {
    const page = renderToStaticMarkup(<PortalShell role="OWNER" name="老板"><main>内容</main></PortalShell>);
    expect(page).toContain('经营大盘');
    expect(page).toContain('薪酬规则');
  });

  it('shows personal navigation for employees', () => {
    const page = renderToStaticMarkup(<PortalShell role="SALES" name="小林"><main>内容</main></PortalShell>);
    expect(page).toContain('我的工作');
    expect(page).toContain('我的工资单');
    expect(page).not.toContain('经营大盘');
  });
});
