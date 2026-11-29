/* ============================================================
 * The world: one continuous paper diorama the camera walks through.
 * Units are "world px". y grows downwards, the ground is at y = G.
 * The camera looks down -z. Each piece is a flat illustrated card that
 * render.js paints once into an image and places in a WebGL scene.
 * ============================================================ */
(function () {
  const C = window.INVITE, D = window.DRAW, E = C.event;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const G = 300;            // ground height
  const TABLE = 120;        // table-top height
  const INK = '#8B1E1E', RED = '#C0262D', IVORY = '#FBF8F1', WASH = 'rgba(201,138,122,.55)';

  // camera stops: x, y, z, rx (look down), ry (look sideways)
  const stops = [
    { id: 'cover', label: 'The cover', x: 0, y: -40, z: 300, rx: 0, ry: 0, tint: 'cover' },
    { id: 'lane', label: C.scenes.lane.title, x: 0, y: -60, z: -360, rx: 0, ry: 0, tint: 'lane' },
    { id: 'door', label: C.scenes.door.title, x: 0, y: -50, z: -2010, rx: 0, ry: 0, tint: 'door' },
    { id: 'tree', label: C.scenes.tree.title, x: -20, y: -70, z: -2640, rx: -3, ry: 0, tint: 'tree' },
    { id: 'table', label: C.scenes.table.title, x: 0, y: -470, z: -3600, rx: -34, ry: 0, tint: 'table' },
    { id: 'end', label: C.scenes.end.flourish, x: 0, y: -520, z: -3540, rx: -36, ry: 0, tint: 'end' }
  ];

  const hint = (text, dir = 'down', cls = '') => `<div class="hint ${cls}" data-dir="${dir}"><span>${esc(text)}</span>
    <svg viewBox="0 0 60 50" aria-hidden="true"><path d="${dir === 'down' ? 'M10 4 C30 6 44 18 44 42 M36 34 L44 44 L52 34' : dir === 'up' ? 'M8 46 C26 44 42 30 44 8 M36 16 L44 6 L52 16' : dir === 'left' ? 'M56 10 C40 8 20 16 8 34 M6 22 L6 36 L20 38' : 'M4 10 C20 8 40 16 52 34 M54 22 L54 36 L40 38'}" fill="none" stroke="#C0262D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;

  /* ---------- canvas helpers for words painted into the scene ---------- */
  function wrapLines(ctx, text, maxW) {
    const words = String(text).split(/\s+/), lines = []; let line = '';
    words.forEach(w => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line); return lines;
  }
  // signpost arms: solid paper arrows with the date, time and place
  function drawArms(ctx, q, w) {
    const items = [[E.dateLabel, 110, -2], [E.timeLabel, 226, 1.5], [E.location, 336, -1]];
    const right = (w - 70) * q;
    ctx.font = `${38 * q}px "Special Elite", monospace`; ctx.textBaseline = 'middle';
    items.forEach(([txt, top, rot]) => {
      const tw = ctx.measureText(txt).width, aw = tw + 78 * q, ah = 86 * q, x = right - aw, y = top * q;
      ctx.save(); ctx.translate(right, y + ah / 2); ctx.rotate(rot * Math.PI / 180); ctx.translate(-right, -(y + ah / 2));
      const arrow = (dx, dy) => { ctx.beginPath(); ctx.moveTo(x + 22 * q + dx, y + dy); ctx.lineTo(right + dx, y + dy); ctx.lineTo(right + dx, y + ah + dy); ctx.lineTo(x + 22 * q + dx, y + ah + dy); ctx.lineTo(x + dx, y + ah / 2 + dy); ctx.closePath(); };
      arrow(10 * q, 9 * q); ctx.fillStyle = WASH; ctx.fill();
      arrow(0, 0); ctx.fillStyle = IVORY; ctx.fill(); ctx.lineWidth = 2.8 * q; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
      const key = txt === E.timeLabel;            // the arrival time is the key fact: red
      if (key) { arrow(0, 0); ctx.lineWidth = 3.4 * q; ctx.strokeStyle = RED; ctx.stroke(); }
      ctx.fillStyle = key ? RED : INK; ctx.fillText(txt, x + 48 * q, y + ah / 2 + 2 * q);
      ctx.restore();
    });
  }
  // the front door: house number in the wreath, then the note
  function drawDoor(ctx, q, w, h) {
    const cx = w * .5 * q, cy = h * .239 * q;
    ctx.save(); ctx.font = `${50 * q}px "Gloock", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 7 * q; ctx.strokeStyle = 'rgba(251,248,241,.9)'; ctx.strokeText(C.houseNumber || '', cx, cy + 3 * q);
    const g = ctx.createLinearGradient(0, cy - 26 * q, 0, cy + 26 * q); g.addColorStop(0, '#F1CF83'); g.addColorStop(1, '#B98A2E');
    ctx.fillStyle = g; ctx.fillText(C.houseNumber || '', cx, cy + 3 * q);
    ctx.lineWidth = 1.6 * q; ctx.strokeStyle = INK; ctx.strokeText(C.houseNumber || '', cx, cy + 3 * q);
    ctx.restore();
    drawNote(ctx, q, w, h);
  }
  // the note pinned to the door
  function drawNote(ctx, q, w, h) {
    const nx = w * .07 * q, ny = h * .33 * q, nw = w * .86 * q, pad = 20 * q;
    ctx.save(); ctx.translate(nx + nw / 2, ny); ctx.rotate(-2 * Math.PI / 180); ctx.translate(-(nx + nw / 2), -ny);
    ctx.font = `${44 * q}px "Gloock", serif`; const head = wrapLines(ctx, C.dressCode.heading, nw - pad * 2);
    ctx.font = `${32 * q}px "Special Elite", monospace`; const body = wrapLines(ctx, C.dressCode.detail, nw - pad * 2);
    const nh = pad * 1.3 + head.length * 46 * q + 10 * q + body.length * 39 * q + pad;
    ctx.fillStyle = WASH; ctx.fillRect(nx + 9 * q, ny + 8 * q, nw, nh);
    ctx.fillStyle = IVORY; ctx.fillRect(nx, ny, nw, nh); ctx.lineWidth = 2.5 * q; ctx.strokeStyle = INK; ctx.strokeRect(nx, ny, nw, nh);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; let y = ny + pad * 1.3;
    ctx.font = `${44 * q}px "Gloock", serif`; ctx.fillStyle = RED; head.forEach(l => { ctx.fillText(l, nx + nw / 2, y); y += 46 * q; }); y += 10 * q;
    ctx.font = `${32 * q}px "Special Elite", monospace`; ctx.fillStyle = INK; body.forEach(l => { ctx.fillText(l, nx + nw / 2, y); y += 39 * q; });
    const g = ctx.createRadialGradient(nx + nw / 2 - 3 * q, ny - 3 * q, 1, nx + nw / 2, ny, 12 * q); g.addColorStop(0, '#F3D58E'); g.addColorStop(1, '#B98A2E');
    ctx.beginPath(); ctx.arc(nx + nw / 2, ny, 12 * q, 0, 7); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2 * q; ctx.strokeStyle = '#7A5A1E'; ctx.stroke();
    ctx.restore();
  }
  function floor(w, h, seed) {
    const R = D.rng(seed); let o = '';
    for (let x = 60; x < w; x += 120) o += `M${x} 0 L${x} ${h} `;
    for (let i = 0; i < 40; i++) { const x = 60 + Math.floor(R() * (w / 120)) * 120, y = R() * h; o += `M${x} ${Math.round(y)} l120 0 `; }
    return `<svg class="ink" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path class="t" d="${o}" opacity=".7"/></svg>`;
  }
  function cloth() {
    let d = 'M2 0 L2 150'; for (let i = 0; i < 8; i++) d += ` Q${32 + i * 65} 182 ${65 + i * 65} 150`;
    return `<svg class="ink" viewBox="0 0 522 186"><path class="paper" d="${d} L520 0 Z"/><path class="f" data-w="pale" d="${d} L520 0 Z"/><path class="t" d="M70 10 C74 60 66 110 72 150 M200 10 C196 70 204 110 198 162 M330 10 C334 60 326 110 332 156 M460 10 C456 70 464 110 458 152"/></svg>`;
  }

  /* ---------- the pieces ----------
   * x = centre, y = bottom edge, z = depth, w/h = size.
   * svg: artwork stretched over the piece (or layers: [{svg,x,y,w,h}]); draw: extra canvas painting.
   * ground: lies flat. pop: folds up out of the ground as you approach (stop = which stop).
   * overlay: live HTML laid exactly over the piece while you stand at that stop (for things you tap).
   * q: image sharpness (pixels per world px). sw: line weight. */
  function pieces() {
    const P = [], add = p => P.push(p);
    // lane
    add({ id: 'road', ground: true, order: -3, x: 0, y: G, z: -2380, w: 820, h: 2900, q: .5, sw: 5, svg: D.road(820, 2900) });
    [[-340, -560], [350, -760], [-360, -1020], [340, -1260], [-330, -1520], [350, -1760], [-340, -2010], [345, -2230],
     [-720, -900], [720, -1300], [-740, -1700]].forEach(([x, z], i) => {
      const w = 300 + (i % 3) * 30, h = 120 + (i % 2) * 24;
      add({ id: 'hedge' + i, pop: true, stop: z > -1300 ? 'lane' : 'door', x, y: G, z, w, h, svg: D.hedge(w, h, i + 3) });
    });
    add({ id: 'terraceL', x: -1650, y: G + 40, z: -2400, w: 1800, h: 1320, q: .7, svg: D.terrace(4) });
    add({ id: 'terraceR', x: 1650, y: G + 40, z: -2400, w: 1800, h: 1320, q: .7, svg: D.terrace(7) });
    [[-235, -980], [235, -1560], [-235, -2140]].forEach(([x, z], i) => add({ id: 'lamp' + i, pop: true, stop: 'lane', x, y: G, z, w: 90, h: 360, svg: D.lamp() }));
    add({ id: 'signpost', pop: true, stop: 'lane', x: -20, y: G, z: -700, w: 560, h: 760, q: 1.6,
      layers: [{ svg: D.signpost(), x: 450, y: 0, w: 80, h: 760 }], draw: drawArms });
    add({ id: 'envelope', x: -95, y: -500, z: -760, w: 170, h: 121, q: 1.5, svg: D.envelope() });
    // the house
    add({ id: 'facade', x: 0, y: G + 40, z: -2400, w: 1200, h: 1320, q: 1, svg: D.facade() });
    add({ id: 'door', hinge: true, x: 0, y: G, z: -2398, w: 400, h: 720, q: 1.4, svg: D.doorLeaf(), draw: drawDoor });
    add({ id: 'hintDoor', overlay: hint(C.scenes.door.action, 'up', 'h-door'), at: 'door', x: 0, y: 290, z: -2390, w: 560, h: 120 });
    // sitting room
    add({ id: 'floor1', ground: true, order: -3, x: 0, y: G, z: -3500, w: 2600, h: 1100, q: .45, sw: 5, svg: floor(2600, 1100, 4) });
    add({ id: 'wall1', x: 0, y: G + 2, z: -3500, w: 2600, h: 1500, q: .55, sw: 3.4, svg: D.roomWall(2600, 1500, 3, 380) });
    add({ id: 'fire', pop: true, stop: 'tree', x: 400, y: G, z: -3460, w: 450, h: 510, svg: D.fireplace() });
    add({ id: 'tree', pop: true, stop: 'tree', x: -300, y: G + 4, z: -3150, w: 480, h: 705, svg: D.tree() });
    add({ id: 'presents', pop: true, stop: 'tree', x: 90, y: G, z: -2980, w: 510, h: 270, svg: D.presents() });
    add({ id: 'tag', overlay: `<button class="tag" type="button"><span class="face front"></span></button>`, at: 'tree', x: -10, y: G - 40, z: -2940, w: 340, h: 330 });
    // dining room
    add({ id: 'floor2', ground: true, order: -3, x: 0, y: G, z: -4900, w: 2600, h: 1400, q: .45, sw: 5, svg: floor(2600, 1400, 8) });
    add({ id: 'wall2', x: 0, y: G + 2, z: -4900, w: 2600, h: 1500, q: .55, sw: 3.4, svg: D.roomWall(2600, 1500, 9, 0) });
    add({ id: 'garland', x: 0, y: -420, z: -4890, w: 1100, h: 134, svg: D.garland(900) });
    [-420, 420].forEach((x, i) => add({ id: 'sconce' + i, x, y: -120, z: -4890, w: 84, h: 192, svg: D.sconce() }));
    [[-330, -4050], [330, -4050], [-330, -4420], [330, -4420], [0, -4760]].forEach(([x, z], i) =>
      add({ id: 'chair' + i, pop: true, stop: 'table', x, y: G, z, w: 280, h: 440, svg: D.chair() }));
    add({ id: 'tabletop', ground: true, order: -1, x: 0, y: TABLE, z: -4650, w: 500, h: 800, q: .8, svg: D.tableTop() });
    add({ id: 'cloth', x: 0, y: G, z: -3850, w: 520, h: 186, svg: cloth() });
    add({ id: 'candelabra', pop: true, stop: 'table', x: 0, y: TABLE + 6, z: -4260, w: 390, h: 540, svg: D.candelabra() });
    add({ id: 'placecard', overlay: window.RSVP.cardHTML(), at: 'table', x: 0, y: TABLE + 4, z: -3830, w: 420, h: 380 });
    return P;
  }
  // soft candle glows (x, y centre, z, radius)
  const halos = [[-105, -330, -4250, 150], [105, -330, -4250, 150], [0, -390, -4250, 160], [-420, -270, -4880, 120], [420, -270, -4880, 120]];

  /* ----- cover + end cards (flat, they swing open/closed like a card) ----- */
  function coverCard() {
    const face = (cls, lid) => `<div class="face ${cls}"><div class="flap"><div class="out">${D.wrap(lid)}</div><div class="in"></div></div></div>`;
    return `<div class="card cover-card"><div class="card-in">
      <p class="kicker">${esc(C.scenes.cover.kicker)}</p>
      <h1 class="cv-title"><span class="l1">${esc(C.titleLine1)}</span><span class="l2">${esc(C.titleLine2)}</span></h1>
      <p class="cv-script">${esc(C.scenes.cover.flourish)}</p>
      <button class="gift-stage" type="button" aria-label="${esc(C.scenes.cover.action)}">
        <span class="shadow"></span>
        <span class="gift">
          ${face('front')}${face('back')}${face('left')}${face('right')}
          <span class="lidg"><span class="lid-top">${D.wrap(true)}</span>
            <span class="lip front">${D.wrap()}</span><span class="lip back">${D.wrap()}</span><span class="lip left">${D.wrap()}</span><span class="lip right">${D.wrap()}</span>
            <span class="bowb">${D.bigBow()}</span></span>
        </span>
        ${hint(C.scenes.cover.hint, 'right', 'h-cover')}
      </button>
      <p class="cv-from">from ${esc(C.from)}</p>
      <div class="boxtop" aria-hidden="true">
        <svg viewBox="0 0 100 100"><g fill="#EFE3D4" stroke="#8B1E1E" stroke-width=".7" stroke-linejoin="round">
          <path d="M20 20 L80 20 L94 3 L6 3 Z"/><path d="M80 80 L20 80 L6 97 L94 97 Z"/><path d="M20 20 L20 80 L3 94 L3 6 Z"/><path d="M80 20 L80 80 L97 94 L97 6 Z"/></g>
          <g stroke="#C0262D" stroke-width="2.4" opacity=".75"><path d="M50 3 L50 20 M50 80 L50 97 M3 50 L20 50 M80 50 L97 50"/></g>
          <g fill="none" stroke="#8B1E1E" stroke-width=".35" opacity=".6"><path d="M30 10 l0 -3 m0 1.5 l-2 -1 m2 1 l2 -1 M70 12 l0 -3 m0 1.5 l-2 -1 m2 1 l2 -1 M10 32 l0 -3 m0 1.5 l-2 -1 m2 1 l2 -1 M90 68 l0 -3 m0 1.5 l-2 -1 m2 1 l2 -1 M32 90 l0 -3 m0 1.5 l-2 -1 m2 1 l2 -1 M68 92 l0 -3 m0 1.5 l-2 -1 m2 1 l2 -1"/></g>
          <rect x="20" y="20" width="60" height="60" fill="#FBF8F1" stroke="#8B1E1E" stroke-width=".8"/></svg>
        <div class="bt-in"><span class="b-k">${esc(C.scenes.lane.flourish)}</span><span class="b-t">${esc(C.scenes.cover.boxLine || C.scenes.lane.narration)}</span></div>
      </div>
    </div></div>`;
  }
  function endCard() {
    return `<div class="card end-card"><div class="card-in">
      <svg class="wavy" viewBox="0 0 300 440" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#C0262D" stroke-width="2">
        <path vector-effect="non-scaling-stroke" d="M112 12 C80 16 40 8 16 12 C6 40 14 80 9 120 C5 170 15 220 9 270 C5 320 14 370 10 428 C60 433 120 424 180 430 C230 434 270 426 291 430 C295 390 286 340 292 290 C296 240 286 190 291 140 C295 90 286 50 290 12 C260 8 220 16 188 12"/>
        <path vector-effect="non-scaling-stroke" d="M112 17 C80 21 42 13 21 17 C12 44 20 82 15 122 C11 172 21 222 15 272 C11 322 20 372 16 423 C62 427 122 419 180 424 C228 428 266 421 285 424 C289 388 280 340 286 290 C290 240 280 190 285 140 C289 90 280 52 284 17 C258 14 220 21 188 17"/></g></svg>
      <svg class="wavy-bow ink" viewBox="-40 -24 80 64" aria-hidden="true">${D.bow(0, 0, 1.3)}</svg>
      <p class="ec-k">${esc(C.scenes.end.title)}</p>
      <p class="ec-line"></p>
      <div class="ec-art">${D.vignetteTable()}</div>
      <p class="ec-script">Christmas Day</p>
      <p class="ec-fact">${esc(E.dateLabel).toUpperCase()}</p>
      <p class="ec-fact sm">${C.scenes.end.details.map(esc).join('<br>')}</p>
      <p class="ec-sign">${esc(C.scenes.end.signoff)}</p>
      <div class="ec-btns"><button class="soft again" type="button">${esc(C.scenes.end.again)}</button></div>
    </div></div>`;
  }

  window.WORLD = { stops, pieces, halos, coverCard, endCard, hint, G, TABLE };
})();
