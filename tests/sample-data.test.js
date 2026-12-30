import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { mayUseRealData, makeCookie } from '../lib/access.js'
import { accessKeys, ask, dataFunctions, deploy, setKeys, sourceKeys } from './helpers.js'

const realFetch = globalThis.fetch
let calls
beforeEach(() => {
  calls = 0
  globalThis.fetch = async () => { calls++; throw new Error('No network in tests') }
})
afterEach(() => { globalThis.fetch = realFetch })

test('anything but the live site gets sample data, even with every key present', async () => {
  setKeys({ ...accessKeys, ...sourceKeys })
  const cookie = makeCookie(ask()).split(';')[0]
  for (const context of ['deploy-preview', 'branch-deploy', 'dev', 'some-branch', undefined]) {
    for (const run of Object.values(dataFunctions)) {
      const body = await (await run(ask(cookie), deploy(context))).json()
      assert.equal(body.source, 'sample', String(context))
      assert.ok(body.items.length > 0)
    }
  }
  assert.equal(calls, 0)
})

test('the live site with no keys shows sample data', async () => {
  setKeys({})
  for (const run of Object.values(dataFunctions)) {
    assert.equal((await (await run(ask(), deploy('production'))).json()).source, 'sample')
  }
})

test('source keys without a passcode never show real data', async () => {
  setKeys(sourceKeys)
  assert.equal(mayUseRealData(deploy('production')), false)
  for (const run of Object.values(dataFunctions)) {
    assert.equal((await (await run(ask(), deploy('production'))).json()).source, 'sample')
  }
  assert.equal(calls, 0)
})
