/* ============================================================
 * The world: one continuous paper diorama the camera walks through.
 * Units are "world px". y grows downwards, the ground is at y = G.
 * Camera looks down -z. Each plane is a flat illustrated card.
 * ============================================================ */
(function () {
  const C = window.INVITE, D = window.DRAW, E = C.event;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const G = 300;            // ground height
  const TABLE = 120;        // table-top height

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

  const arm = (cls, text) => `<div class="arm ${cls}"><svg class="arm-w" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="M7 0 L100 0 L100 30 L7 30 L0 15 Z"/></svg><svg class="arm-b" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="M7 1 L99 1 L99 29 L7 29 L1 15 Z"/></svg><span>${esc(text)}</span></div>`;

  // planes: id, x (centre), y (bottom), z, w, h, html; flags: ground (lies flat), pop (pops up on approach), stop (which stop it belongs to)
  function planes() {
    const P = [];
    const add = p => P.push(p);
    // ----- lane -----
    add({ id: 'sky', x: 0, y: 60, z: -5600, w: 10800, h: 2700, html: D.sky() });
    add({ id: 'road', ground: true, x: 0, y: G, z: -2380, w: 820, h: 2900, html: D.road(820, 2900) });
    [[-340, -560], [350, -760], [-360, -1020], [340, -1260], [-330, -1520], [350, -1760], [-340, -2010], [345, -2230],
     [-720, -900], [720, -1300], [-740, -1700]].forEach(([x, z], i) =>
      add({ id: 'hedge' + i, pop: true, stop: z > -1300 ? 'lane' : 'door', x, y: G, z, w: 300 + (i % 3) * 30, h: 120 + (i % 2) * 24, html: D.hedge(300 + (i % 3) * 30, 120 + (i % 2) * 24, i + 3) }));
    add({ id: 'terraceL', x: -1650, y: G + 40, z: -2400, w: 1800, h: 1320, html: D.terrace(4) });
    add({ id: 'terraceR', x: 1650, y: G + 40, z: -2400, w: 1800, h: 1320, html: D.terrace(7) });
    [[-235, -980], [235, -1560], [-235, -2140]].forEach(([x, z], i) => add({ id: 'lamp' + i, pop: true, stop: 'lane', x, y: G, z, w: 90, h: 360, html: D.lamp() }));
    add({ id: 'signpost', pop: true, stop: 'lane', x: -20, y: G, z: -700, w: 560, h: 760, html: `<div class="post">${D.signpost()}</div>
      ${arm('a1', E.dateLabel)}${arm('a2', E.timeLabel)}${arm('a3', E.location)}` });
    add({ id: 'envelope', x: -250, y: -430, z: -760, w: 120, h: 86, html: D.envelope() });
    // ----- the house -----
    add({ id: 'facade', x: 0, y: G + 40, z: -2400, w: 1200, h: 1320, html: `${D.facade()}
      <div class="door-leaf">${D.doorLeaf()}<div class="note"><b>${esc(C.dressCode.heading)}</b>${esc(C.dressCode.detail)}</div></div>
      ${hint(C.scenes.door.action, 'up', 'h-door')}` });
    add({ id: 'coat', pop: true, stop: 'tree', x: -150, y: G, z: -2560, w: 300, h: 600, html: D.coatStand() });
    // ----- sitting room -----
    add({ id: 'floor1', ground: true, x: 0, y: G, z: -3500, w: 4800, h: 1100, html: floor(4800, 1100, 4) });
    add({ id: 'wall1', near: 1700, x: 0, y: G + 2, z: -3500, w: 4800, h: 1600, html: D.roomWall(4800, 1600, 3, 380) });
    add({ id: 'fire', pop: true, stop: 'tree', x: 400, y: G, z: -3460, w: 450, h: 510, html: D.fireplace() });
    add({ id: 'tree', pop: true, stop: 'tree', x: -300, y: G + 4, z: -3150, w: 480, h: 705, html: D.tree() });
    add({ id: 'presents', pop: true, stop: 'tree', x: 90, y: G, z: -2980, w: 510, h: 270, html: D.presents() });
    add({ id: 'tag', pop: true, stop: 'tree', x: -10, y: G - 60, z: -2940, w: 340, h: 250, html: `<svg class="string" viewBox="0 0 340 250" aria-hidden="true"><path d="M330 8 C300 40 260 30 236 70" fill="none" stroke="#C0262D" stroke-width="2"/></svg>
      <button class="tag" type="button"><span class="face front"></span><span class="face back"></span></button>` });
    // ----- dining room -----
    add({ id: 'floor2', ground: true, x: 0, y: G, z: -4900, w: 4800, h: 1400, html: floor(4800, 1400, 8) });
    add({ id: 'wall2', near: 2400, x: 0, y: G + 2, z: -4900, w: 4800, h: 1600, html: D.roomWall(4800, 1600, 9, 0) });
    add({ id: 'garland', x: 0, y: -420, z: -4890, w: 1100, h: 134, html: D.garland(900) });
    [[-420], [420]].forEach(([x], i) => add({ id: 'sconce' + i, x, y: -120, z: -4890, w: 84, h: 192, html: D.sconce(), glow: [42, 40] }));
    [[-330, -4050], [330, -4050], [-330, -4420], [330, -4420], [0, -4760]].forEach(([x, z], i) =>
      add({ id: 'chair' + i, pop: true, stop: 'table', x, y: G, z, w: 280, h: 440, html: D.chair() }));
    add({ id: 'tabletop', ground: true, x: 0, y: TABLE, z: -4650, w: 500, h: 800, html: D.tableTop() });
    add({ id: 'cloth', x: 0, y: G, z: -3850, w: 520, h: 186, html: cloth() });
    add({ id: 'candelabra', pop: true, stop: 'table', x: 0, y: TABLE + 6, z: -4260, w: 390, h: 540, html: D.candelabra() });
    add({ id: 'placecard', near: 1100, x: 0, y: TABLE + 4, z: -3830, w: 420, h: 380, html: window.RSVP.cardHTML() });
    return P;
  }
  function floor(w, h, seed) {
    const R = D.rng(seed); let o = '';
    for (let x = 60; x < w; x += 120) o += `M${x} 0 L${x} ${h} `;
    for (let i = 0; i < 40; i++) { const x = 60 + Math.floor(R() * (w / 120)) * 120, y = R() * h; o += `M${x} ${Math.round(y)} l120 0 `; }
    return `<svg class="ink ground" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="t" d="${o}" opacity=".7"/></svg>`;
  }
  function cloth() {
    let d = 'M2 0 L2 150'; for (let i = 0; i < 8; i++) d += ` Q${32 + i * 65} 182 ${65 + i * 65} 150`;
    return `<svg class="ink" viewBox="0 0 522 186" aria-hidden="true"><path class="paper" d="${d} L520 0 Z"/><path class="f" data-w="pale" d="${d} L520 0 Z"/><path class="t" d="M70 10 C74 60 66 110 72 150 M200 10 C196 70 204 110 198 162 M330 10 C334 60 326 110 332 156 M460 10 C456 70 464 110 458 152"/></svg>`;
  }

  /* build into a .world element; returns plane elements by id */
  function build(worldEl, groundEl) {
    const els = {};
    planes().forEach(p => {
      const el = document.createElement('div');
      el.className = 'plane' + (p.ground ? ' ground' : '') + (p.pop ? ' pop' : '');
      el.dataset.id = p.id; if (p.stop) el.dataset.stop = p.stop;
      el.style.width = p.w + 'px'; el.style.height = p.h + 'px';
      el.innerHTML = `<div class="pi">${p.html}</div>`;
      if (p.ground) el.style.transform = `translate3d(${p.x - p.w / 2}px, ${p.y}px, ${p.z}px) rotateX(90deg)`;
      else el.style.transform = `translate3d(${p.x - p.w / 2}px, ${p.y - p.h}px, ${p.z}px)`;
      el._base = p;
      if (p.glow) { const g = document.createElement('i'); g.className = 'halo'; g.style.left = p.glow[0] + 'px'; g.style.top = p.glow[1] + 'px'; el.firstChild.prepend(g); }
      ((p.ground && groundEl) || worldEl).appendChild(el); els[p.id] = el;
    });
    // flame halos on the candelabra
    if (els.candelabra) [[60, 50], [200, 50], [130, 10]].forEach(([x, y]) => { const g = document.createElement('i'); g.className = 'halo'; g.style.left = x * 1.5 + 'px'; g.style.top = y * 1.5 + 'px'; els.candelabra.firstChild.prepend(g); });
    window.INK.process(worldEl); if (groundEl) window.INK.process(groundEl);
    return els;
  }

  /* camera: returns CSS transforms for cam (rotation) and world (translation) */
  const camCSS = (c, s) => `scale3d(${s},${s},${s}) rotateX(${c.rx || 0}deg) rotateY(${c.ry || 0}deg)`;
  const worldCSS = c => `translate3d(${-c.x}px, ${-c.y}px, ${-c.z}px)`;

  /* ----- cover + end cards (2D, they swing open/closed like a card) ----- */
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
      <p class="cv-when">${esc(E.dateLabel)} &middot; ${esc(E.location)}</p>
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

  /* hide flat cards that have slipped behind the camera */
  function cull(els, c) { for (const id in els) { const el = els[id], b = el._base; const dz0 = b.z - c.z; if (b.ground) { const v = dz0 > -20 ? 'hidden' : ''; if (el.style.visibility !== v) el.style.visibility = v; continue; } const dz = b.z - c.z; const v = dz > -20 || (b.near && dz < -b.near) ? 'hidden' : ''; if (el.style.visibility !== v) el.style.visibility = v; } }

  window.WORLD = { stops, build, cull, camCSS, worldCSS, coverCard, endCard, hint, G };
})();
