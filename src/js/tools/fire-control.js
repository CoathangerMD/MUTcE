function heatBox(onChange) {
  const zoneOf = v => HEAT_BANDS[HEAT_BANDS.findIndex(b => v >= b[0] && v <= b[1])];
  const cells = h('div', {
    class: 'hcells',
    role: 'slider',
    tabindex: '0',
    'aria-label': 'Heat level',
    'aria-valuemin': '0',
    'aria-valuemax': '30',
    'aria-valuenow': '0'
  });
  const cs = [];
  for (let i = 1; i <= 30; i++) {
    const c = h('i', { class: 'hc', style: '--c:' + zoneOf(i)[3] });
    cs.push(c);
    cells.append(c);
  }
  const ticks = h('div', { class: 'hticks' });
  for (let v = 0; v <= 30; v += 5) ticks.append(h('span', { textContent: String(v), style: 'left:' + (v / 30) * 100 + '%' }));
  const bands = h('div', { class: 'hbands' });
  HEAT_BANDS.forEach(([a, b, m, c]) => {
    const a1 = Math.max(a, 1);
    bands.append(
      h('span', { style: 'left:' + ((a1 - 1) / 30) * 100 + '%;width:' + ((b - a1 + 1) / 30) * 100 + '%;--c:' + c, textContent: '+' + m })
    );
  });
  const digits = h('div', { class: 'ldig' }),
    mod = h('div', { class: 'hmod' });
  const panel = h(
    'div',
    { class: 'lpanel hpanel' },
    h(
      'div',
      { class: 'lhead' },
      h('div', { class: 'ltitle', textContent: 'THERMAL LOAD' }),
      h('div', { class: 'lread' }, digits, h('span', { class: 'lof', textContent: 'HEAT' }), mod)
    ),
    cells,
    ticks,
    bands
  );
  const hint = h('p', {
    class: 'hint',
    textContent:
      'Heat adds to the target number for weapon attacks only. It never applies to physical attacks (punch, kick, charge, DFA) or Piloting rolls. Tap or drag the scale, or use the buttons.'
  });
  const num = h('input', {
    type: 'number',
    min: 0,
    max: 30,
    'aria-label': 'Heat level',
    on: {
      input: e => {
        if (e.target.value !== '') set(Number(e.target.value), true);
      }
    }
  });
  const set = (v, fromInput) => {
    v = Math.max(0, Math.min(30, Math.round(Number(v) || 0)));
    DICE.heat = v;
    cs.forEach((c, i) => c.classList.toggle('on', i + 1 <= v));
    const z = zoneOf(v),
      m = heatMod(v);
    panel.style.setProperty('--lc', z[3]);
    digits.textContent = '';
    for (const ch of String(v).padStart(2, '0')) digits.append(sevenSeg(ch));
    mod.textContent = m ? '+' + m + ' TO HIT' : 'NO PENALTY';
    cells.setAttribute('aria-valuenow', String(v));
    cells.setAttribute('aria-valuetext', 'Heat ' + v + ', ' + (m ? 'plus ' + m + ' to hit' : 'no to-hit penalty'));
    panel.classList.toggle('hot', v >= 24);
    if (!fromInput) num.value = v;
    onChange();
  };
  let dragging = false;
  const fromX = cx => {
    const r = cells.getBoundingClientRect();
    set(((cx - r.left) / r.width) * 30);
  };
  cells.addEventListener('pointerdown', e => {
    dragging = true;
    try {
      cells.setPointerCapture(e.pointerId);
    } catch (x) {}
    fromX(e.clientX);
  });
  cells.addEventListener('pointermove', e => {
    if (dragging) fromX(e.clientX);
  });
  cells.addEventListener('pointerup', () => {
    dragging = false;
  });
  cells.addEventListener('pointercancel', () => {
    dragging = false;
  });
  cells.addEventListener('keydown', e => {
    const k = e.key,
      d =
        k === 'ArrowUp' || k === 'ArrowRight'
          ? 1
          : k === 'ArrowDown' || k === 'ArrowLeft'
            ? -1
            : k === 'PageUp'
              ? 5
              : k === 'PageDown'
                ? -5
                : 0;
    if (d) {
      e.preventDefault();
      set(DICE.heat + d);
    } else if (k === 'Home') {
      e.preventDefault();
      set(0);
    } else if (k === 'End') {
      e.preventDefault();
      set(30);
    }
  });
  const btn = (l, t2, f) => h('button', { type: 'button', textContent: l, title: t2, 'aria-label': t2, on: { click: f } });
  const el = h(
    'div',
    { class: 'heatbox' },
    panel,
    h(
      'div',
      { class: 'heatctl', style: 'margin-top:10px' },
      btn('−', 'Less heat', () => set(DICE.heat - 1)),
      num,
      btn('+', 'More heat', () => set(DICE.heat + 1)),
      btn('Cool', 'Reset heat to 0', () => set(0))
    ),
    hint
  );
  set(DICE.heat || 0);
  return el;
}
function diceView() {
  let rolling = false;
  const A = h('div', { class: 'die' }),
    B = h('div', { class: 'die' });
  const L = DICE.last;
  dieFace(A, L ? L.a : 0);
  dieFace(B, L ? L.b : 0);
  const res = h('div', { class: 'dres' }),
    sub = h('div', { class: 'hint' }),
    verdict = h('div', { class: 'dverdict' }),
    hl = h('ul', { class: 'log' }),
    tacEl = h('div', { class: 'banner' });
  const show = () => {
    const r = DICE.last;
    if (!r) {
      res.textContent = '—';
      sub.textContent = 'Press a roll button';
      verdict.textContent = '';
      tacEl.className = 'banner';
      tacEl.textContent = '';
      return;
    }
    const s = r.a + r.b;
    res.textContent = s;
    sub.textContent = rollBase(r);
    verdict.textContent = rollVerdict(r);
    tacEl.className = 'banner';
    tacEl.textContent = '';
    if (r.tac) {
      void tacEl.offsetWidth;
      tacEl.className = 'banner crit';
      tacEl.textContent = '✸ 12 TAC: CRITICAL CHECK ✸';
    }
    verdict.style.color = r.tn == null ? '' : s >= r.tn ? 'var(--acc)' : 'var(--danger)';
  };
  const drawHist = () => {
    hl.textContent = '';
    DICE.hist.forEach(r => {
      const v = rollVerdict(r);
      hl.append(h('li', { textContent: rollBase(r) + '  ·  rolled ' + (r.a + r.b) + (v ? '  ·  ' + v : '') }));
    });
  };
  // Pilot picker
  const sel = h('select', {
    'aria-label': 'Pilot rolling',
    on: {
      change: e => {
        DICE.pilot = e.target.value;
        refresh();
      }
    }
  });
  const selFmt = p => (p.name || 'Unnamed') + '  (G ' + p.gunnery + ' / P ' + p.piloting + ')';
  fillPilotSel(sel, selFmt);
  // GM pilots: quick Gunnery/Piloting steppers for the selected GM pilot, plus a small manager
  const gmQuick = h('div', { class: 'gmq' });
  gmQuick.hidden = true;
  const stepper = (lab, key) => {
    const v = h('b', { style: 'min-width:20px;text-align:center' });
    const paint = () => {
      const p = dicePilot();
      v.textContent = p && p.gm ? String(p[key]) : '';
    };
    const mk = (l, d) =>
      h('button', {
        type: 'button',
        class: 'smallroll',
        'aria-label': lab + (d > 0 ? ' up' : ' down'),
        style: 'width:40px;padding:6px 0',
        textContent: l,
        on: {
          click: () => {
            const p = dicePilot();
            if (!p || !p.gm) return;
            p[key] = Math.max(0, Math.min(12, (Number(p[key]) || 0) + d));
            save();
            fillPilotSel(sel, selFmt);
            buildGm();
            refresh();
          }
        }
      });
    return {
      paint,
      el: h(
        'span',
        { style: 'display:inline-flex;align-items:center;gap:6px' },
        h('span', { class: 'hint', style: 'margin:0', textContent: lab }),
        mk('−', -1),
        v,
        mk('+', 1)
      )
    };
  };
  const gq = [stepper('Gunnery', 'gunnery'), stepper('Piloting', 'piloting')];
  gmQuick.append(h('span', { class: 'gtag', textContent: '🔒 GM pilot · rolls go to the GM log only' }), ...gq.map(x => x.el));
  const paintQuick = () => {
    const p = dicePilot();
    gmQuick.hidden = !(p && p.gm);
    gq.forEach(x => x.paint());
  };
  const gmList = h('div'),
    gmSum = h('summary');
  const buildGm = () => {
    if (!canGm()) return;
    gmList.textContent = '';
    gmSum.textContent = 'GM pilots (' + (S.gmPilots || []).length + ') · private';
    S.gmPilots.forEach(p => {
      const num = (key, lab) =>
        h('input', {
          type: 'number',
          min: 0,
          max: 12,
          value: p[key],
          'aria-label': lab,
          on: {
            change: e => {
              p[key] = Math.max(0, Math.min(12, Number(e.target.value) || 0));
              e.target.value = p[key];
              save();
              fillPilotSel(sel, selFmt);
              refresh();
            }
          }
        });
      gmList.append(
        h(
          'div',
          { class: 'gmrow' },
          h('input', {
            type: 'text',
            value: p.name,
            'aria-label': 'GM pilot name',
            on: {
              input: e => {
                p.name = e.target.value;
                save();
              },
              change: () => {
                fillPilotSel(sel, selFmt);
                refresh();
              }
            }
          }),
          h('span', { class: 'hint', style: 'margin:0', textContent: 'G' }),
          num('gunnery', 'Gunnery'),
          h('span', { class: 'hint', style: 'margin:0', textContent: 'P' }),
          num('piloting', 'Piloting'),
          h('button', {
            type: 'button',
            class: 'smallroll',
            style: 'width:auto;padding:6px 10px',
            'aria-label': 'Remove GM pilot',
            textContent: '×',
            on: {
              click: () => {
                S.gmPilots = S.gmPilots.filter(x => x !== p);
                if (DICE.pilot === p.id) DICE.pilot = null;
                save();
                buildGm();
                fillPilotSel(sel, selFmt);
                refresh();
              }
            }
          })
        )
      );
    });
    if (!S.gmPilots.length) gmList.append(h('p', { class: 'hint', style: 'margin:4px 0', textContent: 'No GM pilots yet.' }));
  };
  const gmName = h('input', { type: 'text', placeholder: 'New GM pilot name', 'aria-label': 'New GM pilot name' });
  const gmAdd = h('button', {
    type: 'button',
    textContent: 'Add GM pilot',
    on: {
      click: () => {
        const p = { id: uid(), name: gmName.value.trim() || 'GM pilot', gunnery: 4, piloting: 5, gm: true };
        S.gmPilots.push(p);
        DICE.pilot = p.id;
        gmName.value = '';
        save();
        buildGm();
        fillPilotSel(sel, selFmt);
        refresh();
      }
    }
  });
  const gmDet = h(
    'details',
    { class: 'gmdet' },
    gmSum,
    h('p', {
      class: 'hint',
      style: 'margin:4px 0',
      textContent:
        'GM pilots are kept apart from the roster and the company rating. Their rolls appear only in the GM log, never in the table roll list or the roll log below.'
    }),
    gmList,
    h('div', { class: 'gmrow' }, gmName, gmAdd)
  );
  buildGm();
  // Controls
  const cb = (label, get, set) =>
    h(
      'label',
      { class: 'ck' },
      h('input', {
        type: 'checkbox',
        checked: get(),
        on: {
          change: e => {
            set(e.target.checked);
            refresh();
          }
        }
      }),
      h('span', { textContent: label })
    );
  const excl = (opts, get, set) => {
    const boxes = {},
      w = h('div');
    opts.forEach(([k, l]) => {
      const c = h('input', {
        type: 'checkbox',
        checked: get() === k,
        on: {
          change: e => {
            set(e.target.checked ? k : null);
            Object.keys(boxes).forEach(kk => {
              boxes[kk].checked = String(get()) === kk;
            });
            refresh();
          }
        }
      });
      boxes[k] = c;
      w.append(h('label', { class: 'ck' }, c, h('span', { textContent: l })));
    });
    return w;
  };
  const seg = (opts, get, set) => {
    const w = h('div', { class: 'seg', role: 'group' }),
      bs = [];
    const paint = () =>
      bs.forEach(([k, b]) => {
        const on = get() === k;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
    opts.forEach(([k, l]) => {
      const b = h('button', {
        type: 'button',
        textContent: l,
        on: {
          click: () => {
            set(k);
            paint();
            refresh();
          }
        }
      });
      bs.push([k, b]);
      w.append(b);
    });
    paint();
    return w;
  };
  const TMOPT = [
    ['0', '+0 (0–2 hexes)'],
    ['1', '+1 (3–4 hexes)'],
    ['2', '+2 (5–6 hexes)'],
    ['3', '+3 (7–9 hexes)'],
    ['4', '+4 (10–17 hexes)'],
    ['5', '+5 (18–24 hexes)'],
    ['6', '+6 (25+ hexes)']
  ];
  const tmIn = h(
    'select',
    {
      'aria-label': 'Target movement modifier',
      on: {
        change: e => {
          DICE.tm = e.target.value;
          refresh();
        }
      }
    },
    ...TMOPT.map(([v, l]) => h('option', { value: v, textContent: l }))
  );
  tmIn.value = String(Number(DICE.tm) || 0);
  const grid = h(
    'div',
    { class: 'dgrid' },
    h(
      'div',
      {},
      h('div', { class: 'dh', textContent: 'Range' }),
      seg(
        Object.keys(RANGE).map(k => [k, RANGE[k][0] + ' (+' + RANGE[k][1] + ')']),
        () => DICE.range || 'short',
        v => {
          DICE.range = v;
        }
      )
    ),
    h(
      'div',
      {},
      h('div', { class: 'dh', textContent: 'Attacker movement' }),
      seg(
        Object.keys(MV).map(k => [k, MV[k][0] + ' (+' + MV[k][1] + ')']),
        () => DICE.mv || 'stand',
        v => {
          DICE.mv = v;
        }
      )
    ),
    h(
      'div',
      {},
      h('div', { class: 'dh', textContent: 'Target Movement' }),
      h(
        'div',
        { class: 'tmrow' },
        tmIn,
        cb(
          'JJ (+1)',
          () => DICE.jj,
          v => {
            DICE.jj = v;
          }
        )
      ),
      h('p', {
        class: 'hint',
        textContent:
          'Choose the target’s movement modifier. Hexes moved: 0–2 = 0, 3–4 = +1, 5–6 = +2, 7–9 = +3, 10–17 = +4, 18–24 = +5, 25+ = +6.'
      })
    ),
    h(
      'div',
      {},
      h('div', { class: 'dh', textContent: 'Terrain' }),
      seg(
        [
          [null, 'Clear (+0)'],
          ['light', 'Light (+1)'],
          ['heavy', 'Heavy (+2)']
        ],
        () => DICE.woods || null,
        v => {
          DICE.woods = v;
        }
      ),
      cb(
        'Partial (+1)',
        () => DICE.partial,
        v => {
          DICE.partial = v;
        }
      )
    ),
    h(
      'div',
      {},
      h('div', { class: 'dh', textContent: 'Intervening Terrain' }),
      seg(
        [
          [0, 'Clear (+0)'],
          [1, 'Light (+1)'],
          [2, 'Two Light/Heavy (+2)']
        ],
        () => DICE.inter || 0,
        v => {
          DICE.inter = v;
        }
      )
    )
  );
  // Target cards with roll buttons
  const mkCard = kind => {
    const ttl = h('div', { class: 'dh' }),
      tn = h('div', { class: 'dtn' }),
      ch = h('div', { class: 'hint' }),
      b = h('button', { class: 'rollbtn', textContent: 'Roll ' + SKILL[kind] });
    b.addEventListener('click', () => doRoll(kind));
    return { el: h('div', { class: 'dcard' }, ttl, tn, ch, b), ttl, tn, ch, b };
  };
  const gc = mkCard('gunnery'),
    pc = mkCard('piloting');
  // Punch / kick: separate roll buttons under Piloting, each with its own +1 box
  const physMods = k => {
    let t = 0;
    const add = v => {
      t += v;
    };
    if (DICE.mv) add(MV[DICE.mv][1]);
    add((Number(DICE.tm) || 0) + (DICE.jj ? 1 : 0));
    if (DICE.woods) add(DICE.woods === 'light' ? 1 : 2);
    if (DICE.partial && !(k === 'punch' && ed().punchIgnoresPartial)) add(1);
    return t;
  };
  const strikeTotal = k => physMods(k) + ed()[k] + (DICE.hard ? 1 : 0);
  const strikeRow = k => {
    const b = h('button', { class: 'smallroll', textContent: k[0].toUpperCase() + k.slice(1) }),
      info = h('div', { class: 'hint', style: 'margin:3px 0 0;font-size:11px;line-height:1.25' });
    b.addEventListener('click', () => doRoll(k));
    return { k, b, info, el: h('div', { style: 'flex:1 1 0;min-width:0' }, b, info) };
  };
  // One +1 box beside Roll Piloting: adds 1 to the Piloting, Punch and Kick rolls
  const hardBox = h(
    'label',
    { class: 'ck', title: 'Optional extra +1 on the Piloting, Punch and Kick rolls' },
    h('input', {
      type: 'checkbox',
      checked: !!DICE.hard,
      on: {
        change: e => {
          DICE.hard = e.target.checked;
          refresh();
        }
      }
    }),
    h('span', { textContent: '+1' })
  );
  const pRow = h('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:10px' }, hardBox);
  pc.b.after(pRow);
  pRow.prepend(pc.b);
  // Gunnery: several rolls at once (count stepper) and a -4..+4 difficulty slider (always starts at 0)
  DICE.gmod = 0;
  const gnVal = h('span', { style: 'min-width:22px;text-align:center;font-weight:700', textContent: String(DICE.gn || 1) });
  const gnSet = v => {
    DICE.gn = Math.max(1, Math.min(12, v));
    gnVal.textContent = String(DICE.gn);
    gc.b.textContent = DICE.gn > 1 ? 'Roll Gunnery ×' + DICE.gn : 'Roll Gunnery';
  };
  const stp = (l, d, lab) =>
    h('button', {
      type: 'button',
      class: 'smallroll',
      'aria-label': lab,
      style: 'width:36px;padding:6px 0',
      textContent: l,
      on: { click: () => gnSet((DICE.gn || 1) + d) }
    });
  const gnRow = h(
    'div',
    { style: 'display:flex;align-items:center;gap:8px;margin-top:10px' },
    h('span', { class: 'hint', style: 'margin:0', textContent: 'Rolls' }),
    stp('−', -1, 'Fewer rolls'),
    gnVal,
    stp('+', 1, 'More rolls')
  );
  const gmVal = h('b', {
    title: 'Tap to reset to 0',
    style: 'cursor:pointer',
    on: {
      click: () => {
        DICE.gmod = 0;
        gmSl.value = 0;
        gmPaint();
        refresh();
      }
    }
  });
  const gmPaint = () => {
    gmVal.textContent = sgn(Number(DICE.gmod) || 0)
      .replace('+0', '0')
      .replace('−0', '0');
  };
  const gmSl = h('input', {
    type: 'range',
    min: -4,
    max: 4,
    step: 1,
    value: 0,
    'aria-label': 'Gunnery difficulty modifier',
    style: 'width:100%;margin:2px 0 0;accent-color:var(--acc)',
    on: {
      input: e => {
        DICE.gmod = Number(e.target.value);
        gmPaint();
        refresh();
      }
    }
  });
  gmPaint();
  const gmRow = h(
    'div',
    { style: 'margin-top:10px' },
    h(
      'div',
      { class: 'hint', style: 'margin:0;display:flex;justify-content:space-between' },
      h('span', { textContent: 'Difficulty modifier' }),
      gmVal
    ),
    gmSl,
    h(
      'div',
      { class: 'hint', style: 'margin:0;display:flex;justify-content:space-between;font-size:10px' },
      h('span', { textContent: '−4' }),
      h('span', { textContent: '0' }),
      h('span', { textContent: '+4' })
    )
  );
  const multiEl = h('div', { class: 'hint', style: 'margin-top:8px;font-weight:700' });
  gc.el.append(gnRow, gmRow, multiEl);
  gnSet(DICE.gn || 1);
  const sRows = [strikeRow('punch'), strikeRow('kick')];
  pc.el.append(
    h('div', { style: 'display:flex;gap:10px;margin-top:10px' }, ...sRows.map(r => r.el)),
    h('div', {
      class: 'hint',
      style: 'margin:6px 0 0;font-size:11px;line-height:1.3',
      textContent:
        edKey() === 'core'
          ? '2026 rules: punch and kick are −1 to hit, and a punch ignores partial cover. Heat, range and intervening terrain never apply.'
          : 'Total Warfare: punch +0, kick −2. Heat, range and intervening terrain never apply.'
    })
  );
  const plain = h('button', { textContent: 'Plain 2D6' });
  plain.addEventListener('click', () => doRoll(null));
  const plain1 = h('button', { textContent: 'Plain 1D6' });
  plain1.addEventListener('click', () => doRoll(null, true));
  let dfaRefresh = () => {};
  const modLine = h('div', { class: 'hint' });
  const refresh = () => {
    paintQuick();
    const m = dmods(),
      p = dicePilot();
    modLine.textContent =
      (m.parts.length ? m.parts.map(([l, v]) => l + ' ' + sgn(v)).join('  ·  ') + '  =  ' : 'No modifiers selected  =  ') +
      sgn(m.total) +
      ' total' +
      (heatMod(DICE.heat) ? '  ·  Heat ' + sgn(heatMod(DICE.heat)) + ' (Gunnery only)' : '');
    [
      [gc, 'gunnery'],
      [pc, 'piloting']
    ].forEach(([c, k]) => {
      if (!p) {
        c.ttl.textContent = SKILL[k];
        c.tn.textContent = '—';
        c.ch.textContent = 'No living pilot to roll';
        c.b.disabled = true;
        return;
      }
      const hm = k === 'gunnery' ? heatMod(DICE.heat) : 0,
        hx = k === 'piloting' && DICE.hard ? 1 : 0,
        gx = k === 'gunnery' ? Number(DICE.gmod) || 0 : 0,
        sv = Number(p[k]) || 0,
        t = sv + m.total + hm + hx + gx;
      c.ttl.textContent = SKILL[k] + ' ' + sv + ' ' + sgn(m.total + hx + gx) + (hm ? ' ' + sgn(hm) + ' heat' : '') + ' =';
      c.tn.textContent = t;
      c.ch.textContent = t > 12 ? 'Target ' + t + ' · impossible (needs 13+)' : 'Roll ' + t + ' or higher · ' + chanceOf(t) + '% chance';
      c.b.disabled = rolling;
    });
    sRows.forEach(r => {
      if (!p) {
        r.info.textContent = 'No living pilot';
        r.b.disabled = true;
        return;
      }
      const t = (Number(p.piloting) || 0) + strikeTotal(r.k);
      r.info.textContent = t <= 2 ? 'Auto hit' : t > 12 ? 'Impossible' : t + '+ · ' + chanceOf(t) + '%';
      r.b.disabled = rolling;
    });
    dfaRefresh();
  };
  const doRoll = (kind, one) => {
    if (rolling) return;
    const p = dicePilot();
    if (kind && !p) return;
    rolling = true;
    [gc.b, pc.b, plain, plain1, ...sRows.map(r => r.b)].forEach(x => {
      x.disabled = true;
    });
    A.classList.add('rolling');
    B.classList.add('rolling');
    let n = 0;
    const iv = setInterval(() => {
      dieFace(A, dieRoll());
      dieFace(B, dieRoll());
      if (++n < 10) return;
      clearInterval(iv);
      const nRolls = kind === 'gunnery' ? DICE.gn || 1 : 1,
        extra = [];
      for (let i = 1; i < nRolls; i++) extra.push([dieRoll(), dieRoll()]);
      const a = dieRoll(),
        b = one ? 0 : dieRoll(),
        isS = kind === 'punch' || kind === 'kick',
        m = isS
          ? strikeTotal(kind)
          : dmods().total +
            (kind === 'gunnery' ? heatMod(DICE.heat) : 0) +
            (kind === 'piloting' && DICE.hard ? 1 : 0) +
            (kind === 'gunnery' ? Number(DICE.gmod) || 0 : 0);
      dieFace(A, a);
      dieFace(B, b);
      A.classList.remove('rolling');
      B.classList.remove('rolling');
      const sv = kind ? Number(p[isS ? 'piloting' : kind]) || 0 : null;
      DICE.last = {
        a,
        b,
        d6: !!one,
        kind,
        pilot: kind ? p.name || 'Unnamed' : null,
        sv,
        mods: kind ? m : 0,
        tn: kind ? sv + m : null,
        tac: DICE.tac12 && a + b === 12
      };
      if (extra.length) {
        const all = extra.concat([[a, b]]),
          tn = DICE.last.tn;
        if (!p || !p.gm)
          all
            .slice(0, -1)
            .forEach(([x, y]) => DICE.hist.unshift(Object.assign({}, DICE.last, { a: x, b: y, tac: DICE.tac12 && x + y === 12 })));
        DICE.last.tac = DICE.tac12 && all.some(([x, y]) => x + y === 12);
        const hits = all.filter(([x, y]) => x + y >= tn).length;
        DICE.multi =
          all.map(([x, y]) => x + y + (x + y >= tn ? ' ✓' : ' ✗')).join('   ') +
          '\n' +
          hits +
          ' of ' +
          all.length +
          ' hit (target ' +
          tn +
          ')';
      } else DICE.multi = null;
      multiEl.style.whiteSpace = 'pre-line';
      multiEl.textContent = DICE.multi || '';
      if (!p || !p.gm) {
        DICE.hist.unshift(DICE.last);
        DICE.hist = DICE.hist.slice(0, 24);
      }
      {
        const v = rollVerdict(DICE.last),
          KL = { gunnery: 'GUNNERY', piloting: 'PILOTING', punch: 'PUNCH', kick: 'KICK' };
        if (extra.length) {
          const all = extra.concat([[a, b]]),
            tn = DICE.last.tn;
          announce(
            'GUNNERY ×' + all.length,
            DICE.last.pilot +
              '  ·  target ' +
              tn +
              '  ·  rolled ' +
              all.map(([x, y]) => x + y).join(', ') +
              '  ·  ' +
              all.filter(([x, y]) => x + y >= tn).length +
              ' of ' +
              all.length +
              ' hit' +
              (DICE.last.tac ? '  ·  CRITICAL CHECK (12 TAC)' : '')
          );
        } else announce(kind ? KL[kind] : one ? '1D6' : '2D6', rollBase(DICE.last) + '  ·  rolled ' + (a + b) + (v ? '  ·  ' + v : ''));
      }
      rolling = false;
      plain.disabled = false;
      plain1.disabled = false;
      refresh();
      show();
      drawHist();
    }, 70);
  };
  refresh();
  show();
  drawHist();
  const tacCb = h(
    'label',
    { class: 'ck tacck', title: 'When on, a natural 12 shows a critical check alert' },
    h('input', {
      type: 'checkbox',
      checked: DICE.tac12,
      on: {
        change: e => {
          DICE.tac12 = e.target.checked;
        }
      }
    }),
    h('span', { textContent: '12 TAC' })
  );
  const heat = heatBox(() => refresh());
  const phs = [physPanel('dfa', dicePilot), physPanel('charge', dicePilot)];
  dfaRefresh = () => phs.forEach(x => x.refresh());
  const box = h('div');
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: '2D6 dice roller' }),
      rollPilots().length
        ? field('Pilot rolling', sel)
        : h('p', { class: 'empty', textContent: 'No living pilots on the roster. Add a pilot to roll for them.' }),
      ...(canGm() ? [gmQuick, gmDet] : []),
      grid,
      h('div', { class: 'dh', style: 'margin-top:10px', textContent: 'Heat' }),
      heat
    )
  );
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Target number to beat' }),
      h('div', { class: 'fcrow' }, modLine, tacCb),
      h('div', { class: 'dcards' }, gc.el, pc.el),
      tacEl,
      h(
        'div',
        { class: 'dwrap' },
        A,
        B,
        h('div', {}, res, sub, verdict, h('div', { style: 'margin-top:10px;display:flex;gap:8px;flex-wrap:wrap' }, plain, plain1))
      )
    )
  );
  phs.forEach(x => box.append(h('div', { class: 'sec' }, x.el)));
  box.append(h('div', { class: 'sec rl' }, h('h2', { textContent: 'Recent rolls' }), hl));
  return box;
}
