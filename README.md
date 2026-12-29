# /etc (`etc`)

Short finds, notes, and memories, built with **Astro 5** and deployed as static assets on **Cloudflare Workers** at [etc.sorx.space](https://etc.sorx.space).

## Adding an entry

Create a new markdown file directly inside `entries/` (flat folder, filename becomes the URL slug `/<slug>`):

```markdown
---
title: "Quick discovery title"
date: 2026-12-26
tags: ["go", "linux"]
# Optional:
# excerpt: "Short summary shown on the homepage instead of the full note."
# draft: true
---

Write your note here.
```

Short notes (up to 120 words of prose outside fenced code blocks, with no `##` headings or manual `excerpt`) render inline on `/`. Longer entries automatically collapse to an excerpt with a link to `/<slug>`.

## Commands

```bash
bun install
bun run dev           # Local dev server
bun test              # Unit tests for src/lib/entries.ts
bun run typecheck     # Astro sync + TypeScript check
bun run build         # Static build into dist/
bun run check:worker  # Wrangler dry-run check
```
