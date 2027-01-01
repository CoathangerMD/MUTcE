// The rules of the table: what a value may look like, who may see and change what. The LAN server, the online table (which runs the LAN server)
// and a private Cloudflare server all include this one file, so they cannot drift apart. Nothing in here touches a disk or a connection.
// The host has to bring: rnd(n) a random number below n, hex(n) n random bytes as text, SECRETS the list of hidden systems.
//@include src/server/rules/checks.js
//@include src/server/rules/audio.js
//@include src/server/rules/missions.js
//@include src/server/rules/postings.js
const sjKey = me => pkey(me.name); // whose posting it is: a seat goes by its name
//@include src/server/rules/intel.js
//@include src/server/rules/secrets.js
//@include src/server/rules/tidy.js
//@include src/server/rules/merge.js
//@include src/server/rules/backups.js
