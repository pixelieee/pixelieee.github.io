// Build src/assets/portrait-braille.woff: the 256 braille patterns (U+2800–28FF) as round dots.
//
//   node scripts/braille-font.mjs
//
// The homepage portrait is braille line art (from the Pure Agent CLI), but JetBrains Mono has no braille, so the
// browser would fall back to whatever system font has it, each with its own advance and dot spacing. This font
// matches JetBrains Mono's cell (600 units wide, metrics 1020/-300) and, at line-height 1.2, puts every dot on one
// even 300-unit grid, so the portrait reads as a uniform dot matrix at any size.
import fs from 'node:fs';
import zlib from 'node:zlib';

const out = new URL('../src/assets/portrait-braille.woff', import.meta.url);
const UPM = 1000, ADVANCE = 600, ASCENT = 1020, DESCENT = -300;
const PITCH = 300, RADIUS = 104;
// With line-height 1.2em the line box runs from 960 above the baseline to 240 below; dots sit mid-cell.
const TOP = ASCENT - (ASCENT - DESCENT - 1.2 * UPM) / 2;
// Braille bit → [column, row]: bits 0–2 and 6 are the left column, 3–5 and 7 the right.
const DOTS = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [0, 3], [1, 3]];
const center = ([c, r]) => [PITCH / 2 + c * PITCH, TOP - PITCH / 2 - r * PITCH];

const u16 = (...v) => { const b = Buffer.alloc(v.length * 2); v.forEach((x, i) => b.writeUInt16BE(x & 0xffff, i * 2)); return b; };
const u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32BE(x >>> 0, i * 4)); return b; };
const pad4 = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
const checksum = (b) => { let s = 0; const p = pad4(b); for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0; return s; };

// Glyph 0 is .notdef (empty), 1–8 are single dots, 9–264 are the patterns, built from the dots as composites.
// A dot is eight off-curve points on an octagon whose edge midpoints (the implied on-curve points) lie on the circle.
function dot(bit) {
  const [cx, cy] = center(DOTS[bit]);
  const R = RADIUS / Math.cos(Math.PI / 8);
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = -(i * Math.PI) / 4 + Math.PI / 8; // clockwise
    return [Math.round(cx + R * Math.cos(a)), Math.round(cy + R * Math.sin(a))];
  });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const deltas = (vs) => vs.map((v, i) => v - (i ? vs[i - 1] : 0));
  return Buffer.concat([
    u16(1, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), 7, 0),
    Buffer.alloc(8), // flags: off-curve, 16-bit deltas
    u16(...deltas(xs)), u16(...deltas(ys)),
  ]);
}
const bounds = (bits) => {
  const cs = bits.map((b) => center(DOTS[b]));
  return [Math.min(...cs.map((c) => c[0])) - RADIUS, Math.min(...cs.map((c) => c[1])) - RADIUS,
    Math.max(...cs.map((c) => c[0])) + RADIUS, Math.max(...cs.map((c) => c[1])) + RADIUS];
};
function pattern(mask) {
  const bits = [0, 1, 2, 3, 4, 5, 6, 7].filter((b) => mask & (1 << b));
  if (!bits.length) return Buffer.alloc(0);
  // ARGS_ARE_XY_VALUES with byte offsets (0, 0); MORE_COMPONENTS on all but the last.
  const parts = bits.map((b, i) => Buffer.concat([u16(0x0002 | (i < bits.length - 1 ? 0x0020 : 0), 1 + b), Buffer.from([0, 0])]));
  return Buffer.concat([u16(-1, ...bounds(bits)), ...parts]);
}

const glyphs = [Buffer.alloc(0), ...DOTS.map((_, b) => dot(b)), ...Array.from({ length: 256 }, (_, m) => pattern(m))];
const numGlyphs = glyphs.length;
const glyf = Buffer.concat(glyphs.map(pad4));
const loca = u32(...glyphs.reduce((offs, g) => [...offs, offs.at(-1) + pad4(g).length], [0]));
const [xMin, yMin, xMax, yMax] = bounds([0, 1, 2, 3, 4, 5, 6, 7]);

