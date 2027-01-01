# MUTcE: Mercenary Unit Threat & Capability Evaluation

A free BattleTech campaign tracker for running a mercenary unit: a live intelligence file the whole table shares.

MUTcE is a campaign tracker for BattleTech, styled as a ComStar intelligence report on your mercenary unit. It keeps every pilot's skills, injuries, pay and kills, and the unit's missions, contracts and finances. It has a combat ledger, dice and field tools for game night, and side jobs between missions that the GM rolls and rules on. Its star atlas covers the whole Inner Sphere from the Star League in 2750 to 3067, with the Deep Periphery and the Clan homeworlds each one button away. It follows the Clan invasion nearly month by month and lets you zoom down to individual planets in orbit, with missions pinned where they happened. A travel planner finds the jump route between two systems and lays the trip out day by day. The Intel tab holds the GM's reports and puts markers on planets: camps, depots, enemy positions and explosions. Use it on your own as a single page, host it on your home network, or put it online so a GM and up to 8 players see every edit, roll and message live.

## Single user (just open it)
Download [`index.html`](index.html) (the download button is at the top right of that page) and open it in a browser. Data stays in your browser. Nothing to install.

It includes a preview of **Local Postings**, switched off to start: tick "Show the Local Postings tab" in Operations. As GM you post jobs, then switch "Acting as" to any pilot to file or join jobs, and back to GM to roll and rule.

Each mission can hold a recording for its briefing and one for its debrief. They are kept in your browser, not in the page, so use **Archive records** to back them up or to move them to another device.

## LAN table (one GM and up to eight players)
Download **[`mutce-lan.zip`](https://github.com/CoathangerMD/MUTcE/raw/main/mutce-lan.zip)** (or the [`lan/`](lan) folder), unzip it, and run `start.bat` on Windows or `start.sh` on Mac and Linux. You need [Node.js](https://nodejs.org) 16 or newer. Everyone on the same network opens the address it prints. Full instructions are in [`lan/README.md`](lan/README.md).

The LAN table adds **Local Postings**, a board of side jobs between missions that players take, submit and join, with secret jobs and one locked roll per job.

## Online table (Cloudflare)
The `online` folder puts the LAN table on the internet with Cloudflare's free Workers plan. It runs the LAN table's own
`server.js`, so it does everything the LAN table does, behind a private invite link. Setup is in [`online/README.md`](online/README.md).

## Changing MUTcE
`index.html`, `lan/index.html`, `lan/server.js` and `mutce-lan.zip` are built. Edit the files in `src/` (and `lan/sidejobs.js`, `lan/compact-tools.js`),
then run `node build.js`. The online table is packed from the `lan` folder when it is deployed. [`DEVELOPING.md`](DEVELOPING.md) explains the layout, the tests and private campaigns.

Star and planet survey values derive from the MegaMek/MekHQ planetary-systems data (CC BY-NC-SA 4.0) and Sarna.net. BattleTech is a trademark of The Topps Company, Inc. This is an unofficial fan project, if you want to repay me for this project help get others into our game.

## Licence
MUTcE is free, and it is not for making money. Use it, change it, share it and build your own on it for any noncommercial purpose, under the
[PolyForm Noncommercial License 1.0.0](LICENSE). Selling it, or using it or anything made from it commercially, is not allowed.

Whatever you share has to keep the licence and the "Required Notice" line that links to this project. If you make something with it, a line like
"Based on MUTcE, https://github.com/CoathangerMD/MUTcE" where people can see it would be very welcome.

The star and planet data keeps its own licence, CC BY-NC-SA 4.0 (see below), which also rules out commercial use. Code of others keeps its own notice
(`src/js/vendor`).

## Data sources

- Star and planet data: [MegaMek Data](https://github.com/MegaMek/mm-data) (C) The MegaMek Team, licensed CC BY-NC-SA 4.0, merged with [Sarna.net](https://www.sarna.net/) (BattleTechWiki, CC BY-NC-SA). Where the two disagree, Sarna is used. A few worlds that neither source gives numbers for are generated and are not canon. Nebula outlines follow the maps on Sarna.net.
- System positions follow the Sarna Unified Cartography Kit (SUCKit).
- The worlds of Sol are laid out by public maps: NASA/JPL/USGS mosaics as packed in ESA's [planetary-coverage](https://pypi.org/project/planetary-coverage/) (Copyright (c) 2020-2025, Osuna / CNRS / Nantes Université / ESA / CNES, BSD 3-Clause), NASA's Blue Marble, Natural Earth, and the MOLA shape model of Mars (NASA/GSFC). Mars and Venus follow the BattleTech survey values, so Mars has its seas.
- Because that data is CC BY-NC-SA, the star and planet data in this project is shared under the same licence, non-commercially.

MechWarrior, BattleMech, 'Mech and AeroTech are registered trademarks of The Topps Company, Inc. This is an unofficial fan tool, not endorsed by Catalyst Game Labs, Topps or Microsoft.
