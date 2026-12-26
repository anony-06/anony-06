import { makeCard, logo, C } from './kit.mjs';

const glow = (x, y, r) => `<circle class="glow" cx="${x}" cy="${y}" r="${r}" fill="url(#r)"/>`;

export async function hero(config) {
  const c = makeCard(1280, 440, `${config.name}. ${config.roles.join(', ')}. ${config.location}`);
  const mid = { anchor: 'middle' };
  let body = glow(980, 80, 360) + glow(230, 400, 340);
  for (let x = 40; x < 1280; x += 40) for (let y = 40; y < 440; y += 40) body += `<circle cx="${x}" cy="${y}" r="1.2" fill="${C.line}"/>`;
  body += c.text(640, 76, 'Xin chào, mình là', 28, { ...mid, fill: C.muted });
  body += c.text(640, 192, config.name, 132, { ...mid, bold: true, fill: 'url(#g)' });
  const slot = 4, total = config.roles.length * slot;
  config.roles.forEach((role, i) => (body += `<g class="role" opacity="${i ? 0 : 1}" style="animation-delay:${i * slot}s">${c.text(640, 272, role, 40, { ...mid, bold: true })}</g>`));
  c.wrap(config.intro, 820, 23).forEach((line, i) => (body += c.text(640, 322 + i * 34, line, 23, { ...mid, fill: C.muted })));
  body += c.text(640, 412, config.location, 21, mid);
  const on = 100 / config.roles.length;
  return c.svg(body, `.role{animation:role ${total}s infinite both}@keyframes role{0%{opacity:0;transform:translateY(14px)}4%,${on - 3}%{opacity:1;transform:translateY(0)}${on}%,100%{opacity:0;transform:translateY(-14px)}}`);
}

export async function stack(config) {
  const groups = Object.entries(config.stack);
  const c = makeCard(1280, 0, 'Công nghệ: ' + groups.flatMap(g => g[1]).join(', '));
  let y = 112, body = c.text(48, 70, 'Công nghệ', 36, { bold: true });
  for (const [group, tools] of groups) {
    body += c.text(48, y + 34, group, 22, { fill: C.muted });
    let x = 220;
    for (const tool of tools) {
      const width = Math.round(tool.length * 12 + 74);
      if (x + width > 1240) { x = 220; y += 68; }
      body += `<rect x="${x}" y="${y}" width="${width}" height="54" rx="27" fill="${C.bg2}" stroke="${C.line}"/>` + logo(tool, x + 18, y + 15, 24, C.text) + c.text(x + 52, y + 34, tool, 21);
      x += width + 14;
    }
    y += 82;
  }
  // Height depends on how the pills wrap, so the shell is made again at the right size.
  const h = y + 14, sized = makeCard(1280, h, 'Công nghệ: ' + groups.flatMap(g => g[1]).join(', '));
  sized.text(0, 0, 'Công nghệ' + groups.map(g => g[0] + g[1].join('')).join(''), 1);
  sized.text(0, 0, 'Công nghệ', 1, { bold: true });
  return sized.svg(glow(1150, 0, 300) + body);
}

export async function activity(data, sample) {
  const c = makeCard(1280, 500, `${data.total} contributions trong năm qua, ${data.commits} commits, ${data.pullRequests} pull requests, ${data.stars} stars, ${data.repos} repos${sample ? ' (dữ liệu mẫu)' : ''}`);
  let body = glow(100, 40, 300) + c.text(48, 70, 'Hoạt động GitHub', 36, { bold: true });
  if (sample) body += c.text(1232, 68, 'Sample data', 20, { fill: C.muted, anchor: 'end' });
  [['contributions', data.total], ['commits', data.commits], ['pull requests', data.pullRequests], ['stars', data.stars], ['repos', data.repos]].forEach(([label, value], i) => {
    const x = 48 + i * 240;
    body += c.text(x, 148, value.toLocaleString('en-US'), 52, { bold: true, fill: 'url(#g)' }) + c.text(x, 180, label, 20, { fill: C.muted });
  });
  const colors = ['#1B1F3D', '#33296B', '#5338A8', '#7C4DE8', '#8FB4FF'];
  const offset = data.days.length ? new Date(data.days[0].date + 'T00:00:00Z').getUTCDay() : 0;
  data.days.forEach((d, i) => {
    const col = Math.floor((i + offset) / 7), row = (i + offset) % 7;
    body += `<rect x="${48 + col * 22}" y="${214 + row * 22}" width="18" height="18" rx="5" fill="${colors[d.level]}"/>`;
  });
  const langs = Object.entries(data.languages).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const sum = Object.values(data.languages).reduce((s, v) => s + v, 0);
  let x = 48;
  langs.forEach(([name, v], i) => {
    const width = v / sum * 1184, color = [C.violet, C.blue, '#C084FC', '#38BDF8', '#6366F1'][i];
    body += `<rect x="${x}" y="400" width="${Math.max(width - 4, 2)}" height="14" rx="7" fill="${color}"/>`;
    x += width;
    body += `<circle cx="${56 + i * 236}" cy="451" r="7" fill="${color}"/>` + c.text(72 + i * 236, 458, `${name} ${Math.round(v / sum * 100)}%`, 20);
  });
  return c.svg(body);
}

