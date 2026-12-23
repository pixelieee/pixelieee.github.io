/**
 * Pure Canvas 2D architectural pen-and-watercolor translucent glass Code City engine (v3).
 * Zero external dependencies:
 * - Cohesive Squarified Treemap metropolitan layout with narrow architectural avenues & internal cross-streets
 * - 6 VibeMap architectural building archetypes (tapered frustum skyscrapers, stepped composite towers
 *   with side bays & prismatic glass sheen, diagrid curtain-wall midrises, cantilevered modernist boxes,
 *   pitched/chamfered pavilions, and low courtyard skylight blocks)
 * - Cold-pressed Arches watercolor paper (#f1eee8) & luminous sea-glass / steel-blue / warm-plaster palette
 * - Low-altitude double-rail viaduct arcs anchored at 28–52% facade height + dashed street conduits
 * - Real-time interactive district Minimap, F1–F6 elevation ruler, 1:250 graphic scale bar,
 *   selected-tower architectural dissection (bounding cage, top tag, horizontal file leader),
 *   and a 2.5× vector-crisp circular magnifying Loupe (shortcut: Z).
 */

export interface CodeCityDistrict {
  id: string;
  code: string;
  labelZh: string;
  labelEn: string;
}

/**
 * Compact columnar building tuple from schema v2:
 * [id, label, path, distIdx, langIdx, prodSloc, testSloc, prodFiles, testFiles, sccIdx, topRel, topLines]
 */
export type CodeCityBuildingTuple = [
  string,
  string,
  string,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number,
];

export type CodeCitySccEntry = [string, number, string, string];
export type CodeCityCycleEdgeTuple = [string, string, string];

export interface CodeCityRepoRaw {
  id: string;
  name: string;
  shortName: string;
  fullSha: string;
  shortSha: string;
  commitDate: string;
  githubRepo: string | null;
  repoSlug: string;
  language: string;
  grade: string;
  aai: number;
  independence: number;
  infoQuality: number;
  vibemapCycles: number | null;
  partialScan: boolean;
  summaryZh: string;
  summaryEn: string;
  totals: {
    prodSloc: number;
    testSloc: number;
    prodFiles: number;
    testFiles: number;
    buildings: number;
    cycleBuildings: number;
  };
  langCounts: Array<[number, number]>;
  stripPrefixes?: string[];
  districts: CodeCityDistrict[];
  sccCatalog: CodeCitySccEntry[];
  landmarks: string[];
  notes: Record<string, [string, string]>;
  b: CodeCityBuildingTuple[];
  cycleEdges: CodeCityCycleEdgeTuple[];
}

export interface CodeCityDataset {
  schemaVersion: number;
  generatedAt: string;
  defaultRepo: string;
  langs: string[];
  repos: CodeCityRepoRaw[];
}

export interface DecodedBuilding {
  id: string;
  label: string;
  path: string;
  distIdx: number;
  district: string;
  langIdx: number;
  lang: string;
  prodSloc: number;
  testSloc: number;
  prodFiles: number;
  testFiles: number;
  sccIdx: number;
  inCycle: boolean;
  sccSize: number;
  cycleKind: string;
  sccLabelZh: string;
  sccLabelEn: string;
  topFile: { path: string; lines: number };
  noteZh: string;
  noteEn: string;
  isLandmark: boolean;
}

export interface DecodedRepo extends Omit<CodeCityRepoRaw, 'b' | 'cycleEdges'> {
  buildings: DecodedBuilding[];
  cycleEdges: Array<{ from: string; to: string; kind: string }>;
}

interface Pt {
  x: number;
  y: number;
}

interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

type Archetype =
  | 'tapered_frustum'
  | 'stepped_composite'
  | 'diagrid_midrise'
  | 'cantilever_boxes'
  | 'pitched_pavilion'
  | 'low_courtyard';

interface Parcel {
  id: string;
  code: string;
  labelZh: string;
  labelEn: string;
  dominantLang: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  subStreets: Array<{ x0: number; y0: number; x1: number; y1: number }>;
}

interface ParkProp {
  wx: number;
  wy: number;
  kind: 'tree' | 'conifer' | 'dome' | 'pond' | 'pedestrian';
  r: number;
  seed: number;
}

interface LayoutNode extends DecodedBuilding {
  wx: number;
  wy: number;
  hw: number;
  hd: number;
  depth: number;
  maxSloc: number;
  seed: number;
  archetype: Archetype;
}

interface OverviewBridge {
  from: string;
  to: string;
}

interface Layout {
  parcels: Parcel[];
  nodes: LayoutNode[];
  props: ParkProp[];
  overviewBridges: OverviewBridge[];
  avenues: Array<{ x0: number; y0: number; x1: number; y1: number }>;
  totalW: number;
  totalH: number;
  maxSloc: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface HitPoly {
  id: string;
  path: string;
  poly: Pt[];
  center: Pt;
}

export interface CodeCityInstanceApi {
  lang: 'zh' | 'en';
  isVisible: () => boolean;
  resize: () => void;
  redraw: () => void;
  destroy: () => void;
  getState: () => {
    repoId: string;
    excludeTests: boolean;
    highlightCycles: boolean;
    loupe: boolean;
    fullscreen: boolean;
    testFactor: number;
    zoom: number;
    panX: number;
    panY: number;
    maxPanX: number;
    maxPanY: number;
    selectedId: string | null;
    renderedHeights: Record<
      string,
      { path: string; currentHeight: number; fullHeight: number; prodSloc: number; testSloc: number }
    >;
    hitPoints: Array<{ id: string; path: string; x: number; y: number }>;
  };
  selectBuilding: (id: string | null) => void;
}

interface GlassMaterial {
  left: string;
  leftTop: string;
  right: string;
  rightTop: string;
  top: string;
  core: string;
  stroke: string;
  mullion: string;
}

const LANG_DISPLAY: Record<string, { name: string; colorLight: string; colorDark: string }> = {
  ts: { name: 'TYPESCRIPT', colorLight: '#6b9a9b', colorDark: '#69b0b2' },
  vue: { name: 'VUE', colorLight: '#5f9982', colorDark: '#65b393' },
  rs: { name: 'RUST', colorLight: '#6b859e', colorDark: '#789ec4' },
  py: { name: 'PYTHON', colorLight: '#6f9288', colorDark: '#74ad9b' },
  js: { name: 'JAVASCRIPT', colorLight: '#b29c82', colorDark: '#c4ab8c' },
  doc: { name: 'DOCS/CFG', colorLight: '#baa292', colorDark: '#c0a493' },
  other: { name: 'OTHER', colorLight: '#87939e', colorDark: '#8fa0b0' },
};

/**
 * Sampled 1:1 from CrommaCode VibeMap (paper #f1eee8, sea-glass #98a0a2,
 * warm plaster #cac6c1, Codex Rust silver-steel #b4b7b7).
 */
const GLASS_PALETTES_LIGHT: Record<string, GlassMaterial> = {
  ts: {
    left: 'rgba(144, 184, 186, 0.25)',
    leftTop: 'rgba(176, 208, 208, 0.19)',
    right: 'rgba(92, 140, 148, 0.36)',
    rightTop: 'rgba(118, 164, 170, 0.29)',
    top: 'rgba(184, 212, 210, 0.29)',
    core: 'rgba(104, 144, 150, 0.19)',
    stroke: 'rgba(36, 54, 60, 0.66)',
    mullion: 'rgba(40, 62, 68, 0.23)',
  },
  vue: {
    left: 'rgba(124, 178, 156, 0.25)',
    leftTop: 'rgba(156, 204, 184, 0.19)',
    right: 'rgba(82, 138, 120, 0.36)',
    rightTop: 'rgba(108, 162, 144, 0.29)',
    top: 'rgba(174, 210, 194, 0.29)',
    core: 'rgba(88, 142, 124, 0.19)',
    stroke: 'rgba(34, 56, 48, 0.65)',
    mullion: 'rgba(38, 66, 56, 0.23)',
  },
  rs: {
    left: 'rgba(134, 158, 180, 0.26)',
    leftTop: 'rgba(164, 184, 202, 0.20)',
    right: 'rgba(90, 118, 144, 0.37)',
    rightTop: 'rgba(116, 142, 166, 0.30)',
    top: 'rgba(178, 196, 212, 0.28)',
    core: 'rgba(98, 122, 146, 0.21)',
    stroke: 'rgba(38, 50, 64, 0.68)',
    mullion: 'rgba(44, 58, 74, 0.23)',
  },
  py: {
    left: 'rgba(136, 168, 158, 0.25)',
    leftTop: 'rgba(166, 194, 184, 0.19)',
    right: 'rgba(94, 130, 120, 0.36)',
    rightTop: 'rgba(118, 152, 142, 0.29)',
    top: 'rgba(180, 204, 196, 0.28)',
    core: 'rgba(98, 134, 124, 0.19)',
    stroke: 'rgba(38, 54, 50, 0.65)',
    mullion: 'rgba(44, 62, 56, 0.23)',
  },
  js: {
    left: 'rgba(198, 184, 168, 0.25)',
    leftTop: 'rgba(216, 206, 194, 0.19)',
    right: 'rgba(158, 144, 128, 0.34)',
    rightTop: 'rgba(180, 168, 154, 0.27)',
    top: 'rgba(220, 210, 198, 0.28)',
    core: 'rgba(150, 138, 124, 0.16)',
    stroke: 'rgba(62, 56, 50, 0.60)',
    mullion: 'rgba(72, 64, 58, 0.21)',
  },
  doc: {
    left: 'rgba(202, 186, 172, 0.24)',
    leftTop: 'rgba(220, 208, 196, 0.18)',
    right: 'rgba(166, 150, 136, 0.32)',
    rightTop: 'rgba(186, 172, 160, 0.26)',
    top: 'rgba(224, 214, 204, 0.26)',
    core: 'rgba(154, 140, 128, 0.15)',
    stroke: 'rgba(68, 60, 54, 0.56)',
    mullion: 'rgba(78, 70, 62, 0.19)',
  },
  other: {
    left: 'rgba(152, 164, 172, 0.24)',
    leftTop: 'rgba(178, 188, 196, 0.18)',
    right: 'rgba(114, 128, 138, 0.34)',
    rightTop: 'rgba(136, 148, 158, 0.27)',
    top: 'rgba(192, 200, 208, 0.26)',
    core: 'rgba(118, 132, 142, 0.17)',
    stroke: 'rgba(46, 54, 62, 0.62)',
    mullion: 'rgba(52, 62, 70, 0.21)',
  },
};

const GLASS_PALETTES_DARK: Record<string, GlassMaterial> = {
  ts: {
    left: 'rgba(104, 174, 176, 0.20)',
    leftTop: 'rgba(134, 198, 200, 0.15)',
    right: 'rgba(68, 134, 140, 0.31)',
    rightTop: 'rgba(88, 154, 160, 0.25)',
    top: 'rgba(148, 206, 208, 0.19)',
    core: 'rgba(98, 178, 182, 0.22)',
    stroke: 'rgba(158, 212, 216, 0.54)',
    mullion: 'rgba(160, 214, 218, 0.17)',
  },
  vue: {
    left: 'rgba(94, 174, 144, 0.20)',
    leftTop: 'rgba(124, 198, 170, 0.15)',
    right: 'rgba(62, 134, 108, 0.31)',
    rightTop: 'rgba(82, 154, 128, 0.25)',
    top: 'rgba(140, 208, 180, 0.19)',
    core: 'rgba(88, 176, 144, 0.22)',
    stroke: 'rgba(150, 212, 186, 0.54)',
    mullion: 'rgba(152, 214, 188, 0.17)',
  },
  rs: {
    left: 'rgba(110, 152, 192, 0.21)',
    leftTop: 'rgba(138, 178, 214, 0.16)',
    right: 'rgba(72, 114, 154, 0.32)',
    rightTop: 'rgba(94, 136, 176, 0.26)',
    top: 'rgba(152, 190, 222, 0.19)',
    core: 'rgba(106, 156, 204, 0.23)',
    stroke: 'rgba(160, 196, 228, 0.56)',
    mullion: 'rgba(162, 198, 230, 0.17)',
  },
  py: {
    left: 'rgba(106, 166, 150, 0.20)',
    leftTop: 'rgba(136, 192, 176, 0.15)',
    right: 'rgba(70, 128, 112, 0.31)',
    rightTop: 'rgba(90, 148, 132, 0.25)',
    top: 'rgba(150, 202, 186, 0.19)',
    core: 'rgba(98, 168, 148, 0.22)',
    stroke: 'rgba(154, 204, 190, 0.54)',
    mullion: 'rgba(156, 206, 192, 0.17)',
  },
  js: {
    left: 'rgba(182, 162, 136, 0.19)',
    leftTop: 'rgba(204, 186, 162, 0.14)',
    right: 'rgba(142, 122, 98, 0.29)',
    rightTop: 'rgba(164, 144, 120, 0.23)',
    top: 'rgba(212, 196, 174, 0.18)',
    core: 'rgba(184, 158, 126, 0.19)',
    stroke: 'rgba(206, 188, 164, 0.48)',
    mullion: 'rgba(206, 188, 164, 0.15)',
  },
  doc: {
    left: 'rgba(180, 158, 144, 0.17)',
    leftTop: 'rgba(200, 180, 168, 0.13)',
    right: 'rgba(140, 118, 106, 0.26)',
    rightTop: 'rgba(160, 138, 126, 0.21)',
    top: 'rgba(208, 188, 176, 0.16)',
    core: 'rgba(176, 150, 136, 0.17)',
    stroke: 'rgba(198, 178, 166, 0.44)',
    mullion: 'rgba(198, 178, 166, 0.13)',
  },
  other: {
    left: 'rgba(132, 148, 166, 0.19)',
    leftTop: 'rgba(158, 174, 190, 0.14)',
    right: 'rgba(94, 112, 130, 0.29)',
    rightTop: 'rgba(116, 134, 152, 0.23)',
    top: 'rgba(172, 186, 202, 0.18)',
    core: 'rgba(132, 152, 174, 0.20)',
    stroke: 'rgba(174, 190, 206, 0.48)',
    mullion: 'rgba(174, 190, 206, 0.15)',
  },
};

function fmtK(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.round(n));
}

