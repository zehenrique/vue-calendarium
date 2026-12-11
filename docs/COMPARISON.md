# How vue-calendarium compares

[FullCalendar](https://fullcalendar.io/), [Schedule-X](https://schedule-x.dev/) and [vue-cal](https://github.com/antoniandre/vue-cal) are all good calendars that work with Vue 3. This page helps you pick the one that fits your project.

## Which one fits you?

- **vue-calendarium**: your app uses Vuetify and people will use it on their phones. Touch gestures, event forms and repeating events are ready to use, all free.
- **FullCalendar**: you want a mature, widely used calendar with many views and languages. It also offers resource and timeline views in its paid plan.
- **Schedule-X**: you want a modern calendar with many views that works without a UI library. Extra editing tools come with its paid plan.
- **vue-cal**: you want a free calendar made for Vue, with no other dependencies, resizable events and columns for people or rooms.

## Features

| | vue-calendarium | FullCalendar | Schedule-X | vue-cal |
| --- | --- | --- | --- | --- |
| Price | Free | Free + paid plan | Free + paid plan | Free |
| Views | Month, week, day, year, agenda | Month, week, day, year, list | Month, week, day, year, list, agenda | Month, week, day, year, custom |
| Swipe and pinch-to-zoom | Yes | No | No | No |
| Drag and drop, mouse and touch | Yes | Yes | Paid | Yes |
| Resize events by dragging | No | Yes | Paid | Yes |
| Form to create and edit events | Yes | No | Paid | No |
| Repeating events | Yes | Yes | Yes | No |
| iCalendar (`.ics`) files | Import and export | Import | Import | No |
| Columns for people or rooms | No | Paid | Paid | Yes |
| Languages | 4 | About 80 | 37 | 49 |
| Works without a UI library | No, needs Vuetify | Yes | Yes | Yes |

"Yes" includes free official plugins. "No" means it isn't built in, but you may be able to add it yourself. The paid plans start at $480 for [FullCalendar](https://fullcalendar.io/pricing) and €479 a year plus VAT for [Schedule-X](https://schedule-x.dev/premium).

## Before you choose vue-calendarium

- It needs Vuetify 4 and vue-i18n.
- It speaks English, Portuguese, Spanish and Chinese, uses 24-hour times and starts the week on Monday.
- It's a new project, so its community is still small.

## Try it

Open the [live demo](https://zehenrique.github.io/vue-calendarium/) on your phone: swipe between weeks, pinch to zoom, or hold an event for a second to drag it.

---

Checked in December 2026 with vue-calendarium 2.0.3, FullCalendar 7.1.5, Schedule-X 4.9.2 and vue-cal 5.0.1-rc.46. Features and prices change, so check each project's website. Spotted a mistake? [Let us know](https://github.com/zehenrique/vue-calendarium/issues).
