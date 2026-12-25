G.a4000.one = 1;
const dual = (g) => (g.k === 'lp' ? g.sl === 2 : !g.one);

const SKL = [
    ['Bronze 3106', 8, 85, 2133],
    ['Silver 4114', 10, 85, 2400],
    ['Gold 6130', 16, 125, 2666],
    ['Gold 6148', 20, 150, 2666],
    ['Platinum 8180', 28, 205, 2666],
  ],
  CLX = [
    ['Silver 4210', 10, 85, 2400],
    ['Gold 5218', 16, 125, 2666],
    ['Gold 6248', 20, 150, 2933],
    ['Gold 6248R', 24, 205, 2933],
    ['Platinum 8280', 28, 205, 2933],
  ],
  E5 = [
    ['E5-2620 v4', 8, 85, 2133],
    ['E5-2650 v4', 12, 105, 2400],
    ['E5-2680 v4', 14, 120, 2400],
    ['E5-2690 v4', 14, 135, 2400],
    ['E5-2699 v4', 22, 145, 2400],
  ],
  ROME = [
    ['EPYC 7302', 16, 155, 3200],
    ['EPYC 7402', 24, 180, 3200],
    ['EPYC 7502', 32, 180, 3200],
    ['EPYC 7742', 64, 225, 3200],
  ],
  MILAN = [...ROME, ['EPYC 7543', 32, 225, 3200], ['EPYC 7763', 64, 280, 3200]];

const RXS = [
  { id: '1', k: 'lp', cpu: 1, ln: 8, one: 1, g: { o: 'v', x: -0.33 } },
  { id: '2', k: 'lp', cpu: 1, ln: 8, cov: '1', g: { o: 'v', x: -0.13, dx: -0.1 } },
  { id: '3', k: 'lp', cpu: 1, ln: 16, cov: '2', by: 'rr', g: { o: 'v', x: 0.07, dx: -0.1 } },
  { id: '4', k: 'fh', cpu: 1, ln: 16, r: 'rr', g: { o: 'h', x: 0.725, y: 0.42, yd: 0.42 } },
  { id: '7', k: 'lp', cpu: 2, ln: 8, one: 1, g: { o: 'v', x: -0.53 } },
  { id: '8', k: 'lp', cpu: 2, ln: 16, cov: '7', g: { o: 'v', x: -0.73, dx: 0.1 } },
  { id: '9', k: 'lp', cpu: 2, ln: 16, cov: '8', by: 'rl', g: { o: 'v', x: -0.93, dx: 0.1 } },
  { id: '10', k: 'fh', cpu: 2, ln: 16, r: 'rl', g: { o: 'h', x: -1.585, y: 0.42, yd: 0.42 } },
  { id: '0', k: 'm2', cpu: 1, ln: 4, g: { o: 'm' } },
];
const RXR = [
  { id: 'rr', n: 'Right riser', cpu: 1, uses: '3', usd: 161 },
  { id: 'rl', n: 'Left riser', cpu: 2, uses: '9', usd: 161 },
];
const RXP = [
  'x3-0',
  'x9-0',
  'x8-0',
  'x2-0',
  'x7-0',
  'x1-0',
  'x0-0',
  'x0-1',
  'x3-1',
  'x9-1',
  'x8-1',
  'x3-2',
  'x9-2',
  'x8-2',
  'x3-3',
  'x9-3',
  'x8-3',
];

function bays(list) {
  const X = list.length > 2 ? [-1.62, -0.5, 0.62] : [-1.58, 0.55],
    o = [];
  'abc'.split('').forEach((c, j) =>
    list.forEach(([nm, cpu, n], i) => {
      if (j < n) {
        const y = 0.42 + (j - (n - 1) / 2) * 0.24;
        o.push({
          id: i + 1 + c,
          nm: 'slot ' + nm + (j ? ', row ' + (j + 1) : ''),
          k: 'fh',
          cpu,
          ln: j ? 8 : 16,
          cov: j ? 0 : i + 1 + 'b',
          one: j ? 1 : 0,
          r: 'r' + (i + 1),
          g: { o: 'h', x: X[i], y, yd: n > 1 ? y + 0.12 : y },
        });
      }
    }),
  );
  return {
    slots: o,
    risers: list.map(([nm, cpu], i) => ({ id: 'r' + (i + 1), n: 'Riser ' + (i + 1), cpu, x: X[i] })),
    bi: list.length < 4 ? list.map((_, i) => i + 1 + 'a') : [],
  };
}