export async function journey(config) {
  const items = config.journey;
  const h = 110 + items.length * 120;
  const c = makeCard(1280, h, 'Lộ trình: ' + items.map(i => `${i.when}: ${i.title}`).join(', '));
  let body = glow(1180, h, 340) + c.text(48, 70, 'Lộ trình', 36, { bold: true });
  body += `<path d="M236 122V${122 + (items.length - 1) * 120}" stroke="${C.line}" stroke-width="3"/>`;
  items.forEach((item, i) => {
    const y = 122 + i * 120;
    body += c.text(196, y + 8, item.when, 22, { anchor: 'end', fill: C.blue, bold: true })
      + `<circle cx="236" cy="${y}" r="11" fill="${C.bg}" stroke="url(#r)"/><circle class="ping" style="animation-delay:${i * .8}s" cx="236" cy="${y}" r="9" fill="${C.violet}"/>`
      + c.text(280, y + 9, item.title, 28, { bold: true }) + c.text(280, y + 48, item.text, 22, { fill: C.muted });
  });
  return c.svg(body, '.ping{animation:ping 2.4s ease-in-out infinite}@keyframes ping{50%{opacity:.35}}');
}

const TIERS = [['Đồng', '#D08B5B'], ['Bạc', '#C9D1E8'], ['Vàng', '#FBBF24'], ['Kim cương', '#67E8F9']];
const cup = (x, y, color) => `<g transform="translate(${x} ${y})"><path d="M-34 0h68v26c0 26-15 42-34 42s-34-16-34-42Z" fill="${color}"/><path d="M-34 10h-20c0 22 9 32 26 34M34 10h20c0 22-9 32-26 34" fill="none" stroke="${color}" stroke-width="7"/><path d="M-7 66h14v20H-7zM-28 86h56v14h-56z" fill="${color}"/><path d="M-22 8v18c0 12 4 20 10 26" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/></g>`;

// Cups come only from the fetched numbers; each list is the threshold for the four tiers.
export async function trophies(data, sample) {
  const list = [['Contributions', data.total, [50, 300, 1000, 3000]], ['Commits', data.commits, [50, 300, 1000, 3000]],
    ['Pull requests', data.pullRequests, [5, 25, 100, 500]], ['Stars', data.stars, [5, 50, 250, 1000]], ['Repos', data.repos, [5, 15, 40, 100]]]
    .map(([name, value, steps]) => ({ name, value, steps, tier: steps.filter(s => value >= s).length }));
  const c = makeCard(1280, 400, 'Cúp GitHub: ' + list.map(t => `${t.name} ${t.tier ? TIERS[t.tier - 1][0] : 'chưa đạt'}`).join(', ') + (sample ? ' (dữ liệu mẫu)' : ''));
  let body = glow(640, 200, 440) + c.text(48, 70, 'Cúp GitHub', 36, { bold: true })
    + c.text(1232, 68, sample ? 'Sample data' : 'Tính từ hoạt động trên GitHub', 20, { fill: C.muted, anchor: 'end' });
  list.forEach((t, i) => {
    const x = 160 + i * 240, [label, color] = t.tier ? TIERS[t.tier - 1] : ['Chưa đạt', C.line];
    body += `<g class="float" style="animation-delay:${-i * .7}s">${cup(x, 118, color)}</g>`
      + c.text(x, 270, t.name, 26, { bold: true, anchor: 'middle' }) + c.text(x, 306, label, 22, { bold: true, fill: t.tier ? color : C.muted, anchor: 'middle' })
      + c.text(x, 340, t.tier < 4 ? `${t.value} / ${t.steps[t.tier]}` : `${t.value}`, 19, { fill: C.muted, anchor: 'middle' });
    body += `<rect x="${x - 70}" y="358" width="140" height="8" rx="4" fill="${C.bg2}"/><rect x="${x - 70}" y="358" width="${t.tier < 4 ? Math.round(140 * t.value / t.steps[t.tier]) : 140}" height="8" rx="4" fill="url(#g)"/>`;
  });
  return c.svg(body, '.float{animation:float 4s ease-in-out infinite}@keyframes float{50%{transform:translateY(-8px)}}');
}

// Drawn only when config.awards has entries.
export async function awards(config) {
  const list = config.awards;
  const h = 110 + list.length * 110;
  const c = makeCard(1280, h, 'Giải thưởng: ' + list.map(a => `${a.title} (${a.year})`).join(', '));
  let body = glow(100, 0, 360) + c.text(48, 70, 'Giải thưởng', 36, { bold: true });
  list.forEach((a, i) => {
    const y = 104 + i * 110;
    body += `<g transform="translate(96 ${y + 8}) scale(.75)">${cup(0, 0, '#FBBF24')}</g>`
      + c.text(176, y + 38, a.title, 28, { bold: true }) + c.text(176, y + 72, a.org, 21, { fill: C.muted }) + c.text(1232, y + 38, String(a.year), 26, { fill: C.blue, anchor: 'end' });
  });
  return c.svg(body);
}

export async function social(id, label) {
  const c = makeCard(300, 96, label);
  c.text(0, 0, '', 1);
  return c.svg(glow(250, 0, 130) + logo(id, 46, 31, 34, 'url(#r)') + logo(id, 46, 31, 34, C.text) + c.text(100, 59, label, 29, { bold: true }));
}
