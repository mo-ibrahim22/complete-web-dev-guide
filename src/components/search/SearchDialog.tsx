import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CornerDownLeft, FileText, Search } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useT } from '../../i18n/useT';
import { highlighter, search, type SearchResult } from '../../lib/search';
import { RichText } from '../common/RichText';
import { DifficultyBadge } from '../common/Badges';
import { ModuleIcon } from '../common/ModuleIcon';

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { tr, L, lang, num } = useT();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query), 120);
    return () => clearTimeout(id);
  }, [query]);
  useEffect(() => {
    if (open) setActive(0);
  }, [open, debounced]);

  const results = useMemo(() => search(debounced, lang), [debounced, lang]);
  const hl = useMemo(() => highlighter(debounced), [debounced]);

  // group by stage → module, preserving rank order of first appearance
  const grouped = useMemo(() => {
    const map = new Map<string, { id: string; title: string; icon: string; stage: string; items: SearchResult[] }>();
    for (const r of results) {
      const key = r.ref.module.id;
      if (!map.has(key)) map.set(key, { id: key, title: L(r.ref.module.title), icon: r.ref.module.icon, stage: L(r.ref.stage.title), items: [] });
      map.get(key)!.items.push(r);
    }
    return [...map.values()];
  }, [results, L]);
  const flat = grouped.flatMap((g) => g.items);

  const go = (r: SearchResult) => {
    navigate(`/lesson/${r.ref.lesson.id}${r.section ? `#${r.section.id}` : ''}`);
    onClose();
    setQuery('');
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(flat.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter' && flat[active]) {
      e.preventDefault();
      go(flat[active]);
    }
  };

  useEffect(() => {
    list.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  let idx = -1;
  return (
    <Modal open={open} onClose={onClose} wide top>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={18} className="text-subtle" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKey}
          placeholder={tr('searchPlaceholder')}
          aria-label={tr('search')}
          className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-subtle"
        />
        <kbd className="rounded border border-line px-1.5 py-0.5 text-[0.7rem] text-subtle">Esc</kbd>
      </div>
      <div ref={list} className="flex-1 overflow-y-auto p-2">
        {debounced && results.length === 0 && <div className="p-8 text-center text-sm text-subtle">{tr('noResults')}</div>}
        {debounced && results.length > 0 && <div className="px-2 pb-1 text-xs text-subtle">{tr('resultsCount', { n: num(results.length) })}</div>}
        {grouped.map((g) => (
          <div key={g.id} className="mb-2">
            <div className="flex items-center gap-1.5 px-2 py-1 text-[0.72rem] font-semibold uppercase tracking-wide text-subtle">
              <ModuleIcon name={g.icon} size={13} /> {g.title} <span className="font-normal normal-case">· {g.stage}</span>
            </div>
            {g.items.map((r) => {
              idx++;
              const i = idx;
              return (
                <button
                  key={r.ref.lesson.id}
                  type="button"
                  data-idx={i}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(r)}
                  className={`flex w-full items-start gap-3 rounded-lg px-3 py-2 text-start ${active === i ? 'bg-accent-soft' : 'hover:bg-sunk'}`}
                >
                  <FileText size={16} className="mt-1 shrink-0 text-subtle" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">
                        <RichText text={L(r.ref.lesson.title)} highlight={hl} />
                      </span>
                      <DifficultyBadge level={r.ref.lesson.difficulty} />
                    </div>
                    {r.section && (
                      <div className="text-xs text-accent-text">
                        # <RichText text={r.section.text} highlight={hl} />
                      </div>
                    )}
                    {r.snippet && (
                      <div className="mt-0.5 line-clamp-2 text-[0.8rem] text-muted">
                        <RichText text={r.snippet} highlight={hl} />
                      </div>
                    )}
                  </div>
                  {active === i && <CornerDownLeft size={14} className="mt-1 shrink-0 text-subtle" />}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="border-t border-line px-4 py-2 text-[0.72rem] text-subtle">{tr('searchHint')}</div>
    </Modal>
  );
}
