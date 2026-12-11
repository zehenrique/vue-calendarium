<template>
  <div ref="scrollContainer" class="calendar-body week-view" :class="{ 'event-drag-active': isDragging }">
    <div class="week-grid">
      <div class="time-column no-border">
        <div class="time-header"></div>
        <div v-for="hour in 23" :key="hour" class="time-slot-label">
          {{ formatHour(hour, locale) }}
        </div>
      </div>
      <div class="week-days-container">
        <div class="week-day-columns">
          <div v-for="(day, dayIndex) in days" :key="day.key" class="week-day-column">
            <div v-for="hour in 24" :key="hour" class="hour-slot" role="button" :tabindex="isActiveSlot(dayIndex, hour - 1) ? 0 : -1" :data-slot="`${dayIndex}-${hour - 1}`" :aria-label="getSlotLabel(dayLabels[dayIndex], hour - 1, t)" @click="$emit('hour-slot-select', { date: day.date, hour: hour - 1 })" @keydown="handleSlotKeydown($event, dayIndex, hour - 1)" @mouseenter="handleSlotHover(day.date, hour - 1, $event)" @mousemove="handleSlotHover(day.date, hour - 1, $event)" @mouseleave="handleSlotLeave"></div>
            <div v-if="dropOutline?.date === day.date.toString()" class="drop-target" :style="dropOutline.style" aria-hidden="true"></div>
            <div
              v-if="showCurrentTimeIndicator && day.isToday"
              class="current-time-indicator"
              :style="{ top: currentTimePosition + 'px' }">
              <div class="time-indicator-circle"></div>
              <div class="time-indicator-line"></div>
            </div>
            <div
              v-for="event in day.events"
              :key="event.id"
              class="week-event"
              :class="{
                'ghost-event': event.isGhost,
                'is-dragging': isDraggingEvent(event.id),
                'draggable': enableDragAndDrop && !event.isGhost
              }"
              :style="{
                ...getEventStyle(event, pixelsPerHour, isMobile),
                ...getEventColorStyle(event.color, isEventPast(event)),
                ...(isDraggingEvent(event.id) ? { transform: dragTransform, opacity: 0.5, zIndex: 1000, pointerEvents: 'none' } : {})
              }"
              role="button"
              :tabindex="event.isGhost ? -1 : 0"
              :aria-label="getEventLabel(event, locale, t)"
              @mousedown.stop="handleEventMouseDown(event, $event)"
              @touchstart.passive="onTouchStart(event, $event)"
              @touchmove="onTouchMove"
              @touchend="onTouchEnd"
              @touchcancel="onTouchCancel"
              @contextmenu="onContextMenu"
              @click.stop="handleEventClick(event)"
              @keydown.enter.prevent="handleEventClick(event)"
              @keydown.space.prevent="handleEventClick(event)">
              <div class="event-title">{{ event.title || t('untitled') }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref, toRefs, watch } from 'vue';
import { formatHour, getDropOutlineStyle, getEventColorStyle, getEventStyle, isEventPast } from '../../composables/useCalendarUtils.js';
import { formatDayLabel, getEventLabel, getSlotLabel, useTimeGridKeyboard } from '../../composables/useTimeGridKeyboard.js';
import { useTouchDrag } from '../../composables/useTouchDrag.js';

const props = defineProps({
  days: {
    type: Array,
    default: () => []
  },
  locale: {
    type: String,
    default: 'en-US'
  },
  pixelsPerHour: {
    type: Number,
    default: 60
  },
  showCurrentTimeIndicator: {
    type: Boolean,
    default: false
  },
  currentTimePosition: {
    type: Number,
    default: 0
  },
  isMobile: {
    type: Boolean,
    default: false
  },
  keepScroll: {
    type: Boolean,
    default: false
  },
  enableDragAndDrop: {
    type: Boolean,
    default: false
  },
  isDragging: {
    type: Boolean,
    default: false
  },
  draggedEventId: {
    type: [String, Number],
    default: null
  },
  dragTransform: {
    type: String,
    default: ''
  },
  dropTarget: {
    type: Object,
    default: null
  },
  t: {
    type: Function,
    required: true
  }
});

