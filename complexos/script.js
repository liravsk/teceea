const svg = $('plane');
let op = 'add', range = 6, drag = null;

const cx = (re, im) => ({ re, im });
const mod = z => Math.hypot(z.re, z.im);
const arg = z => { let t = Math.atan2(z.im, z.re); return t < 0 ? t + 2 * Math.PI : t; };
const r4 = v => Math.round(v * 1e4) / 1e4;

function alg(z) {
  const a = r4(z.re), b = r4(z.im);
  if (b === 0) return fmt(a);
  const bi = (Math.abs(b) === 1 ? '' : fmt(Math.abs(b))) + 'i';
  if (a === 0) return (b < 0 ? '−' : '') + bi;
  return fmt(a) + (b < 0 ? ' − ' : ' + ') + bi;
}
// Angle in degrees and, when simple, as a fraction of π.
function angle(t) {
  const d = deg(t), k = t / Math.PI;
  for (let den = 1; den <= 12; den++) {
    const n = Math.round(k * den);
    if (Math.abs(n / den - k) < 1e-6) {
      const top = n === 0 ? '0' : (n === 1 ? '' : n) + 'π';
      return `${fmt(d, 2)}° = ${n === 0 ? '0' : den === 1 ? top : top + '/' + den}`;
    }
  }
  return `${fmt(d, 2)}° ≈ ${fmt(t, 4)} rad`;
}
const thetaTxt = t => { const s = angle(t); return s.includes('π') ? s.split(' = ')[1] : fmt(deg(t), 2) + '°'; };
const polar = z => mod(z) < 1e-12 ? '0' : `${exact(mod(z))}(cos ${thetaTxt(arg(z))} + i·sen ${thetaTxt(arg(z))})`;

function read() {
  const v = id => { const n = readNum($(id)); return isNaN(n) ? 0 : n; };
  return { z1: cx(v('a1'), v('b1')), z2: cx(v('a2'), v('b2')), n: Math.max(1, Math.min(12, Math.round(v('n')) || 1)) };
}

