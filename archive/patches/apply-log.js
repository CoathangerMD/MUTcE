// The newest entry of the version log. Usage: node apply-log.js <page.html> [--undo]
// Undone first and applied last, because apply-tough.js looks for the entry below it at the top of the list.
const fs = require('fs'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8');
const TOP = '<summary>Version log</summary><dl>', DAY = '<dt>2026.12.26</dt>';
const L = ['Star Atlas: a travel planner under the chart. Pick two systems and it finds the quickest chain of jumps, draws it on the chart and lays the trip out day by day with dates. Recharge stations shorten the stops: by 75% at a Clan station, 66% at one the Star League built, 40% at an Inner Sphere one and 25% at a poor one.',
  'Missions: Evacuation is a mission type now.'];
const PUB = s.includes('/*dp-sys*/'); // the public pages get the whole tab at once
if (PUB && s.includes('/* ===== explosion circles ===== */')) L.push('Intel: a tab for the GM’s reports, and markers on planets for base camps, depots, enemy positions and explosions. An explosion is a circle that grows with the radius you type in. On a table, players see only what the GM shares.');
else if (s.includes('/* ===== explosion circles ===== */')) L.push('Star Atlas: an explosion on a world is a plain circle now, and it grows with the radius you type in. Leave the name blank for just the circle.');
if (s.includes('/*dp-sys*/')) L.unshift('Star Atlas: the Deep Periphery is on the chart. Press the button next to the dates to add 169 far systems, among them the Hanseatic League, Nueva Castile and the New Delphi Compact, and 16 more nebulae. A Homeworlds button adds the 47 systems of the Clan homeworlds. Another 286 small systems fill in the edge of the Inner Sphere: lost colonies of the Star League years, bandit worlds and lone stars.');
if (s.includes('/* ===== timeline ===== */')) L.unshift('Star Atlas: 35 maps instead of 17, from the Star League in 2750 to 3067. The Clan invasion runs nearly month by month, with a list of the worlds that changed hands and the date each one fell on its card. From 3049 on the maps show which Clan really held a world, in the Periphery too.');
if (!/let EO=6;/.test(s) && s.includes('[data-a],button[data-ph],')) L.push('Star Atlas: a click on the map no longer throws you back to an early date.');
if (s.split(TOP).length !== 2) throw new Error(f + ': no version log');
const i = s.indexOf(TOP) + TOP.length;
if (s.startsWith(DAY, i)) s = s.slice(0, i) + s.slice(s.indexOf('</dd>', i) + 5);
if (!UNDO) s = s.slice(0, i) + DAY + '<dd><ul>' + L.map(x => '<li>' + x + '</li>').join('') + '</ul></dd>' + s.slice(i);
fs.writeFileSync(f, s); console.log(f, UNDO ? 'log entry taken out' : 'log entry in');
