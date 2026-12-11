import { ref, computed } from 'vue';
import { createEventsService } from '../services/EventsService.js';
import { createCalendarsService } from '../services/CalendarsService.js';
import { Temporal } from '@js-temporal/polyfill';
import { toPlainDateTimeString } from './dateTime.js';
import { VIEW_STEPS } from './views.js';

/**
 * Create a calendar instance
 * 
 * @param {Object} config - Calendar configuration
 * @param {Array} config.views - Array of view objects (from createViewDay, createViewWeek, createViewMonth,
 *   createViewYear, createViewAgenda). Day, week and month are always offered; year and agenda only when listed
 * @param {String} config.defaultView - Default view name ('day', 'week', 'month', 'year', or 'agenda')
 * @param {Array} config.events - Initial events array
 * @param {Array} config.calendars - Initial calendars array
 * @param {String} config.locale - Locale for internationalization ('en-US', 'pt-PT', 'es-ES', 'zh-CN')
 * @param {Object} config.selectedDate - Initial selected date (Temporal.PlainDate)
 * @param {Boolean} config.enableModals - Enable/disable modals (default: true)
 * @param {Boolean} config.enableMobileSidebar - Enable/disable mobile sidebar (default: true)
 * @param {Boolean} config.enableDesktopSidebar - Enable/disable the desktop sidebar with the small month and the calendars (default: true)
 * @param {Boolean} config.sidebarOpen - Whether the desktop sidebar starts open (default: open, unless the calendar is narrower than 1024px)
 * @param {'header'|'sidebar'} config.mobileViewSelectorPlacement - Where the view selector is shown on mobile (default: 'sidebar')
 * @param {Boolean} config.enableSwipeGestures - Enable/disable mobile swipe gestures (default: true)
 * @param {Boolean} config.enablePinchToZoom - Enable/disable pinch-to-zoom on mobile (default: true)
 * @param {Boolean} config.enableCurrentTimeIndicator - Enable/disable the current time indicator (default: true)
 * @param {Boolean} config.enableDragAndDrop - Enable/disable moving events by dragging in the week and day views (default: false)
 * @param {Number} config.dragStepMinutes - A dragged event starts on a multiple of this many minutes, 1 to 60 (default: 15)
 * @param {Function} config.onEventClick - Callback when event is clicked
 * @param {Function} config.onDateChange - Callback when date changes
 * @param {Function} config.onViewChange - Callback when view changes
 * @param {Function} config.onEventCreate - Callback when event is created
 * @param {Function} config.onEventUpdate - Callback when event is updated
 * @param {Function} config.onEventDelete - Callback when event is deleted
 * @param {Function} config.onEventCreateRequest - Callback when event create is requested (modals disabled)
 * 
 * @returns {Object} Calendar instance with methods and services
 * @returns {Function} .showGhostEvent - Show a ghost event (preview) on the calendar
 * @returns {Function} .updateGhostEvent - Update the currently displayed ghost event
 * @returns {Function} .hideGhostEvent - Hide the currently displayed ghost event
 * @returns {Object} .ghostEvent - Computed property containing current ghost event or null
 */
