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
