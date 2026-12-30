// Runs both layouts. Each tile is loaded and drawn on its own, so a broken
// tile shows an error in its own box and leaves the others alone.
import { el, getData } from './helpers.js'
import { formatDay, formatTime, timeAgo } from './time.js'
import { tiles } from './tiles/list.js'

const isScreen = document.body.classList.contains('screen')
const REFRESH_MS = 60_000

const timeout = (ms) => new Promise((_, fail) => setTimeout(() => fail(new Error('Took too long')), ms))

function startTile({ file, place }) {
  if (isScreen && place === 'phone only') return
  const heading = el('h2')
  const note = el('p', { class: 'note' })
  const body = el('div', { class: 'body' }, 'Loading…')
  const box = el('section', { class: `tile tile-${file}` }, el('header', {}, heading, note), body)
  const home = document.getElementById(place) || document.getElementById('small')
  home.append(box)
  let hasContent = false

  async function draw() {
    const used = [] // the data this tile asked for, so we can show its age
    try {
      const tile = (await import(`./tiles/${file}.js`)).default
      heading.textContent = tile.title
      const fresh = el('div', { class: 'body' })
      const tools = {
        isScreen,
        getData: async (name) => {
          const data = await getData(name)
          used.push(data)
          return data
        },
      }
      await Promise.race([tile.draw(fresh, tools), timeout(20_000)])
      box.querySelector('.body').replaceWith(fresh)
      hasContent = true
      note.textContent = describe(used)
      if (isScreen) trimToFit(fresh)
    } catch (error) {
      console.error(`Tile "${file}" failed:`, error)
      heading.textContent ||= file
      note.textContent = hasContent ? 'Can’t refresh' : ''
      if (!hasContent) body.textContent = 'This tile is not working right now. The board will keep trying.'
    }
    setTimeout(draw, REFRESH_MS)
  }
  draw()
}

function describe(used) {
  const notes = []
  if (used.some((d) => d.source === 'sample')) notes.push('Sample data')
  const old = used.filter((d) => d.stale)
  if (old.length) notes.push(`Last updated ${timeAgo(Math.min(...old.map((d) => d.updatedAt)))}`)
  return notes.join(' · ')
}

// The big screen cannot scroll. Lists marked class="trim" lose their last
// items until everything fits, and say how many are missing. Each list keeps
// at least one item. Items marked class="drop" go first, without a note.
// Then any space left over is used to show more lines of each message.
function trimToFit(body) {
  const lists = [...body.querySelectorAll('.trim')].reverse()
  const tooTall = () => body.scrollHeight > body.clientHeight + 1
  for (const item of body.querySelectorAll('.drop')) {
    if (tooTall()) item.remove()
  }
  for (const list of lists) {
    if (!tooTall()) break
    const more = el('p', { class: 'note' })
    list.after(more)
    let hidden = 0
    while (tooTall() && list.children.length > 1) {
      list.lastElementChild.remove()
      hidden += 1
      more.textContent = `+${hidden} more on your phone`
    }
    if (hidden === 0) more.remove()
  }
  for (const text of body.querySelectorAll('.messages .text')) showMoreLines(text, tooTall)
}

function showMoreLines(text, tooTall) {
  const isCut = () => text.scrollHeight > text.clientHeight + 1
  let lines = Number(getComputedStyle(text).webkitLineClamp)
  while (isCut() && !tooTall()) text.style.webkitLineClamp = ++lines
  if (tooTall()) text.style.webkitLineClamp = lines - 1
}

function showClock() {
  document.getElementById('clock').textContent = formatTime(Date.now())
  document.getElementById('date').textContent = formatDay(Date.now())
}

// When a new version of the board goes live, the big screen reloads itself.
// It only reloads after a successful answer, so a lost network cannot blank it.
let version
async function checkVersion() {
  try {
    const response = await fetch('/latest-change.json', { cache: 'no-store' })
    if (!response.ok) return
    const latest = (await response.json()).version
    version ??= latest
    if (latest !== version) location.reload()
  } catch {
    // No network. Try again in a minute.
  }
}

for (const tile of tiles) startTile(tile)
showClock()
setInterval(showClock, 1000)
if (isScreen) {
  checkVersion()
  setInterval(checkVersion, REFRESH_MS)
}
