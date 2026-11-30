let op = 'mul';
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const pow10 = n => '10' + String(n).split('').map(c => SUP[c] ?? c).join('');
const sci = (a, n) => `${fmt(a, 6)} × ${pow10(n)}`;
// Splits v into a × 10^n with 1 ≤ |a| < 10.
function normalize(v) {
  if (v === 0) return [0, 0];
  let n = Math.floor(Math.log10(Math.abs(v))), a = v / 10 ** n;
  a = Math.round(a * 1e10) / 1e10;
  if (Math.abs(a) >= 10) { a /= 10; n++; }
  return [a, n];
}
// Plain decimal text without exponent (for the "ruler" that shows the comma moving).
function plain(v) {
  const s = Math.abs(v).toFixed(20).replace(/0+$/, '').replace(/\.$/, '');
  return (v < 0 ? '−' : '') + s;
}

function convert() {
  const t = $('num').value.trim().replace(/\s/g, '').replace(/,/g, '.').replace('×10^', 'e').replace('x10^', 'e');
  const v = Number(t);
  if (t === '' || !isFinite(v)) { $('err1').textContent = t ? 'Número inválido.' : ''; $('conv').textContent = ''; $('steps1').innerHTML = ''; $('ruler').textContent = ''; return; }
  $('err1').textContent = '';
  const [a, n] = normalize(v);
  $('conv').textContent = v === 0 ? '0' : sci(a, n);
  const digits = plain(v);
  $('ruler').textContent = Math.abs(n) <= 20 ? digits.replace('.', ',') : '';
  const s = [];
  if (v === 0) s.push('Zero não tem notação científica: é simplesmente 0.');
  else if (n === 0) s.push(`O número já está entre 1 e 10, então n = 0: ${fmt(v, 10)} = ${sci(a, 0)}.`);
  else {
    s.push(`Coloque a vírgula logo depois do primeiro algarismo diferente de zero: ${fmt(a, 10)}.`,
      `Conte quantas casas a vírgula andou: ${Math.abs(n)} casa(s) para a ${n > 0 ? 'esquerda' : 'direita'}.`,
      `${n > 0 ? 'Andou para a esquerda (número grande)' : 'Andou para a direita (número pequeno)'}, então o expoente é <b>${n}</b>.`,
      `Resultado: <b>${sci(a, n)}</b>. Confira: ${fmt(a, 10)} × ${pow10(n)} = ${fmt(v, 12)}.`);
  }
  if (v !== 0) s.push(`Ordem de grandeza: ${pow10(Math.abs(a) >= Math.sqrt(10) ? n + 1 : n)} (compara a com √10 ≈ 3,16).`);
  $('steps1').innerHTML = li(s);
}

function operate() {
  const m1 = readNum($('m1')), e1 = readNum($('e1')), m2 = readNum($('m2')), e2 = readNum($('e2'));
  if ([m1, e1, m2, e2].some(isNaN) || !Number.isInteger(e1) || !Number.isInteger(e2)) { $('err2').textContent = 'Preencha os números; os expoentes devem ser inteiros.'; $('res2').textContent = ''; $('steps2').innerHTML = ''; return; }
  $('err2').textContent = '';
  const s = [];
  let a, n;
  if (op === 'mul') {
    a = m1 * m2; n = e1 + e2;
    s.push(`Multiplique os números: ${fmt(m1, 6)} × ${fmt(m2, 6)} = ${fmt(a, 8)}.`, `Some os expoentes: ${e1} + (${e2}) = ${n}.`, `Fica ${sci(a, n)}.`);
  } else if (op === 'div') {
    if (m2 === 0) { $('err2').textContent = 'Não é possível dividir por zero.'; return; }
    a = m1 / m2; n = e1 - e2;
    s.push(`Divida os números: ${fmt(m1, 6)} ÷ ${fmt(m2, 6)} = ${fmt(a, 8)}.`, `Subtraia os expoentes: ${e1} − (${e2}) = ${n}.`, `Fica ${sci(a, n)}.`);
  } else {
    const hi = Math.max(e1, e2);
    const b1 = m1 * 10 ** (e1 - hi), b2 = m2 * 10 ** (e2 - hi);
    s.push(`Iguale os expoentes usando o maior (${hi}): ${sci(m1, e1)} = ${sci(b1, hi)} e ${sci(m2, e2)} = ${sci(b2, hi)}.`);
    a = op === 'add' ? b1 + b2 : b1 - b2; n = hi;
    s.push(`${op === 'add' ? 'Some' : 'Subtraia'} os números: ${fmt(b1, 8)} ${op === 'add' ? '+' : '−'} ${fmt(b2, 8)} = ${fmt(a, 8)}.`, `Mantenha a potência: ${sci(a, n)}.`);
  }
  const [na, k] = normalize(a), nn = n + k;
  if (a !== 0 && k !== 0) s.push(`Ajuste: ${fmt(a, 8)} = ${sci(na, k)}, então o expoente fica ${n} + (${k}) = ${nn}.`);
  s.push(`<b>Resultado: ${a === 0 ? '0' : sci(na, nn)}</b>`);
  $('res2').textContent = a === 0 ? '0' : sci(na, nn);
  $('steps2').innerHTML = li(s);
}

segmented('op', v => { op = v; operate(); });
$('num').addEventListener('input', convert);
['m1', 'e1', 'm2', 'e2'].forEach(id => $(id).addEventListener('input', operate));
convert(); operate();
