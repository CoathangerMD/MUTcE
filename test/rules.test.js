// Field Tools against the printed tables, in both rules editions. The numbers here are written out from lan/RULES-EDITIONS.md and the books,
// not taken from the page.
'use strict';
const test = require('node:test'),
  assert = require('node:assert'),
  path = require('path');
const { ROOT, chromium } = require('./lib/tables.js');
test('dice rules', { skip: !chromium && 'Playwright is not installed' }, async t => {
  const b = await chromium.launch(),
    p = await b.newPage(),
    errors = [];
  t.after(() => b.close());
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  await p.evaluate(() => {
    S.pilots = [Object.assign(newPilot(), { id: 'x', name: 'X', gunnery: 4, piloting: 5 })];
    S.tab = 'tools';
    S.tool = 'dice';
    save();
    render();
  });
  const edition = e =>
    p.evaluate(e => {
      if (e) co().rules = e;
      else delete co().rules;
      render();
      return edKey();
    }, e);

  await t.test('dice are fair and the odds are right', async () => {
    const n = await p.evaluate(() => {
      const c = [0, 0, 0, 0, 0, 0, 0];
      for (let i = 0; i < 60000; i++) c[dieRoll()]++;
      return c;
    });
    assert.equal(n[0], 0);
    n.slice(1).forEach(x => assert.ok(x > 9400 && x < 10600, String(n)));
    assert.deepEqual(
      await p.evaluate(() => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(chanceOf)),
      [100, 100, 97, 92, 83, 72, 58, 42, 28, 17, 8, 3, 0]
    );
  });
  await t.test('modifiers: movement, heat, range, terrain', async () => {
    assert.deepEqual(
      await p.evaluate(() => [0, 2, 3, 4, 5, 6, 7, 9, 10, 17, 18, 24, 25, 40].map(tmmOf)),
      [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]
    );
    assert.deepEqual(await p.evaluate(() => [0, 7, 8, 12, 13, 16, 17, 23, 24, 30].map(heatMod)), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
    const tot = o =>
      p.evaluate(o => {
        const k = { ...DICE };
        Object.assign(DICE, { range: 'short', mv: null, tm: '', jj: false, woods: null, partial: false, inter: null }, o);
        const r = dmods().total;
        Object.assign(DICE, k);
        return r;
      }, o);
    for (const [o, v] of [
      [{}, 0],
      [{ range: 'medium' }, 2],
      [{ range: 'long' }, 4],
      [{ range: 'extreme' }, 6],
      [{ mv: 'walk' }, 1],
      [{ mv: 'run' }, 2],
      [{ mv: 'jump' }, 3],
      [{ woods: 'light' }, 1],
      [{ woods: 'heavy' }, 2],
      [{ partial: true }, 1],
      [{ jj: true }, 1],
      [{ tm: '4' }, 4],
      [{ range: 'long', mv: 'run', tm: '3', jj: true, woods: 'light', partial: true, inter: 2 }, 14]
    ])
      assert.equal(await tot(o), v, JSON.stringify(o));
  });
  await t.test('hit or miss', async () => {
    const v = r => p.evaluate(r => rollVerdict(r), r);
    assert.match(await v({ a: 3, b: 4, tn: 7, kind: 'gunnery' }), /HIT/);
    assert.match(await v({ a: 3, b: 3, tn: 7, kind: 'gunnery' }), /MISS/);
    assert.match(await v({ a: 1, b: 1, tn: 5, kind: 'piloting' }), /Snake eyes.*FAIL/);
    assert.match(await v({ a: 6, b: 6, tn: 5, kind: 'piloting' }), /Boxcars.*PASS/);
  });
  await t.test('hit location tables', async () => {
    const col = (e, type, dir, lo, hi) =>
      p.evaluate(
        ([type, dir, lo, hi]) => {
          applyRules();
          const o = [];
          for (let n = lo; n <= hi; n++) o.push(hlCode('mech', type, dir, n));
          return o.join(' ');
        },
        [type, dir, lo, hi]
      );
    assert.equal(await edition(), 'core', '2026 Core is the default');
    for (const e of ['core', 'tw']) {
      await edition(e);
      const front = 'CT RA RA RL RT CT LT LL LA LA HD';
      assert.equal(await col(e, 'std', 'front', 2, 12), front);
      assert.equal(await col(e, 'std', 'rear', 2, 12), front);
      assert.equal(await col(e, 'std', 'left', 2, 12), 'LT LL LA LA LL LT CT RT RA RL HD');
      assert.equal(await col(e, 'std', 'right', 2, 12), 'RT RL RA RA RL RT CT LT LA LL HD');
      assert.equal(await col(e, 'punch', 'front', 1, 6), e === 'tw' ? 'LA LT CT RT RA HD' : 'RA RT CT LT LA HD');
      assert.equal(await col(e, 'punch', 'left', 1, 6), 'LT LT CT LA LA HD');
      assert.equal(await col(e, 'punch', 'right', 1, 6), 'RT RT CT RA RA HD');
      assert.equal(await col(e, 'kick', 'front', 1, 6), 'RL RL RL LL LL LL');
      assert.equal(await col(e, 'kick', 'left', 1, 6), 'LL LL LL LL LL LL');
    }
  });
  await t.test('cluster hits table', async () => {
    const T = {
      2: '1 1 1 1 1 1 2 2 2 2 2',
      3: '1 1 1 2 2 2 2 2 3 3 3',
      4: '1 2 2 2 2 3 3 3 3 4 4',
      5: '1 2 2 3 3 3 3 4 4 5 5',
      6: '2 2 3 3 4 4 4 5 5 6 6',
      7: '2 2 3 4 4 4 4 6 6 7 7',
      9: '3 3 4 5 5 5 5 7 7 9 9',
      10: '3 3 4 6 6 6 6 8 8 10 10',
      12: '4 4 5 8 8 8 8 10 10 12 12',
      15: '5 5 6 9 9 9 9 12 12 15 15',
      20: '6 6 9 12 12 12 12 16 16 20 20',
      30: '10 10 12 18 18 18 18 24 24 30 30',
      40: '12 12 18 24 24 24 24 32 32 40 40'
    };
    for (const s of Object.keys(T))
      assert.equal(
        await p.evaluate(s => {
          const o = [];
          for (let r = 2; r <= 12; r++) o.push(clHits(s, r));
          return o.join(' ');
        }, +s),
        T[s],
        'size ' + s
      );
  });
  await t.test('punch and kick, as the page shows them', async () => {
    const show = (e, o) =>
      p.evaluate(
        ([e, o]) => {
          co().rules = e;
          const k = { ...DICE };
          Object.assign(
            DICE,
            { range: 'long', mv: null, tm: '', jj: false, woods: null, partial: false, inter: 2, heat: 0, hard: false },
            o
          );
          const v = diceView();
          document.body.append(v);
          const r = ['Punch', 'Kick'].map(n =>
            parseInt([...v.querySelectorAll('button')].find(x => x.textContent === n).nextSibling.textContent)
          );
          v.remove();
          Object.assign(DICE, k);
          return r;
        },
        [e, o]
      );
    assert.deepEqual(await show('core', {}), [4, 4]);
    assert.deepEqual(await show('tw', {}), [5, 3]); // Piloting 5; range and what lies between do not count
    assert.deepEqual(await show('core', { partial: true, mv: 'run' }), [6, 7]);
    assert.deepEqual(await show('tw', { partial: true, mv: 'run' }), [8, 6]);
  });
  await t.test('charge and death from above', async () => {
    const ph = (e, kind, o) =>
      p.evaluate(
        ([e, kind, o]) => {
          co().rules = e;
          const D = PH[kind],
            k = { ...D };
          Object.assign(D, o);
          const el = physPanel(kind, () => S.pilots[0]).el,
            tn = +el.querySelector('.dtn').textContent,
            m = /target takes (\d+).*You take (\d+)/i.exec(el.textContent);
          Object.assign(D, k);
          return [tn, m && +m[1], m && +m[2]];
        },
        [e, kind, o]
      );
    const c = { tp: 4, tm: '2', mv: 'run', tons: 65, ttons: 80, hexes: 6 }; // 5 + (5-4) + ran 2 + target 2
    assert.deepEqual(await ph('tw', 'charge', c), [10, 39, 8]);
    assert.deepEqual(await ph('core', 'charge', c), [10, 52, 8]); // 6.5 x 6 = 39; 13 x (3+1) = 52, counting the 7th hex
    assert.equal((await ph('tw', 'charge', { ...c, partial: true }))[0], 11);
    assert.equal((await ph('core', 'charge', { ...c, partial: true }))[0], 10);
    assert.equal((await ph('tw', 'charge', { ...c, tp: 6, imm: true }))[0], 4);
    assert.equal((await ph('core', 'charge', { ...c, tp: 6, imm: true }))[0], 6); // immobile: 2026 counts it as Piloting 4
    assert.deepEqual(await ph('core', 'dfa', { tp: 5, tons: 55 }), [8, 17, 11]);
    assert.equal((await ph('tw', 'dfa', { tp: 5, prone: true }))[0], 6);
  });
  await t.test('piloting skill rolls', async () => {
    const psr = (e, o) =>
      p.evaluate(
        ([e, o]) => {
          co().rules = e;
          const k = { ...PSR };
          Object.assign(PSR, { legs: {} }, o);
          const r = psrCalc(S.pilots[0]);
          Object.assign(PSR, k);
          return r.auto.length ? 'fall' : r.T - 5;
        },
        [e, o]
      );
    for (const [n, o, core, tw] of [
      ['nothing', {}, 0, 0],
      ['20 damage', { dmg20: true }, 1, 1],
      ['gyro hit', { gyro: 'hit' }, 2, 3],
      ['gyro destroyed', { gyro: 'dead' }, 'fall', 'fall'],
      ['hip', { legs: { L: { hip: true } } }, 1, 2],
      ['hip, upper and lower leg', { legs: { L: { hip: true, ul: true, ll: true } } }, 3, 2],
      ['foot', { legs: { R: { ft: true } } }, 0, 1],
      ['leg gone', { legs: { R: { gone: true, hip: true } } }, 4, 5],
      ['leg lost now', { legNow: true }, 'fall', 'fall'],
      ['was charged', { charged: true }, 2, 2],
      ['made a charge', { madeCharge: true }, 2, 2],
      ['made a DFA', { madeDfa: true }, 2, 4],
      ['missed a DFA', { dfaFail: true }, 'fall', 'fall'],
      ['standing up', { stand: true }, -1, 0],
      ['depth 1 water', { water: 'd1' }, 0, -1],
      ['depth 3 water', { water: 'd3' }, 0, 1],
      ['shutdown', { shut: true }, 0, 3],
      ['warrior, 1 level', { protect: true, levels: 1 }, 1, 0],
      ['warrior, 3 levels, 20 damage', { protect: true, levels: 3, dmg20: true }, 3, 3],
      ['warrior, gyro gone', { protect: true, gyro: 'dead' }, 0, 6]
    ]) {
      assert.equal(await psr('core', o), core, n + ', 2026');
      assert.equal(await psr('tw', o), tw, n + ', Total Warfare');
    }
  });
  await t.test('the roll button rolls and the switch is remembered', async () => {
    await edition('core');
    await p.locator('#app button', { hasText: 'Roll Gunnery' }).click();
    await p.waitForFunction(() => DICE.last && DICE.last.kind === 'gunnery');
    const r = await p.evaluate(() => DICE.last);
    assert.equal(r.tn, 4);
    assert.match(await p.locator('#app .dverdict').first().innerText(), r.a + r.b >= 4 ? /HIT/ : /MISS/);
    await p.locator('#app button', { hasText: /RULES/i }).click();
    await p.reload();
    assert.equal(await p.evaluate(() => edKey()), 'tw');
  });
  assert.deepEqual(errors, []);
});
