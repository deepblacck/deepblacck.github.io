'use strict';
/*
 * Supabase 云端接入配置（部署前在控制台取值回填）
 * - url:      Project URL，形如 https://xxxxxxxxxxxx.supabase.co
 * - anonKey:  Settings → API 里的 anon / public 公钥（这把 key 可以公开，安全靠数据库 RLS）
 * 注意：永远不要把 service_role 密钥写进本文件或任何前端页面。
 * 留空时站点会提示“云端服务尚未配置”，不会使用本地密码比对。
 */
window.SUPABASE_CONFIG = {
  url: 'https://dlmgdmxwwlexpqsxagla.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRsbWdkbXh3d2xleHBxc3hhZ2xhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzNjIyMjMsImV4cCI6MjExMTkzODIyM30.aS0psl_089xgYguJzIMMGbV19j-vBru3B2jpvhRSu0Y'
};