function compute({ z1, z2, n }) {
  const { re: a, im: b } = z1, { re: c, im: d } = z2, s = [];
  switch (op) {
    case 'add': {
      const w = cx(a + c, b + d);
      s.push(`Some as partes reais: ${fmt(a)} + ${fmt(c)} = ${fmt(w.re)}.`, `Some as partes imaginárias: ${fmt(b)} + ${fmt(d)} = ${fmt(w.im)}.`, `z₁ + z₂ = <b>${alg(w)}</b>. No plano, é a diagonal do paralelogramo formado por z₁ e z₂.`);
      return { list: [w], s };
    }
    case 'sub': {
      const w = cx(a - c, b - d);
      s.push(`Subtraia as partes reais: ${fmt(a)} − ${fmt(c)} = ${fmt(w.re)}.`, `Subtraia as partes imaginárias: ${fmt(b)} − (${fmt(d)}) = ${fmt(w.im)}.`, `z₁ − z₂ = <b>${alg(w)}</b>. É o mesmo que somar z₁ com −z₂.`);
      return { list: [w], s };
    }
    case 'mul': {
      const w = cx(a * c - b * d, a * d + b * c);
      s.push(`Aplique a distributiva: (${alg(z1)})(${alg(z2)}) = ${fmt(a * c)} + ${fmt(a * d)}i + ${fmt(b * c)}i + ${fmt(b * d)}i².`,
        `Como i² = −1: ${fmt(b * d)}i² = ${fmt(-b * d)}.`,
        `Parte real: ${fmt(a * c)} − (${fmt(b * d)}) = ${fmt(w.re)}; parte imaginária: ${fmt(a * d)} + ${fmt(b * c)} = ${fmt(w.im)}.`,
        `z₁ · z₂ = <b>${alg(w)}</b>.`,
        `Na forma trigonométrica: |w| = ${fmt(mod(z1))} · ${fmt(mod(z2))} = ${fmt(mod(w))} e θ = ${fmt(deg(arg(z1)), 2)}° + ${fmt(deg(arg(z2)), 2)}° = ${fmt(deg(arg(z1) + arg(z2)), 2)}°${arg(z1) + arg(z2) >= 2 * Math.PI ? ` (≡ ${fmt(deg(arg(w)), 2)}°)` : ''}.`);
      return { list: [w], s };
    }
    case 'div': {
      const den = c * c + d * d;
      if (den === 0) return { list: [], s: ['Não existe divisão por zero: z₂ não pode ser 0.'], error: 'z₂ = 0' };
      const w = cx((a * c + b * d) / den, (b * c - a * d) / den);
      s.push(`Multiplique numerador e denominador pelo conjugado de z₂: z̄₂ = ${alg(cx(c, -d))}.`,
        `Denominador: (${alg(z2)})(${alg(cx(c, -d))}) = ${fmt(c)}² + ${fmt(d)}² = ${fmt(den)} (um número real).`,
        `Numerador: (${alg(z1)})(${alg(cx(c, -d))}) = ${alg(cx(a * c + b * d, b * c - a * d))}.`,
        `Divida cada parte por ${fmt(den)}: z₁ ÷ z₂ = <b>${alg(w)}</b>.`,
        `Na forma trigonométrica: |w| = ${fmt(mod(z1))} ÷ ${fmt(mod(z2))} = ${fmt(mod(w))} e θ = ${fmt(deg(arg(z1)), 2)}° − ${fmt(deg(arg(z2)), 2)}° = ${fmt(deg(arg(z1) - arg(z2)), 2)}°.`);
      return { list: [w], s };
    }
    case 'conj': {
      const w = cx(a, -b);
      s.push(`O conjugado troca o sinal da parte imaginária: z̄₁ = <b>${alg(w)}</b>.`, `No plano, é a reflexão de z₁ no eixo real. O módulo é o mesmo (${fmt(mod(z1))}) e o argumento muda de sinal.`, `z₁ · z̄₁ = ${fmt(a)}² + ${fmt(b)}² = ${fmt(a * a + b * b)} = |z₁|².`);
      return { list: [w], s };
    }
    case 'pow': {
      const r = mod(z1), t = arg(z1), w = cx(r ** n * Math.cos(n * t), r ** n * Math.sin(n * t));
      s.push(`Forma trigonométrica de z₁: ρ = √(${fmt(a)}² + ${fmt(b)}²) = ${exact(r)} e θ = ${angle(t)}.`,
        `De Moivre: z₁ⁿ = ρⁿ(cos nθ + i·sen nθ).`,
        `ρ^${n} = ${exact(r)}^${n} = ${fmt(r ** n)} e ${n}θ = ${fmt(deg(n * t), 2)}°${n * t >= 2 * Math.PI ? ` ≡ ${fmt(deg(arg(w)), 2)}°` : ''}.`,
        `z₁^${n} = ${fmt(r ** n)}(cos ${fmt(deg(arg(w)), 2)}° + i·sen ${fmt(deg(arg(w)), 2)}°) = <b>${alg(w)}</b>.`);
      return { list: [w], s };
    }
    case 'root': {
      const r = mod(z1), t = arg(z1), rr = r ** (1 / n), list = [];
      s.push(`Forma trigonométrica de z₁: ρ = ${exact(r)} e θ = ${angle(t)}.`, `As ${n} raízes têm módulo ⁿ√ρ = ${n}√${fmt(r)} ≈ ${fmt(rr)} e argumentos (θ + k·360°) ÷ ${n}, para k = 0 até ${n - 1}.`);
      for (let k = 0; k < n; k++) {
        const th = (t + 2 * Math.PI * k) / n, w = cx(rr * Math.cos(th), rr * Math.sin(th));
        list.push(w); s.push(`k = ${k}: θ = ${fmt(deg(th), 2)}° → w${k} = <b>${alg(w)}</b>`);
      }
      s.push(`As raízes formam um polígono regular de ${n} lados centrado na origem.`);
      return { list, s };
    }
  }
}

function fitRange(pts) {
  const m = Math.max(5, ...pts.map(p => Math.max(Math.abs(p.re), Math.abs(p.im))));
  return Math.min(60, Math.ceil(m * 1.2));
}