const name = (() => {
  const strings = [[1, 'Portrait Braille'], [2, 'Regular'], [3, 'PortraitBraille-Regular-1.0'], [4, 'Portrait Braille Regular'],
    [5, 'Version 1.000'], [6, 'PortraitBraille-Regular']].map(([id, s]) => [id, Buffer.from(s, 'utf16le').swap16()]);
  let offset = 0;
  const records = strings.map(([id, s]) => { const r = u16(3, 1, 0x409, id, s.length, offset); offset += s.length; return r; });
  return Buffer.concat([u16(0, strings.length, 6 + 12 * strings.length), ...records, ...strings.map((s) => s[1])]);
})();

const tables = {
  'OS/2': Buffer.concat([
    u16(4, ADVANCE, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0),
    Buffer.from([2, 0, 5, 9, 0, 0, 0, 0, 0, 0]), // panose: monospaced
    u32(0, 0, 0, 0), Buffer.from('NONE'),
    u16(0x40, 0x2800, 0x28ff, ASCENT, DESCENT, 0, ASCENT, -DESCENT), u32(1, 0), u16(550, 730, 0, 0x20, 0),
  ]),
  cmap: Buffer.concat([u16(0, 1, 3, 1), u32(12), u16(4, 32, 0, 4, 4, 1, 0, 0x28ff, 0xffff, 0, 0x2800, 0xffff, 9 - 0x2800, 1, 0, 0)]),
  glyf,
  head: Buffer.concat([u32(0x10000, 0x10000, 0, 0x5f0f3cf5), u16(0x0003, UPM), u32(0, 0, 0, 0), u16(xMin, yMin, xMax, yMax, 0, 6, 2, 1, 0)]),
  hhea: Buffer.concat([u32(0x10000), u16(ASCENT, DESCENT, 0, ADVANCE, 0, 0, xMax, 1, 0, 0, 0, 0, 0, 0, 0, 1)]),
  hmtx: u16(ADVANCE, 0, ...Array(numGlyphs - 1).fill(0)),
  loca,
  maxp: Buffer.concat([u32(0x10000), u16(numGlyphs, 8, 1, 64, 8, 1, 0, 0, 0, 0, 0, 0, 8, 1)]),
  name,
  post: Buffer.concat([u32(0x30000, 0), u16(-100, 50), u32(1, 0, 0, 0, 0)]),
};
const tags = Object.keys(tables).sort();

// The plain sfnt, only to compute head.checkSumAdjustment; the file itself is WOFF (zlib per table).
// Table checksums are taken with checkSumAdjustment still 0, as the spec requires.
const sums = Object.fromEntries(tags.map((tag) => [tag, checksum(tables[tag])]));
const n = tags.length, log = Math.floor(Math.log2(n));
let offset = 12 + 16 * n;
const dir = [], body = [];
for (const tag of tags) {
  dir.push(Buffer.concat([Buffer.from(tag), u32(sums[tag], offset, tables[tag].length)]));
  body.push(pad4(tables[tag]));
  offset += pad4(tables[tag]).length;
}
const sfnt = Buffer.concat([u32(0x10000), u16(n, 16 * 2 ** log, log, 16 * n - 16 * 2 ** log), ...dir, ...body]);
tables.head.writeUInt32BE((0xb1b0afba - checksum(sfnt)) >>> 0, 8);

let woffOffset = 44 + 20 * n;
const entries = [], data = [];
for (const tag of tags) {
  const raw = tables[tag], z = zlib.deflateSync(raw, { level: 9 });
  const stored = z.length < raw.length ? z : raw;
  entries.push(Buffer.concat([Buffer.from(tag), u32(woffOffset, stored.length, raw.length, sums[tag])]));
  data.push(pad4(stored));
  woffOffset += pad4(stored).length;
}
const woff = Buffer.concat([Buffer.from('wOFF'), u32(0x10000, woffOffset), u16(n, 0), u32(sfnt.length), u16(1, 0), u32(0, 0, 0, 0, 0), ...entries, ...data]);
fs.writeFileSync(out, woff);
console.log(`src/assets/portrait-braille.woff: ${woff.length} bytes, ${numGlyphs} glyphs`);
