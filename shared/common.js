// Helpers shared by the tool pages.
const $ = id => document.getElementById(id);

// Number in Brazilian format, without trailing zeros.
function fmt(v, digits = 4) {
  if (!isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : 'indefinido';
  if (Math.abs(v) < 1e-12) v = 0;
  return v.toLocaleString('pt-BR', { maximumFractionDigits: digits }).replace('-', '−');
}
// Reads a number typed with comma or dot. Empty → NaN.
function readNum(el) {
  const t = String(el.value).trim().replace(/\s/g, '').replace(',', '.').replace('−', '-');
  return t === '' ? NaN : Number(t);
}
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
// Text with sign for use after another term: " + 3" / " − 3".
const signed = (v, d) => (v < 0 ? ' − ' : ' + ') + fmt(Math.abs(v), d);
const deg = r => r * 180 / Math.PI, rad = d => d * Math.PI / 180;

// Exact radical when v is k·√n with small integers, otherwise a decimal.
function exact(v) {
  if (Math.abs(v - Math.round(v)) < 1e-9) return fmt(Math.round(v));
  for (let den = 1; den <= 12; den++) {
    const n = v * den;
    if (Math.abs(n - Math.round(n)) < 1e-9) return fmt(Math.round(n)) + '/' + den;
  }
  const sq = v * v;
  for (let den = 1; den <= 12; den++) {
    const n = sq * den * den;
    if (Math.abs(n - Math.round(n)) < 1e-7 && Math.round(n) < 10000) {
      let r = Math.round(n), out = 1;
      for (let k = 2; k * k <= r; k++) while (r % (k * k) === 0) { r /= k * k; out *= k; }
      if (r === 1) continue;
      const s = (v < 0 ? '−' : '') + (out === 1 ? '' : out) + '√' + r;
      return den === 1 ? s : s + '/' + den;
    }
  }
  return fmt(v);
}

// SVG Cartesian plane. Colors use CSS variables so they follow the light/dark theme.
function makePlane(svg, { xmin, xmax, ymin, ymax, W = 600, H = 600, step = 1, labels = true }) {
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const sx = x => (x - xmin) / (xmax - xmin) * W, sy = y => H - (y - ymin) / (ymax - ymin) * H;
  const ix = px => xmin + px / W * (xmax - xmin), iy = py => ymin + (H - py) / H * (ymax - ymin);
  let g = '';
  const lab = Math.max(step, Math.ceil((xmax - xmin) / 12 / step) * step);
  for (let x = Math.ceil(xmin / step) * step; x <= xmax; x += step) {
    g += `<line x1="${sx(x)}" y1="0" x2="${sx(x)}" y2="${H}" style="stroke:var(--grid,#1d2738)" />`;
    if (labels && x && Math.abs(x / lab - Math.round(x / lab)) < 1e-9) g += `<text x="${sx(x)}" y="${Math.min(Math.max(sy(0) + 16, 14), H - 4)}" text-anchor="middle" font-size="12" style="fill:var(--muted)">${fmt(x)}</text>`;
  }
  for (let y = Math.ceil(ymin / step) * step; y <= ymax; y += step) {
    g += `<line x1="0" y1="${sy(y)}" x2="${W}" y2="${sy(y)}" style="stroke:var(--grid,#1d2738)" />`;
    if (labels && y && Math.abs(y / lab - Math.round(y / lab)) < 1e-9) g += `<text x="${Math.min(Math.max(sx(0) - 6, 24), W - 4)}" y="${sy(y) + 4}" text-anchor="end" font-size="12" style="fill:var(--muted)">${fmt(y)}</text>`;
  }
  g += `<line x1="0" y1="${sy(0)}" x2="${W}" y2="${sy(0)}" style="stroke:var(--muted)" stroke-width="1.4"/><line x1="${sx(0)}" y1="0" x2="${sx(0)}" y2="${H}" style="stroke:var(--muted)" stroke-width="1.4"/>`;
  return { sx, sy, ix, iy, W, H, grid: g };
}

// Pointer position in SVG coordinates.
function svgPoint(svg, e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}

// Segmented buttons: calls onChange(value) with the button's data-v.
function segmented(id, onChange) {
  const box = $(id);
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    onChange(b.dataset.v);
  });
}
const li = items => items.map(s => `<li>${s}</li>`).join('');
// Coefficient written before a variable: 1x → x, −1x → −x.
const coef = (c, v) => (c === 1 ? '' : c === -1 ? '−' : fmt(c)) + v;
// Same, as a following term with its sign: " + x", " − 2y".
const sterm = (c, v) => (c < 0 ? ' − ' : ' + ') + coef(Math.abs(c), v);
