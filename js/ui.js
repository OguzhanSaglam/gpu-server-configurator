const MODK = ['dgb', 'ctx', 'kv', 'cp', 'ca', 'cl', 'ck', 'ct', 'q', 'm', 'kvl', 'fill', 'ng', 'nq', 'off', 'gl', 'qg'];
function presets() {
  const v = sv(),
    fromPRE = v.slots === RXS,
    L = fromPRE
      ? Object.entries(PRE)
          .filter(([k]) => v.own || !/Empty|External/.test(k))
          .map(([k, o]) => [k, o])
      : [];
  if (!v.own) L.unshift(['Empty chassis', {}]);
  if (!fromPRE) {
    for (const [c, t] of [
      ['v100', 'V100 32GB'],
      ['mi50', 'MI50 32GB'],
      ['p40', 'P40'],
    ])
      L.push([v.dw + '× ' + t, { fill: c }]);
    if (v.sw > v.dw) L.push([v.sw + '× T4', { fill: 't4' }]);
    if (v.u > 3) L.push([v.dw + '× RTX 3090', { fill: 'r3090' }]);
  }
  $('presets').innerHTML = L.map(([k], i) => `<button data-i="${i}">${k}</button>`).join('');
  $('presets').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const o = L[b.dataset.i][1];
    act(() => {
      const keep = {};
      for (const k of MODK) keep[k] = S[k];
      const id = S.sv;
      S = { ...copy(base), ...hw(id), ...keep, use: null };
      if (o.fill) {
        fillAll(o.fill);
        while (S.pl > 60 && power().P > (power().red || power().cap)) S.pl -= 10;
      } else S = { ...S, ...copy(o) };
    });
  };
}
$('srv').innerHTML = [...new Set(Object.values(SV).map((v) => v.b))]
  .map(
    (b) =>
      `<optgroup label="${b}">${Object.values(SV)
        .filter((v) => v.b === b)
        .map((v) => `<option value="${v.id}">${v.b} ${v.n}</option>`)
        .join('')}</optgroup>`,
  )
  .join('');

function setServer(i) {
  if (i === S.sv) return;
  let out = 0,
    left = 0,
    n = 0;
  act(() => {
    const c = Object.entries(S.cards);
    Object.assign(S, copy(hw(i)), { use: null, jobs: S.jobs.map((o) => ({ ...o, use: null })) });
    for (const [k, id] of c)
      if (!isX(k)) {
        if (autoPlace(id)) n++;
        else if (outPlace(id)) out++;
        else left++;
      }
    for (const [k, id] of c) if (isX(k)) outPlace(id) ? out++ : left++;
  });
  toast(
    SV[i].n + (n ? `: ${n} moved inside` : '') + (out ? `, ${out} outside` : '') + (left ? `, ${left} didn't fit` : ''),
  );
}
$('srv').onchange = (e) => setServer(e.target.value);
let shown = '';
function serverUI() {
  const v = sv();
  if (shown === S.sv) return;
  shown = S.sv;
  presets();
  tray();
  $('srv').value = S.sv;
  $('cpu').innerHTML = v.cl.map((c, i) => `<option value="${i}">${c[0]}, ${c[1]}c ${c[2]}W</option>`).join('');
  $('cpuN').innerHTML = [1, 2]
    .filter((n) => n >= v.cpuMin && n <= v.cpuMax)
    .map((n) => `<option>${n}</option>`)
    .join('');
  $('dimm').innerHTML = v.dps.map((n) => `<option>${n}</option>`).join('');
  $('psu').innerHTML = v.psus.map((n) => `<option value="${n}">${n} W</option>`).join('');
  $('psuN').innerHTML = Array.from({ length: v.psuMax }, (_, i) => `<option>${i + 1}</option>`).join('');
  $('ris').innerHTML = v.risers.map((q) => `<button class="tog" data-r="${q.id}"></button>`).join('');
  $('base2').innerHTML = v.bi
    .map(
      (x) =>
        `<label>${Snm(x)} splitter<select id="sp${x}" data-x="${x}"><option value="1">None, 1×x16</option><option value="2">2×x8</option><option value="4">4×x4</option></select></label>`,
    )
    .join('');
  $('svn').textContent =
    `${v.u}U, PCIe ${v.gen}.0, ${v.cpuMax > 1 ? (v.cpuMin > 1 ? '2 CPUs required' : 'up to 2 CPUs') : 'single CPU'}, ${v.ch} DDR4 channels per CPU. ` +
    (v.info
      ? 'Inside: ' + v.info
      : `Inside: up to ${v.dw} double-wide` + (v.sw > v.dw ? ` or ${v.sw} single-wide` : '') + ' cards') +
    '. ' +
    (v.own
      ? ''
      : v.usd
        ? `Lowest used listing found: $${f(v.usd)}${v.usdN ? ' (' + v.usdN + ')' : ''}.`
        : 'No current price found.');
}
$('ris').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) riser(b.dataset.r);
};
$('base2').onchange = (e) => {
  const s = e.target.dataset.x,
    n = +e.target.value;
  if (n > 1 && extOn(s).some((k) => bif(G[S.cards[k]]))) {
    toast('The Dual B60 already uses this slot as x8+x8.');
    return draw();
  }
  act(() => {
    S.sp[s] = n;
    fixup();
  });
};
const UI = { ff: 'all', fs: 'usd' };
const FF = {
    all: () => 1,
    16: (g) => vt(g) === 16,
    24: (g) => vt(g) >= 24,
    cheap: (g) => g.usd && g.usd < 400,
    old: (g) => g.old || g.roc,
    lp: (g) => g.k === 'lp',
  },
  FS = {
    usd: (g) => g.usd || 1e6,
    gb: (g) => (g.usd ? g.usd / vt(g) : 1e6),
    v: (g) => -vt(g),
    bw: (g) => -g.bw * (g.ef || 0.72),
  };
