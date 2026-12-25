let sync = null;
function scene3d() {
  THREE.ColorManagement.legacyMode = false;
  const T = THREE,
    st = $('stage'),
    R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
  R.setPixelRatio(Math.min(2, devicePixelRatio));
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.outputEncoding = T.sRGBEncoding;
  st.prepend(R.domElement);
  const sc = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 0.1, 100),
    oc = new T.OrbitControls(cam, R.domElement);
  oc.maxPolarAngle = 1.5;
  oc.minDistance = 4;
  oc.maxDistance = 45;
  oc.enablePan = true;
  sc.add(new T.HemisphereLight(0xffffff, 0x777c85, 0.85));
  const sun = new T.DirectionalLight(0xffffff, 0.95);
  sun.position.set(-5, 11, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8 });
  sun.shadow.bias = -0.0006;
  sc.add(sun);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.15, ...o });
  const X = {
    steel: mat('#aeb3ba', { metalness: 0.45, roughness: 0.45 }),
    dark: mat('#24262a'),
    pcb: mat('#1d5140'),
    gold: mat('#d6a840', { metalness: 0.5 }),
    fin: mat('#d2d6db', { metalness: 0.45, roughness: 0.4 }),
    black: mat('#141517'),
    white: mat('#e8e9eb'),
    ram: mat('#2b6a4c'),
    bay: mat('#33363c'),
  };
  const bx = (p, w, h, d, x, y, z, m) => {
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    p.add(o);
    return o;
  };
  const label = (t, w, h, fg = '#fff', bg = '') => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = Math.round((512 * h) / w);
    const g = c.getContext('2d');
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, c.width, c.height);
    }
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let s = c.height * 0.7;
    do {
      g.font = '600 ' + s + 'px Geist,Arial,sans-serif';
      s -= 2;
    } while (g.measureText(t).width > 480 && s > 10);
    g.fillText(t, 256, c.height / 2);
    const x = new T.CanvasTexture(c);
    x.encoding = T.sRGBEncoding;
    x.anisotropy = 8;
    const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: x, transparent: true }));
    o.rotation.x = -Math.PI / 2;
    return o;
  };
  const root = new T.Group();
  sc.add(root);
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.06;
  floor.receiveShadow = true;
  sc.add(floor);
  const RZ = 3.8,
    slab = (q, g) => {
      const d = dual(g) || g.k === 'ext';
      return { d, y: d ? (q.yd ?? q.y) : q.y, T: d ? 0.36 : 0.16 };
    };
  let cas = new T.Group(),
    HH = 0.87;
  root.add(cas);

  function chassis() {
    const v = sv();
    root.remove(cas);
    kill(cas);
    cas = new T.Group();
    root.add(cas);
    HH = v.u > 3 ? 1.76 : 0.87;
    const wall = HH - 0.07,
      mid = wall / 2,
      rx = v.slots === RXS;
    bx(cas, 4.45, 0.04, 7.7, 0, -0.02, 0, X.steel);
    for (const s of [-1, 1]) bx(cas, 0.03, wall, 7.7, s * 2.22, mid, 0, X.steel);
    bx(cas, 4.2, 0.03, 4.5, 0, 0.03, 1.55, X.pcb);
    const g2 = v.id === 'g292',
      cols = g2 ? [-0.52, 0, 0.52] : Array.from({ length: 8 }, (_, i) => -1.82 + i * 0.52);
    for (let row = 0; row < (v.u > 3 ? 2 : 1); row++)
      for (const x of cols) {
        const y = 0.41 + row * 0.84;
        bx(cas, 0.47, 0.78, 1.05, x, y, -3.3, X.bay);
        bx(cas, 0.43, 0.7, 0.05, x, y, -3.85, X.black);
        bx(cas, 0.05, 0.45, 0.03, x + 0.14, y + 0.01, -3.89, X.fin);
      }
    const fan = (x, y, z, R) => {
      bx(cas, R * 2.3, R * 2.6, 0.4, x, y, z, X.dark);
      for (const zz of [z - 0.21, z + 0.21]) {
        const r = new T.Mesh(new T.TorusGeometry(R, 0.025, 8, 28), X.fin);
        r.position.set(x, y + 0.01, zz);
        cas.add(r);
        for (let k = 0; k < 7; k++) {
          const b = new T.Mesh(new T.BoxGeometry(R * 0.24, R * 0.86, 0.01), X.bay);
          b.position.set(x + Math.sin(k * 0.9) * R * 0.48, y + 0.01 + Math.cos(k * 0.9) * R * 0.48, zz);
          b.rotation.z = -k * 0.9 + 0.35;
          cas.add(b);
        }
      }
    };
    if (g2) {
      for (const x of [-0.6, 0.1, 0.75]) fan(x - 0.05, 0.41, -1.3, 0.28);
      for (const x of [-1.93, -1.28, 1.28, 1.93]) fan(x, 0.41, 0.25, 0.27);
    } else if (v.u > 3) for (let i = 0; i < 4; i++) for (const y of [0.44, 1.27]) fan(-1.59 + i * 1.06, y, -1.95, 0.34);
    else for (let i = 0; i < 6; i++) fan(-1.83 + i * 0.73, 0.41, -1.95, 0.29);
    bx(cas, 4.45, 0.06, 0.03, 0, HH - 0.04, 3.85, X.steel);
    for (const x of [-2.2, 2.2]) bx(cas, 0.03, HH - 0.03, 0.03, x, HH / 2 - 0.01, 3.85, X.steel);
    const nm = label(v.b + ' ' + v.n, g2 ? 1.5 : 3, g2 ? 0.16 : 0.3, '#fff');
    nm.position.set(0, (v.u > 3 ? 1.64 : 0.8) + 0.012, -3.3);
    cas.add(nm);
    if (rx) {
      for (const q of v.slots)
        if (q.k === 'lp') {
          bx(cas, 0.07, 0.1, 0.9, q.g.x, 0.1, 3.05, q.by ? X.white : X.black);
          const l = label(q.id, 0.16, 0.16, '#fff');
          l.position.set(q.g.x, 0.06, 2.45);
          cas.add(l);
        }
      for (const x of [-1.03, -0.43, 0.17, 1.3]) bx(cas, 0.03, 0.84, 0.03, x, 0.42, 3.85, X.steel);
      MX.forEach((x, i) => {
        bx(cas, 0.26, 0.07, 0.1, x, 0.08, 1.02, X.black);
        const l = label('M.2-' + (i + 1), 0.4, 0.16);
        l.position.set(x, 0.062, 2.02);
        cas.add(l);
      });
    } else if (v.u > 3) {
      bx(cas, 4.2, 0.03, 2.75, 0, 0.47, 2.42, X.pcb);
      for (const q of v.slots) {
        bx(cas, 0.08, 0.08, 0.9, q.g.x, 0.52, 2.95, X.white);
        const l = label(q.nm, 0.44, 0.12, '#fff');
        l.position.set(q.g.x, 0.49, 1.25);
        cas.add(l);
      }
    } else if (!v.risers.length)
      for (const q of v.slots)
        if (!q.one) {
          bx(cas, 0.05, 0.3, 0.9, q.g.x + (q.g.x < 0 ? -0.55 : 0.55), q.g.yd, (q.g.z ?? RZ) - 0.8, X.pcb);
        }

    for (let i = 0; i < v.cpuMax; i++)
      for (let k = 0; k < v.dpm; k++) {
        const [a, b] = dp(k);
        bx(cas, 0.05, 0.05, 1.4, cx(i) + a * (0.49 + b * pit()), 0.07, 0.1, X.dark);
      }
    marks();
  }

  const live = new Map(),
    hits = [];
  let dirty = true,
    ease = [],
    wide = 0,
    camMode = 'iso';
  const tag = (o, d) => {
    o.traverse((c) => {
      c.userData.hit = d;
    });
    return o;
  };
  const MX = [-0.55, 0.05],
    cx = (i) => (sv().cpuMax > 1 ? (i ? -1 : 1) : 0),
    pit = () => (sv().dpm > 12 ? 0.065 : 0.08),
    dp = (i) => [i % 2 ? 1 : -1, Math.floor(i / 2)];
  const spot = (k) => {
    const i = PT().indexOf(k);
    return [3.2 + (i % 9) * 0.52, 0.75 + Math.floor(i / 9) * 1.6, 2.5];
  };
  function xgpu(id, k) {
    const g = G[id],
      p = new T.Group(),
      m = mat(g.c, { roughness: 0.45 }),
      L = g.len / 100,
      [x, y, z] = spot(k),
      s = slotOf(k),
      h = g.k === 'lp' ? 0.66 : 1.12,
      t = 0.42,
      y0 = y - 0.56 + h / 2;
    bx(p, t, h, L, x, y0, z, m);
    bx(p, 0.02, h * 0.86, L * 0.92, x - t / 2 - 0.01, y0, z, X.dark);
    bx(p, t + 0.02, h + 0.1, 0.03, x, y0, z + L / 2 + 0.02, X.fin);
    if (!g.pas)
      for (const d of g.chips ? [-0.95, 0, 0.95] : [-L / 4, L / 4]) {
        const q = new T.Mesh(new T.CylinderGeometry(h * 0.34, h * 0.34, 0.03, 28), X.bay);
        q.rotation.z = Math.PI / 2;
        q.position.set(x - t / 2 - 0.03, y0, z + d);
        p.add(q);
        const c = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.05, 16), X.fin);
        c.rotation.z = Math.PI / 2;
        c.position.set(x - t / 2 - 0.04, y0, z + d);
        p.add(c);
      }
    const l = label(g.n, L * 0.92, t * 0.9);
    l.rotation.z = Math.PI / 2;
    l.position.set(x, y0 + h / 2 + 0.012, z);
    p.add(l);
    const i = idx(k),
      q = sl(s).g,
      m2 = s === '0',
      pz = m2 ? 1.45 : (q.z ?? RZ) - 0.45 - i * 0.16,
      px = m2 ? MX[i] : q.x,
      py = q.o === 'h' ? q.y : q.o === 'u' ? 0.56 : 0.16;
    if (m2) bx(p, 0.22, 0.04, 0.8, px, 0.14, 1.45, X.black);
    const cv = new T.CatmullRomCurve3(
        [
          [px, py, pz],
          [px + 0.1, HH + 0.13, pz],
          [2.45, HH + 0.21 + i * 0.03, 4.0 + i * 0.08],
          [x - 0.1, y - 0.62, z + 1.0],
          [x, y - 0.6, z + 0.3],
        ].map((a) => new T.Vector3(...a)),
      ),
      pts = cv.getPoints(30),
      v = [],
      ix = [],
      W = (lanes(k) / 16) * 0.32 + 0.05;
    pts.forEach((q, j) => {
      v.push(q.x, q.y, q.z - W, q.x, q.y, q.z + W);
      if (j < 30) {
        const a = j * 2;
        ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    });
    const ge = new T.BufferGeometry();
    ge.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    ge.setIndex(ix);
    ge.computeVertexNormals();
    const rb = new T.Mesh(ge, mat('#1b1c1f', { side: T.DoubleSide }));
    rb.castShadow = true;
    p.add(rb);
    return tag(p, { k: 'card', s: k, n: g.n + ', ' + nameOf(k) });
  }

  const rigs = [0, 1].map((t) => {
    const p = new T.Group(),
      y = 0.1 + t * 1.6;
    for (const z of [1.35, 3.65]) bx(p, 4.75, 0.07, 0.1, 5.28, y, z, X.fin);
    for (const x of [2.93, 7.63]) {
      bx(p, 0.08, 0.08, 2.4, x, y, 2.5, X.fin);
      for (const z of [1.35, 3.65]) bx(p, 0.08, t ? 1.6 : 1.55, 0.08, x, y + (t ? -0.7 : 0.7), z, X.fin);
    }
    if (!t) {
      for (const x of [2.93, 7.63]) bx(p, 0.08, 0.08, 2.4, x, 1.48, 2.5, X.fin);
      bx(p, 1.5, 0.85, 1.4, 5.3, 0.4, -0.1, X.dark);
      const l = label('External PSU', 1.3, 0.3);
      l.position.set(5.3, 0.84, -0.1);
      p.add(l);
    }
    p.visible = false;
    root.add(p);
    return p;
  });
  function gpu(id, s) {
    if (isX(s)) return xgpu(id, s);
    const g = G[id],
      p = new T.Group(),
      m = mat(g.c, { roughness: 0.45 }),
      L = g.len / 100,
      q = sl(s).g,
      z1 = q.z ?? RZ,
      zc = z1 - L / 2,
      rear = z1 === RZ;
    if (q.o === 'v') {
      const w = g.sl === 2 ? 0.36 : 0.17,
        x = q.x + (g.sl === 2 ? q.dx : 0);
      bx(p, w, 0.6, L, x, 0.46, zc, m);
      bx(p, 0.03, 0.12, 0.75, q.x, 0.13, 3.05, X.gold);
      bx(p, w + 0.02, 0.76, 0.03, x, 0.42, RZ + 0.03, X.fin);
      const l = label(g.n, L * 0.92, w * 0.85);
      l.rotation.z = Math.PI / 2;
      l.position.set(x, 0.765, zc);
      p.add(l);
    } else if (q.o === 'u') {
      const { d, T: t0 } = slab(q, g),
        t = d ? 0.42 : 0.18,
        h = g.k === 'lp' ? 0.66 : 1.12,
        y = 0.54 + h / 2;
      bx(p, t, h, L, q.x, y, zc, m);
      bx(p, 0.02, h * 0.86, L * 0.92, q.x - t / 2 - 0.01, y, zc, X.dark);
      bx(p, t + 0.02, h + 0.06, 0.03, q.x, y, RZ + 0.03, X.fin);
      const l = label(g.n, L * 0.92, t * 0.88);
      l.rotation.z = Math.PI / 2;
      l.position.set(q.x, y + h / 2 + 0.012, zc);
      p.add(l);
    } else {
      const { d, y, T: t } = slab(q, g),
        W = g.k === 'lp' ? 0.66 : 1.08,
        x = q.x;
      bx(p, W, t, L, x, y, zc, m);
      bx(p, W * 0.93, 0.02, L * 0.93, x, y + t / 2 + 0.01, zc, X.dark);
      bx(p, W + 0.02, t + 0.04, 0.03, x, y, z1 + 0.03, X.fin);
      if (d) for (let i = 0; i < 9; i++) bx(p, 0.05, t * 0.65, 0.02, x - 0.44 + i * 0.11, y, z1 - L - 0.01, X.black);
      const l = label(g.n, L * 0.8, W * 0.39);
      l.rotation.z = Math.PI / 2;
      l.position.set(x, y + t / 2 + 0.024, zc);
      p.add(l);
      if (g.w > 75 && rear) {
        const e = x > 0 ? 1 : -1,
          cv = new T.CatmullRomCurve3(
            [
              [x, y, z1 - L],
              [x + e * 0.2, y + 0.14, z1 - L - 0.14],
              [x + e * 0.42, 0.3, 1.02],
              [x + e * 0.5, 0.12, 0.98],
            ].map((a) => new T.Vector3(...a)),
          );
        p.add(new T.Mesh(new T.TubeGeometry(cv, 24, 0.035, 8), X.gold));
      }
    }
    return tag(p, { k: 'card', s, n: g.n + ', ' + snm(s) });
  }
  function ris(k) {
    const p = new T.Group(),
      q = sv().risers.find((x) => x.id === k);
    if (q.uses) {
      const a = sl(q.uses).g.x,
        e = k === 'rr' ? 1 : -1;
      bx(p, 0.05, 0.72, 1.5, a, 0.46, 3.05, X.pcb);
      bx(p, 0.1, 0.12, 0.9, a + e * 0.1, 0.42, 3.05, X.white);
      bx(p, 1.05, 0.03, 2.75, k === 'rr' ? 0.725 : -1.585, 0.1, 2.4, X.fin);
    } else {
      bx(p, 1.08, 0.03, 2.6, q.x, 0.07, 2.45, X.fin);
      bx(p, 0.04, 0.66, 1.3, q.x - 0.55, 0.42, 3.0, X.pcb);
      for (const x of sv().slots)
        if (x.r === k) bx(p, 0.1, 0.07, 0.85, q.x - 0.49, x.g.y, 3.0, x.one ? X.black : X.white);
    }
    return tag(p, { k: 'riser', id: k, n: q.n });
  }
  function cpu(i) {
    const p = new T.Group(),
      x = cx(i);
    bx(p, 0.82, 0.08, 1.1, x, 0.1, 0.1, X.steel);
    for (let k = 0; k < 15; k++) bx(p, 0.022, 0.56, 1.05, x - 0.37 + k * 0.053, 0.42, 0.1, X.fin);
    const l = label('CPU' + (i + 1), 0.5, 0.2, '#0d0e10', '#e9eaec');
    l.position.set(x, 0.71, 0.1);
    p.add(l);
    return tag(p, { k: 'cpu', i, n: 'CPU' + (i + 1) + ' ' + cpuS()[0] });
  }
  function ramg(i) {
    const p = new T.Group(),
      x = cx(i),
      d = sv().dpm,
      ord = [];
    for (const h of [0, 1]) for (let k = 0; k < d / 2; k++) if (k % 2 === h) ord.push(k * 2, k * 2 + 1);
    for (let k = 0; k < S.dimm; k++) {
      const [a, b] = dp(ord[k]);
      bx(p, 0.03, 0.32, 1.33, x + a * (0.49 + b * pit()), 0.24, 0.1, X.ram);
      bx(p, 0.045, 0.05, 1.33, x + a * (0.49 + b * pit()), 0.41, 0.1, X.black);
    }
    return tag(p, { k: 'ram', n: `CPU${i + 1} memory: ${S.dimm}× ${S.dgb} GB` });
  }
  function psu(i) {
    const p = new T.Group(),
      v = sv(),
      [x, y] = v.u > 3 ? [-1.5 + i * 1, 0.23] : v.id === 'g292' ? [0, 0.23 + i * 0.41] : [1.75, 0.23 + i * 0.41];
    bx(p, 0.84, 0.38, 1.95, x, y, 2.85, X.steel);
    bx(p, 0.8, 0.34, 0.04, x, y, 3.85, X.black);
    bx(p, 0.4, 0.05, 0.12, x - 0.15, y, 3.92, X.fin);
    const l = label(S.psu + ' W', 0.7, 0.26, '#0d0e10');
    l.position.set(x, y + 0.2, 2.7);
    p.add(l);
    return tag(p, { k: 'psu', i, n: 'PSU ' + (i + 1) + ', ' + S.psu + ' W' });
  }

  let mk = {};
  const glow = (w, h, d, x, y, z, hit) => {
    const o = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({ color: '#ff4f00', transparent: true, opacity: 0.32, depthWrite: false }),
    );
    o.position.set(x, y, z);
    o.userData.hit = hit;
    o.add(new T.LineSegments(new T.EdgesGeometry(o.geometry), new T.LineBasicMaterial({ color: '#ff4f00' })));
    o.visible = false;
    cas.add(o);
    return o;
  };
  function marks() {
    mk = {};
    for (const x of sv().slots) {
      const q = x.g,
        h = { k: 'slot', s: x.id, n: Snm(x.id) },
        z = q.z ?? RZ;
      if (q.o === 'v') mk[x.id] = glow(0.17, 0.6, 1.68, q.x, 0.46, z - 0.84, h);
      else if (q.o === 'u') mk[x.id] = glow(0.42, 1.12, 2.67, q.x, 1.1, z - 1.335, h);
      else if (q.o === 'h') {
        const t = x.cov || x.one ? 0.18 : 0.38;
        mk[x.id] = glow(1.08, t, 2.67, q.x, q.y, z - 1.335, h);
      }
    }
    for (const k of PT())
      mk[k] = glow(0.44, 1.1, 2.67, ...spot(k), { k: 'slot', s: k, n: 'External spot ' + (PT().indexOf(k) + 1) });
  }
  function kill(o) {
    o.traverse((c) => {
      c.geometry && c.geometry.dispose();
      if (c.material && c.material.map) {
        c.material.map.dispose();
        c.material.dispose();
      }
    });
  }
  const tags = new T.Group();
  sc.add(tags);
  let first = true;
  let built = '';
  sync = () => {
    if (built !== S.sv) {
      built = S.sv;
      for (const a of ease) root.remove(a.o);
      ease = [];
      for (const [, o] of live) {
        root.remove(o);
        kill(o);
      }
      live.clear();
      chassis();
      first = true;
      view(camMode);
    }
    const want = new Map();
    for (const s in S.cards) want.set('g' + s + S.cards[s] + (isX(s) ? lanes(s) : ''), () => gpu(S.cards[s], s));
    for (const q of sv().risers) if (S.r[q.id]) want.set('z' + q.id, () => ris(q.id));
    for (let i = 0; i < S.cpuN; i++) {
      want.set('c' + i + S.cpu, () => cpu(i));
      want.set('m' + i + S.dimm + '_' + S.dgb, () => ramg(i));
    }
    for (let i = 0; i < S.psuN; i++) want.set('p' + i + S.psu, () => psu(i));
    for (const [k, o] of live)
      if (!want.has(k)) {
        live.delete(k);
        o.traverse((c) => (c.userData.hit = null));
        if (calm) {
          root.remove(o);
          kill(o);
        } else ease.push({ o, a: o.position.y, b: k[0] === 'p' ? 0 : 2.6, z: k[0] === 'p' ? 2.4 : 0, t: 0, out: 1 });
      }
    for (const [k, mkf] of want)
      if (!live.has(k)) {
        const o = mkf();
        root.add(o);
        live.set(k, o);
        if (!first && !calm) {
          const p = k[0] === 'p';
          o.position.set(0, p ? 0 : 2.6, p ? 2.4 : 0);
          ease.push({ o, a: p ? 0 : 2.6, b: 0, z0: p ? 2.4 : 0, z: 0, t: 0 });
        }
      }
    first = false;
    while (tags.children.length) {
      const o = tags.children[0];
      tags.remove(o);
      kill(o);
    }
    for (const k in CJ) {
      if (!S.cards[k]) continue;
      const g = G[S.cards[k]],
        o = isX(k) ? 'x' : sl(k).g.o,
        nar = o !== 'h',
        sm = o === 'v' && g.sl !== 2,
        l = label(
          (sm || o === 'u' ? 'M' : 'Model ') + [...CJ[k]].join('+'),
          sm ? 0.19 : o === 'u' ? 0.4 : nar ? 0.5 : 0.8,
          sm ? 0.13 : o === 'u' ? 0.2 : nar ? 0.16 : 0.25,
          '#000',
          '#ff4f00',
        );
      let x, y, z;
      if (o === 'x') {
        [x, y, z] = spot(k);
        y += (g.k === 'lp' ? 0.12 : 0.58) + 0.28;
        z += 0.9;
      } else {
        const q = sl(k).g;
        x = q.x + (o === 'v' && g.sl === 2 ? q.dx : 0);
        y = o === 'v' ? 0.88 : o === 'u' ? (g.k === 'lp' ? 1.34 : 1.8) : slab(q, g).y + 0.4;
        z = (q.z ?? RZ) - (o === 'v' ? 0.3 : 0.2);
      }
      l.rotation.x = -0.75;
      l.position.set(x, y, z);
      tags.add(l);
    }
    let lo = false,
      hi = false;
    for (const s in mk) {
      const ok = !!sel && !why(s, sel);
      mk[s].visible = ok;
      if (isX(s) && (ok || S.cards[s])) PT().indexOf(s) < 9 ? (lo = true) : (hi = true);
    }
    rigs[0].visible = lo || hi;
    rigs[1].visible = hi;
    const wd = lo || hi ? (hi ? 2 : 1) : 0;
    if (wd !== wide) {
      wide = wd;
      view(camMode);
    }
    dirty = true;
  };
  const col = () => {
    sc.background = new T.Color(getComputedStyle(st).backgroundColor);
    dirty = true;
  };
  new MutationObserver(col).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', col);
  const view = (c) => {
    camMode = c;
    const k =
        Math.max(1, (wide ? 2.05 : 1.25) / cam.aspect) * (wide && c !== 'top' ? 1.22 : 1) * (sv().u > 3 ? 1.1 : 1),
      tx = wide ? 2.55 : 0;
    oc.target.set(tx, (wide ? 0.6 : 0.3) + (sv().u > 3 ? 0.35 : 0), c === 'iso' ? 0.6 : 0);
    const p = { iso: [-4.9, 7.6, 10.2], top: [0, 17, 0.4], rear: [1.2, 4, 11] }[c];
    cam.position.set(tx + p[0] * k, p[1] * k, p[2] * k);
    oc.update();
    dirty = true;
  };
  $('cam').onclick = (e) => {
    const b = e.target.closest('button');
    b && view(b.dataset.c);
  };
  const size = () => {
    const w = st.clientWidth,
      h = st.clientHeight;
    R.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    dirty = true;
  };
  const ro = new ResizeObserver(size);
  ro.observe(st);
  size();
  col();
  view('iso');
  oc.addEventListener('change', () => (dirty = true));

  const rc = new T.Raycaster(),
    pt = new T.Vector2();
  const pick = (e) => {
    const b = R.domElement.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return null;
    pt.set(((e.clientX - b.left) / b.width) * 2 - 1, (-(e.clientY - b.top) / b.height) * 2 + 1);
    rc.setFromCamera(pt, cam);
    const L = rc.intersectObjects(root.children, true).filter((i) => {
      for (let o = i.object; o; o = o.parent) if (!o.visible) return false;
      return i.object.userData.hit;
    });
    return ((sel && L.find((i) => i.object.userData.hit.k === 'slot')) || L[0])?.object.userData.hit || null;
  };
  const doHit = (h) => {
    if (!h) return;
    if (h.k === 'slot') hitSlot(h.s);
    else if (h.k === 'card') pull(h.s);
    else if (h.k === 'riser') riser(h.id);
    else if (h.k === 'psu')
      S.psuN > 1
        ? act(() => {
            S.psuN--;
          })
        : toast("The last PSU can't be removed.");
    else if (h.k === 'cpu')
      h.i && sv().cpuMin < 2
        ? act(() => {
            S.cpuN = 1;
            fixup();
          })
        : toast(sv().cpuMin > 1 ? 'This server needs both CPUs.' : "CPU1 can't be removed.");
    else if (h.k === 'ram') toast(h.n + '. Change it below.');
  };
  let dn = null;
  R.domElement.addEventListener('pointerdown', (e) => (dn = [e.clientX, e.clientY]));
  R.domElement.addEventListener('pointerup', (e) => {
    if (dn && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 6) doHit(pick(e));
    dn = null;
  });
  const tip = $('tip');
  R.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || e.buttons) return (tip.style.display = 'none');
    const h = pick(e),
      b = st.getBoundingClientRect();
    R.domElement.style.cursor = h ? 'pointer' : 'grab';
    if (!h) return (tip.style.display = 'none');
    tip.textContent = h.n + (h.k === 'slot' ? ': install here' : h.k === 'ram' ? '' : ': click to remove');
    tip.style.display = 'block';
    tip.style.left = Math.min(e.clientX - b.left + 14, b.width - 210) + 'px';
    tip.style.top = e.clientY - b.top + 14 + 'px';
  });
  R.domElement.addEventListener('pointerleave', () => (tip.style.display = 'none'));

  let dg = null;
  $('tray').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button');
    if (b && e.pointerType === 'mouse') dg = { id: b.dataset.g, x: e.clientX, y: e.clientY, on: 0 };
  });
  addEventListener('pointermove', (e) => {
    if (dg && !dg.on && Math.hypot(e.clientX - dg.x, e.clientY - dg.y) > 10) {
      dg.on = 1;
      sel = dg.id;
      draw();
      document.body.style.cursor = 'grabbing';
    }
  });
  addEventListener('pointerup', (e) => {
    if (dg && dg.on) {
      document.body.style.cursor = '';
      const h = pick(e);
      if (h && h.k === 'slot') hitSlot(h.s);
      else if (e.target === R.domElement) toast('Drop it on a glowing orange slot.');
    }
    dg = null;
  });
  let last = performance.now();
  function loop(n) {
    const d = Math.min(0.05, (n - last) / 1000);
    last = n;
    if (ease.length) {
      for (const a of ease) {
        a.t = Math.min(1, a.t + d * 2.4);
        const u = 1 - (1 - a.t) ** 3;
        a.o.position.y = a.a + (a.b - a.a) * u;
        a.o.position.z = (a.z0 || 0) + (a.z - (a.z0 || 0)) * u;
        if (a.t === 1 && a.out) {
          root.remove(a.o);
          kill(a.o);
        }
      }
      ease = ease.filter((a) => a.t < 1);
      dirty = true;
    }
    if (dirty) {
      dirty = false;
      R.render(sc, cam);
    }
    requestAnimationFrame(loop);
  }
  document.fonts
    .load('600 40px Geist')
    .catch(() => {})
    .then(() => {
      for (const [k, o] of live) {
        root.remove(o);
        kill(o);
      }
      live.clear();
      first = true;
      sync();
    });
  requestAnimationFrame(loop);
}
