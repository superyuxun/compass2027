import { repoUrl } from './config.js'

const find = (id) => document.getElementById(id)

const prompt = `I want to change the Compass 2027 bulletin board.
The code is at ${repoUrl}

1. Clone the repo. Read CLAUDE.md and README.md first, and follow their rules.
2. Run it on my computer with sample data and open it for me.
3. Ask me what I want to change, one question at a time.
4. Make the smallest change that works. For a new tile, copy public/tiles/example.js.
5. Run the tests, and show me the result at /screen and at phone size.
6. Help me open a pull request.

Never add passwords, keys, real messages, real events or people's names to the code.
My idea: `

find('repo').href = repoUrl
find('repo').textContent = repoUrl
find('prompt').textContent = prompt
find('email').href =
  `mailto:?subject=${encodeURIComponent('Compass board code')}&body=${encodeURIComponent(repoUrl)}`

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    find('message').textContent = 'Copied.'
  } catch {
    find('message').textContent = 'Could not copy. Select the text and copy it by hand.'
  }
}
find('copy-link').addEventListener('click', () => copy(repoUrl))
find('copy-prompt').addEventListener('click', () => copy(prompt))

// Phones can open their share menu (AirDrop, Quick Share, messages to yourself…).
if (navigator.share) {
  find('share').hidden = false
  find('share').addEventListener('click', () => {
    navigator.share({ title: 'Compass board code', url: repoUrl }).catch(() => {})
  })
}
