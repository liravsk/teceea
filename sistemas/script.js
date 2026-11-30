let method = 'sub';
const svg = $('plot');
const p = v => v < 0 ? `(${fmt(v)})` : fmt(v);
const card = (label, value, note, cls = '') => `<article class="metric"><span>${label}</span><strong class="${cls}">${value}</strong><small>${note}</small></article>`;
const eq = (a, b, c) => `${coef(a, 'x')}${sterm(b, 'y')} = ${fmt(c)}`;

function steps(a1, b1, c1, a2, b2, c2, x, y, D) {
  const s = [];
  if (method === 'cramer') {
    const Dx = c1 * b2 - b1 * c2, Dy = a1 * c2 - c1 * a2;
    s.push(`Determinante principal: D = a₁·b₂ − b₁·a₂ = ${p(a1)}·${p(b2)} − ${p(b1)}·${p(a2)} = <b>${fmt(D)}</b>.`);
    if (D === 0) { s.push('Como D = 0, o sistema não tem solução única (retas paralelas ou coincidentes).'); return s; }
    s.push(`Dx (troca a coluna de x pelos termos independentes): ${p(c1)}·${p(b2)} − ${p(b1)}·${p(c2)} = ${fmt(Dx)}.`,
      `Dy (troca a coluna de y): ${p(a1)}·${p(c2)} − ${p(c1)}·${p(a2)} = ${fmt(Dy)}.`,
      `x = Dx ÷ D = ${fmt(Dx)} ÷ ${p(D)} = <b>${exact(x)}</b> e y = Dy ÷ D = ${fmt(Dy)} ÷ ${p(D)} = <b>${exact(y)}</b>.`);
    return s;
  }
  if (D === 0) { s.push('Ao tentar eliminar uma incógnita, as duas desaparecem juntas: as retas têm a mesma inclinação.'); return s; }
  if (method === 'sub') {
    // Isolate the variable with coefficient ±1 when possible.
    if (b1 !== 0 && (Math.abs(b1) === 1 || a1 === 0 || Math.abs(a1) !== 1)) {
      s.push(`Isole y em (I): y = (${fmt(c1)} − ${p(a1)}x) ÷ ${p(b1)} = ${fmt(c1 / b1)}${signed(-a1 / b1)}x.`,
        `Substitua em (II): ${fmt(a2)}x + ${p(b2)}·(${fmt(c1 / b1)}${signed(-a1 / b1)}x) = ${fmt(c2)}.`,
        `Simplifique: ${fmt(a2 - b2 * a1 / b1)}x${signed(b2 * c1 / b1)} = ${fmt(c2)} → ${fmt(a2 - b2 * a1 / b1)}x = ${fmt(c2 - b2 * c1 / b1)}.`,
        `x = ${fmt(c2 - b2 * c1 / b1)} ÷ ${p(a2 - b2 * a1 / b1)} = <b>${exact(x)}</b>.`,
        `Volte em y = ${fmt(c1 / b1)}${signed(-a1 / b1)}·${p(x)} = <b>${exact(y)}</b>.`);
    } else {
      s.push(`Isole x em (I): x = (${fmt(c1)} − ${p(b1)}y) ÷ ${p(a1)} = ${fmt(c1 / a1)}${signed(-b1 / a1)}y.`,
        `Substitua em (II): ${p(a2)}·(${fmt(c1 / a1)}${signed(-b1 / a1)}y)${signed(b2)}y = ${fmt(c2)}.`,
        `Simplifique: ${fmt(b2 - a2 * b1 / a1)}y = ${fmt(c2 - a2 * c1 / a1)} → y = <b>${exact(y)}</b>.`,
        `Volte em x = ${fmt(c1 / a1)}${signed(-b1 / a1)}·${p(y)} = <b>${exact(x)}</b>.`);
    }
  } else {
    // Eliminate y: multiply (I) by b2 and (II) by b1, then subtract.
    if (b1 === 0 || b2 === 0) {
      const [A, C] = b1 === 0 ? [a1, c1] : [a2, c2];
      s.push(`Uma das equações já não tem y: ${fmt(A)}x = ${fmt(C)} → x = <b>${exact(x)}</b>.`, `Substitua na outra equação para obter y = <b>${exact(y)}</b>.`);
    } else {
      s.push(`Multiplique (I) por ${p(b2)} e (II) por ${p(b1)} para igualar os coeficientes de y:`,
        `(I) × ${p(b2)}: ${eq(a1 * b2, b1 * b2, c1 * b2)}<br>(II) × ${p(b1)}: ${eq(a2 * b1, b2 * b1, c2 * b1)}`,
        `Subtraia as equações (o y é eliminado): ${fmt(a1 * b2 - a2 * b1)}x = ${fmt(c1 * b2 - c2 * b1)}.`,
        `x = ${fmt(c1 * b2 - c2 * b1)} ÷ ${p(a1 * b2 - a2 * b1)} = <b>${exact(x)}</b>.`,
        `Substitua x em (I): ${fmt(a1)}·${p(x)}${signed(b1)}y = ${fmt(c1)} → y = <b>${exact(y)}</b>.`);
    }
  }
  s.push(`Verificação: (I) ${fmt(a1 * x + b1 * y)} = ${fmt(c1)} ✓ e (II) ${fmt(a2 * x + b2 * y)} = ${fmt(c2)} ✓`);
  return s;
}

