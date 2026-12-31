return {
  mount(host) {
    if (!ROOT) {
      ROOT = document.createElement('div');
      ROOT.id = 'atlas-root';
      ROOT.innerHTML = AT_HTML;
      M = ROOT.querySelector('#at-m');
    }
    host.append(ROOT);
    ROOT.classList.toggle('ro', ATRO());
    if (!BOUND) {
      bindAll();
      BOUND = true;
      CDseed();
      if (!V.held) V.follow = true;
    }
    applyFollow();
    RUN = true;
    PSURF.resume();
    if (PICQ.length && !PICT) PICT = setTimeout(PICSTEP, 30);
    last = 0;
    {
      const was = V.add;
      go(V.l);
      if (was && V.l === 'pl' && !ATRO()) {
        V.add = true;
        M.classList.add('add');
        side();
      }
    }
    if (!LOOPS) {
      LOOPS = 1;
      requestAnimationFrame(loop);
    }
  },
  stop() {
    RUN = false;
  },
  secsync: SECSYNC,
  mpl: MPL,
  sn: SNM,
  focus: FOCUS,
  intelSide() {
    if (RUN && document.querySelector('#at-sd')) side();
  },
  intelMode(on) {
    if (M) M.classList.toggle('add', !!on || V.add);
  },
  intelGo(m) {
    const q = sysBy(m.sys);
    if (!q) return;
    m = { ...m, pv: 2 };
    RGSHOW(q);
    V.assign = null;
    V.mid = null;
    V.sys = SNM(m.sys);
    V.pl = MPL(m);
    V.l = 'pl';
    V.rot = -(m.lon || 0);
    V.pz = 1;
    S.tab = 'atlas';
    save();
    render();
  },
  phaseLabel,
  find: LOC,
  goto: GOTO,
  assign(id) {
    V.assign = id;
  }
};
