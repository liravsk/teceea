const T = (x, y, s, c = 'var(--text)', a = 'middle', fs = 13, w = 400) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${fs}" font-weight="${w}" style="fill:${c}">${s}</text>`;
// Zone boundaries (mA, ms) — simplified IEC 60479 curves
const B = [[10, 10000], [12, 2000], [25, 500], [100, 100], [200, 10]], C1 = [[40, 10000], [50, 3000], [60, 1000], [120, 500], [500, 100], [500, 10]];
const lx = mA => 40 + (Math.log10(mA) + 1) / 5 * 360, ly = ms => 290 - (Math.log10(ms) - 1) / 3 * 260;
function curveAt(c, ms) { // current (mA) of curve at time ms (log interp)
  for (let k = 0; k < c.length - 1; k++) { const [a1, t1] = c[k], [a2, t2] = c[k + 1]; if (ms <= t1 && ms >= t2) { const f = t1 === t2 ? 0 : (Math.log10(t1) - Math.log10(ms)) / (Math.log10(t1) - Math.log10(t2)); return 10 ** (Math.log10(a1) + f * (Math.log10(a2) - Math.log10(a1))); } }
  return ms > c[0][1] ? c[0][0] : c[c.length - 1][0];
}
const ZN = [['Zona 1', 'var(--sin)', 'imperceptível'], ['Zona 2', '#7fa9ff', 'percepção, formigamento'], ['Zona 3', 'var(--first)', 'contração muscular, não consegue soltar'], ['Zona 4', 'var(--tan)', 'risco de fibrilação ventricular']];

function zoneOf(mA, ms) { if (mA < 0.5) return 0; if (mA < curveAt(B, ms)) return 1; if (mA < curveAt(C1, ms)) return 2; return 3; }

function sim() {
  const V = +$('v').value, R = +$('pele').value * +$('perc').value, t = +$('t').value, ms = t * 1000;
  $('to').textContent = fmt(t, 2) + ' s';
  const mA = V / R * 1000, z = zoneOf(mA, ms), heart = $('perc').selectedIndex !== 0 || true;
  $('res').innerHTML = `I = <b>${fmt(mA, 1)} mA</b> por ${fmt(t, 2)} s → <span style="color:${ZN[z][1]}">${ZN[z][0]}: ${ZN[z][2]}</span>`;
  $('steps').innerHTML = li([`Resistência do corpo no percurso: R ≈ ${fmt(R, 0)} Ω.`, `Lei de Ohm: I = V ÷ R = ${V} ÷ ${fmt(R, 0)} = ${fmt(V / R, 4)} A = <b>${fmt(mA, 1)} mA</b>.`, z === 3 ? 'O DR de 30 mA desligaria o circuito em menos de 0,3 s, reduzindo muito o risco (se a corrente fosse para a terra).' : z === 2 ? 'Mesmo sem fibrilação, a contração pode impedir a vítima de se soltar, prolongando o tempo de exposição.' : 'Dentro dos limites considerados não perigosos para esse tempo.']);
  drawBody(mA, z); drawZones(mA, ms, z);
}

