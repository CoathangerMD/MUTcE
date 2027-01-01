const $ = s => document.querySelector(s);
//@if solo
//@include src/js/solo/store.js
//@else
let S = { pilots: [], kills: [], missions: [], gmPilots: [], sel: null, payee: null, tab: 'pilots' };
const save = () => {
  try {
    localStorage.setItem('mercUI', JSON.stringify({ sel: S.sel, payee: S.payee, tab: S.tab, tool: S.tool, msel: S.msel }));
  } catch (e) {}
  if (typeof sched === 'function') sched();
  if (typeof gmSched === 'function') gmSched();
};
//@end
const uid = () => Math.random().toString(36).slice(2, 9);
const fmt = n => (Number(n) || 0).toLocaleString() + ' C-bills';
