/* ===== mission audio ===== */
// Mission audio: one recording for the briefing and one for the debrief. The GM loads a file, everyone can play it at any time.
// The mission keeps a short description of it (name, length, 240 peaks). The sound itself is held by the table's server, or, on
// the single-user page, in this browser's own database. "Archive records" puts the recordings in the archive file.
const AU_MAX = 25 * 1048576,
  AU_N = 240,
  AU64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const auNet = () => typeof TOKEN !== 'undefined',
  auEdit = () => !(typeof isPlayer === 'function' && isPlayer());
const auCalm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// what a mission says about its recording, or nothing if it is not in order
const auRef = (m, k) => {
  const r = m && m.audio && typeof m.audio === 'object' ? m.audio[k] : null;
  return r && typeof r === 'object' && typeof r.id === 'string' && /^[a-z0-9]{8,32}$/.test(r.id) ? r : null;
};
const auTime = t => {
  t = Math.max(0, Math.floor(Number(t) || 0));
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
};
const auMB = n => (n / 1048576).toFixed(n < 1e7 ? 1 : 0) + ' MB';
// the kind of file, from its first bytes: phones often give no type
function auKind(u) {
  const s = (i, t) => [...t].every((c, j) => u[i + j] === c.charCodeAt(0));
  return s(0, 'ID3') || (u[0] === 255 && (u[1] & 0xe6) === 0xe2)
    ? 'audio/mpeg'
    : s(4, 'ftyp')
      ? 'audio/mp4'
      : s(0, 'OggS')
        ? 'audio/ogg'
        : s(0, 'RIFF') && s(8, 'WAVE')
          ? 'audio/wav'
          : s(0, 'fLaC')
            ? 'audio/flac'
            : u[0] === 255 && (u[1] & 0xf6) === 0xf0
              ? 'audio/aac'
              : u[0] === 0x1a && u[1] === 0x45 && u[2] === 0xdf && u[3] === 0xa3
                ? 'audio/webm'
                : '';
}
// ---- where the sound is kept ----
let auDbP = null;
const AUMEM = new Map(),
  AUURL = new Map(); // AUMEM: recordings this browser would not store, for as long as the page is open
const auDb = () =>
  auDbP ||
  (auDbP = new Promise((ok, no) => {
    const q = indexedDB.open('mutceAudio', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('a');
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
    q.onblocked = () => no(new Error('blocked'));
  }).catch(e => {
    auDbP = null;
    throw e;
  }));
const auTx = (mode, fn) =>
  auDb().then(
    db =>
      new Promise((ok, no) => {
        const t = db.transaction('a', mode),
          q = fn(t.objectStore('a'));
        t.oncomplete = () => ok(q && q.result);
        t.onerror = t.onabort = () => no(t.error || new Error('storage'));
      })
  );
// A link that dies without a word (the phone changed networks) would leave a recording half way for ever. It is given up when nothing has moved
// for a while, and tried again by itself; what had already arrived is kept.
const auDrop = t => Object.assign(new Error(t + ' Try again.'), { drop: true });
async function auTry(ms, fn, say) {
  const s = { t: Date.now() };
  for (let i = 1; ; i++)
    try {
      return await fn(s);
    } catch (e) {
      if (!e.drop || Date.now() - s.t > ms) throw e;
      if (say) say();
      await new Promise(r => setTimeout(r, Math.min(6000, 1000 * i)));
    }
}
async function auPut(id, buf, type, pct, lost) {
  if (!auNet()) {
    try {
      await auTx('readwrite', s => s.put({ b: buf, t: type }, id));
      AUMEM.delete(id);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      return true;
    } catch (e) {
      AUMEM.set(id, { b: buf, t: type });
      return false;
    }
  }
  await auTry(
    240000,
    () =>
      new Promise((ok, no) => {
        const x = new XMLHttpRequest(),
          t0 = Date.now(),
          gone = () => {
            clearTimeout(t);
            x.onerror = x.onload = null;
            x.abort();
            no(auDrop('The link to the table dropped.'));
          };
        let t = 0;
        const wait = ms => {
          clearTimeout(t);
          t = setTimeout(gone, ms);
        };
        x.open('POST', '/api/audio?id=' + id);
        x.setRequestHeader('x-token', TOKEN || '');
        x.setRequestHeader('x-table', lsGet('mutceTable') || '');
        x.setRequestHeader('Content-Type', 'application/octet-stream');
        x.upload.onprogress = e => {
          wait(25000);
          if (pct && e.lengthComputable) pct(e.loaded / e.total);
        };
        x.upload.onload = () => wait(Math.max(60000, Date.now() - t0));
        x.onerror = gone; // when all is sent, the slowest part can still be under way
        x.onload = () => {
          clearTimeout(t);
          let d = null;
          try {
            d = JSON.parse(x.responseText);
          } catch (e) {}
          if (x.status === 200) ok();
          else if (x.status > 499 && x.status !== 507) gone();
          else
            no(
              new Error(
                x.status === 404
                  ? 'The table server is an older version without mission audio. Update it first.'
                  : (d && d.error) || 'The table did not take the file (error ' + x.status + ').'
              )
            );
        };
        wait(25000);
        x.send(buf);
      }),
    lost
  );
  return true;
}
async function auGet(id, pct, ac) {
  if (!auNet()) {
    const r = AUMEM.get(id) || (await auTx('readonly', s => s.get(id)).catch(() => null));
    if (!r) throw new Error('This recording is not in this browser. Load the file again, or restore an archive that holds it.');
    return { b: r.b, t: r.t };
  }
  let out = null,
    n = 0,
    type = '';
  const no = () => auDrop('The recording did not come through.');
  return auTry(40000, async s => {
    const a = new AbortController(),
      stop = () => a.abort();
    let t = 0;
    const wait = () => {
      clearTimeout(t);
      t = setTimeout(stop, 15000);
    };
    if (ac) {
      if (ac.signal.aborted) throw new Error('');
      ac.signal.addEventListener('abort', stop);
    }
    try {
      wait();
      const H = { 'x-token': TOKEN || '', 'x-table': lsGet('mutceTable') || '' };
      if (n) H.Range = 'bytes=' + n + '-';
      const r = await fetch('/api/audio/' + id, { headers: H, signal: a.signal });
      if (!r.ok)
        throw r.status === 404
          ? new Error('The recording is no longer on the table server.')
          : r.status > 499
            ? no()
            : new Error('The recording did not come through. Try again.');
      if (r.status !== 206 || !out) {
        out = null;
        n = 0;
        type = r.headers.get('content-type') || 'audio/mpeg';
        const all = Number(r.headers.get('content-length')) || 0;
        if (!r.body || !r.body.getReader || !all) {
          clearTimeout(t);
          return { b: await r.arrayBuffer(), t: type };
        }
        out = new Uint8Array(all);
      }
      for (const rd = r.body.getReader(); ;) {
        const { done, value } = await rd.read();
        if (done) break;
        wait();
        if (n + value.length > out.length) {
          out = null;
          n = 0;
          stop();
          throw no();
        }
        out.set(value, n);
        n += value.length;
        s.t = Date.now();
        if (pct) pct(n / out.length);
      }
      if (n !== out.length) throw no();
      return { b: out.buffer, t: type };
    } catch (e) {
      if (ac && ac.signal.aborted) throw new Error('');
      throw e.drop || e.name === 'AbortError' || e instanceof TypeError ? no() : e;
    } finally {
      clearTimeout(t);
      if (ac) ac.signal.removeEventListener('abort', stop);
    }
  });
}
// ---- reading the sound ----
// A small copy (8,000 readings a second) is enough for the picture and light enough for a phone.
async function auDecode(buf) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!C) throw new Error('no audio');
  let err;
  for (const rate of [8000, 22050, 44100]) {
    let c;
    try {
      c = new C(1, 1, rate);
    } catch (e) {
      err = e;
      continue;
    }
    return await new Promise((ok, no) => {
      const p = c.decodeAudioData(buf.slice(0), ok, no);
      if (p && p.then) p.then(ok, no);
    });
  }
  throw err;
}
// Unpacked, a recording is 10 to 50 times as big as its file: half an hour takes more memory than a phone has. MP3, WAV and plain AAC are
// therefore unpacked in pieces of 20 seconds, which stand alone. Other kinds are unpacked whole, up to AU_WHOLE seconds.
const AU_PIECE = 20,
  AU_WHOLE = (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) || navigator.deviceMemory <= 4 ? 300 : 900;
