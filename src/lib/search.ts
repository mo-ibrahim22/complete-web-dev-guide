import { orderedLessons, type LessonRef } from '../content';
import type { Block, Lang } from '../content/types';
import { plain } from '../components/common/RichText';

interface Doc {
  ref: LessonRef;
  title: string;
  module: string;
  headings: { id: string; text: string }[];
  body: string;
}

const cache = new Map<Lang, Doc[]>();

function blockText(b: Block, lang: Lang): string {
  switch (b.type) {
    case 'p':
    case 'h':
    case 'callout':
      return plain(b.text[lang]);
    case 'list':
      return b.items.map((i) => plain(i[lang])).join(' ');
    case 'code':
      return (b.title?.[lang] ?? '') + ' ' + b.code.slice(0, 400);
    case 'table':
      return [...b.head, ...b.rows.flat()].map((c) => (typeof c === 'string' ? c : c[lang])).join(' ');
    default:
      return '';
  }
}

/** Builds (once per language) a lightweight full-text index of every lesson. */
function index(lang: Lang): Doc[] {
  const hit = cache.get(lang);
  if (hit) return hit;
  const docs = orderedLessons.map((ref): Doc => {
    const l = ref.lesson;
    return {
      ref,
      title: l.title[lang],
      module: ref.module.title[lang],
      headings: l.sections.map((s) => ({ id: s.id, text: s.title[lang] })),
      body: [
        l.summary[lang],
        ...l.objectives.map((o) => o[lang]),
        ...l.sections.flatMap((s) => s.blocks.map((b) => blockText(b, lang))),
        ...(l.interview ?? []).map((q) => q.q[lang]),
      ]
        .join(' ')
        .replace(/\s+/g, ' '),
    };
  });
  cache.set(lang, docs);
  return docs;
}

export interface SearchResult {
  ref: LessonRef;
  score: number;
  /** Heading that matched, used to deep-link into the lesson. */
  section?: { id: string; text: string };
  snippet?: string;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '') // Arabic diacritics + tatweel
    .replace(/[إأآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');

export function tokenize(query: string): string[] {
  return norm(query)
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 || /[^\x00-\x7F]/.test(t));
}

/** Language-aware search. Searches the active language first, falls back to the other. */
export function search(query: string, lang: Lang, limit = 40): SearchResult[] {
  const terms = tokenize(query);
  if (!terms.length) return [];
  const other: Lang = lang === 'ar' ? 'en' : 'ar';
  const primary = index(lang);
  const secondary = index(other);
  const results: SearchResult[] = [];

  primary.forEach((doc, i) => {
    const alt = secondary[i];
    const title = norm(doc.title) + ' ' + norm(alt.title);
    const moduleName = norm(doc.module) + ' ' + norm(alt.module);
    const body = norm(doc.body);
    const altBody = norm(alt.body);
    let score = 0;
    let section: SearchResult['section'];
    let allFound = true;
    for (const term of terms) {
      let s = 0;
      if (title.includes(term)) s += title.startsWith(term) ? 14 : 10;
      if (moduleName.includes(term)) s += 5;
      const heading = doc.headings.find((h) => norm(h.text).includes(term));
      if (heading) {
        s += 6;
        section ??= heading;
      }
      if (body.includes(term)) s += 2 + Math.min(4, body.split(term).length - 2);
      else if (altBody.includes(term)) s += 1;
      if (!s) allFound = false;
      score += s;
    }
    if (!allFound || !score) return;
    results.push({ ref: doc.ref, score, section, snippet: snippet(doc.body, terms) });
  });

  return results.sort((a, b) => b.score - a.score || a.ref.index - b.ref.index).slice(0, limit);
}

function snippet(body: string, terms: string[]): string | undefined {
  const lower = norm(body);
  for (const term of terms) {
    const at = lower.indexOf(term);
    if (at >= 0) {
      const start = Math.max(0, at - 60);
      return (start ? '…' : '') + body.slice(start, at + 110).trim() + '…';
    }
  }
  return undefined;
}

/** Regex that highlights the query terms in rendered text. */
export function highlighter(query: string): RegExp | undefined {
  const terms = query
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return terms.length ? new RegExp(`(${terms.join('|')})`, 'gi') : undefined;
}
