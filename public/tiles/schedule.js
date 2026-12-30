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

const startTime = (event) => (event.allDay ? 'All day' : formatTime(event.start))

// One line of the timetable: time, title, then place and end time.
function row(event, time = startTime(event)) {
  const end = event.allDay ? 'all day' : `until ${formatTime(event.end)}`
  return el('li', {},
    el('p', { class: 'time' }, time),
    el('p', { class: 'text' }, event.title),
    el('div', { class: 'quiet' },
      el('p', { class: 'place' }, event.location),
      el('p', { class: 'end' }, end)))
}

const rows = (events, style, time) => el('ul', { class: `rows ${style}` }, ...events.map((e) => row(e, time)))

// Days the visitor has opened, so the refresh every minute doesn't close them.
const openDays = new Set()

function weekDay(day, events) {
  const details = el('details', {},
    el('summary', {}, `${formatDay(events[0].start)} (${events.length})`),
    rows(events, ''))
  details.open = openDays.has(day)
  details.addEventListener('toggle', () => details.open ? openDays.add(day) : openDays.delete(day))
  return details
}

export default {
  title: 'Schedule',

  async draw(box, { getData, isScreen }) {
    const { items } = await getData('schedule')
    const { past, now, next, later, week } = splitSchedule(items, Date.now())

    // On a busy day, the finished events are the first to leave the big screen.
    const done = rows(past, 'past')
    for (const item of done.children) item.classList.add('drop')
    box.append(done)

    box.append(now.length
      ? rows(now, 'now trim', 'Now')
      : el('p', { class: 'rows nothing' }, 'Nothing on right now.'))

    const coming = [...next, ...later]
    if (coming.length === 0) box.append(el('p', { class: 'quiet' }, 'Nothing coming up.'))
    else if (week.includes(coming[0])) box.append(el('h3', {}, `Next, ${formatDay(coming[0].start)}`))
    box.append(rows(coming, 'trim'))
    if (isScreen) return

    box.append(el('h3', {}, 'Week ahead'))
    if (week.length === 0) box.append(el('p', { class: 'quiet' }, 'Nothing in the week ahead.'))
    for (const day of new Set(week.map((e) => dayKey(e.start)))) {
      box.append(weekDay(day, week.filter((e) => dayKey(e.start) === day)))
    }
  },
}
