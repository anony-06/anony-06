// Builds a light + dark preview at GitHub README width.  --serve hosts it, --standalone inlines the cards.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';

const root = new URL('../', import.meta.url);
const readme = await readFile(new URL('README.md', root), 'utf8');
const standalone = process.argv.includes('--standalone');

async function column(mode, bg, fg) {
  let html = readme.replace(/<source[^>]*>/g, '').replaceAll('-light.svg', `-${mode}.svg`);
  if (standalone) {
    for (const path of new Set(html.match(/profile\/cards\/[\w-]+\.svg/g))) {
      const svg = await readFile(new URL(path, root));
      html = html.replaceAll(`"${path}"`, `"data:image/svg+xml;base64,${svg.toString('base64')}"`);
    }
  } else html = html.replaceAll('"profile/cards/', '"/profile/cards/');
  return `<section style="background:${bg};color:${fg}"><h2>${mode}</h2><div>${html}</div></section>`;
}
const page = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Profile preview</title>
<style>body{margin:0;font:14px system-ui}section{padding:24px 16px}h2,section>div{max-width:846px;margin:0 auto}p{margin:0 0 16px}img{max-width:100%;vertical-align:top}</style>
${readme.includes('<picture>') || readme.includes('-light.svg') ? await column('light', '#ffffff', '#1f2328') : ''}${readme.includes('<picture>') || readme.includes('-dark.svg') ? await column('dark', '#0d1117', '#f0f6fc') : ''}`;

await mkdir(new URL('profile/data/', root), { recursive: true });
await writeFile(new URL('profile/data/preview.html', root), page);

if (process.argv.includes('--serve')) {
  createServer(async (req, res) => {
    const name = req.url.match(/^\/profile\/cards\/([\w-]+\.svg)$/)?.[1];
    if (!name) return res.writeHead(200, { 'Content-Type': 'text/html' }).end(page);
    try {
      const svg = await readFile(new URL(`profile/cards/${name}`, root));
      res.writeHead(200, { 'Content-Type': 'image/svg+xml' }).end(svg);
    } catch { res.writeHead(404).end(); }
  }).listen(4321, '127.0.0.1', () => console.log('Preview: http://localhost:4321'));
}
