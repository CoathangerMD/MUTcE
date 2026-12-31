// ---- punch and kick: quick roll buttons under Piloting ----
// Physical attacks use Piloting + attacker/target movement, terrain and cover. Kick is -2. Range, heat and intervening terrain never apply.
// Each button has its own optional +1 box.
// ---- piloting skill rolls (PSR) ----
// Source: A Game of Armored Combat reference card (7th printing), Piloting Skill Roll table and its footnotes.
const PSR = {
  stand: false,
  hdGyro: '',
  quad: false,
  dmg20: false,
  shut: false,
  shutPrev: false,
  gyro: 'ok',
  legs: {},
  legNow: false,
  charged: false,
  madeCharge: false,
  madeDfa: false,
  dfaFail: false,
  water: 'none',
  protect: false,
  levels: '',
  other: '',
  last: null,
  hist: []
};
const PSR_LEGS = () =>
  PSR.quad
    ? [
        ['FL', 'Front left'],
        ['FR', 'Front right'],
        ['RL', 'Rear left'],
        ['RR', 'Rear right']
      ]
    : [
        ['L', 'Left'],
        ['R', 'Right']
      ];
const psrLeg = id => PSR.legs[id] || (PSR.legs[id] = { hip: false, ul: false, ll: false, ft: false, gone: false });
const psrFall = () =>
  edKey() === 'core'
    ? 'The ’Mech falls. Roll 1D6 for the direction of the fall: on a 1 all the falling damage goes to the rear (Rear column of the Hit Location Table), on 2–6 it goes to the front (Front column). The ’Mech keeps its facing. Then work out falling damage. The MechWarrior then makes a seatbelt check: tick “Rolling to avoid MechWarrior damage” above and enter the levels fallen.'
    : 'The ’Mech falls. Roll 1D6 for the facing after the fall: 1 same direction (front), 2 one hexside right (right side), 3 two hexsides right (right side), 4 opposite (rear), 5 two hexsides left (left side), 6 one hexside left (left side). Then work out falling damage. The MechWarrior then rolls to avoid damage: tick “Rolling to avoid MechWarrior damage” above and enter the levels fallen.';
