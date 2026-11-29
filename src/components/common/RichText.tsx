import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { resolveRef } from '../../content';
import { useT } from '../../i18n/useT';

/**
 * Renders inline formatting used in lesson text:
 *   `code`  **bold**  *italic*  [[lesson-or-module-id]]  [[id|label]]
 */
const TOKEN = /(`[^`]+`|\*\*[^*]+\*\*|\[\[[^\]]+\]\]|\*[^*\s][^*]*\*)/g;

export function RichText({ text, highlight }: { text: string; highlight?: RegExp }) {
  const { L } = useT();
  const parts = text.split(TOKEN);
  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null;
        if (part.startsWith('`') && part.endsWith('`') && part.length > 1)
          return (
            <code key={i} className="inline-code" dir="ltr">
              {part.slice(1, -1)}
            </code>
          );
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
          return <strong key={i}>{mark(part.slice(2, -2), highlight)}</strong>;
        if (part.startsWith('[[') && part.endsWith(']]')) {
          const [id, label] = part.slice(2, -2).split('|').map((s) => s.trim());
          const r = resolveRef(id);
          if (!r) return <span key={i}>{label ?? id}</span>;
          const title = r.kind === 'lesson' ? L(r.ref.lesson.title) : L(r.module.title);
          return (
            <Link key={i} to={r.path} className="xref">
              {label ?? title}
            </Link>
          );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2)
          return <em key={i}>{mark(part.slice(1, -1), highlight)}</em>;
        return <Fragment key={i}>{mark(part, highlight)}</Fragment>;
      })}
    </>
  );
}

function mark(text: string, re?: RegExp): ReactNode {
  if (!re) return text;
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index === undefined || !m[0]) continue;
    out.push(text.slice(last, m.index));
    out.push(
      <mark key={m.index} className="hit">
        {m[0]}
      </mark>,
    );
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

/** Strips inline markup — used for search indexing and plain-text contexts. */
export function plain(text: string): string {
  return text
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, (_, id: string) => id.replace(/-/g, ' '))
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1');
}
