import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Lang } from '../content/types';
import { readJSON, writeJSON } from '../lib/storage';

export type Theme = 'dark' | 'light';
export type FontSize = 'sm' | 'md' | 'lg';

interface Prefs {
  lang: Lang;
  theme: Theme;
  fontSize: FontSize;
}

interface QuizResult {
  score: number;
  total: number;
  at: number;
}

interface AppState extends Prefs {
  setLang: (l: Lang) => void;
  setTheme: (t: Theme) => void;
  setFontSize: (f: FontSize) => void;
  completed: Set<string>;
  toggleCompleted: (id: string) => void;
  bookmarks: string[];
  toggleBookmark: (id: string) => void;
  recent: string[];
  pushRecent: (id: string) => void;
  quizResults: Record<string, QuizResult>;
  saveQuizResult: (lessonId: string, score: number, total: number) => void;
  resetProgress: () => void;
}

const KEYS = {
  prefs: 'cwdg:prefs',
  completed: 'cwdg:completed',
  bookmarks: 'cwdg:bookmarks',
  recent: 'cwdg:recent',
  quiz: 'cwdg:quiz',
};

const defaultPrefs: Prefs = { lang: 'ar', theme: 'dark', fontSize: 'md' };

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(() => ({ ...defaultPrefs, ...readJSON<Partial<Prefs>>(KEYS.prefs, {}) }));
  const [completed, setCompleted] = useState<Set<string>>(() => new Set(readJSON<string[]>(KEYS.completed, [])));
  const [bookmarks, setBookmarks] = useState<string[]>(() => readJSON<string[]>(KEYS.bookmarks, []));
  const [recent, setRecent] = useState<string[]>(() => readJSON<string[]>(KEYS.recent, []));
  const [quizResults, setQuizResults] = useState<Record<string, QuizResult>>(() => readJSON(KEYS.quiz, {}));

  // Apply language + direction + theme to <html> instantly (no reload).
  useEffect(() => {
    const root = document.documentElement;
    root.lang = prefs.lang === 'ar' ? 'ar-EG' : 'en';
    root.dir = prefs.lang === 'ar' ? 'rtl' : 'ltr';
    root.classList.toggle('dark', prefs.theme === 'dark');
    root.dataset.font = prefs.fontSize;
    writeJSON(KEYS.prefs, prefs);
  }, [prefs]);

  useEffect(() => writeJSON(KEYS.completed, [...completed]), [completed]);
  useEffect(() => writeJSON(KEYS.bookmarks, bookmarks), [bookmarks]);
  useEffect(() => writeJSON(KEYS.recent, recent), [recent]);
  useEffect(() => writeJSON(KEYS.quiz, quizResults), [quizResults]);

  const toggleCompleted = useCallback((id: string) => {
    setCompleted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleBookmark = useCallback((id: string) => {
    setBookmarks((prev) => (prev.includes(id) ? prev.filter((b) => b !== id) : [id, ...prev]));
  }, []);

  const pushRecent = useCallback((id: string) => {
    setRecent((prev) => (prev[0] === id ? prev : [id, ...prev.filter((r) => r !== id)].slice(0, 12)));
  }, []);

  const saveQuizResult = useCallback((lessonId: string, score: number, total: number) => {
    setQuizResults((prev) => ({ ...prev, [lessonId]: { score, total, at: Date.now() } }));
  }, []);

  const resetProgress = useCallback(() => {
    setCompleted(new Set());
    setQuizResults({});
    setRecent([]);
  }, []);

  const value = useMemo<AppState>(
    () => ({
      ...prefs,
      setLang: (lang) => setPrefs((p) => ({ ...p, lang })),
      setTheme: (theme) => setPrefs((p) => ({ ...p, theme })),
      setFontSize: (fontSize) => setPrefs((p) => ({ ...p, fontSize })),
      completed,
      toggleCompleted,
      bookmarks,
      toggleBookmark,
      recent,
      pushRecent,
      quizResults,
      saveQuizResult,
      resetProgress,
    }),
    [prefs, completed, toggleCompleted, bookmarks, toggleBookmark, recent, pushRecent, quizResults, saveQuizResult, resetProgress],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppStateProvider');
  return v;
}
