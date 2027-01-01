// Which automatic backups to throw away. The newest few are all kept, for a slip that is noticed at once. Before those, the last one of each day
// is kept, so that something lost weeks ago can still be found; a day nobody changed anything on has none and does not count.
const BACKUP_DAYS = 30;
function oldBackups(all, recent) {
  // all: [{ id, day }], the newest first
  const days = new Set();
  return all
    .filter((b, i) => {
      const last = !days.has(b.day) && days.size < BACKUP_DAYS;
      if (last) days.add(b.day);
      return i >= recent && !last;
    })
    .map(b => b.id);
}
const isCampaign = b => isObj(b) && isObj(b.state) && Array.isArray(b.state.pilots);
// What the GM gets to see of a backup: the same as a file from "Archive records", without the codes and seats of the table.
const backupFile = b => ({
  pilots: b.state.pilots,
  kills: b.state.kills || [],
  missions: b.state.missions || [],
  company: b.state.company || {},
  gmPilots: (b.gm && b.gm.pilots) || []
});
// The campaign becomes another one. The codes and seats stay, so nobody has to sign in again, and so do the pop-ups: one that was read long ago
// does not open again. It has to stay the same object, so that a request still arriving works on the new campaign too.
function replaceCampaign(DB, b) {
  const { gmPin, gmToken, players, pops } = DB,
    next = Object.assign({}, b, { gmPin, gmToken, players, pops, rev: (DB.rev || 0) + 1 });
  Object.keys(DB).forEach(k => delete DB[k]);
  Object.assign(DB, next);
  tidyDB(DB);
}