function auPieces(buf, type) {
  const u = new Uint8Array(buf),
    L = u.length,
    v = new DataView(buf);
  let p = 0;
  if (type === 'audio/wav') {
    let fmt = null;
    for (p = 12; p + 8 <= L;) {
      const id = String.fromCharCode(u[p], u[p + 1], u[p + 2], u[p + 3]),
        n = v.getUint32(p + 4, true);
      if (id === 'fmt ' && n >= 16 && p + 8 + n <= L) fmt = buf.slice(p, p + 8 + n);
      if (id === 'data') {
        if (!fmt) return null;
        const f = new DataView(fmt),
          al = f.getUint16(20, true),
          bps = f.getUint32(12, true) * al,
          o = p + 8,
          all = Math.min(n || L, L - o),
          one = bps * AU_PIECE;
        if (!al || !bps || all < al) return null;
        return {
          n: Math.ceil(all / one),
          d: all / bps,
          at: i => i * AU_PIECE,
          lead: () => 0,
          get(i) {
            const b = buf.slice(o + i * one, o + Math.min(all, (i + 1) * one)),
              h = new DataView(new ArrayBuffer(12)),
              t = new DataView(new ArrayBuffer(8)),
              w = (q, k, x) => [...x].forEach((c, j) => q.setUint8(k + j, c.charCodeAt(0)));
            w(h, 0, 'RIFF');
            h.setUint32(4, 4 + fmt.byteLength + 8 + b.byteLength, true);
            w(h, 8, 'WAVE');
            w(t, 0, 'data');
            t.setUint32(4, b.byteLength, true);
            const out = new Uint8Array(20 + fmt.byteLength + b.byteLength);
            out.set(new Uint8Array(h.buffer), 0);
            out.set(new Uint8Array(fmt), 12);
            out.set(new Uint8Array(t.buffer), 12 + fmt.byteLength);
            out.set(new Uint8Array(b), 20 + fmt.byteLength);
            return out.buffer;
          }
        };
      }
      p += 8 + n + (n & 1);
    }
    return null;
  }
  const mp3 = type === 'audio/mpeg';
  if (!mp3 && type !== 'audio/aac') return null;
  const BR = [
      [32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
      [8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
    ],
    SR = [44100, 48000, 32000],
    AR = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
  // how many bytes the frame at p has, and how long it plays
  const head = p => {
    if (p + 7 > L || u[p] !== 255) return null;
    const a = u[p + 1],
      b = u[p + 2];
    if (!mp3) {
      if ((a & 0xf6) !== 0xf0) return null;
      const n = ((u[p + 3] & 3) << 11) | (u[p + 4] << 3) | (u[p + 5] >> 5),
        r = AR[(b >> 2) & 15];
      return n > 7 && r ? [n, 1024 / r] : null;
    }
    if ((a & 0xe6) !== 0xe2) return null;
    const g = (a >> 3) & 3,
      k = BR[g === 3 ? 0 : 1][(b >> 4) - 1],
      r = SR[(b >> 2) & 3] / (g === 3 ? 1 : g === 2 ? 2 : 4);
    return g === 1 || !k || !r ? null : [Math.floor(((g === 3 ? 144000 : 72000) * k) / r) + ((b >> 1) & 1), (g === 3 ? 1152 : 576) / r];
  };
  while (u[p] === 73 && u[p + 1] === 68 && u[p + 2] === 51)
    p += 10 + (((u[p + 6] & 127) << 21) | ((u[p + 7] & 127) << 14) | ((u[p + 8] & 127) << 7) | (u[p + 9] & 127)) + (u[p + 5] & 16 ? 10 : 0);
  const cut = [],
    last = [];
  let t = 0,
    next = 0,
    junk = 0;
  while (p < L - 7) {
    const h = head(p);
    if (!h || (!last.length && !head(p + h[0]))) {
      p++;
      if (++junk > 65536) break;
      continue;
    }
    junk = 0;
    if (!last.length && /Xing|Info|VBRI/.test(String.fromCharCode(...u.subarray(p + 4, p + 48)))) {
      p += h[0];
      continue;
    } // a table of contents, no sound
    last.push(p);
    if (last.length > 5) last.shift();
    if (t >= next) {
      cut.push([last[0], p, t, (last.length - 1) * h[1]]);
      next += AU_PIECE;
    } // a piece starts a few frames early: an MP3 frame leans on the ones before it
    t += h[1];
    p += h[0];
  }
  const end = Math.min(L, p);
  return cut.length && t > 0.05
    ? {
        n: cut.length,
        d: t,
        at: i => cut[i][2],
        lead: i => cut[i][3],
        get: i => buf.slice(cut[i][0], i + 1 < cut.length ? cut[i + 1][1] : end)
      }
    : null;
}
// one channel of small numbers, without the part that was only there to lead in
function auMono(ab, skip) {
  const ch = [],
    a = Math.min(ab.length, Math.round((skip || 0) * ab.sampleRate)),
    n = ab.length - a,
    pcm = new Int8Array(n);
  let top = 0;
  for (let c = 0; c < Math.min(2, ab.numberOfChannels); c++) ch.push(ab.getChannelData(c));
  for (let i = 0; i < n; i++) {
    let v = 0;
    for (const d of ch) v += d[a + i];
    v /= ch.length;
    const q = Math.abs(v);
    if (q > top) top = q;
    pcm[i] = Math.max(-127, Math.min(127, Math.round(v * 127)));
  }
  return { pcm, top, rate: ab.sampleRate, t0: 0 };
}
// The 240 readings that draw the waveform, and the length.
async function auPeaks(buf, type, d, say) {
  const sum = new Float64Array(AU_N),
    cnt = new Float64Array(AU_N),
    pk = new Float64Array(AU_N),
    hi = [];
  const add = (m, t0, len) => {
      for (let i = 0; i < m.pcm.length; i++) {
        const b = Math.min(AU_N - 1, Math.floor(((t0 + i / m.rate) / len) * AU_N)),
          q = Math.abs(m.pcm[i]);
        sum[b] += q * q;
        cnt[b]++;
        if (q > pk[b]) pk[b] = q;
      }
    },
    P = auPieces(buf, type);
  if (P) {
    d = P.d;
    let good = 0;
    for (let i = 0; i < P.n; i++) {
      say(i / P.n);
      try {
        add(auMono(await auDecode(P.get(i)), P.lead(i)), P.at(i), d);
        good++;
      } catch (e) {}
    }
    if (!good) throw new Error('no audio');
  } else if (d <= AU_WHOLE) {
    const x = await auDecode(buf);
    d = x.duration || d;
    add(auMono(x), 0, d);
  } else if (type === 'audio/mp4') {
    // too long to unpack: the packets of an M4A are bigger where it is louder, which is good enough for a picture
    const u = new Uint8Array(buf),
      v = new DataView(buf);
    let o = 0,
      n = 0;
    for (let p = 4; p < u.length - 16; p++)
      if (u[p] === 115 && u[p + 1] === 116 && u[p + 2] === 115 && u[p + 3] === 122 && !v.getUint32(p + 4) && !v.getUint32(p + 8)) {
        const k = v.getUint32(p + 12);
        if (k > n && p + 16 + 4 * k <= u.length) {
          o = p + 16;
          n = k;
        }
      }
    if (n > AU_N) {
      let lo = 1e9;
      for (let i = 0; i < n; i++) {
        const b = Math.floor((i / n) * AU_N),
          z = v.getUint32(o + 4 * i);
        sum[b] += z;
        cnt[b]++;
      }
      for (let b = 0; b < AU_N; b++) {
        pk[b] = sum[b] / cnt[b];
        lo = Math.min(lo, pk[b]);
      }
      for (let b = 0; b < AU_N; b++) {
        pk[b] -= lo * 0.8;
        sum[b] = pk[b] * pk[b] * cnt[b];
      }
    }
  }
  let mx = 0;
  for (let b = 0; b < AU_N; b++) {
    hi[b] = cnt[b] ? Math.sqrt(sum[b] / cnt[b]) * 0.75 + pk[b] * 0.25 : 0;
    if (hi[b] > mx) mx = hi[b];
  }
  return { d, w: mx ? hi.map(x => AU64[Math.round(63 * Math.pow(x / mx, 0.8))]).join('') : '' };
}
// While it plays, only the stretch around the playhead is unpacked, for the moving trace.
function auLive(g, ref, run) {
  const s = { P: auPieces(g.b, g.t), got: new Map(), top: 0.02, busy: false };
  if (s.P) {
    AU.scan = s;
    return;
  }
  if ((Number(ref.d) || 0) <= AU_WHOLE)
    auDecode(g.b)
      .then(x => {
        if (run === AU.run) {
          const m = auMono(x);
          s.got.set(0, m);
          s.top = Math.max(s.top, m.top);
          AU.scan = s;
        }
      })
      .catch(() => {});
}
function auNear(t) {
  const s = AU.scan;
  if (!s) return null;
  if (!s.P) return s.got.get(0);
  const P = s.P;
  let i = Math.min(P.n - 1, Math.floor(t / AU_PIECE));
  while (i > 0 && P.at(i) > t) i--;
  while (i < P.n - 1 && P.at(i + 1) <= t) i++;
  for (const k of [i, i + 1])
    if (k < P.n && !s.got.has(k) && !s.busy) {
      s.busy = true;
      s.got.set(k, null);
      auDecode(P.get(k))
        .then(x => {
          const m = auMono(x, P.lead(k));
          m.t0 = P.at(k);
          if (s.got.has(k)) s.got.set(k, m);
          s.top = Math.max(s.top, m.top);
        })
        .catch(() => {})
        .then(() => {
          s.busy = false;
        });
    }
  s.got.forEach((x, k) => {
    if (k < i || k > i + 1) s.got.delete(k);
  });
  return s.got.get(i) || null;
}
const auLen = (buf, type) =>
  new Promise((ok, no) => {
    const a = new Audio(),
      u = URL.createObjectURL(new Blob([buf], { type })),
      end = (f, v) => {
        clearTimeout(t);
        a.removeAttribute('src');
        URL.revokeObjectURL(u);
        f(v);
      },
      t = setTimeout(() => end(ok, 0), 8000);
    a.preload = 'metadata';
    a.onloadedmetadata = () => end(ok, isFinite(a.duration) ? a.duration : 0);
    a.onerror = () => end(no, new Error('This browser cannot play that file. MP3 works everywhere.'));
    a.src = u;
  });
// ---- playing ----
// One player for the page, so a recording goes on while you look at another tab. The sound comes from a plain audio element,
// not through the browser's mixer, because a phone's silent switch mutes the mixer.
const AU = {
  el: null,
  id: '',
  ref: null,
  label: '',
  mid: '',
  st: 'idle',
  pct: 0,
  err: '',
  scan: null,
  run: 0,
  raf: 0,
  ready: false,
  try: false,
  ac: null
};
function auEl() {
  if (AU.el) return AU.el;
  const a = (AU.el = new Audio());
  a.preload = 'auto';
  const s = v => () => {
    if (AU.st !== 'load') {
      AU.st = v;
      auKick();
    }
  };
  a.onplaying = s('play');
  a.onpause = () => {
    if (AU.st === 'play') s(a.ended ? 'end' : 'pause')();
  };
  a.onended = s('end');
  a.onerror = () => {
    if (AU.try || AU.st === 'load' || !a.getAttribute('src')) return;
    AU.st = 'err';
    AU.err = 'This browser cannot play the recording.';
    auKick();
  };
  return a;
}
// a click unlocks the player on phones; the sound itself may need seconds to arrive
function auUnlock(a) {
  if (AU.ready) return;
  AU.ready = true;
  const n = 400,
    b = new Uint8Array(44 + n).fill(128),
    v = new DataView(b.buffer),
    t = (o, x) =>
      [...x].forEach((c, i) => {
        b[o + i] = c.charCodeAt(0);
      });
  t(0, 'RIFF');
  v.setUint32(4, 36 + n, true);
  t(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  t(36, 'data');
  v.setUint32(40, n, true);
  let s = '';
  b.forEach(x => {
    s += String.fromCharCode(x);
  });
  a.src = 'data:audio/wav;base64,' + btoa(s);
  const p = a.play();
  if (p && p.catch) p.catch(() => {});
}
async function auPlay(ref, label, mid, at) {
  const a = auEl();
  if (AU.id === ref.id && AU.st !== 'err' && AU.st !== 'load') {
    if (at != null) auSeek(at);
    if (a.paused) {
      try {
        await a.play();
      } catch (e) {
        AU.st = 'pause';
        auKick();
      }
    } else if (at == null) a.pause();
    return;
  }
  if (AU.id === ref.id && AU.st === 'load') return;
  const run = ++AU.run;
  auCut();
  const ac = (AU.ac = typeof AbortController === 'function' ? new AbortController() : null);
  AU.try = false;
  a.pause();
  AU.st = 'load';
  Object.assign(AU, { id: ref.id, ref, label, mid, pct: 0, err: '', scan: null });
  auUnlock(a);
  auKick();
  try {
    const g = await auGet(
      ref.id,
      p => {
        if (run === AU.run) {
          AU.pct = p;
        }
      },
      ac
    );
    if (run !== AU.run) return;
    AUURL.forEach(u => URL.revokeObjectURL(u));
    AUURL.clear();
    const u = URL.createObjectURL(new Blob([g.b], { type: g.t }));
    AUURL.set(ref.id, u);
    auLive(g, ref, run);
    if (at)
      a.addEventListener(
        'loadedmetadata',
        () => {
          if (run === AU.run) auSeek(at);
        },
        { once: true }
      );
    // some browsers refuse a kind of file from one address and take it from the other
    for (const src of [() => u, async () => 'data:' + g.t + ';base64,' + (await auB64(g.b))]) {
      const x = await src();
      if (run !== AU.run) return;
      AU.st = 'pause';
      AU.try = true;
      a.src = x;
      let no = null;
      try {
        await a.play();
      } catch (e) {
        no = e;
      }
      if (run !== AU.run) return;
      AU.try = false;
      if (!no || no.name === 'AbortError') {
        AU.err = '';
        break;
      }
      if (no.name === 'NotAllowedError') {
        AU.st = 'pause';
        break;
      }
      AU.st = 'err';
      AU.err = 'This browser cannot play the recording.';
    }
    auKick();
  } catch (e) {
    if (run !== AU.run) return;
    AU.st = 'err';
    AU.err = e.message;
    auKick();
  }
}
const auDur = r =>
  AU.id === r.id && AU.el && isFinite(AU.el.duration) && AU.el.duration > 0.1 && AU.st !== 'load' ? AU.el.duration : Number(r.d) || 0;
const auPos = r => (AU.id === r.id && AU.el && AU.st !== 'load' && AU.st !== 'err' ? (AU.st === 'end' ? 0 : AU.el.currentTime) : 0);
function auSeek(f) {
  const a = AU.el,
    d = a && a.duration;
  if (!a || !isFinite(d)) return;
  a.currentTime = Math.max(0, Math.min(d - 0.05, f * d));
  if (AU.st === 'end') AU.st = 'pause';
  auKick();
}
const auCut = () => {
  if (AU.ac) {
    AU.ac.abort();
    AU.ac = null;
  }
};
function auStop() {
  AU.run++;
  auCut();
  AU.try = false;
  if (AU.el) {
    AU.st = 'idle';
    AU.el.pause();
    AU.el.removeAttribute('src');
  }
  AU.id = '';
  AU.ref = null;
  AU.scan = null;
  AU.st = 'idle';
  auKick();
}
// ---- drawing ----
function auCtx(c) {
  const w = c.clientWidth,
    h = c.clientHeight,
    q = Math.min(2, window.devicePixelRatio || 1);
  if (!w || !h) return null;
  if (c.width !== Math.round(w * q) || c.height !== Math.round(h * q)) {
    c.width = Math.round(w * q);
    c.height = Math.round(h * q);
  }
  const x = c.getContext('2d');
  x.setTransform(q, 0, 0, q, 0, 0);
  return { x, w, h };
}
// The colours come from audio.css, so a theme that recolours the page recolours these too.
const AUC = {};
function auColours() {
  const s = getComputedStyle(document.documentElement);
  for (const k of ['off', 'on', 'glow', 'head', 'get', 'wait', 'bg', 'fade', 'grid', 'rest', 'halo', 'live', 'bad', 'badhalo'])
    AUC[k] = s.getPropertyValue('--au-' + k).trim() || '#888';
}
function auBars(c, ref) {
  const g = auCtx(c);
  if (!g) return;
  const { x, w, h } = g,
    n = Math.max(12, Math.floor(w / 4)),
    me = AU.id === ref.id,
    d = auDur(ref),
    pos = d ? auPos(ref) / d : 0,
    ld = me && AU.st === 'load',
    W = typeof ref.w === 'string' ? ref.w : '';
  x.clearRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    let v = 0.04;
    if (W.length) {
      const s = Math.floor((i * W.length) / n),
        e = Math.max(s + 1, Math.floor(((i + 1) * W.length) / n));
      for (let j = s; j < e && j < W.length; j++) v = Math.max(v, Math.max(0, AU64.indexOf(W[j])) / 63);
    }
    const f = (i + 0.5) / n,
      b = Math.max(2, v * (h - 6)),
      on = ld ? f < AU.pct : f < pos;
    x.fillStyle = ld ? (on ? AUC.get : AUC.wait) : on ? AUC.on : AUC.off;
    if (on && !ld) {
      x.shadowColor = AUC.glow;
      x.shadowBlur = 6;
    } else x.shadowBlur = 0;
    x.fillRect((i * w) / n + 0.5, (h - b) / 2, Math.max(1.5, w / n - 1.6), b);
  }
  x.shadowBlur = 0;
  if (me && !ld && pos > 0) {
    x.fillStyle = AUC.head;
    x.fillRect(Math.min(w - 2, pos * w - 1), 0, 2, h);
  }
}
function auScope(c, ref) {
  const g = auCtx(c);
  if (!g) return;
  const { x, w, h } = g,
    me = AU.id === ref.id,
    play = me && AU.st === 'play',
    mid = h / 2;
  x.fillStyle = play && !auCalm ? AUC.fade : AUC.bg;
  x.fillRect(0, 0, w, h);
  x.strokeStyle = AUC.grid;
  x.lineWidth = 1;
  x.beginPath();
  for (let i = 0; i <= 10; i++) {
    const u = Math.round((i * w) / 10) + 0.5;
    x.moveTo(u, 0);
    x.lineTo(u, h);
  }
  for (let i = 1; i < 4; i++) {
    const v = Math.round((i * h) / 4) + 0.5;
    x.moveTo(0, v);
    x.lineTo(w, v);
  }
  x.stroke();
  const P = [],
    n = Math.min(360, Math.max(90, Math.round(w / 2))),
    t = play ? AU.el.currentTime : 0,
    s = play ? auNear(t) : null;
  let amp = 0;
  if (play && s) {
    const len = Math.round(s.rate * 0.045),
      o = Math.floor((t - s.t0) * s.rate);
    let k = o;
    for (let i = 0; i < len / 2; i++)
      if ((s.pcm[o + i] || 0) <= 0 && (s.pcm[o + i + 1] || 0) > 0) {
        k = o + i;
        break;
      } // starts on a rise, so the trace holds still
    for (let i = 0; i <= n; i++) P.push((s.pcm[k + Math.round((i * len) / n)] || 0) / 127 / AU.scan.top);
  } else if (play) {
    const W = typeof ref.w === 'string' ? ref.w : '',
      d = auDur(ref);
    amp = W && d ? Math.max(0, AU64.indexOf(W[Math.min(W.length - 1, Math.floor((t / d) * W.length))])) / 63 : 0.3;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      P.push(amp * Math.sin(Math.PI * u) * (0.6 * Math.sin(u * 31 + t * 23) + 0.4 * Math.sin(u * 67 - t * 41)));
    }
  } else for (let i = 0; i <= n; i++) P.push(auCalm || !(me && AU.st === 'load') ? 0 : (Math.random() - 0.5) * 0.35);
  const draw = (c2, lw) => {
    x.strokeStyle = c2;
    x.lineWidth = lw;
    x.beginPath();
    P.forEach((v, i) => {
      const X = (i * w) / n,
        Y = mid - v * (mid - 5);
      i ? x.lineTo(X, Y) : x.moveTo(X, Y);
    });
    x.stroke();
  };
  const err = me && AU.st === 'err';
  draw(err ? AUC.badhalo : AUC.halo, 5);
  draw(err ? AUC.bad : play ? AUC.live : AUC.rest, 1.6);
}
const AUSAY = { idle: 'STANDBY', load: 'RECEIVING', play: 'PLAYING', pause: 'PAUSED', end: 'END OF TRANSMISSION', err: 'SIGNAL LOST' };
function auPaint() {
  const T = document.querySelectorAll('.aud[data-aid]');
  let seen = false;
  auColours();
  T.forEach(e => {
    const ref = e._ref;
    if (!ref) return;
    const me = AU.id === ref.id,
      st = me ? AU.st : 'idle',
      r = e.getBoundingClientRect();
    if (me && r.bottom > 60 && r.top < innerHeight - 70) seen = true;
    const say = AUSAY[st] + (st === 'load' && auNet() && AU.pct ? ' ' + Math.round(AU.pct * 100) + '%' : ''),
      d = auDur(ref),
      p = auPos(ref),
      q = (s, v) => {
        const n = e.querySelector(s);
        if (n && n.textContent !== v) n.textContent = v;
        return n;
      };
    q('.auds', say);
    q('.audt', auTime(p) + ' / ' + auTime(d));
    const b = e.querySelector('.audp'),
      go = st === 'play';
    if (b) {
      const l = (go ? 'Pause ' : 'Play ') + e.dataset.what;
      if (b.getAttribute('aria-label') !== l) {
        b.setAttribute('aria-label', l);
        b.title = l;
        b.textContent = go ? '❚❚' : '▶';
      }
      b.classList.toggle('on', go);
    }
    const er = e.querySelector('.aude');
    if (er) {
      er.hidden = st !== 'err';
      if (st === 'err') q('.aude', AU.err);
    }
    const w = e.querySelector('.audw');
    if (w) {
      auBars(w, ref);
      w.setAttribute('aria-valuenow', Math.round(p));
      w.setAttribute('aria-valuemax', Math.round(d));
      w.setAttribute('aria-valuetext', auTime(p) + ' of ' + auTime(d));
    }
    const sc = e.querySelector('.audsc');
    if (sc) auScope(sc, ref);
  });
  auMini(!seen && AU.ref && ['play', 'pause', 'load'].includes(AU.st));
}
// a small strip while the mission is off screen, so the recording can always be stopped
function auMini(show) {
  let m = document.getElementById('audmini');
  if (!show) {
    if (m) m.remove();
    return;
  }
  if (!m) {
    m = h(
      'div',
      { id: 'audmini', role: 'group', 'aria-label': 'Recording' },
      h('button', { type: 'button', class: 'audp', on: { click: () => AU.ref && auPlay(AU.ref, AU.label, AU.mid) } }),
      h(
        'button',
        {
          type: 'button',
          class: 'audgo',
          title: 'Go to the mission',
          on: {
            click: () => {
              if ((S.missions || []).some(x => x.id === AU.mid)) {
                S.msel = AU.mid;
                S.tab = 'missions';
                save();
                render();
                const e = document.querySelector('.aud[data-aid="' + AU.id + '"]');
                if (e) e.scrollIntoView({ block: 'center' });
              }
            }
          }
        },
        h('span', {}),
        h('canvas', { 'aria-hidden': 'true' })
      ),
      h('button', {
        type: 'button',
        class: 'audx',
        'aria-label': 'Stop the recording',
        title: 'Stop',
        textContent: '✕',
        on: { click: auStop }
      })
    );
    document.body.append(m);
  }
  const f = document.getElementById('feedbar'),
    b = (f && !f.hidden ? f.offsetHeight : 0) + 'px';
  if (m.style.bottom !== b) m.style.bottom = b;
  const p = m.querySelector('.audp'),
    go = AU.st === 'play',
    l = go ? 'Pause' : 'Play';
  if (p.getAttribute('aria-label') !== l) {
    p.setAttribute('aria-label', l);
    p.textContent = go ? '❚❚' : '▶';
  }
  const s = m.querySelector('span'),
    t = AU.label;
  if (s.textContent !== t) s.textContent = t;
  auBars(m.querySelector('canvas'), AU.ref);
}
function auKick() {
  if (AU.raf) return;
  AU.raf = requestAnimationFrame(function f() {
    AU.raf = 0;
    auPaint();
    if (AU.st === 'play' || AU.st === 'load') AU.raf = requestAnimationFrame(f);
  });
}
addEventListener('resize', auKick);
addEventListener(
  'scroll',
  () => {
    if (AU.ref) auKick();
  },
  { passive: true }
);
// ---- loading a file ----
const AUBUSY = new Map(),
  AUNOTE = new Map();
let AUQ = Promise.resolve(); // by slot: what it is busy with, and what went wrong. One file at a time, the next one waits.
async function auLoad(m, k, file) {
  const key = m.id + k;
  if (!file || AUBUSY.has(key)) return;
  const say = t => {
    AUBUSY.set(key, t);
    const e = document.querySelector('.aud[data-slot="' + key + '"] .audm');
    if (e) e.textContent = t;
  };
  const what = k === 'b' ? 'briefing' : 'debrief',
    first = !AUBUSY.size,
    before = AUQ;
  let bad = '',
    warn = '',
    next;
  AUQ = new Promise(r => {
    next = r;
  });
  say(first ? 'READING FILE…' : 'WAITING FOR THE OTHER FILE…');
  await before;
  try {
    say('READING FILE…');
    if (file.size > AU_MAX)
      throw new Error('That file is ' + auMB(file.size) + '. The limit is ' + auMB(AU_MAX) + '. Save it as MP3 to make it smaller.');
    if (!file.size) throw new Error('That file is empty.');
    const buf = await file.arrayBuffer(),
      type = auKind(new Uint8Array(buf, 0, Math.min(16, buf.byteLength)));
    if (!type) throw new Error('That is not a sound file this page knows. Use MP3, M4A, WAV or OGG.');
    let d = await auLen(buf, type),
      w = '';
    say('SCANNING SIGNAL…');
    try {
      const q = await auPeaks(buf, type, d, p => say('SCANNING SIGNAL… ' + Math.round(p * 100) + '%'));
      w = q.w;
      d = q.d || d;
    } catch (e) {}
    const id = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
    say(auNet() ? 'TRANSMITTING…' : 'FILING…');
    const kept = await auPut(
      id,
      buf,
      type,
      p => say('TRANSMITTING ' + Math.round(p * 100) + '%'),
      () => say('LINK LOST, SENDING IT AGAIN…')
    );
    if (!kept)
      warn = 'This browser would not store the recording. It plays until you close the page. Use “Archive records” now to keep it.';
    const now = (S.missions || []).find(x => x.id === m.id);
    if (!now) throw new Error('The mission was removed meanwhile.');
    const old = auRef(now, k);
    if (old && AU.id === old.id) auStop();
    now.audio = Object.assign({}, now.audio && typeof now.audio === 'object' ? now.audio : {}, {
      [k]: { id, n: String(file.name || what).slice(0, 120), d: Math.round(d * 10) / 10, s: buf.byteLength, t: type, w }
    });
    save();
  } catch (e) {
    bad = (e && e.message) || 'The file could not be read.';
  }
  AUBUSY.delete(key);
  if (bad || warn) AUNOTE.set(key, { t: bad || warn, bad: !!bad });
  next();
  auRedraw(m.id, k);
}
function auRemove(m, k) {
  const r = auRef(m, k);
  if (r && AU.id === r.id) auStop();
  const a = Object.assign({}, m.audio);
  delete a[k];
  if (Object.keys(a).length) m.audio = a;
  else delete m.audio;
  save();
  auRedraw(m.id, k);
}
function auRedraw(mid, k) {
  const e = document.querySelector('.aud[data-slot="' + mid + k + '"]'),
    m = (S.missions || []).find(x => x.id === mid);
  if (e && m) e.replaceWith(audioSlot(m, k));
  auKick();
}
// the slot on a mission sheet
function audioSlot(m, k) {
  const ref = auRef(m, k),
    what = k === 'b' ? 'briefing audio' : 'debrief audio',
    T = k === 'b' ? 'AUDIO LOG · BRIEFING' : 'AUDIO LOG · DEBRIEF',
    edit = auEdit();
  if (!ref && !edit) return '';
  const busy = AUBUSY.has(m.id + k),
    note = AUNOTE.get(m.id + k);
  const inp = edit
    ? h('input', {
        type: 'file',
        accept: 'audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac',
        hidden: true,
        on: {
          change: e => {
            const f = e.target.files[0];
            e.target.value = '';
            start(f);
          }
        }
      })
    : '';
  const start = f => {
      if (!f) return;
      AUNOTE.delete(m.id + k);
      auLoad(m, k, f);
      auRedraw(m.id, k);
    },
    pick = () => inp.click();
  const e = h('div', {
    class: 'aud' + (ref ? '' : ' none'),
    'data-slot': m.id + k,
    role: 'group',
    'aria-label': ref ? what[0].toUpperCase() + what.slice(1) : 'No ' + what + ' yet'
  });
  if (edit) {
    e.addEventListener('dragover', v => {
      if ([...((v.dataTransfer && v.dataTransfer.types) || [])].includes('Files')) {
        v.preventDefault();
        e.classList.add('drop');
      }
    });
    e.addEventListener('dragleave', () => e.classList.remove('drop'));
    e.addEventListener('drop', v => {
      const f = v.dataTransfer && v.dataTransfer.files[0];
      if (!f) return;
      v.preventDefault();
      e.classList.remove('drop');
      start(f);
    });
  }
  e.append(
    h(
      'div',
      { class: 'audh' },
      h('span', { textContent: T }),
      h('span', { class: 'auds', textContent: ref ? 'STANDBY' : busy ? '' : 'NO RECORDING' })
    )
  );
  if (busy) e.append(h('p', { class: 'audm', role: 'status', textContent: AUBUSY.get(m.id + k) }));
  if (ref) {
    e.dataset.aid = ref.id;
    e.dataset.what = what;
    e._ref = ref;
    const lab = (k === 'b' ? 'Briefing' : 'Debrief') + ' · ' + (m.title || 'Untitled');
    const bars = h('canvas', { class: 'audw', tabIndex: 0, role: 'slider', 'aria-label': 'Place in the ' + what, 'aria-valuemin': '0' });
    let drag = false;
    const at = v => {
        const r = bars.getBoundingClientRect();
        return Math.max(0, Math.min(1, (v.clientX - r.left) / r.width));
      },
      mine = () => AU.id === ref.id && ['play', 'pause', 'end'].includes(AU.st);
    bars.addEventListener('pointerdown', v => {
      drag = true;
      try {
        bars.setPointerCapture(v.pointerId);
      } catch (x) {}
      if (mine()) auSeek(at(v));
      else auPlay(ref, lab, m.id, at(v));
    });
    bars.addEventListener('pointermove', v => {
      if (drag && mine()) auSeek(at(v));
    });
    ['pointerup', 'pointercancel'].forEach(n =>
      bars.addEventListener(n, () => {
        drag = false;
      })
    );
    bars.addEventListener('keydown', v => {
      const d = auDur(ref) || 1,
        s = { ArrowRight: 5, ArrowLeft: -5, PageUp: 30, PageDown: -30 }[v.key];
      if (v.key === ' ' || v.key === 'Enter') {
        v.preventDefault();
        auPlay(ref, lab, m.id);
        return;
      }
      if (!mine() || (!s && v.key !== 'Home' && v.key !== 'End')) return;
      v.preventDefault();
      auSeek(v.key === 'Home' ? 0 : v.key === 'End' ? 0.999 : (auPos(ref) + s) / d);
    });
    const rm = h('button', {
      type: 'button',
      textContent: 'Remove',
      on: {
        click: () => {
          if (rm._sure) {
            auRemove(m, k);
            return;
          }
          rm._sure = true;
          rm.textContent = 'Remove it?';
          rm.classList.add('danger');
          setTimeout(() => {
            rm._sure = false;
            rm.textContent = 'Remove';
            rm.classList.remove('danger');
          }, 4000);
        }
      }
    });
    e.append(
      h('canvas', { class: 'audsc', 'aria-hidden': 'true' }),
      h(
        'div',
        { class: 'audr' },
        h('button', {
          type: 'button',
          class: 'audp',
          'aria-label': 'Play ' + what,
          title: 'Play ' + what,
          textContent: '▶',
          on: { click: () => auPlay(ref, lab, m.id) }
        }),
        bars
      ),
      h('p', { class: 'aude', role: 'alert', hidden: true }),
      h(
        'div',
        { class: 'audf' },
        h('span', { class: 'audt', textContent: '0:00 / ' + auTime(ref.d) }),
        h('span', { class: 'audn', textContent: typeof ref.n === 'string' ? ref.n : '' }),
        edit && !busy ? h('span', { class: 'audb' }, h('button', { type: 'button', textContent: 'Replace', on: { click: pick } }), rm) : ''
      )
    );
    requestAnimationFrame(auPaint);
  } else if (!busy)
    e.append(
      h(
        'div',
        { class: 'audf' },
        h('button', { type: 'button', textContent: '+ Load ' + what, on: { click: pick } }),
        h('span', { class: 'hint', textContent: 'MP3 works on every device. Up to ' + auMB(AU_MAX) + '.' })
      )
    );
  if (note && note.t) e.append(h('p', { class: 'aude' + (note.bad ? '' : ' warn'), role: 'alert', textContent: note.t }));
  if (edit) e.append(inp);
  return e;
}
// ---- archive and restore ----
const auIds = ms => {
  const o = new Set();
  (ms || []).forEach(m =>
    ['b', 'd'].forEach(k => {
      const r = auRef(m, k);
      if (r) o.add(r.id);
    })
  );
  return [...o];
};
const auB64 = b =>
  new Promise((ok, no) => {
    const f = new FileReader();
    f.onload = () => ok(String(f.result).split(',')[1] || '');
    f.onerror = () => no(f.error);
    f.readAsDataURL(new Blob([b]));
  });
// the campaign as archive text, recordings included as far as they fit
async function auArchive(st) {
  const o = {},
    ids = auIds(st.missions);
  let sum = 0,
    left = 0;
  for (const [i, id] of ids.entries()) {
    try {
      msg('Archiving recording ' + (i + 1) + ' of ' + ids.length + '…');
      const g = await auGet(id);
      if (sum + g.b.byteLength > 150 * 1048576) {
        left++;
        continue;
      }
      sum += g.b.byteLength;
      o[id] = { t: g.t, b: await auB64(g.b) };
    } catch (e) {
      left++;
    }
  }
  AU.left = left;
  return JSON.stringify(ids.length ? Object.assign({}, st, { audioFiles: o }) : st, null, 1);
}
const auLeft = () => (AU.left ? ' ' + AU.left + ' recording' + (AU.left === 1 ? ' is' : 's are') + ' not in the file.' : '');
async function auRestore(files, ms) {
  if (!files || typeof files !== 'object') return;
  const ids = auIds(ms).filter(id => files[id] && typeof files[id].b === 'string');
  let bad = 0;
  if (!auEdit()) return;
  for (const [i, id] of ids.entries()) {
    msg('Restoring recording ' + (i + 1) + ' of ' + ids.length + '…');
    try {
      const s = atob(files[id].b),
        u = new Uint8Array(s.length);
      for (let j = 0; j < s.length; j++) u[j] = s.charCodeAt(j);
      const t = auKind(u);
      if (!t || u.length > AU_MAX) throw 0;
      if (!(await auPut(id, u.buffer, t))) bad++;
    } catch (e) {
      bad++;
    }
  }
  if (ids.length)
    msg(
      bad
        ? bad + ' of ' + ids.length + ' recordings could not be restored'
        : 'Records and ' + ids.length + ' recording' + (ids.length === 1 ? '' : 's') + ' restored'
    );
}
// the single-user page clears recordings no mission has used for two weeks, and all of them with a purge
const auWipe = () => {
  auStop();
  AUMEM.clear();
  if (!auNet()) auTx('readwrite', s => s.clear()).catch(() => {});
};
async function auSweep() {
  if (auNet() || !('indexedDB' in window)) return;
  try {
    const live = new Set(auIds(S.missions)),
      keys = (await auTx('readonly', s => s.getAllKeys())) || [];
    let g = {};
    try {
      g = JSON.parse(localStorage.getItem('mercAudioOld') || '{}') || {};
    } catch (e) {}
    const n = {},
      now = Date.now();
    for (const k of keys)
      if (!live.has(k)) {
        const t = Number(g[k]) || now;
        if (now - t > 12096e5) await auTx('readwrite', s => s.delete(k));
        else n[k] = t;
      }
    if (Object.keys(n).length || Object.keys(g).length) localStorage.setItem('mercAudioOld', JSON.stringify(n));
  } catch (e) {}
}
setTimeout(auSweep, 15000);
/* ===== end of mission audio ===== */