const best = (v) =>
    Object.entries(G)
      .filter(([, g]) => vt(g) === v && g.usd)
      .sort((a, b) => a[1].usd - b[1].usd)[0][0],
  BEST = { 16: best(16), 24: best(24), 32: best(32) };
const plc = (g) => {
  const v = sv();
  return g.k === 'ext'
    ? v.u > 3 && !bif(g)
      ? 'Inside (blower), outside'
      : 'Outside only'
    : v.slots === RXS
      ? g.k === 'fh'
        ? 'Inside with riser, outside'
        : 'Inside without riser, outside'
      : 'Inside, outside';
};
function tray() {
  const L = Object.entries(G)
    .filter(([, g]) => (FF[UI.ff] || ((x) => (x.b || 'NVIDIA') === UI.ff))(g))
    .sort((a, b) => FS[UI.fs](a[1]) - FS[UI.fs](b[1]));
  $('tray').innerHTML = L.map(
    ([i, g]) =>
      `<button data-g="${i}" aria-pressed="${i === sel}"><i style="background:${g.c}"></i><b>${g.n}</b>${BEST[vt(g)] === i ? `<mark>Cheapest ${vt(g)} GB</mark>` : ''}<span>${g.usd ? '$' + f(g.usd) + ', $' + f(g.usd / vt(g), 1) + '/GB' : 'No price found'}<br>${g.chips ? g.chips + '×\u00a0' : ''}${f(g.bw)}\u00a0GB/s, ${g.w}\u00a0W<br>${plc(g)}</span></button>`,
  ).join('');
}
for (const k of ['ff', 'fs'])
  $(k).onchange = (e) => {
    UI[k] = e.target.value;
    tray();
  };
$('ctx').innerHTML = [4, 8, 16, 32, 64, 128, 256, 512, 1024]
  .map((k) => `<option value="${k * 1024}">${k === 1024 ? '1M' : k + 'K'}</option>`)
  .join('');
$('model').innerHTML = ORD.map((i) => `<option value="${i}">${M[i].n}</option>`).join('');
let tt;
function toast(s) {
  $('toast').textContent = s;
  $('toast').classList.add('on');
  clearTimeout(tt);
  tt = setTimeout(() => $('toast').classList.remove('on'), 3200);
}
function act(fn) {
  const b = copy(S);
  fn();
  if (JSON.stringify(b) !== JSON.stringify(S)) {
    hist.push(b);
    if (hist.length > 60) hist.shift();
  }
  draw();
}
function put(s, id) {
  const e = why(s, id);
  if (e) return toast(e);
  act(() => {
    S.cards[s] = id;
  });
  toast(G[id].n + ' installed: ' + nameOf(s));
}
function pull(s) {
  const n = G[S.cards[s]].n;
  act(() => {
    delete S.cards[s];
  });
  toast(n + ' removed');
}
function fixup() {
  const v = sv();
  S.cpuN = Math.max(v.cpuMin, Math.min(v.cpuMax, S.cpuN));
  for (const q of v.risers) if (q.cpu > S.cpuN) S.r[q.id] = 0;
  for (const k in S.cards) {
    const x = sl(slotOf(k));
    if (!x || x.cpu > S.cpuN || (x.r && !S.r[x.r]) || (isX(k) && (idx(k) >= room(slotOf(k)) || !PT().includes(k))))
      delete S.cards[k];
  }
}
function riser(k) {
  const q = sv().risers.find((x) => x.id === k);
  act(() => {
    if (!S.r[k]) {
      if (q.cpu > S.cpuN) return toast(q.n + ' needs the second CPU.');
      if (q.uses && taken(q.uses)) return toast('The riser uses ' + snm(q.uses) + '. Empty that slot first.');
      S.r[k] = 1;
    } else {
      S.r[k] = 0;
      fixup();
    }
  });
}
$('undo').onclick = () => {
  if (hist.length) {
    S = hist.pop();
    draw();
  }
};
$('clear').onclick = () =>
  act(() => {
    S.cards = {};
  });
