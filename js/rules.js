const extOn = (s) => PT().filter((k) => slotOf(k) === String(s) && S.cards[k]);
const taken = (i) => {
  i = String(i);
  if (S.cards[i]) return G[S.cards[i]].n;
  const e = extOn(i).length;
  if (e) return e + (e > 1 ? ' external cards' : ' external card');
  const x = sl(i);
  if (x.by && S.r[x.by]) return low(sv().risers.find((q) => q.id === x.by).n);
  const u = sv().slots.find((q) => q.cov === i && S.cards[q.id] && dual(G[S.cards[q.id]]));
  return u ? G[S.cards[u.id]].n + ' (double-slot)' : '';
};
const inside = () =>
  Object.keys(S.cards)
    .filter((k) => !isX(k))
    .map((k) => G[S.cards[k]]);
function why(k, id) {
  const g = G[id],
    s = slotOf(k),
    x = sl(s),
    v = sv();
  if (!x) return 'This server has no such slot.';
  if (x.cpu > S.cpuN) return 'This slot needs the second CPU.';
  if (isX(k)) {
    if (S.cards[k]) return 'This external spot is taken.';
    if (S.cards[s] || (!extOn(s).length && taken(s))) return Snm(s) + ' is taken: ' + taken(s) + '.';
    if (x.r && !S.r[x.r])
      return (
        'Install ' + (v.risers === SV.rx.risers ? 'the ' : '') + low(v.risers.find((q) => q.id === x.r).n) + ' first.'
      );
    if (idx(k) >= room(s)) return Snm(s) + ' needs its splitter turned on.';
    if (bif(g) && (!v.bi.includes(s) || room(s) > 1))
      return v.bi.length
        ? 'The ' + g.n + ' needs an x16 slot of its own without a splitter (' + v.bi.map(snm).join(', ') + ').'
        : 'The ' + g.n + ' needs x8+x8 splitting, which this server lacks.';
    return '';
  }
  if (x.k === 'm2') return 'M.2 is only for external cards.';
  if (g.k === 'ext' && (v.u < 4 || bif(g))) return 'The ' + g.n + " doesn't fit in the chassis. Install it outside.";
  if (x.k === 'lp' && g.k !== 'lp') return 'The ' + g.n + ' is full-height: it goes in riser slot 4 or 10.';
  if (v.slots === RXS && x.k === 'fh' && g.k === 'lp') return 'Low-profile cards go in slots 1-3 or 7-9.';
  if (x.r && !S.r[x.r])
    return (
      'Install ' + (v.risers === SV.rx.risers ? 'the ' : '') + low(v.risers.find((q) => q.id === x.r).n) + ' first.'
    );
  const t = taken(s);
  if (t) return Snm(s) + ' is taken: ' + t + '.';
  if (dual(g)) {
    if (x.one) return "A double-slot card doesn't fit here. Use the slot next to it.";
    if (x.cov && taken(x.cov)) return "The next slot is taken, so a double-slot card doesn't fit.";
  }
  if (v.dw) {
    const L = inside();
    if (dual(g) && L.filter(dual).length >= v.dw) return `The ${v.n} takes up to ${v.dw} double-wide cards.`;
    if (!dual(g) && L.filter((q) => !dual(q)).length >= v.sw)
      return `The ${v.n} takes up to ${v.sw} single-wide cards.`;
  }
  return '';
}
const ORDR = ['4', '10', '3', '9', '2', '8', '1', '7'],
  ordOf = () => (sv().slots === RXS ? ORDR : sv().slots.map((x) => x.id));

function autoPlace(id) {
  const go = () => {
    const s = ordOf().find((x) => !why(x, id));
    if (s) S.cards[s] = id;
    return s;
  };
  let s = go();
  if (s) return s;
  for (const q of sv().risers) {
    if (S.r[q.id] || q.cpu > S.cpuN || (q.uses && taken(q.uses))) continue;
    S.r[q.id] = 1;
    if ((s = go())) return s;
    S.r[q.id] = 0;
  }
  return '';
}
const outPlace = (id) => {
  let k = PT().find((x) => !why(x, id));
  if (k) {
    S.cards[k] = id;
    return k;
  }
  if (!bif(G[id]))
    for (const n of [2, 4])
      for (const s of sv().bi) {
        if (room(s) >= n || sl(s).cpu > S.cpuN || !extOn(s).length || extOn(s).some((x) => bif(G[S.cards[x]])))
          continue;
        k = `x${s}-${room(s)}`;
        if (!PT().includes(k)) continue;
        S.sp[s] = n;
        S.cards[k] = id;
        return k;
      }
  return '';
};
const fillAll = (id) => {
  let n = 0;
  while (n < 20 && autoPlace(id)) n++;
  return n;
};
function power() {
  const ins = [],
    ext = [],
    v = sv(),
    w = (g) => g.w * (g.w > 100 ? S.pl / 100 : 1);
  for (const k in S.cards) (isX(k) ? ext : ins).push(G[S.cards[k]]);
  return {
    ins,
    ext,
    EW: ext.reduce((a, g) => a + w(g), 0),
    P: ins.reduce((a, g) => a + w(g), 0) + cpuS()[2] * S.cpuN + v.idle,
    cap: S.psu * S.psuN,
    red: S.psuN > v.rd ? S.psu * (S.psuN - v.rd) : 0,
  };
}
