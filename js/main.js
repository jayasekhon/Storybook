/* ============================================================
 * Scene engine: one centred page per scene, a few depth layers in
 * each drawing, ink that draws itself in, and calm, deliberate input.
 * ============================================================ */
(function () {
  const C = window.INVITE, esc = window.ART.esc, G = window.gsap;
  const reduce = !G || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) document.documentElement.classList.add('reduce');
  if (/[?&]og\b/.test(location.search)) document.documentElement.classList.add('og');
  const P = 800; // matches .stagebox perspective

  /* ---------- build ---------- */
  const rig = document.getElementById('rig');
  const scenes = window.ART.build().map((d, i) => {
    const sec = document.createElement('section');
    sec.className = 'scene'; sec.dataset.id = d.id; sec.id = 's-' + d.id;
    sec.setAttribute('aria-label', d.label); sec.setAttribute('aria-hidden', 'true'); sec.inert = true;
    sec.innerHTML = `<div class="page">${d.head}<div class="art"><div class="stagebox"><div class="diorama"></div></div></div><div class="below">${d.below}</div></div>`;
    const dio = sec.querySelector('.diorama');
    const layers = d.layers.map(L => {
      const el = document.createElement('div'); el.className = 'layer'; el.innerHTML = L.html; el.dataset.z = L.z;
      dio.appendChild(el);
      const sc = (P - L.z) / P;
      if (G) G.set(el, { z: L.z, scale: sc, force3D: true }); else el.style.transform = `translateZ(${L.z}px) scale(${sc})`;
      return el;
    });
    rig.appendChild(sec);
    return { ...d, i, el: sec, page: sec.querySelector('.page'), dio, layers, state: {} };
  });

  /* ---------- ink draw-in ---------- */
  const DRAW = 'path,line,circle,ellipse,rect,polyline,polygon';
  scenes.forEach(s => { s.strokes = [...s.el.querySelectorAll('svg.ink')].flatMap(v => [...v.querySelectorAll(DRAW)]); });
  function measure(s) {
    s.strokes.forEach(e => {
      if (e._len) return;
      try { const m = e.getCTM(); const k = m ? Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) : 1; e._len = Math.ceil(e.getTotalLength() * Math.max(k, .3)) + 6; } catch (err) { e._len = 0; }
    });
  }
  function hideInk(s) {
    if (reduce) return; measure(s);
    s.strokes.forEach(e => { if (e._len) { e.style.strokeDasharray = `${e._len} ${e._len}`; e.style.strokeDashoffset = e._len; } });
  }
  function drawInk(s, delay) {
    if (reduce) return;
    const items = s.strokes.filter(e => e._len);
    return G.to(items, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut', delay, stagger: { amount: .5, from: 'start' },
      onComplete: () => items.forEach(e => { e.style.strokeDasharray = ''; e.style.strokeDashoffset = ''; }) });
  }

  /* ---------- chrome: skies, baubles, controls ---------- */
  const skies = {}; document.querySelectorAll('.sky').forEach(s => skies[s.dataset.light] = s);
  const tints = { cover: '#F2EDE3', lane: '#F3EBDA', door: '#F2E7DC', tree: '#F0E3D3', table: '#ECDFCB', end: '#ECDFCB' };
  const nav = document.querySelector('.baubles');
  scenes.forEach((s, i) => {
    if (i === 3) { const g = document.createElement('span'); g.className = 'gap'; nav.appendChild(g); }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'bb';
    b.style.setProperty('--h', [20, 13, 8, 8, 13, 20][i] + 'px');
    b.setAttribute('aria-label', `Go to ${s.label}`); b.innerHTML = '<b></b><i></i>';
    b.addEventListener('click', () => go(i)); nav.appendChild(b); s.bauble = b;
  });
  const btnNext = document.querySelector('.ctl.next'), btnBack = document.querySelector('.ctl.back'), btnDetails = document.querySelector('.ctl.details');
  btnBack.innerHTML = '<span aria-hidden="true">←</span>'; btnBack.setAttribute('aria-label', C.nav.back);
  btnDetails.innerHTML = C.nav.details.replace(/^(Just the )/i, '<span class="long">$1</span>');
  btnDetails.setAttribute('aria-label', C.nav.details);

  let idx = -1, busy = false;
  function updateUI() {
    const s = scenes[idx];
    scenes.forEach((x, i) => { x.bauble.classList.toggle('cur', i === idx); x.bauble.setAttribute('aria-current', i === idx ? 'step' : 'false'); });
    btnBack.hidden = idx === 0;
    btnNext.querySelector('.lbl').textContent = s.next;
    btnNext.classList.remove('pulse');
    document.documentElement.style.setProperty('--paper-now', tints[s.tint]);
  }

  /* ---------- the walk ---------- */
  const timers = [];
  const keep = t => (timers.push(t), t);
  function go(n, opts = {}) {
    if (busy || n === idx || n < 0 || n >= scenes.length) return;
    const from = scenes[idx], to = scenes[n], dir = idx < 0 || n > idx ? 1 : -1;
    busy = true;
    timers.splice(0).forEach(t => t && t.kill && t.kill());
    to.el.classList.add('on'); to.el.inert = false; to.el.removeAttribute('aria-hidden');
    prepare(to); hideInk(to);
    idx = n; updateUI();
    Object.values(skies).forEach(sk => { const on = sk.dataset.light === to.tint; if (G) G.to(sk, { opacity: on ? 1 : 0, duration: 1.2, ease: 'sine.inOut' }); else sk.style.opacity = on ? 1 : 0; });
    const finish = () => {
      if (from) { from.el.classList.remove('on'); from.el.inert = true; from.el.setAttribute('aria-hidden', 'true'); }
      busy = false;
    };
    if (!G) { if (from) from.page.style.opacity = 0; to.page.style.opacity = 1; finish(); enter(to, 0); return; }
    if (reduce || opts.instant) {
      if (from) G.to(from.page, { opacity: 0, duration: .4 });
      G.fromTo(to.page, { opacity: 0, z: 0 }, { opacity: 1, duration: opts.instant ? .5 : .5, delay: from ? .2 : 0, onComplete: finish });
      enter(to, opts.instant ? .2 : .3); return;
    }
    const tl = G.timeline({ onComplete: finish });
    if (from) tl.to(from.page, { z: dir > 0 ? 220 : -220, opacity: 0, duration: .55, ease: 'power2.in' }, 0);
    const t0 = from ? .35 : 0;
    tl.fromTo(to.page, { z: dir > 0 ? -220 : 220, opacity: 0 }, { z: 0, opacity: 1, duration: .85, ease: 'power3.out' }, t0);
    to.layers.forEach((l, i) => tl.fromTo(l, { z: +l.dataset.z - 90 }, { z: +l.dataset.z, duration: 1.1, ease: 'power3.out' }, t0 + .05 + i * .07));
    enter(to, t0 + .25);
  }
  const next = () => {
    if (busy) return; const s = scenes[idx];
    if (s.id === 'cover') return untie();
    if (s.id === 'end') return go(0);
    go(idx + 1);
  };
  const back = () => go(idx - 1);

  /* ---------- per-scene moments ---------- */
  const q = (s, sel) => s.el.querySelector(sel), qa = (s, sel) => [...s.el.querySelectorAll(sel)];
  function prepare(s) {
    if (!G) { if (s.id === 'end') fillEnd(s); return; }
    const reveals = qa(s, '.reveal');
    G.set(reveals, { opacity: reduce ? 1 : 0, y: reduce ? 0 : 8 });
    if (s.id === 'cover') {
      s.state = {};
      ['#rbV', '#rbH', '#rbBow', '#coverHat'].forEach(sel => G.set(q(s, sel), { x: 0, y: 0, scale: 1, opacity: 1 }));
      G.set(q(s, '.bcover'), { rotationY: 0 });
      const d = scenes[2];
      if (d.state.open) { d.state = {}; G.set(q(d, '.door-leaf'), { rotationY: 0 }); q(d, '.narr').textContent = C.scenes.door.narration; q(d, '.knockbtn').hidden = false; }
    }
    if (s.id === 'lane') G.set(qa(s, '.arm'), { scaleX: reduce ? 1 : 0 });
    if (s.id === 'tree') setupTag(s);
    if (s.id === 'table') G.set(qa(s, '.flame'), { scale: reduce ? 1 : 0 });
    if (s.id === 'end') fillEnd(s);
  }
  function enter(s, delay) {
    drawInk(s, delay);
    if (!G) return;
    const after = delay + (reduce ? 0 : 1.1);
    G.to(qa(s, '.reveal'), { opacity: 1, y: 0, duration: .6, delay: after, stagger: .15, ease: 'power2.out' });
    if (reduce) { if (s.id === 'tree') keep(G.delayedCall(.6, () => s.state.face === 0 && flipTag(s))); return; }
    if (s.id === 'cover') keep(G.to(q(s, '.diorama'), { rotationY: 2, rotationX: -1, duration: 4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: after }));
    if (s.id === 'lane') {
      G.to(qa(s, '.arm'), { scaleX: 1, duration: .6, stagger: .2, delay: after - .3, ease: 'back.out(1.6)' });
      keep(G.to(q(s, '#envelope'), { y: -5, rotation: 3, duration: 1.6, yoyo: true, repeat: -1, ease: 'sine.inOut', transformOrigin: '50% 50%', delay: after }));
    }
    if (s.id === 'tree') keep(G.delayedCall(after + .9, () => { if (s.state.face === 0) flipTag(s); }));
    if (s.id === 'table') G.to(qa(s, '.flame'), { scale: 1, duration: .45, stagger: .35, delay: after, ease: 'back.out(3)' });
    keep(G.to(s.dio, { rotationY: 1.2, duration: 5, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: after }));
  }

  function untie() {
    const s = scenes[0]; if (busy || s.state.untying) return; s.state.untying = true;
    const done = () => { busy = false; go(1); };
    busy = true;
    if (!G || reduce) { done(); return; }
    G.timeline({ onComplete: done })
      .to(q(s, '#rbBow'), { scale: .2, opacity: 0, duration: .6, ease: 'back.in(1.4)', svgOrigin: '250 200' })
      .to(q(s, '#rbV'), { y: -30, opacity: 0, duration: .5, ease: 'power2.in' }, .3)
      .to(q(s, '#rbH'), { x: 40, opacity: 0, duration: .5, ease: 'power2.in' }, .35)
      .to(q(s, '#coverHat'), { x: -40, y: 16, opacity: 0, duration: .55, ease: 'power2.in' }, .35)
      .to(q(s, '.bcover'), { rotationY: -165, transformPerspective: 900, duration: 1, ease: 'power2.inOut' }, .75);
  }

  function knock() {
    const s = scenes[2]; if (s.state.open || s.state.knocking || busy) return; s.state.knocking = true;
    const leaf = q(s, '.door-leaf'), narr = q(s, '.narr'), btn = q(s, '.knockbtn');
    const open = () => { s.state.open = true; s.state.knocking = false; btn.hidden = true; btnNext.classList.add('pulse'); };
    if (!G || reduce) { narr.textContent = C.scenes.door.afterKnock; if (G) G.set(leaf, { rotationY: 80, transformPerspective: 900 }); open(); return; }
    const shake = [{ x: -2, duration: .05 }, { x: 2, duration: .05 }, { x: 0, duration: .06 }];
    G.timeline({ onComplete: open })
      .to(leaf, { keyframes: shake, ease: 'none' })
      .to(leaf, { keyframes: shake, ease: 'none' }, .35)
      .to(leaf, { rotationY: 80, transformPerspective: 900, duration: 1.2, ease: 'power2.inOut' }, .8)
      .to(narr, { opacity: 0, duration: .3 }, .8).add(() => { narr.textContent = C.scenes.door.afterKnock; }).to(narr, { opacity: 1, duration: .5 });
  }

  /* tree: gift tag */
  const faces = () => {
    const g = C.gifts, t = C.scenes.tree;
    return {
      cover: `<span class="t-s">${esc(t.tagFront)}</span><span class="t-hint">${esc(t.tagHint)}</span>`,
      gifts: `<span class="t-h">${esc(g.heading)}</span><span class="t-b">${esc(g.detail)} ${esc(g.game)}</span><span class="t-hint">tap for the rules</span>`,
      rules: `<span class="t-h">Wicked Santa</span><span class="t-b">${esc(g.rules)}</span><span class="t-hint">tap to turn back</span>`
    };
  };
  function setupTag(s) {
    const tag = q(s, '.tag'), F = faces(), f = q(s, '.tag .front'), b = q(s, '.tag .back');
    f.innerHTML = F.cover; b.innerHTML = F.gifts; f.removeAttribute('aria-hidden'); b.setAttribute('aria-hidden', 'true');
    if (G) G.set(tag, { rotationY: 0 });
    s.state.face = 0; s.state.rot = 0;
    if (!s.state.wired) { s.state.wired = true; tag.addEventListener('click', () => flipTag(s)); }
  }
  function flipTag(s) {
    const F = faces(); s.state.face = (s.state.face || 0) + 1;
    const content = F[s.state.face % 2 ? 'gifts' : 'rules'];
    const f = q(s, '.tag .front'), b = q(s, '.tag .back'), showBack = s.state.face % 2 === 1;
    const target = showBack ? b : f, other = showBack ? f : b;
    if (reduce || !G) { f.innerHTML = content; return; }
    target.innerHTML = content; target.removeAttribute('aria-hidden'); other.setAttribute('aria-hidden', 'true');
    s.state.rot += 180;
    G.to(q(s, '.tag'), { rotationY: s.state.rot, duration: .8, ease: 'power2.inOut' });
  }

  /* table + end */
  function fillEnd(s) {
    const r = window.RSVP.store.get(), E = C.scenes.end;
    q(s, '.endline').textContent = !r ? E.noneLine : (r.attending ? E.yesLine : E.noLine).replace('{name}', r.name);
    q(s, '.plate-name').textContent = r && r.attending ? r.name : '';
    q(s, '.ics').href = window.RSVP.ics();
  }
  window.RSVP.wire(scenes[4].el, {
    writeName(veil, seal, cb) {
      if (!G || reduce) { seal.style.opacity = 1; cb(); return; }
      G.timeline({ onComplete: cb })
        .fromTo(veil, { scaleX: 1 }, { scaleX: 0, duration: 1.3, ease: 'power1.inOut' })
        .fromTo(seal, { scale: 2, rotation: -25, opacity: 0 }, { scale: 1, rotation: -8, opacity: 1, duration: .4, ease: 'back.out(2)' }, '+=.15');
    },
    done() { btnNext.classList.add('pulse'); }
  });

  /* ---------- summary card ---------- */
  const dlg = document.getElementById('summary');
  function openSummary() {
    const E = C.event, R = C.rsvp;
    dlg.querySelector('.sumbody').innerHTML = `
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
    dlg.querySelector('.take').addEventListener('click', () => { closeSummary(); setTimeout(() => go(4), 150); });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function closeSummary() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  dlg.querySelector('.sumclose').addEventListener('click', closeSummary);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeSummary(); });
  btnDetails.addEventListener('click', openSummary);

  /* ---------- input: deliberate gestures only ---------- */
  btnNext.addEventListener('click', next);
  btnBack.addEventListener('click', back);
  scenes[2].el.querySelector('.knockbtn').addEventListener('click', knock);

  // Wheel / trackpad: one gesture = one page. A gesture ends after 350ms of quiet,
  // so trackpad momentum can't fire a second turn.
  let wheelAcc = 0, wheelQuiet = null, wheelFired = false;
  addEventListener('wheel', e => {
    if (dlg.open) return;
    e.preventDefault();
    clearTimeout(wheelQuiet); wheelQuiet = setTimeout(() => { wheelAcc = 0; wheelFired = false; }, 350);
    if (wheelFired) return;
    wheelAcc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(wheelAcc) > 90 && !busy) { wheelFired = true; wheelAcc > 0 ? next() : back(); }
  }, { passive: false });

  // Touch: a clear sideways swipe only (like turning a page), never on buttons or the form.
  let tx = 0, ty = 0, tt = 0, tOk = false;
  addEventListener('touchstart', e => {
    const t = e.touches[0]; tOk = e.touches.length === 1 && !e.target.closest('button,a,input,.rsvp,.tag,dialog');
    tx = t.clientX; ty = t.clientY; tt = Date.now();
  }, { passive: true });
  addEventListener('touchend', e => {
    if (!tOk || dlg.open) return;
    const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
    if (Date.now() - tt < 700 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) dx < 0 ? next() : back();
  }, { passive: true });

  addEventListener('keydown', e => {
    if (dlg.open || (e.target.closest && e.target.closest('input,textarea'))) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); back(); }
  });

  /* ---------- start ---------- */
  scenes.forEach(s => G ? G.set(s.page, { opacity: 0 }) : s.page.style.opacity = 0);
  (function restoreRSVP() {
    const r = window.RSVP.store.get(); if (!r || !r.attending) return;
    const p = scenes[4].el.querySelector('.rsvp'); p.querySelector('.nm').textContent = r.name; p.querySelector('.seal').style.opacity = 1;
  })();
  go(0, { instant: true });
  if (location.hash === '#details') openSummary();
  window.__story = { go, scenes, next };
})();
