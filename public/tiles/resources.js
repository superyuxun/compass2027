import { messageList } from './messages.js'

export default {
  title: 'Resources',

  async draw(box, { getData }) {
    const { items } = await getData('resources')
    box.append(messageList(items, 'Nothing in #resources yet.'))
  },
}
