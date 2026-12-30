// Who may see the board, and when real data may be used.
import { createHmac, timingSafeEqual } from 'node:crypto'

const COOKIE = 'board_session'
const THIRTY_DAYS = 30 * 24 * 60 * 60 // seconds
const MINUTE = 60_000

function sign(text) {
  return createHmac('sha256', process.env.SESSION_SECRET).update(text).digest('hex')
}

function same(a, b) {
  // Signing both first gives equal lengths, so the comparison leaks nothing.
  return timingSafeEqual(Buffer.from(sign(a)), Buffer.from(sign(b)))
}

export function passcodeIsSet() {
  return Boolean(process.env.BOARD_PASSCODE)
}

// A passcode without a proper signing secret is a setup mistake: refuse everyone.
export function setupIsBroken() {
  return passcodeIsSet() && (process.env.SESSION_SECRET || '').length < 32
}

// Real data needs BOTH the production site and a working passcode.
// Previews, branch deploys and local runs always get sample data.
export function mayUseRealData(context) {
  return context?.deploy?.context === 'production' && passcodeIsSet() && !setupIsBroken()
}

export function passcodeIsRight(guess) {
  return typeof guess === 'string' && same(guess, process.env.BOARD_PASSCODE)
}

// The passcode is part of what is signed, so changing it signs everyone out.
function signature(expires) {
  return sign(`session.${expires}.${process.env.BOARD_PASSCODE}`)
}

export function makeCookie(request, now = Date.now()) {
  const expires = Math.floor(now / 1000) + THIRTY_DAYS
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  return `${COOKIE}=${expires}.${signature(expires)}; Path=/; Max-Age=${THIRTY_DAYS}; HttpOnly; SameSite=Lax${secure}`
}

export function isSignedIn(request, now = Date.now()) {
  if (setupIsBroken()) return false
  if (!passcodeIsSet()) return true // only sample data exists in this case
  const cookies = (request.headers.get('cookie') || '').split(/;\s*/)
  const value = cookies.find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1)
  const [expires, signed] = (value || '').split('.')
  if (!/^\d+$/.test(expires) || !signed) return false
  return Number(expires) * 1000 > now && same(signed, signature(expires))
}

// Four free mistakes, then 30 s, 1 min, 2 min, 4 min, and 5 min from there on.
// Short waits, because everyone in the building may share one internet address.
export function waitAfterWrongGuesses(count) {
  if (count < 5) return 0
  return Math.min(30_000 * 2 ** (count - 5), 5 * MINUTE)
}

export function addressKey(ip) {
  return `wrong-guesses-${sign(String(ip)).slice(0, 32)}`
}
