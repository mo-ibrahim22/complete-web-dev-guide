import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw, FlaskConical } from 'lucide-react';
import type { Localized } from '../../content/types';
import { useT } from '../../i18n/useT';
import { useApp } from '../../store/AppState';

type Tab = 'html' | 'css' | 'js';
interface LogLine {
  level: 'log' | 'warn' | 'error' | 'info';
  text: string;
}

/** Live HTML/CSS/JS editor rendered in a sandboxed iframe with a captured console. */
export function Playground(props: { html?: string; css?: string; js?: string; title?: Localized }) {
  const { tr, L } = useT();
  const { theme } = useApp();
  const initial = useMemo(() => ({ html: props.html ?? '', css: props.css ?? '', js: props.js ?? '' }), [props.html, props.css, props.js]);
  const tabs = (['html', 'css', 'js'] as Tab[]).filter((t) => initial[t] || t === 'html' || t === 'js');
  const [files, setFiles] = useState(initial);
  const [tab, setTab] = useState<Tab>(initial.html ? 'html' : initial.js ? 'js' : 'css');
  const [doc, setDoc] = useState('');
  const [logs, setLogs] = useState<LogLine[]>([]);
  const channel = 'pg' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const frame = useRef<HTMLIFrameElement>(null);
  const hasVisual = !!initial.html || !!initial.css;

  // Defaults live in the first cascade layer so any user CSS (layered or not) overrides them.
  const build = useCallback(
    (f: typeof files) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>@layer pg-defaults{body{font-family:system-ui,sans-serif;margin:0.75rem;color:${theme === 'dark' ? '#e6e8ee' : '#14171f'};background:${theme === 'dark' ? '#12151c' : '#ffffff'}}}${f.css}</style>
<script>(function(){var C='${channel}';function s(v){try{if(v instanceof Error)return v.name+': '+v.message;if(typeof v==='object'&&v!==null)return JSON.stringify(v,null,0);return String(v)}catch(e){return String(v)}}
['log','info','warn','error'].forEach(function(l){var o=console[l];console[l]=function(){var a=[].slice.call(arguments);parent.postMessage({c:C,l:l,t:a.map(s).join(' ')},'*');o.apply(console,a)}});
window.addEventListener('error',function(e){parent.postMessage({c:C,l:'error',t:'Uncaught '+e.message},'*')});
window.addEventListener('unhandledrejection',function(e){parent.postMessage({c:C,l:'error',t:'Unhandled rejection: '+s(e.reason)},'*')});})()</script>
</head><body>${f.html}<script>${f.js.replace(/<\/script/gi, '<\\/script')}</script></body></html>`,
    [channel, theme],
  );

  const run = useCallback(() => {
    setLogs([]);
    setDoc(build(files));
  }, [build, files]);

  // initial run & re-run on theme change
  useEffect(() => {
    setLogs([]);
    setDoc(build(files));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.data?.c !== channel) return;
      setLogs((prev) => [...prev, { level: e.data.l, text: e.data.t }].slice(-200));
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [channel]);

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      run();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const { selectionStart: s, selectionEnd: en, value } = ta;
      const next = value.slice(0, s) + '  ' + value.slice(en);
      setFiles((f) => ({ ...f, [tab]: next }));
      requestAnimationFrame(() => ta.setSelectionRange(s + 2, s + 2));
    }
    e.stopPropagation();
  };

  return (
    <div className="my-6 overflow-hidden rounded-xl border border-line bg-elev shadow-[var(--shadow)]">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-sunk/60 px-3 py-2">
        <FlaskConical size={15} className="text-accent-text" />
        <span className="text-sm font-medium">{props.title ? L(props.title) : tr('playground')}</span>
        <div className="ms-auto flex items-center gap-1.5">
          <button type="button" onClick={() => { setFiles(initial); setLogs([]); setDoc(build(initial)); }} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted hover:bg-elev hover:text-fg">
            <RotateCcw size={13} /> {tr('reset')}
          </button>
          <button type="button" onClick={run} className="inline-flex items-center gap-1 rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-accent-fg hover:opacity-90" title="Ctrl/⌘ + Enter">
            <Play size={13} /> {tr('run')}
          </button>
        </div>
      </div>
      <div className={`grid ${hasVisual ? 'lg:grid-cols-2' : ''}`} dir="ltr">
        <div className="flex min-w-0 flex-col border-line lg:border-e">
          <div className="flex border-b border-line text-xs">
            {tabs.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-3 py-1.5 font-mono uppercase transition ${tab === t ? 'border-b-2 border-accent text-fg' : 'text-subtle hover:text-fg'}`}
              >
                {t}
              </button>
            ))}
          </div>
          <textarea
            value={files[tab]}
            onChange={(e) => setFiles((f) => ({ ...f, [tab]: e.target.value }))}
            onKeyDown={onKey}
            spellCheck={false}
            aria-label={`${tab} editor`}
            className="min-h-56 w-full flex-1 resize-y bg-[var(--code-bg)] p-3 font-mono text-[0.82rem] leading-relaxed text-[var(--code-fg)] outline-none"
          />
        </div>
        <div className="flex min-w-0 flex-col">
          {hasVisual && (
            <>
              <div className="border-b border-line px-3 py-1.5 text-xs text-subtle">{tr('preview')}</div>
              <iframe ref={frame} title={tr('preview')} sandbox="allow-scripts allow-modals" srcDoc={doc} className="min-h-56 w-full flex-1 bg-white dark:bg-[#12151c]" />
            </>
          )}
          {!hasVisual && <iframe ref={frame} title="runner" sandbox="allow-scripts" srcDoc={doc} className="hidden" />}
          <div className={`border-t border-line bg-[var(--code-bg)] ${hasVisual ? 'max-h-40' : 'min-h-32 max-h-72'} overflow-auto`}>
            <div className="sticky top-0 bg-[var(--code-bg)] px-3 py-1 text-xs text-subtle">{tr('console')}</div>
            <div className="px-3 pb-2 font-mono text-[0.8rem]">
              {logs.length === 0 && <div className="text-subtle">—</div>}
              {logs.map((l, i) => (
                <div key={i} className={`whitespace-pre-wrap border-b border-line/50 py-0.5 ${l.level === 'error' ? 'text-red-400' : l.level === 'warn' ? 'text-amber-400' : 'text-[var(--code-fg)]'}`}>
                  {l.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
