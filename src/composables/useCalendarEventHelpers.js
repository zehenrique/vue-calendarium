import { Temporal } from '@js-temporal/polyfill';
import { getStartOfWeek, getEndOfWeek, calculateEventColumns } from './useCalendarUtils.js';
import { DEFAULT_COLOR } from '../config/colors.js';
import { formatDate } from '../core/dateTime.js';

const DEFAULT_EVENT_COLOR = DEFAULT_COLOR;
const WEEKDAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function resolvePrimaryCalendar(calendars) {
  if (Array.isArray(calendars) && calendars.length > 0) {
    return calendars[0];
  }
  return { id: 'default', color: DEFAULT_EVENT_COLOR };
}

function resolveCalendarById(calendars, calendarId) {
  if (!Array.isArray(calendars)) return resolvePrimaryCalendar(calendars);
  return calendars.find((calendar) => calendar.id === calendarId) || resolvePrimaryCalendar(calendars);
}

export function createDefaultEventDraft(calendars, overrides = {}) {
  const today = Temporal.Now.plainDateISO();
  const calendar = resolvePrimaryCalendar(calendars);

  return {
    title: '',
    startDate: today.toString(),
    startTime: '09:00',
    endDate: today.toString(),
    endTime: '10:00',
    rrule: '', // RRULE string per RFC 5545, e.g. 'FREQ=WEEKLY;COUNT=4;BYDAY=MO'
    calendarId: calendar.id,
    color: calendar.color || DEFAULT_EVENT_COLOR,
    allDay: false,
    ...overrides
  };
}

export function ensureDraftCalendar(draft, calendars) {
  const nextDraft = { ...draft };
  const calendar = resolveCalendarById(calendars, nextDraft.calendarId);

  nextDraft.calendarId = calendar.id;
  nextDraft.color = nextDraft.color || calendar.color || DEFAULT_EVENT_COLOR;

  return nextDraft;
}

/**
 * Whether an event falls on any day from firstDay to lastDay, inclusive.
 * Event dates are normalized ISO strings, which sort in date order. Comparing them as text keeps
 * this cheap: it runs for every event on every visible day, and parsing with Temporal there is
 * what made large calendars slow.
 * @param {{ start: string, end?: string }} event
 * @param {string} firstDay - 'YYYY-MM-DD'
 * @param {string} lastDay - 'YYYY-MM-DD'
 * @returns {boolean}
 */
export function eventOverlapsDays(event, firstDay, lastDay) {
  const startDay = event.start.slice(0, 10);
  const endDay = (event.end || event.start).slice(0, 10);
  return startDay <= lastDay && endDay >= firstDay;
}

/**
 * The days from firstDay to lastDay that have at least one event, as 'YYYY-MM-DD'.
 * @param {Array<{ start: string, end?: string }>} events
 * @param {string} firstDay - 'YYYY-MM-DD'
 * @param {string} lastDay - 'YYYY-MM-DD'
 * @returns {Set<string>}
 */
export function getEventDays(events, firstDay, lastDay) {
  const days = new Set();
  for (const event of events) {
    if (!eventOverlapsDays(event, firstDay, lastDay)) continue;
    const startDay = event.start.slice(0, 10);
    const endDay = (event.end || event.start).slice(0, 10);
    // Only walk the part of a long event that is inside the range
    const last = endDay < lastDay ? endDay : lastDay;
    let day = startDay > firstDay ? startDay : firstDay;
    while (day <= last) {
      days.add(day);
      day = Temporal.PlainDate.from(day).add({ days: 1 }).toString();
    }
  }
  return days;
}

export function summarizeEventsForDate(date, events) {
  const day = Temporal.PlainDate.from(date).toString();
  const eventsForDate = events
    .filter((event) => eventOverlapsDays(event, day, day))
    .sort((a, b) => {
      if (a.start === b.start) return 0;
      return a.start < b.start ? -1 : 1;
    });

  const allDayEvents = eventsForDate.filter((event) => event.allDay);
  const timedEvents = calculateEventColumns(eventsForDate);

  return {
    allDayEvents,
    timedEvents,
    allEvents: [...allDayEvents, ...timedEvents]
  };
}

