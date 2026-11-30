let kind = '1';
const svg = $('plot');
const card = (label, value, note, cls = '') => `<article class="metric"><span>${label}</span><strong class="${cls}">${value}</strong><small>${note}</small></article>`;
const p = v => v < 0 ? `(${fmt(v)})` : fmt(v); // wraps negatives in parentheses inside expressions

function solve1() {
  const a = readNum($('a1')), b = readNum($('b1')), c = readNum($('c1'));
  if ([a, b, c].some(isNaN)) return { error: 'Preencha todos os coeficientes.' };
  const s = [`Equação: ${coef(a, 'x')}${signed(b)} = ${fmt(c)}.`];
  const f = x => a * x + b - c;
  if (a === 0) {
    const ok = b === c;
    s.push(`Com a = 0 não há x na equação: fica ${fmt(b)} = ${fmt(c)}, que é ${ok ? 'sempre verdadeiro' : 'falso'}.`);
    return { f, roots: [], text: ok ? 'S = ℝ (infinitas soluções)' : 'S = ∅ (sem solução)', s, cards: card('Tipo', ok ? 'identidade' : 'impossível', 'a = 0') };
  }
  const rhs = c - b, x = rhs / a;
  s.push(`Isole o termo com x, passando ${fmt(b)} para o outro lado com o sinal trocado: ${fmt(a)}x = ${fmt(c)} ${b < 0 ? '+' : '−'} ${fmt(Math.abs(b))} = ${fmt(rhs)}.`,
    `Divida os dois lados por ${fmt(a)}: x = ${fmt(rhs)} ÷ ${p(a)} = <b>${exact(x)}</b>${exact(x) !== fmt(x) ? ' ≈ ' + fmt(x) : ''}.`,
    `Verificação: ${fmt(a)} · ${p(x)}${signed(b)} = ${fmt(a * x + b)} = ${fmt(c)} ✓`,
    `No gráfico, y = ${fmt(a)}x${signed(b - c)} é uma reta, que corta o eixo x em x = ${fmt(x)}.`);
  return { f, roots: [x], text: `x = ${exact(x)}`, s, cards: card('Raiz', exact(x), '≈ ' + fmt(x), 'color-sin') + card('Coef. angular', fmt(a), a > 0 ? 'reta crescente' : 'reta decrescente', 'color-first') + card('Corta o eixo y em', fmt(b - c), 'y = b − c', 'color-reduction') + card('S', `{${exact(x)}}`, 'conjunto solução') };
}

function solve2() {
  const a = readNum($('a2')), b = readNum($('b2')), c = readNum($('c2'));
  if ([a, b, c].some(isNaN)) return { error: 'Preencha todos os coeficientes.' };
  if (a === 0) return { error: 'Com a = 0 a equação é do 1º grau. Use a aba "1º grau".' };
  const f = x => a * x * x + b * x + c, D = b * b - 4 * a * c, xv = -b / (2 * a), yv = f(xv);
  const s = [`Equação: ${coef(a, 'x²')}${sterm(b, 'x')}${signed(c)} = 0, com a = ${fmt(a)}, b = ${fmt(b)}, c = ${fmt(c)}.`,
    `Discriminante: Δ = b² − 4ac = ${p(b)}² − 4 · ${p(a)} · ${p(c)} = ${fmt(b * b)} ${4 * a * c < 0 ? '+' : '−'} ${fmt(Math.abs(4 * a * c))} = <b>${fmt(D)}</b>.`];
  let roots = [], text;
  if (D < 0) {
    s.push('Como Δ < 0, não existem raízes reais: a parábola não toca o eixo x.',
      `(Nos complexos: x = (${fmt(-b)} ± ${exact(Math.sqrt(-D))}i) ÷ ${fmt(2 * a)}.)`);
    text = 'S = ∅ (sem raízes reais)';
  } else {
    const sq = Math.sqrt(D);
    s.push(`Bhaskara: x = (−b ± √Δ) ÷ 2a = (${fmt(-b)} ± ${exact(sq)}) ÷ ${fmt(2 * a)}.`);
    if (D === 0) { roots = [xv]; s.push(`Como Δ = 0, há uma raiz dupla: x = ${fmt(-b)} ÷ ${fmt(2 * a)} = <b>${exact(xv)}</b>.`); text = `x = ${exact(xv)} (raiz dupla)`; }
    else {
      const x1 = (-b + sq) / (2 * a), x2 = (-b - sq) / (2 * a); roots = [x1, x2].sort((u, v) => u - v);
      s.push(`x₁ = (${fmt(-b)} + ${exact(sq)}) ÷ ${fmt(2 * a)} = <b>${exact(x1)}</b>${exact(x1) !== fmt(x1) ? ' ≈ ' + fmt(x1) : ''}.`,
        `x₂ = (${fmt(-b)} − ${exact(sq)}) ÷ ${fmt(2 * a)} = <b>${exact(x2)}</b>${exact(x2) !== fmt(x2) ? ' ≈ ' + fmt(x2) : ''}.`,
        `Confira por soma e produto: x₁ + x₂ = −b/a = ${fmt(-b / a)} e x₁ · x₂ = c/a = ${fmt(c / a)}.`);
      text = `x₁ = ${exact(roots[0])} e x₂ = ${exact(roots[1])}`;
    }
  }
  s.push(`Vértice: xᵥ = −b ÷ 2a = ${fmt(xv)} e yᵥ = −Δ ÷ 4a = ${fmt(yv)}. A parábola tem concavidade para ${a > 0 ? 'cima (valor mínimo)' : 'baixo (valor máximo)'}.`);
  const cards = card('Δ', fmt(D), D > 0 ? 'duas raízes reais' : D === 0 ? 'uma raiz dupla' : 'sem raízes reais', 'color-first')
    + card('Vértice', `(${fmt(xv, 3)}; ${fmt(yv, 3)})`, a > 0 ? 'ponto de mínimo' : 'ponto de máximo', 'color-cos')
    + card('Soma das raízes', fmt(-b / a), '−b ÷ a', 'color-sin') + card('Produto das raízes', fmt(c / a), 'c ÷ a', 'color-reduction');
  return { f, roots, text, s, cards, vertex: [xv, yv] };
}

