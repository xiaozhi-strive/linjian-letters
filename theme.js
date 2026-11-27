'use strict';

// Run before the stylesheet so a saved dark theme is applied before first paint.
(function () {
  const key = 'letters-from-lin-theme';
  const root = document.documentElement;
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = 'system';

  function normalize(value) {
    return value === 'dark' || value === 'light' ? value : 'system';
  }

  try { preference = normalize(localStorage.getItem(key)); } catch (_) {}

  function applyTheme() {
    const theme = preference === 'system' ? (systemTheme.matches ? 'dark' : 'light') : preference;
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#202720' : '#f8f5ed';
    const button = document.getElementById('theme-toggle');
    if (button) {
      const label = theme === 'dark' ? '切换浅色模式' : '切换深色模式';
      button.setAttribute('aria-label', label);
      button.title = label;
      button.querySelector('use').setAttribute('href', theme === 'dark' ? '#icon-sun' : '#icon-moon');
    }
  }

  applyTheme();

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme();
    document.getElementById('theme-toggle').addEventListener('click', function () {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
      let message = preference === 'dark' ? '已切换到深色模式。' : '已切换到浅色模式。';
      try { localStorage.setItem(key, preference); }
      catch (_) { message += '当前浏览器无法保存选择。'; }
      document.getElementById('theme-status').textContent = message;
    });
  });

  systemTheme.addEventListener('change', function () {
    if (preference === 'system') applyTheme();
  });
  window.addEventListener('storage', function (event) {
    if (event.key !== key && event.key !== null) return;
    preference = normalize(event.newValue);
    applyTheme();
  });
})();
