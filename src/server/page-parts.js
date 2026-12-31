// The planets are half of the download and hardly ever change, so a table sends them as a file of their own. Its name changes with what is in it:
// a device keeps the one it has until there are other planets, and an update of the table brings only the rest of the page.
const PLANETS_NAME = /^\/planets-[\w-]+\.js$/;
function fingerprint(s) {
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(36) + '-' + (a >>> 0).toString(36);
}
// whole page -> { page, planets, name }. A page without the block (one of your own, or an older one) stays as it is.
function pageParts(whole) {
  const open = '<script type="application/json" id="planet-data">',
    a = whole.indexOf(open),
    z = a < 0 ? -1 : whole.indexOf('</script>', a);
  if (z < 0) return { page: whole, planets: '', name: '' };
  // as text, which the browser takes in much faster than a program; the atlas reads it when it is needed
  const planets =
      "window.PLANETS='" +
      whole
        .slice(a + open.length, z)
        .replace(/[\\']/g, '\\$&')
        .replace(/\r/g, '\\r')
        .replace(/\n/g, '\\n') +
      "';\n",
    name = 'planets-' + fingerprint(planets) + '.js';
  return { page: whole.slice(0, a) + '<script src="' + name + '">' + whole.slice(z), planets, name };
}
