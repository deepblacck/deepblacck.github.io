'use strict';
/*
 * 云端账号模块（直连 Supabase）
 * - 注册 / 登录 / 登出由 Supabase Auth 在服务端校验，密码由服务端哈希，前端不存密码或哈希
 * - 昵称、生日等资料存数据库 profiles 表，按行级安全（RLS）只能读写本人记录
 * - anonKey 公开属于 Supabase 设计预期；真正的访问控制由数据库 RLS 与服务端完成
 * - 配置（url / anonKey）在 supabase-config.js；留空时页面提示“云端尚未配置”
 */
(function () {
  let sb = null;
  let currentUser = null;
  let initPromise = null;

  function cfg() { return window.SUPABASE_CONFIG || {}; }

  function configured() {
    const c = cfg();
    return !!(c && c.url && c.anonKey);
  }

  function client() {
    if (sb) return sb;
    const c = cfg();
    sb = window.supabase.createClient(c.url, c.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    return sb;
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function friendlyError(error) {
    if (!error) return '操作失败，请稍后重试。';
    const msg = String(error.message || '');
    const code = String(error.code || '');
    if (code === 'invalid_credentials' || /invalid login credentials/i.test(msg)) return '邮箱或密码不正确，请重试。';
    if (/already (registered|exists)|already been registered/i.test(msg)) return '这个邮箱已注册，请直接登录。';
    if (/email rate limit|too many/i.test(msg)) return '尝试次数过多，请稍后再试。';
    if (/weak password|password should be/i.test(msg)) return '密码强度不足，请换一个更复杂的密码。';
    if (/network|fetch|failed to fetch|timeout/i.test(msg)) return '网络连接失败，请检查网络后重试。';
    return msg || '操作失败，请稍后重试。';
  }

  async function fetchProfile(authUser) {
    if (!authUser) return null;
    let data = null;
    try {
      const res = await client().from('profiles')
        .select('email,name,birthday,role')
        .eq('id', authUser.id)
        .maybeSingle();
      data = res.data;
    } catch { data = null; }
    const role = (data && data.role) || 'user';
    return {
      id: authUser.id,
      email: authUser.email || (data && data.email) || '',
      name: (data && data.name) || '',
      birthday: (data && data.birthday) || '',
      role,
      internal: role === 'internal'
    };
  }

  /* 页面加载时调用一次：恢复已有会话并拉取资料 */
  async function init() {
    if (!configured()) { currentUser = null; return null; }
    if (initPromise) return initPromise;
    initPromise = (async () => {
      try {
        const { data } = await client().auth.getSession();
        const session = data && data.session;
        currentUser = session && session.user ? await fetchProfile(session.user) : null;
        client().auth.onAuthStateChange((_event, session) => {
          if (!session) currentUser = null;
        });
      } catch { currentUser = null; }
      return currentUser;
    })();
    return initPromise;
  }

  async function register(email, password) {
    if (!configured()) return { ok: false, message: '云端服务尚未配置，请联系站长。' };
    email = normalizeEmail(email);
    if (!isValidEmail(email)) return { ok: false, message: '请输入正确的邮箱地址。' };
    if (!password || password.length < 8) return { ok: false, message: '密码至少需要 8 位。' };

    let data, error;
    try {
      const res = await client().auth.signUp({ email, password });
      data = res.data; error = res.error;
    } catch (e) { error = e; }
    if (error) return { ok: false, message: friendlyError(error) };

    // 若项目开启了邮箱确认，注册后暂无会话，需用户去邮件点确认链接
    if (data && data.user && !data.session) {
      return { ok: true, needsConfirm: true, message: '注册成功，请查收邮件完成邮箱确认后再登录。' };
    }
    currentUser = data && data.user ? await fetchProfile(data.user) : null;
    return { ok: true, message: '注册成功。', account: currentUser };
  }

  async function login(email, password) {
    if (!configured()) return { ok: false, message: '云端服务尚未配置，请联系站长。' };
    email = normalizeEmail(email);
    let data, error;
    try {
      const res = await client().auth.signInWithPassword({ email, password });
      data = res.data; error = res.error;
    } catch (e) { error = e; }
    if (error) return { ok: false, message: friendlyError(error) };
    currentUser = data && data.user ? await fetchProfile(data.user) : null;
    return { ok: true, message: '登录成功。', account: currentUser };
  }

  async function logout() {
    try { if (sb) await sb.auth.signOut(); } catch { /* ignore */ }
    currentUser = null;
  }

  function current() { return currentUser; }

  async function saveProfile(_email, patch) {
    if (!currentUser) return null;
    const updates = {
      name: String(patch.name == null ? '' : patch.name).slice(0, 40),
      birthday: patch.birthday || ''
    };
    let error;
    try {
      const res = await client().from('profiles')
        .update(updates)
        .eq('id', currentUser.id)
        .select('name,birthday')
        .maybeSingle();
      error = res.error;
    } catch (e) { error = e; }
    if (error) return null;
    currentUser = { ...currentUser, ...updates };
    return currentUser;
  }

  function sessionId() {
    try {
      let sid = localStorage.getItem('fb_sid');
      if (!sid) {
        sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem('fb_sid', sid);
      }
      return sid;
    } catch { return ''; }
  }

  /* 埋点：login / download，失败静默，不影响主流程 */
  async function track(event, meta) {
    if (!configured()) return;
    try {
      await client().from('site_events').insert({
        event,
        platform: (meta && meta.platform) || '',
        user_id: currentUser ? currentUser.id : null,
        session_id: sessionId()
      });
    } catch { /* ignore */ }
  }

  /* 仅内部账号可调用；返回 { users, logins, downloads } 或 null */
  async function getStats() {
    if (!configured()) return null;
    try {
      const { data } = await client().rpc('site_stats');
      return data || null;
    } catch { return null; }
  }

  window.LocalAuth = {
    init,
    register,
    login,
    logout,
    current,
    saveProfile,
    configured,
    normalizeEmail,
    track,
    getStats
  };
})();
