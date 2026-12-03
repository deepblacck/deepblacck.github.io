# Web App Pages

GitHub Pages 静态预览版本。

## 说明
- GitHub Pages 只能托管 HTML/CSS/JS 静态文件；
- 不能运行 Node.js 后端、SQLite 数据库、邮箱验证码或真实账号校验；
- 本地 `1.主文件` 中的 `server.cjs` 和 `data/accounts.sqlite` 不适合直接放到 Pages；
- 后续若需要真实注册登录、保存用户数据，需要 VPS、云服务器或支持后端的托管平台。

## 语言与主题
- 站点提供 简体中文 / English / 繁體中文 三语切换，选择会写入浏览器 `localStorage`，进入其他页面自动沿用；
- 主题（深色 / 浅色）同样保存在本机浏览器。

## 本地预览
直接打开 `index.html`，或在本目录运行静态服务器。

## 版本公告维护

每次更新，把实际改动加到 `site-ui.js` 中 `studioReleases` 的首条（版本格式为 `年.月.日.序号`，同一天递增）。保留旧记录，填写简体中文、英语、繁體中文。更新后同步本地版与静态版的 `site-ui.js` 和相关资源缓存版本。
