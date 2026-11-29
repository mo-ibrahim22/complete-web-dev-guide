import { useEffect, useRef } from 'react';

type Handler = (e: KeyboardEvent) => void;

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

/**
 * Global keyboard shortcuts. Keys: "mod+k", "/", "j", "shift+?", "alt+l"…
 * Plain keys are ignored while typing in a field; "mod+" combos always fire.
 */
export function useHotkeys(map: Record<string, Handler>) {
  const ref = useRef(map);
  ref.current = map;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const parts: string[] = [];
      if (e.ctrlKey || e.metaKey) parts.push('mod');
      if (e.altKey) parts.push('alt');
      if (e.shiftKey && e.key.length > 1) parts.push('shift');
      const key = e.key === ' ' ? 'space' : e.key.toLowerCase();
      // with alt on macOS e.key changes; use code for letters
      const k = e.altKey && /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : key;
      const combo = [...parts, k].join('+');
      const handler = ref.current[combo];
      if (!handler) return;
      if (!combo.startsWith('mod+') && isTyping(e.target)) return;
      e.preventDefault();
      handler(e);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
