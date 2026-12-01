<div align="center">

<img src="public/og-image.jpg" alt="Complete Web Development Guide" width="100%" />

# Complete Web Development Guide

**A free, structured learning path from absolute beginner to professional web developer — in English and Egyptian Arabic.**

[**Live site**](https://mo-ibrahim22.github.io/complete-web-dev-guide/) ·
[About](https://mo-ibrahim22.github.io/complete-web-dev-guide/#/about) ·
[Report an issue](https://github.com/mo-ibrahim22/complete-web-dev-guide/issues)

[![Deploy to GitHub Pages](https://github.com/mo-ibrahim22/complete-web-dev-guide/actions/workflows/deploy.yml/badge.svg)](https://github.com/mo-ibrahim22/complete-web-dev-guide/actions/workflows/deploy.yml)

</div>

---

## Overview

Learning web development usually means piecing together scattered tutorials, videos and docs with no clear order.
The Complete Web Development Guide brings everything into **one structured path**: each lesson builds on the previous
one, states its prerequisites, and ends with practice to check understanding.

| | |
|---|---|
| **Curriculum** | 7 stages · 42 modules · 544 lessons |
| **Practice** | 1,800+ quiz questions · 570+ exercises with hidden solutions |
| **Interview prep** | 1,400+ interview questions with a mock interview mode |
| **Languages** | English and Egyptian Arabic, with full RTL/LTR support |
| **Access** | Free, no sign-up, works on desktop, tablet and mobile |

## Features

- **Structured learning path** — stages and modules in a recommended order, with prerequisites, objectives, checklists and a final project per stage.
- **Rich lessons** — code examples with line-by-line notes and expected output, Mermaid diagrams, comparison tables and callouts.
- **Live playgrounds** — editable HTML, CSS and JavaScript running in a sandboxed preview with console output.
- **Practice built in** — quizzes with explanations, exercises with hidden solutions, and real-world use cases.
- **Interview preparation** — questions from beginner to advanced, filterable by technology and level, plus a mock interview mode.
- **Bilingual by design** — switch between English and Egyptian Arabic instantly without leaving the lesson; code and diagrams always stay LTR.
- **Learner tools** — full-text bilingual search (`Ctrl/⌘ K`), progress tracking, bookmarks, recently viewed lessons, dark/light themes and keyboard shortcuts.

## Curriculum

| Stage | Modules |
|---|---|
| **1. Web Development Foundations** | How the Web Works · HTML · CSS · Responsive Web Design · JavaScript Fundamentals · Advanced JavaScript · Async JavaScript and Browser APIs · Git and GitHub |
| **2. Modern Frontend Development** | TypeScript · Tailwind CSS · Angular · React · Next.js · Frontend Architecture and Performance |
| **3. Backend Development Foundations** | Backend Fundamentals · HTTP and Networking · Node.js · Express.js · NestJS · PHP Fundamentals · Object-Oriented PHP · Laravel |
| **4. Databases** | Database Fundamentals · SQL and Relational Databases · MongoDB and NoSQL · Database Design and Optimization |
| **5. Professional Software Engineering** | Software Engineering Principles · Design Patterns · Testing · Authentication and Application Security · API Design and Frontend-Backend Integration |
| **6. Advanced Backend and System Design** | Backend Architecture · System Design Fundamentals · Scalability, Performance and API Systems · Caching and Messaging · Distributed Systems · Infrastructure and Deployment · Real-World System Design Case Studies |
| **7. Practical Projects and Interview Preparation** | Full-Stack Projects · Technical Interview Preparation · Coding Challenges · System Design Interview Practice |

## Tech stack

| Area | Tools |
|---|---|
| UI | React 19, React Router 7 (hash routing — works on any static host) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 with design tokens for dark and light themes |
| Build | Vite |
| Content rendering | highlight.js (syntax highlighting), Mermaid (lazy-loaded diagrams), lucide-react (icons) |
| Persistence | `localStorage` — progress, bookmarks and preferences stay on the learner's device |
| CI/CD | GitHub Actions → GitHub Pages |

## Getting started

**Requirements:** Node.js 22 (the version used in CI) and npm.

```bash
git clone https://github.com/mo-ibrahim22/complete-web-dev-guide.git
cd complete-web-dev-guide
npm install
npm run dev
```

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and create a production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Run the TypeScript compiler without emitting files |
| `npm run validate` | Validate all curriculum content (bilingual completeness, ids, links, quizzes, diagrams) |

## Project structure

```
src/
  content/            Educational content, fully separate from the UI
    types.ts          Content model: stages → modules → lessons → sections → blocks
    helpers.ts        Authoring helpers (t, p, code, diagram, table, quiz…)
    curriculum.ts     The 7 stages and 42 modules in recommended order
    index.ts          Registry: discovers modules, ordering, prev/next, lookups
    modules/<id>.ts   One file per module (+ optional sub-files in modules/<id>/)
  i18n/               UI dictionary (English / Egyptian Arabic) and useT() hook
  store/              App state: language, theme, progress, bookmarks, quiz results
  components/         Layout (top bar, sidebar, table of contents), lesson blocks, search, shared UI
  pages/              Home, Module, Lesson, Interview, Bookmarks, Progress, About
  lib/                Search index, syntax highlighting, storage helpers
scripts/validate.ts   Content validator used locally and in CI
docs/                 Authoring guide and curriculum specification
```

## Adding or improving content

Content lives in `src/content/modules/` and is written with small typed helpers; no UI changes are needed.
The sidebar, search, progress tracking, bookmarks and the interview bank pick up new lessons automatically.

1. Read [`docs/AUTHORING.md`](docs/AUTHORING.md) for the content model and writing rules.
2. Add or edit lessons in the relevant module file — every text has an English (`en`) and Egyptian Arabic (`ar`) version.
3. Run `npm run validate` and `npm run build` before opening a pull request.

## Deployment

Every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which validates the content,
builds the site and publishes it to GitHub Pages.

## Contributing

Contributions are welcome — whether it is a new lesson, a correction, a clearer explanation or a feature idea.

- **Found a mistake or have a suggestion?** [Open an issue](https://github.com/mo-ibrahim22/complete-web-dev-guide/issues).
- **Want to contribute a change?** Fork the repository, create a branch, make sure `npm run validate` and `npm run build` pass, and open a pull request with a short description of what changed and why.

## Author & Maintainer

**Muhammad Ibrahim** — Frontend Software Engineer
[LinkedIn](https://www.linkedin.com/in/mo-ibrahim22/) · [GitHub](https://github.com/mo-ibrahim22)
