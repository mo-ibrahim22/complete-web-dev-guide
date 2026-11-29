import { useNavigate } from 'react-router-dom';
import type { Localized } from '../../content/types';
import { useT } from '../../i18n/useT';
import { useActiveHeading } from '../../hooks/useScroll';

export interface TocItem {
  id: string;
  title: Localized | string;
}

/** Right-hand table of contents with scroll-spy. Works in RTL and LTR via logical properties. */
export function Toc({ items }: { items: TocItem[] }) {
  const { tr, L } = useT();
  const navigate = useNavigate();
  const active = useActiveHeading(items.map((i) => i.id));
  return (
    <nav aria-label={tr('onThisPage')} className="text-sm">
      <div className="mb-2 text-[0.7rem] font-semibold uppercase tracking-wider text-subtle">{tr('onThisPage')}</div>
      <ul className="space-y-0.5 border-s border-line">
        {items.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(it.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                navigate({ hash: it.id }, { replace: true, preventScrollReset: true });
              }}
              className={`-ms-px block border-s-2 py-1 ps-3 leading-snug transition ${
                active === it.id ? 'border-accent font-medium text-accent-text' : 'border-transparent text-subtle hover:text-fg'
              }`}
            >
              {L(it.title)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
