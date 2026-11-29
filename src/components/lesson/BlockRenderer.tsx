import { AlertTriangle, BadgeCheck, Info, Lightbulb, Tag, XCircle } from 'lucide-react';
import type { Block } from '../../content/types';
import { useT } from '../../i18n/useT';
import { RichText } from '../common/RichText';
import { CodeBlock } from './CodeBlock';
import { Diagram } from './Diagram';
import { Playground } from './Playground';

const calloutStyle = {
  tip: { icon: Lightbulb, cls: 'border-sky-500/40 bg-sky-500/8', iconCls: 'text-sky-500', key: 'tip' },
  info: { icon: Info, cls: 'border-indigo-500/40 bg-indigo-500/8', iconCls: 'text-indigo-400', key: 'info' },
  warning: { icon: AlertTriangle, cls: 'border-amber-500/50 bg-amber-500/8', iconCls: 'text-amber-500', key: 'warning' },
  mistake: { icon: XCircle, cls: 'border-rose-500/45 bg-rose-500/8', iconCls: 'text-rose-500', key: 'mistake' },
  best: { icon: BadgeCheck, cls: 'border-emerald-500/45 bg-emerald-500/8', iconCls: 'text-emerald-500', key: 'best' },
  version: { icon: Tag, cls: 'border-violet-500/45 bg-violet-500/8', iconCls: 'text-violet-400', key: 'version' },
} as const;

export function BlockRenderer({ block }: { block: Block }) {
  const { tr, L } = useT();
  switch (block.type) {
    case 'p':
      return (
        <p>
          <RichText text={L(block.text)} />
        </p>
      );
    case 'h':
      return (
        <h3>
          <RichText text={L(block.text)} />
        </h3>
      );
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Tag>
          {block.items.map((it, i) => (
            <li key={i}>
              <RichText text={L(it)} />
            </li>
          ))}
        </Tag>
      );
    }
    case 'code':
      return <CodeBlock lang={block.lang} code={block.code} title={block.title} notes={block.notes} output={block.output} />;
    case 'diagram':
      return <Diagram source={block.source} caption={block.caption} />;
    case 'table':
      return (
        <div className="my-6 overflow-x-auto rounded-xl border border-line">
          <table className="w-full border-collapse text-[0.92em]">
            <thead className="bg-sunk">
              <tr>
                {block.head.map((c, i) => (
                  <th key={i} className="border-b border-line px-3 py-2 text-start font-semibold">
                    <RichText text={L(c)} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r} className="odd:bg-elev even:bg-bg">
                  {row.map((c, i) => (
                    <td key={i} className={`border-b border-line/70 px-3 py-2 align-top ${i === 0 ? 'font-medium' : 'text-muted'}`}>
                      <RichText text={L(c)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'callout': {
      const s = calloutStyle[block.kind];
      const Icon = s.icon;
      return (
        <aside className={`my-5 flex gap-3 rounded-xl border-s-4 border ${s.cls} px-4 py-3`}>
          <Icon size={19} className={`mt-1 shrink-0 ${s.iconCls}`} />
          <div className="min-w-0">
            <div className={`text-sm font-semibold ${s.iconCls}`}>{block.title ? L(block.title) : tr(s.key)}</div>
            <div className="mt-0.5 [&>p]:m-0">
              <p>
                <RichText text={L(block.text)} />
              </p>
            </div>
          </div>
        </aside>
      );
    }
    case 'playground':
      return <Playground html={block.html} css={block.css} js={block.js} title={block.title} />;
  }
}