function drawBody(mA, z) {
  const p = $('perc').selectedIndex, col = ZN[z][1];
  const fig = `<g style="stroke:var(--text)" stroke-width="5" stroke-linecap="round" fill="none"><circle cx="210" cy="55" r="22"/><line x1="210" y1="77" x2="210" y2="180"/><line x1="210" y1="100" x2="140" y2="140"/><line x1="210" y1="100" x2="280" y2="140"/><line x1="210" y1="180" x2="175" y2="265"/><line x1="210" y1="180" x2="245" y2="265"/></g>`;
  const paths = [['M140 140 L210 100 L280 140', [140, 140], [280, 140]], ['M140 140 L210 100 L210 180 L175 265 M210 180 L245 265', [140, 140], [210, 275]], ['M140 140 L210 100 L210 125', [140, 140], [210, 125]]];
  const [d, a, b] = paths[p], dur = Math.max(.3, 6 / Math.max(mA, 1));
  const src = `<rect x="40" y="125" width="70" height="30" rx="6" style="fill:var(--tan);fill-opacity:.25;stroke:var(--tan)"/>${T(75, 145, '⚡ ' + $('v').value + ' V', 'var(--tan)', 'middle', 12, 700)}<line x1="110" y1="140" x2="${a[0]}" y2="${a[1]}" style="stroke:var(--tan)" stroke-width="3"/>`;
  const dst = p === 0 ? `<rect x="310" y="125" width="70" height="30" rx="6" style="fill:var(--muted);fill-opacity:.2;stroke:var(--muted)"/>${T(345, 145, 'massa / 0 V', 'var(--muted)', 'middle', 11)}<line x1="280" y1="140" x2="310" y2="140" style="stroke:var(--muted)" stroke-width="3"/>`
    : `<line x1="120" y1="282" x2="300" y2="282" style="stroke:var(--muted)" stroke-width="3"/>${T(210, 298, 'terra', 'var(--muted)', 'middle', 11)}`;
  const heart = p === 2 || p === 1 ? `<path d="M210 128 c-12 -14 -26 0 -14 12 l14 12 l14 -12 c12 -12 -2 -26 -14 -12z" style="fill:${z === 3 ? 'var(--tan)' : '#e57373'}">${z === 3 ? '<animateTransform attributeName="transform" type="scale" additive="sum" values="1;1.08;0.95;1.1;1" dur=".25s" repeatCount="indefinite"/>' : ''}</path>` : '';
  let dots = `<path id="bp" d="${d}" fill="none" stroke="none"/><path d="${d}" fill="none" style="stroke:${col}" stroke-width="9" stroke-opacity=".35" stroke-linecap="round"/>`;
  if (mA >= 0.5) for (let k = 0; k < 8; k++) dots += `<circle r="4" style="fill:${col}"><animateMotion dur="${dur}s" begin="-${dur * k / 8}s" repeatCount="indefinite"><mpath href="#bp"/></animateMotion></circle>`;
  $('body').innerHTML = src + dst + fig + dots + heart + T(210, 22, `${fmt(mA, 1)} mA`, col, 'middle', 16, 800);
}

function drawZones(mA, ms, z) {
  let s = '';
  const poly = c => c.map(([a, t]) => `${lx(a)},${ly(t)}`).join(' ');
  // fills
  s += `<rect x="40" y="30" width="360" height="260" style="fill:#7fa9ff;fill-opacity:.12"/>`;
  s += `<rect x="40" y="30" width="${lx(0.5) - 40}" height="260" style="fill:var(--sin);fill-opacity:.15"/>`;
  s += `<polygon points="${poly(B)} ${lx(10000)},${ly(10)} ${lx(10000)},${ly(10000)}" style="fill:var(--first);fill-opacity:.18"/>`;
  s += `<polygon points="${poly(C1)} ${lx(10000)},${ly(10)} ${lx(10000)},${ly(10000)}" style="fill:var(--tan);fill-opacity:.25"/>`;
  s += `<polyline points="${poly(B)}" fill="none" style="stroke:var(--first)" stroke-width="2"/><polyline points="${poly(C1)}" fill="none" style="stroke:var(--tan)" stroke-width="2"/><line x1="${lx(0.5)}" y1="30" x2="${lx(0.5)}" y2="290" style="stroke:var(--sin)" stroke-width="2"/>`;
  [0.1, 1, 10, 100, 1000, 10000].forEach(a => s += `<line x1="${lx(a)}" y1="290" x2="${lx(a)}" y2="295" style="stroke:var(--muted)"/>` + T(lx(a), 308, fmt(a), 'var(--muted)', 'middle', 11));
  [10, 100, 1000, 10000].forEach(t => s += T(34, ly(t) + 4, t >= 1000 ? t / 1000 + ' s' : t + ' ms', 'var(--muted)', 'end', 11));
  s += T(220, 325, 'corrente pelo corpo (mA)', 'var(--muted)', 'middle', 11) + T(lx(0.15), 45, '1', 'var(--sin)', 'middle', 15, 800) + T(lx(2), 45, '2', '#7fa9ff', 'middle', 15, 800) + T(lx(25), 45, '3', 'var(--first)', 'middle', 15, 800) + T(lx(1500), 45, '4', 'var(--tan)', 'middle', 15, 800);
  s += `<line x1="${lx(30)}" y1="30" x2="${lx(30)}" y2="290" style="stroke:var(--text)" stroke-dasharray="3 4" stroke-opacity=".5"/>` + T(lx(30) + 4, 280, 'DR 30 mA', 'var(--muted)', 'start', 10);
  const cx = lx(Math.min(Math.max(mA, 0.1), 10000)), cy = ly(Math.min(Math.max(ms, 10), 10000));
  s += `<circle cx="${cx}" cy="${cy}" r="8" style="fill:${ZN[z][1]};stroke:var(--text)" stroke-width="2"/>`;
  $('zones').innerHTML = s;
}

