# Content Authoring Guide

All educational content lives in `src/content/modules/<module-id>.ts`. One file per module.
The UI discovers files automatically (`import.meta.glob`), so adding a lesson never requires UI changes.

- Types: `src/content/types.ts` (read it first)
- Helpers: `src/content/helpers.ts` — every helper takes **Arabic first, English second**
- Module metadata (titles, stage, icons): `src/content/curriculum.ts` — do not edit
- Topic lists per module: `docs/SPEC.md`

## File shape

```ts
import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../helpers';
import type { ModuleContent } from '../types';

const mod: ModuleContent = {
  id: 'html',               // must equal the file name and a module id in curriculum.ts
  lessons: [ /* Lesson objects, ordered beginner → advanced */ ],
};
export default mod;
```

For big modules you may split lessons into several files under `src/content/modules/<module-id>/` (e.g. `laravel/eloquent.ts`
exporting `Lesson[]`) and import them into `<module-id>.ts`. Only `src/content/modules/*.ts` (top level) is treated as a module.

## Lesson rules

- `id`: kebab-case, globally unique, **prefixed with the module id**: `html-forms`, `laravel-eloquent-relationships`.
- `difficulty`: `beginner | intermediate | advanced`. `minutes`: honest reading time (8–25).
- `group` (optional): subcategory heading in the sidebar, e.g. `t('RxJS', 'RxJS')`.
- `prerequisites` / `related`: lesson ids **inside your own modules**, or **module ids** from curriculum.ts
  for anything owned by another author (e.g. `'react'`, `'http'`). Never guess another author's lesson ids.
- Same rule for inline links in text: `[[html-forms]]` or `[[react|React module]]`.
- `sections`: each section has a unique kebab-case `id` (it powers the table of contents).

Follow this teaching structure where it makes sense (merge/skip sections that do not apply):
1. What is it? 2. Why do we need it / what problem does it solve? 3. How does it work internally?
4. How it relates to previous concepts (link them!) 5. When to use / when to avoid
6. Examples, simple → advanced, with code + `notes` (line explanations) + `output`
7. Real-world scenarios 8. Comparison with related concepts (use `table`)
9. Common mistakes (`mistake`) 10. Best practices (`best`)
Then `quiz` (3–5 Qs), `exercises` (1–3, with hidden solution), `interview` (2–5 Qs), `related`, `realWorld`.

Every lesson must contain real, specific, technically accurate teaching. No filler, no generic sentences that could be
pasted into any other lesson. Each lesson should be substantial (typically 4–8 sections, several code examples).
Use `diagram` (Mermaid) where it genuinely helps (lifecycles, flows, architectures, relationships).
Mark version-specific features with `version(...)` (e.g. "Angular 17+", "PHP 8.1+", "Laravel 11+", "Next.js 15").
Never teach deprecated APIs as the recommended approach (mention them only as legacy, clearly labeled).

## Language rules

**Arabic (`ar`) = natural Egyptian Arabic (عامية مصرية)**, conversational, friendly, like a senior explaining to a junior
over coffee: "بص"، "يعني"، "خلي بالك"، "عشان كده"، "زي ما شفنا"، "هنعمل"، "مش"، "إزاي"، "ليه".
Keep technical terms, code, identifiers and API names in English inside the Arabic text: "الـ Closure"، "الـ event loop"،
"بنعمل `fetch` للـ API". Avoid formal فصحى. Use relatable Egyptian examples (طلب أكل، الطابور في البنك، الكاشير، المطعم).

Example: "بص، الـ Closure ببساطة بتحصل لما function تقدر تفتكر وتوصل للـ variables اللي كانت موجودة في الـ scope بتاعها حتى بعد ما الـ outer function تخلص execution."

**English (`en`)** = the complete equivalent in clear professional English with accurate terminology. Same depth.
The English string must never contain Arabic letters.

Inline formatting inside any text: `` `code` ``, `**bold**`, `*italic*`, `[[lesson-or-module-id]]`, `[[id|custom label]]`.

## Strings & escaping (IMPORTANT)

- Write prose with normal double-quoted strings `"..."` (escape inner `"` as `\"`). Inline `` `code` `` then needs no escaping.
- Write code samples with template literals and `code('javascript', \`...\`)`. Inside them you MUST escape:
  backticks as `` \` `` and `${` as `\${`. Backslashes in the sample must be doubled (`\\n`, `\\d`).
- `code()` and `playground()` automatically strip common indentation, so indent snippets naturally.
- Mermaid labels: wrap labels containing spaces/punctuation/Arabic in quotes: `A["العميل (Browser)"] --> B["DNS"]`.
  Avoid parentheses and `<>` outside quotes. Use `diagram(t(arSource, enSource))` when labels need translation,
  or a single English-only source when labels are technical names.

## Example lesson (abbreviated — real lessons must be longer)

```ts
{
  id: 'js-advanced-closures',
  title: t('الـ Closures', 'Closures'),
  summary: t('إزاي الـ function بتفتكر الـ scope اللي اتعملت فيه حتى بعد ما يخلص.', 'How a function remembers the scope it was created in, even after that scope has finished.'),
  difficulty: 'intermediate',
  minutes: 15,
  prerequisites: ['js-advanced-scope'],
  objectives: [t('تفهم يعني إيه lexical environment', 'Understand what a lexical environment is')],
  sections: [
    sec('what', t('يعني إيه Closure؟', 'What is a closure?'), [
      p("بص، الـ Closure ببساطة بتحصل لما function تقدر تفتكر وتوصل للـ variables اللي كانت موجودة في الـ scope بتاعها حتى بعد ما الـ outer function تخلص execution.",
        "A closure is formed when a function keeps access to the variables of the scope it was created in, even after the outer function has finished executing."),
      code('javascript', `
        function makeCounter() {
          let count = 0;
          return () => ++count;
        }
        const next = makeCounter();
        console.log(next(), next());
      `, {
        notes: [[2, 'الـ `count` عايش في الـ lexical environment بتاع `makeCounter`.', '`count` lives in the lexical environment of `makeCounter`.']],
        output: '1 2',
      }),
      diagram(`
        flowchart LR
          A["makeCounter() call"] --> B["Lexical Environment: count = 0"]
          B --> C["returned arrow fn keeps a reference"]
      `),
      mistake('...', '...'),
    ]),
  ],
  quiz: [{ q: t('...', '...'), options: [t('...', '...'), t('...', '...')], answer: 0, explanation: t('...', '...'), difficulty: 'intermediate' }],
  exercises: [{
    title: t('...', '...'), difficulty: 'intermediate',
    requirements: [t('...', '...')], hints: [t('...', '...')], expected: t('...', '...'),
    solution: { lang: 'javascript', code: `...` }, explanation: t('...', '...'),
  }],
  interview: [{ q: t('...', '...'), a: t('...', '...'), level: 'junior', kind: 'concept', followUps: [t('...', '...')], mistakes: [t('...', '...')] }],
  related: ['js-advanced-scope', 'react'],
  realWorld: [t('...', '...')],
}
```

## Playgrounds

Use `playground({ html, css, js })` for HTML/CSS/DOM/JS topics where trying things live helps. It renders in a sandboxed
iframe; `console.log` output is shown under the preview. Keep them self-contained (no external network calls).

## Validate your work

```bash
npx tsx scripts/validate.ts <module-id> [<module-id> ...]
npx tsc --noEmit 2>&1 | grep "src/content/modules/<module-id>"
```

Both must be clean for your modules before you finish.
