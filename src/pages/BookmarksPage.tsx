import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookmarkX, Bookmark, Clock } from 'lucide-react';
import { lessonById } from '../content';
import { useT } from '../i18n/useT';
import { useApp } from '../store/AppState';
import { DifficultyBadge } from '../components/common/Badges';
import { ModuleIcon } from '../components/common/ModuleIcon';
import { ui } from '../i18n/ui';

export function BookmarksPage() {
  const { tr, L, num } = useT();
  const { bookmarks, toggleBookmark, completed } = useApp();
  useEffect(() => {
    document.title = `${L(ui.bookmarks)} · ${L(ui.appShort)}`;
  }, [L]);
  const refs = bookmarks.map((id) => lessonById.get(id)).filter((r) => !!r);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2 text-3xl font-bold">
        <Bookmark className="text-accent-text" /> {tr('bookmarks')}
      </h1>
      {refs.length === 0 && <p className="mt-8 rounded-xl border border-dashed border-line p-10 text-center text-subtle">{tr('noBookmarks')}</p>}
      <ul className="mt-6 space-y-2">
        {refs.map((r) => (
          <li key={r.lesson.id} className="flex items-start gap-3 rounded-xl border border-line bg-elev p-4">
            <ModuleIcon name={r.module.icon} size={18} className="mt-1 text-accent-text" />
            <Link to={`/lesson/${r.lesson.id}`} className="group min-w-0 flex-1">
              <div className="font-semibold group-hover:text-accent-text">
                {L(r.lesson.title)} {completed.has(r.lesson.id) && <span className="text-accent-text">✓</span>}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-subtle">
                <span>{L(r.module.title)}</span>
                <DifficultyBadge level={r.lesson.difficulty} />
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} /> {num(r.lesson.minutes)} {tr('minutes')}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-sm text-muted">{L(r.lesson.summary)}</p>
            </Link>
            <button type="button" onClick={() => toggleBookmark(r.lesson.id)} className="rounded-md p-1.5 text-subtle hover:bg-sunk hover:text-rose-500" aria-label={tr('remove')} title={tr('remove')}>
              <BookmarkX size={18} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
