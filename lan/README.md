# Mercenary Evaluation: LAN table (1 GM + up to 8 players)

> This is the LAN table edition of the MUTcE tracker, packaged for running your own table. The single-user tracker is `index.html` in the repository root. This edition includes the Star Atlas (35 maps from 2750 to 3067) and table chat. Star and planet survey values derive from the MegaMek/MekHQ planetary-systems data (CC BY-NC-SA 4.0) and Sarna.net.
> Chat and the dice feed go to everyone at the table. Whispers go only to the GM.


A spin-off of the single-file tracker. One computer runs `server.js` and holds the
campaign; everyone else opens the page in a browser on the same Wi-Fi or network.

## Run it
1. Install Node.js 16 or newer (https://nodejs.org). Nothing else to install.
2. Keep `server.js` and `index.html` in the same folder, then run `node server.js`
   (or double-click `start.bat` on Windows, `start.sh` on Mac/Linux).
3. The window prints the addresses, for example `http://192.168.1.20:3000`, and the **GM code**.
4. Players open that address on their phones or laptops. The GM opens it too and enters the GM code.
5. If players cannot connect, allow Node.js through the firewall on the host machine
   (Windows asks the first time). To change the port: Mac/Linux `PORT=8080 node server.js`; Windows `set PORT=8080 && node server.js`.

## Who can do what
| | GM | Player |
|---|---|---|
| Everything on every tab | edit | view (Personnel and Unit Dossier) |
| Own pilot: name, picture, materiel, traits, injuries, biography, service record | edit | edit |
| Wallet, kills, gunnery/piloting, KIA, payouts, company file, Combat Ledger, archive/restore/purge | edit | no (Combat Ledger hidden) |
| Dice, hit location and cluster tools | use | use |
| Assign pilots to players, free a seat | **Seats** button | no |

The server enforces this, so a player cannot get around it by editing the page. It also checks that
every value has the right shape and size (for example, a picture must be an image), and repairs badly shaped
fields it finds in a saved campaign when it starts.

## Shared rolls
Every Fire Control, DFA, Charge, Damage and Cluster roll is posted to the **ROLLS** bar at the
bottom of everyone's screen. Tap it to open the last 60 rolls. Tool settings (modifiers, selected
target and so on) stay personal to each device.

## Joining and rejoining
- **Missing in action (MIA).** For a pilot whose player has left. Only the GM can set it. Three ways: tick **MIA** beside KIA on the pilot's record (the two are alternatives: ticking one clears the other, so a pilot can go straight from missing to killed or back, and any circumstances you wrote carry across); press **Free seat + MIA** in the Seats panel (removes the player and marks their pilot in one step); or use **Mark MIA** in the Seats panel's "Pilots without a player" list. An MIA pilot is still alive and the record stays fully editable. They move to a "Missing in action" group in the roster, get a teal MISSING stamp, are skipped by the dice roller and the "All active pilots" button, and cannot be claimed by a new player at sign-in (the GM can still assign them). Unticking MIA marks them recovered and writes a one-line note ("Missing in action DATE — NOTE. Recovered DATE.") into Past engagements. Ticking KIA clears MIA. The single-user page does not know about MIA, so an exported MIA pilot shows as active there.
- The sign-in screen is a ComStar ROM secure-terminal: an ASCII banner, a short boot sequence (tap it to skip), then prompts and numbered options for rejoining, joining as a player, or entering as the GM. The timestamp line uses the device's own month, day, hour and minute with the year shifted by 1024, so 2026 reads as 3050, 2027 as 3051 and so on. The HPG LINK and SEATS lines reflect the real server state. Inside the Android app the typing animation is skipped, because the app's own home screen already played it.
- A player picks a name and their pilot once. After that they can rejoin from any device with
  **Rejoin as** (their phone also remembers them). Names are not passworded: this is meant for a
  trusted table on a home network. Do not expose the server to the internet.
