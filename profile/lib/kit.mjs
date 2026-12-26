// Shared drawing helpers: colours, fonts, animation, the card shell.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';
import * as simple from 'simple-icons';

const require = createRequire(import.meta.url);
const fontFile = w => readFile(require.resolve(`jetbrains-mono/fonts/webfonts/JetBrainsMono-${w}.woff2`));
const FONTS = { 400: await fontFile('Regular'), 700: await fontFile('Bold') };

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const n = v => Math.round(v * 100) / 100;
export const fit = (s, width, size) => {
  const max = Math.floor(width / (size * 0.6));
  return s.length <= max ? s : s.slice(0, max - 1).trimEnd() + '…';
};
export const wrap = (s, width, size, lines = 2) => {
  const max = Math.floor(width / (size * 0.6));
  const out = [''];
  for (const word of s.split(/\s+/)) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= max || !out.at(-1)) out[out.length - 1] = next;
    else out.push(word);
  }
  if (out.length > lines) out.splice(lines - 1, out.length, out.slice(lines - 1).join(' '));
  return out.map(l => fit(l, width, size));
};

const mix = (a, b, t) => '#' + [1, 3, 5].map(i =>
  Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
    .toString(16).padStart(2, '0')).join('');

// Seven face shades, always ordered dark -> light so the photo reads as a positive in both modes.
export const faceShades = (t, mode) => {
  const [, s1, s2, s3, s4] = t.squares;
  return mode === 'light'
    ? [mix(s4, '#000000', .6), mix(s4, '#000000', .3), s4, s3, s2, mix(s2, s1, .5), s1]
    : [s1, mix(s1, s2, .5), s2, s3, s4, mix(s4, '#ffffff', .35), mix(s4, '#ffffff', .65)];
};

export function makeCard({ w, h, t, mode, title, sample = false, seconds = 12 }) {
  const used = { 400: new Set(), 700: new Set() };
  const css = new Map();
  const card = {
    w, h, t, mode, seconds, defs: '',
    text(x, y, value, { size = 22, bold = false, fill = t.text, anchor = 'start', attrs = '' } = {}) {
      const weight = bold ? 700 : 400;
      for (const ch of String(value)) used[weight].add(ch);
      return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" xml:space="preserve" ${attrs}>${esc(value)}</text>`;
    },
    // Keyframes are percentages of one loop. The un-animated element is always the finished state.
    anim(name, frames, delay = 0, extra = '') {
      css.set(name, `@keyframes ${name}{${frames}}.${name}{animation:${name} ${seconds}s ease-out infinite backwards;${extra}}`);
      return `class="${name}" style="animation-delay:${n(delay)}s"`;
    },
    pop: delay => card.anim('pop', '0%{opacity:0;transform:scale(.2)}4%{opacity:1;transform:scale(1.12)}6%,86%{opacity:1;transform:scale(1)}90%,100%{opacity:0;transform:scale(.4)}', delay, 'transform-box:fill-box;transform-origin:center'),
    fade: delay => card.anim('fade', '0%{opacity:0}5%,86%{opacity:1}90%,100%{opacity:0}', delay),
    rect: (x, y, size, fill, delay, rx = Math.max(2, size * .2)) =>
      `<rect x="${n(x)}" y="${n(y)}" width="${n(size)}" height="${n(size)}" rx="${n(rx)}" fill="${fill}" ${delay === undefined ? '' : card.pop(delay)}/>`,
    async svg(body) {
      const sampleLabel = sample ? card.text(w - 20, h - 14, 'Sample data', { size: 18, fill: t.muted, anchor: 'end' }) : '';
      let faces = '';
      for (const weight of [400, 700]) {
        if (!used[weight].size) continue;
        const font = await subsetFont(FONTS[weight], [...used[weight]].join(''), { targetFormat: 'woff2' });
        faces += `@font-face{font-family:'JBM';font-weight:${weight};src:url(data:font/woff2;base64,${font.toString('base64')}) format('woff2')}`;
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>${faces}text{font-family:'JBM',ui-monospace,monospace;font-variant-ligatures:none}${[...css.values()].join('')}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<defs>${card.defs}</defs>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
${body}${sampleLabel}
</svg>
`;
    },
  };
  return card;
}

const LINE = {
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 11v6M8 7.5v.1M12 17v-6m0 2.5c0-3.5 5-3.5 5 0V17"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  other: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m10 9-3 3 3 3m4-6 3 3-3 3"/>',
};
const norm = s => s.toLowerCase().replace(/\+/g, 'plus').replace(/\./g, 'dot').replace(/#/g, 'sharp').replace(/[^a-z0-9]/g, '');
const icons = new Map();
for (const i of Object.values(simple)) if (i?.path) { icons.set(i.slug, i.path); icons.set(norm(i.title), i.path); }

export function logo(name, x, y, size, color) {
  const path = icons.get(norm(name));
  const inner = path
    ? `<path d="${path}" fill="${color}"/>`
    : `<g fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${LINE[norm(name)] ?? LINE.other}</g>`;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(size / 24)})">${inner}</g>`;
}
