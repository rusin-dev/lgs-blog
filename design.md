---
name: ruxing-blog-design
description: 如形の博客的静态内容模型、页面映射与偏好存储约定。
---

## 1. 范围

本项目是纯静态博客。构建时从 `content/` 读取 Markdown，生成文章索引；运行时不访问后端。

## 2. 内容模型

- `content/site.md`：站点标题、描述和首页介绍正文。
- `content/posts/*.md`：文章。frontmatter 字段为 `title`、`date`、`tags`、`category`、`summary`。
- 文件名去掉 `.md` 为 slug。`/article/:id` 与 `/paste/:id` 均按 slug 渲染文章。

## 3. 页面

- 首页：站点介绍卡片（替代原公告卡片）、示例广告、统计摘要、最近文章。
- 搜索页：基于构建期索引检索标题、标签、摘要与正文。
- 统计页：展示文章数、字数、标签、分类和年度分布。
- 设置页：主题、字体、动效、表面样式、灰度模式与偏好清除。

## 4. 偏好

所有 UI 偏好通过 `useLocalStorage.ts` 写入 Cookie；该文件保留旧函数名以兼容导入。
不保留账号、Token、通知中心或管理后台。

## 5. 导航

移除“陶片放逐”。“猜猜犇”和“冬日绘板”外链统一指向 `https://example.com`。

## 6. 部署

CI 仅构建 Markdown 渲染器和前端，将 `packages/frontend/dist` 同步到 OSS 并部署到静态服务器。
