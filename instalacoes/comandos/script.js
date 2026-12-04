const T = (x, y, s, c = 'var(--text)', a = 'middle', fs = 13, w = 400) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${fs}" font-weight="${w}" style="fill:${c}">${s}</text>`;
const C = { F: '#e53935', N: '#64b5f6', R: '#fdd835', V: '#ff9800', PE: '#43a047' };
const q = new URLSearchParams(location.search).get('m');
let mode = ['simples', 'paralelo', 'intermediario', 'intermediario2'].includes(q) ? q : 'simples';
let st = { s1: 0, s2: 0, inter: [false, false], simple: false, plug: false };
const YF = 40, YN = 330, YPE = 360, YT = [175, 225], YS = 200;

const wire = (d, col, live, w = 4) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" ${live ? '' : 'stroke-opacity=".45"'}/>` + (live ? `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w - 1.5}" stroke-opacity=".55" class="live"/>` : '');
const node = (x, y) => `<circle cx="${x}" cy="${y}" r="4.5" style="fill:var(--text)"/>`;

function nInter() { return mode === 'intermediario' ? 1 : mode === 'intermediario2' ? 2 : 0; }
function lampOn() {
  if (mode === 'simples') return st.simple;
  let t = st.s1; for (let k = 0; k < nInter(); k++) if (st.inter[k]) t = 1 - t;
  return t === st.s2;
}

function lamp(x, y, on) {
  return `<g>${on ? `<circle cx="${x}" cy="${y}" r="46" fill="#ffd54f" fill-opacity=".25"/><circle cx="${x}" cy="${y}" r="32" fill="#ffd54f" fill-opacity=".35"/>` : ''}
   <circle cx="${x}" cy="${y}" r="22" style="fill:${on ? '#ffe082' : 'var(--panel)'};stroke:var(--text)" stroke-width="2.5"/>
   <path d="M${x - 15} ${y - 15} L${x + 15} ${y + 15} M${x + 15} ${y - 15} L${x - 15} ${y + 15}" style="stroke:${on ? '#b07a00' : 'var(--text)'}" stroke-width="2"/></g>`;
}

function draw() {
  const ni = nInter(), on = lampOn(), simple = mode === 'simples';
  $('title').textContent = { simples: 'Interruptor simples e tomada', paralelo: 'Interruptores paralelos', intermediario: 'Paralelo com intermediário', intermediario2: 'Paralelo com dois intermediários' }[mode];
  let s = '';
  // Quadro
  s += `<rect x="10" y="20" width="60" height="355" rx="8" style="fill:var(--panel);stroke:var(--muted)" stroke-width="2"/>` + T(40, 200, 'QD', 'var(--muted)', 'middle', 14, 800);
  s += T(80, YF - 8, 'F', C.F, 'start', 12, 800) + T(80, YN - 8, 'N', C.N, 'start', 12, 800) + T(80, YPE - 8, 'PE', C.PE, 'start', 12, 800);
  const LX = 800, LY = 110;
  // Neutral bus & PE always present
  s += wire(`M70 ${YN} H${LX}`, C.N, on || st.plug);
  s += wire(`M70 ${YPE} H880`, C.PE, false, 3);
  s += wire(`M${LX} ${LY + 22} V${YN}`, C.N, on);
  // Switch devices
  const xs = [];
  const n = simple ? 1 : 2 + ni, x0 = 210, x1 = 650;
  for (let k = 0; k < n; k++) xs.push(n === 1 ? 330 : x0 + (x1 - x0) * k / (n - 1));
  // Fase bus
  s += wire(`M70 ${YF} H${simple ? 860 : xs[0] - 40}`, C.F, true);
  let sw = '';
  if (simple) {
    const x = xs[0];
    s += wire(`M${x - 40} ${YF} V${YS} H${x - 25}`, C.F, true);
    s += wire(`M${x + 25} ${YS} H${x + 70} V${LY - 50} H${LX} V${LY - 22}`, C.R, on);
    const lev = st.simple ? `M${x - 25} ${YS} L${x + 25} ${YS}` : `M${x - 25} ${YS} L${x + 18} ${YS - 30}`;
    sw += `<g class="sw" data-k="simple"><rect class="hit" x="${x - 45}" y="${YS - 55}" width="90" height="90" rx="10" style="fill:var(--first);fill-opacity:.04;stroke:var(--first)" stroke-dasharray="4 4"/>${node(x - 25, YS)}${node(x + 25, YS)}<path d="${lev}" style="stroke:var(--text)" stroke-width="4" stroke-linecap="round"/>${T(x, YS + 50, 'S1', 'var(--first)', 'middle', 13, 700)}</g>`;
    // Tomada 2P+T
    const tx = 860;
    s += wire(`M${tx} ${YF} V250`, C.F, true) + wire(`M${tx - 25} ${YN} V280`, C.N, st.plug) + wire(`M${tx + 20} ${YPE} V285`, C.PE, false, 3);
    s += `<g class="sw" data-k="plug"><rect x="${tx - 40}" y="240" width="70" height="55" rx="10" style="fill:var(--panel);stroke:var(--text)" stroke-width="2"/><circle cx="${tx - 22}" cy="262" r="5" style="fill:var(--text)"/><circle cx="${tx}" cy="262" r="5" style="fill:var(--text)"/><circle cx="${tx - 11}" cy="280" r="5" style="fill:var(--text)"/>${T(tx - 5, 232, st.plug ? '🔌 aparelho ligado' : 'TUG 2P+T', st.plug ? 'var(--sin)' : 'var(--muted)', 'middle', 11, 700)}</g>`;
  } else {
    let live = st.s1;
    // S1 (three-way): common left, contacts right
    const a = xs[0];
    s += wire(`M${a - 40} ${YF} V${YS} H${a - 25}`, C.F, true);
    sw += threeWay(a, 's1', st.s1, 'left', 'S1');
    for (let k = 0; k < n - 1; k++) {
      const xa = xs[k] + 25, xb = xs[k + 1] - 25;
      for (let j = 0; j < 2; j++) s += wire(`M${xa} ${YT[j]} H${xb}`, C.V, live === j);
      if (k < ni) { sw += inter(xs[k + 1], k, st.inter[k]); if (st.inter[k]) live = 1 - live; }
    }
    const b = xs[n - 1];
    sw += threeWay(b, 's2', st.s2, 'right', `S${n}`);
    s += wire(`M${b + 25} ${YS} H${b + 70} V${LY - 50} H${LX} V${LY - 22}`, C.R, on);
  }
  s += lamp(LX, LY, on) + T(LX + 34, LY + 5, on ? 'ACESA' : 'apagada', on ? '#f9a825' : 'var(--muted)', 'start', 13, 800);
  $('multi').innerHTML = s + sw;
  drawTruth(); drawUni(); explain();
}
function threeWay(x, k, pos, side, lab) {
  const c = side === 'left' ? [x - 25, YS] : [x + 25, YS], ox = side === 'left' ? x + 25 : x - 25;
  return `<g class="sw" data-k="${k}"><rect class="hit" x="${x - 45}" y="${YS - 55}" width="90" height="100" rx="10" style="fill:var(--first);fill-opacity:.04;stroke:var(--first)" stroke-dasharray="4 4"/>${node(...c)}${node(ox, YT[0])}${node(ox, YT[1])}<path d="M${c[0]} ${c[1]} L${ox} ${YT[pos]}" style="stroke:var(--text)" stroke-width="4" stroke-linecap="round"/>${T(x, YS + 62, lab, 'var(--first)', 'middle', 13, 700)}</g>`;
}
function inter(x, k, crossed) {
  const l = x - 25, r = x + 25, d = crossed ? `M${l} ${YT[0]} L${r} ${YT[1]} M${l} ${YT[1]} L${r} ${YT[0]}` : `M${l} ${YT[0]} L${r} ${YT[0]} M${l} ${YT[1]} L${r} ${YT[1]}`;
  return `<g class="sw" data-k="i${k}"><rect class="hit" x="${x - 45}" y="${YS - 55}" width="90" height="100" rx="10" style="fill:var(--reduction);fill-opacity:.04;stroke:var(--reduction)" stroke-dasharray="4 4"/>${node(l, YT[0])}${node(l, YT[1])}${node(r, YT[0])}${node(r, YT[1])}<path d="${d}" style="stroke:var(--text)" stroke-width="4" stroke-linecap="round"/>${T(x, YS + 62, `I${k + 1} ${crossed ? '(cruzado)' : '(direto)'}`, 'var(--reduction)', 'middle', 12, 700)}</g>`;
}

function drawTruth() {
  if (mode === 'simples') { $('truth').innerHTML = table(['S1', 'Lâmpada'], [[0, 0], [1, 1]], r => r[0] === +st.simple); return; }
  const ni = nInter(), rows = [];
  for (let m = 0; m < 1 << (2 + ni); m++) {
    const bits = [...Array(2 + ni)].map((_, i) => (m >> (1 + ni - i)) & 1); // S1, I.., S2
    let t = bits[0]; for (let k = 0; k < ni; k++) if (bits[1 + k]) t = 1 - t;
    rows.push([...bits, t === bits[1 + ni] ? 1 : 0]);
  }
  const head = ['S1', ...[...Array(ni)].map((_, k) => `I${k + 1}`), `S${2 + ni}`, 'Lâmpada'];
  const cur = [st.s1, ...st.inter.slice(0, ni).map(Number), st.s2];
  $('truth').innerHTML = table(head, rows, r => cur.every((v, i) => r[i] === v));
}
function table(h, rows, isCur) {
  return `<table style="border-collapse:collapse;width:100%;margin-top:8px;font-size:.85rem;text-align:center"><tr>${h.map(x => `<th style="padding:5px;border-bottom:1px solid var(--border);color:var(--muted)">${x}</th>`).join('')}</tr>${rows.map(r => `<tr style="${isCur(r) ? 'background:#d27a1f33;font-weight:700' : ''}">${r.map((v, i) => `<td style="padding:4px">${i === r.length - 1 ? (v ? '💡' : '·') : v}</td>`).join('')}</tr>`).join('')}</table>`;
}

function drawUni() {
  const ni = nInter(), simple = mode === 'simples', n = simple ? 1 : 2 + ni;
  let s = `<rect x="20" y="20" width="400" height="220" rx="4" fill="none" style="stroke:var(--muted)" stroke-width="5"/>`;
  const cx = 220, cy = 70;
  s += `<line x1="20" y1="${cy}" x2="${cx - 18}" y2="${cy}" style="stroke:var(--text)" stroke-width="2"/>` + marks(70, cy, ['F', 'N', 'PE']) + T(30, cy - 22, 'do QD', 'var(--muted)', 'start', 10);
  s += `<circle cx="${cx}" cy="${cy}" r="18" style="fill:${lampOn() ? '#ffe082' : 'none'};stroke:var(--text)" stroke-width="2"/>${T(cx, cy + 5, 'a', 'var(--text)', 'middle', 13, 700)}${T(cx + 22, cy - 18, '100W', 'var(--muted)', 'start', 10)}`;
  const pos = [...Array(n)].map((_, k) => n === 1 ? 120 : 60 + 320 * k / (n - 1));
  pos.forEach((x, k) => {
    const isFirst = k === 0, isLast = k === n - 1;
    const cond = simple ? ['F', 'R'] : isFirst ? ['F', 'V', 'V'] : isLast ? ['V', 'V', 'R'] : ['V', 'V', 'V', 'V'];
    s += `<path d="M${cx} ${cy + 18} Q ${(cx + x) / 2} ${cy + 40} ${x} 210" fill="none" style="stroke:var(--text)" stroke-width="2"/>` + marks((cx + x) / 2 + (x < cx ? -8 : 8), 150, cond);
    s += `<circle cx="${x}" cy="215" r="8" style="fill:var(--panel);stroke:var(--text)" stroke-width="2"/>${T(x, 236, simple ? 'S a' : k === 0 || isLast ? `S${k + 1} (3w) a` : `I${k} (4w) a`, 'var(--first)', 'middle', 10, 700)}`;
  });
  if (simple) s += `<path d="M${cx} ${cy + 18} Q 330 120 360 200" fill="none" style="stroke:var(--text)" stroke-width="2"/>` + marks(330, 140, ['F', 'N', 'PE']) + `<path d="M350 200 h20 l-10 14 z" style="fill:var(--panel);stroke:var(--text)" stroke-width="2"/>${T(360, 232, 'TUG', 'var(--muted)', 'middle', 10, 700)}`;
  $('uni').innerHTML = s;
}
function marks(x, y, list) {
  return list.map((c, i) => { const xx = x + (i - (list.length - 1) / 2) * 12; return `<line x1="${xx - 4}" y1="${y + 9}" x2="${xx + 4}" y2="${y - 9}" stroke="${C[c]}" stroke-width="3"/>` + T(xx, y - 13, c === 'V' ? 'R' : c, C[c], 'middle', 9, 800); }).join('');
}

function explain() {
  const ni = nInter();
  const t = {
    simples: ['A fase vai do quadro ao interruptor; do interruptor sai o <b>retorno</b> até a lâmpada. O neutro vai direto do quadro à lâmpada.', 'Regra de segurança: o interruptor sempre <b>interrompe a fase</b>, nunca o neutro — assim a lâmpada fica sem tensão quando desligada.', 'A tomada recebe fase, neutro e o condutor de proteção (PE) no pino central.'],
    paralelo: ['Dois interruptores <b>paralelos (three-way)</b> comandam a mesma lâmpada de dois pontos (ex.: início e fim de escada).', 'A fase entra no borne comum de S1; dois condutores ligam os bornes laterais de S1 aos de S2; do comum de S2 sai o retorno para a lâmpada.', 'A lâmpada acende quando as duas alavancas apontam para o mesmo condutor.'],
    intermediario: ['Para comandar de <b>três ou mais pontos</b>, colocam-se interruptores <b>intermediários (four-way)</b> entre os dois paralelos.', 'O intermediário tem 4 bornes: na posição direta liga 1-1 e 2-2; na cruzada inverte os condutores. Cada acionamento troca o estado da lâmpada.', `Quantidade: sempre 2 paralelos + (pontos − 2) intermediários. Aqui: 2 paralelos + ${ni} intermediário${ni > 1 ? 's' : ''}.`]
  }[mode === 'intermediario2' ? 'intermediario' : mode];
  $('steps').innerHTML = li(t);
}

$('mode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.v; syncSeg(); draw(); });
function syncSeg() { [...$('mode').children].forEach(x => x.classList.toggle('on', x.dataset.v === mode)); }
$('multi').addEventListener('click', e => {
  const g = e.target.closest('.sw'); if (!g) return; const k = g.dataset.k;
  if (k === 'simple') st.simple = !st.simple; else if (k === 'plug') st.plug = !st.plug; else if (k === 's1') st.s1 ^= 1; else if (k === 's2') st.s2 ^= 1; else st.inter[+k[1]] = !st.inter[+k[1]];
  draw();
});

// ---- Relé fotoelétrico / sensor de presença ----
let amode = 'foto', timer = 0, tick = null;
function auto() {
  const lux = +$('lux').value, dark = lux < 30, tm = +$('tm').value;
  $('luxo').textContent = lux < 30 ? `${lux}% (escuro)` : `${lux}% (claro)`;
  $('tmo').textContent = tm + ' s';
  $('tf').style.display = $('pf').style.display = amode === 'pres' ? '' : 'none';
  const on = amode === 'foto' ? dark : timer > 0;
  const sky = `hsl(210, ${30 + lux * .5}%, ${8 + lux * .6}%)`;
  let s = `<rect x="0" y="0" width="900" height="260" fill="${sky}" opacity=".35"/>`;
  s += `<circle cx="80" cy="60" r="${10 + lux / 5}" fill="${dark ? '#cfd8dc' : '#ffd54f'}"/>${T(80, 110, dark ? 'noite' : 'dia', 'var(--text)', 'middle', 12, 700)}`;
  // wiring: F, N to relay; load out to lamp
  const rx = 330;
  s += wire(`M180 70 H${rx}`, C.F, true) + T(185, 62, 'Fase (preto)', C.F, 'start', 11, 700);
  s += wire(`M180 200 H700 V160`, C.N, on) + T(185, 192, 'Neutro (branco)', C.N, 'start', 11, 700);
  s += wire(`M${rx} 200 V140`, C.N, true);
  s += wire(`M${rx + 120} 90 H700 V112`, C.R, on) + T(rx + 128, 82, 'Carga (vermelho)', '#c9a400', 'start', 11, 700);
  s += `<rect x="${rx}" y="40" width="120" height="100" rx="12" style="fill:var(--panel);stroke:var(--first)" stroke-width="2"/>`;
  if (amode === 'foto') s += T(rx + 60, 80, 'RELÉ', 'var(--first)', 'middle', 13, 800) + T(rx + 60, 98, 'FOTOELÉTRICO', 'var(--first)', 'middle', 11, 700) + `<circle cx="${rx + 60}" cy="120" r="9" fill="${dark ? '#455a64' : '#ffd54f'}" stroke="var(--text)"/>`;
  else s += T(rx + 60, 75, 'SENSOR DE', 'var(--first)', 'middle', 11, 800) + T(rx + 60, 92, 'PRESENÇA', 'var(--first)', 'middle', 11, 800) + `<path d="M${rx + 40} 108 a20 20 0 0 1 40 0" fill="none" style="stroke:var(--first)" stroke-width="2"/>` + T(rx + 60, 132, timer > 0 ? `${timer} s` : '—', timer > 0 ? 'var(--sin)' : 'var(--muted)', 'middle', 12, 800);
  s += lamp(700, 135, on);
  if (amode === 'pres' && timer > 0) s += T(560, 245, '🚶', 'var(--text)', 'middle', 34);
  $('auto').innerHTML = s;
  $('asteps').innerHTML = li(amode === 'foto'
    ? ['A fotocélula mede a luz ambiente: quando escurece (abaixo do nível de ajuste) o contato interno fecha e a lâmpada acende; ao amanhecer, ela desliga.', 'Ligação: fio preto na fase, branco no neutro, vermelho no retorno para a lâmpada. Uso típico: iluminação externa, postes, fachadas.', `Agora: luz ambiente ${lux}% → ${dark ? '<b>contato fechado, lâmpada acesa</b>' : 'contato aberto, lâmpada apagada'}.`]
    : ['O sensor infravermelho passivo detecta o calor em movimento e liga a lâmpada.', `Depois do último movimento, mantém a lâmpada acesa pelo tempo de temporização (${tm} s) e então desliga.`, 'Muitos modelos têm também uma fotocélula: só acionam quando está escuro. Uso típico: corredores, garagens, escadas.']);
}
$('amode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; amode = b.dataset.v; [...$('amode').children].forEach(x => x.classList.toggle('on', x === b)); timer = 0; auto(); });
$('walk').addEventListener('click', () => { timer = +$('tm').value; clearInterval(tick); tick = setInterval(() => { timer = Math.max(0, timer - 1); if (!timer) clearInterval(tick); auto(); }, 1000); auto(); });
['lux', 'tm'].forEach(k => $(k).addEventListener('input', auto));
syncSeg(); draw(); auto();
