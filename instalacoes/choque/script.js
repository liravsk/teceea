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

const PATHS = {
  mm: { n: 'mão → mão', F: 0.4, Ri: 500, feet: false },
  ep: { n: 'mão esquerda → pés', F: 1.0, Ri: 500, feet: true },
  dp: { n: 'mão direita → pés', F: 0.8, Ri: 500, feet: true },
  ap: { n: 'duas mãos → pés', F: 1.0, Ri: 250, feet: true }
};
function sim() {
  const V = +$('v').value, Rp = +$('pele').value, P = PATHS[$('perc').value], Rc = P.feet ? +$('calc').value : 0;
  $('calf').style.opacity = P.feet ? 1 : .45; $('calc').disabled = !P.feet;
  const Rpe = P.feet ? (Rp / 2) : Rp; // pés: área de contato maior (dois pés)
  const Rm = $('perc').value === 'ap' ? Rp / 2 : Rp; // duas mãos em paralelo
  const R = Rm + P.Ri + Rpe + Rc, I = V / R * 1000, Ieq = I * P.F;
  let t = +$('t').value, dr = $('dr').checked, drTrip = dr && I >= 30;
  if (drTrip) t = Math.min(t, I >= 150 ? 0.04 : 0.3);
  $('to').textContent = fmt(+$('t').value, 2) + ' s';
  const ms = t * 1000, z = zoneOf(Ieq, ms);
  $('res').innerHTML = `I = <b>${fmt(I, 1)} mA</b> · ${fmt(t, 2)} s → <span style="color:${ZN[z][1]}">${ZN[z][0]}: ${ZN[z][2]}</span>`;
  const st = [
    `Resistências em série: pele na entrada ${fmt(Rm, 0)} Ω + interna ${fmt(P.Ri, 0)} Ω${P.feet ? ` + pele dos pés ${fmt(Rpe, 0)} Ω + calçado/piso ${fmt(Rc, 0)} Ω` : ` + pele na saída ${fmt(Rp, 0)} Ω`} = <b>${fmt(P.feet ? R : R + Rp - Rpe, 0)} Ω</b>.`,
  ];
  const Rt = P.feet ? R : Rm + P.Ri + Rp, It = V / Rt * 1000, Ie = It * P.F;
  // recompute for mão-mão (saída também é mão)
  const zz = zoneOf(Ie, ms);
  st.push(`Lei de Ohm: I = V ÷ R = ${V} ÷ ${fmt(Rt, 0)} = <b>${fmt(It, 1)} mA</b>.`);
  st.push(`Fator de coração do percurso ${P.n}: F = ${fmt(P.F, 1)} → corrente equivalente = ${fmt(It, 1)} × ${fmt(P.F, 1)} = <b>${fmt(Ie, 1)} mA</b>.`);
  if (dr) st.push(It >= 30 ? `O DR detecta a fuga de ${fmt(It, 0)} mA (> 30 mA) e desliga em <b>${It >= 150 ? '40 ms' : '300 ms'}</b>, limitando o tempo de exposição.` : `A corrente (${fmt(It, 1)} mA) fica abaixo de 30 mA: o DR não precisa atuar.`);
  else st.push(zz === 3 ? 'Sem DR, o contato só termina quando a vítima se solta, e na zona 3/4 ela pode não conseguir. Marque o DR para comparar.' : zz === 2 ? 'A contração muscular pode impedir a vítima de soltar, prolongando o choque.' : 'Dentro dos limites considerados não perigosos para esse tempo.');
  $('res').innerHTML = `I = <b>${fmt(It, 1)} mA</b> · ${fmt(t, 2)} s${drTrip ? ' (DR atuou)' : ''} → <span style="color:${ZN[zz][1]}">${ZN[zz][0]}: ${ZN[zz][2]}</span>`;
  $('steps').innerHTML = li(st);
  drawBody(It, zz, P, drTrip, dr); drawEq(V, P, Rm, Rp, Rpe, Rc, It); drawZones(Ie, ms, zz, dr);
}

