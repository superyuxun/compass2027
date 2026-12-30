import { dataFunction } from '../../lib/data-function.js'
import { readFeed } from '../../lib/discord.js'
import { sampleFeed } from '../../lib/sample-data.js'

export default dataFunction({
  name: 'feed',
  needs: [
    'DISCORD_BOT_TOKEN',
    'DISCORD_ACTIVITIES_CHANNEL_ID',
    'DISCORD_MEDIA_CHANNEL_ID',
    'DISCORD_RESOURCES_CHANNEL_ID',
  ],
  sample: sampleFeed,
  // The labels shown on the board. Each has a colour in public/style.css.
  load: () => readFeed({
    activities: process.env.DISCORD_ACTIVITIES_CHANNEL_ID,
    media: process.env.DISCORD_MEDIA_CHANNEL_ID,
    resources: process.env.DISCORD_RESOURCES_CHANNEL_ID,
  }, 10),
})

export const config = { path: '/api/feed' }
