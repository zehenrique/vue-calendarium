import { test, expect } from '@playwright/test';

async function swipeLeft(page) {
  const session = await page.context().newCDPSession(page);
  const send = (type, x) => session.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: 400 }] });
  await send('touchStart', 320);
  for (let x = 290; x >= 60; x -= 30) {
    await send('touchMove', x);
    await page.waitForTimeout(16);
  }
  await send('touchEnd');
}

test.describe('Year and agenda views (Mobile)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.__CALENDAR_TEST_NOW__ = '2025-01-15T09:00:00';
    });
    await page.goto('/');
  });

  for (const [view, title, nextTitle] of [['year', '2025', '2026'], ['agenda', 'January 2025', 'February 2025']]) {
    test(`${view} view fits the screen and swipes to the next period`, async ({ page }) => {
      await page.getByTestId('mobile-menu-button').click();
      await page.getByTestId(`sidebar-view-${view}`).click();
      await expect(page.locator('.v-navigation-drawer__scrim')).toHaveCount(0);

      const body = page.locator(`.swipe-pane.is-current .${view}-view`);
      await expect(body).toBeVisible();
      expect(await body.evaluate(element => element.scrollWidth - element.clientWidth)).toBe(0);
      await expect(page.locator('.calendar-title')).toHaveText(title);

      // The swipe gestures load shortly after opening
      await page.waitForTimeout(1200);
      await swipeLeft(page);
      await expect(page.locator('.calendar-title')).toHaveText(nextTitle);
    });
  }
});
