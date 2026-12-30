import { dataFunction } from '../../lib/data-function.js'
import { readMessages } from '../../lib/discord.js'
import { sampleResources } from '../../lib/sample-data.js'

export default dataFunction({
  name: 'resources',
  needs: ['DISCORD_BOT_TOKEN', 'DISCORD_RESOURCES_CHANNEL_ID'],
  sample: sampleResources,
  load: () => readMessages(process.env.DISCORD_RESOURCES_CHANNEL_ID, 5),
})

export const config = { path: '/api/resources' }
