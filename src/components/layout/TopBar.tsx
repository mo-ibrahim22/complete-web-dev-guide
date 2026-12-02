import { Link, NavLink } from 'react-router-dom';
import { Bookmark, GraduationCap, Info, Keyboard, Menu, Moon, Search, Settings, Sun, Mic } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { useApp } from '../../store/AppState';
import { useProgress } from '../../hooks/useProgress';
import { ProgressRing } from '../common/ProgressRing';
import { useUI } from './uiContext';

export function TopBar() {
  const { tr, num } = useT();
  const { lang, setLang, theme, setTheme } = useApp();
  const progress = useProgress();
  const ui = useUI();
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm lg:inline-flex ${isActive ? 'bg-sunk text-fg' : 'text-muted hover:bg-sunk hover:text-fg'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="flex h-14 items-center gap-2 px-3 lg:px-4">
        <button type="button" onClick={ui.toggleSidebar} className="rounded-lg p-2 text-muted hover:bg-sunk hover:text-fg lg:hidden" aria-label={tr('menu')}>
          <Menu size={19} />
        </button>
        <Link to="/" className="flex shrink-0 items-center gap-2 font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent font-mono text-[0.8rem] font-bold text-accent-fg">{'</>'}</span>
          <span className="hidden sm:inline">{tr('appShort')}</span>
        </Link>

        <button
          type="button"
          onClick={ui.openSearch}
          className="mx-2 hidden h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-sunk px-3 text-sm text-subtle transition hover:border-line-strong md:max-w-md lg:flex"
          aria-label={tr('search')}
        >
          <Search size={15} className="shrink-0" />
          <span className="truncate">{tr('search')}</span>
          <kbd className="ms-auto hidden shrink-0 rounded border border-line bg-elev px-1.5 font-mono text-[0.7rem] sm:inline" dir="ltr">
            {isMac ? '⌘' : 'Ctrl'} K
          </kbd>
        </button>

        <nav className="ms-auto flex items-center gap-0.5">
          {/* Below lg the search box would be squeezed to nothing, so it becomes an icon. */}
          <button type="button" onClick={ui.openSearch} className="rounded-lg p-2 text-muted hover:bg-sunk hover:text-fg lg:hidden" aria-label={tr('search')} title={tr('search')}>
            <Search size={18} />
          </button>
          <NavLink to="/interview" className={navCls}>
            <Mic size={15} /> {tr('interview')}
          </NavLink>
          <NavLink to="/bookmarks" className={navCls}>
            <Bookmark size={15} /> {tr('bookmarks')}
          </NavLink>
          <NavLink to="/about" className={navCls}>
            <Info size={15} /> {tr('about')}
          </NavLink>
          <NavLink to="/progress" className={({ isActive }) => `flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm ${isActive ? 'bg-sunk' : 'hover:bg-sunk'}`} title={tr('overall')}>
            <ProgressRing value={progress.overall} size={20} stroke={3} />
            <span className="hidden font-mono text-xs text-muted sm:inline">{num(Math.round(progress.overall * 100))}%</span>
          </NavLink>

          <div className="mx-1 flex rounded-lg border border-line p-0.5 text-xs" role="group" aria-label={tr('language')}>
            <button type="button" onClick={() => setLang('ar')} className={`rounded-md px-2 py-1 font-medium ${lang === 'ar' ? 'bg-accent text-accent-fg' : 'text-muted hover:text-fg'}`} lang="ar" aria-pressed={lang === 'ar'} aria-label="العربية">
              <span className="sm:hidden">ع</span>
              <span className="hidden sm:inline">العربية</span>
            </button>
            <button type="button" onClick={() => setLang('en')} className={`rounded-md px-2 py-1 font-medium ${lang === 'en' ? 'bg-accent text-accent-fg' : 'text-muted hover:text-fg'}`} lang="en" aria-pressed={lang === 'en'} aria-label="English">
              <span className="sm:hidden">EN</span>
              <span className="hidden sm:inline">English</span>
            </button>
          </div>

          <button type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="rounded-lg p-2 text-muted hover:bg-sunk hover:text-fg" aria-label={tr('theme')} title={tr('theme')}>
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button type="button" onClick={ui.openShortcuts} className="hidden rounded-lg p-2 text-muted hover:bg-sunk hover:text-fg md:block" aria-label={tr('shortcuts')} title={tr('shortcuts')}>
            <Keyboard size={17} />
          </button>
          <button type="button" onClick={ui.openPrefs} className="rounded-lg p-2 text-muted hover:bg-sunk hover:text-fg" aria-label={tr('settings')} title={tr('settings')}>
            <Settings size={17} />
          </button>
        </nav>
      </div>
      {/* mobile and tablet secondary nav */}
      <div className="flex gap-1 overflow-x-auto border-t border-line px-3 py-1 lg:hidden">
        <NavLink to="/" end className={({ isActive }) => `inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs ${isActive ? 'bg-sunk text-fg' : 'text-muted'}`}>
          <GraduationCap size={13} className="max-[22.5rem]:hidden" /> {tr('curriculum')}
        </NavLink>
        <NavLink to="/interview" className={({ isActive }) => `inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs ${isActive ? 'bg-sunk text-fg' : 'text-muted'}`}>
          <Mic size={13} className="max-[22.5rem]:hidden" /> {tr('interview')}
        </NavLink>
        <NavLink to="/bookmarks" className={({ isActive }) => `inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs ${isActive ? 'bg-sunk text-fg' : 'text-muted'}`}>
          <Bookmark size={13} className="max-[22.5rem]:hidden" /> {tr('bookmarks')}
        </NavLink>
        <NavLink to="/about" className={({ isActive }) => `inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs ${isActive ? 'bg-sunk text-fg' : 'text-muted'}`}>
          <Info size={13} className="max-[22.5rem]:hidden" /> {tr('about')}
        </NavLink>
      </div>
    </header>
  );
}
