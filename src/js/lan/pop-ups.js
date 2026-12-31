/* ===== pop-ups from the GM ===== */
// The GM writes a text and picks one player, several or everybody. It opens on their screens right away and stays until it is tapped; a player who is
// away gets it when they are back. POPS on the GM's page: what was sent and who has read it. On a player's page: what is still waiting to be read.
let POPS = null,
  POPT = '',
  POPTO = null,
  POPMSG = '',
  POPW = null; // POPS null: this table's server does not know pop-ups. POPTO null: everybody, otherwise the chosen names. POPW: the window that is open
let popHold = () => false; // something else on the screen comes first
// Tapped away on this device, by whom: not shown again, even if the table has not heard of it yet (no link, and then the page is loaded again).
let POPREAD = [];
try {
  const a = JSON.parse(lsGet('mutcePops') || '[]');
  if (Array.isArray(a)) POPREAD = a.filter(x => typeof x === 'string');
} catch (e) {}
const popKey = id => ME.name + '|' + id;
function popIn(d) {
  if (!Array.isArray(d)) return;
  const had = POPS !== null;
  if (isPlayer()) {
    POPS = d.filter(p => {
      if (!POPREAD.includes(popKey(p.id))) return true;
      popRead(p.id);
      return false;
    });
    popNext();
  } else {
    POPS = d;
    if (!had) tablebar();
    if (!$('#popm').hidden) popList();
  }
}
function popReset() {
  popClose();
  POPS = null;
  POPT = '';
  POPTO = null;
  POPMSG = '';
  $('#popm').hidden = true;
}
// ---- on a player's screen ----
const popRead = id => api('/api/pop/seen', { json: { id } }).catch(() => {}); // without a link the next list from the table asks again
const popFree = () => !!ME && isPlayer() && !document.hidden && $('#joinm').hidden && !$('#app').inert && !popHold();
function popClose() {
  if (!POPW) return;
  clearInterval(POPW.tick);
  POPW.box.remove();
  POPW = null;
}
function popNext() {
  if (!ME || !isPlayer() || !POPS) {
    popClose();
    return;
  }
  if (POPW) {
    if (POPS.some(p => p.id === POPW.id)) return;
    popClose();
  } // read on another device, or taken back
  if (POPS[0] && popFree()) popShow(POPS[0]);
}
function popShow(p) {
  const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches),
    all = [...p.text];
  let i = calm ? all.length : 0;
  const says = h('p', { class: 'pop-t', 'aria-hidden': 'true', contenteditable: 'false' }),
    x = h('button', { type: 'button', class: 'pop-x', 'aria-label': 'Close', textContent: '\u00d7' }),
    box = h('div', { id: 'popw', class: all.length > 160 ? 'long' : '', role: 'alert', 'aria-label': p.text }, says, x);
  const show = () => {
      says.textContent = all.slice(0, i).join('');
    },
    done = () => {
      clearInterval(POPW && POPW.tick);
      i = all.length;
      show();
    };
  const shut = () => {
    POPREAD = POPREAD.concat(popKey(p.id)).slice(-60);
    lsSet('mutcePops', JSON.stringify(POPREAD));
    popRead(p.id);
    if (POPS) POPS = POPS.filter(q => q.id !== p.id);
    popClose();
    setTimeout(popNext, 450);
  };
  x.addEventListener('click', e => {
    e.stopPropagation();
    shut();
  });
  box.addEventListener('click', () => {
    if (i < all.length) done();
    else shut();
  }); // the first tap shows a long text at once
  POPW = { id: p.id, box, tick: 0 };
  says.textContent = p.text;
  document.body.append(box);
  says.style.minHeight = says.offsetHeight + 'px';
  show();
  if (!calm) {
    const n = Math.max(1, Math.ceil(all.length / 80));
    POPW.tick = setInterval(() => {
      i += n;
      if (i >= all.length) done();
      else show();
    }, 32);
  }
  popPing();
}
function popPing() {
  try {
    if (navigator.vibrate && (typeof crtWanted !== 'function' || crtWanted())) navigator.vibrate([70, 60, 70]);
  } catch (e) {}
} // a short buzz where the phone can; no sound
// ---- the GM's window ----
const popNames = () => (SEATS.players || []).map(p => p.name),
  popTo = () => (POPTO ? popNames().filter(n => POPTO.has(n)) : popNames());
