import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockBackend } from './fixtures';

test.describe('social feed', () => {
  test('renders the feed from the API with one article per post', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1, name: 'S3T Social' })).toBeVisible();
    const feed = page.getByRole('region', { name: 'Bảng tin' });
    await expect(feed.getByRole('article')).toHaveCount(2);
    await expect(feed.getByRole('article').first()).toContainText('tanvuu');
    await expect(page.getByRole('img', { name: 'Bằng chứng vòng 1' })).toBeVisible();
  });

  test('like is a real toggle button (aria-pressed, keyboard)', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/');

    const like = page.getByRole('button', { name: 'Thích bài của himass' });
    await expect(like).toHaveAttribute('aria-pressed', 'false');
    await like.focus();
    await page.keyboard.press('Enter');
    const unlike = page.getByRole('button', { name: 'Bỏ thích bài của himass' });
    await expect(unlike).toHaveAttribute('aria-pressed', 'true');
  });

  test('shows an alert instead of crashing when the API fails', async ({ page }) => {
    await mockBackend(page);
    await page.route('**/api/v2/posts', (route) => route.fulfill({ status: 500, body: '{}' }));
    await page.goto('/');

    await expect(page.getByRole('alert')).toContainText('HTTP 500');
  });

  test('ignores a response that does not match the Post schema', async ({ page }) => {
    await mockBackend(page, [{ _id: 'x', username: 'no-url' }]);
    await page.goto('/');

    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(0);
  });
});

test.describe('login dialog', () => {
  test('opens as a native modal with labelled fields and closes on Escape', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/');

    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Email')).toBeVisible();
    await expect(dialog.getByLabel('Mật khẩu')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

test.describe('accessibility (WCAG 2.2 AA)', () => {
  test('home page has no serious or critical axe violations', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/');
    await expect(page.getByRole('article')).toHaveCount(2);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const blocking = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
});