const grid = (xs, rows, split, z = [3.8]) => {
  const o = [];
  let n = 0;
  for (const zz of z)
    for (const x of xs)
      for (let j = 0; j < rows; j++) {
        n++;
        const y = 0.22 + j * 0.42,
          half = zz === z[0] && x < 0 ? 2 : 1,
          cpu = z.length > 1 ? 1 : x < 0 ? 2 : 1;
        o.push({
          id: n + 'a',
          nm: 'GPU ' + n,
          k: 'fh',
          cpu,
          ln: 16,
          cov: split ? n + 'b' : 0,
          g: { o: 'h', x, y: split ? y - 0.09 : y, yd: y, z: zz },
        });
        if (split)
          o.push({
            id: n + 'b',
            nm: 'GPU ' + n + ', row 2',
            k: 'fh',
            cpu,
            ln: 8,
            one: 1,
            g: { o: 'h', x, y: y + 0.09, yd: y, z: zz },
          });
      }
  return o.sort((a, b) => (a.id.at(-1) < b.id.at(-1) ? -1 : a.id.at(-1) > b.id.at(-1) ? 1 : 0));
};
const row8 = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1 + 'a',
  nm: 'GPU ' + (i + 1),
  k: 'fh',
  cpu: i < 4 ? 2 : 1,
  ln: 16,
  g: { o: 'u', x: -1.86 + i * 0.53, y: 1.08 },
}));
const SV = {
  rx: {
    b: 'Fujitsu',
    n: 'PRIMERGY RX2540 M4',
    u: 2,
    gen: 3,
    cl: SKL,
    ch: 6,
    dpm: 12,
    dps: [2, 4, 6, 12],
    psus: [800, 1200],
    psuMax: 2,
    idle: 130,
    tdp: 150,
    slots: RXS,
    risers: RXR,
    ports: RXP,
    bi: ['3', '8', '9'],
    own: 1,
    info: 'up to 2 double-wide cards, plus low-profile slots without a riser',
  },
  rx5: {
    b: 'Fujitsu',
    n: 'PRIMERGY RX2540 M5',
    u: 2,
    gen: 3,
    cl: CLX,
    ch: 6,
    dpm: 12,
    dps: [2, 4, 6, 12],
    psus: [800, 1200],
    psuMax: 2,
    idle: 130,
    tdp: 165,
    slots: RXS,
    risers: RXR,
    ports: RXP,
    bi: ['3', '8', '9'],
    info: 'up to 2 double-wide cards or 4 T4s',
  },
  r730: {
    b: 'Dell',
    n: 'PowerEdge R730',
    u: 2,
    gen: 3,
    cl: E5,
    ch: 4,
    dpm: 12,
    dps: [2, 4, 8, 12],
    psus: [750, 1100],
    psuD: 1100,
    psuMax: 2,
    idle: 130,
    tdp: 135,
    dw: 2,
    sw: 4,
    usd: 130,
    ...bays([
      ['4', 2, 2],
      ['6', 1, 2],
    ]),
    w: [
      [0, 'Dell: with GPUs installed, CPUs up to 135 W, ambient up to 30°C, and all cards must be the same model.'],
      [
        0,
        'Needs redundant 1100 W PSUs and the GPU kit. Two double-wide cards need the single-x16 version of Riser 3. The R730xd does not support GPUs.',
      ],
    ],
  },
  r740: {
    b: 'Dell',
    n: 'PowerEdge R740',
    u: 2,
    gen: 3,
    cl: [...SKL, ...CLX],
    ch: 6,
    dpm: 12,
    dps: [2, 4, 6, 12],
    psus: [750, 1100, 1600, 2000],
    psuD: 1600,
    psuMax: 2,
    idle: 140,
    dw: 3,
    sw: 6,
    usd: 910,
    ...bays([
      ['1', 1, 2],
      ['4', 2, 2],
      ['8', 2, 2],
    ]),
    w: [
      [
        0,
        'Needs the Dell GPU kit: air shroud, 6 high-performance fans, 1U heatsinks, risers and power cables. PSUs of at least 1100 W in non-redundant mode.',
      ],
      [0, 'All cards must be the same model. With CPUs above 150 W, ambient up to 30°C.'],
    ],
  },
  r7525: {
    b: 'Dell',
    n: 'PowerEdge R7525',
    u: 2,
    gen: 4,
    cl: MILAN,
    cpuD: 2,
    ch: 8,
    dpm: 16,
    dps: [4, 8, 16],
    psus: [800, 1400, 2400],
    psuD: 2400,
    psuMax: 2,
    idle: 150,
    dw: 3,
    sw: 6,
    ...bays([
      ['2', 1, 2],
      ['5', 2, 2],
      ['7', 2, 2],
    ]),
    w: [
      [
        0,
        'Dell limits six single-wide cards to 75 W each, and its table lists 2 slots for the low-profile T4 and A2. Check the riser configuration for more.',
      ],
    ],
  },
  g9: {
    b: 'HPE',
    n: 'ProLiant DL380 Gen9',
    u: 2,
    gen: 3,
    cl: E5,
    ch: 4,
    dpm: 12,
    dps: [2, 4, 8, 12],
    psus: [800, 1400],
    psuD: 1400,
    psuMax: 2,
    idle: 130,
    dw: 2,
    sw: 3,
    ...bays([
      ['2', 1, 2],
      ['5', 2, 2],
    ]),
    w: [
      [
        0,
        'HPE asks for a 1400 W PSU per card above 150 W. Needs risers 719076-B21 and 719073-B21 and GPU kit 719082-B21.',
      ],
      [0, 'With an NVMe cage, only 1 double-wide card.'],
    ],
  },
  g10: {
    b: 'HPE',
    n: 'ProLiant DL380 Gen10',
    u: 2,
    gen: 3,
    cl: [...SKL, ...CLX],
    ch: 6,
    dpm: 12,
    dps: [2, 4, 6, 12],
    psus: [800, 1600],
    psuD: 1600,
    psuMax: 2,
    idle: 140,
    dw: 3,
    sw: 7,
    usd: 435,
    usdN: 'February 2026 listing',
    ...bays([
      ['2', 1, 3],
      ['5', 2, 3],
      ['8', 2, 2],
    ]),
    w: [
      [
        0,
        'HPE: needs high-performance fan kit 867810-B21; double-wide cards also need heatsink 826706-B21 and power cable 871830-B21.',
      ],
      [0, 'Seven T4s need risers P14374-B21 and P14373-B21. With NVMe drives, only 1 double-wide card.'],
    ],
  },
  dl385: {
    b: 'HPE',
    n: 'ProLiant DL385 Gen10 Plus v2',
    u: 2,
    gen: 4,
    cl: MILAN,
    cpuD: 2,
    ch: 8,
    dpm: 16,
    dps: [4, 8, 16],
    psus: [800, 1600],
    psuD: 1600,
    psuMax: 2,
    idle: 150,
    dw: 3,
    sw: 6,
    ...bays([
      ['2', 1, 2],
      ['5', 2, 2],
      ['8', 2, 2],
    ]),
    w: [
      [
        0,
        'HPE: card count depends on the risers; some allow only 1 double-wide card. The 1600 W PSU only runs on 200-240 V.',
      ],
    ],
  },
  sr650: {
    b: 'Lenovo',
    n: 'ThinkSystem SR650',
    u: 2,
    gen: 3,
    cl: [...SKL, ...CLX],
    ch: 6,
    dpm: 12,
    dps: [2, 4, 6, 12],
    psus: [750, 1100, 1600],
    psuD: 1600,
    psuMax: 2,
    idle: 130,
    tdp: 165,
    dw: 2,
    sw: 5,
    ...bays([
      ['1', 1, 3],
      ['5', 2, 2],
    ]),
    w: [[0, 'Lenovo: up to 4 T4s with 1st-gen Xeon and 5 with 2nd-gen. The 1600 W PSU needs 200-240 V.']],
  },
  sr670: {
    b: 'Lenovo',
    n: 'ThinkSystem SR670',
    u: 2,
    gen: 3,
    cl: [...SKL, ...CLX],
    cpuMin: 2,
    ch: 6,
    dpm: 12,
    dps: [6, 12],
    psus: [2000],
    psuMax: 2,
    idle: 220,
    dw: 4,
    sw: 8,
    slots: grid([-1.62, -0.4], 2, 1),
    w: [[0, 'In the SR670 the cards actually go in at the front, and two CPUs are required.']],
  },
  sm2029: {
    b: 'Supermicro',
    n: 'SYS-2029GP-TR',
    u: 2,
    gen: 3,
    cl: [...SKL, ...CLX],
    cpuMin: 2,
    ch: 6,
    dpm: 8,
    dps: [2, 4, 6, 8],
    psus: [2000],
    psuMax: 2,
    idle: 260,
    dw: 6,
    sw: 6,
    usd: 980,
    slots: grid([-1.62, -0.5, 0.62], 2, 0),
    w: [[0, 'The full 2000 W needs a 230 V line. The fans are very loud.']],
  },
  sm4028: {
    b: 'Supermicro',
    n: 'SYS-4028GR-TR',
    u: 4,
    gen: 3,
    cl: E5,
    cpuMin: 2,
    ch: 4,
    dpm: 12,
    dps: [4, 8, 12],
    psus: [1600, 2000],
    psuD: 2000,
    psuMax: 4,
    rd: 2,
    idle: 320,
    dw: 8,
    sw: 8,
    usd: 1588,
    slots: row8,
    w: [[0, '4U chassis: plan for about 3 kW of power and serious cooling with 8 cards.']],
  },
  sm4029: {
    b: 'Supermicro',
    n: 'SYS-4029GP-TRT',
    u: 4,
    gen: 3,
    cl: [...SKL, ...CLX],
    cpuMin: 2,
    ch: 6,
    dpm: 12,
    dps: [4, 6, 12],
    psus: [2000],
    psuMax: 4,
    rd: 2,
    idle: 320,
    dw: 8,
    sw: 8,
    usd: 1999,
    slots: row8,
    w: [
      [
        0,
        'Both CPUs must be installed to use every slot. Plan for about 3 kW of power and serious cooling with 8 cards.',
      ],
    ],
  },
  sm4124: {
    b: 'Supermicro',
    n: 'AS-4124GS-TNR',
    u: 4,
    gen: 4,
    cl: MILAN,
    cpuD: 2,
    cpuMin: 2,
    ch: 8,
    dpm: 16,
    dps: [4, 8, 16],
    psus: [2000],
    psuMax: 4,
    rd: 2,
    idle: 340,
    dw: 8,
    sw: 8,
    usd: 3100,
    slots: row8,
    w: [
      [
        0,
        'Cards connect directly to the CPUs over PCIe 4.0 x16. Plan for about 3 kW of power and serious cooling with 8 cards.',
      ],
    ],
  },
  g292: {
    b: 'Gigabyte',
    n: 'G292-Z20',
    u: 2,
    gen: 4,
    cl: ROME,
    cpuD: 2,
    cpuMax: 1,
    ch: 8,
    dpm: 8,
    dps: [4, 8],
    psus: [2200],
    psuMax: 2,
    rd: 0,
    idle: 280,
    dw: 8,
    sw: 8,
    usd: 1490,
    slots: grid([-1.6, 1.6], 2, 0, [3.8, -0.57]),
    w: [
      [
        0,
        'Both PSUs run together (2+0), so there is no redundancy. One CPU and 8 DIMMs: at most 8 memory channels for models that run from RAM.',
      ],
      [0, 'The fans reach 16,300 rpm, far too loud for an office or home.'],
    ],
  },
};
for (const i in SV) {
  const v = SV[i];
  v.id = i;
  v.risers = v.risers || [];
  v.bi = v.bi || [];
  v.cpuMax = v.cpuMax || 2;
  v.cpuMin = v.cpuMin || 1;
  v.rd = v.rd ?? 1;
  v.ports =
    v.ports ||
    [...v.slots.map((x) => 'x' + x.id + '-0'), ...[1, 2, 3].flatMap((n) => v.bi.map((x) => 'x' + x + '-' + n))].slice(
      0,
      18,
    );
}
const hw = (i) => {
  const v = SV[i];
  return {
    sv: i,
    cards: {},
    sp: Object.fromEntries(v.bi.map((x) => [x, 1])),
    r: v.own || i === 'rx5' ? {} : Object.fromEntries(v.risers.map((x) => [x.id, 1])),
    cpu: v.cpuD ?? 2,
    cpuN: v.cpuMax,
    dimm: v.ch,
    psu: v.psuD || v.psus[0],
    psuN: v.psuMax,
  };
};
const sv = () => SV[S.sv],
  sl = (i) => sv().slots.find((x) => x.id === String(i)),
  cpuL = () => sv().cl,
  cpuS = () => cpuL()[S.cpu] || cpuL()[0];

const isX = (k) => String(k)[0] === 'x',
  slotOf = (k) => (isX(k) ? k.slice(1).split('-')[0] : String(k)),
  idx = (k) => +k.split('-')[1],
  PT = () => sv().ports;
const room = (n) => (sl(n)?.k === 'm2' ? 2 : S.sp[n] || 1);
const lanes = (k) => {
  const n = slotOf(k),
    x = sl(n);
  return x.k === 'm2' ? 4 : x.ln / room(n);
};
const snm = (i) => (i === '0' ? 'M.2' : sl(i)?.nm || 'slot ' + i),
  Snm = (i) => {
    const t = snm(i);
    return t[0].toUpperCase() + t.slice(1);
  };
const nameOf = (k) =>
  isX(k)
    ? `External ${PT().indexOf(k) + 1} (${slotOf(k) === '0' ? 'M.2-' + (idx(k) + 1) : snm(slotOf(k))}, x${lanes(k)})`
    : snm(k);
