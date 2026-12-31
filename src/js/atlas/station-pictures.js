/* ===== station pictures ===== */
// A side view of the station itself, drawn for what it is: a dock with the ship being built in it, a drydock, a factory, a
// habitat with turning rings, a fortress, a research post, a way station, a hollowed rock, a string of posts or a laid-up fleet.
// The same station always looks the same (seeded by its name). Drawn once when the view opens, then only moved and scaled.
const STNK = p => {
  const t = (p.ty + ' ' + (p.stn === 'belt' && !/habitat|research/i.test(p.ty) ? 'asteroid' : '')).toLowerCase();
  return /mothball/.test(t)
    ? 'hulks'
    : /^four|transfer stations|waystations/.test(t)
      ? 'chain'
      : /asteroid|planetoid|hollow/.test(t)
        ? 'rock'
        : /yard|dock/.test(t)
          ? 'yard'
          : /research|weather|hyperpulse|explorer|terraform/.test(t)
            ? 'lab'
            : /factor|refiner|cargo works|mining/.test(t) && !/habitat/.test(t)
              ? 'works'
              : /battle|fleet|naval|prison|guard|defence|military/.test(t)
                ? 'fort'
                : /recharge|way station|jump station|trade station|space station|mobile|modular|cyclops|transfer|orbital station|polar/.test(
                      t
                    )
                  ? 'hub'
                  : 'hab';
};
const STNKIT = seed => {
  const r = rng('art' + seed),
    f = n => +n.toFixed(1),
    K = { r, f };
  const G = (x, y, s, a) => `<g transform="translate(${f(x)} ${f(y)})${a ? ` rotate(${f(a)})` : ''}">${s}</g>`,
    R = (x, y, w, h, c, e = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${c}"${e}/>`,
    ln = (x, y, u, v, c, w, e = '') => `<path d="M${f(x)} ${f(y)}L${f(u)} ${f(v)}" stroke="${c}" stroke-width="${w}" fill="none"${e}/>`;
  K.G = G;
  K.R = R;
  K.ln = ln;
  // lit and dark windows in rows
  K.win = (x, y, w, h, lit = 0.5, dx = 5.4, dy = 6.4) => {
    let a = '',
      b = '';
    for (let j = y; j <= y + h - 1.6; j += dy)
      for (let i = x; i <= x + w - 2.4; i += dx) {
        if (r() < 0.3) continue;
        const q = `M${f(i)} ${f(j)}h2.4v1.5h-2.4z`;
        r() < lit && !K.dark ? (a += q) : (b += q);
      }
    return `<path d="${b}" fill="#18242a"/><path d="${a}" fill="${r() < 0.25 ? '#cfe8ff' : '#ffdf9a'}"/>`;
  };
  // a plated block: shading, seams, a bright edge on top, windows
  K.box = (x, y, w, h, o = {}) => {
    let s = R(x, y, w, h, `url(#${o.g || 'stA'})`, ` rx="${o.rx == null ? 1.5 : o.rx}" stroke="#0a1412" stroke-width=".8"`),
      d = '';
    const n = o.v ? Math.max(1, Math.round(h / o.v)) : 0,
      m = Math.max(1, Math.round(w / (o.p || 17)));
    for (let i = 1; i < m; i++) d += `M${f(x + (w * i) / m)} ${f(y + 1)}V${f(y + h - 1)}`;
    for (let i = 1; i < n; i++) d += `M${f(x + 1)} ${f(y + (h * i) / n)}H${f(x + w - 1)}`;
    s +=
      `<path d="${d}" stroke="#0a1412" stroke-opacity=".45" stroke-width=".6"/>` +
      ln(x + 1, y + 0.7, x + w - 1, y + 0.7, '#e4f0ee', 0.7, ' stroke-opacity=".5"');
    if (w * h > 900) s += K.grit(x + 2, y + 2, w - 14, h - 7, 0.45);
    if (o.lit !== 0 && h > 7 && w > 9) s += K.win(x + 4, y + 4, w - 7, h - 7, o.lit || 0.5, o.dx, o.dy);
    return s;
  };
  // open girders
  K.truss = (x, y, u, v, t, o = {}) => {
    const L = Math.hypot(u - x, v - y),
      a = (Math.atan2(v - y, u - x) * 180) / Math.PI,
      n = Math.max(1, Math.round(L / (o.st || t * 1.15)));
    let d = '',
      e = '';
    for (let i = 0; i < n; i++) {
      const p = (L * i) / n,
        q = (L * (i + 1)) / n;
      d += i % 2 ? `M${f(p)} ${f(-t / 2)}L${f(q)} ${f(t / 2)}` : `M${f(p)} ${f(t / 2)}L${f(q)} ${f(-t / 2)}`;
      e += `M${f(q)} ${f(-t / 2)}V${f(t / 2)}`;
    }
    return G(
      x,
      y,
      `<path d="${d}${e}" stroke="${o.c2 || '#56676f'}" stroke-width="${o.w || 1.1}" fill="none"/><path d="M0 ${f(t / 2)}H${f(L)}" stroke="#4a5a62" stroke-width="${f((o.w || 1.1) * 1.9)}"/><path d="M0 ${f(-t / 2)}H${f(L)}" stroke="${o.c || '#93a6ae'}" stroke-width="${f((o.w || 1.1) * 1.9)}"/>`,
      a
    );
  };
  K.lamp = (x, y, c = '#ffe2a6', z = 1.5, b = 0) =>
    `<g${b ? ` class="stb${b}"` : ''}><circle cx="${f(x)}" cy="${f(y)}" r="${f(z * 3.4)}" fill="${c}" opacity=".2"/><circle cx="${f(x)}" cy="${f(y)}" r="${z}" fill="${c}"/></g>`;
  K.flood = (x, y, a, L, w = 26) =>
    G(x, y, `<path d="M-2 0L${-w} ${L}H${w}L2 0Z" fill="url(#stF)"/><rect x="-3" y="-2.5" width="6" height="3.5" fill="#e9f3f1"/>`, a);
  K.tank = (x, y, a, b, c = 'stB') =>
    `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${a}" ry="${b}" fill="url(#${c})" stroke="#0a1412" stroke-width=".8"/><path d="M${f(x - a)} ${f(y)}A${a} ${f(b * 0.22)} 0 0 0 ${f(x + a)} ${f(y)}" fill="none" stroke="#0a1412" stroke-opacity=".5" stroke-width=".8"/>`;
  K.sol = (x, y, w, h) => {
    let d = '';
    const n = Math.max(2, Math.round(w / 9)),
      m = Math.max(2, Math.round(h / 9));
    for (let i = 1; i < n; i++) d += `M${f(x + (w * i) / n)} ${f(y)}v${f(h)}`;
    for (let i = 1; i < m; i++) d += `M${f(x)} ${f(y + (h * i) / m)}h${f(w)}`;
    return (
      R(x, y, w, h, 'url(#stS)', ' stroke="#9fb4bd" stroke-width="1"') +
      `<path d="${d}" stroke="#7fb0d0" stroke-opacity=".32" stroke-width=".5"/>`
    );
  };
  K.rad = (x, y, w, h) => {
    let d = '';
    for (let i = y + 3; i < y + h; i += 4) d += `M${f(x)} ${f(i)}h${f(w)}`;
    return (
      R(x, y, w, h, '#c9d4d3', ' stroke="#0a1412" stroke-width=".7" opacity=".85"') + `<path d="${d}" stroke="#5f7077" stroke-width=".9"/>`
    );
  };
  K.dish = (x, y, z, a) =>
    G(
      x,
      y,
      `<path d="M0 ${f(z * 0.9)}L${f(-z * 0.35)} 0M0 ${f(z * 0.9)}L${f(z * 0.35)} 0" stroke="#7f929c" stroke-width="1.4"/><path d="M${-z} ${f(-z * 0.42)}Q0 ${f(z * 0.62)} ${z} ${f(-z * 0.42)}Z" fill="url(#stC)" stroke="#0a1412" stroke-width=".8"/><ellipse cx="0" cy="${f(-z * 0.42)}" rx="${z}" ry="${f(z * 0.2)}" fill="#dfe8e6" stroke="#0a1412" stroke-width=".7"/><path d="M${f(-z * 0.6)} ${f(-z * 0.42)}L0 ${f(-z * 1.05)}L${f(z * 0.6)} ${f(-z * 0.42)}" stroke="#7f929c" stroke-width=".9" fill="none"/><circle cx="0" cy="${f(-z * 1.05)}" r="${f(Math.max(1.4, z * 0.09))}" fill="#ffdf9a"/>`,
      a
    );
  K.mast = (x, y, h, c = '#ff6a5a') =>
    ln(x, y, x, y - h, '#8ea1a9', 1.3) +
    ln(x - 4, y - h * 0.55, x + 4, y - h * 0.55, '#8ea1a9', 0.9) +
    ln(x - 2.5, y - h * 0.78, x + 2.5, y - h * 0.78, '#8ea1a9', 0.8) +
    K.lamp(x, y - h, c, 1.3, 1 + Math.floor(r() * 3));
  // fine work that shows when you zoom in: seams, hatches, raised plates, pipes, rivet lines
  K.grit = (x, y, w, h, q = 1) => {
    let a = '',
      b = '',
      c = '',
      d = '',
      e = '';
    const N = Math.round(((w * h) / 95) * q);
    for (let i = 0; i < N; i++) {
      const u = x + r() * w,
        v = y + r() * h,
        m = 2 + r() * 9,
        z = 1.4 + r() * 3.4,
        t = r();
      if (t < 0.42) a += `M${f(u)} ${f(v)}h${f(m)}v${f(z)}h${f(-m)}z`;
      else if (t < 0.58) b += `M${f(u)} ${f(v)}h${f(m)}v${f(z)}h${f(-m)}z`;
      else if (t < 0.72) c += `M${f(u)} ${f(v)}h${f(m)}v${f(z)}h${f(-m)}z`;
      else if (t < 0.86) d += `M${f(u)} ${f(v)}h${f(m * 1.6)}`;
      else e += `M${f(u)} ${f(v)}h${f(m * 2.2)}${r() < 0.5 ? 'v' + f(z * (r() < 0.5 ? -1 : 1)) : ''}`;
    }
    return `<path d="${b}" fill="#eef6f4" opacity=".13"/><path d="${c}" fill="#0a1412" opacity=".2"/><path d="${a}" fill="none" stroke="#0a1412" stroke-opacity=".5" stroke-width=".32"/><path d="${d}" stroke="#0a1412" stroke-opacity=".6" stroke-width=".5" stroke-dasharray=".5 1"/><path d="${e}" fill="none" stroke="#cfdcdc" stroke-opacity=".45" stroke-width=".45"/>`;
  };
  // ships. b is how much of the hull is plated, from the left; the rest is bare frames
  const hull = (path, x0, x1, top, bot, b, g, more) => {
    const id = 'h' + Math.floor(r() * 1e9).toString(36),
      gr = K.grit(x0, top, (x1 - x0) * Math.min(1, b + 0.05), bot - top);
    if (b >= 1)
      return (
        `<clipPath id="${id}a"><path d="${path}"/></clipPath><path d="${path}" fill="url(#${g})" stroke="#0a1412" stroke-width="1"/><g clip-path="url(#${id}a)">${gr}</g>` +
        more
      );
    const c = x0 + (x1 - x0) * b;
    let d = '';
    for (let i = x0; i <= x1; i += 7) d += `M${f(i)} ${top}V${bot}`;
    let e = '';
    for (let k = 1; k < 4; k++) e += `M${x0} ${f(top + ((bot - top) * k) / 4)}H${x1}`;
    let j = `M${f(c)} ${top - 1}`;
    for (let y = top; y < bot + 6; y += 6) j += `L${f(c + (r() - 0.4) * 13)} ${f(y + 3)}`;
    j += `L${f(c)} ${bot + 1}H${x0 - 2}V${top - 1}Z`;
    return (
      `<clipPath id="${id}a"><path d="${path}"/></clipPath><clipPath id="${id}b"><path d="${j}"/></clipPath><g clip-path="url(#${id}a)"><path d="${path}" fill="#0d1a1c"/><path d="${e}" stroke="#4d5e66" stroke-width="1.2"/><path d="${d}" stroke="#8b9ea6" stroke-width="1.5"/></g><path d="${path}" fill="none" stroke="#8b9ea6" stroke-width="1.4"/><g clip-path="url(#${id}b)"><path d="${path}" fill="url(#${g})" stroke="#0a1412" stroke-width="1"/><g clip-path="url(#${id}a)">${gr}</g>${more}</g>` +
      [0, 1, 2, 3]
        .map(k => K.lamp(c + (r() - 0.3) * 22, top + (bot - top) * (0.15 + r() * 0.7), k % 2 ? '#bfe6ff' : '#ffffff', 1.2, 1 + (k % 3)))
        .join('')
    );
  };
  // a JumpShip: long, thin, drive core amidships, grav deck forward, sail mast astern
  K.jump = (x, y, L, b = 1) => {
    const u = L / 100,
      h = 5.2 * u,
      p = `M${f(-50 * u)} ${f(-h * 0.35)}L${f(-44 * u)} ${f(-h)}H${f(-24 * u)}L${f(-20 * u)} ${f(-h * 0.62)}H${f(20 * u)}L${f(24 * u)} ${f(-h * 0.95)}H${f(42 * u)}L${f(47 * u)} ${f(-h * 0.45)}V${f(h * 0.45)}L${f(42 * u)} ${f(h * 0.95)}H${f(24 * u)}L${f(20 * u)} ${f(h * 0.62)}H${f(-20 * u)}L${f(-24 * u)} ${f(h)}H${f(-44 * u)}L${f(-50 * u)} ${f(h * 0.35)}Z`;
    let m = '';
    for (let i = -18; i <= 18; i += 6)
      m +=
        R(i * u - 1.1 * u, -h * 0.8, 2.2 * u, h * 1.6, 'url(#stD)', ' stroke="#0a1412" stroke-width=".6"') +
        `<path d="M${f(i * u - 0.55 * u)} ${f(-h * 0.8)}v${f(h * 1.6)}M${f(i * u + 0.55 * u)} ${f(-h * 0.8)}v${f(h * 1.6)}" stroke="#9fb2b9" stroke-opacity=".35" stroke-width=".4"/>` +
        R(i * u - 0.7 * u, -h * 0.12, 1.4 * u, h * 0.24, i % 4 ? '#26323a' : '#c8963a', ' stroke="#0a1412" stroke-width=".3"');
    m +=
      K.win(-43 * u, -h * 0.6, 18 * u, h * 1.3, 0.55, 4, 4.5) +
      K.win(26 * u, -h * 0.55, 14 * u, h * 1.2, 0.5, 4, 4.5) +
      R(-24 * u, -h, 1.3 * u, h * 2, '#c8963a');
    const ring = `<ellipse cx="${f(-34 * u)}" cy="0" rx="${f(2.6 * u)}" ry="${f(h * 2.1)}" fill="none" stroke="url(#stA)" stroke-width="${f(1.9 * u)}"/><ellipse cx="${f(-34 * u)}" cy="0" rx="${f(2.6 * u)}" ry="${f(h * 2.1)}" fill="none" stroke="#ffdf9a" stroke-width=".9" stroke-dasharray="2 5"/>`;
    return G(
      x,
      y,
      ln(47 * u, 0, 56 * u, 0, '#93a6ae', 2) +
        ln(56 * u, -h * 1.5, 56 * u, h * 1.5, '#93a6ae', 1.6) +
        hull(p, -50 * u, 47 * u, -h, h, b, 'stA', m) +
        (b > 0.35 ? ring : '') +
        (b >= 1 ? K.lamp(-50 * u, 0, '#7fffd0', 1.3, 1) : '')
    );
  };
  // a WarShip: deep armoured hull, stepped upper works, drive block with bells
  K.war = (x, y, L, b = 1) => {
    const u = L / 100,
      p = `M${f(-50 * u)} ${f(1 * u)}L${f(-40 * u)} ${f(-4.6 * u)}L${f(-14 * u)} ${f(-7.4 * u)}H${f(28 * u)}L${f(32 * u)} ${f(-9.6 * u)}H${f(43 * u)}V${f(8.6 * u)}H${f(30 * u)}L${f(24 * u)} ${f(7 * u)}H${f(-20 * u)}L${f(-42 * u)} ${f(4.4 * u)}Z`;
    let d = '',
      m = '';
    for (let i = -36; i < 42; i += 8) d += `M${f(i * u)} ${f(-9 * u)}L${f((i + 2) * u)} ${f(9 * u)}`;
    m +=
      `<path d="${d}" stroke="#0a1412" stroke-opacity=".4" stroke-width=".8"/><path d="M${f(-44 * u)} ${f(1.3 * u)}L${f(43 * u)} ${f(0.6 * u)}" stroke="#0a1412" stroke-opacity=".55" stroke-width="1.4"/><path d="M${f(-38 * u)} ${f(-4.6 * u)}L${f(-14 * u)} ${f(-7 * u)}H${f(28 * u)}" stroke="#eaf4f2" stroke-opacity=".5" stroke-width=".8" fill="none"/>` +
      K.win(-16 * u, -4.6 * u, 44 * u, 3.8 * u, 0.5, 4.4, 4.6) +
      K.win(-20 * u, 2.6 * u, 38 * u, 3 * u, 0.35, 6, 5);
    for (let i = 0; i < 5; i++) m += R((-28 + i * 11) * u, -0.9 * u, 3.4 * u, 1.6 * u, '#26323a', ' stroke="#0a1412" stroke-width=".5"');
    m += R(33 * u, -9.6 * u, 2 * u, 18.2 * u, '#a9432f') + R(36 * u, -9.6 * u, 0.8 * u, 18.2 * u, '#a9432f');
    let t = '';
    if (b > 0.55)
      t += G(
        2 * u,
        -7.4 * u,
        K.box(-8 * u, -4.4 * u, 17 * u, 4.6 * u, { lit: 0.7, p: 12 }) +
          K.box(-3 * u, -7.6 * u, 8 * u, 3.4 * u, { lit: 0.8, p: 10 }) +
          K.mast(2 * u, -7.4 * u, 7 * u)
      );
    if (b > 0.3)
      [-24, -14, 20].forEach(q => {
        if ((q + 50) / 93 < b)
          t += G(
            q * u,
            (q < -15 ? -6.4 : -7.4) * u,
            `<path d="M0 -1.2H${f(-6 * u)}M0 -2.4H${f(-6 * u)}" stroke="#b7c5ca" stroke-width="1.2"/>` +
              R(-1.4 * u, -2.2 * u, 3.6 * u, 2.4 * u, 'url(#stD)', ' rx="1.2" stroke="#0a1412" stroke-width=".7"')
          );
      });
    const bell =
      b >= 0.95
        ? [-5.6, -0.4, 4.8]
            .map(
              q =>
                `<path d="M${f(43 * u)} ${f((q - 1.5) * u)}L${f(48 * u)} ${f((q - 2.6) * u)}V${f((q + 2.6) * u)}L${f(43 * u)} ${f((q + 1.5) * u)}Z" fill="url(#stD)" stroke="#0a1412" stroke-width=".8"/>`
            )
            .join('')
        : '';
    return G(x, y, bell + t + hull(p, -50 * u, 43 * u, -9.8 * u, 8.8 * u, b, 'stA', m));
  };
  // DropShips: the egg-shaped kind and the winged kind
  K.egg = (x, y, z, b = 1, g = 'stC') => {
    const p = `M0 ${-z}C${f(z * 0.62)} ${f(-z * 0.92)} ${f(z * 0.86)} ${f(-z * 0.2)} ${f(z * 0.8)} ${f(z * 0.35)}C${f(z * 0.74)} ${f(z * 0.75)} ${f(z * 0.5)} ${f(z * 0.9)} ${f(z * 0.4)} ${f(z * 0.92)}H${f(-z * 0.4)}C${f(-z * 0.5)} ${f(z * 0.9)} ${f(-z * 0.74)} ${f(z * 0.75)} ${f(-z * 0.8)} ${f(z * 0.35)}C${f(-z * 0.86)} ${f(-z * 0.2)} ${f(-z * 0.62)} ${f(-z * 0.92)} 0 ${-z}Z`;
    let m = '';
    [-0.55, -0.2, 0.15, 0.5].forEach(
      k =>
        (m += `<path d="M${f(-z * 0.86)} ${f(z * k)}Q0 ${f(z * k + z * 0.2)} ${f(z * 0.86)} ${f(z * k)}" stroke="#0a1412" stroke-opacity=".45" stroke-width=".9" fill="none"/>`)
    );
    m +=
      [-0.62, 0.12].map(k => R(z * k, z * 0.32, z * 0.5, z * 0.36, '#2a363d', ' stroke="#0a1412" stroke-width=".7"')).join('') +
      K.win(-z * 0.45, -z * 0.42, z * 0.9, z * 0.16, 0.7, 4, 5) +
      K.win(-z * 0.6, -z * 0.04, z * 1.2, z * 0.14, 0.5, 4, 5) +
      `<path d="M${f(-z * 0.25)} ${f(-z * 0.9)}Q0 ${f(-z * 0.74)} ${f(z * 0.25)} ${f(-z * 0.9)}" stroke="#c8963a" stroke-width="2" fill="none"/>`;
    return G(
      x,
      y,
      (b >= 0.9
        ? [-0.5, 0.5]
            .map(
              k =>
                `<path d="M${f(z * k)} ${f(z * 0.75)}L${f(z * k * 1.5)} ${f(z * 1.12)}h${f(k > 0 ? -z * 0.24 : z * 0.24)}" stroke="#7f929c" stroke-width="2.4" fill="none"/>`
            )
            .join('') + R(-z * 0.3, z * 0.9, z * 0.6, z * 0.13, 'url(#stD)', ' stroke="#0a1412" stroke-width=".7"')
        : '') + hull(p, f(-z * 0.86), f(z * 0.86), -z, f(z * 0.93), b, g, m)
    );
  };
  K.wing = (x, y, L, b = 1) => {
    const u = L / 100,
      p = `M${f(-50 * u)} ${f(2 * u)}Q${f(-40 * u)} ${f(-6 * u)} ${f(-22 * u)} ${f(-8 * u)}H${f(22 * u)}L${f(34 * u)} ${f(-22 * u)}H${f(44 * u)}L${f(42 * u)} ${f(-6 * u)}L${f(46 * u)} ${f(7 * u)}H${f(-34 * u)}Q${f(-46 * u)} ${f(6 * u)} ${f(-50 * u)} ${f(2 * u)}Z`;
    const m =
      `<path d="M${f(-10 * u)} ${f(4 * u)}L${f(30 * u)} ${f(8 * u)}H${f(40 * u)}L${f(36 * u)} ${f(3 * u)}Z" fill="#46565e" stroke="#0a1412" stroke-width=".7"/>` +
      R(-4 * u, -5 * u, 16 * u, 8 * u, '#2a363d', ' stroke="#0a1412" stroke-width=".7"') +
      K.win(-34 * u, -4.6 * u, 24 * u, 4 * u, 0.7, 4, 5) +
      R(-24 * u, -8 * u, 1.6 * u, 15 * u, '#c8963a');
    return G(
      x,
      y,
      (b >= 0.9 ? R(44 * u, -4 * u, 5 * u, 9 * u, 'url(#stD)', ' stroke="#0a1412" stroke-width=".7"') : '') +
        hull(p, -50 * u, 46 * u, -22 * u, 8 * u, b, 'stC', m)
    );
  };
  return K;
};
function STNART(P, sys) {
  const K = STNKIT(sys + P.n),
    { r, G, R, ln, box, truss, lamp, flood, tank, sol, rad, dish, mast } = K,
    k = STNK(P),
    t = (P.ty + ' ' + P.n).toLowerCase(),
    flip = r() < 0.5 ? -1 : 1,
    pick = a => a[Math.floor(r() * a.length)];
  let o = '';
  const tower = (x, y, w = 46, h = 150) =>
    box(x - w / 2, y - h / 2, w, h, { lit: 0.62, v: 24, p: 15 }) +
    box(x - w * 0.36, y - h / 2 - 16, w * 0.72, 16, { lit: 0.9, p: 12 }) +
    box(x - w * 0.62, y - h * 0.12, w * 1.24, 18, { g: 'stC', lit: 0.8, p: 14 }) +
    mast(x - 6, y - h / 2 - 16, 30) +
    mast(x + 9, y - h / 2 - 16, 19, '#7fffd0') +
    rad(x - w / 2 - 15, y + h * 0.12, 13, h * 0.32);
  const boom = (x, y, u, v) => truss(x, y, u, v, 7, { w: 0.8 });
  const moor = (x, y, z) => (r() < 0.6 ? K.egg(x, y, z, 1, pick(['stC', 'stA'])) : K.wing(x, y, z * 3.1, 1));
  if (k === 'yard') {
    const war = /warship|fleet|naval|star league|clan ship|exile|clan naval/.test(t) && !/dropship (yard|repair|main|fact)/.test(t),
      jump = /jumpship/.test(t) || /starliner/.test(t),
      drop = /dropship/.test(t) && !war && !jump,
      fix = /repair|drydock|dry dock|pressur|mainten/.test(t),
      small = /small|repair|mainten/.test(t);
    let hy = war ? 2 : -44;
    const H = drop ? 128 : small ? 104 : 118,
      X0 = -292,
      X1 = 292,
      bays = drop ? 3 : 2,
      cr = (x, d) =>
        R(x - 11, -H - 4, 22, 13, '#c8963a', ' stroke="#0a1412" stroke-width=".8"') +
        ln(x - 5, -H + 9, x - 5, -H + 9 + d, '#aebcc2', 0.8) +
        ln(x + 5, -H + 9, x + 5, -H + 9 + d, '#aebcc2', 0.8) +
        R(x - 9, -H + 9 + d, 18, 4, '#7f929c');
    // far side of the frame, dimmer
    o += `<g opacity=".45">${truss(X0 + 16, -H - 15, X1 + 16, -H - 15, 12, { w: 0.8 })}${truss(X0 + 16, H - 13, X1 + 16, H - 13, 12, { w: 0.8 })}${Array.from(
      { length: bays * 2 + 1 },
      (_, i) => {
        const x = X0 + 16 + ((X1 - X0) * i) / (bays * 2);
        return truss(x, -H - 15, x, H - 13, 8, { w: 0.7 });
      }
    ).join('')}</g>`;
    if (fix)
      o +=
        R(X0, -H + 4, (X1 - X0) * (small ? 0.42 : 0.5), 2 * H - 8, '#1b272c', ' stroke="#4a5a62" stroke-width="1"') +
        Array.from({ length: 7 }, (_, i) =>
          ln(
            X0 + 8,
            -H + 18 + (i * (2 * H - 36)) / 6,
            X0 + (X1 - X0) * (small ? 0.42 : 0.5) - 8,
            -H + 18 + (i * (2 * H - 36)) / 6,
            '#2f3e45',
            2
          )
        ).join('');
    // lights shine on the hulls
    [-210, -80, 70, 205].forEach((x, i) => {
      o += flood(x, -H + 7, (r() - 0.5) * 16, H * 1.35, 30);
      if (i % 2) o += flood(x + 30, H - 7, 180 + (r() - 0.5) * 16, H * 1.1, 26);
    });
    if (drop) {
      [-196, 0, 196].forEach((x, i) => {
        const b = [1, 0.42 + r() * 0.3, 0.12 + r() * 0.12][(i * flip + 3) % 3];
        o += /wing|aerodyne/.test(t) || (i === 1 && r() < 0.4) ? K.wing(x, 6, 170, b) : K.egg(x, 4, 82, b, i % 2 ? 'stA' : 'stC');
      });
    } else if (war) {
      o += K.war(0, small ? 0 : 4, small ? 430 : 530, fix ? 1 : 0.45 + r() * 0.4);
    } else if (jump) {
      o += K.jump(-6, -44, 540, 1) + K.jump(-6, 52, 540, 0.3 + r() * 0.45);
    } else if (r() < 0.5) {
      hy = 2;
      o += K.war(10, 2, 470, 0.4 + r() * 0.5);
    } else o += K.jump(0, -46, 520, fix ? 1 : 0.35 + r() * 0.5) + K.egg(-150, 58, 42, 1) + K.wing(90, 62, 170, 0.4 + r() * 0.4);
    if (fix && !drop)
      for (let i = 0; i < 4; i++) {
        const x = -170 + i * 104 + r() * 22,
          y = hy + (r() - 0.5) * 24;
        o +=
          `<path d="M${K.f(x)} ${K.f(y)}l7 -6 9 3 5 8 -6 7 -11 -1Z" fill="#0b1416" stroke="#8a5a3a" stroke-width="1"/>` +
          ln(x + 2, y - 4, x + 15, y + 6, '#6d7f87', 1) +
          lamp(x + 8, y, '#bfe6ff', 1.3, 1 + (i % 3));
      }
    // clamps and gantries
    for (let i = 0; i < bays * 2; i++) {
      const x = X0 + ((X1 - X0) * (i + 0.5)) / (bays * 2) + (r() - 0.5) * 20;
      o += cr(x, drop ? 16 + r() * 14 : jump ? 22 + r() * 10 : 28 + r() * 20);
      if (!drop) o += truss(x + 24, H - 4, x + 24, H - 34 - r() * 12, 6, { w: 0.7 }) + R(x + 15, H - 41 - r() * 8, 18, 5, '#7f929c');
    }
    // near side of the frame
    o += truss(X0 - 6, -H, X1 + 6, -H, 17, { w: 1.3 }) + truss(X0 - 6, H, X1 + 6, H, 17, { w: 1.3 });
    for (let i = 0; i <= bays; i++) {
      const x = X0 + ((X1 - X0) * i) / bays;
      o +=
        truss(x, -H, x, H, i && i < bays ? 9 : 14, { w: 1.2 }) +
        R(x - 11, -H - 11, 22, 22, 'url(#stD)', ' stroke="#0a1412" stroke-width=".8"') +
        R(x - 11, H - 11, 22, 22, 'url(#stD)', ' stroke="#0a1412" stroke-width=".8"') +
        lamp(x, -H, '#ff6a5a', 1.7, 1 + (i % 3)) +
        lamp(x, H, '#ff6a5a', 1.7, 1 + ((i + 1) % 3));
    }
    for (let i = 0; i < 9; i++) {
      const x = X0 + 34 + i * 64;
      o += lamp(x, -H + 10, '#ffe2a6', 1.2);
    }
    // workshops above and below, and the yard's tower
    const a = X0 + 30 + r() * 60;
    o +=
      box(a, -H - 38, 96, 28, { lit: 0.6 }) +
      box(a + 104, -H - 31, 58, 21, { g: 'stC', lit: 0.75 }) +
      box(X1 - 190, -H - 34, 120, 24, { lit: 0.5 }) +
      box(X0 + 70, H + 10, 130, 26, { lit: 0.55 }) +
      box(X1 - 170, H + 10, 84, 20, { g: 'stC', lit: 0.7 }) +
      tank(20, H + 25, 15, 14) +
      tank(52, H + 25, 15, 14) +
      tank(-12, H + 25, 15, 14) +
      mast(X1 - 120, -H - 34, 26);
    o =
      `<g transform="translate(-22 0) scale(.94 1)">${o}</g>` +
      truss(252, -20, 300, -20, 9) +
      truss(252, 24, 300, 24, 9) +
      tower(322, 0, 48, 190) +
      sol(268, -H - 66, 86, 42) +
      ln(311, -H - 24, 311, -88, '#93a6ae', 2);
  } else if (k === 'fort') {
    const arm = (x, y, s) =>
      box(s > 0 ? x : x - 78, y - 9, 78, 18, { g: 'stD', lit: 0.3 }) +
      G(
        x + s * 84,
        y,
        `<circle r="15" fill="url(#stB)" stroke="#0a1412"/><path d="M0 -4H${s * 36}M0 4H${s * 36}" stroke="#b7c5ca" stroke-width="3"/><path d="M${s * 30} -4h${s * 8}M${s * 30} 4h${s * 8}" stroke="#56676f" stroke-width="5"/><circle r="6" fill="#33424a" stroke="#0a1412"/>`
      ) +
      lamp(x + s * 84, y - 19, '#ff6a5a', 1.4, 2);
    const pr = /prison/.test(t);
    o += truss(-300, 96, 300, 96, 13, { w: 1.1 }) + truss(-300, -104, 300, -104, 10, { w: 0.9 });
    [
      [-225, 1],
      [-120, 0.9],
      [120, 0.9],
      [225, 1]
    ].forEach(([x, q], i) => {
      o += boom(x, 96, x, 122) + R(x - 12, 120, 24, 5, '#7f929c');
      o += moor(x, 152, 27 * q) + lamp(x - 14, 118, '#7fffd0', 1.2, 1 + (i % 3));
    });
    if (!pr)
      o +=
        G(0, 0, K.war(-150, -142, 210, 1)) +
        (r() < 0.6 ? K.jump(180, -138, 220, 1) : K.war(170, -140, 190, 1)) +
        boom(-150, -104, -150, -124) +
        boom(170, -104, 170, -122);
    [-52, 10, 60].forEach((y, i) => {
      o += arm(-96 + (i === 1 ? -14 : 0), y - 4, -1) + arm(96 + (i === 1 ? 14 : 0), y - 4, 1);
    });
    o +=
      box(-62, -96, 124, 30, { g: 'stA', lit: 0.6 }) +
      `<path d="M-112 -44L-78 -72H78L112 -44V58L78 86H-78L-112 58Z" fill="url(#stA)" stroke="#0a1412"/><path d="M-112 -44H112M-112 58H112M-78 -72V86M78 -72V86M-112 6H112M-38 -72V86M38 -72V86" stroke="#0a1412" stroke-opacity=".5" fill="none"/><path d="M-111 -44L-78 -71.5H78L111 -44" stroke="#eaf4f2" stroke-opacity=".55" fill="none"/>` +
      K.win(-104, -38, 208, 40, pr ? 0.25 : 0.5, 6, 7) +
      K.win(-104, 12, 208, 40, pr ? 0.2 : 0.42, 6, 8) +
      K.win(-70, -66, 140, 16, 0.6, 6, 7) +
      R(-20, 14, 40, 34, '#111c20', ' stroke="#c8963a" stroke-width="1.6"') +
      lamp(-14, 31, '#ffe2a6', 1.6) +
      lamp(14, 31, '#ffe2a6', 1.6) +
      box(-44, 86, 88, 18, { g: 'stD', lit: 0.5 }) +
      box(-30, -122, 60, 27, { g: 'stC', lit: 0.85, p: 12 }) +
      mast(-16, -122, 34) +
      mast(12, -122, 48, '#7fffd0') +
      dish(40, -108, 13, 24) +
      rad(-118, 66, 30, 24) +
      rad(88, 66, 30, 24);
  } else if (k === 'hab') {
    const twin = /twin|colonies|930|cylinder/.test(t) || r() < 0.18,
      green = /garden/.test(t);
    const ring = (x, a, b, w, f) => {
      const n = 26,
        back = `<path d="M${x} ${-b}A${a} ${b} 0 0 1 ${x} ${b}" fill="none" stroke="#3b4a52" stroke-width="${w}"/>`,
        front = `<path d="M${x} ${-b}A${a} ${b} 0 0 0 ${x} ${b}" fill="none" stroke="#0a1412" stroke-width="${w + 2}"/><path d="M${x} ${-b}A${a} ${b} 0 0 0 ${x} ${b}" fill="none" stroke="url(#stA)" stroke-width="${w}"/><path d="M${x - w * 0.28} ${-b}A${a} ${b} 0 0 0 ${x - w * 0.28} ${b}" fill="none" stroke="#ffdf9a" stroke-width="2" stroke-dasharray="2.6 3.2 2.6 3.2 2.6 9"/><path d="M${x + w * 0.2} ${-b}A${a} ${b} 0 0 0 ${x + w * 0.2} ${b}" fill="none" stroke="#cfe8ff" stroke-width="1.4" stroke-dasharray="2 7 2 4"/><path d="M${x} ${-b}A${a} ${b} 0 0 0 ${x} ${b}" fill="none" stroke="#0a1412" stroke-opacity=".5" stroke-width="${w}" stroke-dasharray="1 ${f || 22}"/>`;
      return [
        back + [-0.86, -0.3, 0.3, 0.86].map(q => ln(x, 0, x + a * Math.sqrt(1 - q * q) * 0.96, b * q, '#4a5a62', 4)).join(''),
        [-0.8, 0, 0.8]
          .map(
            q =>
              ln(x, 0, x - a * Math.sqrt(1 - q * q) * 0.96, b * q, '#8b9ea6', 5) +
              ln(x, 0, x - a * Math.sqrt(1 - q * q) * 0.96, b * q, '#0a1412', 0.8)
          )
          .join('') + front
      ];
    };
    if (twin) {
      [-78, 78].forEach((y, i) => {
        o += G(
          i ? 14 : -14,
          y,
          box(-232, -46, 464, 92, { g: 'stA', lit: 0, p: 29, rx: 10 }) +
            [-30, -6, 18]
              .map(
                (q, j) =>
                  R(-222, q, 444, 15, j === 1 && green ? '#2f6a45' : '#16252c', ' stroke="#0a1412" stroke-width=".6"') +
                  K.win(-218, q + 3, 436, 11, 0.72, 4.6, 4.6)
              )
              .join('') +
            `<ellipse cx="-232" cy="0" rx="13" ry="46" fill="url(#stC)" stroke="#0a1412"/><ellipse cx="-232" cy="0" rx="5" ry="17" fill="#ffdf9a" opacity=".85"/><path d="M232 -46Q258 0 232 46Z" fill="url(#stD)" stroke="#0a1412"/>` +
            mast(180, -46, 24)
        );
      });
      o +=
        truss(-120, -32, -120, 32, 14) +
        truss(120, -32, 120, 32, 14) +
        box(-30, -20, 60, 40, { lit: 0.7, g: 'stC' }) +
        sol(262, -96, 62, 86) +
        sol(262, 14, 62, 86) +
        boom(30, 0, 262, 0) +
        moor(-296, 0, 30);
    } else {
      const A = ring(-96, 46, 150, 26),
        B = ring(96, 46, 150, 26, 17);
      o +=
        A[0] +
        B[0] +
        truss(-330, 0, -250, 0, 9) +
        truss(250, 0, 330, 0, 9) +
        sol(-352, -92, 54, 80) +
        sol(-352, 12, 54, 80) +
        sol(298, -92, 54, 80) +
        sol(298, 12, 54, 80) +
        box(-252, -24, 504, 48, { lit: 0.55, p: 21, v: 24 }) +
        box(-205, -37, 56, 74, { g: 'stC', lit: 0.75 }) +
        box(150, -37, 56, 74, { g: 'stC', lit: 0.75 }) +
        box(-32, -52, 64, 104, { g: 'stA', lit: 0.7, v: 18 });
      if (green)
        o += `<path d="M-32 -52A32 34 0 0 1 32 -52Z" fill="#2f7a4c" opacity=".9" stroke="#cfe8e0"/><path d="M-20 -53q6 -16 12 0M0 -53q8 -22 16 0" fill="#58b06f"/><path d="M-32 -52A32 34 0 0 1 32 -52M0 -86V-52M-22 -76L-14 -52M22 -76L14 -52" fill="none" stroke="#dff3ea" stroke-opacity=".7"/>`;
      else o += mast(-10, -52, 40) + dish(16, -66, 13, -14);
      o += A[1] + B[1] + boom(-178, 37, -178, 84) + moor(-178, 110, 25) + boom(178, 37, 178, 84) + moor(178, 112, 23);
    }
  } else if (k === 'works') {
    o += truss(-318, 40, 318, 40, 18, { w: 1.3 }) + truss(-318, -70, 240, -70, 10, { w: 0.9 });
    [-240, -120, 0, 120].forEach(x => (o += truss(x, -70, x, 40, 8, { w: 0.8 })));
    const refine = /refiner|gas|ice|atmos/.test(t);
    if (refine)
      [-262, -190, -118].forEach(
        (x, i) =>
          (o +=
            tank(x, -18, 32, 32 + (i % 2) * 4, i % 2 ? 'stC' : 'stB') +
            ln(x, 16, x, 40, '#8b9ea6', 4) +
            lamp(x, -54, '#ff6a5a', 1.3, 1 + (i % 3)))
      );
    else
      o +=
        box(-300, -52, 170, 78, { lit: 0.45, v: 19 }) +
        box(-270, -90, 70, 38, { g: 'stC', lit: 0.7 }) +
        R(-180, -30, 34, 44, '#111c20', ' stroke="#c8963a" stroke-width="1.5"') +
        lamp(-163, -8, '#ffb36b', 2.4, 2);
    o +=
      box(-84, -62, 150, 88, { lit: 0.42, v: 22 }) +
      box(-60, -96, 54, 34, { g: 'stD', lit: 0.6 }) +
      [88, 112, 136]
        .map(
          (x, i) =>
            R(x, -92 + i * 7, 15, 118 - i * 7, 'url(#stV)', ' stroke="#0a1412" stroke-width=".8"') +
            R(x - 1.5, -94 + i * 7, 18, 5, '#c8963a') +
            lamp(x + 7.5, -98 + i * 7, '#ffb36b', 1.8, 1 + i)
        )
        .join('') +
      box(170, -40, 120, 66, { g: 'stA', lit: 0.55, v: 16 }) +
      box(196, -64, 58, 24, { g: 'stC', lit: 0.8 });
    let c = '';
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 2 + Math.floor(r() * 3); j++)
        c +=
          R(
            -300 + i * 30,
            54 + j * 14,
            27,
            12,
            pick(['#8a4a34', '#3f6f92', '#9a8a4a', '#56676f', '#3f7a63', '#7f929c']),
            ' stroke="#0a1412" stroke-width=".8"'
          ) +
          ln(-291 + i * 30, 55 + j * 14, -291 + i * 30, 65 + j * 14, '#0a1412', 0.6) +
          ln(-282 + i * 30, 55 + j * 14, -282 + i * 30, 65 + j * 14, '#0a1412', 0.6);
    o += c;
    o +=
      `<path d="M-160 -4C-150 26 -100 18 -84 0M66 -20H88M151 -10H170M-226 -52V-70" stroke="#aebcc2" stroke-width="4" fill="none"/>` +
      rad(300, -58, 30, 42) +
      rad(300, -10, 30, 42) +
      sol(-346, -150, 120, 44) +
      ln(-286, -106, -286, -70, '#93a6ae', 2) +
      sol(210, -150, 120, 44) +
      ln(256, -106, 256, -64, '#93a6ae', 2) +
      mast(-30, -96, 38) +
      mast(40, -62, 26, '#7fffd0') +
      boom(180, 49, 180, 84) +
      K.egg(180, 122, 38, 1, 'stA') +
      boom(276, 49, 276, 80) +
      K.egg(276, 112, 32, 1);
    if (/cargo|mining/.test(t)) o += K.wing(-60, 132, 170, 1);
  } else if (k === 'lab') {
    o +=
      truss(-300, 0, 300, 0, 11, { w: 1 }) +
      sol(-346, -78, 112, 62) +
      sol(-346, 16, 112, 62) +
      sol(234, -78, 112, 62) +
      sol(234, 16, 112, 62) +
      box(-150, -30, 300, 60, { lit: 0.55, v: 20, p: 22 }) +
      box(-60, -58, 120, 116, { g: 'stC', lit: 0.65, v: 20 }) +
      box(-34, -86, 68, 28, { lit: 0.8 }) +
      box(-34, 58, 68, 26, { g: 'stD', lit: 0.6 }) +
      dish(0, -140, 56, 0) +
      dish(-112, -50, 24, -26) +
      dish(112, -50, 24, 26) +
      boom(-112, 30, -112, 70) +
      R(-124, 70, 24, 16, 'url(#stC)', ' stroke="#0a1412"') +
      dish(-112, 102, 17, 180) +
      boom(112, 30, 112, 78) +
      moor(112, 106, 26) +
      mast(-48, -58, 44) +
      mast(48, -58, 36, '#7fffd0') +
      rad(-196, -24, 28, 20) +
      rad(168, -24, 28, 20) +
      tank(-176, 22, 13, 11) +
      tank(182, 22, 13, 11);
    if (/hyperpulse/.test(t))
      o += `<g class="stb2" fill="none" stroke="#7fffd0" stroke-opacity=".5"><path d="M-30 -214Q0 -232 30 -214M-48 -228Q0 -258 48 -228"/></g>`;
  } else if (k === 'hub') {
    // the great collector that feeds a drive, seen at an angle, with the hub in front
    let g = '';
    for (let i = 1; i < 9; i++)
      g += `M${-250 + i * 55} ${K.f(-132 * Math.sqrt(1 - ((i * 55 - 250) / 250) ** 2))}V${K.f(132 * Math.sqrt(1 - ((i * 55 - 250) / 250) ** 2))}`;
    const rc = /recharge|cyclops|way ?station|jump/.test(t);
    if (rc)
      o += G(
        0,
        -6,
        `<ellipse rx="252" ry="134" fill="url(#stS)" opacity=".72" stroke="#c8963a" stroke-width="3"/><path d="${g}M-250 0H250M-228 -56H228M-228 56H228" stroke="#8fc0dc" stroke-opacity=".35" stroke-width=".8" fill="none"/><ellipse rx="252" ry="134" fill="none" stroke="#ffe2a6" stroke-opacity=".5" stroke-width=".8"/>`,
        -9
      );
    else
      o += sol(-350, -86, 116, 72) + sol(-350, 14, 116, 72) + sol(234, -86, 116, 72) + sol(234, 14, 116, 72) + truss(-300, 0, 300, 0, 11);
    o +=
      truss(-206, 14, 206, 14, 12, { w: 1.1 }) +
      box(-54, -86, 108, 172, { lit: 0.6, v: 21, p: 18 }) +
      box(-76, -30, 152, 58, { g: 'stC', lit: 0.72, v: 19 }) +
      box(-34, -112, 68, 26, { g: 'stA', lit: 0.85 }) +
      box(-34, 86, 68, 20, { g: 'stD', lit: 0.5 }) +
      mast(-14, -112, 42) +
      mast(14, -112, 30, '#7fffd0') +
      dish(-52, -92, 14, -32) +
      box(-206, -10, 44, 46, { lit: 0.55 }) +
      box(162, -10, 44, 46, { lit: 0.55 }) +
      boom(-184, 36, -184, 72) +
      boom(184, 36, 184, 72) +
      moor(-184, 100, 28) +
      moor(184, 102, 26) +
      K.jump(0, 154, 420, 1) +
      boom(0, 106, 0, 136);
    if (/trade|bazaar|modular|port|govern|mobile/.test(t))
      o +=
        boom(-104, -36, -104, 10) +
        boom(107, -36, 107, 10) +
        boom(100, 18, 100, 36) +
        boom(-101, 18, -101, 36) +
        box(-132, -58, 56, 24, { g: 'stD', lit: 0.9 }) +
        box(76, -62, 62, 28, { g: 'stA', lit: 0.9 }) +
        box(76, 34, 48, 22, { g: 'stD', lit: 0.9 }) +
        box(-126, 34, 50, 24, { g: 'stC', lit: 0.9 }) +
        ['#ff8a5a', '#7fffd0', '#ffd24a'].map((c, i) => lamp(-100 + i * 96, -64 + (i % 2) * 90, c, 2, 1 + i)).join('');
  } else if (k === 'rock') {
    const n = 30,
      q = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        m = 0.82 + r() * 0.22;
      q.push([300 * m * Math.cos(a), 156 * m * Math.sin(a)]);
    }
    let d = `M${K.f((q[0][0] + q[n - 1][0]) / 2)} ${K.f((q[0][1] + q[n - 1][1]) / 2)}`;
    q.forEach((p, i) => {
      const z = q[(i + 1) % n];
      d += `Q${K.f(p[0])} ${K.f(p[1])} ${K.f((p[0] + z[0]) / 2)} ${K.f((p[1] + z[1]) / 2)}`;
    });
    let c = '';
    for (let i = 0; i < 34; i++) {
      const a = r() * 6.28,
        m = Math.sqrt(r()) * 0.9,
        z = 4 + Math.pow(r(), 2.4) * 34,
        x = 280 * m * Math.cos(a),
        y = 142 * m * Math.sin(a);
      c += `<ellipse cx="${K.f(x)}" cy="${K.f(y)}" rx="${K.f(z)}" ry="${K.f(z * 0.72)}" fill="#2c2a27" opacity=".55"/><path d="M${K.f(x - z)} ${K.f(y)}A${K.f(z)} ${K.f(z * 0.72)} 0 0 0 ${K.f(x + z)} ${K.f(y)}" fill="none" stroke="#b9ab97" stroke-opacity=".5" stroke-width="1.3"/>`;
    }
    o += `<clipPath id="stRc"><path d="${d}"/></clipPath><path d="${d}" fill="url(#stR)" stroke="#14110e"/><g clip-path="url(#stRc)">${c}<path d="M-320 40Q-120 96 60 60T330 96V240H-320Z" fill="#000" opacity=".28"/></g>`;
    const ship = /yard/.test(t);
    if (ship)
      o +=
        `<path d="M-190 -46L-168 -62H172L196 -46V64L174 80H-166L-190 64Z" fill="#0a1214" stroke="#6d6152" stroke-width="3"/>` +
        truss(-184, -50, 190, -50, 10) +
        truss(-184, 68, 190, 68, 10) +
        flood(-110, -44, 6, 96, 24) +
        flood(10, -44, -5, 96, 24) +
        flood(120, -44, 4, 96, 24) +
        K.jump(2, 8, 350, 0.5 + r() * 0.4) +
        [-150, -40, 70, 170]
          .map((x, i) => truss(x, -46, x, -24, 6, { w: 0.7 }) + R(x - 8, -24, 16, 4, '#7f929c') + lamp(x, -50, '#ff6a5a', 1.4, 1 + (i % 3)))
          .join('');
    else
      o +=
        `<ellipse cx="6" cy="6" rx="112" ry="56" fill="#0a1214" stroke="#6d6152" stroke-width="4"/>` +
        `<ellipse cx="6" cy="6" rx="104" ry="49" fill="url(#stF2)"/>` +
        K.win(-74, -24, 160, 16, 0.9, 5, 5) +
        K.win(-88, 2, 188, 12, 0.85, 5, 5) +
        K.win(-66, 22, 146, 14, 0.9, 5, 5) +
        R(-100, -5, 212, 3, '#5a6b74') +
        R(-90, 16, 192, 3, '#5a6b74');
    o +=
      box(-236, -112, 72, 26, { lit: 0.7 }) +
      box(-214, -132, 34, 20, { g: 'stC', lit: 0.9 }) +
      mast(-196, -132, 34) +
      `<path d="M150 -106a26 24 0 0 1 52 0Z" fill="url(#stC)" stroke="#0a1412"/><path d="M212 -92a19 18 0 0 1 38 0Z" fill="url(#stA)" stroke="#0a1412"/>` +
      K.win(158, -114, 38, 8, 0.9) +
      dish(94, -140, 17, 16) +
      box(-60, -148, 86, 22, { lit: 0.75 }) +
      box(-250, 84, 84, 22, { g: 'stD', lit: 0.6 }) +
      boom(-208, 106, -208, 136) +
      moor(-208, 160, 24) +
      box(120, 112, 92, 18, { lit: 0.6 }) +
      boom(160, 130, 160, 146) +
      moor(160, 170, 22) +
      sol(-352, -60, 60, 44) +
      truss(-292, -38, -262, -34, 6);
  } else if (k === 'chain') {
    o += `<path d="M-352 96Q-60 -8 352 -108" stroke="#7fffd0" stroke-opacity=".28" stroke-dasharray="3 9" fill="none" stroke-width="1.6"/>`;
    [
      [-262, 68, 0.62],
      [-88, 12, 0.82],
      [104, -34, 1],
      [284, -86, 0.7]
    ].forEach(([x, y, z], i) => {
      o +=
        `<g transform="translate(${x} ${y}) scale(${z})">` +
        truss(-84, 0, 84, 0, 8) +
        sol(-116, -34, 34, 68) +
        sol(82, -34, 34, 68) +
        box(-27, -48, 54, 96, { lit: 0.62, v: 19 }) +
        box(-46, -14, 92, 28, { g: 'stC', lit: 0.75 }) +
        mast(0, -48, 24) +
        boom(-36, 14, -36, 42) +
        K.egg(-36, 60, 19, 1, 'stA') +
        box(22, 22, 34, 40, { g: 'stD', lit: 0.3, p: 9 }) +
        `</g>`;
    });
    o += K.wing(6, 92, 96, 1) + K.wing(-190, -46, 70, 1) + K.egg(210, 40, 20, 1) + K.egg(-20, -96, 15, 1);
  } else {
    // hulks: a laid-up fleet, dark, on tethers
    K.dark = 1;
    [
      [-150, -126, 300],
      [170, -104, 250],
      [-60, -36, 430],
      [150, 38, 360],
      [-190, 64, 280],
      [30, 122, 390]
    ].forEach(([x, y, L], i) => {
      o +=
        `<g opacity="${[0.5, 0.55, 0.8, 0.92, 0.9, 1][i]}">` +
        K.war(x, y, L, 1) +
        `<path d="M${x - L * 0.5} ${y}h${L}" stroke="#000" stroke-opacity=".0"/></g>`;
    });
    o =
      `<g class="stdk">${o}</g>` +
      [
        [-60, -36, -190, 64],
        [-60, -36, 150, 38],
        [150, 38, 30, 122],
        [-150, -126, -60, -36]
      ]
        .map(
          a =>
            `<path d="M${a[0]} ${a[1] + 14}Q${(a[0] + a[2]) / 2 + 18} ${(a[1] + a[3]) / 2 + 22} ${a[2]} ${a[3] - 14}" stroke="#93a6ae" stroke-opacity=".55" fill="none"/>`
        )
        .join('') +
      [
        [-60, -60],
        [150, 14],
        [-190, 40],
        [30, 98],
        [170, -122],
        [-150, -144]
      ]
        .map((p, i) => lamp(p[0], p[1], '#ff6a5a', 1.5, 1 + (i % 3)))
        .join('') +
      ((K.dark = 0), '') +
      box(276, -26, 56, 84, { lit: 0.75, v: 17 }) +
      box(288, -46, 30, 20, { g: 'stC', lit: 0.9 }) +
      mast(303, -46, 26) +
      K.egg(-298, 6, 20, 1);
  }
  return flip < 0 && !/chain|hulks/.test(k) ? `<g transform="scale(-1 1)">${o}</g>` : o;
}
const STNDEFS = () => {
  const L = (id, a, x2 = 0, y2 = 1) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${a.map(([o, c, q]) => `<stop offset="${o}" stop-color="${c}"${q == null ? '' : ` stop-opacity="${q}"`}/>`).join('')}</linearGradient>`;
  return (
    L('stA', [
      [0, '#a9b9bf'],
      [0.35, '#74868e'],
      [1, '#2c383e']
    ]) +
    L('stC', [
      [0, '#dfe6e2'],
      [0.4, '#a3b1b2'],
      [1, '#4b5a60']
    ]) +
    L('stD', [
      [0, '#6d7f87'],
      [0.5, '#46565e'],
      [1, '#1c272c']
    ]) +
    L(
      'stV',
      [
        [0, '#3a484f'],
        [0.35, '#b4c2c7'],
        [1, '#2c383e']
      ],
      1,
      0
    ) +
    L(
      'stS',
      [
        [0, '#3c7199'],
        [0.5, '#24506f'],
        [1, '#12293c']
      ],
      0.6,
      1
    ) +
    L('stF', [
      [0, '#fff1cc', 0.42],
      [1, '#fff1cc', 0]
    ]) +
    `<radialGradient id="stB" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#dfe6e2"/><stop offset=".45" stop-color="#84969d"/><stop offset="1" stop-color="#26323a"/></radialGradient><radialGradient id="stF2"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".5"/><stop offset="1" stop-color="#3a2a14" stop-opacity=".25"/></radialGradient><radialGradient id="stR" cx=".35" cy=".25" r=".95"><stop offset="0" stop-color="#8f8373"/><stop offset=".5" stop-color="#5d5448"/><stop offset="1" stop-color="#1d1915"/></radialGradient>`
  );
};

