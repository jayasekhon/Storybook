/* ============================================================
 * Scene engine: builds the six pop-up scenes, moves the camera,
 * handles swipe / scroll / keys / taps, and each scene's moment.
 * ============================================================ */
(function () {
  const C = window.INVITE, NS = 'http://www.w3.org/2000/svg', esc = window.ART.esc;
  const G = window.gsap;
  const reduce = !G || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) document.documentElement.classList.add('reduce');
  if (/[?&]og\b/.test(location.search)) document.documentElement.classList.add('og');
  const P = 1000; // matches CSS perspective

  const rig = document.getElementById('rig');
  const defs = window.ART.build();
  const scenes = defs.map((d, i) => {
    const sec = document.createElement('section');
    sec.className = 'scene' + (d.night ? ' night' : '');
    sec.id = 's-' + d.id; sec.setAttribute('aria-label', d.label); sec.inert = true;
    const world = document.createElement('div'); world.className = 'world'; sec.appendChild(world);
    d.layers.forEach(L => {
      const el = document.createElement('div'); el.className = 'layer' + (L.text ? ' text' : '');
      el.innerHTML = L.html; el.dataset.z = L.z; world.appendChild(el);
      if (G) G.set(el, { z: L.z, scale: (P - L.z) / P, transformOrigin: '50% 58%', force3D: true });
      else el.style.transform = `translateZ(${L.z}px) scale(${(P - L.z) / P})`;
    });
    rig.appendChild(sec);
    return { ...d, i, el: sec, world, layers: [...world.children], state: {} };
  });

  /* ---------- off-register wash + draw-in prep ---------- */
  function unitOf(el) { let p = el.parentNode; while (p && !(p.classList && (p.classList.contains('u') || p.classList.contains('ink')))) p = p.parentNode; return p; }
  document.querySelectorAll('.scene .ink').forEach(ink => {
    const groups = new Map();
    ink.querySelectorAll('.f').forEach(f => {
      const u = unitOf(f); if (!u) return;
      if (!groups.has(u)) { const w = document.createElementNS(NS, 'g'); w.setAttribute('class', 'w'); w.setAttribute('transform', 'translate(5 4)'); groups.set(u, w); }
      let node = f.cloneNode(false); node.removeAttribute('class'); node.removeAttribute('id'); node.removeAttribute('style');
      let p = f.parentNode;
      while (p && p !== u) { const t = p.getAttribute && p.getAttribute('transform'); if (t) { const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', t); g.appendChild(node); node = g; } p = p.parentNode; }
      groups.get(u).appendChild(node);
    });
    groups.forEach((w, u) => u.insertBefore(w, u.firstChild));
  });
  const DRAW_SEL = 'path,line,circle,ellipse,rect,polyline,polygon';
  scenes.forEach(s => {
    s.strokes = [...s.el.querySelectorAll('.ink')].flatMap(ink => [...ink.querySelectorAll(DRAW_SEL)])
      .filter(e => !e.closest('.w') && !e.classList.contains('nodraw') && !e.classList.contains('ghost'));
    s.washes = [...s.el.querySelectorAll('.w')];
  });

  function drawIn(s) {
    if (reduce) return;
    const items = [];
    s.strokes.forEach(e => {
      try {
        if (e._len == null) { const m = e.getCTM(); const k = m ? Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) : 1; e._len = Math.ceil(e.getTotalLength() * Math.max(k, .2)) + 4; }
        e.style.strokeDasharray = e._len + ' ' + e._len; e.style.strokeDashoffset = e._len; items.push(e);
      } catch (err) { }
    });
    G.set(s.washes, { opacity: 0 });
    G.to(items, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', stagger: { amount: .5, from: 'random' }, delay: .25,
      onComplete: () => items.forEach(e => { e.style.strokeDasharray = ''; e.style.strokeDashoffset = ''; }) });
    G.to(s.washes, { opacity: .72, duration: .8, delay: 1.1, ease: 'power1.out' });
  }

  /* ---------- skies, baubles, controls ---------- */
  const skies = {}; document.querySelectorAll('.sky').forEach(s => skies[s.dataset.light] = s);
  const baubleNav = document.querySelector('.baubles');
  scenes.forEach((s, i) => {
    if (i === 3) { const gap = document.createElement('span'); gap.className = 'gap'; baubleNav.appendChild(gap); }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'bb';
    b.style.setProperty('--h', [22, 14, 8, 8, 14, 22][i] + 'px');
    b.setAttribute('aria-label', `Go to ${s.label}`); b.innerHTML = '<b></b><i></i>';
    b.addEventListener('click', () => go(i)); baubleNav.appendChild(b); s.bauble = b;
  });
  const btnNext = document.querySelector('.ctl.next'), btnBack = document.querySelector('.ctl.back'), btnDetails = document.querySelector('.ctl.details');
  btnBack.querySelector('.lbl').textContent = C.nav.back; btnDetails.textContent = C.nav.details;
  const setNext = t => btnNext.querySelector('.lbl').textContent = t;

  let idx = -1, busy = false;
  const seen = new Set();

  function updateUI() {
    const s = scenes[idx];
    scenes.forEach((x, i) => { x.bauble.classList.toggle('cur', i === idx); x.bauble.classList.toggle('seen', seen.has(i)); x.bauble.setAttribute('aria-current', i === idx ? 'step' : 'false'); });
    btnBack.hidden = idx === 0;
    setNext(s.id === 'door' && s.state.open ? C.scenes.door.actionDone : s.next);
    btnNext.classList.remove('pulse');
  }

  /* ---------- the walk ---------- */
  function go(n, opts = {}) {
    if (busy || n === idx || n < 0 || n >= scenes.length) return;
    const from = scenes[idx], to = scenes[n], dir = idx < 0 ? 1 : (n > idx ? 1 : -1);
    busy = true;
    if (from) { from.el.classList.remove('active'); leave(from); }
    to.el.classList.add('on'); to.el.inert = false; to.el.removeAttribute('aria-hidden');
    prepare(to);
    idx = n; seen.add(n); updateUI();
    const finish = () => {
      if (from) { from.el.classList.remove('on'); from.el.inert = true; from.el.setAttribute('aria-hidden', 'true'); }
      to.el.classList.add('active'); busy = false; enter(to);
    };
    // light
    Object.values(skies).forEach(sk => { const on = sk.dataset.light === to.light;
      if (G) G.to(sk, { opacity: on ? 1 : 0, duration: reduce ? .6 : 1.4, ease: 'sine.inOut' }); else sk.style.opacity = on ? 1 : 0; });
    document.querySelector('meta[name=theme-color]').content = to.night ? '#2C1312' : '#F2EDE3';

    if (!G) { to.layers.forEach(l => l.style.opacity = 1); if (from) from.layers.forEach(l => l.style.opacity = 0); finish(); return; }
    if (reduce || opts.instant) {
      G.set(to.world, { z: 0, y: 0 });
      G.fromTo(to.layers, { opacity: 0 }, { opacity: 1, duration: opts.instant ? 0 : .6 });
      if (from) G.to(from.layers, { opacity: 0, duration: .5 });
      G.delayedCall(opts.instant ? 0 : .6, finish); return;
    }
    const tl = G.timeline({ onComplete: finish });
    if (from) {
      tl.to(from.world, { z: dir > 0 ? 620 : -520, duration: 1.15, ease: 'power2.in' }, 0);
      tl.to(from.layers, { opacity: 0, duration: .55, ease: 'power1.in', stagger: dir > 0 ? -.04 : .04 }, .45);
    }
    const t0 = from ? .55 : 0;
    tl.fromTo(to.world, { z: dir > 0 ? -560 : 520, y: 0 }, { z: 0, duration: 1.35, ease: 'power3.out' }, t0);
    tl.fromTo(to.layers, { opacity: 0 }, { opacity: 1, duration: .7, stagger: .07, ease: 'power1.out' }, t0);
    const arts = to.el.querySelectorAll('.layer:not(.text) > .art');
    if (dir > 0) tl.fromTo(arts, { rotationX: 62, transformPerspective: 0 }, { rotationX: 0, duration: 1.2, stagger: .09, ease: 'back.out(1.1)' }, t0 + .05);
  }
  const next = () => {
    if (busy) return; const s = scenes[idx];
    if (s.id === 'cover') return untie();
    if (s.id === 'door' && !s.state.open) return knock();
    if (s.id === 'end') return go(0);
    go(idx + 1);
  };
  const back = () => go(idx - 1);

  /* ---------- per-scene moments ---------- */
  const q = (s, sel) => s.el.querySelector(sel), qa = (s, sel) => [...s.el.querySelectorAll(sel)];
  const timers = [];
  function leave(s) {
    timers.splice(0).forEach(t => t.kill ? t.kill() : clearInterval(t));
  }
  function loop(t) { timers.push(t); return t; }

  function prepare(s) {
    if (!G) return;
    if (s.id === 'cover') {
      G.set(['#rbV', '#rbH', '#rbBow', '#coverHat'].map(x => s.el.querySelector(x)), { clearProps: 'opacity' , x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 });
      G.set(q(s, '#coverHat'), { clearProps: 'transform' }); q(s, '#coverHat').setAttribute('transform', 'translate(96 410) rotate(-16) scale(0.9)');
      G.set(q(s, '.book-cover'), { rotationY: 0, rotation: -2.6 });
      s.state = {};
      const d = scenes[2];
      if (d.state.open) {
        d.state = {};
        G.set(d.el.querySelector('.door-leaf'), { rotationY: 0, opacity: 1 });
        d.layers.forEach(l => G.set(l, { z: +l.dataset.z }));
        d.el.querySelector('.narr').textContent = C.scenes.door.narration;
      }
    }
    if (s.id === 'lane') G.set(qa(s, '.board'), { rotationY: reduce ? 0 : 92, transformPerspective: 600 });
    if (s.id === 'door' && !s.state.open) {
      G.set(q(s, '.note'), { rotationX: reduce ? 0 : -96, opacity: reduce ? 1 : 0, transformPerspective: 700 });
    }
    if (s.id === 'tree') setupTag(s);
    if (s.id === 'table') {
      G.set(qa(s, '.lightme'), { scale: reduce ? 1 : 0, transformOrigin: '50% 100%' });
      G.set(qa(s, '.cglow'), { opacity: reduce ? 1 : 0 });
    }
    if (s.id === 'end') fillEnd(s);
  }

  function enter(s) {
    drawIn(s);
    if (!G) return;
    if (s.id === 'cover' && !reduce) {
      loop(G.to(q(s, '.layer:nth-child(4) .art'), { scale: 1.012, duration: 2.6, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    }
    if (s.id === 'lane') {
      G.to(qa(s, '.board'), { rotationY: 0, duration: 1, stagger: .25, delay: reduce ? 0 : .9, ease: 'back.out(1.6)' });
      if (!reduce) {
        G.from(q(s, '.lane-near'), { y: 80, duration: 1.4, ease: 'power3.out' });
        loop(G.to(q(s, '#envelope'), { y: -8, rotation: 4, duration: 1.3, yoyo: true, repeat: -1, ease: 'sine.inOut', transformOrigin: '50% 50%' }));
      }
    }
    if (s.id === 'door' && !s.state.open) {
      G.to(q(s, '.note'), { rotationX: 0, opacity: 1, duration: 1.1, delay: reduce ? 0 : 1.1, ease: 'back.out(1.4)' });
    }
    if (s.id === 'tree') {
      s.state.auto = G.delayedCall(reduce ? .2 : 1.8, () => { if (s.state.face === 0) flipTag(s); });
      loop(s.state.auto);
      if (!reduce) loop(G.delayedCall(6, function steal() {
        const g = q(s, '.steal'); s.state.stolen = !s.state.stolen;
        G.to(g, { x: s.state.stolen ? 236 : 0, duration: 1.1, ease: 'power2.inOut' });
        loop(G.delayedCall(7, steal));
      }));
    }
    if (s.id === 'table') {
      if (!reduce) {
        G.fromTo(s.world, { z: -240, y: -50 }, { z: 0, y: 0, duration: 3.2, ease: 'power2.out' });
        qa(s, '.lightme').forEach((f, i) => {
          G.to(f, { scale: 1, duration: .5, delay: .8 + i * .38, ease: 'back.out(3)' });
        });
        G.to(qa(s, '.cglow'), { opacity: 1, duration: .8, stagger: .38, delay: .9 });
      }
    }
    if (s.id === 'end' && !reduce) {
      loop(G.to(q(s, '.layer:nth-child(3) .art'), { scale: 1.01, duration: 2.8, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    }
  }

  function untie() {
    const s = scenes[0]; if (s.state.untying) return; s.state.untying = true; busy = true;
    const done = () => { busy = false; go(1); };
    if (!G || reduce) { done(); return; }
    const tl = G.timeline({ onComplete: done });
    tl.to(q(s, '#rbBow'), { scale: 0.2, rotation: 40, opacity: 0, transformOrigin: '50% 50%', duration: .7, ease: 'back.in(1.4)' })
      .to(q(s, '#rbV'), { y: -60, opacity: 0, duration: .6, ease: 'power2.in' }, .35)
      .to(q(s, '#rbH'), { x: 80, opacity: 0, duration: .6, ease: 'power2.in' }, .4)
      .to(q(s, '#coverHat'), { x: -70, y: 40, rotation: -50, opacity: 0, duration: .7, ease: 'power2.in' }, .45)
      .to(q(s, '.book-cover'), { rotationY: -168, transformPerspective: 1400, duration: 1.1, ease: 'power2.inOut' }, .9)
      .to({}, { duration: .2 });
  }

  function knock() {
    const s = scenes[2]; if (s.state.open || s.state.knocking) return; s.state.knocking = true;
    const leaf = q(s, '.door-leaf'), note = q(s, '.note'), kk = q(s, '.knock'), narr = q(s, '.narr');
    const open = () => { s.state.open = true; s.state.knocking = false; narr.textContent = C.scenes.door.afterKnock; updateUI(); btnNext.classList.add('pulse'); };
    if (!G || reduce) { if (G) { G.set(note, { opacity: 0 }); G.set(leaf, { opacity: 0 }); } else { note.style.opacity = 0; leaf.style.opacity = 0; } open(); return; }
    const tl = G.timeline({ onComplete: open });
    tl.to(kk, { opacity: 1, y: -10, duration: .3 })
      .to(leaf, { keyframes: [{ x: -3, duration: .05 }, { x: 3, duration: .05 }, { x: 0, duration: .06 }], ease: 'none' }, .05)
      .to(leaf, { keyframes: [{ x: -3, duration: .05 }, { x: 3, duration: .05 }, { x: 0, duration: .06 }], ease: 'none' }, .45)
      .to(kk, { opacity: 0, duration: .3 }, .9)
      .to(note, { rotationX: -90, opacity: 0, duration: .5, ease: 'power2.in' }, 1)
      .to(leaf, { rotationY: 82, transformPerspective: 900, duration: 1.3, ease: 'power2.inOut' }, 1.3)
      .to(narr, { opacity: 0, duration: .3 }, 1.3).add(() => { narr.textContent = C.scenes.door.afterKnock; }).to(narr, { opacity: 1, duration: .5 })
      .to(s.layers.filter(l => !l.classList.contains('text')), { z: '+=130', duration: 1.6, ease: 'power2.inOut' }, 1.6);
  }

  /* tree: the gift tag */
  const tagFaces = () => {
    const g = C.gifts, t = C.scenes.tree;
    return {
      cover: `<span class="t-s">${esc(t.tagFront)}</span><span class="t-hint">${esc(t.tagHint)}</span>`,
      gifts: `<span class="t-h">${esc(g.heading)}</span><span class="t-b">${esc(g.detail)} ${esc(g.game)}</span><span class="t-hint">tap for the rules</span>`,
      rules: `<span class="t-h">Wicked Santa</span><span class="t-b">${esc(g.rules)}</span><span class="t-hint">tap to turn back</span>`
    };
  };
  function setupTag(s) {
    const tag = q(s, '.tag'), F = tagFaces();
    const [front, backF] = [q(s, '.tag .front'), q(s, '.tag .back')];
    front.innerHTML = F.cover; backF.innerHTML = ''; front.removeAttribute('aria-hidden'); backF.setAttribute('aria-hidden', 'true');
    tag.removeAttribute('aria-label');
    if (G) G.set(tag, { rotationY: 0, rotation: 3 });
    s.state.face = 0; s.state.rot = 0;
    if (!s.state.wired) {
      s.state.wired = true;
      tag.addEventListener('click', () => flipTag(s));
      qa(s, '.stocking').forEach(st => { st.style.cursor = 'pointer'; st.style.pointerEvents = 'auto';
        st.addEventListener('click', () => G && G.fromTo(st, { rotation: 0 }, { keyframes: [{ rotation: 14 }, { rotation: -10 }, { rotation: 6 }, { rotation: 0 }], duration: 1.4, transformOrigin: '50% 0%', ease: 'sine.inOut' })); });
    }
  }
  function flipTag(s) {
    const F = tagFaces(), order = ['gifts', 'rules'];
    s.state.face = (s.state.face || 0) + 1;
    const content = F[order[(s.state.face - 1) % 2]];
    const front = q(s, '.tag .front'), backF = q(s, '.tag .back');
    const showBack = s.state.face % 2 === 1;
    const target = showBack ? backF : front, other = showBack ? front : backF;
    if (reduce || !G) { front.innerHTML = content; return; }
    target.innerHTML = content; target.removeAttribute('aria-hidden'); other.setAttribute('aria-hidden', 'true');
    s.state.rot += 180;
    G.to(q(s, '.tag'), { rotationY: s.state.rot, duration: .9, ease: 'back.out(1.2)' });
  }

  /* table + end */
  function fillEnd(s) {
    const r = window.RSVP.store.get(), E = C.scenes.end;
    const line = !r ? E.noneLine : (r.attending ? E.yesLine : E.noLine).replace('{name}', r.name);
    q(s, '.line').textContent = line;
    q(s, '.plate-name').textContent = r && r.attending ? r.name : '';
    q(s, '.plate-gold').style.visibility = r && r.attending ? 'visible' : 'hidden';
    q(s, '.ics').href = window.RSVP.ics();
  }
  window.RSVP.wire(scenes[4].el, {
    writeName(veil, seal, cb) {
      if (!G || reduce) { seal.style.opacity = 1; cb(); return; }
      G.timeline({ onComplete: cb })
        .fromTo(veil, { scaleX: 1 }, { scaleX: 0, duration: 1.4, ease: 'power1.inOut' })
        .fromTo(seal, { scale: 2.4, rotation: -30, opacity: 0 }, { scale: 1, rotation: -8, opacity: 1, duration: .45, ease: 'back.out(2.2)' }, '+=.2');
    },
    done() { btnNext.classList.add('pulse'); fillEnd(scenes[5]); }
  });
  (function restoreRSVP() {
    const r = window.RSVP.store.get(); if (!r || !r.attending) return;
    const p = scenes[4].el.querySelector('.rsvp'); p.querySelector('.nm').textContent = r.name; p.querySelector('.seal').style.opacity = 1;
  })();

  /* ---------- summary card ---------- */
  const dlg = document.getElementById('summary');
  function buildSummary() {
    const E = C.event, R = C.rsvp;
    dlg.querySelector('.sumbody').innerHTML = `
      <p class="k">Please join us for</p>
      <h2 id="sumTitle">${esc(C.titleLine1)}<span>${esc(C.titleLine2)}</span></h2>
      <p class="from">Christmas Day with ${esc(C.from)}</p>
      <dl>
        <dt>When</dt><dd>${esc(E.dateLabel)}<br>${esc(E.timeLabel)}</dd>
        <dt>Where</dt><dd>${esc(E.location)}</dd>
        <dt>Dress code</dt><dd>${esc(C.dressCode.heading.replace(/^Dress code:\s*/i, ''))} ${esc(C.dressCode.detail)}</dd>
        <dt>Gifts</dt><dd>${esc(C.gifts.heading.replace(/^Gifts:\s*/i, ''))}. ${esc(C.gifts.detail)} ${esc(C.gifts.game)}</dd>
        <dt>RSVP</dt><dd>At the table (chapter four)${R.deadline ? '<br>' + esc(R.deadline) : ''}</dd>
      </dl>
      <div class="actions">
        <button class="btn red take" type="button">Reply at the table</button>
        <a class="btn ics" href="${window.RSVP.ics()}" download="christmas-day.ics">${esc(C.scenes.end.calendar)}</a>
      </div>
`;
    dlg.querySelector('.take').addEventListener('click', () => { closeSummary(); setTimeout(() => go(4), 150); });
  }
  function openSummary() { buildSummary(); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  function closeSummary() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  dlg.querySelector('.sumclose').addEventListener('click', closeSummary);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeSummary(); });
  btnDetails.addEventListener('click', openSummary);

  /* ---------- input ---------- */
  btnNext.addEventListener('click', next);
  btnBack.addEventListener('click', back);
  scenes[0].el.querySelector('.coverhit').addEventListener('click', untie);
  scenes[2].el.querySelector('.doorhit').addEventListener('click', knock);
  const typing = t => t && t.closest && t.closest('input,textarea,dialog,.rsvp,.tag');
  let wheelAcc = 0, wheelT = 0, lastNav = 0;
  addEventListener('wheel', e => {
    if (dlg.open) return; e.preventDefault();
    const now = Date.now(); if (now - wheelT > 250) wheelAcc = 0; wheelT = now; wheelAcc += e.deltaY + e.deltaX;
    if (Math.abs(wheelAcc) > 60 && now - lastNav > 1300 && !busy) { lastNav = now; wheelAcc > 0 ? next() : back(); wheelAcc = 0; }
  }, { passive: false });
  let tx = 0, ty = 0, tt = 0;
  addEventListener('touchstart', e => { if (e.touches.length !== 1) return; tx = e.touches[0].clientX; ty = e.touches[0].clientY; tt = Date.now(); }, { passive: true });
  addEventListener('touchend', e => {
    if (dlg.open || typing(e.target) && e.target.closest('input')) return;
    const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
    if (Date.now() - tt > 900 || Math.max(Math.abs(dx), Math.abs(dy)) < 50) return;
    if (Math.abs(dy) > Math.abs(dx)) dy < 0 ? next() : back(); else dx < 0 ? next() : back();
  }, { passive: true });
  addEventListener('keydown', e => {
    if (dlg.open) return;
    if (e.target.closest && e.target.closest('input,textarea')) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(k) || (k === ' ' && !e.target.closest('button,a'))) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); back(); }
    else if (k === 'Home') go(0); else if (k === 'End') go(scenes.length - 1);
  });

  /* ---------- living paper: boil + sway ---------- */
  if (!reduce) {
    const turb = document.getElementById('boilTurb'); let seed = 1;
    setInterval(() => { if (!document.hidden) turb.setAttribute('seed', seed = seed % 4 + 1); }, 300);
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const rx = G.quickTo(rig, 'rotationX', { duration: .9, ease: 'power3' }), ry = G.quickTo(rig, 'rotationY', { duration: .9, ease: 'power3' });
      addEventListener('pointermove', e => { ry((e.clientX / innerWidth - .5) * 5); rx(-(e.clientY / innerHeight - .5) * 3); });
    } else {
      G.to(rig, { rotationY: 1.6, rotationX: -.8, duration: 5.5, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    }
  }

  /* ---------- start ---------- */
  scenes.forEach(s => { s.el.setAttribute('aria-hidden', 'true'); if (G) G.set(s.layers, { opacity: 0 }); });
  go(0, { instant: true });
  if (location.hash === '#details') openSummary();
  window.__story = { go, scenes, next };
})();
