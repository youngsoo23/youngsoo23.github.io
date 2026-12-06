import { expect, test } from '@playwright/test';

// playwright.config.ts에서 POSTS_PER_PAGE=2, 고정용 글 3개 → 2페이지로 나뉜다.
test('post list is split into pages', async ({ page }) => {
  await page.goto('/posts/');
  await expect(page.locator('article')).toHaveCount(2);

  const pagination = page.getByRole('navigation', { name: '페이지 이동' });
  await expect(pagination.getByRole('link', { name: '1페이지' })).toHaveAttribute('aria-current', 'page');
  await expect(pagination.getByText('이전')).toHaveAttribute('aria-disabled', 'true');

  await pagination.getByRole('link', { name: '다음' }).click();
  await expect(page).toHaveURL(/\/posts\/page\/2\/$/);
  await expect(page.locator('article')).toHaveCount(1);
  await expect(
    page.getByRole('navigation', { name: '페이지 이동' }).getByRole('link', { name: '2페이지' }),
  ).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText('다음')).toHaveAttribute('aria-disabled', 'true');
});