$('out').onclick = () => {
  if (!sel) return;
  let k;
  act(() => {
    k = outPlace(sel);
  });
  toast(
    k
      ? G[sel].n + ' installed: ' + nameOf(k)
      : bif(G[sel])
        ? 'No free x16 slot can be split for the ' + G[sel].n + '.'
        : 'No external connections left. Remove a card inside to free one.',
  );
};
$('auto').onclick = () => {
  if (!sel) return;
  const g = G[sel],
    e = g.k === 'ext' && (sv().u < 4 || bif(g));
  if (e) return toast('The ' + g.n + " doesn't fit in the chassis. Install it outside.");
  let s;
  act(() => {
    s = autoPlace(sel);
  });
  toast(s ? g.n + ' installed: ' + snm(s) : 'No suitable free slot left inside.');
};
$('full').onclick = () => {
  if (!sel) return;
  let n;
  act(() => {
    n = fillAll(sel);
  });
  toast(n ? `${n}× ${G[sel].n} installed.` : 'No suitable free slot left inside.');
};
$('tray').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    sel = sel === b.dataset.g ? null : b.dataset.g;
    draw();
  }
};
tray();
for (const k of ['cpu', 'cpuN', 'dimm', 'dgb', 'psu', 'psuN', 'ctx', 'kv', 'fill'])
  $(k).onchange = (e) =>
    act(() => {
      S[k] = +e.target.value;
      fixup();
    });
for (const k of ['kvl', 'ng', 'nq'])
  $(k).onchange = (e) =>
    act(() => {
      S[k] = e.target.value;
    });
$('off').onchange = (e) =>
  act(() => {
    const m = mod(S.m),
      x = run(m, qOf(m));
    if (e.target.value === 'man')
      S.gl = x.mode === 'lay' ? Math.round((x.x || 0) * m.l) : Math.max(0, Math.floor(m.l * Math.min(1, x.V / x.need)));
    S.off = e.target.value;
  });
$('cmp').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    setServer(b.dataset.i);
    $('stage').scrollIntoView({ block: 'center' });
  }
};
$('gl').oninput = (e) => {
  S.gl = +e.target.value;
  draw();
};
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('cmd').textContent);
    $('copy').textContent = 'Copied';
  } catch (e) {
    getSelection().selectAllChildren($('cmd'));
    $('copy').textContent = 'Selected, press Ctrl+C';
  }
  setTimeout(() => ($('copy').textContent = 'Copy'), 1800);
};
$('quant').onchange = (e) =>
  act(() => {
    const m = mod(S.m);
    if (e.target.value === OWN) S.qg = +sizeOf(m, qOf(m)).toFixed(1);
    S.q = e.target.value;
  });
$('model').onchange = (e) =>
  act(() => {
    S.m = +e.target.value;
  });
for (const k of ['cp', 'ca', 'cl', 'ck', 'ct', 'qg'])
  $(k).oninput = (e) => {
    S[k] = +e.target.value;
    draw();
  };