- A player who has been away for an hour or more gets the sign-in terminal again: the phone was locked or in another app, the page was closed, or nobody had touched it. **Rejoin as** their own name takes them back to the page as they left it, unsent text included. A page that is only being looked at (the atlas on a big screen) is left alone until somebody touches it. The GM never gets it.
- The terminal hums quietly, like an old screen. Browsers keep a page silent until somebody has touched it, so on a first visit the hum starts with the first tap. **[S] SOUND** at the foot of the terminal switches it off on that device.
- The GM code is saved with the campaign and printed at startup. Set your own with `GM_PIN=1234 node server.js` (Windows: `set GM_PIN=1234 && node server.js`).
- Five wrong GM codes from one device in a minute locks GM login for that device for a minute. Other devices, including the GM's, are not affected.
- The name "GM" is reserved and cannot be used by a player.

## Your data
- Saved automatically to `data/campaign.json`. A timestamped backup goes to `data/backups/` every
  10 minutes when something changed. The newest 30 are kept, and from before those the last one of each day of play, for 30 days of play.
- To go back to one of them, use **Backups** in the GM's table bar.
- **Archive records** (GM only) still downloads a JSON file. **Restore records** loads one into the
  shared campaign for everyone.
- To start over: stop the server and delete the `data` folder, or use the purge button as GM.

## Backups
**Backups** in the GM's table bar lists the automatic copies by day. Pick one to see how many pilots and missions it holds and which of them are no longer
at the table. **Restore** takes the whole campaign back to that moment for everyone; what was there is saved as a backup first, and players keep their
seats. **Download** makes a file for Restore records. A recording that no mission used for two weeks is gone, and going back does not bring it back.

## Notes and limits
- Edits are shared field by field, so two people editing different things never collide. If two people change the
  same list or record at the same moment (injuries, traits, objectives, inventory), both changes stay. In the same
  line of text the later one wins.
- Somebody else's change never disturbs what you are doing: the text you are typing, a half-filled form, an open menu
  and your place on the page stay as they are.
- The server gives a sign of life every 20 seconds. A phone that was asleep or changed networks notices a dead link and
  catches up by itself. If half a page arrives because the link broke while loading, it fetches itself again. A tab nobody
  has looked at for a minute rests, and catches up when you come back to it.
- If the link drops, the bar shows LINK LOST and the page reconnects on its own; the host
  machine has to stay on and the server running during play.
- If the link drops while someone is typing, their text is kept in their browser, even if they reload, and is
  sent when the link is back. It is left out if somebody changed the same field in the meantime.
- A change is on disk before it is confirmed. Only a very large campaign, or a slow disk, is written up to 0.4 seconds later;
  if the power goes in that moment, the open pages send it again once the table is back.
- You can copy a new `index.html` over the old one while the table runs: the last whole page is served until the copy is complete.
- If the campaign cannot be saved (a full disk, for example), the GM sees a red bar, and the server keeps trying.
- If `campaign.json` is damaged, the server keeps a copy of it and starts from the newest backup it can read.
- A player can store up to about 300,000 characters in one field. Seat names cannot look like "GM".
- Names of hidden star systems are blanked, with or without spaces and hyphens, everywhere players look: missions, kill records, postings, reports and
  shared intel. Chat and dice text are sent as typed, and so are names players give their own pilots.
- The ROLLS history is kept in memory only and clears when the server restarts.
- The old single-user `localStorage` data is not used here. To bring an existing campaign across,
  use **Archive records** in the old page, then **Restore records** as GM in this one.

