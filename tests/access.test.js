import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { isSignedIn, makeCookie, waitAfterWrongGuesses } from '../lib/access.js'
import login from '../netlify/functions/login.js'
import { accessKeys, ask, dataFunctions, deploy, setKeys, sourceKeys } from './helpers.js'

const realFetch = globalThis.fetch
let calls
beforeEach(() => {
  setKeys(accessKeys)
  calls = 0
  globalThis.fetch = async () => { calls++; throw new Error('No network in tests') }
})
afterEach(() => { globalThis.fetch = realFetch })

const guess = (passcode, ip) => login(
  new Request('https://board.test/api/login', { method: 'POST', body: JSON.stringify({ passcode }) }),
  deploy('dev', ip),
)
const cookieFrom = (response) => response.headers.get('set-cookie').split(';')[0]

test('every data function refuses visitors without a valid cookie', async () => {
  setKeys({ ...accessKeys, ...sourceKeys })
  const later = Math.floor(Date.now() / 1000) + 1000
  for (const [name, run] of Object.entries(dataFunctions)) {
    for (const cookie of ['', 'board_session=', 'board_session=x.y', `board_session=${later}.${'0'.repeat(64)}`]) {
      const response = await run(ask(cookie), deploy('production'))
      assert.equal(response.status, 401, `${name} with "${cookie}"`)
      assert.equal((await response.json()).items, undefined)
    }
  }
  assert.equal(calls, 0)
})

test('the right passcode gives a safe cookie that opens the data', async () => {
  const response = await guess('test passcode', '192.0.2.10')
  assert.equal(response.status, 200)
  const cookie = response.headers.get('set-cookie')
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Max-Age=2592000']) assert.ok(cookie.includes(part), part)
  const data = await dataFunctions.activities(ask(cookieFrom(response)), deploy('dev'))
  assert.equal(data.status, 200)
})

test('a wrong passcode gives no cookie', async () => {
  for (const wrong of ['nope', '', undefined, 5, ['test passcode']]) {
    const response = await guess(wrong, `wrong-${wrong}`)
    assert.equal(response.status, 401)
    assert.equal(response.headers.get('set-cookie'), null)
  }
})

test('changing the passcode signs everyone out, and cookies expire', () => {
  const cookie = makeCookie(ask()).split(';')[0]
  assert.equal(isSignedIn(ask(cookie)), true)
  assert.equal(isSignedIn(ask(cookie), Date.now() + 31 * 86_400_000), false)
  const [name, value] = cookie.split('=')
  const [expires, signed] = value.split('.')
  assert.equal(isSignedIn(ask(`${name}=${Number(expires) + 9999}.${signed}`)), false)
  process.env.BOARD_PASSCODE = 'a new passcode'
  assert.equal(isSignedIn(ask(cookie)), false)
})

test('repeated wrong guesses are slowed down, even if the next one is right', async () => {
  for (let i = 0; i < 5; i++) assert.equal((await guess('nope', '192.0.2.20')).status, 401)
  assert.equal((await guess('test passcode', '192.0.2.20')).status, 429)
  assert.equal((await guess('test passcode', '192.0.2.21')).status, 200)
  assert.equal(waitAfterWrongGuesses(4), 0)
  assert.equal(waitAfterWrongGuesses(100), 300_000)
})

test('a passcode without a signing secret locks the board instead of opening it', async () => {
  setKeys({ ...sourceKeys, BOARD_PASSCODE: 'test passcode' })
  assert.equal((await dataFunctions.activities(ask(), deploy('production'))).status, 401)
  assert.equal((await guess('test passcode', '192.0.2.30')).status, 500)
})