function escHtml(s: string | null | undefined): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function encodeGithubPath(filePath: string): string {
  return filePath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

function isDark(): boolean {
  return document.documentElement.dataset.theme === 'dark';
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function pointInPoly(px: number, py: number, pts: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x;
    const yi = pts[i].y;
    const xj = pts[j].x;
    const yj = pts[j].y;
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function deriveShortLabel(dirPath: string, stripPrefixes: string[] = []): string {
  let s = dirPath;
  for (const pref of stripPrefixes) {
    if (s.startsWith(pref)) {
      s = s.slice(pref.length);
      break;
    }
  }
  const parts = s.split('/').filter(Boolean);
  if (parts.length > 3) return parts.slice(-3).join('/');
  return s || dirPath;
}

function decodeRepo(raw: CodeCityRepoRaw, langs: string[]): DecodedRepo {
  const landmarkSet = new Set(raw.landmarks || []);
  const stripPrefixes = raw.stripPrefixes || [];
  const buildings: DecodedBuilding[] = raw.b.map((t) => {
    const [id, rawLabel, bPath, distIdx, langIdx, prodSloc, testSloc, prodFiles, testFiles, sccIdx, topRel, topLines] = t;
    const label = rawLabel || deriveShortLabel(bPath, stripPrefixes);
    const dist = raw.districts[distIdx] || raw.districts[0];
    const scc = raw.sccCatalog[sccIdx] || ['none', 0, '无环（DAG）', 'Acyclic (DAG)'];
    const topPath = topRel.startsWith('/') ? topRel.slice(1) : `${bPath}/${topRel}`;
    const lang = langs[langIdx] || 'ts';
    const notePair = raw.notes?.[id];
    const totalSloc = prodSloc + testSloc;
    const testPct = totalSloc > 0 ? Math.round((testSloc / totalSloc) * 100) : 0;
    const langTitle = (LANG_DISPLAY[lang]?.name || lang.toUpperCase()).toLowerCase();

    const defaultNoteZh =
      prodFiles === 0 && testFiles > 0
        ? `纯测试子目录（${testFiles} 个测试文件，${testSloc.toLocaleString()} SLOC）；开启「剔除测试文件」后高度归零。`
        : testPct >= 45
          ? `包含 ${prodFiles} 个生产文件与 ${testFiles} 个测试文件（测试占 ${testPct}% SLOC），主语言 ${langTitle}。`
          : `归属 ${dist.labelZh}，共 ${prodFiles + testFiles} 个代码文件，主语言 ${langTitle}，最大文件 ${topLines.toLocaleString()} 行。`;

    const defaultNoteEn =
      prodFiles === 0 && testFiles > 0
        ? `Pure test directory (${testFiles} test files, ${testSloc.toLocaleString()} SLOC); drops to zero when Exclude Tests is active.`
        : testPct >= 45
          ? `Holds ${prodFiles} production and ${testFiles} test files (${testPct}% test SLOC), primarily ${langTitle}.`
          : `Part of ${dist.labelEn} (${prodFiles + testFiles} code files, primary ${langTitle}; largest file ${topLines.toLocaleString()} lines).`;

    return {
      id,
      label,
      path: bPath,
      distIdx,
      district: dist.id,
      langIdx,
      lang,
      prodSloc,
      testSloc,
      prodFiles,
      testFiles,
      sccIdx,
      inCycle: sccIdx > 0 && scc[0] !== 'none',
      sccSize: scc[1],
      cycleKind: scc[0],
      sccLabelZh: scc[2],
      sccLabelEn: scc[3],
      topFile: { path: topPath, lines: topLines },
      noteZh: notePair ? notePair[0] : defaultNoteZh,
      noteEn: notePair ? notePair[1] : defaultNoteEn,
      isLandmark: landmarkSet.has(id),
    };
  });

  return {
    ...raw,
    buildings,
    cycleEdges: raw.cycleEdges.map(([from, to, kind]) => ({ from, to, kind })),
  };
}

/**
 * Generates an offscreen tileable Arches cold-pressed watercolor paper pattern once per theme.
 * Calibrated directly to sampled VibeMap paper (#f1eee8, pixel grain #ece9e3..#f4f1ec).
 */
const paperPatternCache: Partial<Record<'light' | 'dark', HTMLCanvasElement>> = {};

function getPaperTile(dark: boolean): HTMLCanvasElement {
  const key = dark ? 'dark' : 'light';
  if (paperPatternCache[key]) return paperPatternCache[key]!;

  const tile = document.createElement('canvas');
  tile.width = 256;
  tile.height = 256;
  const g = tile.getContext('2d')!;

  g.fillStyle = dark ? '#101419' : '#f1eee8';
  g.fillRect(0, 0, 256, 256);

  let s = dark ? 13379 : 42069;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Micro cold-pressed paper tooth (strictly centered around #f1eee8 = rgb(241, 238, 232))
  const img = g.getImageData(0, 0, 256, 256);
  const d = img.data;
  const baseR = dark ? 16 : 241;
  const baseG = dark ? 20 : 238;
  const baseB = dark ? 25 : 232;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() + rand() - 1) * (dark ? 4.2 : 5.2);
    d[i] = Math.max(0, Math.min(255, baseR + n));
    d[i + 1] = Math.max(0, Math.min(255, baseG + n * 0.97));
    d[i + 2] = Math.max(0, Math.min(255, baseB + n * 0.92));
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);

  // Ultra-subtle organic cotton paper fibers
  for (let i = 0; i < 460; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const len = 1.6 + rand() * 4.8;
    const ang = rand() * Math.PI;
    g.strokeStyle = dark
      ? rand() > 0.5
        ? 'rgba(156, 184, 204, 0.025)'
        : 'rgba(0, 0, 0, 0.055)'
      : rand() > 0.5
        ? 'rgba(164, 156, 142, 0.062)'
        : 'rgba(255, 254, 250, 0.14)';
    g.lineWidth = 0.52;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }

  paperPatternCache[key] = tile;
  return tile;
}

/**
 * Bruls-Huizing-van Wijk Squarified Treemap subdivision.
 * Packs positive-weighted items seamlessly into `bounds` with minimal aspect ratios.
 */
interface TreemapInput<T> {
  item: T;
  weight: number;
}
interface TreemapCell<T> extends Rect {
  item: T;
}

function squarify<T>(inputs: Array<TreemapInput<T>>, bounds: Rect): Array<TreemapCell<T>> {
  const result: Array<TreemapCell<T>> = [];
  if (inputs.length === 0) return result;

  const totalW = inputs.reduce((s, it) => s + Math.max(1e-6, it.weight), 0);
  const bw = Math.max(1e-6, bounds.x1 - bounds.x0);
  const bh = Math.max(1e-6, bounds.y1 - bounds.y0);
  const totalArea = bw * bh;
  const scale = totalArea / totalW;

  const items = inputs
    .map((it) => ({ item: it.item, area: Math.max(1e-6, it.weight) * scale }))
    .sort((a, b) => b.area - a.area);

  let rx0 = bounds.x0;
  let ry0 = bounds.y0;
  let rx1 = bounds.x1;
  let ry1 = bounds.y1;

  const worstAspect = (row: Array<{ area: number }>, side: number): number => {
    if (!row.length || side <= 1e-6) return Infinity;
    let sum = 0;
    let maxA = 0;
    let minA = Infinity;
    for (const r of row) {
      sum += r.area;
      if (r.area > maxA) maxA = r.area;
      if (r.area < minA) minA = r.area;
    }
    const s2 = side * side;
    const sum2 = sum * sum;
    if (sum2 <= 1e-9 || minA <= 1e-9) return Infinity;
    return Math.max((s2 * maxA) / sum2, sum2 / (s2 * minA));
  };

  let idx = 0;
  while (idx < items.length) {
    const w = Math.max(1e-6, rx1 - rx0);
    const h = Math.max(1e-6, ry1 - ry0);
    const verticalStrip = w >= h; // lay out along shorter side h (vertical strip on left)
    const side = verticalStrip ? h : w;

    const row: typeof items = [items[idx++]];
    let curWorst = worstAspect(row, side);
    while (idx < items.length) {
      const next = items[idx];
      const nextRow = [...row, next];
      const nextWorst = worstAspect(nextRow, side);
      if (nextWorst <= curWorst) {
        row.push(next);
        curWorst = nextWorst;
        idx++;
      } else {
        break;
      }
    }

    const rowArea = row.reduce((s, r) => s + r.area, 0);
    if (verticalStrip) {
      const stripW = Math.min(w, rowArea / side);
      let cy = ry0;
      for (const r of row) {
        const ch = stripW > 1e-6 ? r.area / stripW : side / row.length;
        result.push({ item: r.item, x0: rx0, y0: cy, x1: rx0 + stripW, y1: Math.min(ry1, cy + ch) });
        cy += ch;
      }
      rx0 += stripW;
    } else {
      const stripH = Math.min(h, rowArea / side);
      let cx = rx0;
      for (const r of row) {
        const cw = stripH > 1e-6 ? r.area / stripH : side / row.length;
        result.push({ item: r.item, x0: cx, y0: ry0, x1: Math.min(rx1, cx + cw), y1: ry0 + stripH });
        cx += cw;
      }
      ry0 += stripH;
    }
  }

  return result;
}

function slocToHeight(sloc: number, maxSloc: number, dense: boolean): number {
  if (sloc <= 0) return 0;
  const norm = Math.min(1, sloc / Math.max(1, maxSloc));
  // Graceful terraced VibeMap skyline: dramatic peaks with ample calm drafting sky for 4-5 callouts
  const peak = dense ? 114 : 134;
  return Math.max(dense ? 6.5 : 8.5, Math.pow(norm, 0.48) * peak);
}

/**
 * Deterministic selection among 6 real VibeMap architectural archetypes.
 */
function pickArchetype(b: DecodedBuilding, fullH: number, aspect: number, seed: number): Archetype {
  const r = seed % 100;
  const p = b.path.toLowerCase();

  // Low blocks: small configs, docs, helpers
  if (fullH < 19) {
    if (b.lang === 'js' || b.lang === 'doc' || r < 34) return 'cantilever_boxes';
    return 'low_courtyard';
  }

  // Tall flagship skyscrapers & primary towers
  if (fullH >= 56) {
    if (b.lang === 'doc' || b.lang === 'js') return r < 48 ? 'cantilever_boxes' : 'stepped_composite';
    if (b.isLandmark || b.inCycle) {
      return r < 58 ? 'tapered_frustum' : 'stepped_composite';
    }
    return r < 56 ? 'tapered_frustum' : r < 84 ? 'stepped_composite' : 'diagrid_midrise';
  }

  // Mid-tall towers (32..56)
  if (fullH >= 32) {
    if (b.lang === 'js' || b.lang === 'doc') return r < 62 ? 'cantilever_boxes' : 'pitched_pavilion';
    if (/tool|script|bench|eval|cli|cmd/.test(p) && r < 45) return 'pitched_pavilion';
    if (r < 40) return 'tapered_frustum';
    if (r < 64) return 'stepped_composite';
    if (r < 86) return 'diagrid_midrise';
    return 'cantilever_boxes';
  }

  // Mid-low blocks (19..32)
  if (b.lang === 'js' || b.lang === 'doc') {
    return r < 60 ? 'cantilever_boxes' : 'low_courtyard';
  }
  if (/tool|script|bench|test|example|fixture/.test(p) && r < 44) return 'pitched_pavilion';
  if (aspect > 1.32 || aspect < 0.76) {
    return r < 50 ? 'cantilever_boxes' : 'diagrid_midrise';
  }
  if (r < 34) return 'diagrid_midrise';
  if (r < 62) return 'cantilever_boxes';
  if (r < 82) return 'pitched_pavilion';
  return 'low_courtyard';
}

/**
 * Cohesive Squarified Treemap metropolitan urban planner:
 * - Packs all districts seamlessly into one compact organic metropolis rectangle (~1.46:1)
 *   separated only by crisp narrow architectural avenues (0.64–0.84 units wide — NO isolated islands!)
 * - Subdivides large districts with clean internal cross-streets and Squarified BSP building lots
 * - Assigns realistic varied rectangular building footprints & 6 VibeMap architectural forms
 * - Populates sidewalk corners & pocket plazas with fine-ink domes, trees, conifers, ponds & pedestrians
 */
function computeLayout(repo: DecodedRepo): Layout {
  const byDist = new Map<string, DecodedBuilding[]>();
  for (const d of repo.districts) byDist.set(d.id, []);
  for (const b of repo.buildings) {
    const arr = byDist.get(b.district);
    if (arr) arr.push(b);
    else byDist.set(b.district, [b]);
  }

  const dense = repo.buildings.length > 90;
  let maxSloc = 1;
  let maxFiles = 1;
  for (const rb of repo.buildings) {
    if (rb.prodSloc + rb.testSloc > maxSloc) maxSloc = rb.prodSloc + rb.testSloc;
    if (rb.prodFiles + rb.testFiles > maxFiles) maxFiles = rb.prodFiles + rb.testFiles;
  }

  const lotWeight = (b: DecodedBuilding): number => {
    const files = Math.max(1, b.prodFiles + b.testFiles);
    const sloc = Math.max(1, b.prodSloc + b.testSloc);
    const fNorm = Math.min(1, files / Math.max(4, maxFiles * 0.34));
    const sNorm = Math.min(1, sloc / Math.max(120, maxSloc * 0.42));
    return 0.68 + 1.15 * Math.pow(fNorm, 0.44) + 0.58 * Math.pow(sNorm, 0.38);
  };

  // Compute each district's total weight and dominant language
  const distPlans = repo.districts
    .map((d) => {
      const list = (byDist.get(d.id) || []).slice();
      const langMap = new Map<string, number>();
      let weightSum = 0;
      for (const b of list) {
        weightSum += lotWeight(b);
        langMap.set(b.lang, (langMap.get(b.lang) || 0) + b.prodSloc + b.testSloc);
      }
      let dominantLang = 'ts';
      let bestL = -1;
      for (const [lg, sc] of langMap) {
        if (sc > bestL) {
          bestL = sc;
          dominantLang = lg;
        }
      }
      return { ...d, buildings: list, weight: Math.max(1.2, weightSum), dominantLang };
    })
    .filter((d) => d.buildings.length > 0);

  // Compact metropolis envelope (aspect ~1.52:1) with serene sidewalk breathing space between slender towers
  const totalWeight = distPlans.reduce((s, d) => s + d.weight, 0);
  const unitAreaPerWeight = dense ? 1.24 : 2.10;
  const totalArea = totalWeight * unitAreaPerWeight + distPlans.length * (dense ? 2.2 : 3.2);
  const cityAspect = 1.52;
  const cityW = Math.sqrt(totalArea * cityAspect);
  const cityH = Math.sqrt(totalArea / cityAspect);

  const cityBounds: Rect = {
    x0: -cityW * 0.5,
    y0: -cityH * 0.5,
    x1: cityW * 0.5,
    y1: cityH * 0.5,
  };

  // Top-level Squarified Treemap for districts -> cohesive metropolis with narrow crisp avenues!
  const distCells = squarify(
    distPlans.map((d) => ({ item: d, weight: d.weight })),
    cityBounds
  );

  // Crisp narrow architectural avenues between blocks (0.72..0.92 total width)
  const halfAvenue = dense ? 0.36 : 0.46;
  const parcelPad = dense ? 0.18 : 0.28;

  const parcels: Parcel[] = [];
  const nodes: LayoutNode[] = [];
  const props: ParkProp[] = [];
  const avenues: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  // Record avenue centerlines along internal boundaries of district treemap cells
  for (const dc of distCells) {
    if (Math.abs(dc.x0 - cityBounds.x0) > 0.05) {
      avenues.push({ x0: dc.x0, y0: dc.y0, x1: dc.x0, y1: dc.y1 });
    }
    if (Math.abs(dc.y0 - cityBounds.y0) > 0.05) {
      avenues.push({ x0: dc.x0, y0: dc.y0, x1: dc.x1, y1: dc.y0 });
    }
  }

  for (const dc of distCells) {
    const d = dc.item;
    const rawW = dc.x1 - dc.x0;
    const rawH = dc.y1 - dc.y0;
    const insetX = Math.min(halfAvenue, rawW * 0.14);
    const insetY = Math.min(halfAvenue, rawH * 0.14);

    const px0 = dc.x0 + insetX;
    const py0 = dc.y0 + insetY;
    const px1 = dc.x1 - insetX;
    const py1 = dc.y1 - insetY;

    minX = Math.min(minX, px0);
    maxX = Math.max(maxX, px1);
    minY = Math.min(minY, py0);
    maxY = Math.max(maxY, py1);

    const innerBounds: Rect = {
      x0: px0 + Math.min(parcelPad, (px1 - px0) * 0.08),
      y0: py0 + Math.min(parcelPad, (py1 - py0) * 0.08),
      x1: px1 - Math.min(parcelPad, (px1 - px0) * 0.08),
      y1: py1 - Math.min(parcelPad, (py1 - py0) * 0.08),
    };

    const subStreets: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];

    // Sort buildings by SLOC desc, then distribute into 1 or 2 sub-blocks separated by an internal street if dense
    const sortedB = d.buildings
      .slice()
      .sort((a, b) => b.prodSloc + b.testSloc - (a.prodSloc + a.testSloc));

    const subBlocks: Array<{ list: DecodedBuilding[]; rect: Rect }> = [];
    if (sortedB.length >= 22) {
      // Interleave tall and small buildings cleanly between two sub-blocks so skyline peaks balance organically
      const halfA: DecodedBuilding[] = [];
      const halfB: DecodedBuilding[] = [];
      sortedB.forEach((b, i) => {
        if (i % 2 === 0) halfA.push(b);
        else halfB.push(b);
      });
      const wA = halfA.reduce((s, b) => s + lotWeight(b), 0);
      const wB = halfB.reduce((s, b) => s + lotWeight(b), 0);
      const frac = wA / Math.max(1e-6, wA + wB);
      const iw = innerBounds.x1 - innerBounds.x0;
      const ih = innerBounds.y1 - innerBounds.y0;
      const subGap = dense ? 0.34 : 0.42;

      if (iw >= ih) {
        const splitX = innerBounds.x0 + iw * frac;
        subStreets.push({ x0: splitX, y0: py0, x1: splitX, y1: py1 });
        subBlocks.push({
          list: halfA,
          rect: { x0: innerBounds.x0, y0: innerBounds.y0, x1: splitX - subGap * 0.5, y1: innerBounds.y1 },
        });
        subBlocks.push({
          list: halfB,
          rect: { x0: splitX + subGap * 0.5, y0: innerBounds.y0, x1: innerBounds.x1, y1: innerBounds.y1 },
        });
      } else {
        const splitY = innerBounds.y0 + ih * frac;
        subStreets.push({ x0: px0, y0: splitY, x1: px1, y1: splitY });
        subBlocks.push({
          list: halfA,
          rect: { x0: innerBounds.x0, y0: innerBounds.y0, x1: innerBounds.x1, y1: splitY - subGap * 0.5 },
        });
        subBlocks.push({
          list: halfB,
          rect: { x0: innerBounds.x0, y0: splitY + subGap * 0.5, x1: innerBounds.x1, y1: innerBounds.y1 },
        });
      }
    } else {
      subBlocks.push({ list: sortedB, rect: innerBounds });
    }

    parcels.push({
      id: d.id,
      code: d.code,
      labelZh: d.labelZh,
      labelEn: d.labelEn,
      dominantLang: d.dominantLang,
      x0: px0,
      y0: py0,
      x1: px1,
      y1: py1,
      subStreets,
    });

    // Subdivide each sub-block with Squarified Treemap -> varied rectangular architectural footprints!
    for (const sb of subBlocks) {
      const cells = squarify(
        sb.list.map((b) => ({ item: b, weight: lotWeight(b) })),
        sb.rect
      );

      // Re-assign tall towers toward organic interior/focal cells (avoids boring corner stacking)
      const cxMid = (sb.rect.x0 + sb.rect.x1) * 0.5;
      const cyMid = (sb.rect.y0 + sb.rect.y1) * 0.5;
      const sortedCells = cells
        .map((c) => {
          const mx = (c.x0 + c.x1) * 0.5;
          const my = (c.y0 + c.y1) * 0.5;
          const area = (c.x1 - c.x0) * (c.y1 - c.y0);
          const distCenter = Math.hypot(mx - cxMid, my - cyMid);
          const jitter = ((hashStr(`${d.id}:${mx.toFixed(2)}:${my.toFixed(2)}`) % 100) / 100) * 0.85;
          // Prefer larger cells near center-ish urban hubs for skyscrapers
          return { cell: c, rankScore: area * 1.65 - distCenter * 0.28 + jitter * 0.55 };
        })
        .sort((a, b) => b.rankScore - a.rankScore);

      const buildingsBySloc = sb.list
        .slice()
        .sort((a, b) => b.prodSloc + b.testSloc - (a.prodSloc + a.testSloc));

      for (let i = 0; i < buildingsBySloc.length; i++) {
        const b = buildingsBySloc[i];
        const cell = sortedCells[i].cell;
        const cw = Math.max(0.24, cell.x1 - cell.x0);
        const ch = Math.max(0.24, cell.y1 - cell.y0);
        const seed = hashStr(b.id + ':' + b.path);

        const alley = dense ? 0.15 : 0.24;
        let bw = Math.max(0.22, cw - Math.min(alley * 2, cw * 0.36));
        let bd = Math.max(0.22, ch - Math.min(alley * 2, ch * 0.36));

        // Clamp extreme sliver aspect ratios while preserving genuine organic rectangular diversity
        const maxAspect = 1.65;
        if (bw / bd > maxAspect) bw = bd * maxAspect;
        if (bd / bw > maxAspect) bd = bw * maxAspect;

        // Slender VibeMap architectural footprints so drafting paper, streets & domes breathe cleanly between towers!
        const totalSloc = b.prodSloc + b.testSloc;
        const fullH = slocToHeight(totalSloc, maxSloc, dense);
        const slenderFactor = fullH >= 68 ? (dense ? 0.68 : 0.56) : fullH >= 34 ? (dense ? 0.74 : 0.64) : (dense ? 0.78 : 0.72);
        const maxHalf = dense ? 0.44 : 0.48;
        const hw = Math.min(maxHalf, Math.max(0.14, bw * 0.5 * slenderFactor));
        const hd = Math.min(maxHalf, Math.max(0.14, bd * 0.5 * slenderFactor));

        // Subtle organic offset inside lot so pockets hold miniature domes, trees & plazas
        const freeX = Math.max(0, cw * 0.5 - hw - 0.08);
        const freeY = Math.max(0, ch * 0.5 - hd - 0.08);
        const offX = (((seed % 11) / 10) - 0.5) * freeX * 0.65;
        const offY = ((((seed >> 4) % 11) / 10) - 0.5) * freeY * 0.65;

        const wx = (cell.x0 + cell.x1) * 0.5 + offX;
        const wy = (cell.y0 + cell.y1) * 0.5 + offY;
        const archetype = pickArchetype(b, fullH, hw / Math.max(0.01, hd), seed);

        nodes.push({
          ...b,
          wx,
          wy,
          hw,
          hd,
          depth: wx + wy,
          maxSloc,
          seed,
          archetype,
        });

        // Populate breathing sidewalk pockets inside lots with fine-ink domes, conifers & deciduous trees
        if (Math.max(cw - hw * 2, ch - hd * 2) > (dense ? 0.56 : 0.48) && seed % (dense ? 5 : 2) === 0) {
          const px = cw > ch ? (offX >= 0 ? cell.x0 + 0.18 : cell.x1 - 0.18) : wx;
          const py = cw > ch ? wy : offY >= 0 ? cell.y0 + 0.18 : cell.y1 - 0.18;
          props.push({
            wx: px,
            wy: py,
            kind: seed % 6 === 0 ? 'dome' : seed % 2 === 0 ? 'conifer' : 'tree',
            r: dense ? 0.17 : 0.22,
            seed,
          });
        }
      }
    }

    // Place refined micro-architecture along parcel avenue corners (domes, conifers, trees, pedestrians, pond)
    const dSeed = hashStr(d.id);
    const avOff = halfAvenue * 0.52;
    if (!dense) {
      // Richer architectural scale-model streetscape on smaller boutique cities
      props.push({ wx: px0 - avOff * 0.65, wy: py1 + avOff * 0.55, kind: dSeed % 2 === 0 ? 'dome' : 'conifer', r: 0.24, seed: dSeed });
      props.push({ wx: px1 + avOff * 0.55, wy: py0 + (py1 - py0) * 0.35, kind: dSeed % 3 === 0 ? 'pond' : 'tree', r: 0.25, seed: dSeed + 7 });
      props.push({ wx: px0 + (px1 - px0) * 0.52, wy: py1 + avOff * 0.85, kind: 'pedestrian', r: 0.14, seed: dSeed + 13 });
      props.push({ wx: px0 + (px1 - px0) * 0.28, wy: py1 + avOff * 0.88, kind: 'tree', r: 0.18, seed: dSeed + 21 });
    } else {
      // Crisp, understated boulevard trees & occasional domes/pedestrians on dense metropolises (FlowInk / Codex)
      props.push({ wx: px0 - avOff * 0.55, wy: py1 + avOff * 0.45, kind: dSeed % 3 === 0 ? 'dome' : 'conifer', r: 0.18, seed: dSeed });
      props.push({ wx: px0 + (px1 - px0) * 0.48, wy: py1 + avOff * 0.72, kind: dSeed % 2 === 0 ? 'pedestrian' : 'tree', r: 0.14, seed: dSeed + 5 });
      if (dSeed % 2 === 0) {
        props.push({ wx: px1 + avOff * 0.55, wy: py0 + (py1 - py0) * 0.62, kind: 'conifer', r: 0.16, seed: dSeed + 11 });
      }
    }
  }

  // Deterministic overview-mode teal & warm architectural viaduct bridges spanning across districts (hidden during Highlight Cycles)
  const overviewBridges: OverviewBridge[] = [];
  const topNodes = nodes
    .slice()
    .sort((a, b) => (b.isLandmark ? 1e8 : 0) + b.prodSloc + b.testSloc - ((a.isLandmark ? 1e8 : 0) + a.prodSloc + a.testSloc))
    .slice(0, dense ? 22 : 10);
  const cycPairSet = new Set(repo.cycleEdges.map((e) => `${e.from}->${e.to}`));
  for (let i = 0; i < topNodes.length; i++) {
    const a = topNodes[i];
    // Prefer a cross-district peer at moderate urban distance so viaducts weave across the whole metropolis
    let partner: LayoutNode | null = null;
    for (let step = 1; step < topNodes.length; step++) {
      const cand = topNodes[(i + step) % topNodes.length];
      if (cand.id === a.id) continue;
      if (cycPairSet.has(`${a.id}->${cand.id}`) || cycPairSet.has(`${cand.id}->${a.id}`)) continue;
      if (overviewBridges.some((br) => (br.from === a.id && br.to === cand.id) || (br.from === cand.id && br.to === a.id))) continue;
      const dist = Math.hypot(a.wx - cand.wx, a.wy - cand.wy);
      if (dist > 1.8 && dist < (dense ? 15.5 : 10.0) && (cand.district !== a.district || step >= 3)) {
        partner = cand;
        break;
      }
    }
    if (partner) {
      overviewBridges.push({ from: a.id, to: partner.id });
    }
    if (overviewBridges.length >= (dense ? 13 : 6)) break;
  }

  nodes.sort((a, b) => a.depth - b.depth);

  return {
    parcels,
    nodes,
    props,
    overviewBridges,
    avenues,
    totalW: maxX - minX,
    totalH: maxY - minY,
    maxSloc,
    minX,
    maxX,
    minY,
    maxY,
  };
}

export function mountCodeCity(root: HTMLElement, rawData: CodeCityDataset): CodeCityInstanceApi | null {
  const en = root.dataset.iccLang === 'en';
  const stageEl = root.querySelector<HTMLElement>('[data-icc-stage]');
  const canvas = root.querySelector<HTMLCanvasElement>('[data-icc-canvas]');
  const ctx = canvas?.getContext('2d');
  if (!stageEl || !canvas || !ctx) return null;

  const decodedRepos = new Map<string, DecodedRepo>();
  for (const r of rawData.repos) {
    decodedRepos.set(r.id, decodeRepo(r, rawData.langs));
  }

  const titleRepoEl = root.querySelector<HTMLElement>('[data-icc-title-repo]');
  const titleMetaEl = root.querySelector<HTMLElement>('[data-icc-title-meta]');
  const titleSubEl = root.querySelector<HTMLElement>('[data-icc-title-sub]');
  const langBarEl = root.querySelector<HTMLElement>('[data-icc-langs]');
  const readoutEl = root.querySelector<HTMLElement>('[data-icc-readout]');
  const zoomPctEl = root.querySelector<HTMLElement>('[data-icc-zoom-pct]');
  const aaiCardEl = root.querySelector<HTMLElement>('[data-icc-aai]');
  const legendEl = root.querySelector<HTMLElement>('[data-icc-legend]');
  const detailEl = root.querySelector<HTMLElement>('[data-icc-detail]');
  const fsBtnEl = root.querySelector<HTMLButtonElement>('[data-icc-fullscreen]');

  const state = {
    en,
    repoId: rawData.defaultRepo || rawData.repos[0].id,
    excludeTests: false,
    highlightCycles: false,
    loupe: false,
    fullscreen: false,
    testFactor: 1,
    zoom: 1,
    panX: 0,
    panY: 0,
    pointerX: 0,
    pointerY: 0,
    hasPointer: false,
    hoverId: null as string | null,
    selectedId: null as string | null,
    layout: null as Layout | null,
    hitPolys: [] as HitPoly[],
    renderedHeights: {} as Record<
      string,
      { path: string; currentHeight: number; fullHeight: number; prodSloc: number; testSloc: number }
    >,
    raf: 0,
    width: 820,
    height: 580,
  };

  function isVisible(): boolean {
    return root.offsetParent !== null && stageEl!.clientWidth > 0;
  }

  function getRepo(): DecodedRepo {
    return decodedRepos.get(state.repoId) || decodedRepos.values().next().value!;
  }

  function panBounds(): { maxPanX: number; maxPanY: number } {
    return {
      maxPanX: Math.max(state.width * 0.48, state.width * 0.48 * state.zoom),
      maxPanY: Math.max(state.height * 0.48, state.height * 0.48 * state.zoom),
    };
  }

  function clampPan(): void {
    const { maxPanX, maxPanY } = panBounds();
    state.panX = Math.max(-maxPanX, Math.min(maxPanX, state.panX));
    state.panY = Math.max(-maxPanY, Math.min(maxPanY, state.panY));
    canvas!.classList.toggle('is-touch-pan', state.zoom > 1.001);
  }

  function getBaseScale(): number {
    const L = state.layout;
    if (!L) return 20;
    const span = L.totalW + L.totalH;
    // Exhibition plate framing: serene drafting-paper margins around the metropolis & room for 4-5 sky callouts!
    const fitW = (state.width * 0.67) / (span * 0.8660254);
    const fitH = (state.height * 0.48) / (span * 0.48);
    return Math.max(8.5, Math.min(28, Math.min(fitW, fitH)));
  }

  interface Proj {
    scale: number;
    zScale: number;
    ox: number;
    oy: number;
    zoom: number;
  }

  function makeProj(zoom: number, ox: number, oy: number): Proj {
    const base = getBaseScale();
    const scale = base * zoom;
    // Linear zoom in both XY and Z so wheel zoom & 2.5x Loupe align to the sub-pixel!
    const zScale = Math.pow(base / 22, 0.72) * zoom;
    return { scale, zScale, ox, oy, zoom };
  }

  function isoProject(wx: number, wy: number, wz: number, p: Proj): Pt {
    return {
      x: p.ox + (wx - wy) * 0.8660254 * p.scale,
      y: p.oy + (wx + wy) * 0.48 * p.scale - wz * p.zScale,
    };
  }

  function screenToWorldGround(sx: number, sy: number, p: Proj): { wx: number; wy: number } {
    const u = (sx - p.ox) / (0.8660254 * p.scale);
    const v = (sy - p.oy) / (0.48 * p.scale);
    return { wx: (u + v) * 0.5, wy: (v - u) * 0.5 };
  }

  function polyPath(pts: Pt[]): void {
    ctx!.beginPath();
    ctx!.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx!.lineTo(pts[i].x, pts[i].y);
    ctx!.closePath();
  }

  function drawLine(a: Pt, b: Pt, stroke: string, lw: number, dash?: number[]): void {
    ctx!.save();
    if (dash) ctx!.setLineDash(dash);
    ctx!.strokeStyle = stroke;
    ctx!.lineWidth = lw;
    ctx!.beginPath();
    ctx!.moveTo(a.x, a.y);
    ctx!.lineTo(b.x, b.y);
    ctx!.stroke();
    ctx!.restore();
  }

  /**
   * Unified 3D architectural glass frustum / prism tier renderer.
   * Supports vertical prisms AND tapered frustums with:
   * - Subtle translucent rear glass edges (0.4px)
   * - Visible interior structural core & optional branching crimson/teal conduits
   * - Subtle watercolor vertical rainbow prism sheen along inner glass edge (alpha <= 0.13)
   * - Vertical gradient glass washes on sunlit-left and shaded-right faces
   * - Ultra-fine 0.35–0.45px zoom-adaptive curtain-wall mullions, floor slabs, & optional diagrid X-bracing
   * - Crisp 0.55–0.75px technical pen outlines
   */
  function drawGlassFrustum(
    bx0: number,
    bx1: number,
    by0: number,
    by1: number,
    tx0: number,
    tx1: number,
    ty0: number,
    ty1: number,
    z0: number,
    z1: number,
    p: Proj,
    mat: GlassMaterial,
    opts: {
      drawRoof: boolean;
      backInk: string;
      lw: number;
      dimmed: boolean;
      diagrid?: boolean;
      prismSheen?: boolean;
      ribbonWindow?: boolean;
      innerCore?: { fill: string; stroke: string; spineColor?: string; branchTop?: boolean };
    }
  ): { b0: Pt; b1: Pt; b2: Pt; b3: Pt; t0: Pt; t1: Pt; t2: Pt; t3: Pt } {
    const b0 = isoProject(bx0, by0, z0, p);
    const b1 = isoProject(bx1, by0, z0, p);
    const b2 = isoProject(bx1, by1, z0, p);
    const b3 = isoProject(bx0, by1, z0, p);

    const t0 = isoProject(tx0, ty0, z1, p);
    const t1 = isoProject(tx1, ty0, z1, p);
    const t2 = isoProject(tx1, ty1, z1, p);
    const t3 = isoProject(tx0, ty1, z1, p);

    const zSpan = z1 - z0;
    const faceW = Math.hypot(b2.x - b3.x, b2.y - b3.y);
    const faceR = Math.hypot(b1.x - b2.x, b1.y - b2.y);
    const faceH = Math.abs(b2.y - t2.y);

    // 1. Faint rear translucent glass edges seen through the volume
    if (!opts.dimmed && zSpan > 4) {
      ctx!.save();
      ctx!.strokeStyle = opts.backInk;
      ctx!.lineWidth = 0.42;
      ctx!.beginPath();
      ctx!.moveTo(b0.x, b0.y);
      ctx!.lineTo(t0.x, t0.y);
      ctx!.moveTo(b0.x, b0.y);
      ctx!.lineTo(b1.x, b1.y);
      ctx!.moveTo(b0.x, b0.y);
      ctx!.lineTo(b3.x, b3.y);
      ctx!.stroke();
      ctx!.restore();
    }

    // 2. Interior structural core + delicate vertical conduit thread
    if (opts.innerCore && zSpan > 14 && faceW > 4.5) {
      const bmx = (bx0 + bx1) * 0.5;
      const bmy = (by0 + by1) * 0.5;
      const tmx = (tx0 + tx1) * 0.5;
      const tmy = (ty0 + ty1) * 0.5;
      const bchw = (bx1 - bx0) * 0.21;
      const bchd = (by1 - by0) * 0.21;
      const tchw = (tx1 - tx0) * 0.21;
      const tchd = (ty1 - ty0) * 0.21;
      const cz1 = z0 + zSpan * 0.91;

      const cb1 = isoProject(bmx + bchw, bmy - bchd, z0, p);
      const cb2 = isoProject(bmx + bchw, bmy + bchd, z0, p);
      const cb3 = isoProject(bmx - bchw, bmy + bchd, z0, p);
      const ct0 = isoProject(tmx - tchw, tmy - tchd, cz1, p);
      const ct1 = isoProject(tmx + tchw, tmy - tchd, cz1, p);
      const ct2 = isoProject(tmx + tchw, tmy + tchd, cz1, p);
      const ct3 = isoProject(tmx - tchw, tmy + tchd, cz1, p);

      ctx!.save();
      ctx!.fillStyle = opts.innerCore.fill;
      polyPath([cb3, cb2, ct2, ct3]);
      ctx!.fill();
      polyPath([cb2, cb1, ct1, ct2]);
      ctx!.fill();
      polyPath([ct0, ct1, ct2, ct3]);
      ctx!.fill();
      ctx!.strokeStyle = opts.innerCore.stroke;
      ctx!.lineWidth = 0.45;
      ctx!.beginPath();
      ctx!.moveTo(cb2.x, cb2.y);
      ctx!.lineTo(ct2.x, ct2.y);
      ctx!.stroke();

      if (opts.innerCore.spineColor) {
        const spBot = isoProject(bmx, bmy, z0 + 1, p);
        const spTop = isoProject(tmx, tmy, cz1, p);
        ctx!.strokeStyle = opts.innerCore.spineColor;
        ctx!.lineWidth = p.zoom >= 1.8 ? 1.15 : 0.9;
        ctx!.beginPath();
        ctx!.moveTo(spBot.x, spBot.y);
        ctx!.lineTo(spTop.x, spTop.y);
        ctx!.stroke();

        // Branching capillary conduit near top of tall composite cycle towers (like VibeMap core/src!)
        if (opts.innerCore.branchTop && faceH > 38) {
          const midSp = isoProject((bmx + tmx) * 0.5, (bmy + tmy) * 0.5, z0 + zSpan * 0.72, p);
          const br1 = isoProject(tmx - tchw * 1.4, tmy + tchd * 0.8, z0 + zSpan * 0.86, p);
          const br2 = isoProject(tmx + tchw * 1.3, tmy - tchd * 0.6, z0 + zSpan * 0.83, p);
          ctx!.lineWidth = 0.75;
          ctx!.beginPath();
          ctx!.moveTo(midSp.x, midSp.y);
          ctx!.quadraticCurveTo(spTop.x - 1, spTop.y + 4, br1.x, br1.y);
          ctx!.moveTo(midSp.x, midSp.y);
          ctx!.quadraticCurveTo(spTop.x + 1, spTop.y + 5, br2.x, br2.y);
          ctx!.stroke();
        }
      }
      ctx!.restore();
    }

    // 3. Signature VibeMap whisper-soft prismatic glass sheen (alpha <= 0.14) inside tall glass facade
    if (opts.prismSheen && !opts.dimmed && faceW >= 5.2 && faceH >= 24) {
      ctx!.save();
      const u0 = 0.12;
      const u1 = 0.46;
      const pBL = isoProject(bx0 + (bx1 - bx0) * u0, by1, z0 + zSpan * 0.08, p);
      const pBR = isoProject(bx0 + (bx1 - bx0) * u1, by1, z0 + zSpan * 0.08, p);
      const pTR = isoProject(tx0 + (tx1 - tx0) * u1, ty1, z0 + zSpan * 0.82, p);
      const pTL = isoProject(tx0 + (tx1 - tx0) * u0, ty1, z0 + zSpan * 0.82, p);
      const grad = ctx!.createLinearGradient(pBL.x, pBL.y, pBR.x, pBR.y);
      grad.addColorStop(0.0, 'rgba(218, 124, 134, 0.00)');
      grad.addColorStop(0.20, 'rgba(224, 128, 118, 0.14)');
      grad.addColorStop(0.44, 'rgba(234, 196, 108, 0.13)');
      grad.addColorStop(0.68, 'rgba(104, 196, 162, 0.14)');
      grad.addColorStop(0.88, 'rgba(108, 162, 220, 0.13)');
      grad.addColorStop(1.0, 'rgba(108, 162, 220, 0.00)');
      polyPath([pBL, pBR, pTR, pTL]);
      ctx!.fillStyle = grad;
      ctx!.fill();
      ctx!.restore();
    }

    // 4. Sunlit left facade with gentle vertical glass watercolor wash
    polyPath([b3, b2, t2, t3]);
    if (faceH > 18) {
      const gL = ctx!.createLinearGradient(0, t3.y, 0, b2.y);
      gL.addColorStop(0, mat.leftTop);
      gL.addColorStop(1, mat.left);
      ctx!.fillStyle = gL;
    } else {
      ctx!.fillStyle = mat.left;
    }
    ctx!.fill();

    // 5. Shaded right facade with gentle vertical glass watercolor wash
    polyPath([b2, b1, t1, t2]);
    if (faceH > 18) {
      const gR = ctx!.createLinearGradient(0, t1.y, 0, b2.y);
      gR.addColorStop(0, mat.rightTop);
      gR.addColorStop(1, mat.right);
      ctx!.fillStyle = gR;
    } else {
      ctx!.fillStyle = mat.right;
    }
    ctx!.fill();

    // 6. Optional modernist horizontal ribbon-window band (for cantilevered architectural boxes)
    if (opts.ribbonWindow && !opts.dimmed && faceH >= 7 && faceW >= 5) {
      const wz0 = z0 + zSpan * 0.34;
      const wz1 = z0 + zSpan * 0.68;
      const f0 = 0.34;
      const f1 = 0.68;
      const lx0 = bx0 + (tx0 - bx0) * f0;
      const lx1 = bx1 + (tx1 - bx1) * f0;
      const ly1 = by1 + (ty1 - by1) * f0;
      const ux0 = bx0 + (tx0 - bx0) * f1;
      const ux1 = bx1 + (tx1 - bx1) * f1;
      const uy1 = by1 + (ty1 - by1) * f1;
      const wBL = isoProject(lx0 + (lx1 - lx0) * 0.08, ly1, wz0, p);
      const wBR = isoProject(lx0 + (lx1 - lx0) * 0.92, ly1, wz0, p);
      const wTR = isoProject(ux0 + (ux1 - ux0) * 0.92, uy1, wz1, p);
      const wTL = isoProject(ux0 + (ux1 - ux0) * 0.08, uy1, wz1, p);
      ctx!.save();
      polyPath([wBL, wBR, wTR, wTL]);
      ctx!.fillStyle = isDark() ? 'rgba(130, 178, 206, 0.24)' : 'rgba(66, 86, 102, 0.24)';
      ctx!.fill();
      ctx!.strokeStyle = mat.stroke;
      ctx!.lineWidth = 0.42;
      ctx!.stroke();
      ctx!.restore();
    }

    // 7. Ultra-fine curtain-wall mullions, horizontal floor slabs & optional diagrid X-bracing
    if (!opts.dimmed && !opts.ribbonWindow && faceH >= 5) {
      ctx!.save();
      ctx!.strokeStyle = mat.mullion;
      ctx!.lineWidth = p.zoom >= 2.0 ? 0.44 : 0.38;

      // Adaptive vertical mullions (razor-sharp dense grid at 250–320% zoom!)
      const divL = faceW >= 32 ? 6 : faceW >= 22 ? 5 : faceW >= 14 ? 4 : faceW >= 8.5 ? 3 : faceW >= 4.8 ? 2 : 0;
      for (let i = 1; i < divL; i++) {
        const u = i / divL;
        const m0 = isoProject(bx0 + (bx1 - bx0) * u, by1, z0, p);
        const m1 = isoProject(tx0 + (tx1 - tx0) * u, ty1, z1, p);
        ctx!.beginPath();
        ctx!.moveTo(m0.x, m0.y);
        ctx!.lineTo(m1.x, m1.y);
        ctx!.stroke();
      }
      const divR = faceR >= 32 ? 6 : faceR >= 22 ? 5 : faceR >= 14 ? 4 : faceR >= 8.5 ? 3 : faceR >= 4.8 ? 2 : 0;
      for (let i = 1; i < divR; i++) {
        const u = i / divR;
        const m0 = isoProject(bx1, by0 + (by1 - by0) * u, z0, p);
        const m1 = isoProject(tx1, ty0 + (ty1 - ty0) * u, z1, p);
        ctx!.beginPath();
        ctx!.moveTo(m0.x, m0.y);
        ctx!.lineTo(m1.x, m1.y);
        ctx!.stroke();
      }

      // Horizontal floor slab rings (denser & crisper when zoomed in)
      const targetPxStep = p.zoom >= 2.0 ? 6.5 : 8.5;
      const numFloors = Math.min(26, Math.floor(faceH / targetPxStep));
      if (numFloors >= 2) {
        for (let fi = 1; fi < numFloors; fi++) {
          const f = fi / numFloors;
          const z = z0 + zSpan * f;
          const fx0 = bx0 + (tx0 - bx0) * f;
          const fx1 = bx1 + (tx1 - bx1) * f;
          const fy0 = by0 + (ty0 - by0) * f;
          const fy1 = by1 + (ty1 - by1) * f;
          const e1 = isoProject(fx0, fy1, z, p);
          const e2 = isoProject(fx1, fy1, z, p);
          const e3 = isoProject(fx1, fy0, z, p);
          ctx!.beginPath();
          ctx!.moveTo(e1.x, e1.y);
          ctx!.lineTo(e2.x, e2.y);
          ctx!.lineTo(e3.x, e3.y);
          ctx!.stroke();
        }
      }

      // Structural diagrid X-bracing across left and right facades
      if (opts.diagrid && faceW >= 6 && faceH >= 16) {
        const bays = Math.max(1, Math.min(4, Math.round(faceH / Math.max(18, faceW * 1.35))));
        ctx!.strokeStyle = mat.stroke;
        ctx!.globalAlpha = 0.34;
        ctx!.lineWidth = 0.44;
        for (let bi = 0; bi < bays; bi++) {
          const fa = bi / bays;
          const fb = (bi + 1) / bays;
          const za = z0 + zSpan * fa;
          const zb = z0 + zSpan * fb;
          const ax0 = bx0 + (tx0 - bx0) * fa;
          const ax1 = bx1 + (tx1 - bx1) * fa;
          const ay0 = by0 + (ty0 - by0) * fa;
          const ay1 = by1 + (ty1 - by1) * fa;
          const cx0 = bx0 + (tx0 - bx0) * fb;
          const cx1 = bx1 + (tx1 - bx1) * fb;
          const cy0 = by0 + (ty0 - by0) * fb;
          const cy1 = by1 + (ty1 - by1) * fb;

          const lBL = isoProject(ax0, ay1, za, p);
          const lBR = isoProject(ax1, ay1, za, p);
          const lTR = isoProject(cx1, cy1, zb, p);
          const lTL = isoProject(cx0, cy1, zb, p);
          const rBR = isoProject(ax1, ay0, za, p);
          const rTR = isoProject(cx1, cy0, zb, p);

          ctx!.beginPath();
          ctx!.moveTo(lBL.x, lBL.y);
          ctx!.lineTo(lTR.x, lTR.y);
          ctx!.moveTo(lBR.x, lBR.y);
          ctx!.lineTo(lTL.x, lTL.y);
          ctx!.moveTo(lBR.x, lBR.y);
          ctx!.lineTo(rTR.x, rTR.y);
          ctx!.moveTo(rBR.x, rBR.y);
          ctx!.lineTo(lTR.x, lTR.y);
          ctx!.stroke();
        }
      }
      ctx!.restore();
    }

    // 8. Luminous translucent roof plane
    if (opts.drawRoof) {
      polyPath([t0, t1, t2, t3]);
      ctx!.fillStyle = mat.top;
      ctx!.fill();
    }

    // 9. Crisp technical-pen outlines (0.55–0.75px, NEVER thick cartoon strokes!)
    ctx!.save();
    ctx!.strokeStyle = mat.stroke;
    ctx!.lineWidth = opts.lw;
    ctx!.lineJoin = 'round';
    ctx!.lineCap = 'round';
    ctx!.beginPath();
    ctx!.moveTo(b3.x, b3.y);
    ctx!.lineTo(b2.x, b2.y);
    ctx!.lineTo(b1.x, b1.y);
    ctx!.lineTo(t1.x, t1.y);
    ctx!.lineTo(t2.x, t2.y);
    ctx!.lineTo(t3.x, t3.y);
    ctx!.closePath();
    ctx!.stroke();

    // Front corner ridge
    ctx!.beginPath();
    ctx!.moveTo(b2.x, b2.y);
    ctx!.lineTo(t2.x, t2.y);
    ctx!.stroke();

    if (opts.drawRoof) {
      ctx!.beginPath();
      ctx!.moveTo(t3.x, t3.y);
      ctx!.lineTo(t0.x, t0.y);
      ctx!.lineTo(t1.x, t1.y);
      ctx!.stroke();
    }
    ctx!.restore();

    return { b0, b1, b2, b3, t0, t1, t2, t3 };
  }

  /**
   * Renders one complete architectural building according to its deterministic VibeMap archetype (1 of 6).
   */
  function drawArchetypeBuilding(
    b: LayoutNode,
    curH: number,
    p: Proj,
    mat: GlassMaterial,
    backInk: string,
    lw: number,
    dimmed: boolean,
    innerCore: { fill: string; stroke: string; spineColor?: string; branchTop?: boolean } | undefined
  ): number {
    const x0 = b.wx - b.hw;
    const x1 = b.wx + b.hw;
    const y0 = b.wy - b.hd;
    const y1 = b.wy + b.hd;

    if (curH <= 0.6) return 0;

    // 1. Tapered Frustum Skyscraper (podium + sloped diagrid shaft + lantern crown)
    if (b.archetype === 'tapered_frustum' && curH >= 30) {
      const podZ = Math.min(18, curH * 0.17);
      const shaftTopZ = curH >= 64 ? curH * 0.84 : curH;
      const hasCrown = curH >= 64;
      const taper = 0.16 + ((b.seed % 8) / 100); // 16%..23% inward taper
      const tx0 = x0 + b.hw * taper;
      const tx1 = x1 - b.hw * taper;
      const ty0 = y0 + b.hd * taper;
      const ty1 = y1 - b.hd * taper;

      // Podium base
      drawGlassFrustum(x0, x1, y0, y1, x0, x1, y0, y1, 0, podZ, p, mat, {
        drawRoof: false,
        backInk,
        lw,
        dimmed,
      });

      // Tapered diagrid glass frustum shaft
      drawGlassFrustum(x0, x1, y0, y1, tx0, tx1, ty0, ty1, podZ, shaftTopZ, p, mat, {
        drawRoof: !hasCrown,
        backInk,
        lw,
        dimmed,
        diagrid: true,
        prismSheen: curH >= 56,
        innerCore,
      });

      // Slender rectangular glass lantern crown atop frustum neck
      if (hasCrown) {
        const cx0 = tx0 + (tx1 - tx0) * 0.08;
        const cx1 = tx1 - (tx1 - tx0) * 0.08;
        const cy0 = ty0 + (ty1 - ty0) * 0.08;
        const cy1 = ty1 - (ty1 - ty0) * 0.08;
        drawGlassFrustum(cx0, cx1, cy0, cy1, cx0, cx1, cy0, cy1, shaftTopZ, curH, p, mat, {
          drawRoof: true,
          backInk,
          lw,
          dimmed,
        });
      }
      return curH;
    }

    // 2. Stepped Composite Glass Tower with staggered side bays
    if (b.archetype === 'stepped_composite' && curH >= 32) {
      // Slightly narrower main shaft so projecting side bays stay safely inside the lot
      const mx0 = x0 + b.hw * 0.10;
      const mx1 = x1 - b.hw * 0.10;
      const my0 = y0 + b.hd * 0.10;
      const my1 = y1 - b.hd * 0.10;

      // Back-side lower wing (drawn behind main shaft in painter's order!)
      if (curH >= 48) {
        const bwZ0 = curH * 0.18;
        const bwZ1 = curH * 0.64;
        drawGlassFrustum(x0 - b.hw * 0.04, mx0 + b.hw * 0.25, my0, my1, x0 - b.hw * 0.04, mx0 + b.hw * 0.25, my0, my1, bwZ0, bwZ1, p, mat, {
          drawRoof: true,
          backInk,
          lw: lw * 0.92,
          dimmed,
          prismSheen: true,
        });
      }

      // Main tall translucent glass core tower
      drawGlassFrustum(mx0, mx1, my0, my1, mx0, mx1, my0, my1, 0, curH, p, mat, {
        drawRoof: true,
        backInk,
        lw,
        dimmed,
        diagrid: b.seed % 3 === 0,
        prismSheen: curH >= 46,
        innerCore: innerCore ? { ...innerCore, branchTop: b.inCycle && curH >= 64 } : undefined,
      });

      // Front-right upper cantilevered side bay (drawn in front!)
      const bayZ0 = curH * 0.48;
      const bayZ1 = curH * 0.88;
      drawGlassFrustum(mx1 - b.hw * 0.24, x1 + b.hw * 0.04, my0 + b.hd * 0.12, my1 + b.hd * 0.02, mx1 - b.hw * 0.24, x1 + b.hw * 0.04, my0 + b.hd * 0.12, my1 + b.hd * 0.02, bayZ0, bayZ1, p, mat, {
        drawRoof: true,
        backInk,
        lw: lw * 0.92,
        dimmed,
      });

      // Subtle rooftop penthouse frame on tall Rust/TS towers
      if (curH >= 96 && !dimmed) {
        const ph0x = b.wx - b.hw * 0.34;
        const ph1x = b.wx + b.hw * 0.34;
        const ph0y = b.wy - b.hd * 0.34;
        const ph1y = b.wy + b.hd * 0.34;
        drawGlassFrustum(ph0x, ph1x, ph0y, ph1y, ph0x, ph1x, ph0y, ph1y, curH, curH + 7, p, mat, {
          drawRoof: true,
          backInk,
          lw: lw * 0.85,
          dimmed,
        });
        return curH + 7;
      }
      return curH;
    }

    // 3. Diagrid Curtain-Wall Midrise
    if (b.archetype === 'diagrid_midrise' && curH >= 16) {
      drawGlassFrustum(x0, x1, y0, y1, x0, x1, y0, y1, 0, curH, p, mat, {
        drawRoof: true,
        backInk,
        lw,
        dimmed,
        diagrid: curH >= 28,
        prismSheen: curH >= 52 && b.seed % 2 === 0,
        innerCore,
      });
      // Delicate rooftop mechanical crown or Rust spire accent
      if (curH >= 50 && !dimmed && b.lang === 'rs') {
        const cw = b.hw * 0.42;
        const cd = b.hd * 0.42;
        drawGlassFrustum(b.wx - cw, b.wx + cw, b.wy - cd, b.wy + cd, b.wx - cw, b.wx + cw, b.wy - cd, b.wy + cd, curH, curH + 6, p, mat, {
          drawRoof: true,
          backInk,
          lw: lw * 0.85,
          dimmed,
        });
        return curH + 6;
      }
      return curH;
    }

    // 4. Cantilevered Stacked Modernist Boxes with horizontal ribbon windows
    if (b.archetype === 'cantilever_boxes' && curH >= 12) {
      const tiers = curH >= 32 ? 3 : 2;
      const stepZ = curH / tiers;
      const shiftX = b.hw * 0.16;
      const shiftY = b.hd * 0.14;
      for (let ti = 0; ti < tiers; ti++) {
        const z0 = ti * stepZ;
        const z1 = (ti + 1) * stepZ;
        const dir = ti % 2 === 0 ? 1 : -1;
        const ox = ti === 0 ? 0 : dir * shiftX * (b.seed % 2 === 0 ? 1 : -1);
        const oy = ti === 0 ? 0 : -dir * shiftY * 0.55;
        const shrink = ti === tiers - 1 ? 0.88 : 0.94;
        const tx0 = b.wx + ox - b.hw * shrink;
        const tx1 = b.wx + ox + b.hw * shrink;
        const ty0 = b.wy + oy - b.hd * shrink;
        const ty1 = b.wy + oy + b.hd * shrink;
        drawGlassFrustum(tx0, tx1, ty0, ty1, tx0, tx1, ty0, ty1, z0, z1, p, mat, {
          drawRoof: true,
          backInk,
          lw: lw * 0.94,
          dimmed,
          ribbonWindow: true,
        });
      }
      return curH;
    }

    // 5. Pitched / Chamfered Pavilion Workshop
    if (b.archetype === 'pitched_pavilion' && curH >= 11) {
      const eaveZ = curH * 0.76;
      drawGlassFrustum(x0, x1, y0, y1, x0, x1, y0, y1, 0, eaveZ, p, mat, {
        drawRoof: false,
        backInk,
        lw,
        dimmed,
        innerCore: curH >= 28 ? innerCore : undefined,
      });
      // Chamfered hip skylight roof converging cleanly to a slender ridge
      const rx0 = x0 + b.hw * 0.42;
      const rx1 = x1 - b.hw * 0.42;
      const ry0 = y0 + b.hd * 0.14;
      const ry1 = y1 - b.hd * 0.14;
      drawGlassFrustum(x0, x1, y0, y1, rx0, rx1, ry0, ry1, eaveZ, curH, p, mat, {
        drawRoof: true,
        backInk,
        lw: lw * 0.92,
        dimmed,
      });
      return curH;
    }

    // 6. Low Flat-Roof Courtyard Block with miniature rooftop skylight / penthouse
    drawGlassFrustum(x0, x1, y0, y1, x0, x1, y0, y1, 0, curH, p, mat, {
      drawRoof: true,
      backInk,
      lw,
      dimmed,
    });
    if (!dimmed && curH >= 5.5 && b.hw * p.scale >= 5.5) {
      const sw = b.hw * 0.42;
      const sd = b.hd * 0.42;
      const sh = Math.min(4.2, curH * 0.28);
      drawGlassFrustum(b.wx - sw, b.wx + sw, b.wy - sd, b.wy + sd, b.wx - sw, b.wx + sw, b.wy - sd, b.wy + sd, curH, curH + sh, p, mat, {
        drawRoof: true,
        backInk,
        lw: lw * 0.78,
        dimmed,
      });
      return curH + sh;
    }
    return curH;
  }

  /**
   * Exact Liang-Barsky line-segment vs AABB test for zero leader-through-text crossings.
   */
  function segIntersectsRect(x1: number, y1: number, x2: number, y2: number, r: Rect): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    let t0 = 0;
    let t1 = 1;
    const p = [-dx, dx, -dy, dy];
    const q = [x1 - r.x0, r.x1 - x1, y1 - r.y0, r.y1 - y1];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(p[i]) < 1e-9) {
        if (q[i] < 0) return false;
      } else {
        const t = q[i] / p[i];
        if (p[i] < 0) {
          if (t > t1) return false;
          if (t > t0) t0 = t;
        } else {
          if (t < t0) return false;
          if (t < t1) t1 = t;
        }
      }
    }
    return t0 <= t1;
  }

  /**
   * Draws an isometric ground-plane label skewed at ±30° on the drafting paper.
   */
  function drawGroundLabel(
    text: string,
    wx: number,
    wy: number,
    axis: 'x' | 'y',
    p: Proj,
    color: string,
    halo: string
  ): void {
    const pt = isoProject(wx, wy, 0, p);
    const fontSize = Math.max(8, Math.min(10.5, p.scale * 0.46));
    ctx!.save();
    ctx!.translate(pt.x, pt.y);
    if (axis === 'x') {
      ctx!.transform(0.8660254, 0.48, -0.8660254, 0.48, 0, 0);
    } else {
      ctx!.transform(0.8660254, -0.48, 0.8660254, 0.48, 0, 0);
    }
    ctx!.font = `600 ${fontSize.toFixed(1)}px "JetBrains Mono", Consolas, monospace`;
    ctx!.textAlign = 'center';
    ctx!.textBaseline = 'middle';
    ctx!.lineWidth = 2.8;
    ctx!.strokeStyle = halo;
    ctx!.lineJoin = 'round';
    ctx!.strokeText(text, 0, 0);
    ctx!.fillStyle = color;
    ctx!.fillText(text, 0, 0);
    ctx!.restore();
  }

  /**
   * Draws fine-ink 0.5px architectural micro-props: classical domes, conifers, trees, ponds & scale pedestrians.
   */
  function drawParkProp(prop: ParkProp, p: Proj, dark: boolean): void {
    const c = isoProject(prop.wx, prop.wy, 0, p);
    const rx = prop.r * p.scale * 0.84;
    const ry = prop.r * p.scale * 0.47;
    if (rx < 1.8) return;

    const ink = dark ? 'rgba(154, 182, 192, 0.30)' : 'rgba(64, 76, 74, 0.34)';
    const fill = dark ? 'rgba(94, 148, 136, 0.14)' : 'rgba(136, 170, 152, 0.16)';

    ctx!.save();
    if (prop.kind === 'pond') {
      ctx!.fillStyle = dark ? 'rgba(84, 154, 166, 0.18)' : 'rgba(128, 182, 186, 0.22)';
      ctx!.strokeStyle = dark ? 'rgba(134, 192, 200, 0.32)' : 'rgba(72, 118, 122, 0.36)';
      ctx!.lineWidth = 0.55;
      ctx!.beginPath();
      ctx!.ellipse(c.x, c.y, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.stroke();
      ctx!.beginPath();
      ctx!.ellipse(c.x, c.y, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
      ctx!.stroke();
    } else if (prop.kind === 'dome') {
      // Classical miniature pavilion dome with vertical ribs & finial
      const cylH = rx * 0.52;
      ctx!.fillStyle = dark ? 'rgba(164, 174, 164, 0.12)' : 'rgba(204, 194, 180, 0.28)';
      ctx!.strokeStyle = ink;
      ctx!.lineWidth = 0.52;
      // Base drum
      ctx!.beginPath();
      ctx!.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.stroke();
      // Vertical colonnade walls
      ctx!.beginPath();
      ctx!.moveTo(c.x - rx, c.y);
      ctx!.lineTo(c.x - rx, c.y - cylH);
      ctx!.moveTo(c.x + rx, c.y);
      ctx!.lineTo(c.x + rx, c.y - cylH);
      ctx!.moveTo(c.x - rx * 0.42, c.y + ry * 0.85);
      ctx!.lineTo(c.x - rx * 0.42, c.y - cylH + ry * 0.45);
      ctx!.moveTo(c.x + rx * 0.42, c.y + ry * 0.85);
      ctx!.lineTo(c.x + rx * 0.42, c.y - cylH + ry * 0.45);
      ctx!.stroke();
      // Ribbed hemispherical dome
      ctx!.beginPath();
      ctx!.arc(c.x, c.y - cylH, rx, Math.PI, 0);
      ctx!.fill();
      ctx!.stroke();
      ctx!.beginPath();
      ctx!.moveTo(c.x, c.y - cylH - rx - 1.5);
      ctx!.lineTo(c.x, c.y - cylH + ry * 0.5);
      ctx!.stroke();
    } else if (prop.kind === 'conifer') {
      // 3-stroke architectural drafting pine tree
      const h = rx * 2.15;
      const w = rx * 0.72;
      ctx!.fillStyle = fill;
      ctx!.strokeStyle = ink;
      ctx!.lineWidth = 0.5;
      ctx!.beginPath();
      ctx!.moveTo(c.x, c.y - h);
      ctx!.lineTo(c.x - w, c.y - h * 0.22);
      ctx!.lineTo(c.x + w, c.y - h * 0.22);
      ctx!.closePath();
      ctx!.fill();
      ctx!.stroke();
      ctx!.beginPath();
      ctx!.moveTo(c.x, c.y);
      ctx!.lineTo(c.x, c.y - h * 0.55);
      ctx!.stroke();
    } else if (prop.kind === 'pedestrian') {
      // Tiny 4px architectural scale figure strolling along sidewalk
      const h = Math.max(3.2, Math.min(7.5, p.scale * 0.24));
      ctx!.strokeStyle = dark ? 'rgba(186, 206, 214, 0.55)' : 'rgba(54, 62, 66, 0.52)';
      ctx!.fillStyle = dark ? 'rgba(216, 146, 124, 0.72)' : 'rgba(176, 86, 62, 0.62)';
      ctx!.lineWidth = 0.55;
      ctx!.beginPath();
      ctx!.arc(c.x, c.y - h, h * 0.18, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.beginPath();
      ctx!.moveTo(c.x, c.y - h * 0.8);
      ctx!.lineTo(c.x, c.y - h * 0.34);
      ctx!.lineTo(c.x - h * 0.22, c.y);
      ctx!.moveTo(c.x, c.y - h * 0.34);
      ctx!.lineTo(c.x + h * 0.22, c.y);
      ctx!.stroke();
    } else {
      // Architectural deciduous tree crown
      ctx!.fillStyle = fill;
      ctx!.strokeStyle = ink;
      ctx!.lineWidth = 0.5;
      ctx!.beginPath();
      ctx!.ellipse(c.x, c.y - rx * 0.75, rx * 0.78, rx * 0.64, 0, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.stroke();
      ctx!.beginPath();
      ctx!.moveTo(c.x, c.y);
      ctx!.lineTo(c.x, c.y - rx * 0.5);
      ctx!.stroke();
    }
    ctx!.restore();
  }

  /**
   * Draws a VibeMap low-altitude double-rail viaduct arc (two parallel 0.6px rails
   * spaced ~1.8px apart + translucent center ribbon + anchor dots + directional tick).
   */
  function drawDoubleRailViaduct(
    pa: Pt,
    pb: Pt,
    strokeColor: string,
    ribbonColor: string,
    railLw: number,
    railGap: number,
    dash: number[] | null,
    drawArrow: boolean
  ): void {
    const dx = pb.x - pa.x;
    const dy = pb.y - pa.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return;

    // Gentle low-altitude arch weaving THROUGH the cityscape (never high above rooftops!)
    const lift = Math.min(26, Math.max(7, dist * 0.085));
    const cx1 = (pa.x + pb.x) * 0.5;
    const cy1 = (pa.y + pb.y) * 0.5 - lift;

    // Unit perpendicular vector for parallel double rails
    const nx = -dy / dist;
    const ny = dx / dist;
    const h = railGap * 0.5;

    ctx!.save();
    // Translucent ribbon deck between the two rails
    ctx!.beginPath();
    ctx!.moveTo(pa.x + nx * h, pa.y + ny * h);
    ctx!.quadraticCurveTo(cx1 + nx * h, cy1 + ny * h, pb.x + nx * h, pb.y + ny * h);
    ctx!.lineTo(pb.x - nx * h, pb.y - ny * h);
    ctx!.quadraticCurveTo(cx1 - nx * h, cy1 - ny * h, pa.x - nx * h, pa.y - ny * h);
    ctx!.closePath();
    ctx!.fillStyle = ribbonColor;
    ctx!.fill();

    // Twin parallel 0.6px rails
    ctx!.strokeStyle = strokeColor;
    ctx!.lineWidth = railLw;
    if (dash) ctx!.setLineDash(dash);
    ctx!.beginPath();
    ctx!.moveTo(pa.x + nx * h, pa.y + ny * h);
    ctx!.quadraticCurveTo(cx1 + nx * h, cy1 + ny * h, pb.x + nx * h, pb.y + ny * h);
    ctx!.moveTo(pa.x - nx * h, pa.y - ny * h);
    ctx!.quadraticCurveTo(cx1 - nx * h, cy1 - ny * h, pb.x - nx * h, pb.y - ny * h);
    ctx!.stroke();

    // Subtle endpoint anchor dots
    ctx!.setLineDash([]);
    ctx!.fillStyle = strokeColor;
    ctx!.beginPath();
    ctx!.arc(pa.x, pa.y, railLw * 2.2, 0, Math.PI * 2);
    ctx!.arc(pb.x, pb.y, railLw * 2.0, 0, Math.PI * 2);
    ctx!.fill();

    // Crisp mid-span or endpoint directional chevron
    if (drawArrow) {
      const t = 0.62;
      const mx = (1 - t) * (1 - t) * pa.x + 2 * (1 - t) * t * cx1 + t * t * pb.x;
      const my = (1 - t) * (1 - t) * pa.y + 2 * (1 - t) * t * cy1 + t * t * pb.y;
      const tx = 2 * (1 - t) * (cx1 - pa.x) + 2 * t * (pb.x - cx1);
      const ty = 2 * (1 - t) * (cy1 - pa.y) + 2 * t * (pb.y - cy1);
      const ang = Math.atan2(ty, tx);
      const ah = Math.max(4.2, railGap * 2.3);
      ctx!.beginPath();
      ctx!.moveTo(mx + ah * 0.55 * Math.cos(ang), my + ah * 0.55 * Math.sin(ang));
      ctx!.lineTo(mx - ah * 0.6 * Math.cos(ang - 0.5), my - ah * 0.6 * Math.sin(ang - 0.5));
      ctx!.lineTo(mx - ah * 0.6 * Math.cos(ang + 0.5), my - ah * 0.6 * Math.sin(ang + 0.5));
      ctx!.closePath();
      ctx!.fill();
    }
    ctx!.restore();
  }

  /**
   * Renders the full isometric scene (paper, diamond grid, avenues, buildings, viaducts, props).
   * Shared by both the primary viewport AND the 2.5× vector magnifying Loupe!
   */
  function renderWorld(
    repo: DecodedRepo,
    L: Layout,
    p: Proj,
    w: number,
    h: number,
    dark: boolean,
    isLoupePass: boolean,
    clipBounds?: Rect
  ): {
    calloutCandidates: Array<{
      id: string;
      label: string;
      x: number;
      y: number;
      score: number;
      priority: boolean;
      isSelected: boolean;
      testPct: number;
      inCycle: boolean;
      cycleKind: string;
      files: number;
      topFileBase: string;
      topFileLines: number;
      facadeLeftPt: Pt;
      facadeRightPt: Pt;
      curSloc: number;
    }>;
  } {
    const dense = repo.buildings.length > 90;

    // 1. Cold-pressed Arches watercolor drafting paper (#f1eee8 light / #101419 dark)
    const tile = getPaperTile(dark);
    const pat = ctx!.createPattern(tile, 'repeat');
    ctx!.fillStyle = pat || (dark ? '#101419' : '#f1eee8');
    if (clipBounds) {
      ctx!.fillRect(clipBounds.x0 - 2, clipBounds.y0 - 2, clipBounds.x1 - clipBounds.x0 + 4, clipBounds.y1 - clipBounds.y0 + 4);
    } else {
      ctx!.fillRect(0, 0, w, h);
      // Whisper-soft outer edge warmth
      const vig = ctx!.createRadialGradient(w * 0.5, h * 0.52, Math.min(w, h) * 0.44, w * 0.5, h * 0.52, Math.max(w, h) * 0.86);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, dark ? 'rgba(4,6,10,0.22)' : 'rgba(162,154,140,0.04)');
      ctx!.fillStyle = vig;
      ctx!.fillRect(0, 0, w, h);
    }

    // 2. Full-canvas isometric diamond drafting grid (0.6px, rgba(130,124,114,0.085))
    ctx!.save();
    ctx!.strokeStyle = dark ? 'rgba(148, 178, 196, 0.075)' : 'rgba(130, 124, 114, 0.085)';
    ctx!.lineWidth = 0.6;
    const step = dense ? 2.2 : 1.8;
    const maxSpan = Math.max(L.totalW, L.totalH) + 18;
    const gMax = Math.ceil(maxSpan / step) * step;
    for (let g = -gMax; g <= gMax; g += step) {
      const a1 = isoProject(g, -gMax, 0, p);
      const a2 = isoProject(g, gMax, 0, p);
      ctx!.beginPath();
      ctx!.moveTo(a1.x, a1.y);
      ctx!.lineTo(a2.x, a2.y);
      ctx!.stroke();

      const b1 = isoProject(-gMax, g, 0, p);
      const b2 = isoProject(gMax, g, 0, p);
      ctx!.beginPath();
      ctx!.moveTo(b1.x, b1.y);
      ctx!.lineTo(b2.x, b2.y);
      ctx!.stroke();
    }
    ctx!.restore();

    // 3. Cohesive urban district blocks, double-curb avenues, cross-streets & dashed teal street conduits
    const plinthFill = dark ? 'rgba(164, 192, 206, 0.032)' : 'rgba(136, 130, 118, 0.042)';
    const curbStroke = dark ? 'rgba(154, 182, 198, 0.20)' : 'rgba(92, 90, 82, 0.24)';
    const innerCurb = dark ? 'rgba(154, 182, 198, 0.10)' : 'rgba(96, 94, 86, 0.12)';
    const streetConduit = dark ? 'rgba(92, 178, 162, 0.24)' : 'rgba(72, 146, 132, 0.26)';

    // Subtle outer city perimeter boulevard frame
    const obPad = dense ? 0.36 : 0.44;
    const oc0 = isoProject(L.minX - obPad, L.minY - obPad, 0, p);
    const oc1 = isoProject(L.maxX + obPad, L.minY - obPad, 0, p);
    const oc2 = isoProject(L.maxX + obPad, L.maxY + obPad, 0, p);
    const oc3 = isoProject(L.minX - obPad, L.maxY + obPad, 0, p);
    ctx!.save();
    polyPath([oc0, oc1, oc2, oc3]);
    ctx!.strokeStyle = innerCurb;
    ctx!.lineWidth = 0.6;
    ctx!.stroke();
    ctx!.restore();

    // Dashed teal underground utility conduits running cleanly along main avenues
    ctx!.save();
    ctx!.strokeStyle = streetConduit;
    ctx!.lineWidth = 0.65;
    ctx!.setLineDash([3.2, 3.0]);
    for (const av of L.avenues) {
      const s0 = isoProject(av.x0, av.y0, 0, p);
      const s1 = isoProject(av.x1, av.y1, 0, p);
      ctx!.beginPath();
      ctx!.moveTo(s0.x, s0.y);
      ctx!.lineTo(s1.x, s1.y);
      ctx!.stroke();
    }
    ctx!.restore();

    for (const par of L.parcels) {
      const c0 = isoProject(par.x0, par.y0, 0, p);
      const c1 = isoProject(par.x1, par.y0, 0, p);
      const c2 = isoProject(par.x1, par.y1, 0, p);
      const c3 = isoProject(par.x0, par.y1, 0, p);

      polyPath([c0, c1, c2, c3]);
      ctx!.fillStyle = plinthFill;
      ctx!.fill();
      ctx!.strokeStyle = curbStroke;
      ctx!.lineWidth = 0.7;
      ctx!.stroke();

      // Inner sidewalk double-line curb
      const inset = 0.11;
      if (par.x1 - par.x0 > 0.9 && par.y1 - par.y0 > 0.9) {
        const i0 = isoProject(par.x0 + inset, par.y0 + inset, 0, p);
        const i1 = isoProject(par.x1 - inset, par.y0 + inset, 0, p);
        const i2 = isoProject(par.x1 - inset, par.y1 - inset, 0, p);
        const i3 = isoProject(par.x0 + inset, par.y1 - inset, 0, p);
        polyPath([i0, i1, i2, i3]);
        ctx!.strokeStyle = innerCurb;
        ctx!.lineWidth = 0.45;
        ctx!.stroke();
      }

      // Internal cross-streets inside dense blocks
      if (par.subStreets.length) {
        ctx!.save();
        ctx!.strokeStyle = streetConduit;
        ctx!.lineWidth = 0.55;
        ctx!.setLineDash([2.4, 2.8]);
        for (const st of par.subStreets) {
          const s0 = isoProject(st.x0, st.y0, 0, p);
          const s1 = isoProject(st.x1, st.y1, 0, p);
          ctx!.beginPath();
          ctx!.moveTo(s0.x, s0.y);
          ctx!.lineTo(s1.x, s1.y);
          ctx!.stroke();
        }
        ctx!.restore();
      }
    }

    // Micro-architecture street props (domes, conifers, trees, ponds, pedestrians)
    for (const prop of L.props) {
      if (clipBounds) {
        const pt = isoProject(prop.wx, prop.wy, 0, p);
        if (pt.x < clipBounds.x0 - 24 || pt.x > clipBounds.x1 + 24 || pt.y < clipBounds.y0 - 24 || pt.y > clipBounds.y1 + 24) {
          continue;
        }
      }
      drawParkProp(prop, p, dark);
    }

    // 4. Buildings back-to-front (painter's order by depth = wx + wy)
    if (!isLoupePass) {
      state.hitPolys = [];
      state.renderedHeights = {};
    }
    const viaductAnchors: Record<string, Pt> = {};
    const calloutCandidates: Array<{
      id: string;
      label: string;
      x: number;
      y: number;
      score: number;
      priority: boolean;
      isSelected: boolean;
      testPct: number;
      inCycle: boolean;
      cycleKind: string;
      files: number;
      topFileBase: string;
      topFileLines: number;
      facadeLeftPt: Pt;
      facadeRightPt: Pt;
      curSloc: number;
    }> = [];

    const palettes = dark ? GLASS_PALETTES_DARK : GLASS_PALETTES_LIGHT;
    const shadowFill = dark ? 'rgba(0, 0, 0, 0.26)' : 'rgba(62, 70, 74, 0.075)';
    const backInk = dark ? 'rgba(156, 198, 206, 0.16)' : 'rgba(44, 64, 68, 0.16)';
    // Cool teal-slate blueprint dashed cage for excluded tests (ZERO muddy yellow!)
    const ghostStroke = dark ? 'rgba(116, 178, 192, 0.52)' : 'rgba(72, 108, 120, 0.48)';
    const ghostCap = dark ? 'rgba(116, 178, 192, 0.07)' : 'rgba(98, 142, 154, 0.065)';

    const dimMat: GlassMaterial = dark
      ? {
          left: 'rgba(126, 142, 158, 0.06)',
          leftTop: 'rgba(126, 142, 158, 0.05)',
          right: 'rgba(98, 114, 130, 0.10)',
          rightTop: 'rgba(98, 114, 130, 0.08)',
          top: 'rgba(148, 164, 180, 0.05)',
          core: 'rgba(120, 136, 152, 0.05)',
          stroke: 'rgba(140, 158, 176, 0.22)',
          mullion: 'rgba(140, 158, 176, 0.07)',
        }
      : {
          left: 'rgba(136, 142, 146, 0.06)',
          leftTop: 'rgba(148, 154, 158, 0.05)',
          right: 'rgba(110, 116, 122, 0.10)',
          rightTop: 'rgba(122, 128, 134, 0.08)',
          top: 'rgba(164, 168, 172, 0.05)',
          core: 'rgba(130, 136, 140, 0.04)',
          stroke: 'rgba(84, 90, 96, 0.22)',
          mullion: 'rgba(84, 90, 96, 0.07)',
        };

    const rtCycleMat: GlassMaterial = dark
      ? {
          left: 'rgba(222, 104, 82, 0.30)',
          leftTop: 'rgba(236, 128, 106, 0.24)',
          right: 'rgba(186, 72, 52, 0.42)',
          rightTop: 'rgba(206, 90, 70, 0.34)',
          top: 'rgba(242, 146, 126, 0.25)',
          core: 'rgba(218, 82, 60, 0.42)',
          stroke: 'rgba(244, 154, 136, 0.76)',
          mullion: 'rgba(244, 154, 136, 0.24)',
        }
      : {
          left: 'rgba(208, 92, 68, 0.26)',
          leftTop: 'rgba(222, 118, 94, 0.20)',
          right: 'rgba(176, 66, 46, 0.38)',
          rightTop: 'rgba(194, 86, 64, 0.31)',
          top: 'rgba(232, 136, 114, 0.22)',
          core: 'rgba(198, 66, 44, 0.40)',
          stroke: 'rgba(142, 44, 28, 0.74)',
          mullion: 'rgba(150, 50, 32, 0.22)',
        };

    const lazyCycleMat: GlassMaterial = dark
      ? {
          left: 'rgba(222, 150, 74, 0.30)',
          leftTop: 'rgba(236, 172, 98, 0.24)',
          right: 'rgba(186, 114, 44, 0.42)',
          rightTop: 'rgba(204, 134, 62, 0.34)',
          top: 'rgba(240, 184, 116, 0.25)',
          core: 'rgba(218, 130, 44, 0.42)',
          stroke: 'rgba(244, 192, 128, 0.76)',
          mullion: 'rgba(244, 192, 128, 0.22)',
        }
      : {
          left: 'rgba(208, 134, 56, 0.26)',
          leftTop: 'rgba(224, 158, 82, 0.20)',
          right: 'rgba(176, 102, 34, 0.38)',
          rightTop: 'rgba(194, 122, 50, 0.31)',
          top: 'rgba(232, 170, 98, 0.22)',
          core: 'rgba(196, 112, 30, 0.40)',
          stroke: 'rgba(134, 72, 20, 0.74)',
          mullion: 'rgba(142, 78, 24, 0.22)',
        };

    for (const b of L.nodes) {
      const totalSloc = b.prodSloc + b.testSloc;
      const curSloc = b.prodSloc + b.testSloc * state.testFactor;
      const fullH = slocToHeight(totalSloc, b.maxSloc, dense);
      const curH = slocToHeight(curSloc, b.maxSloc, dense);
      const showGhost = state.testFactor < 0.995 && b.testSloc > 0 && fullH > curH + 2;

      if (!isLoupePass) {
        state.renderedHeights[b.id] = {
          path: b.path,
          currentHeight: Math.round(curH * 10) / 10,
          fullHeight: Math.round(fullH * 10) / 10,
          prodSloc: b.prodSloc,
          testSloc: b.testSloc,
        };
      }

      // Fast frustum culling during 2.5× vector Loupe pass
      if (clipBounds) {
        const baseScreen = isoProject(b.wx, b.wy, 0, p);
        const topScreen = isoProject(b.wx, b.wy, Math.max(curH, fullH), p);
        const padPx = (b.hw + b.hd) * p.scale * 1.4 + 22;
        if (
          baseScreen.x + padPx < clipBounds.x0 ||
          baseScreen.x - padPx > clipBounds.x1 ||
          baseScreen.y + padPx < clipBounds.y0 ||
          topScreen.y - padPx > clipBounds.y1
        ) {
          continue;
        }
      }

      const x0 = b.wx - b.hw;
      const x1 = b.wx + b.hw;
      const y0 = b.wy - b.hd;
      const y1 = b.wy + b.hd;

      const isSel = b.id === state.selectedId;
      const isHov = b.id === state.hoverId;
      const dimmed = state.highlightCycles && !b.inCycle && !isSel && !isHov;

      // Soft 45° watercolor shadow wash on drafting paper
      if (curH > 3.5 && !dimmed) {
        const shDist = Math.min(2.6, (curH / 48) * 0.72);
        const sp1 = isoProject(x1, y0, 0, p);
        const sp2 = isoProject(x1, y1, 0, p);
        const sp3 = isoProject(x0, y1, 0, p);
        const sp4 = isoProject(x1 + shDist, y0 - shDist * 0.24, 0, p);
        const sp5 = isoProject(x1 + shDist, y1 - shDist * 0.24, 0, p);
        const sp6 = isoProject(x0 + shDist, y1 - shDist * 0.24, 0, p);
        polyPath([sp1, sp4, sp5, sp6, sp3, sp2]);
        ctx!.fillStyle = shadowFill;
        ctx!.fill();
      }

      // Pure VibeMap glass material (ZERO muddy yellow test hats in default mode!)
      const baseLangMat = palettes[b.lang] || palettes.ts;
      let mat = baseLangMat;
      if (dimmed) {
        mat = dimMat;
      } else if (state.highlightCycles && b.inCycle) {
        mat = b.cycleKind === 'lazy' ? lazyCycleMat : rtCycleMat;
      }

      const lw = isSel ? 1.05 : isHov ? 0.92 : dense ? 0.58 : 0.68;

      // Clean inner glass core in default mode (NO muddy red wash!) + razor-thin vertical crimson/amber conduit inside cyclic / complex Rust towers
      const innerCore = dimmed
        ? undefined
        : b.inCycle
          ? {
              fill: state.highlightCycles
                ? b.cycleKind === 'lazy'
                  ? 'rgba(218, 128, 42, 0.44)'
                  : 'rgba(210, 74, 52, 0.46)'
                : baseLangMat.core,
              stroke: state.highlightCycles
                ? b.cycleKind === 'lazy'
                  ? 'rgba(176, 94, 24, 0.42)'
                  : 'rgba(172, 52, 34, 0.42)'
                : baseLangMat.mullion,
              spineColor:
                b.cycleKind === 'lazy'
                  ? state.highlightCycles
                    ? 'rgba(224, 136, 40, 0.88)'
                    : 'rgba(198, 122, 46, 0.56)'
                  : state.highlightCycles
                    ? 'rgba(218, 70, 48, 0.90)'
                    : 'rgba(192, 66, 46, 0.62)',
              branchTop: b.isLandmark || curH >= 52,
            }
          : {
              fill: baseLangMat.core,
              stroke: baseLangMat.mullion,
              // Crisp vermilion interior structural pipe on Rust crates
              spineColor:
                b.lang === 'rs' && curH >= 20 && b.seed % 4 !== 0
                  ? dark
                    ? 'rgba(226, 114, 92, 0.66)'
                    : 'rgba(198, 66, 46, 0.68)'
                  : undefined,
            };

      const bp0 = isoProject(x0, y0, 0, p);
      const bp1 = isoProject(x1, y0, 0, p);
      const bp2 = isoProject(x1, y1, 0, p);
      const bp3 = isoProject(x0, y1, 0, p);

      // Highlight cycle base plinth frame in Highlight Cycles mode
      if (state.highlightCycles && b.inCycle && curH > 0.6) {
        const cycRing = b.cycleKind === 'lazy' ? 'rgba(206, 120, 34, 0.72)' : 'rgba(192, 62, 42, 0.72)';
        polyPath([bp0, bp1, bp2, bp3]);
        ctx!.strokeStyle = cycRing;
        ctx!.lineWidth = 1.05;
        ctx!.stroke();
      }

      let drawnTopZ = 0;
      if (curH > 0.6) {
        drawnTopZ = drawArchetypeBuilding(b, curH, p, mat, backInk, lw, dimmed, innerCore);
      } else {
        // Pure test tower dropped to zero: cool teal-slate blueprint footprint pad
        polyPath([bp0, bp1, bp2, bp3]);
        ctx!.fillStyle = ghostCap;
        ctx!.fill();
        ctx!.strokeStyle = ghostStroke;
        ctx!.lineWidth = 0.7;
        ctx!.stroke();
      }

      // Cool teal-slate architectural blueprint dashed wireframe cage when Exclude Tests is active
      if (showGhost) {
        const g0 = isoProject(x0, y0, fullH, p);
        const g1 = isoProject(x1, y0, fullH, p);
        const g2 = isoProject(x1, y1, fullH, p);
        const g3 = isoProject(x0, y1, fullH, p);

        const c0 = isoProject(x0, y0, curH, p);
        const c1 = isoProject(x1, y0, curH, p);
        const c2 = isoProject(x1, y1, curH, p);
        const c3 = isoProject(x0, y1, curH, p);

        ctx!.save();
        ctx!.strokeStyle = ghostStroke;
        ctx!.lineWidth = 0.72;
        ctx!.setLineDash([2.8, 2.4]);
        for (const [a, c] of [
          [c0, g0],
          [c1, g1],
          [c2, g2],
          [c3, g3],
        ] as Array<[Pt, Pt]>) {
          ctx!.beginPath();
          ctx!.moveTo(a.x, a.y);
          ctx!.lineTo(c.x, c.y);
          ctx!.stroke();
        }
        polyPath([g0, g1, g2, g3]);
        ctx!.fillStyle = ghostCap;
        ctx!.fill();
        ctx!.stroke();
        ctx!.restore();
      }

      const topZ = Math.max(drawnTopZ, showGhost ? fullH : drawnTopZ);

      // Selected building architectural vermilion dissection cage
      if (isSel) {
        const padW = b.hw * 0.24 + 0.08;
        const padD = b.hd * 0.24 + 0.08;
        const cageZ = topZ + 12;
        const fx0 = x0 - padW;
        const fx1 = x1 + padW;
        const fy0 = y0 - padD;
        const fy1 = y1 + padD;

        const sb0 = isoProject(fx0, fy0, 0, p);
        const sb1 = isoProject(fx1, fy0, 0, p);
        const sb2 = isoProject(fx1, fy1, 0, p);
        const sb3 = isoProject(fx0, fy1, 0, p);
        const st0 = isoProject(fx0, fy0, cageZ, p);
        const st1 = isoProject(fx1, fy0, cageZ, p);
        const st2 = isoProject(fx1, fy1, cageZ, p);
        const st3 = isoProject(fx0, fy1, cageZ, p);

        const selInk = dark ? 'rgba(242, 122, 98, 0.90)' : 'rgba(186, 56, 38, 0.88)';
        ctx!.save();
        // Solid ground selection plinth
        polyPath([sb0, sb1, sb2, sb3]);
        ctx!.fillStyle = dark ? 'rgba(232, 102, 78, 0.13)' : 'rgba(196, 68, 46, 0.10)';
        ctx!.fill();
        ctx!.strokeStyle = selInk;
        ctx!.lineWidth = 1.05;
        ctx!.stroke();

        // Dashed vertical wireframe cage & top diamond
        ctx!.setLineDash([3.2, 2.8]);
        ctx!.lineWidth = 0.72;
        for (const [a, c] of [
          [sb0, st0],
          [sb1, st1],
          [sb2, st2],
          [sb3, st3],
        ] as Array<[Pt, Pt]>) {
          ctx!.beginPath();
          ctx!.moveTo(a.x, a.y);
          ctx!.lineTo(c.x, c.y);
          ctx!.stroke();
        }
        polyPath([st0, st1, st2, st3]);
        ctx!.stroke();

        // Concentric target ring centered in top bounding diamond (signature VibeMap detail!)
        ctx!.setLineDash([]);
        const ringC = isoProject(b.wx, b.wy, cageZ, p);
        ctx!.strokeStyle = selInk;
        ctx!.lineWidth = 1.1;
        ctx!.beginPath();
        ctx!.arc(ringC.x, ringC.y, Math.min(7.5, Math.max(4.0, p.scale * 0.18)), 0, Math.PI * 2);
        ctx!.stroke();
        ctx!.lineWidth = 0.65;
        ctx!.beginPath();
        ctx!.arc(ringC.x, ringC.y, Math.min(5.2, Math.max(2.6, p.scale * 0.12)), 0, Math.PI * 2);
        ctx!.stroke();
        ctx!.restore();
      }

      // Anchor viaducts at LOW-MID facade height (28%–52%) — NEVER above rooftops!
      const anchorFrac = 0.30 + ((b.seed % 20) / 100);
      viaductAnchors[b.id] = isoProject(b.wx, b.wy, Math.max(5, curH * anchorFrac), p);

      if (!isLoupePass) {
        const hitZ = Math.max(curH, showGhost ? fullH : curH, 6);
        const ht0 = isoProject(x0, y0, hitZ, p);
        const ht1 = isoProject(x1, y0, hitZ, p);
        const ht3 = isoProject(x0, y1, hitZ, p);
        const silhouette = [ht0, ht1, bp1, bp2, bp3, ht3];
        const centerPt = isoProject(b.wx, b.wy, Math.max(curH * 0.50, 4), p);
        state.hitPolys.push({ id: b.id, path: b.path, poly: silhouette, center: centerPt });

        const roofAnchor = isoProject(b.wx, b.wy, isSel ? topZ + 12 : topZ, p);
        const facadeLeftPt = isoProject(x0, b.wy, Math.max(8, curH * 0.68), p);
        const facadeRightPt = isoProject(x1, b.wy, Math.max(8, curH * 0.68), p);
        const testRatio = totalSloc > 0 ? b.testSloc / totalSloc : 0;
        const autoScore =
          (b.isLandmark ? 1e8 : 0) +
          (state.excludeTests
            ? testRatio >= 0.45
              ? b.testSloc * (1 + testRatio * 3.5) + totalSloc * 0.35
              : totalSloc * 0.45
            : totalSloc);

        calloutCandidates.push({
          id: b.id,
          label: b.label,
          x: roofAnchor.x,
          y: roofAnchor.y,
          score: (isSel ? 1e12 : 0) + (isHov ? 5e11 : 0) + autoScore,
          priority: isSel || isHov,
          isSelected: isSel,
          testPct: Math.round(testRatio * 100),
          inCycle: b.inCycle,
          cycleKind: b.cycleKind,
          files: b.prodFiles + b.testFiles,
          topFileBase: b.topFile.path.split('/').pop() || b.topFile.path,
          topFileLines: b.topFile.lines,
          facadeLeftPt,
          facadeRightPt,
          curSloc,
        });
      }
    }

    // 5. Low-altitude double-rail viaducts weaving cleanly through mid-level facades
    const railGap = Math.min(3.0, Math.max(1.75, 1.85 * Math.pow(p.zoom, 0.35)));

    // 5a. Seafoam-teal & warm architectural overview bridges (hidden when Highlight Cycles is ON)
    if (!state.highlightCycles && L.overviewBridges.length) {
      const tealStroke = dark ? 'rgba(104, 196, 176, 0.46)' : 'rgba(68, 166, 144, 0.50)';
      const tealRibbon = dark ? 'rgba(104, 196, 176, 0.13)' : 'rgba(68, 166, 144, 0.14)';
      const warmStroke = dark ? 'rgba(222, 134, 96, 0.44)' : 'rgba(202, 112, 70, 0.46)';
      const warmRibbon = dark ? 'rgba(222, 134, 96, 0.12)' : 'rgba(202, 112, 70, 0.13)';
      L.overviewBridges.forEach((br, idx) => {
        const pa = viaductAnchors[br.from];
        const pb = viaductAnchors[br.to];
        if (!pa || !pb) return;
        const useWarm = idx % 2 === 1 && repo.cycleEdges.length < 6;
        drawDoubleRailViaduct(
          pa,
          pb,
          useWarm ? warmStroke : tealStroke,
          useWarm ? warmRibbon : tealRibbon,
          0.66,
          railGap,
          null,
          true
        );
      });
    }

    // 5b. True SCC cycle double-rail viaducts (warm terracotta in overview, vivid vermilion/amber in Highlight Cycles)
    if (repo.cycleEdges.length) {
      const activeCycles = state.highlightCycles;
      for (const edge of repo.cycleEdges) {
        const pa = viaductAnchors[edge.from];
        const pb = viaductAnchors[edge.to];
        if (!pa || !pb) continue;

        const isLazy = edge.kind === 'lazy';
        const isMixed = edge.kind === 'mixed';
        const strokeCol = isLazy
          ? dark
            ? activeCycles
              ? 'rgba(242, 174, 88, 0.92)'
              : 'rgba(226, 156, 76, 0.52)'
            : activeCycles
              ? 'rgba(198, 110, 26, 0.90)'
              : 'rgba(200, 122, 50, 0.52)'
          : dark
            ? activeCycles
              ? 'rgba(242, 118, 94, 0.92)'
              : 'rgba(222, 128, 92, 0.52)'
            : activeCycles
              ? 'rgba(192, 62, 40, 0.90)'
              : 'rgba(204, 108, 66, 0.54)';

        const ribbonCol = isLazy
          ? activeCycles
            ? 'rgba(212, 128, 38, 0.24)'
            : 'rgba(202, 126, 54, 0.14)'
          : activeCycles
            ? 'rgba(196, 68, 46, 0.24)'
            : 'rgba(204, 108, 66, 0.15)';

        if (edge.from === edge.to) {
          // Compact mid-level twin-rail self-loop collar hugging the tower facade
          ctx!.save();
          ctx!.strokeStyle = strokeCol;
          ctx!.lineWidth = activeCycles ? 0.95 : 0.68;
          if (isLazy) ctx!.setLineDash([3.5, 2.5]);
          ctx!.beginPath();
          ctx!.ellipse(pa.x, pa.y - 4, 10, 5.5, 0, 0.12 * Math.PI, 1.88 * Math.PI);
          ctx!.stroke();
          ctx!.beginPath();
          ctx!.ellipse(pa.x, pa.y - 4, 11.8, 6.8, 0, 0.12 * Math.PI, 1.88 * Math.PI);
          ctx!.stroke();
          ctx!.restore();
          continue;
        }

        const dash = isLazy ? (activeCycles ? [4.5, 2.8] : [3.2, 2.6]) : isMixed ? [5.5, 2.4] : null;
        drawDoubleRailViaduct(pa, pb, strokeCol, ribbonCol, activeCycles ? 0.90 : 0.68, railGap, dash, true);
      }
    }

    return { calloutCandidates };
  }

  /**
   * Draws real-time district Treemap Minimap + 1:250 scale bar + left F1–F6 elevation ruler.
   */
  function drawDraftingGuides(w: number, h: number, repo: DecodedRepo, L: Layout, p: Proj, dark: boolean): void {
    const ink = dark ? 'rgba(168, 186, 202, 0.40)' : 'rgba(68, 72, 76, 0.46)';
    const tick = dark ? 'rgba(168, 186, 202, 0.28)' : 'rgba(68, 72, 76, 0.30)';

    if (w < 540) return;

    // 1. Left-edge F1–F6 elevation ruler
    {
      const rx = 14;
      const topY = Math.round(h * 0.42);
      const stepY = 18;
      ctx!.save();
      ctx!.strokeStyle = tick;
      ctx!.fillStyle = ink;
      ctx!.lineWidth = 0.72;
      ctx!.font = '500 8.5px "JetBrains Mono", Consolas, monospace';
      ctx!.textAlign = 'left';
      ctx!.textBaseline = 'middle';

      ctx!.beginPath();
      ctx!.moveTo(rx, topY);
      ctx!.lineTo(rx, topY + stepY * 5);
      ctx!.stroke();

      for (let i = 0; i < 6; i++) {
        const y = topY + stepY * (5 - i);
        ctx!.beginPath();
        ctx!.moveTo(rx - 3, y);
        ctx!.lineTo(rx + 3.5, y);
        ctx!.stroke();
        ctx!.fillText(`F${i + 1}`, rx + 6, y + 0.5);
      }
      ctx!.restore();
    }

    // 2. Bottom-left Real-Time District Treemap Minimap (sits cleanly above the AAI card)
    const mmX = 12;
    const mmW = 94;
    const mmH = 56;
    const mmY = h - 144;
    {
      ctx!.save();
      // Rounded frosted card
      const r = 5;
      ctx!.beginPath();
      ctx!.moveTo(mmX + r, mmY);
      ctx!.lineTo(mmX + mmW - r, mmY);
      ctx!.quadraticCurveTo(mmX + mmW, mmY, mmX + mmW, mmY + r);
      ctx!.lineTo(mmX + mmW, mmY + mmH - r);
      ctx!.quadraticCurveTo(mmX + mmW, mmY + mmH, mmX + mmW - r, mmY + mmH);
      ctx!.lineTo(mmX + r, mmY + mmH);
      ctx!.quadraticCurveTo(mmX, mmY + mmH, mmX, mmY + mmH - r);
      ctx!.lineTo(mmX, mmY + r);
      ctx!.quadraticCurveTo(mmX, mmY, mmX + r, mmY);
      ctx!.closePath();
      ctx!.fillStyle = dark ? 'rgba(18, 24, 32, 0.88)' : 'rgba(249, 247, 242, 0.88)';
      ctx!.fill();
      ctx!.strokeStyle = dark ? 'rgba(164, 188, 206, 0.24)' : 'rgba(56, 60, 62, 0.20)';
      ctx!.lineWidth = 0.85;
      ctx!.stroke();

      // Clip inside minimap inner bounds
      const pad = 6;
      const ix0 = mmX + pad;
      const iy0 = mmY + pad;
      const iw = mmW - pad * 2;
      const ih = mmH - pad * 2;
      ctx!.save();
      ctx!.beginPath();
      ctx!.rect(mmX + 2, mmY + 2, mmW - 4, mmH - 4);
      ctx!.clip();

      const worldW = Math.max(1, L.maxX - L.minX);
      const worldH = Math.max(1, L.maxY - L.minY);
      const mScale = Math.min(iw / worldW, ih / worldH);
      const offX = ix0 + (iw - worldW * mScale) * 0.5;
      const offY = iy0 + (ih - worldH * mScale) * 0.5;
      const toMM = (wx: number, wy: number): Pt => ({
        x: offX + (wx - L.minX) * mScale,
        y: offY + (wy - L.minY) * mScale,
      });

      const langTintLight: Record<string, string> = {
        ts: 'rgba(150, 188, 186, 0.42)',
        vue: 'rgba(136, 184, 164, 0.42)',
        rs: 'rgba(144, 166, 188, 0.42)',
        py: 'rgba(146, 176, 164, 0.42)',
        js: 'rgba(202, 184, 162, 0.46)',
        doc: 'rgba(206, 186, 170, 0.44)',
        other: 'rgba(162, 172, 180, 0.40)',
      };
      const langTintDark: Record<string, string> = {
        ts: 'rgba(98, 168, 170, 0.34)',
        vue: 'rgba(92, 168, 138, 0.34)',
        rs: 'rgba(104, 148, 188, 0.34)',
        py: 'rgba(100, 160, 144, 0.34)',
        js: 'rgba(182, 158, 126, 0.36)',
        doc: 'rgba(180, 156, 140, 0.34)',
        other: 'rgba(130, 148, 164, 0.32)',
      };

      for (const par of L.parcels) {
        const a = toMM(par.x0, par.y0);
        const b = toMM(par.x1, par.y1);
        ctx!.fillStyle = (dark ? langTintDark : langTintLight)[par.dominantLang] || (dark ? langTintDark.ts : langTintLight.ts);
        ctx!.strokeStyle = dark ? 'rgba(164, 192, 206, 0.38)' : 'rgba(62, 74, 76, 0.36)';
        ctx!.lineWidth = 0.6;
        ctx!.fillRect(a.x, a.y, Math.max(2, b.x - a.x), Math.max(2, b.y - a.y));
        ctx!.strokeRect(a.x, a.y, Math.max(2, b.x - a.x), Math.max(2, b.y - a.y));
      }

      // Live projected camera viewport frame on the Minimap
      const vc0 = screenToWorldGround(0, 0, p);
      const vc1 = screenToWorldGround(w, 0, p);
      const vc2 = screenToWorldGround(w, h, p);
      const vc3 = screenToWorldGround(0, h, p);
      const mp0 = toMM(vc0.wx, vc0.wy);
      const mp1 = toMM(vc1.wx, vc1.wy);
      const mp2 = toMM(vc2.wx, vc2.wy);
      const mp3 = toMM(vc3.wx, vc3.wy);
      polyPath([mp0, mp1, mp2, mp3]);
      ctx!.strokeStyle = dark ? 'rgba(226, 238, 248, 0.82)' : 'rgba(30, 36, 40, 0.78)';
      ctx!.lineWidth = 1.05;
      ctx!.stroke();
      ctx!.restore();
      ctx!.restore();
    }

    // 3. Graphic scale bar sitting right beside the Minimap
    {
      const sx = mmX + mmW + 10;
      const sy = mmY + mmH - 3;
      const ratioNum = Math.max(50, Math.round(250 / state.zoom));
      const totalSloc = repo.totals.prodSloc + repo.totals.testSloc;
      const unitLabel = totalSloc >= 800_000 ? '10K LOC' : totalSloc >= 150_000 ? '5K LOC' : '1K LOC';

      ctx!.save();
      ctx!.font = '600 9px "JetBrains Mono", Consolas, monospace';
      const prefix = `1:${ratioNum}`;
      const pw = ctx!.measureText(prefix).width + 6;
      const barW = 42;
      const uw = ctx!.measureText(unitLabel).width;
      const pillW = pw + barW + uw + 14;

      // Subtle translucent paper backdrop behind scale bar
      ctx!.fillStyle = dark ? 'rgba(18, 24, 32, 0.72)' : 'rgba(248, 246, 241, 0.76)';
      ctx!.fillRect(sx - 4, sy - 14, pillW, 17);

      ctx!.fillStyle = dark ? 'rgba(202, 214, 226, 0.78)' : 'rgba(42, 46, 50, 0.80)';
      ctx!.strokeStyle = dark ? 'rgba(182, 198, 214, 0.56)' : 'rgba(46, 50, 56, 0.62)';
      ctx!.lineWidth = 0.85;
      ctx!.textAlign = 'left';
      ctx!.textBaseline = 'bottom';

      ctx!.fillText(prefix, sx, sy);
      const barX = sx + pw;
      const barY = sy - 2.5;

      ctx!.beginPath();
      ctx!.moveTo(barX, barY - 4);
      ctx!.lineTo(barX, barY);
      ctx!.lineTo(barX + barW, barY);
      ctx!.lineTo(barX + barW, barY - 4);
      for (let i = 1; i < 4; i++) {
        const tx = barX + (barW * i) / 4;
        ctx!.moveTo(tx, barY - 2.5);
        ctx!.lineTo(tx, barY);
      }
      ctx!.stroke();

      ctx!.font = '500 8.8px "JetBrains Mono", Consolas, monospace';
      ctx!.fillText(unitLabel, barX + barW + 5, sy);
      ctx!.restore();
    }
  }

  /**
   * Draws a razor-sharp 2.5× vector-rendered circular architectural magnifying Loupe around the cursor.
   */
  function drawLoupe(repo: DecodedRepo, L: Layout, p: Proj, w: number, h: number, dark: boolean): void {
    const selHit = state.selectedId ? state.hitPolys.find((hp) => hp.id === state.selectedId) : null;
    const rawLx = state.hasPointer ? state.pointerX : selHit ? selHit.center.x : w * 0.52;
    const rawLy = state.hasPointer ? state.pointerY : selHit ? selHit.center.y : h * 0.48;
    const R = Math.min(82, Math.max(58, Math.round(w * 0.095)));
    const lx = Math.max(R + 10, Math.min(w - R - 10, rawLx));
    const ly = Math.max(R + 10, Math.min(h - R - 10, rawLy));
    const M = 2.5;

    const loupeProj = makeProj(state.zoom * M, lx + (p.ox - lx) * M, ly + (p.oy - ly) * M);

    ctx!.save();
    // Soft elevation shadow beneath lens
    ctx!.save();
    ctx!.shadowColor = dark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(34, 38, 42, 0.22)';
    ctx!.shadowBlur = 16;
    ctx!.shadowOffsetY = 4;
    ctx!.beginPath();
    ctx!.arc(lx, ly, R, 0, Math.PI * 2);
    ctx!.fillStyle = dark ? '#101419' : '#f1eee8';
    ctx!.fill();
    ctx!.restore();

    // Clip to circular lens and re-render true vector geometry at 2.5× local zoom!
    ctx!.save();
    ctx!.beginPath();
    ctx!.arc(lx, ly, R - 1, 0, Math.PI * 2);
    ctx!.clip();
    renderWorld(repo, L, loupeProj, w, h, dark, true, {
      x0: lx - R,
      y0: ly - R,
      x1: lx + R,
      y1: ly + R,
    });

    // Subtle glass lens inner edge vignette + fine drafting crosshairs
    const lensVig = ctx!.createRadialGradient(lx, ly, R * 0.65, lx, ly, R);
    lensVig.addColorStop(0, 'rgba(0,0,0,0)');
    lensVig.addColorStop(1, dark ? 'rgba(6,10,14,0.28)' : 'rgba(54,68,72,0.10)');
    ctx!.fillStyle = lensVig;
    ctx!.fillRect(lx - R, ly - R, R * 2, R * 2);

    ctx!.strokeStyle = dark ? 'rgba(176, 214, 224, 0.34)' : 'rgba(52, 74, 80, 0.28)';
    ctx!.lineWidth = 0.6;
    ctx!.beginPath();
    ctx!.moveTo(lx - 8, ly);
    ctx!.lineTo(lx - 2.5, ly);
    ctx!.moveTo(lx + 2.5, ly);
    ctx!.lineTo(lx + 8, ly);
    ctx!.moveTo(lx, ly - 8);
    ctx!.lineTo(lx, ly - 2.5);
    ctx!.moveTo(lx, ly + 2.5);
    ctx!.lineTo(lx, ly + 8);
    ctx!.stroke();
    ctx!.restore();

    // Precision double-ring architectural steel bezel
    ctx!.strokeStyle = dark ? 'rgba(182, 214, 224, 0.78)' : 'rgba(52, 72, 76, 0.72)';
    ctx!.lineWidth = 1.6;
    ctx!.beginPath();
    ctx!.arc(lx, ly, R, 0, Math.PI * 2);
    ctx!.stroke();

    ctx!.strokeStyle = dark ? 'rgba(182, 214, 224, 0.28)' : 'rgba(255, 254, 250, 0.75)';
    ctx!.lineWidth = 0.8;
    ctx!.beginPath();
    ctx!.arc(lx, ly, R - 2.4, 0, Math.PI * 2);
    ctx!.stroke();

    // Compact badge at bottom rim
    const badge = '2.5× LOUPE';
    ctx!.font = '600 8.5px "JetBrains Mono", Consolas, monospace';
    const bw = ctx!.measureText(badge).width + 10;
    const bx = lx - bw * 0.5;
    const by = ly + R - 7;
    ctx!.fillStyle = dark ? 'rgba(18, 25, 34, 0.92)' : 'rgba(249, 247, 242, 0.94)';
    ctx!.strokeStyle = dark ? 'rgba(156, 194, 206, 0.45)' : 'rgba(54, 72, 76, 0.38)';
    ctx!.lineWidth = 0.75;
    ctx!.fillRect(bx, by, bw, 13);
    ctx!.strokeRect(bx, by, bw, 13);
    ctx!.fillStyle = dark ? '#d8e6f0' : '#2a383c';
    ctx!.textAlign = 'center';
    ctx!.textBaseline = 'middle';
    ctx!.fillText(badge, lx, by + 6.8);
    ctx!.restore();
  }

  function draw(): void {
    if (!isVisible()) return;
    const repo = getRepo();
    const L = state.layout;
    if (!L) return;

    const dark = isDark();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = state.width;
    const h = state.height;
    const cw = Math.round(w * dpr);
    const ch = Math.round(h * dpr);
    if (canvas!.width !== cw || canvas!.height !== ch) {
      canvas!.width = cw;
      canvas!.height = ch;
    }

    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

    const ox = w * 0.5 + state.panX;
    const oy = h * (w < 540 ? 0.61 : 0.65) + state.panY;
    const proj = makeProj(state.zoom, ox, oy);

    // Primary world pass
    const { calloutCandidates } = renderWorld(repo, L, proj, w, h, dark, false);

    // 5b. True exterior-perimeter ±30° ground-plane district labels (zero building occlusion or HUD clipping)
    const isDesktopHud = w > 720;
    const hudBoxes: Rect[] = [];
    if (isDesktopHud) {
      const blW = Math.max(245, (aaiCardEl?.offsetWidth || 0) + (legendEl?.offsetWidth || 0) + 34);
      hudBoxes.push(
        { x0: 0, y0: 0, x1: Math.min(340, w * 0.48), y1: 88 },
        { x0: Math.max(0, w - 420), y0: 0, x1: w, y1: 48 },
        { x0: 0, y0: h - 154, x1: Math.max(blW, 230), y1: h }
      );
      if (state.selectedId) {
        hudBoxes.push({ x0: w - 332, y0: h - 295, x1: w, y1: h });
      }
    }

    const groundLabelColor = dark ? 'rgba(180, 198, 210, 0.62)' : 'rgba(66, 70, 72, 0.64)';
    const paperHalo = dark ? 'rgba(16, 20, 25, 0.90)' : 'rgba(241, 238, 232, 0.92)';

    if (w >= 420 && state.zoom < 1.9) {
      const placedGroundBoxes: Rect[] = [];
      const groundFontSize = Math.max(8, Math.min(10.5, proj.scale * 0.46));
      ctx!.save();
      ctx!.font = `600 ${groundFontSize.toFixed(1)}px "JetBrains Mono", Consolas, monospace`;

      const overlaps = (a: Rect, b: Rect) => !(a.x1 < b.x0 || a.x0 > b.x1 || a.y1 < b.y0 || a.y0 > b.y1);

      for (const par of L.parcels) {
        const midX = (par.x0 + par.x1) * 0.5;
        const pw = par.x1 - par.x0;
        const ph = par.y1 - par.y0;
        const textW = ctx!.measureText(par.code).width;

        const freeFrontLeft = !L.parcels.some(
          (q) => q !== par && q.y0 >= par.y1 - 0.15 && q.x0 < par.x1 + 0.5 && q.x1 > par.x0 - 0.5
        );
        const freeFrontRight = !L.parcels.some(
          (q) => q !== par && q.x0 >= par.x1 - 0.15 && q.y0 < par.y1 + 0.5 && q.y1 > par.y0 - 0.5
        );
        const freeBackLeft = !L.parcels.some(
          (q) => q !== par && q.x1 <= par.x0 + 0.15 && q.y0 < par.y1 + 0.5 && q.y1 > par.y0 - 0.5
        );
        const freeBackRight = !L.parcels.some(
          (q) => q !== par && q.y1 <= par.y0 + 0.15 && q.x0 < par.x1 + 0.5 && q.x1 > par.x0 - 0.5
        );

        const candidates: Array<{ wx: number; wy: number; axis: 'x' | 'y'; prio: number }> = [];
        const addEdgeCandidates = (edge: 'fl' | 'fr' | 'bl' | 'br', prioBase: number) => {
          const offsets = edge === 'fl' || edge === 'fr' ? [0.82, 1.25] : [1.05, 1.52, 2.05];
          const fracs = [0.5, 0.72, 0.28];
          for (let oi = 0; oi < offsets.length; oi++) {
            const off = offsets[oi];
            for (let fi = 0; fi < fracs.length; fi++) {
              const frac = fracs[fi];
              const prio = prioBase + oi * 10 + fi;
              if (edge === 'fl') candidates.push({ wx: par.x0 + pw * frac, wy: par.y1 + off, axis: 'x', prio });
              else if (edge === 'fr') candidates.push({ wx: par.x1 + off, wy: par.y0 + ph * frac, axis: 'y', prio });
              else if (edge === 'bl') candidates.push({ wx: par.x0 - off, wy: par.y0 + ph * frac, axis: 'y', prio });
              else candidates.push({ wx: par.x0 + pw * frac, wy: par.y0 - off, axis: 'x', prio });
            }
          }
        };

        if (freeFrontLeft) addEdgeCandidates('fl', 0);
        if (freeFrontRight) addEdgeCandidates('fr', 25);
        if (!freeFrontLeft && freeBackRight) {
          addEdgeCandidates('br', 45);
          if (freeBackLeft) addEdgeCandidates('bl', 75);
        } else {
          if (freeBackLeft) addEdgeCandidates('bl', 50);
          if (freeBackRight) addEdgeCandidates('br', 75);
        }
        if (candidates.length === 0) {
          candidates.push({ wx: midX, wy: par.y1 + 0.85, axis: 'x', prio: 100 });
        }

        const evalCandidate = (cand: { wx: number; wy: number; axis: 'x' | 'y' }) => {
          const center = isoProject(cand.wx, cand.wy, 0, proj);
          const ux = 0.8660254 * (textW * 0.56);
          const uy = (cand.axis === 'x' ? 0.48 : -0.48) * (textW * 0.56);
          const padY = groundFontSize * 0.65;
          const box: Rect = {
            x0: center.x - Math.abs(ux) - 6,
            y0: center.y - Math.abs(uy) - padY,
            x1: center.x + Math.abs(ux) + 6,
            y1: center.y + Math.abs(uy) + padY,
          };

          const outOfBounds = box.x0 < 12 || box.x1 > w - 12 || box.y0 < 14 || box.y1 > h - 10;
          const hitsHud = hudBoxes.some((hb) => overlaps(box, hb));
          const hitsGround = placedGroundBoxes.some((gb) => overlaps(box, gb));

          let bldgHits = 0;
          const testPts: Array<[number, number]> = [
            [center.x - ux, center.y - uy],
            [center.x - ux * 0.5, center.y - uy * 0.5],
            [center.x, center.y],
            [center.x + ux * 0.5, center.y + uy * 0.5],
            [center.x + ux, center.y + uy],
            [center.x - ux, center.y - uy - padY],
            [center.x + ux, center.y + uy - padY],
            [center.x - ux, center.y - uy + padY],
            [center.x + ux, center.y + uy + padY],
          ];
          for (const [sx, sy] of testPts) {
            for (const hp of state.hitPolys) {
              if (pointInPoly(sx, sy, hp.poly)) {
                bldgHits++;
                break;
              }
            }
          }
          return { box, outOfBounds, hitsHud, hitsGround, bldgHits };
        };

        let bestCand: { wx: number; wy: number; axis: 'x' | 'y' } | null = null;
        let bestBox: Rect | null = null;
        let bestPenalty = Infinity;

        for (const cand of candidates) {
          const ev = evalCandidate(cand);
          const penalty =
            cand.prio +
            (ev.outOfBounds ? 10000 : 0) +
            (ev.hitsHud ? 5000 : 0) +
            (ev.hitsGround ? 3000 : 0) +
            ev.bldgHits * 900;
          if (penalty < bestPenalty) {
            bestPenalty = penalty;
            bestCand = cand;
            bestBox = ev.box;
            if (ev.bldgHits === 0 && !ev.hitsHud && !ev.hitsGround && !ev.outOfBounds && cand.prio < 35) break;
          }
        }

        if (bestCand && bestBox && bestPenalty < 4500) {
          placedGroundBoxes.push(bestBox);
          drawGroundLabel(par.code, bestCand.wx, bestCand.wy, bestCand.axis, proj, groundLabelColor, paperHalo);
        }
      }
      ctx!.restore();
    }

    // 6. VibeMap vertical skyline leader-line callouts (Liang-Barsky ZERO crossings)
    calloutCandidates.sort((a, b) => b.score - a.score);
    const maxAuto = w < 520 ? 3 : 5;
    const chosen: typeof calloutCandidates = [];
    for (const c of calloutCandidates) {
      if (c.x < 28 || c.x > w - 28 || c.y < 36 || c.y > h - 48) continue;
      if (c.priority) {
        chosen.push(c);
      } else if (chosen.filter((x) => !x.priority).length < maxAuto) {
        if (!chosen.some((o) => Math.abs(o.x - c.x) < 24 && Math.abs(o.y - c.y) < 24)) {
          chosen.push(c);
        }
      }
    }

    let skylineMinY = h * 0.55;
    for (const hp of state.hitPolys) {
      for (const pt of hp.poly) {
        if (pt.y < skylineMinY) skylineMinY = pt.y;
      }
    }
    for (const c of calloutCandidates) {
      if (c.y < skylineMinY) skylineMinY = c.y;
    }

    const minSkyY = isDesktopHud ? 54 : 24;
    const maxSkyLy = Math.max(minSkyY + 14, skylineMinY - 10);

    ctx!.save();
    const fontMono = '500 10.5px "JetBrains Mono", Consolas, "SFMono-Regular", monospace';
    ctx!.font = fontMono;
    const textInk = dark ? '#e4eaef' : '#1b2024';
    const lineInk = dark ? 'rgba(186, 204, 216, 0.62)' : 'rgba(56, 62, 66, 0.54)';
    const dotInk = dark ? '#eb846c' : '#c24e34';

    const centerScreenX = w * 0.5;
    chosen.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority ? -1 : 1;
      return Math.abs(b.x - centerScreenX) - Math.abs(a.x - centerScreenX);
    });

    interface PlacedCallout {
      c: (typeof chosen)[number];
      text: string;
      rx: number;
      ly: number;
      ruleW: number;
      box: Rect;
      segs: Array<[number, number, number, number]>;
    }

    const placedCallouts: PlacedCallout[] = [];
    const overlapsBox = (a: Rect, b: Rect) => !(a.x1 < b.x0 || a.x0 > b.x1 || a.y1 < b.y0 || a.y0 > b.y1);

    const buildLeaderSegs = (
      ax: number,
      ay: number,
      anchorX: number,
      ly: number,
      elbowAtTop: boolean
    ): Array<[number, number, number, number]> => {
      if (Math.abs(anchorX - ax) <= 2) return [[ax, ay, ax, ly]];
      const dxAbs = Math.abs(anchorX - ax);
      if (elbowAtTop) {
        const diagH = Math.min(Math.max(12, dxAbs * 0.55), Math.max(12, ay - ly - 8));
        const kneeY = Math.min(ay - 4, ly + diagH);
        return [
          [ax, ay, ax, kneeY],
          [ax, kneeY, anchorX, ly],
        ];
      }
      const diagH = Math.min(Math.max(12, dxAbs * 0.72), Math.max(10, ay - ly - 10));
      const kneeY = Math.max(ly + 6, ay - diagH);
      return [
        [ax, ay, anchorX, kneeY],
        [anchorX, kneeY, anchorX, ly],
      ];
    };

    const dxOffsets = w <= 520 ? [0, -36, 36, -72, 72, -108, 108] : [0, -44, 44, -88, 88, -132, 132, -176, 176];
    const rowStep = 17;
    const candidateYs: number[] = [];
    for (let y = maxSkyLy; y >= minSkyY; y -= rowStep) candidateYs.push(Math.round(y));
    if (candidateYs.length === 0 || candidateYs[candidateYs.length - 1] > minSkyY + 6) {
      candidateYs.push(minSkyY);
    }

    for (const c of chosen) {
      const text = c.isSelected
        ? `${c.label} · ${c.files}F`
        : c.label + (state.excludeTests && c.testPct >= 40 ? ` −${c.testPct}%` : '');
      const tw = ctx!.measureText(text).width;
      const ruleW = tw + (c.isSelected ? 14 : 10);

      let bestChoice: PlacedCallout | null = null;
      let bestCost = Infinity;

      for (const dx of dxOffsets) {
        const rx = Math.max(12, Math.min(w - ruleW - 12, c.x + dx - ruleW * 0.5));
        const anchorX = dx === 0 ? Math.max(rx + 6, Math.min(rx + ruleW - 6, c.x)) : rx + ruleW * 0.5;

        for (const ly of candidateYs) {
          if (ly > c.y - 16) continue;
          const padBox: Rect = { x0: rx - 6, y0: ly - 17, x1: rx + ruleW + 6, y1: ly + 4 };
          const tightTextBox: Rect = { x0: rx - 2, y0: ly - 16, x1: rx + ruleW + 2, y1: ly + 2 };

          if (hudBoxes.some((hb) => overlapsBox(padBox, hb))) continue;
          if (placedCallouts.some((pl) => overlapsBox(padBox, pl.box))) continue;

          let piercedByExisting = false;
          for (const pl of placedCallouts) {
            for (const [sx1, sy1, sx2, sy2] of pl.segs) {
              if (segIntersectsRect(sx1, sy1, sx2, sy2, tightTextBox)) {
                piercedByExisting = true;
                break;
              }
            }
            if (piercedByExisting) break;
          }
          if (piercedByExisting) continue;

          for (const elbowAtTop of [false, true]) {
            if (Math.abs(anchorX - c.x) <= 2 && elbowAtTop) continue;
            const segs = buildLeaderSegs(c.x, c.y, anchorX, ly, elbowAtTop);

            let piercesExistingText = false;
            for (const pl of placedCallouts) {
              const pTight: Rect = { x0: pl.rx - 2, y0: pl.ly - 16, x1: pl.rx + pl.ruleW + 2, y1: pl.ly + 2 };
              for (const [sx1, sy1, sx2, sy2] of segs) {
                if (segIntersectsRect(sx1, sy1, sx2, sy2, pTight)) {
                  piercesExistingText = true;
                  break;
                }
              }
              if (piercesExistingText) break;
            }
            if (piercesExistingText) continue;

            const cost = Math.abs(dx) * 1.8 + (maxSkyLy - ly) * 0.9 + (elbowAtTop ? 8 : 0);
            if (cost < bestCost) {
              bestCost = cost;
              bestChoice = { c, text, rx, ly, ruleW, box: padBox, segs };
            }
          }
        }
      }

      if (bestChoice) placedCallouts.push(bestChoice);
    }

    // Pass 2a: Leader polylines behind text
    for (const item of placedCallouts) {
      const accent = item.c.isSelected ? dotInk : lineInk;
      ctx!.strokeStyle = accent;
      ctx!.lineWidth = item.c.isSelected ? 0.95 : 0.72;
      ctx!.beginPath();
      for (const [sx1, sy1, sx2, sy2] of item.segs) {
        ctx!.moveTo(sx1, sy1);
        ctx!.lineTo(sx2, sy2);
      }
      ctx!.stroke();

      if (!item.c.isSelected) {
        ctx!.fillStyle = item.c.inCycle ? dotInk : lineInk;
        ctx!.beginPath();
        ctx!.arc(item.c.x, item.c.y, 1.8, 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    // Pass 2b: Underline rules & boxed red badge for selected tower
    for (const item of placedCallouts) {
      if (item.c.isSelected) {
        const bx = item.rx;
        const by = item.ly - 16;
        const bw = item.ruleW;
        const bh = 16;
        ctx!.fillStyle = dark ? 'rgba(26, 20, 22, 0.92)' : 'rgba(249, 245, 239, 0.94)';
        ctx!.strokeStyle = dotInk;
        ctx!.lineWidth = 0.95;
        ctx!.fillRect(bx, by, bw, bh);
        ctx!.strokeRect(bx, by, bw, bh);
        // Solid red accent bar on left edge of badge
        ctx!.fillStyle = dotInk;
        ctx!.fillRect(bx, by, 2.5, bh);

        ctx!.textAlign = 'center';
        ctx!.textBaseline = 'middle';
        ctx!.fillStyle = dark ? '#f8d2c6' : '#8a2b1a';
        ctx!.fillText(item.text, bx + bw * 0.5 + 1, by + bh * 0.5 + 0.5);
      } else {
        ctx!.strokeStyle = lineInk;
        ctx!.lineWidth = 0.72;
        ctx!.beginPath();
        ctx!.moveTo(item.rx, item.ly);
        ctx!.lineTo(item.rx + item.ruleW, item.ly);
        ctx!.stroke();

        ctx!.textAlign = 'center';
        ctx!.textBaseline = 'bottom';
        ctx!.lineWidth = 3.2;
        ctx!.strokeStyle = paperHalo;
        ctx!.lineJoin = 'round';
        ctx!.strokeText(item.text, item.rx + item.ruleW * 0.5, item.ly - 2.5);

        ctx!.fillStyle = textInk;
        ctx!.fillText(item.text, item.rx + item.ruleW * 0.5, item.ly - 2.5);
      }
    }

    // 6b. Horizontal file leader callout for selected tower (anchored cleanly to right OR left facade edge!)
    const selCand = calloutCandidates.find((c) => c.isSelected);
    if (selCand && w >= 460) {
      const fText = `${selCand.topFileBase} · ${selCand.topFileLines.toLocaleString()}L`;
      ctx!.font = '500 9.5px "JetBrains Mono", Consolas, monospace';
      const tw = ctx!.measureText(fText).width;
      const pillW = tw + 12;
      const pillH = 16;
      const rx0 = selCand.facadeRightPt.x;
      const lx0 = selCand.facadeLeftPt.x;
      const ay = Math.max(68, Math.min(h - 110, selCand.facadeRightPt.y));

      const goRight = rx0 + 34 + pillW < w - 16 && !(ay > h - 305 && rx0 + 34 + pillW > w - 332);
      const goLeft = !goRight && lx0 - 34 - pillW > 24;
      if (goRight || goLeft) {
        const dir = goRight ? 1 : -1;
        const ax = goRight ? rx0 : lx0;
        const armEnd = ax + dir * 28;
        const px = goRight ? armEnd : armEnd - pillW;
        const py = ay - pillH * 0.5;

        ctx!.save();
        // Fine dashed horizontal leader + diamond pin
        ctx!.strokeStyle = dark ? 'rgba(182, 202, 214, 0.58)' : 'rgba(68, 76, 80, 0.52)';
        ctx!.lineWidth = 0.65;
        ctx!.setLineDash([2.2, 2.2]);
        ctx!.beginPath();
        ctx!.moveTo(ax, ay);
        ctx!.lineTo(armEnd, ay);
        ctx!.stroke();
        ctx!.setLineDash([]);

        // Micro diamond bullet at mid-arm
        const dmX = ax + dir * 13;
        ctx!.fillStyle = dark ? 'rgba(188, 206, 216, 0.72)' : 'rgba(72, 80, 84, 0.68)';
        ctx!.beginPath();
        ctx!.moveTo(dmX, ay - 2.2);
        ctx!.lineTo(dmX + 2.2, ay);
        ctx!.lineTo(dmX, ay + 2.2);
        ctx!.lineTo(dmX - 2.2, ay);
        ctx!.closePath();
        ctx!.fill();

        // Crisp paper file tag
        ctx!.fillStyle = dark ? 'rgba(18, 24, 32, 0.90)' : 'rgba(249, 247, 242, 0.92)';
        ctx!.strokeStyle = dark ? 'rgba(164, 188, 206, 0.30)' : 'rgba(62, 68, 72, 0.24)';
        ctx!.lineWidth = 0.7;
        ctx!.fillRect(px, py, pillW, pillH);
        ctx!.strokeRect(px, py, pillW, pillH);

        ctx!.fillStyle = dark ? '#dce6ef' : '#262d32';
        ctx!.textAlign = 'center';
        ctx!.textBaseline = 'middle';
        ctx!.fillText(fText, px + pillW * 0.5, py + pillH * 0.5 + 0.5);
        ctx!.restore();
      }
    }
    ctx!.restore();

    // 7. In-canvas F1–F6 elevation ruler, Real-Time Minimap & 1:250 graphic scale bar
    drawDraftingGuides(w, h, repo, L, proj, dark);

    // 8. Interactive 2.5× vector-crisp architectural Loupe (when Z Loupe is toggled ON)
    if (state.loupe) {
      drawLoupe(repo, L, proj, w, h, dark);
    }
  }

  function animateTo(target: number): void {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !isVisible()) {
      state.testFactor = target;
      draw();
      return;
    }
    const startVal = state.testFactor;
    const t0 = performance.now();
    const dur = 420;
    if (state.raf) cancelAnimationFrame(state.raf);
    const step = (now: number) => {
      if (!isVisible()) {
        state.testFactor = target;
        state.raf = 0;
        return;
      }
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      state.testFactor = startVal + (target - startVal) * ease;
      draw();
      if (p < 1) state.raf = requestAnimationFrame(step);
      else state.raf = 0;
    };
    state.raf = requestAnimationFrame(step);
  }

  function updateZoomReadout(): void {
    if (zoomPctEl) {
      zoomPctEl.textContent = `${Math.round(state.zoom * 100)}%`;
    }
  }

  function updateChrome(): void {
    const repo = getRepo();
    const dark = isDark();
    const totalSloc = repo.totals.prodSloc + repo.totals.testSloc;
    const totalFiles = repo.totals.prodFiles + repo.totals.testFiles;
    const dropPct = totalSloc > 0 ? Math.round((repo.totals.testSloc / totalSloc) * 1000) / 10 : 0;
    const partialTag = repo.partialScan ? (state.en ? ' · PARTIAL' : ' · 部分扫描') : '';

    if (titleRepoEl) {
      titleRepoEl.textContent = `${repo.shortName.toUpperCase()} / CODE CITY`;
    }
    if (titleMetaEl) {
      titleMetaEl.textContent = state.en
        ? `${repo.districts.length} DISTRICTS · ${repo.totals.buildings} BUILDINGS · ${totalFiles.toLocaleString()} FILES`
        : `${repo.districts.length} 街区 · ${repo.totals.buildings} 栋建筑 · ${totalFiles.toLocaleString()} 文件`;
    }
    if (titleSubEl) {
      titleSubEl.textContent = `${repo.shortSha} / ${repo.language.toUpperCase()}${partialTag}`;
    }

    if (langBarEl) {
      langBarEl.innerHTML = repo.langCounts
        .map(([lIdx, cnt]) => {
          const key = rawData.langs[lIdx] || 'other';
          const info = LANG_DISPLAY[key] || LANG_DISPLAY.other;
          const col = dark ? info.colorDark : info.colorLight;
          return `<span class="icc-lang-chip"><i style="background:${col}"></i>${info.name} ${cnt}</span>`;
        })
        .join('');
    }

    if (readoutEl) {
      if (state.excludeTests) {
        readoutEl.innerHTML = state.en
          ? `<strong>${fmtK(repo.totals.prodSloc)}</strong> SLOC <span class="icc-delta">−${dropPct}%</span>`
          : `<strong>${fmtK(repo.totals.prodSloc)}</strong> SLOC <span class="icc-delta">−${dropPct}%</span>`;
      } else {
        readoutEl.innerHTML = `<strong>${fmtK(totalSloc)}</strong> SLOC`;
      }
    }

    // Bottom-left AAI circular gauge card
    if (aaiCardEl) {
      const r = 17;
      const circ = 2 * Math.PI * r;
      const dashOffset = circ * (1 - Math.max(0, Math.min(100, repo.aai)) / 100);
      const ringColor = repo.aai >= 80 ? '#4d8b86' : repo.aai >= 70 ? '#68859e' : '#c86446';
      const cycText =
        repo.vibemapCycles === null
          ? state.en
            ? 'Partial'
            : '部分扫描'
          : state.en
            ? `${repo.vibemapCycles} cycles`
            : `${repo.vibemapCycles} 环`;

      aaiCardEl.innerHTML =
        `<div class="icc-aai-ring">` +
        `<svg viewBox="0 0 42 42" width="42" height="42" aria-hidden="true">` +
        `<circle cx="21" cy="21" r="${r}" fill="none" stroke="currentColor" stroke-opacity="0.14" stroke-width="3.2" />` +
        `<circle cx="21" cy="21" r="${r}" fill="none" stroke="${ringColor}" stroke-width="3.2" stroke-linecap="round" ` +
        `stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" transform="rotate(-90 21 21)" />` +
        `</svg>` +
        `<div class="icc-aai-num"><strong>${repo.aai}</strong><span>AAI</span></div>` +
        `</div>` +
        `<div class="icc-aai-meta">` +
        `<div class="icc-aai-top"><span class="icc-grade-pill" data-grade="${escHtml(repo.grade)}">${escHtml(repo.grade)}</span><span class="icc-aai-cyc">${escHtml(cycText)}</span></div>` +
        `<div class="icc-aai-bar"><span>${state.en ? 'Ind' : '独立'}</span><b>${repo.independence}</b><i style="--p:${repo.independence}%"></i></div>` +
        `<div class="icc-aai-bar"><span>${state.en ? 'Inf' : '信息'}</span><b>${repo.infoQuality}</b><i style="--p:${repo.infoQuality}%"></i></div>` +
        `</div>`;
    }

    // Dynamic contextual legend (cleanly hidden in default pure-glass view; shown when Exclude Tests or Highlight Cycles is active!)
    if (legendEl) {
      const legParts: string[] = [];
      if (state.excludeTests) {
        legParts.push(
          `<span class="icc-leg-item" data-icc-leg="ghost"><i class="icc-sw icc-sw-ghost"></i>${state.en ? 'Excluded tests' : '已剔除测试虚线'}</span>`
        );
      }
      if (state.highlightCycles) {
        const kinds = new Set<string>();
        for (const b of repo.buildings) if (b.inCycle && b.cycleKind !== 'none') kinds.add(b.cycleKind);
        for (const e of repo.cycleEdges) kinds.add(e.kind);

        const hasRtOrMixed = kinds.has('runtime') || kinds.has('mixed') || kinds.has('internal');
        const hasLazy = kinds.has('lazy');
        if (hasRtOrMixed) {
          legParts.push(
            `<span class="icc-leg-item" data-icc-leg="rt"><i class="icc-sw icc-sw-rt"></i>${state.en ? 'Runtime / internal SCC' : '运行期 / 内部环'}</span>`
          );
        }
        if (hasLazy) {
          legParts.push(
            `<span class="icc-leg-item" data-icc-leg="lazy"><i class="icc-sw icc-sw-lazy"></i>${state.en ? 'Python lazy SCC' : 'Python 懒加载环'}</span>`
          );
        }
        if (!hasRtOrMixed && !hasLazy) {
          legParts.push(
            `<span class="icc-leg-item" data-icc-leg="dag"><i class="icc-sw icc-sw-dag"></i>${state.en ? '0 crate cycles (DAG)' : '跨 Crate 0 环（DAG）'}</span>`
          );
        }
      }
      legendEl.hidden = legParts.length === 0;
      legendEl.innerHTML = legParts.join('');
    }

    const tabsEl = root.querySelector<HTMLElement>('[data-icc-tabs]');
    root.querySelectorAll<HTMLButtonElement>('[data-icc-tab]').forEach((btn) => {
      const on = btn.dataset.iccTab === state.repoId;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
      if (on && tabsEl && tabsEl.scrollWidth > tabsEl.clientWidth) {
        const targetLeft = btn.offsetLeft - (tabsEl.clientWidth - btn.offsetWidth) / 2;
        tabsEl.scrollLeft = Math.max(0, targetLeft);
      }
    });

    updateZoomReadout();
    renderDetail();
  }

  function renderDetail(): void {
    if (!detailEl) return;
    const repo = getRepo();
    const b = repo.buildings.find((x) => x.id === state.selectedId);
    if (!b) {
      detailEl.hidden = true;
      detailEl.innerHTML = '';
      return;
    }
    detailEl.hidden = false;
    const dist = repo.districts[b.distIdx];
    const total = b.prodSloc + b.testSloc;
    const prodPct = total > 0 ? (b.prodSloc / total) * 100 : 0;
    const testPct = total > 0 ? Math.round((b.testSloc / total) * 1000) / 10 : 0;

    let srcHtml = '';
    if (repo.githubRepo) {
      const encodedPath = encodeGithubPath(b.topFile.path);
      const url = `https://github.com/${repo.githubRepo}/blob/${repo.fullSha}/${encodedPath}`;
      srcHtml = `<a class="icc-src-link" data-icc-src-link href="${escHtml(url)}" target="_blank" rel="noopener noreferrer">GitHub ↗ ${escHtml(b.topFile.path)}</a>`;
    } else {
      srcHtml = `<span class="icc-src-static" data-icc-src-static>${escHtml(`${repo.repoSlug}@${repo.shortSha}:${b.topFile.path}`)}</span>`;
    }

    const distLabel = dist ? (state.en ? dist.labelEn : dist.labelZh) : b.district;
    const sccText = state.en ? b.sccLabelEn : b.sccLabelZh;
    const noteText = state.en ? b.noteEn : b.noteZh;
    const fileBase = b.topFile.path.split('/').pop() || b.topFile.path;
    const langTag = LANG_DISPLAY[b.lang]?.name || b.lang.toUpperCase();

    detailEl.innerHTML =
      `<div class="icc-det-head">` +
      `<div class="icc-det-head-text">` +
      `<div class="icc-det-title">${escHtml(b.path)}</div>` +
      `<div class="icc-det-dist">${escHtml(distLabel)} · <span class="icc-det-lang">${escHtml(langTag)}</span></div>` +
      `</div>` +
      `<button type="button" class="icc-det-close" data-icc-close aria-label="${state.en ? 'Close' : '关闭'}">×</button>` +
      `</div>` +
      `<div class="icc-bar-wrap">` +
      `<div class="icc-bar-track"><span class="icc-bar-prod" style="width:${prodPct.toFixed(1)}%"></span><span class="icc-bar-test" style="width:${(100 - prodPct).toFixed(1)}%"></span></div>` +
      `<div class="icc-bar-nums"><span>${
        state.en
          ? `Prod ${b.prodSloc.toLocaleString()} (${b.prodFiles}f)`
          : `生产 ${b.prodSloc.toLocaleString()}（${b.prodFiles} 文件）`
      }</span><span>${
        state.en
          ? `Test ${b.testSloc.toLocaleString()} (${testPct}%)`
          : `测试 ${b.testSloc.toLocaleString()}（${testPct}%）`
      }</span></div>` +
      `</div>` +
      `<div class="icc-det-row"><span class="icc-det-k">${state.en ? 'SCC / Cycle' : 'SCC 状态'}</span><span class="icc-det-v${b.inCycle ? ' is-cycle' : ''}">${escHtml(sccText)}</span></div>` +
      `<div class="icc-det-row"><span class="icc-det-k">${state.en ? 'Largest file' : '最大单文件'}</span><span class="icc-det-v">${escHtml(fileBase)} · ${b.topFile.lines.toLocaleString()}${state.en ? 'L' : ' 行'}</span></div>` +
      `<p class="icc-det-note">${escHtml(noteText)}</p>` +
      `<div class="icc-src-wrap">${srcHtml}</div>`;
  }

  function setToggle(kind: 'excludeTests' | 'highlightCycles' | 'loupe', val: boolean): void {
    state[kind] = val;
    const btn = root.querySelector<HTMLButtonElement>(`[data-icc-toggle="${kind}"]`);
    btn?.setAttribute('aria-pressed', String(val));
    if (kind === 'loupe') {
      canvas!.classList.toggle('is-loupe', val);
      draw();
      return;
    }
    if (kind === 'excludeTests') animateTo(val ? 0 : 1);
    updateChrome();
    if (kind !== 'excludeTests') draw();
  }

  function setFullscreen(val: boolean): void {
    state.fullscreen = val;
    root.classList.toggle('is-fullscreen', val);
    document.documentElement.classList.toggle('icc-lock-scroll', val);
    fsBtnEl?.setAttribute('aria-pressed', String(val));
    requestAnimationFrame(() => resize());
  }

  function resetView(): void {
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    clampPan();
    updateZoomReadout();
    draw();
  }

  function selectRepo(id: string): void {
    if (!decodedRepos.has(id)) return;
    state.repoId = id;
    state.selectedId = null;
    state.hoverId = null;
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    clampPan();
    state.layout = computeLayout(getRepo());
    updateChrome();
    draw();
  }

  function hitAt(clientX: number, clientY: number): string | null {
    const rect = canvas!.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    for (let i = state.hitPolys.length - 1; i >= 0; i--) {
      if (pointInPoly(x, y, state.hitPolys[i].poly)) return state.hitPolys[i].id;
    }
    return null;
  }

  const onRootClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    const tab = target.closest<HTMLButtonElement>('[data-icc-tab]');
    if (tab && tab.dataset.iccTab) {
      selectRepo(tab.dataset.iccTab);
      return;
    }
    const tog = target.closest<HTMLButtonElement>('[data-icc-toggle]');
    if (tog && tog.dataset.iccToggle) {
      const k = tog.dataset.iccToggle as 'excludeTests' | 'highlightCycles' | 'loupe';
      setToggle(k, !state[k]);
      return;
    }
    const zbtn = target.closest<HTMLButtonElement>('[data-icc-zoom]');
    if (zbtn) {
      const act = zbtn.dataset.iccZoom;
      if (act === 'in') state.zoom = Math.min(3.5, state.zoom * 1.24);
      else if (act === 'out') state.zoom = Math.max(0.6, state.zoom / 1.24);
      else {
        resetView();
        return;
      }
      clampPan();
      updateZoomReadout();
      draw();
      return;
    }
    if (target.closest('[data-icc-fullscreen]')) {
      setFullscreen(!state.fullscreen);
      return;
    }
    if (target.closest('[data-icc-close]')) {
      state.selectedId = null;
      renderDetail();
      draw();
    }
  };

  let drag: { sx: number; sy: number; px: number; py: number; moved: boolean; panEnabled: boolean } | null = null;

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const panEnabled = e.pointerType !== 'touch' || state.zoom > 1.001;
    drag = { sx: e.clientX, sy: e.clientY, px: state.panX, py: state.panY, moved: false, panEnabled };
    if (panEnabled) {
      canvas!.classList.add('is-dragging');
      try {
        canvas!.setPointerCapture(e.pointerId);
      } catch (_) {}
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas!.getBoundingClientRect();
    state.pointerX = e.clientX - rect.left;
    state.pointerY = e.clientY - rect.top;
    state.hasPointer = true;

    if (drag) {
      const dx = e.clientX - drag.sx;
      const dy = e.clientY - drag.sy;
      if (Math.hypot(dx, dy) > 5) drag.moved = true;
      if (drag.panEnabled) {
        state.panX = drag.px + dx;
        state.panY = drag.py + dy;
        clampPan();
        draw();
      }
      return;
    }
    if (e.pointerType !== 'mouse') return;
    const hit = hitAt(e.clientX, e.clientY);
    const hoverChanged = hit !== state.hoverId;
    if (hoverChanged) {
      state.hoverId = hit;
      canvas!.classList.toggle('is-hover', Boolean(hit));
    }
    if (hoverChanged || state.loupe) {
      draw();
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!drag) return;
    const wasMoved = drag.moved;
    drag = null;
    canvas!.classList.remove('is-dragging');
    if (!wasMoved) {
      const hit = hitAt(e.clientX, e.clientY);
      state.selectedId = hit;
      renderDetail();
      draw();
    }
  };

  const onPointerCancel = () => {
    drag = null;
    canvas!.classList.remove('is-dragging');
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const rect = canvas!.getBoundingClientRect();
    const mx = e.clientX - rect.left - state.width * 0.5;
    const my = e.clientY - rect.top - state.height * (state.width < 540 ? 0.61 : 0.65);
    const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
    const nextZoom = Math.max(0.6, Math.min(3.5, state.zoom * factor));
    const ratio = nextZoom / state.zoom;
    state.panX = mx - (mx - state.panX) * ratio;
    state.panY = my - (my - state.panY) * ratio;
    state.zoom = nextZoom;
    clampPan();
    updateZoomReadout();
    draw();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    const repo = getRepo();
    if (e.key === 'Escape') {
      if (state.loupe) {
        e.stopPropagation();
        setToggle('loupe', false);
      } else if (state.selectedId) {
        e.stopPropagation();
        state.selectedId = null;
        renderDetail();
        draw();
      } else if (state.fullscreen) {
        setFullscreen(false);
      }
    } else if (key === 'r' || e.key === '0') {
      e.preventDefault();
      resetView();
    } else if (key === 't') {
      e.preventDefault();
      setToggle('excludeTests', !state.excludeTests);
    } else if (key === 'c') {
      e.preventDefault();
      setToggle('highlightCycles', !state.highlightCycles);
    } else if (key === 'z') {
      e.preventDefault();
      setToggle('loupe', !state.loupe);
    } else if (key === 'f') {
      e.preventDefault();
      setFullscreen(!state.fullscreen);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const list = repo.buildings;
      const idx = list.findIndex((x) => x.id === state.selectedId);
      const next =
        e.key === 'ArrowRight' ? (idx < 0 ? 0 : (idx + 1) % list.length) : idx <= 0 ? list.length - 1 : idx - 1;
      state.selectedId = list[next].id;
      renderDetail();
      draw();
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      state.zoom = Math.min(3.5, state.zoom * 1.24);
      clampPan();
      updateZoomReadout();
      draw();
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      state.zoom = Math.max(0.6, state.zoom / 1.24);
      clampPan();
      updateZoomReadout();
      draw();
    }
  };

  const onGlobalKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && state.fullscreen) {
      setFullscreen(false);
    }
  };

  const resize = () => {
    if (!isVisible()) return;
    const w = Math.round(stageEl!.clientWidth);
    const h = Math.round(canvas!.clientHeight || (w < 540 ? 390 : 580));
    if (w > 0 && h > 0) {
      state.width = w;
      state.height = h;
      clampPan();
      draw();
    }
  };

  root.addEventListener('click', onRootClick);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerCancel);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('keydown', onKeyDown);
  window.addEventListener('keydown', onGlobalKeyDown);
  window.addEventListener('resize', resize);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(stageEl);

  const destroy = () => {
    if (state.raf) cancelAnimationFrame(state.raf);
    if (state.fullscreen) document.documentElement.classList.remove('icc-lock-scroll');
    ro?.disconnect();
    root.removeEventListener('click', onRootClick);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerCancel);
    canvas.removeEventListener('wheel', onWheel);
    canvas.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keydown', onGlobalKeyDown);
    window.removeEventListener('resize', resize);
  };

  const api: CodeCityInstanceApi = {
    lang: state.en ? 'en' : 'zh',
    isVisible,
    resize,
    redraw: draw,
    destroy,
    getState: () => {
      const bounds = panBounds();
      return {
        repoId: state.repoId,
        excludeTests: state.excludeTests,
        highlightCycles: state.highlightCycles,
        loupe: state.loupe,
        fullscreen: state.fullscreen,
        testFactor: state.testFactor,
        zoom: Math.round(state.zoom * 1000) / 1000,
        panX: Math.round(state.panX * 10) / 10,
        panY: Math.round(state.panY * 10) / 10,
        maxPanX: Math.round(bounds.maxPanX * 10) / 10,
        maxPanY: Math.round(bounds.maxPanY * 10) / 10,
        selectedId: state.selectedId,
        renderedHeights: state.renderedHeights,
        hitPoints: state.hitPolys.map((h) => ({
          id: h.id,
          path: h.path,
          x: Math.round(h.center.x),
          y: Math.round(h.center.y),
        })),
      };
    },
    selectBuilding: (id: string | null) => {
      state.selectedId = id;
      renderDetail();
      draw();
    },
  };

  (root as any).__iccApi = api;
  state.layout = computeLayout(getRepo());
  updateChrome();
  resize();
  return api;
}

export function initAllCodeCities(data: CodeCityDataset): () => void {
  const win = window as any;
  if (win.__iccCleanup) {
    try {
      win.__iccCleanup();
    } catch (_) {}
  }

  const instances: CodeCityInstanceApi[] = [];
  document.querySelectorAll<HTMLElement>('[data-icc-root]').forEach((el) => {
    const inst = mountCodeCity(el, data);
    if (inst) instances.push(inst);
  });
  win.__iccInstances = instances;

  const mo = new MutationObserver(() => {
    for (const inst of instances) {
      inst.resize();
    }
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-ui'] });

  const onUiChange = () => {
    requestAnimationFrame(() => {
      for (const inst of instances) inst.resize();
    });
  };
  document.addEventListener('ui-change', onUiChange);

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      for (const inst of instances) inst.redraw();
    });
  }

  const cleanup = () => {
    mo.disconnect();
    document.removeEventListener('ui-change', onUiChange);
    for (const inst of instances) inst.destroy();
  };
  win.__iccCleanup = cleanup;
  return cleanup;
}
