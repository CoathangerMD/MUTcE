# Working on MUTcE

One source, three versions. Nothing to install for a build; Node 18 or newer for the tests.

| Version | Comes from | Built by |
|---|---|---|
| Single user: `index.html` | `src/` + `lan/sidejobs.js`, `lan/compact-tools.js` | `node build.js` |
| LAN table: `lan/index.html`, `lan/server.js`, `mutce-lan.zip` | `src/` + the rest of `lan/` | `node build.js` |
| Online table (Cloudflare) | the finished `lan/` folder + `online/worker.js` | `online/build.js`, run by `wrangler deploy` |

Commit the built files together with the source: people download them from the repository.

## Where things are
- `src/page.html`: the page itself. It lists every script in order, and says which parts only one version gets.
- `src/js/core`, `pilots`, `missions`, `company`, `tools`, `atlas`, `intel`: shared by all versions.
- `src/js/solo`: single user only (saving in the browser, Local Postings without a server).
- `src/js/lan`: LAN and online only (syncing, chat, seats, sign-in).
- `src/data`: star systems, owners, planets, routes, one entry per line. `src/data/maps`: the pictures.
- `src/server/lan.js`: the table server, for LAN and online alike: files, connections, requests. It becomes `lan/server.js`; do not edit that one.
- `src/server/rules`: what a value may look like and who may see and change what. One copy for every version: the server includes all of it, the
  single-user page the Local Postings part. A server of your own can include it too.
- `src/js/vendor`: code by others, used as it comes.

The scripts are pieces of one long script, not modules. The files in `src/js/atlas` together form a single function (it opens and closes
in `page.html`), so their order there matters. An `@if` holds whole statements, so every file can be read, and laid out, by itself.

`npm run format` lays the code out with Prettier. Run it before a commit, then build.

## When the star atlas starts
Loading a page does not prepare the atlas; the first use of `ATLAS` does (`on-demand.js`). So do not touch `ATLAS` in code that runs on every load
or redraw unless the atlas is really wanted: test `S.tab === 'atlas'` first. The planets are in a data block of their own in `page.html`.
A table takes that block out and sends it as a file of its own, `planets-….js`, which devices keep (`src/server/page-parts.js`). `lan/index.html` stays whole.

## Short names in the star atlas
The atlas is the oldest part and uses short names. These carry most of it:

| Name | What it is |
|---|---|
| `V` | what is on screen: level, system, planet, era. Explained in `view-state.js` |
| `SYS`, `sysBy(name)` | all systems; one of them. In a system: `n` name, `lb` name shown, `x` `y` light-years, `sx` `sy` on the chart, `sp` spectral class, `rc` recharge time, `nb` neighbours within a jump, `o` owner per era, `rg` region |
| `PL`, `plOf(name)` | planets by system; those of one system that exist in the era shown. In a planet: `n` name, `pos` orbit, `ty` type, `g` gravity, `at` air, `tp` temperature, `mo` moons, `stn` a station, `mof` moon of, `sat` in orbit around |
| `PHASES`, `phaseFor(date)` | the eras; the one a date falls in |
| `FAC`, `own(system)` | houses and clans, name and colour; who holds a system in the era shown |
| `LBN`, `SNM`, `MPL` | the name to show for a system; its present name if it was renamed; the planet a mission is on |
| `HID(system)` | hidden from this player. Always false on the single-user page |
| `curM`, `curP`, `mc` | the mission picked, the planet open, how many missions a place has |
| `ROOT`, `M`, `$`, `E` | the atlas element, its SVG, a lookup inside it, escaping for HTML |
| `vb`, `SB`, `PZ` | what part of the chart, of a system and of a planet is in view |
| `go`, `draw`, `side`, `crumb`, `chrome` | change level; redraw the picture, the side panel, the path at the top, the buttons |
| `RT…`, `TL…`, `NEB…`, `ST…`, `SEC…` | travel planner, timeline, nebulae, stations, hidden systems |

## Directives
`//@if solo`, `//@if lan`, `//@else`, `//@end`, `//@include file` and, inside a line, `/*@data file*/`. They are described at the top of `build.js`.

## Tests
`npm test` checks that the built files are up to date, then tests the pages and both tables. Browser tests need Playwright; the online table
needs `npm install` in `online/` first. Without them those tests are skipped and say so.

| Test | What it covers |
|---|---|
| `build` | the build, the zip, the private build |
| `pages` | the single-user page: every tab, a reload |
| `archive` | archive, purge and restore with a recording, damaged and older files, Local Postings in the single-user page |
| `rules` | Field Tools against the tables in the books, both editions |
| `route` | the travel planner, checked against a second search |
| `backups` | which automatic backups are kept, and that both tables hand them out and fall back on them |
| `tables` | LAN and online: sign-in, who may see and change what, live edits, export and restore, Local Postings |

GitHub runs all of this after every change to `main` and for every pull request (`.github/workflows/tests.yml`).

`npm run test:save -- path/to/file.json` puts a real campaign through all three versions: a file from Archive records, or a table's
`campaign.json`. It works on copies and changes nothing in the file. **Do not commit campaign files: this repository is public.**

`npm run test:upgrade -- path/to/older/MUTcE [campaign file]` checks an update before you publish it: the older version saves a campaign, the new one takes
over the same storage, and the older one gets it back, for all three versions. `git worktree add ../older b67035e` gives you the version from before 1.0.

## A private campaign
Keep it in a folder **outside** this repository, with only the files that differ, at the same paths:

    my-campaign/
      src/data/owners.json      stands in for src/data/owners.json here
      lan/secret-systems.json   stands in for lan/secret-systems.json here

`node build.js --private path/to/my-campaign` writes the finished tables to `my-campaign/out`. For Cloudflare, tell the deploy to use it. In `online/`:

- Mac, Linux: `MUTCE_LAN=/full/path/my-campaign/out/lan npx wrangler deploy`
- Windows PowerShell: `$env:MUTCE_LAN="C:\full\path\my-campaign\out\lan"; npx wrangler deploy`

Without `MUTCE_LAN` the public page is deployed. Deploying replaces the page and the server, not the campaign saved online; take a copy with
`/__export` first all the same.

A private copy made before 1.0 is a finished page, not a set of files. It keeps working as it is.
To move it over, compare it with the public page of the same date and put only the differences in the private folder.
