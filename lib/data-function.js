// The steps every data function shares:
// check the cookie -> choose sample or real data -> cache -> answer.
import { isSignedIn, mayUseRealData } from './access.js'
import { cached } from './cache.js'
import { json } from './json.js'
import { openStore } from './store.js'

// name:   used as the cache key
// needs:  environment variables the real source needs
// sample: function returning made-up items; receives the ?sample= case
// load:   function fetching real items
export function dataFunction({ name, needs, sample, load }) {
  return async (request, context) => {
    if (!isSignedIn(request)) return json({ error: 'Passcode needed' }, 401)

    const missing = needs.filter((key) => !process.env[key])
    if (!mayUseRealData(context) || missing.length > 0) {
      // Names only, never values. Shows up in Netlify under Logs > Functions.
      console.log(`${name} shows sample data. Deploy: ${context?.deploy?.context}. Missing: ${missing.join(', ') || 'nothing'}`)
      return sampleAnswer(request, sample)
    }

    const { items, updatedAt, stale } = await cached(await openStore(context), name, load)
    if (!items) return json({ error: 'This source is not answering' }, 502)
    return json({ source: 'live', items, updatedAt, stale })
  }
}

// Try the hard cases with ?sample=long, empty, failed or down on any page.
function sampleAnswer(request, sample) {
  const testCase = new URL(request.url).searchParams.get('sample')
  if (testCase === 'down') return json({ error: 'Pretend failure' }, 502)
  const stale = testCase === 'failed'
  const updatedAt = Date.now() - (stale ? 47 * 60_000 : 0)
  return json({ source: 'sample', items: sample(testCase), updatedAt, stale })
}
