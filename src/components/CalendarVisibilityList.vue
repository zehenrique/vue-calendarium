<template>
  <div class="calendar-visibility-list">
    <!-- The calendars, each with a checkbox to show or hide its events -->
    <v-list-subheader class="px-4 text-body-medium font-weight-medium">{{ t('calendars') }}</v-list-subheader>
    <v-list density="compact" bg-color="transparent" class="py-0" data-testid="calendar-list">
      <v-list-item v-for="calendar in calendars" :key="calendar.id" class="mx-2 px-2 py-0" rounded="pill" :data-testid="`calendar-toggle-${calendar.id}`" @click="toggleCalendar(calendar.id)">
        <template v-slot:prepend>
          <v-checkbox :model-value="isVisible(calendar.id)" :color="calendar.color" :base-color="calendar.color" density="compact" hide-details class="calendar-checkbox" :aria-label="calendar.name" @click.stop="toggleCalendar(calendar.id)"></v-checkbox>
        </template>
        <v-list-item-title class="text-body-medium">{{ calendar.name }}</v-list-item-title>
      </v-list-item>
    </v-list>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';

defineOptions({ name: 'CalendarVisibilityList' });

const props = defineProps({
  calendars: { type: Array, default: () => [] },
  // Ids of the calendars whose events are shown
  visibleCalendars: { type: Array, default: () => [] }
});

const emit = defineEmits(['update:visibleCalendars']);

const { t } = useI18n();

const isVisible = (calendarId) => props.visibleCalendars.includes(calendarId);

function toggleCalendar(calendarId) {
  emit('update:visibleCalendars', isVisible(calendarId)
    ? props.visibleCalendars.filter(id => id !== calendarId)
    : [...props.visibleCalendars, calendarId]);
}
</script>

<style scoped>
/* Google Calendar's list: small checkboxes in the calendar's colour, close to the name */
.calendar-checkbox :deep(.v-selection-control) {
  min-height: 28px;
}

.calendar-checkbox :deep(.v-icon) {
  font-size: 20px;
}

/* The checkbox is already coloured when unchecked, so Vuetify's fading would wash it out */
.calendar-checkbox :deep(.v-selection-control__input) {
  opacity: 1;
}

.v-list-item {
  min-height: 36px;
  transition: background-color 0.2s;
}

.v-list-item :deep(.v-list-item__spacer) {
  width: 12px;
}

.v-list-item:hover {
  background-color: rgba(0, 0, 0, 0.04);
}

.v-list-subheader {
  color: var(--calendar-text-primary, #3c4043);
  opacity: 1;
}
</style>
