<template>
  <v-sheet
    class="calendar-header"
    elevation="0"
    :class="{ 'header-sticky': true, 'month-view': currentView === 'month' }"
  >
    <div class="header-content">
      <div class="header-left">
        <v-btn
          v-if="isMobile ? showMobileMenu : showDesktopMenu"
          style="margin-left: -10px;"
          icon
          variant="text"
          :aria-label="t('menu')"
          :data-testid="isMobile ? 'mobile-menu-button' : 'desktop-menu-button'"
          :aria-expanded="menuExpanded"
          @click="$emit('toggle-sidebar')">
          <v-icon>mdi-menu</v-icon>
        </v-btn>
        
        <!-- Day view (mobile only): Show day number and abbreviated day name -->
        <div v-if="isMobile && currentView === 'day' && dayInfo" class="day-view-date">
          <span class="day-view-weekday">{{ dayInfo.weekday }}</span>
          <span class="day-view-number" :class="{ today: dayInfo.isToday }">
            {{ dayInfo.dayNumber }}
          </span>
        </div>
        
        <!-- Desktop: Text button for Today (placed before prev/next) -->
        <v-btn
          v-if="!isMobile"
          class="header-outlined-control today-button"
          variant="outlined"
          :aria-label="t('today')"
          data-testid="today-button"
          @click="$emit('today')"
        >
          {{ t('today') }}
        </v-btn>
        
        <!-- Desktop: Navigation controls with smaller gap -->
        <div v-if="!isMobile" class="nav-controls">
          <v-btn
            icon
            variant="text"
            :aria-label="t('previous')"
            @click="$emit('previous')"
          >
            <v-icon>mdi-chevron-left</v-icon>
          </v-btn>
          <v-btn
            icon
            variant="text"
            :aria-label="t('next')"
            @click="$emit('next')"
          >
            <v-icon>mdi-chevron-right</v-icon>
          </v-btn>
        </div>
        
        <h1 class="calendar-title" aria-live="polite">{{ currentTitle }}</h1>
      </div>
      <div class="header-right">
        <!-- Mobile without swipe navigation: previous and next buttons -->
        <template v-if="isMobile && showMobileNavigation">
          <v-btn icon size="small" variant="text" :aria-label="t('previous')" data-testid="mobile-previous" @click="$emit('previous')">
            <v-icon>mdi-chevron-left</v-icon>
          </v-btn>
          <v-btn icon size="small" variant="text" :aria-label="t('next')" data-testid="mobile-next" @click="$emit('next')">
            <v-icon>mdi-chevron-right</v-icon>
          </v-btn>
        </template>

        <!-- Mobile: Icon button for Today -->
        <v-btn
          v-if="isMobile"
          icon
          size="small"
          variant="text"
          :aria-label="t('today')"
          data-testid="today-button"
          @click="$emit('today')"
        >
          <v-icon size="20">mdi-calendar-today</v-icon>
        </v-btn>
        
        <!-- View selector: Mobile compact dropdown -->
        <v-select v-if="isMobile && mobileViewSelectorPlacement === 'header'" :items="viewItems" item-title="title" item-value="value" :model-value="currentView" variant="outlined" density="compact" hide-details data-testid="view-toggle" class="mobile-view-select header-outlined-control" @update:model-value="$emit('view-change', $event)" :menu-props="{ contentClass: 'calendar-select-menu' }"></v-select>
        
        <!-- Desktop: compact dropdown for view selection -->
        <v-select v-if="!isMobile" class="header-outlined-control" :items="viewItems" item-title="title" item-value="value" :model-value="currentView" variant="outlined" density="compact" hide-details data-testid="view-toggle" style="min-width: 120px" @update:model-value="$emit('view-change', $event)" :menu-props="{ contentClass: 'calendar-select-menu' }"></v-select>
        
        <!-- Desktop: Date picker -->
        <v-menu v-if="!isMobile" content-class="calendar-font-scope" :close-on-content-click="false" ref="datePickerMenu">
          <template v-slot:activator="{ props: menuProps }">
            <v-text-field
              class="header-outlined-control"
              :model-value="formattedDate"
              variant="outlined"
              density="compact"
              hide-details
              readonly
              :aria-label="t('selectDate')"
              data-testid="date-picker"
              style="min-width: 140px; max-width: 140px"
              v-bind="menuProps">
              <template v-slot:append-inner>
                <v-icon size="small">mdi-calendar</v-icon>
              </template>
            </v-text-field>
          </template>
          <v-date-picker :model-value="datePickerValue" @update:model-value="handleDatePickerChange" control-variant="modal">
            <template v-slot:header>
              <div class="date-picker-header">
                <v-btn variant="text" size="small" @click="goToTodayFromPicker">
                  {{ t('today') }}
                </v-btn>
              </div>
            </template>
          </v-date-picker>
        </v-menu>
      </div>
    </div>

    <!-- Week view day headers -->
    <div v-if="currentView === 'week' && weekDays" class="week-strip">
      <div class="week-strip-track" :class="{ 'is-single': !swipeRenderNeighbors }" :style="weekStripTrackStyle">
        <div v-for="pane in weekStripPanes" :key="pane.key" class="week-strip-pane" :class="pane.className">
          <div class="week-day-headers-container">
            <div class="time-column-spacer"></div>
            <div class="week-day-headers">
              <div v-for="day in pane.days" :key="`header-${pane.key}-${day.key}`" class="week-day-header">
                <span class="week-day-name">{{ day.dayName }}</span>
                <span class="week-day-number" :class="{ today: day.isToday }" @click="$emit('day-number-click', day.date)">{{ day.day }}</span>
              </div>
            </div>
          </div>

          <div v-if="pane.hasAllDayEvents" class="week-all-day-container">
            <div class="time-column-spacer"></div>
            <div class="week-all-day-events">
              <div v-for="day in pane.days" :key="`allday-${pane.key}-${day.key}`" class="all-day-events-column" @click="$emit('all-day-select', day.date)">
                <div v-for="event in day.allDayEvents" :key="event.id" class="all-day-event" :style="getEventColorStyle(event.color, isEventPast(event))" @click.stop="$emit('event-select', event)" :title="event.title">{{ isMobile ? abbreviateTitle(event.title) : event.title }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </v-sheet>
</template>

<script setup>
import { computed, ref } from 'vue';
import { getEventColorStyle, isEventPast } from '../../composables/useCalendarUtils.js';

const datePickerMenu = ref(null);

function abbreviateTitle(title) {
  if (!title) return '';
  // Dynamic abbreviation based on available space in mobile
  const maxLength = 8;
  if (title.length <= maxLength) return title;
  return title.substring(0, maxLength) + '...';
}

const props = defineProps({
  currentTitle: {
    type: String,
    default: ''
  },
  currentView: {
    type: String,
    default: 'month'
  },
  views: {
    type: Array,
    default: () => ['day', 'week', 'month']
  },
  isMobile: {
    type: Boolean,
    default: false
  },
  // Desktop: the button that shows or hides the sidebar
  showDesktopMenu: {
    type: Boolean,
    default: false
  },
  // Whether the sidebar the menu button controls is open
  menuExpanded: {
    type: Boolean,
    default: false
  },
  showMobileMenu: {
    type: Boolean,
    default: true
  },
  // Show previous and next buttons on mobile (when swiping between periods is turned off)
  showMobileNavigation: {
    type: Boolean,
    default: false
  },
  mobileViewSelectorPlacement: {
    type: String,
    default: 'sidebar'
  },
  swipeEnabled: {
    type: Boolean,
    default: false
  },
  swipeRenderNeighbors: {
    type: Boolean,
    default: false
  },
  swipeIsAnimating: {
    type: Boolean,
    default: false
  },
  swipeDeltaX: {
    type: Number,
    default: 0
  },
  prevWeekDays: {
    type: Array,
    default: null
  },
  nextWeekDays: {
    type: Array,
    default: null
  },
  t: {
    type: Function,
    required: true
  },
  weekDays: {
    type: Array,
    default: null
  },
  // The calendar's language, for dates
  locale: {
    type: String,
    default: 'en-US'
  },
  // Today (Temporal.PlainDate), to highlight it
  today: {
    type: Object,
    default: null
  },
  currentDate: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['toggle-sidebar', 'previous', 'next', 'today', 'view-change', 'all-day-select', 'event-select', 'day-number-click', 'date-change']);

const viewItems = computed(() => {
  return props.views.map(v => ({
    title: props.t(v),
    value: v
  }));
});

const formattedDate = computed(() => {
  if (!props.currentDate) return '';
  const year = props.currentDate.year;
  const month = String(props.currentDate.month).padStart(2, '0');
  const day = String(props.currentDate.day).padStart(2, '0');
  return `${day}/${month}/${year}`;
});

const datePickerValue = computed(() => {
  if (!props.currentDate) return null;
  const year = props.currentDate.year;
  const month = props.currentDate.month - 1; // v-date-picker uses 0-indexed months
  const day = props.currentDate.day;
  return new Date(year, month, day);
});

const handleDatePickerChange = (date) => {
  if (!date) return;
  
  // Convert Date to ISO string format (YYYY-MM-DD)
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const dateString = `${year}-${month}-${day}`;
  
  emit('date-change', dateString);
};

const goToTodayFromPicker = () => {
  // Today from the calendar's clock (Temporal), as the header's Today button
  emit('today');

  // Close the menu
  if (datePickerMenu.value) {
    datePickerMenu.value.isActive = false;
  }
};

function hasAllDayEventsFor(days) {
  if (!Array.isArray(days)) return false;
  return days.some(day => Array.isArray(day?.allDayEvents) && day.allDayEvents.length > 0);
}

const weekStripPanes = computed(() => {
  const panes = [];

  if (props.swipeEnabled && props.swipeRenderNeighbors && Array.isArray(props.prevWeekDays)) {
    panes.push({
      key: 'prev',
      className: 'is-prev',
      days: props.prevWeekDays,
      hasAllDayEvents: hasAllDayEventsFor(props.prevWeekDays)
    });
  }

  panes.push({
    key: 'current',
    className: 'is-current',
    days: props.weekDays,
    hasAllDayEvents: hasAllDayEventsFor(props.weekDays)
  });

  if (props.swipeEnabled && props.swipeRenderNeighbors && Array.isArray(props.nextWeekDays)) {
    panes.push({
      key: 'next',
      className: 'is-next',
      days: props.nextWeekDays,
      hasAllDayEvents: hasAllDayEventsFor(props.nextWeekDays)
    });
  }

  return panes;
});

const weekStripTrackStyle = computed(() => {
  const baseOffset = props.swipeEnabled && props.swipeRenderNeighbors ? '-33.333333%' : '0%';
  const dx = props.swipeEnabled ? `${props.swipeDeltaX}px` : '0px';
  return {
    transform: `translate3d(calc(${baseOffset} + ${dx}), 0, 0)`,
    transition: props.swipeIsAnimating ? 'transform 220ms cubic-bezier(0.2, 0, 0, 1)' : 'none'
  };
});

// Translation keys of the short weekday names, Monday first (Temporal's dayOfWeek 1–7)
const WEEKDAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const dayInfo = computed(() => {
  if (props.currentView !== 'day' || !props.currentDate) return null;
  
  const isToday = Boolean(props.today) && props.currentDate.equals(props.today);

  // The calendar's short weekday names, as in the week view ("WED", "QUA")
  const weekday = props.t(WEEKDAY_KEYS[props.currentDate.dayOfWeek - 1]);
  const dayNumber = props.currentDate.day;
  
  return {
    weekday,
    dayNumber,
    isToday
  };
});
</script>

<style scoped>
.calendar-header {
  border-bottom: 1px solid var(--calendar-border-color, #e0e0e0);
}

.calendar-header.month-view {
  border-bottom: none;
}

.header-sticky {
  position: sticky;
  top: 0;
  z-index: var(--calendar-header-z-index, 10);
  background: var(--calendar-header-bg, #f8f9fa);
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--calendar-header-padding, 16px 20px);
  gap: var(--calendar-header-gap, 12px);
  flex-wrap: wrap;
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--calendar-spacing-md, 8px);
  flex-wrap: wrap;
  flex: 1;
  min-width: 0;
}

.nav-controls {
  display: flex;
  align-items: center;
  gap: 0;
  margin: 0 10px;
}

.date-picker-header {
  display: flex;
  justify-content: flex-end;
  padding: 8px 16px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.12);
}

.header-right {
  display: flex;
  align-items: center;
  gap: var(--calendar-header-gap, 12px);
}

.mobile-view-select {
  min-width: 104px;
  max-width: 104px;
}

.header-outlined-control {
  color: var(--calendar-text-primary, #3c4043);
}

.today-button {
  min-height: 40px;
  padding-inline: 16px;
  border-color: var(--calendar-border-color, #e0e0e0) !important;
  border-radius: var(--calendar-border-radius-lg, 12px);
  font-size: var(--calendar-font-size-base, 14px);
  font-weight: var(--calendar-font-weight-normal, 400);
  letter-spacing: normal;
}

.today-button:hover {
  background-color: var(--calendar-day-hover-bg, #f8f9fa);
}

:deep(.header-outlined-control .v-field) {
  border-radius: var(--calendar-border-radius-lg, 12px);
}

:deep(.header-outlined-control .v-field__input),
:deep(.header-outlined-control .v-select__selection),
:deep(.header-outlined-control .v-field input) {
  color: var(--calendar-text-primary, #3c4043);
  font-size: var(--calendar-font-size-base, 14px);
  font-weight: var(--calendar-font-weight-normal, 400);
}

:deep(.header-outlined-control .v-field__outline) {
  --v-field-border-opacity: 1;
  color: var(--calendar-border-color, #e0e0e0);
}

:deep(.v-picker-title) {
  display: none;
}

:deep(.v-btn) {
  text-transform: capitalize !important;
}

.calendar-title {
  margin: 0;
  font-size: var(--calendar-font-size-title, 1.25rem);
  font-weight: var(--calendar-font-weight-normal, 400);
  line-height: 2rem;
  letter-spacing: 0.0125em;
  color: var(--calendar-text-primary, #3c4043);
  flex-shrink: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.calendar-title::first-letter {
    text-transform: uppercase;
}

.day-view-date {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-right: var(--calendar-spacing-xl, 16px);
  padding: var(--calendar-spacing-sm, 4px);
  min-width: 50px;
}

.day-view-weekday {
  font-size: var(--calendar-day-view-weekday-font-size, 11px);
  color: var(--calendar-text-secondary, #70757a);
  text-transform: uppercase;
  font-weight: var(--calendar-font-weight-medium, 500);
  letter-spacing: 0.5px;
}

.day-view-number {
  font-size: var(--calendar-day-view-number-font-size, 22px);
  color: var(--calendar-text-primary, #3c4043);
  font-weight: var(--calendar-font-weight-normal, 400);
  line-height: 1;
  margin-top: var(--calendar-day-view-number-margin-top, 2px);
}

/* Today's colour, as the other today markers */
.day-view-number.today {
  color: var(--calendar-today-bg, #1a73e8);
  font-weight: var(--calendar-font-weight-medium, 500);
}

.week-day-headers-container {
  display: flex;
  padding-bottom: var(--calendar-spacing-xs, 2px);
  padding-top: var(--calendar-spacing-xs, 2px);
}

.time-column-spacer {
  width: var(--calendar-time-column-width, 60px);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.week-day-headers {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  flex: 1;
  padding-right: 6px; /* Match scrollbar width in WeekView */
}

.week-all-day-container {
  display: flex;
  min-height: var(--calendar-all-day-min-height, 20px);
  border-bottom: 1px solid var(--calendar-border-color-dark, #d0d0d0);
}

.week-all-day-events {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  flex: 1;
  padding-right: 6px; /* Match scrollbar width in WeekView */
}

.all-day-events-column {
  border-right: 1px solid var(--calendar-border-color, #e0e0e0);
  padding: var(--calendar-all-day-padding, 4px);
  cursor: pointer;
  transition: background-color var(--calendar-transition-fast, 0.2s);
  min-height: 40px;
  max-height: 40px;
  overflow: hidden;
  box-sizing: border-box;
}

.all-day-events-column:last-child {
  border-right: none;
}

.all-day-events-column:hover {
  background-color: var(--calendar-day-hover-bg, #f8f9fa);
}

.all-day-event {
  font-size: var(--calendar-all-day-event-font-size, 12px);
  padding: var(--calendar-all-day-event-padding, 2px 8px);
  margin: var(--calendar-spacing-xs, 2px) 0;
  border-radius: var(--calendar-all-day-event-border-radius, 8px);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  transition: opacity var(--calendar-transition-fast, 0.2s);
  max-height: 20px;
  box-sizing: border-box;
}

.all-day-event:hover {
  opacity: var(--calendar-event-hover-opacity, 0.8);
}

.week-day-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--calendar-spacing-sm, 4px);
}

.week-day-name {
  font-size: var(--calendar-week-day-font-size, 11px);
  color: var(--calendar-text-secondary, #70757a);
  text-transform: uppercase;
  font-weight: var(--calendar-font-weight-medium, 500);
}

.week-day-number {
  font-size: 20px;
  color: var(--calendar-text-primary, #3c4043);
  width: var(--calendar-week-day-number-size, 36px);
  height: var(--calendar-week-day-number-size, 36px);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--calendar-border-radius-circle, 50%);
  cursor: pointer;
  transition: background-color var(--calendar-transition-fast, 0.2s);
}

.week-day-number:hover {
  background-color: var(--calendar-day-hover-bg, #f1f3f4);
}

.week-day-number.today {
  background-color: var(--calendar-today-bg, #1a73e8);
  color: var(--calendar-today-color, white);
}

.week-day-number.today:hover {
  background-color: var(--calendar-primary-hover, #1557b0);
}

.week-strip {
  overflow: hidden;
}

.week-strip-track {
  display: flex;
  width: 300%;
  will-change: transform;
}

.week-strip-track.is-single {
  width: 100%;
}

.week-strip-pane {
  width: 33.333333%;
}

.week-strip-track.is-single .week-strip-pane {
  width: 100%;
}

@media (max-width: 768px) {
  .header-content {
    padding: var(--calendar-mobile-header-padding, 10px 10px);
    flex-wrap: nowrap;
    gap: var(--calendar-mobile-header-gap, 8px);
  }
  
  .header-left {
    gap: var(--calendar-spacing-sm, 4px);
    flex-wrap: nowrap;
    overflow: hidden;
  }
  
  .header-right {
    gap: var(--calendar-spacing-sm, 4px);
  }

  .week-day-name {
    font-size: var(--calendar-week-day-font-size-mobile, 10px);
  }

  .week-day-number {
    font-size: 18px;
    width: var(--calendar-week-day-number-size-mobile, 32px);
    height: var(--calendar-week-day-number-size-mobile, 32px);
  }

  .all-day-events-column {
    border-right: 1px solid var(--calendar-border-color, #e0e0e0);
    padding: 1px;
    min-height: auto;
    max-height: 35px;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
    overflow: hidden;
    box-sizing: border-box;
  }

  .all-day-event {
    font-size: var(--calendar-all-day-event-font-size-mobile, 8.5px);
    padding: var(--calendar-all-day-event-padding-mobile, 2px 1px);
    margin: 1px 0;
    border-radius: var(--calendar-all-day-event-border-radius-mobile, 5px);
    line-height: 1.3;
    text-align: center;
    width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-height: 16px;
    box-sizing: border-box;
  }

  /* FIX: Force identical grid column sizing on all grid containers */
  .week-day-headers,
  .week-all-day-events {
    grid-template-columns: repeat(7, minmax(0, 1fr)) !important;
    display: grid !important;
  }

  /* FIX: Ensure time-column-spacer matches time-column width exactly */
  .time-column-spacer {
    width: var(--calendar-time-column-width-mobile, 50px) !important;
    flex-shrink: 0 !important;
    min-width: var(--calendar-time-column-width-mobile, 50px) !important;
    max-width: var(--calendar-time-column-width-mobile, 50px) !important;
  }

  /* FIX: Force all grid cells to use border-box sizing */
  .week-day-header {
    box-sizing: border-box !important;
    -webkit-box-sizing: border-box !important;
  }
}

/* 
 * iOS Safari-Specific Fix
 * Uses @supports with -webkit-touch-callout (iOS Safari only)
 * This removes the scrollbar compensation padding that breaks iOS
 */
@supports (-webkit-touch-callout: none) {
  @media (max-width: 768px) {
    .week-day-headers,
    .week-all-day-events {
      padding-right: 0 !important;
    }
  }
}

/* 
 * Android Chrome-Specific Fix  
 * Default behavior keeps padding-right: 6px for scrollbar compensation
 * No additional CSS needed - library default works correctly
 */
</style>
