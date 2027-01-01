// Local Postings tab (side jobs) for the MUTcE LAN table. server.js adds this file to the end of index.html when it
// serves the page, so index.html itself does not change. It uses the page's own helpers (h, field, api, S, ME).
(() => {
  const T = { bad: 'Went wrong', mixed: 'Success with a complication', clean: 'Clean success', void: 'Fell through' };
  const TC = { bad: 'failure', mixed: 'partial', clean: 'success', void: 'aborted' };
  const KIND = { gunnery: 'Combat job (Gunnery)', piloting: 'Recon or quiet job (Piloting)' };
  const SK = { gunnery: 'Gunnery', piloting: 'Piloting' };
  const STAT = {
    submitted: ['Submitted', 'planned'],
    returned: ['Question from GM', 'partial'],
    locked: ['In motion', 'active'],
    declined: ['Declined', 'aborted'],
    rolled: ['Rolled, not published', 'active'],
    held: ['Held for later', 'partial']
  };
  const who_ = (by, pilot) => (String(by).toLowerCase() === String(pilot).toLowerCase() ? pilot : by + ' as ' + pilot);
  const sg = n => (n < 0 ? '\u2212' : '+') + Math.abs(n);
  const BLANK = () => ({ id: null, title: '', kind: 'gunnery', goal: '', plan: '', risk: '', bail: '', secret: true, post: null });
  const BLANKP = () => ({ id: null, title: '', kind: 'gunnery', brief: '', pay: '', notes: '', places: 1 });
  let PRE = null,
    PREOPEN = false,
    PREKIND = '',
    PRELAST = '';
  let SJ = null,
    VIEW = '',
    JOIN = { id: null, note: '' },
    PD = BLANKP(),
    PDOPEN = false,
    DR = null,
    DRKEY = '',
    GD = {},
    ERR = {},
    BUSY = false,
    SEEN = {},
    FRESH = {},
    SHOWN = 10;

  const css = document.createElement('style');
  css.textContent = `
.sj-card{border-left:4px solid var(--line)}.sj-card.submitted,.sj-card.returned{border-left-color:var(--acc)}.sj-card.rolled,.sj-card.held,.sj-card.locked{border-left-color:var(--mia)}
.sj-top{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:space-between}.sj-top h3{margin:0;font-size:17px;overflow-wrap:anywhere;flex:1 1 200px}
.sj-who{color:var(--dim);font-size:13px;margin:2px 0 8px}
.sj-tag{font:700 10px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.1em;text-transform:uppercase;padding:1px 6px;border-radius:3px;border:1px solid var(--line);color:var(--dim);white-space:nowrap}.sj-tag.sec-on{color:var(--danger);border-color:currentColor}
.sj-pre{border-top:1px solid var(--line);margin-top:12px;padding-top:10px}.sj-notes{border-left:3px solid var(--mia);padding:2px 10px;font-size:14px}.sj-notes summary{cursor:pointer;color:var(--dim);font-weight:700;padding:4px 0}.sj-crew{border-left:3px solid var(--ok);padding:4px 10px;margin:0 0 8px;font-size:14px;overflow-wrap:anywhere}.sj-crew b{color:var(--ok)}.sj-sub{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 14px}.sj-sub button{min-height:46px;font-weight:700}.sj-sub button.on{background:#06120e;color:#d9fff2;border:1px solid #1f3b32;border-bottom:3px solid var(--acc)}.sj-card.post{border-left-color:var(--ok)}.sj-card.gone{border-left-color:var(--line)}.sj-card.gone>*{opacity:.7}.sj-dl{margin:0}.sj-dl dt{font:700 10px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--dim);margin-top:8px}.sj-dl dd{margin:2px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
.sj-box{border-top:1px solid var(--line);margin-top:12px;padding-top:10px}
.sj-mod{display:flex;gap:6px;margin-top:6px;align-items:center}.sj-mod input{flex:1;min-width:0}.sj-mod b{min-width:30px;text-align:center;color:var(--acc);font-size:16px}.sj-mod button{min-width:38px;min-height:38px;padding:4px 8px}
.sj-odds{display:flex;height:26px;border-radius:4px;overflow:hidden;margin:8px 0 4px;background:var(--line);gap:2px}.sj-odds i{display:block}
.sj-key{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px}.sj-key i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px}
.sj-dice{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.sj-dice .n{font-size:40px;line-height:1}.sj-dice .t{font-size:34px;font-weight:800;color:var(--acc)}
.sj-q{border-left:3px solid var(--w2);padding:6px 10px;margin:8px 0;white-space:pre-wrap;overflow-wrap:anywhere}.sj-rep{border-left:3px solid var(--acc);padding:6px 10px;margin:8px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
.sj-err{color:var(--danger);font-weight:700;margin:8px 0 0}.sj-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.sj-btns button{min-height:40px}.sj-main{background:var(--acc);color:#111;font-weight:700;border-color:var(--acc)}
.sj-h{font:700 12px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.16em;text-transform:uppercase;color:var(--acc);margin:18px 0 8px}
.sj-badge{background:var(--danger);color:#fff;border-radius:999px;padding:0 6px;margin-left:6px;letter-spacing:0}
.sj-set{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center}.sj-set select{min-height:38px}
.sj-seg{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.sj-seg button{min-height:40px}.sj-seg button.on{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc);background:color-mix(in srgb,var(--acc) 20%,transparent);font-weight:700}`;
  document.head.append(css);

  // ---------- data ----------
  const lsk = k => 'mercSj' + k + '_' + ((ME && ME.name) || '').toLowerCase();
  function take(d) {
    if (!d) return;
    SJ = d;
    if (isPlayer() && DRKEY !== ME.name) {
      DRKEY = ME.name;
      DR = BLANK();
      SEEN = {};
      FRESH = {};
      try {
        const x = JSON.parse(lsGet(lsk('Draft')) || 'null');
        if (x && typeof x === 'object') DR = Object.assign(BLANK(), x);
      } catch (e) {}
      try {
        SEEN = JSON.parse(lsGet(lsk('Seen')) || '{}') || {};
      } catch (e) {}
    }
    if (DR && DR.id && isPlayer()) {
      const j = SJ.jobs.find(x => x.id === DR.id);
      if (!j || !['submitted', 'returned'].includes(j.status)) {
        DR = BLANK();
        keep();
      }
    }
    if (DR && DR.post && !DR.id && isPlayer()) {
      const o = SJ.posts.find(x => x.id === DR.post);
      if (o) {
        DR.title = o.title;
        DR.kind = o.kind;
      } else {
        DR.post = null;
        ERR.form = 'The GM took that posting down. Your text is still here if you want to file it as your own job.';
        keep();
      }
    }
  }
  const keep = () => lsSet(lsk('Draft'), JSON.stringify(DR));
  async function act(key, body, done) {
    if (BUSY) return false;
    BUSY = true;
    delete ERR[key];
    let ok = true;
    try {
      const r = await api('/api/sidejobs', { json: body });
      take(r.sidejobs);
      if (done) done();
    } catch (e) {
      ok = false;
      ERR[key] = e.message || 'Could not reach the table server.';
    }
    BUSY = false;
    redraw();
    return ok;
  }
  const redraw = () => {
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
  };
  const news = j => (j.mine || j.joined) && (j.status === 'returned' || (j.status === 'published' && !SEEN[j.id]));
  const badge = () =>
    !SJ
      ? 0
      : isPlayer()
        ? SJ.jobs.filter(news).length + SJ.posts.filter(p => !SEEN['p' + p.id] && p.left !== 0).length
        : SJ.jobs.filter(j => j.status === 'submitted' || j.status === 'rolled').length;

  // Built into the page because some app views and sandboxed pages ignore confirm().
  function sure(text, yes, fn) {
    const back = document.activeElement,
      m = h('div', { class: 'modal', id: 'sjask' }),
      shut = () => {
        m.remove();
        if (back && back.isConnected) back.focus({ preventScroll: true });
      };
    const no = btn('Cancel', shut),
      ok = btn(
        yes,
        () => {
          shut();
          fn();
        },
        'sj-main'
      );
    m.append(
      h(
        'div',
        { class: 'mbox', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'sjaskt', style: 'border-color:#35c9b0' },
        h(
          'div',
          { class: 'mbody' },
          h('p', { id: 'sjaskt', style: 'font-size:16px;overflow-wrap:anywhere', textContent: text }),
          h('div', { class: 'sj-btns', style: 'justify-content:flex-end' }, no, ok)
        )
      )
    );
    m.addEventListener('click', e => {
      if (e.target === m) shut();
    });
    m.addEventListener('keydown', e => {
      if (e.key === 'Escape') shut();
      if (e.key === 'Tab') {
        e.preventDefault();
        (document.activeElement === ok ? no : ok).focus();
      }
    });
    document.body.append(m);
    ok.focus();
  }

  // ---------- rules ----------
  function tierOf(nat, add) {
    const R = SJ.rules;
    return nat === 2 ? 'bad' : nat === 12 ? 'clean' : nat + add >= R.clean ? 'clean' : nat + add >= R.mixed ? 'mixed' : 'bad';
  }
  function odds(add) {
    const o = { clean: 0, mixed: 0, bad: 0 };
    for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) o[tierOf(a + b, add)]++;
    return o;
  }
  const CL = { clean: 'var(--ok)', mixed: 'var(--w2)', bad: 'var(--danger)' };
  function oddsEl(add) {
    const o = odds(add),
      pc = k => Math.round((100 * o[k]) / 36) + '%',
      bar = h('div', { class: 'sj-odds', 'aria-hidden': 'true' }),
      key = h('div', { class: 'sj-key' });
    ['clean', 'mixed', 'bad'].forEach(k => {
      if (o[k]) bar.append(h('i', { style: 'background:' + CL[k] + ';flex:' + o[k] }));
      key.append(
        h(
          'span',
          {},
          h('i', { style: 'background:' + CL[k] }),
          document.createTextNode({ clean: 'Clean ', mixed: 'Complication ', bad: 'Goes wrong ' }[k] + pc(k))
        )
      );
    });
    return h('div', {}, bar, key);
  }
  const skillOf = (p, k) => {
    const v = p && p[k];
    return v === '' || v == null || !isFinite(Number(v)) ? null : Number(v);
  };
  const bonusTxt = (p, k) => {
    const s = skillOf(p, k);
    return s == null ? 'No ' + SK[k] + ' on file' : SK[k] + ' ' + s + ' gives ' + sg(SJ.rules.base - s);
  };

  const pilotOf = id => S.pilots.find(x => x.id === id);
  const helpOf = s => {
    const b = s == null ? 0 : Math.max(0, SJ.rules.base - s);
    return SJ.help === 'half' ? Math.ceil(b / 2) : b;
  };
  const helpSum = (j, k) => (j.helpers || []).reduce((a, x) => a + helpOf(skillOf(pilotOf(x.pilotId), k)), 0);

  // ---------- shared pieces ----------
  const btn = (t, fn, cls, dis) => h('button', { type: 'button', class: cls || '', textContent: t, disabled: !!dis, on: { click: fn } });
  const errEl = k => (ERR[k] ? h('p', { class: 'sj-err', role: 'alert', textContent: ERR[k] }) : null);
  const details = j => {
    const dl = h('dl', { class: 'sj-dl' });
    [
      ['The posting', j.post && j.post.brief],
      ['On offer', j.post && j.post.pay],
      ['What they want', j.goal],
      ['The plan', j.plan],
      ['Putting at risk', j.risk],
      ['Pulls out if', j.bail]
    ].forEach(([k, v]) => {
      if (v) dl.append(h('dt', { textContent: k }), h('dd', { textContent: v }));
    });
    return dl;
  };
  function card(j) {
    const st = j.status === 'published' ? [T[j.tier] || j.tier, TC[j.tier] || ''] : STAT[j.status] || [j.status, ''];
    return h(
      'div',
      { class: 'sec sj-card ' + j.status, 'data-sj': j.id },
      h(
        'div',
        { class: 'sj-top' },
        h('h3', { textContent: j.title }),
        h('span', { class: 'mst ' + st[1], textContent: st[0] }),
        h('span', { class: 'sj-tag' + (j.secret ? ' sec-on' : ''), textContent: j.secret ? 'Secret' : 'Open to outfit' }),
        j.post ? h('span', { class: 'sj-tag', textContent: 'From the board' }) : null
      ),
      h('div', {
        class: 'sj-who',
        textContent: [who_(j.byName, j.pilotName), j.mech, KIND[j.kind], 'week ' + j.week, j.date].filter(Boolean).join(' \u00b7 ')
      }),
      (j.helpers || []).length
        ? h(
            'div',
            { class: 'sj-crew' },
            ...j.helpers.map(x => {
              const b = j.roll
                ? ((j.roll.helpers || []).find(r => r.name === x.pilotName) || { bonus: 0 }).bonus
                : helpOf(skillOf(pilotOf(x.pilotId), j.kind));
              return h(
                'div',
                {},
                h('b', { textContent: j.status === 'published' || j.status === 'declined' ? '' : sg(b) + ' ' }),
                document.createTextNode(
                  who_(x.byName, x.pilotName) + (x.mech ? ' \u00b7 ' + x.mech : '') + ' joined' + (x.note ? ': ' + x.note : '')
                )
              );
            })
          )
        : null
    );
  }
  const ta = (o, k, ph, rows, max, after) =>
    h('textarea', {
      rows,
      maxLength: max,
      value: o[k] || '',
      placeholder: ph,
      on: {
        input: e => {
          o[k] = e.target.value;
          if (after) after();
        }
      }
    });
  const head = (title, meta) =>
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
          h('div', { class: 'dtitle', textContent: title }),
          h('div', { class: 'dsub', textContent: 'UNSANCTIONED ACTIVITY BETWEEN CONTRACTS' })
        ),
        h('div', { class: 'dstamp', textContent: 'RESTRICTED' })
      ),
      h('div', { class: 'dmeta', textContent: meta })
    );

  // ---------- player ----------
  function form() {
    const p = S.pilots.find(x => x.id === ME.pilotId),
      edit = !!DR.id,
      left = SJ.limit - SJ.used,
      box = h(
        'div',
        { class: 'sec cs', id: 'sjform' },
        h('h2', { textContent: edit ? 'Change job' : DR.post ? 'Accept a posting' : 'Submit your own job' })
      );
    const was = edit ? SJ.jobs.find(x => x.id === DR.id) || {} : {},
      offer = edit ? was.post : DR.post && SJ.posts.find(x => x.id === DR.post);
    const no = !p
      ? 'You need a pilot before you can submit a job. Ask the GM.'
      : (p.kia || p.mia) && !edit
        ? 'Your pilot is not available for jobs.'
        : !edit && !SJ.open
          ? 'The GM is not taking jobs right now.'
          : !edit && left < 1
            ? 'You have no jobs left this downtime week. Taking a posting or joining someone else\u2019s job counts too.'
            : '';
    if (no) {
      box.append(h('p', { class: 'hint', textContent: no }));
      return box;
    }
    const R = SJ.rules,
      hint = h('p', { class: 'hint' }),
      say = () => {
        hint.textContent =
          bonusTxt(p, DR.kind) +
          '. Roll 2D6, add that, a bonus for each pilot who joins and the GM\u2019s modifier: ' +
          R.clean +
          '+ is a clean success, ' +
          R.mixed +
          ' to ' +
          (R.clean - 1) +
          ' succeeds with a complication, lower goes wrong.';
      };
    const title = h('input', {
      type: 'text',
      maxLength: 120,
      value: DR.title,
      placeholder: 'Raid the Falcon salvage yard',
      on: {
        input: e => {
          DR.title = e.target.value;
          keep();
        }
      }
    });
    const kind = h(
      'select',
      {
        on: {
          change: e => {
            DR.kind = e.target.value;
            keep();
            say();
          }
        }
      },
      ...Object.keys(KIND).map(k => h('option', { value: k, textContent: KIND[k] }))
    );
    kind.value = DR.kind;
    say();
    const wasOpen = edit && !was.secret;
    const sec = h('input', {
      type: 'checkbox',
      checked: DR.secret,
      disabled: wasOpen,
      on: {
        change: e => {
          DR.secret = e.target.checked;
          keep();
        }
      }
    });
    if (offer)
      box.append(
        h('h3', { style: 'margin:0;font-size:17px;overflow-wrap:anywhere', textContent: DR.title }),
        h('div', { class: 'sj-who', textContent: KIND[DR.kind] }),
        details({ post: offer }),
        h('div', { style: 'height:8px' }),
        hint
      );
    else box.append(h('div', { class: 'row' }, field('Job name', title, 'wide'), field('Type of job', kind, 'wide')), hint);
    box.append(
      offer ? '' : field('What do you want out of it?', ta(DR, 'goal', 'Parts, cash, intel, a favour, revenge\u2026', 2, 2000, keep)),
      field('How will you do it?', ta(DR, 'plan', 'The better the plan, the better your modifier', 5, 4000, keep)),
      field('What are you putting at risk?', ta(DR, 'risk', 'Your \u2019Mech, C-bills, your reputation\u2026', 2, 1000, keep)),
      field('When do you pull out?', ta(DR, 'bail', 'I pull out if\u2026', 2, 1000, keep)),
      h(
        'label',
        { class: 'ck', style: 'margin-top:8px' },
        sec,
        h('span', {
          textContent: wasOpen
            ? 'Open to the outfit. It can\u2019t be made secret again.'
            : 'Keep it secret. The GM always sees it. Untick to let the outfit see it and join in for a bonus.'
        })
      ),
      errEl('form') || '',
      h(
        'div',
        { class: 'sj-btns' },
        btn(
          edit ? 'Send changes' : offer ? 'Accept job' : 'Submit job',
          () =>
            act('form', Object.assign({ act: 'submit' }, DR, { id: DR.id || undefined }), () => {
              DR = BLANK();
              keep();
            }),
          'sj-main'
        ),
        edit || offer
          ? btn('Cancel', () => {
              DR = BLANK();
              delete ERR.form;
              keep();
              redraw();
            })
          : null
      )
    );
    return box;
  }
  function playerCard(j) {
    const c = card(j);
    if (j.question) c.append(h('div', { class: 'sj-q', textContent: 'GM: ' + j.question }));
    if (j.status === 'published' && j.report) c.append(h('div', { class: 'sj-rep', textContent: j.report }));
    c.append(
      j.status === 'published'
        ? h('details', { style: 'margin-top:8px' }, h('summary', { textContent: 'Original plan' }), details(j))
        : details(j)
    );
    if (j.mine) {
      const b = h('div', { class: 'sj-btns' });
      if (j.status === 'submitted' || j.status === 'returned')
        b.append(
          btn(
            j.status === 'returned' ? 'Answer and resubmit' : 'Change',
            () => {
              const go = () => {
                DR = {
                  id: j.id,
                  post: j.post ? j.post.id : null,
                  title: j.title,
                  kind: j.kind,
                  goal: j.goal,
                  plan: j.plan,
                  risk: j.risk,
                  bail: j.bail,
                  secret: j.secret
                };
                keep();
                VIEW = j.post ? 'posted' : 'submit';
                render();
                $('#sjform').scrollIntoView({ block: 'start' });
              };
              if (!DR.id && (DR.title || DR.plan)) sure('Replace the draft you have started?', 'Replace draft', go);
              else go();
            },
            j.status === 'returned' ? 'sj-main' : ''
          ),
          btn('Withdraw', () => {
            sure('Withdraw \u201c' + j.title + '\u201d?', 'Withdraw', () => act(j.id, { act: 'withdraw', id: j.id }));
          })
        );
      if (j.secret)
        b.append(
          btn('Open to outfit', () => {
            sure(
              'Show \u201c' + j.title + '\u201d to the whole outfit? They can join in and add a bonus. It can\u2019t be made secret again.',
              'Open to outfit',
              () => act(j.id, { act: 'reveal', id: j.id })
            );
          })
        );
      if (b.children.length) c.append(b);
    }
    if (!j.mine && (j.status === 'submitted' || j.status === 'returned')) {
      const me = pilotOf(ME.pilotId),
        fit = me && !me.kia && !me.mia;
      if (j.joined)
        c.append(
          h(
            'div',
            { class: 'sj-btns' },
            btn('Leave this job', () => sure('Leave \u201c' + j.title + '\u201d?', 'Leave', () => act(j.id, { act: 'leave', id: j.id })))
          )
        );
      else if (JOIN.id === j.id)
        c.append(
          h(
            'div',
            { class: 'sj-box' },
            h('p', {
              style: 'margin:0 0 8px;font-weight:700',
              textContent:
                'You add ' +
                sg(helpOf(skillOf(me, j.kind))) +
                ' (' +
                SK[j.kind] +
                ' ' +
                (skillOf(me, j.kind) == null ? 'not on file' : skillOf(me, j.kind)) +
                '). This uses one of your jobs for the week.'
            }),
            field('What will you do? (optional)', ta(JOIN, 'note', 'Cover the road out, drive the truck\u2026', 2, 1000)),
            h(
              'div',
              { class: 'sj-btns' },
              btn(
                'Join the job',
                () =>
                  act(j.id, { act: 'join', id: j.id, note: JOIN.note }, () => {
                    JOIN = { id: null, note: '' };
                  }),
                'sj-main'
              ),
              btn('Cancel', () => {
                JOIN = { id: null, note: '' };
                delete ERR[j.id];
                redraw();
              })
            )
          )
        );
      else {
        const why = !fit
          ? 'You need an available pilot to join.'
          : !SJ.open
            ? 'The GM is not taking jobs right now.'
            : j.week !== SJ.week
              ? ''
              : SJ.used >= SJ.limit
                ? 'You have no jobs left this week, so you can\u2019t join.'
                : null;
        if (why === null)
          c.append(
            h(
              'div',
              { class: 'sj-btns' },
              btn(
                'Join for ' + sg(helpOf(skillOf(me, j.kind))),
                () => {
                  JOIN = { id: j.id, note: '' };
                  redraw();
                },
                'sj-main'
              )
            )
          );
        else if (why) c.append(h('p', { class: 'hint', style: 'margin:10px 0 0', textContent: why }));
      }
    }
    const e = errEl(j.id);
    if (e) c.append(e);
    return c;
  }
  const subTabs = (a, b) =>
    h(
      'div',
      { class: 'sj-sub', role: 'group', 'aria-label': 'Local Postings view' },
      ...[
        ['posted', a],
        ['submit', b]
      ].map(([k, t]) =>
        h('button', {
          type: 'button',
          class: VIEW === k ? 'on' : '',
          'aria-pressed': String(VIEW === k),
          textContent: t,
          on: {
            click: () => {
              VIEW = k;
              redraw();
            }
          }
        })
      )
    );
  const spaces = p =>
    p.places === 0
      ? 'Open to everyone'
      : p.left === 0
        ? p.places === 1
          ? 'Taken'
          : 'All places taken'
        : p.places === 1
          ? 'One place'
          : p.left + ' of ' + p.places + ' places left';
  function postCard(p, extra) {
    const c = h(
      'div',
      { class: 'sec sj-card post' + (p.left === 0 ? ' gone' : ''), 'data-sj': 'p' + p.id },
      h(
        'div',
        { class: 'sj-top' },
        h('h3', { textContent: p.title }),
        h('span', { class: 'mst ' + (p.left === 0 ? 'aborted' : 'success'), textContent: spaces(p) })
      ),
      h('div', { class: 'sj-who', textContent: KIND[p.kind] }),
      p.brief ? h('div', { style: 'white-space:pre-wrap;overflow-wrap:anywhere', textContent: p.brief }) : null
    );
    if (p.pay) c.append(h('dl', { class: 'sj-dl' }, h('dt', { textContent: 'On offer' }), h('dd', { textContent: p.pay })));
    extra(c);
    const e = errEl('p' + p.id);
    if (e) c.append(e);
    return c;
  }
  function boardCard(p) {
    const me = S.pilots.find(x => x.id === ME.pilotId),
      fit = me && !me.kia && !me.mia;
    return postCard(p, c => {
      if (p.takers.length)
        c.append(
          h('p', {
            class: 'hint',
            style: 'margin:8px 0 0',
            textContent: 'Taken by ' + p.takers.map(n => (n.toLowerCase() === ME.name.toLowerCase() ? 'you' : n)).join(', ')
          })
        );
      if (p.mine || p.left === 0 || DR.post === p.id) return;
      const why = !fit
        ? 'You need an available pilot to take this.'
        : !SJ.open
          ? 'The GM is not taking jobs right now.'
          : SJ.used >= SJ.limit
            ? 'You have no jobs left this downtime week.'
            : '';
      if (why) {
        c.append(h('p', { class: 'hint', style: 'margin:8px 0 0', textContent: why }));
        return;
      }
      c.append(
        h(
          'div',
          { class: 'sj-btns' },
          btn(
            'Take this job',
            () => {
              const go = () => {
                delete ERR.form;
                VIEW = 'posted';
                DR = Object.assign(BLANK(), { post: p.id, title: p.title, kind: p.kind });
                keep();
                render();
                $('#sjform').scrollIntoView({ block: 'start' });
              };
              if (DR.id || DR.plan || (DR.title && !DR.post)) sure('Replace the draft you have started?', 'Replace draft', go);
              else go();
            },
            'sj-main'
          )
        )
      );
    });
  }
  function playerView() {
    const w = h(
        'div',
        {},
        head(
          'LOCAL POSTINGS',
          'DOWNTIME WEEK ' +
            SJ.week +
            '  \u00b7  ' +
            (SJ.open ? 'TAKING JOBS' : 'CLOSED') +
            '  \u00b7  ' +
            SJ.used +
            ' OF ' +
            SJ.limit +
            ' FILED'
        )
      ),
      jobs = SJ.jobs.slice().reverse();
    if (VIEW !== 'submit') VIEW = 'posted';
    const own = j => j.mine || j.joined,
      hot = jobs.filter(j => news(j) || FRESH[j.id]),
      rest = jobs.filter(j => !own(j) && !hot.includes(j)),
      can = rest.filter(j => j.status === 'submitted' || j.status === 'returned');
    const add = (t, l) => {
      if (l.length) w.append(h('div', { class: 'sj-h', textContent: t }), ...l.map(playerCard));
    };
    add('New from the GM', hot);
    w.append(subTabs('Posted', 'Submit your own'));
    const onPost = DR.id ? !!(SJ.jobs.find(x => x.id === DR.id) || {}).post : !!DR.post;
    if (VIEW === 'posted') {
      if (onPost) w.append(form());
      const P = SJ.posts
        .filter(p => DR.id || DR.post !== p.id)
        .reverse()
        .sort((a, b) => (a.left === 0) - (b.left === 0));
      if (P.length) w.append(h('div', { class: 'sj-h', textContent: 'Job board' }), ...P.map(boardCard));
      add('Open jobs you can join', can);
      if (!P.length && !can.length && !onPost)
        w.append(h('p', { class: 'hint', textContent: 'Nothing on the board right now. You can submit a job of your own.' }));
    } else if (onPost)
      w.append(
        h(
          'div',
          { class: 'sec cs' },
          h('h2', { textContent: 'Unfinished' }),
          h('p', { style: 'margin:0', textContent: 'You are part way through \u201c' + DR.title + '\u201d on the Posted side.' }),
          h(
            'div',
            { class: 'sj-btns' },
            btn(
              'Go back to it',
              () => {
                VIEW = 'posted';
                redraw();
              },
              'sj-main'
            ),
            btn('Drop it and start my own', () => {
              DR = BLANK();
              keep();
              redraw();
            })
          )
        )
      );
    else w.append(form());
    add(
      'Your jobs',
      jobs.filter(j => own(j) && !hot.includes(j))
    );
    add(
      'Around the outfit',
      rest.filter(j => !can.includes(j))
    );
    const pub = hot
      .filter(j => j.status === 'published')
      .map(j => j.id)
      .concat(SJ.posts.map(p => 'p' + p.id))
      .filter(k => !SEEN[k]);
    if (pub.length) {
      pub.forEach(k => {
        SEEN[k] = FRESH[k] = 1;
      }); // stays under New until they leave the tab
      lsSet(lsk('Seen'), JSON.stringify(SEEN));
    }
    return w;
  }

  // ---------- GM ----------
  const gd = j =>
    GD[j.id] || (GD[j.id] = { mods: [{ v: 0, why: '' }], kind: j.kind, ruling: 'stand', report: j.report || '', q: '', asking: false });
  function rollBox(j) {
    const g = gd(j),
      R = SJ.rules,
      p = S.pilots.find(x => x.id === j.pilotId),
      box = h('div', { class: 'sj-box' }),
      sum = g.mods.reduce((a, m) => a + m.v, 0),
      s = skillOf(p, g.kind),
      help = helpSum(j, g.kind),
      all = R.base - s + help + sum;
    const kind = h(
      'select',
      {
        'aria-label': 'Skill used',
        on: {
          change: e => {
            g.kind = e.target.value;
            redraw();
          }
        }
      },
      ...Object.keys(SK).map(k => h('option', { value: k, textContent: bonusTxt(p, k) }))
    );
    kind.value = g.kind;
    box.append(
      field('Skill', kind),
      h('div', { class: 'f', style: 'margin-top:10px', textContent: 'Your modifiers (total limited to \u00b1' + R.cap + ')' })
    );
    g.mods.forEach((m, i) => {
      const step = d => {
        m.v += d;
        redraw();
      };
      box.append(
        h(
          'div',
          { class: 'sj-mod' },
          h('button', {
            type: 'button',
            textContent: '\u2212',
            'aria-label': 'Lower modifier',
            disabled: sum <= -R.cap,
            on: { click: () => step(-1) }
          }),
          h('b', { textContent: m.v ? sg(m.v) : '0' }),
          h('button', {
            type: 'button',
            textContent: '+',
            'aria-label': 'Raise modifier',
            disabled: sum >= R.cap,
            on: { click: () => step(1) }
          }),
          h('input', {
            type: 'text',
            maxLength: 200,
            value: m.why,
            placeholder: 'Reason, e.g. Falcon patrols',
            'aria-label': 'Reason',
            on: {
              input: e => {
                m.why = e.target.value;
              }
            }
          }),
          g.mods.length > 1
            ? h('button', {
                type: 'button',
                textContent: '\u2715',
                'aria-label': 'Remove modifier',
                on: {
                  click: () => {
                    g.mods.splice(i, 1);
                    redraw();
                  }
                }
              })
            : null
        )
      );
    });
    if (g.mods.length < 6)
      box.append(
        h(
          'div',
          { class: 'sj-btns' },
          btn('+ Another modifier', () => {
            g.mods.push({ v: 0, why: '' });
            redraw();
          })
        )
      );
    if (s != null)
      box.append(
        h('p', {
          style: 'margin:12px 0 0;font-weight:700',
          textContent:
            '2D6 ' + sg(R.base - s) + ' skill ' + (j.helpers.length ? sg(help) + ' joined ' : '') + sg(sum) + ' GM = 2D6 ' + sg(all)
        }),
        oddsEl(all)
      );
    if (g.asking)
      box.append(
        field('Message to the player', ta(g, 'q', 'What do you need to know? For a decline, say why (optional).', 3, 2000)),
        h(
          'div',
          { class: 'sj-btns' },
          btn(
            'Send question',
            () =>
              act(j.id, { act: 'return', id: j.id, question: g.q }, () => {
                delete GD[j.id];
              }),
            'sj-main'
          ),
          btn(
            'Decline the job',
            () =>
              act(j.id, { act: 'decline', id: j.id, question: g.q }, () => {
                delete GD[j.id];
              }),
            'danger'
          ),
          btn('Back', () => {
            g.asking = false;
            redraw();
          })
        )
      );
    else
      box.append(
        h(
          'div',
          { class: 'sj-btns' },
          btn(
            'Lock modifiers and roll',
            () => {
              sure('Roll for \u201c' + j.title + '\u201d? Each job gets one roll, and it can\u2019t be redone.', 'Roll 2D6', () =>
                act(j.id, { act: 'roll', id: j.id, rev: j.rev, kind: g.kind, mods: g.mods })
              );
            },
            'sj-main',
            s == null
          ),
          btn('Ask or decline', () => {
            g.asking = true;
            redraw();
          })
        )
      );
    return box;
  }
  function rollEl(j) {
    const r = j.roll,
      parts = [r.d[0] + ' + ' + r.d[1], sg(r.bonus) + ' ' + SK[r.kind] + ' ' + r.skill].concat(
        (r.helpers || []).map(x => sg(x.bonus) + ' ' + x.name),
        r.mods.filter(m => m.v).map(m => sg(m.v) + ' ' + (m.why || 'GM'))
      ),
      nat = r.d[0] + r.d[1];
    return h(
      'div',
      { class: 'sj-box' },
      h(
        'div',
        { class: 'sj-dice' },
        h('span', { class: 'n', 'aria-hidden': 'true', textContent: DIEC[r.d[0] - 1] + DIEC[r.d[1] - 1] }),
        h('span', { class: 't', textContent: String(r.total) }),
        h('span', { class: 'mst ' + TC[r.tier], textContent: T[r.tier] })
      ),
      h('p', {
        class: 'hint',
        style: 'margin:6px 0 0',
        textContent:
          parts.join('  \u00b7  ') +
          (nat === 2 ? '  \u00b7  natural 2 always goes wrong' : nat === 12 ? '  \u00b7  natural 12 always comes up clean' : '')
      })
    );
  }
  function ruleBox(j) {
    const g = gd(j),
      i = ['bad', 'mixed', 'clean'].indexOf(j.roll.tier),
      up = ['mixed', 'clean'][i],
      box = h('div', { class: 'sj-box' });
    const o = [['stand', 'Let it stand']].concat(up ? [['soften', 'Soften to: ' + T[up].toLowerCase()]] : [], [
      ['void', 'Job falls through']
    ]);
    box.append(
      h('div', { class: 'f', textContent: 'Your ruling' }),
      h(
        'div',
        { class: 'sj-seg' },
        ...o.map(([k, t]) =>
          h('button', {
            type: 'button',
            class: g.ruling === k ? 'on' : '',
            'aria-pressed': String(g.ruling === k),
            textContent: t,
            on: {
              click: () => {
                g.ruling = k;
                redraw();
              }
            }
          })
        )
      ),
      h(
        'div',
        { style: 'margin-top:10px' },
        field('Report to the player', ta(g, 'report', 'What happened, what they gained, what it cost\u2026', 5, 20000))
      ),
      h(
        'div',
        { class: 'sj-btns' },
        btn(
          'Publish result',
          () => {
            const go = () =>
              act(j.id, { act: 'publish', id: j.id, ruling: g.ruling, report: g.report }, () => {
                delete GD[j.id];
              });
            if (g.report.trim()) go();
            else sure('Publish without a report?', 'Publish', go);
          },
          'sj-main'
        ),
        btn(j.status === 'held' ? 'Save, keep holding' : 'Hold for later', () => act(j.id, { act: 'hold', id: j.id, report: g.report }))
      ),
      h('p', {
        class: 'hint',
        style: 'margin:8px 0 0',
        textContent: 'Until you publish, the player only sees \u201cIn motion\u201d. They never see the dice or your ruling.'
      })
    );
    return box;
  }
  function gmCard(j) {
    const c = card(j),
      closed = j.status === 'published' || j.status === 'declined';
    if (j.question) c.append(h('div', { class: 'sj-q', textContent: 'You: ' + j.question }));
    if (closed) {
      if (j.report) c.append(h('div', { class: 'sj-rep', textContent: j.report }));
      if (j.roll) {
        c.append(rollEl(j));
        const v = [
          j.ruling === 'soften' ? 'softened to ' + T[j.tier].toLowerCase() : j.ruling === 'void' ? 'job voided' : '',
          j.delayed ? 'held back before publishing' : ''
        ]
          .filter(Boolean)
          .join(', ');
        if (v) c.append(h('p', { class: 'hint', style: 'margin:4px 0 0', textContent: 'GM ruling: ' + v }));
      }
      c.append(h('details', { style: 'margin-top:8px' }, h('summary', { textContent: 'Original plan' }), details(j)));
      const b = h('div', { class: 'sj-btns' }),
        g = gd(j);
      if (j.status === 'published' && g.edit) c.append(field('Report', ta(g, 'report', '', 5, 20000)));
      if (j.status === 'published')
        b.append(
          g.edit
            ? btn(
                'Save report',
                () =>
                  act(j.id, { act: 'report', id: j.id, report: g.report }, () => {
                    delete GD[j.id];
                  }),
                'sj-main'
              )
            : btn('Edit report', () => {
                g.edit = true;
                g.report = j.report || '';
                redraw();
              })
        );
      b.append(
        btn(
          'Delete',
          () => {
            sure('Delete \u201c' + j.title + '\u201d from the log for everyone?', 'Delete', () => act(j.id, { act: 'delete', id: j.id }));
          },
          'danger'
        )
      );
      c.append(b);
    } else {
      c.append(details(j));
      const nt = notesEl(j.notes);
      if (nt) {
        nt.open = !!j.roll;
        c.append(nt);
      }
      if (j.status === 'submitted') c.append(rollBox(j));
      if (j.roll) c.append(rollEl(j), ruleBox(j));
    }
    const e = errEl(j.id);
    if (e) c.append(e);
    return c;
  }
  function postForm() {
    const places = h(
      'select',
      {
        on: {
          change: e => {
            PD.places = +e.target.value;
          }
        }
      },
      ...[1, 2, 3, 4, 5, 0].map(n =>
        h('option', {
          value: String(n),
          textContent: n === 0 ? 'Everyone, no limit' : n === 1 ? 'One player, first come' : 'Up to ' + n + ' players'
        })
      )
    );
    places.value = String(PD.places);
    const kind = h(
      'select',
      {
        on: {
          change: e => {
            PD.kind = e.target.value;
          }
        }
      },
      ...Object.keys(KIND).map(k => h('option', { value: k, textContent: KIND[k] }))
    );
    kind.value = PD.kind;
    const shut = () => {
      PD = BLANKP();
      PDOPEN = false;
      delete ERR.post;
    };
    return h(
      'div',
      { class: 'sec cs', id: 'sjpost' },
      h('h2', { textContent: PD.id ? 'Change posting' : 'New posting' }),
      h(
        'div',
        { class: 'row' },
        field(
          'Job name',
          h('input', {
            type: 'text',
            maxLength: 120,
            value: PD.title,
            placeholder: 'Night guard at the spaceport',
            on: {
              input: e => {
                PD.title = e.target.value;
              }
            }
          }),
          'wide'
        ),
        field('Type of job', kind, 'wide'),
        field('Who can take it', places, 'wide')
      ),
      h(
        'div',
        { style: 'margin-top:10px' },
        field('What players are told', ta(PD, 'brief', 'Who is hiring, what they want done, what is known about the danger\u2026', 4, 4000))
      ),
      h(
        'div',
        { style: 'margin-top:10px' },
        field('What is on offer', ta(PD, 'pay', '40,000 C-bills, first pick of the salvage\u2026', 2, 1000))
      ),
      h(
        'div',
        { style: 'margin-top:10px' },
        field('Private notes (only you see these)', ta(PD, 'notes', 'What happens on a complication, or if it goes wrong\u2026', 3, 4000))
      ),
      errEl('post'),
      h(
        'div',
        { class: 'sj-btns' },
        btn(
          PD.id ? 'Save posting' : 'Post to the board',
          () => act('post', Object.assign({ act: 'post' }, PD, { id: PD.id || undefined }), shut),
          'sj-main'
        ),
        btn('Cancel', () => {
          shut();
          redraw();
        })
      )
    );
  }
  const notesEl = t =>
    t
      ? h(
          'details',
          { class: 'sj-notes', style: 'margin-top:8px' },
          h('summary', { textContent: 'Private notes' }),
          h('div', { style: 'white-space:pre-wrap;overflow-wrap:anywhere;margin-top:4px', textContent: t })
        )
      : null;
  // Ready-made postings. They come from pregen-jobs.json and only the GM's device ever receives them.
  async function openPre() {
    delete ERR.pre;
    try {
      PRE = (await api('/api/pregen')).jobs;
      PREOPEN = true;
    } catch (e) {
      ERR.pre = e.message || 'Could not load the ready-made jobs.';
    }
    redraw();
  }
  const preJob = x => ({
    id: null,
    title: String(x.title || ''),
    kind: x.kind === 'piloting' ? 'piloting' : 'gunnery',
    brief: String(x.brief || ''),
    pay: String(x.pay || ''),
    notes: String(x.notes || ''),
    places: Number.isInteger(x.places) && x.places >= 0 && x.places <= 5 ? x.places : 1
  });
  const onBoard = x => SJ.posts.some(p => p.title.toLowerCase() === String(x.title).toLowerCase());
  function preEdit(x) {
    const go = () => {
      PD = preJob(x);
      PDOPEN = true;
      PREOPEN = false;
      delete ERR.post;
      render();
      {
        const q = $('#sjpost');
        if (q) q.scrollIntoView({ block: 'start' });
      }
    };
    if (PDOPEN && !PD.id && (PD.title || PD.brief)) sure('Replace the posting you have started?', 'Replace', go);
    else go();
  }
  function preBox() {
    const L = PRE.filter(x => !PREKIND || preJob(x).kind === PREKIND),
      box = h('div', { class: 'sec cs', id: 'sjpre' }, h('h2', { textContent: 'Ready-made jobs' }));
    box.append(
      h(
        'div',
        { class: 'sj-seg' },
        ...[
          ['', 'All'],
          ['gunnery', 'Combat'],
          ['piloting', 'Recon or quiet']
        ].map(([k, t]) =>
          h('button', {
            type: 'button',
            class: PREKIND === k ? 'on' : '',
            'aria-pressed': String(PREKIND === k),
            textContent: t,
            on: {
              click: () => {
                PREKIND = k;
                redraw();
              }
            }
          })
        )
      ),
      h(
        'div',
        { class: 'sj-btns' },
        btn(
          'Pick one at random',
          () => {
            const all = L.filter(x => !onBoard(x)),
              A = all.length > 1 ? all.filter(x => x.title !== PRELAST) : all;
            if (!A.length) return;
            const x = A[Math.floor(Math.random() * A.length)];
            PRELAST = x.title;
            preEdit(x);
          },
          'sj-main',
          !L.some(x => !onBoard(x))
        ),
        btn('Close', () => {
          PREOPEN = false;
          redraw();
        })
      ),
      errEl('pre') || ''
    );
    L.forEach((x, i) => {
      const j = preJob(x),
        up = onBoard(x),
        k = 'pre' + j.title;
      box.append(
        h(
          'div',
          { class: 'sj-pre' },
          h('b', { textContent: j.title }),
          h('div', {
            class: 'sj-who',
            style: 'margin:0 0 4px',
            textContent:
              SK[j.kind] + ' \u00b7 ' + (j.places === 0 ? 'everyone' : j.places === 1 ? 'one player' : 'up to ' + j.places + ' players')
          }),
          h('div', { style: 'white-space:pre-wrap;overflow-wrap:anywhere', textContent: j.brief }),
          h('div', { class: 'hint', style: 'margin:4px 0 0', textContent: 'On offer: ' + j.pay }),
          notesEl(j.notes),
          errEl(k),
          up
            ? h('p', { class: 'hint', style: 'margin:8px 0 0', textContent: 'On the board now' })
            : h(
                'div',
                { class: 'sj-btns' },
                btn('Post it', () => act(k, Object.assign({ act: 'post' }, j, { id: undefined })), 'sj-main'),
                btn('Edit first', () => preEdit(x))
              )
        )
      );
    });
    if (!L.length) box.append(h('p', { class: 'hint', textContent: 'Nothing of this type in the list.' }));
    return box;
  }
  const gmPost = p =>
    postCard(p, c => {
      const nt = notesEl(p.notes);
      if (nt) c.append(nt);
      if (p.takers.length)
        c.append(
          h('p', {
            class: 'hint',
            style: 'margin:8px 0 0',
            textContent: 'Taken by ' + p.takers.map(t => t.name + (t.secret ? ' (secret)' : '')).join(', ')
          })
        );
      c.append(
        h(
          'div',
          { class: 'sj-btns' },
          btn('Change', () => {
            PD = { id: p.id, title: p.title, kind: p.kind, brief: p.brief, pay: p.pay, notes: p.notes || '', places: p.places };
            PDOPEN = true;
            render();
            {
              const q = $('#sjpost');
              if (q) q.scrollIntoView({ block: 'start' });
            }
          }),
          btn(
            'Take down',
            () =>
              sure('Take \u201c' + p.title + '\u201d off the board? Jobs already taken carry on.', 'Take down', () =>
                act('p' + p.id, { act: 'unpost', id: p.id }, () => {
                  if (PD.id === p.id) {
                    PD = BLANKP();
                    PDOPEN = false;
                  }
                })
              ),
            'danger'
          )
        )
      );
    });
  function gmView() {
    const w = h(
      'div',
      {},
      head('LOCAL POSTINGS', 'DOWNTIME WEEK ' + SJ.week + '  \u00b7  ' + SJ.jobs.length + ' ON FILE  \u00b7  GM VIEW')
    );
    const lim = h(
      'select',
      { 'aria-label': 'Jobs per player each week', on: { change: e => act('set', { act: 'settings', limit: +e.target.value }) } },
      ...[1, 2, 3, 4, 5].map(n => h('option', { value: String(n), textContent: n + (n === 1 ? ' job' : ' jobs') + ' per player' }))
    );
    lim.value = String(SJ.limit);
    const hp = h(
      'select',
      { 'aria-label': 'Bonus from each player who joins', on: { change: e => act('set', { act: 'settings', help: e.target.value }) } },
      h('option', { value: 'full', textContent: 'Joining adds full bonus' }),
      h('option', { value: 'half', textContent: 'Joining adds half, rounded up' })
    );
    hp.value = SJ.help;
    w.append(
      h(
        'div',
        { class: 'sec cs' },
        h('h2', { textContent: 'Downtime week ' + SJ.week }),
        h(
          'div',
          { class: 'sj-set' },
          h(
            'label',
            { class: 'ck' },
            h('input', {
              type: 'checkbox',
              checked: SJ.open,
              on: { change: e => act('set', { act: 'settings', open: e.target.checked }) }
            }),
            h('span', { textContent: 'Taking jobs' })
          ),
          h(
            'label',
            { class: 'ck' },
            h('input', {
              type: 'checkbox',
              checked: SJ.show !== false,
              on: { change: e => act('set', { act: 'settings', show: e.target.checked }) }
            }),
            h('span', { textContent: 'Players can see Local Postings' })
          ),
          lim,
          hp,
          btn('Start week ' + (SJ.week + 1), () => {
            const from = SJ.week;
            sure('Start downtime week ' + (from + 1) + '? Every player can file again.', 'Start week', () =>
              act('set', { act: 'week', from })
            );
          })
        ),
        errEl('set')
      )
    );
    const J = SJ.jobs,
      add = (t, l) => {
        if (l.length) w.append(h('div', { class: 'sj-h', textContent: t + ' (' + l.length + ')' }), ...l.map(gmCard));
      };
    const wait = J.filter(j => j.status === 'submitted' || j.status === 'rolled').length;
    if (!VIEW) VIEW = wait ? 'submit' : 'posted';
    w.append(subTabs('Posted (' + SJ.posts.length + ')', 'Submitted' + (wait ? ' (' + wait + ')' : '')));
    if (VIEW === 'posted') {
      w.append(
        PDOPEN
          ? postForm()
          : h(
              'div',
              { style: 'margin-bottom:12px' },
              btn(
                '+ Post a job',
                () => {
                  PDOPEN = true;
                  render();
                  const i = $('#sjpost input');
                  if (i) i.focus();
                },
                'sj-main'
              ),
              ' ',
              PREOPEN ? null : btn('Ready-made jobs', openPre),
              PREOPEN ? null : errEl('pre')
            )
      );
      if (PREOPEN && PRE) w.append(preBox());
      if (SJ.posts.length) w.append(...SJ.posts.slice().reverse().map(gmPost));
      else if (!PDOPEN) w.append(h('p', { class: 'hint', textContent: 'Nothing posted. Offers you post here can be taken by players.' }));
      return w;
    }
    add(
      'Waiting for your call',
      J.filter(j => j.status === 'submitted')
    );
    add(
      'Rolled, not published',
      J.filter(j => j.status === 'rolled')
    );
    add(
      'Held for later',
      J.filter(j => j.status === 'held')
    );
    add(
      'Back with the player',
      J.filter(j => j.status === 'returned')
    );
    const done = J.filter(j => j.status === 'published' || j.status === 'declined').reverse();
    if (done.length) {
      w.append(h('div', { class: 'sj-h', textContent: 'Closed (' + done.length + ')' }), ...done.slice(0, SHOWN).map(gmCard));
      if (done.length > SHOWN)
        w.append(
          btn('Show older jobs', () => {
            SHOWN += 20;
            redraw();
          })
        );
    }
    if (!J.length) w.append(h('p', { class: 'empty', textContent: 'No jobs submitted yet.' }));
    return w;
  }

  // ---------- hook into the page ----------
  // A redraw replaces every field, so put the cursor back where the person was typing.
  function focusSpot() {
    const a = document.activeElement,
      c = a && a.closest && a.closest('#app .sec');
    if (!c || !/^(INPUT|TEXTAREA)$/.test(a.tagName)) return null;
    const sel = c.id ? '#' + c.id : c.dataset.sj ? '[data-sj="' + c.dataset.sj + '"]' : '';
    if (!sel) return null;
    const ph = a.placeholder,
      i = [...c.querySelectorAll(a.tagName)].filter(x => x.placeholder === ph).indexOf(a),
      s = a.selectionStart,
      e = a.selectionEnd;
    return () => {
      const n = [...document.querySelectorAll('#app ' + sel + ' ' + a.tagName)].filter(x => x.placeholder === ph)[i];
      if (!n) return;
      n.focus({ preventScroll: true });
      try {
        if (s != null) n.setSelectionRange(s, e);
      } catch (x) {}
    };
  }
  const render0 = render;
  render = function () {
    const hide = !!(ME && SJ && isPlayer() && SJ.show === false);
    if (hide && S.tab === 'sidejobs') S.tab = 'missions';
    const on = S.tab === 'sidejobs',
      spot = on ? focusSpot() : null;
    if (on) S.tab = 'missions'; // the page has no view of its own for this tab: let it draw one, then replace it
    try {
      render0();
    } finally {
      if (on) S.tab = 'sidejobs';
    }
    const tabs = $('#tabs'),
      n = ME && SJ ? badge() : 0;
    if (on) tabs.querySelectorAll('.tab.on').forEach(b => b.classList.remove('on'));
    const b = h('button', {
      class: 'tab' + (on ? ' on' : ''),
      textContent: 'Local Postings',
      on: {
        click: () => {
          S.tab = 'sidejobs';
          save();
          render();
        }
      }
    });
    if (n) b.append(h('span', { class: 'sj-badge', textContent: String(n), 'aria-label': n + ' waiting' }));
    const ops = [...tabs.children].find(x => x.textContent === 'Operations');
    if (!hide) {
      if (ops) ops.after(b);
      else tabs.append(b);
    }
    if (!on) {
      FRESH = {};
      return;
    }
    const app = $('#app');
    app.textContent = '';
    const ss = $('#secstrip');
    if (ss) ss.textContent = SJ ? 'Local Postings \u00b7 Downtime week ' + SJ.week : 'Local Postings';
    if (ME && SJ) app.append(isPlayer() ? playerView() : gmView());
    if (spot) spot();
  };
  // The page starts signing in before this file has run, so on a reload its first load can miss the
  // adopt() below. The server also sends side jobs as soon as the live link opens, which covers that.
  const uiTab = () => {
    try {
      return (JSON.parse(localStorage.getItem('mercUI') || 'null') || {}).tab;
    } catch (e) {
      return '';
    }
  };
  let want = uiTab() === 'sidejobs';
  const adopt0 = adopt;
  adopt = function (d) {
    const back = !ADOPTED && uiTab() === 'sidejobs';
    want = false;
    ME = d.you;
    if (!ADOPTED) {
      ERR = {};
      SJ = null;
      DRKEY = '';
      VIEW = '';
      PRE = null;
      PREOPEN = false;
      JOIN = { id: null, note: '' };
    }
    take(d.sidejobs); // ready before the page redraws
    adopt0(d);
    if (back) {
      S.tab = 'sidejobs';
      render();
    }
  };
  const listen = () => {
    if (es)
      es.addEventListener('sidejobs', e => {
        take(JSON.parse(e.data));
        if (want) {
          want = false;
          S.tab = 'sidejobs';
        }
        if (ME) {
          if (S.tab === 'tools' || S.tab === 'atlas') render0Tabs();
          else remoteRender();
        }
      });
  };
  // On Field Tools a full redraw would disturb the tool in use, so only the tab's counter changes.
  function render0Tabs() {
    const tabs = $('#tabs'),
      old = [...tabs.children].find(x => x.textContent.startsWith('Local Postings')),
      hide = !!(ME && SJ && isPlayer() && SJ.show === false);
    if (hide) {
      if (old) old.remove();
      return;
    }
    const b =
      old ||
      h('button', {
        class: 'tab',
        on: {
          click: () => {
            S.tab = 'sidejobs';
            save();
            render();
          }
        }
      });
    b.textContent = 'Local Postings';
    const n = badge();
    if (n) b.append(h('span', { class: 'sj-badge', textContent: String(n) }));
    if (!old) {
      const ops = [...tabs.children].find(x => x.textContent === 'Operations');
      if (ops) ops.after(b);
      else tabs.append(b);
    }
  }
  const connect0 = connect;
  connect = function () {
    connect0();
    listen();
  };
  if (es) listen();
})();
