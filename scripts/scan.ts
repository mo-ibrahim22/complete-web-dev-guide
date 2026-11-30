/** Scans every content sub-file: loads it alone, counts exported lessons, and flags files not imported by any aggregator. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content', 'modules');
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') ? [p] : []; });
const files = walk(root);
const allSrc = files.map((f) => readFileSync(f, 'utf8')).join('\n');
const only = process.argv[2];
for (const f of files) {
  const rel = relative(root, f);
  if (!rel.includes('/')) continue;
  if (only && !rel.startsWith(only + '/')) continue;
  const base = rel.split('/').pop()!.replace(/\.ts$/, '');
  const imported = new RegExp(`from '\\./[^']*${base}'`).test(allSrc);
  let info: string;
  try {
    const m = await import(pathToFileURL(f).href);
    const counts = Object.entries(m).map(([k, v]) => Array.isArray(v) ? `${k}[${v.length}]` : v && typeof v === 'object' && 'id' in (v as object) && 'sections' in (v as object) ? `${k}(lesson)` : '').filter(Boolean);
    info = counts.join(' ') || 'no lesson exports';
  } catch (e) { info = 'ERROR ' + (e as Error).message.split('\n')[0].slice(0, 90); }
  console.log(`${imported ? '   ' : 'NOT'} ${rel.padEnd(46)} ${Math.round(statSync(f).size / 1024)}KB  ${info}`);
}
