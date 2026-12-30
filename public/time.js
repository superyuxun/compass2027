// All times on the board are Taipei times, whatever the device is set to.
// Used by the pages and by the functions. Taiwan has no daylight saving time.
export const TIME_ZONE = 'Asia/Taipei'
export const DAY = 24 * 60 * 60 * 1000

const format = (locale, options) => {
  const formatter = new Intl.DateTimeFormat(locale, { timeZone: TIME_ZONE, ...options })
  return (when) => formatter.format(new Date(when))
}

export const dayKey = format('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }) // 2027-01-31
export const formatTime = format('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) // 09:05
export const formatDay = format('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) // Sun, 31 Jan
export const formatDateTime = (when) => `${formatDay(when)}, ${formatTime(when)}`

export function startOfDay(when) {
  return Date.parse(`${dayKey(when)}T00:00:00+08:00`)
}

export function timeAgo(when, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - when) / 60_000))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)} h ago`
  return `${Math.round(minutes / 1440)} days ago`
}
