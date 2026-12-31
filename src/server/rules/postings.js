// ---------- side jobs ----------
// Kept OUTSIDE DB.state, like the GM pilots: DB.state goes to every player, and side jobs can be secret.
// Players only ever receive the result of sjView(), which leaves out other players' secret jobs and
// every trace of the GM's side (modifiers, dice, vetoes, held results).
const SJ_RULES = { base: 6, clean: 11, mixed: 8, cap: 3 };
// Each player who joins an open job adds their own bonus for the skill used: all of it ('full') or half, rounded up ('half'). Never below 0.
const sjHelp = (DB, skill) => {
  const b = Math.max(0, SJ_RULES.base - skill);
  return DB.sidejobs.help === 'half' ? Math.ceil(b / 2) : b;
};
const sjSkill = (p, kind) => {
  const v = p && p[kind];
  return v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v);
}; // bonus = base - skill; 11+ clean, 8-10 complication, 7 or less goes wrong; GM total limited to +/-cap
const SJ_TIERS = ['bad', 'mixed', 'clean'];
const SJ_TEXT = { title: 120, goal: 2000, plan: 4000, risk: 1000, bail: 1000 };
function sjNormalize(DB) {
  if (!isObj(DB.sidejobs)) DB.sidejobs = {};
  const sj = DB.sidejobs;
  if (!Array.isArray(sj.jobs)) sj.jobs = [];
  sj.jobs = sj.jobs.filter(j => isObj(j) && isStr(j.id, 40) && isStr(j.by, 80) && isStr(j.status, 20));
  if (sj.help !== 'half') sj.help = 'full';
  if (typeof sj.show !== 'boolean') sj.show = true; // GM switch: can players see Local Postings at all
  sj.jobs.forEach(j => {
    j.helpers = Array.isArray(j.helpers) ? j.helpers.filter(isObj) : [];
  });
  if (!Array.isArray(sj.posts)) sj.posts = []; // the GM's job board
  sj.posts = sj.posts.filter(p => isObj(p) && isStr(p.id, 40) && isStr(p.title, 200));
  if (!Number.isInteger(sj.week) || sj.week < 1) sj.week = 1;
  if (!Number.isInteger(sj.limit) || sj.limit < 1) sj.limit = 1;
  if (typeof sj.open !== 'boolean') sj.open = true;
}
// Joining someone else's job uses up a job for the week, the same as filing one.
const sjIn = (j, key) => j.helpers.some(x => x.by === key);
const sjUsed = (DB, key) =>
  DB.sidejobs.jobs.filter(j => (j.by === key || sjIn(j, key)) && j.week === DB.sidejobs.week && j.status !== 'declined').length;
