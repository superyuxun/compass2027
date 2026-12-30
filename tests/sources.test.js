import assert from 'node:assert/strict'
import { createVerify, generateKeyPairSync } from 'node:crypto'
import { afterEach, test } from 'node:test'
import { cached } from '../lib/cache.js'
import { plainText, readFeed, readMessages } from '../lib/discord.js'
import { cleanEvents, readCalendar } from '../lib/google-calendar.js'
import { decrypt, encrypt } from '../lib/store.js'
import { accessKeys, setKeys, sourceKeys } from './helpers.js'

const realFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = realFetch })

const fakeStore = () => {
  const map = new Map()
  return { get: async (k) => map.get(k), set: async (k, v) => map.set(k, v) }
}

test('a failing source keeps the last good items and their age', async () => {
  const store = fakeStore()
  let loads = 0
  const good = async () => { loads++; return ['good'] }
  const bad = async () => { loads++; throw Object.assign(new Error('down'), { retryAfterMs: 300_000 }) }

  await cached(store, 'x', good, 1_000)
  await cached(store, 'x', good, 50_000)
  assert.equal(loads, 1, 'cached for a minute')

  const failed = await cached(store, 'x', bad, 100_000)
  assert.deepEqual([failed.items, failed.updatedAt, failed.stale], [['good'], 1_000, true])
  await cached(store, 'x', good, 300_000)
  assert.equal(loads, 2, 'waits as long as the source asked')
  assert.equal((await cached(store, 'x', good, 500_000)).stale, false)
})

test('Discord codes become words and HTML stays as text', () => {
  const message = {
    content: '<@123> <@!999> <#5> <@&6> <:wave:77> <t:1800000000:F> <img src=x onerror=alert(1)>',
    mentions: [{ id: '123', username: 'user', global_name: '測試者 <#5>' }],
  }
  assert.equal(
    plainText(message, { channels: { 5: 'activities' }, roles: { 6: 'cooks' } }).replaceAll(',', ''),
    '@測試者 <#5> @someone #activities @cooks :wave: Fri 15 Jan 16:00 <img src=x onerror=alert(1)>',
  )
})

test('Discord: only a valid channel ID is used, and short rate limits are waited out', async () => {
  setKeys(sourceKeys)
  await assert.rejects(readMessages('../users/@me', 5), /not valid/)

  const answers = [
    Response.json({ retry_after: 0.01 }, { status: 429 }),
    Response.json([
      { type: 0, content: 'Hello', author: { username: 'a' }, timestamp: '2027-01-01T00:00:00Z' },
      { type: 0, content: '', attachments: [{ content_type: 'image/png' }, { content_type: 'image/jpeg' }], author: { username: 'a' }, timestamp: '2027-01-01T00:00:00Z' },
      { type: 7, content: 'joined', author: { username: 'b' }, timestamp: '2027-01-01T00:00:00Z' },
    ]),
  ]
  globalThis.fetch = async () => answers.shift()
  assert.deepEqual((await readMessages('1'.repeat(18), 5)).map((m) => m.text), ['Hello', '[2 pictures, see Discord]'])

  globalThis.fetch = async () => Response.json({ retry_after: 120 }, { status: 429 })
  await assert.rejects(readMessages('1'.repeat(18), 5), (error) => error.retryAfterMs === 120_000)
})

test('text inside embeds is shown, still as plain text', async () => {
  setKeys(sourceKeys)
  const base = { type: 0, content: '', author: { username: 'webhook' }, timestamp: '2027-01-01T00:00:00Z' }
  globalThis.fetch = async () => Response.json([
    { ...base, embeds: [{ type: 'rich', title: 'An article', description: '**About** [this](https://example.com)\n\n<b>x</b>', fields: [{ name: 'By', value: 'someone' }] }] },
    { ...base, content: 'https://example.com', embeds: [{ type: 'link', title: 'Preview title', description: 'long preview' }] },
    base,
  ])
  assert.deepEqual((await readMessages('1'.repeat(18), 5)).map((m) => m.text), [
    'An article\nAbout this\n<b>x</b>\nBy: someone',
    'https://example.com\nPreview title',
    '(Open Discord to see this message)',
  ])
})

test('the Discord feed mixes channels, newest first, with labels', async () => {
  setKeys(sourceKeys)
  const message = (content, timestamp) => ({ type: 0, content, author: { username: 'a' }, timestamp })
  const answers = {
    ['1'.repeat(18)]: [message('new', '2027-01-03T00:00:00Z'), message('old', '2027-01-01T00:00:00Z')],
    ['2'.repeat(18)]: [message('middle', '2027-01-02T00:00:00Z')],
  }
  globalThis.fetch = async (url) => Response.json(answers[url.match(/\d{18}/)[0]])
  const feed = await readFeed({ activities: '1'.repeat(18), media: '2'.repeat(18) }, 2)
  assert.deepEqual(feed.map((m) => [m.channel, m.text]), [['activities', 'new'], ['media', 'middle']])
})

test('calendar: private events, descriptions and guests are dropped', () => {
  const when = { start: { dateTime: '2027-01-05T10:00:00+08:00' }, end: { dateTime: '2027-01-05T11:00:00+08:00' } }
  const events = cleanEvents([
    { summary: 'Open', location: 'Room', description: 'secret', attendees: [{ email: 'x' }], ...when },
    { summary: 'Hidden', visibility: 'private', ...when },
    { summary: 'Hidden too', visibility: 'confidential', ...when },
    { summary: 'All day', start: { date: '2027-01-05' }, end: { date: '2027-01-06' } },
  ])
  assert.deepEqual(events.map((e) => e.title), ['Open', 'All day'])
  assert.deepEqual(Object.keys(events[0]).sort(), ['allDay', 'end', 'location', 'start', 'title'])
  assert.equal(events[1].start, '2027-01-05T00:00:00+08:00')
})

test('calendar: signs in with the key, expands recurring events and reads every page', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  })
  setKeys({ ...sourceKeys, GOOGLE_PRIVATE_KEY: privateKey.replaceAll('\n', '\\n') })
  const item = (summary) => ({ summary, start: { date: '2027-01-05' }, end: { date: '2027-01-06' } })
  const pages = [{ items: [item('One')], nextPageToken: 'more' }, { items: [item('Two')] }]
  globalThis.fetch = async (url, options) => {
    if (url.includes('oauth2')) {
      const [head, claims, signature] = options.body.get('assertion').split('.')
      assert.ok(createVerify('RSA-SHA256').update(`${head}.${claims}`).verify(publicKey, signature, 'base64url'))
      return Response.json({ access_token: 'token' })
    }
    const query = new URL(url).searchParams
    assert.equal(query.get('singleEvents'), 'true')
    assert.equal(query.get('timeMin'), '2027-01-04T16:00:00.000Z') // midnight in Taipei
    assert.doesNotMatch(query.get('fields'), /description|attendees/)
    return Response.json(pages.shift())
  }
  const events = await readCalendar(Date.parse('2027-01-05T09:00:00+08:00'))
  assert.deepEqual(events.map((e) => e.title), ['One', 'Two'])
})

test('stored data is encrypted', () => {
  setKeys(accessKeys)
  const text = encrypt({ items: ['private 私人'] })
  assert.ok(!Buffer.from(text, 'base64').toString().includes('private'))
  assert.deepEqual(decrypt(text), { items: ['private 私人'] })
})
