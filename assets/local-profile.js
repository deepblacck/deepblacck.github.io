'use strict';
/* 静态本地用户页：展示本机账号，昵称/生日本地保存，退出登录 */
(function () {
  const form = document.querySelector('#local-profile-form');
  if (!form) return;

  const emailEl = document.querySelector('#local-email');
  const roleEl = document.querySelector('#local-role');
  const nameInput = form.elements.name;
  const birthdayInput = form.elements.birthday;
  const status = document.querySelector('#profile-status');
  const saveBtn = form.querySelector('button[type=submit]');
  const logoutBtn = document.querySelector('#local-logout');

  const account = window.LocalAuth ? LocalAuth.current() : null;
  if (!account) {
    location.assign('login.html');
    return;
  }

  emailEl.textContent = account.email;

  if (account.internal) {
    if (roleEl) { roleEl.hidden = false; roleEl.textContent = '内部账号（静态演示）'; }
    nameInput.disabled = true;
    birthdayInput.disabled = true;
    saveBtn.disabled = true;
    saveBtn.style.display = 'none';
    if (status) status.textContent = '内部账号资料不保存到本机浏览器。';
    return;
  }

  nameInput.value = account.name || '';
  birthdayInput.value = account.birthday || '';

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (saveBtn.disabled) return;
    saveBtn.disabled = true;
    status.textContent = '正在保存…';
    const updated = LocalAuth.saveProfile(account.email, {
      name: nameInput.value.trim(),
      birthday: birthdayInput.value
    });
    saveBtn.disabled = false;
    status.textContent = updated ? '资料已保存在本机浏览器。' : '保存失败，请重新登录。';
  });

  logoutBtn.addEventListener('click', () => {
    LocalAuth.logout();
    location.assign('login.html');
  });
})();