function draw() {
  const v = ['a1', 'b1', 'c1', 'a2', 'b2', 'c2'].map(id => readNum($(id)));
  if (v.some(isNaN)) { $('err').textContent = 'Preencha todos os coeficientes.'; return; }
  const [a1, b1, c1, a2, b2, c2] = v;
  if ((a1 === 0 && b1 === 0) || (a2 === 0 && b2 === 0)) { $('err').textContent = 'Em cada equação, a e b não podem ser ambos zero.'; return; }
  $('err').textContent = '';
  const D = a1 * b2 - b1 * a2;
  let x = NaN, y = NaN, kind;
  if (Math.abs(D) > 1e-12) { x = (c1 * b2 - b1 * c2) / D; y = (a1 * c2 - c1 * a2) / D; kind = 'SPD'; }
  else kind = Math.abs(a1 * c2 - c1 * a2) < 1e-12 && Math.abs(b1 * c2 - c1 * b2) < 1e-12 ? 'SPI' : 'SI';
  const names = { SPD: 'Sistema possível e determinado', SPI: 'Sistema possível e indeterminado', SI: 'Sistema impossível' };
  $('result').textContent = kind === 'SPD' ? `S = {(${exact(x)}; ${exact(y)})}` : kind === 'SPI' ? 'Infinitas soluções' : 'S = ∅';
  $('cards').innerHTML = card('Classificação', kind, names[kind], 'color-first')
    + card('Retas', kind === 'SPD' ? 'concorrentes' : kind === 'SPI' ? 'coincidentes' : 'paralelas', kind === 'SPD' ? 'cruzam em um ponto' : kind === 'SPI' ? 'são a mesma reta' : 'nunca se cruzam', 'color-reduction')
    + card('Determinante D', fmt(D), 'a₁b₂ − b₁a₂', 'color-cos')
    + card('Ponto', kind === 'SPD' ? `(${fmt(x, 3)}; ${fmt(y, 3)})` : '—', kind === 'SPD' ? 'interseção das retas' : '', 'color-sin');
  $('steps').innerHTML = li(steps(a1, b1, c1, a2, b2, c2, x, y, D));

  const m = Math.max(6, isFinite(x) ? Math.abs(x) * 1.6 : 0, isFinite(y) ? Math.abs(y) * 1.6 : 0);
  const R = Math.min(200, Math.ceil(m)), step = R > 60 ? 20 : R > 30 ? 10 : R > 14 ? 2 : 1;
  const P = makePlane(svg, { xmin: (isFinite(x) ? x : 0) - R, xmax: (isFinite(x) ? x : 0) + R, ymin: (isFinite(y) ? y : 0) - R, ymax: (isFinite(y) ? y : 0) + R, step });
  const line = (a, b, c, color, dash) => {
    let pts;
    if (b === 0) pts = [[c / a, P.iy(0)], [c / a, P.iy(P.H)]];
    else pts = [[P.ix(0), (c - a * P.ix(0)) / b], [P.ix(P.W), (c - a * P.ix(P.W)) / b]];
    return `<line x1="${P.sx(pts[0][0])}" y1="${P.sy(pts[0][1])}" x2="${P.sx(pts[1][0])}" y2="${P.sy(pts[1][1])}" style="stroke:${color}" stroke-width="3.5" stroke-dasharray="${dash || ''}"/>`;
  };
  let g = P.grid + line(a1, b1, c1, 'var(--reduction)') + line(a2, b2, c2, 'var(--cos)', kind === 'SPI' ? '10 8' : '');
  if (kind === 'SPD') {
    const q = [P.sx(x), P.sy(y)];
    g += `<path d="M${q[0]} ${P.sy(0)} V${q[1]} H${P.sx(0)}" fill="none" style="stroke:var(--first)" stroke-dasharray="4 5"/><circle cx="${q[0]}" cy="${q[1]}" r="8" style="fill:var(--first)"/><text x="${q[0] + 12}" y="${q[1] - 12}" font-size="14" font-weight="700" style="fill:var(--first)">(${fmt(x, 2)}; ${fmt(y, 2)})</text>`;
  }
  svg.innerHTML = g;
}

segmented('method', v => { method = v; draw(); });
['a1', 'b1', 'c1', 'a2', 'b2', 'c2'].forEach(id => $(id).addEventListener('input', draw));
draw();
