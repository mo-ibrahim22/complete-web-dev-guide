/**
 * Small authoring helpers that keep module files terse and readable.
 * Every helper takes the Egyptian Arabic text FIRST and the English text SECOND.
 */
import type { Block, CodeLang, CodeNote, Localized, Section } from './types';

/** Localized string: t(arabic, english). */
export const t = (ar: string, en: string): Localized => ({ ar, en });

/** Removes common indentation and surrounding blank lines from a code snippet. */
export function dedent(src: string): string {
  const lines = src.replace(/\t/g, '  ').split('\n');
  while (lines.length && lines[0].trim() === '') lines.shift();
  while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
  const indent = Math.min(
    ...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length),
  );
  return lines.map((l) => l.slice(Number.isFinite(indent) ? indent : 0)).join('\n');
}

export const p = (ar: string, en: string): Block => ({ type: 'p', text: t(ar, en) });
export const h = (ar: string, en: string): Block => ({ type: 'h', text: t(ar, en) });

/** Bullet list: ul([ar, en], [ar, en], ...) */
export const ul = (...items: [string, string][]): Block => ({
  type: 'list',
  items: items.map(([ar, en]) => t(ar, en)),
});
/** Numbered list (steps). */
export const ol = (...items: [string, string][]): Block => ({
  type: 'list',
  ordered: true,
  items: items.map(([ar, en]) => t(ar, en)),
});

export interface CodeOptions {
  title?: Localized;
  /** [line, arabic, english] tuples. */
  notes?: [string | number, string, string][];
  output?: string;
}

export const code = (lang: CodeLang, src: string, opts: CodeOptions = {}): Block => ({
  type: 'code',
  lang,
  code: dedent(src),
  title: opts.title,
  notes: opts.notes?.map(([line, ar, en]): CodeNote => ({ line: String(line), text: t(ar, en) })),
  output: opts.output !== undefined ? dedent(opts.output) : undefined,
});

/** Mermaid diagram. Pass a string, or t(arSource, enSource) for translated labels. */
export const diagram = (source: string | Localized, caption?: Localized): Block => ({
  type: 'diagram',
  source: typeof source === 'string' ? dedent(source) : t(dedent(source.ar), dedent(source.en)),
  caption,
});

/** Table: cells are plain strings (shared) or t(ar, en). */
export const table = (head: (string | Localized)[], ...rows: (string | Localized)[][]): Block => ({
  type: 'table',
  head,
  rows,
});

export const tip = (ar: string, en: string): Block => ({ type: 'callout', kind: 'tip', text: t(ar, en) });
export const info = (ar: string, en: string): Block => ({ type: 'callout', kind: 'info', text: t(ar, en) });
export const warn = (ar: string, en: string): Block => ({ type: 'callout', kind: 'warning', text: t(ar, en) });
export const mistake = (ar: string, en: string): Block => ({ type: 'callout', kind: 'mistake', text: t(ar, en) });
export const best = (ar: string, en: string): Block => ({ type: 'callout', kind: 'best', text: t(ar, en) });
/** Version-specific note, e.g. "Angular 17+" or "PHP 8.1+". */
export const version = (ar: string, en: string): Block => ({ type: 'callout', kind: 'version', text: t(ar, en) });

export const playground = (opts: { html?: string; css?: string; js?: string; title?: Localized }): Block => ({
  type: 'playground',
  html: opts.html !== undefined ? dedent(opts.html) : undefined,
  css: opts.css !== undefined ? dedent(opts.css) : undefined,
  js: opts.js !== undefined ? dedent(opts.js) : undefined,
  title: opts.title,
});

/** Section: sec(id, t(ar, en), [blocks...]) */
export const sec = (id: string, title: Localized, blocks: Block[]): Section => ({ id, title, blocks });
