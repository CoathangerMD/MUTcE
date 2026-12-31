// ---- table chat: one shared Table channel, plus a private thread between each player and the GM ----
function chList() {
  if (isPlayer())
    return [
      { id: 'table', label: 'Table' },
      { id: 'gm', label: 'GM (private)' }
    ];
  const seen = new Set(),
    out = [{ id: 'table', label: 'Table' }];
  (SEATS.players || []).forEach(p => {
    const id = 'w:p_' + p.name.toLowerCase();
    seen.add(id);
    out.push({ id, label: p.name });
  });
  CHAT.forEach(m => {
    if (m.ch !== 'table' && !seen.has(m.ch)) {
      seen.add(m.ch);
      out.push({ id: m.ch, label: m.ch.slice(4) });
    }
  });
  return out;
}
const chMsgs = ch => CHAT.filter(m => (ch === 'gm' ? m.ch === 'w:p_' + ((ME && ME.name) || '').toLowerCase() : m.ch === ch));
const chUnread = ch => chMsgs(ch).filter(m => m.t > (CHATSEEN[ch] || 0) && !(ME && m.name === ME.name)).length;
function chMark(ch) {
  const l = chMsgs(ch);
  if (l.length && (CHATSEEN[ch] || 0) < l[l.length - 1].t) {
    CHATSEEN[ch] = l[l.length - 1].t;
    lsSet('mercChatSeen_' + (ME ? ME.name : ''), JSON.stringify(CHATSEEN));
  }
}
function onChat(m) {
  if (CHAT.some(x => x.id === m.id)) return;
  CHAT.push(m);
  CHAT = CHAT.slice(-2500);
  const mine = ME && m.name === ME.name,
    ch = isPlayer() && m.ch !== 'table' ? 'gm' : m.ch,
    viewing = feedOpen && feedTab === 'chat' && CHATCH === ch;
  feedRender(!mine && !viewing);
}
async function chSend() {
  const t = CHATDRAFT.trim();
  if (!t) return;
  CHATDRAFT = '';
  CHATERR = '';
  {
    const c = $('#chatin');
    if (c) c.value = '';
  }
  try {
    await api('/api/chat', { json: { ch: CHATCH, text: t } });
  } catch (e) {
    const c = $('#chatin');
    CHATDRAFT = t + (c && c.value ? ' ' + c.value : '');
    if (c) c.value = CHATDRAFT;
    CHATERR = e.message || 'Message not sent';
  }
  feedRender();
}
function feedRender(flash) {
  const fb = $('#feedbar');
  if (!fb) return;
  if (!ME) {
    fb.hidden = true;
    return;
  }
  const ci = $('#chatin'),
    hadFocus = !!ci && document.activeElement === ci;
  if (ci) CHATDRAFT = ci.value;
  const ol = $('#feedlist'),
    keep = ol && feedTab === 'chat' ? { top: ol.scrollTop, end: ol.scrollHeight - ol.scrollTop - ol.clientHeight < 24 } : null;
  const row = hadFocus && feedOpen && feedTab === 'chat' ? $('#chatrow') : null,
    put = x => {
      if (row) row.before(x);
      else fb.append(x);
    }; // while you type a line, the box itself stays where it is
  fb.hidden = false;
  if (row)
    [...fb.childNodes].forEach(x => {
      if (x !== row) x.remove();
    });
  else fb.textContent = '';
  const gmOK = canGm();
  if (!gmOK) {
    if (feedTab === 'gm') feedTab = 'pub';
    FEEDPRIV = false;
  }
  const chs = chList();
  if (!chs.some(c => c.id === CHATCH)) CHATCH = 'table';
  if (feedOpen && feedTab === 'chat') chMark(CHATCH);
  const unread = chs.reduce((n, c) => n + chUnread(c.id), 0);
  fb.className = feedTab === 'gm' ? 'gm' : '';
  const list = feedTab === 'gm' ? GMROLLS : ROLLS,
    last = list[list.length - 1],
    cl = chMsgs(CHATCH),
    clast = cl[cl.length - 1];
  const tog = () => {
    feedOpen = !feedOpen;
    feedRender();
  };
  const lock = h(
    'label',
    {
      class: 'lk',
      title: 'Private: send every roll to the GM log',
      on: { click: e => e.stopPropagation(), keydown: e => e.stopPropagation() }
    },
    h('input', {
      type: 'checkbox',
      checked: FEEDPRIV,
      'aria-label': 'Private rolls',
      on: {
        change: e => {
          FEEDPRIV = e.target.checked;
          feedRender();
        }
      }
    }),
    h('span', { textContent: '🔒' })
  );
  const badge =
    unread && !(feedOpen && feedTab === 'chat')
      ? h('button', {
          type: 'button',
          class: 'cbadge',
          title: 'Unread chat messages',
          textContent: 'CHAT ' + unread,
          on: {
            click: e => {
              e.stopPropagation();
              feedTab = 'chat';
              feedOpen = true;
              feedRender();
            }
          }
        })
      : null;
  const head = h(
    'div',
    {
      class: 'fh',
      role: 'button',
      tabindex: 0,
      'aria-expanded': String(feedOpen),
      on: {
        click: tog,
        keydown: e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            tog();
          }
        }
      }
    },
    h('b', { textContent: feedTab === 'gm' ? 'GM LOG' : feedTab === 'chat' ? 'CHAT' : 'ROLLS' }),
    h('span', {
      class: 'ft',
      textContent:
        feedTab === 'chat'
          ? clast
            ? clast.name + ' · ' + clast.text
            : 'No messages yet'
          : last
            ? last.name + ' · ' + last.text
            : feedTab === 'gm'
              ? 'No private rolls yet'
              : 'No rolls yet'
    }),
    ...(badge ? [badge] : []),
    ...(gmOK && feedTab !== 'chat' ? [lock] : []),
    h('span', { textContent: feedOpen ? '▼' : '▲' })
  );
  if (feedOpen) {
    const tb = (l, k) =>
      h('button', {
        type: 'button',
        class: feedTab === k ? 'on' : '',
        textContent: l,
        on: {
          click: () => {
            feedTab = k;
            feedRender();
          }
        }
      });
    put(
      h(
        'div',
        { class: 'ftabs' },
        tb('Table rolls (' + ROLLS.length + ')', 'pub'),
        tb('Chat' + (unread ? ' (' + unread + ')' : ''), 'chat'),
        ...(gmOK ? [tb('GM log (' + GMROLLS.length + ')', 'gm')] : [])
      )
    );
    if (feedTab === 'chat') {
      if (chs.length > 1)
        put(
          h(
            'div',
            { class: 'ftabs chips' },
            ...chs.map(c => {
              const u = chUnread(c.id);
              return h('button', {
                type: 'button',
                class: CHATCH === c.id ? 'on' : '',
                textContent: c.label + (u ? ' (' + u + ')' : ''),
                on: {
                  click: () => {
                    CHATCH = c.id;
                    feedRender();
                  }
                }
              });
            })
          )
        );
      const ul = h('ul', { id: 'feedlist', class: 'chat' });
      cl.forEach(m => {
        const li = h(
          'li',
          { class: m.role === 'gm' ? 'gmm' : '' },
          h('span', { class: 'k', textContent: new Date(m.t).toTimeString().slice(0, 5) + ' ' }),
          h('b', { textContent: m.name + ': ' }),
          document.createTextNode(m.text)
        );
        if (gmOK)
          li.append(
            h('button', {
              type: 'button',
              class: 'cdel',
              title: 'Delete this message',
              textContent: '✕',
              on: { click: () => api('/api/chat/delete', { json: { id: m.id } }).catch(() => {}) }
            })
          );
        ul.append(li);
      });
      if (!cl.length)
        ul.append(
          h('li', { textContent: CHATCH === 'table' ? 'No messages yet. Say something to the table.' : 'No private messages yet.' })
        );
      put(ul);
      const who = (chs.find(c => c.id === CHATCH) || {}).label || '';
      if (row) ci.placeholder = CHATCH === 'table' ? 'Message the table' : isPlayer() ? 'Private message to the GM' : 'Whisper to ' + who;
      else
        fb.append(
          h(
            'div',
            { id: 'chatrow' },
            h('input', {
              id: 'chatin',
              type: 'text',
              maxlength: 1000,
              autocomplete: 'off',
              'aria-label': 'Chat message',
              placeholder: CHATCH === 'table' ? 'Message the table' : isPlayer() ? 'Private message to the GM' : 'Whisper to ' + who,
              value: CHATDRAFT,
              on: {
                input: e => {
                  CHATDRAFT = e.target.value;
                },
                keydown: e => {
                  e.stopPropagation();
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    chSend();
                  }
                }
              }
            }),
            h('button', { type: 'button', textContent: 'Send', on: { click: chSend } })
          )
        );
      if (CHATERR) fb.append(h('div', { class: 'cerr', textContent: CHATERR }));
      requestAnimationFrame(() => {
        ul.scrollTop = !keep || keep.end ? ul.scrollHeight : keep.top;
        if (hadFocus && !row) {
          const i = $('#chatin');
          if (i) {
            i.focus();
            const n = i.value.length;
            i.setSelectionRange(n, n);
          }
        }
      });
    } else {
      const ul = h('ul', { id: 'feedlist' });
      list
        .slice()
        .reverse()
        .forEach(r =>
          ul.append(
            h(
              'li',
              {},
              h('b', { textContent: r.name + ' ' }),
              h('span', { class: 'k', textContent: r.kind }),
              document.createTextNode('  ' + r.text)
            )
          )
        );
      if (!list.length)
        ul.append(h('li', { textContent: feedTab === 'gm' ? 'No private rolls this session.' : 'Nothing rolled yet this session.' }));
      fb.append(ul);
    }
  }
  fb.append(head);
  if (flash && !feedOpen) head.classList.add('fl');
}
