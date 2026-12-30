# Setup

For the person hosting the board. Do the steps in order. The board works with sample data from
step 2 onwards, and each source goes live when its variables are set.

**Never paste a key into the repo, a chat or an AI tool. Type secrets only into Netlify.**

## All environment variables

| Name | Secret? | What it is |
| --- | --- | --- |
| `BOARD_PASSCODE` | yes | The shared passcode. Use four or more random words. |
| `SESSION_SECRET` | yes | Signs the cookies. At least 32 random characters. |
| `DISCORD_BOT_TOKEN` | yes | The existing bot's token. |
| `DISCORD_ANNOUNCEMENT_CHANNEL_ID` | no | ID of #announcement. It has its own tile. |
| `DISCORD_ACTIVITIES_CHANNEL_ID` | no | ID of #activities. This and the next two share one feed, and all three are needed. |
| `DISCORD_MEDIA_CHANNEL_ID` | no | ID of #media. |
| `DISCORD_RESOURCES_CHANNEL_ID` | no | ID of #resources. |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | no | `client_email` in the key file. |
| `GOOGLE_PRIVATE_KEY` | yes | `private_key` in the key file. |
| `GOOGLE_CALENDAR_ID` | yes | The calendar's ID. |

For every one of them in Netlify:

- Set a value for the **Production** context only. Leave the others empty.
- Tick **Contains secret values** for the secret ones.
- Deploy again after changing any of them. Changes only take effect on a new deploy.

Real data appears only when `BOARD_PASSCODE` and `SESSION_SECRET` are both set. If the passcode is
set but `SESSION_SECRET` is missing or too short, nobody can sign in.

## 1. GitHub

1. Create an empty **public** repository. Don't add a README.
2. Put the repo's address in `public/config.js` and `README.md`, and commit.
3. Push:

   ```bash
   git remote add origin https://github.com/superyuxun/compass2027.git
   git push -u origin main
   ```

4. In **Settings > Rules > Rulesets**, add a branch rule for `main`: require a pull request, with one
   approval. **Merged code can read the keys**, so whoever approves should look for changes to `lib/`,
   `netlify/`, `scripts/`, `package.json` and `netlify.toml`.
5. In **Settings > Advanced Security**, check that **Secret Protection** and **Push protection** are on.

## 2. Netlify

1. **Add new project > Import a Git repository > GitHub**, and pick the repo. The settings come from
   `netlify.toml`. Press **Publish**. You should see the board with "Sample data" labels. Some Netlify
   teams start projects as private: if a private window asks for a Netlify login, make the project public.
2. **Domain management > Add a domain**: `board.compassfellowship.app`. If Netlify doesn't manage the
   domain's DNS, add the CNAME record it shows you at your DNS provider. Wait for HTTPS to be ready.
3. **Project configuration > Developer settings > Continuous deployment > Untrusted deploys policy**:
   keep **Require approval**. Read a stranger's pull request before you approve its preview.
4. Make a value for `SESSION_SECRET` in your own terminal:

   ```bash
   openssl rand -hex 32
   ```

5. **Project configuration > Environment variables**: add `BOARD_PASSCODE` and `SESSION_SECRET`.
6. **Deploys > Trigger deploy**. The board now asks for the passcode.

Netlify stops a build if a value marked secret also appears in the code. So don't use a passcode made
of words that are in this repo, such as the project name.

## 3. Discord

1. In the [Developer Portal](https://discord.com/developers/applications), open the existing bot's
   application. Under **Bot > Privileged Gateway Intents**, turn on **Message Content Intent**. Without
   it, messages arrive empty and the board says "Open Discord to see this message".
2. In your server, give the bot's role **View Channel** and **Read Message History** in #announcement,
   #activities, #media and #resources. It needs nothing else for this board. All four must be ordinary text or announcement
   channels, not forums.
3. In Discord, turn on **User Settings > Advanced > Developer Mode**. Then right-click each channel and
   choose **Copy Channel ID**.
4. Add the four channel IDs and `DISCORD_BOT_TOKEN` in Netlify. Use the token the bot already uses:
   pressing **Reset Token** would disconnect the running bot.

## 4. Google Calendar

1. In [Google Cloud](https://console.cloud.google.com), create or pick a project.
2. **APIs & Services > Library**: enable **Google Calendar API**.
3. **IAM & Admin > Service Accounts > Create service account**. It needs no project roles.
4. Open it, then **Keys > Add key > Create new key > JSON**. A file downloads. Keep it out of this
   folder. If Google says key creation is blocked by an organisation policy, an admin has to allow it.
5. In Google Calendar, open the calendar's **Settings and sharing**. Under the people it is shared with,
   add the service account's email with **See all event details**. If it is a Workspace calendar, an
   admin may have to allow sharing outside the organisation.
6. On the same page, copy the **Calendar ID** under **Integrate calendar**.
7. Add the three `GOOGLE_…` variables in Netlify. Paste `private_key` whole, from `-----BEGIN` to
   `-----END PRIVATE KEY-----`. Line breaks written as `\n` are fine.
8. Deploy again, check the board, then delete the downloaded JSON file.

The board skips events whose visibility is **Private**. All others show their title, time and location.

## 5. The big screen

1. Open `https://board.compassfellowship.app/screen` and enter the passcode.
2. Make the browser full screen, and turn off sleep and the screen saver.

It refreshes every minute, reloads when a new version is live, and picks up again after losing the
network. The passcode is needed again after 30 days.

## Check it worked

- In a private window, `https://board.compassfellowship.app/api/feed` says "Passcode needed".
- After signing in, no tile says "Sample data".
- A pull request's preview link says "Sample data".
- `/change` opens without a passcode, and the QR code on the screen leads there.

## Later

- **Sign everyone out:** change `BOARD_PASSCODE` and deploy.
- **A tile still says "Sample data":** the same log lists which variables are missing.
- **A tile says "Last updated … ago":** look at **Logs > Functions** in Netlify. A 401 means a wrong key, 403
  means missing permission, 404 a wrong ID, and 429 means Discord asked the board to slow down.
- **The address changes:** the QR code is a fixed picture, so make a new one:

  ```bash
  npx qrcode -t svg -q 2 -o public/qr-change.svg "https://NEW-ADDRESS/change"
  ```
