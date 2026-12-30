import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { tiles } from '../public/tiles/list.js'

const folder = new URL('../public/', import.meta.url)

test('no page code turns text into HTML', () => {
  const forbidden = /innerHTML|outerHTML|insertAdjacentHTML|document\.write|setHTMLUnsafe|createContextualFragment|srcdoc|\beval\(/
  for (const file of readdirSync(folder, { recursive: true }).filter((f) => /\.(js|html)$/.test(f))) {
    assert.doesNotMatch(readFileSync(new URL(file, folder), 'utf8'), forbidden, file)
  }
})

test('every tile in list.js exists and has a title and a draw function', async () => {
  for (const { file } of tiles) {
    assert.ok(existsSync(new URL(`tiles/${file}.js`, folder)), `${file}.js is missing`)
    const tile = (await import(`../public/tiles/${file}.js`)).default
    assert.equal(typeof tile.title, 'string', file)
    assert.equal(typeof tile.draw, 'function', file)
  }
})
