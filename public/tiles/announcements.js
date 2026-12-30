import { messageList } from './messages.js'

export default {
  title: 'Announcements',

  async draw(box, { getData }) {
    const { items } = await getData('announcements')
    box.append(messageList(items, 'No announcements yet.'))
  },
}
