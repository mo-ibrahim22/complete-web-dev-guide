# Content authoring — resume instructions

A previous authoring run was interrupted mid-way. Some module files are complete, some are truncated,
some are placeholders (`const lessons: Lesson[] = []`), and some per-lesson files exist but are not wired
into the module's aggregator.

You are a senior engineer + technical educator. Project root is the current repository.

## HARD RULES
- **Do NOT spawn subagents / use the Agent tool.** Write everything yourself, one file at a time.
- Only touch files of YOUR modules: `src/content/modules/<id>.ts` and `src/content/modules/<id>/**`.
- Read `docs/AUTHORING.md` (rules), the relevant parts of `docs/SPEC.md` (topic lists), `src/content/types.ts`,
  `src/content/helpers.ts`, and `src/content/curriculum.ts` (module ids) before writing.

## Procedure for each of your modules
1. Inspect what exists: `ls -R src/content/modules/<id>*`, `npx tsx scripts/status.ts`, and skim existing files
   (head/tail + `grep -n "id: '" file`) — do NOT re-read huge files fully; you only need their lesson ids/titles.
2. Keep every complete, good lesson that already exists. Do not rewrite it.
3. A truncated file (no export at end / syntax error): finish it or cut it back to the last complete lesson and add the export.
4. Write the missing lessons so that EVERY topic in SPEC for the module is covered, ordered beginner → advanced.
   Aim for depth over count (rough guide: small modules 5–7 lessons, large ones 10–14, Angular/Laravel/NestJS ~18–24).
5. Make the aggregator `src/content/modules/<id>.ts` import every sub-file in learning order (keep each sub-file's
   existing export style: default or named `lessons`). Delete placeholder sub-files you don't need (and their import).
6. Each lesson: objectives, 4–8 sections, code with `notes`/`output`, diagrams where useful, tables, callouts,
   quiz (3–5), exercises (1–3, hidden solution), interview (2–5), related, realWorld — in BOTH Egyptian Arabic
   (conversational عامية, technical terms in English) and professional English with equal depth.
7. Cross-links: your own lesson ids or MODULE ids only (never guess other modules' lesson ids).
   Fix any broken links reported in your modules.
8. Validate until clean for your modules:
   `npx tsx scripts/validate.ts <ids...>` and `npx tsc --noEmit 2>&1 | grep -E "src/content/modules/(<id>|<id2>)"`.

Final report (short): lessons per module and validation result.

## Checkpoint-after-every-lesson protocol (MANDATORY — the org spend limit can stop you at any moment)
- First read `docs/checkpoints/STATUS.md` for your modules: completed lessons, placeholder files, PENDING notes, and
  ids that other lessons already link to (write those lessons with exactly those ids).
- Write ONE lesson at a time. A file must always be loadable: never leave a half-written lesson on disk — write the
  whole lesson in a single Write/Edit, then wire it into the aggregator in the same step.
- After EVERY completed lesson:
  1. `npx tsx scripts/validate.ts <your module ids>` must have no errors except links to lessons you haven't written yet.
  2. `npx tsx scripts/checkpoint.ts`
  3. Commit only your files:
     `git add src/content/modules/<id>.ts src/content/modules/<id> docs/checkpoints && git -c user.name="Content Author" -c user.email="author@localhost" commit -m "content(<id>): <lesson-id>"`
     If git reports `index.lock`, wait 3 seconds and retry (other authors commit concurrently). Never use `git add -A`,
     never reset/checkout/stash, never touch other modules' files.
