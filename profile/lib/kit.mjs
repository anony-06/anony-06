// Fonts, logos and the shared card shell.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';
import * as simple from 'simple-icons';

const require = createRequire(import.meta.url);
const SETS = ['latin', 'latin-ext', 'vietnamese'];
const FONTS = [];
for (const weight of [400, 700]) for (const set of SETS) {
  FONTS.push({ weight, set, data: await readFile(require.resolve(`@fontsource/space-grotesk/files/space-grotesk-${set}-${weight}-normal.woff2`)) });
}

export const C = { bg: '#0D1020', bg2: '#171A38', line: '#2A2E57', text: '#F4F5FF', muted: '#9AA0C8', violet: '#8B5CF6', blue: '#60A5FA' };
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const icons = new Map();
const norm = s => s.toLowerCase().replace(/\./g, 'dot').replace(/[^a-z0-9]/g, '');
for (const i of Object.values(simple)) if (i?.path) { icons.set(i.slug, i.path); icons.set(norm(i.title), i.path); }
icons.set('java', icons.get('openjdk'));
export const logo = (name, x, y, size, fill) => {
  const d = icons.get(norm(name)) ?? 'M4 4h16v16H4z';
  return `<path transform="translate(${x} ${y}) scale(${size / 24})" d="${d}" fill="${fill}"/>`;
};

export function makeCard(w, h, title) {
  const used = { 400: new Set(), 700: new Set() };
  return {
    text(x, y, value, size, { bold = false, fill = C.text, anchor = 'start', attrs = '' } = {}) {
      for (const ch of String(value)) used[bold ? 700 : 400].add(ch);
      return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${bold ? 700 : 400}" fill="${fill}" text-anchor="${anchor}" ${attrs}>${esc(value)}</text>`;
    },
    // Approximate wrap: Space Grotesk averages about 0.55em per character.
    wrap(value, width, size) {
      const max = Math.floor(width / (size * 0.55)), lines = [''];
      for (const word of value.split(/\s+/)) {
        const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
        if (next.length <= max) lines[lines.length - 1] = next; else lines.push(word);
      }
      return lines;
    },
    async svg(body, css = '') {
      let faces = '';
      for (const { weight, set, data } of FONTS) {
        if (!used[weight].size) continue;
        const font = await subsetFont(data, [...used[weight]].join(''), { targetFormat: 'woff2' });
        faces += `@font-face{font-family:'${set}';font-weight:${weight};src:url(data:font/woff2;base64,${font.toString('base64')}) format('woff2')}`;
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"><title>${esc(title)}</title>
<style>${faces}text{font-family:${SETS.map(s => `'${s}'`).join(',')},system-ui,sans-serif}
.glow{animation:drift 12s ease-in-out infinite alternate}@keyframes drift{to{transform:translate(70px,30px)}}
${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<defs><linearGradient id="g" x1="0" x2="1"><stop stop-color="${C.violet}"/><stop offset="1" stop-color="${C.blue}"/></linearGradient>
<radialGradient id="r"><stop stop-color="${C.violet}" stop-opacity=".38"/><stop offset="1" stop-color="${C.violet}" stop-opacity="0"/></radialGradient>
<clipPath id="card"><rect width="${w}" height="${h}" rx="24"/></clipPath></defs>
<g clip-path="url(#card)"><rect width="${w}" height="${h}" fill="${C.bg}"/>${body}</g>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="23" fill="none" stroke="${C.line}" stroke-width="2"/></svg>
`;
    },
  };
}
