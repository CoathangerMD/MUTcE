// File reference, random per browser and kept until the browser cache is cleared
(() => {
  let r = null;
  try {
    r = JSON.parse(localStorage.getItem('mercTrackerFile') || 'null');
  } catch (e) {}
  if (!r || !r.sector || !r.file) {
    const rn = n => Math.floor(Math.random() * n);
    r = { sector: String(1 + rn(36)).padStart(2, '0'), file: String(rn(1000000)).padStart(6, '0') };
    try {
      localStorage.setItem('mercTrackerFile', JSON.stringify(r));
    } catch (e) {}
  }
  $('#fileref').textContent = 'ROM/MUTE/' + r.sector + '/' + r.file;
})();
// Redraw after a name edit, but if the edit ended because the person pressed on something else,
// wait for that press to finish first so the click is not swallowed by the redraw.
let lastPD = 0;
document.addEventListener(
  'pointerdown',
  () => {
    lastPD = Date.now();
  },
  true
);
function lateRender() {
  if (Date.now() - lastPD > 150) {
    render();
    return;
  }
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    document.removeEventListener('click', onc, true);
    clearTimeout(t);
    render();
  };
  const onc = () => setTimeout(go, 0);
  document.addEventListener('click', onc, true);
  const t = setTimeout(go, 1500);
}
const AT_HTML =
  '<div class="at-stat" id="at-stat"></div><div class="bar"><nav id="at-cr" aria-label="Atlas level"></nav>\n<input id="at-date" class="at-date" type="text" inputmode="numeric" placeholder="3050-06-14" size="11" aria-label="Campaign date" title="Campaign date, year-month-day"><button class="csbtn" id="at-follow" data-a="follow" title="Let the campaign date set the map phase">Follow date</button><div class="ph" id="at-ph" role="group" aria-label="Phase of 3050"></div><div class="ph" id="at-rg" role="group" aria-label="Regions of space"></div>\n<span class="at-q"><input id="at-q" type="search" placeholder="Find system" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Find a system"><div id="at-qr" role="listbox" hidden></div></span><button class="csbtn" data-a="zout" title="Zoom out">\u2212</button><button class="csbtn" data-a="zin" title="Zoom in">+</button><button class="csbtn" data-a="fit">Fit all</button><button class="csbtn" data-a="reset">Reset</button></div>\n<div class="wrap"><div class="map" id="at-map" data-ph="0"><canvas id="at-gc" width="800" height="600"></canvas><svg id="at-m" role="img" aria-label="Star map"></svg><div class="vig"></div><div class="noise"></div><div id="at-hud"></div><div id="at-occ"></div></div><div id="at-rt" hidden></div><aside id="at-sd"></aside></div>\n';
