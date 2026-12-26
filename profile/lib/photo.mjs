// Turns the photo into a 40x40 grid of shade indexes (null = background).
import sharp from 'sharp';

const WORK = 400;

function backgroundMask(px, tolerance) {
  // Background colour = median of the top edge and the upper side edges.
  const edge = [];
  for (let i = 0; i < WORK; i++) edge.push(i * 3);
  for (let y = 0; y < WORK / 2; y++) edge.push(y * WORK * 3, (y * WORK + WORK - 1) * 3);
  const bg = [0, 1, 2].map(c => edge.map(i => px[i + c]).sort((a, b) => a - b)[edge.length >> 1]);
  const like = p => Math.hypot(px[p * 3] - bg[0], px[p * 3 + 1] - bg[1], px[p * 3 + 2] - bg[2]) < tolerance;
  // Flood fill from the edges, so similar colours inside the face or shirt are kept.
  const mask = new Uint8Array(WORK * WORK);
  const stack = edge.map(i => i / 3);
  while (stack.length) {
    const p = stack.pop();
    if (mask[p] || !like(p)) continue;
    mask[p] = 1;
    const x = p % WORK;
    if (x > 0) stack.push(p - 1);
    if (x < WORK - 1) stack.push(p + 1);
    if (p >= WORK) stack.push(p - WORK);
    if (p < WORK * (WORK - 1)) stack.push(p + WORK);
  }
  return mask;
}

// Guess the head: the top part of whatever is not background.
function headCrop(mask, width, height) {
  const k = Math.max(width, height) / WORK;
  const rows = [];
  for (let y = 0; y < WORK; y++) {
    let min = WORK, max = -1, count = 0;
    for (let x = 0; x < WORK; x++) if (!mask[y * WORK + x]) { min = Math.min(min, x); max = x; count++; }
    if (count > 8) rows.push({ y, min, max });
  }
  if (!rows.length) return null;
  const top = rows[0].y;
  const upper = rows.filter(r => r.y < top + (rows.at(-1).y - top) * 0.35);
  const widths = upper.map(r => r.max - r.min).sort((a, b) => a - b);
  const head = widths[Math.floor(widths.length * 0.6)];
  const cx = upper.reduce((s, r) => s + (r.min + r.max) / 2, 0) / upper.length;
  const side = head * 1.5;
  return { cx: cx * k, cy: (top - side * 0.06 + side / 2) * k, side: side * k };
}

export async function photoGrid(path, { photoCrop, photoTolerance = 38 }) {
  const upright = await sharp(path).rotate().flatten({ background: '#ffffff' }).toColourspace('srgb').png().toBuffer();
  const { width, height } = await sharp(upright).metadata();
  const long = Math.max(width, height);
  // Pad to a square (stretching the edge pixels keeps a plain background plain).
  const square = await sharp(upright)
    .extend({ right: long - width, bottom: long - height, extendWith: 'copy' }).png().toBuffer();
  const raw = img => img.removeAlpha().raw().toBuffer();

  let crop = photoCrop && { cx: (photoCrop.x) * width, cy: (photoCrop.y) * height, side: photoCrop.size * Math.min(width, height) };
  if (!crop) {
    const small = await raw(sharp(square).resize(WORK, WORK));
    crop = headCrop(backgroundMask(small, photoTolerance), width, height) ?? { cx: width / 2, cy: height / 2, side: Math.min(width, height) };
  }
  const side = Math.round(Math.min(crop.side, width, height));
  const left = Math.round(Math.min(Math.max(crop.cx - side / 2, 0), width - side));
  const top = Math.round(Math.min(Math.max(crop.cy - side / 2, 0), height - side));
  const face = await raw(sharp(await sharp(upright).extract({ left, top, width: side, height: side }).png().toBuffer()).resize(WORK, WORK));
  const mask = backgroundMask(face, photoTolerance);

  const cells = [];
  for (let gy = 0; gy < 40; gy++) for (let gx = 0; gx < 40; gx++) {
    let sum = 0, count = 0;
    for (let y = gy * 10; y < gy * 10 + 10; y++) for (let x = gx * 10; x < gx * 10 + 10; x++) {
      const p = y * WORK + x;
      if (mask[p]) continue;
      sum += 0.2126 * face[p * 3] + 0.7152 * face[p * 3 + 1] + 0.0722 * face[p * 3 + 2];
      count++;
    }
    cells.push(count > 45 ? sum / count : null);
  }
  const lum = cells.filter(v => v !== null).sort((a, b) => a - b);
  const lo = lum[Math.floor(lum.length * 0.03)], hi = lum[Math.floor(lum.length * 0.97)];
  return cells.map(v => v === null ? null : Math.max(0, Math.min(6, Math.floor((v - lo) / (hi - lo || 1) * 7))));
}

// A drawn stand-in, used until profile/photo.jpg exists.
export function placeholderGrid() {
  return Array.from({ length: 1600 }, (_, i) => {
    const x = i % 40, y = Math.floor(i / 40);
    const e = (cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
    if (e(15.5, 17, 2, 1.3) || e(24.5, 17, 2, 1.3)) return 1;
    if (e(20, 26, 4.5, 1.3)) return 2;
    if (e(20, 13, 11, 10) && y < 13) return 1;
    if (e(20, 19, 10, 12)) return x < 16 ? 4 : x < 27 ? 5 : 4;
    if (e(20, 44, 18, 13)) return 3;
    if (e(20, 15, 11.5, 12)) return 1;
    return null;
  });
}