const { days, showCurrentTimeIndicator, currentTimePosition } = toRefs(props);
const todayKey = computed(() => days.value?.find(day => day.isToday)?.key ?? '');

const emit = defineEmits([
  'hour-slot-select',
  'event-select',
  'event-drag-start',
  'event-drag-move',
  'event-drag-end',
  'slot-drag-over',
  'slot-drag-leave'
]);

// Keyboard: arrow keys move between hour slots, Enter or Space opens the create dialog
const { isActiveSlot, handleSlotKeydown } = useTimeGridKeyboard(days, slot => emit('hour-slot-select', slot));
const dayLabels = computed(() => days.value.map(day => formatDayLabel(day.date, props.locale)));

// Drag and drop helper methods
const isDraggingEvent = (eventId) => {
  return props.isDragging && props.draggedEventId === eventId;
};

const dropOutline = computed(() => {
  const event = props.dropTarget && days.value.flatMap(day => day.events).find(({ id }) => id === props.draggedEventId);
  return event ? { date: props.dropTarget.date.toString(), style: getDropOutlineStyle(event, props.dropTarget, props.pixelsPerHour) } : null;
});

const dragTimer = ref(null);
const dragStartPos = ref(null);
const ignoreNextClick = ref(false);
const activeDragCleanup = ref(null);

const handleEventMouseDown = (event, mouseEvent) => {
  if (!props.enableDragAndDrop || event.isGhost) return;

  dragStartPos.value = { x: mouseEvent.clientX, y: mouseEvent.clientY };
  ignoreNextClick.value = false;
  const grabOffsetPx = mouseEvent.clientY - mouseEvent.currentTarget.getBoundingClientRect().top;

  const cleanup = () => {
    if (dragTimer.value) {
      clearTimeout(dragTimer.value);
      dragTimer.value = null;
    }
    dragStartPos.value = null;
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('mousemove', onMouseMove);
    activeDragCleanup.value = null;
  };

  const onMouseUp = () => {
    cleanup();
  };

  const onMouseMove = (e) => {
    if (!dragStartPos.value) return;
    const dx = e.clientX - dragStartPos.value.x;
    const dy = e.clientY - dragStartPos.value.y;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      cleanup();
    }
  };

  dragTimer.value = setTimeout(() => {
    ignoreNextClick.value = true;
    emit('event-drag-start', event, mouseEvent, grabOffsetPx);
    cleanup();
  }, 500);

  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('mousemove', onMouseMove);
  activeDragCleanup.value = cleanup;
};

const handleEventClick = (event) => {
  if (ignoreNextClick.value) {
    ignoreNextClick.value = false;
    return;
  }
  if (props.isDragging) return; // Don't emit click if dragging
  emit('event-select', event);
};

// Reports the hour under the pointer with its fraction: 10.5 is halfway down the 10:00 slot
const handleSlotHover = (date, hour, { currentTarget, clientY }) => {
  if (!props.isDragging) return;
  const { top, height } = currentTarget.getBoundingClientRect();
  emit('slot-drag-over', date, hour + (clientY - top) / height);
};

const handleSlotLeave = () => {
  if (!props.isDragging) return;
  emit('slot-drag-leave');
};

const scrollContainer = ref(null);
const { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel, onContextMenu } = useTouchDrag({
  isEnabled: () => props.enableDragAndDrop,
  scrollContainer,
  getDate: column => days.value[column].date,
  emit
});
const hasAutoScrolled = ref(false);
const userHasScrolled = ref(false);
const SCROLL_PADDING = 120;

let isProgrammaticScroll = false;
const handleScroll = () => {
  if (isProgrammaticScroll) return;
  userHasScrolled.value = true;
};

const scrollToCurrentTime = () => {
  if (!scrollContainer.value || hasAutoScrolled.value || userHasScrolled.value) {
    return;
  }

  if (!showCurrentTimeIndicator.value) {
    return;
  }

  // Wait for next tick to ensure DOM is fully rendered
  nextTick(() => {
    requestAnimationFrame(() => {
      const container = scrollContainer.value;
      if (!container) {
        return;
      }

      // Only scroll if we have a current time position
      // This means we're viewing a week that contains today
      if (!currentTimePosition.value || currentTimePosition.value <= 0) {
        // Don't set hasAutoScrolled - we didn't actually scroll yet
        // This allows retry when currentTimePosition becomes available
        return;
      }

      const target = Math.max(0, currentTimePosition.value - SCROLL_PADDING);
      isProgrammaticScroll = true;
      container.scrollTop = target;
      requestAnimationFrame(() => {
        isProgrammaticScroll = false;
      });
      hasAutoScrolled.value = true;
    });
  });
};

