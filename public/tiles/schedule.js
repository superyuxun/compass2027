import { el } from '../helpers.js'
import { DAY, dayKey, formatDay, formatTime, startOfDay } from '../time.js'

// Sorts events into what is over, on now, what is next, later today and the week ahead.
export function splitSchedule(events, now) {
  const today = dayKey(now)
  const started = (e) => Date.parse(e.start) <= now
  const upcoming = events.filter((e) => !started(e))
  const next = upcoming.filter((e) => Date.parse(e.start) === Date.parse(upcoming[0].start))
  const weekEnd = startOfDay(now) + 8 * DAY
  return {
    past: events.filter((e) => Date.parse(e.end) <= now && dayKey(e.start) === today),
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
    ? el('ul', { class: `events ${style}` }, ...events.map((e) => eventItem(e, now)))
    : el('p', { class: 'quiet' }, emptyText)
  return [el('h3', {}, title), content]
}

// One line of the big screen's timetable: time, title, place.
function row(time, event, extra = '') {
  return el('li', {},
    el('p', { class: 'time' }, time),
    el('p', { class: 'text' }, event.title),
    el('div', { class: 'quiet' },
      el('p', { class: 'place' }, event.location),
      ...(extra ? [el('p', {}, extra)] : [])))
}

// The big screen shows the day as one timetable with "now" lit up.
function drawTimetable(box, { past, now, next, later, week }) {
  const startTime = (e) => (e.allDay ? 'All day' : formatTime(e.start))
  const coming = [...next, ...later]
  const nextIsToday = coming.length > 0 && !week.includes(coming[0])

  // On a busy day, the finished events are the first to go.
  const done = past.map((e) => row(startTime(e), e))
  for (const item of done) item.classList.add('drop')
  box.append(el('ul', { class: 'rows past' }, ...done))

  box.append(now.length
    ? el('ul', { class: 'rows now trim' }, ...now.map((e) =>
      row('Now', e, e.allDay ? 'all day' : `until ${formatTime(e.end)}`)))
    : el('p', { class: 'rows nothing' }, 'Nothing on right now.'))

  if (coming.length === 0) box.append(el('p', { class: 'quiet' }, 'Nothing coming up.'))
  else if (!nextIsToday) box.append(el('h3', {}, `Next, ${formatDay(coming[0].start)}`))
  box.append(el('ul', { class: 'rows trim' }, ...coming.map((e) => row(startTime(e), e))))
}

export default {
  title: 'Schedule',

  async draw(box, { getData, isScreen }) {
    const { items } = await getData('schedule')
    const now = Date.now()
    const split = splitSchedule(items, now)
    if (isScreen) return drawTimetable(box, split)

    box.append(
      ...group('Now', split.now, now, 'Nothing on right now.', 'main'),
      ...group('Next', split.next, now, 'Nothing coming up.', 'main'),
      ...group('Later today', split.later, now, 'Nothing else today.'),
    )

    box.append(el('h3', {}, 'Week ahead'))
    if (split.week.length === 0) box.append(el('p', { class: 'quiet' }, 'Nothing in the week ahead.'))
    for (const day of new Set(split.week.map((e) => dayKey(e.start)))) {
      box.append(weekDay(day, split.week.filter((e) => dayKey(e.start) === day)))
    }
  },
}
