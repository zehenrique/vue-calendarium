# Drag and drop

Users can move an event to another time or day by dragging it, with a mouse or a finger. Drag and drop is **off by default**.

```js
const calendarApp = createCalendar({
  views: [createViewWeek(), createViewDay()],
  enableDragAndDrop: true,
  onEventDrop: ({ event, originalEvent, dropTarget }) => {
    console.log(`Moved "${event.title}" to ${dropTarget.date} at ${dropTarget.hour}:00`);
  }
});
```

## How it works

1. **Press and hold** an event without moving: half a second with a mouse, one second with a finger. The event follows the pointer, drawn semi-transparent.
2. **Move** over the time slot you want. The hour slot under the pointer is highlighted.
3. **Release.** The event moves to that slot.

A quick click or tap still opens the event's details. After a drag, no details dialog opens.

If you move more than a few pixels before the time has passed, the press is cancelled and nothing is dragged. This keeps normal clicks, scrolling and swiping from starting a drag by accident.

## On touch screens

- Moving your finger straight away still [swipes](./MOBILE.md#swipe-to-navigate) or scrolls, even when it starts on an event.
- When the drag starts, phones that support it vibrate briefly. From then on the grid does not scroll or swipe under your finger.
- Hold the event near the top or bottom of the grid to scroll to other hours.
- Letting go without moving leaves the event where it was. Touching with a second finger cancels the drag.
- A drag stays within the week or day on screen.

## What gets moved

- The event keeps its **duration**: dropping a one-hour event on 15:00 gives 15:00 to 16:00.
- The new start time is the **start of the hour** you dropped it on, so events snap to full hours (15:00, not 15:20). The original minutes are not kept.
- The date changes when you drop on another day's column in the week view.
- Dropping outside the time grid changes nothing. There is no key to cancel a drag, so to cancel it, drop the event outside the grid.
- The calendar updates the event itself, then calls `onEventUpdate` with the updated event and `onEventDrop` with the details. For a repeating event it first asks which events to move, and reports each stored change as described in [Recurring events](./RECURRING_EVENTS.md#callbacks).

## `onEventDrop`

```js
onEventDrop: ({ event, originalEvent, dropTarget }) => { /* ... */ }
```

| Property | Type | Description |
| --- | --- | --- |
| `event` | object | The event after the move, with its new `start` and `end` |
| `originalEvent` | object | The event before the move |
| `dropTarget` | `{ date, hour }` | The slot it was dropped on: a `Temporal.PlainDate` and an hour from 0 to 23 |
| `scope` | `'this'`, `'following'` or `'all'` | For an occurrence of a repeating event, the user's choice. Not set for other events. |

Use `onEventUpdate` if you only need to save the result. Use `onEventDrop` when you also need to know where it came from, for example to show an "Undo" message.

## Where it works

- **Week and day views.** Events in the month view and in the all-day row cannot be dragged.
- **Mouse and touch.** On touch screens, [hold the event for a second](#on-touch-screens) first.
- **Repeating events.** Dropping an occurrence of a repeating event asks whether to move this event, this and the following events, or all events, before anything changes. **Cancel** leaves it where it was. `onEventDrop` then receives the choice in `scope`. See [Recurring events](./RECURRING_EVENTS.md#changing-one-occurrence-or-many).

## Styling

The highlighted slot uses the `--calendar-drop-target-bg` variable. See the [theme reference](./THEME_REFERENCE.md).
