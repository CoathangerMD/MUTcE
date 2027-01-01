// Charge attack corrections. 2026 Core: a missed charge leaves the attacker where it is (Core p. 78; changelog, Combat 25). Both books: a prone 'Mech cannot be charged.
// Usage: node apply-charge.js <page.html> [--undo]      Undone first and applied last, after apply-opfold.js: it puts its own day on top of the version log.
const fs = require('fs'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8');
const MARK = "ed().chargeMissStay";
if (UNDO && !s.includes(MARK)) { console.log(f, 'nothing to undo'); process.exit(0); }
const TOP = '<summary>Version log</summary><dl>', LOG = '<dt>2026.12.29</dt><dd><ul><li>Charge: with the 2026 Core rules a missed charge now leaves you in your hex. The Prone box is gone from the charge, because a prone \u2019Mech cannot be charged.</li></ul></dd>';
const L = [
  ["chargeDmg:'tmm',dfaForced:true,", "chargeDmg:'tmm',chargeMissStay:true,dfaForced:true,"],
  ["chargeDmg:'hexes',dfaForced:false,", "chargeDmg:'hexes',chargeMissStay:false,dfaForced:false,"],
  ["        :'You move into the hex to the right or left of your forward arc (your choice, unless it is prohibited terrain).')};", "        :ed().chargeMissStay?'You stay in the hex you charged from. A missed charge displaces nobody.':'You move into the hex to the right or left of your forward arc (your choice, unless it is prohibited terrain). If neither hex is allowed, you stay where you are.')};"],
  ["col('Target state',cb('Prone (\u22122)','prone'),", "col('Target state',isD?cb('Prone (\u22122)','prone'):h('p',{class:'hint',textContent:'A prone \u2019Mech cannot be charged.'}),"],
  [TOP, TOP + LOG],
];
if (UNDO || s.includes(MARK)) L.slice().reverse().forEach(([x, y]) => { if (s.split(y).length !== 2) throw new Error(f + ': an earlier version of this change is in the page: ' + y.slice(0, 60)); s = s.replace(y, () => x); });
if (!UNDO) L.forEach(([x, y]) => { const n = s.split(x).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 60)); s = s.replace(x, () => y); });
fs.writeFileSync(f, s); console.log(f, 'charge corrections', UNDO ? 'taken out' : 'in');