// Places used on a posting. A declined or withdrawn job gives its place back. places 0 = no limit.
const sjTakers = (DB, id) => DB.sidejobs.jobs.filter(j => j.post && j.post.id === id && j.status !== 'declined');
const sjLeft = (DB, p) => (p.places ? Math.max(0, p.places - (p.gone || 0) - sjTakers(DB, p.id).length) : null);
// Hidden system names in what the GM wrote: postings, questions, reports and the name of a posted job.
function sjMask(rx, out) {
  if (!rx) return out;
  out.posts = secMask(rx, out.posts);
  out.jobs.forEach(v => {
    ['post', 'question', 'report'].forEach(k => {
      if (v[k] !== undefined) v[k] = secMask(rx, v[k]);
    });
    if (v.post) v.title = secMask(rx, v.title);
  });
  return out;
}
function sjView(DB, me) {
  const sj = DB.sidejobs,
    out = { week: sj.week, open: sj.open, limit: sj.limit, help: sj.help, show: sj.show, rules: SJ_RULES, jobs: [], posts: [] };
  if (me.role === 'gm') {
    out.jobs = sj.jobs;
    out.posts = sj.posts.map(p =>
      Object.assign({}, p, { left: sjLeft(DB, p), takers: sjTakers(DB, p.id).map(j => ({ name: j.byName, secret: j.secret })) })
    );
    return out;
  }
  if (!sj.show)
    return { show: false, week: sj.week, open: false, limit: sj.limit, help: sj.help, rules: SJ_RULES, used: 0, jobs: [], posts: [] }; // hidden: players get nothing
  const key = sjKey(me);
  out.used = sjUsed(DB, key);
  // A secret job still uses a place, so others can see that a posting is taken, but not by whom.
  out.posts = sj.posts.map(p => {
    const t = sjTakers(DB, p.id);
    return {
      id: p.id,
      title: p.title,
      kind: p.kind,
      brief: p.brief,
      pay: p.pay,
      places: p.places,
      left: sjLeft(DB, p),
      mine: t.some(j => j.by === key && j.week === sj.week),
      takers: t.filter(j => !j.secret || j.by === key).map(j => j.byName)
    };
  });
  sj.jobs.forEach(j => {
    const mine = j.by === key;
    if (!mine && j.secret) return;
    const v = {
      id: j.id,
      mine,
      byName: j.byName,
      pilotName: j.pilotName,
      mech: j.mech,
      week: j.week,
      date: j.date,
      secret: j.secret,
      title: j.title,
      kind: j.kind,
      goal: j.goal,
      plan: j.plan,
      risk: j.risk,
      bail: j.bail
    };
    v.helpers = j.helpers.map(x => ({ byName: x.byName, pilotId: x.pilotId, pilotName: x.pilotName, mech: x.mech, note: x.note }));
    if (sjIn(j, key)) v.joined = true;
    if (j.post) v.post = j.post;
    // "rolled" and "held" look the same to players, so nobody can tell that a result is being delayed.
    v.status = j.status === 'rolled' || j.status === 'held' ? 'locked' : j.status;
    if (mine && (j.status === 'returned' || j.status === 'declined')) v.question = j.question || '';
    if (j.status === 'published') {
      v.tier = j.tier;
      v.report = j.report;
    }
    out.jobs.push(v);
  });
  return sjMask(secRx(DB), out);
}
const sjFail = (code, msg) => {
  const e = new Error(msg);
  e.code = code;
  return e;
};
function sjAct(DB, me, b) {
  const sj = DB.sidejobs,
    gm = me.role === 'gm',
    key = gm ? '' : sjKey(me);
  const txt = (v, n) =>
    typeof v === 'string'
      ? v
          .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
          .trim()
          .slice(0, n)
      : '';
  const find = () => {
    const j = sj.jobs.find(x => x.id === b.id);
    if (!j || (!gm && j.by !== key)) throw sjFail(404, 'That side job no longer exists.');
    return j;
  };
  const gmOnly = () => {
    if (!gm) throw sjFail(403, 'Only the GM can do that.');
  };
  const need = (j, ...st) => {
    if (!st.includes(j.status)) throw sjFail(409, 'That side job has moved on. Check its current status.');
  };
  if (!gm && !sj.show) throw sjFail(403, 'The GM has hidden Local Postings.');
  switch (b.act) {
    // ----- players -----
    case 'submit': {
      // a new job, or a change to one the GM has not rolled yet
      if (gm) throw sjFail(403, 'Side jobs are filed by players.');
      const f = {};
      Object.keys(SJ_TEXT).forEach(k => {
        f[k] = txt(b[k], SJ_TEXT[k]);
      });
      f.kind = b.kind === 'piloting' ? 'piloting' : 'gunnery';
      const old = b.id ? find() : null,
        offer = !b.id && b.post ? sj.posts.find(x => x.id === b.post) : null;
      if (!b.id && b.post && !offer) throw sjFail(404, 'That posting has been taken down.');
      if (old && old.post) {
        f.title = old.title;
        f.kind = old.kind;
      } // the GM sets the name and type of a posted job
      if (offer) {
        f.title = offer.title;
        f.kind = offer.kind;
        f.post = { id: offer.id, brief: offer.brief, pay: offer.pay };
        f.notes = offer.notes || '';
      } // notes are for the GM only: sjView() never sends them to players
      if (!f.title || !f.plan)
        throw sjFail(400, f.post || (old && old.post) ? 'Say how you will do it.' : 'Give the job a name and say how you will do it.');
      if (b.id) {
        const j = find();
        if (!['submitted', 'returned'].includes(j.status)) throw sjFail(409, 'This job is already in motion and can no longer be changed.');
        Object.assign(j, f);
        if (b.secret === false) j.secret = false; // opening up is fine, hiding again is not
        j.status = 'submitted';
        j.rev++;
        return;
      }
      if (!sj.open) throw sjFail(409, 'The GM is not taking jobs right now.');
      if (sjUsed(DB, key) >= sj.limit)
        throw sjFail(409, 'You have used your side job' + (sj.limit > 1 ? 's' : '') + ' for this downtime week.');
      const p = DB.state.pilots.find(x => x.id === me.pilotId);
      if (!p) throw sjFail(400, 'You need a pilot first. Ask the GM.');
      if (p.kia || p.mia) throw sjFail(409, 'Your pilot is not available for jobs.');
      if (offer && sjTakers(DB, offer.id).some(j => j.by === key && j.week === sj.week))
        throw sjFail(409, 'You have already taken this job.');
      if (offer && sjLeft(DB, offer) === 0) throw sjFail(409, 'Someone else just took the last place on that job.');
      if (sj.jobs.length >= 3000) throw sjFail(409, 'The side job log is full. Ask the GM to delete old entries.');
      sj.jobs.push(
        Object.assign(
          {
            id: hex(6),
            by: key,
            byName: me.name,
            pilotId: p.id,
            pilotName: p.name || 'Unnamed',
            mech: (isObj(p.mech) && p.mech.name) || '',
            week: sj.week,
            date: typeof DB.state.company.campDate === 'string' ? DB.state.company.campDate : '',
            secret: b.secret !== false,
            helpers: [],
            status: 'submitted',
            rev: 1,
            t: Date.now()
          },
          f
        )
      );
      return;
    }
    case 'reveal': {
      const j = find();
      if (gm) throw sjFail(403, 'Only the player can open up their job.');
      j.secret = false;
      j.rev++;
      return;
    }
    case 'join': {
      // another player's open job, until the GM rolls it
      if (gm) throw sjFail(403, 'Jobs are joined by players.');
      const j = sj.jobs.find(x => x.id === b.id && (!x.secret || x.by === key));
      if (!j) throw sjFail(404, 'That job no longer exists.');
      if (j.by === key || sjIn(j, key)) throw sjFail(409, 'You are already on this job.');
      need(j, 'submitted', 'returned');
      if (!sj.open) throw sjFail(409, 'The GM is not taking jobs right now.');
      if (j.week !== sj.week) throw sjFail(409, 'That job is from an earlier week.');
      if (sjUsed(DB, key) >= sj.limit) throw sjFail(409, 'You have no jobs left for this downtime week.');
      const p = DB.state.pilots.find(x => x.id === me.pilotId);
      if (!p) throw sjFail(400, 'You need a pilot first. Ask the GM.');
      if (p.kia || p.mia) throw sjFail(409, 'Your pilot is not available for jobs.');
      j.helpers.push({
        by: key,
        byName: me.name,
        pilotId: p.id,
        pilotName: p.name || 'Unnamed',
        mech: (isObj(p.mech) && p.mech.name) || '',
        note: txt(b.note, 1000)
      });
      j.rev++;
      return;
    }
    case 'leave': {
      const j = sj.jobs.find(x => x.id === b.id && sjIn(x, key));
      if (!j) throw sjFail(404, 'You are not on that job.');
      need(j, 'submitted', 'returned');
      j.helpers = j.helpers.filter(x => x.by !== key);
      j.rev++;
      return;
    }
    case 'withdraw': {
      const j = find();
      if (gm) gmOnly();
      need(j, 'submitted', 'returned');
      sj.jobs = sj.jobs.filter(x => x !== j);
      return;
    }
    // ----- GM -----
    case 'return':
    case 'decline': {
      gmOnly();
      const j = find();
      need(j, 'submitted', 'returned');
      const q = txt(b.question, 2000);
      if (b.act === 'return' && !q) throw sjFail(400, 'Write the question first.');
      j.question = q;
      j.status = b.act === 'return' ? 'returned' : 'declined';
      j.rev++;
      return;
    }
    case 'roll': {
      // one roll per job, ever. Modifiers are fixed in the same step.
      gmOnly();
      const j = find();
      need(j, 'submitted');
      if (b.rev !== j.rev) throw sjFail(409, 'This job just changed, or someone joined or left. Read it again before rolling.');
      const mods = (Array.isArray(b.mods) ? b.mods : [])
        .slice(0, 12)
        .map(m => ({ v: Math.round(Number(isObj(m) && m.v) || 0), why: txt(isObj(m) ? m.why : '', 200) }))
        .filter(m => m.v || m.why);
      const mod = mods.reduce((a, m) => a + m.v, 0);
      if (Math.abs(mod) > SJ_RULES.cap) throw sjFail(400, 'GM modifiers can total at most +' + SJ_RULES.cap + ' or -' + SJ_RULES.cap + '.');
      const p = DB.state.pilots.find(x => x.id === j.pilotId);
      if (!p) throw sjFail(400, 'That pilot is no longer on the roster.');
      const kind = b.kind === 'piloting' ? 'piloting' : 'gunnery',
        skill = sjSkill(p, kind);
      if (skill == null) throw sjFail(400, (p.name || 'This pilot') + ' has no ' + kind + ' skill on file.');
      const d = [1 + rnd(6), 1 + rnd(6)],
        nat = d[0] + d[1],
        bonus = SJ_RULES.base - skill;
      const helpers = j.helpers.map(x => {
        const k = sjSkill(
          DB.state.pilots.find(q => q.id === x.pilotId),
          kind
        );
        return { name: x.pilotName, skill: k, bonus: k == null ? 0 : sjHelp(DB, k) };
      });
      const help = helpers.reduce((a, x) => a + x.bonus, 0),
        total = nat + bonus + help + mod;
      const tier = nat === 2 ? 'bad' : nat === 12 ? 'clean' : total >= SJ_RULES.clean ? 'clean' : total >= SJ_RULES.mixed ? 'mixed' : 'bad';
      j.kind = kind;
      j.roll = { d, kind, skill, bonus, helpers, help, mods, mod, total, tier, t: Date.now() };
      j.status = 'rolled';
      j.rev++;
      return;
    }
    case 'hold': {
      gmOnly();
      const j = find();
      need(j, 'rolled', 'held');
      j.status = 'held';
      j.report = txt(b.report, 20000);
      j.rev++;
      return;
    }
    case 'publish': {
      gmOnly();
      const j = find();
      need(j, 'rolled', 'held');
      const ruling = ['stand', 'soften', 'void'].includes(b.ruling) ? b.ruling : 'stand',
        i = SJ_TIERS.indexOf(j.roll.tier);
      if (ruling === 'soften' && i === 2) throw sjFail(400, 'A clean success cannot be softened.');
      j.ruling = ruling;
      j.delayed = j.status === 'held';
      j.tier = ruling === 'void' ? 'void' : ruling === 'soften' ? SJ_TIERS[i + 1] : j.roll.tier;
      j.report = txt(b.report, 20000);
      j.status = 'published';
      j.rev++;
      return;
    }
    case 'report': {
      gmOnly();
      const j = find();
      need(j, 'published');
      j.report = txt(b.report, 20000);
      j.rev++;
      return;
    }
    case 'post': {
      // a new posting on the board, or a change to one. Jobs already taken keep the terms they were taken on.
      gmOnly();
      const f = {
        title: txt(b.title, 120),
        brief: txt(b.brief, 4000),
        pay: txt(b.pay, 1000),
        notes: txt(b.notes, 4000),
        kind: b.kind === 'piloting' ? 'piloting' : 'gunnery',
        places: Number.isInteger(b.places) && b.places >= 0 && b.places <= 10 ? b.places : 1
      };
      if (!f.title) throw sjFail(400, 'Give the posting a name.');
      if (b.id) {
        const p = sj.posts.find(x => x.id === b.id);
        if (!p) throw sjFail(404, 'That posting no longer exists.');
        Object.assign(p, f);
        return;
      }
      if (sj.posts.length >= 100) throw sjFail(409, 'The board is full. Take some postings down first.');
      sj.posts.push(Object.assign({ id: hex(6), t: Date.now() }, f));
      return;
    }
    case 'unpost': {
      gmOnly();
      if (!sj.posts.some(x => x.id === b.id)) throw sjFail(404, 'That posting no longer exists.');
      sj.posts = sj.posts.filter(x => x.id !== b.id);
      return;
    }
    case 'delete': {
      gmOnly();
      const j = find();
      if (j.post && j.status !== 'declined') {
        const p = sj.posts.find(x => x.id === j.post.id);
        if (p) p.gone = (p.gone || 0) + 1;
      } // clearing the log does not reopen a finished job
      sj.jobs = sj.jobs.filter(x => x !== j);
      return;
    }
    case 'week': {
      gmOnly();
      if (b.from !== sj.week) throw sjFail(409, 'The week has already been advanced.');
      sj.week++;
      sj.open = true;
      return;
    }
    case 'settings': {
      gmOnly();
      if (typeof b.open === 'boolean') sj.open = b.open;
      if (b.help === 'full' || b.help === 'half') sj.help = b.help;
      if (typeof b.show === 'boolean') sj.show = b.show;
      if (Number.isInteger(b.limit) && b.limit >= 1 && b.limit <= 10) sj.limit = b.limit;
      return;
    }
  }
  throw sjFail(400, 'Unknown side job action.');
}
