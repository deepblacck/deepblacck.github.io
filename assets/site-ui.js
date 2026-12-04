'use strict';
{
  const key = 'studio-original-motion';
  const root = document.documentElement;
  const toggle = document.querySelector('[data-motion-toggle]');
  let enabled = true;
  try { enabled = localStorage.getItem(key) !== 'no'; } catch {}
  const apply = () => {
    root.dataset.studioMotion = enabled ? 'original' : 'reduced';
    if (toggle) { toggle.hidden = false; toggle.setAttribute('aria-pressed', String(enabled)); }
  };
  toggle?.addEventListener('click', () => {
    enabled = !enabled;
    try { localStorage.setItem(key, enabled ? 'yes' : 'no'); } catch {}
    apply();
  });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) { enabled = event.newValue !== 'no'; apply(); } });
  apply();
}

const loader = document.querySelector('.site-loader');
if (loader) {
  const active = new Set();
  let showTimer, navigationTimeout;
  function setBusy(source, on) {
    if (on) active.add(source); else active.delete(source);
    if (!active.size) {
      clearTimeout(showTimer);
      showTimer = undefined;
      loader.hidden = true;
    } else if (loader.hidden && showTimer === undefined) {
      showTimer = setTimeout(() => {
        showTimer = undefined;
        if (active.size) loader.hidden = false;
      }, 150);
    }
  }
  if (document.readyState !== 'complete') {
    setBusy('page', true);
    window.addEventListener('load', () => setBusy('page', false), { once: true });
  }
  window.addEventListener('pageshow', () => { clearTimeout(navigationTimeout); setBusy('navigation', false); setBusy('page', false); });
  window.addEventListener('pagehide', () => { clearTimeout(navigationTimeout); for (const key of active) setBusy(key, false); });
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
    const next = new URL(link.href);
    if (next.origin !== location.origin || (next.pathname === location.pathname && next.search === location.search)) return;
    setBusy('navigation', true);
    clearTimeout(navigationTimeout);
    navigationTimeout = setTimeout(() => setBusy('navigation', false), 8000);
  });
  document.addEventListener('site:account-wait', event => setBusy('account', event.detail));
}

const backdrop = document.querySelector('[data-pointer-bg]');
if (backdrop) {
  const light = backdrop.querySelector('.pointer-light');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let frame = 0, targetX, targetY, x, y, last = 0;
  function reset() {
    cancelAnimationFrame(frame); frame = 0; last = 0; x = y = undefined;
    backdrop.classList.remove('is-following');
  }
  function paint(now) {
    const dt = last ? Math.min(42, now - last) : 16;
    last = now;
    const ease = 1 - Math.exp(-dt / 95);
    x += (targetX - x) * ease; y += (targetY - y) * ease;
    const idle = Math.abs(x - targetX) + Math.abs(y - targetY) < .35;
    if (idle) { x = targetX; y = targetY; }
    light.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) translate(-50%,-50%)';
    backdrop.classList.add('is-following');
    if (idle) { frame = 0; last = 0; }
    else frame = requestAnimationFrame(paint);
  }
  window.addEventListener('pointermove', e => {
    if (!motion.matches || (e.pointerType !== 'mouse' && e.pointerType !== 'pen') || document.querySelector('.studio-dialog[open]')) return;
    targetX = e.clientX; targetY = e.clientY;
    if (x === undefined) { x = targetX; y = targetY; }
    if (!frame) frame = requestAnimationFrame(paint);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', reset);
  window.addEventListener('blur', reset);
  motion.addEventListener('change', reset);
  document.addEventListener('studio:dialog-open', reset);
}

const platformBar = document.querySelector('.home-platforms .social-bar');
if (platformBar) {
  // Use the actual pointer so WebViews without hover media support still animate.
  for (const target of [platformBar, ...platformBar.querySelectorAll('.social-link')]) {
    target.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') target.classList.add('is-pointer-over');
    });
    const reset = () => target.classList.remove('is-pointer-over');
    target.addEventListener('pointerleave', reset);
    target.addEventListener('pointercancel', reset);
    window.addEventListener('blur', reset);
  }
  const trigger = platformBar.querySelector('.social-trigger');
  function reveal(open) {
    platformBar.classList.toggle('is-revealed', open);
    trigger.setAttribute('aria-expanded', String(open));
  }
  trigger.addEventListener('click', event => {
    reveal(true);
    if (!event.detail) platformBar.querySelector('.social-link').focus({ preventScroll: true });
  });
  document.addEventListener('pointerdown', event => { if (!platformBar.contains(event.target)) reveal(false); });
  platformBar.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    reveal(false);
    trigger.focus({ preventScroll: true });
  });
  platformBar.addEventListener('focusout', event => { if (!platformBar.contains(event.relatedTarget)) reveal(false); });
}

