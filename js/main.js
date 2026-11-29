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
  const els = W.build($('.world.main'), $('.world.under'));
  const cams = $$('.cam'), worlds = $$('.world'), stages = $$('.stage');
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
  let scale = 1;
  function resize() {
    scale = Math.min(innerWidth / 420, innerHeight / 780);
    stages.forEach(s => s.style.perspective = (800 * scale) + 'px');
    app.style.setProperty('--s', scale);
    render();
  }
  function render() {
    const c = { x: cam.x, y: cam.y + bob.y, z: cam.z, rx: cam.rx, ry: cam.ry };
    const ct = W.camCSS(c, scale), wt = W.worldCSS(c);
    cams.forEach(e => e.style.transform = ct);
    worlds.forEach(e => e.style.transform = wt);
    W.cull(els, c);
  }
  addEventListener('resize', resize);

  /* place a plane at a world position (for the envelope guide) */
  function placePlane(el, x, y, z) { const b = el._base; el.style.transform = `translate3d(${x - b.w / 2}px, ${y - b.h}px, ${z}px)`; }
  const env = { x: els.envelope._base.x, y: els.envelope._base.y, z: els.envelope._base.z, o: 1 };
  const envRender = () => { placePlane(els.envelope, env.x, env.y, env.z); els.envelope.style.opacity = env.o; };

  /* ---------- pop-up props ---------- */
  const popped = new Set();
  function popStop(id, delay = 0) {
    if (popped.has(id)) return; popped.add(id);
    const items = $$(`.plane.pop[data-stop="${id}"] > .pi`);
    if (reduce || !GS) { items.forEach(p => p.style.transform = ''); return; }
    GS.to(items, { rotationX: 0, duration: .9, ease: 'back.out(1.5)', stagger: .07, delay });
  }
  if (GS && !reduce) GS.set($$('.plane.pop > .pi'), { rotationX: 90 });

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
    $('.h-door', els.facade).classList.toggle('done', !(stops[idx].id === 'door' && !state.knocked));
    $$('.sky').forEach(sk => { const on = sk.dataset.light === stops[idx].tint; GS ? GS.to(sk, { opacity: on ? 1 : 0, duration: 1.4 }) : sk.style.opacity = on ? 1 : 0; });
    GS ? GS.to('.dusk', { opacity: tints[stops[idx].tint], duration: 1.6 }) : $('.dusk').style.opacity = tints[stops[idx].tint];
    $('#main').setAttribute('aria-label', stops[idx].label);
    const out = idx <= 2; GS ? GS.to(skyArt, { opacity: out ? 1 : 0, duration: 1 }) : skyArt.style.opacity = out ? 1 : 0;
  }

  /* ---------- walking ---------- */
  let bobTween = null;
  function walkTo(n, done) {
    const from = idx;
    const path = []; const step = n > from ? 1 : -1;
    for (let k = from + step; step > 0 ? k <= n : k >= n; k += step) path.push(k);
    if (reduce || !GS) {
      fadeCut(() => { Object.assign(cam, pick(stops[n])); path.forEach(k => popStop(stops[k].id)); syncEnvelope(n, true); render(); }, done);
      return;
    }
    const tl = GS.timeline({ onUpdate: render, onComplete: () => { stopBob(); render(); done && done(); } });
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
  function stopBob() { if (bobTween) { bobTween.kill(); bobTween = null; } GS && GS.to(bob, { y: 0, duration: .3, onUpdate: render }); }

  // the little envelope flies ahead of you, then slips into the letterbox
  function syncEnvelope(n, instant) {
    const b = els.envelope._base;
    const target = n <= 1 ? { x: b.x, y: b.y, z: b.z, o: 1 } : { x: 0, y: 60, z: -2398, o: 0 };
    if (envBob) n <= 1 ? envBob.play() : envBob.pause();
    if (instant || reduce || !GS) { Object.assign(env, target); envRender(); return; }
    GS.to(env, { ...target, duration: n === 2 ? 2.6 : 1.2, ease: 'power1.inOut', onUpdate: envRender });
  }
  const envBob = GS && !reduce ? GS.to(els.envelope.querySelector('.pi'), { y: -10, rotation: 4, duration: 1.6, yoyo: true, repeat: -1, ease: 'sine.inOut' }) : null;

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
    const target = n;
    const proceed = () => {
      const from = idx;
      if (from === 0 && !state.opened) return openPresent(() => { idx = 1; updateUI(); walkOn(); });
      walkOn();
    };
    const walkOn = () => {
      if (target === idx) { busy = false; return; }
      // crossing the doorway needs the door open
      if (idx <= 2 && target > 2 && !state.knocked) return knock(walkOn, true);
      // leaving the end card
      if (stops[idx].id === 'end') return closeEnd(() => { idx = 4; updateUI(); walkOn(); });
      if (target === 0) return backToCover();
      const finish = () => { idx = target; updateUI(); arrive(); if (stops[target].id === 'end') showEnd(); else busy = false; };
      walkTo(target, finish);
      idx = target; updateUI();
    };
    proceed();
  }
  const next = () => {
    if (busy) return;
    const id = stops[idx].id;
    if (id === 'door' && !state.knocked) return knock();
    go(idx + 1);
  };
  const back = () => go(idx - 1);

  function arrive() {
    const id = stops[idx].id;
    if (id === 'lane' && GS && !reduce) GS.fromTo($$('.arm', els.signpost), { rotationY: 70, opacity: 0 }, { rotationY: 0, opacity: 1, duration: .7, stagger: .18, ease: 'back.out(1.6)', overwrite: true });
    if (id === 'tree') { setupTag(); }
    if (id === 'table') lightCandles();
  }

  /* ---------- the present ---------- */
  function openPresent(done) {
    state.opened = true;
    const gift = $('.gift', cover), lid = $('.lidg', cover), flaps = $$('.flap', cover);
    $('.h-cover', cover).classList.add('done');
    popStop('lane', 0);
    if (reduce || !GS) { GS ? GS.to(cover, { opacity: 0, duration: .5, onComplete: () => { cover.hidden = true; done(); } }) : (cover.hidden = true, done()); return; }
    GS.timeline({ onComplete: () => { cover.hidden = true; done(); } })
      .to($$('.bowb .loopL, .bowb .loopR', cover), { scale: 0, rotation: (i) => i ? 40 : -40, duration: .45, ease: 'back.in(1.6)' })
      .to($('.bowb .tails', cover), { y: 30, opacity: 0, duration: .4 }, .15)
      .to(lid, { y: '-=160', rotationZ: -18, rotationX: -25, opacity: 0, duration: .8, ease: 'power2.in' }, .35)
      .to(flaps, { rotationX: -90, duration: .9, ease: 'bounce.out', stagger: .06 }, .75)
      .to($$('.kicker, .cv-title, .cv-script, .cv-from, .cv-when', cover), { opacity: 0, y: -10, duration: .5 }, 1.1)
      .to(cover, { opacity: 0, duration: .8 }, 1.5)
      .to(cam, { ...pick(stops[1]), duration: 2.4, ease: 'power2.inOut', onUpdate: render }, 1.2)
      .set(cam, { ...pick(stops[1]) }, '>');
  }
  function resetPresent() {
    cover.hidden = false; state.opened = false;
    if (!GS) { cover.style.opacity = 1; return; }
    GS.set(cover, { opacity: 1 });
    GS.set($$('.bowb .loopL, .bowb .loopR, .bowb .tails, .lidg, .flap, .kicker, .cv-title, .cv-script, .cv-from, .cv-when', cover), { clearProps: 'all' });
    $('.h-cover', cover).classList.remove('done');
  }
  function backToCover() {
    fadeCut(() => {
      resetPresent(); idx = 0; Object.assign(cam, pick(stops[0])); syncEnvelope(1, true); render(); updateUI();
    }, () => { busy = false; });
  }

  /* ---------- the door ---------- */
  function knock(then, auto) {
    if (state.knocked) { then && then(); return; }
    busy = true;
    const leaf = $('.door-leaf', els.facade);
    $('.h-door', els.facade).classList.add('done');
    const opened = () => { state.knocked = true; updateUI(); if (then) then(); else { busy = false; btnNext.classList.add('pulse'); } };
    if (reduce || !GS) { if (GS) GS.set(leaf, { rotationY: 82 }); else leaf.style.transform = 'rotateY(82deg)'; opened(); return; }
    const shake = [{ x: -4, duration: .05 }, { x: 4, duration: .05 }, { x: 0, duration: .06 }];
    GS.timeline({ onComplete: opened })
      .to(leaf, { keyframes: shake, ease: 'none' })
      .to(leaf, { keyframes: shake, ease: 'none' }, auto ? .2 : .35)
      .to(leaf, { rotationY: 82, duration: auto ? .9 : 1.3, ease: 'power2.inOut' }, auto ? .4 : .75);
  }

  /* ---------- the tag ---------- */
  const tagEl = $('.tag', els.tag);
  const faces = {
    cover: `<span class="t-s">${esc(C.scenes.tree.tagFront)}</span><span class="t-hint">${esc(C.scenes.tree.tagHint)}</span>`,
    gifts: `<span class="t-h">${esc(C.gifts.heading)}</span><span class="t-b">${esc(C.gifts.detail)} ${esc(C.gifts.game)}</span><span class="t-hint">tap for the rules</span>`,
    rules: `<span class="t-h">Wicked Santa</span><span class="t-b">${esc(C.gifts.rules)}</span><span class="t-hint">tap to turn back</span>`
  };
  const tag = { face: 0, rot: 0, set: false };
  function setupTag() {
    if (tag.set) return; tag.set = true;
    $('.front', tagEl).innerHTML = faces.cover; $('.back', tagEl).innerHTML = faces.gifts;
    $('.back', tagEl).setAttribute('aria-hidden', 'true');
  }
  setupTag(); tag.set = false;
  // the tag turns over: squeeze flat, swap the words, open back out (2D only, so no browser can lose it)
  let turning = false;
  tagEl.addEventListener('click', () => {
    if (turning) return;
    tag.face++;
    const content = tag.face % 2 ? faces.gifts : faces.rules, f = $('.front', tagEl);
    if (reduce || !GS) { f.innerHTML = content; return; }
    turning = true;
    GS.timeline({ onComplete: () => { turning = false; } })
      .to(tagEl, { scaleX: 0, duration: .22, ease: 'power2.in' })
      .add(() => { f.innerHTML = content; })
      .to(tagEl, { scaleX: 1, duration: .32, ease: 'back.out(1.6)' });
  });

  /* ---------- candles ---------- */
  let lit = false;
  function lightCandles() {
    if (lit) return; lit = true;
    const flames = $$('.flame', els.candelabra).concat($$('.flame', els.sconce0), $$('.flame', els.sconce1));
    const halos = $$('.halo', els.candelabra).concat($$('.halo', els.sconce0), $$('.halo', els.sconce1));
    if (reduce || !GS) return;
    GS.fromTo(flames, { scale: 0 }, { scale: 1, duration: .45, stagger: .3, ease: 'back.out(3)' });
    GS.fromTo(halos, { opacity: 0 }, { opacity: 1, duration: .8, stagger: .3 });
  }
  if (GS && !reduce) { GS.set($$('.flame', els.candelabra), { scale: 0 }); GS.set($$('.halo', els.candelabra), { opacity: 0 }); }

  /* ---------- RSVP ---------- */
  window.RSVP.wire($('.placecard', els.placecard), sheet, {
    sheet(open) { app.classList.toggle('sheet-open', open); },
    writeName(veil, seal, cb) {
      if (!GS || reduce) { seal.style.opacity = 1; cb(); return; }
      GS.timeline({ onComplete: cb })
        .fromTo(veil, { scaleX: 1 }, { scaleX: 0, duration: 1.3, ease: 'power1.inOut' })
        .fromTo(seal, { scale: 2, rotation: -25, opacity: 0 }, { scale: 1, rotation: -8, opacity: 1, duration: .4, ease: 'back.out(2)' }, '+=.15');
    },
    done() { fillEnd(); btnNext.classList.add('pulse'); }
  });
  (function restore() {
    const r = window.RSVP.store.get(); if (!r || !r.attending) return;
    const pc = $('.placecard', els.placecard); $('.nm', pc).textContent = r.name; $('.seal', pc).style.opacity = 1;
  })();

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
    fadeCut(() => {
      endc.hidden = true; resetPresent(); idx = 0; Object.assign(cam, pick(stops[0])); syncEnvelope(1, true); render(); updateUI();
    }, () => { busy = false; });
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
  $('.gift-stage', cover).addEventListener('click', () => { if (idx === 0) go(1); });
  $('.door-leaf', els.facade).addEventListener('click', () => { if (stops[idx].id === 'door') knock(); });
  $('.door-leaf', els.facade).style.pointerEvents = 'auto';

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
  resize(); envRender(); updateUI();
  if (location.hash === '#details') openSummary();
  window.__story = { go, next, get idx() { return idx; }, get busy() { return busy; }, cam, state };
})();
