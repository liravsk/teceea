const S = [1.5, 2.5, 4, 6, 10, 16, 25, 35];
const IZ = { 2: [17.5, 24, 32, 41, 57, 76, 101, 125], 3: [15.5, 21, 28, 36, 50, 68, 89, 110] };
const DTM = [6, 10, 16, 20, 25, 32, 40, 50, 63, 70, 80, 100, 125];
const RHO = 0.0172;
const T = (x, y, s, c = 'var(--text)', a = 'middle', fs = 13, w = 400) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${fs}" font-weight="${w}" style="fill:${c}">${s}</text>`;
let chosen = 2;

function calc() {
  const P = readNum($('pw')), V = readNum($('v')), L = readNum($('L')), dvp = readNum($('dv')), nc = $('nc').value, tipo = $('tipo').value;
  if ([P, V, L, dvp].some(isNaN) || V <= 0 || dvp <= 0) { $('err').textContent = 'Preencha todos os valores.'; return; }
  $('err').textContent = '';
  const tri = nc === '3', Ib = tri ? P / (Math.sqrt(3) * V) : P / V;
  const iCap = IZ[nc].findIndex(z => z >= Ib), iMin = tipo === 'ilum' ? 0 : 1;
  const dvMax = dvp / 100 * V;
  // queda: monofásico 2·ρ·L·I/S ; trifásico √3·ρ·L·I/S
  const k = tri ? Math.sqrt(3) : 2, sDv = k * RHO * L * Ib / dvMax, iDv = S.findIndex(s => s >= sDv);
  if (iCap < 0 || iDv < 0) { $('res').textContent = 'Corrente acima de 35 mm² — fora do escopo desta tabela.'; $('steps').innerHTML = ''; return; }
  const i = Math.max(iCap, iMin, iDv); chosen = i;
  const Iz = IZ[nc][i], dvReal = k * RHO * L * Ib / S[i], In = DTM.find(d => d >= Ib);
  const ok = In <= Iz;
  $('res').innerHTML = `Condutor: <b>${fmt(S[i])} mm²</b> · Disjuntor: <b>${In} A</b>`;
  $('steps').innerHTML = li([
    `Corrente de projeto: I<sub>B</sub> = ${tri ? `P ÷ (√3 · V) = ${fmt(P)} ÷ (1,732 · ${fmt(V)})` : `P ÷ V = ${fmt(P)} ÷ ${fmt(V)}`} = <b>${fmt(Ib, 2)} A</b>.`,
    `Critério da capacidade de condução: a menor seção com I<sub>Z</sub> ≥ ${fmt(Ib, 1)} A é <b>${fmt(S[iCap])} mm²</b> (I<sub>Z</sub> = ${fmt(IZ[nc][iCap])} A).`,
    `Critério da seção mínima (${tipo === 'ilum' ? 'iluminação' : 'força/tomadas'}): <b>${fmt(S[iMin])} mm²</b>.`,
    `Critério da queda de tensão: ΔV máx = ${fmt(dvp)}% de ${fmt(V)} V = ${fmt(dvMax, 2)} V → S ≥ ${tri ? '√3' : '2'} · ρ · L · I ÷ ΔV = ${tri ? '1,732' : '2'} · 0,0172 · ${fmt(L)} · ${fmt(Ib, 2)} ÷ ${fmt(dvMax, 2)} = ${fmt(sDv, 2)} mm² → <b>${fmt(S[iDv])} mm²</b>.`,
    `Adota-se a <b>maior</b> das três: <b>${fmt(S[i])} mm²</b>. Queda real: ${fmt(dvReal, 2)} V (${fmt(dvReal / V * 100, 2)}%).`,
    `Disjuntor: I<sub>B</sub> ≤ I<sub>n</sub> ≤ I<sub>Z</sub> → ${fmt(Ib, 1)} ≤ <b>${In} A</b> ≤ ${fmt(Iz)} A ${ok ? '✔' : '✘ — aumente a seção do condutor'}.`
  ]);
  drawSec(Ib); fillRegime();
}

function drawSec(Ib) {
  const nc = $('nc').value; let s = '', x = 22;
  S.forEach((sec, i) => {
    const r = Math.sqrt(sec / Math.PI) * 6.2 + 2, cx = x + r, on = i === chosen, cap = IZ[nc][i] >= Ib;
    s += `<circle cx="${cx}" cy="110" r="${r + 5}" style="fill:${on ? 'var(--first)' : 'var(--muted)'};fill-opacity:${on ? .35 : .15}"/><circle cx="${cx}" cy="110" r="${r}" fill="#c8793a" stroke="#e8a060"/>`
      + T(cx, 175, fmt(sec), on ? 'var(--first)' : 'var(--text)', 'middle', 12, on ? 700 : 400) + T(cx, 195, fmt(IZ[nc][i]) + ' A', cap ? 'var(--sin)' : 'var(--tan)', 'middle', 11);
    x += 2 * r + 18;
  });
  $('sec').innerHTML = s + T(210, 26, 'Seção (mm²) e capacidade de condução I<tspan>Z</tspan>', 'var(--muted)', 'middle', 12) + T(210, 232, 'verde: suporta a corrente de projeto · laranja: seção escolhida', 'var(--muted)', 'middle', 11);
}

