import { expect, test } from './fixtures';

test.describe('notifications', () => {
  test('the bell shows unread alerts; opening one marks it read and goes to its page', async ({ page, signIn, api }) => {
    await signIn();
    await page.goto('/');

    const bell = page.getByRole('button', { name: 'Notifications, 2 unread' });
    await expect(bell).toBeVisible();
    await bell.click();

    const panel = page.getByRole('region', { name: 'Notifications' });
    await expect(panel.getByText('RenewLoop API is down (HTTP 503)')).toBeVisible();
    await panel.getByText('1 resolved error came back').click();

    await expect(page).toHaveURL(/\/apps\/renewloop\/errors\?status=new$/);
    const read = api.calls.find((c) => c.method === 'POST' && c.path === '/notifications/read');
    expect(read?.body).toEqual({ ids: ['22222222-2222-4222-8222-222222222222'] });
  });

  test('mark all read clears the badge', async ({ page, signIn }) => {
    await signIn();
    await page.goto('/');
    await page.getByRole('button', { name: /Notifications, 2 unread/ }).click();
    await page.getByRole('button', { name: 'Mark all read' }).click();
    await expect(page.getByRole('button', { name: 'Notifications', exact: true })).toBeVisible();
  });

  test('an alert link opened while signed out comes back after sign-in', async ({ page, api }) => {
    await page.goto('/go?app=verdiq&module=users&filter=inactive');
    await expect(page).toHaveURL(/\/login\?returnUrl=/);

    await page.getByLabel(/email/i).fill('asha@vamaha.tech');
    await page.getByLabel(/^password/i).fill('correct horse battery');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/apps\/verdiq\/users\?filter=inactive$/);
    expect(api.calls.some((c) => c.path === '/auth/login')).toBe(true);
  });

  test('settings: email minimum and a test send', async ({ page, signIn, api }) => {
    await signIn();
    await page.goto('/settings#notifications');

    const card = page.locator('#notifications');
    await expect(card.getByRole('heading', { name: 'Notifications' })).toBeVisible();
    // No VAPID key on this server → push explains itself instead of offering a button.
    await expect(card.getByText(/Push isn't set up on the server yet/)).toBeVisible();

    await card.getByLabel('Email alerts for').selectOption('warning');
    await expect.poll(() => api.calls.find((c) => c.method === 'PUT')?.body).toEqual({
      email: true,
      emailMinSeverity: 'warning',
      push: true,
      pushMinSeverity: 'warning',
    });

    await card.getByRole('button', { name: 'Send test' }).click();
    await expect(page.getByText('Test sent to the bell, email.')).toBeVisible();
  });
});