function psrCalc(p) {
  const E = ed(),
    core = edKey() === 'core',
    pv = p ? Number(p.piloting) || 0 : 0,
    prot = PSR.protect,
    parts = [['Piloting' + (p ? '' : ' (no pilot)'), pv]],
    auto = [];
  const fin = () => ({ pv, auto, shown: parts.filter((x, i) => i < 1 || x[1] !== 0), T: parts.reduce((s, x) => s + x[1], 0) });
  if (prot && core) {
    // 2026 seatbelt check: Piloting Skill plus 1 per level fallen, and no other modifier
    const lv = Math.floor(Number(PSR.levels)) || 0;
    if (lv > 0) parts.push(['Levels fallen (' + lv + ', +1 each)', lv]);
    return fin();
  }
  if (PSR.dmg20) parts.push(['20+ damage this phase', 1]);
  if (E.shutdown) {
    if (PSR.shut) parts.push(['Reactor shut down this phase', 3]);
    if (PSR.shutPrev && !prot) auto.push('the reactor is already shut down');
  }
  if (PSR.gyro === 'hit') parts.push(['Gyro hit', E.gyroHit]);
  if (core) {
    const n = Math.max(0, Math.floor(Number(PSR.hdGyro)) || 0);
    if (n) parts.push(['Heavy-duty gyro hits (' + n + ')', n]);
  }
  if (PSR.gyro === 'dead') {
    if (prot) parts.push(['Gyro destroyed (MechWarrior roll)', 6]);
    else auto.push('the gyro is destroyed');
  }
  if (PSR.legNow) {
    if (prot) parts.push(['Leg destroyed this phase (MechWarrior roll)', 5]);
    else auto.push('a leg was destroyed this phase');
  }
  PSR_LEGS().forEach(([id, nm]) => {
    const g = psrLeg(id);
    if (g.gone)
      parts.push([nm + ' leg destroyed earlier', E.legGone]); // replaces the leg's other actuator modifiers
    else if (!core && g.hip)
      parts.push([nm + ' hip actuator', 2]); // Total Warfare: a destroyed hip replaces the leg's other actuator modifiers
    else {
      const n = core ? (g.hip ? 1 : 0) + (g.ul ? 1 : 0) + (g.ll ? 1 : 0) : (g.ul ? 1 : 0) + (g.ll ? 1 : 0) + (g.ft ? 1 : 0); // 2026: hip, upper and lower leg add up, the foot adds nothing
      if (n) parts.push([nm + (core ? ' leg actuators (' : ' leg/foot actuators (') + n + ')', n]);
    }
  });
  if (PSR.charged) parts.push(['Successfully charged or hit by DFA', 2]);
  if (PSR.madeCharge) parts.push(['Made a successful charge', 2]);
  if (PSR.madeDfa) parts.push(['Made a successful DFA', E.dfaAtkPsr]);
  if (PSR.dfaFail && !prot) auto.push('the DFA was unsuccessful');
  if (PSR.stand && E.standMod) parts.push(['Attempting to stand', E.standMod]);
  if (E.water) {
    if (PSR.water === 'd1') parts.push(['Entered depth 1 water', -1]);
    if (PSR.water === 'd3') parts.push(['Entered depth 3+ water', 1]);
  }
  if (prot) {
    const lv = Math.floor(Number(PSR.levels)) || 0;
    if (lv > 1) parts.push(['Levels fallen (' + lv + ', +1 per level above 1)', lv - 1]);
  }
  parts.push(['Other', Number(PSR.other) || 0]);
  return fin();
}
function psrView() {
  let rolling = false;
  const A = h('div', { class: 'die' }),
    B = h('div', { class: 'die' });
  const L0 = PSR.last;
  dieFace(A, L0 ? L0.a : 0);
  dieFace(B, L0 ? L0.b : 0);
  const res = h('div', { class: 'dres' }),
    sub = h('div', { class: 'hint' }),
    verdict = h('div', { class: 'dverdict' }),
    after = h('div', { class: 'hint', style: 'white-space:pre-line;margin-top:8px;max-width:480px' }),
    hl = h('ul', { class: 'log' });
  const ttl = h('div', { class: 'dh' }),
    tn = h('div', { class: 'dtn' }),
    ch = h('div', { class: 'hint' }),
    lineEl = h('div', { class: 'hint', style: 'margin-top:4px' }),
    autoEl = h('div', { class: 'psr-auto' });
  const btn = h('button', { class: 'rollbtn', textContent: 'Roll PSR' });
  const sel = h('select', {
    'aria-label': 'Pilot rolling',
    on: {
      change: e => {
        DICE.pilot = e.target.value;
        refresh();
      }
    }
  });
  fillPilotSel(sel, p => (p.name || 'Unnamed') + '  (Piloting ' + p.piloting + ')');
  const cb = (label, get, set, title) =>
    h(
      'label',
      { class: 'ck', title: title || '' },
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
  const col = (title, ...kids) => h('div', {}, h('div', { class: 'dh', textContent: title }), ...kids);
  const legsBox = h('div', { class: 'psr-legs' });
  const buildLegs = () => {
    legsBox.textContent = '';
    PSR_LEGS().forEach(([id, nm]) => {
      const g = psrLeg(id);
      legsBox.append(
        col(
          nm + ' leg',
          cb(
            'Hip actuator destroyed (+' + ed().hip + ')',
            () => g.hip,
            v => {
              g.hip = v;
            }
          ),
          cb(
            'Upper leg actuator destroyed (+1)',
            () => g.ul,
            v => {
              g.ul = v;
            }
          ),
          cb(
            'Lower leg actuator destroyed (+1)',
            () => g.ll,
            v => {
              g.ll = v;
            }
          ),
          ...(ed().foot
            ? [
                cb(
                  'Foot actuator destroyed (+' + ed().foot + ')',
                  () => g.ft,
                  v => {
                    g.ft = v;
                  }
                )
              ]
            : []),
          cb(
            'Leg destroyed earlier (+' + ed().legGone + ')',
            () => g.gone,
            v => {
              g.gone = v;
            }
          )
        )
      );
    });
  };
  const drawHist = () => {
    hl.textContent = '';
    PSR.hist.forEach(r => {
      const s = r.a + r.b,
        ok = r.tn <= 2 ? true : r.tn > 12 ? false : s >= r.tn;
      hl.append(
        h('li', {
          textContent:
            r.pilot +
            ' · ' +
            (r.prot ? 'MechWarrior roll · ' : 'PSR · ') +
            'target ' +
            r.tn +
            ' · rolled ' +
            s +
            ' · ' +
            (ok ? 'PASS' : 'FAIL')
        })
      );
    });
  };
  const refresh = () => {
    const p = dicePilot(),
      c = psrCalc(p);
    ttl.textContent = (p ? 'Piloting ' + c.pv : 'Piloting') + ' + modifiers =';
    lineEl.textContent = c.shown.map(([l, v], i) => (i ? l + ' ' + sgn(v) : l + ' ' + v)).join('  ·  ') + '  =  ' + c.T;
    if (c.auto.length) {
      tn.textContent = '—';
      ch.textContent = '';
      autoEl.textContent = 'Automatic fall: ' + c.auto.join('; ') + '. No roll is made.';
    } else {
      tn.textContent = c.T;
      autoEl.textContent = '';
      ch.textContent =
        c.T <= 2
          ? 'Automatic success'
          : c.T > 12
            ? 'Target ' + c.T + ' · impossible (needs 13+)'
            : 'Roll ' + c.T + ' or higher · ' + chanceOf(c.T) + '% chance';
    }
    btn.disabled = rolling || !p || c.auto.length > 0;
  };
  const show = () => {
    const r = PSR.last;
    if (!r) {
      res.textContent = '—';
      sub.textContent = 'Press Roll PSR';
      verdict.textContent = '';
      after.textContent = '';
      return;
    }
    const s = r.a + r.b,
      ok = r.tn <= 2 ? true : r.tn > 12 ? false : s >= r.tn;
    res.textContent = s;
    sub.textContent = r.pilot + ' · rolled ' + s + ' vs target ' + r.tn + (r.prot ? ' (MechWarrior roll)' : '');
    verdict.textContent =
      (r.prot ? (ok ? 'NO DAMAGE' : 'PILOT TAKES DAMAGE') : ok ? 'PASS' : 'FAIL · FALLS') +
      (s === 2 ? ' · Snake eyes' : s === 12 ? ' · Boxcars' : '');
    verdict.style.color = ok ? 'var(--acc)' : 'var(--danger)';
    after.textContent = r.prot
      ? ok
        ? 'The MechWarrior avoids damage from the fall.'
        : 'The MechWarrior takes 1 point of damage from the fall. See Falling Damage to a MechWarrior in your rulebook for the rest.'
      : ok
        ? 'The ’Mech keeps its feet.'
        : psrFall();
  };
  btn.addEventListener('click', () => {
    const p = dicePilot(),
      c = psrCalc(p);
    if (rolling || !p || c.auto.length) return;
    rolling = true;
    btn.disabled = true;
    A.classList.add('rolling');
    B.classList.add('rolling');
    let n = 0;
    const iv = setInterval(() => {
      dieFace(A, dieRoll());
      dieFace(B, dieRoll());
      if (++n < 10) return;
      clearInterval(iv);
      const a = dieRoll(),
        b = dieRoll();
      dieFace(A, a);
      dieFace(B, b);
      A.classList.remove('rolling');
      B.classList.remove('rolling');
      PSR.last = { a, b, tn: c.T, pilot: p.name || 'Unnamed', prot: PSR.protect };
      if (!p.gm) {
        PSR.hist.unshift(PSR.last);
        PSR.hist = PSR.hist.slice(0, 10);
      }
      const s = a + b,
        ok = c.T <= 2 ? true : c.T > 12 ? false : s >= c.T;
      if (typeof announce === 'function')
        announce(
          'PSR',
          PSR.last.pilot +
            '  ·  ' +
            (PSR.protect ? 'MechWarrior roll  ·  ' : '') +
            'target ' +
            c.T +
            '  ·  rolled ' +
            s +
            '  ·  ' +
            (ok ? 'PASS' : 'FAIL')
        );
      rolling = false;
      refresh();
      show();
      drawHist();
    }, 70);
  });
  buildLegs();
  const modGrid = h(
    'div',
    { class: 'dgrid' },
    col(
      'This phase',
      cb(
        '20+ damage points in one phase (+1)',
        () => PSR.dmg20,
        v => {
          PSR.dmg20 = v;
        }
      ),
      ...(ed().shutdown
        ? [
            cb(
              'Involuntary reactor shutdown this phase (+3)',
              () => PSR.shut,
              v => {
                PSR.shut = v;
              }
            ),
            cb(
              'Reactor shut down in an earlier phase (automatic fall)',
              () => PSR.shutPrev,
              v => {
                PSR.shutPrev = v;
              }
            )
          ]
        : []),
      cb(
        'A leg was destroyed this phase (automatic fall)',
        () => PSR.legNow,
        v => {
          PSR.legNow = v;
        }
      )
    ),
    col(
      'Attacks',
      cb(
        'Successfully charged or hit by DFA (+2)',
        () => PSR.charged,
        v => {
          PSR.charged = v;
        }
      ),
      cb(
        'Made a successful charge (+2)',
        () => PSR.madeCharge,
        v => {
          PSR.madeCharge = v;
        }
      ),
      cb(
        'Made a successful DFA (+' + ed().dfaAtkPsr + ')',
        () => PSR.madeDfa,
        v => {
          PSR.madeDfa = v;
        }
      ),
      cb(
        'DFA was unsuccessful (automatic fall)',
        () => PSR.dfaFail,
        v => {
          PSR.dfaFail = v;
        }
      ),
      h('p', {
        class: 'hint',
        textContent:
          edKey() === 'core'
            ? 'Being hit by a club, kick or push, and a missed kick, are +0.'
            : 'Being kicked or pushed, and a missed kick, are +0.'
      })
    ),
    col(
      'Gyro',
      seg(
        [
          ['ok', 'Intact (+0)'],
          ['hit', 'Hit (+' + ed().gyroHit + ')'],
          ['dead', 'Destroyed (auto fall)']
        ],
        () => PSR.gyro,
        v => {
          PSR.gyro = v;
        }
      ),
      ...(edKey() === 'core'
        ? [
            h(
              'div',
              { class: 'tmrow' },
              h('input', {
                type: 'number',
                min: 0,
                value: PSR.hdGyro,
                placeholder: '0',
                'aria-label': 'Heavy-duty gyro hits',
                on: {
                  input: e => {
                    PSR.hdGyro = e.target.value;
                    refresh();
                  }
                }
              }),
              h('span', { class: 'hint', textContent: 'heavy-duty gyro hits (+1 each)' })
            )
          ]
        : [])
    ),
    ...(ed().water
      ? [
          col(
            'Entered water',
            seg(
              [
                ['none', 'No water'],
                ['d1', 'Depth 1 (−1)'],
                ['d2', 'Depth 2 (+0)'],
                ['d3', 'Depth 3+ (+1)']
              ],
              () => PSR.water,
              v => {
                PSR.water = v;
              }
            ),
            h('p', { class: 'hint', textContent: 'Attempting to stand and entering rubble are +0.' })
          )
        ]
      : [
          col(
            'Standing and terrain',
            cb(
              'Attempting to stand (−1)',
              () => PSR.stand,
              v => {
                PSR.stand = v;
              }
            ),
            h('p', { class: 'hint', textContent: 'Entering water or rubble adds no modifier under the 2026 rules.' })
          )
        ])
  );
  const protNum = h('input', {
    type: 'number',
    min: 0,
    value: PSR.levels,
    placeholder: 'levels',
    'aria-label': 'Levels fallen',
    on: {
      input: e => {
        PSR.levels = e.target.value;
        refresh();
      }
    }
  });
  const otherNum = h('input', {
    type: 'number',
    value: PSR.other,
    placeholder: '0',
    'aria-label': 'Other modifier',
    on: {
      input: e => {
        PSR.other = e.target.value;
        refresh();
      }
    }
  });
  // Fall table: Total Warfare gives a facing after the fall; the 2026 rules only say whether the damage lands on the rear (a 1) or the front
  const FALLT =
    edKey() === 'core'
      ? [
          null,
          ['Damage goes to the rear', 'Rear'],
          ['Damage goes to the front', 'Front'],
          ['Damage goes to the front', 'Front'],
          ['Damage goes to the front', 'Front'],
          ['Damage goes to the front', 'Front'],
          ['Damage goes to the front', 'Front']
        ]
      : [
          null,
          ['Same direction', 'Front'],
          ['One hexside right', 'Right side'],
          ['Two hexsides right', 'Right side'],
          ['Opposite', 'Rear'],
          ['Two hexsides left', 'Left side'],
          ['One hexside left', 'Left side']
        ];
  const fallNum = h('div', { class: 'dtn' }),
    fallTxt = h('div', { class: 'hint', style: 'white-space:pre-line;max-width:none;margin:0' }),
    fallBtn = h('button', { type: 'button', class: 'smallroll', style: 'width:auto;padding:6px 16px', textContent: 'Roll fall' });
  const paintFall = () => {
    const f = PSR.fall;
    fallNum.textContent = f ? f.n : '—';
    fallTxt.textContent = f
      ? FALLT[f.n][0] + '\nHit table: ' + FALLT[f.n][1] + (edKey() === 'core' ? ' column' : '')
      : edKey() === 'core'
        ? 'Roll 1D6: a 1 hits the rear, 2–6 the front'
        : 'Roll 1D6 for the facing after the fall';
  };
  fallBtn.addEventListener('click', () => {
    const n = dieRoll(),
      p = dicePilot();
    PSR.fall = { n };
    paintFall();
    announce(
      'FALL TABLE',
      (p ? (p.name || 'Unnamed') + '  ·  ' : '') + 'rolled ' + n + '  ·  ' + FALLT[n][0] + '  ·  ' + FALLT[n][1] + ' hit table'
    );
  });
  const fallCard = h('div', { class: 'dcard' }, h('div', { class: 'dh', textContent: 'Fall table (1D6)' }), fallNum, fallTxt, fallBtn);
  paintFall();
  const box = h('div');
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'PSR modifiers' }),
      rollPilots().length
        ? field('Pilot rolling', sel)
        : h('p', { class: 'empty', textContent: 'No living pilots on the roster. Add a pilot to roll for them.' }),
      modGrid,
      h('div', { class: 'dh', style: 'margin-top:18px', textContent: 'Legs' }),
      cb(
        'Quad ’Mech (four legs)',
        () => PSR.quad,
        v => {
          PSR.quad = v;
          buildLegs();
        }
      ),
      legsBox,
      h(
        'div',
        { class: 'dgrid', style: 'margin-top:18px' },
        col(
          'Falls',
          cb(
            'Rolling to avoid MechWarrior damage in a fall',
            () => PSR.protect,
            v => {
              PSR.protect = v;
            },
            edKey() === 'core'
              ? 'Seatbelt check: Piloting Skill plus 1 per level fallen, no other modifier'
              : 'A destroyed gyro counts +6 and a destroyed leg +5 for this roll'
          ),
          h(
            'div',
            { class: 'tmrow' },
            protNum,
            h('span', {
              class: 'hint',
              textContent:
                edKey() === 'core' ? 'levels fallen (+1 per level, nothing else applies)' : 'levels fallen (+1 per level above 1)'
            })
          )
        ),
        col('Other modifier', otherNum)
      ),
      h('p', {
        class: 'hint',
        style: 'margin-top:12px',
        textContent:
          edKey() === 'core'
            ? 'Damage modifiers apply to every Piloting Skill Roll the ’Mech makes, and the hip, upper leg and lower leg actuator modifiers add up. A leg destroyed earlier replaces everything else for that leg. A destroyed gyro, or a leg destroyed this phase, is an automatic fall. The MechWarrior’s seatbelt check ignores all of these modifiers.'
            : 'Damage modifiers apply to every Piloting Skill Roll the ’Mech makes. A destroyed hip replaces the modifiers for the other actuators in that leg, and a leg destroyed earlier replaces everything else for that leg. A destroyed gyro, or a leg destroyed this phase, is an automatic fall, but the MechWarrior’s roll to avoid damage still happens (+6 for a destroyed gyro, +5 for a destroyed leg).'
      })
    )
  );
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Target number to beat' }),
      h(
        'div',
        { style: 'display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;align-items:start' },
        h('div', { class: 'dcard' }, ttl, tn, ch, lineEl, autoEl),
        fallCard
      ),
      h('div', { class: 'dwrap' }, A, B, h('div', {}, res, sub, verdict, h('div', { style: 'margin-top:10px' }, btn))),
      after
    )
  );
  box.append(h('div', { class: 'sec rl' }, h('h2', { textContent: 'Recent rolls' }), hl));
  refresh();
  show();
  drawHist();
  return box;
}
const heatMod = v => (v >= 24 ? 4 : v >= 17 ? 3 : v >= 13 ? 2 : v >= 8 ? 1 : 0);
const HEAT_BANDS = [
  [0, 7, 0, '#35c9b0'],
  [8, 12, 1, '#ffd93b'],
  [13, 16, 2, '#ff9f2e'],
  [17, 23, 3, '#ff5a2e'],
  [24, 30, 4, '#e02424']
];