// Site copy stays in the default language in the HTML. Capture it once so switching is reversible.
const localeRows = [
  ["功能进度｜App","Feature progress | App","功能進度｜App"],
  ["以下是功能方向，不代表已经集成或发布。","These are planned features, not shipping or integrated features.","以下為功能方向，不代表已整合或發布。"],
  ["已有参考","References collected","已有參考"],
  ["待验证","Pending evaluation","待驗證"],
  ["录屏与视频剪辑","Recording and video editing","錄影與影片剪輯"],
  ["桌面录屏、多轨剪辑、转场、导出。","Desktop screen recording, multitrack editing, transitions, and export.","桌面錄影、多軌剪輯、轉場與匯出。"],
  ["修图、画布与调色","Photo editing, canvas, and color","修圖、畫布與調色"],
  ["图层、标注、滤镜与 LUT。","Layers, annotations, filters, and LUTs.","圖層、標註、濾鏡與 LUT。"],
  ["视频增强与背景抠像","Video enhancement and background segmentation","影片強化與背景去背"],
  ["视频补帧、浏览器裁剪转码、人物抠像与换背景。","Frame interpolation, browser-based trimming and transcoding, subject cutouts, and background replacement.","影片補幀、瀏覽器裁剪轉碼、人物去背與換背景。"],
  ["音频编辑与空间效果","Audio editing and spatial effects","音訊編輯與空間效果"],
  ["多轨混音、波形播放、节奏变速变调、环绕效果。","Multitrack mixing, waveform playback, tempo and pitch adjustment, and spatial effects.","多軌混音、波形播放、節奏變速變調與環繞效果。"],
  ["字幕与音轨分离","Subtitles and stem separation","字幕與音軌分離"],
  ["语音转写、字幕导出、人声与伴奏分离。","Speech transcription, subtitle export, and vocal and accompaniment separation.","語音轉寫、字幕匯出與人聲伴奏分離。"],
  ["语音合成配音","Text-to-speech voiceovers","語音合成配音"],
  ["已列入计划，仍需准备模型并验证授权和效果。","Planned; models still need to be sourced, checked for licensing, and tested.","已列入規劃，仍需準備模型並驗證授權與效果。"],
  ["原版动效","Original motion","原版動畫"],
  ['当前版本','Current release','目前版本'],
  ['历史版本','Past releases','歷史版本'],
  ['返回历史版本','Back to past releases','返回歷史版本'],
  ['所有版本','All releases','所有版本'],
  ['打开文件夹','Open folder','開啟資料夾'],
  ["打开公告文件夹","Open the release folder","開啟公告資料夾"],
  ["点击打开","Click to open","點擊開啟"],
  ["搜索版本…","Search versions…","搜尋版本…"],
  ["文件","FILES","檔案"],
  ["先打开文件夹","Open the folder first","先開啟資料夾"],
  ["没有匹配的版本","No matching releases","沒有相符的版本"],
  ["版本公告","Release notes","版本公告"],
  ["关闭","Close","關閉"],
  ["打开更新文件","Open a release note","開啟更新檔案"],
  ["已完成｜网站","Completed | Website","已完成｜網站"],
  ["首页导航、三语和昼夜主题","Homepage navigation, three languages, and light/dark themes","首頁導覽、三語與日夜主題"],
  ["版本公告、使用场景与预览卡","Release notes, use cases, and preview cards","版本公告、使用情境與預覽卡"],
  ["三平台下载入口与翻面交互","Download entry points and flip cards for three platforms","三平台下載入口與翻面互動"],
  ["本地版：登录、资料编辑与反馈草稿","Local edition: sign-in, profile editing, and feedback drafts","本機版：登入、資料編輯與回饋草稿"],
  ["计划中｜App","Planned | App","規劃中｜App"],
  ["开发路线图","Development roadmap","開發路線圖"],
  ["计划中","Planned","規劃中"],
  ["视频：裁剪、拼接与导出","Video: trim, join and export","影片：裁剪、拼接與匯出"],
  ["图像：滤镜、调色与修图","Image: filters, color and retouching","影像：濾鏡、調色與修圖"],
  ["测试：分平台验证和发布","Testing: platform checks and releases","測試：分平台驗證與發布"],
  ["开发者 GitHub","Developer on GitHub","開發者 GitHub"],
  ["使用场景","Use cases","使用情境"],
  ["日常视频创作","Everyday video projects","日常影片創作"],
  ["适合整理旅行片段、制作 Vlog 和剪辑短视频。","Organize travel footage, make vlogs, and edit short videos.","適合整理旅行片段、製作 Vlog 和剪輯短影片。"],
  ["照片调色与修图","Photo color and retouching","照片調色與修圖"],
  ["适合调整人像色调、统一相册风格与整理分享照片。","Adjust portrait colors, give albums a consistent look, and prepare photos to share.","適合調整人像色調、統一相簿風格與整理分享照片。"],
  ["登录后管理你的个人资料","Manage your profile after signing in","登入後管理你的個人資料"],
  ["显示密码","Show password","顯示密碼"],
  ["暂无内容","No content yet","暫無內容"],
  ["软件预览一","Software preview 1","軟體預覽一"],
  ["软件预览二","Software preview 2","軟體預覽二"],
  ["翻开查看下载","Flip for download","翻開查看下載"],
  ["选择版本查看详情","Choose a version to read its notes","選擇版本查看詳細資訊"],
  ["影像创作工具","Photo and video tools","影像創作工具"],
  ["把灵感变成作品","Turn ideas into something you can share","把靈感變成作品"],
  ["视频剪辑、滤镜调色和修图，集中在一个 App。","Edit videos, apply filters, and retouch photos in one app.","影片剪輯、濾鏡調色和修圖，集中在一個 App。"],
  ["开发计划","Roadmap","開發計畫"],
  ["产品公告","Product updates","產品公告"],
  ["规划基础裁剪、片段拼接和导出。","Planned: trimming, joining clips, and export.","規劃基本裁剪、片段拼接和匯出。"],
  ["先把常用的剪辑操作做顺手，再逐步扩展。","We’re starting with everyday editing tools before adding more.","先把常用的剪輯操作做順手，再逐步擴充。"],
  ["滤镜与修图","Filters and retouching","濾鏡與修圖"],
  ["规划风格滤镜、色彩调整和照片修饰。","Planned: creative filters, color adjustment, and photo retouching.","規劃風格濾鏡、色彩調整和照片修飾。"],
  ["照片与视频的色彩工具都在规划中。","Color tools for both photos and videos are planned.","照片與影片的色彩工具都在規劃中。"],
  ["平台发布计划","Release platforms","平台發布計畫"],
  ["面向 iOS、Windows 和 Android。","Planned for iOS, Windows, and Android.","面向 iOS、Windows 和 Android。"],
  ["各平台安装包发布后，可在下载页获取。","Installers will be available on the download page after release.","各平台安裝套件發布後，可在下載頁取得。"],
  ["应用正在开发，安装包尚未发布。","The app is in development and not yet available to download.","應用正在開發，安裝套件尚未發布。"],
  ["点击平台卡片，翻面查看下载","Flip a platform card to find its download button.","點擊平台卡片，翻面查看下載"],
  ["下载平台","Download platforms","下載平台"],
  ["翻开卡片","Flip card","翻開卡片"],
  ["下载","Download","下載"],
  ["翻回","Flip back","翻回"],
  ["iOS 版尚未发布。","The iOS version is not available yet.","iOS 版尚未發布。"],
  ["Windows 版尚未发布。","The Windows version is not available yet.","Windows 版尚未發布。"],
  ["Android 版尚未发布。","The Android version is not available yet.","Android 版尚未發布。"],
  ["下载 App","Download the app","下載 App"],
  ["开发中","In development","開發中"],
  ["一个正在开发的视频剪辑与图片编辑 App。","A video and photo editing app in development.","一款正在開發的影片剪輯與圖片編輯 App。"],
  ["计划功能","Planned features","規劃功能"],
  ["视频剪辑","Video editing","影片剪輯"],
  ["滤镜调色","Filters and color","濾鏡與調色"],
  ["图片修图","Photo retouching","圖片修圖"],
  ["安装包尚未发布","Not available to download yet","安裝套件尚未發布"],
  ["尚未发布","Not released yet","尚未發布"],
  ["正式发布后，下载链接会显示在这里。","The download link will appear here when the app is released.","正式發布後，下載連結會顯示在這裡。"],
  ['开始', 'Get started', '開始'], ['待开发', 'Under development', '待開發'],
  ['本地预览账号（未连接后端）', 'Preview account (no backend)', '本機預覽帳號（未連線後端）'],
  ['GitHub Pages 静态预览，不保存登录会话；真实账号中心需部署到后端服务器。', 'This static preview does not save sessions. A real account center requires a backend.', 'GitHub Pages 靜態預覽不儲存登入工作階段；實際帳號中心需部署至後端伺服器。'],
  ['GitHub Pages 静态预览，不能保存账号或校验密码；真实登录需部署到后端服务器。', 'This static preview cannot save accounts or verify passwords. To enable login, deploy a backend.', 'GitHub Pages 靜態預覽無法儲存帳號或驗證密碼；實際登入需部署至後端伺服器。'],
  ['浅色主题', 'Light theme', '淺色主題'],
  ['欢迎 · 本地网站原型', 'Welcome · Local Website', '歡迎 · 本機網站原型'],
  ['首页', 'Home', '首頁'], ['公告', 'Notices', '公告'], ['方案', 'Setup', '方案'], ['登录', 'Log in', '登入'],
  ['网站语言', 'Site language', '網站語言'], ['第三方平台', 'Platforms', '第三方平台'],
  ['第三方平台链接', 'External platform links', '第三方平台連結'],
  ['抖音', 'Douyin', '抖音'], ['快手', 'Kuaishou', '快手'], ['小红书', 'Xiaohongshu', '小紅書'], ['B站', 'Bilibili', 'B 站'],
  ['本地电脑部署 · 网页原型', 'Local deployment · Web prototype', '本機部署 · 網頁原型'],
  ['欢迎使用你的', 'Welcome to your', '歡迎使用你的'], ['本地网站', 'local website', '本機網站'],
  ['从这里进入你的本地网站。现在可以注册和登录，其他功能后续按需加入。', 'Get started with your local website. Create an account or log in. More features can be added later.', '從這裡進入你的本機網站。現在可以註冊和登入，其他功能日後可按需加入。'],
  ['进入系统', 'Get started', '進入系統'], ['网站公告', 'Site notices', '網站公告'],
  ['功能方向待定', 'Features to come', '功能方向待定'],
  ['先保留通用主界面，后续再扩展网站功能。', 'This is the starting page. More features can be added later.', '先保留通用首頁，日後再擴充網站功能。'],
  ['目前已上线账号功能。工具、内容或工作台等业务模块还未确定。', 'Accounts are available. Tools, content and workspace features are still undecided.', '目前已開放帳號功能。工具、內容或工作台等功能尚未確定。'],
  ['账号入口', 'Your account', '帳號入口'],
  ['可用邮箱注册或登录。忘记密码时，可凭恢复码重设。', 'Sign up or log in with email. Use your recovery code to reset your password.', '可用電子郵件註冊或登入。忘記密碼時，可憑復原碼重設。'],
  ['本地服务器承载', 'Local hosting', '本機伺服器'],
  ['网站在本机运行，暂未开放局域网和外网访问。', 'The site runs on this computer and is not accessible on your network or the internet.', '網站在本機執行，暫未開放區域網路及網際網路存取。'],
  ['启动窗口需保持开启；关闭后会停止服务，已注册的账号会留在本机。', 'Keep the launch window open to run the site. Closing it stops the server, but your account stays saved.', '請保持啟動視窗開啟；關閉後會停止服務，已註冊的帳號仍會留在本機。'],
  ['账号功能已可用，其他业务模块待定。', 'Accounts are available. Other features are still undecided.', '帳號功能已開放，其他功能待定。'],
  ['正在加载', 'Loading', '載入中'], ['返回首页', 'Back to home', '返回首頁'],
  ['欢迎回来', 'Welcome back', '歡迎回來'], ['登录后进入你的本地网站系统', 'Log in to your local website.', '登入後即可進入你的本機網站'],
  ['邮箱', 'Email', '電子郵件'], ['请输入邮箱', 'Enter your email address', '請輸入電子郵件'], ['密码', 'Password', '密碼'],
  ['请输入密码', 'Enter your password', '請輸入密碼'], ['记住我', 'Remember me', '記住我'], ['忘记密码？', 'Forgot password?', '忘記密碼？'],
  ['还没有账号？', 'No account yet?', '還沒有帳號？'], ['立即注册', 'Sign up', '立即註冊'],
  ['注册', 'Sign up', '註冊'], ['创建账号', 'Create an account', '建立帳號'],
  ['使用邮箱注册本机账号，不会发送验证邮件。', 'Sign up for a local account with your email. No verification email is sent.', '使用電子郵件註冊本機帳號，不會寄送驗證信。'],
  ['至少 8 个字符', 'At least 8 characters', '至少 8 個字元'], ['已有账号？', 'Already have an account?', '已有帳號？'],
  ['请保存这组恢复码，它只显示这一次。', 'Save this recovery code. It is shown only once.', '請保存這組復原碼，它只會顯示一次。'],
  ['已保存，前往登录 →', 'Saved it. Go to login →', '已保存，前往登入 →'], ['返回登录', 'Back to login', '返回登入'],
  ['重设密码', 'Reset password', '重設密碼'], ['新密码', 'New password', '新密碼'], ['恢复码', 'Recovery code', '復原碼'],
  ['输入注册邮箱和之前保存的恢复码。本站暂不发送重设邮件。', 'Enter your account email and saved recovery code. This site does not send password reset emails.', '輸入註冊時的電子郵件及先前保存的復原碼。本站暫不寄送密碼重設信。'],
  ['账号中心', 'Account', '帳號中心'], ['你已登录本地网站。', 'You are logged in to the local website.', '你已登入本機網站。'],
  ['当前账号：', 'Signed in as: ', '目前帳號：'], ['其他网站功能待定。', 'Other site features are still undecided.', '其他網站功能待定。'], ['退出登录', 'Log out', '登出'],
  ['请求来源不正确。', 'Invalid request origin.', '請求來源不正確。'], ['尝试次数过多，请稍后再试。', 'Too many attempts. Please try again later.', '嘗試次數過多，請稍後再試。'],
  ['提交格式无效。', 'Invalid submission format.', '提交格式無效。'], ['请输入有效的邮箱地址。', 'Enter a valid email address.', '請輸入有效的電子郵件地址。'],
  ['请输入密码。', 'Enter your password.', '請輸入密碼。'], ['密码须为 8 至 128 个字符。', 'Use a password between 8 and 128 characters.', '密碼須為 8 至 128 個字元。'],
  ['邮箱或密码不正确。', 'Incorrect email or password.', '電子郵件或密碼不正確。'], ['邮箱或恢复码不正确。', 'Incorrect email or recovery code.', '電子郵件或復原碼不正確。'],
  ['该邮箱已注册，请直接登录。', 'This email is already registered. Please log in.', '此電子郵件已註冊，請直接登入。'],
  ['注册成功。', 'Account created.', '註冊成功。'],
  ['密码已重设，旧恢复码和该账号的旧登录会话已失效。', 'Password reset. The old recovery code and previous sessions are no longer valid.', '密碼已重設，舊復原碼及先前的登入工作階段均已失效。'],
  ['服务暂时无法处理，请稍后再试。', 'The server could not process the request. Please try again later.', '服務暫時無法處理，請稍後再試。'],
  ['无法连接本地服务，请确认启动窗口仍在运行。', 'Could not reach the local server. Check that the launch window is still running.', '無法連線至本機服務，請確認啟動視窗仍在執行。'],
  ['GitHub Pages 静态页面预览；账号注册、登录和数据库接口需要后端服务。', 'GitHub Pages static preview; signup, login and database features need a backend service.', 'GitHub Pages 靜態預覽；註冊、登入與資料庫功能需要後端服務。'],
  ['当前 Pages 版本只展示界面，不能保存账号或校验密码。', 'This Pages version only shows the UI; it cannot save accounts or verify passwords.', '目前 Pages 版本只展示介面，無法儲存帳號或驗證密碼。'],
  ['GitHub Pages 不运行后端和数据库；登录功能需部署到支持 Node/数据库的服务器。', 'GitHub Pages does not run a backend or database; login needs a server with Node/database support.', 'GitHub Pages 不執行後端與資料庫；登入功能需部署到支援 Node/資料庫的伺服器。'],
  ['这是 GitHub Pages 静态预览页。真实登录状态、账号数据和验证码需要后端服务与数据库支持。', 'This is a GitHub Pages static preview. Real login state, account data and verification codes need a backend service and database.', '這是 GitHub Pages 靜態預覽頁。真實登入狀態、帳號資料與驗證碼需要後端服務與資料庫支援。']
];
const localeCopy = new Map(localeRows.map(([zh, en, tw]) => [zh, { en, 'zh-TW': tw }]));
const languageGroups = [...document.querySelectorAll('.uv-radio-group, [data-site-language]')];
const languages = ['zh-CN', 'en', 'zh-TW'];
const filePreview = location.protocol === 'file:';
let currentLanguage = 'zh-CN';
function readLanguage() {
  const query = filePreview && new URLSearchParams(location.search).get('lang');
  if (languages.includes(query)) return query;
  try {
    const saved = localStorage.getItem('site-language');
    if (languages.includes(saved)) return saved;
  } catch {}
  return currentLanguage;
}
function siteText(source) { return localeCopy.get(source)?.[currentLanguage] ?? source; }
for (const button of document.querySelectorAll('.studio-preview__hit')) {
  button.addEventListener('click', event => {
    if (event.pointerType === 'mouse' && event.detail > 0 && matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
  });
}

const localize = [];
const textNodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (textNodes.nextNode()) {
  const node = textNodes.currentNode;
  if (node.parentElement.closest('.uv-radio-group, [data-site-language], script, style')) continue;
  const original = node.nodeValue;
  const key = original.trim();
  if (localeCopy.has(key)) localize.push(() => { node.nodeValue = original.replace(key, () => siteText(key)); });
}
for (const el of document.querySelectorAll('[aria-label], [placeholder], img[alt]')) {
  for (const attr of ['aria-label', 'placeholder', 'alt']) {
    const original = el.getAttribute(attr);
    if (localeCopy.has(original)) localize.push(() => el.setAttribute(attr, siteText(original)));
  }
}
function setSiteMessage(element, source) {
  element.dataset.siteMessage = source;
  element.textContent = siteText(source);
}
const titleParts = document.title.split(' · MotionBloom Studio');
function applySiteLanguage() {
  document.documentElement.lang = currentLanguage;
  document.title = [siteText(titleParts[0]), ...titleParts.slice(1)].join(' · MotionBloom Studio');
  for (const update of localize) update();
  for (const el of document.querySelectorAll('[data-site-message]')) el.textContent = siteText(el.dataset.siteMessage);
  for (const group of languageGroups) {
    if (group.tagName === 'SELECT') group.value = currentLanguage;
    else {
      const radio = [...group.querySelectorAll('input')].find(input => input.value === currentLanguage);
      if (radio) radio.checked = true;
    }
  }
}
function syncLanguage() { currentLanguage = readLanguage(); applySiteLanguage(); }
for (const group of languageGroups) group.addEventListener('change', event => {
  const selected = event.target.value;
  if (!languages.includes(selected)) return;
  currentLanguage = selected;
  try { localStorage.setItem('site-language', selected); } catch {}
  if (filePreview) {
    const url = new URL(location.href);
    url.searchParams.set('lang', selected);
    try { history.replaceState(null, '', url); } catch {}
  }
  applySiteLanguage();
});
if (filePreview) document.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  const href = link?.getAttribute('href');
  if (!href || href.startsWith('#')) return;
  const url = new URL(link.href);
  if (url.protocol !== 'file:') return;
  url.searchParams.set('lang', currentLanguage);
  link.href = url.href;
}, true);
window.addEventListener('pageshow', syncLanguage);
window.addEventListener('storage', event => { if (event.key === 'site-language' || event.key === null) syncLanguage(); });
syncLanguage();


