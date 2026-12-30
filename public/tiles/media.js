import { messageList } from './messages.js'

export default {
  title: 'Media',

  async draw(box, { getData }) {
    const { items } = await getData('media')
    box.append(messageList(items, 'Nothing in #media yet.'))
  },
}
