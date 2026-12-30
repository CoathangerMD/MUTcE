  return {
    view(me) { sjInit(); return sjView(me); },
    act(me, b) { sjInit(); sjAct(me, b); save(); return sjView(me); },
    pregen: () => PREGEN.filter(x => isObj(x) && typeof x.title === 'string')
  };
})();
var api = async function (p, opt) {
  if (p === '/api/pregen') { if (ME.role !== 'gm') throw new Error('Only the GM can do that.'); return { jobs: SOLO.pregen() }; }
  if (p === '/api/sidejobs') return { ok: true, sidejobs: SOLO.act(ME, (opt && opt.json) || {}) };
  throw new Error('Not available on the single-user page.');
};
