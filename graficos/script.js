const $ = id => document.getElementById(id);
let customFn = null;
// Turns what the user types (e.g. "2sen(3x)+1", "cos(x)^2") into a function of x.
// Only numbers, x, π/pi, e, operators and a fixed list of math functions are accepted.
const FUNCS = { sen: 'Math.sin', sin: 'Math.sin', cos: 'Math.cos', tan: 'Math.tan', tg: 'Math.tan', sqrt: 'Math.sqrt', raiz: 'Math.sqrt', abs: 'Math.abs', ln: 'Math.log', log: 'Math.log10', exp: 'Math.exp', sec: '1/Math.cos', cossec: '1/Math.sin', csc: '1/Math.sin', cotg: '1/Math.tan', cot: '1/Math.tan' };
function compile(src) {
  let t = src.toLowerCase().replace(/\s+/g, '').replace(/,/g, '.').replace(/π/g, 'pi').replace(/·|×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (!t) return null;
  if (/[^0-9a-z.+\-*/^()]/.test(t)) throw new Error('Caractere não permitido.');
  const tokens = t.match(/\d*\.?\d+|[a-z]+|[+\-*/^()]/g) || [];
  let out = [], prev = null;
  const isValue = tk => tk && (/^[\d.]/.test(tk) || tk === ')' || tk === 'x' || tk === 'pi' || tk === 'e');
  for (const tk of tokens) {
    let code;
    if (/^[\d.]/.test(tk)) code = tk;
    else if (tk === 'x') code = 'x';
    else if (tk === 'pi') code = 'Math.PI';
    else if (tk === 'e') code = 'Math.E';
    else if (FUNCS[tk]) code = FUNCS[tk];
    else if (/^[a-z]+$/.test(tk)) throw new Error(`"${tk}" não é reconhecido.`);
    else code = tk === '^' ? '**' : tk;
    const startsValue = /^[\d.]/.test(tk) || tk === '(' || /^[a-z]/.test(tk);
    if (isValue(prev) && startsValue) out.push('*'); // implicit multiplication: 2x, 3(x+1), 2sen(x)
    out.push(code); prev = tk;
  }
  const f = new Function('x', '"use strict";return (' + out.join(' ') + ');');
  f(1);
  return f;
}

const canvas = $('plot'), ctx = canvas.getContext('2d');
const PI = Math.PI, XMIN = -2 * PI, XMAX = 2 * PI;
const DEFAULTS = { A: 1, B: 1, C: 0, D: 0 };
const NAMES = { sin: 'sen', cos: 'cos', tan: 'tan' };
let fn = 'sin', frameId = null, lastFrame = 0;

const num = v => (Math.round(v * 1000) / 1000).toString().replace('.', ',');

// Writes a number as a multiple of π when it is a simple fraction (k/den · π).
function piFrac(k) {
  if (Math.abs(k) < 1e-9) return '0';
  for (let den = 1; den <= 12; den++) {
    const n = Math.round(k * den);
    if (Math.abs(n / den - k) < 1e-6) {
      const sign = n < 0 ? '−' : '', a = Math.abs(n);
      const top = (a === 1 ? '' : a) + 'π';
      return sign + (den === 1 ? top : top + '/' + den);
    }
  }
  return num(k) + 'π';
}

function params() { return { A: +$('A').value, B: +$('B').value, C: +$('C').value * PI, D: +$('D').value }; }
const base = (f, t) => f === 'sin' ? Math.sin(t) : f === 'cos' ? Math.cos(t) : Math.tan(t);

function resize() {
  const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  canvas.width = r.width * dpr; canvas.height = r.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

let hoverPx = null;
// The function currently drawn as f(x): the typed one, or A·trig(B(x−C))+D.
function currentF() {
  if (customFn) return x => { try { return customFn(x); } catch { return NaN; } };
  const { A, B, C, D } = params();
  return x => A * base(fn, B * (x - C)) + D;
}

// Estimates the characteristics of a typed function numerically: period, max/min, midline, horizontal shift.
function analyze(f) {
  const N = 4000, a = -4 * PI, b = 4 * PI, ys = [];
  let max = -Infinity, min = Infinity, unbounded = false;
  for (let i = 0; i <= N; i++) {
    const y = f(a + (b - a) * i / N);
    if (!isFinite(y) || Math.abs(y) > 1e6) { unbounded = true; continue; }
    max = Math.max(max, y); min = Math.min(min, y);
  }
  if (max - min > 60) unbounded = true;
  // Period: the smallest T for which f(x + T) ≈ f(x) over a window of x.
  let period = null;
  const xs = Array.from({ length: 240 }, (_, i) => -2 * PI + 4 * PI * i / 239);
  const scale = Math.max(1, unbounded ? 1 : max - min);
  const repeats = (T, tol) => {
    let err = 0, n = 0;
    for (const x of xs) { const y1 = f(x), y2 = f(x + T); if (!isFinite(y1) || !isFinite(y2) || Math.abs(y1) > 50 || Math.abs(y2) > 50) continue; err += Math.abs(y1 - y2); n++; }
    return n > 60 && err / n < tol;
  };
  const constant = !unbounded && max - min < 1e-9;
  if (!constant) {
    // First try simple multiples of π (exact for the usual school functions), smallest first.
    const cands = [];
    for (let den = 1; den <= 12; den++) for (let k = 1; k <= 4 * den; k++) cands.push(k / den);
    cands.sort((p, q) => p - q);
    for (const k of cands) if (repeats(k * PI, 1e-6 * scale)) { period = k * PI; break; }
    if (period === null) for (let T = 0.1; T <= 4 * PI; T += 0.002) if (repeats(T, 1e-4 * scale)) { period = T; break; }
  }
  const mid = (max + min) / 2;
  // Horizontal shift relative to the chosen base function: where its reference point lands.
  let shift = null;
  if (period && !constant) {
    const g = x => f(x) - (unbounded ? f(0) * 0 : mid);
    let best = null;
    for (let i = 0; i < 2000; i++) {
      const x = -period / 2 + period * i / 2000, x2 = x + period / 2000;
      let hit = false;
      if (fn === 'cos' && !unbounded) hit = Math.abs(f(x) - max) < 1e-3 * scale && (best === null || Math.abs(x) < Math.abs(best));
      else { const y1 = g(x), y2 = g(x2); hit = isFinite(y1) && isFinite(y2) && y1 <= 0 && y2 > 0 && Math.abs(y2 - y1) < scale; }
      if (hit && (best === null || Math.abs(x) < Math.abs(best))) best = x;
    }
    if (best !== null) {
      shift = Math.abs(best) < 0.004 ? 0 : best;
      for (let den = 1; den <= 12 && shift; den++) { const k = Math.round(shift / PI * den) / den; if (Math.abs(k * PI - shift) < 0.006) { shift = k * PI; break; } }
    }
  }
  return { unbounded, constant, max, min, mid, period, shift };
}

const PALETTES = {
  dark: { grid: '#1d2738', axis: '#647086', label: '#8b97ab', base: '#71b9ff', f: '#f5d978', sin: '#4ce1aa', cos: '#f280d8', tan: '#ff786c', asym: '#ff786c66' },
  light: { grid: '#e6ebf2', axis: '#8a96a8', label: '#5b6678', base: '#2f7fd6', f: '#c08a0a', sin: '#0e9a69', cos: '#c2389f', tan: '#e0453a', asym: '#e0453a66' }
};
function draw() {
  const P = PALETTES[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'];
  const { A, B, C, D } = params();
  const W = canvas.clientWidth, H = canvas.clientHeight;
  let yMax = fn === 'tan' ? Math.max(4, Math.abs(D) + 3) : Math.max(2, Math.abs(A) + Math.abs(D) + 0.8);
  if (customFn) { // grow the y range so the typed function fits (capped, so asymptotes don't flatten everything)
    let m = 0; for (let i = 0; i <= 400; i++) { let y; try { y = customFn(XMIN + i / 400 * (XMAX - XMIN)); } catch { continue; } if (isFinite(y)) m = Math.max(m, Math.abs(y)); }
    yMax = Math.max(yMax, Math.min(m + 0.8, 10));
  }
  const sx = x => (x - XMIN) / (XMAX - XMIN) * W, sy = y => H / 2 - y / yMax * (H / 2 - 14);
  ctx.clearRect(0, 0, W, H);

  // Grid: vertical lines every π/2, horizontal every integer.
  ctx.font = '12px system-ui'; ctx.lineWidth = 1;
  for (let k = -4; k <= 4; k++) {
    const x = sx(k * PI / 2);
    ctx.strokeStyle = P.grid; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    if (k) { ctx.fillStyle = P.label; ctx.textAlign = 'center'; ctx.fillText(piFrac(k / 2), x, sy(0) + 16); }
  }
  const step = yMax > 6 ? 2 : 1;
  for (let y = -Math.floor(yMax); y <= yMax; y += 1) {
    if (y % step) continue;
    const py = sy(y);
    ctx.strokeStyle = P.grid; ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
    if (y) { ctx.fillStyle = P.label; ctx.textAlign = 'right'; ctx.fillText(y, sx(0) - 6, py + 4); }
  }
  ctx.strokeStyle = P.axis; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, sy(0)); ctx.lineTo(W, sy(0)); ctx.moveTo(sx(0), 0); ctx.lineTo(sx(0), H); ctx.stroke();

  const period = (fn === 'tan' ? PI : 2 * PI) / B;

  if (fn === 'tan') { // vertical asymptotes: B(x − C) = π/2 + kπ
    ctx.setLineDash([4, 6]); ctx.strokeStyle = P.asym; ctx.lineWidth = 1;
    const k0 = Math.ceil(((XMIN - C) * B - PI / 2) / PI), k1 = Math.floor(((XMAX - C) * B - PI / 2) / PI);
    for (let k = k0; k <= k1; k++) { const x = sx(C + (PI / 2 + k * PI) / B); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    ctx.setLineDash([]);
  }

  const curve = (f, color, width, dash) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash || []); ctx.beginPath();
    let prev = null;
    for (let px = 0; px <= W; px += 1) {
      const x = XMIN + px / W * (XMAX - XMIN), y = f(x), py = sy(y);
      const broken = !isFinite(y) || Math.abs(y) > yMax * 3 || (prev !== null && Math.abs(py - prev) > H);
      if (broken || prev === null) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      prev = broken ? null : py;
    }
    ctx.stroke(); ctx.setLineDash([]);
  };

  if ($('show-base').checked) curve(x => base(fn, x), P.base, 2, [6, 6]);

  if ($('show-marks').checked && !customFn) {
    // Midline y = D
    ctx.setLineDash([3, 5]); ctx.strokeStyle = P.tan; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, sy(D)); ctx.lineTo(W, sy(D)); ctx.stroke(); ctx.setLineDash([]);
    // One period, starting at x = C (pulled into view)
    let x0 = C; while (x0 + period > XMAX) x0 -= period; while (x0 < XMIN) x0 += period;
    const yb = fn === 'tan' ? sy(D) + 30 : sy(D - Math.abs(A)) + 20;
    ctx.strokeStyle = P.cos; ctx.fillStyle = P.cos; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx(x0), yb - 6); ctx.lineTo(sx(x0), yb + 6); ctx.moveTo(sx(x0), yb); ctx.lineTo(sx(x0 + period), yb);
    ctx.moveTo(sx(x0 + period), yb - 6); ctx.lineTo(sx(x0 + period), yb + 6); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillText('T = ' + piFrac(period / PI), (sx(x0) + sx(x0 + period)) / 2, yb + 16);
    // Amplitude bracket at a peak
    if (fn !== 'tan' && A !== 0) {
      let xp = fn === 'sin' ? C + PI / (2 * B) : C; if (A < 0) xp += period / 2;
      while (xp > XMAX) xp -= period; while (xp < XMIN) xp += period;
      const px = sx(xp);
      ctx.strokeStyle = P.sin; ctx.fillStyle = P.sin;
      ctx.beginPath(); ctx.moveTo(px, sy(D)); ctx.lineTo(px, sy(D + Math.abs(A))); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, sy(D + Math.abs(A)), 4, 0, 2 * PI); ctx.fill();
      ctx.textAlign = 'left'; ctx.fillText('|A| = ' + num(Math.abs(A)), px + 8, (sy(D) + sy(D + Math.abs(A))) / 2);
    }
  }

  const f = currentF();
  curve(f, P.f, 3);

  // Hover readout: point on the curve under the mouse, with x and y.
  if (hoverPx !== null) {
    const x = XMIN + hoverPx / W * (XMAX - XMIN), y = f(x);
    if (isFinite(y) && Math.abs(y) <= yMax) {
      const px = sx(x), py = sy(y);
      ctx.setLineDash([3, 4]); ctx.strokeStyle = P.label; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, sy(0)); ctx.lineTo(px, py); ctx.lineTo(sx(0), py); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = P.f; ctx.beginPath(); ctx.arc(px, py, 5, 0, 2 * PI); ctx.fill();
      const txt = `x = ${num(Math.round(x * 100) / 100)}  (${piFrac(Math.round(x / PI * 1000) / 1000)})   y = ${num(Math.round(y * 1000) / 1000)}`;
      ctx.font = '600 13px system-ui';
      const w = ctx.measureText(txt).width + 18, bx = Math.min(Math.max(px + 12, 4), W - w - 4), by = py - 40 < 4 ? py + 14 : py - 40;
      ctx.fillStyle = document.documentElement.dataset.theme === 'light' ? '#1f2937' : '#f8fafc';
      ctx.beginPath(); ctx.roundRect(bx, by, w, 26, 7); ctx.fill();
      ctx.fillStyle = document.documentElement.dataset.theme === 'light' ? '#ffffff' : '#0b0f19';
      ctx.textAlign = 'left'; ctx.fillText(txt, bx + 9, by + 17);
    }
  }
}

