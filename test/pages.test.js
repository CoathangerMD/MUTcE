// The single-user page in a real browser. Needs Playwright (npm i -g playwright, or in this folder); skipped without it.
'use strict';
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
let chromium = null;
try {
  chromium = require('playwright').chromium;
} catch (e) {}
const URL_ = 'file://' + path.join(__dirname, '..', 'index.html');

test('single-user page', { skip: !chromium && 'Playwright is not installed' }, async t => {
  const b = await chromium.launch(),
    c = await b.newContext({ viewport: { width: 1200, height: 900 } }),
    p = await c.newPage(),
    errors = [];
  t.after(() => b.close());
  p.on('pageerror', e => errors.push(e.message));
  p.on('dialog', d => d.accept());
  await p.goto(URL_);
  const tab = n => p.locator('#tabs button', { hasText: n }).first();

  await t.test('every tab draws', async () => {
    for (const n of ['Personnel', 'Unit Dossier', 'Combat Ledger', 'Operations', 'Intel', 'Star Atlas']) {
      await tab(n).click();
      assert.ok((await p.locator('#app').innerText()).length > 20, n);
    }
  });
  await t.test('the star chart shows systems and finds one', async () => {
    await tab('Star Atlas').click();
    assert.ok((await p.locator('#at-m g[data-s]').count()) > 100);
    assert.ok(await p.evaluate(() => !!document.querySelector('#at-m .at-cb, #at-m path')));
  });
  await t.test('zooming scales the chart at once and draws it anew when the zoom rests', async () => {
    const r = await p.evaluate(async () => {
      const m = document.querySelector('#at-m'),
        b = m.getBoundingClientRect(),
        view = () => m.getAttribute('viewBox'),
        wide = () => +view().split(' ')[2],
        wheel = d =>
          m.dispatchEvent(
            new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: d, clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 })
          );
      const w0 = wide(),
        first = m.firstChild;
      wheel(-100);
      wheel(-100);
      const w1 = wide(),
        same = m.firstChild === first,
        v = view();
      await new Promise(r => setTimeout(r, 500));
      const redrawn = m.firstChild !== first,
        still = view() === v;
      return { w0, w1, same, redrawn, still };
    });
    assert.ok(r.w1 < r.w0 * 0.7, r.w0 + ' to ' + r.w1);
    assert.deepEqual([r.same, r.redrawn, r.still], [true, true, true]);
    await p.fill('#at-q', 'Outreach');
    await p.press('#at-q', 'Enter');
    await p.evaluate(async () => {
      document.querySelector('#at-m').dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -100 }));
      document.querySelector('#at-sd [data-enter]').click();
      await new Promise(r => setTimeout(r, 400));
    });
    assert.equal(await p.locator('#at-m g[data-s]').count(), 0, 'the chart came back over the system');
    await p.locator('#at-cr [data-go="sec"]').click();
    assert.ok((await p.locator('#at-m g[data-s]').count()) > 20);
  });
  await t.test('an explosion is easy to see: a glowing blast once it is set off, a target before', async () => {
    await p.evaluate(() => {
      const m = (id, lat, radius, dd) => ({
        id,
        sys: 'Melville',
        pl: 'Melville III',
        pv: 2,
        lat,
        lon: 0,
        kind: 'blast',
        name: '',
        note: '',
        radius,
        dd,
        shared: true
      });
      co().campDate = '3050-06-15';
      S.intel = { reports: [], markers: [m('small', 0.6, 5, '3050-01-01'), m('big', 0, 1800, '3050-01-01'), m('plan', -0.6, 5, '')] };
      ATLAS.intelGo(S.intel.markers[1]);
    });
    await p.waitForSelector('#at-m [data-bl="plan"]');
    const look = () =>
      p.evaluate(() =>
        Object.fromEntries(
          [...document.querySelectorAll('#at-m [data-bl]')].map(g => [
            g.dataset.bl,
            { wide: g.querySelector('path').getBBox().width, target: !!g.querySelector('[stroke-dasharray]'), html: g.outerHTML }
          ])
        )
      );
    const a = await look();
    assert.ok(a.small.wide > 40, 'a 5 km blast is ' + a.small.wide + ' wide');
    assert.ok(a.big.wide > a.small.wide * 1.5, 'the radius still counts');
    assert.deepEqual([a.small.target, a.big.target, a.plan.target], [false, false, true]);
    await p.waitForTimeout(400);
    assert.notEqual((await look()).big.html, a.big.html, 'the shock wave runs');
    await p.evaluate(() => {
      delete S.intel;
      save();
    });
  });
  await t.test('all the field tools draw', async () => {
    for (const n of await p.evaluate(() => Object.keys(TOOL_THEME))) assert.ok(n);
    await p.evaluate(() => {
      for (const f of [diceView, hitView, clusterView]) if (!(f() instanceof Node)) throw new Error(f.name);
    });
  });
  await t.test('a pilot and a mission survive a reload', async () => {
    await p.evaluate(() => {
      S.pilots.push(Object.assign(newPilot(), { id: 'tst1', name: 'Test Pilot' }));
      S.sel = 'tst1';
      S.tab = 'pilots';
      save();
      render();
    });
    await p.reload();
    await tab('Personnel').click();
    assert.equal(await p.evaluate(() => S.pilots.find(x => x.id === 'tst1').name), 'Test Pilot');
    assert.match(await p.locator('#app').innerHTML(), /Test Pilot/);
  });
  assert.deepEqual(errors, []);
});

