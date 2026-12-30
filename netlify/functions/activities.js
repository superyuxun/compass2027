import { dataFunction } from '../../lib/data-function.js'
import { readMessages } from '../../lib/discord.js'
import { sampleActivities } from '../../lib/sample-data.js'

export default dataFunction({
  name: 'activities',
  needs: ['DISCORD_BOT_TOKEN', 'DISCORD_ACTIVITIES_CHANNEL_ID'],
  sample: sampleActivities,
  load: () => readMessages(process.env.DISCORD_ACTIVITIES_CHANNEL_ID, 5),
})

export const config = { path: '/api/activities' }
