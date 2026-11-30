const svg = $('tri');
const W = 600, H = 440, PAD = 50;
svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
// Triangle in "units": A at the origin, C = (b, 0) is the right angle, B = (b, a).
let tri = { a: 3, b: 4 }, K = 60; // K: pixels per unit

function scaleFor(t) { return Math.min((W - 2 * PAD - 60) / t.b, (H - 2 * PAD) / t.a); }

function draw() {
  const { a, b } = tri, c = Math.hypot(a, b), k = K;
  const A = [PAD, H - PAD], C = [PAD + b * k, H - PAD], B = [PAD + b * k, H - PAD - a * k];
  const alpha = Math.atan2(a, b), r = Math.min(46, b * k / 3);
  const arcEnd = [A[0] + r * Math.cos(alpha), A[1] - r * Math.sin(alpha)];
  const sq = 16;
  const mid = (p, q, dx, dy) => [(p[0] + q[0]) / 2 + dx, (p[1] + q[1]) / 2 + dy];
  const nx = -Math.sin(alpha), ny = -Math.cos(alpha); // outward normal of the hypotenuse
  const mh = mid(A, B, nx * 22, ny * 22), mo = mid(C, B, 34, 0), ma = mid(A, C, 0, 26);
  svg.innerHTML = `
    <polygon points="${A} ${B} ${C}" style="fill:var(--reduction);fill-opacity:.07"/>
    <line x1="${A[0]}" y1="${A[1]}" x2="${C[0]}" y2="${C[1]}" style="stroke:var(--cos)" stroke-width="5" stroke-linecap="round"/>
    <line x1="${C[0]}" y1="${C[1]}" x2="${B[0]}" y2="${B[1]}" style="stroke:var(--sin)" stroke-width="5" stroke-linecap="round"/>
    <line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" style="stroke:var(--first)" stroke-width="5" stroke-linecap="round"/>
    <path d="M${C[0] - sq} ${C[1]} V${C[1] - sq} H${C[0]}" fill="none" style="stroke:var(--muted)" stroke-width="1.5"/>
    <path d="M${A[0] + r} ${A[1]} A${r} ${r} 0 0 0 ${arcEnd}" fill="none" style="stroke:var(--reduction)" stroke-width="3"/>
    <text x="${A[0] + r + 8}" y="${A[1] - 10}" font-size="16" font-weight="700" style="fill:var(--reduction)">α</text>
    <text x="${B[0] - 14}" y="${B[1] + 38}" font-size="15" font-weight="700" style="fill:var(--muted)">β</text>
    <text x="${A[0] - 18}" y="${A[1] + 18}" font-size="16" font-weight="700" style="fill:var(--text)">A</text>
    <text x="${C[0] + 8}" y="${C[1] + 18}" font-size="16" font-weight="700" style="fill:var(--text)">C</text>
    <text x="${B[0] + 10}" y="${B[1] - 8}" font-size="16" font-weight="700" style="fill:var(--text)">B</text>
    <text x="${mo[0]}" y="${mo[1]}" font-size="15" font-weight="700" style="fill:var(--sin)">${fmt(a, 2)}</text>
    <text x="${ma[0]}" y="${ma[1]}" text-anchor="middle" font-size="15" font-weight="700" style="fill:var(--cos)">${fmt(b, 2)}</text>
    <text x="${mh[0]}" y="${mh[1]}" text-anchor="middle" font-size="15" font-weight="700" style="fill:var(--first)">${fmt(c, 2)}</text>
    <circle id="handle" cx="${B[0]}" cy="${B[1]}" r="10" style="fill:var(--text);cursor:grab"/>`;
  results();
}

function results() {
  const { a, b } = tri, c = Math.hypot(a, b), al = deg(Math.atan2(a, b));
  $('r-sin').textContent = fmt(a / c); $('r-sin-n').textContent = `${fmt(a, 2)} ÷ ${fmt(c, 2)}`;
  $('r-cos').textContent = fmt(b / c); $('r-cos-n').textContent = `${fmt(b, 2)} ÷ ${fmt(c, 2)}`;
  $('r-tan').textContent = fmt(a / b); $('r-tan-n').textContent = `${fmt(a, 2)} ÷ ${fmt(b, 2)}`;
  $('r-ang').textContent = `α = ${fmt(al, 2)}°`; $('r-ang-n').textContent = `β = 90° − α = ${fmt(90 - al, 2)}°`;
  $('r-pit').textContent = `${fmt(c * c, 2)} = ${fmt(a * a, 2)} + ${fmt(b * b, 2)}`; $('r-pit-n').textContent = 'hipotenusa² = cateto² + cateto²';
  $('r-area').textContent = fmt(a * b / 2, 2); $('r-per').textContent = 'área = cateto × cateto ÷ 2 · perímetro = ' + fmt(a + b + c, 2);
  $('steps').innerHTML = li([
    `A hipotenusa é o lado oposto ao ângulo reto (90°), o maior lado: <b>${fmt(c, 2)}</b>.`,
    `Para o ângulo α, o cateto <b>oposto</b> é o que não toca α (${fmt(a, 2)}) e o <b>adjacente</b> é o que forma α junto com a hipotenusa (${fmt(b, 2)}).`,
    `sen α = ${fmt(a, 2)}/${fmt(c, 2)} ≈ ${fmt(a / c)}, cos α = ${fmt(b, 2)}/${fmt(c, 2)} ≈ ${fmt(b / c)}, tan α = ${fmt(a, 2)}/${fmt(b, 2)} ≈ ${fmt(a / b)}.`,
    `O ângulo: α = arctan(${fmt(a / b)}) ≈ ${fmt(al, 2)}°. Como os ângulos somam 180°, β = 90° − α ≈ ${fmt(90 - al, 2)}°.`,
    `Note que sen α = cos β e sen²α + cos²α = ${fmt((a / c) ** 2 + (b / c) ** 2)} = 1.`
  ]);
}

