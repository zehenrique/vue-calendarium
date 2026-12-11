import { onBeforeUnmount } from 'vue';

const HOLD_MS = 1000;
// The swipe gesture starts at 8px, so any movement that could swipe cancels the hold first
const MOVE_TOLERANCE_PX = 8;
const EDGE_PX = 48;
const SCROLL_STEP_PX = 8;

/**
 * Drag an event with a finger: hold it still for a second, then move it.
 * A finger that moves sooner scrolls or swipes as usual.
 * Emits the same drag events as the mouse handlers of the week and day views.
 */
export function useTouchDrag({ isEnabled, scrollContainer, getDate, emit }) {
  let press = null;
  let frame = null;

  const pointer = (x, y) => ({ clientX: x, clientY: y, preventDefault() {} });

  function follow() {
    const { x, y } = press.finger;
    // The dragged event scrolls with the grid, so add the distance scrolled to keep it under the finger
    emit('event-drag-move', pointer(x, y + scrollContainer.value.scrollTop - press.startScrollTop));
    // Until the finger moves there is no drop target, so releasing leaves the event where it was
    if (!press.moved) return;

    const slot = document.elementFromPoint(x, y)?.closest('[data-slot]');
    if (!slot || !scrollContainer.value.contains(slot)) {
      emit('slot-drag-leave');
      return;
    }
    const [column, hour] = slot.dataset.slot.split('-').map(Number);
    const { top, height } = slot.getBoundingClientRect();
    emit('slot-drag-over', getDate(column), hour + (y - top) / height);
  }

  // Scroll the grid while the finger is near its top or bottom, to reach hours that are off screen
  function autoScroll() {
    const container = scrollContainer.value;
    const { top, bottom } = container.getBoundingClientRect();
    const { y } = press.finger;
    const step = y < top + EDGE_PX ? -SCROLL_STEP_PX : y > bottom - EDGE_PX ? SCROLL_STEP_PX : 0;
    if (step && press.moved) {
      const before = container.scrollTop;
      container.scrollTop += step;
      if (container.scrollTop !== before) follow();
    }
    frame = requestAnimationFrame(autoScroll);
  }

  function finish({ drop }) {
    if (!press) return;
    const { dragging, timer } = press;
    press = null;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    window.removeEventListener('touchstart', onOtherFinger, true);
    if (!dragging) return;
    if (!drop) emit('slot-drag-leave');
    emit('event-drag-end');
  }

  // A second finger means a pinch, not a drag
  function onOtherFinger(touchEvent) {
    if (touchEvent.touches.length > 1) finish({ drop: false });
  }

  function onTouchStart(event, touchEvent) {
    finish({ drop: false });
    if (!isEnabled() || event.isGhost || touchEvent.touches.length > 1) return;

    const { clientX: x, clientY: y } = touchEvent.touches[0];
    press = { x, y, finger: { x, y }, dragging: false, moved: false };
    const grabOffsetPx = y - touchEvent.currentTarget.getBoundingClientRect().top;
    press.timer = setTimeout(() => {
      press.dragging = true;
      press.startScrollTop = scrollContainer.value.scrollTop;
      navigator.vibrate?.(30);
      emit('event-drag-start', event, pointer(x, y), grabOffsetPx);
      frame = requestAnimationFrame(autoScroll);
    }, HOLD_MS);
    window.addEventListener('touchstart', onOtherFinger, true);
  }

  function onTouchMove(touchEvent) {
    if (!press) return;
    const { clientX: x, clientY: y } = touchEvent.touches[0];
    const hasMoved = Math.hypot(x - press.x, y - press.y) >= MOVE_TOLERANCE_PX;

    if (!press.dragging) {
      if (hasMoved) finish({ drop: false });
      return;
    }

    if (touchEvent.cancelable) touchEvent.preventDefault(); // keeps the grid still under the finger
    press.finger = { x, y };
    press.moved ||= hasMoved;
    follow();
  }

  function onTouchEnd(touchEvent) {
    // No click after a drag, so the details dialog stays closed
    if (press?.dragging && touchEvent.cancelable) touchEvent.preventDefault();
    finish({ drop: true });
  }

  // Android opens a context menu on a long press, which would end the touch
  function onContextMenu(mouseEvent) {
    if (press) mouseEvent.preventDefault();
  }

  const onTouchCancel = () => finish({ drop: false });

  onBeforeUnmount(onTouchCancel);

  return { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel, onContextMenu };
}