const scheduleScroll = () => {
  // A page reached by swiping keeps the hours that were on screen
  if (props.keepScroll) {
    userHasScrolled.value = true;
    return;
  }
  nextTick(scrollToCurrentTime);
};

onMounted(() => {
  scheduleScroll();
  nextTick(() => {
    scrollContainer.value?.addEventListener('scroll', handleScroll, { passive: true });
  });
});

onBeforeUnmount(() => {
  scrollContainer.value?.removeEventListener('scroll', handleScroll);
  activeDragCleanup.value?.();
});

// Reset hasAutoScrolled when the days change (view change or navigation)
watch(days, () => {
  hasAutoScrolled.value = false;
  userHasScrolled.value = false;
}, { deep: false });

watch(todayKey, () => {
  hasAutoScrolled.value = false;
  userHasScrolled.value = false;
  scheduleScroll();
});

watch(showCurrentTimeIndicator, value => {
  if (!value) {
    hasAutoScrolled.value = false;
    userHasScrolled.value = false;
  } else if (!hasAutoScrolled.value && !userHasScrolled.value) {
    scheduleScroll();
  }
});
</script>

<style scoped>
.calendar-body.week-view {
  flex: 1;
  background: var(--calendar-bg, #ffffff);
  position: relative;
  width: 100%;
  max-width: 100%;
  min-height: 0;
  padding: 0;
  overflow-y: auto; /* Auto show scrollbar only when needed */
  overflow-x: hidden;
  overscroll-behavior-y: contain;
  -webkit-overflow-scrolling: touch;
  display: block;
  touch-action: pan-y; /* Allow vertical scroll, disable native pinch zoom */
}

@media (max-width: 767px) {
  .calendar-body.week-view {
    padding-bottom: calc(env(safe-area-inset-bottom, 0px) + var(--calendar-mobile-bottom-padding, 46px));
    scroll-padding-bottom: calc(env(safe-area-inset-bottom, 0px) + var(--calendar-mobile-bottom-padding, 46px));
  }
}

/* Style the scrollbar to be thin */
.calendar-body.week-view::-webkit-scrollbar {
  width: 6px;
}

.calendar-body.week-view::-webkit-scrollbar-track {
  background: #f1f3f4;
}

.calendar-body.week-view::-webkit-scrollbar-thumb {
  background: #dadce0;
  border-radius: 3px;
}

.calendar-body.week-view::-webkit-scrollbar-thumb:hover {
  background: #bdc1c6;
}

.week-grid {
  display: flex;
  min-height: calc(24 * var(--calendar-pixels-per-hour-week, 60px));
}

.time-column {
  width: var(--calendar-time-column-width, 60px);
  border-right: 1px solid var(--calendar-border-color-dark, #d0d0d0);
  flex-shrink: 0;
  position: relative;
}

.time-header {
  min-height: var(--calendar-pixels-per-hour-week, 60px);
  padding-bottom: var(--calendar-spacing-md, 8px);
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
}

.time-slot-label {
  width: var(--calendar-time-column-width, 60px);
  height: var(--calendar-pixels-per-hour-week, 60px);
  padding: 0 var(--calendar-spacing-md, 14px);
  font-size: var(--calendar-font-size-xsmall, 12px);
  color: var(--calendar-text-secondary, #70757a);
  text-align: right;
  position: relative;
  display: flex;
  align-items: flex-start;
  padding-top: 0;
  transform: translateY(-9px);
}

.week-days-container {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.week-day-columns {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  position: relative;
  flex: 1;
}

.week-day-column {
  border-right: 1px solid var(--calendar-border-color, #e0e0e0);
  position: relative;
}

.week-day-column:last-child {
  border-right: none;
}

.hour-slot {
  height: var(--calendar-pixels-per-hour-week, 60px);
  border-bottom: 1px solid var(--calendar-border-color, #e0e0e0);
  cursor: pointer;
  transition: background-color 0.15s;
}

.hour-slot:first-child {
  border-top: none;
}

.hour-slot:hover {
  background-color: var(--calendar-day-hover-bg, #f1f3f4);
}

/* Where the dragged event will land */
.drop-target {
  position: absolute;
  left: 0;
  right: 0;
  box-sizing: border-box;
  background-color: var(--calendar-drop-target-bg, rgba(26, 115, 232, 0.1));
  border: 2px dashed var(--calendar-primary-color, #1a73e8);
  border-radius: var(--calendar-event-border-radius, 8px);
  pointer-events: none;
  z-index: 2;
}

/* The outline marks the place, so the hour under the pointer is not highlighted as well */
.event-drag-active .hour-slot:hover {
  background-color: transparent;
}

/* While an event is dragged, other events let the pointer through so the hour
   slot underneath becomes the drop target (otherwise hovering an event clears it) */
.event-drag-active .week-event {
  pointer-events: none;
}

/* Keyboard focus on hour slots and events */
.hour-slot:focus-visible,
.week-event:focus-visible {
  outline: 2px solid var(--calendar-primary-color, #1a73e8);
  outline-offset: -2px;
}

.week-event {
  position: absolute;
  border-radius: var(--calendar-event-border-radius, 8px);
  padding: var(--calendar-spacing-sm, 4px);
  font-size: var(--calendar-week-event-font-size, 12px);
  cursor: pointer;
  overflow: hidden;
  transition: opacity var(--calendar-transition-fast, 0.2s);
  z-index: var(--calendar-event-z-index, 1);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.week-event.draggable {
  cursor: grab;
  /* A long press drags the event instead of opening the phone's menu or selecting text */
  -webkit-touch-callout: none;
  -webkit-user-select: none;
}

.week-event.draggable:active {
  cursor: grabbing;
}

.week-event.is-dragging {
  opacity: 0.5;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  pointer-events: none;
}

.event-title {
  font-weight: var(--calendar-font-weight-medium, 500);
  font-size: var(--calendar-week-event-title-font-size, inherit);
  overflow-wrap: break-word;
  word-wrap: break-word;
  word-break: break-word;
  white-space: normal;
  line-height: 1.3;
  flex: 1;
  overflow: hidden;
}

.week-event:hover {
  opacity: 0.9;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.ghost-event {
  opacity: var(--calendar-ghost-event-opacity, 0.5) !important;
  pointer-events: none;
  border: 2px dashed currentColor !important;
}

.current-time-indicator {
  position: absolute;
  left: 0;
  right: 0;
  z-index: var(--calendar-current-time-z-index, 5);
  pointer-events: none;
  display: flex;
  align-items: center;
  transform: translateY(-50%);
}

.time-indicator-circle {
  width: var(--calendar-current-time-circle-size, 12px);
  height: var(--calendar-current-time-circle-size, 12px);
  background-color: var(--calendar-current-time-color, #ea4335);
  border-radius: var(--calendar-border-radius-circle, 50%);
  margin-left: calc(var(--calendar-current-time-circle-size, 12px) / -2);
  flex-shrink: 0;
}

.time-indicator-line {
  flex: 1;
  height: 2px;
  background-color: var(--calendar-current-time-color, #ea4335);
}

/* 
 * Mobile Layout (max-width: 768px)
 * 
 * CRITICAL: Safari/iOS WebKit Grid Layout Bug Fix
 * Issue: On real iOS devices (e.g., iPhone 16 iOS 26.2), the all-day-events-column
 * width does not match the hour-slot column width in week view, causing misalignment.
 * This bug does NOT appear in Chrome desktop mobile emulation because it uses
 * Chromium's rendering engine, not the actual iOS WebKit engine.
 * 
 * Root Cause: Safari/iOS has known issues with CSS Grid column calculations when:
 * - Parent uses calc() with viewport units (e.g., width: calc(100% + 2rem))
 * - Combining flexbox with grid layouts
 * - Dynamic content (all-day events) in grid columns
 * 
 * Related WebKit Bug: #252809 - "Masonry layout is misaligned when viewport width becomes small"
 * 
 * Fix: Force consistent width calculations using:
 * - Explicit box-sizing on all grid elements
 * - min-width: 0, max-width: 100% to prevent overflow
 * - flex-shrink: 1, flex-basis: 0 for flexible sizing
 * - grid-template-columns: repeat(auto-fit, minmax(0, 1fr)) for equal columns
 */
@media (max-width: 768px) {
  .week-event {
    font-size: var(--calendar-week-event-font-size, 8px);
    padding: 1px 2px;
    border-radius: 3px;
    min-height: 0;
    line-height: 1;
    max-width: 100%;
  }

  .week-grid {
    min-height: calc(23 * var(--calendar-pixels-per-hour-week-mobile, 50px));
  }
  
  .time-column {
    width: var(--calendar-time-column-width-mobile, 50px);
  }
  
  .time-slot-label {
    width: var(--calendar-time-column-width-mobile, 50px);
    font-size: 11px;
    padding: 0 var(--calendar-spacing-sm, 10px);
    height: var(--calendar-pixels-per-hour-week-mobile, 50px);
    align-items: flex-start;
    transform: translateY(-9px);
  }
  
  .week-day-number {
    font-size: 18px;
    width: var(--calendar-week-day-number-size-mobile, 32px);
    height: var(--calendar-week-day-number-size-mobile, 32px);
  }
  
  .hour-slot {
    height: var(--calendar-pixels-per-hour-week-mobile, 50px);
  }
  
  .week-event {
    font-size: var(--calendar-week-event-font-size, 8px);
    padding: 1px 2px;
    border-radius: 3px;
    min-height: 0;
    line-height: 1;
    max-width: 100%;
  }
  
  .week-event .event-title {
    font-size: var(--calendar-week-event-title-font-size, 8px);
    line-height: 1;
    margin-bottom: 0;
    white-space: wrap;
    overflow: visible;
    text-overflow: ellipsis;
    max-width: 100%;
    font-weight: var(--calendar-font-weight-medium, 500);
  }
  
  .week-event .event-time {
    display: none;
  }

  .time-header {
    min-height: var(--calendar-pixels-per-hour-week-mobile, 50px);
  }

  /* 
   * Platform-Specific Grid Layout Fixes
   * 
   * ISSUE: Safari/iOS and Chrome/Android handle CSS Grid differently:
   * - Safari/iOS: Doesn't need scrollbar compensation (padding-right: 6px)
   * - Chrome/Android: Needs scrollbar compensation to align properly
   * 
   * SOLUTION: Use browser-specific CSS selectors to apply different fixes
   */
  
  /* UNIVERSAL FIXES (All Mobile Browsers) */
  
  /* FIX 1: Force identical grid column sizing on all grid containers */
  .week-day-headers,
  .week-all-day-events,
  .week-day-columns {
    grid-template-columns: repeat(7, minmax(0, 1fr)) !important;
    display: grid !important;
  }
  
  /* FIX 2: Ensure time-column-spacer matches time-column width exactly */
  .time-column-spacer {
    width: var(--calendar-time-column-width-mobile, 50px) !important;
    flex-shrink: 0 !important;
    min-width: var(--calendar-time-column-width-mobile, 50px) !important;
    max-width: var(--calendar-time-column-width-mobile, 50px) !important;
  }
  
  .time-column {
    width: var(--calendar-time-column-width-mobile, 50px) !important;
    min-width: var(--calendar-time-column-width-mobile, 50px) !important;
    max-width: var(--calendar-time-column-width-mobile, 50px) !important;
  }
  
  /* FIX 3: Force all grid cells to use border-box sizing */
  .all-day-events-column,
  .week-day-column,
  .week-day-header {
    box-sizing: border-box !important;
    -webkit-box-sizing: border-box !important;
  }
  
  /* FIX 4: Prevent any horizontal overflow */
  .week-all-day-container,
  .week-day-headers-container {
    overflow-x: hidden;
  }

  /* FIX 5: Ensure week-all-day-events is a flex container for proper alignment */
  .week-all-day-events {
    display: flex !important;
    flex-wrap: nowrap !important;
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
