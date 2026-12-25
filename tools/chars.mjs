// 列出标题字体需要的全部汉字和符号（对白用系统字体，不算在内；旁白要算）
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { STORY } from '../shared/story.js';
const root = new URL('..', import.meta.url).pathname, set = new Set();
const walk = (d) => readdirSync(d).flatMap((n) => { const f = join(d, n); return statSync(f).isDirectory() ? walk(f) : [f]; });
for (const f of [...walk(join(root, 'shared')), ...walk(join(root, 'public/src')), join(root, 'public/index.html'), ...walk(join(root, 'server'))]) {
  if (f.endsWith('/story.js')) continue;
  const s = readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const c of s) if (c > '~') set.add(c);
}
for (const s of Object.values(STORY)) for (const [who, t] of [...(s.a || []), ...(s.z || [])]) if (!who) for (const c of t) set.add(c);
for (let i = 32; i < 127; i++) set.add(String.fromCharCode(i));
for (const c of '，。、；：？！“”‘’（）《》〈〉【】「」『』—…·－×÷≥≤％＋−→←↑↓○●◎△▲▽▼□■◇◆一二三四五六七八九十百千万亿零〇甲乙丙丁戊己庚辛壬癸年月日时分秒') set.add(c);
export const chars = [...set].sort().join('');
if (process.argv[1] === new URL(import.meta.url).pathname) process.stdout.write(chars);
