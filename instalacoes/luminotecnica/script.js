const T = (x, y, s, c = 'var(--text)', a = 'middle', fs = 13, w = 400) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${fs}" font-weight="${w}" style="fill:${c}">${s}</text>`;
// name, W, lm, vida (h), IRC, cor
const L = [
  ['Incandescente', 60, 800, 1000, 100, '#ffb74d'],
  ['Halógena', 42, 630, 2000, 100, '#ffcc80'],
  ['Fluorescente compacta', 15, 900, 8000, 80, '#e0f2f1'],
  ['Fluorescente tubular T8', 32, 2700, 15000, 85, '#e3f2fd'],
  ['LED bulbo', 9, 810, 25000, 80, '#fff9c4'],
  ['LED tubular', 18, 2000, 30000, 80, '#fffde7']
];
$('lamp').innerHTML = L.map((l, i) => `<option value="${i}" ${i === 4 ? 'selected' : ''}>${l[0]} — ${l[1]} W, ${l[2]} lm</option>`).join('');

function need(E, A, u, fm, lm) { return Math.ceil(E * A / (u * fm) / lm); }
function calc() {
  const E = +$('amb').value, c = readNum($('c')), l = readNum($('l')), u = readNum($('u')), fm = readNum($('fm')), k = +$('lamp').value;
  if ([c, l, u, fm].some(v => isNaN(v) || v <= 0)) return;
  const A = c * l, phi = E * A / (u * fm), n = need(E, A, u, fm, L[k][2]), P = n * L[k][1];
  $('res').innerHTML = `<b>${n}</b> × ${L[k][0]} · ${P} W · ${fmt(P / A, 1)} W/m²`;
  $('steps').innerHTML = li([
    `Área: A = ${fmt(c)} × ${fmt(l)} = <b>${fmt(A)} m²</b>.`,
    `Fluxo total necessário: Φ = E · A ÷ (u · Fm) = ${E} · ${fmt(A)} ÷ (${fmt(u)} · ${fmt(fm)}) = <b>${fmt(phi, 0)} lm</b>.`,
    `Número de lâmpadas: n = Φ ÷ φ<sub>lâmpada</sub> = ${fmt(phi, 0)} ÷ ${L[k][2]} = ${fmt(phi / L[k][2], 2)} → <b>${n}</b> (arredonda para cima).`,
    `Iluminância obtida: ${fmt(n * L[k][2] * u * fm / A, 0)} lx. Potência instalada: ${n} × ${L[k][1]} W = <b>${P} W</b>.`
  ]);
  drawRoom(c, l, n, k, E); drawCmp(E, A, u, fm, k);
}
function drawRoom(c, l, n, k, E) {
  const sc = Math.min(360 / c, 240 / l), w = c * sc, h = l * sc, x0 = (420 - w) / 2, y0 = (300 - h) / 2 + 6;
  // grid distribution
  let cols = Math.max(1, Math.round(Math.sqrt(n * c / l))), rows = Math.ceil(n / cols);
  let s = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" style="fill:#000;fill-opacity:.25;stroke:var(--muted)" stroke-width="3"/>`, g = '';
  let placed = 0;
  for (let r = 0; r < rows; r++) { const inRow = Math.min(cols, n - placed); for (let q = 0; q < inRow; q++) { const x = x0 + w * (q + .5) / inRow, y = y0 + h * (r + .5) / rows; g += `<circle cx="${x}" cy="${y}" r="${Math.min(w / inRow, h / rows) * .7}" fill="url(#glow)"/>`; s += `<circle cx="${x}" cy="${y}" r="6" fill="${L[k][5]}" stroke="#555"/>`; placed++; } }
  $('room').innerHTML = `<defs><radialGradient id="glow"><stop offset="0" stop-color="${L[k][5]}" stop-opacity=".6"/><stop offset="1" stop-color="${L[k][5]}" stop-opacity="0"/></radialGradient></defs>${g}${s}${T(210, y0 - 8, `${fmt(c)} m`, 'var(--muted)', 'middle', 12)}${T(x0 - 8, y0 + h / 2, `${fmt(l)} m`, 'var(--muted)', 'end', 12)}`;
}
function drawCmp(E, A, u, fm, k) {
  const rows = L.map(l => { const n = need(E, A, u, fm, l[2]), P = n * l[1]; return { n, P, kwh: P * 6 * 30 / 1000, eff: l[2] / l[1] }; });
  const max = Math.max(...rows.map(r => r.P));
  let s = T(10, 18, 'potência instalada (W)', 'var(--muted)', 'start', 11);
  rows.forEach((r, i) => { const y = 30 + i * 50, w = r.P / max * 250; s += T(10, y + 14, L[i][0], i === k ? 'var(--first)' : 'var(--text)', 'start', 12, i === k ? 700 : 400) + `<rect x="10" y="${y + 20}" width="${Math.max(w, 2)}" height="16" rx="4" fill="${L[i][5]}" stroke="${i === k ? '#d27a1f' : '#0000'}" stroke-width="2"/>` + T(w + 18, y + 33, `${r.n} × ${L[i][1]} W = ${r.P} W · ${fmt(r.kwh, 0)} kWh/mês`, 'var(--muted)', 'start', 11); });
  $('cmp').innerHTML = s;
  $('tbl').innerHTML = `<table style="border-collapse:collapse;width:100%;font-size:.82rem;text-align:center"><tr>${['Lâmpada', 'lm/W', 'Vida (h)', 'IRC'].map(h => `<th style="padding:5px;border-bottom:1px solid var(--border);color:var(--muted)">${h}</th>`).join('')}</tr>${L.map((l, i) => `<tr style="${i === k ? 'background:#d27a1f33;font-weight:700' : ''}"><td style="text-align:left;padding:4px">${l[0]}</td><td>${fmt(rows[i].eff, 0)}</td><td>${fmt(l[3])}</td><td>${l[4]}</td></tr>`).join('')}</table>`;
}
['amb', 'lamp', 'c', 'l', 'u', 'fm'].forEach(k => $(k).addEventListener('input', calc));
calc();
