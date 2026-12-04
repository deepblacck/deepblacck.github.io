'use strict';
/* 下载按钮埋点：上报云端 site_events（download），失败静默 */
document.addEventListener('click', event => {
  const btn = event.target.closest('.platform-download');
  if (!btn || !window.LocalAuth) return;
  const card = btn.closest('[data-platform-card]');
  const platform = (card && card.querySelector('.platform-name')?.textContent.trim()) || '';
  void LocalAuth.track('download', { platform });
});
