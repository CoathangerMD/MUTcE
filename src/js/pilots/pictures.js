let _npc = 0;
function noPic(lbl) {
  if (lbl) return h('span', { textContent: 'No ' + lbl });
  const k = ++_npc,
    t = document.createElement('template');
  t.innerHTML = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='xMidYMid slice' role='img' aria-label='File not found'>
<defs>
<filter id='ns${k}' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='3'><animate attributeName='seed' values='1;5;2;8;3;7;4;6' dur='0.5s' repeatCount='indefinite' calcMode='discrete'/></feTurbulence><feColorMatrix type='matrix' values='0.4 0.4 0.4 0 0 0.4 0.4 0.4 0 0 0.4 0.4 0.4 0 0 0 0 0 0 0.24'/></filter>
<pattern id='sl${k}' width='100' height='3' patternUnits='userSpaceOnUse'><rect width='100' height='1' fill='#000' opacity='0.4'/></pattern>
<g id='hd${k}' fill='none' stroke-width='1.7' stroke-linecap='round' stroke-dasharray='4 1.6'><ellipse cx='50' cy='36' rx='15' ry='18'/><path d='M43 53v8M57 53v8M14 94C14 72 30 62 50 62s36 10 36 32'/></g>
</defs>
<rect width='100' height='100' fill='#070a09'/>
<use href='#hd${k}' stroke='#ff2d2d' opacity='0.75'><animateTransform attributeName='transform' type='translate' values='-1.6 0;1.2 0.5;-0.8 -0.5;1.8 0;-1.6 0' dur='0.9s' repeatCount='indefinite' calcMode='discrete'/></use>
<use href='#hd${k}' stroke='#2df0ff' opacity='0.75'><animateTransform attributeName='transform' type='translate' values='1.6 0;-1.2 -0.5;0.8 0.5;-1.8 0;1.6 0' dur='1.1s' repeatCount='indefinite' calcMode='discrete'/></use>
<use href='#hd${k}' stroke='#d8fff0'/>
<rect width='100' height='100' fill='#fff' filter='url(#ns${k})'/>
<rect width='100' height='100' fill='url(#sl${k})'/>
<rect x='0' y='-6' width='100' height='5' fill='#fff' opacity='0.14'><animate attributeName='y' values='-6;100' dur='2.4s' repeatCount='indefinite'/></rect>
<rect y='76' width='100' height='17' fill='#000' opacity='0.72'/>
<text x='50' y='88' text-anchor='middle' font-family='ui-monospace,Menlo,Consolas,monospace' font-weight='700' font-size='9' fill='#ff5a5a' textLength='88' lengthAdjust='spacingAndGlyphs'>FILE NOT FOUND<animate attributeName='opacity' values='1;1;0.3;1;1;0.6;1' dur='1.8s' repeatCount='indefinite'/></text>
</svg>`;
  return t.content.firstElementChild;
}
function picBox(p, lbl) {
  const inp = h('input', { type: 'file', accept: 'image/*', hidden: true });
  const view = h('div', { class: 'pic' }),
    up = h('button', {}),
    rm = h('button', { class: 'danger', textContent: 'Remove' });
  const sync = () => {
    view.textContent = '';
    view.append(p.pic ? h('img', { src: p.pic, alt: lbl ? 'Company ' + lbl : (p.name || 'Pilot') + ' portrait' }) : noPic(lbl));
    up.textContent = p.pic ? 'Change' : 'Add ' + (lbl || 'picture');
    rm.hidden = !p.pic;
  };
  inp.addEventListener('change', () => {
    const f = inp.files[0];
    inp.value = '';
    if (!f || !f.type.startsWith('image/')) return;
    const fr = new FileReader();
    fr.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 320 / Math.max(im.naturalWidth, im.naturalHeight)),
          w = Math.round(im.naturalWidth * k),
          ht = Math.round(im.naturalHeight * k);
        const c = document.createElement('canvas');
        c.width = w;
        c.height = ht;
        c.getContext('2d').drawImage(im, 0, 0, w, ht);
        let d = c.toDataURL('image/webp', 0.85);
        if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', 0.85);
        p.pic = d;
        save();
        sync();
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(f);
  });
  up.addEventListener('click', () => inp.click());
  rm.addEventListener('click', () => {
    p.pic = '';
    save();
    sync();
  });
  sync();
  if (typeof isPlayer === 'function' && isPlayer() && !lbl) return h('div', { class: 'pw' }, view); // only the GM adds or changes pilot pictures
  return h('div', { class: 'pw' }, view, h('div', { class: 'row', style: 'gap:6px' }, up, rm), inp);
}
