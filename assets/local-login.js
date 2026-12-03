'use strict';
/* 静态本地登录页：注册 / 登录切换，数据存浏览器本地 */
(function () {
  const form = document.querySelector('#local-auth-form');
  if (!form) return;

  const title = document.querySelector('#auth-title');
  const subtitle = document.querySelector('#auth-subtitle');
  const submitBtn = document.querySelector('#local-submit');
  const status = document.querySelector('#form-status');
  const toggle = document.querySelector('#toggle-auth');
  const hint = document.querySelector('#signup-hint');
  const emailInput = form.elements.email;
  const passInput = form.elements.password;

  const copy = {
    login: {
      title: '欢迎回来',
      subtitle: '在这台设备上登录本地账号；账号与密码仅保存在本机浏览器。',
      button: '登录',
      hint: '还没有账号？',
      toggle: '注册新账号'
    },
    register: {
      title: '创建本地账号',
      subtitle: '设置邮箱和密码，仅保存在当前浏览器，不会发送验证邮件。',
      button: '注册',
      hint: '已有账号？',
      toggle: '返回登录'
    }
  };

  function applyMode(mode) {
    form.dataset.mode = mode;
    const c = copy[mode];
    title.textContent = c.title;
    subtitle.textContent = c.subtitle;
    submitBtn.textContent = c.button;
    hint.textContent = c.hint;
    toggle.textContent = c.toggle;
    passInput.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    status.textContent = '';
  }

  // 已登录直接进用户页
  if (window.LocalAuth && LocalAuth.current()) {
    location.assign('local-profile.html');
    return;
  }

  toggle.addEventListener('click', event => {
    event.preventDefault();
    applyMode(form.dataset.mode === 'login' ? 'register' : 'login');
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitBtn.disabled) return;
    const mode = form.dataset.mode;
    const email = emailInput.value;
    const password = passInput.value;
    status.textContent = '';
    submitBtn.disabled = true;
    try {
      const result = mode === 'register'
        ? await LocalAuth.register(email, password)
        : await LocalAuth.login(email, password);
      if (!result.ok) { status.textContent = result.message; return; }
      location.assign('local-profile.html');
    } catch {
      status.textContent = '本地登录不可用，请换用最新版浏览器或本机后端服务。';
    } finally {
      submitBtn.disabled = false;
    }
  });

  applyMode(form.dataset.mode || 'login');
})();
