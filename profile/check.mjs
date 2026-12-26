// Fails if any card is not valid XML, cannot be drawn, or breaks GitHub's image rules.
import { readdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';

const dir = new URL('cards/', import.meta.url);
const files = (await readdir(dir)).filter(f => f.endsWith('.svg'));
let bad = 0, bytes = 0;
for (const file of files) {
  const svg = await readFile(new URL(file, dir));
  bytes += svg.length;
  const problems = [];
  await sharp(svg).png().toBuffer().catch(e => problems.push(e.message));
  if (/<script|<foreignObject|\son\w+=|:hover|(href|src)="https?:|url\(\s*['"]?https?:/i.test(svg)) problems.push('script, hover or outside file');
  if (/NaN|undefined|Infinity/.test(svg.toString().replace(/base64,[^)]+/g, ''))) problems.push('bad value');
  if (problems.length) { bad++; console.error(file, problems.join('; ')); }
}
console.log(`${files.length - bad}/${files.length} cards OK, ${Math.round(bytes / 1024)} KB in total.`);
process.exit(bad ? 1 : 0);
