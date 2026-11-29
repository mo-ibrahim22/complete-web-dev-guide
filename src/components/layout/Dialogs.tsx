import { useState } from 'react';
import { Modal } from '../common/Modal';
import { useT } from '../../i18n/useT';
import { useApp, type FontSize, type Theme } from '../../store/AppState';
import { useToast } from '../common/Toast';
import type { Lang } from '../../content/types';
import type { UIKey } from '../../i18n/ui';

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div>
      <div className="mb-1.5 text-sm font-medium">{label}</div>
      <div className="flex rounded-lg border border-line p-0.5" role="group" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.v}
            type="button"
            onClick={() => onChange(o.v)}
            aria-pressed={value === o.v}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm ${value === o.v ? 'bg-accent font-semibold text-accent-fg' : 'text-muted hover:text-fg'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PreferencesDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { tr } = useT();
  const app = useApp();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title={tr('settings')}>
      <div className="space-y-5 overflow-y-auto p-5">
        <Segmented<Lang> label={tr('language')} value={app.lang} onChange={app.setLang} options={[{ v: 'ar', label: 'العربية' }, { v: 'en', label: 'English' }]} />
        <Segmented<Theme> label={tr('theme')} value={app.theme} onChange={app.setTheme} options={[{ v: 'dark', label: tr('dark') }, { v: 'light', label: tr('light') }]} />
        <Segmented<FontSize>
          label={tr('fontSize')}
          value={app.fontSize}
          onChange={app.setFontSize}
          options={[{ v: 'sm', label: tr('small') }, { v: 'md', label: tr('medium') }, { v: 'lg', label: tr('large') }]}
        />
        <div className="border-t border-line pt-4">
          {!confirming ? (
            <button type="button" onClick={() => setConfirming(true)} className="rounded-lg border border-rose-500/50 px-3 py-1.5 text-sm text-rose-500 hover:bg-rose-500/10">
              {tr('resetProgress')}
            </button>
          ) : (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/5 p-3 text-sm">
              <p>{tr('resetConfirm')}</p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    app.resetProgress();
                    setConfirming(false);
                    toast(tr('progressReset'));
                  }}
                  className="rounded-lg bg-rose-500 px-3 py-1.5 font-semibold text-white"
                >
                  {tr('confirm')}
                </button>
                <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-line px-3 py-1.5">
                  {tr('cancel')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

const shortcuts: [string[], UIKey][] = [
  [['Ctrl/⌘', 'K'], 'scOpenSearch'],
  [['/'], 'scOpenSearch'],
  [['J'], 'scPrevNext'],
  [['K'], 'scPrevNext'],
  [['M'], 'scComplete'],
  [['B'], 'scBookmark'],
  [['Alt', 'L'], 'scToggleLang'],
  [['Alt', 'T'], 'scToggleTheme'],
  [['?'], 'scHelp'],
];

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { tr, lang } = useT();
  return (
    <Modal open={open} onClose={onClose} title={tr('shortcuts')}>
      <ul className="divide-y divide-line p-2">
        {shortcuts.map(([keys, label], i) => (
          <li key={i} className="flex items-center justify-between px-3 py-2 text-sm">
            <span className="text-muted">
              {tr(label)}
              {keys[0] === 'J' && (lang === 'ar' ? ' (اللي بعده)' : ' (next)')}
              {keys[0] === 'K' && (lang === 'ar' ? ' (السابق)' : ' (previous)')}
            </span>
            <span className="flex gap-1" dir="ltr">
              {keys.map((k) => (
                <kbd key={k} className="rounded border border-line bg-sunk px-1.5 py-0.5 font-mono text-xs">
                  {k}
                </kbd>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