export function createMonthGrid(currentDate, events) {
  const year = currentDate.year;
  const month = currentDate.month;
  const firstDay = Temporal.PlainDate.from({ year, month, day: 1 });
  const lastDay = firstDay.add({ months: 1 }).subtract({ days: 1 });
  const startOfGrid = getStartOfWeek(firstDay);
  const endOfGrid = getEndOfWeek(lastDay);
  const today = Temporal.Now.plainDateISO();

  const days = [];
  let cursor = startOfGrid;

  while (Temporal.PlainDate.compare(cursor, endOfGrid) <= 0) {
    const eventSummary = summarizeEventsForDate(cursor, events);

    days.push({
      key: cursor.toString(),
      day: cursor.day,
      date: cursor,
      isCurrentMonth: cursor.month === month && cursor.year === year,
      isToday: Temporal.PlainDate.compare(cursor, today) === 0,
      events: eventSummary.allEvents
    });

    cursor = cursor.add({ days: 1 });
  }

  return days;
}

export function createWeekViewDays(currentDate, events, locale, t = null) {
  const startOfWeek = getStartOfWeek(currentDate);
  const today = Temporal.Now.plainDateISO();

  return Array.from({ length: 7 }, (_, index) => {
    const date = startOfWeek.add({ days: index });
    const eventSummary = summarizeEventsForDate(date, events);
    
    // Use i18n translation if available, otherwise fallback to browser locale
    const dayName = t ? t(WEEKDAY_KEYS[index]) : date.toLocaleString(locale, { weekday: 'short' });

    return {
      key: date.toString(),
      day: date.day,
      date,
      dayName,
      isToday: Temporal.PlainDate.compare(date, today) === 0,
      events: eventSummary.timedEvents,
      allDayEvents: eventSummary.allDayEvents
    };
  });
}

export function createWeekdayLabels(currentDate, locale, isMobile, t) {
  const startOfWeek = getStartOfWeek(currentDate);
  
  return Array.from({ length: 7 }, (_, index) => {
    if (t && isMobile) {
      // Use i18n translations which have unique single letters
      return t(WEEKDAY_KEYS[index]);
    }
    // For desktop, use browser's short format
    const date = startOfWeek.add({ days: index });
    return date.toLocaleString(locale, { weekday: 'short' });
  });
}

/**
 * The header title: the month and year, the year in the year view, or on desktop in the day view the full date.
 * @param {string} view
 * @param {Temporal.PlainDate} currentDate
 * @param {string} locale
 * @param {boolean} [isMobile]
 * @param {object} [options]
 * @param {boolean} [options.compact] - Short month name ("set. 2026"), for a crowded mobile header
 */
export function formatCurrentTitle(view, currentDate, locale, isMobile = false, { compact = false } = {}) {
  if (view === 'year') {
    return locale.startsWith('zh') ? `${currentDate.year}年` : String(currentDate.year);
  }
  // Month and year, except the desktop day view (on mobile the day is in the header badge).
  // The week view shows the month of the current date, not of the week's start or end.
  if (view !== 'day' || isMobile) {
    const month = view === 'day' && compact ? 'short' : 'long';
    // Chinese puts the year first and writes the month as a number: "2026年1月"
    if (locale.startsWith('zh')) {
      return formatDate(currentDate, locale, { year: 'numeric', month });
    }
    return `${currentDate.toLocaleString(locale, { month })} ${currentDate.year}`;
  }
  // In the language's own order: "Wednesday, January 15, 2025", "quarta-feira, 15 de janeiro de 2025"
  return currentDate.toLocaleString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function shouldDisplayCurrentTimeIndicator(view, currentDate) {
  const today = (() => {
    if (typeof window !== 'undefined' && window.__CALENDAR_TEST_NOW__) {
      try {
        return Temporal.PlainDateTime.from(window.__CALENDAR_TEST_NOW__).toPlainDate();
      } catch {
        // Fall back to real current date
      }
    }
    return Temporal.Now.plainDateISO();
  })();

  if (view === 'day') {
    return Temporal.PlainDate.compare(currentDate, today) === 0;
  }

  if (view === 'week') {
    const startOfWeek = getStartOfWeek(currentDate);
    const endOfWeek = startOfWeek.add({ days: 6 });

    return (
      Temporal.PlainDate.compare(today, startOfWeek) >= 0 &&
      Temporal.PlainDate.compare(today, endOfWeek) <= 0
    );
  }

  return false;
}

export function buildEventPayloadFromDraft(draft, calendars) {
  const calendar = resolveCalendarById(calendars, draft.calendarId);
  const startDateTime = `${draft.startDate}T${draft.startTime}:00`;
  const endDateTime = `${draft.endDate}T${draft.endTime}:00`;

  return {
    id: draft.id || Date.now().toString(),
    title: draft.title,
    start: startDateTime,
    end: endDateTime,
    color: draft.color || calendar.color || DEFAULT_EVENT_COLOR,
    calendarId: draft.calendarId || calendar.id,
    rrule: draft.rrule || '',
    allDay: Boolean(draft.allDay)
  };
}