function draw() {
  const r = kind === '1' ? solve1() : solve2();
  $('err').textContent = r.error || '';
  if (r.error) { $('result').textContent = '—'; $('steps').innerHTML = ''; $('cards').innerHTML = ''; return; }
  $('result').textContent = r.text; $('steps').innerHTML = li(r.s); $('cards').innerHTML = r.cards;
  $('lg-v').hidden = !r.vertex;
  // Window: centered on the roots / vertex.
  const xs = [...r.roots, ...(r.vertex ? [r.vertex[0]] : []), 0];
  const cxm = (Math.min(...xs) + Math.max(...xs)) / 2, span = Math.max(10, (Math.max(...xs) - Math.min(...xs)) * 1.6);
  const xmin = cxm - span / 2, xmax = cxm + span / 2;
  const ys = [0, r.f(xmin), r.f(xmax), ...(r.vertex ? [r.vertex[1]] : [])].filter(isFinite);
  let ymin = Math.max(Math.min(...ys), -span * 1.5), ymax = Math.min(Math.max(...ys), span * 1.5);
  const pad = Math.max(1, (ymax - ymin) * 0.12); ymin -= pad; ymax += pad;
  const stepOf = s => s <= 14 ? 1 : s <= 30 ? 2 : s <= 70 ? 5 : s <= 140 ? 10 : Math.pow(10, Math.floor(Math.log10(s / 6)));
  const P = makePlane(svg, { xmin, xmax, ymin, ymax, W: 600, H: 460, step: Math.max(stepOf(xmax - xmin), stepOf(ymax - ymin)) });
  let path = '';
  for (let i = 0; i <= 300; i++) { const x = xmin + (xmax - xmin) * i / 300; path += (i ? 'L' : 'M') + P.sx(x).toFixed(1) + ' ' + P.sy(r.f(x)).toFixed(1); }
  let g = P.grid + `<path d="${path}" fill="none" style="stroke:var(--first)" stroke-width="3.5"/>`;
  if (r.vertex) { const v = [P.sx(r.vertex[0]), P.sy(r.vertex[1])]; g += `<line x1="${v[0]}" y1="0" x2="${v[0]}" y2="${P.H}" style="stroke:var(--cos)" stroke-dasharray="4 6" opacity=".6"/><circle cx="${v[0]}" cy="${v[1]}" r="6" style="fill:var(--cos)"/><text x="${v[0] + 10}" y="${v[1] + (r.vertex[1] > 0 ? -10 : 20)}" font-size="13" font-weight="700" style="fill:var(--cos)">V(${fmt(r.vertex[0], 2)}; ${fmt(r.vertex[1], 2)})</text>`; }
  r.roots.forEach(x => { const q = [P.sx(x), P.sy(0)]; g += `<circle cx="${q[0]}" cy="${q[1]}" r="7" style="fill:var(--sin)"/><text x="${q[0]}" y="${q[1] - 14}" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--sin)">x = ${fmt(x, 2)}</text>`; });
  svg.innerHTML = g;
}

segmented('kind', v => { kind = v; $('eq1').hidden = v !== '1'; $('eq2').hidden = v !== '2'; draw(); });
['a1', 'b1', 'c1', 'a2', 'b2', 'c2'].forEach(id => $(id).addEventListener('input', draw));
draw();
