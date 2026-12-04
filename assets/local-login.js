'use strict';
/* 静态本地登录页：普通登录 / 注册 / 内部账号入口，数据存浏览器本地 */
(function () {
  const form = document.querySelector('#local-auth-form');
  if (!form) return;

  const title = document.querySelector('#auth-title');
  const subtitle = document.querySelector('#auth-subtitle');
  const submitBtn = document.querySelector('#local-submit');
  const status = document.querySelector('#form-status');
  const toggle = document.querySelector('#toggle-auth');
  const hint = document.querySelector('#signup-hint');
  const internalLink = document.querySelector('#internal-link');
  const forgotLink = document.querySelector('#forgot-link');
  const emailInput = form.elements.email;
  const passInput = form.elements.password;
  const showPw = document.querySelector('#show-password');
  const rememberBox = form.elements.remember;

  const copy = {
    login: {
      title: '欢迎回来',
      subtitle: '登录后管理你的个人资料',
      button: '登录',
      hint: '还没有账号？',
      toggle: '立即注册'
    },
    register: {
      title: '创建账号',
      subtitle: '使用邮箱注册本机账号，不会发送验证邮件。',
      button: '注册',
      hint: '已有账号？',
      toggle: '返回登录'
    },
    internal: {
      title: '内部账号登录',
      subtitle: '仅限两位站点运营人员。',
      button: '登录',
      hint: '普通用户登录？',
      toggle: '返回普通登录'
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
    passInput.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
    status.textContent = '';
  }

  // 已登录直接进用户页
  if (window.LocalAuth && LocalAuth.current()) {
    location.assign('local-profile.html');
    return;
  }

  // 显示 / 隐藏密码
  if (showPw) {
    showPw.addEventListener('change', () => {
      passInput.type = showPw.checked ? 'text' : 'password';
    });
  }

  // 记住我复选框交互态
  if (rememberBox) {
    rememberBox.addEventListener('change', event => {
      event.currentTarget.closest('.remember')?.classList.add('has-interacted');
    });
  }

  toggle.addEventListener('click', event => {
    event.preventDefault();
    applyMode(form.dataset.mode === 'register' ? 'login' : 'register');
  });

  internalLink?.addEventListener('click', event => {
    event.preventDefault();
    applyMode('internal');
  });

  forgotLink?.addEventListener('click', event => {
    event.preventDefault();
    status.textContent = '本地静态版本不支持找回密码；请在本机后端服务中凭恢复码重设。';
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
