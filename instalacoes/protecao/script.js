const T = (x, y, s, c = 'var(--text)', a = 'middle', fs = 13, w = 400) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${fs}" font-weight="${w}" style="fill:${c}">${s}</text>`;
const MAG = { B: [3, 5], C: [5, 10], D: [10, 20] };
let curve = 'C';
// log axes: x = I/In 1..100, y = t 0.005..10000 s
const X = m => 50 + Math.log10(m) / 2 * 350, Y = t => 20 + (4 - Math.log10(t)) / (4 - Math.log10(0.005)) * 270;
const tTh = (m, k) => k / (m * m - 1);
function tripTime(m, which) { // which: 'min' | 'max'
  const [a, b] = MAG[curve], k = which === 'min' ? 120 : 1200, lim = which === 'min' ? 1.13 : 1.45;
  if (m <= lim) return Infinity;
  if (m >= (which === 'min' ? a : b)) return which === 'min' ? 0.005 : 0.02;
  return Math.min(tTh(m, k), 10000);
}
function curveChart() {
  const In = +$('in').value, v = +$('i').value, m = 10 ** v, I = m * In;
  $('io').textContent = `${fmt(I, 1)} A (${fmt(m, 2)} × In)`;
  let s = '';
  [1, 2, 3, 5, 10, 20, 50, 100].forEach(x => s += `<line x1="${X(x)}" y1="20" x2="${X(x)}" y2="290" style="stroke:var(--grid)"/>` + T(X(x), 306, x, 'var(--muted)', 'middle', 11));
  [0.01, 0.1, 1, 10, 100, 1000, 10000].forEach(t => s += `<line x1="50" y1="${Y(t)}" x2="400" y2="${Y(t)}" style="stroke:var(--grid)"/>` + T(45, Y(t) + 4, t < 1 ? fmt(t) : t >= 1000 ? t / 1000 + 'k' : t, 'var(--muted)', 'end', 10));
  s += T(225, 324, 'múltiplos de I<tspan font-size="9">n</tspan>', 'var(--muted)', 'middle', 11) + T(12, 155, 't (s)', 'var(--muted)', 'middle', 11);
  // band
  const pts = w => { let p = []; for (let lm = Math.log10(1.14); lm <= 2; lm += 0.01) { const t = tripTime(10 ** lm, w); if (isFinite(t)) p.push([X(10 ** lm), Y(Math.max(t, 0.005))]); } return p; };
  const pmin = pts('min'), pmax = pts('max');
  s += `<polygon points="${[...pmax, ...pmin.reverse()].map(p => p.join(',')).join(' ')}" style="fill:var(--first);fill-opacity:.25;stroke:var(--first)" stroke-width="2"/>`;
  const [a, b] = MAG[curve];
  s += `<rect x="${X(a)}" y="20" width="${X(b) - X(a)}" height="270" style="fill:var(--tan);fill-opacity:.08"/>` + T((X(a) + X(b)) / 2, 34, 'magnético', 'var(--tan)', 'middle', 11, 700) + T(X(2.2), 34, 'térmico', 'var(--first)', 'middle', 11, 700);
  // current marker
  const tmin = tripTime(m, 'min'), tmax = tripTime(m, 'max');
  s += `<line x1="${X(m)}" y1="20" x2="${X(m)}" y2="290" style="stroke:var(--reduction)" stroke-width="2.5"/>`;
  if (isFinite(tmax)) s += `<circle cx="${X(m)}" cy="${Y(Math.max(tmax, .005))}" r="6" style="fill:var(--reduction)"/>`;
  $('tc').innerHTML = s;
  let msg, steps;
  if (m <= 1.13) { msg = '✔ Não dispara: funcionamento normal'; steps = [`I = ${fmt(I, 1)} A ≤ 1,13 × I<sub>n</sub> = ${fmt(1.13 * In, 1)} A: corrente convencional de não atuação.`]; }
  else if (m < a) { msg = `🔥 Sobrecarga: disparo térmico em ${fmtT(Math.min(tmin, 3600))} a ${fmtT(tmax)}`; steps = [`O bimetal aquece com I² e entorta até destravar o mecanismo. Quanto maior a corrente, mais rápido.`, m < 1.45 ? 'Entre 1,13 e 1,45 I<sub>n</sub> pode demorar até 1 hora.' : `Acima de 1,45 I<sub>n</sub> (${fmt(1.45 * In, 1)} A) deve disparar em menos de 1 hora.`]; }
  else if (m < b) { msg = `⚠ Zona de transição da curva ${curve}: pode disparar instantaneamente ou pelo térmico`; steps = [`Entre ${a} e ${b} × I<sub>n</sub> (${a * In} a ${b * In} A) a curva ${curve} pode atuar no magnético.`]; }
  else { msg = '⚡ Curto-circuito: disparo magnético instantâneo (< 0,02 s)'; steps = [`I ≥ ${b} × I<sub>n</sub> = ${b * In} A: a bobina atrai o núcleo e abre o contato imediatamente.`]; }
  $('tres').innerHTML = msg; $('tsteps').innerHTML = li(steps);
}
const fmtT = t => !isFinite(t) ? '∞' : t >= 60 ? fmt(t / 60, 1) + ' min' : fmt(t, t < 1 ? 3 : 1) + ' s';