const platformGrid = document.querySelector('.platform-grid');
if (platformGrid) {
  const status = document.querySelector('[data-platform-status]');
  const states = new WeakMap();
  function update(card) {
    const s = states.get(card);
    const open = s.pinned || (s.hovered && !s.dismissed);
    const hit = card.querySelector('[data-platform-open]');
    const face = card.querySelector('.download-card-release');
    card.classList.toggle('is-flipped', open);
    hit.setAttribute('aria-expanded', String(open));
    if (!open && face.contains(document.activeElement)) hit.focus({ preventScroll: true });
    face.inert = !open;
  }
  function close(card) {
    const s = states.get(card);
    s.pinned = false;
    s.dismissed = s.hovered;
    update(card);
  }
  for (const card of platformGrid.querySelectorAll('[data-platform-card]')) {
    const s = { hovered: false, pinned: false, dismissed: false };
    states.set(card, s);
    const stage = card.querySelector('.download-stage');
    stage.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      s.hovered = true;
      update(card);
    });
    stage.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse') return;
      s.hovered = s.dismissed = false;
      update(card);
    });
  }
  platformGrid.addEventListener('click', event => {
    const stage = event.target.closest('.download-stage');
    const card = stage?.closest('[data-platform-card]');
    if (!card) return;
    const download = event.target.closest('[data-platform-download]');
    if (download) {
      setSiteMessage(status, download.dataset.platformDownload);
      return;
    }
    if (card.classList.contains('is-flipped')) { close(card); return; }
    const s = states.get(card);
    s.pinned = true;
    update(card);
    if (!event.detail) card.querySelector('[data-platform-download]').focus({ preventScroll: true });
  });
  platformGrid.addEventListener('keydown', event => {
    const card = event.target.closest('[data-platform-card].is-flipped');
    if (card && event.key === 'Escape') { event.preventDefault(); close(card); }
  });
  document.addEventListener('pointerdown', event => {
    for (const card of platformGrid.querySelectorAll('.platform-card.is-flipped')) {
      if (states.get(card).pinned && !card.contains(event.target)) close(card);
    }
  });
}

