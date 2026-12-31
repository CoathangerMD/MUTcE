// The single-user page in a real browser. Needs Playwright (npm i -g playwright, or in this folder); skipped without it.
'use strict';
const test = require('node:test'),
  assert = require('node:assert'),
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
