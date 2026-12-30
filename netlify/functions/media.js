import { dataFunction } from '../../lib/data-function.js'
import { readMessages } from '../../lib/discord.js'
import { sampleMedia } from '../../lib/sample-data.js'

export default dataFunction({
  name: 'media',
  needs: ['DISCORD_BOT_TOKEN', 'DISCORD_MEDIA_CHANNEL_ID'],
  sample: sampleMedia,
  load: () => readMessages(process.env.DISCORD_MEDIA_CHANNEL_ID, 5),
})

export const config = { path: '/api/media' }
