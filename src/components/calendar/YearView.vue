<template>
  <!-- Twelve small months; a dot marks days with events, and choosing a day opens it -->
  <div class="calendar-body year-view">
    <div class="year-grid">
      <MiniMonth v-for="month in months" :key="month.month" :month="month" :selected-date="date" :today="today" :locale="locale" :marked-dates="markedDates" @select="$emit('day-select', $event)" />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import MiniMonth from '../MiniMonth.vue';
import { getEventDays } from '../../composables/useCalendarEventHelpers.js';

const props = defineProps({
  // Any date in the year shown
  date: { type: Object, required: true },
  events: { type: Array, default: () => [] },
  today: { type: Object, required: true },
  locale: { type: String, default: 'en-US' }
});

defineEmits(['day-select']);

const months = computed(() => Array.from({ length: 12 }, (_, index) => props.date.with({ month: index + 1, day: 1 })));

const markedDates = computed(() => getEventDays(props.events.filter(event => !event.isGhost), `${props.date.year}-01-01`, `${props.date.year}-12-31`));
</script>

<style scoped>
.year-view {
  flex: 1;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  touch-action: pan-y;
  background: var(--calendar-bg, #ffffff);
}

.year-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  align-content: start;
  gap: 24px 16px;
  padding: 16px;
}

.year-grid :deep(.mini-month__header) {
  min-height: 32px;
}

@media (max-width: 767px) {
  .year-view {
    padding-bottom: calc(env(safe-area-inset-bottom, 0px) + var(--calendar-mobile-bottom-padding, 46px));
  }

  /* Two months side by side on a phone */
  .year-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px 12px;
    padding: 8px;
  }

  .year-grid :deep(.mini-month) {
    padding: 0;
  }

  .year-grid :deep(.mini-month__day) {
    width: 100%;
    max-width: 28px;
    height: auto;
    aspect-ratio: 1;
    padding: 0;
  }
}
</style>
