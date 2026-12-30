import { messageList } from './messages.js'

export default {
  title: 'Discord',

  async draw(box, { getData }) {
    const { items } = await getData('feed')
    box.append(messageList(items, 'Nothing posted yet.'))
  },
}
