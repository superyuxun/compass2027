import { messageList } from './messages.js'

export default {
  title: 'Notices',

  async draw(box, { getData }) {
    const { items } = await getData('notices')
    box.append(messageList(items, 'No notices yet.'))
  },
}
