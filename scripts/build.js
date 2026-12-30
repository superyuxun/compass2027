// Writes the latest commit to a file the board can show.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

function git(...args) {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return '' // no commits yet
  }
}

const format = '--format=%an%x00%aI%x00%s'
const latest = git('log', '-1', '--no-merges', format) || git('log', '-1', format)
const [author = '', time = '', message = ''] = latest.split('\0')

const change = { version: git('rev-parse', 'HEAD'), author, time, message: message || 'No changes yet' }
writeFileSync(new URL('../public/latest-change.json', import.meta.url), JSON.stringify(change, null, 2))
