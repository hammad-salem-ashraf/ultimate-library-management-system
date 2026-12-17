(function () {
  const key = 'uel_bs_theme';
  const saved = localStorage.getItem(key);
  const initial = saved === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-bs-theme', initial);

  function updateIcon(theme) {
    document.querySelectorAll('#theme-toggle i').forEach((icon) => {
      icon.className = theme === 'dark' ? 'bi bi-sun' : 'bi bi-moon-stars';
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateIcon(document.documentElement.getAttribute('data-bs-theme'));
    document.querySelectorAll('#theme-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-bs-theme', next);
        localStorage.setItem(key, next);
        updateIcon(next);
      });
    });
  });
})();
