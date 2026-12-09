# vue-calendarium vs FullCalendar, Schedule-X and vue-cal

All four are calendar components you can use in a Vue 3 app. The short version: **vue-calendarium is completely free and made for phones, with swipe, pinch-to-zoom and drag and drop by finger built in**. None of the other three include swipe or pinch-to-zoom. The others do some things better, and this page says which.

Checked in December 2026 against vue-calendarium 2.0.3, [FullCalendar](https://fullcalendar.io/) 7.1.5, [Schedule-X](https://schedule-x.dev/) 4.9.2 and [vue-cal](https://github.com/antoniandre/vue-cal) 5.0.1-rc.46 (the Vue 3 version, still a release candidate, installed with `vue-cal@next`).

## Which one to pick

| Pick | When |
| --- | --- |
| **vue-calendarium** | Your app uses Vuetify, people will use it on phones, and you want gestures, drag and drop, event forms and repeating events ready to use, at no cost |
| **FullCalendar** | You need many languages, resizing events, or (paid) resource and timeline views |
| **Schedule-X** | You mostly display events and want many views, or you are happy to pay for editing |
| **vue-cal** | You want free dragging, resizing and drag-to-create with no other dependencies, and will build your own forms |

## Price

| | vue-calendarium | FullCalendar | Schedule-X | vue-cal |
| --- | --- | --- | --- | --- |
| Free version | Everything, MIT | Standard, MIT | Core, MIT | Everything, MIT |
| Paid version | None | Premium, from $480 | Premium, from €479 a year plus VAT | None |
| What is paid | Nothing | Timeline and resource views, print layout | Drag and drop, resize, drag-to-create, the event form, resource views | Nothing |

## Phones and touch

| | vue-calendarium | FullCalendar | Schedule-X | vue-cal |
| --- | --- | --- | --- | --- |
| Swipe to the next or previous day, week or month | **Built in** | Not built in | Not built in | Not built in |
| Pinch to zoom the hours | **Built in** | Not built in | Not built in | Not built in |
| Drag an event with a finger | Yes, press and hold | Yes, press and hold | Paid | Yes, press and hold |

With vue-calendarium the page follows your finger as you swipe, and a pinch keeps the time under your fingers in place. To move an event, hold it for a second and drag it; moving sooner still swipes or scrolls, so the gestures don't get in each other's way. See [Mobile and touch gestures](./MOBILE.md), or open the [live demo](https://zehenrique.github.io/vue-calendarium/) on your phone.

## Creating and editing events

| | vue-calendarium | FullCalendar | Schedule-X | vue-cal |
| --- | --- | --- | --- | --- |
| Event details dialog | Built in | Build your own | Built in, free plugin | Build your own |
| Create and edit form | **Built in, free** | Build your own | Paid | Build your own |
| Drag and drop with a mouse | Yes, to full hours | Yes | Paid | Yes |
| Resize an event by dragging | No | Yes | Paid | Yes |
| Create an event by dragging | No, click a time slot | Yes | Paid | Yes |

## Repeating events

| | vue-calendarium | FullCalendar | Schedule-X | vue-cal |
| --- | --- | --- | --- | --- |
| Repeat rules (RRULE) | Built in | Free plugin (daily and weekly repeats are built in) | Free plugin | Not built in |
| Form to set how an event repeats | **Built in, free** | Build your own | Paid | Not built in |
| Edit "this", "this and following" or "all events" | Built in | Build your own | Not documented | Not built in |

## Views, languages and files

| | vue-calendarium | FullCalendar | Schedule-X | vue-cal |
| --- | --- | --- | --- | --- |
| Views | Month, week, day | Month, week, day, list, year | Month, week, day, agenda, list, year | Month, week, day, custom number of days, year |
| Columns for people or rooms | No | Paid | Paid | Yes |
| Languages | 2 (English, Portuguese) | About 80 | 37 | 49 |
| Dark theme | Yes | Yes | Yes | Yes |
| Import iCalendar (`.ics`) | Built in | Free plugin | Free plugin | Not built in |
| Export iCalendar (`.ics`) | Built in | Not built in | Not built in | Not built in |
| UI library required | Vuetify 4 | None | None | None |

## Where vue-calendarium falls short

- Events cannot be resized by dragging, and a dropped event snaps to the full hour.
- There are only month, week and day views, and no columns for people or rooms.
- Only English and Portuguese, 24-hour times, and weeks that start on Monday.
- It needs Vuetify 4 and vue-i18n.
- It is new, so its community is much smaller than FullCalendar's.

Missing something you need? [Open a feature request](https://github.com/zehenrique/vue-calendarium/issues).

## How this was checked

Facts come from each project's documentation and published npm package. "Not built in" means we found it in neither; you may be able to add it yourself or with third-party code. Paid Schedule-X packages were judged from their documentation only. Prices and features change, so check the official pages before you decide, and [tell us](https://github.com/zehenrique/vue-calendarium/issues) if something here is out of date.

- FullCalendar: [pricing](https://fullcalendar.io/pricing), [license](https://fullcalendar.io/license), [touch support](https://fullcalendar.io/docs/touch), [recurring events](https://fullcalendar.io/docs/recurring-events), [iCalendar](https://fullcalendar.io/docs/icalendar), [dark mode](https://fullcalendar.io/docs/color-palettes)
- Schedule-X: [premium](https://schedule-x.dev/premium), [version 4 changes](https://schedule-x.dev/blog/schedule-x-v4), [views](https://schedule-x.dev/docs/calendar/views), [languages](https://schedule-x.dev/docs/calendar/language), [recurrence](https://schedule-x.dev/docs/calendar/plugins/recurrence), [event form](https://schedule-x.dev/docs/calendar/plugins/interactive-event-modal), [iCalendar](https://schedule-x.dev/docs/calendar/plugins/ical)
- vue-cal: [repository](https://github.com/antoniandre/vue-cal), [npm package](https://www.npmjs.com/package/vue-cal/v/5.0.1-rc.46)
