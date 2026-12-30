import { dataFunction } from '../../lib/data-function.js'
import { readMessages } from '../../lib/discord.js'
import { sampleNotices } from '../../lib/sample-data.js'

export default dataFunction({
  name: 'notices',
  needs: ['DISCORD_BOT_TOKEN', 'DISCORD_ANNOUNCEMENT_CHANNEL_ID'],
  sample: sampleNotices,
  load: () => readMessages(process.env.DISCORD_ANNOUNCEMENT_CHANNEL_ID, 6),
})

export const config = { path: '/api/notices' }
