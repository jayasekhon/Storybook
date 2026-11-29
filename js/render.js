/* ============================================================
 * Renderer: paints every piece of the world into an image once,
 * then draws the scene with WebGL (three.js). Live HTML (the gift tag,
 * the place card, prompts) is laid exactly over its spot at each stop.
 * ============================================================ */
(function () {
  const W = window.WORLD, T = window.THREE, NS = 'http://www.w3.org/2000/svg';
  const P = 800;                                  // the "distance to the page" the world was designed for
  const COLORS = { ink: '#8B1E1E', red: '#C0262D', paper: '#F3ECE1', wash: '#C98A7A', pale: '#E6D2C0', deep: '#B87562', redw: '#D2565A', pine: '#8FA48E', gold: '#EDBE6A' };

  function webglOK() { try { const c = document.createElement('canvas'); return !!(T && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }

  /* ---------- SVG -> image ---------- */
  // copy the stylesheet's look onto each shape, because an SVG drawn as an image can't see page CSS
  function inline(svg, sw) {
    const geo = 'path,line,circle,ellipse,rect,polyline,polygon';
    svg.querySelectorAll(geo).forEach(e => {
      const inW = e.closest('.w');
      if (inW) { const k = e.getAttribute('data-w') || (e.closest('[data-w]') && e.closest('[data-w]').getAttribute('data-w')); e.setAttribute('fill', { pale: COLORS.pale, deep: COLORS.deep, red: COLORS.redw, pine: COLORS.pine, gold: COLORS.gold }[k] || COLORS.wash); e.setAttribute('stroke', 'none'); return; }
      if (e.classList.contains('paper')) { e.setAttribute('fill', COLORS.paper); e.setAttribute('stroke', 'none'); return; }
      const thin = e.closest('.t'), red = e.closest('.r');
      if (!e.hasAttribute('fill') || e.getAttribute('fill') === '') e.setAttribute('fill', 'none');
      e.setAttribute('stroke', red ? COLORS.red : COLORS.ink);
      e.setAttribute('stroke-width', (thin ? .6 : 1) * sw);
      e.setAttribute('stroke-linecap', 'round'); e.setAttribute('stroke-linejoin', 'round');
      e.setAttribute('vector-effect', 'non-scaling-stroke');
    });
    svg.querySelectorAll('.w').forEach(g => g.setAttribute('opacity', '.6'));
  }
  function svgImage(markup, pw, ph, sw) {
    const host = document.createElement('div'); host.innerHTML = markup;
    const svg = host.querySelector('svg'); svg.setAttribute('xmlns', NS);
    window.INK.process(host); inline(svg, sw);
    svg.setAttribute('width', Math.max(1, Math.round(pw))); svg.setAttribute('height', Math.max(1, Math.round(ph)));
    if (!svg.getAttribute('preserveAspectRatio')) svg.setAttribute('preserveAspectRatio', 'none');
    const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    return new Promise(res => { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = src; });
  }
  async function paint(p, maxTex) {
    let q = p.q || Math.min(1.6, 1400 / Math.max(p.w, p.h));
    q = Math.min(q, maxTex / Math.max(p.w, p.h));
    const cv = document.createElement('canvas'); cv.width = Math.round(p.w * q); cv.height = Math.round(p.h * q);
    const ctx = cv.getContext('2d'), sw = (p.sw || 2.6) * q;
    const layers = p.layers || (p.svg ? [{ svg: p.svg, x: 0, y: 0, w: p.w, h: p.h }] : []);
    for (const L of layers) { const img = await svgImage(L.svg, L.w * q, L.h * q, sw); if (img) ctx.drawImage(img, L.x * q, L.y * q, L.w * q, L.h * q); }
    if (p.draw) p.draw(ctx, q, p.w, p.h);
    return cv;
  }

  /* ---------- the scene ---------- */
  async function create(canvas, overlayRoot, onProgress) {
    if (!webglOK()) return null;
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    const maxTex = Math.min(2048, renderer.capabilities.maxTextureSize || 2048);
    const aniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(50, 1, 20, 20000);
    camera.rotation.order = 'YXZ';

    // the signpost and the note are painted with the invitation's fonts, so wait for them (max 4s)
    if (document.fonts && document.fonts.load) {
      const want = ['38px "Special Elite"', '44px "Gloock"', '40px "Mrs Saint Delafield"', 'italic 20px "EB Garamond"'];
      await Promise.race([Promise.all(want.map(f => document.fonts.load(f).catch(() => null))), new Promise(r => setTimeout(r, 4000))]);
    }
    const pieces = W.pieces(), nodes = {}, overlays = [];
    const geo = new T.PlaneGeometry(1, 1);
    let done = 0;
    for (const p of pieces) {
      if (p.overlay) {
        const el = document.createElement('div'); el.className = 'ov'; el.dataset.id = p.id; el.dataset.at = p.at;
        el.style.width = p.w + 'px'; el.style.height = p.h + 'px'; el.innerHTML = p.overlay;
        overlayRoot.appendChild(el); window.INK.process(el);
        overlays.push({ p, el }); nodes[p.id] = { el, p }; continue;
      }
      const cv = await paint(p, maxTex);
      const tex = new T.CanvasTexture(cv); tex.anisotropy = aniso; tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter;
      const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide });
      const mesh = new T.Mesh(geo, mat); mesh.scale.set(p.w, p.h, 1);
      const holder = new T.Group();
      if (p.ground) {
        // lies flat; top edge is the far edge
        holder.position.set(p.x, -p.y, p.z + p.h / 2); holder.rotation.x = -Math.PI / 2; holder.add(mesh);
      } else if (p.hinge) {
        // hinged on its left edge (the front door)
        holder.position.set(p.x - p.w / 2, -(p.y - p.h / 2), p.z); mesh.position.x = p.w / 2; holder.add(mesh);
      } else {
        // stands up; pivots on its bottom edge so it can fold up out of the ground
        holder.position.set(p.x, -p.y, p.z); mesh.position.y = p.h / 2; holder.add(mesh);
      }
      holder.renderOrder = p.order || 0; mesh.renderOrder = p.order || 0;
      holder.userData = { p, mesh, pop: 1 };
      scene.add(holder); nodes[p.id] = holder;
      onProgress && onProgress(++done / pieces.length);
    }
    // candle glows
    const gcv = document.createElement('canvas'); gcv.width = gcv.height = 128; const g = gcv.getContext('2d');
    const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(240,190,100,.6)'); rg.addColorStop(.4, 'rgba(240,190,100,.2)'); rg.addColorStop(1, 'rgba(240,190,100,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    const gtex = new T.CanvasTexture(gcv), halos = [];
    W.halos.forEach(([x, y, z, r]) => {
      const m = new T.Sprite(new T.SpriteMaterial({ map: gtex, transparent: true, depthTest: false, depthWrite: false, opacity: 0 }));
      m.position.set(x, -y, z); m.scale.set(r * 2, r * 2, 1); m.renderOrder = 5; scene.add(m); halos.push(m);
    });

    /* ---------- camera + drawing ---------- */
    let vw = 1, vh = 1, scale = 1;
    function resize(w, h) {
      vw = w; vh = h; scale = Math.min(w / 420, h / 780);
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.fov = 2 * Math.atan((h / scale / 2) / P) * 180 / Math.PI; camera.updateProjectionMatrix();
    }
    const tmp = new T.Vector3();
    function setCamera(c) {
      camera.rotation.set((c.rx || 0) * Math.PI / 180, -(c.ry || 0) * Math.PI / 180, 0);
      tmp.set(0, 0, P).applyEuler(camera.rotation);
      camera.position.set(c.x + tmp.x, -c.y + tmp.y, c.z + tmp.z);
      camera.updateMatrixWorld();
    }
    // project a world point to screen px
    const pv = new T.Vector3();
    function project(x, y, z) { pv.set(x, -y, z).project(camera); return [(pv.x + 1) / 2 * vw, (1 - pv.y) / 2 * vh, pv.z]; }
    function placeOverlays(visibleAt) {
      overlays.forEach(({ p, el }) => {
        const on = visibleAt === p.at;
        el.classList.toggle('on', on);
        if (!on) return;
        const x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, y0 = p.y - p.h, y1 = p.y;
        const pts = [project(x0, y0, p.z), project(x1, y0, p.z), project(x0, y1, p.z), project(x1, y1, p.z)];
        el.style.transform = homography(p.w, p.h, pts);
      });
    }
    function draw() { renderer.render(scene, camera); }

    return { renderer, scene, camera, nodes, halos, overlays, resize, setCamera, draw, placeOverlays, project };
  }

  /* map a w x h box onto 4 screen points (CSS matrix3d) */
  function adj(m) { return [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]]; }
  function mul(a, b) { const c = Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = s; } return c; }
  function mulv(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
  function basis(x1, y1, x2, y2, x3, y3, x4, y4) { const m = [x1, x2, x3, y1, y2, y3, 1, 1, 1]; const v = mulv(adj(m), [x4, y4, 1]); return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); }
  function homography(w, h, pts) {
    const s = basis(0, 0, w, 0, 0, h, w, h), d = basis(pts[0][0], pts[0][1], pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
    let t = mul(d, adj(s)); t = t.map(x => x / t[8]);
    return `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`;
  }

  window.RENDER = { create, webglOK };
})();