/* Release log: prepend a new YYYY.M.D.N entry for every recorded site update.
   When publishing, copy this shared script and stylesheet to github-pages/assets. */
const studioReleases = [
  {version:'2026.12.4.4',title:['内部 Windows 开发版下载','Internal Windows development download','內部 Windows 開發版下載'],points:[
    ['本地内部账号新增 Windows x64 开发版下载页；公共下载页不变。','Local internal accounts have a Windows x64 development download page; public downloads are unchanged.','本機內部帳號新增 Windows x64 開發版下載頁；公開下載頁不變。'] ]},
  {version:'2026.12.4.3',title:['新名称与 M 图标','New name and M icon','新名稱與 M 圖示'],points:[
    ['桌面预览版与官网展示统一使用 MotionBloom Studio 和新的彩色 M 图标。','The desktop preview and website now use MotionBloom Studio and the new colorful M icon.','桌面預覽版與官網展示統一採用 MotionBloom Studio 和新的彩色 M 圖示。'] ]},
  {version:'2026.12.4.2',title:['公告搜索位置调整','Release search positioning','公告搜尋位置調整'],points:[
    ['搜索框移到文件夹正上方并缩小，不再遮挡文件卡片。','Moved the compact search field above the folder so it no longer overlaps the release cards.','搜尋框移至資料夾正上方並縮小，不再遮擋版本卡片。'] ]},
  {version:'2026.12.4.1',title:['手机语言布局与交互优化','Mobile layout and interaction update','手機語言版面與互動優化'],points:[
    ['调整手机页头、长文案和弹窗换行，避免切换英文后挤出屏幕。','Updated the mobile header, text wrapping, and dialogs to fit after switching to English.','調整手機頁首、長文字與彈窗換行，避免切換英文後超出螢幕。'],
    ['开始入口加入立体按压效果，公告加入圆角伸展搜索框。','Added a tactile Start button and an expanding rounded release search input.','開始入口加入立體按壓效果，公告加入圓角伸展搜尋框。'] ]},
  {version:'2026.12.4.0',title:['版本搜索直达公告','Open release notes by version','版本搜尋直達公告'],points:[
    ['输入完整版本号即可打开公告。支持大写 V、小写 v 或不加前缀。','Enter a full version number to open its release notes, with uppercase V, lowercase v, or no prefix.','輸入完整版本號即可開啟公告，支援大寫 V、小寫 v 或不加前綴。'] ]},
  {version:'2026.12.3.21',title:['反馈弹窗版式与对比度优化','Feedback layout and contrast','意見回饋版面與對比度優化'],points:[
    ['本地反馈改为方形双栏，改善文字对比和复制反馈，手机自动改为单栏。','Local feedback uses a square two-column layout with clearer text and copy feedback, stacking on phones.','本機意見回饋改為方形雙欄，提高文字對比並改善複製回饋，手機自動改為單欄。'] ]},
  {version:'2026.12.3.20',title:['网页邮箱与功能进度','Webmail and feature progress','網頁郵箱與功能進度'],points:[
    ['本地反馈可生成草稿并选择 QQ 或网易网页邮箱，不再自动打开系统邮件。','Local feedback offers a draft with QQ and NetEase webmail, without automatically launching a mail app.','本機意見回饋可產生草稿並選擇 QQ 或網易網頁郵箱，不再自動開啟系統郵件。'],
    ['开发计划补充录屏、视频、图像、音频和字幕等功能方向，并标明参考与待验证状态。','The roadmap now tracks recording, video, images, audio, and captions, with reference and evaluation status.','開發計畫補充錄影、影片、影像、音訊及字幕等方向，並標明參考與待驗證狀態。'] ]},
  {version:'2026.12.3.19',title:['新名称与默认动效','New name and default motion','新名稱與預設動畫'],points:[
    ['App 的展示名称改为 FrameBloom。','The app is now presented as FrameBloom.','App 的顯示名稱改為 FrameBloom。'],
    ['默认显示原版星空、场景卡、地球和信封动效；可用站内开关关闭。','The original starfield, use-case cards, globe, and envelope are animated by default and can be turned off on the site.','預設顯示原版星空、使用情境卡、地球與信封動畫；可用站內開關關閉。'] ]},
  {version:'2026.12.3.18',title:['统一英文品牌名','English brand name','統一英文品牌名稱'],points:[
    ['网站的软件名统一为 Yingke Studio。','The website now uses the name Yingke Studio consistently.','網站的軟體名稱統一為 Yingke Studio。'],
    ['本地个人页明确标出内部身份和数据分析入口。','The local profile clearly marks internal access and provides an analytics shortcut.','本機個人頁明確標示內部身分與資料分析入口。'] ]},
  { version: '2026.12.3.17', title: ['本地内部统计与账号找回','Local operations and account recovery','本機內部統計與帳號復原'], points: [
    ['本地内部账号可在个人页查看浏览、入口点击与注册汇总。','Local internal accounts can view aggregate visits, entry clicks, and registrations.','本機內部帳號可在個人頁查看瀏覽、入口點擊與註冊彙總。'],
    ['内部账号支持独立恢复码；普通用户的页面和八位密码要求不变。','Internal accounts have separate recovery codes; regular accounts keep their existing page and eight-character password minimum.','內部帳號支援獨立復原碼；一般使用者的頁面及八字元密碼要求不變。'] ] },
  { version: '2026.12.3.16', title: ['原版动效恢复入口','Restore original motion','還原原版動畫'], points: [
    ['系统开启减少动态时，可在站内恢复信封、地球、场景卡和星空的原版动效。','When reduced motion is enabled, restore the original envelope, globe, use-case card, and starfield motion from the site.','系統開啟減少動態時，可在站內還原信封、地球、使用情境卡與星空的原版動畫。'] ] },
  { version: '2026.12.3.15', title: ['星空背景与交互动效更新','Starfield and interaction update','星空背景與互動動畫更新'], points: [
    ['深色模式加入原版三层星空，首页两张使用场景卡恢复环绕光线。','Dark mode uses the reference’s three-layer starfield, and the use-case cards regain their traveling outlines.','深色模式加入原版三層星空，首頁兩張使用情境卡恢復環繞光線。'],
    ['本地个人页更新信封动画和地球转动，返回首页移到顶部。','The local profile gets the animated envelope and rotating globe, with the home link at the top.','本機個人頁更新信封動畫和地球轉動，返回首頁移到頂部。'],
    ['保留下载卡正面，细化背面并放慢翻面。','Kept the download card fronts, refined the backs, and slowed the flip.','保留下載卡正面，細化背面並放慢翻面。'] ] },
  { version: '2026.12.3.14', title: ['动效恢复与开发计划更新','Restored animations and updated roadmap','動畫還原與開發計畫更新'], points: [
    ['恢复日月主题按钮和玻璃卡光斑，放慢桌面切换。','Restored the sun/moon control and glass-card motion, and slowed desktop theme changes.','還原日月主題按鈕與玻璃卡光斑，放慢桌面切換。'],
    ['恢复本地个人页的地球星光和反馈纸条动效。','Restored the globe, twinkling stars, and feedback-envelope motion in the local profile.','還原本機個人頁的地球星光與意見回饋紙條動畫。'],
    ['下载卡更新平台图标并放慢翻面；开发计划区分已完成和待开发。','Updated platform icons, slowed card flips, and separated completed website work from future app plans.','下載卡更新平台圖示並放慢翻面；開發計畫區分已完成與待開發。'] ] },
  { version: '2026.12.3.13', title: ['使用场景与本地个人资料','Use cases and local profile','使用情境與本機個人資料'], points: [
    ['首页新增两张毛玻璃使用场景卡。','Added two frosted-glass use-case cards to the homepage.','首頁新增兩張毛玻璃使用情境卡。'],
    ['登录后可编辑头像、昵称与生日；反馈表单会打开邮件草稿。','Edit your avatar, nickname, and birthday after signing in. The feedback form opens an email draft.','登入後可編輯頭像、暱稱與生日；意見回饋表單可開啟郵件草稿。'],
    ['主题与密码显示使用统一的像素开关。','Theme and password visibility use the same pixel switch.','佈景與密碼顯示採用一致的像素開關。'] ] },
  { version: '2026.12.3.12', title: ['开始页平台卡更新','Platform cards refreshed','開始頁平台卡更新'], points: [
    ['放大 iOS、Windows 和 Android 三张翻面卡，优化正反面排版和视觉层次。','Enlarged the iOS, Windows, and Android flip cards and refined both faces.','放大 iOS、Windows 與 Android 三張翻面卡，優化正反面排版與視覺層次。'],
    ['窄屏纵向排列，保留三平台翻面操作和未发布提示。','Cards stack on narrow screens and retain flip controls and release status.','窄螢幕改為直向排列，保留三平台翻面操作與未發布提示。'] ] },
  { version: '2026.12.3.11', title: ['首页预览与导航调整','Homepage previews and navigation updated','首頁預覽與導覽調整'], points: [
    ['两张预览卡展开后显示“暂无内容”，保留原动画。','Both preview cards show “No content yet” when open and retain the original animation.','兩張預覽卡展開後顯示「暫無內容」，保留原動畫。'],
    ['版本公告和开发计划只保留页头入口。','Release notes and the roadmap are now available only in the header.','版本公告和開發計畫只保留頁首入口。'] ] },
  { version: '2026.12.3.10', title: ['首页渐变卡恢复原样','Original gradient cards restored','首頁漸層卡還原'], points: [
    ['两张卡片改用素材原版的渐变、图标和悬停动画。','Both cards now use the reference’s original gradient, icon, and hover animation.','兩張卡片改用素材原版的漸層、圖示與懸停動畫。'],
    ['展开后的图片位置暂时留空。','Image slots are left blank for now.','展開後的圖片位置暫時留白。'] ] },
  { version: '2026.12.3.9', title: ['GitHub 按钮与预览动效更新','GitHub button and preview animations updated','GitHub 按鈕與預覽動畫更新'], points: [
    ['开发者 GitHub 改为页顶悬停提示按钮，保留原链接。','Moved the developer’s GitHub link to a hover-tooltip button in the header.','開發者 GitHub 改為頁首懸停提示按鈕，保留原連結。'],
    ['两张预览卡按样例旋转淡入，支持点击、触屏和键盘。','Both preview cards rotate and fade in like the reference, with click, touch, and keyboard support.','兩張預覽卡依樣例旋轉淡入，支援點擊、觸控與鍵盤。'] ] },
  { version: '2026.12.3.8', title: ['主页新增软件预览位','Homepage preview slots added','首頁新增軟體預覽區'], points: [
    ['在版本公告下方加入两张渐变卡，保留旋转展开动效。','Added two gradient cards below the release shortcuts with a rotating reveal.','在版本公告下方加入兩張漸層卡片，保留旋轉展開動畫。'],
    ['软件截图暂时留空，等待应用完成后补充。','Screenshot slots are empty until the app is ready.','軟體截圖暫時留白，待應用程式完成後補上。'] ] },
  { version: '2026.12.3.7', title: ['社交平台入口更新','Social links updated','社群平台入口更新'], points: [
    ['小红书和抖音改为开发者提供的个人分享链接，快手和 B 站保持原样。','Xiaohongshu and Douyin now use the developer’s share links. Kuaishou and Bilibili are unchanged.','小紅書與抖音改為開發者提供的個人分享連結，快手與 B 站維持原樣。'],
    ['保留原有展开动效，并完善触屏和键盘操作。','Kept the reveal animation and improved touch and keyboard controls.','保留原有展開動效，並改善觸控與鍵盤操作。'] ] },
  { version: '2026.12.3.6', title: ['公告版本分组','Release notes grouped','公告版本分組'], points: [
    ['第一个卡包显示当前版本，第二个卡包集中显示以前的版本。','The first card opens the current release; the second groups all past releases.','第一個卡包顯示目前版本，第二個卡包集中顯示以前的版本。'],
    ['保留版本搜索、文件夹展开与公告侧滑。','Kept version search, the folder opening animation, and slide-out notes.','保留版本搜尋、資料夾展開與公告側滑。'] ] },
  { version: '2026.12.3.5', title: ['三平台卡面重绘','Platform cards redesigned','三平台卡面重繪'], points: [
    ['使用原创设备图标和影像卡面，不嵌入平台官方标志。','Added original device icons and film-inspired artwork without vendor logos.','使用原創裝置圖示和影像卡面，不嵌入平台官方標誌。'],
    ['保留翻面动画、卡内下载按钮以及手机和键盘操作。','Kept the flip animation, in-card download buttons, and touch and keyboard controls.','保留翻面動畫、卡內下載按鈕及觸控與鍵盤操作。'] ] },
  { version: '2026.12.3.4', title: ['修复本地网站启动','Fixed local website startup','修復本機網站啟動'], points: [
    ['默认端口被占用时，一键启动会改用空闲端口并打开实际地址。','The launcher now picks a free port if the default is busy and opens the correct address.','預設連接埠被占用時，一鍵啟動會改用可用的連接埠並開啟實際網址。'] ] },
  { version: '2026.12.3.3', title: ['修复公告文件夹点击','Fixed release folder clicks','修復公告資料夾點擊'], points: [
    ['点击关闭文件夹的任意位置都能打开，并增加明确的「打开文件夹」按钮。','The entire closed folder is now clickable, with an explicit Open folder button.','點擊關閉資料夾的任意位置皆可開啟，並新增明確的「開啟資料夾」按鈕。'],
    ['保留原版展开动画、版本搜索和公告侧滑。','Kept the original opening animation, version search and slide-out notes.','保留原版展開動畫、版本搜尋和公告側滑。'] ] },
  { version: '2026.12.3.2', title: ['恢复原版文件夹动效','Original folder animation restored','恢復原版資料夾動效'], points: [
    ['恢复先打开文件夹、再选择版本的两步交互。','Restored the two-step flow: open the folder, then choose a release.','恢復先開啟資料夾、再選擇版本的兩步互動。'],
    ['保留原版封面翻折、文件依次展开、扫光和计数动画。','Retained the original cover hinge, staggered files, shine and counter animations.','保留原版封面翻折、檔案依序展開、掃光和計數動畫。'],
    ['选中文件后，桌面端公告从文件所在位置滑到右边，手机端在下方显示。','Selected notes slide out to the right on desktop and appear below the folder on mobile.','選取檔案後，桌面端公告從檔案所在位置滑到右側，手機端在下方顯示。'] ] },
  { version: '2026.12.3.1', title: ['公告与下载页焕新','Release archive and download refresh','公告與下載頁更新'], points: [
    ['加入文件夹式公告、独立开发计划和开发者 GitHub。','Added the folder-style release archive, a separate roadmap and the developer’s GitHub link.','新增資料夾式公告、獨立開發計畫和開發者 GitHub。'],
    ['重新设计三平台卡面，保留原版翻面和卡内下载按钮。','Redesigned the platform card faces without changing their original flip or download buttons.','重新設計三平台卡面，保留原版翻面和卡內下載按鈕。'],
    ['鼠标光效改为平滑跟随，停止移动时不再持续绘制。','The pointer glow now eases toward the cursor and stops updating at rest.','指標光效改為平滑跟隨，停止移動時不再持續繪製。'] ] },
  { version: '2026.12.3.0', title: ['网站基础预览','Initial website preview','網站基礎預覽'], points: [
    ['首页提供语言与昼夜切换。','Added language and light/dark controls to the homepage.','首頁提供語言與晝夜切換。'],
    ['准备了 iOS、Windows、Android 下载入口；安装包尚未发布。','Prepared iOS, Windows and Android download areas; installers are not yet available.','準備了 iOS、Windows、Android 下載入口；安裝套件尚未發布。'] ] }
];
const studioDialog = document.querySelector('#studio-notes');
if (studioDialog) {
  const archive = studioDialog.querySelector('[data-archive]');
  const roadmap = studioDialog.querySelector('[data-roadmap]');
  const detail = studioDialog.querySelector('[data-release-detail]');
  const folder = studioDialog.querySelector('[data-original-folder]');
  const toggle = folder.querySelector('.folder-toggle');
  const searchWrap = archive.querySelector('.archive-search');
  const search = searchWrap.querySelector('.search-input');
  const results = studioDialog.querySelector('[data-release-results]');
  const hint = studioDialog.querySelector('[data-folder-hint]');
  const openFolder = studioDialog.querySelector('[data-open-folder]');
  const historyList = detail.querySelector('[data-history-list]');
  const historyBack = detail.querySelector('[data-history-back]');
  const points = detail.querySelector('[data-release-content]');
  const versionLine = detail.querySelector('[data-release-version]');
  const title = detail.querySelector('h3');
  const current = studioReleases[0];
  const past = studioReleases.slice(1);
  const currentCard = folder.querySelector('.file-1');
  const pastCard = folder.querySelector('.file-2');
  const files = [currentCard, pastCard];
  const smallMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let opener, closeTimer, incoming, selected, searchTimer;
  const textFor = copy => copy[languages.indexOf(currentLanguage)] ?? copy[0];
  folder.querySelector('.counter-number').textContent = String(studioReleases.length).padStart(2, '0');
  function findReleases(query) {
    const versionPrefix = query.replace(/^v(?=\d)/, '');
    const exact = studioReleases.find(entry => entry.version === versionPrefix);
    return { exact, matches: studioReleases.filter(entry => entry.version.startsWith(versionPrefix) ||
      ('v' + entry.version + ' ' + textFor(entry.title)).toLowerCase().includes(query)) };
  }
  function syncFolder() {
    const open = toggle.checked;
    const query = search.value.trim().toLowerCase();
    searchWrap.hidden = !open;
    hint.hidden = !open;
    openFolder.hidden = open;
    for (const file of files) {
      const isCurrent = file === currentCard;
      const name = isCurrent ? '当前版本' : '历史版本';
      file.disabled = !open || (!isCurrent && !past.length);
      file.setAttribute('aria-hidden', String(!open));
      file.setAttribute('aria-pressed', String(isCurrent ? selected === current : !!selected && selected !== current));
      setSiteMessage(file.querySelector('.file-text'), name);
      file.querySelector('.file-tag').textContent = isCurrent ? 'v' + current.version : String(past.length).padStart(2, '0');
    }
    results.hidden = !open || !query;
    if (results.hidden) return;
    const { matches } = findReleases(query);
    results.replaceChildren(...matches.map(entry => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.release = entry.version;
      b.textContent = 'v' + entry.version + ' · ' + textFor(entry.title); return b;
    }));
    if (!matches.length) { const msg = document.createElement('p'); setSiteMessage(msg, '没有匹配的版本'); results.append(msg); }
  }
  function closeDocument() {
    incoming?.cancel(); selected = undefined; detail.hidden = true;
    archive.classList.remove('has-document'); archive.style.removeProperty('--release-detail-height');
  }
  function sizeDocument() {
    if (!detail.hidden) archive.style.setProperty('--release-detail-height', (detail.offsetHeight + 64) + 'px');
  }
  function showHistory(source) {
    selected = 'history';
    versionLine.hidden = points.hidden = historyBack.hidden = true;
    setSiteMessage(title, '历史版本');
    historyList.hidden = false;
    historyList.replaceChildren(...past.map(entry => {
      const row = document.createElement('li');
      const button = document.createElement('button');
      const badge = document.createElement('span');
      const heading = document.createElement('strong');
      button.type = 'button'; button.dataset.release = entry.version;
      badge.textContent = 'v' + entry.version; heading.textContent = textFor(entry.title);
      button.append(badge, heading); row.append(button); return row;
    }));
    revealDocument(source);
  }
  function showRelease(entry, source, keepSearchFocus = false) {
    selected = entry;
    delete title.dataset.siteMessage;
    versionLine.hidden = points.hidden = false;
    historyList.hidden = true; historyBack.hidden = entry === current;
    versionLine.textContent = 'v' + entry.version;
    title.textContent = textFor(entry.title);
    points.replaceChildren(...entry.points.map(copy => {
      const item = document.createElement('li'); item.textContent = textFor(copy); return item;
    }));
    revealDocument(source, keepSearchFocus);
  }
  function revealDocument(source, keepSearchFocus = false) {
    clearTimeout(searchTimer);
    const from = source.getBoundingClientRect();
    incoming?.cancel();
    detail.hidden = false; archive.classList.add('has-document'); sizeDocument(); syncFolder();
    const destination = detail.getBoundingClientRect();
    if (detail.animate) {
      const dx = from.x + from.width / 2 - destination.x - destination.width / 2;
      const dy = from.y + from.height / 2 - destination.y - destination.height / 2;
      incoming = detail.animate([
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.34,.24)', opacity: 0 },
        { transform: 'translate(' + (dx * .75) + 'px,' + (dy * .55) + 'px) scale(.73,.58)', opacity: .62, offset: .29 },
        { transform: 'none', opacity: 1 }
      ], { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    }
    if (keepSearchFocus) return;
    title.focus({ preventScroll: true });
    const scrollIfNeeded = () => { if (!detail.hidden && matchMedia('(max-width: 640px)').matches) detail.scrollIntoView({ block: 'nearest', behavior: smallMotion.matches ? 'instant' : 'smooth' }); };
    if (incoming) incoming.finished.then(scrollIfNeeded, () => {});
    else scrollIfNeeded();
  }
  function openStudio(mode, trigger) {
    if (studioDialog.open) return;
    opener = trigger; roadmap.hidden = mode !== 'roadmap'; archive.hidden = !roadmap.hidden;
    studioDialog.classList.toggle('is-release-archive', roadmap.hidden);
    toggle.checked = false; search.value = ''; closeDocument(); syncFolder();
    setSiteMessage(studioDialog.querySelector('[data-dialog-title]'), roadmap.hidden ? '版本公告' : '开发路线图');
    document.dispatchEvent(new Event('studio:dialog-open'));
    studioDialog.showModal(); studioDialog.scrollTop = 0;
    void studioDialog.offsetWidth;
    studioDialog.classList.add('is-visible');
  }
  function dismiss() {
    if (!studioDialog.open || closeTimer) return;
    clearTimeout(searchTimer);
    studioDialog.classList.remove('is-visible');
    closeTimer = setTimeout(() => { closeTimer = 0; studioDialog.close(); opener?.focus({ preventScroll: true }); }, smallMotion.matches && archive.hidden ? 100 : 260);
  }
  for (const trigger of document.querySelectorAll('[data-open-studio]')) trigger.addEventListener('click', event => {
    event.preventDefault(); openStudio(trigger.dataset.openStudio, trigger);
  });
  toggle.addEventListener('change', () => {
    if (!toggle.checked) { clearTimeout(searchTimer); search.value = ''; closeDocument(); }
    syncFolder();
  });
  openFolder.addEventListener('click', () => {
    if (toggle.checked) return;
    toggle.focus({ preventScroll: true });
    toggle.click();
  });
  function queueReleaseSearch(event) {
    clearTimeout(searchTimer);
    syncFolder();
    if (event.isComposing) return;
    searchTimer = setTimeout(() => {
      if (!studioDialog.open || !toggle.checked) return;
      const { exact } = findReleases(search.value.trim().toLowerCase());
      if (exact && selected !== exact) showRelease(exact, search, true);
    }, 280);
  }
  search.addEventListener('input', queueReleaseSearch);
  search.addEventListener('compositionend', queueReleaseSearch);
  search.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing || !toggle.checked) return;
    event.preventDefault();
    clearTimeout(searchTimer);
    const query = search.value.trim().toLowerCase();
    if (!query) return;
    const { exact, matches } = findReleases(query);
    const entry = exact || (matches.length === 1 ? matches[0] : null);
    if (entry) showRelease(entry, search);
  });
  currentCard.addEventListener('click', () => showRelease(current, currentCard));
  pastCard.addEventListener('click', () => showHistory(pastCard));
  historyBack.addEventListener('click', () => showHistory(pastCard));
  archive.addEventListener('click', event => {
    const button = event.target.closest('[data-release]');
    const entry = studioReleases.find(release => release.version === button?.dataset.release);
    if (entry && toggle.checked) showRelease(entry, button);
  });
  window.addEventListener('resize', sizeDocument);
  studioDialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  studioDialog.addEventListener('click', event => { if (event.target === studioDialog || event.target.closest('[data-dialog-close]')) dismiss(); });
}
