// Archive, purge and restore in the single-user page, recordings included.
'use strict';
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const { ROOT, chromium } = require('./lib/tables.js'),
  postings = require('./lib/postings.js');
const wav = () => {
  const n = 8000,
    b = Buffer.alloc(44 + n * 2);
  b.write('RIFF');
  b.writeUInt32LE(36 + n * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(16000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(9000 * Math.sin(i / 5)), 44 + i * 2);
  return b;
};

test('archive and restore', { skip: !chromium && 'Playwright is not installed' }, async t => {
  const b = await chromium.launch(),
    c = await b.newContext({ acceptDownloads: true }),
    p = await c.newPage(),
    errors = [];
  t.after(() => b.close());
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  const state = () =>
    p.evaluate(() => {
      const { pilots, kills, missions, company } = JSON.parse(JSON.stringify(S));
      return { pilots, kills, missions, company };
    });
  const pick = (x, name = 'camp.json') =>
    p.setInputFiles('#imp', { name, mimeType: 'application/json', buffer: Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)) });
  const archive = async () => {
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#exp')]);
    assert.match(d.suggestedFilename(), /^comstar-unit-archive-\d{4}-\d\d-\d\d\.json$/);
    return JSON.parse(fs.readFileSync(await d.path(), 'utf8'));
  };
  const purge = async () => {
    await p.click('#rstb');
    await p.click('#rsy');
    assert.equal(await p.evaluate(() => S.pilots.length + S.missions.length + S.kills.length), 0);
  };
  let full, file;
  await t.test('a campaign with a recording comes back whole after a purge', async () => {
    await p.evaluate(() => {
      S.pilots = [1, 2].map(i =>
        Object.assign(newPilot(), { id: 'p' + i, name: 'Pilot “' + i + '” Ünï', wallet: i * 1000, bio: 'Line\nbreak <b>&' })
      );
      S.kills = [{ id: 'k1', pilotId: 'p1', target: 'Atlas', tons: 100 }];
      S.missions = [{ id: 'm1', title: 'Raid', objectives: [{ text: 'Hold', done: true }], pilots: ['p1'] }];
      co().name = 'Testers';
      co().rules = 'tw';
      save();
      render();
    });
    await p.reload(); // the page fills in what a hand-made campaign leaves out
    await p.evaluate(
      b64 => auLoad(S.missions[0], 'b', new File([Uint8Array.from(atob(b64), x => x.charCodeAt(0))], 'brief.wav')),
      wav().toString('base64')
    );
    full = await state();
    assert.ok(full.missions[0].audio.b.id);
    file = await archive();
    assert.equal(Object.keys(file.audioFiles).length, 1);
    await purge();
    await p.reload();
    assert.equal(await p.evaluate(() => S.pilots.length), 0, 'the purge lasts');
    await pick(file);
    await p.locator('#irm').waitFor();
    assert.match(await p.locator('#ird').innerText(), /camp\.json.*2 personnel files/s);
    assert.equal(await p.evaluate(() => S.pilots.length), 0, 'nothing changes before the confirmation');
    await p.click('#iry');
    await p.waitForFunction(() => /recording restored/.test($('#hm').textContent));
    assert.deepEqual(await state(), full);
    assert.equal(
      await p.evaluate(async id => {
        const g = await auGet(id);
        return auB64(g.b);
      }, full.missions[0].audio.b.id),
      wav().toString('base64'),
      'the sound is the same'
    );
    await p.reload();
    assert.deepEqual(await state(), full);
    assert.equal(await p.evaluate(() => 'audioFiles' in S), false, 'the sound is not kept in the campaign');
  });
  await t.test('abort and Escape change nothing', async () => {
    for (const out of [() => p.click('#irx'), () => p.keyboard.press('Escape')]) {
      await pick({ pilots: [] });
      await p.locator('#irm').waitFor(); // the file is read in the background
      await out();
      assert.equal(await p.locator('#irm').isHidden(), true);
    }
    await p.click('#rstb');
    await p.click('#rsx');
    assert.deepEqual(await state(), full);
  });
  await t.test('a file that is no archive is refused', async () => {
    for (const x of ['not json', '{}', 'null', '[]', '{"pilots":5}', '']) {
      await p.evaluate(() => {
        $('#hm').textContent = '';
      });
      await pick(x);
      await p.waitForFunction(() => /Restoration failed/.test($('#hm').textContent));
      assert.equal(await p.locator('#irm').isHidden(), true);
    }
    assert.deepEqual(await state(), full);
  });
  await t.test('the text archive does the same', async () => {
    await p.click('#bkd summary');
    await p.waitForFunction(() => $('#bk').value.length > 10);
    const s = await p.inputValue('#bk');
    assert.deepEqual(JSON.parse(s).pilots, full.pilots);
    await p.fill('#bk', '{"x":1}');
    await p.click('#bkl');
    assert.match(await p.locator('#bkm').innerText(), /Restoration failed/);
    await p.fill('#bk', JSON.stringify({ ...JSON.parse(s), kills: [] }));
    await p.click('#bkl');
    await p.click('#iry');
    assert.match(await p.locator('#bkm').innerText(), /Records restored/);
    assert.deepEqual(await state(), { ...full, kills: [] });
  });
  await t.test('an older or damaged file is repaired and every tab still draws', async () => {
    await pick({ pilots: [{ id: 'old' }, null, 7, { name: 'no id' }], kills: 'x' });
    await p.click('#iry');
    const s = await state();
    assert.equal(s.pilots.length, 2);
    assert.equal(s.pilots[0].id, 'old');
    assert.ok(s.pilots[1].id && s.pilots[1].name === 'no id', 'a pilot without an id gets one');
    assert.equal(s.pilots[0].gunnery, 4);
    assert.equal(s.pilots[0].injuries.length, 5);
    assert.deepEqual(s.kills, []);
    assert.deepEqual(s.missions, full.missions, 'a file without missions keeps the mission log');
    await pick({ pilots: [{ id: 'old' }], missions: [null, { id: 'm' }, { id: 'n', objectives: 'x', pilots: 3 }], company: 4 });
    await p.click('#iry');
    for (const n of await p.locator('#tabs button').allInnerTexts())
      if (!/Tools/i.test(n)) await p.locator('#tabs button', { hasText: n }).first().click();
  });
  assert.deepEqual(errors, []);
});