// ---- Medidas de controle ----
const M = [
  ['des', 'Desenergização', 'Seccionar, impedir reenergização (bloqueio), constatar ausência de tensão, aterrar temporariamente, proteger elementos energizados próximos e sinalizar. É a medida prioritária da NR-10.'],
  ['ebt', 'Extrabaixa tensão (SELV/PELV)', 'Alimentar com tensão ≤ 50 V CA (ou 120 V CC), por fonte de segurança isolada. Mesmo em contato, a corrente fica abaixo dos limites perigosos.'],
  ['ant', 'Anteparo e obstáculo', 'Impedem a aproximação ou o contato acidental com partes vivas, mas não o contato intencional. Uso restrito a locais acessíveis só a pessoas advertidas ou qualificadas.'],
  ['blo', 'Bloqueio e impedimento', 'Cadeado e etiqueta no dispositivo de manobra para que ninguém religue o circuito enquanto há trabalho em andamento.'],
  ['bar', 'Barreira e invólucro', 'Caixas, tampas e quadros que envolvem as partes vivas (grau de proteção IP). Só podem ser removidos com ferramenta ou chave.'],
  ['alc', 'Colocação fora de alcance', 'Partes vivas mantidas a uma distância que não possa ser alcançada pela mão (ex.: linhas aéreas em altura).'],
  ['equ', 'Equipotencialização e aterramento', 'Interligar massas e elementos condutores ao terra: em uma falha, todos ficam no mesmo potencial e a corrente de falta circula pelo condutor de proteção.'],
  ['sec', 'Seccionamento automático', 'Dispositivo (DR ou disjuntor) desliga a alimentação automaticamente quando ocorre uma falta, antes que a tensão de contato cause dano.'],
  ['iso', 'Isolação das partes vivas', 'Condutores e terminais recobertos por material isolante que só pode ser removido destruindo-o.'],
  ['dup', 'Isolação dupla ou reforçada', 'Equipamentos classe II (símbolo ▣): duas camadas de isolação, dispensam o condutor de proteção.'],
  ['sep', 'Separação elétrica', 'Transformador de separação alimenta um único equipamento por um circuito isolado da terra: tocar um condutor não fecha caminho para a corrente.']
];
let mk = 'des';
function drawMeasure() {
  const [, name, txt] = M.find(m => m[0] === mk);
  $('mtext').innerHTML = `<b>${name}.</b> ${txt}`;
  [...$('ml').children].forEach(b => b.classList.toggle('on', b.dataset.k === mk));
  const live = (x, y) => `<rect x="${x}" y="${y}" width="120" height="70" rx="8" style="fill:var(--tan);fill-opacity:.25;stroke:var(--tan)" stroke-width="2"/>${T(x + 60, y + 42, '⚡ parte viva', 'var(--tan)', 'middle', 13, 700)}`;
  const hand = (x, y, ok) => `<g transform="translate(${x},${y})"><rect x="0" y="0" width="70" height="26" rx="13" style="fill:var(--first);fill-opacity:.8"/><rect x="60" y="4" width="34" height="9" rx="4" style="fill:var(--first)"/></g>${T(x + 40, y + 50, ok ? '✔ sem choque' : '', 'var(--sin)', 'middle', 13, 700)}`;
  const V = {
    des: `${live(360, 70)}<line x1="100" y1="105" x2="250" y2="105" style="stroke:var(--tan)" stroke-width="4"/><line x1="250" y1="105" x2="300" y2="80" style="stroke:var(--text)" stroke-width="4"/><line x1="320" y1="105" x2="360" y2="105" style="stroke:var(--muted)" stroke-width="4"/>${T(170, 90, 'fonte', 'var(--tan)')}${T(285, 140, 'seccionado', 'var(--muted)')}${T(420, 170, '0 V (testado)', 'var(--sin)', 'middle', 13, 700)}<g transform="translate(560,60)"><rect width="60" height="80" rx="6" style="fill:var(--panel);stroke:var(--sin)" stroke-width="2"/>${T(30, 35, '0,0', 'var(--sin)', 'middle', 18, 700)}${T(30, 60, 'V', 'var(--sin)')}</g>${T(590, 165, 'detector', 'var(--muted)')}${T(720, 110, '⚠ NÃO LIGAR', 'var(--first)', 'middle', 15, 800)}`,
    ebt: `<rect x="120" y="70" width="110" height="80" rx="8" style="fill:var(--panel);stroke:var(--reduction)" stroke-width="2"/>${T(175, 105, 'trafo de', 'var(--reduction)')}${T(175, 125, 'segurança', 'var(--reduction)')}${T(60, 115, '220 V', 'var(--tan)', 'middle', 14, 700)}<line x1="230" y1="110" x2="430" y2="110" style="stroke:var(--sin)" stroke-width="4"/>${T(330, 95, '12 V', 'var(--sin)', 'middle', 16, 800)}${hand(440, 97, true)}`,
    ant: `${live(470, 70)}<line x1="380" y1="40" x2="380" y2="190" style="stroke:var(--first)" stroke-width="6" stroke-dasharray="14 8"/>${hand(240, 92, true)}${T(380, 210, 'obstáculo (corrente, grade)', 'var(--first)')}`,
    blo: `<rect x="320" y="50" width="120" height="120" rx="10" style="fill:var(--panel);stroke:var(--muted)" stroke-width="2"/><rect x="365" y="80" width="30" height="50" rx="4" style="fill:var(--muted)"/>${T(380, 155, 'OFF', 'var(--muted)', 'middle', 12, 700)}<path d="M460 100 v-18 a20 20 0 0 1 40 0 v18" fill="none" style="stroke:var(--tan)" stroke-width="6"/><rect x="450" y="100" width="60" height="50" rx="6" style="fill:var(--tan)"/><rect x="530" y="80" width="140" height="80" rx="6" style="fill:var(--first);fill-opacity:.25;stroke:var(--first)"/>${T(600, 112, 'PERIGO', 'var(--first)', 'middle', 15, 800)}${T(600, 135, 'não operar', 'var(--first)')}`,
    bar: `<rect x="330" y="40" width="200" height="140" rx="12" style="fill:var(--muted);fill-opacity:.25;stroke:var(--muted)" stroke-width="5"/>${live(370, 75)}${hand(180, 97, true)}${T(430, 205, 'invólucro (IP2X ou superior)', 'var(--muted)')}`,
    alc: `<line x1="250" y1="40" x2="650" y2="40" style="stroke:var(--tan)" stroke-width="4"/>${T(450, 30, 'linha energizada', 'var(--tan)')}<line x1="300" y1="45" x2="300" y2="200" style="stroke:var(--muted)" stroke-dasharray="4 4"/>${T(310, 130, '≥ 2,5 m', 'var(--muted)', 'start', 13, 700)}<circle cx="450" cy="150" r="14" style="fill:none;stroke:var(--text)" stroke-width="4"/><line x1="450" y1="164" x2="450" y2="210" style="stroke:var(--text)" stroke-width="4"/><line x1="450" y1="175" x2="480" y2="150" style="stroke:var(--text)" stroke-width="4"/>`,
    equ: `<rect x="160" y="60" width="140" height="90" rx="8" style="fill:var(--panel);stroke:var(--muted)" stroke-width="3"/>${T(230, 110, 'massa', 'var(--muted)')}<rect x="420" y="60" width="140" height="90" rx="8" style="fill:var(--panel);stroke:var(--muted)" stroke-width="3"/>${T(490, 110, 'massa', 'var(--muted)')}<path d="M230 150 V190 H690 M490 150 V190" fill="none" stroke="#43a047" stroke-width="5"/><path d="M690 190 v15 m-18 0 h36 m-28 7 h20 m-12 7 h4" style="stroke:#43a047" stroke-width="3"/>${T(360, 182, 'condutor PE / BEP', '#43a047')}${T(360, 40, 'mesmo potencial → sem diferença de tensão', 'var(--sin)', 'middle', 13, 700)}`,
    sec: `<line x1="80" y1="110" x2="300" y2="110" style="stroke:var(--tan)" stroke-width="4"/><rect x="300" y="75" width="80" height="70" rx="8" style="fill:var(--panel);stroke:var(--first)" stroke-width="2"/>${T(340, 117, 'DR', 'var(--first)', 'middle', 16, 800)}<line x1="380" y1="110" x2="430" y2="110" style="stroke:var(--muted)" stroke-width="4"/>${T(560, 100, 'fuga detectada →', 'var(--muted)')}${T(560, 125, 'desliga em < 0,3 s', 'var(--sin)', 'middle', 14, 700)}`,
    iso: `<rect x="250" y="90" width="340" height="40" rx="20" fill="#1b1b1b"/><rect x="230" y="104" width="380" height="12" rx="6" fill="#c8793a"/>${T(420, 75, 'isolação', 'var(--muted)')}${T(420, 160, 'condutor de cobre', '#c8793a')}${hand(130, 70, true)}`,
    dup: `<rect x="300" y="50" width="200" height="120" rx="14" style="fill:none;stroke:var(--reduction)" stroke-width="4"/><rect x="320" y="70" width="160" height="80" rx="10" style="fill:none;stroke:var(--reduction)" stroke-width="4"/>${T(400, 115, 'motor', 'var(--tan)', 'middle', 13, 700)}<rect x="560" y="80" width="60" height="60" style="fill:none;stroke:var(--text)" stroke-width="3"/><rect x="574" y="94" width="32" height="32" style="fill:none;stroke:var(--text)" stroke-width="3"/>${T(590, 165, 'classe II', 'var(--muted)')}`,
    sep: `<rect x="160" y="70" width="110" height="80" rx="8" style="fill:var(--panel);stroke:var(--reduction)" stroke-width="2"/>${T(215, 105, 'trafo de', 'var(--reduction)')}${T(215, 125, 'separação', 'var(--reduction)')}<path d="M270 90 H560 M270 130 H560" style="stroke:var(--first)" stroke-width="4"/><rect x="560" y="70" width="90" height="80" rx="8" style="fill:var(--panel);stroke:var(--muted)"/>${T(605, 115, '1 aparelho', 'var(--muted)')}<line x1="420" y1="90" x2="420" y2="200" style="stroke:var(--muted)" stroke-dasharray="4 4"/>${T(430, 190, 'sem ligação com a terra → sem caminho', 'var(--sin)', 'start', 12, 700)}`
  };
  $('mviz').innerHTML = V[mk];
}
$('ml').innerHTML = M.map(([k, n, t]) => `<button data-k="${k}"><b>${n}</b><small>${t.split('.')[0]}.</small></button>`).join('');
$('ml').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { mk = b.dataset.k; drawMeasure(); } });
['v', 'pele', 'perc', 't'].forEach(k => $(k).addEventListener('input', sim));
sim(); drawMeasure();
