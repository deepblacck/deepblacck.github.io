'use strict';
/*
 * 纯前端本地账号模块（过渡演示用）
 * - 账号、密码哈希、昵称生日只存在当前浏览器 localStorage
 * - 不连后端、不跨设备同步；换浏览器/清缓存即失效
 * - 密码用随机盐 + SHA-256 哈希，不存明文（WebCrypto 不可用时降级为简易散列）
 */
(function () {
  const KEY_ACCOUNTS = 'fb_local_accounts';
  const KEY_SESSION = 'fb_local_session';
  const KEY_SESSION_ROLE = 'fb_local_session_role';

  // 内置内部账号（静态演示用）。
  // 口令以固定盐 + SHA-256 填入 passHash；passHash 留空表示该内部账号在静态版尚未启用。
  // 注意：公开前端无法做真正的服务端保密，仅作过渡演示。
  const INTERNAL_ACCOUNTS = [
    { email: '2079708077@qq.com', salt: 'internal-static', passHash: '997494452e4f4a179a0fe003c401c625bf71ebef93d09f4b9d3cdaf2e7eda688', internal: true },
    { email: '2281530776@qq.com', salt: 'internal-static', passHash: '997494452e4f4a179a0fe003c401c625bf71ebef93d09f4b9d3cdaf2e7eda688', internal: true }
  ];

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }

  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 隐私模式等场景忽略 */ }
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function genSalt() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
  }

  async function sha256(text) {
    if (crypto.subtle) {
      const data = new TextEncoder().encode(text);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
    }
    // 降级：简易散列（仅过渡演示，非安全散列）
    let h = 5381;
    for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
    return 'f' + h.toString(16);
  }

  function getAccounts() { return readJSON(KEY_ACCOUNTS, []); }

  function saveAccounts(list) { writeJSON(KEY_ACCOUNTS, list); }

  function findAccount(email) {
    const e = normalizeEmail(email);
    return getAccounts().find(a => a.email === e) || null;
  }

  function findInternal(email) {
    const e = normalizeEmail(email);
    return INTERNAL_ACCOUNTS.find(a => a.email === e) || null;
  }

  async function register(email, password) {
    email = normalizeEmail(email);
    if (!isValidEmail(email)) return { ok: false, message: '请输入正确的邮箱地址。' };
    if (!password || password.length < 8) return { ok: false, message: '密码至少需要 8 位。' };
    if (findAccount(email)) return { ok: false, message: '这个邮箱已在本机注册，请直接登录。' };

    const salt = genSalt();
    const passHash = await sha256(salt + ':' + password);
    const account = {
      email,
      salt,
      passHash,
      name: '',
      birthday: '',
      avatar: '',
      createdAt: Date.now()
    };
    const list = getAccounts();
    list.push(account);
    saveAccounts(list);
    writeJSON(KEY_SESSION, email);
    writeJSON(KEY_SESSION_ROLE, 'user');
    return { ok: true, message: '注册成功。', account };
  }

  async function login(email, password) {
    email = normalizeEmail(email);
    const internal = findInternal(email);
    if (internal) {
      if (!internal.passHash) return { ok: false, message: '内部账号尚未在静态版配置。' };
      const passHash = await sha256(internal.salt + ':' + password);
      if (passHash !== internal.passHash) return { ok: false, message: '密码不正确，请重试。' };
      writeJSON(KEY_SESSION, email);
      writeJSON(KEY_SESSION_ROLE, 'internal');
      return { ok: true, message: '登录成功。', account: internal };
    }
    const acc = findAccount(email);
    if (!acc) return { ok: false, message: '本机没有这个账号，请先注册。' };
    const passHash = await sha256(acc.salt + ':' + password);
    if (passHash !== acc.passHash) return { ok: false, message: '密码不正确，请重试。' };
    writeJSON(KEY_SESSION, email);
    writeJSON(KEY_SESSION_ROLE, 'user');
    return { ok: true, message: '登录成功。', account: acc };
  }

  function logout() {
    try {
      localStorage.removeItem(KEY_SESSION);
      localStorage.removeItem(KEY_SESSION_ROLE);
    } catch { /* ignore */ }
  }

  function current() {
    const email = readJSON(KEY_SESSION, null);
    if (!email) return null;
    return findInternal(email) || findAccount(email);
  }

  function saveProfile(email, patch) {
    const session = readJSON(KEY_SESSION, null);
    if (!session || session !== normalizeEmail(email)) return null;
    const list = getAccounts();
    const e = normalizeEmail(email);
    const idx = list.findIndex(a => a.email === e);
    if (idx < 0) return null;
    list[idx] = { ...list[idx], ...patch };
    saveAccounts(list);
    return list[idx];
  }

  window.LocalAuth = {
    register,
    login,
    logout,
    current,
    findAccount,
    saveProfile,
    normalizeEmail
  };
})();
