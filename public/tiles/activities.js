import { messageList } from './messages.js'

export default {
  title: 'Activities',

  async draw(box, { getData }) {
    const { items } = await getData('activities')
    box.append(messageList(items, 'Nothing in #activities yet.'))
  },
}
