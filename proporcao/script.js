let kind = 'dir', pk = 'of';
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function rule() {
  const a = readNum($('a')), b = readNum($('b')), c = readNum($('c'));
  const g1 = esc($('g1').value || 'Grandeza 1'), g2 = esc($('g2').value || 'Grandeza 2');
  if ([a, b, c].some(isNaN)) { $('err').textContent = 'Preencha os três valores.'; $('x').value = ''; $('steps').innerHTML = ''; return; }
  if (a === 0 || (kind === 'inv' && c === 0)) { $('err').textContent = 'Esse valor não pode ser zero (haveria divisão por zero).'; return; }
  $('err').textContent = '';
  const x = kind === 'dir' ? b * c / a : a * b / c;
  $('x').value = fmt(x);
  const dir = kind === 'dir';
  $('steps').innerHTML = li([
    `Monte a tabela: ${g1}: ${fmt(a)} → ${fmt(c)}; ${g2}: ${fmt(b)} → x.`,
    dir ? `As grandezas são <b>diretamente</b> proporcionais: as setas apontam no mesmo sentido, então multiplique cruzado.` : `As grandezas são <b>inversamente</b> proporcionais: inverta uma das razões (as setas apontam em sentidos opostos) e depois multiplique cruzado.`,
    dir ? `${fmt(a)}/${fmt(c)} = ${fmt(b)}/x → ${fmt(a)} · x = ${fmt(b)} · ${fmt(c)} → ${fmt(a)}x = ${fmt(b * c)}.` : `${fmt(c)}/${fmt(a)} = ${fmt(b)}/x → ${fmt(c)} · x = ${fmt(a)} · ${fmt(b)} → ${fmt(c)}x = ${fmt(a * b)}.`,
    `x = ${dir ? `${fmt(b * c)} ÷ ${fmt(a)}` : `${fmt(a * b)} ÷ ${fmt(c)}`} = <b>${fmt(x)}</b>.`,
    dir ? `Confira: a razão se mantém, ${fmt(b)}/${fmt(a)} = ${fmt(x)}/${fmt(c)} = ${fmt(b / a)} (constante de proporcionalidade).` : `Confira: o produto se mantém, ${fmt(a)} · ${fmt(b)} = ${fmt(c)} · ${fmt(x)} = ${fmt(a * b)}.`
  ]);
  // Table with arrows
  const arrow = (x0, up) => `<line x1="${x0}" y1="${up ? 125 : 45}" x2="${x0}" y2="${up ? 50 : 120}" style="stroke:var(--first)" stroke-width="3"/><polygon points="${up ? `${x0 - 7},${58} ${x0 + 7},${58} ${x0},${44}` : `${x0 - 7},${112} ${x0 + 7},${112} ${x0},${126}`}" style="fill:var(--first)"/>`;
  $('arrows').innerHTML = `
    <text x="110" y="22" text-anchor="middle" font-size="14" font-weight="700" style="fill:var(--reduction)">${g1}</text>
    <text x="290" y="22" text-anchor="middle" font-size="14" font-weight="700" style="fill:var(--cos)">${g2}</text>
    <text x="110" y="70" text-anchor="middle" font-size="20" style="fill:var(--text)">${fmt(a)}</text><text x="110" y="115" text-anchor="middle" font-size="20" style="fill:var(--text)">${fmt(c)}</text>
    <text x="290" y="70" text-anchor="middle" font-size="20" style="fill:var(--text)">${fmt(b)}</text><text x="290" y="115" text-anchor="middle" font-size="20" font-weight="700" style="fill:var(--first)">x = ${fmt(x, 2)}</text>
    ${arrow(40, false)}${arrow(380, dir ? false : true)}`;
}

