/**
 * Content validator.
 *   npx tsx scripts/validate.ts            → validate every module file
 *   npx tsx scripts/validate.ts html css   → validate only these modules
 *
 * Checks: ids, bilingual completeness, Arabic actually in Arabic, quiz answers,
 * mermaid presence, and that every reference ([[id]], prerequisites, related)
 * resolves to a known lesson id or module id.
 */
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { modules } from '../src/content/curriculum';
import type { Block, Localized, ModuleContent } from '../src/content/types';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content', 'modules');
const only = process.argv.slice(2);
const moduleIds = new Set(modules.map((m) => m.id));

const errors: string[] = [];
const warnings: string[] = [];
const ARABIC = /[؀-ۿ]/;

function checkL(where: string, v: Localized | undefined, requireArabic = true) {
  if (!v || typeof v !== 'object') return errors.push(`${where}: missing localized value`);
  if (!v.ar?.trim()) errors.push(`${where}: empty Arabic text`);
  if (!v.en?.trim()) errors.push(`${where}: empty English text`);
  if (requireArabic && v.ar && !ARABIC.test(v.ar) && v.ar.length > 25)
    warnings.push(`${where}: Arabic text contains no Arabic letters`);
  if (v.en && ARABIC.test(v.en)) errors.push(`${where}: English text contains Arabic letters`);
}

const files = readdirSync(root).filter((f) => f.endsWith('.ts'));
const all: ModuleContent[] = [];
for (const f of files) {
  let mod: ModuleContent;
  try {
    mod = (await import(pathToFileURL(join(root, f)).href)).default as ModuleContent;
  } catch (e) {
    const id = f.replace(/\.ts$/, '');
    (only.length && !only.includes(id) ? warnings : errors).push(`${f}: failed to load — ${(e as Error).message.split('\n')[0]}`);
    continue;
  }
  if (!mod || !Array.isArray(mod.lessons)) {
    errors.push(`${f}: default export is not a ModuleContent`);
    continue;
  }
  if (`${mod.id}.ts` !== f) errors.push(`${f}: module id "${mod.id}" does not match file name`);
  if (!moduleIds.has(mod.id)) errors.push(`${f}: module id "${mod.id}" is not declared in curriculum.ts`);
  all.push(mod);
}

const lessonIds = new Map<string, string>();
for (const mod of all)
  for (const l of mod.lessons) {
    if (lessonIds.has(l.id)) errors.push(`duplicate lesson id ${l.id} (${mod.id} & ${lessonIds.get(l.id)})`);
    lessonIds.set(l.id, mod.id);
  }
const resolves = (id: string) => lessonIds.has(id) || moduleIds.has(id);

// Section names must be unique within a module: the sidebar and module page render one section per
// run of consecutive lessons sharing a group and key it by the group name, so a repeated name
// (e.g. "Advanced PHP" → "Databases" → "Advanced PHP") produces duplicate React keys.
for (const mod of all) {
  if (only.length && !only.includes(mod.id)) continue;
  for (const lang of ['en', 'ar'] as const) {
    const sections: string[] = [];
    for (const l of mod.lessons) {
      const name = l.group?.[lang] ?? '(no group)';
      if (sections[sections.length - 1] !== name) sections.push(name);
    }
    const seen = new Set<string>();
    for (const name of sections) {
      if (seen.has(name)) errors.push(`${mod.id}: duplicate section name "${name}" (${lang}) — rename one of the groups so each section name is unique within the module`);
      seen.add(name);
    }
  }
}

const LINK = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
function checkLinks(where: string, v?: Localized) {
  if (!v) return;
  for (const text of [v.ar, v.en])
    for (const m of text.matchAll(LINK))
      if (!resolves(m[1].trim())) errors.push(`${where}: broken link [[${m[1]}]]`);
}

