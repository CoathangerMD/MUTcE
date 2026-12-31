// The travel planner: what it shows, and its route against a second, plain search written here.
'use strict';
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const { ROOT, chromium } = require('./lib/tables.js');
test('travel planner', { skip: !chromium && 'Playwright is not installed' }, async t => {
  // the atlas keeps its functions to itself, so this test opens a copy of the page with a door in it
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mutce-')),
    html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'),
    at = /return \{\s*mount\(host\) \{/;
  assert.equal(html.split(at).length, 2);
  fs.writeFileSync(
    path.join(dir, 'index.html'),
    html.replace(at, () => 'window.T = {RT,RTRIP,RTCH,RTCLAN,RTHID,RTON,SYS,V,PHASES};' + html.match(at)[0])
  );
  const b = await chromium.launch(),
    c = await b.newContext({ viewport: { width: 1200, height: 900 } }),
    p = await c.newPage(),
    errors = [];
  t.after(async () => {
    await b.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + path.join(dir, 'index.html'));
  await p.locator('#tabs button', { hasText: 'Star Atlas' }).click();
  await p.click('[data-rt="open"]');
  const pick = async (id, v) => {
      await p.fill(id, v);
      await p.press(id, 'Enter');
    },
    out = () => p.locator('#rt-o').innerText(),
    go = async (a, z) => {
      await pick('#rt-a', a);
      await pick('#rt-b2', z);
      return out();
    };
  // cheapest route by the planner's own terms: hours to charge at each stop, then distance; Clan stops only when there is no other way
  const check = (a, z) =>
    p.evaluate(
      ([a, z]) => {
        const { RT, RTRIP, RTCH, RTCLAN, RTHID, SYS } = T;
        if (a) {
          RT.a = a;
          RT.b = z;
        }
        const r = RTRIP();
        if (r.err) return { err: r.err };
        const A = r.a,
          Z = r.b,
          dist = (x, y) => Math.hypot(x.sx - y.sx, x.sy - y.sy),
          rg = s => s.rg || 'is';
        const N = SYS.filter(s => s === A || s === Z || (s.rc && !RTHID(s) && (T.RTON(s) || rg(s) === rg(A) || rg(s) === rg(Z)))),
          D = new Map([[A, 0]]),
          done = new Set(),
          far = (x, y) => (x.far && x.far.s === y && x.far.d <= 60) || (y.far && y.far.s === x && y.far.d <= 60);
        const step = (u, v) => {
          const d = dist(u, v);
          if (d > 30 && !far(u, v)) return Infinity;
          return (u === A ? 0 : RT.cc ? 10 : RTCH(u).h) + (d > 30 ? 176 : 0) + d * 0.001 + (RT.av && v !== Z && RTCLAN(v) ? 1e6 : 0);
        };
        for (;;) {
          let u = null,
            m = Infinity;
          for (const [s, d] of D)
            if (!done.has(s) && d < m) {
              u = s;
              m = d;
            }
          if (!u || u === Z) break;
          done.add(u);
          for (const v of N)
            if (!done.has(v)) {
              const x = m + step(u, v);
              if (x < (D.get(v) ?? Infinity)) D.set(v, x);
            }
        }
        let cost = 0,
          ly = 0;
        for (let i = 1; i < r.P.length; i++) {
          cost += step(r.P[i - 1], r.P[i]);
          ly += dist(r.P[i - 1], r.P[i]);
        }
        return {
          cost,
          best: D.get(Z),
          ly,
          r: { ly: r.ly, t: r.t, burn: r.burn, wait: r.wait, jumps: r.jumps, clan: r.clan },
          stops: r.P.map(s => s.n),
          hidden: r.P.slice(1, -1).some(RTHID),
          deep: r.L.filter(l => l.k === 'deep').length,
          sum: r.L.reduce((x, l) => x + l.d, 0)
        };
      },
      [a, z]
    );
  const good = (k, n) => {
    assert.ok(Math.abs(k.cost - k.best) < 0.01, n + ': ' + k.cost + ' against ' + k.best);
    assert.ok(Math.abs(k.ly - k.r.ly) < 0.01);
    assert.ok(Math.abs(k.sum - k.r.t) < 1e-6 && Math.abs(k.r.burn + k.r.wait - k.r.t) < 1e-6);
    assert.equal(k.r.jumps, k.stops.length - 1 + k.deep);
    assert.equal(k.hidden, false);
  };

  await t.test('a trip as shown: jumps, charging, days and dates add up', async () => {
    const s = await go('Terra', 'Tharkad'),
      days = +/^(\d+) days/.exec(s)[1],
      jumps = +/(\d+) jumps/.exec(s)[1],
      ly = [...s.matchAll(/Jump to .*?, ([\d.]+) ly/g)].map(m => +m[1]);
    assert.match(s, /Terra to Tharkad/);
    assert.equal(ly.length, jumps);
    assert.ok(ly.every(x => x > 0 && x <= 30));
    assert.ok(Math.abs(ly.reduce((x, y) => x + y) - +/([\d.]+) light years/.exec(s)[1]) < 1);
    for (const [, h, d, sail, off] of s.matchAll(/Charge (\d+) hours \(([\d.]+) days\) instead of (\d+): .*?(\d+)% off/g)) {
      assert.equal(+h, Math.round((sail * (100 - off)) / 100));
      assert.ok(Math.abs(h / 24 - d) <= 0.06);
      assert.ok([75, 66, 40, 25].includes(+off));
    }
    const [, burn, wait] = /([\d.]+) days under thrust, ([\d.]+) days charging/.exec(s);
    assert.equal(days, Math.ceil(+burn + +wait - 0.1));
    assert.match(s, /Lift off from Terra\s+Burn to the jump point, 9\.1 days at 1 g/); // about nine days from Terra to Sol's jump point, as published
  });
  await t.test('the start date moves the arrival', async () => {
    await p.locator('#rt-d').fill('3049-12-30');
    await p.locator('#rt-d').dispatchEvent('change');
    const s = await go('Galatea', 'Outreach'),
      n = +/^(\d+) days/.exec(s)[1];
    assert.match(s, /30 Dec 3049/);
    const d = new Date(Date.UTC(3049, 11, 29 + n));
    assert.ok(
      s.includes(
        'Arrives ' + d.getUTCDate() + ' ' + d.toLocaleString('en', { month: 'short', timeZone: 'UTC' }) + ' ' + d.getUTCFullYear()
      ),
      s.slice(0, 120)
    );
  });
  await t.test('swap, same system, unknown name, no route', async () => {
    await p.click('[data-rt="swap"]');
    assert.match(await out(), /Outreach II to Galatea VI/);
    assert.match(await go('Terra', 'Terra'), /No jump needed/);
    await p.fill('#rt-a', 'Zzzzqq');
    assert.match(await p.locator('#rt-la').innerText(), /No system or world/);
    await p.press('#rt-a', 'Escape');
    assert.equal(await p.inputValue('#rt-a'), 'Sol');
    assert.match(await go('Terra', 'Strana Mechty'), /No route/);
  });
  await t.test('jump point only leaves the burns out; a command circuit is faster', async () => {
    const day = s => +/^(\d+) day/.exec(s)[1],
      a = day(await go('Galatea', 'Outreach'));
    await p.locator('#rt-cc').check();
    const s = await out();
    assert.match(s, /changing ships/);
    assert.ok(day(s) < a);
    good(await check(), 'command circuit');
    await p.locator('#rt-cc').uncheck();
    await p.locator('#rt-pa').selectOption('-');
    await p.locator('#rt-pb').selectOption('-');
    assert.match(await out(), /0\.0 days under thrust/);
  });
  await t.test('the same route as a second search, for 30 trips', async () => {
    const N = await p.evaluate(() => T.SYS.filter(s => s.rc && !T.RTHID(s) && (s.rg || 'is') === 'is').map(s => s.n));
    let n = 0,
      x = 7;
    for (let i = 0; i < 30; i++) {
      const r = () => N[(x = (x * 48271) % 2147483647) % N.length],
        a = r(),
        z = r(),
        k = await check(a, z);
      if (!k.err) {
        good(k, a + ' to ' + z);
        n++;
      }
    }
    assert.ok(n >= 20, n + ' trips had a route');
  });
  await t.test('a lone system is reached through a stop in deep space', async () => {
    const f = await p.evaluate(() => {
      const s = T.SYS.find(s => s.rc && s.far && s.far.d > 30 && s.far.d <= 60 && !T.RTHID(s) && !T.RTHID(s.far.s) && s.far.s.rc);
      return s && [s.far.s.n, s.n];
    });
    assert.ok(f);
    const k = await check(...f);
    good(k, f.join(' to '));
    assert.ok(k.deep >= 1);
  });
  await t.test('Clan space is avoided when it can be', async () => {
    const r = await p.evaluate(() => {
      const { RT, RTRIP, RTCLAN, V, SYS } = T,
        was = V.ph;
      let hit = null;
      V.ph = T.PHASES.findIndex(x => /3052/.test(x.b || x.t));
      RT.pa = RT.pb = '';
      const L = SYS.filter(
        s => s.rc && !RTCLAN(s) && (s.rg || 'is') === 'is' && SYS.some(q => RTCLAN(q) && Math.hypot(q.sx - s.sx, q.sy - s.sy) < 30)
      );
      for (let i = 0; i < L.length && !hit; i++)
        for (let j = i + 1; j < L.length; j += 5) {
          RT.a = L[i].n;
          RT.b = L[j].n;
          RT.av = false;
          const x = RTRIP(),
            n = x.clan;
          if (!n) continue;
          RT.av = true;
          if (RTRIP().clan === 0) {
            hit = [L[i].n, L[j].n, n];
            break;
          }
        }
      return { hit, ph: V.ph };
    });
    assert.ok(r.ph >= 0 && r.hit, 'a trip that goes through Clan space, and has a way around');
    good(await check(r.hit[0], r.hit[1]), 'around Clan space');
  });
  await t.test('the trip is still there after a reload', async () => {
    await p.reload();
    await p.locator('#tabs button', { hasText: 'Star Atlas' }).click();
    await go('Galatea', 'Outreach');
    await p.reload();
    await p.locator('#tabs button', { hasText: 'Star Atlas' }).click();
    assert.match(await out(), /Galatea VI to Outreach II/);
  });
  assert.deepEqual(errors, []);
});
