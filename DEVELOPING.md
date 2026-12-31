# Working on MUTcE

One source, three versions. Nothing to install for a build; Node 18 or newer for the tests.

| Version | Comes from | Built by |
|---|---|---|
| Single user: `index.html` | `src/` + `lan/sidejobs.js`, `lan/compact-tools.js` | `node build.js` |
| LAN table: `lan/index.html`, `mutce-lan.zip` | `src/` + the rest of `lan/` | `node build.js` |
| Online table (Cloudflare) | the finished `lan/` folder + `online/worker.js` | `online/build.js`, run by `wrangler deploy` |

Commit the built files together with the source: people download them from the repository.

## Where things are
- `src/page.html`: the page itself. It lists every script in order, and says which parts only one version gets.
- `src/js/core`, `pilots`, `missions`, `company`, `tools`, `atlas`, `intel`: shared by all versions.
- `src/js/solo`: single user only (saving in the browser, Local Postings without a server).
- `src/js/lan`: LAN and online only (syncing, chat, seats, sign-in).
- `src/data`: star systems, owners, planets, routes, one entry per line. `src/data/maps`: the pictures.
- `lan/server.js`: the table server, for LAN and online alike.

The scripts are pieces of one long script, not modules. The files in `src/js/atlas` together form a single function (it opens in `systems.js`
and closes in `mount.js`), so their order in `page.html` matters.

The Local Postings rules exist twice, in `lan/server.js` and in `src/js/solo/postings-rules.js`. They differ in places, so change both.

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
| `tables` | LAN and online: sign-in, who may see and change what, live edits, export and restore, Local Postings |

`npm run test:save -- path/to/file.json` puts a real campaign through all three versions: a file from Archive records, or a table's
`campaign.json`. It works on copies and changes nothing in the file. **Do not commit campaign files: this repository is public.**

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

A private copy made before 1.0 is a finished page, not a set of files. It keeps working as it is, and the scripts in `archive/patches/` still apply to it.
To move it over, compare it with the public page of the same date and put only the differences in the private folder.