function drawBody(mA, z, P, drTrip, dr) {
  const k = $('perc').value, col = ZN[z][1], skin = 'var(--muted)';
  // pontos do corpo
  const H = { lh: [120, 175], rh: [300, 175], ls: [182, 105], rs: [238, 105], ch: [210, 140], hip: [210, 205], lf: [180, 290], rf: [240, 290] };
  const fig = `<g fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:${skin}">
    <path d="M182 105 L150 140 L120 175" stroke-width="15"/><path d="M238 105 L270 140 L300 175" stroke-width="15"/>
    <path d="M196 210 L188 250 L180 290" stroke-width="18"/><path d="M224 210 L232 250 L240 290" stroke-width="18"/></g>
    <rect x="180" y="95" width="60" height="120" rx="22" style="fill:${skin}"/><circle cx="210" cy="68" r="22" style="fill:${skin}"/>
    <circle cx="120" cy="175" r="9" style="fill:${skin}"/><circle cx="300" cy="175" r="9" style="fill:${skin}"/>`;
  const pathsD = {
    mm: 'M120 175 L150 140 L182 105 L210 125 L238 105 L270 140 L300 175',
    ep: 'M300 175 L270 140 L238 105 L210 140 L210 205 L196 210 L188 250 L180 290 M210 205 L224 210 L232 250 L240 290',
    dp: 'M120 175 L150 140 L182 105 L210 140 L210 205 L196 210 L188 250 L180 290 M210 205 L224 210 L232 250 L240 290',
    ap: 'M120 175 L150 140 L182 105 L210 140 M300 175 L270 140 L238 105 L210 140 L210 205 L196 210 L188 250 L180 290 M210 205 L224 210 L232 250 L240 290'
  };
  // obs.: a figura está de frente, então a mão esquerda dela fica à direita da tela
  const d = pathsD[k], flow = mA >= 0.5 && !drTrip, w = Math.min(14, 3 + Math.log10(Math.max(mA, 1)) * 4);
  let s = `<rect x="0" y="300" width="420" height="30" style="fill:var(--grid)"/>`;
  if (P.feet) { const c = +$('calc').value; s += c === 0 ? `<ellipse cx="210" cy="305" rx="110" ry="8" fill="#64b5f6" opacity=".5"/>` : c >= 5000 ? `<rect x="164" y="286" width="34" height="${c > 5000 ? 18 : 10}" rx="4" fill="${c > 5000 ? '#fdd835' : '#5d4037'}"/><rect x="222" y="286" width="34" height="${c > 5000 ? 18 : 10}" rx="4" fill="${c > 5000 ? '#fdd835' : '#5d4037'}"/>` : ''; }
  // fonte: fio energizado tocado pela(s) mão(s)
  const hands = k === 'mm' ? ['lh'] : k === 'ep' ? ['rh'] : k === 'dp' ? ['lh'] : ['lh', 'rh'];
  hands.forEach(h => { const [x, y] = H[h], left = x < 210; s += `<path d="M${left ? 10 : 410} 40 H${left ? 60 : 360} V${y} H${x + (left ? -10 : 10)}" fill="none" stroke="#e53935" stroke-width="4"/>`; });
  s += `<rect x="${hands[0] === 'rh' ? 330 : 30}" y="22" width="60" height="30" rx="6" style="fill:var(--panel);stroke:#e53935"/>${T(hands[0] === 'rh' ? 360 : 60, 42, $('v').value + ' V', '#e53935', 'middle', 12, 700)}`;
  if (dr) s += `<rect x="${hands[0] === 'rh' ? 260 : 100}" y="25" width="56" height="26" rx="5" style="fill:var(--panel);stroke:${drTrip ? 'var(--tan)' : 'var(--sin)'}" stroke-width="2"/>${T(hands[0] === 'rh' ? 288 : 128, 43, drTrip ? 'DR ✕' : 'DR', drTrip ? 'var(--tan)' : 'var(--sin)', 'middle', 11, 800)}`;
  if (k === 'mm') s += `<path d="M310 175 H360 V300" fill="none" style="stroke:var(--muted)" stroke-width="4"/>${T(368, 250, 'massa aterrada', 'var(--muted)', 'start', 10)}`;
  s += fig;
  if (!drTrip || mA < 0.5) s += `<path id="bp" d="${d}" fill="none" stroke="none"/><path d="${d}" fill="none" style="stroke:${col}" stroke-width="${w}" stroke-opacity="${flow ? .55 : .15}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dur = Math.max(.35, 5 / Math.max(mA, 1));
  if (flow) for (let n = 0; n < 10; n++) s += `<circle r="3.5" fill="#fff"><animateMotion dur="${dur}s" begin="-${dur * n / 10}s" repeatCount="indefinite"><mpath href="#bp"/></animateMotion></circle>`;
  const crosses = k !== 'mm' || true, bad = z === 3 && !drTrip;
  s += `<path d="M210 128 c-12 -14 -26 0 -14 12 l14 12 l14 -12 c12 -12 -2 -26 -14 -12z" fill="${bad ? '#ff1744' : '#e57373'}">${bad ? '<animateTransform attributeName="transform" type="translate" values="0 0;1 -1;-1 1;1 1;0 0" dur=".12s" repeatCount="indefinite"/>' : ''}</path>`;
  if (z >= 2 && flow) s += T(210, 22, z === 3 ? '⚠ FIBRILAÇÃO' : 'músculos contraídos', col, 'middle', 13, 800);
  if (drTrip) s += T(210, 22, '✔ DR desligou a alimentação', 'var(--sin)', 'middle', 13, 800);
  $('body').innerHTML = s + T(210, 322, `${fmt(mA, 1)} mA pelo percurso ${P.n}`, 'var(--muted)', 'middle', 11);
}

function drawEq(V, P, Rm, Rp, Rpe, Rc, I) {
  const parts = P.feet ? [['pele (mão)', Rm], ['interna', P.Ri], ['pele (pés)', Rpe], ['calçado/piso', Rc]] : [['pele (mão)', Rm], ['interna', P.Ri], ['pele (mão)', Rp]];
  const tot = parts.reduce((a, p) => a + p[1], 0);
  let s = T(10, 20, `circuito equivalente: R total = ${fmt(tot, 0)} Ω`, 'var(--muted)', 'start', 11, 700), x = 10;
  parts.forEach(([n, r], i) => {
    const w = Math.max(40, Math.log10(r + 10) / Math.log10(tot + 10) * 400 * (Math.log10(r + 10) / parts.reduce((a, p) => a + Math.log10(p[1] + 10), 0)) * 1.0);
    const ww = 400 * Math.log10(r + 10) / parts.reduce((a, p) => a + Math.log10(p[1] + 10), 0);
    s += `<rect x="${x}" y="35" width="${ww - 4}" height="30" rx="5" style="fill:${['#ff9800', '#e57373', '#ff9800', '#90a4ae'][i]};fill-opacity:.35;stroke:${['#ff9800', '#e57373', '#ff9800', '#90a4ae'][i]}"/>` + T(x + ww / 2 - 2, 55, fmt(r, 0) + ' Ω', 'var(--text)', 'middle', 11, 700) + T(x + ww / 2 - 2, 82, n, 'var(--muted)', 'middle', 10);
    x += ww;
  });
  s += T(210, 108, `${V} V ÷ ${fmt(tot, 0)} Ω = ${fmt(I, 1)} mA`, 'var(--first)', 'middle', 12, 700);
  $('eq').innerHTML = s;
}

function drawZones(mA, ms, z, dr) {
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
['v', 'pele', 'perc', 'calc', 't', 'dr'].forEach(k => $(k).addEventListener('input', sim));
sim(); drawMeasure();