function drawColors() {
  const c = [['Fase', '#1b1b1b', '#888'], ['Fase', '#d32f2f'], ['Neutro', '#64b5f6'], ['Retorno', '#fdd835'], ['Proteção (PE)', '#43a047', 'stripe']];
  let s = '<defs><pattern id="va" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#43a047"/><rect width="6" height="14" fill="#fdd835"/></pattern></defs>';
  c.forEach(([n, col, k], i) => { const y = 16 + i * 26; s += `<rect x="20" y="${y}" width="230" height="16" rx="8" fill="${k === 'stripe' ? 'url(#va)' : col}" stroke="${k && k !== 'stripe' ? k : 'none'}"/><rect x="250" y="${y + 5}" width="40" height="6" fill="#c8793a"/>` + T(305, y + 13, n, 'var(--text)', 'start', 13, 600); });
  $('cores').innerHTML = s;
}

function fillRegime() {
  const sel = $('rs'), cur = sel.value;
  sel.innerHTML = S.map((s, i) => `<option value="${i}">${fmt(s)} mm² — I_Z = ${fmt(IZ[2][i])} A</option>`).join('');
  sel.value = cur !== '' ? cur : chosen; regime();
}

function regime() {
  const i = +$('rs').value, Iz = IZ[2][i], m = +$('ri').value;
  // scale: 0..1.45 Iz linear, beyond = short-circuit (×10..×40)
  const I = m <= 1.5 ? m * Iz : Iz * (1.5 + (m - 1.5) / 1.5 * 38.5);
  $('ro').textContent = fmt(I, 1) + ' A';
  // steady temperature θ = 30 + 40·(I/Iz)² (PVC: 70 °C em Iz; 160 °C limite de curto)
  const th = 30 + 40 * (I / Iz) ** 2;
  const st = I <= Iz ? ['Regime permanente', 'var(--sin)', `I ≤ I<sub>Z</sub>: o condutor aquece até no máximo 70 °C, temperatura que a isolação de PVC suporta continuamente.`]
    : I <= 1.45 * Iz ? ['Sobrecarga', 'var(--first)', `I<sub>Z</sub> < I ≤ 1,45·I<sub>Z</sub>: temperatura acima de 70 °C. Tolerável por pouco tempo; repetida, envelhece a isolação. O disjuntor deve atuar pela proteção térmica.`]
    : I <= 3 * Iz ? ['Sobrecarga severa', 'var(--tan)', `I > 1,45·I<sub>Z</sub>: a isolação amolece e se deforma; o disjuntor precisa desligar o circuito.`]
    : ['Curto-circuito', 'var(--tan)', `Corrente muitas vezes maior que I<sub>Z</sub>: em frações de segundo o PVC passa de 160 °C e pode carbonizar e pegar fogo. A proteção magnética do disjuntor deve atuar instantaneamente.`];
  const w = Math.min(1, (th - 20) / 180), hot = th > 70;
  const col = th <= 70 ? '#c8793a' : th <= 120 ? '#ff9a3c' : '#ff3d2e';
  $('heat').innerHTML = `
    <rect x="40" y="60" width="520" height="56" rx="28" style="fill:${hot ? (th > 160 ? '#3a1a12' : '#5a5040') : '#1b1b1b'}" ${th > 160 ? 'opacity=".9"' : ''}/>
    <rect x="40" y="74" width="520" height="28" rx="14" fill="${col}">${th > 120 ? '<animate attributeName="opacity" values="1;.6;1" dur=".6s" repeatCount="indefinite"/>' : ''}</rect>
    ${th > 160 ? '<g style="fill:#ff7a2e">' + [120, 260, 420].map(x => `<path d="M${x} 58 q10 -26 0 -44 q24 18 12 44 Z"><animate attributeName="opacity" values="1;.3;1" dur=".5s" repeatCount="indefinite"/></path>`).join('') + '</g>' : ''}
    ${T(300, 145, `${fmt(I, 1)} A no condutor de ${fmt(S[i])} mm² (I_Z = ${fmt(Iz)} A)`, 'var(--muted)', 'middle', 13)}
    <rect x="620" y="30" width="30" height="140" rx="15" style="fill:var(--grid)"/><rect x="620" y="${170 - 140 * w}" width="30" height="${140 * w}" rx="15" fill="${col}"/>
    <line x1="612" y1="${170 - 140 * 50 / 180}" x2="660" y2="${170 - 140 * 50 / 180}" style="stroke:var(--sin)" stroke-dasharray="4 3"/>${T(668, 174 - 140 * 50 / 180, '70 °C', 'var(--sin)', 'start', 11)}
    <line x1="612" y1="${170 - 140 * 140 / 180}" x2="660" y2="${170 - 140 * 140 / 180}" style="stroke:var(--tan)" stroke-dasharray="4 3"/>${T(668, 174 - 140 * 140 / 180, '160 °C', 'var(--tan)', 'start', 11)}
    ${T(760, 100, th > 200 ? '> 200 °C' : fmt(th, 0) + ' °C', col, 'middle', 22, 800)}
    ${T(300, 36, st[0].toUpperCase(), st[1], 'middle', 16, 800)}`;
  $('rsteps').innerHTML = li([st[2], `Calor gerado pelo efeito Joule: P = R · I². Dobrar a corrente quadruplica o aquecimento.`]);
}

['tipo', 'nc', 'pw', 'v', 'L', 'dv'].forEach(k => $(k).addEventListener('input', calc));
$('rs').addEventListener('change', regime); $('ri').addEventListener('input', regime);
drawColors(); calc();
