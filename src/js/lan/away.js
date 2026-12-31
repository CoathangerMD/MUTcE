/* ===== away from the table ===== */
// A player who comes back after an hour or more gets the sign-in terminal again, the same one as on the first visit: the phone was locked or in another
// app, the page was closed, or nobody had touched it. Their own name takes them back to the page as they left it. A page that is only being looked at
// (the atlas on a big screen) is left alone until somebody touches it. The GM never gets it.
const AWAY = 3600000,
  HEREKEY = 'mutceHere'; // HEREKEY holds the last sign of a player on this device: the time, then the name
let HERE = 0,
  HEREW = 0,
  AWAYUP = null,
  NOTAP = 0,
  TICK = Date.now(); // HEREW: when that was last written down. AWAYUP: the terminal is up. n: whose page it is, q: what lies still underneath
const hereNote = () => {
  const m = /^(\d+)\|(.+)$/.exec(lsGet(HEREKEY) || '');
  return m ? { t: +m[1], n: m[2] } : null;
};
const hereAt = () => {
  const n = Date.now(),
    o = hereNote(),
    t = o ? o.t : 0;
  return Math.max(HERE > n ? 0 : HERE, t > n ? 0 : t);
}; // another tab on this device counts too. A time to come is a clock that was wrong
const beenAway = () => {
  const t = hereAt();
  return t > 0 && Date.now() - t >= AWAY;
};
function here(now) {
  HERE = Date.now();
  if (isPlayer() && (now || Math.abs(HERE - HEREW) > 20000)) {
    HEREW = HERE;
    lsSet(HEREKEY, HERE + '|' + ME.name);
  }
}
function awayOn(name) {
  const a = document.activeElement;
  if (a && a !== document.body && a.blur) a.blur();
  AWAYUP = { n: name, q: [...document.body.children].filter(e => e.id !== 'joinm' && !/^(SCRIPT|STYLE)$/.test(e.tagName) && !e.inert) };
  AWAYUP.q.forEach(e => {
    e.inert = true;
  });
  $('#joinm').style.zIndex = 200;
  $('#joinm').scrollTop = 0;
  showJoin();
}
function awayOff() {
  if (!AWAYUP) return;
  clearTimeout(AWAYUP.t);
  AWAYUP.q.forEach(e => {
    e.inert = false;
  });
  AWAYUP = null;
  $('#joinm').style.zIndex = '';
  showJoin.n++;
  stopTerm();
}
const comeBack = () => {
  if (AWAYUP || !TOKEN || !isPlayer() || !$('#joinm').hidden || !beenAway()) return false;
  awayOn(ME.name);
  return true;
};
// The player's own name was chosen: no new sign-in. false: it is somebody else, or the seat is gone.
async function goOn(who) {
  if (
    !AWAYUP ||
    !who ||
    who.role === 'gm' ||
    String(who.name || '')
      .trim()
      .toLowerCase() !== AWAYUP.n.toLowerCase()
  )
    return false;
  if (!ME) {
    try {
      await start();
      return true;
    } catch (e) {
      if (e.status === 401) return false;
      throw e;
    }
  } // the page had been closed
  awayOff();
  $('#joinm').hidden = true;
  here(true);
  if (pendingR) redrawSoon();
  return true;
}
function signedIn() {
  awayOff();
  if (isPlayer()) here(true);
  else lsDel(HEREKEY);
}
// A phone that wakes up needs a few seconds to find the network again. And once the table is back, so is the terminal.
const lobbyUp = async () => {
  const a = new AbortController(),
    t = setTimeout(() => a.abort(), 4000);
  try {
    return (await fetch('/api/lobby', { signal: a.signal, cache: 'no-store' })).status;
  } catch (e) {
    return 0;
  } finally {
    clearTimeout(t);
  }
}; // 0: no answer
async function tableThere() {
  const t0 = Date.now(),
    up = AWAYUP;
  while (up && AWAYUP === up && Date.now() - t0 < 12000) {
    if (await lobbyUp()) return;
    await new Promise(r => setTimeout(r, 700));
  }
}
function awayRetry() {
  const up = AWAYUP;
  if (!up) return;
  clearTimeout(up.t);
  up.t = setTimeout(async () => {
    if (AWAYUP !== up) return;
    const ok = (await lobbyUp()) === 200;
    if (AWAYUP !== up) return;
    if (ok) showJoin();
    else awayRetry();
  }, 4000);
}
{
  const look = () => {
      if (!document.hidden && !AWAYUP && !comeBack()) here();
    },
    gone = () => {
      if (!AWAYUP && !beenAway()) here(true);
    };
  // the touch that brings the terminal up must not press what was under the finger
  ['pointerdown', 'keydown'].forEach(x =>
    addEventListener(
      x,
      e => {
        if (x === 'pointerdown') NOTAP = 0;
        if (AWAYUP || document.hidden) return;
        if (comeBack()) {
          if (x === 'pointerdown') NOTAP = Infinity;
          if (e.cancelable && !(e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.key || ''))) e.preventDefault();
          e.stopImmediatePropagation();
        } else here();
      },
      true
    )
  );
  ['pointermove', 'wheel'].forEach(x =>
    addEventListener(
      x,
      () => {
        const n = Date.now();
        if ((n - HERE < 5000 && n >= HERE) || AWAYUP || document.hidden) return;
        if (!comeBack()) here();
      },
      { capture: true, passive: true }
    )
  );
  ['pointerup', 'pointercancel'].forEach(x =>
    addEventListener(
      x,
      () => {
        if (NOTAP === Infinity) NOTAP = Date.now() + 400;
      },
      true
    )
  );
  addEventListener(
    'click',
    e => {
      if (Date.now() < NOTAP) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      NOTAP = 0;
    },
    true
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) gone();
    else look();
  });
  addEventListener('pagehide', gone);
  ['pageshow', 'focus'].forEach(x => addEventListener(x, look));
  // a computer that slept with the page open, and a recording that plays while nobody touches anything
  setInterval(() => {
    const n = Date.now(),
      d = n - TICK;
    TICK = n;
    if (d >= AWAY && !document.hidden) comeBack();
    if (typeof AU !== 'undefined' && AU && AU.st === 'play' && !AWAYUP && !beenAway()) here();
  }, 5000);
}
/* ===== end of away from the table ===== */
