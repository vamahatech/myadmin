import { expect, test } from './fixtures';

test.describe('command-center Home', () => {
  test('a superadmin sees health, ranked attention and every app', async ({ page, signIn }) => {
    await signIn();
    await page.goto('/');

    await expect(page.getByRole('heading', { name: /^Good (morning|afternoon|evening), Asha$/ })).toBeVisible();
    const health = page.getByRole('region', { name: 'Service health' }).or(page.locator('section[aria-labelledby="health-title"]'));
    await expect(health.getByText('RenewLoop API')).toBeVisible();
    await expect(health.getByText('Down')).toBeVisible();
    await expect(health.getByText(/Failing since/)).toBeVisible();

    const rows = page.locator('a.attention-row');
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText('1 resolved error came back');
    await expect(rows.first()).toHaveAttribute('data-severity', 'critical');
    // Deep links carry the filter the target page starts with.
    await expect(rows.nth(1)).toHaveAttribute('href', '/apps/verdiq/users?filter=inactive');

    for (const name of ['Vamaha', 'EMI Planner', 'Verdiq', 'RenewLoop']) {
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    }
    // A KPI with a previous value shows its change.
    await expect(page.getByRole('link', { name: /Active installs · 7d/ })).toContainText('+7.9%');
  });

  test('an admin with one app sees only that app', async ({ page, signIn }) => {
    await signIn({ superadmin: false, apps: { renewloop: { role: 'VIEWER', modules: [] } } });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'RenewLoop', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Verdiq', exact: true })).toHaveCount(0);
    await expect(page.locator('a.attention-row')).toHaveCount(1);
    await expect(page.getByText('Verdiq API')).toHaveCount(0);
  });

  test('a KPI card opens the filtered list behind it', async ({ page, signIn }) => {
    await signIn();
    await page.goto('/');
    await page.getByRole('link', { name: /In review/ }).click();
    await expect(page).toHaveURL(/\/apps\/vamaha\?status=IN_REVIEW$/);
  });
});
