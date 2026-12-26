// One function per card. Each returns SVG text.
import { createHash } from 'node:crypto';
import { makeCard, faceShades, logo, fit, wrap, n } from './kit.mjs';

const FONT = { A:'01110 10001 10001 11111 10001 10001 10001', B:'11110 10001 11110 10001 10001 10001 11110', C:'01110 10001 10000 10000 10000 10001 01110', D:'11110 10001 10001 10001 10001 10001 11110', E:'11111 10000 11110 10000 10000 10000 11111', F:'11111 10000 11110 10000 10000 10000 10000', G:'01110 10001 10000 10111 10001 10001 01110', H:'10001 10001 11111 10001 10001 10001 10001', I:'11111 00100 00100 00100 00100 00100 11111', J:'00111 00010 00010 00010 00010 10010 01100', K:'10001 10010 10100 11000 10100 10010 10001', L:'10000 10000 10000 10000 10000 10000 11111', M:'10001 11011 10101 10101 10001 10001 10001', N:'10001 11001 10101 10011 10001 10001 10001', O:'01110 10001 10001 10001 10001 10001 01110', P:'11110 10001 10001 11110 10000 10000 10000', Q:'01110 10001 10001 10001 10101 10010 01101', R:'11110 10001 10001 11110 10100 10010 10001', S:'01111 10000 10000 01110 00001 00001 11110', T:'11111 00100 00100 00100 00100 00100 00100', U:'10001 10001 10001 10001 10001 10001 01110', V:'10001 10001 10001 10001 10001 01010 00100', W:'10001 10001 10001 10101 10101 11011 10001', X:'10001 10001 01010 00100 01010 10001 10001', Y:'10001 10001 01010 00100 00100 00100 00100', Z:'11111 00001 00010 00100 01000 10000 11111', 0:'01110 10011 10101 10101 10101 11001 01110', 1:'00100 01100 00100 00100 00100 00100 01110', 2:'01110 10001 00001 00110 01000 10000 11111', 3:'11110 00001 00001 01110 00001 00001 11110', 4:'00010 00110 01010 10010 11111 00010 00010', 5:'11111 10000 11110 00001 00001 10001 01110', 6:'00110 01000 10000 11110 10001 10001 01110', 7:'11111 00001 00010 00100 01000 01000 01000', 8:'01110 10001 10001 01110 10001 10001 01110', 9:'01110 10001 10001 01111 00001 00010 01100', '-':'00000 00000 00000 11111 00000 00000 00000', '.':'00000 00000 00000 00000 00000 01100 01100', "'":'00100 00100 00000 00000 00000 00000 00000', ' ':'00000 00000 00000 00000 00000 00000 00000' };

