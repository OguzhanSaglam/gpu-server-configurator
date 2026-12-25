function mod(i) {
  const m = M[i];
  if (!m.cust) return m;
  const t = +S.ct || 0;
  return {
    n: 'Custom model',
    p: +S.cp || 1,
    a: Math.min(+S.ca || 1, +S.cp || 1),
    l: +S.cl || 32,
    kv: +S.ck || 1,
    mx: M1,
    ta: t ? () => t : null,
    tq: null,
  };
}
const cv = (g) => g.v * 1.0737 - (g.v > 8 ? 0.8 : 0.5);

const OWN = 'Custom size',
  near = (L, b) => L.reduce((x, y) => (Math.abs(QB[y] - b) < Math.abs(QB[x] - b) ? y : x));
const avail = (m) => QL.map((q) => q[0]).filter((q) => (m.gb && m.gb.MXFP4 ? QB[q] <= QB.MXFP4 : q !== 'MXFP4'));
const pub = (m, q) => !!(m.gb && m.gb[q]);
const sizeOf = (m, q) => {
  if (q === OWN) return +S.qg || 1;
  if (!m.gb) return (m.p * QB[q]) / 8;
  if (m.gb[q]) return m.gb[q];
  const k = near(Object.keys(m.gb), QB[q]);
  return (m.gb[k] * QB[q]) / QB[k];
};
const qOf = (m) => {
  const a = avail(m);
  if (S.q === OWN) {
    const c = mod(S.m);
    QB[OWN] = Math.max(0.5, ((+S.qg || 1) * 8) / c.p);
    if (c.n === m.n) return OWN;
  }
  return a.includes(S.q) ? S.q : near(a, QB[S.q] || 4.85);
};
const ctxOf = (m) => Math.min(S.ctx, m.mx);
const kn = (c) => (c >= M1 ? '1M' : f(c / 1024) + 'K');
const rig = () => Object.values(S.cards).map((i) => G[i]);
const ram = () => S.cpuN * S.dimm * S.dgb;
const rbw = () => (Math.min(sv().ch, S.dimm) * 8 * cpuS()[3]) / 1000;
const cbw = () => {
  const c = cpuS(),
    one = rbw();
  return Math.min(one * 0.55, c[1] * 5) * (S.cpuN > 1 ? 1.35 : 1);
};
const plf = (g) => (S.pl >= 60 ? 1 - ((100 - S.pl) / 100) * 0.15 : 0.94 - ((60 - S.pl) / 100) * 0.9);

