# Complete Web Development Guide

A bilingual (Egyptian Arabic 🇪🇬 / English) learning platform that takes a developer from absolute beginner to
professional: web foundations, modern frontend (TypeScript, Tailwind, Angular, React, Next.js), backend (Node.js,
Express, NestJS, PHP, Laravel), databases, software engineering, system design, projects and interview preparation.

**Live site:** https://mo-ibrahim22.github.io/complete-web-dev-guide/

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run validate   # validate all curriculum content
```

Every push to `main` is validated, built and deployed to GitHub Pages by `.github/workflows/deploy.yml`.

## Stack
React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router (hash routing, works on any static host) ·
lucide-react · highlight.js · Mermaid (lazy-loaded) · localStorage for persistence.

## Architecture

```
src/
  content/            ← educational content, fully separate from the UI
    types.ts          content model (stages → modules → lessons → sections → blocks)
    helpers.ts        terse authoring helpers: t(), p(), code(), diagram(), table(), quiz…
    curriculum.ts     the 7 stages and 42 modules in recommended order (objectives, checklists, final projects)
    index.ts          registry: auto-discovers modules/*.ts, ordering, prev/next, lookups
    modules/<id>.ts   one file per module (+ optional sub-files in modules/<id>/)
  i18n/               UI dictionary (ar/en) + useT() hook
  store/AppState.tsx  language, theme, font size, progress, bookmarks, recent, quiz results (persisted)
  components/
    layout/           TopBar, Sidebar, Toc (scroll-spy), Layout, dialogs
    lesson/           BlockRenderer, CodeBlock, Diagram, Playground, Quiz, ExerciseCard, InterviewCard
    search/           SearchDialog (⌘K)
    common/           RichText, Modal, Toast, badges, progress
  lib/                search index, syntax highlighting, storage, clipboard
  pages/              Home (learning path), Module, Lesson, Interview (browse + mock), Bookmarks, Progress
scripts/validate.ts   content validator (bilingual completeness, ids, links, quizzes, diagrams)
docs/                 authoring guide and curriculum topic spec
```

### Adding content
Create or edit `src/content/modules/<module-id>.ts` — see `docs/AUTHORING.md`. No UI changes are needed;
sidebar, search, progress, bookmarks and the interview bank pick lessons up automatically. Run `npm run validate`.

### Localization
Every content string is `{ ar, en }`. Switching language updates `<html lang/dir>` instantly (RTL/LTR), keeps the
current lesson, and persists in localStorage. Code blocks and diagrams are always LTR.

### Keyboard shortcuts
`Ctrl/⌘ K` or `/` search · `J`/`K` next/previous lesson · `M` mark complete · `B` bookmark ·
`Alt L` language · `Alt T` theme · `?` help.

## Author & Maintainer
**Muhammad Ibrahim**, Software Engineer ·
[LinkedIn](https://www.linkedin.com/in/mo-ibrahim22/) · [GitHub](https://github.com/mo-ibrahim22)

Corrections, new lessons and feature ideas are welcome via issues and pull requests.