## Operations tab (missions and campaign arcs)
The **Operations** tab (formerly Missions) is the campaign's operations log. The GM adds and edits missions; everyone else can open and read them but not change them.
Each mission records: operation name, status (planned, in progress, success, partial success, failed, aborted), type, in-universe date, employer, world, opposition, briefing, a checklist of objectives, the pilots deployed, contract payout, salvage value, enemy units destroyed, own losses and a debrief. A strip at the top totals missions, outcomes, success rate, enemy units destroyed and C-bills earned.
- **Operations** tie missions into a campaign arc. Click **+ New operation**, give it a name, dates, theatre, employer, strategic overview and campaign objectives, then add missions to it with **+ New mission in this operation**, or pick the operation in any mission's briefing (choose "None" to take a mission out again). The list shows each operation with its missions underneath and stand-alone missions in an **Unassigned** group. An operation's **Operation record** lists its missions with a running total of outcomes and C-bills earned, and its **Operation conclusion** holds how the arc ended. Removing an operation keeps its missions; they simply become unassigned.
- **Credit mission to deployed pilots** adds 1 to each deployed pilot's mission count (the figure the lethality rating on their sheet uses). It can be done once per mission and undone with **Undo credit**, so it cannot double-count. Removing a credited mission takes the credit back.
- Recording a payout does not change any wallet. Pay out through the Combat Ledger as before.
- Records purge also erases missions. Restoring a file that has no missions (such as one saved before the Missions tab existed) leaves the mission log as it is.

## Mission audio
Every mission and operation has two places for a recording: one under the briefing and one under the debrief.

- The GM presses **+ Load briefing audio** (or drops a file on the box). MP3 plays on every device; M4A, WAV, OGG and FLAC work in most browsers. One recording can be up to 25 MB, which is about 25 minutes of MP3.
- Players see a play button as soon as the file is up and can play it at any time, also long after the mission. The wave can be tapped to jump to a place. The recording goes on while you look at other tabs, with a strip at the foot of the page to stop it. If the link breaks while a file is sent or received, it goes on by itself once the link is back.
- The files are in `data/audio`. To move or copy the table, take the whole `data` folder. The timestamped backups in `data/backups` do not hold the sound.
- **Archive records** in the page makes one file with the campaign and its recordings (up to 150 MB of sound).
- A recording no mission uses any more is deleted after two weeks.

## Taking the campaign back to the single-user page (GM)
Click **Export to single-user** in the bar at the top. A file named `mutce-single-user-save-DATE.json` downloads.
In the single-user MUTcE page, open **Restore records**, choose that file and confirm. This replaces what that
page holds with the table's pilots, kills and company file. It does not carry the file reference, which that page
makes itself. The file includes the mission log, and the single-user page's own Missions tab shows it. Players do not see this button.

## Single-user page
`single-user/index.html` (also published at the artifact link) is the offline, one-person version. It has the same Missions tab, saved in the browser like the rest of its data. Its **Archive records** file and the LAN **Export to single-user** file are interchangeable: either can be restored into the other with **Restore records** (GM Import on the LAN page), missions included.

