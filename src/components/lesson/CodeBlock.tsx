import { useMemo, useState } from 'react';
import { Check, Copy, Terminal, ListOrdered } from 'lucide-react';
import type { CodeLang, CodeNote, Localized } from '../../content/types';
import { highlightLines, langLabel } from '../../lib/highlight';
import { useT } from '../../i18n/useT';
import { RichText } from '../common/RichText';
import { copyText } from '../../lib/clipboard';

interface Props {
  lang: CodeLang;
  code: string;
  title?: Localized;
  notes?: CodeNote[];
  output?: string;
  compact?: boolean;
}

function parseRange(line: string): number[] {
  const [a, b] = line.split('-').map((n) => parseInt(n, 10));
  if (Number.isNaN(a)) return [];
  if (Number.isNaN(b)) return [a];
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

export function CodeBlock({ lang, code, title, notes, output, compact }: Props) {
  const { tr, L } = useT();
  const [copied, setCopied] = useState(false);
  const [activeNote, setActiveNote] = useState<number | null>(null);
  const lines = useMemo(() => highlightLines(code, lang), [code, lang]);
  const noted = useMemo(() => {
    const set = new Set<number>();
    const list = activeNote === null ? notes ?? [] : [notes![activeNote]];
    list.forEach((n) => parseRange(n.line).forEach((l) => set.add(l)));
    return set;
  }, [notes, activeNote]);

  const onCopy = async () => {
    if (await copyText(code)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <figure className="my-6 overflow-hidden rounded-xl border border-line bg-[var(--code-bg)] shadow-[var(--shadow)]">
      <figcaption className="flex items-center gap-2 border-b border-line bg-sunk/60 px-3 py-1.5 text-xs">
        <span className="rounded bg-accent-soft px-1.5 py-0.5 font-mono font-medium text-accent-text">{langLabel[lang]}</span>
        {title && <span className="truncate text-muted">{L(title)}</span>}
        <button
          type="button"
          onClick={onCopy}
          className="ms-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-muted transition hover:bg-elev hover:text-fg"
          aria-label={tr('copy')}
        >
          {copied ? <Check size={14} className="text-accent-text" /> : <Copy size={14} />}
          <span>{copied ? tr('copied') : tr('copy')}</span>
        </button>
      </figcaption>
      <pre className={`overflow-x-auto py-3 font-mono text-[0.84rem] leading-[1.6] ${compact ? 'max-h-80' : ''}`}>
        <code className="hljs code-lines block min-w-max">
          {lines.map((html, i) => (
            <span
              key={i}
              className={`code-line ${noted.has(i + 1) && notes?.length ? 'is-noted' : ''}`}
              dangerouslySetInnerHTML={{ __html: html || ' ' }}
            />
          ))}
        </code>
      </pre>
      {output !== undefined && (
        <div className="border-t border-line">
          <div className="flex items-center gap-1.5 px-3 pt-2 text-xs font-medium text-subtle">
            <Terminal size={13} /> {tr('output')}
          </div>
          <pre className="overflow-x-auto px-4 pb-3 pt-1 font-mono text-[0.82rem] leading-relaxed text-accent-text">{output}</pre>
        </div>
      )}
      {notes && notes.length > 0 && (
        <div className="border-t border-line bg-elev/50 px-3 py-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-subtle">
            <ListOrdered size={13} /> {tr('lineNotes')}
          </div>
          <ul className="space-y-1">
            {notes.map((n, i) => (
              <li key={i}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveNote(i)}
                  onMouseLeave={() => setActiveNote(null)}
                  onFocus={() => setActiveNote(i)}
                  onBlur={() => setActiveNote(null)}
                  className="flex w-full items-start gap-2 rounded-md px-1.5 py-1 text-start text-sm transition hover:bg-sunk"
                >
                  <span className="mt-0.5 shrink-0 rounded bg-sunk px-1.5 font-mono text-[0.72rem] text-accent-text" dir="ltr">
                    {tr('line')} {n.line}
                  </span>
                  <span className="leading-relaxed text-muted">
                    <RichText text={L(n.text)} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </figure>
  );
}
