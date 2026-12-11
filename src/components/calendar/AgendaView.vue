<template>
  <!-- The month's events as a list, day by day -->
  <div class="calendar-body agenda-view">
    <p v-if="days.length === 0" class="agenda-empty">{{ t('noEvents') }}</p>
    <section v-for="day in days" :key="day.key" class="agenda-day">
      <h2 class="agenda-heading">
        <button type="button" class="agenda-date" :class="{ 'is-today': day.isToday }" :aria-current="day.isToday ? 'date' : undefined" :data-date="day.key" @click="$emit('day-select', day.date)">{{ day.label }}</button>
      </h2>
      <ul class="agenda-events">
        <li v-for="event in day.events" :key="event.id">
          <button type="button" class="agenda-event" @click="$emit('event-select', event)">
            <span class="agenda-color" :style="getEventColorStyle(event.color, isEventPast(event))" aria-hidden="true"></span>
            <span class="agenda-time">{{ formatTimeRange(event) }}</span>
            <span class="agenda-title">{{ event.title || t('untitled') }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { summarizeEventsForDate } from '../../composables/useCalendarEventHelpers.js';
import { formatEventTime, getEventColorStyle, isEventPast } from '../../composables/useCalendarUtils.js';
import { formatDayLabel } from '../../composables/useTimeGridKeyboard.js';

const props = defineProps({
  // Any date in the month shown
  date: { type: Object, required: true },
  events: { type: Array, default: () => [] },
  today: { type: Object, required: true },
  locale: { type: String, default: 'en-US' },
  t: { type: Function, required: true }
});

defineEmits(['day-select', 'event-select']);

// Only the days that have events
const days = computed(() => {
  const first = props.date.with({ day: 1 });
  const events = props.events.filter(event => !event.isGhost);
  return Array.from({ length: first.daysInMonth }, (_, index) => {
    const date = first.add({ days: index });
    return {
      date,
      key: date.toString(),
      isToday: date.equals(props.today),
      label: formatDayLabel(date, props.locale),
      events: summarizeEventsForDate(date, events).allEvents
    };
  }).filter(day => day.events.length > 0);
});

function formatTimeRange(event) {
  const start = formatEventTime(event, props.locale, props.t('allDay'));
  if (event.allDay || !event.end) return start;
  return `${start} – ${formatEventTime({ start: event.end }, props.locale)}`;
}
</script>

<style scoped>
.agenda-view {
  flex: 1;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  touch-action: pan-y;
  background: var(--calendar-bg, #ffffff);
  padding: 0 16px 16px;
}

.agenda-empty {
  padding: 48px 0;
  text-align: center;
  color: var(--calendar-text-secondary, #70757a);
}

.agenda-day {
  padding: 8px 0;
  border-bottom: 1px solid var(--calendar-border-color, #e0e0e0);
}

.agenda-heading {
  font-size: 0.875rem;
  margin: 0 0 4px;
}

.agenda-date,
.agenda-event {
  border: none;
  background: transparent;
  font: inherit;
  cursor: pointer;
  text-align: left;
}

.agenda-date {
  padding: 4px 0;
  font-weight: var(--calendar-font-weight-medium, 500);
  color: var(--calendar-text-primary, #3c4043);
}

.agenda-date.is-today {
  color: var(--calendar-primary-color, #1a73e8);
}

.agenda-events {
  list-style: none;
  margin: 0;
  padding: 0;
}

.agenda-event {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 36px;
  padding: 4px 8px;
  border-radius: 8px;
  font-size: 0.875rem;
  color: var(--calendar-text-primary, #3c4043);
}

.agenda-event:hover {
  background: var(--calendar-day-hover-bg, #f1f3f4);
}

.agenda-date:focus-visible,
.agenda-event:focus-visible {
  outline: 2px solid var(--calendar-primary-color, #1a73e8);
  outline-offset: -2px;
}

.agenda-color {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
}

.agenda-time {
  width: 7.5em;
  flex-shrink: 0;
  color: var(--calendar-text-secondary, #70757a);
}

.agenda-title {
  min-width: 0;
  overflow-wrap: anywhere;
}

@media (max-width: 767px) {
  .agenda-view {
    padding: 0 8px calc(env(safe-area-inset-bottom, 0px) + var(--calendar-mobile-bottom-padding, 46px));
  }
}
</style>
