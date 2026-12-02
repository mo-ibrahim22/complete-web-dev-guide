import { useEffect, useId, useRef, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import type { Localized } from '../../content/types';
import { useT } from '../../i18n/useT';
import { useApp } from '../../store/AppState';

type MermaidAPI = typeof import('mermaid').default;
let mermaidPromise: Promise<MermaidAPI> | null = null;
let configuredTheme = '';

/** Mermaid is large, so it is loaded lazily the first time a diagram is shown. */
async function getMermaid(theme: 'dark' | 'light'): Promise<MermaidAPI> {
  mermaidPromise ??= import('mermaid').then((m) => m.default);
  const mermaid = await mermaidPromise;
  if (configuredTheme !== theme) {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: theme === 'dark' ? 'dark' : 'default',
      fontFamily: "'IBM Plex Sans Arabic', 'Inter', sans-serif",
      themeVariables:
        theme === 'dark'
          ? { primaryColor: '#14312a', primaryBorderColor: '#10b981', primaryTextColor: '#e6e8ee', lineColor: '#6e7689', background: '#12151c', mainBkg: '#14312a', clusterBkg: '#151a23', noteBkgColor: '#1d2330', noteTextColor: '#e6e8ee' }
          : { primaryColor: '#e7f8f1', primaryBorderColor: '#059669', primaryTextColor: '#14171f', lineColor: '#848b9a', mainBkg: '#e7f8f1' },
      flowchart: { htmlLabels: true, curve: 'basis' },
      sequence: { mirrorActors: false },
    });
    configuredTheme = theme;
  }
  return mermaid;
}

// Mermaid rendering is not re-entrant; serialize renders.
let queue: Promise<unknown> = Promise.resolve();

export function Diagram({ source, caption }: { source: string | Localized; caption?: Localized }) {
  const { tr, L } = useT();
  const { theme } = useApp();
  const id = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState(false);
  const [zoom, setZoom] = useState(false);
  const text = L(source);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setError(false);
    queue = queue.then(async () => {
      try {
        const mermaid = await getMermaid(theme);
        const { svg } = await mermaid.render(`${id}-${theme}`, text);
        if (!cancelled) setSvg(svg);
      } catch {
        if (!cancelled) setError(true);
        document.getElementById(`d${id}-${theme}`)?.remove();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [text, theme, id]);

  return (
    <figure className="my-6">
      <div className="group relative overflow-x-auto rounded-xl border border-line bg-elev p-4">
        {error ? (
          <pre className="whitespace-pre-wrap font-mono text-xs text-subtle">{tr('diagramError')}{'\n\n'}{text}</pre>
        ) : svg ? (
          <>
            <div ref={host} className="mermaid-host" dangerouslySetInnerHTML={{ __html: svg }} />
            <button
              type="button"
              onClick={() => setZoom(true)}
              className="absolute end-2 top-2 rounded-md border border-line bg-elev p-1.5 text-muted opacity-0 transition group-hover:opacity-100 focus:opacity-100"
              aria-label="Zoom"
            >
              <Maximize2 size={14} />
            </button>
          </>
        ) : (
          <div className="flex h-32 items-center justify-center text-sm text-subtle">{tr('loadingDiagram')}</div>
        )}
      </div>
      {caption && <figcaption className="mt-2 text-center text-sm text-subtle">{L(caption)}</figcaption>}
      {zoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setZoom(false)} role="dialog">
          <div className="relative max-h-full w-full max-w-6xl overflow-auto rounded-xl bg-elev p-6" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setZoom(false)} className="absolute end-3 top-3 rounded-md p-1.5 text-muted hover:bg-sunk" aria-label={tr('close')}>
              <X size={18} />
            </button>
            <div className="mermaid-host [&_svg]:!max-w-none [&_svg]:min-w-[min(100%,56.25rem)]" dangerouslySetInnerHTML={{ __html: svg }} />
          </div>
        </div>
      )}
    </figure>
  );
}
