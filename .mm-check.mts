import { pathToFileURL } from 'node:url';
const DP = (await import('dompurify')).default as any; DP.addHook = () => {}; DP.removeHook = () => {}; DP.removeHooks = () => {}; DP.sanitize = (x: any) => x;
const mermaid = (await import('mermaid')).default;
const ids = process.argv.slice(2);
let bad = 0, n = 0;
for (const id of ids) {
  const mod = (await import(pathToFileURL(process.cwd() + '/src/content/modules/' + id + '.ts').href)).default;
  for (const l of mod.lessons) for (const s of l.sections) for (const b of s.blocks) if (b.type === 'diagram') {
    const srcs = typeof b.source === 'string' ? [b.source] : [b.source.ar, b.source.en];
    for (const src of srcs) { n++;
      try { await mermaid.parse(src); } catch (e) { bad++; console.log('BAD', l.id, s.id, String((e as Error).message).split('\n').slice(0,4).join(' | ')); }
    }
  }
}
console.log('diagrams', n, 'bad', bad);