let dragging = false;
svg.addEventListener('pointerdown', e => { if (e.target.id === 'handle') { dragging = true; svg.setPointerCapture(e.pointerId); } });
svg.addEventListener('pointerup', () => dragging = false);
svg.addEventListener('pointermove', e => {
  if (!dragging) return;
  const p = svgPoint(svg, e), k = K;
  const b = Math.round(Math.min(Math.max((p.x - PAD) / k, 0.5), (W - 2 * PAD - 60) / k) * 10) / 10;
  const a = Math.round(Math.min(Math.max((H - PAD - p.y) / k, 0.5), (H - 2 * PAD) / k) * 10) / 10;
  tri = { a, b }; ['in-a', 'in-b', 'in-c', 'in-alpha'].forEach(id => $(id).value = ''); $('solve-steps').innerHTML = ''; $('solve-err').textContent = '';
  draw();
});

function solve() {
  const v = { a: readNum($('in-a')), b: readNum($('in-b')), c: readNum($('in-c')), al: readNum($('in-alpha')) };
  const given = Object.keys(v).filter(k => !isNaN(v[k]));
  const err = m => { $('solve-err').textContent = m; $('solve-steps').innerHTML = ''; };
  if (given.length < 2) return err(given.length ? 'Preencha mais um campo.' : '');
  if (given.length > 2) return err('Preencha apenas dois campos.');
  if (given.some(k => v[k] <= 0)) return err('Os valores devem ser positivos.');
  let { a, b, c, al } = v; const s = [];
  if (!isNaN(al) && (al >= 90)) return err('α deve estar entre 0° e 90°.');
  const t = rad(al);
  if (given.includes('a') && given.includes('b')) { c = Math.hypot(a, b); s.push(`Pitágoras: h² = ${fmt(a)}² + ${fmt(b)}² = ${fmt(a * a + b * b)} → h = ${exact(c)} ≈ ${fmt(c)}.`); }
  else if (given.includes('a') && given.includes('c')) { if (a >= c) return err('A hipotenusa deve ser maior que o cateto.'); b = Math.sqrt(c * c - a * a); s.push(`Pitágoras: adjacente² = ${fmt(c)}² − ${fmt(a)}² = ${fmt(c * c - a * a)} → adjacente = ${exact(b)} ≈ ${fmt(b)}.`); }
  else if (given.includes('b') && given.includes('c')) { if (b >= c) return err('A hipotenusa deve ser maior que o cateto.'); a = Math.sqrt(c * c - b * b); s.push(`Pitágoras: oposto² = ${fmt(c)}² − ${fmt(b)}² = ${fmt(c * c - b * b)} → oposto = ${exact(a)} ≈ ${fmt(a)}.`); }
  else if (given.includes('al') && given.includes('c')) { a = c * Math.sin(t); b = c * Math.cos(t); s.push(`sen ${fmt(al)}° = oposto ÷ ${fmt(c)} → oposto = ${fmt(c)} · sen ${fmt(al)}° ≈ ${fmt(a)}.`, `cos ${fmt(al)}° = adjacente ÷ ${fmt(c)} → adjacente = ${fmt(c)} · cos ${fmt(al)}° ≈ ${fmt(b)}.`); }
  else if (given.includes('al') && given.includes('a')) { c = a / Math.sin(t); b = a / Math.tan(t); s.push(`sen ${fmt(al)}° = ${fmt(a)} ÷ h → h = ${fmt(a)} ÷ sen ${fmt(al)}° ≈ ${fmt(c)}.`, `tan ${fmt(al)}° = ${fmt(a)} ÷ adjacente → adjacente = ${fmt(a)} ÷ tan ${fmt(al)}° ≈ ${fmt(b)}.`); }
  else if (given.includes('al') && given.includes('b')) { c = b / Math.cos(t); a = b * Math.tan(t); s.push(`cos ${fmt(al)}° = ${fmt(b)} ÷ h → h = ${fmt(b)} ÷ cos ${fmt(al)}° ≈ ${fmt(c)}.`, `tan ${fmt(al)}° = oposto ÷ ${fmt(b)} → oposto = ${fmt(b)} · tan ${fmt(al)}° ≈ ${fmt(a)}.`); }
  if (isNaN(al)) { al = deg(Math.atan2(a, b)); s.push(`α = arctan(oposto ÷ adjacente) = arctan(${fmt(a / b)}) ≈ ${fmt(al, 2)}°.`); }
  s.push(`β = 90° − α ≈ ${fmt(90 - al, 2)}°.`, `<b>Resultado:</b> oposto ≈ ${fmt(a)}, adjacente ≈ ${fmt(b)}, hipotenusa ≈ ${fmt(c)}, α ≈ ${fmt(al, 2)}°.`);
  $('solve-err').textContent = ''; $('solve-steps').innerHTML = li(s);
  tri = { a, b }; K = scaleFor(tri); draw();
}
['in-a', 'in-b', 'in-c', 'in-alpha'].forEach(id => $(id).addEventListener('input', solve));
draw();
