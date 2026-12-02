import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { CheckCircle2, ChevronDown, Circle, History, LayoutList, Search, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { groupedLessons, lessonById, lessonsOf, moduleById, stages } from '../../content';
import { useT } from '../../i18n/useT';
import { useApp } from '../../store/AppState';
import { useProgress } from '../../hooks/useProgress';
import { readJSON, writeJSON } from '../../lib/storage';
import { ModuleIcon } from '../common/ModuleIcon';
import { ProgressRing } from '../common/ProgressRing';

const EXPANDED_KEY = 'cwdg:sidebar-expanded';

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { tr, L, num, lang } = useT();
  const { completed, recent } = useApp();
  const progress = useProgress();
  const location = useLocation();
  const [filter, setFilter] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(readJSON<string[]>(EXPANDED_KEY, ['foundations', 'web'])));
  const [showRecent, setShowRecent] = useState(true);

  const activeLessonId = location.pathname.startsWith('/lesson/') ? decodeURIComponent(location.pathname.split('/')[2]) : undefined;
  const activeModuleId = activeLessonId ? lessonById.get(activeLessonId)?.module.id : location.pathname.startsWith('/module/') ? location.pathname.split('/')[2] : undefined;
  const activeStageId = activeModuleId ? moduleById.get(activeModuleId)?.stageId : undefined;

  // Always reveal the active lesson.
  useEffect(() => {
    if (!activeModuleId || !activeStageId) return;
    setExpanded((prev) => (prev.has(activeModuleId) && prev.has(activeStageId) ? prev : new Set([...prev, activeModuleId, activeStageId])));
  }, [activeModuleId, activeStageId]);

  useEffect(() => writeJSON(EXPANDED_KEY, [...expanded]), [expanded]);

  // Scrolling is scoped to this sidebar's own scroll area (the desktop sidebar and the
  // mobile drawer are separate instances) and never moves the page itself.
  const scrollRef = useRef<HTMLDivElement>(null);
  // 'nearest': minimal scroll · 'start': to the top · 'start-if-hidden': to the top only when not fully visible.
  const scrollToEl = (el: Element | null | undefined, mode: 'nearest' | 'start' | 'start-if-hidden') => {
    const box = scrollRef.current;
    if (!box || !el) return;
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    const bottom = top + el.getBoundingClientRect().height;
    const hidden = top < box.scrollTop || bottom > box.scrollTop + box.clientHeight;
    if (mode === 'start' || (mode === 'start-if-hidden' && hidden)) box.scrollTo({ top: Math.max(0, top - 8) });
    else if (mode === 'start-if-hidden') return;
    else if (top < box.scrollTop) box.scrollTo({ top: Math.max(0, top - 8) });
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTo({ top: bottom - box.clientHeight + 8 });
  };

  // Reveal the active lesson (or, on a module page, the module) only when it changes or the
  // sidebar mounts — not when the user expands or collapses another module, which must not
  // yank the scroll position back to the current item.
  const activeModulePage = !activeLessonId && location.pathname.startsWith('/module/') ? activeModuleId : undefined;
  const pendingLesson = useRef<string | undefined>(activeLessonId);
  const pendingModulePage = useRef<string | undefined>(activeModulePage);
  const pendingModule = useRef<string | undefined>(undefined);
  const lastLesson = useRef(activeLessonId);
  const lastModulePage = useRef(activeModulePage);
  if (lastLesson.current !== activeLessonId) {
    lastLesson.current = activeLessonId;
    pendingLesson.current = activeLessonId;
  }
  if (lastModulePage.current !== activeModulePage) {
    lastModulePage.current = activeModulePage;
    pendingModulePage.current = activeModulePage;
  }

  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    if (pendingModule.current) {
      const id = pendingModule.current;
      pendingModule.current = undefined;
      scrollToEl(box.querySelector(`[data-side-module="${CSS.escape(id)}"]`), 'start');
      return;
    }
    if (pendingLesson.current) {
      const el = box.querySelector(`[data-side-lesson="${CSS.escape(pendingLesson.current)}"]`);
      if (el) {
        pendingLesson.current = undefined;
        scrollToEl(el, 'nearest');
      }
    }
    if (pendingModulePage.current) {
      const el = box.querySelector(`[data-side-module="${CSS.escape(pendingModulePage.current)}"] > div`);
      if (el) {
        pendingModulePage.current = undefined;
        scrollToEl(el, 'start-if-hidden');
      }
    }
  });

  // Switching language re-wraps every title (different heights), so keep the item that
  // was at the top of the sidebar anchored at the same spot instead of keeping a raw scrollTop.
  const lastLang = useRef(lang);
  const langAnchor = useRef<{ key: string; offset: number } | null>(null);
  if (lastLang.current !== lang) {
    lastLang.current = lang;
    const box = scrollRef.current;
    if (box) {
      const top = box.getBoundingClientRect().top;
      const first = [...box.querySelectorAll<HTMLElement>('[data-side-lesson], [data-side-module]')].find((el) => el.getBoundingClientRect().bottom > top);
      if (first) {
        const key = first.dataset.sideLesson ? `[data-side-lesson="${CSS.escape(first.dataset.sideLesson)}"]` : `[data-side-module="${CSS.escape(first.dataset.sideModule!)}"]`;
        langAnchor.current = { key, offset: first.getBoundingClientRect().top - top };
      }
    }
  }
  useLayoutEffect(() => {
    const box = scrollRef.current;
    const a = langAnchor.current;
    if (!box || !a) return;
    langAnchor.current = null;
    const el = box.querySelector(a.key);
    if (el) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - a.offset;
  }, [lang]);

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Opening a module keeps that module in view (its header at the top of the sidebar).
  const toggleModule = (id: string) => {
    if (!expanded.has(id)) {
      pendingModule.current = id;
      pendingLesson.current = undefined;
    }
    toggle(id);
  };

  const q = filter.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!q) return null;
    const set = new Set<string>();
    for (const s of stages)
      for (const mid of s.moduleIds) {
        const m = moduleById.get(mid)!;
        const moduleHit = (m.title.ar + ' ' + m.title.en).toLowerCase().includes(q);
        for (const l of lessonsOf(mid))
          if (moduleHit || (l.title.ar + ' ' + l.title.en + ' ' + (l.group?.en ?? '') + ' ' + (l.group?.ar ?? '')).toLowerCase().includes(q)) set.add(l.id);
      }
    return set;
  }, [q]);

  const allIds = stages.flatMap((s) => [s.id, ...s.moduleIds]);
  const allOpen = allIds.every((id) => expanded.has(id));

  return (
    <nav className="flex h-full flex-col" aria-label={tr('curriculum')}>
      <div className="flex items-center gap-2 border-b border-line p-3">
        <div className="relative flex-1">
          <Search size={14} className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-subtle" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={tr('filterLessons')}
            className="w-full rounded-lg border border-line bg-sunk py-1.5 pe-2 ps-8 text-sm outline-none placeholder:text-subtle focus:border-accent"
          />
        </div>
        <button
          type="button"
          onClick={() => setExpanded(allOpen ? new Set() : new Set(allIds))}
          className="rounded-md p-1.5 text-subtle hover:bg-sunk hover:text-fg"
          title={allOpen ? tr('collapseAll') : tr('expandAll')}
          aria-label={allOpen ? tr('collapseAll') : tr('expandAll')}
        >
          {allOpen ? <ChevronsDownUp size={16} /> : <ChevronsUpDown size={16} />}
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain px-2 py-3">
        {stages.map((stage) => {
          const stageOpen = !!matches || expanded.has(stage.id);
          const visibleModules = stage.moduleIds.filter((mid) => !matches || lessonsOf(mid).some((l) => matches.has(l.id)));
          if (matches && !visibleModules.length) return null;
          return (
            <div key={stage.id} className="mb-2">
              <button
                type="button"
                onClick={() => toggle(stage.id)}
                aria-expanded={stageOpen}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-start text-[0.7rem] font-semibold uppercase tracking-wider text-subtle hover:text-fg"
              >
                <ChevronDown size={14} className={`shrink-0 transition ${stageOpen ? '' : '-rotate-90 rtl:rotate-90'}`} />
                <span className="flex-1 truncate">
                  {tr('stageOf', { n: num(stage.number) })} · {L(stage.title)}
                </span>
                <span className="font-mono normal-case">{Math.round(progress.stage(stage.id) * 100)}%</span>
              </button>
              {stageOpen &&
                visibleModules.map((mid) => {
                  const m = moduleById.get(mid)!;
                  const open = !!matches || expanded.has(mid);
                  const ratio = progress.module(mid);
                  const groups = groupedLessons(mid);
                  return (
                    <div key={mid} data-side-module={mid} className="mt-0.5">
                      <div className={`flex items-center rounded-lg ${activeModuleId === mid ? 'bg-sunk' : ''}`}>
                        <button
                          type="button"
                          onClick={() => toggleModule(mid)}
                          aria-expanded={open}
                          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-start text-sm hover:bg-sunk"
                        >
                          <ChevronDown size={14} aria-hidden="true" className={`shrink-0 text-subtle transition ${open ? '' : '-rotate-90 rtl:rotate-90'}`} />
                          <ModuleIcon name={m.icon} size={15} className={activeModuleId === mid ? 'text-accent-text' : 'text-subtle'} />
                          <span className="shrink-0 font-mono text-[0.7rem] text-subtle">{num(m.number)}</span>
                          <span className={`min-w-0 flex-1 truncate ${activeModuleId === mid ? 'font-semibold' : ''}`}>{L(m.title)}</span>
                          <ProgressRing value={ratio} size={16} />
                        </button>
                      </div>
                      {open && (
                        <div className="relative my-0.5 ms-[1.05rem] border-s border-line ps-2">
                          <Link
                            to={`/module/${mid}`}
                            onClick={onNavigate}
                            className={`flex items-center gap-2 rounded-md px-2 py-1 text-[0.8rem] ${location.pathname === `/module/${mid}` ? 'bg-accent-soft text-accent-text' : 'text-subtle hover:bg-sunk hover:text-fg'}`}
                          >
                            <LayoutList size={14} aria-hidden="true" className="shrink-0" />
                            <span className="min-w-0 truncate">{tr('moduleOverview')}</span>
                          </Link>
                          {groups.map((g) => (
                            <div key={g.key || 'default'}>
                              {g.group && <div className="mt-2 px-2 pb-0.5 text-[0.68rem] font-semibold uppercase tracking-wide text-subtle">{L(g.group)}</div>}
                              {g.lessons
                                .filter((l) => !matches || matches.has(l.id))
                                .map((l) => {
                                  const done = completed.has(l.id);
                                  return (
                                    <NavLink
                                      key={l.id}
                                      to={`/lesson/${l.id}`}
                                      data-side-lesson={l.id}
                                      onClick={onNavigate}
                                      className={({ isActive }) =>
                                        `group flex items-start gap-2 rounded-md px-2 py-1 text-[0.82rem] leading-snug transition ${
                                          isActive ? 'bg-accent-soft font-medium text-accent-text' : 'text-muted hover:bg-sunk hover:text-fg'
                                        }`
                                      }
                                    >
                                      {done ? (
                                        <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-accent-text" aria-label={tr('completed')} />
                                      ) : (
                                        <Circle size={14} className="mt-0.5 shrink-0 text-line-strong" />
                                      )}
                                      <span className="min-w-0">{L(l.title)}</span>
                                    </NavLink>
                                  );
                                })}
                            </div>
                          ))}
                          {groups.length === 0 && <div className="px-2 py-1 text-xs text-subtle">{tr('contentComing')}</div>}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          );
        })}

        {!matches && (
          <div className="mt-4 border-t border-line pt-3">
            <button type="button" onClick={() => setShowRecent((s) => !s)} className="flex w-full items-center gap-2 px-2 py-1 text-[0.7rem] font-semibold uppercase tracking-wider text-subtle hover:text-fg" aria-expanded={showRecent}>
              <History size={13} /> <span className="flex-1 text-start">{tr('recentlyViewed')}</span>
              <ChevronDown size={14} className={`transition ${showRecent ? '' : '-rotate-90 rtl:rotate-90'}`} />
            </button>
            {showRecent && (
              <div className="mt-1">
                {recent.length === 0 && <div className="px-2 py-1 text-xs text-subtle">{tr('noRecent')}</div>}
                {recent.slice(0, 6).map((id) => {
                  const r = lessonById.get(id);
                  if (!r) return null;
                  return (
                    <Link key={id} to={`/lesson/${id}`} onClick={onNavigate} className="block truncate rounded-md px-2 py-1 text-[0.82rem] text-muted hover:bg-sunk hover:text-fg">
                      {L(r.lesson.title)} <span className="text-subtle">· {L(r.module.title)}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
