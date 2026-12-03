(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'site-theme';
  let originalMotion = true;
  try { originalMotion = localStorage.getItem('studio-original-motion') !== 'no'; } catch {}
  if (originalMotion) root.dataset.studioMotion = 'original';
  const filePreview = location.protocol === 'file:';
  const fileChoice = () => filePreview && new URLSearchParams(location.search).get('theme');
  let theme = 'dark';
  try { if (localStorage.getItem(key) === 'light') theme = 'light'; } catch {}
  if (['light', 'dark'].includes(fileChoice())) theme = fileChoice();
  const apply = () => {
    root.dataset.theme = theme;
    for (const button of document.querySelectorAll('[data-theme-switch]')) {
      button.setAttribute('aria-pressed', String(theme === 'light'));
    }
  };
  apply();
  window.addEventListener('pageshow', () => {
    try {
      const saved = fileChoice() || localStorage.getItem(key);
      if (saved === 'light' || saved === 'dark') theme = saved;
    } catch {}
    apply();
  });
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.querySelectorAll('[data-theme-switch]').forEach(button => {
      button.addEventListener('click', async () => {
        if (root.hasAttribute('data-theme-wipe')) return;
        const next = theme === 'light' ? 'dark' : 'light';
        const commit = () => {
          theme = next;
          try { localStorage.setItem(key, theme); } catch {}
          if (filePreview) {
            const url = new URL(location.href);
            url.searchParams.set('theme', theme);
            try { history.replaceState(null, '', url); } catch {}
          }
          apply();
        };
        const fade = () => {
          root.classList.remove('theme-icon-play');
          root.classList.add('theme-changing');
          void root.offsetWidth;
          commit();
        };
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
          fade();
          return;
        }
        if (!document.startViewTransition || !window.CSS?.registerProperty || !CSS.supports('selector(::view-transition-old(root))') || document.visibilityState !== 'visible') {
          fade();
          return;
        }
        // Snapshot the old page; the new page is revealed through a feathered diagonal mask.
        root.classList.remove('theme-changing', 'theme-icon-play');
        root.dataset.themeWipe = next;
        try {
          const guard = () => {
            // Pre-arm a fade only when native capture proves unavailable before the callback.
            if (document.visibilityState === 'visible') commit();
            else fade();
          };
          const transition = document.startViewTransition(guard);
          let nativeReady = true;
          await transition.ready.catch(() => { nativeReady = false; });
          await transition.finished;
          if (!nativeReady && theme !== next) fade();
        } catch {
          if (theme !== next) commit();
        } finally {
          delete root.dataset.themeWipe;
          root.classList.add('theme-icon-play');
        }
      });
    });
  });
  if (filePreview) document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    const href = link?.getAttribute('href');
    if (!href || href.startsWith('#')) return;
    const url = new URL(link.href);
    if (url.protocol !== 'file:') return;
    url.searchParams.set('theme', theme);
    link.href = url.href;
  }, true);
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    theme = event.newValue === 'light' ? 'light' : 'dark';
    apply();
  });
})();
