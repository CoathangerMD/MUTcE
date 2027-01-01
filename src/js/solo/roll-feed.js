// ---- roll feed (same bar as the online table, kept on this device for the session) ----
let ROLLS = [],
  feedOpen = false;
function announce(kind, text) {
  ROLLS.push({ kind, text });
  ROLLS = ROLLS.slice(-60);
  feedRender(true);
}
function feedRender(flash) {
  const fb = document.getElementById('feedbar');
  if (!fb) return;
  fb.textContent = '';
  const last = ROLLS[ROLLS.length - 1];
  const tog = () => {
    feedOpen = !feedOpen;
    feedRender();
  };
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
    h('b', { textContent: 'ROLLS' }),
    h('span', { class: 'ft', textContent: last ? last.kind + ' · ' + last.text : 'No rolls yet' }),
    h('span', { textContent: feedOpen ? '▼' : '▲' })
  );
  if (feedOpen) {
    const ul = h('ul', { id: 'feedlist' });
    ROLLS.slice()
      .reverse()
      .forEach(r => ul.append(h('li', {}, h('span', { class: 'k', textContent: r.kind }), document.createTextNode('  ' + r.text))));
    if (!ROLLS.length) ul.append(h('li', { textContent: 'Nothing rolled yet this session.' }));
    fb.append(ul);
  }
  fb.append(head);
  if (flash && !feedOpen) head.classList.add('fl');
}
