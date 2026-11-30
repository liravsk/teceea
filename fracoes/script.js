let op = 'add';
const SYM = { add: '+', sub: '−', mul: '×', div: '÷' };
const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
const fr = (n, d) => d === 1 ? fmt(n) : `${fmt(n)}/${fmt(d)}`;
const p = (n, d) => n < 0 || d !== 1 ? `(${fr(n, d)})` : fr(n, d);
const card = (label, value, note, cls = '') => `<article class="metric"><span>${label}</span><strong class="${cls}">${value}</strong><small>${note}</small></article>`;
function simplify(n, d) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g, d / g, g]; }

function run() {
  const v = ['n1', 'd1', 'n2', 'd2'].map(id => readNum($(id)));
  $('opsym').textContent = SYM[op];
  if (v.some(x => isNaN(x) || !Number.isInteger(x))) return fail('Use números inteiros no numerador e no denominador.');
  let [n1, d1, n2, d2] = v;
  if (d1 === 0 || d2 === 0) return fail('O denominador não pode ser zero.');
  if (op === 'div' && n2 === 0) return fail('Não é possível dividir por zero.');
  $('err').textContent = '';
  const s = [];
  let N, D;
  if (op === 'add' || op === 'sub') {
    const m = lcm(d1, d2), k1 = m / d1, k2 = m / d2, a = n1 * k1, b = n2 * k2;
    if (d1 === d2) s.push(`Os denominadores já são iguais (${fmt(d1)}): basta ${op === 'add' ? 'somar' : 'subtrair'} os numeradores.`);
    else s.push(`Os denominadores são diferentes: calcule o MMC(${fmt(Math.abs(d1))}, ${fmt(Math.abs(d2))}) = <b>${fmt(m)}</b>.`,
      `Divida o MMC por cada denominador e multiplique pelo numerador: ${fr(n1, d1)} = ${fr(a, m)} (×${fmt(k1)}) e ${fr(n2, d2)} = ${fr(b, m)} (×${fmt(k2)}).`);
    N = op === 'add' ? a + b : a - b; D = m;
    s.push(`${op === 'add' ? 'Some' : 'Subtraia'} os numeradores e mantenha o denominador: ${fmt(a)} ${SYM[op]} ${p(b, 1)} = ${fmt(N)} → ${fr(N, D)}.`);
  } else if (op === 'mul') {
    N = n1 * n2; D = d1 * d2;
    s.push(`Multiplique numerador com numerador e denominador com denominador: (${fmt(n1)} × ${fmt(n2)}) / (${fmt(d1)} × ${fmt(d2)}) = ${fr(N, D)}.`);
  } else {
    s.push(`Para dividir, conserve a primeira fração e multiplique pelo inverso da segunda: ${fr(n1, d1)} × ${fr(d2, n2)}.`);
    N = n1 * d2; D = d1 * n2;
    s.push(`(${fmt(n1)} × ${fmt(d2)}) / (${fmt(d1)} × ${fmt(n2)}) = ${fr(N, D)}.`);
  }
  const [sn, sd, g] = simplify(N, D);
  if (g > 1) s.push(`Simplifique dividindo numerador e denominador pelo MDC(${fmt(Math.abs(N))}, ${fmt(Math.abs(D))}) = ${fmt(g)}: <b>${fr(sn, sd)}</b>.`);
  else s.push(`A fração ${fr(sn, sd)} já é irredutível.`);
  const dec = sn / sd;
  s.push(`Na forma decimal: ${fmt(sn)} ÷ ${fmt(sd)} = ${fmt(dec, 6)}${isPeriodic(sd) ? ' (dízima periódica)' : ''}.`);
  if (Math.abs(sn) > sd && sd !== 1) { const w = Math.trunc(sn / sd), r = Math.abs(sn % sd); s.push(`Como número misto: ${fmt(w)} inteiro(s) e ${fr(r, sd)}.`); }
  $('res').textContent = fr(sn, sd);
  $('steps').innerHTML = li(s);
  const [a1, b1] = simplify(n1, d1), [a2, b2] = simplify(n2, d2);
  $('cards').innerHTML = card('Resultado', fr(sn, sd), 'forma irredutível', 'color-first') + card('Decimal', fmt(dec, 6), isPeriodic(sd) ? 'dízima periódica' : 'decimal exato', 'color-reduction')
    + card('Porcentagem', fmt(dec * 100, 2) + '%', 'decimal × 100', 'color-sin') + card('Frações simplificadas', `${fr(a1, b1)} e ${fr(a2, b2)}`, 'antes da operação', 'color-cos');
  bars([[n1, d1, 'var(--reduction)', fr(n1, d1)], [n2, d2, 'var(--cos)', fr(n2, d2)], [sn, sd, 'var(--first)', '= ' + fr(sn, sd)]]);
}
// A fraction is a terminating decimal only if its (reduced) denominator has no prime factors other than 2 and 5.
function isPeriodic(d) { d = Math.abs(d); while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d !== 1; }

function bars(list) {
  let g = '';
  list.forEach(([n, d, color, label], row) => {
    const y = 20 + row * 80, parts = Math.abs(d), wholes = Math.max(1, Math.ceil(Math.abs(n / d) - 1e-9)), W = 460 / Math.min(wholes, 4);
    g += `<text x="14" y="${y + 30}" font-size="16" font-weight="700" style="fill:${color}">${label}</text>`;
    if (wholes > 4 || parts > 60) { g += `<text x="120" y="${y + 30}" font-size="14" style="fill:var(--muted)">(${fmt(n / d, 4)} — grande demais para desenhar)</text>`; return; }
    let filled = Math.abs(n) * (parts / Math.abs(d));
    for (let w = 0; w < wholes; w++) for (let i = 0; i < parts; i++) {
      const x = 120 + w * W + i * (W - 8) / parts, on = w * parts + i < filled;
      g += `<rect x="${x}" y="${y + 8}" width="${(W - 8) / parts - 2}" height="36" rx="3" style="fill:${on ? color : 'var(--grid)'};${n < 0 && on ? 'fill-opacity:.55' : ''}"/>`;
    }
  });
  $('bars').innerHTML = g;
}
function fail(m) { $('err').textContent = m; $('res').textContent = ''; $('steps').innerHTML = ''; $('cards').innerHTML = ''; $('bars').innerHTML = ''; }

segmented('op', v => { op = v; run(); });
['n1', 'd1', 'n2', 'd2'].forEach(id => $(id).addEventListener('input', run));
run();