function signed(v, s) { return v === 0 ? '' : (v > 0 ? ' + ' : ' − ') + s(Math.abs(v)); }

function showTypedResults() {
  const r = analyze(currentF()), set = (id, v) => $(id).textContent = v;
  const amp = (r.max - r.min) / 2;
  const noAmp = r.unbounded || !r.period || r.constant;
  set('r-amp', noAmp ? (r.constant ? '0' : 'não definida') : num(Math.round(amp * 1000) / 1000));
  set('r-amp-n', r.constant ? 'função constante' : r.unbounded ? 'a função não é limitada' : !r.period ? 'a função não é periódica' : '(máximo − mínimo) ÷ 2');
  set('r-per', r.constant ? '—' : r.period ? piFrac(r.period / PI) : 'não periódica');
  set('r-per-n', r.period ? '≈ ' + num(Math.round(r.period * 1000) / 1000) : 'não se repete no intervalo analisado');
  set('r-freq', r.period ? num(Math.round(1000 / r.period) / 1000) : '—');
  set('r-img', !r.period && !r.constant ? '—' : r.unbounded ? 'ℝ' : `[${num(Math.round(r.min * 1000) / 1000)}, ${num(Math.round(r.max * 1000) / 1000)}]`);
  set('r-img-n', !r.period && !r.constant ? 'não calculada para funções não periódicas' : r.unbounded ? 'valores sem limite' : 'do mínimo ao máximo');
  set('r-phase', r.shift === null ? '—' : r.shift === 0 ? '0' : piFrac(Math.round(Math.abs(r.shift) / PI * 1000) / 1000));
  set('r-phase-n', r.shift === null ? 'não identificado' : r.shift === 0 ? `sem deslocamento em relação a ${NAMES[fn]}` : `para a ${r.shift > 0 ? 'direita' : 'esquerda'} em relação a ${NAMES[fn]}`);
  const mid = r.unbounded ? currentF()(0) : r.mid;
  set('r-vert', r.unbounded || !isFinite(mid) ? '—' : num(Math.round(mid * 1000) / 1000));
  set('r-vert-n', r.unbounded ? 'não identificado' : `eixo médio em y = ${num(Math.round(mid * 1000) / 1000)}`);
}

