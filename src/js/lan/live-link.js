// ---- live link ----
let es = null,
  everOpen = false;
function connect() {
  if (es) es.close();
  es = new EventSource('/api/events?token=' + encodeURIComponent(TOKEN));
  es.onopen = async () => {
    setLink('live');
    if (everOpen) {
      await flush();
      if (!BASE || !diff().length) await fullSync().catch(() => {});
      else sched();
    }
    everOpen = true;
  };
  es.onerror = () => {
    setLink('lost');
    if (es.readyState === 2) {
      api('/api/state')
        .then(() => setTimeout(connect, 2000))
        .catch(e => {
          if (e.status === 401) signedOut('You were signed out.');
          else setTimeout(connect, 3000);
        });
    }
  };
  es.addEventListener('patch', e => onPatch(JSON.parse(e.data)));
  es.addEventListener('hb', e => onHb(JSON.parse(e.data)));
  es.addEventListener('secret', e => {
    const d = JSON.parse(e.data);
    if (ATLAS.secsync) ATLAS.secsync(d.systems);
    if (d.sync) fullSync().catch(() => {});
  });
  es.addEventListener('savebad', e => {
    const on = !!JSON.parse(e.data).on;
    let b = document.getElementById('savebad');
    if (!on) {
      if (b) b.remove();
      return;
    }
    if (b) return;
    b = document.createElement('div');
    b.id = 'savebad';
    b.setAttribute('role', 'alert');
    b.textContent =
      'The table cannot save the campaign right now (its disk or storage may be full). It keeps trying. Archive records now, so nothing is lost if it stops.';
    b.style.cssText =
      'position:sticky;top:0;z-index:9998;background:#5a1010;color:#fff;border:1px solid #ff6b6b;border-radius:8px;padding:10px 12px;margin:0 0 10px;font-weight:600';
    document.body.prepend(b);
  });
  es.addEventListener('roll', e => {
    const r = JSON.parse(e.data);
    if ((r.priv ? GMROLLS : ROLLS).some(x => x.id === r.id)) return;
    if (r.priv) {
      if (!canGm()) return;
      GMROLLS.push(r);
      GMROLLS = GMROLLS.slice(-60);
      feedTab = 'gm';
    } else {
      ROLLS.push(r);
      ROLLS = ROLLS.slice(-60);
      if (ME && r.name === ME.name) feedTab = 'pub';
    }
    feedRender(true);
  });
  es.addEventListener('chat', e => onChat(JSON.parse(e.data)));
  // the GM went back to a backup
  es.addEventListener('resync', () => {
    fullSync()
      .then(() => remoteRender(true))
      .catch(() => {});
  });
  es.addEventListener('pops', e => popIn(JSON.parse(e.data)));
  es.addEventListener('chatdel', e => {
    const d = JSON.parse(e.data);
    CHAT = CHAT.filter(m => m.id !== d.id);
    feedRender();
  });
  es.addEventListener('seats', e => {
    SEATS = JSON.parse(e.data);
    onSeats();
  });
}
function setLink(s) {
  LINK = s;
  tablebar();
}
function onSeats() {
  if (isPlayer()) {
    const me = SEATS.players.find(p => p.name.toLowerCase() === ME.name.toLowerCase());
    if (!me) {
      signedOut('The GM freed your seat.');
      return;
    }
    if ((me.pilotId || null) !== (ME.pilotId || null)) {
      ME.pilotId = me.pilotId || null;
      if (ME.pilotId) {
        S.sel = ME.pilotId;
        DICE.pilot = ME.pilotId;
      }
      remoteRender(true);
      return;
    }
  }
  tablebar();
  if (!$('#seatm').hidden) seatsModal();
  if (!$('#popm').hidden) popBar();
}
// Private (GM) rolls: sent only when the GM seat rolls for a GM pilot or has the lock on. The server refuses them from anyone else and never sends them to players.
function announce(kind, text) {
  if (!TOKEN) return;
  const p = dicePilot(),
    priv = canGm() && (FEEDPRIV || !!(p && p.gm));
  api('/api/roll', { json: priv ? { kind, text, priv: true } : { kind, text } }).catch(() => {});
}
// GM pilots live on the server (GM seat only), so they follow the GM to any device and are never sent to players.
let gmT = null;
function gmSched() {
  if (!canGm() || !TOKEN) return;
  if (JSON.stringify(S.gmPilots || []) === GMLAST && !gmT) return;
  clearTimeout(gmT);
  gmT = setTimeout(gmFlush, 500);
}
async function gmFlush() {
  clearTimeout(gmT);
  gmT = null;
  if (!canGm()) return;
  const j = JSON.stringify(S.gmPilots || []);
  if (j === GMLAST) return;
  try {
    await api('/api/gmpilots', { json: { pilots: S.gmPilots } });
    GMLAST = j;
  } catch (e) {
    gmT = setTimeout(gmFlush, 3000);
  }
}