function draw() {
  const inp = read(), res = compute(inp);
  const showZ2 = ['add', 'sub', 'mul', 'div'].includes(op);
  $('z2row').hidden = !showZ2; $('z2-card').hidden = !showZ2; $('nrow').hidden = !['pow', 'root'].includes(op);
  if (!drag) range = fitRange([inp.z1, ...(showZ2 ? [inp.z2] : []), ...res.list]);
  const step = range > 30 ? 10 : range > 12 ? 2 : 1;
  const P = makePlane(svg, { xmin: -range, xmax: range, ymin: -range, ymax: range, step });
  const O = [P.sx(0), P.sy(0)], pt = z => [P.sx(z.re), P.sy(z.im)];
  const vec = (z, color, w = 3, dash = '') => { const p = pt(z); return `<line x1="${O[0]}" y1="${O[1]}" x2="${p[0]}" y2="${p[1]}" style="stroke:${color}" stroke-width="${w}" stroke-dasharray="${dash}" stroke-linecap="round"/>`; };
  const dot = (z, color, label, handle) => { const p = pt(z); return `<circle cx="${p[0]}" cy="${p[1]}" r="${handle ? 9 : 6}" style="fill:${color};${handle ? 'cursor:grab' : ''}" ${handle ? `data-h="${handle}"` : ''}/><text x="${p[0] + 12}" y="${p[1] - 10}" font-size="15" font-weight="700" style="fill:${color}">${label}</text>`; };
  const arcFor = (z, r, color) => { const t = arg(z); if (mod(z) < 1e-9 || t < 1e-6) return ''; const e = [O[0] + r * Math.cos(t), O[1] - r * Math.sin(t)]; return `<path d="M${O[0] + r} ${O[1]} A${r} ${r} 0 ${t > Math.PI ? 1 : 0} 0 ${e}" fill="none" style="stroke:${color}" stroke-width="2"/>`; };
  let g = P.grid + `<text x="${P.W - 8}" y="${O[1] - 8}" text-anchor="end" font-size="13" font-weight="700" style="fill:var(--muted)">Re</text><text x="${O[0] + 8}" y="16" font-size="13" font-weight="700" style="fill:var(--muted)">Im</text>`;
  const z1 = inp.z1, z2 = inp.z2, p1 = pt(z1);
  // Projections of z1 onto the axes
  g += `<path d="M${p1[0]} ${O[1]} V${p1[1]} H${O[0]}" fill="none" style="stroke:var(--reduction)" stroke-dasharray="4 5" opacity=".6"/>`;
  if (op === 'add' && res.list[0]) { const w = pt(res.list[0]), p2 = pt(z2); g += `<path d="M${p1} L${w} L${p2}" fill="none" style="stroke:var(--muted)" stroke-dasharray="5 5"/>`; }
  if (op === 'sub') g += vec(cx(-z2.re, -z2.im), 'var(--cos)', 2, '5 5');
  if (op === 'conj') g += `<line x1="0" y1="${O[1]}" x2="${P.W}" y2="${O[1]}" style="stroke:var(--first)" stroke-dasharray="2 6" opacity=".5"/>`;
  if (op === 'root' && res.list.length > 2) g += `<polygon points="${res.list.map(pt).join(' ')}" style="fill:var(--first);fill-opacity:.1;stroke:var(--first)" stroke-dasharray="4 4"/>`;
  if (op === 'root') { const rr = mod(res.list[0] || cx(0, 0)) * (P.W / (2 * range)); g += `<circle cx="${O[0]}" cy="${O[1]}" r="${rr}" fill="none" style="stroke:var(--first)" opacity=".4"/>`; }
  g += arcFor(z1, 34, 'var(--reduction)');
  if (showZ2) g += arcFor(z2, 46, 'var(--cos)');
  res.list.forEach((w, i) => { g += arcFor(w, 58 + i * 0, 'var(--first)'); });
  g += vec(z1, 'var(--reduction)'); if (showZ2) g += vec(z2, 'var(--cos)');
  res.list.forEach((w, i) => { g += vec(w, 'var(--first)', 3.5) + dot(w, 'var(--first)', res.list.length > 1 ? 'w' + i : 'w'); });
  g += dot(z1, 'var(--reduction)', 'z₁', 'z1'); if (showZ2) g += dot(z2, 'var(--cos)', 'z₂', 'z2');
  svg.innerHTML = g; svg._P = P;

  $('z1-alg').textContent = alg(z1); $('z1-pol').textContent = polar(z1);
  $('z2-alg').textContent = alg(z2); $('z2-pol').textContent = polar(z2);
  const w = res.list[0];
  $('result').innerHTML = res.error ? res.error : res.list.length > 1 ? res.list.map((x, i) => `w${i} = ${alg(x)}`).join('<br>') : `w = ${alg(w)}`;
  $('r-mod').textContent = w ? exact(mod(w)) : '—'; $('r-mod-n').textContent = w ? '≈ ' + fmt(mod(w)) + (res.list.length > 1 ? ' (todas as raízes)' : '') : '';
  $('r-arg').textContent = w && mod(w) > 1e-12 ? fmt(deg(arg(w)), 2) + '°' : '—'; $('r-arg-n').textContent = w && mod(w) > 1e-12 ? (res.list.length > 1 ? 'de w0 · ' : '') + polar(w) : 'o zero não tem argumento';
  $('steps').innerHTML = li(res.s);
}

segmented('op', v => { op = v; draw(); });
['a1', 'b1', 'a2', 'b2', 'n'].forEach(id => $(id).addEventListener('input', draw));
svg.addEventListener('pointerdown', e => { const h = e.target.dataset && e.target.dataset.h; if (h) { drag = h; svg.setPointerCapture(e.pointerId); } });
svg.addEventListener('pointerup', () => { drag = null; draw(); });
svg.addEventListener('pointermove', e => {
  if (!drag) return;
  const p = svgPoint(svg, e), P = svg._P, snap = v => Math.round(v * 2) / 2;
  const re = snap(Math.max(-range, Math.min(range, P.ix(p.x)))), im = snap(Math.max(-range, Math.min(range, P.iy(p.y))));
  const [a, b] = drag === 'z1' ? ['a1', 'b1'] : ['a2', 'b2'];
  $(a).value = fmt(re).replace('−', '-'); $(b).value = fmt(im).replace('−', '-');
  draw();
});
draw();
