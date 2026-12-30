# Known issues

Weak spots and rough edges, for anyone who wants to improve the board. Pick one, open a pull request,
and delete its entry when it's fixed. Add new ones as you find them.

Each entry says what is wrong, **why** it matters or is like this, and an idea for a **fix**.

This file is public. If you find a way to see private data or keys, **don't write it here**: tell an
organiser privately.

## How changes get merged

- [ ] **Every change waits for David.** David is the only person with write access to the repo, so only
      David can approve and merge a pull request.
  - **Why it matters:** if David is busy, asleep or away, nothing goes live, including urgent fixes. It also
    makes the board David's rather than everyone's. And GitHub doesn't let people approve their own pull
    request, so once an approval is required, David's changes get stuck too.
  - **Fix:** David adds several people under **Settings > Collaborators**. The `main` branch rule should
    require one approval, from any of them. Aim for at least three, so that someone is always around.
  - **Keep in mind:** merged code can read the keys (see below), so choose people who will read a change
    before approving it. A `CODEOWNERS` file could ask for a specific reviewer on the sensitive files only,
    leaving tiles and styles quick to merge.
- [ ] **Tests don't run by themselves on pull requests.** Someone has to run `npm test`.
  - **Why it matters:** the tests check that private data stays private. A reviewer can't see at a glance
    whether they pass, and more approvers means more chances to forget.
  - **Fix:** a small GitHub Action that runs `npm test`, made a required check on `main`.

## Security and privacy

- [ ] **Merged code can read the keys.** Anything on `main` runs on the live site with the real keys.
  - **Why it matters:** one bad change, even an accident, could print a key or show private messages.
  - **Fix:** review changes to `lib/`, `netlify/`, `scripts/`, `package.json` and `netlify.toml` with extra
    care. Changes to tiles matter too, because tiles can see the messages and events on the page.
- [ ] **Everyone shares one passcode.** You can't remove one person without changing it for all.
  - **Why it's like this:** it needs no accounts, and one passcode is easy to share with about 30 people.
  - **Why it matters:** it only takes one forwarded message for outsiders to get in, and nobody would know.
  - **Fix:** personal sign-in, for example with Discord, open only to members of our server.
- [ ] **There is no sign-out button.** A device stays signed in for up to 30 days.
  - **Why it matters:** a lost phone or a borrowed laptop keeps showing the board. The only cure now is
    changing the passcode, which signs everyone out.
  - **Fix:** a button that calls a new function to clear the cookie. The page can't clear it by itself,
    because the cookie is hidden from page code for safety.
- [ ] **Wrong guesses are counted per internet address.** After five wrong guesses, that address has to wait.
  - **Why it matters:** everyone on the house Wi-Fi may share one address, so one person's mistakes make
    others wait, up to 5 minutes. Guesses sent at the same moment can also be undercounted. Netlify's
    limit of 40 a minute is the backstop.
  - **Fix:** a long passcode matters most. Personal sign-in would remove the problem.
- [ ] **The board borrows an existing Discord bot's token.**
  - **Why it's like this:** it saved setting up a second bot.
  - **Why it matters:** that bot may be allowed to do more than read two channels. If the token leaked from
    the board, someone could do everything the bot can, and replacing it would interrupt the bot.
  - **Fix:** a separate bot that can only view and read the history of #announcement, #activities, #media
    and #resources.
- [ ] **Hidden channel names can show.** If a message mentions a private channel or a role, the board shows
      its name.
  - **Why it matters:** the name alone can give something away, such as a surprise. Discord itself would
    hide it from people without access.
  - **Fix:** in `lib/discord.js`, show names only for channels that everyone can see.
- [ ] **Old data has no time limit.** While Discord or Google is failing, the board keeps the last good copy.
  - **Why it's like this:** an old schedule is more useful than an empty screen.
  - **Why it matters:** a message deleted during an outage, perhaps for a good reason, stays up until the
    source works again.
  - **Fix:** in `lib/cache.js`, stop showing data older than, say, a day.
- [ ] **Commit messages and git names go straight to the big screen.**
  - **Why it matters:** anything merged shows in the living room and stays in the public history, so a
    rude message or someone's full name is hard to take back.
  - **Fix:** reviewers check the message and name as well as the code.

## Reliability

- [ ] **Real connections need a full test.** Discord, Google Calendar and Netlify's storage were first built
      against fake answers.
  - **Why it matters:** real services can behave differently, for example with permissions or odd events.
  - **Fix:** go through "Check it worked" in SETUP.md, then delete this entry.
- [ ] **A few mistakes can still break the whole page:** a tile that loops forever, or an error in
      `public/tiles/list.js` or `public/config.js`.
  - **Why it's like this:** each tile is loaded separately, so most errors stay in one box. But all tiles
    share one page, and these two files are used by several parts of it.
  - **Fix:** `npm test` catches most errors in both files. Loops need a careful look in review.
- [ ] **The big screen can't start without a network.** It survives losing the network while open, but not
      being restarted during an outage.
  - **Why it's like this:** the page itself comes from the internet, and no copy is kept on the device.
  - **Fix:** a service worker that keeps a copy of the page. It should not store private messages.

## Display

- [ ] **Web links in messages can't be tapped.**
  - **Why it's like this:** messages are shown strictly as text, so nobody can sneak in harmful code.
  - **Fix:** find `https://` addresses and make links with `el('a', …)`, never with HTML. This also needs a
    careful change to the rule about untrusted links in CLAUDE.md.
- [ ] **Pictures, embeds and polls don't show,** and most Discord formatting except bold appears as symbols.
  - **Why it matters:** a post in #media shows only as "[2 pictures, see Discord]".
  - **Fix:** start with formatting in `lib/discord.js`. Pictures are harder: their addresses expire, and
    `public/_headers` blocks other websites.
- [ ] **Discord forum channels don't work,** only text and announcement channels.
  - **Why it's like this:** forum posts are separate threads, which Discord serves in a different way.
  - **Fix:** only needed if one of the four channels is a forum. List its threads, then read the first post of each.
- [ ] **Long messages and busy days are cut short on the big screen,** with "+2 more on your phone".
  - **Why it's like this:** nobody can scroll it, and the text has to be readable from across a room.
  - **Why it matters:** people without a phone at hand miss the rest.
  - **Fix:** take turns showing the messages, a few at a time.
- [ ] **The bottom row of the big screen gets cramped** with more than about three small tiles.
  - **Why it matters:** this is where new tiles go, so the more people join in, the worse it gets.
  - **Fix:** take turns showing small tiles, or give them a second row.
- [ ] **On phones, the next event can appear twice:** under "Next" and under "Week ahead".
  - **Why it's like this:** when nothing is left today, "Next" is already tomorrow's first event.
  - **Fix:** leave it out of the week in `public/tiles/schedule.js`. A good first change.
- [ ] **Labels and buttons are in English only.**
  - **Why it matters:** messages can be in Traditional Chinese, but the board around them isn't.
  - **Fix:** write both languages next to each other, as the passcode page does. A good first change.
- [ ] **The QR code is a fixed picture.**
  - **Why it's like this:** it avoids adding a QR library to the project.
  - **Why it matters:** if the address changes, the code on the screen leads nowhere.
  - **Fix:** make a new picture with the command at the end of SETUP.md.
