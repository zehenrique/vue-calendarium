/**
 * View factory functions
 */

export function createViewDay() {
  return {
    name: 'day',
    label: 'Day',
    type: 'day'
  };
}

export function createViewWeek() {
  return {
    name: 'week',
    label: 'Week',
    type: 'week'
  };
}

export function createViewMonth() {
  return {
    name: 'month',
    label: 'Month',
    type: 'month'
  };
}

export function createViewYear() {
  return {
    name: 'year',
    label: 'Year',
    type: 'year'
  };
}

export function createViewAgenda() {
  return {
    name: 'agenda',
    label: 'Agenda',
    type: 'agenda'
  };
}

/** How far previous and next move in each view */
export const VIEW_STEPS = {
  day: { days: 1 },
  week: { weeks: 1 },
  month: { months: 1 },
  year: { years: 1 },
  agenda: { months: 1 }
};

export default {
  createViewDay,
  createViewWeek,
  createViewMonth,
  createViewYear,
  createViewAgenda
};
