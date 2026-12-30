// Reads one private Google Calendar with a service account.
import { createSign } from 'node:crypto'
import { DAY, startOfDay } from '../public/time.js'

const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const SCOPE = 'https://www.googleapis.com/auth/calendar.events.readonly'

async function askGoogle(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(5000) })
  if (!response.ok) throw new Error(`Google answered ${response.status}`)
  return response.json()
}

async function getToken() {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
    iss: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    scope: SCOPE,
    aud: TOKEN_URL,
    iat: now,
    exp: now + 600,
  })}`
  // The key may be pasted with real line breaks or with \n written out.
  const key = process.env.GOOGLE_PRIVATE_KEY.replace(/^"|"$/g, '').replaceAll('\\n', '\n')
  const signature = createSign('RSA-SHA256').update(unsigned).sign(key, 'base64url')
  const answer = await askGoogle(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${signature}`,
    }),
  })
  return answer.access_token
}

// Keeps only title, time and location. Private events are dropped here.
export function cleanEvents(events) {
  const time = (t) => (t.date ? `${t.date}T00:00:00+08:00` : t.dateTime)
  return events
    .filter((e) => e.status !== 'cancelled' && !['private', 'confidential'].includes(e.visibility))
    .map((e) => ({
      title: e.summary || '(No title)',
      location: e.location || '',
      start: time(e.start),
      end: time(e.end),
      allDay: Boolean(e.start.date),
    }))
}

export async function readCalendar(now = Date.now()) {
  const token = await getToken()
  const today = startOfDay(now)
  const events = []
  let pageToken = ''
  do {
    const query = new URLSearchParams({
      singleEvents: 'true', // expands recurring events
      orderBy: 'startTime',
      timeMin: new Date(today).toISOString(),
      timeMax: new Date(today + 8 * DAY).toISOString(),
      timeZone: 'Asia/Taipei',
      maxResults: '250',
      // Descriptions and guests are never even requested.
      fields: 'nextPageToken,items(summary,location,start,end,status,visibility)',
      ...(pageToken && { pageToken }),
    })
    const calendar = encodeURIComponent(process.env.GOOGLE_CALENDAR_ID)
    const page = await askGoogle(
      `https://www.googleapis.com/calendar/v3/calendars/${calendar}/events?${query}`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    events.push(...(page.items || []))
    pageToken = page.nextPageToken
  } while (pageToken)
  return cleanEvents(events)
}
