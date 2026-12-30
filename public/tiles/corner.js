import { el } from '../helpers.js'
import { formatDateTime } from '../time.js'

export default {
  title: 'This board is yours. Change it.',

  async draw(box, { isScreen }) {
    const response = await fetch('/latest-change.json', { cache: 'no-store' })
    if (!response.ok) throw new Error('No latest change')
    const { message, author, time } = await response.json()
    const text = el('div', {},
      el('p', {}, isScreen ? 'Scan the code to see how.' : el('a', { href: '/change' }, 'See how')),
      el('p', { class: 'quiet' }, 'Latest change'),
      el('p', { class: 'text' }, message),
      el('p', { class: 'quiet' }, time ? `${author} · ${formatDateTime(time)}` : ''))
    if (isScreen) box.append(el('img', { src: '/qr-change.svg', alt: 'QR code for the /change page' }))
    box.append(text)
  },
}
