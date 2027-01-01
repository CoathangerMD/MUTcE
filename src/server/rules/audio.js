// ---------- mission audio ----------
// A mission holds only a description of each recording (b: briefing, d: debrief). The sound is stored apart from the campaign.
const AUDIO_MAX = 25 * 1024 * 1024; // one recording
const AUDIO_KEEP = 14 * 24 * 3600 * 1000; // a recording no mission uses any more is kept this long, for a restored backup
const audioId = v => typeof v === 'string' && /^[a-z0-9]{8,32}$/.test(v);
const audioRef = v =>
  isObj(v) &&
  audioId(v.id) &&
  Object.keys(v).every(k => ['id', 'n', 'd', 's', 't', 'w'].includes(k)) &&
  optStr(v.n, 200) &&
  optStr(v.t, 40) &&
  optStr(v.w, 600) &&
  [v.d, v.s].every(x => x === undefined || (typeof x === 'number' && isFinite(x) && x >= 0 && x < 1e9));
const audioOk = v => isObj(v) && Object.keys(v).every(k => (k === 'b' || k === 'd') && audioRef(v[k]));
// What kind of sound file it is, from its first bytes. Anything else is refused, so the table never serves other content.
function audioKind(u) {
  const s = (i, t) => [...t].every((c, j) => u[i + j] === c.charCodeAt(0));
  if (s(0, 'ID3') || (u[0] === 255 && (u[1] & 0xe6) === 0xe2)) return 'audio/mpeg';
  if (s(4, 'ftyp')) return 'audio/mp4';
  if (s(0, 'OggS')) return 'audio/ogg';
  if (s(0, 'RIFF') && s(8, 'WAVE')) return 'audio/wav';
  if (s(0, 'fLaC')) return 'audio/flac';
  if (u[0] === 255 && (u[1] & 0xf6) === 0xf0) return 'audio/aac';
  if (u[0] === 0x1a && u[1] === 0x45 && u[2] === 0xdf && u[3] === 0xa3) return 'audio/webm';
  return '';
}
const audioIds = DB => {
  const o = new Set();
  (DB.state.missions || []).forEach(m => {
    if (isObj(m) && isObj(m.audio))
      ['b', 'd'].forEach(k => {
        if (isObj(m.audio[k]) && audioId(m.audio[k].id)) o.add(m.audio[k].id);
      });
  });
  return o;
};
// "bytes=100-199", "bytes=100-" or "bytes=-100". null: send it all. false: not possible.
function audioRange(h, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(h || '');
  if (!m || (!m[1] && !m[2])) return null;
  const a = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])),
    b = m[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
  return a <= b && a < size ? [a, b] : false;
}
// ---------- end of mission audio ----------
