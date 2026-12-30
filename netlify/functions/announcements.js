import { dataFunction } from '../../lib/data-function.js'
import { readMessages } from '../../lib/discord.js'
import { sampleAnnouncements } from '../../lib/sample-data.js'

export default dataFunction({
  name: 'announcements',
  needs: ['DISCORD_BOT_TOKEN', 'DISCORD_ANNOUNCEMENT_CHANNEL_ID'],
  sample: sampleAnnouncements,
  load: () => readMessages(process.env.DISCORD_ANNOUNCEMENT_CHANNEL_ID, 5),
})

export const config = { path: '/api/announcements' }
