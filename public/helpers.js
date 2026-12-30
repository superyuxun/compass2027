// Small helpers that tiles use.

// el('p', { class: 'big' }, 'Hello') makes <p class="big">Hello</p>.
// Text is always added as text, never as HTML, so untrusted messages are safe.
export function el(tag, attributes = {}, ...children) {
  const element = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
  element.append(...children)
  return element
}

const lastGood = {}

// getData('activities') returns { items, source, updatedAt, stale }.
// If the network fails, it returns the last good answer marked as stale.
export async function getData(name) {
  // Pass ?sample=long (and so on) through, so hard cases can be tried on any page.
  const testCase = new URLSearchParams(location.search).get('sample')
  const query = testCase ? `?sample=${encodeURIComponent(testCase)}` : ''
  try {
    const response = await fetch(`/api/${name}${query}`, { signal: AbortSignal.timeout(15_000) })
    if (response.status === 401) {
      location.href = `/login?next=${encodeURIComponent(location.pathname)}`
    }
    if (!response.ok) throw new Error(`/api/${name} answered ${response.status}`)
    lastGood[name] = await response.json()
    return lastGood[name]
  } catch (error) {
    if (!lastGood[name]) throw error
    return { ...lastGood[name], stale: true }
  }
}
