function start() {
  let s = null;
  try {
    s = JSON.parse(localStorage.getItem('gpu-server-configurator'));
  } catch (e) {}
  if (s && s.cards && M[s.m] && SV[s.sv]) S = { ...copy(base), ...s };
  for (const k in S.cards) {
    const g = G[S.cards[k]];
    if (!g) delete S.cards[k];
    else if (sv().u < 4 && g.k === 'ext' && !isX(k)) {
      S.cards['x' + k + '-0'] = S.cards[k];
      delete S.cards[k];
    }
  }
  fixup();
  draw();
  const qs = $('quants').querySelector('[aria-pressed=true]');
  if (qs) $('quants').scrollTop = qs.offsetTop - $('quants').offsetTop - 130;
  try {
    scene3d();
    sync();
  } catch (e) {
    sync = null;
    $('hint').textContent = "The 3D view couldn't open in this browser. The slot buttons and results below still work.";
    $('hint').style.display = 'block';
    console.error(e);
  }
}
start();
