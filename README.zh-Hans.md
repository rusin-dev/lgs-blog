# 如形の博客

基于 Vue 3、Vite 和 Markdown 文件的静态博客。没有后端、数据库、登录或实时 API 请求。

## 目录结构

```
content/
  site.md          # 首页站点介绍
  posts/*.md       # 博客文章
packages/
  frontend/        # Vue 3 + Vite 前端
  markdown-renderer/ # 共享 Markdown 渲染器
```

## 环境要求

- Node.js 22.18+

## 命令

```bash
npm install
npm run dev      # 启动 Vite 开发服务
npm run build    # 构建渲染器与静态前端
npm test         # 运行测试
```

构建产物位于 `packages/frontend/dist`，可直接作为静态站点部署。

## 写文章

在 `content/posts/` 下新建 `<slug>.md`：

```markdown
---
title: 我的文章
date: 2026-11-29
tags: [Vue, Markdown]
category: 技术
summary: 一句话摘要
---

# 我的文章

正文内容。
```

文件名去掉 `.md` 即为文章 slug，访问地址为 `/article/<slug>`。

## 偏好设置

主题、字体、侧栏状态等 UI 偏好保存在浏览器 Cookie 中。设置页可以一键清除。

## 部署

将 `packages/frontend/dist` 作为静态文件托管，并配置服务器将未匹配路径回退到 `index.html`。
