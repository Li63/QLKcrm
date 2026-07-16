import { expect, test } from '@playwright/test';

test('unauthenticated visitors are redirected and an owner can enter the CRM', async ({ page }) => {
  await page.goto('/customers');
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel('邮箱').fill('admin@geo-crm.local');
  await page.getByLabel('密码').fill('Admin123!local');
  await page.getByRole('button', { name: '登录' }).click();
  await expect(page).toHaveURL(/\/company/);
  await expect(page.getByText('经营大盘')).toBeVisible();
});