function checkBlock(where: string, b: Block) {
  switch (b.type) {
    case 'p':
    case 'h':
      checkL(where, b.text);
      checkLinks(where, b.text);
      break;
    case 'list':
      if (!b.items.length) errors.push(`${where}: empty list`);
      b.items.forEach((it, i) => (checkL(`${where}[${i}]`, it), checkLinks(where, it)));
      break;
    case 'code':
      if (!b.code.trim()) errors.push(`${where}: empty code`);
      b.notes?.forEach((n, i) => checkL(`${where} note ${i}`, n.text));
      if (b.title) checkL(`${where} title`, b.title, false);
      break;
    case 'diagram': {
      const src = typeof b.source === 'string' ? [b.source] : [b.source.ar, b.source.en];
      for (const s of src)
        if (!/^\s*(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram|erDiagram|gantt|pie|journey|timeline|mindmap|block-beta|gitGraph|quadrantChart|C4Context|sankey-beta|architecture-beta|xychart-beta)/.test(s))
          errors.push(`${where}: diagram does not start with a mermaid diagram type`);
      if (b.caption) checkL(`${where} caption`, b.caption);
      break;
    }
    case 'table':
      b.rows.forEach((r, i) => {
        if (r.length !== b.head.length) errors.push(`${where}: row ${i} has ${r.length} cells, header has ${b.head.length}`);
      });
      break;
    case 'callout':
      checkL(where, b.text);
      checkLinks(where, b.text);
      break;
    case 'playground':
      if (!b.html && !b.js && !b.css) errors.push(`${where}: empty playground`);
      break;
  }
}

let lessonCount = 0;
for (const mod of all) {
  if (only.length && !only.includes(mod.id)) continue;
  if (mod.lessons.length < 2) warnings.push(`${mod.id}: only ${mod.lessons.length} lesson(s)`);
  for (const l of mod.lessons) {
    lessonCount++;
    const w = `${mod.id}/${l.id}`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(l.id)) errors.push(`${w}: id must be kebab-case`);
    if (!l.id.startsWith(mod.id + '-')) warnings.push(`${w}: lesson id should start with "${mod.id}-"`);
    checkL(`${w} title`, l.title, false);
    checkL(`${w} summary`, l.summary);
    if (l.group) checkL(`${w} group`, l.group, false);
    if (!l.objectives?.length) errors.push(`${w}: no objectives`);
    l.objectives?.forEach((o, i) => checkL(`${w} objective ${i}`, o));
    if (!l.sections?.length) errors.push(`${w}: no sections`);
    const secIds = new Set<string>();
    for (const s of l.sections ?? []) {
      if (secIds.has(s.id)) errors.push(`${w}: duplicate section id ${s.id}`);
      secIds.add(s.id);
      checkL(`${w}#${s.id} title`, s.title, false);
      s.blocks.forEach((b, i) => checkBlock(`${w}#${s.id}[${i}]`, b));
    }
    for (const r of [...(l.prerequisites ?? []), ...(l.related ?? [])])
      if (!resolves(r)) errors.push(`${w}: unknown prerequisite/related id "${r}"`);
    l.quiz?.forEach((q, i) => {
      checkL(`${w} quiz ${i}`, q.q);
      checkL(`${w} quiz ${i} explanation`, q.explanation);
      q.options.forEach((o, j) => typeof o === 'string' ? (!o.trim() && errors.push(`${w} quiz ${i} option ${j}: empty`)) : checkL(`${w} quiz ${i} option ${j}`, o, false));
      if (q.answer < 0 || q.answer >= q.options.length) errors.push(`${w} quiz ${i}: answer index out of range`);
    });
    l.exercises?.forEach((e, i) => {
      checkL(`${w} exercise ${i}`, e.title, false);
      e.requirements.forEach((r, j) => checkL(`${w} exercise ${i} req ${j}`, r));
      checkL(`${w} exercise ${i} explanation`, e.explanation);
    });
    l.interview?.forEach((q, i) => {
      checkL(`${w} interview ${i} q`, q.q);
      checkL(`${w} interview ${i} a`, q.a);
      checkLinks(`${w} interview ${i}`, q.a);
    });
  }
}

const present = new Set(all.map((m) => m.id));
const missing = modules.filter((m) => !present.has(m.id)).map((m) => m.id);
for (const w of warnings) console.warn('⚠ ', w);
for (const e of errors) console.error('✖ ', e);
console.log(`\n${all.length} module files, ${lessonCount} lessons checked, ${errors.length} errors, ${warnings.length} warnings.`);
if (!only.length && missing.length) console.log(`Modules without content yet: ${missing.join(', ')}`);
process.exit(errors.length ? 1 : 0);
