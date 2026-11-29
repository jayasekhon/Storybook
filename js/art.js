/* ============================================================
 * Original line drawings, red ink only, no fills.
 * Every illustration lives in a 400 x 300 box. Each scene is a
 * few flat layers at different depths (z) for a gentle pop-up feel.
 * class "r" = Christmas red line (bows, hats); default = oxblood ink.
 * ============================================================ */
(function () {
  const C = window.INVITE, S = C.scenes, E = C.event;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const n = v => Math.round(v * 10) / 10;
  const svg = (inner, cls = '') => `<svg class="ink ${cls}" viewBox="0 0 400 300" aria-hidden="true" focusable="false">${inner}</svg>`;

  /* ---------- small drawings ---------- */
  const hat = (x, y, s = 1, r = 0, id = '') => `<g ${id ? `id="${id}"` : ''} class="r" transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
    <path d="M-34 -18 C-28 -56 0 -82 34 -80 C54 -78 66 -64 70 -48 C58 -56 44 -55 37 -44 C30 -34 32 -26 36 -18"/>
    <path d="M-44 0 C-46 -11 -42 -18 -34 -19 L38 -19 C46 -18 48 -9 46 0 C26 5 -24 5 -44 0 Z"/>
    <circle cx="73" cy="-43" r="10"/></g>`;
  const bow = (x, y, s = 1, r = 0, id = '') => `<g ${id ? `id="${id}"` : ''} class="r" transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
    <path d="M0 0 C-12 -14 -28 -13 -27 -3 C-26 7 -10 6 0 0 C10 6 26 7 27 -3 C28 -13 12 -14 0 0"/>
    <path d="M-2 2 C-7 13 -12 21 -20 28 M2 2 C7 13 12 21 21 27"/><circle cx="0" cy="0" r="2.6"/></g>`;
  const leaf = (x, y, L, a) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a)})"><path d="M0 0 C${n(L * .3)} ${n(-L * .24)} ${n(L * .72)} ${n(-L * .2)} ${L} 0 C${n(L * .72)} ${n(L * .2)} ${n(L * .3)} ${n(L * .24)} 0 0 M2 0 L${n(L * .8)} 0"/></g>`;
  function berries(x, y, count, r, seed) {
    const R = rng(seed); let o = '';
    for (let i = 0; i < count; i++) { const a = R() * 6.28, d = R() * r * 1.7; o += `<circle cx="${n(x + Math.cos(a) * d)}" cy="${n(y + Math.sin(a) * d * .8)}" r="${n(r * (.85 + R() * .3))}"/>`; }
    return `<g class="r">${o}</g>`;
  }
  const flame = (x, top) => `<g class="flame"><path class="r" d="M${x} ${top - 3} C${x - 4.5} ${top - 9} ${x - 3} ${top - 15} ${x} ${top - 22} C${x + 3} ${top - 15} ${x + 4.5} ${top - 9} ${x} ${top - 3} Z"/></g>`;
  const candle = (x, top, bottom, w = 8) => `<path d="M${x - w / 2} ${bottom} L${x - w / 2} ${top + 3} Q${x} ${top - 1} ${x + w / 2} ${top + 3} L${x + w / 2} ${bottom} M${x} ${top + 1} L${x} ${top - 3}"/>${flame(x, top)}`;
  const glass = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-8 -38 C-11 -27 -8 -17 0 -15 C8 -17 11 -27 8 -38 Z M0 -15 L0 -2"/><ellipse cx="0" cy="0" rx="7" ry="2"/></g>`;
  const setting = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="26" ry="10"/><ellipse cx="0" cy="0" rx="17" ry="6"/>${bow(0, -2, .36)}${glass(26, -4, .6)}<path d="M-34 -5 L-32 9 M-38 -5 L-36 9"/></g>`;
  const chair = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 0 L-24 -64 M22 0 L24 -64 M-27 -64 C-10 -73 10 -73 27 -64 M-23 -42 C-8 -46 8 -46 23 -42"/>${hat(21, -64, .34, 16)}</g>`;
  function sprig(x0, y0, x1, y1, seed) {
    const R = rng(seed); let needles = ''; const steps = 12;
    const cx = (x0 + x1) / 2 + (y1 - y0) * .2, cy = (y0 + y1) / 2 - (x1 - x0) * .12;
    for (let i = 1; i < steps; i++) {
      const t = i / steps, px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1, L = 10 - t * 4 + R() * 2;
      needles += `M${n(px)} ${n(py)} l${n(L * .5)} ${n(-L)} M${n(px)} ${n(py)} l${n(L)} ${n(L * .4)} `;
    }
    return `<path d="M${x0} ${y0} Q${n(cx)} ${n(cy)} ${x1} ${y1}"/><path class="thin" d="${needles}"/>`;
  }
  const lamp = (x, base, h) => { const t = base - h; return `<path d="M${x - 2} ${base} L${x - 2} ${t + 16} M${x + 2} ${base} L${x + 2} ${t + 16} M${x - 8} ${base} C${x - 4} ${base - 8} ${x - 2} ${base - 14} ${x - 2} ${base - 20} M${x + 8} ${base} C${x + 4} ${base - 8} ${x + 2} ${base - 14} ${x + 2} ${base - 20} M${x - 8} ${t} L${x + 8} ${t} L${x + 5} ${t + 16} L${x - 5} ${t + 16} Z M${x - 11} ${t} L${x} ${t - 8} L${x + 11} ${t}"/>`; };

  /* ---------- page parts ---------- */
  const head = (sc) => `<header class="head">${sc.flourish ? `<span class="flourish">${esc(sc.flourish)}</span>` : ''}<h2 class="ctitle">${esc(sc.title)}</h2></header>`;
  const narr = t => `<p class="narr">${esc(t)}</p>`;

  function cover() {
    const back = svg(`${sprig(28, 262, 112, 224, 3)}${berries(112, 226, 4, 4, 4)}${sprig(372, 30, 300, 58, 8)}`);
    const pages = svg(`<path d="M290 44 L296 48 L296 276 L134 276 L130 270 M293 46 L293 273 L132 273"/>`);
    const ribbon = svg(`<g id="rbV" class="r"><path d="M245 34 L245 276 M256 34 L256 276"/></g>
      <g id="rbH" class="r"><path d="M124 194 L298 194 M124 205 L298 205"/></g>
      <g id="rbBow">${bow(250, 200, 1.5, -6)}</g><g id="coverHat">${hat(146, 268, .62, -14)}</g>`);
    return {
      id: 'cover', label: 'The cover', tint: 'cover', next: S.cover.action,
      head: `<header class="head"><p class="kicker">${esc(S.cover.kicker)}</p><h1 class="ctitle big">${esc(C.titleLine1)}<br>${esc(C.titleLine2)}</h1></header>`,
      layers: [
        { z: -90, html: back },
        { z: 0, html: `${pages}<div class="bpage"><span>${esc(S.lane.flourish)}</span></div>
            <div class="bcover"><span>${esc(S.cover.flourish)}</span></div>${ribbon}` }
      ],
      below: `<p class="narr">${esc(S.cover.flourish.charAt(0).toUpperCase() + S.cover.flourish.slice(1))} from ${esc(C.from)}</p>`
    };
  }

  function lane() {
    let rays = ''; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; rays += `M${n(292 + Math.cos(a) * 30)} ${n(84 + Math.sin(a) * 30)} l${n(Math.cos(a) * 8)} ${n(Math.sin(a) * 8)} `; }
    const back = svg(`<circle cx="292" cy="84" r="20"/><path class="thin" d="${rays}"/>
      <path class="thin" d="M60 146 L60 130 L68 124 L76 130 L76 146 M92 146 L92 128 L116 128 L116 146 M100 128 L104 120 L108 128 M124 146 L124 108 L131 88 L138 108 L138 146 M131 88 L131 80 M127 84 L135 84 M262 146 L262 130 L276 120 L290 130 L290 146 M300 146 L300 134 L320 134 L320 146 M304 134 L310 126 L316 134"/>
      <path class="thin" d="M200 46 q5 -5 10 0 q5 -5 10 0 M228 32 q4 -4 8 0 q4 -4 8 0"/>
      <path d="M20 146 C80 140 140 148 200 144 C260 140 320 148 380 144"/>`);
    const mid = svg(`<path d="M192 146 C172 200 112 258 44 300 M208 146 C228 200 288 258 356 300"/>
      <path class="thin" d="M200 160 L200 168 M200 186 L199 198 M199 220 L198 236 M198 262 L197 284"/>
      ${lamp(118, 236, 100)}
      <path class="thin" d="M40 300 l-4 -22 m2 10 l7 -7 M70 296 l3 -20 M352 298 l4 -24 m-2 10 l-7 -5"/>`);
    const front = svg(`<path d="M304 300 L304 150 M314 300 L314 150 M300 150 L309 142 L318 150"/>
      <g class="arm"><path d="M302 162 L246 162 L236 172 L246 182 L302 182"/></g>
      <g class="arm"><path d="M302 194 L252 194 L242 204 L252 214 L302 214"/></g>
      <g class="arm"><path d="M302 226 L248 226 L238 236 L248 246 L302 246"/></g>
      <g id="envelope"><g transform="translate(78 70) rotate(-12)"><path d="M-20 -13 L20 -13 L20 13 L-20 13 Z M-20 -13 L0 3 L20 -13"/><circle class="r" cx="0" cy="3" r="3.5"/></g></g>`);
    return {
      id: 'lane', label: S.lane.title, tint: 'lane', next: C.nav.next, head: head(S.lane),
      layers: [{ z: -120, html: back }, { z: -40, html: mid }, { z: 30, html: front }],
      below: `${narr(S.lane.narration)}<p class="fact reveal">${esc(E.dateLabel)}<br>${esc(E.timeLabel)} &middot; ${esc(E.location)}</p>`
    };
  }

  function door() {
    const back = svg(`<path d="M134 292 L134 108 A66 54 0 0 1 266 108 L266 292 M145 292 L145 112 A55 44 0 0 1 255 112 L255 292"/>
      <path class="thin" d="M150 112 L250 112 M200 112 L200 74 M200 112 L170 82 M200 112 L230 82"/>
      <path d="M110 292 L290 292 M100 299 L300 299"/>
      <path d="M92 116 L92 104 M82 104 L102 104 M84 104 L100 104 L98 140 L86 140 Z M80 104 L92 96 L104 104"/>${candle(92, 126, 140, 5)}
      <g class="hall"><path class="thin" d="M152 136 L248 136"/>${hat(172, 136, .19, -8)}${hat(198, 136, .19, 6)}${hat(224, 136, .19, -4)}
        <path d="M200 284 L200 162 M200 284 L188 292 M200 284 L212 292 M200 168 C190 166 188 174 192 176 M200 168 C210 166 212 174 208 176"/><circle cx="200" cy="159" r="3"/>
        <path class="r" d="M192 176 C182 176 174 182 172 192 L170 236 L194 238 L196 192 Z M172 228 L194 230"/>
        <path d="M208 176 C214 180 216 186 214 192 L232 232 C224 238 210 240 204 236 L204 192 C202 186 204 180 208 176 Z M204 236 c3 3 6 3 8 0 c3 3 6 3 8 0 c3 3 6 3 8 0"/>
        <path d="M160 150 C154 158 156 170 162 176 C166 182 172 178 172 172 C176 164 174 154 168 150"/></g>`);
    const leafSvg = `<svg class="ink" viewBox="0 0 110 178" aria-hidden="true">
      <path d="M1 1 L109 1 L109 177 L1 177 Z M12 112 L50 112 L50 166 L12 166 Z M60 112 L98 112 L98 166 L60 166 Z"/>
      ${(() => { let o = ''; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; o += leaf(55 + Math.cos(a) * 19, 44 + Math.sin(a) * 19, 11, a * 57.3 + 90); } return o; })()}
      ${bow(55, 64, .8)}
      <path d="M38 80 L72 80 L72 104 L38 104 Z"/><path class="thin" d="M43 88 L67 88 M43 94 L64 94 M43 99 L60 99"/><circle class="r" cx="55" cy="80" r="1.8"/>
      <circle cx="98" cy="96" r="3"/></svg>`;
    const front = svg(`<path d="M340 214 L322 252 L332 250 L314 290 L366 290 L348 250 L358 252 Z M330 290 L332 299 L350 299 L352 290"/>
      <path d="M58 299 L58 282 M84 299 L84 282 M54 282 L88 282 M60 290 L82 290"/>`);
    return {
      id: 'door', label: S.door.title, tint: 'door', next: C.nav.next, head: head(S.door),
      layers: [{ z: -60, html: `${back}<div class="door-leaf">${leafSvg}</div>` }, { z: 30, html: front }],
      below: `${narr(S.door.narration)}<div class="fact reveal"><strong>${esc(C.dressCode.heading)}</strong>${esc(C.dressCode.detail)}</div>
        <button class="soft knockbtn" type="button">${esc(S.door.action)}</button>`
    };
  }

  function tree() {
    const back = svg(`<path class="thin" d="M10 18 C70 58 130 58 200 22 C270 58 330 58 390 18"/>${bow(200, 24, .6)}${bow(16, 20, .5)}${bow(384, 20, .5)}`);
    const tiers = [[34, 92, 50], [70, 140, 84], [116, 196, 120], [168, 250, 156]];
    let t = ''; const cx = 200;
    tiers.forEach(([top, bot, w], i) => {
      let d = `M${cx} ${top} C${cx - w * .18} ${top + (bot - top) * .45} ${cx - w * .4} ${bot - 14} ${cx - w / 2} ${bot}`;
      const k = 4 + i; for (let j = 0; j < k; j++) { const x1 = cx - w / 2 + w * (j + 1) / k, xm = cx - w / 2 + w * (j + .5) / k; d += ` Q${n(xm)} ${bot + 7} ${n(x1)} ${bot}`; }
      d += ` C${cx + w * .4} ${bot - 14} ${cx + w * .18} ${top + (bot - top) * .45} ${cx} ${top}`;
      t += `<path d="${d}"/>`;
    });
    const R = rng(77); let baubles = '';
    for (let i = 0; i < 9; i++) { const y = 82 + R() * 160, half = (y - 34) * .42; const x = cx - half * .75 + R() * half * 1.5; baubles += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(4 + R() * 2)}"/>`; }
    const mid = svg(`<path class="r" d="M200 6 L204 18 L216 18 L206 25 L210 37 L200 30 L190 37 L194 25 L184 18 L196 18 Z"/>
      ${t}<g class="r">${baubles}</g>
      <path class="thin" d="M178 100 C192 108 210 106 222 96 M160 160 C186 174 214 170 240 152"/>
      <path d="M192 252 L192 266 M208 252 L208 266 M180 266 L220 266 L216 290 L184 290 Z"/>`);
    const front = svg(`<path d="M104 250 L150 250 L150 296 L104 296 Z"/><path class="r" d="M127 250 L127 296"/>${bow(127, 250, .7)}
      <path d="M236 236 L300 236 L300 296 L236 296 Z"/><path class="r" d="M268 236 L268 296 M236 264 L300 264"/>${bow(268, 236, 1)}
      <path d="M160 270 L196 270 L196 296 L160 296 Z"/><path class="r" d="M160 283 L196 283"/>
      <path class="thin" d="M80 299 L320 299"/>`);
    return {
      id: 'tree', label: S.tree.title, tint: 'tree', next: C.nav.next, head: head(S.tree),
      layers: [{ z: -110, html: back }, { z: -30, html: mid }, { z: 30, html: front }],
      below: `${narr(S.tree.narration)}<div class="tagwrap reveal"><button class="tag" type="button"><span class="face front"></span><span class="face back"></span></button></div>`
    };
  }

  function table() {
    const back = svg(`${chair(166, 92, .62)}${chair(234, 92, .62)}`);
    let runner = ''; const R = rng(64);
    for (let i = 0; i < 9; i++) { const t = i / 8, y = 104 + t * 190, s = .5 + t * .8, side = i % 2 ? 1 : -1;
      runner += leaf(200 + side * 4, y, 18 * s, side > 0 ? -25 + R() * 20 : 180 + R() * 20);
      if (i % 3 === 2) runner += berries(200 - side * 10 * s, y + 4, 3, 3 * s, i); }
    const mid = svg(`<path d="M126 92 L274 92 L384 300 M126 92 L16 300"/>
      <path class="thin" d="M126 92 L126 100 C140 98 150 103 162 100 C176 103 190 98 204 101 C218 98 232 103 246 100 C258 103 266 99 274 100 L274 92"/>
      ${runner}
      ${setting(152, 122, .55)}${setting(248, 122, .55)}${setting(118, 180, .8)}${setting(282, 180, .8)}${setting(80, 256, 1.05)}${setting(320, 256, 1.05)}`);
    const front = svg(`<ellipse cx="200" cy="226" rx="20" ry="5"/>
      <path d="M197 224 L197 166 M203 224 L203 166 M200 166 C172 168 164 156 164 142 M200 166 C228 168 236 156 236 142 M200 166 L200 126"/>
      <path d="M157 142 L171 142 L168 137 L160 137 Z M229 142 L243 142 L240 137 L232 137 Z M193 126 L207 126 L204 121 L196 121 Z"/>
      ${candle(164, 76, 137)}${candle(236, 76, 137)}${candle(200, 56, 121)}
      ${bow(180, 166, .62, -10)}${bow(220, 166, .62, 10)}`);
    return {
      id: 'table', label: S.table.title, tint: 'table', next: C.nav.next, head: head(S.table),
      layers: [{ z: -110, html: back }, { z: -40, html: mid }, { z: 20, html: front }],
      below: `${narr(S.table.narration)}${window.RSVP.panelHTML()}`
    };
  }

  function end() {
    const back = svg(`<ellipse cx="70" cy="286" rx="20" ry="5"/><path d="M66 284 L66 220 M74 284 L74 220 M60 220 L80 220"/>${candle(70, 140, 218, 10)}
      ${sprig(300, 286, 380, 262, 17)}${berries(306, 280, 4, 4, 33)}`);
    const book = svg(`<path d="M130 40 L290 40 L290 270 L130 270 Z M290 44 L296 48 L296 276 L134 276 L130 270 M293 46 L293 273 L132 273 M140 50 L280 50 L280 260 L140 260 Z"/>
      <path d="M160 160 L260 160 L260 206 L160 206 Z"/>${bow(270, 52, 1, 10)}`);
    return {
      id: 'end', label: S.end.flourish, tint: 'end', next: S.end.again,
      head: `<header class="head"><span class="flourish">${esc(S.end.flourish)}</span><h2 class="ctitle">${esc(S.end.title)}:</h2></header>`,
      layers: [{ z: -80, html: back }, { z: 0, html: `${book}<div class="bcap">${esc(S.cover.flourish)}</div><div class="plate"><span class="plate-name"></span></div>` }],
      below: `<p class="narr endline"></p><p class="sign">${esc(S.end.signoff)}</p><a class="soft ics" href="#" download="christmas-day.ics">${esc(S.end.calendar)}</a>`
    };
  }

  window.ART = { build: () => [cover(), lane(), door(), tree(), table(), end()], esc };
})();
