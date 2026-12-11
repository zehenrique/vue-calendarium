import { ref, computed } from 'vue';

/**
 * The start time a dragged event gets: the nearest multiple of the step, within the day.
 * @param {number} minutes - Minutes since midnight where the top of the event is
 * @param {number} step - Minutes between allowed start times
 * @returns {{ hour: number, minute: number }}
 */
export function snapDropTime(minutes, step) {
  const latest = Math.floor((24 * 60 - 1) / step) * step;
  const snapped = Math.min(Math.max(Math.round(minutes / step) * step, 0), latest);
  return { hour: Math.floor(snapped / 60), minute: snapped % 60 };
}

/**
 * Composable for drag and drop functionality in calendar views
 */
export function useDragAndDrop() {
  const isDragging = ref(false);
  const draggedEvent = ref(null);
  const dragStartPosition = ref({ x: 0, y: 0 });
  const currentMousePosition = ref({ x: 0, y: 0 });
  const dropTarget = ref(null); // { date, hour, minute }
  // How far down the dragged event is drawn while over the grid, so it shows the time it will get
  const snappedOffsetY = ref(null);

  const dragTransform = computed(() => {
    if (!isDragging.value) return '';
    const deltaX = currentMousePosition.value.x - dragStartPosition.value.x;
    const deltaY = snappedOffsetY.value ?? currentMousePosition.value.y - dragStartPosition.value.y;
    return `translate(${deltaX}px, ${deltaY}px)`;
  });

  /**
   * Start dragging an event
   * @param {Object} event - The calendar event
   * @param {MouseEvent} mouseEvent - The mouse event
   */
  const startDrag = (event, mouseEvent) => {
    isDragging.value = true;
    draggedEvent.value = event;
    dragStartPosition.value = {
      x: mouseEvent.clientX,
      y: mouseEvent.clientY
    };
    currentMousePosition.value = { ...dragStartPosition.value };
    
    // Prevent text selection during drag
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'grabbing';
  };

  /**
   * Update drag position
   * @param {MouseEvent} mouseEvent - The mouse event
   */
  const updateDrag = (mouseEvent) => {
    if (!isDragging.value) return;
    
    currentMousePosition.value = {
      x: mouseEvent.clientX,
      y: mouseEvent.clientY
    };
  };

  /**
   * End dragging
   * @returns {Object|null} - Drop information or null if no valid drop
   */
  const endDrag = () => {
    const result = {
      event: draggedEvent.value,
      dropTarget: dropTarget.value
    };
    cancelDrag();
    return result.dropTarget ? result : null;
  };

  /**
   * Set the drop target
   * @param {Object} target - { date, hour, minute }
   * @param {number} offsetY - Pixels from the event's original position to the target time
   */
  const setDropTarget = (target, offsetY) => {
    dropTarget.value = target;
    snappedOffsetY.value = offsetY;
  };

  /**
   * Clear the drop target
   */
  const clearDropTarget = () => {
    dropTarget.value = null;
    snappedOffsetY.value = null;
  };

  /**
   * Cancel drag operation
   */
  const cancelDrag = () => {
    isDragging.value = false;
    draggedEvent.value = null;
    dragStartPosition.value = { x: 0, y: 0 };
    currentMousePosition.value = { x: 0, y: 0 };
    clearDropTarget();

    // Restore normal cursor and selection
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
  };

  return {
    isDragging,
    draggedEvent,
    dragTransform,
    dropTarget,
    startDrag,
    updateDrag,
    endDrag,
    setDropTarget,
    clearDropTarget,
    cancelDrag
  };
}