export function seeded(seed) {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

export async function header({ t, mode, config, grid }) {
  const c = makeCard({ w: 1280, h: 420, t, mode, title: `${config.name}. ${config.role}. ${config.location}`, seconds: 13 });
  const shades = faceShades(t, mode), rand = seeded(7);
  // Squares are grouped into bands so the browser animates ~60 groups, not 1600 squares.
  const bands = new Map();
  grid.forEach((v, i) => {
    const x = i % 40, y = Math.floor(i / 40);
    const band = Math.floor((x + y + rand() * 12) / 1.5);
    bands.set(band, (bands.get(band) ?? '') + c.rect(24 + x * 9.3, 24 + y * 9.3, 8, v === null ? t.squares[0] : shades[v], undefined, 2));
  });
  let body = [...bands].map(([b, rects]) => `<g ${c.fade(b * 0.045)}>${rects}</g>`).join('');

  const name = config.name.replace(/[đĐ]/g, 'D').normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
    .split('').filter(ch => FONT[ch]).slice(0, 8);
  const cols = Math.max(50, name.length * 6 + 1), pitch = 700 / cols, offset = Math.floor((cols - (name.length * 6 - 1)) / 2);
  const lit = new Set();
  name.forEach((ch, k) => FONT[ch].split(' ').forEach((row, y) => [...row].forEach((bit, x) => {
    if (bit === '1') lit.add(`${offset + k * 6 + x},${y + 2}`);
  })));
  const gx = 520, gy = 60, size = pitch - 3;
  const scramble = [], letters = [];
  let clip = '';
  for (let x = 0; x < cols; x++) {
    let noise = '', word = '';
    for (let y = 0; y < 11; y++) {
      const px = gx + x * pitch, py = gy + y * pitch;
      body += c.rect(px, py, size, t.squares[0]);
      const level = Math.floor(rand() ** 1.6 * 5);
      if (level) noise += c.rect(px, py, size, t.squares[level]);
      if (lit.has(`${x},${y}`)) {
        word += c.rect(px, py, size, t.squares[3]);
        clip += c.rect(px, py, size, '#000');
      }
    }
    // Random graph: shown first, then cleared column by column as the name arrives.
    scramble.push(`<g opacity="0" ${c.anim('noise', '0%{opacity:0}4%,16%{opacity:1}20%,100%{opacity:0}', x * 0.035)}>${noise}</g>`);
    if (word) letters.push(`<g ${c.anim('name', '0%,16%{opacity:0}21%,88%{opacity:1}92%,100%{opacity:0}', x * 0.035)}>${word}</g>`);
  }
  c.defs = `<clipPath id="name">${clip}</clipPath><linearGradient id="light"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".65"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  body += scramble.join('') + letters.join('');
  body += `<g clip-path="url(#name)"><rect x="${gx - 160}" y="${gy}" width="150" height="${n(11 * pitch)}" fill="url(#light)" ${c.anim('sweep', '0%,40%{transform:translateX(0)}58%,100%{transform:translateX(900px)}')}/></g>`;
  wrap(config.role, 700, 26).forEach((line, i) => (body += `<g ${c.fade(3 + i * .2)}>${c.text(gx, 286 + i * 36, line, { size: 26, bold: true })}</g>`));
  body += `<g ${c.fade(3.5)}>${c.text(gx, 372, fit(config.location, 700, 22), { fill: t.muted })}</g>`;
  return c.svg(body);
}

export async function about({ t, mode, config }) {
  const items = config.about, h = 100 + items.length * 60;
  const c = makeCard({ w: 1280, h, t, mode, title: 'About: ' + items.map(i => `${i.message} (${i.date})`).join('; ') });
  const y = i => 100 + i * 60, length = (items.length - 1) * 60;
  let body = c.text(32, 46, '$ git log --graph', { size: 24, bold: true });
  body += `<line x1="46" y1="${y(0)}" x2="46" y2="${y(items.length - 1)}" stroke="${t.squares[2]}" stroke-width="4" stroke-dasharray="${length}" ${c.anim('line', `0%{stroke-dashoffset:${length};opacity:1}18%,86%{stroke-dashoffset:0;opacity:1}90%,100%{stroke-dashoffset:0;opacity:0}`)}/>`;
  items.forEach((item, i) => {
    const delay = i * 0.55, hash = createHash('sha1').update(item.message).digest('hex').slice(0, 7);
    body += c.rect(36, y(i) - 10, 20, t.squares[i ? 2 : 3], delay);
    const head = i ? '' : '(HEAD -> main) ';
    const x = 190 + head.length * 13.2;
    body += `<g ${c.fade(delay + .15)}>${c.text(78, y(i) + 8, hash, { fill: t.squares[mode === 'dark' ? 4 : 3] })}`
      + (head ? c.text(190, y(i) + 8, head.trim(), { bold: true, fill: t.squares[4] }) : '')
      + c.text(x, y(i) + 8, fit(item.message, 1050 - x, 22))
      + c.text(1248, y(i) + 8, fit(item.date, 180, 20), { size: 20, fill: t.muted, anchor: 'end' }) + '</g>';
  });
  return c.svg(body);
}

export async function stack({ t, mode, config }) {
  const tools = config.stack.slice(0, 16), rows = Math.ceil(tools.length / 8);
  const c = makeCard({ w: 1280, h: 32 + rows * 156, t, mode, title: 'Stack: ' + tools.join(', ') });
  return c.svg(tools.map((tool, i) => {
    const x = 22 + (i % 8) * 156, y = 22 + Math.floor(i / 8) * 156;
    return `<g ${c.anim('flip', '0%{opacity:0;transform:scaleX(0)}6%,86%{opacity:1;transform:scaleX(1)}91%,100%{opacity:0;transform:scaleX(0)}', i * 0.16, 'transform-box:fill-box;transform-origin:center')}>`
      + `<rect x="${x}" y="${y}" width="144" height="144" rx="14" fill="${t.squares[0]}"/>`
      + logo(tool, x + 44, y + 28, 56, t.text)
      + c.text(x + 72, y + 120, fit(tool, 136, 18), { size: 18, anchor: 'middle' }) + '</g>';
  }).join(''));
}

export async function stats({ t, mode, data, sample }) {
  const items = [['commits', data.commits], ['PRs', data.pullRequests], ['issues', data.issues], ['stars', data.stars], ['repos', data.repos]];
  const c = makeCard({ w: 630, h: 420, t, mode, sample, title: items.map(([k, v]) => `${v} ${k}`).join(', ') });
  const max = Math.max(1, ...items.map(i => i[1]));
  let body = c.text(28, 46, 'GitHub stats', { size: 26, bold: true })
    + c.text(602, 46, `${data.followers} followers`, { size: 18, fill: t.muted, anchor: 'end' });
  items.forEach(([label, value], i) => {
    const blocks = value > 0 ? Math.max(1, Math.round(Math.log(value + 1) / Math.log(max + 1) * 10)) : 0;
    const x = 40 + i * 115;
    for (let b = 0; b < blocks; b++) {
      body += `<rect x="${x}" y="${318 - b * 22}" width="90" height="18" rx="4" fill="${t.squares[1 + Math.min(3, Math.floor(b / 2.5))]}" ${c.anim('drop', '0%{opacity:0;transform:translateY(-70px)}6%,86%{opacity:1;transform:translateY(0)}91%,100%{opacity:0;transform:translateY(0)}', i * .25 + b * .12)}/>`;
    }
    body += `<g ${c.fade(i * .25 + blocks * .12)}>${c.text(x + 45, 326 - blocks * 22, value.toLocaleString('en-US'), { bold: true, anchor: 'middle' })}</g>`;
    body += c.text(x + 45, 366, label, { size: 18, anchor: 'middle', fill: t.muted });
  });
  body += c.text(28, 404, 'Log scale. Commits: past year.', { size: 16, fill: t.muted });
  return c.svg(body);
}

export function shares(languages) {
  const sorted = Object.entries(languages).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const total = sorted.reduce((s, [, v]) => s + v, 0);
  if (!total) return [];
  const top = sorted.slice(0, 5);
  const rest = total - top.reduce((s, [, v]) => s + v, 0);
  if (rest > 0) top.push(['Other', rest]);
  const parts = top.map(([name, v]) => ({ name, exact: v / total * 100, pct: Math.floor(v / total * 100) }));
  // Largest remainder, so the squares always add to exactly 100.
  let left = 100 - parts.reduce((s, p) => s + p.pct, 0);
  for (const p of [...parts].sort((a, b) => (b.exact - b.pct) - (a.exact - a.pct))) if (left-- > 0) p.pct++;
  return parts;
}

export async function languages({ t, mode, data, sample }) {
  const parts = shares(data.languages);
  const c = makeCard({ w: 630, h: 420, t, mode, sample, title: 'Languages: ' + (parts.map(p => `${p.name} ${p.pct}%`).join(', ') || 'none yet') });
  const colors = [t.squares[4], t.squares[3], t.squares[2], t.squares[1], t.muted, t.border];
  const cells = parts.flatMap((p, k) => Array(p.pct).fill(colors[k]));
  let body = c.text(28, 46, 'Languages', { size: 26, bold: true });
  for (let i = 0; i < 100; i++) body += c.rect(28 + (i % 10) * 31, 72 + Math.floor(i / 10) * 31, 27, t.squares[0]);
  cells.forEach((color, i) => (body += c.rect(28 + (i % 10) * 31, 72 + Math.floor(i / 10) * 31, 27, color, i * 0.035)));
  parts.forEach((p, k) => {
    const y = 96 + k * 46;
    body += `<g ${c.fade(.4 + k * .5)}>${c.rect(362, y - 16, 18, colors[k])}${c.text(390, y, fit(p.name, 150, 19), { size: 19 })}${c.text(602, y, `${p.pct}%`, { size: 19, bold: true, anchor: 'end' })}</g>`;
  });
  if (!parts.length) body += c.text(362, 100, 'No code yet', { fill: t.muted });
  return c.svg(body);
}

export function streaks(days) {
  let longest = [], run = [];
  for (const d of days) {
    run = d.count ? [...run, d] : [];
    if (run.length > longest.length) longest = run;
  }
  // An empty today does not break the current streak yet.
  let end = days.length - 1;
  if (end >= 0 && !days[end].count) end--;
  let start = end;
  while (start >= 0 && days[start].count) start--;
  return { longest, current: days.slice(start + 1, end + 1) };
}

const day = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const span = run => !run.length ? 'none right now' : run.length === 1 ? day(run[0].date) : `${day(run[0].date).replace(/ \d{4}$/, '')} to ${day(run.at(-1).date)}`;

export async function streak({ t, mode, data, sample }) {
  const { longest, current } = streaks(data.days);
  const c = makeCard({ w: 1280, h: 320, t, mode, sample, seconds: 14, title: `${data.total} contributions in the past year. Current streak ${current.length} days. Longest streak ${longest.length} days.` });
  const hot = new Set(longest.map(d => d.date));
  const offset = data.days.length ? new Date(data.days[0].date + 'T00:00:00Z').getUTCDay() : 0;
  const step = Math.min(0.18, 4 / Math.max(1, longest.length));
  let body = c.text(30, 46, 'Contribution streak', { size: 26, bold: true }), over = '', month = '', lastLabel = -9, k = 0;
  data.days.forEach((d, i) => {
    const col = Math.floor((i + offset) / 7), row = (i + offset) % 7, x = 30 + col * 16, y = 108 + row * 16;
    body += c.rect(x, y, 13, t.squares[d.level], (col + row) * 0.04, 3);
    const m = new Date(d.date + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
    if (m !== month) {
      if (col - lastLabel > 2 && col < 51) { body += c.text(x, 96, m, { size: 16, fill: t.muted }); lastLabel = col; }
      month = m;
    }
    if (hot.has(d.date)) {
      // Same delay as the square underneath, so both clear together; only the light-up time differs.
      const base = (col + row) * 0.04, at = (3.2 + k * step - base) / 14 * 100, id = `hot${k++}`;
      over += `<rect x="${x}" y="${y}" width="13" height="13" rx="3" fill="${t.text}" ${c.anim(id, `0%,${n(at)}%{opacity:0}${n(at + 1)}%,86%{opacity:1}90%,100%{opacity:0}`, base)}/>`;
    }
  });
  body += over;
  [['total contributions, past year', data.total, null], ['current streak, days', current.length, span(current)], ['longest streak, days', longest.length, span(longest)]]
    .forEach(([label, value, dates], i) => {
      const y = 66 + i * 88;
      body += `<g ${c.fade(1 + i * .5)}>${c.text(920, y, value.toLocaleString('en-US'), { size: 36, bold: true })}${c.text(920, y + 24, label, { size: 17 })}${dates ? c.text(920, y + 46, dates, { size: 16, fill: t.muted }) : ''}</g>`;
    });
  body += c.text(30, 256, 'Highlighted: longest streak', { size: 17, fill: t.muted });
  return c.svg(body);
}

export async function projectsHeading({ t, mode }) {
  const c = makeCard({ w: 1280, h: 100, t, mode, title: 'Projects' });
  let body = '';
  [1, 2, 3, 4].forEach((level, i) => (body += c.rect(32 + i * 30, 39, 22, t.squares[level], i * .2)));
  return c.svg(body + c.text(164, 62, 'Projects', { size: 34, bold: true }));
}

export async function project({ t, mode, p }) {
  const c = makeCard({ w: 630, h: 280, t, mode, title: `${p.name}: ${p.description} ${p.language}` });
  let body = '';
  for (let i = 0; i < 6; i++) body += c.rect(472 + i * 23, 30, 16, t.squares[[0, 1, 2, 3, 4, 3][i]], i * .12);
  body += `<g ${c.fade(.3)}>${c.text(30, 54, fit(p.name, 420, 28), { size: 28, bold: true })}</g>`;
  wrap(p.description, 570, 21, 3).forEach((line, i) => (body += `<g ${c.fade(.6 + i * .2)}>${c.text(30, 104 + i * 31, line, { size: 21, fill: t.muted })}</g>`));
  body += c.rect(30, 214, 18, t.squares[3], 1.2) + `<g ${c.fade(1.3)}>${c.text(58, 230, fit(p.language, 180, 19), { size: 19 })}</g>`;
  let x = 600;
  [...p.tags.slice(0, 3)].reverse().forEach((tag, i) => {
    const label = fit(tag, 108, 16), width = label.length * 9.6 + 20;
    x -= width;
    body += `<g ${c.pop(1.5 + i * .2)}><rect x="${n(x)}" y="209" width="${n(width)}" height="30" rx="6" fill="${t.squares[0]}"/>${c.text(x + 10, 230, label, { size: 16 })}</g>`;
    x -= 8;
  });
  return c.svg(body);
}

export async function link({ t, mode, id, label }) {
  const c = makeCard({ w: 300, h: 90, t, mode, title: label, seconds: 10 });
  let body = logo(id, 30, 28, 34, t.text) + c.text(82, 54, label, { bold: true });
  [1, 2, 3].forEach((level, i) => (body += c.rect(258, 21 + i * 18, 12, t.squares[level], i * .25)));
  return c.svg(body);
}

export async function footer({ t, mode }) {
  const c = makeCard({ w: 1280, h: 190, t, mode, title: 'git push origin main: Everything up-to-date' });
  let body = `<g ${c.fade(0)}>${c.text(32, 54, '$ git push origin main', { size: 24, bold: true })}</g>`;
  for (let i = 0; i < 40; i++) {
    const x = 32 + i * 30.55;
    body += c.rect(x, 80, 24, t.squares[0]) + c.rect(x, 80, 24, t.squares[1 + Math.floor(i / 10)], .4 + i * .05);
  }
  body += `<g ${c.fade(2.8)}>${c.text(32, 150, 'Everything up-to-date', { size: 24 })}</g>`;
  return c.svg(body);
}