## Field tools: punch, kick and PSR
- **Fire-Control Terminal** (Field Tools, first tool) now has **Punch attack** and **Kick attack** panels beside Death From Above and Charge. Each builds the target number from the attacker's Piloting skill (kick is -2) plus attacker movement, target movement, prone and immobile targets, woods and partial cover, damaged arm or leg actuators (a shoulder hit blocks punches, a hip hit blocks kicks), the target-elevation rules, and an optional **Increased difficulty (+1)** box. Heat, range and sensor modifiers are not applied to physical attacks. Rolls are announced to the table feed as PUNCH and KICK.
- **PSR check** is a new tool in Field Tools. Tick each modifier that applies (20+ damage, reactor shutdown, gyro, per-leg hip/upper/lower/foot actuators, leg destroyed earlier, charges and DFA, water depth, falls, other). It shows the target number, flags automatic falls, rolls 2D6, and keeps a roll log. Rolls are announced as PSR.
- Both tools are in the LAN page and in `single-user/index.html` (and therefore in the Android app's offline mode). Modifier values come from the A Game of Armored Combat reference card (7th printing).

## GM pilots and the private GM log
The GM can add NPC pilots in Field Tools > Fire Control ("GM pilots"). Change a GM pilot's Gunnery and Piloting with the - / + buttons while rolling. Their rolls, and any roll made with the lock box ticked in the bottom bar, appear only in the **GM log** tab. Players never see GM pilots or private rolls.

## If a browser cannot connect by IP address (Brave and others)
The table runs on plain `http://`, with no certificate, so some browsers need a nudge:
1. **Type the whole address**, for example `http://192.168.1.20:3000`. Without `http://`, Brave tries `https://` first and the page never loads.
2. If Brave shows a warning such as "Your connection is not private", "can't provide a secure connection" or an HTTPS-only page, choose **Proceed / Continue to site**. To stop it asking: Settings > Shields > **Upgrade connections to HTTPS** off (or not Strict) and **Always use secure connections** off.
3. **Same network:** the phone or laptop must be on the same Wi-Fi as the host. Guest Wi-Fi and some routers block devices from talking to each other ("client isolation").
4. **Firewall:** allow Node.js through the firewall on the host machine (private networks).
5. **Blocked site data:** if Brave Shields is set to block all cookies and site data, the page now still works, but the sign-in is kept only in memory: you sign in again after a reload. The sign-in screen shows a warning line when this happens.
6. **VPN or private DNS** on the phone can hide local addresses. Turn it off while playing.

## "403" or "Wrong GM code"
The table server only answers **403** in two cases: a wrong GM code at sign-in, or a player trying a GM-only action. It never returns 403 for the page itself.
- **Wrong GM code:** use the code printed in the host window. A trailing space, dashes or full-width digits from a phone keyboard are now ignored. After 5 wrong tries from one device it waits a minute (429).
- **A 403 page in the browser** (not inside the sign-in screen) means the address is not reaching the table server at all: another device or service owns that IP or port. Check the address in the host window.
- After updating `server.js`, restart the server window so the change takes effect.

## Rules edition (2026 Core or Total Warfare)
Field Tools has a **RULES** switch: **2026 Core** (default) or **Total Warfare**. It changes the punch and kick modifiers, charge and DFA, PSR modifiers, the fall table and the punch location table. At a table the GM sets it and everyone follows. `RULES-EDITIONS.md` lists every difference and what is still unsettled.

## Intel tab
The GM writes reports here, each one **GM only** until its *shared* box is ticked. A report's location links to the atlas. On a planet in the Star Atlas the GM can also place markers: a base camp, a supply depot, an enemy position or an explosion. An explosion grows with its radius in kilometres: a target while it is still to come, a glowing blast once it is set off. Leave the name blank and only the explosion shows. A date makes a marker show as destroyed, or an explosion as set off, on the maps from then on. Players see only what is shared. The server keeps intel apart from the rest of the campaign and never sends players the rest.

## Star Atlas tab
The **Star Atlas** tab is the in-world stellar atlas. The GM types the campaign date in its toolbar and the map follows it: 35 maps from the Star League in 2750 to 3067, nearly month by month through the Clan invasion. A date up to July 3049 opens the map from before the invasion, a later one the map with the Clans already in the Periphery. The maps show which Clan really held a world, not what the Inner Sphere had heard. Players see the same map and sites and cannot edit it. Restart `server.js` after updating so the new mission fields are accepted. The offline page (`single-user/index.html`) has the same atlas.

**Deep Periphery**, next to the dates, adds 169 far systems and 16 nebulae: the Hanseatic League, Nueva Castile, the New Delphi Compact, the way stations of the Clans and more. It is off to start with. Everybody switches it for their own screen, and it comes on by itself when you search for a far system or open a mission there. Who runs a Clan station out there is on its card from the day the Clan came. **Homeworlds**, beside it, adds the 47 systems of the Clan homeworlds with their true owners on every map, also before anybody in the Inner Sphere knew of them. Another 286 small systems along the edge of the Inner Sphere are always on the chart: lost colonies of the Star League years, bandit worlds and lone stars. Most far systems have no neighbour within 30 light years, so the travel planner finds few routes out there.

**Travel time and jump route**, under the chart, works out how long a trip takes. Pick where it starts and where it ends (or tap a system and use *Travel from here* and *Travel to here*). It finds the quickest chain of jumps of 30 light years or less, draws it on the chart and lists the trip day by day with dates: the burn to the jump point, every jump and recharge, and the burn in. Everybody at the table can plan their own trip; nobody else sees it.

The rules behind it: DropShips burn at 1 g and turn over half way. The drive charges at each stop for the recharge time on the system's card. Recharge stations shorten that by 75% in Clan hands, 66% if the Star League built them, 40% in the Inner Sphere, and 25% where the system's best world has tech rating D or F. The numbers are one line, `RTOFF`, in the page.

In Operations, a mission's location opens the atlas when you tap it. A pinned site opens on its pin. A typed location such as "Goat Path III", "Mission City" or "Thorn, Goat Path" opens that planet, or the system if the planet is unclear. The GM also gets "Pin a site here" to place the pin on that planet. Players can use these links too; looking changes nothing.

## Pop-up messages
**Pop-up** on the GM's table bar opens a text window on the screen of one player, of several or of everybody. It appears right away, on top of whatever they are looking at, and stays until it is tapped. A player who is away, or still at the sign-in terminal, gets it when they are back. The list under the button shows who has read it (✓); **Take back** removes it from the screens of those who have not. A player sees only their own pop-ups, and nothing tells them who else got one. The last 40 are kept with the campaign. The text is sent as typed.

## Table chat
Open the bar at the bottom and pick **Chat**. Everyone shares the Table channel. Players also have a private line to the GM, and the GM has one thread per player. The GM can delete any message with ✕.

## Local Postings (side jobs between missions)
The **Local Postings** tab runs downtime jobs between major missions. It has two views:
- **Posted:** jobs the GM puts on a board, with a briefing, a reward and a number of places. Players take one and write how they will do it. The GM can post from 24 **ready-made jobs** (`pregen-jobs.json`, which you can edit), each with private GM notes on what a complication or a failure costs.
- **Submit your own:** players file their own job and choose whether it is secret. Other players can join an open job; each joiner adds their own bonus and it stacks (the GM can halve it).

The roll is 2D6 + (6 − Gunnery or Piloting) + joiners + the GM's modifier (at most ±3). 11 or more is a clean success, 8 to 10 a success with a complication, 7 or less goes wrong; a natural 2 always goes wrong and a natural 12 always succeeds. Each job gets one roll, made by the server. Until the GM publishes, the player only sees "In motion": the GM can let it stand, soften it one step, hold it for later or let the job fall through. Players never see the dice or the ruling.

The GM sets how many jobs each player gets per downtime week, starts each new week, and can hide the whole tab from players. Player names have no passwords, so someone who joins under another player's name can read that player's secret jobs. The GM applies rewards and damage by hand.

## Compact Field Tools
Field Tools starts in a compact layout. The **Compact tools: on/off** button switches back to the full layout; each device remembers its own choice. Delete `compact-tools.js` to remove it.

## Planet surfaces
Every planet in the Star Atlas has a generated surface built from its survey data (continents, seas, ice caps, craters, lava, gas-giant bands). Each world is different and looks the same on every device. The worlds of Sol are painted the same way, but laid out by real maps; Mars has the seas its survey values give it. Asteroids and the smallest moons are too light to be round, so they are lumps: those of Sol have their measured proportions. In a system view every world is shown as a small globe of its own surface. One tap on a surveyed planet in a system opens its orbit view.

## Data sources

Star and planet data comes from [MegaMek Data](https://github.com/MegaMek/mm-data) (CC BY-NC-SA 4.0) merged with [Sarna.net](https://www.sarna.net/). Where the two disagree, Sarna is used. Planets neither source describes are generated from real exoplanet survey rates and are not canon.

The worlds of Sol are laid out by public maps: NASA/JPL/USGS mosaics as packed in ESA's [planetary-coverage](https://pypi.org/project/planetary-coverage/) (Copyright (c) 2020-2025, Osuna / CNRS / Nantes Université / ESA / CNES, BSD 3-Clause), NASA's Blue Marble, Natural Earth, and the MOLA shape model of Mars (NASA/GSFC). Mars and Venus follow the BattleTech survey values, so Mars has its seas.

## Licence
Free for any noncommercial use, under the PolyForm Noncommercial License 1.0.0 (`LICENSE`): use it, change it, share it, keep the "Required Notice" line
with the link to [MUTcE](https://github.com/CoathangerMD/MUTcE), and do not make money with it. The star and planet data is under CC BY-NC-SA 4.0.