function update() {
  const { A, B, C, D } = params();
  $('A-v').textContent = num(A); $('B-v').textContent = num(B); $('C-v').textContent = piFrac(C / PI); $('D-v').textContent = num(D);
  const inner = C === 0 ? (B === 1 ? 'x' : num(B) + 'x') : (B === 1 ? '' : num(B)) + '(x' + (C > 0 ? ' − ' : ' + ') + piFrac(Math.abs(C) / PI) + ')';
  const coef = A === 1 ? '' : A === -1 ? '−' : num(A) + ' · ';
  $('formula').textContent = customFn ? 'f(x) = ' + $('custom').value.trim() : `f(x) = ${coef}${NAMES[fn]}(${inner})${signed(D, num)}`;

  if (customFn) { showTypedResults(); draw(); return; }
  const period = (fn === 'tan' ? PI : 2 * PI) / B;
  const isTan = fn === 'tan';
  $('r-amp').textContent = isTan ? 'não definida' : num(Math.abs(A));
  $('r-amp-n').textContent = isTan ? 'tangente não é limitada' : '|A| = distância do eixo médio ao pico';
  $('r-per').textContent = piFrac(period / PI);
  $('r-per-n').textContent = (isTan ? 'π' : '2π') + ' ÷ |B| ≈ ' + num(period);
  $('r-freq').textContent = num(1 / period);
  $('r-img').textContent = isTan ? 'ℝ' : `[${num(D - Math.abs(A))}, ${num(D + Math.abs(A))}]`;
  $('r-img-n').textContent = isTan ? 'todos os reais' : 'D − |A| até D + |A|';
  $('r-phase').textContent = C === 0 ? '0' : piFrac(Math.abs(C) / PI);
  $('r-phase-n').textContent = C === 0 ? 'sem deslocamento' : C > 0 ? 'para a direita' : 'para a esquerda';
  $('r-vert').textContent = num(D);
  $('r-vert-n').textContent = D === 0 ? 'eixo médio em y = 0' : `eixo médio em y = ${num(D)} (${D > 0 ? 'para cima' : 'para baixo'})`;

  const steps = [
    `<b>A = ${num(A)}</b>: ${isTan ? 'estica o gráfico verticalmente' : `a amplitude é |A| = ${num(Math.abs(A))}, então a onda vai de ${num(D - Math.abs(A))} a ${num(D + Math.abs(A))}`}${A < 0 ? '; como A é negativo, o gráfico é refletido no eixo médio' : ''}.`,
    `<b>B = ${num(B)}</b>: período T = ${isTan ? 'π' : '2π'} ÷ ${num(B)} = ${piFrac(period / PI)}. ${B > 1 ? 'B maior que 1 comprime o gráfico (mais ciclos).' : B < 1 ? 'B menor que 1 alonga o gráfico (menos ciclos).' : 'B = 1 mantém o período original.'}`,
    `Frequência f = 1 ÷ T ≈ ${num(1 / period)} ciclo(s) por unidade de x.`,
    `<b>C = ${piFrac(C / PI)}</b>: ${C === 0 ? 'sem deslocamento horizontal' : `o gráfico desloca ${piFrac(Math.abs(C) / PI)} para a ${C > 0 ? 'direita' : 'esquerda'}`}.`,
    `<b>D = ${num(D)}</b>: ${D === 0 ? 'o eixo médio continua em y = 0' : `o gráfico sobe/desce até o eixo médio y = ${num(D)}`}.`
  ];
  $('steps-list').innerHTML = steps.map(s => `<li>${s}</li>`).join('');
  draw();
}

