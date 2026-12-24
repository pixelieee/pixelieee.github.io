/**
 * Organic Non-Rectangular Urban Layout Planner (v4 — Round 2 calibrated).
 *
 * Completely eliminates the outer rectangular Treemap tofu-block:
 * 1. CBD Core: places the 4–5 heaviest/most-connected districts tightly around (0, 0)
 *    separated by crisp narrow architectural avenues.
 * 2. Affinity Outward Growth: grows mid-ring districts organically outward shoulder-to-shoulder
 *    across narrow urban streets, forming stepped irregular bays & lobes (zero flat tofu walls).
 * 3. Controlled Peripheral Low-Rise Finger Extension: selects ONLY 2–4 genuinely small low-rise
 *    districts (<= 7 buildings, low SLOC) to form a signature, proportionate upper-left (-X)
 *    slender avenue ribbon (~28–38% of core span, matching VibeMap FlowInk & Codex!).
 */

import type {
  Archetype,
  CodeCityDistrict,
  CodeCityRepoRaw,
  DecodedBuilding,
  DecodedRepo,
  OrganicLayout,
  OrganicNode,
  OrganicParcel,
  OverviewBridge,
  ParkProp,
  RoadSegment,
} from './types';

export const LANG_DISPLAY: Record<string, { name: string; colorLight: string; colorDark: string }> = {
  ts: { name: 'TYPESCRIPT', colorLight: '#6b9a9b', colorDark: '#69b0b2' },
  vue: { name: 'VUE', colorLight: '#5f9982', colorDark: '#65b393' },
  rs: { name: 'RUST', colorLight: '#6b859e', colorDark: '#789ec4' },
  py: { name: 'PYTHON', colorLight: '#6f9288', colorDark: '#74ad9b' },
  js: { name: 'JAVASCRIPT', colorLight: '#b29c82', colorDark: '#c4ab8c' },
  doc: { name: 'DOCS/CFG', colorLight: '#baa292', colorDark: '#c0a493' },
  other: { name: 'OTHER', colorLight: '#87939e', colorDark: '#8fa0b0' },
};

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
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

