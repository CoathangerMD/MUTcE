// Make sure missions loaded from storage or a file have the shape the tab expects.
// An older, hand-edited or partial file can leave out fields the screens rely on: fill them in rather than crash.
function fixPilots() {
  if (!Array.isArray(S.pilots)) S.pilots = [];
  if (!Array.isArray(S.kills)) S.kills = [];
  delete S.gmPilots; // a table save can carry GM pilots; there is no GM seat in this page
  S.pilots = S.pilots.filter(p => p && typeof p === 'object' && typeof p.id === 'string');
  S.pilots.forEach(p => {
    if (typeof p.name !== 'string') p.name = '';
    if (p.gunnery == null) p.gunnery = 4;
    if (p.piloting == null) p.piloting = 5;
    if (p.wallet == null) p.wallet = 0;
    if (!p.mech || typeof p.mech !== 'object') p.mech = { name: '', url: '' };
    if (!Array.isArray(p.log)) p.log = [];
    if (!Array.isArray(p.quirks)) p.quirks = [];
    if (!Array.isArray(p.injuries)) p.injuries = [];
    while (p.injuries.length < 5) p.injuries.push({ on: false, note: '' });
  });
}
function fixMissions() {
  fixShapes(S);
  S.missions = S.missions.filter(m => m && typeof m === 'object' && typeof m.id === 'string');
  S.missions.forEach(m => {
    if (!Array.isArray(m.objectives)) m.objectives = [];
    m.objectives = m.objectives.filter(o => o && typeof o === 'object');
    if (!Array.isArray(m.pilots)) m.pilots = [];
  });
}
