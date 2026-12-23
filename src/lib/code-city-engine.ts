/**
 * Pure Canvas 2D architectural pen-and-watercolor translucent glass Code City engine (v2).
 * Zero external dependencies; high-DPI drafting paper, organic squarified urban blocks,
 * translucent glass curtain walls with inner structural cores, stepped setbacks,
 * dual-layer production/test stratification, isometric ground labels, and leader callouts.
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

interface Parcel {
  id: string;
  code: string;
  labelZh: string;
  labelEn: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  subStreetsX: number[];
  subStreetsY: number[];
}

interface ParkProp {
  wx: number;
  wy: number;
  kind: 'tree' | 'dome' | 'pond';
  r: number;
}

interface LayoutNode extends DecodedBuilding {
  wx: number;
  wy: number;
  hw: number;
  hd: number;
  depth: number;
  maxSloc: number;
  seed: number;
}

interface Layout {
  parcels: Parcel[];
  nodes: LayoutNode[];
  props: ParkProp[];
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

const LANG_DISPLAY: Record<string, { name: string; colorLight: string; colorDark: string }> = {
  ts: { name: 'TYPESCRIPT', colorLight: '#5c9695', colorDark: '#64adad' },
  vue: { name: 'VUE', colorLight: '#55967a', colorDark: '#63b391' },
  rs: { name: 'RUST', colorLight: '#6382a0', colorDark: '#739bc2' },
  py: { name: 'PYTHON', colorLight: '#698f82', colorDark: '#73ab97' },
  js: { name: 'JAVASCRIPT', colorLight: '#ab916c', colorDark: '#c4a87d' },
  doc: { name: 'DOCS/CFG', colorLight: '#b39582', colorDark: '#bd9d88' },
  other: { name: 'OTHER', colorLight: '#7d8a96', colorDark: '#8b9cad' },
};

const GLASS_PALETTES_LIGHT: Record<
  string,
  { left: string; right: string; top: string; core: string; stroke: string; mullion: string }
> = {
  ts: {
    left: 'rgba(116, 170, 168, 0.27)',
    right: 'rgba(76, 134, 134, 0.40)',
    top: 'rgba(166, 206, 204, 0.24)',
    core: 'rgba(64, 132, 132, 0.24)',
    stroke: 'rgba(34, 56, 60, 0.62)',
    mullion: 'rgba(38, 66, 70, 0.20)',
  },
  vue: {
    left: 'rgba(104, 166, 138, 0.27)',
    right: 'rgba(66, 128, 102, 0.40)',
    top: 'rgba(156, 206, 182, 0.24)',
    core: 'rgba(54, 126, 96, 0.24)',
    stroke: 'rgba(32, 58, 48, 0.62)',
    mullion: 'rgba(36, 70, 56, 0.20)',
  },
  rs: {
    left: 'rgba(112, 144, 174, 0.26)',
    right: 'rgba(78, 110, 142, 0.40)',
    top: 'rgba(162, 186, 208, 0.24)',
    core: 'rgba(68, 102, 136, 0.25)',
    stroke: 'rgba(34, 48, 64, 0.64)',
    mullion: 'rgba(40, 58, 78, 0.20)',
  },
  py: {
    left: 'rgba(118, 158, 144, 0.27)',
    right: 'rgba(82, 124, 110, 0.40)',
    top: 'rgba(168, 198, 188, 0.24)',
    core: 'rgba(72, 116, 102, 0.24)',
    stroke: 'rgba(36, 56, 50, 0.62)',
    mullion: 'rgba(42, 66, 58, 0.20)',
  },
  js: {
    left: 'rgba(182, 158, 122, 0.28)',
    right: 'rgba(148, 122, 88, 0.40)',
    top: 'rgba(214, 196, 166, 0.25)',
    core: 'rgba(142, 112, 76, 0.22)',
    stroke: 'rgba(64, 52, 38, 0.60)',
    mullion: 'rgba(76, 62, 44, 0.18)',
  },
  doc: {
    left: 'rgba(188, 164, 146, 0.26)',
    right: 'rgba(154, 128, 110, 0.36)',
    top: 'rgba(218, 200, 186, 0.24)',
    core: 'rgba(148, 120, 102, 0.20)',
    stroke: 'rgba(72, 58, 48, 0.56)',
    mullion: 'rgba(82, 66, 56, 0.16)',
  },
  other: {
    left: 'rgba(136, 150, 164, 0.26)',
    right: 'rgba(102, 116, 132, 0.38)',
    top: 'rgba(178, 190, 200, 0.24)',
    core: 'rgba(92, 108, 124, 0.22)',
    stroke: 'rgba(42, 50, 60, 0.60)',
    mullion: 'rgba(50, 60, 72, 0.18)',
  },
};

const GLASS_PALETTES_DARK: Record<
  string,
  { left: string; right: string; top: string; core: string; stroke: string; mullion: string }
> = {
  ts: {
    left: 'rgba(96, 172, 172, 0.22)',
    right: 'rgba(62, 132, 134, 0.34)',
    top: 'rgba(142, 206, 206, 0.18)',
    core: 'rgba(92, 184, 184, 0.26)',
    stroke: 'rgba(154, 210, 212, 0.56)',
    mullion: 'rgba(156, 212, 214, 0.18)',
  },
  vue: {
    left: 'rgba(90, 174, 140, 0.22)',
    right: 'rgba(58, 132, 102, 0.34)',
    top: 'rgba(136, 208, 178, 0.18)',
    core: 'rgba(86, 182, 144, 0.26)',
    stroke: 'rgba(148, 212, 184, 0.56)',
    mullion: 'rgba(150, 214, 188, 0.18)',
  },
  rs: {
    left: 'rgba(104, 150, 192, 0.22)',
    right: 'rgba(68, 112, 154, 0.35)',
    top: 'rgba(148, 188, 222, 0.18)',
    core: 'rgba(104, 158, 208, 0.26)',
    stroke: 'rgba(158, 194, 226, 0.58)',
    mullion: 'rgba(160, 196, 228, 0.18)',
  },
  py: {
    left: 'rgba(102, 166, 146, 0.22)',
    right: 'rgba(68, 126, 108, 0.34)',
    top: 'rgba(148, 202, 184, 0.18)',
    core: 'rgba(96, 172, 148, 0.26)',
    stroke: 'rgba(152, 204, 188, 0.56)',
    mullion: 'rgba(154, 206, 190, 0.18)',
  },
  js: {
    left: 'rgba(186, 156, 114, 0.22)',
    right: 'rgba(144, 116, 78, 0.34)',
    top: 'rgba(218, 194, 156, 0.18)',
    core: 'rgba(196, 160, 112, 0.24)',
    stroke: 'rgba(214, 190, 154, 0.52)',
    mullion: 'rgba(214, 190, 154, 0.16)',
  },
  doc: {
    left: 'rgba(186, 156, 138, 0.20)',
    right: 'rgba(144, 118, 102, 0.30)',
    top: 'rgba(214, 190, 174, 0.16)',
    core: 'rgba(186, 152, 132, 0.22)',
    stroke: 'rgba(208, 184, 168, 0.48)',
    mullion: 'rgba(208, 184, 168, 0.14)',
  },
  other: {
    left: 'rgba(130, 148, 168, 0.22)',
    right: 'rgba(92, 110, 130, 0.34)',
    top: 'rgba(170, 186, 204, 0.18)',
    core: 'rgba(130, 152, 176, 0.24)',
    stroke: 'rgba(172, 188, 206, 0.52)',
    mullion: 'rgba(172, 188, 206, 0.16)',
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
 * Generates an offscreen tileable cold-pressed watercolor paper pattern once per theme.
 */
const paperPatternCache: Partial<Record<'light' | 'dark', HTMLCanvasElement>> = {};

function getPaperTile(dark: boolean): HTMLCanvasElement {
  const key = dark ? 'dark' : 'light';
  if (paperPatternCache[key]) return paperPatternCache[key]!;

  const tile = document.createElement('canvas');
  tile.width = 256;
  tile.height = 256;
  const g = tile.getContext('2d')!;

  g.fillStyle = dark ? '#10141a' : '#f4f1ea';
  g.fillRect(0, 0, 256, 256);

  // Deterministic PRNG for ultra-fine Arches cold-pressed watercolor paper tooth (NO dark blotchy clouds!)
  let s = dark ? 13379 : 42069;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Micro pixel-level paper tooth (±3-5 luminosity subtle organic grain, just like VibeMap A1 drafting paper)
  const img = g.getImageData(0, 0, 256, 256);
  const d = img.data;
  const baseR = dark ? 16 : 244;
  const baseG = dark ? 20 : 241;
  const baseB = dark ? 26 : 234;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() + rand() - 1) * (dark ? 4.5 : 5.5);
    d[i] = Math.max(0, Math.min(255, baseR + n));
    d[i + 1] = Math.max(0, Math.min(255, baseG + n * 0.96));
    d[i + 2] = Math.max(0, Math.min(255, baseB + n * 0.88));
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);

  // Barely-there soft paper fibers & subtle warm-ivory tooth highlights
  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const len = 1.5 + rand() * 4.5;
    const ang = rand() * Math.PI;
    g.strokeStyle = dark
      ? rand() > 0.5
        ? 'rgba(160, 185, 204, 0.028)'
        : 'rgba(0, 0, 0, 0.06)'
      : rand() > 0.5
        ? 'rgba(176, 166, 148, 0.055)'
        : 'rgba(255, 254, 250, 0.14)';
    g.lineWidth = 0.55;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }

  paperPatternCache[key] = tile;
  return tile;
}