const LABELS = { of: ['Porcentagem (%)', 'Valor'], inc: ['Aumento (%)', 'Valor inicial'], dec: ['Desconto (%)', 'Valor inicial'], var: ['Valor inicial', 'Valor final'], which: ['Parte', 'Total'] };
function percent() {
  $('l1').firstChild.textContent = LABELS[pk][0]; $('l2').firstChild.textContent = LABELS[pk][1];
  const u = readNum($('p1')), v = readNum($('p2'));
  if (isNaN(u) || isNaN(v)) { $('perr').textContent = 'Preencha os dois campos.'; $('pres').textContent = ''; $('psteps').innerHTML = ''; return; }
  $('perr').textContent = '';
  let res, s, part, total;
  if (pk === 'of') { res = u / 100 * v; s = [`${fmt(u)}% = ${fmt(u)}/100 = ${fmt(u / 100)}.`, `${fmt(u / 100)} × ${fmt(v)} = <b>${fmt(res)}</b>.`]; part = res; total = v; res = `${fmt(u)}% de ${fmt(v)} = ${fmt(res)}`; }
  else if (pk === 'inc' || pk === 'dec') {
    const f = pk === 'inc' ? 1 + u / 100 : 1 - u / 100, r = v * f;
    s = [`Fator multiplicador: ${pk === 'inc' ? '1 + ' : '1 − '}${fmt(u)}/100 = <b>${fmt(f)}</b>.`, `Valor final = ${fmt(v)} × ${fmt(f)} = <b>${fmt(r)}</b>.`, `${pk === 'inc' ? 'Aumento' : 'Desconto'} em reais: ${fmt(Math.abs(r - v))}.`];
    part = Math.min(r, v); total = Math.max(r, v); res = `${fmt(r)}`;
  } else if (pk === 'var') {
    if (u === 0) { $('perr').textContent = 'O valor inicial não pode ser zero.'; return; }
    const r = (v - u) / u * 100;
    s = [`Diferença: ${fmt(v)} − ${fmt(u)} = ${fmt(v - u)}.`, `Divida pelo valor inicial: ${fmt(v - u)} ÷ ${fmt(u)} = ${fmt((v - u) / u)}.`, `Multiplique por 100: <b>${fmt(r, 2)}%</b> (${r >= 0 ? 'aumento' : 'redução'}).`];
    part = Math.min(u, v); total = Math.max(u, v); res = `${r >= 0 ? '+' : ''}${fmt(r, 2)}%`;
  } else {
    if (v === 0) { $('perr').textContent = 'O total não pode ser zero.'; return; }
    const r = u / v * 100;
    s = [`Divida a parte pelo total: ${fmt(u)} ÷ ${fmt(v)} = ${fmt(u / v)}.`, `Multiplique por 100: <b>${fmt(r, 2)}%</b>.`, `Por regra de três: ${fmt(v)} está para 100% assim como ${fmt(u)} está para x → x = ${fmt(u)} · 100 ÷ ${fmt(v)}.`];
    part = u; total = v; res = `${fmt(r, 2)}%`;
  }
  $('pres').textContent = res; $('psteps').innerHTML = li(s);
  const w = total ? Math.max(0, Math.min(1, part / total)) * 400 : 0;
  $('bar').innerHTML = `<rect x="10" y="18" width="400" height="34" rx="8" style="fill:var(--grid)"/><rect x="10" y="18" width="${w}" height="34" rx="8" style="fill:var(--first)"/><text x="${10 + Math.max(w, 60) / 2}" y="40" text-anchor="middle" font-size="14" font-weight="700" style="fill:var(--bg)">${fmt(total ? part / total * 100 : 0, 1)}%</text>`;
}

segmented('kind', v => { kind = v; rule(); });
segmented('pk', v => {
  pk = v;
  const defaults = { of: ['25', '80'], inc: ['10', '200'], dec: ['15', '200'], var: ['80', '100'], which: ['30', '120'] };
  $('p1').value = defaults[v][0]; $('p2').value = defaults[v][1]; percent();
});
['a', 'b', 'c', 'g1', 'g2'].forEach(id => $(id).addEventListener('input', rule));
['p1', 'p2'].forEach(id => $(id).addEventListener('input', percent));
rule(); percent();
