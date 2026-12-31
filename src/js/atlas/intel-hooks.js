/* ===== intel atlas hooks ===== */
// A marker counts as destroyed (or, for an explosion, set off) when the date on show is on or after its date:
// an earlier map than the marker's date shows it intact, a later one shows it destroyed, and on the same
// map the campaign date decides.
const MKK = t => {
  const x = PD(t);
  return x ? x.y * 10000 + x.m * 100 + (x.d || 1) : null;
};
const MKGONE = dd => {
  const k = MKK(dd);
  if (k == null) return false;
  const c = MKK(campDate()),
    p = phaseFor(dd);
  if (p == null) return c != null && c >= k;
  if (p < V.ph) return true;
  if (p > V.ph) return false;
  return c != null && c >= k;
};
/* ===== end of intel atlas hooks ===== */
