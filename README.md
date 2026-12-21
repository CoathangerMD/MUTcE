# MUTcE: Mercenary Unit Threat & Capability Evaluation

A BattleTech mercenary-company tracker with an in-world ComStar ROM look and a built-in Star Atlas (3025 to 3067).

## Single user (just open it)
Download `index.html` and open it in a browser. Data stays in your browser. Nothing to install.

It includes a preview of **Local Postings**, switched off to start: tick "Show the Local Postings tab" in Operations. As GM you post jobs, then switch "Acting as" to any pilot to file or join jobs, and back to GM to roll and rule.

## LAN table (one GM and up to eight players)
Download **`mutce-lan.zip`** (or the `lan/` folder), unzip it, and run `start.bat` on Windows or `start.sh` on Mac and Linux. You need [Node.js](https://nodejs.org) 16 or newer. Everyone on the same network opens the address it prints. Full instructions are in `lan/README.md`.

The LAN table adds **Local Postings**, a board of side jobs between missions that players take, submit and join, with secret jobs and one locked roll per job.

## Online table (Cloudflare)
The `online` folder puts the LAN table on the internet with Cloudflare's free Workers plan. It runs the LAN table's own
`server.js`, so it does everything the LAN table does, behind a private invite link. Setup is in `online/README.md`.

## Updating your own copies
`tools/apply-standalone.js` brings a single-user page you keep yourself up to date (planet surfaces, compact Field Tools,
Local Postings): `node tools/apply-standalone.js lan path/to/index.html`. `tools/apply-planets.js` adds just the planet
surfaces to any page, and `tools/apply-atlas-links.js` makes mission locations open the star atlas. `tools/apply-clan-border.js` draws the red border
between Clan-held systems and the Inner Sphere on the star atlas (it uses Delaunator, ISC licence, in `tools/`). Each is safe to run
again: it replaces its own earlier changes and leaves everything else alone.

Star and planet survey values derive from the MegaMek/MekHQ planetary-systems data (CC BY-NC-SA 4.0) and Sarna.net. BattleTech is a trademark of The Topps Company, Inc. This is an unofficial fan project, if you want to repay me for this project help get others into our game.