test('the atlas is prepared when it is needed, not with the page', { skip: !chromium && 'Playwright is not installed' }, async t => {
  // a copy of the page that notes when it happens
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mutce-')),
    html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'),
    at = 'const MAKE_ATLAS = () => {';
  assert.equal(html.split(at).length, 2);
  fs.writeFileSync(path.join(dir, 'index.html'), html.replace(at, at + ' window.made = (window.made || 0) + 1;'));
  const b = await chromium.launch(),
    p = await b.newPage(),
    errors = [];
  t.after(async () => {
    await b.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + path.join(dir, 'index.html'));
  const tab = n => p.locator('#tabs button', { hasText: n }).first(),
    made = () => p.evaluate(() => window.made || 0);
  for (const n of ['Unit Dossier', 'Combat Ledger', 'Personnel']) await tab(n).click();
  assert.equal(await made(), 0);
  await tab('Star Atlas').click();
  assert.ok((await p.locator('#at-m g[data-s]').count()) > 100);
  await tab('Personnel').click();
  await tab('Star Atlas').click();
  assert.equal(await made(), 1);
  assert.deepEqual(errors, []);
});

test(
  'a planet being painted waits while the map is closed, and is finished when it is opened again',
  {
    skip: !chromium && 'Playwright is not installed'
  },
  async t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mutce-')),
      html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'),
      at = 'secsync: SECSYNC,';
    assert.equal(html.split(at).length, 2);
    fs.writeFileSync(path.join(dir, 'index.html'), html.replace(at, at + ' PSURF, V,'));
    const b = await chromium.launch(),
      p = await b.newPage(),
      errors = [];
    t.after(async () => {
      await b.close();
      fs.rmSync(dir, { recursive: true, force: true });
    });
    p.on('pageerror', e => errors.push(e.message));
    await p.goto('file://' + path.join(dir, 'index.html'));
    const tab = n => p.locator('#tabs button', { hasText: n }).first().click(),
      ready = () => p.evaluate(() => !!(ATLAS.PSURF.cur(ATLAS.V.sys + '/' + ATLAS.V.pl) || {}).v);
    await tab('Star Atlas');
    await p.fill('#at-q', 'Galatea');
    await p.press('#at-q', 'Enter');
    await p.locator('[data-enter]').first().click();
    // open the planet and leave in the same breath, so that hardly any of it is painted
    await p.locator('#at-sd [data-pr]').first().click();
    await p.evaluate(() => {
      document.querySelector('#at-sd [data-enterp]').click();
      S.tab = 'pers';
      [...document.querySelectorAll('#tabs button')].find(x => x.textContent.startsWith('Personnel')).click();
    });
    await p.waitForTimeout(4000);
    assert.equal(await ready(), false);
    await tab('Star Atlas');
    await p.waitForFunction(() => (ATLAS.PSURF.cur(ATLAS.V.sys + '/' + ATLAS.V.pl) || {}).v, null, { timeout: 20000 });
    assert.deepEqual(errors, []);
  }
);
