const TOOL_THEME = {
  dice: {
    title: 'FIRE-CONTROL TERMINAL',
    sub: 'TO-HIT RESOLUTION \u00b7 2D6',
    meta: 'MODULE: TARGETING COMPUTER  \u00b7  INCLUDES PUNCH, KICK, DFA AND CHARGE SOLUTIONS  \u00b7  DISTRIBUTION: COMSTAR ONLY',
    map: { '2D6 dice roller': 'Fire-control solution', 'Target number to beat': 'Target number computation', 'Recent rolls': 'Roll log' }
  },
  hit: {
    title: 'DAMAGE ANALYSIS',
    sub: 'HIT LOCATION RESOLUTION',
    meta: 'MODULE: STRIKE LOCATION TABLES  \u00b7  BIPED \u2019MECHS AND GROUND VEHICLES  \u00b7  DISTRIBUTION: COMSTAR ONLY',
    map: { 'Hit location': 'Damage location analysis', 'Recent hits': 'Strike log' }
  },
  psr: {
    title: 'STABILITY CONTROL',
    sub: 'PILOTING SKILL ROLLS \u00b7 2D6',
    meta: 'MODULE: GYROSCOPIC BALANCE COMPUTER  \u00b7  PSR MODIFIER TABLE  \u00b7  DISTRIBUTION: COMSTAR ONLY',
    map: { 'PSR modifiers': 'Stability modifiers', 'Target number to beat': 'Target number computation', 'Recent rolls': 'Roll log' }
  },
  rain: {
    title: 'CLUSTER MUNITIONS',
    sub: 'CLUSTER HIT RESOLUTION',
    meta: 'MODULE: CLUSTER HITS TABLE  \u00b7  MISSILES AND AUTOCANNON  \u00b7  DISTRIBUTION: COMSTAR ONLY',
    map: { 'Cluster roll': 'Cluster munition resolution', 'Cluster hits table': 'Cluster hits reference' }
  }
};
function csTool(box, key) {
  const T = TOOL_THEME[key];
  if (!T) return box;
  let n = 0;
  box.querySelectorAll(':scope > .sec').forEach(sec => {
    sec.classList.add('cs');
    const h2 = sec.querySelector(':scope > h2');
    if (!h2) return;
    const lab = T.map[h2.textContent];
    if (!lab) return;
    n++;
    h2.textContent = '';
    h2.append(h('span', { class: 'no', textContent: '\u00a7' + n }), document.createTextNode(lab));
  });
  box.prepend(
    h(
      'div',
      { class: 'dossier' },
      h('div', { class: 'mh-strip' }),
      h(
        'div',
        { class: 'dbody' },
        h(
          'div',
          {},
          h('div', { class: 'mh-over', textContent: 'COMSTAR \u00b7 ROM THREAT ASSESSMENT DIVISION' }),
          h('div', { class: 'dtitle', textContent: T.title }),
          h('div', { class: 'dsub', textContent: T.sub + '  \u00b7  ' + (($('#fileref') || {}).textContent || '') })
        ),
        h('div', { class: 'dstamp', textContent: 'RESTRICTED' })
      ),
      h('div', { class: 'dmeta', textContent: T.meta })
    )
  );
  return box;
}
function render() {
  applyRules();
  if (['dice', 'hit', 'rain', 'psr'].includes(S.tab)) {
    S.tool = S.tab;
    S.tab = 'tools';
  }
  //@if lan
  if (isPlayer() && S.tab === 'kills') S.tab = 'pilots';
  //@end
  const t = $('#tabs');
  t.textContent = '';
  let tabs = [
    ['pilots', 'Personnel'],
    ['company', (co().name || '').trim() || 'Unit Dossier'],
    ['kills', 'Combat Ledger'],
    ['missions', 'Operations'],
    ['atlas', 'Star Atlas'],
    ['tools', 'Field Tools ▾']
  ];
  //@if lan
  if (isPlayer()) tabs = tabs.filter(x => x[0] !== 'kills');
  //@end
  tabs.forEach(([k, l]) =>
    t.append(
      h('button', {
        class: 'tab' + (S.tab === k ? ' on' : ''),
        textContent: l,
        on: {
          click: () => {
            S.tab = k;
            save();
            render();
          }
        }
      })
    )
  );
  t.children[1].id = 'cotab';
  const app = $('#app');
  app.textContent = '';
  if (S.tab !== 'atlas') ATLAS.stop();
  {
    const ss = $('#secstrip') || h('div', { id: 'secstrip', class: 'secstrip' });
    ss.textContent = stripText();
    app.before(ss);
  }
  if (S.tab === 'tools') {
    const tools = [
      ['dice', 'Dice roller (2D6 to hit)', () => document.createTextNode('🎲')],
      [
        'hit',
        'Hit location',
        () => {
          const c = crosshair();
          c.setAttribute('width', '24');
          c.setAttribute('height', '24');
          return c;
        }
      ],
      ['rain', 'Cluster rolls', () => document.createTextNode('🚀')],
      ['psr', 'PSR check (piloting skill roll)', () => document.createTextNode('⚖')]
    ];
    if (!tools.some(x => x[0] === S.tool)) S.tool = 'dice';
    const sub = h('div', { class: 'subtabs', role: 'tablist', 'aria-label': 'Tools' });
    tools.forEach(([k, label, icon]) => {
      const b = h('button', {
        type: 'button',
        role: 'tab',
        class: 'subtab' + (S.tool === k ? ' on' : ''),
        title: label,
        'aria-label': label,
        'aria-selected': String(S.tool === k),
        on: {
          click: () => {
            S.tool = k;
            save();
            render();
          }
        }
      });
      b.append(icon(), h('span', { class: 'sc', textContent: { dice: 'FIRE CONTROL', hit: 'DAMAGE', rain: 'CLUSTER', psr: 'PSR' }[k] }));
      sub.append(b);
    });
    app.append(
      rulesBar(),
      sub,
      csTool(S.tool === 'hit' ? hitView() : S.tool === 'rain' ? clusterView() : S.tool === 'psr' ? psrView() : diceView(), S.tool)
    );
  } else if (S.tab === 'atlas') {
    ATLAS.mount(app);
  } else
    app.append(
      S.tab === 'pilots' ? pilotsView() : S.tab === 'company' ? companyView() : S.tab === 'missions' ? missionsView() : killsView()
    );
  //@if lan
  if (isPlayer()) applyLocks();
  //@end
}