export function decodeRepo(raw: CodeCityRepoRaw, langs: string[]): DecodedRepo {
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
        ? `纯测试子目录（${testFiles} 个测试文件，${testSloc.toLocaleString()} SLOC）；开启「剔除测试」后高度归零。`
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
 * Rich metropolitan terraced height curve in 3D world units:
 * exponent 0.44 gives a lush mid-rise metropolitan canopy while flagship landmarks soar cleanly above!
 */
export function slocToWorldHeight(sloc: number, maxSloc: number, dense: boolean): number {
  if (sloc <= 0) return 0;
  const norm = Math.min(1, sloc / Math.max(1, maxSloc));
  const peak = dense ? 4.9 : 5.8;
  const minH = dense ? 0.28 : 0.34;
  return Math.max(minH, Math.pow(norm, 0.44) * peak);
}

function pickArchetype(b: DecodedBuilding, fullH: number, aspect: number, seed: number): Archetype {
  const r = seed % 100;
  const p = b.path.toLowerCase();

  if (fullH < 0.88) {
    if (b.lang === 'js' || b.lang === 'doc' || r < 45) return 'low_courtyard';
    return 'cantilever_boxes';
  }
  if (fullH >= 2.5) {
    if (b.lang === 'doc' || b.lang === 'js') return r < 45 ? 'cantilever_boxes' : 'stepped_composite';
    if (b.isLandmark || b.inCycle) return r < 56 ? 'tapered_frustum' : 'stepped_composite';
    return r < 52 ? 'tapered_frustum' : r < 82 ? 'stepped_composite' : 'diagrid_midrise';
  }
  if (fullH >= 1.45) {
    if (b.lang === 'js' || b.lang === 'doc') return r < 58 ? 'cantilever_boxes' : 'pitched_pavilion';
    if (/tool|script|bench|eval|cli|cmd/.test(p) && r < 45) return 'pitched_pavilion';
    if (r < 38) return 'tapered_frustum';
    if (r < 64) return 'stepped_composite';
    if (r < 86) return 'diagrid_midrise';
    return 'cantilever_boxes';
  }
  if (b.lang === 'js' || b.lang === 'doc') return r < 55 ? 'low_courtyard' : 'cantilever_boxes';
  if (/tool|script|bench|test|example|fixture/.test(p) && r < 44) return 'pitched_pavilion';
  if (aspect > 1.32 || aspect < 0.76) return r < 50 ? 'cantilever_boxes' : 'diagrid_midrise';
  if (r < 34) return 'diagrid_midrise';
  if (r < 62) return 'cantilever_boxes';
  if (r < 80) return 'pitched_pavilion';
  return 'low_courtyard';
}

interface PlacedRect {
  id: string;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

function rectsOverlap(a: { x0: number; z0: number; x1: number; z1: number }, b: PlacedRect, pad: number): boolean {
  return !(a.x1 + pad <= b.x0 || a.x0 - pad >= b.x1 || a.z1 + pad <= b.z0 || a.z0 - pad >= b.z1);
}

interface LocalLot {
  b: DecodedBuilding;
  lx: number;
  lz: number;
  hw: number;
  hd: number;
  fullH: number;
  prodH: number;
  seed: number;
  archetype: Archetype;
}

function packDistrictBlock(
  buildings: DecodedBuilding[],
  maxSloc: number,
  maxFiles: number,
  dense: boolean,
  isRibbon: boolean,
  distSeed: number
): { pw: number; pd: number; lots: LocalLot[]; localProps: Array<{ lx: number; lz: number; kind: ParkProp['kind']; r: number; seed: number }> } {
  const sorted = buildings
    .slice()
    .sort((a, b) => (b.isLandmark ? 1e8 : 0) + b.prodSloc + b.testSloc - ((a.isLandmark ? 1e8 : 0) + a.prodSloc + a.testSloc));

  const n = sorted.length;
  let cols: number;
  let rows: number;
  if (isRibbon) {
    rows = n <= 4 ? 1 : 2;
    cols = Math.ceil(n / rows);
  } else {
    const aspectBias = 0.84 + ((distSeed % 7) / 10) * 0.56;
    cols = Math.max(1, Math.round(Math.sqrt(n * aspectBias)));
    rows = Math.max(1, Math.ceil(n / cols));
  }

  // Tight, lush metropolitan block grid (dense cities pack crisply like VibeMap FlowInk & Codex!)
  const cellStep = dense ? (isRibbon ? 0.58 : 0.62) : isRibbon ? 0.92 : 1.04;
  const pad = dense ? 0.13 : 0.22;

  const slots: Array<{ c: number; r: number; dist: number }> = [];
  const mc = (cols - 1) * 0.5;
  const mr = (rows - 1) * 0.5;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      slots.push({ c, r, dist: Math.hypot(c - mc, r - mr) });
    }
  }
  slots.sort((a, b) => a.dist - b.dist);

  const lots: LocalLot[] = [];
  const localProps: Array<{ lx: number; lz: number; kind: ParkProp['kind']; r: number; seed: number }> = [];

  for (let i = 0; i < n; i++) {
    const b = sorted[i];
    const slot = slots[i];
    const seed = hashStr(`${b.id}:${b.path}`);
    const totalSloc = b.prodSloc + b.testSloc;
    const files = Math.max(1, b.prodFiles + b.testFiles);
    const fullH = slocToWorldHeight(totalSloc, maxSloc, dense);
    const prodH = slocToWorldHeight(b.prodSloc, maxSloc, dense);

    const fNorm = Math.min(1, files / Math.max(4, maxFiles * 0.30));
    const sNorm = Math.min(1, totalSloc / Math.max(120, maxSloc * 0.38));

    // Slender, refined architectural footprints — never fat sugar cubes!
    const baseHalf = dense
      ? 0.145 + 0.095 * Math.pow(fNorm, 0.42) + 0.04 * Math.pow(sNorm, 0.38)
      : 0.19 + 0.13 * Math.pow(fNorm, 0.42) + 0.055 * Math.pow(sNorm, 0.38);

    const slenderTrim = fullH >= 3.0 ? 0.88 : fullH >= 1.6 ? 0.94 : 0.88;
    const rectRatio = 0.78 + ((seed % 19) / 18) * 0.44;
    const hw = Math.min(cellStep * 0.38, Math.max(0.115, baseHalf * slenderTrim * Math.sqrt(rectRatio)));
    const hd = Math.min(cellStep * 0.38, Math.max(0.115, (baseHalf * slenderTrim) / Math.sqrt(rectRatio)));

    const jitterMax = Math.max(0, cellStep * 0.5 - Math.max(hw, hd) - 0.04);
    const jx = (((seed % 11) / 10) - 0.5) * jitterMax * 0.6;
    const jz = ((((seed >> 4) % 11) / 10) - 0.5) * jitterMax * 0.6;

    lots.push({
      b,
      lx: pad + (slot.c + 0.5) * cellStep + jx,
      lz: pad + (slot.r + 0.5) * cellStep + jz,
      hw,
      hd,
      fullH,
      prodH,
      seed,
      archetype: pickArchetype(b, fullH, hw / Math.max(0.01, hd), seed),
    });
  }

  for (let i = n; i < slots.length; i++) {
    const slot = slots[i];
    const pSeed = distSeed + i * 31;
    localProps.push({
      lx: pad + (slot.c + 0.5) * cellStep,
      lz: pad + (slot.r + 0.5) * cellStep,
      kind: pSeed % 4 === 0 ? 'dome' : pSeed % 3 === 0 ? 'pond' : pSeed % 2 === 0 ? 'conifer' : 'tree',
      r: dense ? 0.14 : 0.21,
      seed: pSeed,
    });
  }

  const pw = pad * 2 + cols * cellStep;
  const pd = pad * 2 + rows * cellStep;
  return { pw, pd, lots, localProps };
}

