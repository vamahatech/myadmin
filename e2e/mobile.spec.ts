import { expect, horizontalOverflow, test } from './fixtures';

test.describe('phone width', () => {
  test('Home fits without sideways scrolling and the bell stays reachable', async ({ page, signIn }) => {
    await signIn();
    await page.goto('/');
    await expect(page.locator('a.attention-row').first()).toBeVisible();
    expect(await horizontalOverflow(page)).toBe(0);

    await page.getByRole('button', { name: /Notifications/ }).click();
    const panel = page.getByRole('region', { name: 'Notifications' });
    await expect(panel).toBeVisible();
    const box = await panel.boundingBox();
    const width = page.viewportSize()!.width;
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
  });
});