function popModal() {
  const m = $('#popm'),
    b = $('#popb');
  m.hidden = false;
  b.textContent = '';
  POPMSG = '';
  const ta = h('textarea', {
    rows: 4,
    maxLength: 1000,
    placeholder: 'What should it say?',
    'aria-label': 'Text of the pop-up',
    on: {
      input: e => {
        POPT = e.target.value;
        POPMSG = '';
        popBar();
      },
      keydown: e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          popSend();
        }
      }
    }
  });
  ta.value = POPT;
  b.append(
    h('div', { class: 'mh-over', textContent: 'COMSTAR · ROM THREAT ASSESSMENT DIVISION' }),
    h('h2', { id: 'poph', textContent: 'Pop-up message' }),
    h('p', {
      textContent:
        'It opens on the chosen screens right away and stays until it is tapped. A player who is away gets it when they are back.'
    }),
    ta,
    h('div', { id: 'popto', role: 'group', 'aria-label': 'Who sees it' }),
    h(
      'div',
      { class: 'poprow' },
      h('button', { type: 'button', id: 'popgo', on: { click: popSend } }),
      h('button', {
        type: 'button',
        id: 'popshut',
        textContent: 'Close',
        on: {
          click: () => {
            m.hidden = true;
          }
        }
      }),
      h('span', { id: 'popsay', role: 'status' })
    ),
    h('div', { id: 'poplist' })
  );
  popBar();
  popList();
  ta.focus();
}
function popBar() {
  // who sees it, and what the button does
  const c = $('#popto'),
    go = $('#popgo');
  if (!c || !go) return;
  const names = popNames(),
    to = popTo(),
    foc = document.activeElement && c.contains(document.activeElement) ? document.activeElement.dataset.n : null;
  c.textContent = '';
  const chip = (label, on, n, fn) => {
    const x = h('button', {
      type: 'button',
      class: 'popc' + (on ? ' on' : ''),
      'aria-pressed': String(on),
      textContent: label,
      on: { click: fn }
    });
    x.dataset.n = n;
    c.append(x);
    if (n === foc) x.focus();
  };
  chip('Everybody', !POPTO, '*', () => {
    POPTO = null;
    popBar();
  });
  (SEATS.players || []).forEach(p =>
    chip((p.online ? '● ' : '○ ') + p.name, !!POPTO && POPTO.has(p.name), p.name, () => {
      if (!POPTO) POPTO = new Set([p.name]);
      else if (POPTO.has(p.name)) POPTO.delete(p.name);
      else POPTO.add(p.name);
      popBar();
    })
  );
  go.textContent = !names.length
    ? 'Nobody has joined yet'
    : POPTO && !to.length
      ? 'Choose who sees it'
      : 'Send to ' + (!POPTO ? 'everybody' : to.length === 1 ? to[0] : to.length + ' players');
  go.disabled = !to.length || !POPT.trim();
  $('#popsay').textContent = POPMSG;
}
async function popSend() {
  const go = $('#popgo'),
    text = POPT.trim();
  if (!text || go.disabled) return;
  go.disabled = true;
  try {
    const r = await api('/api/pop', { json: { text, to: POPTO ? popTo() : '*' } });
    POPT = '';
    POPMSG = 'Sent to ' + (r.to || []).join(', ') + '.';
    const ta = $('#popb textarea');
    if (ta) ta.value = '';
  } catch (e) {
    POPMSG = e.message || 'Not sent. Try again.';
  }
  popBar();
}
function popList() {
  const c = $('#poplist');
  if (!c) return;
  c.textContent = '';
  const L = (POPS || []).slice().reverse().slice(0, 15);
  if (!L.length) return;
  c.append(h('h3', { textContent: 'Sent' }));
  L.forEach(p => {
    const d = new Date(p.t),
      day = d.toDateString() === new Date().toDateString() ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' ',
      wait = p.to.some(x => !x.seen);
    c.append(
      h(
        'div',
        { class: 'popi' },
        h('div', { class: 'popi-t', contenteditable: 'false', textContent: p.text }),
        h(
          'div',
          { class: 'popi-s' },
          h('span', { textContent: day + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }),
          ...p.to.map(x =>
            h('span', {
              class: x.seen ? 'ok' : '',
              textContent: (x.seen ? '✓ ' : '… ') + x.name,
              title: x.seen ? 'Has read it' : 'Has not read it yet'
            })
          )
        ),
        h(
          'div',
          { class: 'popi-b' },
          h('button', {
            type: 'button',
            textContent: 'Use again',
            on: {
              click: () => {
                POPT = p.text;
                const ta = $('#popb textarea');
                if (ta) {
                  ta.value = POPT;
                  ta.focus();
                }
                popBar();
              }
            }
          }),
          h('button', {
            type: 'button',
            textContent: wait ? 'Take back' : 'Remove',
            title: wait ? 'It goes from the screens of those who have not read it' : '',
            on: {
              click: () =>
                api('/api/pop/delete', { json: { id: p.id } }).catch(e => {
                  POPMSG = e.message;
                  popBar();
                })
            }
          })
        )
      )
    );
  });
}
$('#popm').addEventListener('click', e => {
  if (e.target === $('#popm')) $('#popm').hidden = true;
});
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#popm').hidden) $('#popm').hidden = true;
});
document.addEventListener('visibilitychange', () => popNext());
new MutationObserver(() => setTimeout(popNext, 350)).observe($('#joinm'), { attributes: true, attributeFilter: ['hidden'] });
setInterval(() => {
  if (POPS && POPS.length && !POPW && isPlayer()) popNext();
}, 2000);
/* ===== end of pop-ups from the GM ===== */
boot();
