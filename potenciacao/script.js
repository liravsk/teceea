const p = v => v < 0 ? `(${fmt(v)})` : fmt(v);
const val = v => !isFinite(v) || isNaN(v) ? 'indefinido' : Math.abs(v) >= 1e12 || (Math.abs(v) < 1e-6 && v !== 0) ? v.toExponential(4).replace('.', ',') : fmt(v, 6);

function power() {
  const a = readNum($('base')), n = readNum($('exp'));
  if (isNaN(a) || isNaN(n)) { $('err').textContent = 'Preencha a base e o expoente.'; $('res').textContent = ''; $('steps').innerHTML = ''; return; }
  $('err').textContent = '';
  const r = a ** n, s = [];
  if (a === 0 && n <= 0) { $('res').textContent = 'indefinido'; $('steps').innerHTML = li([n === 0 ? '0⁰ é uma indeterminação.' : 'Zero elevado a expoente negativo seria uma divisão por zero.']); return; }
  if (Number.isInteger(n) && n > 0) {
    s.push(n <= 12 ? `${p(a)}^${n} = ${Array(n).fill(p(a)).join(' · ')} = <b>${val(r)}</b>.` : `${p(a)}^${n} é ${p(a)} multiplicado ${n} vezes = <b>${val(r)}</b>.`);
    if (a < 0) s.push(`Base negativa: o resultado é ${n % 2 ? 'negativo, porque o expoente é ímpar' : 'positivo, porque o expoente é par'}.`);
  } else if (n === 0) s.push(`Todo número diferente de zero elevado a 0 é 1: ${p(a)}⁰ = <b>1</b>.`);
  else if (Number.isInteger(n) && n < 0) s.push(`Expoente negativo: inverta a base e troque o sinal do expoente: ${p(a)}^(${n}) = 1 ÷ ${p(a)}^${-n} = 1 ÷ ${val(a ** -n)} = <b>${val(r)}</b>.`);
  else {
    const frac = (() => { for (let d = 2; d <= 12; d++) { const k = Math.round(n * d); if (Math.abs(k / d - n) < 1e-9) return [k, d]; } return null; })();
    if (frac) s.push(`Expoente fracionário: a^(p/q) = raiz q-ésima de a^p. Aqui ${fmt(n)} = ${frac[0]}/${frac[1]}, então ${p(a)}^(${frac[0]}/${frac[1]}) = ${frac[1]}√(${p(a)}^${frac[0]}).`);
    s.push(a < 0 ? 'Base negativa com expoente não inteiro não tem resultado real.' : `Resultado: <b>${val(r)}</b>.`);
  }
  $('res').textContent = `${p(a)}^${fmt(n)} = ${val(r)}`;
  $('steps').innerHTML = li(s);
}

function props() {
  const a = readNum($('pa')), b = readNum($('pb')), m = readNum($('pm')), n = readNum($('pn'));
  if ([a, b, m, n].some(isNaN)) return;
  const A = p(a), B = p(b);
  const list = [
    ['Produto de mesma base', 'aᵐ · aⁿ = aᵐ⁺ⁿ', `${A}^${fmt(m)} · ${A}^${fmt(n)} = ${val(a ** m)} · ${val(a ** n)} = ${val(a ** m * a ** n)}`, `${A}^(${fmt(m)}+${fmt(n)}) = ${A}^${fmt(m + n)} = ${val(a ** (m + n))}`, 'Conserve a base e some os expoentes.'],
    ['Quociente de mesma base', 'aᵐ ÷ aⁿ = aᵐ⁻ⁿ', `${A}^${fmt(m)} ÷ ${A}^${fmt(n)} = ${val(a ** m / a ** n)}`, `${A}^(${fmt(m)}−${fmt(n)}) = ${A}^${fmt(m - n)} = ${val(a ** (m - n))}`, 'Conserve a base e subtraia os expoentes (a ≠ 0).'],
    ['Potência de potência', '(aᵐ)ⁿ = aᵐ·ⁿ', `(${A}^${fmt(m)})^${fmt(n)} = ${val(a ** m)}^${fmt(n)} = ${val((a ** m) ** n)}`, `${A}^(${fmt(m)}·${fmt(n)}) = ${A}^${fmt(m * n)} = ${val(a ** (m * n))}`, 'Multiplique os expoentes.'],
    ['Potência de um produto', '(a · b)ⁿ = aⁿ · bⁿ', `(${A} · ${B})^${fmt(n)} = ${val(a * b)}^${fmt(n)} = ${val((a * b) ** n)}`, `${A}^${fmt(n)} · ${B}^${fmt(n)} = ${val(a ** n)} · ${val(b ** n)} = ${val(a ** n * b ** n)}`, 'O expoente vale para cada fator.'],
    ['Potência de um quociente', '(a ÷ b)ⁿ = aⁿ ÷ bⁿ', `(${A} ÷ ${B})^${fmt(n)} = ${val(a / b)}^${fmt(n)} = ${val((a / b) ** n)}`, `${A}^${fmt(n)} ÷ ${B}^${fmt(n)} = ${val(a ** n)} ÷ ${val(b ** n)} = ${val(a ** n / b ** n)}`, 'O expoente vale para o numerador e o denominador (b ≠ 0).'],
    ['Expoente zero', 'a⁰ = 1', `${A}⁰ = ${a === 0 ? 'indefinido' : '1'}`, `${A}^${fmt(n)} ÷ ${A}^${fmt(n)} = ${A}^0 = ${a === 0 ? 'indefinido' : '1'}`, 'Vem do quociente de mesma base com expoentes iguais (a ≠ 0).'],
    ['Expoente negativo', 'a⁻ⁿ = 1 ÷ aⁿ = (1/a)ⁿ', `${A}^(−${fmt(n)}) = ${val(a ** -n)}`, `1 ÷ ${A}^${fmt(n)} = 1 ÷ ${val(a ** n)} = ${val(1 / a ** n)}`, 'Inverta a base e troque o sinal do expoente.'],
    ['Expoente fracionário', 'a^(m/n) = ⁿ√(aᵐ)', `${A}^(${fmt(m)}/${fmt(n)}) = ${val(a ** (m / n))}`, `${fmt(n)}√(${A}^${fmt(m)}) = ${fmt(n)}√${val(a ** m)} = ${val(Math.pow(a ** m, 1 / n))}`, 'O denominador do expoente vira o índice da raiz (a ≥ 0).']
  ];
  $('props').innerHTML = list.map(([t, rule, left, right, note]) => `<div class="prop-card"><h3>${t}</h3><div class="rule">${rule}</div><div class="mono" style="font-size:1.02rem;line-height:1.8">${left}<br>${right}</div><p class="hint" style="margin:8px 0 0">${note}</p></div>`).join('');
}

['base', 'exp'].forEach(id => $(id).addEventListener('input', power));
['pa', 'pb', 'pm', 'pn'].forEach(id => $(id).addEventListener('input', props));
power(); props();
