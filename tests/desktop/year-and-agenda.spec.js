import { test, expect } from '@playwright/test';

async function chooseView(page, name) {
  await page.getByTestId('view-toggle').click();
  await page.getByRole('option', { name, exact: true }).click();
}

test.describe('Year and agenda views (Desktop)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.__CALENDAR_TEST_NOW__ = '2025-01-15T09:00:00';
    });
    await page.goto('/');
  });

  test('year view shows twelve months, marks days with events and opens a day', async ({ page }) => {
    await chooseView(page, 'Year');

    const year = page.locator('.year-view');
    await expect(year.getByTestId('mini-month')).toHaveCount(12);
    await expect(page.locator('.calendar-title')).toHaveText('2025');
    await expect(year.locator('[data-date="2025-01-15"]:visible')).toHaveClass(/has-events/);
    await expect(year.locator('[data-date="2025-07-15"]:visible')).not.toHaveClass(/has-events/);

    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.locator('.calendar-title')).toHaveText('2026');
    await page.getByRole('button', { name: 'Previous', exact: true }).click();

    await year.locator('[data-date="2025-03-10"]:visible').click();
    await expect(page.locator('.day-view')).toBeVisible();
    await expect(page.locator('.calendar-title')).toContainText('March 10, 2025');
  });

  test('arrow keys stay inside their month in the year view', async ({ page }) => {
    await chooseView(page, 'Year');
    const lastOfJanuary = page.locator('.year-view [data-date="2025-01-31"]:visible');
    await page.locator('.year-view [data-date="2025-01-15"]:visible').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(lastOfJanuary).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(lastOfJanuary).toBeFocused();
  });

  test('agenda view lists the month by day and opens an event', async ({ page }) => {
    await chooseView(page, 'Agenda');

    const agenda = page.locator('.agenda-view');
    await expect(page.locator('.calendar-title')).toHaveText('January 2025');
    await expect(agenda.getByRole('button', { name: 'Wednesday, January 15' })).toBeVisible();
    const meeting = agenda.getByRole('button', { name: /Team Meeting/ });
    await expect(meeting).toContainText('10:00 – 11:00');

    await meeting.click();
    await expect(page.getByTestId('event-detail-modal')).toBeVisible();
  });

  test('agenda view says when a month has no events', async ({ page }) => {
    await chooseView(page, 'Agenda');
    for (let month = 0; month < 6; month++) {
      await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
    await expect(page.locator('.agenda-view')).toContainText('No events this month');
  });
});
