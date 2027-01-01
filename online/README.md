# MUTcE online table (Cloudflare)

The LAN table, on the internet. It runs the LAN table's own `server.js`, so everything the LAN table does works the same
online: shared rolls, chat, the Star Atlas, Local Postings with secret jobs and locked rolls, GM pilots and the GM log.
Only people with your invite link can reach it.

**Cost:** Cloudflare's free Workers plan covers a gaming group: nine people typing for five hours use about half of what it
allows in a day. A domain name is optional (about US$10 a year); without one
the table lives at an address like `mutce-table.yourname.workers.dev`.

**One campaign per deployment.** To host a second campaign, copy this folder and change `name` in `wrangler.toml`.

## What you need
- A free Cloudflare account (cloudflare.com).
- Node.js 18 or newer (the LAN table already needs it).
- This `online` folder sitting next to the `lan` folder of the campaign you want online. For your private campaign, use
  your private `lan` folder, not the public one. The page, rules and Local Postings are taken from that folder.

## First setup
Open a terminal in the `online` folder and run:

    npm install
    npx wrangler login
    npx wrangler deploy

`deploy` prints your table's address. Now set the two secrets. It asks you to type each one:

    npx wrangler secret put GM_PIN
    npx wrangler secret put TABLE_KEY

- **GM_PIN** is the GM code you type to take the GM seat.
- **TABLE_KEY** is the secret part of the invite link. Make it long. This prints a good one:
  `node -e "console.log(require('crypto').randomBytes(12).toString('base64url'))"`

Until both are set the address shows "Table not set up".

## Inviting players
Send each player the invite link: `https://YOUR-TABLE-ADDRESS/join/YOUR-TABLE-KEY`

They open it once on each device; after that the plain address works on that device. You use the same link, then sign in
with your GM code. Without the link, the address only shows "Private table".

A player who has been away for an hour or more gets the sign-in terminal again. Tapping their own name takes them back to
the page as they left it. The GM never gets it.

The terminal hums quietly, like an old screen. On a first visit the hum starts with the first tap, because browsers keep a
page silent until then. **[S] SOUND** at its foot switches it off on that device.

**Pop-up** on the GM's table bar opens a text window on the screen of one player, of several or of everybody. It stays
until it is tapped; a player who is away gets it when they are back. The GM sees who has read it and can take it back.

Player names have no passwords, as at the LAN table: anyone holding the invite link can join under a player's name and
read that player's secret Local Postings. Only send the link to your group. To lock everyone out, set a new TABLE_KEY
(`npx wrangler secret put TABLE_KEY`) and send the new link.

## Moving your LAN campaign online
Stop the LAN table so its file is up to date, then from your `lan` folder run (one line, your address, key and code):

    curl -X POST -H "Content-Type: application/json" -H "x-table-key: YOUR-TABLE-KEY" -H "x-gm-pin: YOUR-GM-CODE" --data-binary @data/campaign.json https://YOUR-TABLE-ADDRESS/__import

This moves everything: pilots, missions, seats, chat, Local Postings and the GM's private pilots. It replaces whatever the
online table held. Everyone reloads the page afterwards. (`curl` comes with Windows 10 and 11, Mac and Linux.)

## Mission audio
Recordings work as at the LAN table: the GM loads them, players play them at any time. One can be up to 25 MB, all together
up to 1 GB. They are not part of `/__export` or the rolling backups; **Archive records** in the page makes a file that
holds them (up to 150 MB of sound), and **Restore records** puts them back.

## Backups
The table keeps its own rolling backups, as the LAN table does: the newest 30, and the last one of each day of play for 30 days of play.
The GM finds them under **Backups** in the table bar, to look into, download or restore. Without the page, this lists them, and with `?backup=NAME-FROM-THE-LIST` instead of `?backups` (and `-o backup.json`) downloads one:

    curl -H "x-table-key: YOUR-TABLE-KEY" -H "x-gm-pin: YOUR-GM-CODE" "https://YOUR-TABLE-ADDRESS/__export?backups"

To keep a copy yourself, download the whole campaign:

    curl -H "x-table-key: YOUR-TABLE-KEY" -H "x-gm-pin: YOUR-GM-CODE" -o campaign.json https://YOUR-TABLE-ADDRESS/__export

That file can go back into a LAN table's `data` folder, or into the online table with the import command above.

## Updating
Update the files in the `lan` folder, then run `npx wrangler deploy` again. The campaign is kept.

## Your own domain (optional)
In the Cloudflare dashboard: Workers & Pages, your table, Settings, Domains & Routes, Add, Custom domain. The domain has to
be on Cloudflare (Cloudflare Registrar sells them at cost). The invite link then uses your domain.

## Trying it on your own computer
`npx wrangler dev` runs the table locally at http://localhost:8787. Put the two secrets in a file called `.dev.vars`:

    GM_PIN=1234
    TABLE_KEY=test-key
