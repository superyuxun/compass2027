// Shared by the announcements and feed tiles. Not a tile itself.
import { el } from '../helpers.js'
import { formatDateTime } from '../time.js'

export function messageList(messages, emptyText) {
  if (messages.length === 0) return el('p', { class: 'quiet' }, emptyText)
  const items = messages.map(({ channel, author, text, time }) =>
    el('li', {},
      el('p', { class: 'text' }, text),
      el('p', { class: 'quiet' },
        ...(channel ? [el('span', { class: `channel ${channel}` }, `#${channel}`), ' '] : []),
        `${author} · ${formatDateTime(time)}`)))
  return el('ul', { class: 'messages trim' }, ...items)
}