export function createCalendar(config = {}) {
  // Helper to get current date (respects test mode)
  const _getCurrentDate = () => {
    if (typeof window !== 'undefined' && window.__CALENDAR_TEST_NOW__) {
      // Parse test date string to Temporal.PlainDateTime then convert to PlainDate
      const testDateTime = Temporal.PlainDateTime.from(window.__CALENDAR_TEST_NOW__);
      return testDateTime.toPlainDate();
    }
    return Temporal.Now.plainDateISO();
  };

  // Extract configuration
  const {
    views = [],
    defaultView = 'month',
    events = [],
    calendars = [],
    locale = 'en-US',
    selectedDate,
    enableModals = true,
    enableMobileSidebar = true,
    enableDesktopSidebar = true,
    sidebarOpen,
    mobileViewSelectorPlacement = 'sidebar',
    enableSwipeGestures = true,
    enablePinchToZoom = true,
    enableCurrentTimeIndicator = true,
    enableDragAndDrop = false,
    dragStepMinutes = 15,
    onEventClick,
    onDateChange,
    onViewChange,
    onEventCreate,
    onEventUpdate,
    onEventDelete,
    onEventCreateRequest,
    onEventDrop
  } = config;

  // Validate views
  if (views.length === 0) {
    throw new Error('At least one view must be provided. Use createViewDay(), createViewWeek(), or createViewMonth()');
  }

  // Create services
  const calendarsService = createCalendarsService(calendars);
  const eventsService = createEventsService(events, { calendarExists: id => Boolean(calendarsService.get(id)) });

  // Reactive state
  const currentView = ref(defaultView);
  const currentDate = ref(selectedDate !== undefined ? selectedDate : _getCurrentDate());
  const modalsEnabled = ref(enableModals);
  const mobileSidebarEnabled = ref(enableMobileSidebar);
  const desktopSidebarEnabled = ref(enableDesktopSidebar);
  // null until the calendar is on screen, which then opens it unless it is narrow
  const desktopSidebarOpen = ref(typeof sidebarOpen === 'boolean' ? sidebarOpen : null);
  const mobileViewSelectorPlacementRef = ref(mobileViewSelectorPlacement);
  const swipeGesturesEnabled = ref(enableSwipeGestures);
  const pinchToZoomEnabled = ref(enablePinchToZoom);
  const currentTimeIndicatorEnabled = ref(enableCurrentTimeIndicator);
  const dragAndDropEnabled = ref(enableDragAndDrop);
  const currentLocale = ref(locale);

  // Available views
  const availableViews = ref(views);

  // Ghost event state (for external control)
  const ghostEvent = ref(null);

  // Computed properties
  const visibleEvents = computed(() => {
    const visibleCalendarIds = calendarsService.getVisible().map(c => c.id);
    // Directly access the reactive ref array and map to objects
    const allEvents = eventsService._events.value.map(e => e.toObject());
    return allEvents.filter(e => visibleCalendarIds.includes(e.calendarId));
  });

  // Methods
  const setView = (viewName) => {
    const view = views.find(v => v.name === viewName);
    if (view) {
      currentView.value = viewName;
    } else {
      console.warn(`View "${viewName}" not found in available views`);
    }
  };

  const setDate = (date) => {
    currentDate.value = date;
  };

  const setLocale = (newLocale) => {
    currentLocale.value = newLocale;
  };

  const goToToday = () => {
    currentDate.value = _getCurrentDate();
  };

  const getStep = () => VIEW_STEPS[currentView.value] ?? VIEW_STEPS.day;

  const goToNext = () => {
    currentDate.value = currentDate.value.add(getStep());
  };

  const goToPrevious = () => {
    currentDate.value = currentDate.value.subtract(getStep());
  };

  // Ghost event methods (for external control when modals are disabled)
  // Ghost event dates accept the same formats as events
  const withPlainDates = (eventData) => ({
    ...eventData,
    ...('start' in eventData ? { start: toPlainDateTimeString(eventData.start) } : {}),
    ...('end' in eventData ? { end: toPlainDateTimeString(eventData.end) } : {})
  });

  const showGhostEvent = (eventData) => {
    ghostEvent.value = {
      ...withPlainDates(eventData),
      id: eventData.id || 'ghost-event',
      isGhost: true
    };
  };

  const updateGhostEvent = (eventData) => {
    if (ghostEvent.value) {
      ghostEvent.value = {
        ...ghostEvent.value,
        ...withPlainDates(eventData),
        isGhost: true
      };
    }
  };

  const hideGhostEvent = () => {
    ghostEvent.value = null;
  };

  // Desktop sidebar, also shown and hidden by the header's menu button
  const setSidebarOpen = (open) => {
    desktopSidebarOpen.value = Boolean(open);
  };

  const toggleSidebar = () => {
    desktopSidebarOpen.value = !desktopSidebarOpen.value;
  };

  // Return calendar instance
  return {
    // Services
    eventsService,
    calendarsService,

    // State
    currentView: computed(() => currentView.value),
    currentDate: computed(() => currentDate.value),
    locale: computed(() => currentLocale.value),
    enableModals: computed(() => modalsEnabled.value),
    enableMobileSidebar: mobileSidebarEnabled,
    enableDesktopSidebar: desktopSidebarEnabled,
    mobileViewSelectorPlacement: mobileViewSelectorPlacementRef,
    enableSwipeGestures: computed(() => swipeGesturesEnabled.value),
    enablePinchToZoom: computed(() => pinchToZoomEnabled.value),
    enableCurrentTimeIndicator: computed(() => currentTimeIndicatorEnabled.value),
    enableDragAndDrop: computed(() => dragAndDropEnabled.value),
    dragStepMinutes: Number.isInteger(dragStepMinutes) && dragStepMinutes >= 1 && dragStepMinutes <= 60 ? dragStepMinutes : 15,
    views: computed(() => availableViews.value),
    visibleEvents,
    ghostEvent: computed(() => ghostEvent.value),
    sidebarOpen: computed(() => Boolean(desktopSidebarOpen.value)),

    // Methods
    setView,
    setDate,
    setLocale,
    goToToday,
    goToNext,
    goToPrevious,
    showGhostEvent,
    updateGhostEvent,
    hideGhostEvent,
    setSidebarOpen,
    toggleSidebar,

    // Callbacks
    callbacks: {
      onEventClick,
      onDateChange,
      onViewChange,
      onEventCreate,
      onEventUpdate,
      onEventDelete,
      onEventCreateRequest,
      onEventDrop
    },

    // Internal refs (for component binding)
    _refs: {
      currentView,
      currentDate,
      currentLocale,
      modalsEnabled,
      mobileSidebarEnabled,
      desktopSidebarEnabled,
      desktopSidebarOpen,
      swipeGesturesEnabled,
      pinchToZoomEnabled,
      currentTimeIndicatorEnabled,
      dragAndDropEnabled,
      ghostEvent
    }
  };
}

export default createCalendar;
