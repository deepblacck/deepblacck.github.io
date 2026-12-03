'use strict';
const accountMessage = (el, text) => setSiteMessage(el, text);
const form = document.querySelector('form[data-mode]');
const passwordSwitch = document.querySelector('#show-password');
if (passwordSwitch) {
  const password = document.querySelector('#password');
  const sync = () => { password.type = passwordSwitch.checked ? 'text' : 'password'; };
  passwordSwitch.addEventListener('change', sync);
  form.addEventListener('reset', () => setTimeout(sync, 0));
  sync();
}
form?.elements.namedItem('remember')?.addEventListener('change', event => {
  event.currentTarget.closest('.remember')?.classList.add('has-interacted');
});
if (form) form.addEventListener('submit', async event => {
  event.preventDefault();
  const button = form.querySelector('button[type=submit]');
  const status = form.querySelector('#form-status');
  if (button.disabled) return;
  button.disabled = true;
  const busy = detail => document.dispatchEvent(new CustomEvent('site:account-wait', { detail }));
  busy(true);
  accountMessage(status, '');
  try {
    const data = Object.fromEntries(new FormData(form));
    if (form.dataset.mode === 'login') data.remember = form.elements.remember.checked;
    const res = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const result = await res.json();
    if (!res.ok) { accountMessage(status, result.message); return; }
    if (result.recovery) {
      form.reset();
      form.hidden = true;
      const panel = document.querySelector('#recovery-panel');
      panel.hidden = false;
      accountMessage(document.querySelector('#recovery-message'), result.message);
      const code = document.querySelector('#recovery-code');
      code.textContent = result.recovery;
      code.tabIndex = -1;
      code.focus();
    } else if (result.next) location.assign(result.next);
  } catch { accountMessage(status, '无法连接本地服务，请确认启动窗口仍在运行。'); }
  finally { button.disabled = false; busy(false); }
});
