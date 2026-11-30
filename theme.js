// Light/dark theme shared by every page. Loaded in <head> so the saved theme applies before the page paints.
(function () {
  const root = document.documentElement;
  const saved = localStorage.getItem('math-theme');
  const initial = saved || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  root.dataset.theme = initial;

  function label(btn) {
    const light = root.dataset.theme === 'light';
    btn.textContent = light ? '☾ Modo escuro' : '☀ Modo claro';
    btn.setAttribute('aria-label', light ? 'Mudar para o modo escuro' : 'Mudar para o modo claro');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-toggle';
    label(btn);
    btn.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      localStorage.setItem('math-theme', root.dataset.theme);
      label(btn);
      document.dispatchEvent(new CustomEvent('themechange'));
    });
    const bar = document.querySelector('.topbar');
    if (bar) bar.append(btn); else { btn.classList.add('floating'); document.body.append(btn); }
  });
})();
