---
title: Markdown 写作指南
date: 2026-11-28
tags: [Markdown, 写作]
category: 技术
summary: 如何在内容目录里新增一篇文章，以及 frontmatter 字段的含义。
---

# Markdown 写作指南

在 `content/posts/` 下新建 `.md` 文件即可添加文章。文件名会作为文章地址，例如 `markdown-guide.md` 对应 `/article/markdown-guide`。

## frontmatter

文件顶部使用 `---` 包围的字段：

- `title`：文章标题
- `date`：发布日期，建议使用 `YYYY-MM-DD`
- `tags`：标签数组
- `category`：分类
- `summary`：列表页摘要

## 正文

正文支持标题、列表、引用、代码块、表格和数学公式。文章页会自动生成右侧目录。
