let solve = 'I', load = 'R';
function seg(id, cb) { $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; [...$(id).children].forEach(x => x.classList.toggle('on', x === b)); cb(b.dataset.v); }); }
const T = (x, y, s, c = 'var(--text)', a = 'middle', fs = 14, w = 400) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${fs}" font-weight="${w}" style="fill:${c}">${s}</text>`;

function ohm() {
  ['V', 'R', 'I'].forEach(k => $(k).disabled = k === solve);
  let V = readNum($('V')), R = readNum($('R')), I = readNum($('I')), st = [];
  $('oerr').textContent = '';
  if (solve === 'I') { if (isNaN(V) || isNaN(R) || R <= 0) return $('oerr').textContent = 'Informe V e R (R > 0).'; I = V / R; $('I').value = fmt(I, 3); st = [`I = V ÷ R`, `I = ${fmt(V)} ÷ ${fmt(R)} = <b>${fmt(I, 3)} A</b>`]; }
  if (solve === 'V') { if (isNaN(I) || isNaN(R)) return $('oerr').textContent = 'Informe R e I.'; V = R * I; $('V').value = fmt(V, 3); st = [`V = R · I`, `V = ${fmt(R)} · ${fmt(I)} = <b>${fmt(V, 3)} V</b>`]; }
  if (solve === 'R') { if (isNaN(V) || isNaN(I) || I <= 0) return $('oerr').textContent = 'Informe V e I (I > 0).'; R = V / I; $('R').value = fmt(R, 3); st = [`R = V ÷ I`, `R = ${fmt(V)} ÷ ${fmt(I)} = <b>${fmt(R, 3)} Ω</b>`]; }
  const P = V * I;
  st.push(`Potência dissipada: P = V · I = ${fmt(V)} · ${fmt(I, 3)} = <b>${fmt(P, 1)} W</b> (também R·I² = ${fmt(R * I * I, 1)} W).`);
  $('osteps').innerHTML = li(st);
  $('ores').innerHTML = `V = ${fmt(V, 2)} V · R = ${fmt(R, 2)} Ω · I = ${fmt(I, 3)} A · P = ${fmt(P, 1)} W`;
  // Circuit: source left, resistor right, animated charges speed ~ I
  const sp = Math.max(0.6, 8 / Math.max(Math.abs(I), 0.05));
  let s = `<path d="M70 40 H350 V170 H70 Z" fill="none" style="stroke:var(--muted)" stroke-width="3"/>
  <path id="loop" d="M70 40 H350 V170 H70 Z" fill="none" stroke="none"/>
  <rect x="40" y="80" width="60" height="50" rx="8" style="fill:var(--panel);stroke:var(--first)" stroke-width="2"/>${T(70, 100, '+', 'var(--first)', 'middle', 16, 700)}${T(70, 122, `${fmt(V, 1)} V`, 'var(--first)', 'middle', 12, 700)}
  <path d="M350 70 l-12 7 l24 10 l-24 10 l24 10 l-24 10 l24 10 l-12 7" fill="none" style="stroke:var(--tan);fill:var(--panel)" stroke-width="3"/>${T(372, 110, `${fmt(R, 1)} Ω`, 'var(--tan)', 'start', 13, 700)}
  ${T(210, 30, `I = ${fmt(I, 2)} A →`, 'var(--sin)', 'middle', 14, 700)}`;
  for (let k = 0; k < 10; k++) s += `<circle r="5" style="fill:var(--sin)"><animateMotion dur="${sp}s" begin="-${sp * k / 10}s" repeatCount="indefinite"><mpath href="#loop"/></animateMotion></circle>`;
  $('circ').innerHTML = s;
}

