# 如形の博客

A static blog built with Vue 3, Vite, and Markdown files. No backend, database, login, or live API calls.

## Structure

```
content/
  site.md          # homepage introduction
  posts/*.md       # blog articles
packages/
  frontend/        # Vue 3 + Vite application
  markdown-renderer/ # shared Markdown renderer
```

## Requirements

- Node.js 22.18+

## Commands

```bash
npm install
npm run dev      # start Vite
npm run build    # build renderer + static frontend
npm test         # run workspace tests
```

The deployable site is generated in `packages/frontend/dist`.

## Writing posts

Create `content/posts/<slug>.md`:

```markdown
---
title: My post
date: 2026-11-29
tags: [Vue, Markdown]
category: 技术
summary: Short summary
---

# My post

Article content.
```

The slug is the filename without `.md`; the article is available at `/article/<slug>`.

## Preferences

Theme, fonts, sidebar state, and other UI preferences are stored in browser cookies. The Settings
page can clear them.

## Deployment

Build the frontend and serve `packages/frontend/dist` as static files. Configure the web server to
fall back to `index.html` for client-side routes.
