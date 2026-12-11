import { describe, it, expect } from 'vitest';
import { Temporal } from '@js-temporal/polyfill';
import { snapDropTime } from '../../src/composables/useDragAndDrop.js';
import { formatCurrentTitle, getEventDays } from '../../src/composables/useCalendarEventHelpers.js';
import { createCalendar } from '../../src/core/createCalendar.js';
import { createViewAgenda, createViewYear } from '../../src/core/views.js';

describe('drop times', () => {
  it('rounds to the nearest step', () => {
    expect(snapDropTime(10 * 60 + 7, 15)).toEqual({ hour: 10, minute: 0 });
    expect(snapDropTime(10 * 60 + 8, 15)).toEqual({ hour: 10, minute: 15 });
    expect(snapDropTime(10 * 60 + 44, 30)).toEqual({ hour: 10, minute: 30 });
    expect(snapDropTime(10 * 60 + 44, 60)).toEqual({ hour: 11, minute: 0 });
  });

  it('stays within the day', () => {
    expect(snapDropTime(-40, 15)).toEqual({ hour: 0, minute: 0 });
    expect(snapDropTime(24 * 60 + 40, 15)).toEqual({ hour: 23, minute: 45 });
    expect(snapDropTime(24 * 60, 60)).toEqual({ hour: 23, minute: 0 });
  });

  it('uses 15 minutes unless told otherwise', () => {
    const create = dragStepMinutes => createCalendar({ views: [createViewYear()], dragStepMinutes }).dragStepMinutes;
    expect(create(undefined)).toBe(15);
    expect(create(30)).toBe(30);
    expect(create(0)).toBe(15);
    expect(create('30')).toBe(15);
  });
});

describe('year and agenda views', () => {
  it('previous and next move by a year or a month', () => {
    const calendarApp = createCalendar({ views: [createViewYear(), createViewAgenda()], defaultView: 'year', selectedDate: Temporal.PlainDate.from('2026-01-31') });
    calendarApp.goToNext();
    expect(calendarApp.currentDate.value.toString()).toBe('2027-01-31');

    calendarApp.setView('agenda');
    calendarApp.goToNext();
    expect(calendarApp.currentDate.value.toString()).toBe('2027-02-28');
    calendarApp.goToPrevious();
    expect(calendarApp.currentDate.value.toString()).toBe('2027-01-28');
  });

  it('titles the year view with the year', () => {
    const date = Temporal.PlainDate.from('2026-01-21');
    expect(formatCurrentTitle('year', date, 'en-US')).toBe('2026');
    expect(formatCurrentTitle('year', date, 'zh-CN')).toBe('2026年');
    expect(formatCurrentTitle('agenda', date, 'en-US')).toBe('January 2026');
  });

  it('marks every day an event covers, within the range only', () => {
    const events = [
      { start: '2025-12-30T10:00:00', end: '2026-01-02T11:00:00' },
      { start: '2026-02-28T10:00:00' },
      { start: '2027-01-01T10:00:00' }
    ];
    expect([...getEventDays(events, '2026-01-01', '2026-12-31')]).toEqual(['2026-01-01', '2026-01-02', '2026-02-28']);
  });
});
