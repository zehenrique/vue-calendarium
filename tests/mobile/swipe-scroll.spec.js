import { test, expect } from '@playwright/test';

const body = page => page.locator('.swipe-pane.is-current .calendar-body');
const getScrollTop = page => body(page).evaluate(element => element.scrollTop);
const getDate = page => page.evaluate(() => window.calendarApp.currentDate.value.toString());
const setScrollTop = (page, value) => body(page).evaluate((element, top) => { element.scrollTop = top; }, value);

// A real finger, so the swipe is not also taken as a click on a time slot
async function swipe(page, direction) {
  const session = await page.context().newCDPSession(page);
  const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  const box = await body(page).boundingBox();
  const y = box.y + box.height / 2;
  const [from, to] = direction === 'next' ? [0.8, 0.2] : [0.2, 0.8];
  const before = await getDate(page);

  await send('touchStart', [{ x: box.x + box.width * from, y }]);
  for (let step = 1; step <= 10; step++) {
    await send('touchMove', [{ x: box.x + box.width * (from + (to - from) * step / 10), y }]);
    await page.waitForTimeout(16);
  }
  await send('touchEnd', []);

  await expect.poll(() => getDate(page)).not.toBe(before);
  // Time for any scrolling the new page does by itself
  await page.waitForTimeout(600);
}

for (const view of ['week', 'day']) {
  test.describe(`Scroll position when swiping (${view} view)`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => {
        window.__CALENDAR_TEST_NOW__ = '2025-01-15T09:00:00';
      });
      await page.goto('/');
      await page.getByTestId('mobile-menu-button').click();
      await page.getByTestId(`sidebar-view-${view}`).click();
      await expect(page.locator('.v-navigation-drawer__scrim')).toHaveCount(0);
      // The grid scrolls to the current time and the swipe gesture loads shortly after opening
      await page.waitForTimeout(1200);
    });

    test('is kept when swiping away from today and back', async ({ page }) => {
      const atCurrentTime = await getScrollTop(page);

      await swipe(page, 'next');
      await setScrollTop(page, 20);
      await page.waitForTimeout(100);
      await swipe(page, 'previous');

      expect(atCurrentTime).toBeGreaterThan(100);
      expect(await getScrollTop(page)).toBe(20);
    });

    test('goes to the current time again with the Today button', async ({ page }) => {
      const atCurrentTime = await getScrollTop(page);

      await swipe(page, 'next');
      await setScrollTop(page, 20);
      await page.waitForTimeout(100);
      await page.getByRole('button', { name: 'Today' }).click();

      await expect.poll(() => getScrollTop(page)).toBe(atCurrentTime);
    });
  });
}
