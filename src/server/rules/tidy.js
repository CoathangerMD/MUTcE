// Puts a loaded or imported campaign into the shape everything else expects, whatever was in the file.
function tidyDB(DB) {
  if (!Number.isFinite(DB.rev)) DB.rev = 0;
  if (!isObj(DB.meta)) DB.meta = {};
  if (!isStr(DB.meta.sector, 20)) DB.meta.sector = String(1 + rnd(36)).padStart(2, '0');
  if (!isStr(DB.meta.file, 20)) DB.meta.file = String(rnd(1000000)).padStart(6, '0');
  if (!isStr(DB.gmPin, 200) || !DB.gmPin) DB.gmPin = String(1000 + rnd(9000));
  if (!isStr(DB.gmToken, 200) || DB.gmToken.length < 16) DB.gmToken = hex(16);
  if (!isObj(DB.players)) DB.players = {};
  Object.keys(DB.players).forEach(k => {
    const p = DB.players[k];
    if (!isObj(p) || !isStr(p.name, 200) || !isStr(p.token, 200) || !p.token) delete DB.players[k];
  });
  if (!isObj(DB.state)) DB.state = {};
  const S = DB.state;
  if (!isObj(S.company)) S.company = {};
  const ids = new Set(),
    once = x => isObj(x) && typeof x.id === 'string' && !!x.id && !ids.has(x.id) && !!ids.add(x.id);
  S.pilots = (Array.isArray(S.pilots) ? S.pilots : []).filter(once);
  ids.clear();
  S.missions = (Array.isArray(S.missions) ? S.missions : []).filter(once);
  const fixed = [repairMissions(S.missions), repairPilots(S.pilots)];
  S.kills = (Array.isArray(S.kills) ? S.kills : []).filter(isObj);
  if (!isObj(DB.gm)) DB.gm = {};
  DB.gm.pilots = cleanGmPilots(DB.gm.pilots) || [];
  DB.chat = (Array.isArray(DB.chat) ? DB.chat : [])
    .filter(
      m => isObj(m) && isStr(m.id, 40) && isStr(m.ch, 80) && isStr(m.name, 200) && isStr(m.text, CHAT_TEXT) && typeof m.t === 'number'
    )
    .slice(-2500);
  DB.pops = (Array.isArray(DB.pops) ? DB.pops : [])
    .filter(
      p =>
        isObj(p) &&
        isStr(p.id, 40) &&
        p.id &&
        isStr(p.text, CHAT_TEXT) &&
        p.text &&
        typeof p.t === 'number' &&
        Array.isArray(p.to) &&
        p.to.every(k => isStr(k, 200))
    )
    .slice(-POP_KEEP);
  DB.pops.forEach(p => {
    if (!isObj(p.seen)) p.seen = {};
  });
  sjNormalize(DB);
  inNormalize(DB);
  return fixed;
}