/**
 * Squarified organic city block planner:
 * - Sizes each district proportionally to its actual building count
 * - Arranges skyscrapers concentrically toward block hearts with cross-streets on large blocks
 * - Assigns slender architectural footprints proportional to file count
 * - Places subtle micro-architecture (trees, circular domes, plaza pond) along empty sidewalk pockets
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
  const cellPitch = dense ? 1.12 : 1.38;
  const subStreetGap = dense ? 0.52 : 0.65;
  const pad = dense ? 0.58 : 0.72;
  const avenue = dense ? 1.45 : 1.75;

  const distPlans = repo.districts
    .map((d) => {
      const list = (byDist.get(d.id) || [])
        .slice()
        .sort((a, b) => b.prodSloc + b.testSloc - (a.prodSloc + a.testSloc));
      const n = Math.max(1, list.length);
      const cols = Math.max(2, Math.ceil(Math.sqrt(n * 1.28)));
      const rows = Math.max(1, Math.ceil(n / cols));
      const subInterval = dense ? 6 : 5;
      const numSubX = Math.floor((cols - 1) / subInterval);
      const numSubY = Math.floor((rows - 1) / subInterval);
      const bw = cols * cellPitch + numSubX * subStreetGap + pad * 2;
      const bh = rows * cellPitch + numSubY * subStreetGap + pad * 2;
      const peakSloc = list[0] ? list[0].prodSloc + list[0].testSloc : 0;
      return { ...d, buildings: list, cols, rows, subInterval, bw, bh, area: bw * bh, peakSloc };
    })
    .filter((d) => d.buildings.length > 0);

  // Order districts so tallest/largest anchors sit in the city heart and outer/test districts frame the edges
  distPlans.sort((a, b) => b.area - a.area);

  // Place blocks organically into 2 or 3 compact urban strips (weighted shelf packing, centered rows)
  const totalArea = distPlans.reduce((s, d) => s + d.area, 0);
  const targetRowW = Math.sqrt(totalArea * 1.35) + avenue;
  const strips: Array<typeof distPlans> = [];
  let curStrip: typeof distPlans = [];
  let curW = 0;

  for (const dp of distPlans) {
    if (curStrip.length > 0 && curW + avenue + dp.bw > targetRowW && strips.length < 2) {
      strips.push(curStrip);
      curStrip = [dp];
      curW = dp.bw;
    } else {
      curStrip.push(dp);
      curW += (curStrip.length > 1 ? avenue : 0) + dp.bw;
    }
  }
  if (curStrip.length) strips.push(curStrip);

  const stripMeta = strips.map((st) => ({
    items: st,
    w: st.reduce((s, d) => s + d.bw, 0) + Math.max(0, st.length - 1) * avenue,
    h: Math.max(...st.map((d) => d.bh)),
  }));

  const maxStripW = Math.max(...stripMeta.map((s) => s.w));
  const totalH = stripMeta.reduce((s, m) => s + m.h, 0) + Math.max(0, stripMeta.length - 1) * avenue;
  const cx = maxStripW / 2;
  const cy = totalH / 2;

  let maxSloc = 1;
  let maxFiles = 1;
  for (const rb of repo.buildings) {
    if (rb.prodSloc + rb.testSloc > maxSloc) maxSloc = rb.prodSloc + rb.testSloc;
    if (rb.prodFiles + rb.testFiles > maxFiles) maxFiles = rb.prodFiles + rb.testFiles;
  }

  const parcels: Parcel[] = [];
  const nodes: LayoutNode[] = [];
  const props: ParkProp[] = [];

  let cursorY = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const sm of stripMeta) {
    let cursorX = (maxStripW - sm.w) * 0.5;
    for (const d of sm.items) {
      const ox = cursorX - cx;
      const oy = cursorY + (sm.h - d.bh) * 0.5 - cy;
      const x1 = ox + d.bw;
      const y1 = oy + d.bh;
      minX = Math.min(minX, ox);
      maxX = Math.max(maxX, x1);
      minY = Math.min(minY, oy);
      maxY = Math.max(maxY, y1);

      // Compute slot coordinates inside this parcel with secondary cross-streets
      const colCoords: number[] = [];
      const subStreetsX: number[] = [];
      let sx = ox + pad + cellPitch * 0.5;
      for (let c = 0; c < d.cols; c++) {
        colCoords.push(sx);
        sx += cellPitch;
        if (c < d.cols - 1 && (c + 1) % d.subInterval === 0) {
          subStreetsX.push(sx - cellPitch * 0.5 + subStreetGap * 0.5);
          sx += subStreetGap;
        }
      }

      const rowCoords: number[] = [];
      const subStreetsY: number[] = [];
      let sy = oy + pad + cellPitch * 0.5;
      for (let r = 0; r < d.rows; r++) {
        rowCoords.push(sy);
        sy += cellPitch;
        if (r < d.rows - 1 && (r + 1) % d.subInterval === 0) {
          subStreetsY.push(sy - cellPitch * 0.5 + subStreetGap * 0.5);
          sy += subStreetGap;
        }
      }

      parcels.push({
        id: d.id,
        code: d.code,
        labelZh: d.labelZh,
        labelEn: d.labelEn,
        x0: ox,
        y0: oy,
        x1,
        y1,
        subStreetsX,
        subStreetsY,
      });

      // Multi-peak organic urban zoning order (avoids artificial single-pyramid symmetry!)
      // Tallest landmarks & skyscrapers distribute across 2–3 natural urban hubs + avenue corners
      const slots: Array<{ c: number; r: number; score: number }> = [];
      const mc = (d.cols - 1) * 0.5;
      const mr = (d.rows - 1) * 0.5;
      const p1c = d.cols > 4 ? d.cols * 0.28 : mc;
      const p1r = d.rows > 4 ? d.rows * 0.30 : mr;
      const p2c = d.cols > 4 ? d.cols * 0.72 : mc;
      const p2r = d.rows > 4 ? d.rows * 0.66 : mr;
      for (let r = 0; r < d.rows; r++) {
        for (let c = 0; c < d.cols; c++) {
          const dCenter = Math.hypot(c - mc, r - mr);
          const dPeak1 = Math.hypot(c - p1c, r - p1r);
          const dPeak2 = Math.hypot(c - p2c, r - p2r);
          const jitter = ((hashStr(`${d.id}:${c}:${r}`) % 100) / 100) * 1.45;
          const score = Math.min(dCenter * 0.95, dPeak1 * 0.88, dPeak2 * 0.92) + jitter;
          slots.push({ c, r, score });
        }
      }
      slots.sort((a, b) => a.score - b.score);

      // Place buildings: skyscrapers anchor natural sub-clusters, mid-rises & low-rises weave organically around them
      d.buildings.forEach((b, bi) => {
        const slot = slots[bi];
        const wx = colCoords[slot.c];
        const wy = rowCoords[slot.r];
        const seed = hashStr(b.id + b.path);
        const files = Math.max(1, b.prodFiles + b.testFiles);
        const fileNorm = Math.pow(Math.min(1, files / Math.max(4, maxFiles * 0.45)), 0.34);

        // Slender architectural towers vs wider mid-rise slabs with clean breathing space
        const baseHalf = dense ? 0.23 + 0.14 * fileNorm : 0.28 + 0.18 * fileNorm;
        const aspect = 0.80 + ((seed % 41) / 100); // 0.80 .. 1.20
        const hw = Math.min(cellPitch * 0.41, baseHalf * aspect);
        const hd = Math.min(cellPitch * 0.41, baseHalf / Math.sqrt(aspect));

        nodes.push({
          ...b,
          wx,
          wy,
          hw,
          hd,
          depth: wx + wy,
          maxSloc,
          seed,
        });
      });

      // Place subtle micro-architectural domes/trees in unoccupied perimeter slots & sidewalk corners
      for (let si = d.buildings.length; si < slots.length; si++) {
        const slot = slots[si];
        if ((slot.c + slot.r) % 2 === 0) {
          props.push({
            wx: colCoords[slot.c],
            wy: rowCoords[slot.r],
            kind: si === d.buildings.length ? 'dome' : 'tree',
            r: dense ? 0.24 : 0.30,
          });
        }
      }
      // Corner street trees along outer parcel corners
      const cornerSeed = hashStr(d.id);
      props.push({
        wx: ox - 0.34,
        wy: y1 + 0.22,
        kind: cornerSeed % 3 === 0 ? 'dome' : 'tree',
        r: dense ? 0.20 : 0.27,
      });
      if (!dense) {
        props.push({
          wx: x1 + 0.32,
          wy: oy + d.bh * 0.5,
          kind: cornerSeed % 2 === 0 ? 'tree' : 'pond',
          r: 0.28,
        });
      }

      cursorX += d.bw + avenue;
    }
    cursorY += sm.h + avenue;
  }

  nodes.sort((a, b) => a.depth - b.depth);

  return {
    parcels,
    nodes,
    props,
    totalW: maxX - minX,
    totalH: maxY - minY,
    maxSloc,
    minX,
    maxX,
    minY,
    maxY,
  };
}

function slocToHeight(sloc: number, maxSloc: number, dense: boolean): number {
  if (sloc <= 0) return 0;
  const norm = Math.min(1, sloc / Math.max(1, maxSloc));
  // Architectural skyscraper distribution: crisp tall spires + rich mid-rise fabric
  const peak = dense ? 168 : 156;
  return Math.max(dense ? 6 : 8, Math.pow(norm, 0.56) * peak);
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
  const summaryEl = root.querySelector<HTMLElement>('[data-icc-summary]');
  const aaiCardEl = root.querySelector<HTMLElement>('[data-icc-aai]');
  const legendEl = root.querySelector<HTMLElement>('[data-icc-legend]');
  const detailEl = root.querySelector<HTMLElement>('[data-icc-detail]');
  const fsBtnEl = root.querySelector<HTMLButtonElement>('[data-icc-fullscreen]');

  const state = {
    en,
    repoId: rawData.defaultRepo || rawData.repos[0].id,
    excludeTests: false,
    highlightCycles: false,
    fullscreen: false,
    testFactor: 1,
    zoom: 1,
    panX: 0,
    panY: 0,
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
      maxPanX: Math.max(state.width * 0.48, state.width * 0.45 * state.zoom),
      maxPanY: Math.max(state.height * 0.48, state.height * 0.45 * state.zoom),
    };
  }

  function clampPan(): void {
    const { maxPanX, maxPanY } = panBounds();
    state.panX = Math.max(-maxPanX, Math.min(maxPanX, state.panX));
    state.panY = Math.max(-maxPanY, Math.min(maxPanY, state.panY));
    canvas!.classList.toggle('is-touch-pan', state.zoom > 1.001);
  }

  function getScale(): number {
    const L = state.layout;
    if (!L) return 20;
    const span = L.totalW + L.totalH;
    const fitW = (state.width * 0.78) / (span * 0.8660254);
    const fitH = (state.height * 0.56) / (span * 0.48);
    return Math.max(7.5, Math.min(28, Math.min(fitW, fitH))) * state.zoom;
  }

  function isoProject(wx: number, wy: number, wz: number, scale: number, ox: number, oy: number): Pt {
    // Keep vertical architectural silhouette tall and refined across both 50- and 200-building cities
    const zScale = Math.pow(scale / 22, 0.72);
    return {
      x: ox + (wx - wy) * 0.8660254 * scale,
      y: oy + (wx + wy) * 0.48 * scale - wz * zScale,
    };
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
   * Renders a single architectural translucent glass prism tier (z0 -> z1)
   * with faint rear glass edges, subtle vertical gradient wash, curtain-wall mullions,
   * floor slab lines, and crisp technical-pen front outlines.
   */
  function drawGlassTier(
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    scale: number,
    ox: number,
    oy: number,
    mat: { left: string; right: string; top: string; stroke: string; mullion: string },
    opts: {
      drawRoof: boolean;
      backInk: string;
      lw: number;
      dimmed: boolean;
      drawMullions: boolean;
      innerCore?: { fill: string; stroke: string; spineColor?: string };
    }
  ): { b0: Pt; b1: Pt; b2: Pt; b3: Pt; t0: Pt; t1: Pt; t2: Pt; t3: Pt } {
    const b0 = isoProject(x0, y0, z0, scale, ox, oy);
    const b1 = isoProject(x1, y0, z0, scale, ox, oy);
    const b2 = isoProject(x1, y1, z0, scale, ox, oy);
    const b3 = isoProject(x0, y1, z0, scale, ox, oy);

    const t0 = isoProject(x0, y0, z1, scale, ox, oy);
    const t1 = isoProject(x1, y0, z1, scale, ox, oy);
    const t2 = isoProject(x1, y1, z1, scale, ox, oy);
    const t3 = isoProject(x0, y1, z1, scale, ox, oy);

    // 1. Rear translucent glass edges (seen through the building)
    if (!opts.dimmed && z1 - z0 > 5) {
      ctx!.save();
      ctx!.strokeStyle = opts.backInk;
      ctx!.lineWidth = 0.5;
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

    // 2. Inner structural core (centered 44% prism visible right through the glass skin!)
    if (opts.innerCore && z1 - z0 > 16) {
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5;
      const chw = (x1 - x0) * 0.23;
      const chd = (y1 - y0) * 0.23;
      const cz1 = z0 + (z1 - z0) * 0.92;
      const cb1 = isoProject(mx + chw, my - chd, z0, scale, ox, oy);
      const cb2 = isoProject(mx + chw, my + chd, z0, scale, ox, oy);
      const cb3 = isoProject(mx - chw, my + chd, z0, scale, ox, oy);
      const ct0 = isoProject(mx - chw, my - chd, cz1, scale, ox, oy);
      const ct1 = isoProject(mx + chw, my - chd, cz1, scale, ox, oy);
      const ct2 = isoProject(mx + chw, my + chd, cz1, scale, ox, oy);
      const ct3 = isoProject(mx - chw, my + chd, cz1, scale, ox, oy);

      ctx!.save();
      ctx!.fillStyle = opts.innerCore.fill;
      polyPath([cb3, cb2, ct2, ct3]);
      ctx!.fill();
      polyPath([cb2, cb1, ct1, ct2]);
      ctx!.fill();
      polyPath([ct0, ct1, ct2, ct3]);
      ctx!.fill();
      ctx!.strokeStyle = opts.innerCore.stroke;
      ctx!.lineWidth = 0.55;
      ctx!.beginPath();
      ctx!.moveTo(cb2.x, cb2.y);
      ctx!.lineTo(ct2.x, ct2.y);
      ctx!.stroke();

      // Delicate vertical structural/cycle conduit running up the core
      if (opts.innerCore.spineColor) {
        const spBot = isoProject(mx, my, z0 + 1, scale, ox, oy);
        const spTop = isoProject(mx, my, cz1, scale, ox, oy);
        ctx!.strokeStyle = opts.innerCore.spineColor;
        ctx!.lineWidth = 1.05;
        ctx!.beginPath();
        ctx!.moveTo(spBot.x, spBot.y);
        ctx!.lineTo(spTop.x, spTop.y);
        ctx!.stroke();
      }
      ctx!.restore();
    }

    // 3. Left sunlit translucent glass facade
    polyPath([b3, b2, t2, t3]);
    ctx!.fillStyle = mat.left;
    ctx!.fill();

    // 4. Right shaded translucent glass facade
    polyPath([b2, b1, t1, t2]);
    ctx!.fillStyle = mat.right;
    ctx!.fill();

    // 5. Architectural curtain-wall vertical mullions & horizontal floor slab lines
    if (opts.drawMullions && !opts.dimmed) {
      const faceW = Math.hypot(b2.x - b3.x, b2.y - b3.y);
      const faceH = Math.abs(b2.y - t2.y);
      ctx!.save();
      ctx!.strokeStyle = mat.mullion;
      ctx!.lineWidth = 0.48;

      if (faceW >= 5.5 && faceH >= 7) {
        const divs = faceW >= 15 ? 3 : 2;
        for (let i = 1; i < divs; i++) {
          const u = i / divs;
          const lx = x0 + (x1 - x0) * u;
          const lm0 = isoProject(lx, y1, z0, scale, ox, oy);
          const lm1 = isoProject(lx, y1, z1, scale, ox, oy);
          ctx!.beginPath();
          ctx!.moveTo(lm0.x, lm0.y);
          ctx!.lineTo(lm1.x, lm1.y);
          ctx!.stroke();

          const ry = y0 + (y1 - y0) * u;
          const rm0 = isoProject(x1, ry, z0, scale, ox, oy);
          const rm1 = isoProject(x1, ry, z1, scale, ox, oy);
          ctx!.beginPath();
          ctx!.moveTo(rm0.x, rm0.y);
          ctx!.lineTo(rm1.x, rm1.y);
          ctx!.stroke();
        }
      }

      // Horizontal floor slab lines
      const zSpan = z1 - z0;
      const slabStep = faceH > 40 ? 15 : 19;
      if (zSpan > slabStep * 1.35) {
        for (let z = z0 + slabStep; z < z1 - 5; z += slabStep) {
          const e1 = isoProject(x0, y1, z, scale, ox, oy);
          const e2 = isoProject(x1, y1, z, scale, ox, oy);
          const e3 = isoProject(x1, y0, z, scale, ox, oy);
          ctx!.beginPath();
          ctx!.moveTo(e1.x, e1.y);
          ctx!.lineTo(e2.x, e2.y);
          ctx!.lineTo(e3.x, e3.y);
          ctx!.stroke();
        }
      }
      ctx!.restore();
    }

    // 6. Translucent roof plane + subtle glass highlight diagonal
    if (opts.drawRoof) {
      polyPath([t0, t1, t2, t3]);
      ctx!.fillStyle = mat.top;
      ctx!.fill();
    }

    // 7. Crisp architectural technical-pen outlines
    ctx!.save();
    ctx!.strokeStyle = mat.stroke;
    ctx!.lineWidth = opts.lw;
    ctx!.lineJoin = 'round';
    ctx!.lineCap = 'round';
    // Front walls silhouette + front vertical corner ridge
    ctx!.beginPath();
    ctx!.moveTo(b3.x, b3.y);
    ctx!.lineTo(b2.x, b2.y);
    ctx!.lineTo(b1.x, b1.y);
    ctx!.lineTo(t1.x, t1.y);
    ctx!.lineTo(t2.x, t2.y);
    ctx!.lineTo(t3.x, t3.y);
    ctx!.closePath();
    ctx!.stroke();

    // Front vertical ridge
    ctx!.beginPath();
    ctx!.moveTo(b2.x, b2.y);
    ctx!.lineTo(t2.x, t2.y);
    ctx!.stroke();

    // Roof rear edges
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
   * Exact line-segment vs axis-aligned rectangle intersection test (Liang-Barsky)
   * used to guarantee zero leader-line-through-text crossings.
   */
  function segIntersectsRect(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    r: { x0: number; y0: number; x1: number; y1: number }
  ): boolean {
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
   * Draws an isometric ground-plane label skewed at ±30° so it lies flat on the drafting paper,
   * with a delicate paper-colored halo for crisp legibility along perimeter avenues.
   */
  function drawGroundLabel(
    text: string,
    wx: number,
    wy: number,
    axis: 'x' | 'y',
    scale: number,
    ox: number,
    oy: number,
    color: string,
    halo: string
  ): void {
    const pt = isoProject(wx, wy, 0, scale, ox, oy);
    const fontSize = Math.max(8, Math.min(10.5, scale * 0.54));
    ctx!.save();
    ctx!.translate(pt.x, pt.y);
    // Project onto the isometric ground plane along either the X-street (+30°) or Y-street (-30°)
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
   * Draws subtle architectural line-art street props (domes, trees, plaza pond) on the ground plane.
   */
  function drawParkProp(prop: ParkProp, scale: number, ox: number, oy: number, dark: boolean): void {
    const c = isoProject(prop.wx, prop.wy, 0, scale, ox, oy);
    const rx = prop.r * scale * 0.86;
    const ry = prop.r * scale * 0.48;
    if (rx < 2.2) return;

    const ink = dark ? 'rgba(150, 178, 186, 0.24)' : 'rgba(72, 84, 80, 0.28)';
    const fill = dark ? 'rgba(94, 146, 134, 0.12)' : 'rgba(130, 166, 148, 0.14)';

    ctx!.save();
    if (prop.kind === 'pond') {
      ctx!.fillStyle = dark ? 'rgba(84, 154, 166, 0.16)' : 'rgba(116, 176, 180, 0.22)';
      ctx!.strokeStyle = dark ? 'rgba(134, 192, 200, 0.28)' : 'rgba(72, 118, 122, 0.34)';
      ctx!.lineWidth = 0.65;
      ctx!.beginPath();
      ctx!.ellipse(c.x, c.y, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.stroke();
    } else if (prop.kind === 'dome') {
      // Miniature architectural conservatory dome (like VibeMap 02-pure-agent-overview.png)
      ctx!.fillStyle = dark ? 'rgba(164, 174, 164, 0.10)' : 'rgba(196, 190, 176, 0.22)';
      ctx!.strokeStyle = ink;
      ctx!.lineWidth = 0.6;
      ctx!.beginPath();
      ctx!.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.stroke();
      ctx!.beginPath();
      ctx!.arc(c.x, c.y, rx * 0.96, Math.PI, 0);
      ctx!.stroke();
      // Meridians
      ctx!.beginPath();
      ctx!.moveTo(c.x, c.y - rx * 0.96);
      ctx!.lineTo(c.x, c.y + ry * 0.85);
      ctx!.stroke();
    } else {
      // Minimalist architectural line-art tree crown
      ctx!.fillStyle = fill;
      ctx!.strokeStyle = ink;
      ctx!.lineWidth = 0.55;
      ctx!.beginPath();
      ctx!.ellipse(c.x, c.y - rx * 0.28, rx * 0.72, ry * 0.92, 0, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.stroke();
      ctx!.beginPath();
      ctx!.moveTo(c.x, c.y + ry * 0.45);
      ctx!.lineTo(c.x, c.y - rx * 0.2);
      ctx!.stroke();
    }
    ctx!.restore();
  }

  /**
   * Draws in-canvas architectural drafting guides: left F1–F6 elevation ruler & bottom-left 1:250 graphic scale bar.
   */
  function drawDraftingGuides(w: number, h: number, repo: DecodedRepo, dark: boolean): void {
    const ink = dark ? 'rgba(168, 186, 202, 0.38)' : 'rgba(68, 72, 76, 0.44)';
    const tick = dark ? 'rgba(168, 186, 202, 0.26)' : 'rgba(68, 72, 76, 0.30)';

    // 1. Left-edge F1–F6 elevation ruler (desktop / tablet)
    if (w >= 540) {
      const rx = 14;
      const topY = Math.round(h * 0.44);
      const stepY = 20;
      ctx!.save();
      ctx!.strokeStyle = tick;
      ctx!.fillStyle = ink;
      ctx!.lineWidth = 0.75;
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

    // 2. Bottom-left 1:250 architectural graphic scale bar (sits cleanly above the stacked legend + AAI card)
    if (w >= 540) {
      const sx = 14;
      const sy = h - 126;
      const ratioNum = Math.max(50, Math.round(250 / state.zoom));
      const totalSloc = repo.totals.prodSloc + repo.totals.testSloc;
      const unitLabel = totalSloc >= 800_000 ? '10K SLOC' : totalSloc >= 150_000 ? '5K SLOC' : '1K SLOC';

      ctx!.save();
      ctx!.fillStyle = dark ? 'rgba(202, 214, 226, 0.72)' : 'rgba(42, 46, 50, 0.78)';
      ctx!.strokeStyle = dark ? 'rgba(182, 198, 214, 0.52)' : 'rgba(46, 50, 56, 0.58)';
      ctx!.lineWidth = 0.85;
      ctx!.font = '600 9.5px "JetBrains Mono", Consolas, monospace';
      ctx!.textAlign = 'left';
      ctx!.textBaseline = 'bottom';

      const prefix = `1:${ratioNum}`;
      ctx!.fillText(prefix, sx, sy);
      const pw = ctx!.measureText(prefix).width + 7;
      const barX = sx + pw;
      const barW = 48;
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

      ctx!.font = '500 9px "JetBrains Mono", Consolas, monospace';
      ctx!.fillText(unitLabel, barX + barW + 6, sy);
      ctx!.restore();
    }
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

    // 1. Cold-pressed watercolor drafting paper background
    const tile = getPaperTile(dark);
    const pat = ctx!.createPattern(tile, 'repeat');
    ctx!.fillStyle = pat || (dark ? '#10141a' : '#f3f0e8');
    ctx!.fillRect(0, 0, w, h);

    // Very subtle edge paper warmth (keep 95% of plate luminous & crisp like VibeMap)
    const vig = ctx!.createRadialGradient(w * 0.5, h * 0.52, Math.min(w, h) * 0.42, w * 0.5, h * 0.52, Math.max(w, h) * 0.85);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, dark ? 'rgba(4,6,10,0.22)' : 'rgba(168,158,138,0.045)');
    ctx!.fillStyle = vig;
    ctx!.fillRect(0, 0, w, h);

    const scale = getScale();
    const dense = repo.buildings.length > 90;
    const ox = w * 0.5 + state.panX;
    const oy = h * (w < 540 ? 0.60 : 0.64) + state.panY;

    // 2. Full-canvas isometric diamond drafting grid
    ctx!.save();
    const gridMajor = dark ? 'rgba(148, 178, 196, 0.075)' : 'rgba(98, 90, 76, 0.075)';
    ctx!.strokeStyle = gridMajor;
    ctx!.lineWidth = 0.7;
    const step = dense ? 2.5 : 2.0;
    const maxSpan = Math.max(L.totalW, L.totalH) + 18;
    const gMax = Math.ceil(maxSpan / step) * step;
    for (let g = -gMax; g <= gMax; g += step) {
      const a1 = isoProject(g, -gMax, 0, scale, ox, oy);
      const a2 = isoProject(g, gMax, 0, scale, ox, oy);
      ctx!.beginPath();
      ctx!.moveTo(a1.x, a1.y);
      ctx!.lineTo(a2.x, a2.y);
      ctx!.stroke();

      const b1 = isoProject(-gMax, g, 0, scale, ox, oy);
      const b2 = isoProject(gMax, g, 0, scale, ox, oy);
      ctx!.beginPath();
      ctx!.moveTo(b1.x, b1.y);
      ctx!.lineTo(b2.x, b2.y);
      ctx!.stroke();
    }
    ctx!.restore();

    // 3. Urban district blocks, sidewalks, avenues, secondary cross-streets & ground-projected district names
    const plinthFill = dark ? 'rgba(164, 192, 206, 0.032)' : 'rgba(132, 124, 108, 0.048)';
    const curbStroke = dark ? 'rgba(154, 182, 198, 0.19)' : 'rgba(84, 82, 74, 0.24)';
    const innerCurb = dark ? 'rgba(154, 182, 198, 0.09)' : 'rgba(84, 82, 74, 0.11)';
    const roadDash = dark ? 'rgba(154, 182, 198, 0.14)' : 'rgba(96, 92, 82, 0.18)';
    const groundLabelColor = dark ? 'rgba(180, 198, 210, 0.62)' : 'rgba(66, 70, 72, 0.64)';

    for (const p of L.parcels) {
      const c0 = isoProject(p.x0, p.y0, 0, scale, ox, oy);
      const c1 = isoProject(p.x1, p.y0, 0, scale, ox, oy);
      const c2 = isoProject(p.x1, p.y1, 0, scale, ox, oy);
      const c3 = isoProject(p.x0, p.y1, 0, scale, ox, oy);

      // Block plinth + outer curb
      polyPath([c0, c1, c2, c3]);
      ctx!.fillStyle = plinthFill;
      ctx!.fill();
      ctx!.strokeStyle = curbStroke;
      ctx!.lineWidth = 0.8;
      ctx!.stroke();

      // Inner sidewalk inset line
      const inset = 0.18;
      if (p.x1 - p.x0 > 1.2 && p.y1 - p.y0 > 1.2) {
        const i0 = isoProject(p.x0 + inset, p.y0 + inset, 0, scale, ox, oy);
        const i1 = isoProject(p.x1 - inset, p.y0 + inset, 0, scale, ox, oy);
        const i2 = isoProject(p.x1 - inset, p.y1 - inset, 0, scale, ox, oy);
        const i3 = isoProject(p.x0 + inset, p.y1 - inset, 0, scale, ox, oy);
        polyPath([i0, i1, i2, i3]);
        ctx!.strokeStyle = innerCurb;
        ctx!.lineWidth = 0.55;
        ctx!.stroke();
      }

      // Secondary cross-streets inside dense districts
      ctx!.save();
      ctx!.strokeStyle = roadDash;
      ctx!.lineWidth = 0.6;
      ctx!.setLineDash([2.5, 3]);
      for (const sx of p.subStreetsX) {
        const s0 = isoProject(sx, p.y0, 0, scale, ox, oy);
        const s1 = isoProject(sx, p.y1, 0, scale, ox, oy);
        ctx!.beginPath();
        ctx!.moveTo(s0.x, s0.y);
        ctx!.lineTo(s1.x, s1.y);
        ctx!.stroke();
      }
      for (const sy of p.subStreetsY) {
        const s0 = isoProject(p.x0, sy, 0, scale, ox, oy);
        const s1 = isoProject(p.x1, sy, 0, scale, ox, oy);
        ctx!.beginPath();
        ctx!.moveTo(s0.x, s0.y);
        ctx!.lineTo(s1.x, s1.y);
        ctx!.stroke();
      }
      ctx!.restore();

      // Subtle crosswalk ticks on front-facing avenues
      ctx!.save();
      ctx!.strokeStyle = innerCurb;
      ctx!.lineWidth = 0.65;
      const midX = (p.x0 + p.x1) * 0.5;
      for (let t = -0.35; t <= 0.35; t += 0.22) {
        const w1 = isoProject(midX + t, p.y1 + 0.14, 0, scale, ox, oy);
        const w2 = isoProject(midX + t, p.y1 + 0.42, 0, scale, ox, oy);
        ctx!.beginPath();
        ctx!.moveTo(w1.x, w1.y);
        ctx!.lineTo(w2.x, w2.y);
        ctx!.stroke();
      }
      ctx!.restore();
    }

    // Ground-projected ±30° isometric district names are placed & drawn after Pass 4
    // using true exterior-perimeter detection + building/HUD clearance validation.

    // Subtle street trees, miniature domes & plaza ponds
    for (const prop of L.props) {
      drawParkProp(prop, scale, ox, oy, dark);
    }

    // 4. Buildings back-to-front (painter's order by depth = wx + wy)
    state.hitPolys = [];
    state.renderedHeights = {};
    const roofCenters: Record<string, Pt> = {};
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
    }> = [];

    const palettes = dark ? GLASS_PALETTES_DARK : GLASS_PALETTES_LIGHT;
    const shadowFill = dark ? 'rgba(0, 0, 0, 0.28)' : 'rgba(56, 62, 66, 0.075)';
    const backInk = dark ? 'rgba(156, 198, 206, 0.16)' : 'rgba(42, 64, 68, 0.16)';
    const ghostStroke = dark ? 'rgba(218, 174, 118, 0.52)' : 'rgba(162, 116, 62, 0.52)';
    const ghostCap = dark ? 'rgba(218, 174, 118, 0.08)' : 'rgba(208, 160, 96, 0.09)';

    const testCrownMat = dark
      ? {
          left: 'rgba(218, 174, 114, 0.26)',
          right: 'rgba(182, 136, 76, 0.36)',
          top: 'rgba(236, 200, 148, 0.20)',
          stroke: 'rgba(222, 182, 128, 0.56)',
          mullion: 'rgba(226, 186, 134, 0.20)',
        }
      : {
          left: 'rgba(214, 174, 116, 0.25)',
          right: 'rgba(184, 140, 82, 0.36)',
          top: 'rgba(234, 204, 158, 0.20)',
          stroke: 'rgba(116, 86, 48, 0.56)',
          mullion: 'rgba(128, 94, 52, 0.18)',
        };

    const dimMat = dark
      ? {
          left: 'rgba(126, 142, 158, 0.07)',
          right: 'rgba(98, 114, 130, 0.11)',
          top: 'rgba(148, 164, 180, 0.06)',
          stroke: 'rgba(140, 158, 176, 0.24)',
          mullion: 'rgba(140, 158, 176, 0.08)',
        }
      : {
          left: 'rgba(130, 136, 140, 0.07)',
          right: 'rgba(104, 110, 116, 0.12)',
          top: 'rgba(160, 164, 168, 0.06)',
          stroke: 'rgba(84, 90, 96, 0.24)',
          mullion: 'rgba(84, 90, 96, 0.08)',
        };

    const rtCycleMat = dark
      ? {
          left: 'rgba(226, 108, 86, 0.34)',
          right: 'rgba(188, 74, 54, 0.48)',
          top: 'rgba(244, 146, 126, 0.28)',
          stroke: 'rgba(246, 156, 138, 0.78)',
          mullion: 'rgba(246, 156, 138, 0.26)',
        }
      : {
          left: 'rgba(212, 92, 68, 0.32)',
          right: 'rgba(178, 64, 44, 0.46)',
          top: 'rgba(234, 134, 112, 0.26)',
          stroke: 'rgba(136, 40, 24, 0.76)',
          mullion: 'rgba(146, 46, 28, 0.24)',
        };

    const lazyCycleMat = dark
      ? {
          left: 'rgba(224, 152, 76, 0.34)',
          right: 'rgba(188, 114, 44, 0.48)',
          top: 'rgba(242, 184, 116, 0.28)',
          stroke: 'rgba(246, 194, 130, 0.78)',
          mullion: 'rgba(246, 194, 130, 0.24)',
        }
      : {
          left: 'rgba(212, 134, 56, 0.32)',
          right: 'rgba(178, 102, 32, 0.46)',
          top: 'rgba(234, 170, 98, 0.26)',
          stroke: 'rgba(128, 68, 18, 0.76)',
          mullion: 'rgba(136, 74, 22, 0.24)',
        };

    for (const b of L.nodes) {
      const totalSloc = b.prodSloc + b.testSloc;
      const curSloc = b.prodSloc + b.testSloc * state.testFactor;
      const fullH = slocToHeight(totalSloc, b.maxSloc, dense);
      const curH = slocToHeight(curSloc, b.maxSloc, dense);
      const prodH = b.prodSloc > 0 ? Math.min(curH, slocToHeight(b.prodSloc, b.maxSloc, dense)) : 0;
      const showGhost = state.testFactor < 0.995 && b.testSloc > 0 && fullH > curH + 2;

      state.renderedHeights[b.id] = {
        path: b.path,
        currentHeight: Math.round(curH * 10) / 10,
        fullHeight: Math.round(fullH * 10) / 10,
        prodSloc: b.prodSloc,
        testSloc: b.testSloc,
      };

      const x0 = b.wx - b.hw;
      const x1 = b.wx + b.hw;
      const y0 = b.wy - b.hd;
      const y1 = b.wy + b.hd;

      const isSel = b.id === state.selectedId;
      const isHov = b.id === state.hoverId;
      const dimmed = state.highlightCycles && !b.inCycle && !isSel && !isHov;

      // Soft 45° watercolor cast shadow onto drafting paper
      if (curH > 4 && !dimmed) {
        const shDist = Math.min(3.4, (curH / 42) * 0.85);
        const sp1 = isoProject(x1, y0, 0, scale, ox, oy);
        const sp2 = isoProject(x1, y1, 0, scale, ox, oy);
        const sp3 = isoProject(x0, y1, 0, scale, ox, oy);
        const sp4 = isoProject(x1 + shDist, y0 - shDist * 0.25, 0, scale, ox, oy);
        const sp5 = isoProject(x1 + shDist, y1 - shDist * 0.25, 0, scale, ox, oy);
        const sp6 = isoProject(x0 + shDist, y1 - shDist * 0.25, 0, scale, ox, oy);
        polyPath([sp1, sp4, sp5, sp6, sp3, sp2]);
        ctx!.fillStyle = shadowFill;
        ctx!.fill();
      }

      // Select glass material
      const baseLangMat = palettes[b.lang] || palettes.ts;
      let prodMat = baseLangMat;
      if (dimmed) {
        prodMat = dimMat;
      } else if (state.highlightCycles && b.inCycle) {
        prodMat = b.cycleKind === 'lazy' ? lazyCycleMat : rtCycleMat;
      }

      const lw = isSel ? 1.35 : isHov ? 1.15 : dense ? 0.68 : 0.8;

      // Inner structural core tint (subtle vermilion/amber hint even in default mode for cyclic towers!)
      const innerCore = dimmed
        ? undefined
        : b.inCycle
          ? {
              fill:
                b.cycleKind === 'lazy'
                  ? state.highlightCycles
                    ? 'rgba(218, 128, 42, 0.50)'
                    : 'rgba(212, 134, 54, 0.28)'
                  : state.highlightCycles
                    ? 'rgba(212, 74, 52, 0.52)'
                    : 'rgba(208, 86, 62, 0.28)',
              stroke:
                b.cycleKind === 'lazy'
                  ? 'rgba(180, 96, 24, 0.45)'
                  : 'rgba(178, 52, 34, 0.48)',
              spineColor:
                b.cycleKind === 'lazy'
                  ? state.highlightCycles
                    ? 'rgba(232, 146, 48, 0.82)'
                    : 'rgba(206, 126, 46, 0.44)'
                  : state.highlightCycles
                    ? 'rgba(226, 78, 56, 0.85)'
                    : 'rgba(204, 78, 56, 0.46)',
            }
          : {
              fill: baseLangMat.core,
              stroke: baseLangMat.mullion,
            };

      const bp0 = isoProject(x0, y0, 0, scale, ox, oy);
      const bp1 = isoProject(x1, y0, 0, scale, ox, oy);
      const bp2 = isoProject(x1, y1, 0, scale, ox, oy);
      const bp3 = isoProject(x0, y1, 0, scale, ox, oy);

      let topCenterZ = curH;
      let topTierInset = 0;

      if (curH > 0.6) {
        // Compute architectural stepped setback tiers
        const hasSetback2 = curH >= 64;
        const hasSetback3 = curH >= 114;
        const sb1Z = hasSetback2 ? curH * 0.64 : curH;
        const sb2Z = hasSetback3 ? curH * 0.86 : curH;

        const testRatioForTint = totalSloc > 0 ? b.testSloc / totalSloc : 0;
        const showWarmTestCrown = !dimmed && !state.highlightCycles && b.testSloc > 0 && state.testFactor > 0.02 && testRatioForTint >= 0.30;

        const drawStratifiedTier = (
          tx0: number,
          tx1: number,
          ty0: number,
          ty1: number,
          tz0: number,
          tz1: number,
          isTopTier: boolean,
          includeCore: boolean
        ) => {
          const hasProdPart = prodH > tz0 + 0.5;
          const hasTestPart = showWarmTestCrown && tz1 > prodH + 1.2;

          if (hasProdPart && hasTestPart) {
            const splitZ = Math.min(tz1, Math.max(tz0, prodH));
            drawGlassTier(tx0, tx1, ty0, ty1, tz0, splitZ, scale, ox, oy, prodMat, {
              drawRoof: false,
              backInk,
              lw,
              dimmed,
              drawMullions: true,
              innerCore: includeCore ? innerCore : undefined,
            });
            drawGlassTier(tx0, tx1, ty0, ty1, splitZ, tz1, scale, ox, oy, testCrownMat, {
              drawRoof: isTopTier,
              backInk,
              lw,
              dimmed,
              drawMullions: true,
            });
          } else {
            const useMat = !hasProdPart && !dimmed && !state.highlightCycles ? testCrownMat : prodMat;
            drawGlassTier(tx0, tx1, ty0, ty1, tz0, tz1, scale, ox, oy, useMat, {
              drawRoof: isTopTier,
              backInk,
              lw,
              dimmed,
              drawMullions: true,
              innerCore: includeCore ? innerCore : undefined,
            });
          }
        };

        // Tier 1 (main podium & shaft)
        drawStratifiedTier(x0, x1, y0, y1, 0, sb1Z, !hasSetback2, true);

        // Tier 2 (graceful architectural setback)
        if (hasSetback2) {
          const in1X = b.hw * 0.16;
          const in1Y = b.hd * 0.16;
          topTierInset = 0.16;
          drawStratifiedTier(x0 + in1X, x1 - in1X, y0 + in1Y, y1 - in1Y, sb1Z, sb2Z, !hasSetback3, false);
        }

        // Tier 3 (skyscraper crown + delicate rooftop needle spire)
        if (hasSetback3) {
          const in2X = b.hw * 0.34;
          const in2Y = b.hd * 0.34;
          topTierInset = 0.34;
          drawStratifiedTier(x0 + in2X, x1 - in2X, y0 + in2Y, y1 - in2Y, sb2Z, curH, true, false);
          // Delicate rooftop architectural spire
          if (!dimmed) {
            const spireBot = isoProject(b.wx, b.wy, curH, scale, ox, oy);
            const spireTop = isoProject(b.wx, b.wy, curH + 11, scale, ox, oy);
            drawLine(spireBot, spireTop, prodMat.stroke, 0.75);
          }
        }
      } else {
        // Pure test tower dropped to zero: draw crisp ground footprint pad
        polyPath([bp0, bp1, bp2, bp3]);
        ctx!.fillStyle = plinthFill;
        ctx!.fill();
        ctx!.strokeStyle = ghostStroke;
        ctx!.lineWidth = 0.75;
        ctx!.stroke();
      }

      // Ghost architectural wireframe cage for excluded test height!
      if (showGhost) {
        topCenterZ = fullH;
        const g0 = isoProject(x0, y0, fullH, scale, ox, oy);
        const g1 = isoProject(x1, y0, fullH, scale, ox, oy);
        const g2 = isoProject(x1, y1, fullH, scale, ox, oy);
        const g3 = isoProject(x0, y1, fullH, scale, ox, oy);

        const c0 = isoProject(x0, y0, curH, scale, ox, oy);
        const c1 = isoProject(x1, y0, curH, scale, ox, oy);
        const c2 = isoProject(x1, y1, curH, scale, ox, oy);
        const c3 = isoProject(x0, y1, curH, scale, ox, oy);

        ctx!.save();
        ctx!.strokeStyle = ghostStroke;
        ctx!.lineWidth = 0.8;
        ctx!.setLineDash([2.8, 2.6]);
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

      // Selected building architectural vermilion bounding cage (inspired by 01-flowink-score.png!)
      if (isSel) {
        const padW = b.hw * 0.24 + 0.08;
        const padD = b.hd * 0.24 + 0.08;
        const cageZ = Math.max(topCenterZ, curH) + 10;
        const fx0 = x0 - padW;
        const fx1 = x1 + padW;
        const fy0 = y0 - padD;
        const fy1 = y1 + padD;

        const sb0 = isoProject(fx0, fy0, 0, scale, ox, oy);
        const sb1 = isoProject(fx1, fy0, 0, scale, ox, oy);
        const sb2 = isoProject(fx1, fy1, 0, scale, ox, oy);
        const sb3 = isoProject(fx0, fy1, 0, scale, ox, oy);
        const st0 = isoProject(fx0, fy0, cageZ, scale, ox, oy);
        const st1 = isoProject(fx1, fy0, cageZ, scale, ox, oy);
        const st2 = isoProject(fx1, fy1, cageZ, scale, ox, oy);
        const st3 = isoProject(fx0, fy1, cageZ, scale, ox, oy);

        const selInk = dark ? 'rgba(242, 128, 102, 0.88)' : 'rgba(186, 62, 42, 0.85)';
        ctx!.save();
        // Ground selection plinth highlight
        polyPath([sb0, sb1, sb2, sb3]);
        ctx!.fillStyle = dark ? 'rgba(232, 106, 80, 0.14)' : 'rgba(202, 74, 52, 0.12)';
        ctx!.fill();
        ctx!.strokeStyle = selInk;
        ctx!.lineWidth = 1.0;
        ctx!.stroke();

        // Dashed vertical cage & top frame
        ctx!.setLineDash([3, 3]);
        ctx!.lineWidth = 0.85;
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
        ctx!.restore();
      }

      // Hit-test silhouette
      const hitZ = Math.max(curH, showGhost ? fullH : curH, 6);
      const ht0 = isoProject(x0, y0, hitZ, scale, ox, oy);
      const ht1 = isoProject(x1, y0, hitZ, scale, ox, oy);
      const ht3 = isoProject(x0, y1, hitZ, scale, ox, oy);
      const silhouette = [ht0, ht1, bp1, bp2, bp3, ht3];
      const centerPt = isoProject(b.wx, b.wy, Math.max(curH * 0.52, 4), scale, ox, oy);
      state.hitPolys.push({ id: b.id, path: b.path, poly: silhouette, center: centerPt });

      const roofAnchorZ = Math.max(curH, showGhost ? fullH : curH) + (topTierInset > 0.3 ? 11 : 0);
      const roofAnchor = isoProject(b.wx, b.wy, roofAnchorZ, scale, ox, oy);
      roofCenters[b.id] = isoProject(b.wx, b.wy, Math.max(curH * 0.82, 8), scale, ox, oy);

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
      });
    }

    // 5. Aerial architectural dependency / cycle viaduct arcs
    // Subtle life-giving arcs in overview mode (alpha ~0.34), vivid directional arcs in Highlight Cycles mode!
    if (repo.cycleEdges.length) {
      ctx!.save();
      const activeCycles = state.highlightCycles;
      for (const edge of repo.cycleEdges) {
        const pa = roofCenters[edge.from];
        const pb = roofCenters[edge.to];
        if (!pa || !pb) continue;

        const isLazy = edge.kind === 'lazy';
        const isMixed = edge.kind === 'mixed';
        const arcColor = isLazy
          ? dark
            ? activeCycles
              ? 'rgba(242, 176, 94, 0.92)'
              : 'rgba(226, 158, 78, 0.36)'
            : activeCycles
              ? 'rgba(196, 108, 28, 0.90)'
              : 'rgba(196, 114, 38, 0.34)'
          : dark
            ? activeCycles
              ? 'rgba(242, 122, 98, 0.92)'
              : 'rgba(224, 112, 90, 0.34)'
            : activeCycles
              ? 'rgba(192, 66, 44, 0.88)'
              : 'rgba(198, 82, 56, 0.34)';

        ctx!.strokeStyle = arcColor;
        ctx!.fillStyle = arcColor;
        ctx!.lineWidth = activeCycles ? (isMixed ? 1.35 : 1.65) : 0.9;
        if (isLazy) ctx!.setLineDash(activeCycles ? [4.5, 3] : [3, 3]);
        else if (isMixed) ctx!.setLineDash(activeCycles ? [6, 2.5] : [4, 2.5]);
        else ctx!.setLineDash([]);

        if (edge.from === edge.to) {
          // Graceful self-loop halo above the tower (e.g. Pure Agent tui-src, Orca main-runtime)
          ctx!.beginPath();
          ctx!.ellipse(pa.x, pa.y - 16, 11, 7, 0, 0.15 * Math.PI, 1.85 * Math.PI);
          ctx!.stroke();
          continue;
        }

        const dist = Math.hypot(pb.x - pa.x, pb.y - pa.y);
        const lift = Math.min(82, Math.max(22, dist * 0.28));
        const cx1 = (pa.x + pb.x) * 0.5;
        const cy1 = Math.min(pa.y, pb.y) - lift;

        ctx!.beginPath();
        ctx!.moveTo(pa.x, pa.y);
        ctx!.quadraticCurveTo(cx1, cy1, pb.x, pb.y);
        ctx!.stroke();

        // Anchor dot
        ctx!.setLineDash([]);
        ctx!.beginPath();
        ctx!.arc(pa.x, pa.y, activeCycles ? 2.2 : 1.5, 0, Math.PI * 2);
        ctx!.fill();

        // Crisp directional arrowhead
        if (activeCycles) {
          const tt = 0.87;
          const px = (1 - tt) * (1 - tt) * pa.x + 2 * (1 - tt) * tt * cx1 + tt * tt * pb.x;
          const py = (1 - tt) * (1 - tt) * pa.y + 2 * (1 - tt) * tt * cy1 + tt * tt * pb.y;
          const ang = Math.atan2(pb.y - py, pb.x - px);
          const ah = 5.5;
          ctx!.beginPath();
          ctx!.moveTo(pb.x, pb.y);
          ctx!.lineTo(pb.x - ah * Math.cos(ang - 0.42), pb.y - ah * Math.sin(ang - 0.42));
          ctx!.lineTo(pb.x - ah * Math.cos(ang + 0.42), pb.y - ah * Math.sin(ang + 0.42));
          ctx!.closePath();
          ctx!.fill();
        }
      }
      ctx!.restore();
    }

    // 5b. True exterior-perimeter ±30° ground-plane district labels (zero building occlusion or HUD clipping!)
    const isDesktopHud = w > 720;
    const hudBoxes: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
    if (isDesktopHud) {
      const blW = Math.max(255, (legendEl?.offsetWidth || 0) + 28, (aaiCardEl?.offsetWidth || 0) + 28);
      hudBoxes.push(
        { x0: 0, y0: 0, x1: Math.min(280, w * 0.48), y1: 96 },
        { x0: Math.max(0, w - 410), y0: 0, x1: w, y1: 50 },
        { x0: 0, y0: h - 152, x1: blW, y1: h }
      );
      if (state.selectedId) {
        hudBoxes.push({ x0: w - 338, y0: h - 314, x1: w, y1: h });
      }
    }

    const paperHalo = dark ? 'rgba(16, 20, 26, 0.90)' : 'rgba(244, 241, 234, 0.92)';

    if (w >= 420) {
      const placedGroundBoxes: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
      const groundFontSize = Math.max(8, Math.min(10.5, scale * 0.54));
      ctx!.save();
      ctx!.font = `600 ${groundFontSize.toFixed(1)}px "JetBrains Mono", Consolas, monospace`;

      const overlaps = (a: { x0: number; y0: number; x1: number; y1: number }, b: { x0: number; y0: number; x1: number; y1: number }) =>
        !(a.x1 < b.x0 || a.x0 > b.x1 || a.y1 < b.y0 || a.y0 > b.y1);

      for (const p of L.parcels) {
        const midX = (p.x0 + p.x1) * 0.5;
        const midY = (p.y0 + p.y1) * 0.5;
        const pw = p.x1 - p.x0;
        const ph = p.y1 - p.y0;
        const textW = ctx!.measureText(p.code).width;

        // True 4-sided exterior perimeter adjacency test against all other parcels
        const freeFrontLeft = !L.parcels.some(
          (q) => q !== p && q.y0 >= p.y1 - 0.15 && q.x0 < p.x1 + 0.65 && q.x1 > p.x0 - 0.65
        );
        const freeFrontRight = !L.parcels.some(
          (q) => q !== p && q.x0 >= p.x1 - 0.15 && q.y0 < p.y1 + 0.65 && q.y1 > p.y0 - 0.65
        );
        const freeBackLeft = !L.parcels.some(
          (q) => q !== p && q.x1 <= p.x0 + 0.15 && q.y0 < p.y1 + 0.65 && q.y1 > p.y0 - 0.65
        );
        const freeBackRight = !L.parcels.some(
          (q) => q !== p && q.y1 <= p.y0 + 0.15 && q.x0 < p.x1 + 0.65 && q.x1 > p.x0 - 0.65
        );

        const candidates: Array<{ wx: number; wy: number; axis: 'x' | 'y'; prio: number }> = [];
        const addEdgeCandidates = (edge: 'fl' | 'fr' | 'bl' | 'br', prioBase: number) => {
          const offsets = edge === 'fl' || edge === 'fr' ? [0.92, 1.38] : [1.15, 1.65, 2.20];
          const fracs = [0.5, 0.72, 0.28];
          for (let oi = 0; oi < offsets.length; oi++) {
            const off = offsets[oi];
            for (let fi = 0; fi < fracs.length; fi++) {
              const frac = fracs[fi];
              const prio = prioBase + oi * 10 + fi;
              if (edge === 'fl') candidates.push({ wx: p.x0 + pw * frac, wy: p.y1 + off, axis: 'x', prio });
              else if (edge === 'fr') candidates.push({ wx: p.x1 + off, wy: p.y0 + ph * frac, axis: 'y', prio });
              else if (edge === 'bl') candidates.push({ wx: p.x0 - off, wy: p.y0 + ph * frac, axis: 'y', prio });
              else candidates.push({ wx: p.x0 + pw * frac, wy: p.y0 - off, axis: 'x', prio });
            }
          }
        };

        // Priority: unobstructed front-left -> front-right -> outer back-right/back-left
        // (If a front-left neighbor exists, prefer back-right over back-left so foreground towers never rise into the label)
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
          candidates.push({ wx: midX, wy: p.y1 + 0.92, axis: 'x', prio: 100 });
        }

        const evalCandidate = (cand: { wx: number; wy: number; axis: 'x' | 'y' }) => {
          const center = isoProject(cand.wx, cand.wy, 0, scale, ox, oy);
          // Half-vector along the skewed text baseline in screen space
          const ux = 0.8660254 * (textW * 0.56);
          const uy = (cand.axis === 'x' ? 0.48 : -0.48) * (textW * 0.56);
          const padY = groundFontSize * 0.65;
          const box = {
            x0: center.x - Math.abs(ux) - 6,
            y0: center.y - Math.abs(uy) - padY,
            x1: center.x + Math.abs(ux) + 6,
            y1: center.y + Math.abs(uy) + padY,
          };

          const outOfBounds = box.x0 < 12 || box.x1 > w - 12 || box.y0 < 14 || box.y1 > h - 10;
          const hitsHud = hudBoxes.some((hb) => overlaps(box, hb));
          const hitsGround = placedGroundBoxes.some((gb) => overlaps(box, gb));

          // Check 9 points across the padded label footprint (baseline + top/bottom envelope) against all building silhouettes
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
        let bestBox: { x0: number; y0: number; x1: number; y1: number } | null = null;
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
          drawGroundLabel(p.code, bestCand.wx, bestCand.wy, bestCand.axis, scale, ox, oy, groundLabelColor, paperHalo);
        }
      }
      ctx!.restore();
    }

    // 6. Zero-box VibeMap vertical leader-line callouts (Two-Pass layout + rendering: ZERO leader-through-text crossings!)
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

    // Compute true skyline apex across ALL buildings so callouts NEVER drop onto buildings (desktop OR mobile!)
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
    const lineInk = dark ? 'rgba(186, 204, 216, 0.62)' : 'rgba(56, 62, 66, 0.56)';
    const dotInk = dark ? '#e68870' : '#c45438';

    // Pass 1: Strict collision-free callout & leader routing
    // Sort priority first, then outer-x first so outer leaders occupy lower tiers while inner towers rise cleanly above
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
      box: { x0: number; y0: number; x1: number; y1: number };
      segs: Array<[number, number, number, number]>;
    }

    const placedCallouts: PlacedCallout[] = [];
    const overlapsBox = (
      a: { x0: number; y0: number; x1: number; y1: number },
      b: { x0: number; y0: number; x1: number; y1: number }
    ) => !(a.x1 < b.x0 || a.x0 > b.x1 || a.y1 < b.y0 || a.y0 > b.y1);

    const buildLeaderSegs = (
      ax: number,
      ay: number,
      anchorX: number,
      ly: number,
      elbowAtTop: boolean
    ): Array<[number, number, number, number]> => {
      if (Math.abs(anchorX - ax) <= 2) {
        return [[ax, ay, ax, ly]];
      }
      const dxAbs = Math.abs(anchorX - ax);
      if (elbowAtTop) {
        // Rise vertically from rooftop, then 45° diagonal up to the underline anchor
        const diagH = Math.min(Math.max(12, dxAbs * 0.55), Math.max(12, ay - ly - 8));
        const kneeY = Math.min(ay - 4, ly + diagH);
        return [
          [ax, ay, ax, kneeY],
          [ax, kneeY, anchorX, ly],
        ];
      }
      // 45° diagonal immediately off rooftop, then clean vertical rise to underline (VibeMap opencode/runtime style)
      const diagH = Math.min(Math.max(12, dxAbs * 0.72), Math.max(10, ay - ly - 10));
      const kneeY = Math.max(ly + 6, ay - diagH);
      return [
        [ax, ay, anchorX, kneeY],
        [anchorX, kneeY, anchorX, ly],
      ];
    };

    const dxOffsets = w <= 520 ? [0, -36, 36, -72, 72, -108, 108] : [0, -48, 48, -96, 96, -144, 144];
    const rowStep = 20;
    const candidateYs: number[] = [];
    for (let y = maxSkyLy; y >= minSkyY; y -= rowStep) {
      candidateYs.push(Math.round(y));
    }
    if (candidateYs.length === 0 || candidateYs[candidateYs.length - 1] > minSkyY + 6) {
      candidateYs.push(minSkyY);
    }

    for (const c of chosen) {
      const suffix = state.excludeTests && c.testPct >= 40 ? ` −${c.testPct}%` : '';
      const text = c.label + suffix;
      const tw = ctx!.measureText(text).width;
      const ruleW = tw + 10;

      let bestChoice: PlacedCallout | null = null;
      let bestCost = Infinity;

      for (const dx of dxOffsets) {
        const rx = Math.max(12, Math.min(w - ruleW - 12, c.x + dx - ruleW * 0.5));
        const anchorX = dx === 0 ? Math.max(rx + 6, Math.min(rx + ruleW - 6, c.x)) : rx + ruleW * 0.5;

        for (const ly of candidateYs) {
          if (ly > c.y - 16) continue;
          const padBox = { x0: rx - 6, y0: ly - 16, x1: rx + ruleW + 6, y1: ly + 4 };
          const tightTextBox = { x0: rx - 2, y0: ly - 15, x1: rx + ruleW + 2, y1: ly + 2 };

          // 1. Must not collide with desktop HUD boxes or existing callout boxes
          if (hudBoxes.some((hb) => overlapsBox(padBox, hb))) continue;
          if (placedCallouts.some((p) => overlapsBox(padBox, p.box))) continue;

          // 2. New text box must not be pierced by any already-placed leader segment
          let piercedByExisting = false;
          for (const p of placedCallouts) {
            for (const [sx1, sy1, sx2, sy2] of p.segs) {
              if (segIntersectsRect(sx1, sy1, sx2, sy2, tightTextBox)) {
                piercedByExisting = true;
                break;
              }
            }
            if (piercedByExisting) break;
          }
          if (piercedByExisting) continue;

          // 3. Test both elbow geometries and reject any candidate whose leader pierces an existing text box
          for (const elbowAtTop of [false, true]) {
            if (Math.abs(anchorX - c.x) <= 2 && elbowAtTop) continue;
            const segs = buildLeaderSegs(c.x, c.y, anchorX, ly, elbowAtTop);

            let piercesExistingText = false;
            for (const p of placedCallouts) {
              const pTight = { x0: p.rx - 2, y0: p.ly - 15, x1: p.rx + p.ruleW + 2, y1: p.ly + 2 };
              for (const [sx1, sy1, sx2, sy2] of segs) {
                if (segIntersectsRect(sx1, sy1, sx2, sy2, pTight)) {
                  piercesExistingText = true;
                  break;
                }
              }
              if (piercesExistingText) break;
            }
            if (piercesExistingText) continue;

            // Cost favors straight vertical leaders (dx=0), shorter leaders, and lower sky rows just above skyline
            const cost = Math.abs(dx) * 1.8 + (maxSkyLy - ly) * 0.9 + (elbowAtTop ? 8 : 0);
            if (cost < bestCost) {
              bestCost = cost;
              bestChoice = { c, text, rx, ly, ruleW, box: padBox, segs };
            }
          }
        }
      }

      if (bestChoice) {
        placedCallouts.push(bestChoice);
      }
    }

    // Pass 2a: Draw ALL rooftop anchor dots & leader polylines first (strictly behind all text)
    for (const item of placedCallouts) {
      const accent = item.c.isSelected ? dotInk : lineInk;
      ctx!.strokeStyle = accent;
      ctx!.lineWidth = item.c.isSelected ? 1.05 : 0.78;
      ctx!.beginPath();
      for (const [sx1, sy1, sx2, sy2] of item.segs) {
        ctx!.moveTo(sx1, sy1);
        ctx!.lineTo(sx2, sy2);
      }
      ctx!.stroke();

      ctx!.fillStyle = item.c.inCycle || item.c.isSelected ? dotInk : lineInk;
      ctx!.beginPath();
      ctx!.arc(item.c.x, item.c.y, item.c.isSelected ? 2.5 : 1.9, 0, Math.PI * 2);
      ctx!.fill();
    }

    // Pass 2b: Draw ALL horizontal underline rules & paper-haloed monospace labels on top
    for (const item of placedCallouts) {
      const accent = item.c.isSelected ? dotInk : lineInk;
      ctx!.strokeStyle = accent;
      ctx!.lineWidth = item.c.isSelected ? 1.05 : 0.78;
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

      ctx!.fillStyle = item.c.isSelected ? (dark ? '#f8d2c6' : '#8f2e1c') : textInk;
      ctx!.fillText(item.text, item.rx + item.ruleW * 0.5, item.ly - 2.5);
    }
    ctx!.restore();

    // 7. In-canvas architectural elevation ruler (F1-F6) & 1:250 graphic scale bar
    drawDraftingGuides(w, h, repo, dark);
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
    const partialTag = repo.partialScan ? (state.en ? ' · PARTIAL >50K' : ' · PARTIAL >5万文件') : '';

    // Top-left drafting title block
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

    // Inline language color swatches beside title block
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

    // Readout (SLOC & test delta)
    if (readoutEl) {
      if (state.excludeTests) {
        readoutEl.innerHTML = state.en
          ? `<strong>${fmtK(repo.totals.prodSloc)}</strong> SLOC <span class="icc-delta">−${dropPct}% tests</span>`
          : `<strong>${fmtK(repo.totals.prodSloc)}</strong> SLOC <span class="icc-delta">−${dropPct}% 测试</span>`;
      } else {
        readoutEl.innerHTML = state.en
          ? `<strong>${fmtK(totalSloc)}</strong> SLOC · ${repo.totals.buildings} bldgs`
          : `<strong>${fmtK(totalSloc)}</strong> SLOC · ${repo.totals.buildings} 栋`;
      }
    }

    // Summary line (below canvas or compact footer)
    if (summaryEl) {
      summaryEl.textContent = state.en ? repo.summaryEn : repo.summaryZh;
    }

    // Compact bottom-left AAI circular gauge card (VibeMap signature!)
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

    // Dynamic architectural legend tailored to current repo & active toggles
    if (legendEl) {
      const legParts: string[] = [
        `<span class="icc-leg-item"><i class="icc-sw icc-sw-prod"></i>${state.en ? 'Prod glass' : '生产代码'}</span>`,
      ];
      if (!state.excludeTests) {
        legParts.push(
          `<span class="icc-leg-item"><i class="icc-sw icc-sw-test"></i>${state.en ? 'Test crown' : '测试上层'}</span>`
        );
      } else {
        legParts.push(
          `<span class="icc-leg-item"><i class="icc-sw icc-sw-ghost"></i>${state.en ? 'Excluded tests' : '已剔除测试虚线'}</span>`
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
      legendEl.innerHTML = legParts.join('');
    }

    // Repo tabs sync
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

  function setToggle(kind: 'excludeTests' | 'highlightCycles', val: boolean): void {
    state[kind] = val;
    const btn = root.querySelector<HTMLButtonElement>(`[data-icc-toggle="${kind}"]`);
    btn?.setAttribute('aria-pressed', String(val));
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
      const k = tog.dataset.iccToggle as 'excludeTests' | 'highlightCycles';
      setToggle(k, !state[k]);
      return;
    }
    const zbtn = target.closest<HTMLButtonElement>('[data-icc-zoom]');
    if (zbtn) {
      const act = zbtn.dataset.iccZoom;
      if (act === 'in') state.zoom = Math.min(3.0, state.zoom * 1.22);
      else if (act === 'out') state.zoom = Math.max(0.6, state.zoom / 1.22);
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
    // Preserve touch-action: pan-y vertical page scrolling on mobile at default zoom <= 1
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
    if (hit !== state.hoverId) {
      state.hoverId = hit;
      canvas!.classList.toggle('is-hover', Boolean(hit));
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
    const my = e.clientY - rect.top - state.height * 0.61;
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    const nextZoom = Math.max(0.6, Math.min(3.0, state.zoom * factor));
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
      if (state.selectedId) {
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
      state.zoom = Math.min(3.0, state.zoom * 1.22);
      clampPan();
      updateZoomReadout();
      draw();
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      state.zoom = Math.max(0.6, state.zoom / 1.22);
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
    const h = Math.round(canvas!.clientHeight || (w < 540 ? 380 : 580));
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