export function computeOrganicLayout(repo: DecodedRepo): OrganicLayout {
  const dense = repo.buildings.length > 90;

  let maxSloc = 1;
  let maxFiles = 1;
  for (const rb of repo.buildings) {
    if (rb.prodSloc + rb.testSloc > maxSloc) maxSloc = rb.prodSloc + rb.testSloc;
    if (rb.prodFiles + rb.testFiles > maxFiles) maxFiles = rb.prodFiles + rb.testFiles;
  }

  const byDist = new Map<string, DecodedBuilding[]>();
  for (const d of repo.districts) byDist.set(d.id, []);
  for (const b of repo.buildings) {
    const arr = byDist.get(b.district);
    if (arr) arr.push(b);
    else byDist.set(b.district, [b]);
  }

  const bDist = new Map<string, string>();
  for (const b of repo.buildings) bDist.set(b.id, b.district);
  const affinity = new Map<string, Map<string, number>>();
  const addAff = (a: string, b: string, w: number) => {
    if (a === b) return;
    if (!affinity.has(a)) affinity.set(a, new Map());
    if (!affinity.has(b)) affinity.set(b, new Map());
    affinity.get(a)!.set(b, (affinity.get(a)!.get(b) || 0) + w);
    affinity.get(b)!.set(a, (affinity.get(b)!.get(a) || 0) + w);
  };
  for (const e of repo.cycleEdges) {
    const da = bDist.get(e.from);
    const db = bDist.get(e.to);
    if (da && db) addAff(da, db, 4);
  }

  interface DistPlan {
    dist: CodeCityDistrict;
    buildings: DecodedBuilding[];
    totalSloc: number;
    avgSloc: number;
    maxBuildSloc: number;
    hasLandmark: boolean;
    cycleCount: number;
    dominantLang: string;
    tier: 'cbd' | 'mid' | 'ribbon';
    pw: number;
    pd: number;
    lots: LocalLot[];
    localProps: Array<{ lx: number; lz: number; kind: ParkProp['kind']; r: number; seed: number }>;
    family: string;
    seed: number;
  }

  const plans: DistPlan[] = [];
  for (const d of repo.districts) {
    const list = byDist.get(d.id) || [];
    if (list.length === 0) continue;
    let totalSloc = 0;
    let maxBuildSloc = 0;
    let hasLandmark = false;
    let cycleCount = 0;
    const langMap = new Map<string, number>();
    for (const b of list) {
      const s = b.prodSloc + b.testSloc;
      totalSloc += s;
      if (s > maxBuildSloc) maxBuildSloc = s;
      if (b.isLandmark) hasLandmark = true;
      if (b.inCycle) cycleCount++;
      langMap.set(b.lang, (langMap.get(b.lang) || 0) + s);
    }
    let dominantLang = 'ts';
    let bestL = -1;
    for (const [lg, sc] of langMap) {
      if (sc > bestL) {
        bestL = sc;
        dominantLang = lg;
      }
    }
    const family = d.id.includes('-') ? d.id.split('-')[0] : d.code.split('/')[0].toLowerCase();
    plans.push({
      dist: d,
      buildings: list,
      totalSloc,
      avgSloc: totalSloc / list.length,
      maxBuildSloc,
      hasLandmark,
      cycleCount,
      dominantLang,
      tier: 'mid',
      pw: 1,
      pd: 1,
      lots: [],
      localProps: [],
      family,
      seed: hashStr(repo.id + ':' + d.id),
    });
  }

  for (let i = 0; i < plans.length; i++) {
    for (let j = i + 1; j < plans.length; j++) {
      if (plans[i].family === plans[j].family && plans[i].family.length >= 2) {
        addAff(plans[i].dist.id, plans[j].dist.id, 2.2);
      }
    }
  }

  // 1. Choose 4–5 CBD core districts
  const coreCandidates = plans
    .filter((p) => !p.dist.ribbon || p.hasLandmark)
    .sort((a, b) => {
      const sa = a.totalSloc * (a.hasLandmark ? 2.1 : 1) * (1 + a.cycleCount * 0.08);
      const sb = b.totalSloc * (b.hasLandmark ? 2.1 : 1) * (1 + b.cycleCount * 0.08);
      return sb - sa;
    });
  const cbdCount = Math.min(coreCandidates.length, dense ? 5 : 4);
  const cbdIds = new Set(coreCandidates.slice(0, cbdCount).map((p) => p.dist.id));

  // 2. Choose ONLY 3–5 genuinely compact, low-rise districts for the signature finger/ribbon extensions
  // (NEVER put a 25-building giant district into the linear ribbon!)
  const ribbonEligible = plans
    .filter((p) => !cbdIds.has(p.dist.id) && !p.hasLandmark && p.buildings.length <= (dense ? 7 : 5))
    .filter((p) => p.dist.ribbon || p.dominantLang === 'doc' || p.maxBuildSloc < maxSloc * 0.16)
    .sort((a, b) => {
      // Prefer doc/config/script/small-pkg blocks with gentle height
      const sa = (a.dominantLang === 'doc' ? 0 : 1) * 10 + a.buildings.length + a.avgSloc / Math.max(1, maxSloc) * 8;
      const sb = (b.dominantLang === 'doc' ? 0 : 1) * 10 + b.buildings.length + b.avgSloc / Math.max(1, maxSloc) * 8;
      return sa - sb;
    });
  const maxRibbons = dense ? 5 : 3;
  const ribbonIds = new Set(ribbonEligible.slice(0, maxRibbons).map((p) => p.dist.id));

  for (const p of plans) {
    if (cbdIds.has(p.dist.id)) p.tier = 'cbd';
    else if (ribbonIds.has(p.dist.id)) p.tier = 'ribbon';
    else p.tier = 'mid';

    const packed = packDistrictBlock(p.buildings, maxSloc, maxFiles, dense, p.tier === 'ribbon', p.seed);
    p.pw = packed.pw;
    p.pd = packed.pd;
    p.lots = packed.lots;
    p.localProps = packed.localProps;
  }

  const cbdQueue = plans.filter((p) => p.tier === 'cbd').sort((a, b) => b.totalSloc - a.totalSloc);
  const midQueue = plans.filter((p) => p.tier === 'mid').sort((a, b) => b.totalSloc - a.totalSloc);
  const ribbonQueue = plans.filter((p) => p.tier === 'ribbon').sort((a, b) => b.buildings.length - a.buildings.length);

  // Crisp narrow architectural avenues between blocks (cohesive metropolis, NOT scattered islands!)
  const streetGap = dense ? 0.34 : 0.54;
  const placed: PlacedRect[] = [];
  const placedMap = new Map<string, PlacedRect>();
  const placementChoice = new Map<string, { x0: number; z0: number; x1: number; z1: number; swapped: boolean }>();

  function commitPlacement(p: DistPlan, x0: number, z0: number, swapped: boolean): void {
    const w = swapped ? p.pd : p.pw;
    const d = swapped ? p.pw : p.pd;
    const rect: PlacedRect = { id: p.dist.id, x0, z0, x1: x0 + w, z1: z0 + d };
    placed.push(rect);
    placedMap.set(p.dist.id, rect);
    placementChoice.set(p.dist.id, { ...rect, swapped });
  }

  if (cbdQueue.length > 0) {
    const first = cbdQueue[0];
    commitPlacement(first, -first.pw * 0.5, -first.pd * 0.5, false);
  }

  function findBestOrganicSpot(p: DistPlan, mode: 'cbd' | 'mid'): { x0: number; z0: number; swapped: boolean } {
    const gap = mode === 'cbd' ? streetGap * 1.15 : streetGap;
    const affMap = affinity.get(p.dist.id);
    let curMinX = Infinity;
    let curMaxX = -Infinity;
    let curMinZ = Infinity;
    let curMaxZ = -Infinity;
    for (const r of placed) {
      if (r.x0 < curMinX) curMinX = r.x0;
      if (r.x1 > curMaxX) curMaxX = r.x1;
      if (r.z0 < curMinZ) curMinZ = r.z0;
      if (r.z1 > curMaxZ) curMaxZ = r.z1;
    }

    const lobeAngle = ((p.seed % 360) * Math.PI) / 180;
    const lobeDx = Math.cos(lobeAngle);
    const lobeDz = Math.sin(lobeAngle);

    let bestScore = Infinity;
    let bestSpot = { x0: curMaxX + gap, z0: 0, swapped: false };

    const orientations: Array<{ w: number; d: number; swapped: boolean }> =
      Math.abs(p.pw - p.pd) > 0.2
        ? [
            { w: p.pw, d: p.pd, swapped: false },
            { w: p.pd, d: p.pw, swapped: true },
          ]
        : [{ w: p.pw, d: p.pd, swapped: false }];

    // Gentle stepped architectural offsets so outer city boundary is organically notched, never a flat slab
    const stagger = (((p.seed % 5) - 2) * 0.24);

    for (const anchor of placed) {
      const anchorAff = affMap?.get(anchor.id) || 0;
      for (const ori of orientations) {
        const { w, d, swapped } = ori;
        const candidates: Array<{ x0: number; z0: number }> = [
          { x0: anchor.x1 + gap, z0: anchor.z0 + stagger },
          { x0: anchor.x1 + gap, z0: anchor.z1 - d + stagger },
          { x0: anchor.x1 + gap, z0: (anchor.z0 + anchor.z1 - d) * 0.5 },
          { x0: anchor.x0 - gap - w, z0: anchor.z0 + stagger },
          { x0: anchor.x0 - gap - w, z0: anchor.z1 - d + stagger },
          { x0: anchor.x0 - gap - w, z0: (anchor.z0 + anchor.z1 - d) * 0.5 },
          { x0: anchor.x0 + stagger, z0: anchor.z1 + gap },
          { x0: anchor.x1 - w + stagger, z0: anchor.z1 + gap },
          { x0: (anchor.x0 + anchor.x1 - w) * 0.5, z0: anchor.z1 + gap },
          { x0: anchor.x0 + stagger, z0: anchor.z0 - gap - d },
          { x0: anchor.x1 - w + stagger, z0: anchor.z0 - gap - d },
          { x0: (anchor.x0 + anchor.x1 - w) * 0.5, z0: anchor.z0 - gap - d },
        ];

        for (const cand of candidates) {
          const box = { x0: cand.x0, z0: cand.z0, x1: cand.x0 + w, z1: cand.z0 + d };
          let hit = false;
          for (const ex of placed) {
            if (rectsOverlap(box, ex, gap * 0.72)) {
              hit = true;
              break;
            }
          }
          if (hit) continue;

          const cx = (box.x0 + box.x1) * 0.5;
          const cz = (box.z0 + box.z1) * 0.5;

          // Compact slightly-elongated organic footprint (~1.25:1 along X/Z diagonal)
          const radial = Math.hypot(cx * 0.88, cz * 1.12);

          let affPull = 0;
          if (affMap) {
            for (const [peerId, weight] of affMap) {
              const pr = placedMap.get(peerId);
              if (pr) {
                const px = (pr.x0 + pr.x1) * 0.5;
                const pz = (pr.z0 + pr.z1) * 0.5;
                affPull += Math.hypot(cx - px, cz - pz) * weight * 0.14;
              }
            }
          }

          // Reward touching 1–2 existing streets for dense urban cohesion
          let touching = 0;
          for (const ex of placed) {
            const dx = Math.max(0, Math.max(ex.x0 - box.x1, box.x0 - ex.x1));
            const dz = Math.max(0, Math.max(ex.z0 - box.z1, box.z0 - ex.z1));
            if ((dx <= gap * 1.45 && dz < 0.01) || (dz <= gap * 1.45 && dx < 0.01)) {
              touching++;
            }
          }

          const lobeBias = mode === 'mid' ? -(cx * lobeDx + cz * lobeDz) * 0.16 : 0;

          // Anti-tofu penalty: actively discourage filling corners into a flat outer rectangle!
          const flushX = Math.abs(box.x0 - curMinX) < 0.30 || Math.abs(box.x1 - curMaxX) < 0.30;
          const flushZ = Math.abs(box.z0 - curMinZ) < 0.30 || Math.abs(box.z1 - curMaxZ) < 0.30;
          const tofuPenalty = mode === 'mid' && flushX && flushZ ? 1.55 : 0;

          const score = radial * 1.25 + affPull - anchorAff * 0.45 - Math.min(2, touching) * 0.58 + lobeBias + tofuPenalty;
          if (score < bestScore) {
            bestScore = score;
            bestSpot = { x0: cand.x0, z0: cand.z0, swapped };
          }
        }
      }
    }

    return bestSpot;
  }

  for (let i = 1; i < cbdQueue.length; i++) {
    const p = cbdQueue[i];
    const spot = findBestOrganicSpot(p, 'cbd');
    commitPlacement(p, spot.x0, spot.z0, spot.swapped);
  }

  const remainingMid = midQueue.slice();
  while (remainingMid.length > 0) {
    let pickIdx = 0;
    let bestPri = -1;
    for (let i = 0; i < remainingMid.length; i++) {
      const p = remainingMid[i];
      let affSum = 0;
      const am = affinity.get(p.dist.id);
      if (am) {
        for (const [peerId, w] of am) {
          if (placedMap.has(peerId)) affSum += w;
        }
      }
      const pri = affSum * 2000 + p.totalSloc * 0.02 + (p.hasLandmark ? 5000 : 0);
      if (pri > bestPri) {
        bestPri = pri;
        pickIdx = i;
      }
    }
    const nextP = remainingMid.splice(pickIdx, 1)[0];
    const spot = findBestOrganicSpot(nextP, 'mid');
    commitPlacement(nextP, spot.x0, spot.z0, spot.swapped);
  }

  // ── Phase 3: Proportionate Signature Low-Rise Finger Ribbon (max ~32–40% of core width!) ──
  const ribbonSpineRoads: RoadSegment[] = [];
  if (ribbonQueue.length > 0) {
    let minX0 = Infinity;
    let maxX0 = -Infinity;
    let minZ0 = Infinity;
    let maxZ0 = -Infinity;
    for (const r of placed) {
      if (r.x0 < minX0) minX0 = r.x0;
      if (r.x1 > maxX0) maxX0 = r.x1;
      if (r.z0 < minZ0) minZ0 = r.z0;
      if (r.z1 > maxZ0) maxZ0 = r.z1;
    }
    const coreW = Math.max(4, maxX0 - minX0);
    const maxFingerLen = coreW * 0.42;

    // 2–3 compact low blocks along upper-left (-X) avenue (like FlowInk's left finger!),
    // remaining 1–2 blocks tucked on the opposite lower-right (+X) edge (like Codex's right tail!)
    const leftFinger = ribbonQueue.slice(0, Math.min(3, ribbonQueue.length));
    const rightTail = ribbonQueue.slice(leftFinger.length);

    const ribGap = streetGap * 0.85;
    // Anchor upper-left finger smoothly against the west edge of the city
    const spineZ = minZ0 + (maxZ0 - minZ0) * 0.36;
    let cursorX = minX0 - ribGap * 0.65;
    let usedFingerLen = 0;

    for (let i = 0; i < leftFinger.length; i++) {
      const p = leftFinger[i];
      const swapped = p.pd > p.pw;
      const w = swapped ? p.pd : p.pw;
      const d = swapped ? p.pw : p.pd;
      if (usedFingerLen + w > maxFingerLen && i >= 2) {
        // Place gracefully via organic mid-ring spot instead of over-extending the finger!
        const spot = findBestOrganicSpot(p, 'mid');
        commitPlacement(p, spot.x0, spot.z0, spot.swapped);
        continue;
      }
      const z0 = spineZ + (i % 2 === 0 ? -d * 0.92 : 0.14);
      let x0 = cursorX - w;
      let safety = 0;
      while (safety < 10 && placed.some((ex) => rectsOverlap({ x0, z0, x1: x0 + w, z1: z0 + d }, ex, ribGap * 0.65))) {
        x0 -= 0.35;
        safety++;
      }
      commitPlacement(p, x0, z0, swapped);
      usedFingerLen += w + ribGap * 0.7;
      cursorX = x0 - ribGap * 0.7;
    }
    if (usedFingerLen > 0.4) {
      ribbonSpineRoads.push({ x0: cursorX + 0.15, z0: spineZ, x1: minX0 + 0.4, z1: spineZ, major: true });
    }

    // Subtle stepped low-rise tail on lower-right (+X)
    if (rightTail.length > 0) {
      const eastZ = minZ0 + (maxZ0 - minZ0) * 0.58;
      let cursorEastX = maxX0 + ribGap * 0.65;
      for (let i = 0; i < rightTail.length; i++) {
        const p = rightTail[i];
        const swapped = p.pd > p.pw;
        const w = swapped ? p.pd : p.pw;
        const d = swapped ? p.pw : p.pd;
        let x0 = cursorEastX;
        const z0 = eastZ + (i % 2 === 0 ? -d * 0.4 : 0.16);
        let safety = 0;
        while (safety < 10 && placed.some((ex) => rectsOverlap({ x0, z0, x1: x0 + w, z1: z0 + d }, ex, ribGap * 0.65))) {
          x0 += 0.35;
          safety++;
        }
        commitPlacement(p, x0, z0, swapped);
        cursorEastX = x0 + w + ribGap * 0.7;
      }
      ribbonSpineRoads.push({ x0: maxX0 - 0.3, z0: eastZ, x1: cursorEastX - 0.15, z1: eastZ, major: false });
    }
  }

  let rawMinX = Infinity;
  let rawMaxX = -Infinity;
  let rawMinZ = Infinity;
  let rawMaxZ = -Infinity;
  for (const r of placed) {
    if (r.x0 < rawMinX) rawMinX = r.x0;
    if (r.x1 > rawMaxX) rawMaxX = r.x1;
    if (r.z0 < rawMinZ) rawMinZ = r.z0;
    if (r.z1 > rawMaxZ) rawMaxZ = r.z1;
  }
  const shiftX = (rawMinX + rawMaxX) * 0.5;
  const shiftZ = (rawMinZ + rawMaxZ) * 0.5;

  const parcels: OrganicParcel[] = [];
  const nodes: OrganicNode[] = [];
  const props: ParkProp[] = [];
  const roads: RoadSegment[] = ribbonSpineRoads.map((s) => ({
    x0: s.x0 - shiftX,
    z0: s.z0 - shiftZ,
    x1: s.x1 - shiftX,
    z1: s.z1 - shiftZ,
    major: s.major,
  }));

  for (const p of plans) {
    const ch = placementChoice.get(p.dist.id);
    if (!ch) continue;
    const px0 = ch.x0 - shiftX;
    const pz0 = ch.z0 - shiftZ;
    const px1 = ch.x1 - shiftX;
    const pz1 = ch.z1 - shiftZ;

    parcels.push({
      id: p.dist.id,
      code: p.dist.code,
      labelZh: p.dist.labelZh,
      labelEn: p.dist.labelEn,
      dominantLang: p.dominantLang,
      tier: p.tier,
      x0: px0,
      z0: pz0,
      x1: px1,
      z1: pz1,
      buildingCount: p.buildings.length,
      totalSloc: p.totalSloc,
    });

    for (const lot of p.lots) {
      const wx = ch.swapped ? px0 + lot.lz : px0 + lot.lx;
      const wz = ch.swapped ? pz0 + lot.lx : pz0 + lot.lz;
      const hw = ch.swapped ? lot.hd : lot.hw;
      const hd = ch.swapped ? lot.hw : lot.hd;
      nodes.push({
        ...lot.b,
        wx,
        wz,
        hw,
        hd,
        fullH: lot.fullH,
        prodH: lot.prodH,
        maxSloc,
        seed: lot.seed,
        archetype: lot.archetype,
      });
    }

    for (const pr of p.localProps) {
      const wx = ch.swapped ? px0 + pr.lz : px0 + pr.lx;
      const wz = ch.swapped ? pz0 + pr.lx : pz0 + pr.lz;
      props.push({ wx, wz, kind: pr.kind, r: pr.r, seed: pr.seed });
    }

    const avOff = streetGap * 0.45;
    if (!dense || p.seed % 3 === 0) {
      props.push({
        wx: px0 - avOff * 0.42,
        wz: pz1 + avOff * 0.42,
        kind: p.seed % 3 === 0 ? 'dome' : p.seed % 2 === 0 ? 'conifer' : 'tree',
        r: dense ? 0.13 : 0.20,
        seed: p.seed + 17,
      });
    }
    if (!dense && p.seed % 3 === 0) {
      props.push({
        wx: px1 + avOff * 0.42,
        wz: pz0 + (pz1 - pz0) * 0.42,
        kind: 'pond',
        r: 0.21,
        seed: p.seed + 31,
      });
    }
  }

  // Generate clean double-line avenue segments along real street corridors
  for (let i = 0; i < parcels.length; i++) {
    const a = parcels[i];
    for (let j = i + 1; j < parcels.length; j++) {
      const b = parcels[j];
      const overlapX0 = Math.max(a.x0, b.x0);
      const overlapX1 = Math.min(a.x1, b.x1);
      if (overlapX1 - overlapX0 > 0.30) {
        const dz1 = b.z0 - a.z1;
        const dz2 = a.z0 - b.z1;
        if (dz1 > 0.10 && dz1 < streetGap * 1.75) {
          const midZ = (a.z1 + b.z0) * 0.5;
          roads.push({ x0: overlapX0 - 0.15, z0: midZ, x1: overlapX1 + 0.15, z1: midZ, major: a.tier === 'cbd' || b.tier === 'cbd' });
        } else if (dz2 > 0.10 && dz2 < streetGap * 1.75) {
          const midZ = (b.z1 + a.z0) * 0.5;
          roads.push({ x0: overlapX0 - 0.15, z0: midZ, x1: overlapX1 + 0.15, z1: midZ, major: a.tier === 'cbd' || b.tier === 'cbd' });
        }
      }
      const overlapZ0 = Math.max(a.z0, b.z0);
      const overlapZ1 = Math.min(a.z1, b.z1);
      if (overlapZ1 - overlapZ0 > 0.30) {
        const dx1 = b.x0 - a.x1;
        const dx2 = a.x0 - b.x1;
        if (dx1 > 0.10 && dx1 < streetGap * 1.75) {
          const midX = (a.x1 + b.x0) * 0.5;
          roads.push({ x0: midX, z0: overlapZ0 - 0.15, x1: midX, z1: overlapZ1 + 0.15, major: a.tier === 'cbd' || b.tier === 'cbd' });
        } else if (dx2 > 0.10 && dx2 < streetGap * 1.75) {
          const midX = (b.x1 + a.x0) * 0.5;
          roads.push({ x0: midX, z0: overlapZ0 - 0.15, x1: midX, z1: overlapZ1 + 0.15, major: a.tier === 'cbd' || b.tier === 'cbd' });
        }
      }
    }
  }

  // Delicate micro-vascular overview bridges across districts
  const overviewBridges: OverviewBridge[] = [];
  const topNodes = nodes
    .slice()
    .sort((a, b) => (b.isLandmark ? 1e8 : 0) + b.prodSloc + b.testSloc - ((a.isLandmark ? 1e8 : 0) + a.prodSloc + a.testSloc))
    .slice(0, dense ? 24 : 12);
  const cycPairSet = new Set(repo.cycleEdges.map((e) => `${e.from}->${e.to}`));
  for (let i = 0; i < topNodes.length; i++) {
    const a = topNodes[i];
    let partner: OrganicNode | null = null;
    for (let step = 1; step < topNodes.length; step++) {
      const cand = topNodes[(i + step) % topNodes.length];
      if (cand.id === a.id) continue;
      if (cycPairSet.has(`${a.id}->${cand.id}`) || cycPairSet.has(`${cand.id}->${a.id}`)) continue;
      if (overviewBridges.some((br) => (br.from === a.id && br.to === cand.id) || (br.from === cand.id && br.to === a.id))) continue;
      const dist = Math.hypot(a.wx - cand.wx, a.wz - cand.wz);
      if (dist > 1.3 && dist < (dense ? 10.5 : 8.5) && cand.district !== a.district) {
        partner = cand;
        break;
      }
    }
    if (partner) overviewBridges.push({ from: a.id, to: partner.id });
    if (overviewBridges.length >= (dense ? 12 : 6)) break;
  }

  const minX = rawMinX - shiftX;
  const maxX = rawMaxX - shiftX;
  const minZ = rawMinZ - shiftZ;
  const maxZ = rawMaxZ - shiftZ;
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  let radius = 1;
  for (const p of parcels) {
    const corners: Array<[number, number]> = [
      [p.x0, p.z0],
      [p.x1, p.z0],
      [p.x1, p.z1],
      [p.x0, p.z1],
    ];
    for (const [cx, cz] of corners) {
      const r = Math.hypot(cx, cz);
      if (r > radius) radius = r;
    }
  }

  return {
    parcels,
    nodes,
    props,
    roads,
    overviewBridges,
    maxSloc,
    minX,
    maxX,
    minZ,
    maxZ,
    spanX,
    spanZ,
    radius,
    dense,
  };
}
