'use strict';
/* 云端用户页：展示账号与云端资料，昵称/生日存 Supabase profiles 表，退出登录 */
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

  async function boot() {
    await LocalAuth.init();
    const account = LocalAuth.current();
    if (!account) {
      location.assign('login.html');
      return;
    }

    emailEl.textContent = account.email;

    if (account.internal) {
      if (roleEl) { roleEl.hidden = false; roleEl.textContent = '内部账号'; }
      nameInput.disabled = true;
      birthdayInput.disabled = true;
      saveBtn.disabled = true;
      saveBtn.style.display = 'none';
      if (status) status.textContent = '内部账号资料不可编辑。';
      return;
    }

    nameInput.value = account.name || '';
    birthdayInput.value = account.birthday || '';

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (saveBtn.disabled) return;
      saveBtn.disabled = true;
      status.textContent = '正在保存…';
      const updated = await LocalAuth.saveProfile(account.email, {
        name: nameInput.value.trim(),
        birthday: birthdayInput.value
      });
      saveBtn.disabled = false;
      status.textContent = updated ? '资料已保存到云端账号。' : '保存失败，请重新登录后重试。';
    });
  }

  logoutBtn?.addEventListener('click', async () => {
    await LocalAuth.logout();
    location.assign('login.html');
  });

  boot();
})();
