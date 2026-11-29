/* ============================================================
 * The walk: a camera that moves through one continuous world,
 * stopping at each chapter. Cover = a present that falls open;
 * end = a dinner-party card that closes over the table.
 * ============================================================ */
(function () {
  const C = window.INVITE, W = window.WORLD, GS = window.gsap;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reduce = !GS || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  if (reduce) root.classList.add('reduce');
  if (/[?&]og\b/.test(location.search)) root.classList.add('og');
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- build ---------- */
  const app = $('#app');
  const canvas = $('#gl'), overlayRoot = $('.overlays');
  let R = null;                         // the WebGL world, once painted
  const noGL = !window.RENDER.webglOK();
  if (noGL) root.classList.add('nogl');
  const ready = noGL ? Promise.resolve(null) : window.RENDER.create(canvas, overlayRoot).then(r => { R = r; onReady(); return r; }).catch(e => { console.error(e); root.classList.add('nogl'); return null; });
  const cards = $('.cards');
  cards.innerHTML = W.coverCard() + W.endCard();
  window.INK.process(cards);
  const cover = $('.cover-card'), endc = $('.end-card');
  endc.hidden = true;
  $('.sheet-slot').innerHTML = window.RSVP.sheetHTML();
  const sheet = $('.sheet');
  const stops = W.stops;
  const skyArt = $('.skyart'); skyArt.innerHTML = window.DRAW.sky(); window.INK.process(skyArt);

  /* ---------- camera ---------- */
  const cam = { ...stops[0] }, bob = { y: 0 };
  const ENV0 = W.pieces().find(p => p.id === 'envelope');
  const env = { x: ENV0.x, y: ENV0.y, z: ENV0.z, o: 1 }, door = { open: 0, shake: 0 }, glow = { o: 0 };
  let scale = 1, settledAt = 'cover', envT = 0;
  function resize() {
    scale = Math.min(innerWidth / 420, innerHeight / 780);
    app.style.setProperty('--s', scale);
    root.style.setProperty('--ns', Math.min(.8, (innerWidth - 36) / 440));
    if (R) R.resize(innerWidth, innerHeight);
  }
  addEventListener('resize', resize);
  // draw one frame: camera, props, envelope, door, live overlays
  function frame() {
    if (!R) return;
    R.setCamera({ x: cam.x, y: cam.y + bob.y, z: cam.z, rx: cam.rx, ry: cam.ry });
    for (const id in R.nodes) {
      const n = R.nodes[id], p = n.userData && n.userData.p; if (!p) continue;
      if (p.pop) n.rotation.x = -Math.PI / 2 * (1 - n.userData.pop);
      // anything standing up that we've walked past is put away (as the pop-up book turns its page)
      if (!p.ground && id !== 'envelope') n.visible = p.z - cam.z < -20;
    }
    const e = R.nodes.envelope; envT += .016;
    e.position.set(env.x, -(env.y + (reduce ? 0 : Math.sin(envT * 2) * 8)), env.z); e.rotation.z = reduce ? 0 : Math.sin(envT * 2) * .05;
    e.userData.mesh.material.opacity = env.o; e.visible = env.o > .01;
    R.nodes.door.rotation.y = door.open * 82 * Math.PI / 180; R.nodes.door.position.x = -200 + door.shake;
    R.halos.forEach(h => h.material.opacity = glow.o);
    R.placeOverlays(busy ? null : settledAt);
    R.draw();
  }
  if (GS) GS.ticker.add(frame); else (function loop() { frame(); requestAnimationFrame(loop); })();
  const render = () => {};

  /* ---------- pop-up props ---------- */
  const popped = new Set();
  function popStop(id, delay = 0) {
    if (popped.has(id)) return; popped.add(id);
    if (!R) return;
    const items = Object.values(R.nodes).filter(n => n.userData && n.userData.p && n.userData.p.pop && n.userData.p.stop === id).map(n => n.userData);
    if (reduce || !GS) { items.forEach(u => u.pop = 1); return; }
    GS.to(items, { pop: 1, duration: .9, ease: 'back.out(1.5)', stagger: .07, delay });
  }
  function buildFlatFallback() {
    W.pieces().filter(p => p.overlay).forEach(p => {
      const el = document.createElement('div'); el.className = 'ov'; el.dataset.id = p.id; el.dataset.at = p.at;
      el.style.width = p.w + 'px'; el.style.height = p.h + 'px'; el.innerHTML = p.overlay; overlayRoot.appendChild(el);
    });
    window.INK.process(overlayRoot); wireOverlays();
  }
  function flatUpdate() {
    if (!root.classList.contains('nogl')) return;
    const at = stops[idx].id;
    $$('.ov', overlayRoot).forEach(el => el.classList.toggle('on', el.dataset.at === at && !(el.dataset.id === 'hintDoor')));
    const f = $('.nogl-fact'), E = C.event;
    const html = at === 'lane' ? `<b>${esc(E.dateLabel)}</b>${esc(E.timeLabel)} &middot; ${esc(E.location)}` : at === 'door' ? `<b>${esc(C.dressCode.heading)}</b>${esc(C.dressCode.detail)}` : '';
    f.innerHTML = html; f.classList.toggle('on', !!html);
  }
  function onReady() {
    resize();
    Object.values(R.nodes).forEach(n => { if (n.userData && n.userData.p && n.userData.p.pop) n.userData.pop = (reduce || popped.has(n.userData.p.stop)) ? 1 : 0; });
    wireOverlays();
  }

  /* ---------- chrome ---------- */
  const tints = { cover: 0, lane: 0, door: .12, tree: .22, table: .38, end: .4 };
  const nav = $('.baubles');
  stops.forEach((s, i) => {
    if (i === 3) nav.insertAdjacentHTML('beforeend', '<span class="gap"></span>');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'bb';
    b.style.setProperty('--h', [20, 13, 8, 8, 13, 20][i] + 'px'); b.setAttribute('aria-label', 'Go to ' + s.label);
    b.innerHTML = '<b></b><i></i>'; b.addEventListener('click', () => go(i)); nav.appendChild(b); s.bb = b;
  });
  const btnNext = $('.ctl.next'), btnBack = $('.ctl.back'), btnDetails = $('.ctl.details');
  btnDetails.innerHTML = C.nav.details.replace(/^(Just the )/i, '<span class="long">$1</span>');
  btnDetails.setAttribute('aria-label', C.nav.details);

  let idx = 0, busy = false;
  const state = { opened: false, knocked: false, ended: false };
  function nextLabel() {
    const id = stops[idx].id;
    if (id === 'cover') return C.scenes.cover.action;
    if (id === 'door') return state.knocked ? 'Step inside' : 'Knock';
    return 'Walk on';
  }
  function updateUI() {
    stops.forEach((s, i) => { s.bb.classList.toggle('cur', i === idx); s.bb.setAttribute('aria-current', i === idx ? 'step' : 'false'); });
    btnBack.hidden = idx === 0;
    btnNext.hidden = stops[idx].id === 'end';
    btnNext.querySelector('.lbl').textContent = nextLabel();
    btnNext.classList.remove('pulse');
    const hd = $('.h-door', overlayRoot); if (hd) hd.classList.toggle('done', state.knocked);
    $$('.sky').forEach(sk => { const on = sk.dataset.light === stops[idx].tint; GS ? GS.to(sk, { opacity: on ? 1 : 0, duration: 1.4 }) : sk.style.opacity = on ? 1 : 0; });
    GS ? GS.to('.dusk', { opacity: tints[stops[idx].tint], duration: 1.6 }) : $('.dusk').style.opacity = tints[stops[idx].tint];
    canvas.setAttribute('aria-label', stops[idx].label);
    flatUpdate();
    const out = idx <= 2; GS ? GS.to(skyArt, { opacity: out ? 1 : 0, duration: 1 }) : skyArt.style.opacity = out ? 1 : 0;
  }

  /* ---------- walking ---------- */
  let bobTween = null;
  function walkTo(n, done) {
    const from = idx;
    const path = []; const step = n > from ? 1 : -1;
    for (let k = from + step; step > 0 ? k <= n : k >= n; k += step) path.push(k);
    if (reduce || !GS) {
      fadeCut(() => { Object.assign(cam, pick(stops[n])); path.forEach(k => popStop(stops[k].id)); syncEnvelope(n, true); }, done);
      return;
    }
    const tl = GS.timeline({ onComplete: () => { stopBob(); done && done(); } });
    startBob();
    let t = 0;
    path.forEach((k, j) => {
      const a = j ? stops[path[j - 1]] : cam, b = stops[k];
      const dist = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      const single = path.length === 1;
      const dur = Math.min(3.2, Math.max(1.3, dist / (single ? 700 : 1100)));
      const ease = single ? 'power2.inOut' : (j === 0 ? 'power1.in' : j === path.length - 1 ? 'power2.out' : 'none');
      // each leg starts exactly when the previous one ends
      if (step > 0) tl.add(() => popStop(b.id, Math.max(0, dur * .35)), t);
      tl.to(cam, { ...pick(b), duration: dur, ease }, t);
      t += dur;
    });
    if (step > 0) tl.add(() => syncEnvelope(n), 0); else syncEnvelope(n, true);
  }
  const pick = s => ({ x: s.x, y: s.y, z: s.z, rx: s.rx, ry: s.ry });
  function startBob() { if (reduce || !GS) return; bobTween = GS.to(bob, { y: -6, duration: .42, yoyo: true, repeat: -1, ease: 'sine.inOut' }); }
  function stopBob() { if (bobTween) { bobTween.kill(); bobTween = null; } GS && GS.to(bob, { y: 0, duration: .3 }); }

  // the little envelope flies ahead of you, then slips into the letterbox
  function syncEnvelope(n, instant) {
    const target = n <= 1 ? { x: ENV0.x, y: ENV0.y, z: ENV0.z, o: 1 } : { x: 0, y: 60, z: -2398, o: 0 };
    if (instant || reduce || !GS) { Object.assign(env, target); return; }
    GS.to(env, { ...target, duration: n === 2 ? 2.6 : 1.2, ease: 'power1.inOut' });
  }

  function fadeCut(mid, done) {
    const veil = $('.fadeveil');
    if (!GS) { mid(); done && done(); return; }
    GS.timeline().to(veil, { opacity: 1, duration: .35 }).add(mid).to(veil, { opacity: 0, duration: .45, onComplete: done });
  }

  /* ---------- go to a stop ---------- */
  function go(n) {
    if (busy || n === idx || n < 0 || n >= stops.length) return;
    if (!sheet.hidden) return;
    busy = true;
    if (!R && !noGL && !root.classList.contains('nogl')) { ready.then(() => { busy = false; go(n); }); return; }
    const target = n;
    const proceed = () => {
      const from = idx;
      if (from === 0 && !state.opened) return openPresent(() => { idx = 1; settledAt = 'lane'; updateUI(); walkOn(); });
      walkOn();
    };
    const walkOn = () => {
      if (target === idx) { busy = false; return; }
      // crossing the doorway needs the door open
      if (idx <= 2 && target > 2 && !state.knocked) return knock(walkOn, true);
      // leaving the end card
      if (stops[idx].id === 'end') return closeEnd(() => { idx = 4; updateUI(); walkOn(); });
      if (target === 0) return backToCover();
      const finish = () => { idx = target; settledAt = stops[target].id; updateUI(); arrive(); if (stops[target].id === 'end') showEnd(); else busy = false; };
      walkTo(target, finish);
      idx = target; updateUI();
    };
    proceed();
  }
  const next = () => {
    if (skipIntro()) return;
    if (busy) return;
    const id = stops[idx].id;
    if (id === 'door' && !state.knocked) return knock();
    go(idx + 1);
  };
  const back = () => go(idx - 1);

  function arrive() {
    const id = stops[idx].id;
    if (id === 'tree' && GS && !reduce) { const t = $('.tag', overlayRoot); if (t) GS.fromTo(t, { scale: .4, rotation: -18, y: -60, opacity: 0 }, { scale: 1, rotation: -3, y: 0, opacity: 1, duration: .8, ease: 'back.out(1.8)', delay: .15 }); }
    if (id === 'table') lightCandles();
  }

  /* ---------- the present: it opens, gold light spills out, we go into the glow and come out in the lane ---------- */
  const wash = $('.goldwash');
  let introTL = null;
  window.__intro = () => introTL;
  const skipIntro = () => { if (introTL && introTL.isActive()) { introTL.progress(1); return true; } return false; };

  function openPresent(done) {
    state.opened = true;
    const gift = $('.gift', cover), lid = $('.lidg', cover), flaps = $$('.flap', cover), glowEl = $('.goldglow', cover), rays = $('.goldglow svg', cover);
    $('.h-cover', cover).classList.add('done');
    popStop('lane', 0);
    const finish = () => { introTL = null; cover.hidden = true; Object.assign(cam, pick(stops[1])); if (GS) GS.set(wash, { opacity: 0 }); done(); };
    if (reduce || !GS) { if (GS) GS.to(cover, { opacity: 0, duration: .5, onComplete: finish }); else finish(); return; }
    introTL = GS.timeline({ onComplete: finish })
      // the bow unties and the lid lifts: light starts to leak out
      .to($$('.bowb .loopL, .bowb .loopR', cover), { scale: 0, rotation: i => i ? 40 : -40, duration: .45, ease: 'back.in(1.6)' })
      .to($('.bowb .tails', cover), { y: 30, opacity: 0, duration: .4 }, .15)
      .to(glowEl, { opacity: .9, scale: .6, duration: .6, ease: 'power1.out' }, .35)
      .to(lid, { y: '-=170', rotationZ: -18, rotationX: -25, opacity: 0, duration: .8, ease: 'power2.in' }, .4)
      // the sides fall open and gold light spills out
      .to(flaps, { rotationX: -90, duration: .9, ease: 'bounce.out', stagger: .06 }, .8)
      .to(glowEl, { opacity: 1, scale: 1.25, duration: 1, ease: 'power2.out' }, .85)
      .to(rays, { rotation: 25, duration: 3, ease: 'none', transformOrigin: '50% 50%' }, .85)
      .to($$('.kicker, .cv-title, .cv-script, .cv-from, .gift-stage .shadow', cover), { opacity: 0, y: -10, duration: .6 }, 1.1)
      .to(flaps, { opacity: 0, duration: .9 }, 1.5)
      // the camera moves into the glow...
      .to(gift, { scale: 3.2, y: '-=10', duration: 1.6, ease: 'power2.in' }, 1.5)
      .to(glowEl, { scale: 6, duration: 1.6, ease: 'power2.in' }, 1.5)
      // ...the screen washes to gold...
      .to(wash, { opacity: 1, duration: .8, ease: 'power1.in' }, 2.3)
      .set(cover, { opacity: 0 }, 3.1)
      .add(() => { Object.assign(cam, pick(stops[1])); }, 3.1)
      // ...and the lane fades in
      .to(wash, { opacity: 0, duration: 1.4, ease: 'power1.out' }, 3.3);
  }
  function resetPresent() {
    cover.hidden = false; state.opened = false;
    if (!GS) { cover.style.opacity = 1; return; }
    GS.set(cover, { opacity: 1 });
    GS.set($$('.bowb .loopL, .bowb .loopR, .bowb .tails, .lidg, .flap, .gift, .goldglow, .goldglow svg, .kicker, .cv-title, .cv-script, .cv-from, .gift-stage .shadow', cover), { clearProps: 'all' });
    GS.set(wash, { opacity: 0 });
    $('.h-cover', cover).classList.remove('done');
  }
  function backToCover() {
    fadeCut(() => { resetStory(); }, () => { busy = false; });
  }
  // put the whole story back as it was: present wrapped, door shut, tag on the gifts, candles out, place card blank
  function resetStory() {
    endc.hidden = true; resetPresent();
    state.knocked = false; door.open = 0; door.shake = 0;
    const hd = $('.h-door', overlayRoot); if (hd) hd.classList.remove('done');
    tag.face = 0; const f = $('.tag .front', overlayRoot); if (f) f.innerHTML = faces.gifts;
    lit = false; glow.o = 0; state.replied = false;
    const pc = $('.placecard', overlayRoot); if (pc) window.RSVP.reset(pc);
    idx = 0; settledAt = 'cover'; Object.assign(cam, pick(stops[0])); syncEnvelope(1, true); updateUI();
  }

  /* ---------- the door ---------- */
  function knock(then, auto) {
    if (state.knocked) { then && then(); return; }
    busy = true;
    const hd = $('.h-door', overlayRoot); if (hd) hd.classList.add('done');
    const opened = () => { state.knocked = true; updateUI(); if (then) then(); else { busy = false; setTimeout(() => { if (stops[idx].id === 'door' && !busy) go(idx + 1); }, 250); } };
    if (reduce || !GS) { door.open = 1; opened(); return; }
    const shake = [{ shake: -5, duration: .05 }, { shake: 5, duration: .05 }, { shake: 0, duration: .06 }];
    GS.timeline({ onComplete: opened })
      .to(door, { keyframes: shake, ease: 'none' })
      .to(door, { keyframes: shake, ease: 'none' }, auto ? .2 : .35)
      .to(door, { open: 1, duration: auto ? .9 : 1.3, ease: 'power2.inOut' }, auto ? .4 : .75);
  }

  /* ---------- the tag, the place card (live HTML over the world) ---------- */
  const faces = {
    cover: `<span class="t-s">${esc(C.scenes.tree.tagFront)}</span><span class="t-hint">${esc(C.scenes.tree.tagHint)}</span>`,
    gifts: `<span class="t-h">${esc(C.gifts.heading)}</span><span class="t-b">${esc(C.gifts.detail)} ${esc(C.gifts.game)}</span><span class="t-hint">tap for the rules</span>`,
    rules: `<span class="t-h">${esc(C.gifts.rulesHeading || 'How to play')}</span><span class="t-b">${esc(C.gifts.rules)}</span><span class="t-hint">tap to turn back</span>`
  };
  const tag = { face: 0 };
  let wired = false;
  function wireOverlays() {
    if (wired) return; wired = true;
    // the gift tag turns over: squeeze flat, swap the words, open back out
    const tagEl = $('.tag', overlayRoot), f = $('.front', tagEl);
    f.innerHTML = faces.gifts;
    let turning = false;
    tagEl.addEventListener('click', () => {
      if (turning) return;
      tag.face++;
      const content = tag.face % 2 ? faces.rules : faces.gifts;
      if (reduce || !GS) { f.innerHTML = content; return; }
      turning = true;
      GS.timeline({ onComplete: () => { turning = false; } })
        .to(tagEl, { scaleX: 0, duration: .22, ease: 'power2.in' })
        .add(() => { f.innerHTML = content; })
        .to(tagEl, { scaleX: 1, duration: .32, ease: 'back.out(1.6)' });
    });
    // RSVP on the place card
    const pc = $('.placecard', overlayRoot);
    window.RSVP.wire(pc, sheet, {
      sheet(open) { app.classList.toggle('sheet-open', open); },
      writeName(veil, seal, cb) {
        if (!GS || reduce) { seal.style.opacity = 1; cb(); return; }
        GS.timeline({ onComplete: cb })
          .fromTo(veil, { scaleX: 1 }, { scaleX: 0, duration: 1.3, ease: 'power1.inOut' })
          .fromTo(seal, { scale: 2, rotation: -25, opacity: 0 }, { scale: 1, rotation: -8, opacity: 1, duration: .4, ease: 'back.out(2)' }, '+=.15');
      },
      done() {
        fillEnd(); btnNext.classList.add('pulse'); state.replied = true;
        if (stops[idx].id === 'table') {
          const face = { x: 0, y: -110, z: -3570, rx: -4, ry: 0 };
          if (reduce || !GS) Object.assign(cam, face); else GS.to(cam, { ...face, duration: 1.6, ease: 'power2.inOut', delay: .6 });
        }
      }
    });
    pc.addEventListener('click', e => { if (state.replied && !busy && !e.target.closest('button')) next(); });
    const r = window.RSVP.store.get();
    if (r && r.attending) { $('.nm', pc).textContent = r.name; $('.seal', pc).style.opacity = 1; }
    // tap the door to knock
    const hd = $('.ov[data-id=hintDoor]', overlayRoot); if (hd) { hd.style.pointerEvents = 'auto'; hd.addEventListener('click', () => { if (stops[idx].id === 'door') knock(); }); }
  }
  function setupTag() {}

  /* ---------- candles ---------- */
  let lit = false;
  function lightCandles() {
    if (lit) return; lit = true;
    if (reduce || !GS) { glow.o = 1; return; }
    GS.to(glow, { o: 1, duration: 1.6, delay: .3 });
  }

  /* ---------- the end card ---------- */
  function fillEnd() {
    const r = window.RSVP.store.get(), E = C.scenes.end;
    $('.ec-line', endc).textContent = !r ? E.noneLine.charAt(0).toUpperCase() + E.noneLine.slice(1) : (r.attending ? E.yesLine : E.noLine).replace('{name}', r.name);
  }
  function showEnd() {
    fillEnd(); endc.hidden = false;
    if (reduce || !GS) { GS && GS.fromTo(endc, { opacity: 0 }, { opacity: 1, duration: .5 }); busy = false; return; }
    GS.fromTo(endc, { rotationY: -100, opacity: 0 }, { rotationY: 0, opacity: 1, duration: 1.2, ease: 'power3.out', onComplete: () => { busy = false; } });
  }
  function closeEnd(done) {
    if (reduce || !GS) { endc.hidden = true; done(); return; }
    GS.to(endc, { rotationY: -100, opacity: 0, duration: .8, ease: 'power2.in', onComplete: () => { endc.hidden = true; done(); } });
  }
  $('.again', endc).addEventListener('click', () => {
    if (busy) return; busy = true;
    fadeCut(() => { resetStory(); }, () => { busy = false; });
  });

  /* ---------- just the details ---------- */
  const dlg = $('#summary');
  function openSummary() {
    const E = C.event, R = C.rsvp;
    $('.sumbody', dlg).innerHTML = `
      <p class="k">Please join us for</p>
      <h2 id="sumTitle">${esc(C.titleLine1)} ${esc(C.titleLine2)}</h2>
      <p class="from">Christmas Day with ${esc(C.from)}</p>
      <dl>
        <dt>When</dt><dd>${esc(E.dateLabel)}, ${esc(E.timeLabel.toLowerCase())}</dd>
        <dt>Where</dt><dd>${esc(E.location)}</dd>
        <dt>Dress code</dt><dd>${esc(C.dressCode.heading.replace(/^Dress code:\s*/i, ''))} ${esc(C.dressCode.detail)}</dd>
        <dt>Gifts</dt><dd>${esc(C.gifts.heading.replace(/^Gifts:\s*/i, ''))}. ${esc(C.gifts.detail)} ${esc(C.gifts.game)}</dd>
        <dt>RSVP</dt><dd>At the table${R.deadline ? '. ' + esc(R.deadline) : ''}</dd>
      </dl>
      <div class="actions">
        <button class="soft take" type="button" style="border-color:var(--red);color:var(--red)">Reply at the table</button>
        <a class="soft" href="${window.RSVP.ics()}" download="christmas-day.ics">${esc(C.scenes.end.calendar)}</a>
      </div>`;
    $('.take', dlg).addEventListener('click', () => { closeSummary(); setTimeout(() => go(4), 200); });
    dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
  }
  function closeSummary() { dlg.close ? dlg.close() : dlg.removeAttribute('open'); }
  $('.sumclose', dlg).addEventListener('click', closeSummary);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeSummary(); });
  btnDetails.addEventListener('click', openSummary);

  /* ---------- input: deliberate gestures only ---------- */
  btnNext.addEventListener('click', next);
  btnBack.addEventListener('click', back);
  $('.gift-stage', cover).addEventListener('click', () => { if (skipIntro()) return; if (idx === 0) go(1); });
  cover.addEventListener('click', e => { if (!e.target.closest('.gift-stage')) skipIntro(); });
  // tapping the scene itself: knock at the door, or walk on from the lane / an opened door / the tree
  canvas.addEventListener('click', () => {
    if (busy || dlg.open || !sheet.hidden) return;
    const id = stops[idx].id;
    if (id === 'door' && !state.knocked) knock();
    else if (id === 'lane' || id === 'door' || id === 'tree' || (id === 'table' && state.replied)) next();
  });

  let wAcc = 0, wQuiet = null, wFired = false;
  addEventListener('wheel', e => {
    if (dlg.open || !sheet.hidden) return;
    e.preventDefault();
    clearTimeout(wQuiet); wQuiet = setTimeout(() => { wAcc = 0; wFired = false; }, 350);
    if (wFired) return;
    wAcc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(wAcc) > 90 && !busy) { wFired = true; wAcc > 0 ? next() : back(); }
  }, { passive: false });
  let tx = 0, ty = 0, tt = 0, tOk = false;
  addEventListener('touchstart', e => { const t = e.touches[0]; tOk = e.touches.length === 1 && !e.target.closest('button,a,input,.placecard,.tag,dialog,.sheet'); tx = t.clientX; ty = t.clientY; tt = Date.now(); }, { passive: true });
  addEventListener('touchend', e => {
    if (!tOk || dlg.open || !sheet.hidden) return;
    const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
    if (Date.now() - tt < 700 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) dx < 0 ? next() : back();
  }, { passive: true });
  addEventListener('keydown', e => {
    if (dlg.open || !sheet.hidden || (e.target.closest && e.target.closest('input'))) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); back(); }
  });

  /* ---------- start ---------- */
  if (noGL) buildFlatFallback();
  ready.then(r => { if (!r && !noGL) { buildFlatFallback(); flatUpdate(); } });
  resize(); updateUI();
  if (location.hash === '#details') openSummary();
  window.__story = { go, next, get idx() { return idx; }, get busy() { return busy; }, cam, state };
})();
