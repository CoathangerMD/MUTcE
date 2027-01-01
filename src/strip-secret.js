// Takes the secret systems (lan/secret-systems.json) out of a finished page. build.js runs it on the LAN page.
'use strict';
const q = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// a planet-data record: from its key to the matching closing brace
function dropRecord(s, n) {
  for (let i; (i = s.indexOf('"' + n + '":{"sp"')) >= 0;) {
    let k = s.indexOf('{', i),
      d = 0,
      str = false;
    for (; k < s.length; k++) {
      const c = s[k];
      if (str) {
        if (c === '\\') k++;
        else if (c === '"') str = false;
      } else if (c === '"') str = true;
      else if (c === '{') d++;
      else if (c === '}' && !--d) break;
    }
    s = s[k + 1] === ',' ? s.slice(0, i) + s.slice(k + 2) : s.slice(0, i - 1) + s.slice(k + 1);
  }
  return s;
}

// The timeline's list of early owners (TL0): owners -> 'Name|Name'. A row left without names goes too.
function dropEarly(s, names) {
  return s.replace(/\bTL0\s*=\s*(\{[^{}]*\})/, (all, j) => {
    const o = JSON.parse(j);
    for (const k of Object.keys(o)) {
      const l = o[k].split('|').filter(n => !names.includes(n));
      if (l.length) o[k] = l.join('|');
      else delete o[k];
    }
    return 'TL0 = ' + JSON.stringify(o);
  });
}

function stripSecret(s, list) {
  list.forEach(({ s: { n } }) => {
    s = dropRecord(s, n);
    s = s.replace(new RegExp('\\["' + q(n) + '",[^\\[\\]]*(?:\\[[^\\[\\]]*\\])?[^\\[\\]]*\\],?', 'g'), ''); // chart rows
    s = s.replace(new RegExp('"' + q(n) + '":(?:"[^"]*"|\\[[^\\[\\]]*\\]|-?[\\d.]+),?', 'g'), ''); // owner and other small tables
    s = s.replace(new RegExp("\\n?[ \\t]*'" + q(n) + "':\\{[^{}]*(?:\\{[^{}]*\\}[^{}]*)*\\},?", 'g'), ''); // hand-written survey rows
  });
  // a system filed under another name: only its record goes, since that name can also belong to something else
  list.forEach(({ m }) =>
    (m || []).forEach(n => {
      s = dropRecord(s, n);
    })
  );
  s = s.replace(/\],\]/g, ']]'); // the comma left behind where the last row of a list went. Only after a row: ",]" also stands in the page's own code
  s = dropEarly(
    s,
    list.map(x => x.s.n)
  );
  // nothing may be left: a name in the page is a secret given away
  const left = list.map(x => x.s.n).filter(n => new RegExp('(^|[^\\p{L}])' + q(n) + '(?![\\p{L}])', 'u').test(s));
  if (left.length) throw new Error('Still in the LAN page: ' + left.join(', '));
  return s;
}
module.exports = { stripSecret };