test('Local Postings in the single-user page', { skip: !chromium && 'Playwright is not installed' }, async t => {
  const b = await chromium.launch(),
    p = await b.newPage(),
    errors = [];
  t.after(() => b.close());
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  await p.evaluate(() => {
    localStorage.setItem('mutceSoloPostings', '1');
    S.pilots = [
      ['a', 3, 5],
      ['b', 4, 4],
      ['c', 8, 5]
    ].map(([k, g, q]) => Object.assign(newPilot(), { id: 'sj' + k, name: 'sj' + k, gunnery: g, piloting: q }));
    save();
    render();
  });
  const me = k =>
    k === 'gm' ? { role: 'gm', name: 'GM', pilotId: null } : { role: 'player', name: 'sj' + k, pilotId: 'sj' + k, key: 'id_sj' + k };
  await postings(t, {
    act: (k, body) =>
      p.evaluate(
        ([m, x]) => {
          try {
            return { status: 200, view: JSON.parse(JSON.stringify(SOLO.act(m, x))) };
          } catch (e) {
            return { status: e.code || 500, error: e.message };
          }
        },
        [me(k), body]
      ),
    view: k => p.evaluate(m => JSON.parse(JSON.stringify(SOLO.view(m))), me(k))
  });
  await t.test('the tab: switch seats, file a job, and it survives a reload', async () => {
    const tab = p.locator('#tabs button', { hasText: 'Local Postings' });
    await tab.click();
    await p.locator('#sjas select').selectOption('sja');
    assert.ok((await p.locator('#app').innerText()).includes('Roll 59'));
    assert.ok(!(await p.locator('#app').innerText()).includes('Roll 58'), 'another pilot’s secret job');
    const n = await p.evaluate(() => SOLO.view({ role: 'gm' }).jobs.length);
    await p.reload();
    assert.equal(await p.evaluate(() => SOLO.view({ role: 'gm' }).jobs.length), n);
  });
  assert.deepEqual(errors, []);
});
