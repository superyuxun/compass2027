import {
  addressKey, makeCookie, passcodeIsRight, passcodeIsSet, setupIsBroken, waitAfterWrongGuesses,
} from '../../lib/access.js'
import { json } from '../../lib/json.js'
import { openStore } from '../../lib/store.js'

const HOUR = 3_600_000

export default async (request, context) => {
  if (request.method !== 'POST') return json({ error: 'Use POST' }, 405)
  if (setupIsBroken()) return json({ error: 'The board is not set up correctly. See SETUP.md.' }, 500)
  if (!passcodeIsSet()) return json({ ok: true }) // sample data only, nothing to protect

  const store = await openStore(context)
  const key = addressKey(context.ip)
  let { count, last } = (await store.get(key)) || { count: 0, last: 0 }
  if (Date.now() - last > HOUR) count = 0

  const waitMs = last + waitAfterWrongGuesses(count) - Date.now()
  if (waitMs > 0) {
    const waitSeconds = Math.ceil(waitMs / 1000)
    return json({ error: 'Too many wrong guesses', waitSeconds }, 429, { 'Retry-After': String(waitSeconds) })
  }

  const body = await request.json().catch(() => null)
  if (!passcodeIsRight(body?.passcode)) {
    await store.set(key, { count: count + 1, last: Date.now() })
    return json({ error: 'Wrong passcode' }, 401)
  }
  if (count > 0) await store.set(key, { count: 0, last: 0 })
  return json({ ok: true }, 200, { 'Set-Cookie': makeCookie(request) })
}

export const config = {
  path: '/api/login',
  // Netlify's own limit, which also stops many guesses sent at the same moment.
  // 40 a minute lets the whole house sign in at once from one address.
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
