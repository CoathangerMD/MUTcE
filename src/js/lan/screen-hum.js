/* ===== screen hum ===== */
// The sign-in terminal hums like an old picture tube. The page makes the sound itself, there is no file. A browser keeps a page silent until somebody
// has touched it, so on a first visit the hum starts with the first tap. It stops with the terminal and while the page is out of sight. The switch at
// the foot of the terminal turns it off on this device.
const CRTKEY = 'mutceSound';
let CRTAC = null,
  CRTHUM = null,
  CRTHOLD = false,
  CRTREST = 0,
  CRTIDLE = false,
  CRTARM = 0; // CRTAC: the page's own sound output. CRTHOLD: something else has the sound for a moment
const crtWanted = () => lsGet(CRTKEY) !== 'off';
const crtArm = () => {
  clearTimeout(CRTARM);
  CRTIDLE = false;
  CRTARM = setTimeout(() => {
    CRTIDLE = true;
    crtPlay();
  }, 600000);
}; // nobody near a forgotten terminal for ten minutes: quiet until the next touch
const crtDue = () =>
  !CRTHOLD && !CRTIDLE && !document.hidden && crtWanted() && !$('#joinm').hidden && $('#joinm').classList.contains('term');
function crtNoise(ac, sec) {
  const b = ac.createBuffer(1, Math.round(ac.sampleRate * sec), ac.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
// 60 and 120 Hz from the mains, the buzz of the supply (a phone's speaker plays nothing lower than that), a little hiss, and a slow wobble.
function crtGraph(ac, to, t = ac.currentTime) {
  const out = ac.createGain(),
    body = ac.createGain(),
    low = ac.createBiquadFilter(),
    high = ac.createBiquadFilter(),
    src = [];
  const osc = (type, f, v, into) => {
    const o = ac.createOscillator(),
      a = ac.createGain();
    o.type = type;
    o.frequency.value = f;
    a.gain.value = v;
    o.connect(a);
    a.connect(into);
    o.start(t);
    src.push(o);
    return o;
  };
  low.type = 'lowpass';
  low.frequency.setValueAtTime(180, t);
  low.frequency.exponentialRampToValueAtTime(1500, t + 0.5);
  low.frequency.exponentialRampToValueAtTime(1100, t + 1.6);
  low.Q.value = 0.6;
  high.type = 'highpass';
  high.frequency.value = 330;
  high.Q.value = 0.5;
  low.connect(high);
  high.connect(body);
  osc('sine', 60, 0.075, body);
  osc('sine', 120, 0.055, body);
  osc('sawtooth', 120, 0.2, low);
  osc('sawtooth', 120.4, 0.07, low);
  osc('square', 60, 0.04, low);
  const n = ac.createBufferSource(),
    h = ac.createBiquadFilter(),
    hv = ac.createGain();
  n.buffer = crtNoise(ac, 2.5);
  n.loop = true;
  h.type = 'bandpass';
  h.frequency.value = 3200;
  h.Q.value = 0.5;
  hv.gain.value = 0.022;
  n.connect(h);
  h.connect(hv);
  hv.connect(body);
  n.start(t);
  src.push(n);
  body.gain.value = 0.8;
  osc('sine', 0.21, 0.06, body.gain);
  osc('sine', 7.3, 0.02, body.gain);
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(1.25, t + 0.28);
  out.gain.linearRampToValueAtTime(1, t + 1.4);
  body.connect(out);
  out.connect(to);
  return {
    out,
    stop(at) {
      src.forEach(o => {
        try {
          o.stop(at);
        } catch (e) {}
      });
    }
  };
}
function crtCtx() {
  if (!CRTAC) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try {
      CRTAC = new C();
    } catch (e) {
      return null;
    }
  }
  return CRTAC;
}
const crtTouched = () => !!CRTAC || !navigator.userActivation || navigator.userActivation.hasBeenActive; // nobody has touched the page yet: asking for sound only fills the browser's log
function crtPlay() {
  if (!crtDue()) {
    crtStop();
    return;
  }
  if (!crtTouched()) return;
  const ac = crtCtx();
  if (!ac) return;
  clearTimeout(CRTREST);
  if (ac.state !== 'running') {
    const p = ac.resume();
    if (p && p.catch) p.catch(() => {});
  }
  if (!CRTHUM) {
    CRTHUM = crtGraph(ac, ac.destination);
    crtArm();
  }
}
function crtStop() {
  const x = CRTHUM,
    ac = CRTAC;
  if (!ac) return;
  CRTHUM = null;
  if (x) {
    const t = ac.currentTime,
      g = x.out.gain;
    try {
      g.cancelScheduledValues(t);
      g.setTargetAtTime(0, t, 0.09);
    } catch (e) {}
    x.stop(t + 0.7);
  }
  clearTimeout(CRTREST);
  CRTREST = setTimeout(
    () => {
      if (!CRTHUM && (!CRTHOLD || !crtWanted()) && ac.state === 'running') {
        const p = ac.suspend();
        if (p && p.catch) p.catch(() => {});
      }
    },
    document.hidden ? 0 : 900
  );
}
function crtSwitch() {
  const b = h('button', {
      type: 'button',
      class: 't-snd',
      on: {
        click: () => {
          if (crtWanted()) lsSet(CRTKEY, 'off');
          else lsDel(CRTKEY);
          show();
          crtPlay();
        }
      }
    }),
    show = () => {
      b.textContent = '[S] SOUND: ' + (crtWanted() ? 'ON' : 'OFF');
      b.setAttribute('aria-pressed', String(crtWanted()));
    };
  show();
  return b;
}
{
  // A phone lets the output start only inside a touch. The first one opens it, also on a page that is signed in, so that the hum can come up later by itself.
  let open = false;
  const touch = () => {
    if (open && CRTAC && CRTAC.state !== 'interrupted') return;
    if (!crtWanted() || (typeof canGm === 'function' && canGm())) return;
    const ac = crtCtx();
    if (!ac) return;
    const p = ac.resume(),
      then = () => {
        if (ac.state === 'running') {
          open = true;
          crtDue() ? crtPlay() : crtStop();
        }
      };
    if (p && p.then) p.then(then).catch(() => {});
    else then();
  };
  ['pointerup', 'touchend', 'mousedown', 'click', 'keydown'].forEach(x =>
    addEventListener(
      x,
      () => {
        if (!$('#joinm').hidden) crtArm();
        touch();
        if (crtDue() && (!CRTHUM || CRTAC.state !== 'running')) crtPlay();
      },
      { capture: true, passive: true }
    )
  );
  document.addEventListener('visibilitychange', () => {
    CRTIDLE = false;
    crtPlay();
  });
  new MutationObserver(() => crtPlay()).observe($('#joinm'), { attributes: true, attributeFilter: ['hidden', 'class'] });
}
/* ===== end of screen hum ===== */
