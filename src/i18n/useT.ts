import { useCallback } from 'react';
import { useApp } from '../store/AppState';
import type { Localized } from '../content/types';
import { ui, type UIKey } from './ui';

/** Localization hook: `tr` for interface keys, `L` for content values. */
export function useT() {
  const { lang } = useApp();
  const tr = useCallback(
    (key: UIKey, vars?: Record<string, string | number>) => {
      let s: string = ui[key][lang];
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
      return s;
    },
    [lang],
  );
  const L = useCallback((v: Localized | string | undefined) => (v === undefined ? '' : typeof v === 'string' ? v : v[lang]), [lang]);
  const num = useCallback((n: number) => n.toLocaleString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US'), [lang]);
  return { tr, L, num, lang, dir: lang === 'ar' ? 'rtl' : 'ltr' } as const;
}
