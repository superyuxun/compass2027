import { el } from '../helpers.js'
import { DAY, dayKey, formatDay, formatTime, startOfDay } from '../time.js'

// Sorts events into what is on now, what is next, later today and the week ahead.
export function splitSchedule(events, now) {
  const today = dayKey(now)
  const started = (e) => Date.parse(e.start) <= now
  const upcoming = events.filter((e) => !started(e))
  const next = upcoming.filter((e) => Date.parse(e.start) === Date.parse(upcoming[0].start))
  const weekEnd = startOfDay(now) + 8 * DAY
  return {
    now: events
      .filter((e) => started(e) && Date.parse(e.end) > now)
      .sort((a, b) => a.allDay - b.allDay), // all-day events last
    next,
    later: upcoming.filter((e) => !next.includes(e) && dayKey(e.start) === today),
    week: upcoming.filter((e) => dayKey(e.start) !== today && Date.parse(e.start) < weekEnd),
  }
}

// Days the visitor has opened, so the refresh every minute doesn't close them.
const openDays = new Set()

function weekDay(day, events) {
  const details = el('details', {},
    el('summary', {}, `${formatDay(events[0].start)} (${events.length})`),
    el('ul', { class: 'events' }, ...events.map((e) => eventItem(e, Date.parse(e.start)))))
  details.open = openDays.has(day)
  details.addEventListener('toggle', () => details.open ? openDays.add(day) : openDays.delete(day))
  return details
}

function eventItem(event, now) {
  const started = Date.parse(event.start) <= now
  const needsDay = !started && dayKey(event.start) !== dayKey(now)
  const time = event.allDay ? 'All day' : `${formatTime(event.start)}–${formatTime(event.end)}`
  const when = needsDay ? `${formatDay(event.start)}, ${time}` : time
  return el('li', {},
    el('p', { class: 'quiet' }, when),
    el('p', { class: 'text' }, event.title),
    ...(event.location ? [el('p', { class: 'quiet place' }, event.location)] : []))
}

function group(title, events, now, emptyText, style = '') {
  const content = events.length
    ? el('ul', { class: `events trim ${style}` }, ...events.map((e) => eventItem(e, now)))
    : el('p', { class: 'quiet' }, emptyText)
  return [el('h3', {}, title), content]
}

export default {
  title: 'Schedule',

  async draw(box, { getData, isScreen }) {
    const { items } = await getData('schedule')
    const now = Date.now()
    const split = splitSchedule(items, now)
    box.append(
      ...group('Now', split.now, now, 'Nothing on right now.', 'main'),
      ...group('Next', split.next, now, 'Nothing coming up.', 'main'),
      ...group('Later today', split.later, now, 'Nothing else today.', 'optional'),
    )
    if (isScreen) return

    box.append(el('h3', {}, 'Week ahead'))
    if (split.week.length === 0) box.append(el('p', { class: 'quiet' }, 'Nothing in the week ahead.'))
    for (const day of new Set(split.week.map((e) => dayKey(e.start)))) {
      box.append(weekDay(day, split.week.filter((e) => dayKey(e.start) === day)))
    }
  },
}
