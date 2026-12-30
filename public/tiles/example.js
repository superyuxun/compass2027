// Copy this file to make your own tile, then add one line to list.js.
import { el } from '../helpers.js'

const questions = [
  'What did you notice on the way here?',
  '今天想學什麼？ What do you want to learn today?',
  'Who have you not talked to yet?',
]

export default {
  title: 'Question of the hour',

  // Runs when the page opens and then every minute. Put things into `box`.
  // `tools.isScreen` is true on the big screen.
  async draw(box, tools) {
    const hour = Math.floor(Date.now() / 3_600_000)
    box.append(el('p', { class: 'big' }, questions[hour % questions.length]))
  },
}
