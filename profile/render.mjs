// Draws every card (light and dark) into profile/cards/ and writes README.md
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import * as draw from './lib/cards.mjs';
import { seeded } from './lib/seed.mjs';
import { esc } from './lib/kit.mjs';

const root = new URL('../', import.meta.url);
const config = JSON.parse(await readFile(new URL('profile/config.json', root), 'utf8'));

function sampleData() {
  const rand = seeded(42);
  const days = Array.from({ length: 365 }, (_, i) => {
    const date = new Date(Date.UTC(2025, 11, 27) + i * 864e5).toISOString().slice(0, 10);
    const count = (i > 200 && i < 224) || rand() > 0.38 ? 1 + Math.floor(rand() ** 2 * 12) : 0;
    return { date, count, level: Math.min(4, Math.ceil(count / 3)) };
  });
  return {
    followers: 48, commits: 812, pullRequests: 64, issues: 23, stars: 137, repos: 31, days,
    total: days.reduce((s, d) => s + d.count, 0),
    languages: { TypeScript: 52, JavaScript: 23, CSS: 14, HTML: 7, GLSL: 3, Shell: 1 },
  };
}

let data = null;
try { data = JSON.parse(await readFile(new URL('profile/data/github.json', root), 'utf8')); }
catch (e) { if (e.code !== 'ENOENT') throw e; }
if (data && !config.username.startsWith('[') && data.login.toLowerCase() !== config.username.toLowerCase()) data = null;
const sample = !data;
data ??= sampleData();

const out = new URL('profile/cards/', root);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

async function card(name, svg, width, href) {
  await writeFile(new URL(`${name}-dark.svg`, out), svg);
  const alt = svg.match(/<title>(.*?)<\/title>/s)[1];
  const img = `<img src="profile/cards/${name}-dark.svg" width="${width}" alt="${alt}">`;
  return href ? `<a href="${esc(href)}">${img}</a>` : img;
}
const row = items => `<p align="center">\n${items.join('\n')}\n</p>`;

const rows = [row([await card('hero', await draw.hero(config), '100%')])];
rows.push(row([await card('stack', await draw.stack(config), '100%')]));
const full = async (name, svg) => rows.push(row([await card(name, svg, '100%')]));
await full('journey', await draw.journey(config));
await full('trophies', await draw.trophies(data, sample));
if (config.awards?.length) await full('awards', await draw.awards(config));
rows.push(row([await card('activity', await draw.activity(data, sample), '100%')]));
const buttons = [];
for (const [id, label] of [['tiktok', 'TikTok'], ['facebook', 'Facebook'], ['gmail', 'Gmail'], ['instagram', 'Instagram']]) {
  const value = config.links?.[id];
  // Instagram is shown even before its link is filled in; other empty buttons are left out.
  if (!value && id !== 'instagram') continue;
  const href = value && (id === 'gmail' ? `mailto:${value}` : value);
  buttons.push(await card(`link-${id}`, await draw.social(id, label), '23%', href));
}
rows.push(row(buttons));
await writeFile(new URL('README.md', root), rows.join('\n\n') + '\n');
console.log(`Rendered ${rows.join('').match(/<img/g).length} cards${sample ? ' with sample data' : ''}.`);
