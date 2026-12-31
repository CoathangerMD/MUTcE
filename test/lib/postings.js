// Local Postings, the same rules put to every version: the LAN server, the online table and the single-user page.
// act(who, body) gives { status, view, error }; view(who) gives what that seat sees. Seats: gm, a (Gunnery 3), b (Gunnery 4), c (Gunnery 8).
'use strict';
const assert = require('node:assert');
module.exports = async function postings(t, { act, view }) {
  const ok = async (who, b) => {
    const r = await act(who, b);
    assert.equal(r.status, 200, b.act + ': ' + r.error);
    return r.view;
  };
  const no = async (code, who, b) => {
    const r = await act(who, b);
    assert.equal(r.status, code, b.act + ' by ' + who + ' should be refused with ' + code + ', got ' + r.status + ' ' + (r.error || ''));
  };
  const job = async title => (await view('gm')).jobs.find(j => j.title === title);
  const file = async (who, title, more) => {
    await ok(who, { act: 'submit', title, plan: 'Go in quietly', ...more });
    return job(title);
  };
  const week = async () => ok('gm', { act: 'week', from: (await view('gm')).week });

  await t.test('a secret job is seen by its player and the GM only', async () => {
    await no(400, 'a', { act: 'submit', title: 'No plan' });
    await no(403, 'gm', { act: 'submit', title: 'x', plan: 'y' });
    const j = await file('a', 'Stolen crate', { goal: 'GOAL-A' });
    assert.equal(j.secret, true);
    assert.equal(j.status, 'submitted');
    assert.ok((await view('a')).jobs.some(x => x.id === j.id && x.mine));
    assert.ok(!JSON.stringify(await view('b')).includes('Stolen crate'));
    for (const b of ['reveal', 'withdraw', 'join']) await no(404, 'b', { act: b, id: j.id });
    await no(409, 'a', { act: 'submit', title: 'Second', plan: 'x' }); // one a week
    for (const b of ['roll', 'publish', 'return', 'decline', 'delete', 'settings', 'week', 'post'])
      await no(403, 'a', { act: b, id: j.id, rev: j.rev, from: 1, title: 'x' });
  });
  await t.test('question, answer, open up, join and leave', async () => {
    let j = await job('Stolen crate');
    await no(400, 'gm', { act: 'return', id: j.id });
    await ok('gm', { act: 'return', id: j.id, question: 'How do you get in?' });
    assert.equal((await view('a')).jobs[0].question, 'How do you get in?');
    await no(409, 'gm', { act: 'roll', id: j.id, rev: j.rev + 1 });
    await ok('a', { act: 'submit', id: j.id, title: 'Stolen crate', plan: 'Through the roof', secret: false });
    const b = (await view('b')).jobs.find(x => x.id === j.id);
    assert.equal(b.plan, 'Through the roof');
    assert.ok(!('question' in b));
    await no(409, 'a', { act: 'join', id: j.id });
    await ok('b', { act: 'join', id: j.id, note: 'I drive' });
    await no(409, 'b', { act: 'submit', title: 'Mine too', plan: 'x' }); // joining used the week
    await ok('b', { act: 'leave', id: j.id });
    assert.equal((await view('b')).used, 0);
    await ok('b', { act: 'join', id: j.id });
    await ok('c', { act: 'join', id: j.id });
  });
  await t.test('the roll: once, with helpers, inside the limits', async () => {
    let j = await job('Stolen crate');
    await no(409, 'gm', { act: 'roll', id: j.id, rev: j.rev - 1 });
    await no(400, 'gm', { act: 'roll', id: j.id, rev: j.rev, mods: [{ v: 2 }, { v: 2 }] });
    await ok('gm', { act: 'roll', id: j.id, rev: j.rev, kind: 'gunnery', mods: [{ v: -1, why: 'SECRET-REASON' }] });
    j = await job('Stolen crate');
    assert.equal(j.roll.bonus, 3);
    assert.deepEqual(
      j.roll.helpers.map(x => x.bonus),
      [2, 0]
    );
    assert.equal(j.roll.mod, -1);
    assert.equal(j.roll.total, j.roll.d[0] + j.roll.d[1] + 3 + 2 - 1);
    await no(409, 'gm', { act: 'roll', id: j.id, rev: j.rev });
    await no(409, 'a', { act: 'withdraw', id: j.id });
    const seen = async who => {
      const s = JSON.stringify(await view(who));
      assert.ok(!/SECRET-REASON|"roll"|"mods"|"tier"|"ruling"/.test(s), who);
      return (await view(who)).jobs[0].status;
    };
    assert.equal(await seen('a'), 'locked');
    await ok('gm', { act: 'hold', id: j.id, report: 'HELD-REPORT' });
    assert.equal(await seen('a'), 'locked', 'a held result looks like any other');
    assert.ok(!JSON.stringify(await view('a')).includes('HELD-REPORT'));
    await ok('gm', { act: 'publish', id: j.id, ruling: 'void', report: 'Nobody was home' });
    const a = (await view('a')).jobs[0];
    assert.equal(a.tier, 'void');
    assert.equal(a.report, 'Nobody was home');
    assert.ok(!JSON.stringify(a).includes('SECRET-REASON'));
  });
  await t.test('postings: terms, places, and giving a place back', async () => {
    await no(409, 'gm', { act: 'week', from: 99 });
    await week();
    await ok('gm', { act: 'post', title: 'Escort', brief: 'BRIEF', pay: '5000', notes: 'GM-NOTES', kind: 'piloting', places: 1 });
    const p = (await view('gm')).posts[0];
    assert.equal(p.left, 1);
    assert.ok(!JSON.stringify(await view('a')).includes('GM-NOTES'));
    await ok('a', { act: 'submit', post: p.id, title: 'Other name', plan: 'Ride along' });
    const j = await job('Escort');
    assert.equal(j.kind, 'piloting');
    assert.equal(j.notes, 'GM-NOTES');
    const b = await view('b');
    assert.equal(b.posts[0].left, 0);
    assert.deepEqual(b.posts[0].takers, [], 'who took it stays secret');
    assert.ok(!JSON.stringify(await view('a')).includes('GM-NOTES'));
    await no(409, 'b', { act: 'submit', post: p.id, plan: 'Me' });
    await ok('gm', { act: 'decline', id: j.id });
    assert.equal((await view('b')).posts[0].left, 1);
    assert.equal((await view('a')).used, 0, 'a declined job gives the week back');
    await ok('b', { act: 'submit', post: p.id, plan: 'Me' });
    await ok('gm', { act: 'delete', id: (await view('gm')).jobs.find(x => x.title === 'Escort' && x.status !== 'declined').id });
    assert.equal((await view('gm')).posts[0].left, 0, 'clearing the log does not reopen it');
    await ok('gm', { act: 'unpost', id: p.id });
    await no(404, 'c', { act: 'submit', post: p.id, plan: 'Me' });
  });
  await t.test('settings: closed, half help, hidden, weekly limit', async () => {
    await ok('gm', { act: 'settings', open: false });
    await no(409, 'c', { act: 'submit', title: 'Late', plan: 'x' });
    await ok('gm', { act: 'settings', open: true, help: 'half', limit: 10 });
    await no(400, 'gm', { act: 'nonsense' });
    const j = await file('a', 'Half help', { secret: false });
    await ok('b', { act: 'join', id: j.id });
    const k = await job('Half help');
    await ok('gm', { act: 'roll', id: k.id, rev: k.rev, kind: 'gunnery' });
    assert.equal((await job('Half help')).roll.help, 1);
  });
  await t.test('sixty rolls: the result always follows from the dice', async () => {
    const seen = new Set();
    for (let i = 0; i < 60; i++) {
      if (i % 8 === 0) await week();
      const who = i % 2 ? 'a' : 'c',
        kind = 'gunnery',
        mod = (i % 3) - 1;
      const j = await file(who, 'Roll ' + i);
      await ok('gm', { act: 'roll', id: j.id, rev: j.rev, kind, mods: [{ v: mod }] });
      const r = (await job('Roll ' + i)).roll,
        nat = r.d[0] + r.d[1],
        sum = nat + (who === 'a' ? 3 : -2) + mod;
      assert.ok(r.d.every(x => Number.isInteger(x) && x >= 1 && x <= 6));
      assert.equal(r.total, sum);
      assert.equal(r.tier, nat === 2 ? 'bad' : nat === 12 ? 'clean' : sum >= 11 ? 'clean' : sum >= 8 ? 'mixed' : 'bad');
      seen.add(r.tier);
      if (r.tier === 'clean') await no(400, 'gm', { act: 'publish', id: j.id, ruling: 'soften' });
      else {
        await ok('gm', { act: 'publish', id: j.id, ruling: 'soften' });
        assert.equal((await job('Roll ' + i)).tier, r.tier === 'bad' ? 'mixed' : 'clean');
      }
    }
    assert.equal(seen.size, 3, 'all three results came up');
  });
};
