/* ============================================================
 * Original illustrations in the "candelabra sketch" manner:
 * loose oxblood ink lines with a terracotta wash printed off-register.
 * Each function returns an <svg> string. INK.process(root) then adds
 * the offset wash (for anything with class "f") and a faint second
 * pen pass so the lines feel hand-inked.
 *   class f      -> gets a wash   (data-w: pale | red | pine | gold | deep)
 *   class r      -> Christmas-red line (bows, hats, berries)
 *   class t      -> thin line
 * ============================================================ */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const n = v => Math.round(v * 10) / 10;
  const S = (w, h, inner, cls = '') => `<svg class="ink ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${inner}</svg>`;

  /* ---------- little parts ---------- */
  const hat = (x, y, s = 1, r = 0, extra = '') => `<g ${extra} transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
    <path class="f r" data-w="red" d="M-34 -18 C-30 -50 -8 -78 26 -80 C48 -80 62 -66 68 -48 C56 -56 42 -54 36 -44 C30 -34 32 -26 36 -18 Z"/>
    <path class="f" data-w="pale" d="M-44 0 C-47 -11 -42 -19 -34 -20 L38 -20 C47 -19 49 -9 46 0 C26 6 -24 6 -44 0 Z"/>
    <path class="t" d="M-36 -8 c4 -4 7 3 10 0 M-10 -7 c4 -4 7 3 10 0 M18 -8 c4 -4 7 3 10 0"/>
    <circle class="f" data-w="pale" cx="71" cy="-42" r="10"/></g>`;
  const bow = (x, y, s = 1, r = 0, extra = '') => `<g ${extra} transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
    <path class="f r" data-w="red" d="M0 0 C-10 -15 -29 -16 -29 -4 C-29 7 -11 7 0 0 Z"/><path class="f r" data-w="red" d="M0 0 C10 -15 29 -16 29 -4 C29 7 11 7 0 0 Z"/>
    <path class="r t" d="M-6 -4 C-14 -9 -20 -8 -22 -4 M6 -4 C14 -9 20 -8 22 -4"/>
    <path class="r" d="M-2 2 C-6 12 -12 22 -21 30 L-15 31 M2 2 C6 12 12 21 22 29 L16 31"/>
    <ellipse class="f r" data-w="red" cx="0" cy="0" rx="4" ry="3.4"/></g>`;
  const leaf = (x, y, L, a, w = 'pine') => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a)})"><path class="f" data-w="${w}" d="M0 0 C${n(L * .3)} ${n(-L * .26)} ${n(L * .72)} ${n(-L * .22)} ${L} 0 C${n(L * .72)} ${n(L * .22)} ${n(L * .3)} ${n(L * .26)} 0 0 Z"/><path class="t" d="M2 0 L${n(L * .82)} 0 M${n(L * .3)} 0 l${n(L * .1)} ${n(-L * .1)} M${n(L * .5)} 0 l${n(L * .1)} ${n(L * .1)}"/></g>`;
  function berries(x, y, count, r, seed) {
    const R = rng(seed); let o = '';
    for (let i = 0; i < count; i++) { const a = R() * 6.28, d = R() * r * 1.8; const cx = n(x + Math.cos(a) * d), cy = n(y + Math.sin(a) * d * .8), rr = n(r * (.85 + R() * .3));
      o += `<circle class="f r" data-w="red" cx="${cx}" cy="${cy}" r="${rr}"/><path class="t r" d="M${n(cx - rr * .3)} ${n(cy - rr * .4)} l1 -1"/>`; }
    return o;
  }
  const holly = (x, y, s = 1, r = 0, seed = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${leaf(0, 0, 26, -150)}${leaf(0, 0, 24, -40)}${leaf(0, 0, 20, 100)}${berries(2, -2, 3, 4, seed)}</g>`;
  function sprig(x0, y0, x1, y1, seed) {
    const R = rng(seed); let nd = ''; const steps = 14;
    const cx = (x0 + x1) / 2 + (y1 - y0) * .18, cy = (y0 + y1) / 2 - (x1 - x0) * .12;
    for (let i = 1; i < steps; i++) { const t = i / steps, px = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, py = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1, L = 12 - t * 5 + R() * 2;
      nd += `M${n(px)} ${n(py)} l${n(L * .45)} ${n(-L)} M${n(px)} ${n(py)} l${n(L)} ${n(L * .35)} `; }
    return `<path d="M${x0} ${y0} Q${n(cx)} ${n(cy)} ${x1} ${y1}"/><path class="t" d="${nd}"/>`;
  }
  const flame = (x, top, s = 1) => `<g class="flame" transform="translate(${x} ${top}) scale(${s})"><path class="f" data-w="gold" d="M0 -3 C-5 -9 -3.5 -16 0 -24 C3.5 -16 5 -9 0 -3 Z"/><path class="t" d="M0 -6 C-1.5 -9 -1 -12 0 -15"/></g>`;
  const candle = (x, top, bottom, w = 8) => `<path class="f" data-w="pale" d="M${x - w / 2} ${bottom} L${x - w / 2} ${top + 3} Q${x} ${top - 1} ${x + w / 2} ${top + 3} L${x + w / 2} ${bottom}"/><path class="t" d="M${x - w / 2 + 2} ${top + 8} c1 4 0 7 1 10 M${x} ${top + 1} L${x} ${top - 3}"/>${flame(x, top)}`;
  function bumpy(x0, x1, top, bottom, seed, w = 'pale') {
    const R = rng(seed); let d = `M${x0} ${bottom} L${x0} ${top + 8}`, x = x0, tw = '', sc = '';
    while (x < x1) { const nx = Math.min(x1, x + 12 + R() * 14), ny = top + R() * 10; d += ` Q${n((x + nx) / 2)} ${n(ny - 12 - R() * 8)} ${n(nx)} ${n(ny)}`;
      if (R() > .5) { const tx = x + R() * 10; tw += `M${n(tx)} ${n(ny)} l${n(-3 + R() * 6)} ${n(-9 - R() * 10)} l${n(-4 + R() * 3)} ${n(-4 - R() * 4)} `; } x = nx; }
    d += ` L${x1} ${bottom} Z`;
    for (let i = 0; i < (x1 - x0) / 14; i++) { const sx = x0 + 6 + R() * (x1 - x0 - 12), sy = top + 16 + R() * (bottom - top - 22); sc += `M${n(sx)} ${n(sy)} c3 -4 6 0 4 3 `; }
    return `<path class="f" data-w="${w}" d="${d}"/><path class="t" d="${tw}"/><path class="t" d="${sc}"/>`;
  }

  /* ---------- the cover Santa (Tinsel-style card) ---------- */
  /* wrapping paper for one face of the present (stretches to fit) */
  function wrap(lid) {
    const R = rng(lid ? 12 : 5); let motifs = '';
    for (let i = 0; i < 9; i++) { const x = 8 + R() * 84, y = 8 + R() * 60; if (Math.abs(x - 50) < 12) continue;
      motifs += `M${n(x)} ${n(y)} l0 -5 M${n(x)} ${n(y - 2.5)} l-3 -2 M${n(x)} ${n(y - 2.5)} l3 -2 `; }
    const band = lid ? `<path class="f r" data-w="red" d="M44 0 L56 0 L56 76 L44 76 Z M0 32 L100 32 L100 44 L0 44 Z"/>`
      : `<path class="f r" data-w="red" d="M44 0 L56 0 L56 76 L44 76 Z"/>`;
    return `<svg class="ink" data-wo="1.6 1.2" viewBox="0 0 100 76" preserveAspectRatio="none" aria-hidden="true">
      <path class="paper" d="M0 0 L100 0 L100 76 L0 76 Z"/><path class="f" data-w="pale" d="M1 1 L99 1 L99 75 L1 75 Z"/>
      <path class="t" d="${motifs}"/>${band}</svg>`;
  }
  const bigBow = () => `<svg class="ink" viewBox="-60 -44 120 92" aria-hidden="true">
    <g class="loopL"><path class="f r" data-w="red" d="M0 0 C-14 -30 -52 -36 -54 -12 C-56 8 -22 10 0 0 Z"/><path class="r t" d="M-8 -6 C-22 -18 -38 -20 -44 -12"/></g>
    <g class="loopR"><path class="f r" data-w="red" d="M0 0 C14 -30 52 -36 54 -12 C56 8 22 10 0 0 Z"/><path class="r t" d="M8 -6 C22 -18 38 -20 44 -12"/></g>
    <g class="tails"><path class="f r" data-w="red" d="M-3 3 C-10 18 -20 30 -34 42 L-24 44 L-20 36 L-12 40 C-6 26 -2 14 2 4 Z"/><path class="f r" data-w="red" d="M3 3 C10 18 22 30 36 40 L26 43 L22 35 L14 39 C8 26 4 14 -2 4 Z"/></g>
    <ellipse class="f r" data-w="red" cx="0" cy="0" rx="7" ry="6"/></svg>`;

  /* ---------- lane ---------- */
  function sky() {
    let rays = ''; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; rays += `M${n(600 + Math.cos(a) * 64)} ${n(150 + Math.sin(a) * 64)} l${n(Math.cos(a) * 18)} ${n(Math.sin(a) * 18)} `; }
    let houses = ''; const R = rng(5);
    for (let x = 40; x < 1150; x += 50 + R() * 40) {
      if (x > 220 && x < 300) continue;
      const h = 22 + R() * 20, w = 34 + R() * 22, b = 280;
      houses += `<path class="f" data-w="pale" d="M${n(x)} ${b} L${n(x)} ${n(b - h)} L${n(x + w / 2)} ${n(b - h - 18)} L${n(x + w)} ${n(b - h)} L${n(x + w)} ${b} Z"/><path class="t" d="M${n(x + w * .3)} ${n(b - 12)} l0 -8 l7 0 l0 8"/>`;
      if (R() > .45) houses += `<path d="M${n(x + w * .72)} ${n(b - h - 8)} l0 -14 l7 0 l0 10"/><path class="t" d="M${n(x + w * .75)} ${n(b - h - 26)} c-8 -8 8 -12 0 -22 c-6 -6 6 -10 2 -18"/>`;
    }
    return S(1200, 300, `<circle class="f" data-w="gold" cx="600" cy="150" r="48"/><path class="t" d="${rays}"/>
      <path class="t" d="M360 80 q8 -8 16 0 q8 -8 16 0 M410 58 q6 -6 12 0 q6 -6 12 0 M820 96 q7 -7 14 0 q7 -7 14 0"/>
      <path class="f" data-w="pale" d="M0 286 C120 262 220 276 340 262 C480 248 560 272 700 258 C840 246 960 270 1200 254 L1200 300 L0 300 Z"/>
      ${houses}
      <path class="f" data-w="pale" d="M236 280 L236 210 L250 160 L264 210 L264 280 Z"/><path d="M250 160 L250 146 M244 152 L256 152"/><path class="t" d="M244 236 L256 236 L256 254 L244 254 Z"/>`);
  }
  function hedge(w, h, seed) {
    const R = rng(seed); let d = `M6 ${h - 2} C0 ${h - 30} 4 ${h * .45} 16 ${h * .38}`, x = 16, tw = '', sc = '';
    while (x < w - 30) { const nx = Math.min(w - 16, x + 22 + R() * 20), ny = 18 + R() * 16; d += ` Q${n((x + nx) / 2)} ${n(ny - 16 - R() * 10)} ${n(nx)} ${n(ny + 6)}`;
      if (R() > .5) tw += `M${n(x + 10)} ${n(ny)} l${n(-4 + R() * 8)} ${n(-12 - R() * 12)} l${n(-5 + R() * 4)} ${n(-5 - R() * 4)} `; x = nx; }
    d += ` C${w + 2} ${h * .38} ${w} ${h - 30} ${w - 6} ${h - 2} Z`;
    for (let i = 0; i < w / 12; i++) { const sx = 18 + R() * (w - 36), sy = 34 + R() * (h - 46); sc += `M${n(sx)} ${n(sy)} c4 -5 8 0 5 4 `; }
    return S(w, h, `<path class="f" data-w="pine" d="${d}"/><path class="t" d="${tw}"/><path class="t" d="${sc}"/>${R() > .4 ? berries(w * .3 + R() * w * .4, h * .5, 3, 5, seed) : ''}`);
  }
  function terrace(seed, flip) {
    const R = rng(seed); let o = '';
    for (let i = 0; i < 3; i++) { const x = i * 300;
      o += `<path class="paper" d="M${x} 120 L${x + 150} 30 L${x + 300} 120 L${x + 300} 660 L${x} 660 Z"/><path class="f" data-w="pale" d="M${x} 120 L${x + 150} 30 L${x + 300} 120 L${x + 300} 640 L${x} 640 Z"/>
        <path d="M${x - 6} 124 L${x + 150} 26 L${x + 306} 124 M${x + 210} 70 l0 -40 l24 0 l0 56"/><path class="t" d="M${x + 222} 26 c-12 -12 12 -18 0 -32 c-8 -8 8 -14 2 -24"/>
        <path class="f" data-w="gold" d="M${x + 50} 220 L${x + 130} 220 L${x + 130} 330 L${x + 50} 330 Z M${x + 170} 220 L${x + 250} 220 L${x + 250} 330 L${x + 170} 330 Z M${x + 60} 430 L${x + 140} 430 L${x + 140} 540 L${x + 60} 540 Z"/>
        <path d="M${x + 90} 220 L${x + 90} 330 M${x + 210} 220 L${x + 210} 330 M${x + 100} 430 L${x + 100} 540 M${x + 50} 275 L${x + 130} 275 M${x + 170} 275 L${x + 250} 275"/>
        <path class="f" data-w="${R() > .5 ? 'red' : 'pine'}" d="M${x + 180} 640 L${x + 180} 450 C${x + 180} 420 ${x + 250} 420 ${x + 250} 450 L${x + 250} 640 Z"/>
        <circle class="t" cx="${x + 215}" cy="490" r="16"/>${bow(x + 215, 506, .6)}`;
    }
    return S(900, 660, o);
  }
  const lamp = () => S(90, 360, `
    <path class="f" data-w="deep" d="M40 356 L40 90 L50 90 L50 356 Z"/><path d="M28 356 C32 340 38 330 40 316 M62 356 C58 340 52 330 50 316 M24 356 L66 356 M36 120 L54 120"/>
    <path class="f" data-w="gold" d="M30 50 L60 50 L55 86 L35 86 Z"/><path d="M45 50 L45 86 M30 50 L45 32 L60 50 M28 88 L62 88"/><path class="t" d="M45 32 L45 24 M41 26 L49 26"/>
    <g transform="translate(45 150)"><circle r="14" class="t"/>${leaf(-12, -6, 12, 200)}${leaf(12, -6, 12, -20)}${leaf(-8, 10, 12, 140)}${leaf(8, 10, 12, 40)}${bow(0, 14, .55)}</g>`);
  const signpost = () => S(80, 760, `
    <path class="f" data-w="deep" d="M30 756 L32 60 L50 60 L52 756 Z"/>
    <path class="t" d="M36 120 l3 30 M42 250 l-2 30 M37 420 l3 34 M43 560 l-2 30 M38 680 l2 24"/>
    <path d="M24 60 L41 44 L58 60 Z"/>${hat(42, 48, .55, 8)}
    <path class="t" d="M14 758 l6 -16 l4 16 M60 758 l5 -18 l4 18 M4 758 l4 -10"/>
    ${holly(46, 640, .9, -20, 3)}`);
  const envelope = () => S(90, 64, `<g transform="rotate(-10 45 32)"><path class="f" data-w="pale" d="M10 12 L80 12 L80 56 L10 56 Z"/><path d="M10 12 L45 38 L80 12"/><circle class="f r" data-w="red" cx="45" cy="38" r="7"/><path class="r t" d="M41 38 l8 0 M45 34 l0 8"/></g><path class="t" d="M-6 22 c6 -2 10 0 14 2 M-10 32 c8 -2 12 0 16 2 M-4 44 c5 -2 9 0 12 2"/>
    <path class="t" d="M2 40 c-4 -6 0 -12 6 -14 M86 8 c4 2 6 6 4 10"/>`);
  function road(w = 800, h = 1400) {
    return S(w, h, `<path d="M${w / 2 - 120} 0 L${w / 2 - 120} ${h} M${w / 2 + 120} 0 L${w / 2 + 120} ${h}"/>
      <path class="t" d="${(() => { let o = ''; for (let y = 20; y < h; y += 110) o += `M${w / 2} ${y} l0 50 `; return o; })()}"/>
      <path class="t" d="${(() => { let o = ''; const R = rng(9); for (let i = 0; i < 70; i++) { const x = (R() > .5 ? w / 2 + 140 + R() * 220 : w / 2 - 140 - R() * 220), y = R() * h; o += `M${n(x)} ${n(y)} l${n(-3 + R() * 6)} ${n(6 + R() * 6)} `; } return o; })()}"/>`, 'ground');
  }

  /* ---------- front door ---------- */
  function facade() {
    const R = rng(41); let bricks = '';
    for (let i = 0; i < 46; i++) { const x = R() * 560 + 10, y = 90 + R() * 520; if (x > 160 && x < 440 && y > 200) continue; if ((x < 170 || x > 430) && y > 290 && y < 470) continue; bricks += `M${n(x)} ${n(y)} l30 0 l0 12 l-30 0 Z `; }
    const win = x => `<path class="f" data-w="gold" d="M${x} 300 L${x + 110} 300 L${x + 110} 450 L${x} 450 Z"/><path d="M${x + 55} 300 L${x + 55} 450 M${x} 375 L${x + 110} 375 M${x - 6} 294 L${x + 116} 294"/>
      <path class="f" data-w="pale" d="M${x - 10} 450 L${x + 120} 450 L${x + 124} 462 L${x - 14} 462 Z"/>`;
    return S(600, 660, `
      <path class="paper" fill-rule="evenodd" d="M0 70 L600 64 L600 660 L0 660 Z M200 660 L200 280 A100 82 0 0 1 400 280 L400 660 Z"/>
      <path class="f" data-w="pale" fill-rule="evenodd" d="M0 70 L600 64 L600 640 L0 640 Z M188 640 L188 270 A112 92 0 0 1 412 270 L412 640 Z"/>
      <path d="M-10 70 L610 62 M-10 82 L610 74 M20 82 L20 640 M580 76 L580 640"/>
      <path class="t" d="${bricks}"/>
      <path d="M188 640 L188 270 A112 92 0 0 1 412 270 L412 640 M200 640 L200 280 A100 82 0 0 1 400 280"/>
      <path class="t" d="M212 268 L388 268 M300 268 L300 206 M300 268 L250 222 M300 268 L350 222 M300 268 L222 248 M300 268 L378 248"/>
      ${win(40)}${win(450)}
      ${hat(80, 450, .42, -8)}${candle(130, 420, 450, 8)}${candle(500, 420, 450, 8)}${hat(536, 450, .42, 10)}
      <path d="M436 300 L436 318 M424 318 L448 318"/><path class="f" data-w="gold" d="M424 318 L448 318 L444 362 L428 362 Z"/><path d="M420 318 L436 304 L452 318 M424 366 L448 366"/>${candle(436, 344, 362, 6)}
      <path class="f" data-w="pale" d="M150 640 L450 640 L462 660 L138 660 Z"/>
      <g transform="translate(110 610)"><path d="M0 50 L0 28 M34 50 L34 28 M-4 28 L38 28 M2 38 L32 38"/><path class="t" d="M-4 28 c-8 -2 -8 -12 0 -12 M38 28 c8 -2 8 -12 0 -12"/></g>
      <g transform="translate(498 520)"><path class="f" data-w="pine" d="M24 0 L0 50 L12 48 L-10 96 L4 94 L-18 140 L66 140 L44 94 L58 96 L36 48 L48 50 Z"/><path class="f" data-w="deep" d="M6 140 L42 140 L38 160 L10 160 Z"/>${berries(20, 70, 2, 4, 3)}${berries(28, 112, 2, 4, 8)}</g>`);
  }
  function doorLeaf() {
    let wreath = ''; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; wreath += leaf(100 + Math.cos(a) * 38, 86 + Math.sin(a) * 38, 22, a * 57.3 + 90 + (i % 2 ? 20 : -20)); }
    return S(200, 360, `<path class="paper" d="M0 0 L200 0 L200 360 L0 360 Z"/>
      <path class="f" data-w="red" d="M2 2 L198 2 L198 358 L2 358 Z"/>
      <path class="t" d="M20 220 L92 220 L92 340 L20 340 Z M108 220 L180 220 L180 340 L108 340 Z M26 226 L86 226 L86 334 L26 334 Z M114 226 L174 226 L174 334 L114 334 Z"/>
      ${wreath}${berries(70, 60, 3, 4, 2)}${berries(132, 112, 3, 4, 5)}${bow(100, 128, 1.25)}
      <circle cx="100" cy="176" r="9"/><path d="M92 176 C92 190 108 190 108 176"/>
      <circle class="f" data-w="gold" cx="180" cy="200" r="6"/>`);
  }
  function coatStand() {
    return S(220, 440, `<path d="M110 436 L110 70 M110 436 L84 440 M110 436 L136 440 M110 436 L110 440 M104 70 C104 62 116 62 116 70"/>
      <path d="M110 84 C96 82 92 92 98 96 M110 84 C124 82 128 92 122 96 M110 100 C92 100 86 112 94 114"/>
      <path class="f r" data-w="red" d="M98 96 C80 96 66 108 64 126 L58 236 L104 240 L108 126 Z"/><path d="M62 206 L106 210 M84 100 L82 238"/><path class="f" data-w="gold" d="M78 202 L90 202 L90 214 L78 214 Z"/>
      <path class="f" data-w="pale" d="M56 234 L106 238 L106 250 L54 246 Z M64 124 L58 128 L62 160"/>
      <path class="f" data-w="pale" d="M122 96 C132 102 134 112 130 122 L160 210 C148 222 126 224 116 218 L118 122 C116 112 116 102 122 96 Z"/>
      <path class="t" d="M116 218 c4 5 8 5 12 0 c4 5 8 5 12 0 c4 5 8 5 12 0 M124 150 L144 150 L148 176 L126 176 Z"/>
      <path class="f" data-w="red" d="M120 96 L164 120 L148 160 Z"/><path class="t" d="M164 120 l6 14 M156 136 l6 12"/>
      <path class="f" data-w="pale" d="M88 112 C80 124 82 142 92 150 C98 156 108 152 108 144 C112 132 108 118 100 112 C96 116 92 116 88 112 Z"/>
      ${hat(110, 64, .52, -6)}`);
  }

  /* ---------- sitting room ---------- */
  function tree() {
    const tiers = [[60, 140, 90], [110, 210, 150], [176, 296, 214], [256, 380, 280]];
    let t = '', R = rng(77), baubles = '', garland = '';
    tiers.forEach(([top, bot, w], i) => {
      let d = `M160 ${top} C${160 - w * .18} ${top + (bot - top) * .45} ${160 - w * .4} ${bot - 18} ${160 - w / 2} ${bot}`;
      const k = 5 + i; for (let j = 0; j < k; j++) { const x1 = 160 - w / 2 + w * (j + 1) / k, xm = 160 - w / 2 + w * (j + .5) / k; d += ` Q${n(xm)} ${bot + 10} ${n(x1)} ${bot}`; }
      d += ` C${160 + w * .4} ${bot - 18} ${160 + w * .18} ${top + (bot - top) * .45} 160 ${top} Z`;
      t += `<path class="f" data-w="pine" d="${d}"/>`;
      for (let j = 0; j < 8; j++) { const y = top + 30 + R() * (bot - top - 30), half = (y - 50) * .4, x = 160 - half + R() * half * 2; t += `<path class="t" d="M${n(x)} ${n(y)} l-6 6 M${n(x)} ${n(y)} l6 6"/>`; }
    });
    for (let i = 0; i < 14; i++) { const y = 110 + R() * 260, half = (y - 50) * .4; const x = 160 - half * .8 + R() * half * 1.6, r = 6 + R() * 4;
      baubles += `<path class="t" d="M${n(x)} ${n(y - r)} l0 -5"/><circle class="f r" data-w="${i % 3 ? 'red' : 'gold'}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/><path class="t" d="M${n(x - r * .5)} ${n(y - r * .2)} q${n(r * .3)} ${n(-r * .5)} ${n(r * .7)} ${n(-r * .5)}"/>`; }
    garland = `<path class="t r" d="M120 150 C140 166 180 166 200 146 M96 232 C130 256 190 252 226 222 M70 320 C120 350 200 346 252 306"/>`;
    return S(320, 470, `${t}${garland}${baubles}
      <path class="f" data-w="gold" d="M160 22 L167 42 L188 42 L171 54 L178 74 L160 62 L142 74 L149 54 L132 42 L153 42 Z"/>
      <path class="f" data-w="deep" d="M150 382 L170 382 L170 402 L150 402 Z"/>
      <path class="f" data-w="pale" d="M120 402 L200 402 L192 452 L128 452 Z"/><path class="t" d="M124 418 L196 418 M126 434 L194 434"/>`);
  }
  function presents() {
    return S(340, 180, `
      <path class="f" data-w="red" d="M160 60 L270 60 L270 176 L160 176 Z"/><path class="f" data-w="red" d="M152 44 L278 44 L278 62 L152 62 Z"/>
      <path class="f" data-w="pale" d="M206 44 L224 44 L224 176 L206 176 Z"/>${bow(215, 44, 1.5)}
      <path class="f" data-w="pale" d="M40 100 L130 100 L130 176 L40 176 Z"/><path class="r" d="M80 100 L80 176 M90 100 L90 176 M40 134 L130 134 M40 142 L130 142"/>${bow(85, 100, 1)}
      <path class="f" data-w="pine" d="M120 132 L168 132 L168 176 L120 176 Z"/><path class="t" d="M144 132 L144 176"/>${bow(144, 132, .7)}
      <g class="steal"><path class="f" data-w="gold" d="M280 136 L322 136 L322 176 L280 176 Z"/><path class="r" d="M301 136 L301 176 M280 156 L322 156"/>${bow(301, 136, .6)}</g>
      <path class="t" d="M0 178 L340 178"/>`);
  }
  function fireplace() {
    let st = '';
    [70, 150, 230].forEach((x, i) => st += `<g class="stocking"><g transform="translate(${x} 92)">
      <path class="f" data-w="${i === 1 ? 'pine' : 'red'}" d="M-14 0 L-14 56 C-14 72 -4 78 12 78 L32 78 C44 78 44 62 32 58 L14 52 L14 0 Z"/>
      <path class="f" data-w="pale" d="M-17 0 L17 0 L17 15 L-17 15 Z"/><path class="t" d="M-2 30 l6 6 l-6 6 l6 6"/></g></g>`);
    return S(300, 340, `
      <path class="f" data-w="pale" d="M20 92 L280 92 L280 336 L20 336 Z"/>
      <path class="f" data-w="deep" d="M80 336 L80 210 C80 166 220 166 220 210 L220 336 Z"/>
      <path class="f" data-w="pale" d="M4 76 L296 76 L296 92 L4 92 Z"/>
      <path class="t" d="M34 104 L34 326 M266 104 L266 326 M86 326 L214 326"/>
      <ellipse class="f" data-w="deep" cx="128" cy="314" rx="34" ry="9"/><ellipse class="f" data-w="deep" cx="172" cy="318" rx="34" ry="9"/>
      <g class="fire"><path class="f" data-w="gold" d="M150 312 C122 290 128 250 150 220 C172 250 178 290 150 312 Z"/><path class="f" data-w="gold" d="M124 314 C110 300 114 280 124 266 C134 280 136 300 124 314 Z"/><path class="f" data-w="gold" d="M178 314 C164 300 168 278 178 262 C188 278 190 300 178 314 Z"/></g>
      ${st}
      <path class="t r" d="M6 92 C50 116 100 116 150 92 C200 116 250 116 294 92"/>${holly(150, 94, .8, 0, 6)}
      <path d="M30 76 L30 62 M22 62 L38 62"/>${candle(30, 26, 62, 10)}<path d="M270 76 L270 62 M262 62 L278 62"/>${candle(270, 30, 62, 10)}
      ${hat(100, 76, .5, -4)}`);
  }
  function roomWall(w, h, seed, arch) {
    const R = rng(seed); let p = '';
    for (let y = 40; y < h - 120; y += 70) for (let x = 20 + ((y / 70) % 2) * 35; x < w; x += 70) {
      if (arch && Math.abs(x - w / 2) < arch / 2 + 20 && y > h - 120 - arch * 1.7) continue;
      const jx = x + R() * 6, jy = y + R() * 6; p += `M${n(jx)} ${n(jy)} l0 -10 M${n(jx)} ${n(jy - 5)} l-5 -4 M${n(jx)} ${n(jy - 5)} l5 -4 `;
    }
    const archPath = arch ? ` M${w / 2 - arch / 2} ${h} L${w / 2 - arch / 2} ${h - arch * 1.3} A${arch / 2} ${arch / 2} 0 0 1 ${w / 2 + arch / 2} ${h - arch * 1.3} L${w / 2 + arch / 2} ${h} Z` : '';
    return S(w, h, `<path class="paper" fill-rule="evenodd" d="M0 0 L${w} 0 L${w} ${h} L0 ${h} Z${archPath}"/>
      <path class="t" d="${p}" opacity=".8"/><path d="M0 ${h - 40} L${w} ${h - 40} M0 ${h - 30} L${w} ${h - 30}"/>
      ${arch ? `<path d="M${w / 2 - arch / 2 - 12} ${h} L${w / 2 - arch / 2 - 12} ${h - arch * 1.3} A${arch / 2 + 12} ${arch / 2 + 12} 0 0 1 ${w / 2 + arch / 2 + 12} ${h - arch * 1.3} L${w / 2 + arch / 2 + 12} ${h}${archPath}"/>
        <path class="t r" d="M${w / 2 - arch / 2 - 20} ${h - arch * 1.3} C${w / 2 - arch / 4} ${h - arch * 1.3 - arch * .7} ${w / 2 + arch / 4} ${h - arch * 1.3 - arch * .7} ${w / 2 + arch / 2 + 20} ${h - arch * 1.3}"/>${bow(w / 2, h - arch * 1.3 - arch * .52, 1)}` : ''}`);
  }

  /* ---------- dining room ---------- */
  function chair(s = 1, hatOn = true) {
    return S(140, 220, `<g transform="translate(70 210) scale(${s})"><path class="f" data-w="pale" d="M-40 -150 C-20 -166 20 -166 40 -150 L38 -134 C20 -146 -20 -146 -38 -134 Z"/>
      <path d="M-36 0 L-38 -150 M36 0 L38 -150 M-34 -104 C-14 -110 14 -110 34 -104 M-34 -70 C-14 -76 14 -76 34 -70 M-16 -134 L-16 -66 M0 -138 L0 -66 M16 -134 L16 -66"/>
      ${hatOn ? hat(32, -152, .55, 18) : ''}</g>`);
  }
  function candelabra() {
    return S(260, 360, `
      <path class="f" data-w="pale" d="M100 352 C100 336 160 336 160 352 C160 360 100 360 100 352 Z"/>
      <path d="M122 342 C118 320 124 300 130 290 C136 300 142 320 138 342 M126 290 C120 270 126 250 130 236 C134 250 140 270 134 290"/>
      <path d="M130 236 C90 240 64 226 60 196 M130 236 C170 240 196 226 200 196 M130 236 L130 150"/>
      <path class="f" data-w="pale" d="M48 196 L72 196 L68 186 L52 186 Z M188 196 L212 196 L208 186 L192 186 Z M118 150 L142 150 L138 140 L122 140 Z"/>
      ${candle(60, 70, 186, 12)}${candle(200, 70, 186, 12)}${candle(130, 30, 140, 12)}
      ${bow(94, 236, .9, -12)}${bow(166, 236, .9, 12)}
      <path class="t r" d="M86 260 C80 290 92 310 86 340 M174 260 C180 290 168 310 174 340"/>`);
  }
  function tableTop() {
    let runner = ''; const R = rng(64);
    for (let i = 0; i < 16; i++) { const t = i / 15, y = 30 + t * 760, side = i % 2 ? 1 : -1;
      runner += leaf(250 + side * 6, y, 46, side > 0 ? -30 + R() * 30 : 180 + R() * 30);
      if (i % 3 === 1) runner += berries(250 - side * 22, y + 8, 5, 7, i); }
    const set = (x, y, flip) => `<g transform="translate(${x} ${y})"><ellipse class="f" data-w="pale" cx="0" cy="0" rx="62" ry="62"/><ellipse class="t" cx="0" cy="0" rx="42" ry="42"/>
      ${bow(0, 0, 1.1)}<path d="M${flip ? 82 : -82} -40 L${flip ? 84 : -84} 40 M${flip ? 94 : -94} -40 L${flip ? 96 : -96} 40"/>
      <circle cx="${flip ? -70 : 70}" cy="-58" r="16"/><circle class="t" cx="${flip ? -70 : 70}" cy="-58" r="11"/></g>`;
    return S(500, 800, `<path class="f" data-w="pale" d="M4 4 L496 4 L496 796 L4 796 Z"/><path class="t" d="M14 14 L486 14 L486 786 L14 786 Z"/>
      ${runner}${set(100, 150)}${set(400, 150, 1)}${set(100, 400)}${set(400, 400, 1)}${set(100, 650)}${set(400, 650, 1)}`, 'ground');
  }
  function garland(w = 900) {
    let o = `<path d="M0 10 C${w * .12} 80 ${w * .38} 80 ${w / 2} 20 C${w * .62} 80 ${w * .88} 80 ${w} 10"/>`; const R = rng(91);
    for (let i = 0; i < 30; i++) { const t = i / 29, x = t * w, ph = t < .5 ? t * 2 : (t - .5) * 2; const y = 10 + Math.sin(ph * Math.PI) * 56 + (R() - .5) * 8; o += leaf(x, y, 22, R() * 360); }
    o += bow(w / 2, 22, 1.3) + bow(6, 14, 1.1) + bow(w - 6, 14, 1.1) + berries(w * .25, 66, 4, 5, 3) + berries(w * .75, 66, 4, 5, 7);
    return S(w, 110, o);
  }
  function sconce() { return S(70, 160, `<path d="M35 150 L35 110 M20 110 L50 110 M24 110 C24 130 46 130 46 110"/>${candle(35, 40, 108, 10)}`); }

  /* ---------- end card table vignette ---------- */
  function vignetteTable() {
    return S(300, 200, `<path class="f" data-w="pale" d="M70 96 L230 96 L270 160 L30 160 Z"/>
      <path d="M30 160 L30 176 C80 172 220 172 270 176 L270 160 M40 176 L40 196 M260 176 L260 196"/>
      <path class="t" d="M50 172 C52 178 48 186 50 192 M150 174 l0 18 M250 172 C248 178 252 186 250 192"/>
      ${candle(100, 46, 106, 7)}${candle(150, 36, 102, 7)}${candle(200, 46, 106, 7)}<path d="M92 106 L108 106 M142 102 L158 102 M192 106 L208 106"/>
      <ellipse cx="90" cy="130" rx="18" ry="7"/><ellipse cx="210" cy="130" rx="18" ry="7"/><ellipse cx="150" cy="140" rx="20" ry="7"/>
      ${bow(90, 128, .45)}${bow(210, 128, .45)}${bow(150, 138, .5)}${berries(120, 116, 3, 3, 1)}${berries(182, 118, 3, 3, 2)}
      ${chairMini(40, 132, -1)}${chairMini(260, 132, 1)}`);
  }
  function chairMini(x, y, d) { return `<g transform="translate(${x} ${y}) scale(${d} 1)"><path d="M0 40 L0 -20 C0 -28 14 -30 18 -22 L18 40 M0 0 L18 0"/>${hat(10, -24, .2, 10)}</g>`; }

  /* ---------- wash + second pen pass ---------- */
  function unitOf(el) { let p = el.parentNode; while (p && !(p.classList && (p.classList.contains('u') || p.classList.contains('ink')))) p = p.parentNode; return p; }
  function process(root) {
    root.querySelectorAll('svg.ink').forEach(svg => {
      if (svg.dataset.done) return; svg.dataset.done = 1;
      const groups = new Map();
      svg.querySelectorAll('.f').forEach(f => {
        const u = unitOf(f); if (!u) return;
        if (!groups.has(u)) { const w = document.createElementNS(NS, 'g'); w.setAttribute('class', 'w'); w.setAttribute('transform', `translate(${svg.dataset.wo || '5 4'})`); groups.set(u, w); }
        let node = f.cloneNode(false); node.removeAttribute('class'); node.removeAttribute('id');
        let p = f.parentNode;
        while (p && p !== u) { const t = p.getAttribute && p.getAttribute('transform'); if (t) { const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', t); g.appendChild(node); node = g; } p = p.parentNode; }
        groups.get(u).appendChild(node);
      });
      groups.forEach((w, u) => {
        // wash sits below the line work, but above any paper (occluding) shape
        const paper = [...u.children].filter(c => c.classList && c.classList.contains('paper')).pop();
        u.insertBefore(w, paper ? paper.nextSibling : u.firstChild);
      });
    });
  }

  window.DRAW = { wrap, bigBow, terrace, sky, hedge, lamp, signpost, envelope, road, facade, doorLeaf, coatStand, tree, presents, fireplace, roomWall, chair, candelabra, tableTop, garland, sconce, vignetteTable, hat, bow, rng };
  window.INK = { process };
})();
