import assert from 'node:assert/strict'
import { test } from 'node:test'

process.env.TZ = 'America/Los_Angeles' // pretend the device is far from Taipei
const { dayKey, formatDateTime, formatTime, startOfDay } = await import('../public/time.js')
const { splitSchedule } = await import('../public/tiles/schedule.js')

const event = (title, start, end, allDay = false) => ({ title, start: `${start}:00+08:00`, end: `${end}:00+08:00`, allDay })
const titles = (events) => events.map((e) => e.title)

test('times and days are Taipei times on any device', () => {
  assert.equal(dayKey('2027-01-04T16:00:00Z'), '2027-01-05')
  assert.equal(formatTime('2027-01-04T16:05:00Z'), '00:05')
  // Browsers and Node disagree about commas, so ignore them.
  assert.equal(formatDateTime('2027-01-04T16:05:00Z').replaceAll(',', ''), 'Tue 5 Jan 00:05')
  assert.equal(startOfDay('2027-01-04T17:00:00Z'), Date.parse('2027-01-04T16:00:00Z'))
})

test('the schedule splits into now, next, later and week at Taipei midnight', () => {
  const events = [
    event('late party', '2027-01-04T22:00', '2027-01-05T01:00'),
    event('all day', '2027-01-05T00:00', '2027-01-06T00:00', true),
    event('breakfast', '2027-01-05T08:00', '2027-01-05T09:00'),
    event('also at 8', '2027-01-05T08:00', '2027-01-05T10:00'),
    event('dinner', '2027-01-05T18:00', '2027-01-05T19:00'),
    event('tomorrow', '2027-01-06T00:00', '2027-01-06T01:00'),
  ]
  const split = splitSchedule(events, Date.parse('2027-01-05T00:30:00+08:00'))
  assert.deepEqual(titles(split.past), [])
  assert.deepEqual(titles(split.now), ['late party', 'all day'])
  assert.deepEqual(titles(split.next), ['breakfast', 'also at 8'])
  assert.deepEqual(titles(split.later), ['dinner'])
  assert.deepEqual(titles(split.week), ['tomorrow'])
  const lunchtime = splitSchedule(events, Date.parse('2027-01-05T12:00:00+08:00'))
  assert.deepEqual(titles(lunchtime.past), ['breakfast', 'also at 8'])
})

test('an empty schedule works', () => {
  assert.deepEqual(splitSchedule([], Date.now()), { past: [], now: [], next: [], later: [], week: [] })
})
