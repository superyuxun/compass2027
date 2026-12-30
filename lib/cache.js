// Ask a source at most once a minute. If it fails, keep the last good items.
const CACHE_MS = 60_000

export async function cached(store, key, load, now = Date.now()) {
  const saved = (await store.get(key)) || {}
  if (now < saved.nextTry) return saved

  let entry
  try {
    entry = { items: await load(), updatedAt: now, stale: false, nextTry: now + CACHE_MS }
  } catch (error) {
    console.error(`${key} failed:`, error.message)
    // A source may ask us to wait longer (Discord does when we are rate limited).
    const wait = Math.max(CACHE_MS, error.retryAfterMs || 0)
    entry = { ...saved, stale: true, nextTry: now + wait }
  }
  await store.set(key, entry)
  return entry
}
