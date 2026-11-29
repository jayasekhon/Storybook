/* ============================================================
 * Original SVG line art for each scene, in a 400 x 480 space.
 * Anything with class "f" gets a terracotta wash printed slightly
 * off-register underneath it (added at runtime, see main.js).
 * data-w picks the wash colour: pale, deep, red, pine, sun, ivory, gold.
 * ============================================================ */
(function () {
  const C = window.INVITE;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // seeded random so the drawings are the same every visit
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const n = v => Math.round(v * 10) / 10;

  const svg = (inner, glows = '', extra = '') =>
    `<svg viewBox="0 0 400 480" aria-hidden="true" focusable="false" ${extra}><g class="glows">${glows}</g><g class="ink">${inner}</g></svg>`;
  const glow = (x, y, r, cls = '') => `<circle class="glowpulse ${cls}" cx="${x}" cy="${y}" r="${r}"/>`;

  /* ---------------- reusable drawings ---------------- */
  function hat(x, y, s = 1, r = 0, extra = '') {
    return `<g class="u" ${extra} transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
      <path class="f" data-w="red" d="M-36 -18 C-30 -58 0 -86 36 -84 C56 -82 70 -68 74 -50 C62 -58 46 -58 38 -46 C30 -36 32 -26 38 -18 Z"/>
      <path class="f" data-w="ivory" d="M-46 0 C-48 -12 -44 -20 -36 -21 L40 -21 C48 -20 50 -10 48 0 C28 5 -26 5 -46 0 Z"/>
      <circle class="f" data-w="ivory" cx="77" cy="-45" r="11"/>
      <path class="thin" d="M-36 -9 c3 -4 6 3 9 0 M-8 -8 c3 -4 6 3 9 0 M22 -9 c3 -4 6 3 9 0"/>
    </g>`;
  }
  function bow(x, y, s = 1, r = 0, w = 'red') {
    return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
      <path class="f" data-w="${w}" d="M0 0 C-12 -14 -28 -13 -27 -3 C-26 7 -10 6 0 0 C10 6 26 7 27 -3 C28 -13 12 -14 0 0 Z"/>
      <path d="M-2 2 C-7 13 -12 21 -20 28 M2 2 C7 13 12 21 21 27"/>
      <circle class="f" data-w="${w}" cx="0" cy="0" r="3.2"/>
    </g>`;
  }
  function leaf(x, y, L, a, w = '') {
    return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a)})">
      <path class="f" ${w ? `data-w="${w}"` : ''} d="M0 0 C${n(L * .3)} ${n(-L * .24)} ${n(L * .72)} ${n(-L * .2)} ${L} 0 C${n(L * .72)} ${n(L * .2)} ${n(L * .3)} ${n(L * .24)} 0 0 Z"/>
      <path class="thin" d="M2 0 L${n(L * .86)} 0"/></g>`;
  }
  function berries(x, y, count, r, seed) {
    const R = rng(seed); let o = '';
    for (let i = 0; i < count; i++) { const a = R() * 6.28, d = R() * r * 1.6; o += `<circle class="berry" cx="${n(x + Math.cos(a) * d)}" cy="${n(y + Math.sin(a) * d * .8)}" r="${n(r * (.8 + R() * .35))}"/>`; }
    return o;
  }
  function candle(x, top, bottom, w = 10, id = '') {
    return `<path class="f" data-w="deep" d="M${x - w / 2} ${bottom} L${x - w / 2} ${top + 3} Q${x} ${top - 1} ${x + w / 2} ${top + 3} L${x + w / 2} ${bottom}"/>
      <path class="thin" d="M${x} ${top + 1} L${x} ${top - 4}"/>
      <g class="u lightme" ${id ? `id="${id}"` : ''}><path class="flame nodraw flick" d="M${x} ${top - 3} C${x - 5} ${top - 9} ${x - 3.5} ${top - 16} ${x} ${top - 24} C${x + 3.5} ${top - 16} ${x + 5} ${top - 9} ${x} ${top - 3} Z"/></g>`;
  }
  function glass(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path class="f" data-w="pale" d="M-8 -40 C-11 -28 -8 -18 0 -16 C8 -18 11 -28 8 -40 Z"/><path d="M0 -16 L0 -2"/><ellipse cx="0" cy="0" rx="7" ry="2.2"/></g>`;
  }
  function setting(x, y, s, seed) {
    const R = rng(seed);
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <ellipse class="f" data-w="pale" cx="0" cy="0" rx="27" ry="11"/><ellipse class="thin" cx="0" cy="0" rx="18" ry="7"/>
      ${bow(0, -2, .42, 0, 'ivory')}
      ${glass(24, -4, .7)}
      <path class="thin" d="M-36 -6 L-34 10 M-40 -6 L-38 10 M36 -2 L38 12"/>
      <g transform="translate(-6 -16)"><path class="f" data-w="ivory" d="M-12 0 L12 0 L10 -9 L-10 -9 Z"/><path class="thin" d="M-7 -4 c2 -3 4 2 6 -1 c2 -3 3 2 6 0"/></g>
    </g>`;
  }
  function chair(x, y, s, r = 0, withHat = true) {
    return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
      <path d="M-22 0 L-24 -66 M22 0 L24 -66"/>
      <path class="f" d="M-27 -66 C-10 -76 10 -76 27 -66 L26 -56 C10 -63 -10 -63 -26 -56 Z"/>
      <path class="thin" d="M-23 -42 C-8 -46 8 -46 23 -42 M-22 -24 C-8 -28 8 -28 22 -24"/>
      ${withHat ? hat(20, -66, .36, 18) : ''}
    </g>`;
  }
  function lamp(x, base, h, lit = false) {
    const t = base - h;
    return `<path d="M${x - 2} ${base} L${x - 2} ${t + 18} M${x + 2} ${base} L${x + 2} ${t + 18}"/>
      <path d="M${x - 8} ${base} C${x - 5} ${base - 10} ${x - 3} ${base - 16} ${x - 2} ${base - 24} M${x + 8} ${base} C${x + 5} ${base - 10} ${x + 3} ${base - 16} ${x + 2} ${base - 24}"/>
      <path class="f" data-w="sun" d="M${x - 9} ${t} L${x + 9} ${t} L${x + 6} ${t + 18} L${x - 6} ${t + 18} Z"/>
      <path d="M${x - 12} ${t} L${x} ${t - 9} L${x + 12} ${t} M${x - 11} ${t + 30} L${x + 11} ${t + 30}"/>`;
  }
  function hedge(x0, x1, top, bottom, seed, w = '') {
    const R = rng(seed); let d = `M${x0} ${bottom} L${x0} ${top + 10}`; let x = x0, twigs = '', scr = '';
    while (x < x1) { const nx = Math.min(x1, x + 14 + R() * 14); const ny = top + R() * 12; d += ` Q${n((x + nx) / 2)} ${n(ny - 12 - R() * 8)} ${n(nx)} ${n(ny)}`;
      if (R() > .55) { const tx = x + R() * 10; twigs += `M${n(tx)} ${n(ny)} l${n(-3 + R() * 6)} ${n(-10 - R() * 10)} m0 0 l${n(-4 + R() * 3)} ${n(-4 - R() * 4)}`; }
      x = nx; }
    d += ` L${x1} ${bottom} Z`;
    for (let i = 0; i < (x1 - x0) / 18; i++) { const sx = x0 + 6 + R() * (x1 - x0 - 12), sy = top + 18 + R() * (bottom - top - 26); scr += `M${n(sx)} ${n(sy)} c3 -4 6 0 4 3`; }
    return `<path class="f" ${w ? `data-w="${w}"` : ''} d="${d}"/><path class="thin" d="${twigs}"/><path class="thin" d="${scr}"/>`;
  }
  function sprig(x0, y0, x1, y1, seed, w = 'pine') {
    const R = rng(seed); let needles = '', blobs = ''; const steps = 18;
    const cx = (x0 + x1) / 2 + (y1 - y0) * .2, cy = (y0 + y1) / 2 - (x1 - x0) * .12;
    for (let i = 1; i < steps; i++) {
      const t = i / steps, px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      const L = 13 - t * 6 + R() * 3;
      needles += `M${n(px)} ${n(py)} l${n(L * .5)} ${n(-L)} M${n(px)} ${n(py)} l${n(L)} ${n(L * .45)}`;
      if (i % 4 === 0) blobs += `<ellipse class="f ghost nodraw" data-w="${w}" cx="${n(px + 3)}" cy="${n(py - 2)}" rx="${n(L * .8)}" ry="${n(L * .55)}"/>`;
    }
    return `<g>${blobs}<path d="M${x0} ${y0} Q${n(cx)} ${n(cy)} ${x1} ${y1}"/><path class="thin" d="${needles}"/></g>`;
  }
  function snow(count, seed, near) {
    const R = rng(seed); let o = '';
    for (let i = 0; i < count; i++) {
      const s = near ? 5 + R() * 4 : 2.5 + R() * 2.5;
      o += `<i class="flake" style="--x:${n(R() * 100)}%;--s:${n(s)}px;--d:${n((near ? 6 : 11) + R() * 6)}s;--dl:${n(-R() * 14)}s;--drift:${n(-30 + R() * 60)}px"></i>`;
    }
    return `<div class="snow">${o}</div>`;
  }
  const board = (cls, html) => `<div class="board ${cls}"><svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="M10 1 L99 1 L99 29 L10 29 L1 15 Z" fill="#FBF8F1" stroke="#8B1E1E" stroke-width="1.6"/><path d="M14 5 L95 5" stroke="#C98A7A" stroke-width="1" fill="none"/></svg><span>${html}</span></div>`;

  /* ---------------- scenes ---------------- */
  const S = C.scenes, E = C.event;

  function copy(sc, extra = '') {
    return `<div class="copy">${sc.flourish ? `<span class="flourish">${esc(sc.flourish)}</span>` : ''}
      ${sc.title ? `<h2 class="ctitle">${esc(sc.title)}</h2>` : ''}
      ${sc.narration ? `<p class="narr">${esc(sc.narration)}</p>` : ''}${extra}</div>`;
  }

  function cover() {
    const R = rng(11); let weave = '';
    for (let i = 0; i < 40; i++) weave += `M${n(R() * 400)} ${n(130 + R() * 340)} l${n(4 + R() * 5)} ${n(-1 + R() * 2)} `;
    const cloth = svg(`
      <path class="f" data-w="pale" d="M-30 118 C60 108 140 124 220 114 C300 106 380 122 430 112 L430 520 L-30 520 Z"/>
      <path class="thin" d="M-30 126 C60 116 140 132 220 122 C300 114 380 130 430 120"/>
      <path class="thin" d="M30 150 C80 230 50 340 96 476 M352 140 C320 250 372 360 340 476 M-10 300 C40 296 50 310 70 306"/>
      <path class="thin" d="${weave}"/>`);
    const deco = svg(`
      ${sprig(4, 92, 156, 142, 3)}${sprig(30, 70, 120, 128, 8)}
      ${berries(150, 138, 6, 5, 4)}
      <path class="thin" d="M352 40 L352 98"/>
      <g transform="translate(352 120)"><circle class="f" data-w="red" cx="0" cy="0" r="18"/><path d="M-5 -18 L-5 -24 L5 -24 L5 -18"/><path class="thin" d="M-11 -6 C-8 -12 -2 -14 3 -13 M-16 4 C-6 8 6 8 16 4"/></g>
      ${sprig(300, 470, 412, 432, 21)}${berries(310, 456, 5, 5, 9)}`);
    const bookBase = `<svg viewBox="0 0 400 480" aria-hidden="true"><g class="glows"></g><g class="ink">
      <g transform="rotate(-2.6 72 268)">
        <path class="f" data-w="ivory" d="M74 136 L334 136 L334 412 L74 412 Z"/>
        <path class="thin" d="M326 140 L326 408 M330 142 L330 410 M80 404 L330 404 M80 408 L330 408"/>
        <path d="M66 128 L68 412 C68 418 72 420 76 420 L80 420"/>
      </g></g></svg>`;
    const ribbon = `<svg viewBox="0 0 400 480" aria-hidden="true" class="ribbon"><g class="glows"></g><g class="ink"><g transform="rotate(-2.6 72 268)">
      <g class="u" id="rbV"><path class="f" data-w="red" d="M262 124 C263 200 261 300 262 414 L280 414 C279 300 281 200 280 124 Z"/><path class="thin" d="M266 130 L266 408"/></g>
      <g class="u" id="rbH"><path class="f" data-w="red" d="M62 330 C150 331 250 329 332 330 L332 348 C250 347 150 349 62 348 Z"/><path class="thin" d="M68 334 L326 334"/></g>
      <g class="u" id="rbBow"><g transform="translate(271 339)">${bow(0, 0, 1.9, -6)}</g></g>
      </g>${hat(96, 410, .9, -16, 'id="coverHat"')}</g></svg>`;
    return {
      id: 'cover', light: 'cover', label: 'The cover', next: S.cover.action,
      layers: [
        { z: -260, html: `<div class="art">${cloth}</div>` },
        { z: -200, html: snow(14, 2, false) },
        { z: -140, html: `<div class="art">${deco}</div>` },
        { z: -50, html: `<div class="art">${bookBase}
            <div class="book-page"><span>${esc(S.lane.flourish)}</span></div>
            <div class="book-cover"><div class="bt">${esc(C.titleLine1)}<span>${esc(C.titleLine2)}</span></div>
              <div class="bs">${esc(S.cover.flourish)}</div><div class="bf">from ${esc(C.from)}</div></div>
            ${ribbon}<button class="coverhit" type="button" aria-label="${esc(S.cover.action)}"></button></div>` },
        { z: 0, text: true, html: `<div class="copy"><h1 class="sr">${esc(C.title)}, a Christmas story from ${esc(C.from)}</h1><p class="kicker">${esc(S.cover.kicker)}</p><p class="narr">${esc(S.cover.action)} to begin</p></div>` },
        { z: 140, html: snow(8, 5, true) }
      ]
    };
  }

  function lane() {
    const R = rng(31); let roofs = '';
    for (let x = 14; x < 390; x += 22 + R() * 18) {
      if (x > 54 && x < 90) continue;
      const h = 8 + R() * 10, w = 14 + R() * 8, b = 246 - Math.abs(x - 200) * .02;
      roofs += `M${n(x)} ${n(b)} L${n(x)} ${n(b - h)} L${n(x + w / 2)} ${n(b - h - 8)} L${n(x + w)} ${n(b - h)} L${n(x + w)} ${n(b)} `;
      if (R() > .4) roofs += `M${n(x + w * .7)} ${n(b - h - 3)} l0 -7 l3 0 l0 4 `;
    }
    let rays = ''; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; rays += `M${n(252 + Math.cos(a) * 42)} ${n(198 + Math.sin(a) * 42)} l${n(Math.cos(a) * 9)} ${n(Math.sin(a) * 9)} `; }
    const far = svg(`
      <circle class="f" data-w="sun" cx="252" cy="198" r="31"/><path class="thin" d="${rays}"/>
      <path class="thin" d="M290 140 q5 -5 10 0 q5 -5 10 0 M318 122 q4 -4 8 0 q4 -4 8 0"/>
      <path class="f" data-w="pale" d="M-20 252 C40 238 90 246 140 240 C200 232 250 246 300 238 C350 232 390 242 420 238 L420 262 L-20 262 Z"/>
      <path class="thin" d="${roofs}"/>
      <path class="thin" d="M62 246 L62 212 L70 184 L78 212 L78 246 M70 184 L70 176 M66 180 L74 180 M66 226 L74 226 L74 236 L66 236 Z"/>`,
      `<circle cx="252" cy="198" r="95" fill="url(#sunGlow)" style="fill:url(#sunGlow)"/>`);
    const road = svg(`
      <path class="f" data-w="pale" d="M196 252 C170 330 90 420 -20 500 L430 500 C320 420 236 330 208 252 Z"/>
      <path d="M196 252 C170 330 90 420 -20 500 M208 252 C236 330 320 420 430 500"/>
      <path class="thin" d="M202 270 L202 280 M202 300 L201 314 M201 340 L200 358 M200 392 L199 416 M199 448 L198 476"/>
      ${hedge(118, 186, 238, 262, 5)}${hedge(214, 290, 236, 262, 6)}
      ${lamp(176, 268, 40)}${lamp(230, 268, 40)}`);
    const mid = svg(`${hedge(-14, 128, 292, 352, 7)}${hedge(282, 414, 290, 352, 8)}${lamp(98, 404, 150)}${lamp(338, 340, 96)}`);
    const sign = `<svg viewBox="0 0 400 480" aria-hidden="true"><g class="glows"></g><g class="ink">
      <path class="f" data-w="deep" d="M304 470 L304 230 L316 228 L316 470 Z"/>
      <path class="thin" d="M307 250 l3 14 M311 300 l-2 16 M308 360 l2 18 M306 420 l3 14"/>
      <path d="M298 228 L310 218 L322 228"/>
      <path class="thin" d="M290 472 l6 -10 l4 10 M318 472 l5 -12 l3 12"/>
      <g class="u" id="envelope"><g transform="translate(104 168) rotate(-12)">
        <path class="f" data-w="ivory" d="M-22 -14 L22 -14 L22 14 L-22 14 Z"/><path d="M-22 -14 L0 3 L22 -14"/>
        <circle class="berry" cx="0" cy="3" r="4"/><path class="thin" d="M-34 -22 c4 2 6 6 4 10 M30 -24 c-2 4 0 8 6 8"/></g></g>
      </g></svg>`;
    const near = svg(`${hedge(-30, 112, 404, 500, 12)}${hedge(296, 432, 412, 500, 13)}
      <path class="thin" d="M40 404 l-6 -26 m3 12 l8 -8 M80 400 l4 -30 m-2 12 l-8 -6 M330 410 l-4 -24 M372 412 l6 -28 m-3 12 l7 -4"/>`);
    return {
      id: 'lane', light: 'lane', label: S.lane.title, next: C.nav.next,
      layers: [
        { z: -420, html: `<div class="art">${far}</div>` },
        { z: -250, html: `<div class="art">${road}</div>` },
        { z: -200, html: snow(14, 3, false) },
        { z: -130, html: `<div class="art">${mid}</div>` },
        { z: -20, html: `<div class="art">${sign}
            ${board('b1', `<strong>${esc(E.dateLabel)}</strong>`)}${board('b2', esc(E.timeLabel))}${board('b3', esc(E.location))}</div>` },
        { z: 0, text: true, html: copy(S.lane) },
        { z: 110, html: `<div class="art lane-near">${near}</div>${snow(8, 4, true)}` }
      ]
    };
  }

  function door() {
    const R = rng(41); let bricks = '';
    for (let i = 0; i < 34; i++) {
      const x = R() * 380, y = 80 + R() * 360;
      if (x > 118 && x < 284 && y > 120) continue; if (x < 124 && x > 16 && y > 136 && y < 296) continue;
      bricks += `M${n(x)} ${n(y)} l22 0 l0 9 l-22 0 Z `;
    }
    const hall = `<g class="u">
      <path class="f" data-w="deep" d="M145 445 L145 190 A55 42 0 0 1 255 190 L255 445 Z"/>
      <path class="thin" d="M145 418 L255 418 M160 418 L150 445 M185 418 L180 445 M215 418 L220 445 M240 418 L250 445"/>
      <path class="thin" d="M152 214 L248 214"/>
      ${hat(170, 214, .2, -8)}${hat(198, 214, .2, 6)}${hat(226, 214, .2, -4)}
      <path class="thin" d="M170 214 l0 -4 M198 214 l0 -4 M226 214 l0 -4"/>
      <g transform="translate(160 236)"><path class="f" data-w="ivory" d="M-8 0 C-14 8 -12 22 -6 30 C-2 36 4 34 6 28 C12 20 12 6 6 0 C2 4 -4 4 -8 0 Z"/><path class="thin" d="M-4 8 c2 2 4 2 6 0 M-2 18 c2 2 4 2 5 0"/></g>
      <path d="M200 434 L200 296 M200 434 L186 446 M200 434 L214 446"/><circle class="f" data-w="pale" cx="200" cy="293" r="3.5"/>
      <path class="thin" d="M200 304 C190 302 188 310 192 312 M200 304 C210 302 212 310 208 312"/>
      <path class="f" data-w="red" d="M192 312 C182 312 172 318 170 330 L168 378 L194 380 L196 330 Z"/>
      <path class="thin" d="M170 358 L194 360 M182 314 L182 378"/>
      <path class="f" data-w="ivory" d="M168 376 L195 378 L195 384 L167 382 Z"/>
      <path class="f" data-w="ivory" d="M208 312 C214 316 216 322 214 330 L234 374 C226 380 210 382 204 378 L204 330 C202 322 204 316 208 312 Z"/>
      <path class="thin" d="M204 378 c3 3 6 3 8 0 c3 3 6 3 8 0 c3 3 6 3 8 0"/>
      <path class="f" d="M206 312 L232 326 L222 348 Z"/><path class="thin" d="M232 326 l4 8 M228 334 l3 7"/>
    </g>`;
    const wall = svg(`${hall}
      <path class="f" data-w="pale" fill-rule="evenodd" d="M-10 66 L410 60 L410 452 L-10 452 Z M145 445 L145 190 A55 42 0 0 1 255 190 L255 445 Z"/>
      <path d="M-10 66 L410 60 M-10 74 L410 68"/>
      <path class="thin" d="${bricks}"/>
      <path d="M134 450 L134 186 A66 52 0 0 1 266 186 L266 450 M145 190 A55 42 0 0 1 255 190"/>
      <path class="thin" d="M152 186 L248 186 M200 186 L200 150 M200 186 L168 158 M200 186 L232 158"/>
      <path class="f" data-w="sun" d="M30 150 L110 150 L110 282 L30 282 Z"/><path d="M70 150 L70 282 M30 216 L110 216"/>
      <path class="f" data-w="pale" d="M22 282 L118 282 L120 292 L20 292 Z"/>
      ${hat(56, 282, .32, -6)}
      <path d="M318 196 L318 214 M308 214 L328 214"/>
      <path class="f" data-w="sun" d="M306 214 L330 214 L326 254 L310 254 Z"/><path d="M302 214 L318 202 L334 214 M306 258 L330 258"/>
      ${candle(318, 236, 254, 7)}
      <path class="f" data-w="pale" d="M120 452 L280 452 L290 472 L110 472 Z"/>`,
      `${glow(318, 228, 46)}${glow(70, 216, 70)}`);
    const doorSvg = `<svg viewBox="0 0 110 260" aria-hidden="true"><g class="glows"></g><g class="ink">
      <path class="f" d="M0 0 L110 0 L110 260 L0 260 Z"/>
      <path class="thin" d="M14 132 L50 132 L50 240 L14 240 Z M60 132 L96 132 L96 240 L60 240 Z M14 14 L96 14 L96 30 L14 30 Z"/>
      <path class="f" data-w="pale" d="M36 172 L74 172 L74 180 L36 180 Z"/>
      <circle class="f" data-w="pale" cx="94" cy="128" r="4"/>
      <circle cx="55" cy="122" r="7"/>
      ${(() => { let o = ''; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; o += leaf(55 + Math.cos(a) * 26, 72 + Math.sin(a) * 26, 15, a * 57.3 + 90, 'pine'); } return o; })()}
      ${berries(36, 56, 3, 3, 2)}${berries(76, 90, 3, 3, 5)}
      ${bow(55, 98, 1, 0)}
    </g></svg>`;
    const fore = svg(`
      <path d="M86 472 L86 452 M112 472 L112 452 M82 452 L116 452 M88 460 L110 460"/><path class="thin" d="M82 452 c-6 -2 -6 -10 0 -10 M116 452 c6 -2 6 -10 0 -10"/>
      <path class="f" data-w="deep" d="M318 440 L362 440 L356 474 L324 474 Z"/>
      <path class="f" data-w="pine" d="M340 330 L322 372 L332 370 L314 410 L326 408 L308 444 L372 444 L354 408 L366 410 L348 370 L358 372 Z"/>
      ${berries(334, 392, 2, 3, 3)}${berries(346, 424, 2, 3, 8)}
      <path class="f" data-w="ivory" d="M-20 476 C30 466 70 474 120 468 C200 460 300 472 420 464 L420 500 L-20 500 Z"/>`);
    return {
      id: 'door', light: 'door', label: S.door.title, next: S.door.action,
      layers: [
        { z: -200, html: snow(12, 7, false) },
        { z: -140, html: `<div class="art">${wall}
            <div class="door-leaf">${doorSvg}</div>
            <div class="note" role="note"><strong>${esc(C.dressCode.heading)}</strong>${esc(C.dressCode.detail)}</div>
            <div class="knock" aria-hidden="true">knock knock</div>
            <button class="doorhit" type="button" aria-label="${esc(S.door.action)}"></button></div>` },
        { z: 0, text: true, html: copy(S.door) },
        { z: 50, html: `<div class="art">${fore}</div>${snow(7, 9, true)}` }
      ]
    };
  }

  function tree() {
    const R = rng(51); let paper = '';
    for (let y = 90; y < 400; y += 46) for (let x = 20 + (y / 46 % 2) * 24; x < 400; x += 50) {
      const jx = x + R() * 8, jy = y + R() * 8;
      paper += `M${n(jx)} ${n(jy)} l0 -8 M${n(jx)} ${n(jy - 4)} l-4 -3 M${n(jx)} ${n(jy - 4)} l4 -3 `;
    }
    let boards = ''; for (let i = 0; i < 6; i++) boards += `M-10 ${420 + i * 12} L410 ${418 + i * 12} `;
    const back = svg(`<path class="thin" d="${paper}" opacity=".7"/>
      <path d="M-10 404 L410 402 M-10 412 L410 410"/><path class="thin" d="${boards}"/>
      <path class="f" data-w="ivory" d="M28 96 L92 96 L92 156 L28 156 Z"/><path class="thin" d="M34 102 L86 102 L86 150 L34 150 Z M38 140 C50 124 60 136 70 122 C76 116 82 126 84 130"/>`);
    let stockings = '';
    [262, 312, 362].forEach((x, i) => stockings += `<g class="u stocking" data-i="${i}"><g transform="translate(${x} 214)">
      <path class="f" data-w="${i === 1 ? 'pine' : 'red'}" d="M-8 0 L-8 34 C-8 44 -2 48 8 48 L20 48 C27 48 27 38 20 36 L8 32 L8 0 Z"/>
      <path class="f" data-w="ivory" d="M-10 0 L10 0 L10 9 L-10 9 Z"/></g></g>`);
    const fire = svg(`
      <path class="f" data-w="pale" d="M246 214 L246 404 L394 404 L394 214 Z"/>
      <path class="f" data-w="deep" d="M282 404 L282 318 C282 290 358 290 358 318 L358 404 Z"/>
      <path class="f" data-w="pale" d="M236 202 L404 202 L404 214 L236 214 Z"/>
      <path class="thin" d="M256 224 L256 396 M384 224 L384 396 M290 402 L350 402 M292 390 L348 390"/>
      <ellipse class="f" data-w="deep" cx="306" cy="384" rx="20" ry="6"/><ellipse class="f" data-w="deep" cx="336" cy="386" rx="20" ry="6"/>
      <g class="u"><path class="flame nodraw flick" d="M320 384 C302 370 306 346 320 324 C334 346 338 370 320 384 Z"/>
      <path class="flame nodraw flick" d="M304 386 C294 376 296 362 304 350 C312 362 314 376 304 386 Z"/>
      <path class="flame nodraw flick" d="M338 386 C328 376 330 360 338 348 C346 360 348 376 338 386 Z"/></g>
      ${stockings}
      ${candle(252, 172, 202, 8)}${candle(388, 176, 202, 8)}
      <path class="f" data-w="ivory" d="M246 202 L258 202 L256 196 L248 196 Z"/>
      ${hat(318, 202, .42, 4)}
      <path class="thin" d="M238 214 C258 230 278 230 298 214 C318 230 338 230 358 214 C374 228 392 228 404 214"/>`,
      `${glow(320, 360, 110)}${glow(252, 160, 34)}${glow(388, 164, 34)}`);
    const tiers = [[96, 170, 64], [140, 236, 104], [204, 316, 146], [276, 396, 188]];
    let t = ''; const cx = 130;
    tiers.forEach(([top, bot, w], i) => {
      let d = `M${cx} ${top} C${cx - w * .18} ${top + (bot - top) * .45} ${cx - w * .4} ${bot - 18} ${cx - w / 2} ${bot}`;
      const k = 5 + i; for (let j = 0; j < k; j++) { const x0 = cx - w / 2 + w * j / k, x1 = cx - w / 2 + w * (j + 1) / k; d += ` Q${n((x0 + x1) / 2)} ${bot + 8} ${n(x1)} ${bot}`; }
      d += ` C${cx + w * .4} ${bot - 18} ${cx + w * .18} ${top + (bot - top) * .45} ${cx} ${top} Z`;
      t += `<path class="f" data-w="pine" d="${d}"/>`;
    });
    let baubles = ''; const R2 = rng(77);
    for (let i = 0; i < 13; i++) { const y = 150 + R2() * 230, half = (y - 96) * .48; const x = cx - half * .8 + R2() * half * 1.6;
      baubles += `<circle class="f" data-w="${i % 3 ? 'red' : 'ivory'}" cx="${n(x)}" cy="${n(y)}" r="${n(5 + R2() * 3)}"/><path class="thin" d="M${n(x - 2)} ${n(y - 7)} l4 0"/>`; }
    const treeArt = svg(`
      <path class="f" data-w="deep" d="M120 396 L140 396 L140 414 L120 414 Z"/>
      ${t}
      <path class="thin" d="M100 176 C120 190 146 186 160 172 M80 250 C110 270 150 262 182 240 M66 330 C100 356 160 350 200 316"/>
      ${baubles}
      <path class="f" data-w="sun" d="M130 70 L136 86 L152 86 L139 96 L144 112 L130 102 L116 112 L121 96 L108 86 L124 86 Z"/>
      <path class="f" data-w="deep" d="M98 414 L162 414 L156 450 L104 450 Z"/><path class="thin" d="M100 426 L160 426 M102 438 L158 438"/>`);
    const presents = svg(`
      <g transform="translate(200 396)"><path class="f" d="M0 0 L74 0 L74 56 L0 56 Z"/><path class="redline" d="M34 0 L34 56 M0 26 L74 26"/>${bow(37, 0, 1.1)}</g>
      <g transform="translate(150 420)"><path class="f" data-w="pine" d="M0 0 L42 0 L42 34 L0 34 Z"/><path class="thin" d="M20 0 L20 34"/>${bow(21, 0, .6, 0, 'ivory')}</g>
      <g class="u steal"><g transform="translate(40 428)"><path class="f" data-w="ivory" d="M0 0 L34 0 L34 28 L0 28 Z"/><path class="redline" d="M16 0 L16 28 M0 13 L34 13"/>${bow(17, 0, .55)}</g></g>
      <path class="thin" d="M-10 470 L410 470"/><path class="thin" d="${(() => { let o = ''; for (let x = 0; x < 400; x += 9) o += `M${x} 470 l2 8 `; return o; })()}"/>
      <g transform="translate(352 450)"><ellipse class="f" data-w="pale" cx="0" cy="0" rx="34" ry="10"/>
        <ellipse class="f" data-w="deep" cx="-12" cy="-4" rx="10" ry="4"/><ellipse class="f" data-w="deep" cx="10" cy="-2" rx="10" ry="4"/><path class="thin" d="M-15 -6 l6 3 M7 -4 l6 3"/></g>`);
    return {
      id: 'tree', light: 'tree', label: S.tree.title, next: C.nav.next,
      layers: [
        { z: -320, html: `<div class="art">${back}</div>` },
        { z: -180, html: `<div class="art">${fire}</div>` },
        { z: -70, html: `<div class="art">${treeArt}</div>` },
        { z: 0, text: true, html: copy(S.tree) },
        { z: 20, html: `<div class="art">${presents}
          <div class="tagwrap"><button class="tag" type="button" aria-label="Gift tag: ${esc(C.gifts.heading)}. ${esc(C.gifts.detail)} ${esc(C.gifts.game)} Tap for the rules.">
            <span class="face front"></span><span class="face back"></span></button></div></div>` }
      ]
    };
  }

  function wallDeco(withMirror) {
    let o = `<path d="M-10 52 C60 96 140 96 200 66 C260 96 340 96 410 52"/>`;
    const R = rng(91);
    for (let i = 0; i < 26; i++) { const t = i / 25, x = -10 + t * 420; const y = (t < .5 ? 52 + Math.sin(t * 2 * Math.PI) * 38 : 52 + Math.sin((t - .5) * 2 * Math.PI) * 38) + 6; o += leaf(x, y, 13, R() * 360, 'pine'); }
    o += bow(-4, 54, .9) + bow(200, 68, 1) + bow(404, 54, .9);
    if (withMirror) o += `<ellipse class="f" data-w="pale" cx="200" cy="140" rx="32" ry="42"/><ellipse class="thin" cx="200" cy="140" rx="25" ry="35"/>`;
    o += `<path d="M44 168 L44 184 M34 184 L54 184"/>${candle(44, 142, 184, 8)}<path d="M356 168 L356 184 M346 184 L366 184"/>${candle(356, 142, 184, 8)}`;
    return o;
  }

  function table() {
    const back = svg(wallDeco(true), `${glow(44, 130, 56)}${glow(356, 130, 56)}`);
    const tableArt = svg(`
      ${chair(200, 174, .7, 0)}${chair(74, 246, .8, -8)}${chair(326, 246, .8, 8)}${chair(30, 344, 1.05, -10)}${chair(370, 344, 1.05, 10)}
      <path class="f" data-w="pale" d="M135 176 L265 176 L432 520 L-32 520 Z"/>
      <path d="M135 176 L265 176 M135 176 L-32 520 M265 176 L432 520"/>
      <path class="thin" d="M135 176 L135 192 C150 190 160 196 172 192 C186 196 200 190 214 194 C228 190 244 196 265 192 L265 176"/>`);
    let runner = ''; const R = rng(64);
    for (let i = 0; i < 16; i++) { const t = i / 15, y = 186 + t * 300, s = .45 + t * .9, side = i % 2 ? 1 : -1;
      runner += leaf(200 + side * 3, y, 22 * s, side > 0 ? -20 + R() * 30 : 170 + R() * 30, i % 3 ? '' : 'pine');
      if (i % 3 === 1) runner += berries(200 - side * 10 * s, y + 4, 4, 3.2 * s, i); }
    const glows = [[160, 150], [240, 150], [200, 126], [128, 300], [272, 300]].map(([x, y]) => glow(x, y, 48, 'cglow')).join('');
    const settings = svg(`
      ${runner}
      ${setting(150, 205, .55, 1)}${setting(250, 205, .55, 2)}${setting(116, 272, .78, 3)}${setting(284, 272, .78, 4)}${setting(78, 362, 1.05, 5)}${setting(322, 362, 1.05, 6)}
      <ellipse class="f" data-w="deep" cx="200" cy="330" rx="24" ry="6"/>
      <path d="M196 328 L196 262 M204 328 L204 262"/><ellipse class="thin" cx="200" cy="296" rx="7" ry="3"/>
      <path d="M200 262 C170 264 160 252 160 236 M200 262 C230 264 240 252 240 236 M200 262 L200 216"/>
      <path class="f" data-w="deep" d="M152 236 L168 236 L165 230 L155 230 Z"/><path class="f" data-w="deep" d="M232 236 L248 236 L245 230 L235 230 Z"/><path class="f" data-w="deep" d="M192 216 L208 216 L205 210 L195 210 Z"/>
      ${candle(160, 158, 230, 9, 'c1')}${candle(240, 158, 230, 9, 'c3')}${candle(200, 134, 210, 9, 'c2')}
      ${bow(178, 262, .75, -10)}${bow(222, 262, .75, 10)}
      <path d="M122 336 L134 336 M128 336 L128 344"/>${candle(128, 308, 336, 7, 'c4')}
      <path d="M266 336 L278 336 M272 336 L272 344"/>${candle(272, 308, 336, 7, 'c5')}`, glows);
    return {
      id: 'table', light: 'table', night: true, label: S.table.title, next: C.nav.next,
      layers: [
        { z: -340, html: `<div class="art">${back}</div>` },
        { z: -200, html: `<div class="art">${tableArt}</div>` },
        { z: -90, html: `<div class="art">${settings}</div>` },
        { z: 0, text: true, html: copy(S.table) + window.RSVP.panelHTML() }
      ]
    };
  }

  function end() {
    const back = svg(wallDeco(false), `${glow(44, 130, 56)}${glow(356, 130, 56)}`);
    const surface = svg(`
      <path class="f" data-w="pale" d="M-30 236 C100 226 300 246 430 232 L430 520 L-30 520 Z"/>
      <path class="thin" d="M-30 244 C100 234 300 254 430 240"/>
      <ellipse class="f" data-w="deep" cx="58" cy="392" rx="22" ry="6"/><path d="M54 390 L54 330 M62 390 L62 330"/>${candle(58, 262, 330, 11, 'e1')}
      ${sprig(300, 300, 412, 280, 17)}${berries(318, 300, 5, 5, 33)}
      ${hat(340, 450, .75, 10)}`, glow(58, 246, 70));
    const bookBase = `<svg viewBox="0 0 400 480" aria-hidden="true"><g class="glows"></g><g class="ink"><g transform="rotate(-2.6 72 268)">
      <path class="f" data-w="ivory" d="M100 242 L306 242 L306 458 L100 458 Z"/><path class="thin" d="M298 246 L298 454 M302 248 L302 456 M106 450 L302 450 M106 454 L302 454"/></g></g></svg>`;
    return {
      id: 'end', light: 'end', night: true, label: S.end.flourish, next: S.end.again,
      layers: [
        { z: -320, html: `<div class="art">${back}</div>` },
        { z: -160, html: `<div class="art">${surface}</div>` },
        { z: -50, html: `<div class="art">${bookBase}
            <div class="book-cover endbook" style="left:23%;top:49%;width:51%;height:44%;padding:6cqw 0 0 6cqw"><div class="bt" style="font-size:max(20px,6.4cqw);width:38cqw">${esc(C.titleLine1)}<span>${esc(C.titleLine2)}</span></div></div>
            <div class="plate-gold" style="left:30%;top:74%;width:38%;height:12%"><span class="plate-name"></span></div></div>` },
        { z: 0, text: true, html: `<div class="copy endcopy"><span class="flourish">${esc(S.end.flourish)}</span>
            <p class="written">${esc(S.end.title)}:</p><p class="line"></p><p class="sign">${esc(S.end.signoff)}</p>
            <div style="margin-top:12px"><a class="btn red ics" href="#" download="christmas-day.ics">${esc(S.end.calendar)}</a></div></div>` },
        { z: 120, html: snow(6, 12, true) }
      ]
    };
  }

  window.ART = { build: () => [cover(), lane(), door(), tree(), table(), end()], esc };
})();