const JF = ['m', 'q', 'ctx', 'kv', 'kvl', 'fill', 'ng', 'nq', 'cp', 'ca', 'cl', 'ck', 'ct', 'qg', 'off', 'gl', 'use'];
const pack = () => {
  const o = {};
  for (const k of JF) o[k] = S[k];
  return copy(o);
};
let USED = { g: {}, ram: 0 };
function jobRuns() {
  S.j = Math.min(S.j, Math.max(0, S.jobs.length - 1));
  S.jobs[S.j] = pack();
  for (const o of S.jobs)
    if (o.use && o.use.length) {
      o.use = o.use.filter((k) => S.cards[k]);
      if (!o.use.length) o.use = null;
    }
  S.use = S.jobs[S.j].use;
  const me = pack(),
    res = [];
  USED = { g: {}, ram: 0 };
  let mine;
  S.jobs.forEach((o, i) => {
    Object.assign(S, copy(o));
    if (i === S.j) mine = copy(USED);
    const m = mod(S.m),
      q = qOf(m),
      x = run(m, q);
    res.push({ ...x, m, q });
    if (x.tps) {
      for (const [k, g] of x.dev) USED.g[k] = (USED.g[k] || 0) + g;
      USED.ram += x.rm;
    }
  });
  Object.assign(S, me);
  const all = USED;
  USED = mine;
  return { res, all };
}
function run(m, q) {
  const W = sizeOf(m, q),
    T = m.ta ? (S.nq === 'auto' || !m.tq ? m.ta(q) : m.tq[S.nq]) : 0,
    K = (m.kv * ctxOf(m) * 1.024 * S.kv) / 1e6;
  const kr = S.kvl === 'ram',
    tv = T && S.ng === 'vram' ? T : 0,
    tr = T && S.ng === 'ram' ? T : 0,
    rd = m.spa ? 0 : (K * S.fill) / 100;
  const moe = m.a < m.p * 0.9,
    A = m.ap || m.a,
    act = (W * m.a) / m.p,
    need = W + (kr ? 0 : K) + tv;
  const gs = Object.keys(S.cards)
      .filter((k) => !S.use || S.use.includes(k))
      .flatMap((k) => {
        const g = G[S.cards[k]];
        return Array.from({ length: g.chips || 1 }, (_, c) => ({
          g,
          id: k + '#' + c,
          v: cv(g) - (USED.g[k + '#' + c] ? USED.g[k + '#' + c] + 0.3 : 0),
          b: g.bw * (g.ef || 0.72) * plf(g),
        }));
      })
      .filter((x) => x.v > 0.5)
      .sort((x, y) => y.b - x.b),
    V = gs.reduce((s, x) => s + x.v, 0);

  const Kg = kr ? 0 : K,
    L = W + Kg,
    Tg = tv <= V ? tv : 0,
    tx = tv - Tg,
    all = V >= need,
    NE = 0.07,
    AE = 0.6;
  const plan = (mode, x) => {
    let load, wg, kg, gb, cb, cs;
    if (mode === 'moe') {
      wg = W * (NE + (1 - NE) * x);
      kg = Kg;
      load = wg + kg + Tg;
      cs = (1 - NE) * (1 - x);
      cb = act * AE * (1 - x);
      gb = act - cb + (kr ? 0 : rd);
    } else {
      wg = W * x;
      kg = Kg * x;
      load = wg + kg + (x ? Tg : 0);
      cs = 1 - x;
      cb = (act + (kr ? 0 : rd)) * (1 - x);
      gb = (act + (kr ? 0 : rd)) * x;
    }
    const rm = Math.max(0, L - wg - kg) + (kr ? K : 0) + tr + tx + (x || mode === 'moe' ? 0 : Tg);
    const o = { W, K, T, need, V, rm, cpu: cs, wg, kg, mode, x, on: 0, dev: [] };
    if (rm > 0.01 && rm + USED.ram + 8 > ram()) return { ...o, tps: 0 };
    let on = [];
    if (load > 0) {
      const one = gs.find((g) => g.v >= load);
      let u = one ? [one] : [],
        sv = 0;
      if (!one)
        for (const g of gs) {
          u.push(g);
          sv += g.v;
          if (sv >= load) break;
        }
      const uv = u.reduce((a, g) => a + g.v, 0);
      on = u.map((g) => [g, g.v / uv]);
    }
    let t = 1.5 + Math.max(0, on.length - 1) * 0.5 + (T && S.ng === 'disk' ? 0.4 : 0),
      pt = 0;
    for (const [g, z] of on) {
      t += ((gb * z) / g.b) * 1000 + (moe ? m.l * g.g.ov * z * (1 - cs) : 0);
      pt += ((1 - cs) * z * 2 * A) / (g.g.pp * (moe ? 0.35 : 1) * plf(g.g));
    }
    if (cs > 1e-6)
      ((t += (cb / cbw()) * 1000 + (moe ? m.l * 0.15 * cs : 0)), (pt += (cs * 2 * A) / (cpuS()[1] * S.cpuN * 0.035)));
    if (kr) t += (rd / cbw()) * 1000 + m.l * 0.08;
    return { ...o, on: on.length, dev: on.map(([g, z]) => [g.id, z * load]), tps: 1000 / t, pp: 1000 / pt };
  };
  if (S.off === 'man') {
    const w = Math.min(1, S.gl / m.l),
      mx = Math.max(0, Math.min(1, (V - Tg) / L)),
      x = Math.min(w, mx < 1 ? Math.floor(mx * m.l) / m.l : 1);
    return { ...plan('lay', x), lim: w > x + 1e-6 };
  }
  if (all) return plan('lay', 1);
  if (S.off === 'none') return { ...plan('lay', 0), tps: 0, dev: [], no: 1 };
  const x = Math.floor(Math.max(0, (V - Tg) / L) * m.l) / m.l,
    F = W * NE + Kg + Tg,
    a = plan('lay', x);
  if (!moe || V <= F) return a;
  const e = plan('moe', Math.floor(((V - F) / (W * (1 - NE))) * m.l) / m.l);
  return S.off === 'moe' || e.tps > a.tps ? e : a;
}

const word = (r) =>
  !r.tps
    ? "Doesn't fit"
    : r.cpu === 1
      ? 'Entirely on CPU'
      : r.cpu > 0
        ? Math.max(1, Math.round(r.cpu * 100)) + '% in RAM'
        : r.on > 1
          ? 'Split across ' + r.on + ' GPUs'
          : 'On one GPU';
const low = (s) => s[0].toLowerCase() + s.slice(1);
const spd = (t) => (t ? '~' + f(t, t < 10 ? 1 : 0) : 'none');
const bar = (t, mx) => (t ? Math.max(2, (t / mx) * 100) : 0);