// ---- Quadro ----
const CIR = [['C1 Iluminação', 10, 600, 1500], ['C2 TUG sala/quartos', 20, 1200, 6000], ['C3 TUG cozinha', 20, 2000, 6000], ['C4 Chuveiro', 32, 5500, 9000]];
let q;
function reset() { q = { load: CIR.map(c => c[2]), trip: CIR.map(() => ''), dr: false, dps: '', log: ['Quadro energizado. Ajuste as cargas e provoque falhas para ver qual dispositivo atua.'] }; $('fuga').value = 0; renderCircs(); quadro(); }
function renderCircs() {
  $('circs').innerHTML = CIR.map((c, i) => `<div class="circ"><span><b>${c[0]}</b><br><small style="color:var(--muted)">DTM ${c[1]} A · curva C</small></span><input type="range" min="0" max="${c[3]}" step="50" value="${q.load[i]}" data-i="${i}"><output id="o${i}"></output></div>`).join('');
}
function quadro() {
  const V = 220, fuga = +$('fuga').value;
  $('fo').textContent = fuga + ' mA';
  if (fuga > 30 && !q.dr) { q.dr = true; q.log.push(`<b style="color:var(--sin)">DR desarmou</b>: fuga de ${fuga} mA > 30 mA. Todos os circuitos depois do DR foram desligados — a pessoa foi protegida.`); }
  CIR.forEach((c, i) => {
    const I = q.load[i] / V; $('o' + i).textContent = `${q.load[i]} W · ${fmt(I, 1)} A`;
    if (!q.trip[i] && I > 1.45 * c[1]) { q.trip[i] = 'sobrecarga'; q.log.push(`<b style="color:var(--first)">DTM ${c[0]} desarmou</b> por sobrecarga: ${fmt(I, 1)} A > 1,45 × ${c[1]} A.`); }
  });
  const on = i => !q.dr && !q.trip[i];
  const tot = CIR.reduce((s, c, i) => s + (on(i) ? q.load[i] / V : 0), 0);
  // SVG
  let s = `<rect x="10" y="10" width="420" height="400" rx="14" style="fill:var(--panel);stroke:var(--muted)" stroke-width="3"/>`;
  const live = !q.dr;
  s += `<path d="M220 30 V70" stroke="#e53935" stroke-width="5"/>` + T(232, 45, 'entrada 220 V', 'var(--muted)', 'start', 11);
  s += brk(190, 70, 60, 'DTM geral 50 A', true, 'var(--first)');
  s += `<path d="M220 140 V160" stroke="#e53935" stroke-width="5"/>`;
  s += brk(170, 160, 100, q.dr ? 'DR desarmado' : 'DR 30 mA', !q.dr, 'var(--sin)', 'dr');
  s += `<rect x="40" y="245" width="360" height="10" rx="4" fill="#e53935" ${live ? '' : 'opacity=".3"'}/>` + T(40, 240, 'barramento', 'var(--muted)', 'start', 10);
  s += `<path d="M220 230 V245" stroke="#e53935" stroke-width="5" ${live ? '' : 'opacity=".3"'}/>`;
  CIR.forEach((c, i) => { const x = 50 + i * 90; s += brk(x, 280, 55, `${c[1]} A`, on(i), q.trip[i] ? 'var(--tan)' : 'var(--first)', 'c' + i) + T(x + 30, 352, c[0].split(' ')[0], 'var(--text)', 'middle', 12, 700) + `<circle cx="${x + 30}" cy="372" r="8" fill="${on(i) && q.load[i] ? '#ffd54f' : '#555'}"/>`; });
  // DPS to PE
  s += `<rect x="370" y="160" width="46" height="60" rx="6" style="fill:var(--panel);stroke:var(--reduction)" stroke-width="2"/>` + T(393, 195, 'DPS', 'var(--reduction)', 'middle', 12, 800);
  s += `<path d="M393 220 V245 M393 160 V140 H415 V395 H340" fill="none" stroke="#43a047" stroke-width="4"/><rect x="300" y="388" width="45" height="12" fill="#43a047"/>` + T(322, 383, 'PE', '#43a047', 'middle', 10, 800);
  if (q.dps) s += `<path d="M393 245 V220 M415 160 V395" stroke="#ffeb3b" stroke-width="6" class="live" style="stroke-dasharray:8 6"/>`;
  s += T(220, 405, `corrente total: ${fmt(tot, 1)} A`, 'var(--muted)', 'middle', 11);
  $('qd').innerHTML = s;
  $('qlog').innerHTML = li(q.log.slice(-4));
}
function brk(x, y, h, lab, on, col, k = '') {
  return `<g class="brk" data-k="${k}"><rect x="${x}" y="${y}" width="${k === 'dr' ? 100 : 60}" height="${h}" rx="6" style="fill:var(--bg);stroke:${col}" stroke-width="2"/><rect x="${x + (k === 'dr' ? 40 : 20)}" y="${y + (on ? 10 : h - 30)}" width="20" height="20" rx="3" style="fill:${on ? col : 'var(--muted)'}"/>${T(x + (k === 'dr' ? 50 : 30), y + h / 2 + 4, on ? 'I' : 'O', 'var(--muted)', 'middle', 10, 700)}</g>${k.startsWith('c') ? '' : T(x + (k === 'dr' ? 110 : 70), y + h / 2 + 4, lab, col, 'start', 11, 700)}${k.startsWith('c') ? T(x + 30, y - 6, lab, col, 'middle', 11, 700) : ''}`;
}
$('circs').addEventListener('input', e => { const i = e.target.dataset.i; if (i != null) { q.load[i] = +e.target.value; quadro(); } });
$('fuga').addEventListener('input', quadro);
$('sc').addEventListener('click', () => { if (!q.trip[1]) { q.trip[1] = 'curto'; q.log.push('<b style="color:var(--tan)">Curto-circuito no C2</b>: corrente de centenas de ampères; o disparo magnético do DTM 20 A abriu em milissegundos. Os demais circuitos continuam funcionando (seletividade).'); } quadro(); });
$('surge').addEventListener('click', () => { q.dps = 'x'; q.log.push('<b style="color:var(--reduction)">Surto de tensão</b>: o DPS conduziu o pico (milhares de volts por microssegundos) para o barramento de proteção. Os aparelhos não sofreram a sobretensão e nada desligou.'); quadro(); setTimeout(() => { q.dps = ''; quadro(); }, 1500); });
$('reset').addEventListener('click', reset);
$('qd').addEventListener('click', e => { const g = e.target.closest('.brk'); if (!g) return; const k = g.dataset.k; if (k === 'dr' && q.dr) { if (+$('fuga').value > 30) q.log.push('O DR desarma de novo: a fuga continua. Elimine o defeito antes de religar.'); else { q.dr = false; q.log.push('DR rearmado.'); } } else if (k.startsWith('c')) { const i = +k[1]; if (q.trip[i]) { q.trip[i] = ''; q.log.push(`${CIR[i][0]} rearmado.`); } } quadro(); });
$('curve').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; curve = b.dataset.v; [...$('curve').children].forEach(x => x.classList.toggle('on', x === b)); curveChart(); });
['in', 'i'].forEach(k => $(k).addEventListener('input', curveChart));
curveChart(); reset();
