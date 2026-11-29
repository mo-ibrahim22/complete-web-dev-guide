/** Prints lesson counts per module (loads each module independently). */
import { readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { modules } from '../src/content/curriculum';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content', 'modules');
const size = (p: string): number => { try { const s = statSync(p); return s.isDirectory() ? readdirSync(p).reduce((a, f) => a + size(join(p, f)), 0) : s.size; } catch { return 0; } };
let total = 0;
for (const m of modules) {
  let line = '';
  try {
    const mod = (await import(pathToFileURL(join(root, m.id + '.ts')).href)).default;
    total += mod.lessons.length;
    line = `${String(mod.lessons.length).padStart(3)} lessons`;
  } catch (e) { line = `LOAD ERROR: ${(e as Error).message.split('\n')[0].slice(0, 120)}`; }
  console.log(`${String(m.number).padStart(2)} ${m.id.padEnd(18)} ${String(Math.round(size(join(root, m.id)) / 1024)).padStart(5)}KB  ${line}`);
}
console.log('total lessons:', total);
