import { test, expect } from '@playwright/test';

// A real finger, through the browser's own touch handling, so scrolling and swiping behave as on a phone
async function createFinger(page) {
  const session = await page.context().newCDPSession(page);
  const send = (type, points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  return {
    down: (...points) => send('touchStart', points),
    up: () => send('touchEnd', []),
    async slide([x1, y1], [x2, y2]) {
      for (let step = 1; step <= 10; step++) {
        await send('touchMove', [[x1 + (x2 - x1) * step / 10, y1 + (y2 - y1) * step / 10]]);
        await page.waitForTimeout(16);
      }
    }
  };
}

const getStart = (page, title) => page.evaluate(wanted => window.calendarApp.eventsService.getAll().find(event => event.title === wanted).start, title);
const getScrollTop = page => page.locator('.swipe-pane.is-current .calendar-body').evaluate(body => body.scrollTop);
const getFirstDay = page => page.locator('.swipe-pane.is-current .week-day-number, .week-day-number').first().textContent();

test.describe('Touch drag and drop', () => {
  let finger;
  let center;
  let startBefore;

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.__CALENDAR_TEST_NOW__ = '2025-01-15T09:00:00';
    });
    await page.goto('/');
    await page.getByTestId('mobile-menu-button').click();
    await page.getByTestId('sidebar-view-week').click();
    await expect(page.locator('.v-navigation-drawer__scrim')).toHaveCount(0);

    const event = page.locator('.swipe-pane.is-current .week-event').filter({ hasText: 'Team Meeting' });
    await expect(event).toBeVisible();
    // The grid scrolls to the current time and the swipe and pinch gestures load shortly after opening
    await page.waitForTimeout(1200);
    const box = await event.boundingBox();
    center = [box.x + box.width / 2, box.y + box.height / 2];
    startBefore = await getStart(page, 'Team Meeting');
    finger = await createFinger(page);
  });

  test('holding for a second and moving drops the event on the new time', async ({ page }) => {
    const [x, y] = center;
    const scrollBefore = await getScrollTop(page);
    const firstDay = await getFirstDay(page);

    await finger.down(center);
    await page.waitForTimeout(1150);
    await finger.slide(center, [x, y + 135]); // 3 hours down, at 45px an hour
    await finger.up();

    await expect.poll(() => getStart(page, 'Team Meeting')).not.toBe(startBefore);
    expect(await getStart(page, 'Team Meeting')).toMatch(/^2025-01-15T1[34]:00/);
    expect(await getScrollTop(page)).toBe(scrollBefore);
    expect(await getFirstDay(page)).toBe(firstDay);
    await expect(page.getByTestId('event-detail-modal-mobile')).not.toBeVisible();
  });

  test('dragging sideways moves the event to another day without swiping', async ({ page }) => {
    const [, y] = center;
    const firstDay = await getFirstDay(page);
    const friday = await page.locator('.swipe-pane.is-current .week-day-column').nth(4).boundingBox();

    await finger.down(center);
    await page.waitForTimeout(1150);
    await finger.slide(center, [friday.x + friday.width / 2, y]);
    await finger.up();

    await expect.poll(() => getStart(page, 'Team Meeting')).toMatch(/^2025-01-17T/);
    await page.waitForTimeout(400);
    expect(await getFirstDay(page)).toBe(firstDay);
  });

  test('holding near the bottom edge scrolls the grid', async ({ page }) => {
    const scrollBefore = await getScrollTop(page);
    const grid = await page.locator('.swipe-pane.is-current .calendar-body').boundingBox();

    await finger.down(center);
    await page.waitForTimeout(1150);
    await finger.slide(center, [center[0], grid.y + grid.height - 10]);
    await expect.poll(() => getScrollTop(page)).toBeGreaterThan(scrollBefore + 50);
    await finger.up();
  });

  test('moving straight away scrolls and leaves the event alone', async ({ page }) => {
    const [x, y] = center;
    const scrollBefore = await getScrollTop(page);

    await finger.down(center);
    await finger.slide(center, [x, y - 150]);
    await page.waitForTimeout(1150);
    await finger.up();

    await expect.poll(() => getScrollTop(page)).toBeGreaterThan(scrollBefore + 50);
    expect(await getStart(page, 'Team Meeting')).toBe(startBefore);
  });

  test('moving sideways straight away swipes and leaves the event alone', async ({ page }) => {
    const [x, y] = center;
    const firstDay = await getFirstDay(page);

    await finger.down(center);
    await finger.slide(center, [x - 150, y]);
    await finger.up();

    await expect.poll(() => getFirstDay(page)).not.toBe(firstDay);
    expect(await getStart(page, 'Team Meeting')).toBe(startBefore);
  });

  test('letting go before a second does not move the event', async ({ page }) => {
    await finger.down(center);
    await page.waitForTimeout(600);
    await expect(page.locator('.week-event.is-dragging')).toHaveCount(0);
    await finger.up();

    expect(await getStart(page, 'Team Meeting')).toBe(startBefore);
  });

  test('holding and letting go without moving changes nothing', async ({ page }) => {
    await finger.down(center);
    await page.waitForTimeout(1150);
    await expect(page.locator('.swipe-pane.is-current .week-event.is-dragging')).toHaveCount(1);
    await finger.up();

    await expect(page.locator('.week-event.is-dragging')).toHaveCount(0);
    expect(await getStart(page, 'Team Meeting')).toBe(startBefore);
    await expect(page.getByTestId('event-detail-modal-mobile')).not.toBeVisible();
  });

  test('a second finger cancels the drag', async ({ page }) => {
    const [x, y] = center;

    await finger.down(center);
    await page.waitForTimeout(1150);
    await finger.slide(center, [x, y + 90]);
    await finger.down([x, y + 90], [x + 60, y + 150]);
    await expect(page.locator('.week-event.is-dragging')).toHaveCount(0);
    await finger.up();

    expect(await getStart(page, 'Team Meeting')).toBe(startBefore);
  });

  test('a tap still opens the event details', async ({ page }) => {
    await page.touchscreen.tap(...center);

    await expect(page.getByTestId('event-detail-modal-mobile')).toBeVisible();
  });
});
