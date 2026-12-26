// Draws every card (light and dark) into profile/cards/ and writes README.md
import { readFile, writeFile, mkdir, rm, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as draw from './lib/cards.mjs';
import { esc } from './lib/kit.mjs';
import { photoGrid, placeholderGrid } from './lib/photo.mjs';

const root = new URL('../', import.meta.url);
const config = JSON.parse(await readFile(new URL('profile/config.json', root), 'utf8'));

function sampleData() {
  const rand = draw.seeded(42);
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

const photo = fileURLToPath(new URL(config.photo, root));
let grid;
if (await access(photo).then(() => true, () => false)) grid = await photoGrid(photo, config);
else { console.log(`No photo at ${config.photo}, drawing a placeholder face.`); grid = placeholderGrid(); }

const LINKS = [['instagram', 'Instagram'], ['github', 'GitHub'], ['linkedin', 'LinkedIn'], ['email', 'Email']];
const cards = {
  header: o => draw.header({ ...o, grid }),
  about: draw.about, stack: draw.stack, stats: draw.stats, languages: draw.languages, streak: draw.streak,
  'projects-heading': draw.projectsHeading,
  ...Object.fromEntries(config.projects.slice(0, 4).map((p, i) => [`project-${i + 1}`, o => draw.project({ ...o, p })])),
  ...Object.fromEntries(LINKS.map(([id, label]) => [`link-${id}`, o => draw.link({ ...o, id, label })])),
  footer: draw.footer,
};

const out = new URL('profile/cards/', root);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const titles = {};
for (const [name, fn] of Object.entries(cards)) {
  for (const mode of ['light', 'dark']) {
    const svg = await fn({ t: config.colors[mode], mode, config, data, sample });
    titles[name] = svg.match(/<title>(.*?)<\/title>/s)[1];
    await writeFile(new URL(`${name}-${mode}.svg`, out), svg);
  }
}

// titles are already escaped for XML, which is also safe in an HTML attribute
const picture = (name, width, href) => {
  const alt = titles[name] + (sample && ['stats', 'languages', 'streak'].includes(name) ? ' (sample data)' : '');
  const pic = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" width="${width}" alt="${alt}"></picture>`;
  return href ? `<a href="${esc(href)}">${pic}</a>` : pic;
};
const row = (...items) => `<p align="center">\n${items.join('\n')}\n</p>`;
const [p1, p2, p3, p4] = config.projects.map((p, i) => picture(`project-${i + 1}`, '49%', p.link));

await writeFile(new URL('README.md', root), [
  row(picture('header', '100%')),
  row(picture('about', '100%')),
  row(picture('stack', '100%')),
  row(picture('stats', '49%'), picture('languages', '49%')),
  row(picture('streak', '100%')),
  row(picture('projects-heading', '100%')),
  row(...[p1, p2].filter(Boolean)),
  ...(p3 ? [row(...[p3, p4].filter(Boolean))] : []),
  row(...LINKS.map(([id]) => picture(`link-${id}`, '23%', id === 'email' ? `mailto:${config.links.email}` : config.links[id]))),
  row(picture('footer', '100%')),
].join('\n\n') + '\n');
console.log(`Rendered ${Object.keys(cards).length} cards x 2${sample ? ' with sample data' : ''}.`);
