# Drag and drop

Users can move an event to another time or day by dragging it, with a mouse or a finger. Drag and drop is **off by default**.

```js
const calendarApp = createCalendar({
  views: [createViewWeek(), createViewDay()],
  enableDragAndDrop: true,
  onEventDrop: ({ event, originalEvent, dropTarget }) => {
    console.log(`Moved "${event.title}" to ${event.start}`);
  }
});
```

## How it works

1. **Press and hold** an event without moving: half a second with a mouse, one second with a finger. The event follows the pointer, drawn semi-transparent.
2. **Move** to the time you want. The event jumps from one quarter hour to the next, and a dashed outline shows exactly where it will land.
3. **Release.** The event moves to that time.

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
- The new start time is the nearest **quarter hour** to where you dropped the top of the event (15:00, 15:15, 15:30 or 15:45). Change the step with `dragStepMinutes`.
- The date changes when you drop on another day's column in the week view.
- Dropping outside the time grid changes nothing. There is no key to cancel a drag, so to cancel it, drop the event outside the grid.
- The calendar updates the event itself, then calls `onEventUpdate` with the updated event and `onEventDrop` with the details. For a repeating event it first asks which events to move, and reports each stored change as described in [Recurring events](./RECURRING_EVENTS.md#callbacks).

## Drop step

`dragStepMinutes` sets which start times a dragged event can get, from 1 to 60 minutes. The default is 15.

```js
const calendarApp = createCalendar({
  views: [createViewWeek()],
  enableDragAndDrop: true,
  dragStepMinutes: 30   // 15:00, 15:30, 16:00 ...
});
```

## `onEventDrop`

```js
onEventDrop: ({ event, originalEvent, dropTarget }) => { /* ... */ }
```

| Property | Type | Description |
| --- | --- | --- |
| `event` | object | The event after the move, with its new `start` and `end` |
| `originalEvent` | object | The event before the move |
| `dropTarget` | `{ date, hour, minute }` | The new start: a `Temporal.PlainDate`, an hour from 0 to 23 and the minute |
| `scope` | `'this'`, `'following'` or `'all'` | For an occurrence of a repeating event, the user's choice. Not set for other events. |

Use `onEventUpdate` if you only need to save the result. Use `onEventDrop` when you also need to know where it came from, for example to show an "Undo" message.

## Where it works

- **Week and day views.** Events in the month view and in the all-day row cannot be dragged.
- **Mouse and touch.** On touch screens, [hold the event for a second](#on-touch-screens) first.
- **Repeating events.** Dropping an occurrence of a repeating event asks whether to move this event, this and the following events, or all events, before anything changes. **Cancel** leaves it where it was. `onEventDrop` then receives the choice in `scope`. See [Recurring events](./RECURRING_EVENTS.md#changing-one-occurrence-or-many).

## Styling

The dashed outline is filled with the `--calendar-drop-target-bg` colour. See the [theme reference](./THEME_REFERENCE.md).
