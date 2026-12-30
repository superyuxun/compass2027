import schedule from '../netlify/functions/schedule.js'
import media from '../netlify/functions/media.js'
import resources from '../netlify/functions/resources.js'
import activities from '../netlify/functions/activities.js'

export const dataFunctions = { schedule, activities, media, resources }

// Made-up values, only for tests.
export const accessKeys = { BOARD_PASSCODE: 'test passcode', SESSION_SECRET: 'test-secret-'.repeat(4) }
export const sourceKeys = {
  DISCORD_BOT_TOKEN: 'fake', DISCORD_ACTIVITIES_CHANNEL_ID: '1'.repeat(18),
  DISCORD_MEDIA_CHANNEL_ID: '2'.repeat(18), DISCORD_RESOURCES_CHANNEL_ID: '3'.repeat(18),
  GOOGLE_SERVICE_ACCOUNT_EMAIL: 'fake@example.com', GOOGLE_PRIVATE_KEY: 'fake', GOOGLE_CALENDAR_ID: 'fake',
}

export function setKeys(keys) {
  for (const name of Object.keys({ ...accessKeys, ...sourceKeys })) delete process.env[name]
  Object.assign(process.env, keys)
}

export const ask = (cookie = '') => new Request('https://board.test/api/x', { headers: { cookie } })
export const deploy = (context, ip = '192.0.2.1') => ({ ip, deploy: { context } })
