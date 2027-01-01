// MUTcE online table for Cloudflare Workers.
// The front door checks the invite link; behind it one Durable Object runs the LAN table's own server.js,
// with its campaign file kept in the Durable Object's storage instead of on disk.
import { DurableObject } from 'cloudflare:workers';
import { makeTable } from './generated/table.js';
import { FILES } from './generated/files.js';

const enc = new TextEncoder();
const AUDIO_ALL = 1024 * 1024 * 1024,
  AUDIO_PART = 1024 * 1024; // all recordings of the table together, and one stored row
const PIECE = 900000; // characters per stored piece; storage values are limited to about 2 MB

const page = (title, text, code) =>
  new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#06120e;color:#cfeee3;font:16px/1.5 ui-monospace,Menlo,Consolas,monospace">
<div style="max-width:30em;padding:24px;border:1px solid #2b5a4c;border-top:4px solid #35c9b0"><div style="color:#35c9b0;letter-spacing:.14em;font-size:12px">COMSTAR · ROM</div>
<h1 style="font-size:22px;margin:6px 0 10px">${title}</h1><p style="margin:0">${text}</p></div></body>`,
    { status: code, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  );

async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function same(a, b) {
  a = String(a);
  b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

export default {
  async fetch(request, env) {
    if (!env.GM_PIN || !env.TABLE_KEY)
      return page('Table not set up', 'The host still has to set GM_PIN and TABLE_KEY. See online/README.md.', 503);
    const url = new URL(request.url),
      cookie = 'mutce_table=' + (await sha('mutce:' + env.TABLE_KEY));
    // The GM's import and export tools carry the table key and GM code themselves.
    if (url.pathname === '/__import' || url.pathname === '/__export') {
      if (!same(request.headers.get('x-table-key') || '', env.TABLE_KEY) || !same(request.headers.get('x-gm-pin') || '', env.GM_PIN))
        return new Response('Wrong table key or GM code.', { status: 403 });
    } else {
      const m = /^\/join\/([^/]+)\/?$/.exec(url.pathname);
      if (m) {
        let key = '';
        try {
          key = decodeURIComponent(m[1]);
        } catch (e) {} // a mangled link
        if (!key || !same(key, env.TABLE_KEY))
          return page('Link not recognised', 'That invite link is not right. Ask your GM to send it again.', 403);
        return new Response(null, {
          status: 302,
          headers: {
            Location: '/',
            'Cache-Control': 'no-store',
            'Set-Cookie': cookie + '; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax'
          }
        });
      }
      if (!(request.headers.get('Cookie') || '').split(/;\s*/).includes(cookie))
        return page('Private table', 'This campaign table is private. Open the invite link your GM sent you, once, on each device.', 401);
    }
    return env.TABLE.get(env.TABLE.idFromName('table')).fetch(request);
  }
};

// A file that is refused is still taken in to its end (and thrown away), so that the answer gets through.
const soak = async req => {
  try {
    let n = 0;
    if (req.body && !req.bodyUsed)
      for (const rd = req.body.getReader(); n < 3e7;) {
        const { done, value } = await rd.read();
        if (done) break;
        n += value.length;
      }
  } catch (e) {}
};
// a short fingerprint of a piece of text, to see whether it changed
const sumOf = s => {
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  return s.length + ':' + (a >>> 0) + ':' + (b >>> 0);
};
// cut where a record starts, if there is one near, so that a text that grows does not move all the cuts behind it
const cut = s => {
  const out = [];
  for (let i = 0; i < s.length || !out.length;) {
    const a = i + Math.floor(PIECE * 0.6),
      b = Math.min(s.length, i + PIECE),
      k = a < b ? s.slice(a, b).indexOf('{"id":"') : -1,
      j = k < 0 ? b : a + k;
    out.push(s.slice(i, j));
    if (j <= i) break;
    i = j;
  }
  return out;
};

export class Table extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ready = ctx.blockConcurrencyWhile(() => this.boot());
  }

  // Files the server reads and writes: page files from the build, campaign data from storage.
  async boot() {
    const mem = new Map(Object.entries(FILES)),
      st = this.ctx.storage,
      saved = new Map([...(await st.list({ prefix: 'f:' }))].map(([k, v]) => [k.slice(2), v.n]));
    const load = async p => {
      const a = await st.list({ prefix: 'c:' + p + '#' }),
        n = saved.get(p) || 0,
        parts = Array.from({ length: n }, (_, i) => a.get('c:' + p + '#' + i));
      return n && parts.every(x => x !== undefined) ? parts.join('') : null;
    };
    // Two months of backups would fill the memory a table is given. They stay in storage; here is only that they exist.
    const isBackup = p => p.startsWith('data/backups/');
    for (const p of saved.keys()) {
      const s = isBackup(p) ? '' : await load(p);
      if (s !== null) mem.set(p, s);
    }
    // Only a campaign that cannot be read needs them: the server then looks for the newest one that can.
    const DB_AT = 'data/campaign.json';
    if (saved.has(DB_AT)) {
      let good = false;
      try {
        good = Array.isArray(JSON.parse(mem.get(DB_AT)).state.pilots);
      } catch (e) {}
      if (!good) {
        if (!mem.has(DB_AT)) mem.set(DB_AT, ''); // pieces of it are missing
        for (const p of [...saved.keys()].filter(isBackup).sort().slice(-10)) mem.set(p, (await load(p)) || '');
      }
    }
    this.backups = () =>
      [...saved.keys()]
        .filter(isBackup)
        .map(p => p.slice(13))
        .sort()
        .reverse();
    this.backup = name => load('data/backups/' + name);
    const keep = p => p.startsWith('data/') && !p.endsWith('.tmp');
    const sums = new Map(); // Cloudflare's free plan allows 100,000 written rows a day, so only the pieces that changed are written
    const store = p => {
      if (!keep(p) || this.frozen) return;
      const parts = cut(mem.get(p)),
        n = parts.length,
        old = saved.get(p) || 0,
        was = sums.get(p) || [],
        now = parts.map(sumOf),
        put = {};
      for (let i = 0; i < n; i++) if (now[i] !== was[i]) put['c:' + p + '#' + i] = parts[i];
      if (Object.keys(put).length) st.put(put);
      if (n !== old) st.put('f:' + p, { n });
      for (let i = n; i < old; i++) st.delete('c:' + p + '#' + i);
      saved.set(p, n);
      sums.set(p, now);
    };
    const drop = p => {
      if (!keep(p) || this.frozen) return;
      const old = saved.get(p) || 0;
      st.delete('f:' + p);
      for (let i = 0; i < old; i++) st.delete('c:' + p + '#' + i);
      saved.delete(p);
      sums.delete(p);
    };
    this.store = (p, s) => {
      mem.set(p, s);
      store(p);
    };
    const nf = p => {
      const e = new Error('ENOENT: no such file ' + p);
      e.code = 'ENOENT';
      return e;
    };
    const fs = {
      promises: { readFile: async p => (isBackup(p) ? await load(p) : fs.readFileSync(p)) },
      mkdirSync() {},
      existsSync: p => mem.has(p),
      readFileSync(p) {
        if (!mem.has(p)) throw nf(p);
        return mem.get(p);
      },
      writeFileSync(p, d) {
        mem.set(p, String(d));
        store(p);
        if (isBackup(p)) mem.set(p, '');
      },
      renameSync(a, b) {
        if (!mem.has(a)) throw nf(a);
        mem.set(b, mem.get(a));
        mem.delete(a);
        store(b);
      },
      copyFileSync(a, b) {
        if (!mem.has(a)) throw nf(a);
        mem.set(b, mem.get(a));
        store(b);
      },
      unlinkSync(p) {
        mem.delete(p);
        drop(p);
      },
      readdirSync(d) {
        const pre = d.replace(/\/$/, '') + '/';
        return [...mem.keys()].filter(k => k.startsWith(pre) && !k.slice(pre.length).includes('/')).map(k => k.slice(pre.length));
      }
    };
    const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
    const mods = {
      fs,
      os: { networkInterfaces: () => ({}) },
      path: { join: (...a) => a.filter(Boolean).join('/').replace(/\/+/g, '/') },
      crypto: {
        randomBytes: n => ({ toString: () => hex(n) }),
        randomInt: n => {
          const lim = Math.floor(4294967296 / n) * n,
            a = new Uint32Array(1);
          do crypto.getRandomValues(a);
          while (a[0] >= lim);
          return a[0] % n;
        }
      },
      http: {
        createServer: fn => {
          this.handler = fn;
          return {
            on() {},
            listen(p, h, cb) {
              if (cb) cb();
            }
          };
        }
      }
    };
    const si = (f, t) => {
        const id = setInterval(f, t);
        return {
          id,
          unref() {
            return this;
          }
        };
      },
      ci = x => {
        if (x) clearInterval(x.id);
      };
    const log = {
      log: (...a) => {
        const s = a.join(' ');
        if (!/GM code|Players open|This machine|Type the whole/.test(s)) console.log(s);
      },
      error: (...a) => console.error(...a)
    }; // never log the GM code
    const proc = { env: { GM_PIN: this.env.GM_PIN, DATA_DIR: 'data', PORT: '0' }, on() {}, exit() {} };
    const t = makeTable(n => mods[n], proc, { concat: a => ({ toString: () => a.join('') }) }, '', si, ci, log);
    this.handlerDb = t.db;
    this.audio = t.audio;
    this.sql = this.ctx.storage.sql;
    if (this.audio) {
      // mission audio is binary and large, so it has tables of its own instead of the pretend disk
      this.sql.exec('CREATE TABLE IF NOT EXISTS aum (id TEXT PRIMARY KEY, t TEXT NOT NULL, s INTEGER NOT NULL, gone INTEGER NOT NULL)');
      this.sql.exec('CREATE TABLE IF NOT EXISTS au (id TEXT NOT NULL, i INTEGER NOT NULL, v BLOB NOT NULL, PRIMARY KEY (id, i))');
    }
  }

  // ---------- mission audio: the checks are the LAN table's own, only the storing differs ----------
  audioDrop(id) {
    this.sql.exec('DELETE FROM au WHERE id = ?', id);
    this.sql.exec('DELETE FROM aum WHERE id = ?', id);
  }
  // Recordings no mission uses are marked, and dropped two weeks later, or sooner when their room is needed.
  audioSweep(need) {
    const live = this.audio.ids(),
      now = Date.now(),
      old = [];
    let sum = 0;
    this.sql
      .exec('SELECT id, s, gone FROM aum')
      .toArray()
      .forEach(r => {
        if (live.has(r.id)) {
          if (r.gone) this.sql.exec('UPDATE aum SET gone = 0 WHERE id = ?', r.id);
          sum += r.s;
          return;
        }
        if (!r.gone) this.sql.exec('UPDATE aum SET gone = ? WHERE id = ?', now, r.id);
        else if (now - r.gone > this.audio.keep) {
          this.audioDrop(r.id);
          return;
        }
        sum += r.s;
        old.push([r.gone || now, r.id, r.s]);
      });
    old.sort((a, b) => a[0] - b[0]);
    while (need && sum + need > AUDIO_ALL && old.length) {
      const o = old.shift();
      this.audioDrop(o[1]);
      sum -= o[2];
    }
    return sum;
  }
  async audioFetch(request, url) {
    const A = this.audio,
      no = (status, error) =>
        new Response(JSON.stringify({ error }), {
          status,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
        });
    const me = A.who(request.headers.get('x-token') || url.searchParams.get('token') || '');
    if (!me) {
      await soak(request);
      return no(401, 'Not signed in.');
    }
    if (request.method === 'POST') {
      if (me.role !== 'gm') {
        await soak(request);
        return no(403, 'Only the GM can load audio.');
      }
      const id = url.searchParams.get('id') || '',
        big = 'A recording can be at most ' + A.max / 1048576 + ' MB.';
      if (!A.id(id)) {
        await soak(request);
        return no(400, 'Bad recording number.');
      }
      if (Number(request.headers.get('content-length') || 0) > A.max) return no(413, big);
      const parts = [];
      let n = 0;
      if (request.body)
        for (const rd = request.body.getReader(); ;) {
          const { done, value } = await rd.read();
          if (done) break;
          n += value.length;
          if (n > A.max) {
            rd.cancel().catch(() => {});
            return no(413, big);
          }
          parts.push(value);
        }
      const u = new Uint8Array(n);
      let o = 0;
      parts.forEach(p => {
        u.set(p, o);
        o += p.length;
      });
      parts.length = 0;
      const t = n > 16 ? A.kind(u) : '',
        was = this.sql.exec('SELECT s FROM aum WHERE id = ?', id).toArray()[0],
        ok = () =>
          new Response(JSON.stringify({ ok: true, t }), {
            headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
          });
      if (!t) return no(415, 'That is not a sound file. Use MP3, M4A, WAV or OGG.');
      if (was) return was.s === n ? ok() : no(409, 'That recording number is taken.');
      if (this.audioSweep(n) + n > AUDIO_ALL)
        return no(507, 'The table has no room for more audio (' + AUDIO_ALL / 1073741824 + ' GB). Remove a recording first.');
      try {
        this.ctx.storage.transactionSync(() => {
          for (let i = 0; i * AUDIO_PART < n; i++)
            this.sql.exec('INSERT INTO au (id, i, v) VALUES (?, ?, ?)', id, i, u.slice(i * AUDIO_PART, (i + 1) * AUDIO_PART).buffer);
          this.sql.exec('INSERT INTO aum (id, t, s, gone) VALUES (?, ?, ?, ?)', id, t, n, Date.now());
        });
      } catch (e) {
        console.error('Audio not saved: ' + e.message);
        return no(507, 'The table could not store the recording.');
      }
      return ok();
    }
    const id = url.pathname.slice(11),
      r =
        request.method === 'GET' && A.id(id) && (me.role === 'gm' || A.ids().has(id))
          ? this.sql.exec('SELECT t, s FROM aum WHERE id = ?', id).toArray()[0]
          : null;
    if (!r) return no(404, 'No such recording.');
    const g = A.range(request.headers.get('range'), r.s),
      H = {
        'Content-Type': r.t,
        'X-Content-Type-Options': 'nosniff',
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'private, max-age=31536000, immutable'
      };
    if (g === false) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + r.s } });
    const [a, b] = g || [0, r.s - 1],
      sql = this.sql;
    let i = Math.floor(a / AUDIO_PART);
    if (g) H['Content-Range'] = 'bytes ' + a + '-' + b + '/' + r.s;
    // one part at a time, so a long recording never sits in memory whole
    const body = new ReadableStream({
      pull(c) {
        if (i * AUDIO_PART > b) return c.close();
        const row = sql.exec('SELECT v FROM au WHERE id = ? AND i = ?', id, i).toArray()[0];
        if (!row) return c.error(new Error('gone'));
        const v = new Uint8Array(row.v),
          s = i * AUDIO_PART;
        c.enqueue(v.subarray(Math.max(0, a - s), Math.min(v.length, b - s + 1)));
        i++;
      }
    });
    return new Response(body.pipeThrough(new FixedLengthStream(b - a + 1)), { status: g ? 206 : 200, headers: H });
  }

  async fetch(request) {
    await this.ready;
    const url = new URL(request.url);
    if (url.pathname === '/__export' && url.searchParams.has('backups'))
      return new Response(this.backups().join('\n') + '\n', {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    if (url.pathname === '/__export' && url.searchParams.has('backup')) {
      const name = url.searchParams.get('backup'),
        s = this.backups().includes(name) ? await this.backup(name) : null;
      if (s === null) return new Response('No such backup.', { status: 404 });
      return new Response(s, {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': 'attachment; filename="' + name + '"',
          'Cache-Control': 'no-store'
        }
      });
    }
    if (url.pathname === '/__export')
      return new Response(JSON.stringify(this.handlerDb()), {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': 'attachment; filename="campaign.json"',
          'Cache-Control': 'no-store'
        }
      });
    if (url.pathname === '/__import') {
      if (request.method !== 'POST') return new Response('POST a campaign.json file.', { status: 405 });
      let d;
      try {
        d = JSON.parse(await request.text());
      } catch (e) {
        return new Response('That is not a readable campaign.json file.', { status: 400 });
      }
      if (!d || !d.state || !Array.isArray(d.state.pilots)) return new Response('That file is not a MUTcE campaign.', { status: 400 });
      this.store('data/campaign.json', JSON.stringify(d));
      this.frozen = true; // the running table must not save over the imported campaign
      await this.ctx.storage.sync();
      setTimeout(() => this.ctx.abort('campaign replaced'), 100); // restart: the next request loads the imported campaign
      return new Response('Campaign imported. Everyone reloads the page and signs in again.', { status: 200 });
    }
    if (this.frozen) return new Response('The table is restarting. Reload in a moment.', { status: 503, headers: { 'Retry-After': '2' } });
    if (this.audio && (url.pathname === '/api/audio' || url.pathname.startsWith('/api/audio/'))) return this.audioFetch(request, url);
    const headers = {};
    request.headers.forEach((v, k) => {
      headers[k] = v;
    });
    const text = request.method === 'GET' || request.method === 'HEAD' ? null : await request.text();
    return new Promise(resolve => {
      const on = {};
      let status = 200,
        hd = {},
        ctrl = null,
        closed = false;
      const fire = k =>
        (on[k] || []).forEach(f => {
          try {
            f();
          } catch (e) {}
        });
      const req = {
        method: request.method,
        url: url.pathname + url.search,
        headers,
        socket: { remoteAddress: headers['cf-connecting-ip'] || '?' },
        resume() {},
        destroy() {
          closed = true;
        },
        on(k, f) {
          (on[k] = on[k] || []).push(f);
          if (k === 'end')
            Promise.resolve().then(() => {
              if (closed) return;
              if (text) (on.data || []).forEach(x => x(text));
              f();
            });
          return req;
        }
      };
      const res = {
        writeHead(c, h) {
          status = c;
          hd = Object.assign({}, h);
          delete hd.Connection;
          if (/event-stream/.test(hd['Content-Type'] || ''))
            resolve(
              new Response(
                new ReadableStream(
                  {
                    start(c) {
                      ctrl = c;
                    },
                    cancel() {
                      ctrl = null;
                      fire('close');
                    }
                  },
                  new ByteLengthQueuingStrategy({ highWaterMark: 65536 })
                ),
                { status, headers: hd }
              )
            );
          this.headersSent = true;
        },
        get writableLength() {
          return ctrl ? Math.max(0, 65536 - ctrl.desiredSize) : 0;
        }, // what a device has not taken yet
        destroy() {
          if (ctrl) {
            try {
              ctrl.error(new Error('stalled'));
            } catch (e) {}
            ctrl = null;
            fire('close');
          } else resolve(new Response('Table error', { status: 500 }));
        },
        write(s) {
          if (ctrl)
            try {
              ctrl.enqueue(enc.encode(s));
            } catch (e) {
              ctrl = null;
              fire('close');
            }
          return true;
        },
        end(s) {
          if (ctrl) {
            try {
              if (s) ctrl.enqueue(enc.encode(s));
              ctrl.close();
            } catch (e) {}
            ctrl = null;
            return;
          }
          resolve(new Response(s == null ? '' : s, { status, headers: hd }));
        }
      };
      try {
        this.handler(req, res);
      } catch (e) {
        resolve(new Response('Table error: ' + e.message, { status: 500 }));
      }
    });
  }
}