$('pl').oninput = (e) => {
  S.pl = +e.target.value;
  draw();
};
$('quants').onclick = (e) => {
  const b = e.target.closest('button');
  if (b)
    act(() => {
      S.q = b.dataset.i;
    });
};
$('all').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    act(() => {
      S.m = +b.dataset.i;
    });
    $('panel').scrollIntoView({ block: 'start' });
  }
};
$('slots').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) hitSlot(b.dataset.s);
};
function hitSlot(s) {
  if (S.cards[s]) return pull(s);
  if (!sel) return toast('This spot is empty. Pick a card first.');
  put(s, sel);
}
$('jobs').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const a = b.dataset.a;
  act(() => {
    S.jobs[S.j] = pack();
    if (a === 'add') {
      S.jobs.push({ ...pack(), use: null });
      S.j = S.jobs.length - 1;
      Object.assign(S, copy(S.jobs[S.j]));
    } else if (a === 'del') {
      S.jobs.splice(S.j, 1);
      S.j = Math.max(0, S.j - 1);
      Object.assign(S, copy(S.jobs[S.j]));
    } else {
      S.j = +a;
      Object.assign(S, copy(S.jobs[S.j]));
    }
  });
};
$('use').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const k = b.dataset.k;
  act(() => {
    if (k === 'auto') S.use = null;
    else if (k === 'cpu') S.use = [];
    else {
      const u = S.use || [];
      S.use = u.includes(k) ? u.filter((x) => x !== k) : [...u, k];
    }
  });
};
let CJ = {};
function draw() {
  serverUI();
  const { res: jr, all } = jobRuns();
  CJ = {};
  jr.forEach((x, i) => {
    if (x.tps)
      for (const [d] of x.dev) {
        const k = d.split('#')[0];
        (CJ[k] = CJ[k] || new Set()).add(i + 1);
      }
  });
  $('jobs').innerHTML =
    jr
      .map(
        (x, i) =>
          `<button data-a="${i}" aria-pressed="${i === S.j}">${i + 1}. ${x.m.n}<br>${x.q}, ${x.tps ? spd(x.tps) + ' token/s' : "doesn't fit"}</button>`,
      )
      .join('') +
    (jr.length < 6 ? '<button data-a="add">Add model</button>' : '') +
    (jr.length > 1 ? '<button data-a="del">Remove this model</button>' : '');
  $('use').innerHTML =
    `<button data-k="auto" aria-pressed="${!S.use}">Automatic<span>Fastest card with free space</span></button>` +
    Object.keys(S.cards)
      .map((k) => {
        const g = G[S.cards[k]],
          n = g.chips || 1,
          tot = cv(g) * n;
        let u = 0;
        for (let c = 0; c < n; c++) u += all.g[k + '#' + c] || 0;
        return `<button data-k="${k}" aria-pressed="${!!S.use && S.use.includes(k)}">${g.n}, ${nameOf(k)}<span>${f(u, 1)} / ${f(tot, 1)} GB used${CJ[k] ? ', model ' + [...CJ[k]].join(' and ') : ''}</span><span class="t"><i style="width:${Math.min(100, (u / tot) * 100)}%"></i></span></button>`;
      })
      .join('') +
    `<button data-k="cpu" aria-pressed="${!!S.use && !S.use.length}">CPU and RAM only<span>${f(all.ram, 1)} / ${f(ram())} GB RAM used by models</span></button>`;
  const gs = rig(),
    m = mod(S.m),
    q = qOf(m),
    r = run(m, q),
    c0 = ctxOf(m);
  const av0 = avail(m);
  $('quant').innerHTML = [...av0, OWN]
    .map(
      (x) =>
        `<option value="${x}">${x === OWN ? 'Custom: enter the file size' : x + (m.gb && m.gb.MXFP4 && x === 'MXFP4' ? ' (original)' : '') + ', ' + (pub(m, x) ? '' : '~') + f(sizeOf(m, x), 1) + ' GB'}</option>`,
    )
    .join('');
  $('quant').value = q;
  $('qgw').style.display = q === OWN ? '' : 'none';
  const bp = (sizeOf(m, q) * 8) / m.p;
  $('qn').textContent =
    `~${f(bp, 1)} bits per weight. ` +
    (bp < 2.6
      ? 'Very low: clear quality loss.'
      : bp < 3.8
        ? 'Low: more mistakes in code and reasoning.'
        : bp < 5.2
          ? 'Balanced: a good starting point for speed and quality.'
          : bp < 9
            ? 'High: very little loss.'
            : 'Nearly lossless, but takes a lot of space.') +
    (m.gb && !pub(m, q) && q !== OWN ? ' The size is an estimate and this build may not be published.' : '');
  $('mname').textContent = m.n + ', ' + q + ', ' + kn(c0) + ' context';
  $('big').innerHTML = r.tps ? spd(r.tps) + '<small>token/s</small>' : "Doesn't fit";
  const tm = (x) => (x < 90 ? f(Math.max(1, x)) + ' s' : x < 5400 ? f(x / 60) + ' min' : f(x / 3600, 1) + ' h');
  $('where').textContent = r.tps
    ? `${word(r)}. Prompt processing is roughly ${f(+r.pp.toPrecision(2))} token/s` +
      (S.fill
        ? `; the first read of a ${kn((c0 * S.fill) / 100)} context takes ~${tm((c0 * S.fill) / 100 / r.pp)}.`
        : '.')
    : r.no
      ? `Needs ${f(r.need)} GB, but only ${f(Math.max(0, r.V))} GB of VRAM is free. It can load if you let it use RAM.`
      : `Needs ${f(r.need)} GB. The ${f(r.rm)} GB that doesn't fit in VRAM is too much for ${f(ram())} GB of RAM once the system's share is counted.`;
  const mt = Math.max(r.V + r.rm, r.need) || 1,
    tin = r.T && S.ng === 'vram' && r.dev.length ? r.T : 0,
    wd = (x) => `width:${(x / mt) * 100}%`,
    moeM = r.mode === 'moe',
    onL = Math.round(r.x * m.l);
  $('mem').innerHTML =
    `<i style="${wd(r.wg)};background:var(--ink)"></i><i style="${wd(r.kg)};background:var(--hot)"></i><i style="${wd(tin)};background:var(--mid)"></i><i class="rm" style="${wd(r.rm)}"></i>`;
  $('memt').textContent =
    `On the cards: weights ${f(r.wg, 1)} GB, KV ${f(r.kg, r.kg < 1 ? 2 : 1)} GB (orange)${tin ? `, N-gram ${f(tin, 1)} GB (gray)` : ''}. In RAM: ${f(r.rm, 1)} GB (striped). ` +
    (r.no
      ? ''
      : moeM
        ? `The experts of ${m.l - onL} layers run from RAM; attention and KV stay on the card.`
        : onL === m.l
          ? 'All layers are on the cards.'
          : `${onL} layers run on the cards and ${m.l - onL} from RAM.`) +
    (r.T && S.ng === 'disk' ? ` The N-gram table (${f(r.T, 1)} GB) is on disk.` : '');
  $('glw').style.display = S.off === 'man' ? '' : 'none';
  $('gl').max = m.l;
  $('gl').value = Math.min(S.gl, m.l);
  $('glt').textContent =
    `${Math.min(S.gl, m.l)} layers on the cards, ${m.l - Math.min(S.gl, m.l)} in RAM` +
    (r.lim ? `. At most ${onL} fit, so the estimate uses that.` : '');
  const kq = { 0.53: 'q8_0', 0.344: 'q5_0', 0.281: 'q4_0' }[S.kv];
  $('cmd').textContent = [
    'llama-server -m model' + (q === OWN ? '' : '-' + q) + '.gguf',
    '-c ' + c0,
    '-ngl ' + (moeM || onL === m.l ? 999 : onL),
  ]
    .concat(
      moeM ? ['--n-cpu-moe ' + (m.l - onL)] : [],
      kq ? ['-fa on -ctk ' + kq + ' -ctv ' + kq] : [],
      S.kvl === 'ram' ? ['--no-kv-offload'] : [],
      S.m === 11 && S.ng !== 'vram' ? ['-ot per_layer_token_embd=CPU'] : [],
      r.cpu > 0 ? ['-t ' + cpuS()[1] * S.cpuN, S.cpuN > 1 ? '--numa distribute' : ''] : [],
    )
    .filter(Boolean)
    .join(' \\\n  ');
  const tops = gs.reduce((a, g) => a + g.tops * (g.chips || 1), 0),
    v = gs.reduce((a, g) => a + g.v * (g.chips || 1), 0);
  const V = sv(),
    rn = V.risers.filter((q) => S.r[q.id]).length,
    known =
      gs.filter((g) => g.usd).reduce((a, g) => a + g.usd, 0) +
      V.risers.reduce((a, q) => a + (S.r[q.id] ? q.usd || 0 : 0), 0) +
      (V.usd || 0),
    unk = gs.filter((g) => !g.usd).length;
  $('kp').innerHTML = [
    [f(tops), 'total TOPS, INT8 equivalent'],
    [f(v) + ' GB', 'total VRAM'],
    [f(ram()) + ' GB', `RAM, ~${f(rbw() * S.cpuN)} GB/s theoretical`],
    [
      known ? '$' + f(known) : unk ? '?' : '$0',
      (V.usd ? 'server and cards' : V.own ? 'cards and risers' : 'cards, without the server') +
        (unk ? `, ${unk} without a price` : ''),
    ],
  ]
    .map((x) => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`)
    .join('');
  $('mini').innerHTML = `<b>${r.tps ? spd(r.tps) + ' token/s' : "Doesn't fit"}</b>${f(tops)} TOPS, ${f(v)} GB VRAM`;
  const av = q === OWN ? [...av0, OWN].sort((a, b) => QB[a] - QB[b]) : av0,
    rs = av.map((x) => run(m, x)),
    mx = Math.max(1, ...rs.map((x) => x.tps));
  $('quants').innerHTML =
    av
      .map(
        (x, i) =>
          `<button class="q" data-i="${x}" aria-pressed="${x === q}"><span>${x}</span><span><span class="t"><i class="${rs[i].cpu ? 'mix' : ''}" style="width:${bar(rs[i].tps, mx)}%"></i></span><em>${f(rs[i].W, 1)} GB, ${low(word(rs[i]))}</em></span><span>${spd(rs[i].tps)}</span></button>`,
      )
      .join('') +
    (m.gb && m.gb.MXFP4
      ? '<p class="note">The original weights are already 4-bit (MXFP4), so a larger quant adds no quality.</p>'
      : '');
  $('alln').textContent =
    `Token/s, ${S.q === OWN ? '~' + f(QB[OWN], 1) + ' bits' : S.q} or the closest quant for each model, ${kn(S.ctx)} context or the model's limit if lower. Gray bar: partly running from RAM.`;
  const ar = M.map((_, i) => run(mod(i), qOf(mod(i)))),
    am = Math.max(1, ...ar.map((x) => x.tps));
  $('all').innerHTML = ORD.map((i) => [ar[i], i])
    .map(
      ([x, i]) =>
        `<button class="q" data-i="${i}" aria-pressed="${i === S.m}"><span>${M[i].n}</span><span><span class="t"><i class="${x.cpu ? 'mix' : ''}" style="width:${bar(x.tps, am)}%"></i></span><em>${qOf(mod(i))}, ${f(x.W)} GB, ${low(word(x))}</em></span><span>${spd(x.tps)}</span></button>`,
    )
    .join('');

  const cid = sel || S.cards[Object.keys(S.cards).find((k) => !isX(k))] || Object.values(S.cards)[0] || 'v100',
    keepS = S,
    keepU = USED;
  USED = { g: {}, ram: 0 };
  const cmp = Object.keys(SV).map((i) => {
    S = { ...copy(keepS), ...copy(hw(i)), use: null };
    const n = fillAll(cid),
      mm = mod(S.m),
      x = run(mm, qOf(mm)),
      v = SV[i],
      g = G[cid];
    return { i, v, n, V: n * vt(g), x, usd: v.usd && g.usd ? v.usd + n * g.usd : 0 };
  });
  S = keepS;
  USED = keepU;
  qOf(m);
  const cm = Math.max(1, ...cmp.map((x) => x.V));
  $('cmpn').textContent =
    `Each chassis filled with the ${G[cid].n}. Bars show total VRAM; the number on the right is token/s for ${m.n} ${q}. Pick another card above to compare it, or click a row to switch servers.`;
  $('cmp').innerHTML = cmp
    .map(
      (x) =>
        `<button class="q" data-i="${x.i}" aria-pressed="${x.i === S.sv}"><span>${x.v.b} ${x.v.n}</span><span><span class="t"><i style="width:${(x.V / cm) * 100}%"></i></span><em>${x.n ? x.n + (x.n > 1 ? ' cards, ' : ' card, ') + f(x.V) + ' GB' : "doesn't fit inside"}${x.usd ? ', $' + f(x.usd) : ''}, ${low(word(x.x))}</em></span><span>${spd(x.x.tps)}</span></button>`,
    )
    .join('');

  const c = cpuS(),
    { ins, ext, EW, P, cap, red } = power(),
    scale = Math.max(cap, P);
  $('pw').innerHTML =
    `<i style="width:${(P / scale) * 100}%"></i>` +
    (red ? `<u style="left:calc(${(red / scale) * 100}% - 3px)"></u>` : '');
  $('pwt').textContent =
    `About ${f(P)} W of ${f(cap)} W total PSU capacity. ` +
    (red ? `Orange line: limit for redundant operation, ${f(red)} W.` : 'No spare PSU in this setup.') +
    (ext.length
      ? ` External cards draw ${f(EW)} W: use an external PSU of at least ${f(Math.ceil((EW * 1.25) / 50) * 50)} W.`
      : '');
  $('plv').textContent = S.pl + '%';
  const w = [],
    b = (t, x) => w.push([t, x]);
  if (P > cap) b(1, 'Not enough power. Lower the GPU limit, choose a stronger PSU or add one.');
  else if (red && P > red) b(1, 'The load is above the redundant limit: if a PSU fails, the server may shut down.');
  if (V.tdp && c[2] > V.tdp && ins.length)
    b(1, `The ${c[0]} is a ${c[2]} W CPU. With GPUs in this chassis, the CPU limit is ${V.tdp} W for most cards.`);
  if (ins.length && V.w) for (const [t, x] of V.w) b(t, x);
  if (!V.own && V.slots !== RXS && ins.some((g) => g.k === 'lp'))
    b(0, 'Low-profile cards need a full-height bracket in these slots.');
  if (ins.some((g) => g.k === 'ext'))
    b(
      1,
      "Only 2-slot blower versions of RTX and RX gaming cards fit a 4U chassis. Versions with a regular cooler don't fit.",
    );
  if (gs.some((g) => g.old))
    b(
      0,
      "Older Tesla cards (M, P and V series) don't work with vLLM or CUDA 13; use llama.cpp or Ollama. Most take an EPS 8-pin power plug, so don't connect a PCIe 8-pin.",
    );
  if (gs.some((g) => g.kep))
    b(
      1,
      "K80 (Kepler): current CUDA, Ollama and prebuilt llama.cpp releases don't support it. Its speed is only on paper, so don't buy it.",
    );
  if (gs.some((g) => g.pas)) b(0, 'Some cards have no fan: they need an air shroud inside or a blower fan outside.');
  if (gs.length) b(0, 'Above 4G Decoding is often off by default. Turn it on in the BIOS before installing cards.');
  if (V.own && ins.some((g) => g.m5))
    b(0, "The A100 and T4 aren't on the M4 support list, but they are on the list for the related M5.");
  if (V.slots === RXS) {
    const lp = Object.keys(S.cards).filter((k) => !isX(k) && G[S.cards[k]].k === 'lp').length;
    if (lp > 4) b(1, 'More than 4 cards without risers: even the M5 only supports up to 4 T4s.');
    if (lp > 2)
      b(
        0,
        "Fujitsu's M5 limits for 3-4 low-profile cards: ambient up to 28°C, up to 8 drives, no rear drive cage and no risers.",
      );
    else if (lp) b(0, "Fujitsu's M5 limit for low-profile cards: ambient up to 30°C.");
  }
  if (V.slots === RXS && ins.some((g) => !g.cert && !g.m5))
    b(
      0,
      "A card inside isn't on Fujitsu's list: check its length (limit 270 mm), power cable and fan behavior. Some B60s are 271 mm.",
    );
  if (gs.some((g) => g.roc)) b(0, "MI25 and MI50: current ROCm doesn't support them. Use llama.cpp with Vulkan.");
  if (gs.some((g) => g.b === 'Intel'))
    b(0, 'Intel Arc: use a llama.cpp SYCL build for the best speed; Ollama may be slower.');
  if (gs.some(bif) || V.bi.some((n) => S.sp[n] > 1 && extOn(n).length))
    b(
      1,
      V.own
        ? "This needs slot splitting (bifurcation). The M5 BIOS has it, but it isn't confirmed for the M4: check your BIOS before buying."
        : 'This needs slot splitting (bifurcation). Check that the BIOS of this model has it before buying.',
    );
  if (sl('0') && extOn('0').length)
    b(
      1,
      "Card on M.2: Fujitsu only lists SATA SSDs for these sockets. If a socket has no PCIe lanes, the card won't show up at all. Test it with an NVMe SSD and lspci first.",
    );
  if (Object.keys(S.cards).some((k) => isX(k) && lanes(k) === 4))
    b(0, 'An x4 link slows model loading; token speed is barely affected when splitting layers.');
  if (gs.reduce((a, g) => a + (g.chips || 1), 0) > Math.max(4, V.sw || 0))
    b(0, 'With this many GPUs the server may fail to boot (PCIe address space). Add cards one at a time.');
  if (ext.length)
    b(
      0,
      'External cards sit in an open frame with the lid off. Use powered risers and switch the external PSU on together with the server. Risers, frame and PSU are not in the price.',
    );
  if (new Set(gs.map((g) => g.b || 'NVIDIA')).size > 1)
    b(0, 'Cards from different brands: build llama.cpp with Vulkan. It may be slower.');
  if (S.dimm < V.ch)
    b(0, 'Not all ' + V.ch + ' memory channels are filled: models that spill to the CPU will be slower.');
  if (rn && V.slots === RXS)
    b(
      0,
      'The riser must be the double-slot GPU version. The mounting kit and power cable are sold separately and are not in the price.',
    );
  if (Object.values(CJ).some((x) => x.size > 1))
    b(
      0,
      'Several models share a card. The speed shown is for one running alone; it is divided when they run together.',
    );
  if (r.dev.length && r.cpu > 0 && r.tps)
    b(
      0,
      'The rest runs from RAM. To speed it up, add another card, use a smaller quant or fill all ' +
        V.ch +
        ' memory channels.',
    );
  if (S.ctx > m.mx) b(0, `${m.n} supports up to ${kn(m.mx)} of context, so the estimate uses that.`);
  if ([0, 4].includes(S.m) && c0 > 40960) b(0, 'Qwen3 8B and 32B need YaRN above 40K; quality may drop.');
  if (S.kv < 0.5) b(0, 'Q5 and Q4 KV can hurt quality at long context; try Q8 first.');
  if (r.T && S.ng === 'disk') b(0, 'N-gram table on disk: use an NVMe SSD, as SATA is slower.');
  if (S.m === 12) b(0, "Mainline llama.cpp may not run DeepSeek V4.1; Unsloth's fork may be needed.");
  $('warn').innerHTML = w.map((x) => `<li class="${x[0] ? 'bad' : ''}">${x[1]}</li>`).join('');

  for (const k of ['cpu', 'cpuN', 'dimm', 'dgb', 'psu', 'psuN', 'kv', 'pl', 'kvl', 'fill', 'ng', 'nq', 'off'])
    $(k).value = S[k];
  $('off').options[1].disabled = m.a >= m.p * 0.9;
  for (const o of $('ctx').options) o.disabled = +o.value > m.mx;
  $('ctx').value = c0;
  $('ng').disabled = !m.ta;
  $('nq').disabled = !m.tq;
  for (const k of ['cp', 'ca', 'cl', 'ck', 'ct', 'qg']) if (document.activeElement !== $(k)) $(k).value = S[k];
  $('model').value = S.m;
  $('cust').classList.toggle('on', !!M[S.m].cust);
  for (const e of $('ris').children) {
    const q = V.risers.find((x) => x.id === e.dataset.r);
    e.setAttribute('aria-pressed', !!S.r[q.id]);
    e.textContent = q.n + (S.r[q.id] ? ': installed' : ': none');
  }
  for (const x of $('tray').children) x.setAttribute('aria-pressed', x.dataset.g === sel);
  $('auto').disabled = $('out').disabled = $('full').disabled = !sel;
  for (const n of V.bi) $('sp' + n).value = S.sp[n] || 1;
  $('undo').disabled = !hist.length;
  const cell = (k, t) =>
    `<button data-s="${k}" class="${S.cards[k] ? 'full' : ''}">${t}<span>${S.cards[k] ? G[S.cards[k]].n + ' (remove)' : isX(k) ? 'empty' : taken(k) || (sl(k).r && !S.r[sl(k).r] ? 'no riser' : sl(k).cpu > S.cpuN ? 'no second CPU' : 'empty')}</span></button>`;
  $('slots').innerHTML =
    [...V.slots]
      .filter((x) => x.k !== 'm2')
      .sort((a, b) => parseInt(a.id) - parseInt(b.id) || (a.id < b.id ? -1 : 1))
      .map((x) => cell(x.id, `${Snm(x.id)}, CPU${x.cpu}`))
      .join('') +
    PT()
      .filter((k) => {
        const n = slotOf(k),
          x = sl(n);
        return (
          S.cards[k] ||
          (idx(k) < room(n) &&
            x.cpu <= S.cpuN &&
            !(x.r && !S.r[x.r]) &&
            (extOn(n).length || !taken(n)) &&
            (sel || V.slots.length < 9))
        );
      })
      .map((k) => cell(k, nameOf(k)))
      .join('');
  try {
    localStorage.setItem('gpu-server-configurator', JSON.stringify(S));
  } catch (e) {}
  if (sync) sync();
}
