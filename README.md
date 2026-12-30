# Compass board

The bulletin board for the Compass 2027 residency. It runs on the shared screen (`/screen`) and on
your phone (`/`). It belongs to the residents: change it.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer, and git.

```bash
git clone https://github.com/superyuxun/compass2027.git compass-board
cd compass-board
npm run dev
```

Open http://localhost:8888 for the phone view and http://localhost:8888/screen for the big screen.
You only ever see made-up sample data on your computer. You don't need any keys.

Try the hard cases by adding one of these to either address:

| Add | Shows |
| --- | --- |
| `?sample=long` | very long messages, a busy day, HTML in messages |
| `?sample=empty` | no events and no messages |
| `?sample=failed` | a source is failing, old data is shown with its age |
| `?sample=down` | a source is failing and there is no old data |

## Add a tile

1. Copy `public/tiles/example.js` to a new file, for example `public/tiles/my-tile.js`.
2. Add one line to `public/tiles/list.js`: `{ file: 'my-tile', place: 'small' },`
3. Save, and reload the page.

If your tile breaks, only its own box shows an error.

- Make things with `el()` from `helpers.js`. It adds text safely.
- Get board data with `await tools.getData('schedule')` (or `'activities'`, `'media'`, `'resources'`).
- Style it in `public/style.css` using the class `.tile-my-tile`.
- Browsers block other websites here, for safety. To fetch from one, or show its pictures, add its
  address to `public/_headers`.

To change the links, edit `public/config.js`.

## Open a pull request

```bash
git switch -c my-change
npm install
npm test
git add .
git commit -m "Add my tile"
git push -u origin my-change
```

If you can't push to this repo, press **Fork** on GitHub first and push to your fork.

Then open the link that `git push` prints and press **Create pull request**. Netlify adds a preview
link, always with sample data. When the pull request is merged, the big screen updates by itself.

The board shows your commit message and your git name. Both are public. To use a nickname, run
`git config user.name "Nickname"` before you commit.

## Where things are

| Folder | What is in it |
| --- | --- |
| `public/` | pages, styles, links |
| `public/tiles/` | one file per tile, and `list.js` |
| `netlify/functions/` | one small file per address, such as `/api/activities` |
| `lib/` | passcode, caching, Discord, Google Calendar, sample data |
| `tests/` | run with `npm test` |

Setting up hosting and keys: [SETUP.md](SETUP.md). Rules for AI coding tools: [CLAUDE.md](CLAUDE.md).