function power() {
  const P = readNum($('P')), V = readNum($('Vac'));
  let fp = load === 'R' ? 1 : +$('fp').value;
  $('fp').disabled = load === 'R'; if (load === 'R') $('fp').value = 1;
  $('fpo').textContent = fmt(fp, 2);
  if (isNaN(P) || isNaN(V) || V <= 0) return;
  const phi = Math.acos(fp), S = P / fp, Q = S * Math.sin(phi), I = S / V, sg = load === 'C' ? -1 : 1;
  // Triangle
  const sc = 300 / Math.max(S, 1), x0 = 50, y0 = load === 'C' ? 30 : 190, px = x0 + P * sc, qy = y0 - sg * Q * sc;
  $('tri').innerHTML = `<polygon points="${x0},${y0} ${px},${y0} ${px},${qy}" style="fill:var(--first);fill-opacity:.12"/>
   <line x1="${x0}" y1="${y0}" x2="${px}" y2="${y0}" style="stroke:var(--sin)" stroke-width="4"/>
   <line x1="${px}" y1="${y0}" x2="${px}" y2="${qy}" style="stroke:var(--cos)" stroke-width="4"/>
   <line x1="${x0}" y1="${y0}" x2="${px}" y2="${qy}" style="stroke:var(--first)" stroke-width="4"/>
   ${T((x0 + px) / 2, y0 + sg * 20, `P = ${fmt(P, 0)} W`, 'var(--sin)', 'middle', 13, 700)}
   ${Q > 1 ? T(px + 8, (y0 + qy) / 2, `Q = ${fmt(Q, 0)} var`, 'var(--cos)', 'start', 13, 700) : ''}
   ${T((x0 + px) / 2 - 12, (y0 + qy) / 2 - sg * 8, `S = ${fmt(S, 0)} VA`, 'var(--first)', 'end', 13, 700)}
   ${phi > 0.02 ? T(x0 + 48, y0 - sg * 8, `φ = ${fmt(deg(phi), 1)}°`, 'var(--muted)', 'start', 12) : ''}`;
  // Waves
  let v = '', i = '';
  for (let x = 0; x <= 400; x += 4) { const t = x / 400 * 4 * Math.PI; v += `${x ? 'L' : 'M'}${10 + x} ${75 - 55 * Math.sin(t)}`; i += `${x ? 'L' : 'M'}${10 + x} ${75 - 35 * Math.sin(t - sg * phi)}`; }
  $('wave').innerHTML = `<line x1="10" y1="75" x2="410" y2="75" style="stroke:var(--grid)"/><path d="${v}" fill="none" style="stroke:var(--first)" stroke-width="2.5"/><path d="${i}" fill="none" style="stroke:var(--sin)" stroke-width="2.5"/>${T(16, 16, 'tensão v(t)', 'var(--first)', 'start', 12, 700)}${T(110, 16, 'corrente i(t)', 'var(--sin)', 'start', 12, 700)}${T(405, 16, load === 'R' ? 'em fase' : load === 'L' ? `corrente atrasada ${fmt(deg(phi), 0)}°` : `corrente adiantada ${fmt(deg(phi), 0)}°`, 'var(--muted)', 'end', 12)}`;
  $('psteps').innerHTML = li([
    `Fator de potência: fp = cos φ = ${fmt(fp, 2)} → φ = ${fmt(deg(phi), 1)}°.`,
    `Potência aparente: S = P ÷ fp = ${fmt(P)} ÷ ${fmt(fp, 2)} = <b>${fmt(S, 1)} VA</b>.`,
    `Potência reativa: Q = S · sen φ = <b>${fmt(Q, 1)} var</b> ${load === 'C' ? '(capacitiva)' : load === 'L' ? '(indutiva)' : ''}. Confere: S² = P² + Q².`,
    `Corrente na linha: I = S ÷ V = ${fmt(S, 1)} ÷ ${fmt(V)} = <b>${fmt(I, 2)} A</b>${fp < 1 ? ` — com fp = 1 seriam só ${fmt(P / V, 2)} A.` : '.'}`
  ]);
}

function energy() {
  const P = readNum($('ep')), h = readNum($('eh')), t = readNum($('et'));
  if ([P, h, t].some(isNaN)) return;
  const kwh = P * h * 30 / 1000, cost = kwh * t;
  $('esteps').innerHTML = li([`Energia por dia: E = ${fmt(P)} W × ${fmt(h)} h = ${fmt(P * h)} Wh = ${fmt(P * h / 1000, 3)} kWh.`, `Em 30 dias: <b>${fmt(kwh, 2)} kWh</b>.`, `Custo: ${fmt(kwh, 2)} kWh × R$ ${fmt(t, 2)} = <b>R$ ${fmt(cost, 2)}</b> por mês.`]);
  const max = 200, w = Math.min(780, kwh / max * 780);
  $('ebar').innerHTML = `<rect x="30" y="30" width="780" height="28" rx="6" style="fill:var(--grid)"/><rect x="30" y="30" width="${w}" height="28" rx="6" style="fill:var(--first)"/>${T(30, 20, '0 kWh', 'var(--muted)', 'start', 12)}${T(810, 20, '200 kWh/mês (consumo típico de uma casa)', 'var(--muted)', 'end', 12)}${T(Math.max(40, Math.min(w + 36, 760)), 80, `${fmt(kwh, 1)} kWh · R$ ${fmt(cost, 2)}`, 'var(--text)', 'middle', 13, 700)}`;
}

seg('solve', v => { solve = v; ohm(); });
seg('load', v => { load = v; if (v !== 'R' && +$('fp').value === 1) $('fp').value = 0.8; power(); });
['V', 'R', 'I'].forEach(k => $(k).addEventListener('input', ohm));
['P', 'Vac', 'fp'].forEach(k => $(k).addEventListener('input', power));
$('dev').addEventListener('change', () => { $('ep').value = $('dev').value; energy(); });
['ep', 'eh', 'et'].forEach(k => $(k).addEventListener('input', energy));
ohm(); power(); energy();
