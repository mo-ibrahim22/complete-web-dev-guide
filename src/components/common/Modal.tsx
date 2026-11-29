import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useT } from '../../i18n/useT';

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
  top,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  wide?: boolean;
  top?: boolean;
}) {
  const { tr } = useT();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('input,button,textarea,select')?.focus());
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className={`fixed inset-0 z-50 flex justify-center bg-black/55 p-3 backdrop-blur-[2px] ${top ? 'items-start pt-[10vh]' : 'items-center'}`} onMouseDown={onClose}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={`animate-fade-in flex max-h-[85vh] w-full flex-col overflow-hidden rounded-2xl border border-line bg-elev shadow-2xl ${wide ? 'max-w-2xl' : 'max-w-md'}`}
      >
        {title && (
          <div className="flex items-center border-b border-line px-5 py-3">
            <h2 className="flex-1 font-semibold">{title}</h2>
            <button type="button" onClick={onClose} className="rounded-md p-1 text-subtle hover:bg-sunk hover:text-fg" aria-label={tr('close')}>
              <X size={18} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
