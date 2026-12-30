import { links } from '../config.js'
import { el } from '../helpers.js'

export default {
  title: 'Links',

  async draw(box) {
    const items = links.map(({ label, url }) => el('li', {}, el('a', { href: url }, label)))
    box.append(el('ul', { class: 'trim' }, ...items))
  },
}
