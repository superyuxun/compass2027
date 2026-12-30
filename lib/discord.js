// Reads recent messages from one Discord channel over the REST API.
import { formatDateTime } from '../public/time.js'

const API = 'https://discord.com/api/v10'
const TEN_MINUTES = 600_000
const ORDINARY_MESSAGE = 0
const REPLY = 19

const pause = (ms) => new Promise((done) => setTimeout(done, ms))

async function ask(path, tries = 2) {
  const response = await fetch(API + path, {
    headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` },
    signal: AbortSignal.timeout(5000),
  })
  if (response.ok) return response.json()

  const error = new Error(`Discord answered ${response.status}`)
  if (response.status === 429) {
    const body = await response.json().catch(() => ({}))
    const seconds = Number(body.retry_after ?? response.headers.get('retry-after')) || 60
    if (seconds <= 2 && tries > 1) {
      await pause(seconds * 1000)
      return ask(path, tries - 1)
    }
    error.retryAfterMs = seconds * 1000 // lib/cache.js waits this long
  }
  throw error
}

// Channel and role names, for turning <#123> and <@&123> into words.
let names = { readAt: -Infinity, channels: {}, roles: {} }

async function readNames(channelId) {
  if (Date.now() - names.readAt < TEN_MINUTES) return names
  try {
    const { guild_id } = await ask(`/channels/${channelId}`)
    const [channels, roles] = await Promise.all([
      ask(`/guilds/${guild_id}/channels`),
      ask(`/guilds/${guild_id}/roles`),
    ])
    const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x.name]))
    names = { readAt: Date.now(), channels: byId(channels), roles: byId(roles) }
  } catch (error) {
    console.error('Could not read Discord names:', error.message)
    names = { ...names, readAt: Date.now() } // messages matter more than names
  }
  return names
}

const displayName = (user) => user.global_name || user.username

// Turns Discord's codes into plain words. The result is still untrusted text.
export function plainText(message, { channels = {}, roles = {} } = {}, text = message.content) {
  const people = Object.fromEntries((message.mentions || []).map((u) => [u.id, displayName(u)]))
  return text
    .replace(/<(@!?|@&|#)(\d+)>/g, (_, kind, id) => {
      if (kind === '#') return `#${channels[id] || 'channel'}`
      if (kind === '@&') return `@${roles[id] || 'role'}`
      return `@${people[id] || 'someone'}`
    })
    .replace(/<a?(:\w+:)\d+>/g, '$1') // custom emoji
    .replace(/<t:(\d{1,11})(?::\w)?>/g, (_, seconds) => formatDateTime(seconds * 1000))
    .replace(/<\/([^:>]+):\d+>/g, '/$1') // slash commands
    .replace(/\*\*(.+?)\*\*/g, '$1') // bold
    .replace(/\[([^\]]+)\]\(<?https?:[^)\s]+\)/g, '$1') // [words](link)
    .replace(/^(#{1,3}|-#|>) /gm, '') // headings, small print, quotes
    .replace(/\n\s*\n/g, '\n') // empty lines waste space on the big screen
    .trim()
}

// Bots and webhooks often put their text in "embeds" (the boxes in Discord).
// Ordinary link previews have embeds too; from those we only take the title.
function embedText(embed) {
  if (embed.type !== 'rich') return embed.title || ''
  const fields = (embed.fields || []).map((f) => `${f.name}: ${f.value}`)
  return [embed.author?.name, embed.title, embed.description, ...fields, embed.footer?.text]
    .filter(Boolean).join('\n')
}

// Everything a message says: its own text, then any embeds.
function allText(message) {
  return [message.content, ...(message.embeds || []).map(embedText)].filter(Boolean).join('\n')
}

// "[2 pictures, 1 file, see Discord]", because the board shows text only.
function describeAttachments(attachments = []) {
  const count = (word, matches) => {
    const n = attachments.filter(matches).length
    return n ? [`${n} ${word}${n > 1 ? 's' : ''}`] : []
  }
  const type = (a) => (a.content_type || '').split('/')[0]
  const parts = [
    ...count('picture', (a) => type(a) === 'image'),
    ...count('video', (a) => type(a) === 'video'),
    ...count('file', (a) => !['image', 'video'].includes(type(a))),
  ]
  return parts.length ? `[${parts.join(', ')}, see Discord]` : ''
}

// channelId always comes from an environment variable, never from the visitor.
export async function readMessages(channelId, limit) {
  if (!/^\d{17,20}$/.test(channelId)) throw new Error('The Discord channel ID is not valid')
  const messages = (await ask(`/channels/${channelId}/messages?limit=30`))
    .filter((m) => m.type === ORDINARY_MESSAGE || m.type === REPLY)
    .slice(0, limit)
  const needsNames = messages.some((m) => /<(#|@&)\d+>/.test(allText(m)))
  const known = needsNames ? await readNames(channelId) : names
  return messages.map((m) => ({
    author: displayName(m.author),
    text: [plainText(m, known, allText(m)), describeAttachments(m.attachments)].filter(Boolean).join('\n') ||
      '(Open Discord to see this message)',
    time: m.timestamp,
  }))
}

// Mixes several channels into one feed, newest first, each message labelled.
// channels looks like { media: '123…', resources: '456…' }.
export async function readFeed(channels, limit) {
  const lists = await Promise.all(Object.entries(channels).map(async ([channel, id]) => {
    try {
      return (await readMessages(id, limit)).map((message) => ({ channel, ...message }))
    } catch (error) {
      error.message = `#${channel}: ${error.message}` // so the log says which one
      throw error
    }
  }))
  return newestFirst(lists.flat()).slice(0, limit)
}

function newestFirst(messages) {
  return messages.sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
}