['A', 'B', 'C', 'D'].forEach(id => $(id).addEventListener('input', update));
['show-base', 'show-marks'].forEach(id => $(id).addEventListener('change', draw));
$('fn').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  fn = b.dataset.fn; document.querySelectorAll('#fn button').forEach(x => x.classList.toggle('on', x === b)); update();
});
function stop() { if (frameId !== null) cancelAnimationFrame(frameId); frameId = null; lastFrame = 0; $('animate').textContent = '▶ Animar fase'; }
function animate(ts) {
  if (frameId === null) return;
  if (lastFrame) { const c = $('C'); let v = +c.value + (ts - lastFrame) * 0.0004; if (v > 2) v -= 4; c.value = v; update(); }
  lastFrame = ts; frameId = requestAnimationFrame(animate);
}
$('animate').addEventListener('click', () => { if (frameId !== null) { stop(); return; } $('animate').textContent = '⏸ Pausar'; frameId = requestAnimationFrame(animate); });
$('reset').addEventListener('click', () => { stop(); Object.entries(DEFAULTS).forEach(([k, v]) => $(k).value = v); update(); });
$('custom').addEventListener('input', e => {
  try { customFn = compile(e.target.value); $('custom-err').textContent = ''; e.target.classList.remove('bad'); }
  catch (err) { customFn = null; $('custom-err').textContent = err instanceof SyntaxError ? 'Expressão incompleta ou inválida.' : err.message; e.target.classList.add('bad'); }
  update();
});
canvas.addEventListener('mousemove', e => { hoverPx = e.clientX - canvas.getBoundingClientRect().left; draw(); });
canvas.addEventListener('mouseleave', () => { hoverPx = null; draw(); });
window.addEventListener('resize', resize);
document.addEventListener('themechange', draw);
update(); resize();
