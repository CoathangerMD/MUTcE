// Compact Field Tools for the MUTcE LAN table, from the "streamlined tools" build. server.js adds this file to
// the end of index.html when it serves the page. Use the "Compact tools: on/off" button in Field Tools to switch.
// Does nothing if the page already has the compact tools built in.
if (typeof ftRow === 'undefined')
  (() => {
    const css = document.createElement('style');
    css.textContent = `
.ft-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 10px}.ft-row .subtabs{margin:0;flex:1 1 auto;gap:6px}.ft-row .subtab{font-size:17px;padding:3px 10px;border-width:1px;gap:6px}.ft-row .subtab .sc{font-size:10px;letter-spacing:.1em}
.ft-badge{font:700 11px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;padding:5px 9px}
.ft-det{margin:10px 0 0;color:var(--ink)}.ft-det>summary{cursor:pointer;font:700 11px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--acc);padding:6px 0}.ft-det[open]>summary{margin-bottom:6px}
.ft-phys{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:4px 12px;margin:0 0 8px}.ft-phys .sec{border:0;padding:6px 0;margin:0}
.ft-rl:not(.all) .log li:nth-child(n+4){display:none}.ft-lm{background:none;border:0;color:var(--dim);font:700 11px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.1em;padding:6px 0 0}
.ft-next{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:2px 0 8px}.ft-next button{border-color:var(--acc);color:var(--acc);font:700 12px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em}.ft-next .dh{margin:0}
.ft-ctg{margin:2px 0 8px}
.ft-compact .dgrid{display:grid;grid-template-columns:1fr;gap:5px;margin-top:0}.ft-compact .dgrid>div{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.ft-compact .dgrid .dh{margin:0;width:82px;flex:none;font-size:10px;letter-spacing:.08em}.ft-compact .dgrid .hint{display:none}
.ft-compact .seg{gap:3px;max-width:none}.ft-compact .seg button{padding:3px 8px;font:700 12px ui-monospace,Menlo,Consolas,monospace;border-width:1px}.ft-compact .seg button.on{border-width:1px}
.ft-compact .seg button.ft-bub{width:28px;height:28px;border-radius:50%;padding:0;display:grid;place-items:center}
.ft-compact .tmrow{gap:8px}.ft-compact .tmrow select{padding:3px 6px;font-size:13px}.ft-compact .ck{padding:0;font-size:13px}.ft-compact .ck input{width:16px;height:16px}
.ft-compact .dh[style*="margin-top"]{margin:6px 0 2px!important}
.ft-compact .hpanel{padding:6px 10px 4px}.ft-compact .lhead{margin-bottom:4px}.ft-compact .sd{width:14px;height:24px}.ft-compact .sd.dot{width:5px}.ft-compact .lof{font-size:11px}.ft-compact .hc{height:10px}.ft-compact .hcells{padding:2px 0;margin:-2px 0}.ft-compact .hticks{display:none}.ft-compact .hbands{height:14px;margin-top:1px}.ft-compact .hbands span{font-size:9px;line-height:11px;padding-top:1px;border-top-width:2px}.ft-compact .hmod{font-size:10px}
.ft-compact .hint{display:none}.ft-compact .heatctl{gap:6px}.ft-compact .heatctl input{width:54px;padding:3px 4px}.ft-compact .heatctl button{padding:3px 10px}
.ft-compact .dgrid .ft-inter{margin-left:auto;display:flex;align-items:center;gap:6px;order:2}.ft-compact .dgrid .ft-inter .dh{width:auto;font-size:9px;line-height:1.1;text-align:right}.ft-compact .ft-part{order:3;flex-basis:100%;margin-left:90px}
.ft-det .dgrid .hint{display:none}
.ft-compact .dgrid{grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px 18px}.ft-compact .dgrid>div{display:block}.ft-compact .dgrid .dh{width:auto;margin:0 0 3px;font-size:10px;letter-spacing:.1em}
.ft-compact .dgrid .ft-inter{display:block;margin:8px 0 0;order:0}.ft-compact .dgrid .ft-inter .dh{text-align:left;font-size:10px;line-height:1.2}.ft-compact .dgrid .ft-inter .seg{margin-top:0}
.ft-compact .ft-part{display:flex;order:0;flex-basis:auto;margin:3px 0 0}
@media (min-width:760px){.ft-compact .dgrid>div.ft-ter{grid-column:1;grid-row:2}}
.ft-c2 .dcard{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;padding:8px 10px}
.ft-c2 .dcard>.dh{grid-column:1;grid-row:1;font-size:13px}.ft-c2 .dcard>.dtn{grid-column:2;grid-row:1/3;font-size:34px;text-align:right}.ft-c2 .dcard>.dh+.dtn+.hint{grid-column:1;grid-row:2;margin:0}
.ft-c2 .dcard>*:nth-child(n+4){grid-column:1/-1}
.ft-c2 .rollbtn{font-size:14px;padding:7px 16px}.ft-c2 .dcard .smallroll{width:auto;min-height:0;padding:3px 10px}
.ft-c2 .dcard input[type=range]{width:100%;margin:2px 0}.ft-c2 .dcard input[type=range]+.hint{display:none}
.ft-c2 .dcard>.hint{font-size:11px;line-height:1.25;margin:0}
.ft-c2 .dcards{gap:8px;margin:6px 0}.ft-c2 .die{width:44px;height:44px;padding:6px;border-radius:9px}.ft-c2 .dwrap{gap:10px}.ft-c2 .dres{font-size:34px;min-width:40px}.ft-c2 .dwrap button{padding:4px 10px;font-size:13px}.ft-c2 .dwrap div[style*="margin-top:10px"]{margin-top:4px!important}
.ft-c2 .fcrow{margin:0 0 4px}
.ft-c2 .dcard input[type=range]~*{display:none!important}.ft-c2 .dcard>div>.hint,.ft-c2 .dcard>div>span{font-size:12px}.ft-c2 .dcard>div:nth-child(5),.ft-c2 .dcard>div:nth-child(6){margin:0}.ft-c2 .dcard input[type=range]{height:14px}
.ft-gp{display:none;margin:6px 0 0}.ft-c2 .ft-gp{display:flex}.ft-c2.ft-show-g .dcards>.dcard:nth-child(2),.ft-c2.ft-show-p .dcards>.dcard:nth-child(1){display:none}.ft-c2 .dcards{margin-top:6px}
.ft-gp{display:flex!important;margin:6px 0 0}.ft-show-g .dcards>.dcard:nth-child(2),.ft-show-p .dcards>.dcard:nth-child(1){display:none!important}`;
    document.head.append(css);

    /* ---- streamlined chrome around the original tools (keeps their visuals) ---- */
    const FT = { card: 'g', classic: false, mods: false, phys: false, all: false, compact: true };
    const FT_NEXT = {
      dice: [
        ['hit', 'Hit location →'],
        ['rain', 'Cluster rolls →']
      ],
      hit: [['rain', 'Cluster rolls →']],
      rain: [['hit', 'Hit location →']],
      psr: [['hit', 'Fall location →']]
    };

    function ftCompact(d, on) {
      d.classList.toggle('ft-compact', on);
      {
        const gs = [...d.querySelectorAll('.dgrid > div, .dgrid > div.ft-inter')],
          ter = gs.find(g => {
            const x = g.querySelector(':scope > .dh');
            return x && /^Terrain$/i.test(x.textContent);
          }),
          int =
            d.querySelector('.ft-inter') ||
            gs.find(g => {
              const x = g.querySelector(':scope > .dh');
              return x && /^Intervening/i.test(x.textContent);
            }),
          grid = d.querySelector('.dgrid');
        if (ter && int) {
          if (on) {
            int.classList.add('ft-inter');
            ter.classList.add('ft-ter');
            ter.append(int);
            const pc = ter.querySelector(':scope > label.ck');
            if (pc) pc.classList.add('ft-part');
          } else {
            int.classList.remove('ft-inter');
            ter.classList.remove('ft-ter');
            grid.append(int);
            const pc = ter.querySelector(':scope > label.ck');
            if (pc) pc.classList.remove('ft-part');
          }
        }
      }
      [...d.querySelectorAll('.dgrid > div'), ...d.querySelectorAll('.ft-inter')].forEach(g => {
        const dh = g.querySelector(':scope > .dh'),
          name = dh ? dh.textContent : '';
        g.querySelectorAll(':scope > .seg button').forEach(b => {
          if (!b.dataset.full) b.dataset.full = b.textContent;
          const full = b.dataset.full,
            m = full.match(/\(([+−-]?\d+)\)\s*$/);
          if (on && m) {
            const val = m[1].replace('-', '−');
            if (/Intervening/i.test(name)) {
              b.textContent = val.replace('+', '');
              b.title = full;
              b.classList.add('ft-bub');
            } else {
              b.textContent = full[0].toUpperCase() + ' ' + (val.startsWith('+') || val.startsWith('−') ? val : '+' + val);
              b.title = full;
            }
          } else {
            b.textContent = full;
            b.removeAttribute('title');
            b.classList.remove('ft-bub');
          }
        });
      });
    }
    function ftTune(box, key) {
      const grid = box.querySelector('.dgrid'),
        s1 = box.querySelector(':scope > .sec');
      const keep = (d, k) => {
        d.open = FT[k];
        d.addEventListener('toggle', () => {
          FT[k] = d.open;
        });
      };
      if (key === 'dice' && grid && s1) {
        grid.querySelectorAll('p.hint').forEach(p => {
          const sel = p.parentElement.querySelector('select');
          if (sel) sel.title = p.textContent;
          p.remove();
        });
        const kids = [...s1.children],
          mv = kids.slice(kids.indexOf(grid));
        const d = h('details', { class: 'ft-det' }, h('summary', { textContent: 'Modifiers · range, move, terrain, heat' }), ...mv);
        keep(d, 'mods');
        s1.append(d);
        const ctg = h('button', {
          type: 'button',
          class: 'ft-badge ft-ctg',
          textContent: 'Compact: ' + (FT.compact ? 'on' : 'off'),
          on: {
            click: () => {
              FT.compact = !FT.compact;
              ctg.textContent = 'Compact: ' + (FT.compact ? 'on' : 'off');
              ftCompact(d, FT.compact);
              box.classList.toggle('ft-c2', FT.compact);
            }
          }
        });
        d.querySelector('summary').after(ctg);
        ftCompact(d, FT.compact);
        box.classList.toggle('ft-c2', FT.compact);
        const secs = [...box.querySelectorAll(':scope > .sec')].filter(s => s !== s1 && !s.classList.contains('rl')).slice(1);
        if (secs.length) {
          const p = h('details', { class: 'ft-det ft-phys' }, h('summary', { textContent: 'Physical attacks · DFA, charge' }));
          keep(p, 'phys');
          secs[0].before(p);
          secs.forEach(s => p.append(s));
        }
      }
      const dc = key === 'dice' ? box.querySelector('.dcards') : null;
      if (dc) {
        const setGP = v => {
          FT.card = v;
          [...dc.children].forEach((c, i) => {
            c.hidden = (i === 0) !== (v === 'g');
          });
          box.classList.toggle('ft-show-g', v === 'g');
          box.classList.toggle('ft-show-p', v === 'p');
          bg.classList.toggle('on', v === 'g');
          bp.classList.toggle('on', v === 'p');
          bg.setAttribute('aria-pressed', String(v === 'g'));
          bp.setAttribute('aria-pressed', String(v === 'p'));
        };
        const bg = h('button', { type: 'button', textContent: 'Gunnery', on: { click: () => setGP('g') } }),
          bp = h('button', { type: 'button', textContent: 'Piloting', on: { click: () => setGP('p') } });
        const gpw = h('div', { class: 'seg ft-gp', role: 'group', 'aria-label': 'Roll type' }, bg, bp);
        dc.before(gpw);
        setGP(FT.card || 'g');
      }
      const rl = box.querySelector(':scope > .sec.rl');
      if (rl) {
        rl.classList.add('ft-rl');
        rl.classList.toggle('all', FT.all);
        rl.append(
          h('button', {
            type: 'button',
            class: 'ft-lm',
            textContent: FT.all ? 'SHOW LAST 3' : 'SHOW ALL',
            on: {
              click: () => {
                FT.all = !FT.all;
                rl.classList.toggle('all', FT.all);
                rl.querySelector('.ft-lm').textContent = FT.all ? 'SHOW LAST 3' : 'SHOW ALL';
              }
            }
          })
        );
      }
      const nx = FT_NEXT[key] || [];
      if (nx.length)
        box.append(
          h(
            'div',
            { class: 'ft-next' },
            h('span', { class: 'dh', textContent: 'Next' }),
            ...nx.map(([k, l]) =>
              h('button', {
                type: 'button',
                textContent: l,
                on: {
                  click: () => {
                    S.tool = k;
                    save();
                    render();
                    window.scrollTo({ top: 0 });
                  }
                }
              })
            )
          )
        );
      return box;
    }
    function ftRow(sub) {
      const ed = edKey() === 'core' ? '2026 CORE' : 'TOTAL WARFARE';
      const b = isPlayer()
        ? h('span', { class: 'rbadge', textContent: 'RULES · ' + ed })
        : h('button', {
            type: 'button',
            class: 'csbtn ft-badge',
            title: 'GM: switch rules edition',
            textContent: 'RULES · ' + ed + ' ⇄',
            on: {
              click: () => {
                co().rules = edKey() === 'core' ? 'tw' : 'core';
                save();
                render();
              }
            }
          });
      return h(
        'div',
        { class: 'ft-row' },
        sub,
        b,
        h('button', {
          type: 'button',
          class: 'csbtn ft-badge',
          textContent: 'Compact tools: on',
          title: 'Switch to the full extended tools',
          on: {
            click: () => {
              FT.classic = true;
              render();
            }
          }
        })
      );
    }

    // The page draws its normal tools first (rules bar, tool buttons, tool); this rearranges them.
    const draw = render;
    render = function () {
      draw();
      if (S.tab !== 'tools') return;
      const app = $('#app'),
        [rules, sub, box] = app.children;
      if (!box || !rules.classList.contains('rulesbar')) return;
      if (FT.classic) {
        rules.before(
          h(
            'div',
            { style: 'margin-bottom:8px' },
            h('button', {
              type: 'button',
              class: 'csbtn',
              textContent: 'Compact tools: off',
              title: 'Switch to the compact tools',
              on: {
                click: () => {
                  FT.classic = false;
                  render();
                }
              }
            })
          )
        );
        return;
      }
      rules.remove();
      box.before(ftRow(sub));
      ftTune(box, S.tool);
    };
  })();
