// ---- sign in: ComStar ROM secure-terminal home screen ----
const TERM_BANNER = (() => {
  const M = [' __  __ ', '|  \\/  |', '| |\\/| |', '| |  | |', '|_|  |_|'],
    U = [' _   _ ', '| | | |', '| | | |', '| |_| |', ' \\___/ '],
    T = [' _____ ', '|_   _|', '  | |  ', '  | |  ', '  |_|  '],
    C = ['       ', '  ___  ', ' / __| ', '| (__  ', ' \\___| '],
    E = [' _____ ', '| ____|', '|  _|  ', '| |___ ', '|_____|'];
  return [0, 1, 2, 3, 4]
    .map(i =>
      [M, U, T, C, E]
        .map(l => l[i])
        .join(' ')
        .replace(/\s+$/, '')
    )
    .join('\n');
})();
let termTimer = null;
const stopTerm = () => {
  if (termTimer) {
    clearTimeout(termTimer);
    termTimer = null;
  }
};
// In-universe clock: month, day, hour and minute are the device's; only the year is shifted (2026 reads as 3050).
const BASE_REAL_YEAR = 2026,
  BASE_GAME_YEAR = 3050;
const worldStamp = () => {
  const d = new Date(),
    p = (n, w = 2) => String(n).padStart(w, '0');
  return (
    p(d.getFullYear() + (BASE_GAME_YEAR - BASE_REAL_YEAR), 4) +
    '-' +
    p(d.getMonth() + 1) +
    '-' +
    p(d.getDate()) +
    ' ' +
    p(d.getHours()) +
    ':' +
    p(d.getMinutes())
  );
};
const termSession = () => {
  try {
    return Array.from(crypto.getRandomValues(new Uint8Array(4)), x => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  } catch (e) {
    return Math.floor(Math.random() * 0xffffffff)
      .toString(16)
      .toUpperCase()
      .padStart(8, '0');
  }
};
const trow = (label, val) => ('> ' + label + ' ').padEnd(20, '.') + ' ' + val;
async function showJoin(msg) {
  stopTerm();
  const nth = (showJoin.n = (showJoin.n || 0) + 1),
    away = !!AWAYUP; // away: a player who was here before, with their page underneath
  if (!away) $('#fileref').textContent = 'ROM/MUTE/--/------';
  const m = $('#joinm'),
    b = $('#joinb');
  m.hidden = false;
  m.classList.add('term');
  b.textContent = '';
  if (!away) {
    document.body.classList.remove('player');
    $('#tablebar').hidden = true;
    $('#feedbar').hidden = true;
  }
  // Skip the typing animation inside the Android app (its native home screen already played it) or when motion is reduced.
  const instant =
    typeof window.MutceAndroid !== 'undefined' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let saved = (away ? AWAYUP.n : lsGet('mutceCallsign') || '').trim();
  const con = h('pre', { class: 't-console' }),
    cur = h('span', { class: 't-cur', 'aria-hidden': 'true' });
  const say = t => {
    con.textContent = t;
    con.append(cur);
  };
  b.append(
    h('pre', { class: 't-banner', 'aria-hidden': 'true', textContent: TERM_BANNER }),
    h('h2', { id: 'joinh', class: 't-cover', textContent: 'MUTcE SYSTEM ACCESS POINT:' }),
    h('div', { class: 't-rule', 'aria-hidden': 'true', textContent: '\u2500'.repeat(60) }),
    con
  );
  if (msg) b.append(h('div', { class: 't-err', role: 'alert', textContent: '> ERROR: ' + msg }));
  say('> CONTACTING TABLE SERVER...');
  if (away) {
    await tableThere();
    if (nth !== showJoin.n) return;
  }
  let L = null;
  try {
    const ac = new AbortController(),
      to = setTimeout(() => ac.abort(), 6000);
    const r = await fetch('/api/lobby', { signal: ac.signal });
    clearTimeout(to);
    L = await r.json();
  } catch (e) {}
  if (nth !== showJoin.n) return;
  if (away && !L) awayRetry();
  const sid = termSession();
  const lines = [
    trow('TIMESTAMP', worldStamp()),
    '> ROM SECURE TERMINAL  v4.1',
    trow('SESSION', sid),
    trow('HPG LINK', L ? 'OK' : 'LOST'),
    trow('ENCRYPTION', 'ACTIVE')
  ];
  if (L) lines.push(trow('SEATS', L.seats.length + '/' + (L.max || 8)));
  lines.push(trow('OPERATOR', saved ? saved.toUpperCase() : 'UNREGISTERED'));
  if (!STORAGE_OK) lines.push('> WARNING: BROWSER STORAGE BLOCKED. YOU WILL SIGN IN AGAIN AFTER A RELOAD.');
  lines.push(L ? '> AWAITING AUTHENTICATION' : '> ERROR: CANNOT REACH THE TABLE SERVER');
  const full = lines.join('\n');
  const ctr = h('div', { class: 't-controls' });
  b.append(ctr);
  const go = async body => {
    try {
      if (away && (await goOn(body))) return;
      const r = await api('/api/join', { json: body });
      if (away) forget();
      TOKEN = r.token;
      lsSet('mercToken', TOKEN);
      await start();
    } catch (e) {
      showJoin(e.message);
    }
  };
  let busy = false,
    done = false;
  const run = (cmd, body) => {
    if (busy) return;
    busy = true;
    ctr.querySelectorAll('button').forEach(x => (x.disabled = true));
    say(full + '\n\n$ ' + cmd + '\n> CLEARANCE REQUESTED...');
    setTimeout(() => go(body), 450);
  };
  const label = t => h('div', { class: 't-label', textContent: '-- ' + t + ' --' });
  const prompt = (ps, el) => h('div', { class: 't-line' }, h('span', { class: 't-ps', textContent: ps }), el);
  const row = (title, sub, fn) =>
    h('button', { type: 'button', class: 't-row', on: { click: fn } }, h('span', { textContent: title }), h('small', { textContent: sub }));
  const foot = () =>
    ctr.append(
      crtSwitch(),
      h('div', { class: 't-rule', 'aria-hidden': 'true', style: 'margin-top:30px', textContent: '\u2500'.repeat(60) }),
      h('div', { class: 't-foot', textContent: 'ROM // AUTHORIZED PERSONNEL ONLY\nUNAUTHORIZED ACCESS IS LOGGED\nSESSION ' + sid })
    );
  const build = () => {
    if (!L) {
      ctr.append(
        label('LINK DOWN'),
        row('[R] RETRY CONNECTION', 'check the address and that the server is running.', () => showJoin())
      );
      if (away && ME)
        ctr.append(row('[C] CARRY ON WITHOUT IT', 'your page as you left it. Changes are sent once the table is back.', () => goOn(ME)));
      foot();
      return;
    }
    if (L.seats.length) {
      ctr.append(label('REJOIN'));
      L.seats.forEach((s, k) =>
        ctr.append(
          row(
            '[' + (k + 1) + '] REJOIN AS ' + s.name.toUpperCase(),
            s.pilotName ? 'pilot: ' + s.pilotName + (s.pilotMia ? ' (MIA)' : '') : 'no pilot assigned',
            () => run('exec rejoin --player ' + s.name, { role: 'player', name: s.name })
          )
        )
      );
    }
    ctr.append(label(L.seats.length ? 'NEW PLAYER' : 'PLAYER'));
    if (L.full) ctr.append(h('div', { class: 't-err', textContent: '> TABLE FULL. ASK THE GM TO FREE A SEAT, OR REJOIN ABOVE.' }));
    else {
      const nm = h('input', {
        type: 'text',
        placeholder: '_',
        maxLength: 24,
        'aria-label': 'Your name',
        value: saved,
        autocomplete: 'off'
      });
      const sel = h('select', { 'aria-label': 'Your pilot' });
      sel.append(h('option', { value: '', textContent: '-- choose your pilot --' }));
      L.pilots.forEach(p =>
        sel.append(
          h('option', { value: p.id, textContent: p.name + (p.claimed ? ' (taken)' : p.mia ? ' (MIA)' : ''), disabled: p.claimed || p.mia })
        )
      );
      const joinP = () => {
        const n = nm.value.trim();
        if (!n) return nm.focus();
        lsSet('mutceCallsign', n);
        run('exec join --player ' + n, { role: 'player', name: n, pilotId: sel.value || null });
      };
      nm.addEventListener('keydown', e => {
        if (e.key === 'Enter') joinP();
      });
      ctr.append(
        prompt('callsign $', nm),
        prompt('pilot    $', sel),
        row('[P] JOIN AS PLAYER', 'enter the table with the pilot above.', joinP)
      );
    }
    const pin = h('input', { type: 'password', inputMode: 'numeric', placeholder: '_', 'aria-label': 'GM code', autocomplete: 'off' });
    const joinG = () => run('exec auth --gm', { role: 'gm', pin: pin.value });
    pin.addEventListener('keydown', e => {
      if (e.key === 'Enter') joinG();
    });
    ctr.append(
      label('GAME MASTER'),
      prompt('gm code  $', pin),
      row('[G] ENTER AS GM', 'needs the GM code the server printed at startup.', joinG)
    );
    foot();
  };
  const finish = () => {
    if (done) return;
    done = true;
    stopTerm();
    say(full);
    build();
    requestAnimationFrame(() => ctr.classList.add('on'));
  };
  if (instant) finish();
  else {
    con.addEventListener('click', finish);
    let i = 0;
    const tick = () => {
      if (done) return;
      i++;
      say(full.slice(0, i));
      if (i >= full.length) {
        finish();
        return;
      }
      termTimer = setTimeout(tick, full[i - 1] === '\n' ? 130 : 9);
    };
    tick();
  }
}
// Some browsers refuse site storage (Brave with strict Shields, some private modes): reading it throws.
// Keep the session in memory instead of failing, and tell the person it will not survive a reload.
const MEMSTORE = {};
let STORAGE_OK = true;
function lsGet(k) {
  try {
    return localStorage.getItem(k);
  } catch (e) {
    STORAGE_OK = false;
    return Object.prototype.hasOwnProperty.call(MEMSTORE, k) ? MEMSTORE[k] : null;
  }
}
function lsSet(k, v) {
  try {
    localStorage.setItem(k, v);
  } catch (e) {
    STORAGE_OK = false;
    MEMSTORE[k] = String(v);
  }
}
function lsDel(k) {
  try {
    localStorage.removeItem(k);
  } catch (e) {
    STORAGE_OK = false;
  }
  delete MEMSTORE[k];
}
async function start() {
  stopTerm();
  adopt(await api('/api/state'));
  unstash();
  $('#joinm').hidden = true;
  everOpen = false;
  connect();
  render();
  tablebar();
  feedRender();
  signedIn();
}
async function boot() {
  TOKEN = lsGet('mercToken');
  if (!TOKEN) {
    showJoin();
    return;
  }
  if (beenAway() && hereNote()) {
    awayOn(hereNote().n);
    return;
  }
  const first = !hereNote(); // no note yet: the first visit since the table learned this
  try {
    await start();
    if (first && isPlayer()) {
      lsDel(HEREKEY);
      awayOn(ME.name);
    }
  } catch (e) {
    if (e.status === 401) {
      TOKEN = null;
      showJoin('Please sign in again.');
    } else showJoin('Cannot reach the table server.');
  }
}
function signedOut(msg) {
  forget();
  showJoin(msg);
}
function forget() {
  awayOff();
  lsDel(HEREKEY);
  lsDel('mercToken');
  TOKEN = null;
  ME = null;
  BASE = null;
  ADOPTED = false;
  S.gmPilots = [];
  GMROLLS = [];
  GMLAST = '[]';
  FEEDPRIV = false;
  feedTab = 'pub';
  CHAT = [];
  CHATCH = 'table';
  CHATSEEN = {};
  CHATDRAFT = '';
  CHATERR = '';
  if (es) {
    es.close();
    es = null;
  }
  $('#seatm').hidden = true;
  popReset();
  {
    const lm = $('#leavem');
    if (lm) lm.remove();
  }
}
