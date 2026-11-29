import { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { TopBar } from './TopBar';
import { Sidebar } from './Sidebar';
import { UIContext } from './uiContext';
import { SearchDialog } from '../search/SearchDialog';
import { PreferencesDialog, ShortcutsDialog } from './Dialogs';
import { useHotkeys } from '../../hooks/useHotkeys';
import { useApp } from '../../store/AppState';
import { useT } from '../../i18n/useT';
import { useToast } from '../common/Toast';
import { lessonById, neighbours } from '../../content';
import { ui as uiStrings } from '../../i18n/ui';

export function Layout() {
  const { tr } = useT();
  const app = useApp();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Close the mobile drawer on navigation.
  useEffect(() => setSidebarOpen(false), [location.pathname]);

  const lessonId = location.pathname.startsWith('/lesson/') ? decodeURIComponent(location.pathname.split('/')[2]) : undefined;

  const controls = useMemo(
    () => ({
      openSearch: () => setSearchOpen(true),
      openPrefs: () => setPrefsOpen(true),
      openShortcuts: () => setShortcutsOpen(true),
      toggleSidebar: () => setSidebarOpen((s) => !s),
    }),
    [],
  );

  const toggleLang = useCallback(() => {
    const next = app.lang === 'ar' ? 'en' : 'ar';
    app.setLang(next);
    toast(uiStrings.langChanged[next]);
  }, [app, toast]);

  useHotkeys({
    'mod+k': () => setSearchOpen(true),
    '/': () => setSearchOpen(true),
    'shift+?': () => setShortcutsOpen(true),
    '?': () => setShortcutsOpen(true),
    'alt+l': toggleLang,
    'alt+t': () => app.setTheme(app.theme === 'dark' ? 'light' : 'dark'),
    j: () => {
      if (!lessonId) return;
      const { next } = neighbours(lessonId);
      if (next) navigate(`/lesson/${next.lesson.id}`);
    },
    k: () => {
      if (!lessonId) return;
      const { prev } = neighbours(lessonId);
      if (prev) navigate(`/lesson/${prev.lesson.id}`);
    },
    m: () => {
      if (!lessonId || !lessonById.has(lessonId)) return;
      const was = app.completed.has(lessonId);
      app.toggleCompleted(lessonId);
      toast(tr(was ? 'markedIncomplete' : 'markedComplete'));
    },
    b: () => {
      if (!lessonId || !lessonById.has(lessonId)) return;
      const was = app.bookmarks.includes(lessonId);
      app.toggleBookmark(lessonId);
      toast(tr(was ? 'removedBookmark' : 'addedBookmark'));
    },
  });

  return (
    <UIContext.Provider value={controls}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:bg-accent focus:px-3 focus:py-1 focus:text-accent-fg">
        Skip to content
      </a>
      <TopBar />
      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-72 shrink-0 border-e border-line bg-elev/40 lg:block">
          <Sidebar />
        </aside>
        {/* Mobile drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
            <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
            <div className="animate-fade-in absolute inset-y-0 start-0 flex w-[85vw] max-w-sm flex-col bg-elev shadow-2xl">
              <div className="flex items-center justify-between border-b border-line px-3 py-2">
                <span className="font-semibold">{tr('curriculum')}</span>
                <button type="button" onClick={() => setSidebarOpen(false)} className="rounded-md p-1.5 text-muted hover:bg-sunk" aria-label={tr('close')}>
                  <X size={18} />
                </button>
              </div>
              <div className="min-h-0 flex-1">
                <Sidebar onNavigate={() => setSidebarOpen(false)} />
              </div>
            </div>
          </div>
        )}
        <main id="main" className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <PreferencesDialog open={prefsOpen} onClose={() => setPrefsOpen(false)} />
      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </UIContext.Provider>
  );
}