// Where things sit on a station: the drawing is flat, so a place on it is east to west across and top to bottom, kept as the same
// two angles a world uses. A pin made on the old round hull lands beside the same part of the new picture.
const STX = () =>
  PZ() > 1 ? Math.max(-340, Math.min(340, (-(V.rot - 2 * Math.PI * Math.round(V.rot / 2 / Math.PI)) / Math.PI) * 340)) : 0;
const STNP = (la, lo) => {
  const Z = PZ(),
    w = lo - 2 * Math.PI * Math.round(lo / 2 / Math.PI);
  return { z: 1, x: 400 + Z * ((w / Math.PI) * 340 - STX()), y: 290 + Z * (290 - (la / (Math.PI / 2)) * 200 - PY()) };
};
function STNMV(Z) {
  const a = M.querySelector('#at-sta'),
    b = M.querySelector('#at-stb'),
    x = STX(),
    y = PY(),
    k = Z + '|' + x + '|' + y;
  if (!a || a.dataset.k === k) return;
  a.dataset.k = k;
  a.setAttribute('transform', `translate(${400 - Z * x} ${290 + Z * (290 - y)}) scale(${Z})`);
  const q = 1 + (Z - 1) * 0.1;
  if (b) b.setAttribute('transform', `translate(${400 - x * 0.45 * q} ${290 + (290 - y) * 0.45 * q}) scale(${q})`);
}
let STNC = {};
function STNSET(P) {
  const k = V.sys + '|' + P.n;
  if (STNC.k !== k) STNC = { k, a: STNART(P, V.sys) };
  return `<defs>${STNDEFS()}</defs><g id="at-stb">${STNBACK(P)}</g><g id="at-sta" style="pointer-events:none">${STNC.a}</g>`;
}
// what lies behind it: the world below, or the star far off
function STNBACK(P) {
  const r = rng('back' + P.n),
    w = P.sat && !P.lost ? plOf(V.sys).find(q => q.n === P.sat) || MFND(V.sys, P.sat) : null,
    s = sysBy(V.sys) || {};
  if (w) {
    const R = 640,
      c = R + 206,
      x = (r() - 0.5) * 240;
    let d = '';
    if (w.gas)
      for (let i = 0; i < 9; i++)
        d += `<ellipse cx="${x}" cy="${c - R * 0.93 + i * 15}" rx="${R * 0.9}" ry="${26 + i * 6}" fill="none" stroke="${i % 2 ? '#fff' : '#000'}" stroke-opacity="${0.05 + r() * 0.1}" stroke-width="${5 + r() * 9}"/>`;
    else
      for (let i = 0; i < 34; i++)
        d += `<ellipse cx="${(x + (r() - 0.5) * 760).toFixed(0)}" cy="${(c - R + 14 + r() * 130).toFixed(0)}" rx="${(12 + r() * 72).toFixed(0)}" ry="${(3 + r() * 11).toFixed(0)}" fill="${r() < 0.5 ? '#fff' : '#000'}" opacity="${(0.04 + r() * 0.1).toFixed(2)}"/>`;
    const at = !/^None/.test(w.at || 'None') || w.gas;
    return `<defs><clipPath id="stWc"><circle cx="${x}" cy="${c}" r="${R}"/></clipPath><linearGradient id="stWs" x1="0" x2="1"><stop offset=".08" stop-color="#000" stop-opacity=".1"/><stop offset=".62" stop-color="#000" stop-opacity=".45"/><stop offset=".95" stop-color="#000" stop-opacity=".9"/></linearGradient></defs>${at ? [26, 15, 7].map((q, i) => `<circle cx="${x}" cy="${c}" r="${R + q}" fill="${w.L}" opacity="${[0.05, 0.09, 0.16][i]}"/>`).join('') : ''}<circle cx="${x}" cy="${c}" r="${R}" fill="${w.L}"/><g clip-path="url(#stWc)">${d}<rect x="-520" y="${c - R - 4}" width="1040" height="400" fill="url(#stWs)"/></g><g data-mn="${E(w.n)}" style="cursor:pointer"><rect x="-396" y="262" width="230" height="34" fill="transparent"/><text class="lb" x="-388" y="286" font-size="11" style="fill:#e6f7ef;paint-order:stroke;stroke:#06120e;stroke-width:3px">${E(w.n.toUpperCase())}</text></g>`;
  }
  const c =
      { G: '#ffe9a8', F: '#fff4d8', B: '#bcd4ff', A: '#dfe9ff', O: '#a9c6ff', K: '#ffc27a', M: '#ff9a6a' }[(s.sp || '')[0]] || '#cfe9de',
    z = /^(zenith|nadir|jump)$/.test(P.stn) ? 5 : 13,
    x = -318,
    y = P.stn === 'nadir' ? -226 : P.stn === 'zenith' ? 232 : -214;
  let o = '';
  if (P.stn === 'belt')
    for (let i = 0; i < 46; i++) {
      const u = -430 + r() * 860,
        v = 130 + u * 0.14 + (r() - 0.5) * 230 * (0.4 + r()),
        q = 1 + Math.pow(r(), 3) * 13;
      o += `<path d="M${(u - q).toFixed(1)} ${v.toFixed(1)}l${(q * 0.6).toFixed(1)} ${(-q * 0.7).toFixed(1)} ${(q * 0.9).toFixed(1)} ${(q * 0.1).toFixed(1)} ${(q * 0.5).toFixed(1)} ${(q * 0.7).toFixed(1)} ${(-q * 0.8).toFixed(1)} ${(q * 0.6).toFixed(1)}Z" fill="#6d6152" opacity="${(0.25 + r() * 0.4).toFixed(2)}"/>`;
    }
  return (
    o +
    `<defs><radialGradient id="stSg"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset=".25" stop-color="${c}" stop-opacity=".2"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${z * 9}" fill="url(#stSg)"/><path d="M${x - z * 7} ${y}H${x + z * 7}M${x} ${y - z * 7}V${y + z * 7}" stroke="${c}" stroke-opacity=".28" stroke-width=".8"/><circle cx="${x}" cy="${y}" r="${z}" fill="#fffdf4"/>`
  );
}
/* ===== end of station pictures ===== */
