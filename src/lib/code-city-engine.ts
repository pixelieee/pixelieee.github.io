/**
 * Pure Canvas 2D isometric Code City rendering & interaction engine.
 * Zero external dependencies; cleanly typed with full destroy() lifecycle cleanup.
 */

export interface CodeCityDistrict {
  id: string;
  labelZh: string;
  labelEn: string;
}

export interface CodeCityBuilding {
  id: string;
  label: string;
  path: string;
  district: string;
  prodSloc: number;
  testSloc: number;
  prodFiles: number;
  testFiles: number;
  inCycle: boolean;
  sccSize: number;
  cycleKind: 'runtime' | 'mixed' | 'lazy' | 'internal' | 'none' | string;
  sccLabelZh: string;
  sccLabelEn: string;
  topFile: { path: string; lines: number };
  noteZh: string;
  noteEn: string;
}

export interface CodeCityCycleEdge {
  from: string;
  to: string;
  kind: 'runtime' | 'mixed' | 'lazy' | 'internal' | string;
  labelZh: string;
  labelEn: string;
}

export interface CodeCityRepo {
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
  districts: CodeCityDistrict[];
  buildings: CodeCityBuilding[];
  cycleEdges: CodeCityCycleEdge[];
}

export interface CodeCityDataset {
  schemaVersion: number;
  generatedAt: string;
  defaultRepo: string;
  repos: CodeCityRepo[];
}

interface Pt {
  x: number;
  y: number;
}

interface Parcel {
  id: string;
  labelZh: string;
  labelEn: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  col: number;
  row: number;
  dCols: number;
  dRows: number;
}

interface LayoutNode extends CodeCityBuilding {
  wx: number;
  wy: number;
  half: number;
  depth: number;
  maxSloc: number;
}

interface Layout {
  parcels: Parcel[];
  nodes: LayoutNode[];
  totalW: number;
  totalH: number;
  maxSloc: number;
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

function computeLayout(repo: CodeCityRepo): Layout {
  const byDist = new Map<string, CodeCityBuilding[]>();
  for (const d of repo.districts) byDist.set(d.id, []);
  for (const b of repo.buildings) {
    const arr = byDist.get(b.district);
    if (arr) arr.push(b);
    else byDist.set(b.district, [b]);
  }

  const distList = repo.districts.map((d) => {
    const list = (byDist.get(d.id) || [])
      .slice()
      .sort((a, b) => b.prodSloc + b.testSloc - (a.prodSloc + a.testSloc));
    const cols = Math.max(2, Math.ceil(Math.sqrt(list.length * 1.15)));
    const rows = Math.max(1, Math.ceil(list.length / cols));
    return { ...d, buildings: list, cols, rows };
  });

  const dCols = distList.length <= 4 ? 2 : 3;
  const dRows = Math.ceil(distList.length / dCols);
  const cellPitch = 1.52;
  const padX = 0.68;
  const padY = 0.68;
  const street = 1.48;

  const colWidths: number[] = [];
  const rowHeights: number[] = [];
  distList.forEach((d, idx) => {
    const c = idx % dCols;
    const r = Math.floor(idx / dCols);
    colWidths[c] = Math.max(colWidths[c] || 0, d.cols * cellPitch + padX * 2);
    rowHeights[r] = Math.max(rowHeights[r] || 0, d.rows * cellPitch + padY * 2);
  });

  const colX = [0];
  for (let c = 1; c < colWidths.length; c++) colX[c] = colX[c - 1] + colWidths[c - 1] + street;
  const rowY = [0];
  for (let r = 1; r < rowHeights.length; r++) rowY[r] = rowY[r - 1] + rowHeights[r - 1] + street;

  const totalW = colX[colX.length - 1] + colWidths[colWidths.length - 1];
  const totalH = rowY[rowY.length - 1] + rowHeights[rowHeights.length - 1];
  const cx = totalW / 2;
  const cy = totalH / 2;

  let maxSloc = 1;
  let maxFiles = 1;
  for (const rb of repo.buildings) {
    if (rb.prodSloc + rb.testSloc > maxSloc) maxSloc = rb.prodSloc + rb.testSloc;
    if (rb.prodFiles + rb.testFiles > maxFiles) maxFiles = rb.prodFiles + rb.testFiles;
  }

  const parcels: Parcel[] = [];
  const nodes: LayoutNode[] = [];

  distList.forEach((d, idx) => {
    const c = idx % dCols;
    const r = Math.floor(idx / dCols);
    const ox = colX[c] - cx;
    const oy = rowY[r] - cy;
    const pw = colWidths[c];
    const ph = rowHeights[r];
    parcels.push({
      id: d.id,
      labelZh: d.labelZh,
      labelEn: d.labelEn,
      x0: ox,
      y0: oy,
      x1: ox + pw,
      y1: oy + ph,
      col: c,
      row: r,
      dCols,
      dRows,
    });

    const innerW = d.cols * cellPitch;
    const innerH = d.rows * cellPitch;
    const startX = ox + (pw - innerW) / 2 + cellPitch / 2;
    const startY = oy + (ph - innerH) / 2 + cellPitch / 2;

    d.buildings.forEach((b, bi) => {
      const bc = bi % d.cols;
      const br = Math.floor(bi / d.cols);
      const wx = startX + bc * cellPitch;
      const wy = startY + br * cellPitch;
      const filesRatio = Math.sqrt((b.prodFiles + b.testFiles) / maxFiles);
      const half = 0.36 + 0.17 * filesRatio;
      nodes.push({ ...b, wx, wy, half, depth: wx + wy, maxSloc });
    });
  });

  nodes.sort((a, b) => a.depth - b.depth);
  return { parcels, nodes, totalW, totalH, maxSloc };
}

function slocToHeight(sloc: number, maxSloc: number): number {
  if (sloc <= 0) return 0;
  const norm = Math.min(1, sloc / Math.max(1, maxSloc));
  return Math.max(7, Math.pow(norm, 0.66) * 130);
}

function getPalette() {
  if (isDark()) {
    return {
      bg: '#121418',
      grid: 'rgba(230,234,242,0.045)',
      plinthFill: 'rgba(255,255,255,0.025)',
      plinthStroke: 'rgba(230,234,242,0.14)',
      plinthText: 'rgba(202,208,218,0.72)',
      plinthTick: 'rgba(202,208,218,0.28)',
      plinthBg: 'rgba(18,20,24,0.82)',
      norm: { top: '#434e5e', left: '#303946', right: '#232a35', stroke: '#74849a', tick: 'rgba(200,212,228,0.12)' },
      dim: { top: '#242930', left: '#1c2026', right: '#171a20', stroke: 'rgba(130,142,160,0.22)', tick: 'rgba(200,212,228,0.05)' },
      sel: { top: '#635c47', left: '#4a4435', right: '#383428', stroke: '#eadbb2', tick: 'rgba(234,219,178,0.22)' },
      rt: { top: '#d66d58', left: '#b04b39', right: '#873326', stroke: '#f2a18f', arc: '#ee816c', tick: '' },
      lazy: { top: '#d69352', left: '#ad6d32', right: '#854f1e', stroke: '#f2c28e', arc: '#eab068', tick: '' },
      mixed: { top: '#c47862', left: '#9c5643', right: '#783e2f', stroke: '#e8a895', arc: '#df8c76', tick: '' },
      ghostStroke: 'rgba(190,204,220,0.42)',
      ghostCap: 'rgba(190,204,220,0.08)',
      tagBg: 'rgba(19,20,23,0.92)',
      tagBorder: 'rgba(230,234,242,0.2)',
      tagSelBorder: '#eadbb2',
      tagText: '#e9eaeb',
    };
  }
  return {
    bg: '#f6f4ee',
    grid: 'rgba(26,28,32,0.055)',
    plinthFill: 'rgba(30,36,44,0.032)',
    plinthStroke: 'rgba(30,36,44,0.16)',
    plinthText: 'rgba(54,60,68,0.82)',
    plinthTick: 'rgba(54,60,68,0.28)',
    plinthBg: 'rgba(246,244,238,0.86)',
    norm: { top: '#dde4ea', left: '#bcc8d3', right: '#9aaab8', stroke: '#3d4956', tick: 'rgba(36,48,60,0.13)' },
    dim: { top: '#eceae3', left: '#e1ded6', right: '#d5d2c8', stroke: 'rgba(70,76,84,0.24)', tick: 'rgba(36,48,60,0.05)' },
    sel: { top: '#f0e6cc', left: '#d9c698', right: '#bfa875', stroke: '#5e4c23', tick: 'rgba(94,76,35,0.18)' },
    rt: { top: '#eaa190', left: '#d46d59', right: '#b34d3a', stroke: '#732619', arc: '#b94430', tick: '' },
    lazy: { top: '#eab482', left: '#cf8547', right: '#ab642a', stroke: '#693810', arc: '#b36624', tick: '' },
    mixed: { top: '#e2b4a2', left: '#c47f69', right: '#a35f4a', stroke: '#693222', arc: '#a6553f', tick: '' },
    ghostStroke: 'rgba(61,73,86,0.42)',
    ghostCap: 'rgba(120,140,160,0.09)',
    tagBg: 'rgba(255,254,250,0.94)',
    tagBorder: 'rgba(40,46,54,0.22)',
    tagSelBorder: '#8a6f33',
    tagText: '#141516',
  };
}

/**
 * Anchor every district label cleanly in the open drafting-paper perimeter outside
 * all building silhouettes so no district caption ever gets clipped by a building or tag.
 */
function getOuterParcelAnchor(p: Parcel): { edgeX: number; edgeY: number; lblX: number; lblY: number; align: CanvasTextAlign } {
  const midX = (p.x0 + p.x1) * 0.5;
  if (p.row === 0) {
    if (p.col === 0) {
      // Top-most parcel -> open north-west drafting margin (strictly left of top towers & above front-left roofs)
      return { edgeX: p.x0, edgeY: p.y0 + 0.15, lblX: p.x0 - 2.25, lblY: p.y0 - 0.15, align: 'right' };
    }
    if (p.col === p.dCols - 1) {
      // Far-right top parcel -> open upper-right margin (clears towers & bottom-right detail card)
      return { edgeX: p.x1, edgeY: p.y0 + 0.45, lblX: p.x1 + 0.85, lblY: p.y0 - 0.75, align: 'left' };
    }
    // Middle-top parcel in 3x2 grid -> high open north-east drafting margin
    return { edgeX: midX, edgeY: p.y0, lblX: midX + 0.15, lblY: p.y0 - 1.85, align: 'left' };
  }
  // Front row (r === dRows - 1)
  if (p.col === 0) {
    // Front-left parcel -> open lower-left margin
    return { edgeX: p.x0 + 0.4, edgeY: p.y1, lblX: p.x0 - 0.25, lblY: p.y1 + 0.55, align: 'right' };
  }
  if (p.col === p.dCols - 1) {
    // Front-right parcel -> open lower-right margin
    return { edgeX: p.x1, edgeY: p.y1 - 0.35, lblX: p.x1 + 0.45, lblY: p.y1 + 0.22, align: 'left' };
  }
  // Front-middle parcel -> open bottom margin
  return { edgeX: midX, edgeY: p.y1, lblX: midX, lblY: p.y1 + 0.56, align: 'center' };
}

export function mountCodeCity(root: HTMLElement, data: CodeCityDataset): CodeCityInstanceApi | null {
  const en = root.dataset.iccLang === 'en';
  const stageEl = root.querySelector<HTMLElement>('[data-icc-stage]');
  const canvas = root.querySelector<HTMLCanvasElement>('[data-icc-canvas]');
  const ctx = canvas?.getContext('2d');
  if (!stageEl || !canvas || !ctx) return null;

  const readoutEl = root.querySelector<HTMLElement>('[data-icc-readout]');
  const repoNameEl = root.querySelector<HTMLElement>('[data-icc-repo-name]');
  const repoShaEl = root.querySelector<HTMLElement>('[data-icc-repo-sha]');
  const repoSubEl = root.querySelector<HTMLElement>('[data-icc-repo-sub]');
  const legendEl = root.querySelector<HTMLElement>('[data-icc-legend]');
  const detailEl = root.querySelector<HTMLElement>('[data-icc-detail]');

  const state = {
    en,
    repoId: data.defaultRepo || data.repos[0].id,
    excludeTests: false,
    highlightCycles: false,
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
    width: 760,
    height: 460,
  };

  function isVisible(): boolean {
    return root.offsetParent !== null && stageEl!.clientWidth > 0;
  }

  function getRepo(): CodeCityRepo {
    return data.repos.find((r) => r.id === state.repoId) || data.repos[0];
  }

  function panBounds(): { maxPanX: number; maxPanY: number } {
    return {
      maxPanX: Math.max(state.width * 0.45, state.width * 0.42 * state.zoom),
      maxPanY: Math.max(state.height * 0.45, state.height * 0.42 * state.zoom),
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
    if (!L) return 24;
    const span = L.totalW + L.totalH;
    const fitW = (state.width * 0.78) / (span * 0.866);
    const fitH = (state.height * 0.56) / (span * 0.48);
    return Math.max(11, Math.min(30, Math.min(fitW, fitH))) * state.zoom;
  }

  function isoProject(wx: number, wy: number, wz: number, scale: number, ox: number, oy: number): Pt {
    return {
      x: ox + (wx - wy) * 0.8660254 * scale,
      y: oy + (wx + wy) * 0.48 * scale - wz * (scale / 26),
    };
  }

  function drawPoly(pts: Pt[], fill: string | null, stroke: string | null, lw = 1, dash?: number[]): void {
    ctx!.beginPath();
    ctx!.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx!.lineTo(pts[i].x, pts[i].y);
    ctx!.closePath();
    if (fill) {
      ctx!.fillStyle = fill;
      ctx!.fill();
    }
    if (stroke) {
      ctx!.save();
      if (dash) ctx!.setLineDash(dash);
      ctx!.strokeStyle = stroke;
      ctx!.lineWidth = lw;
      ctx!.lineJoin = 'round';
      ctx!.stroke();
      ctx!.restore();
    }
  }

  function draw(): void {
    if (!isVisible()) return;
    const repo = getRepo();
    const L = state.layout;
    if (!L) return;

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
    const pal = getPalette();
    ctx!.fillStyle = pal.bg;
    ctx!.fillRect(0, 0, w, h);

    const scale = getScale();
    const ox = w * 0.5 + state.panX;
    const oy = h * 0.59 + state.panY;

    // 1. Hairline isometric drafting grid
    ctx!.save();
    ctx!.strokeStyle = pal.grid;
    ctx!.lineWidth = 1;
    const gRange = 16;
    for (let gi = -gRange; gi <= gRange; gi++) {
      const a1 = isoProject(gi, -gRange, 0, scale, ox, oy);
      const a2 = isoProject(gi, gRange, 0, scale, ox, oy);
      ctx!.beginPath();
      ctx!.moveTo(a1.x, a1.y);
      ctx!.lineTo(a2.x, a2.y);
      ctx!.stroke();
      const b1 = isoProject(-gRange, gi, 0, scale, ox, oy);
      const b2 = isoProject(gRange, gi, 0, scale, ox, oy);
      ctx!.beginPath();
      ctx!.moveTo(b1.x, b1.y);
      ctx!.lineTo(b2.x, b2.y);
      ctx!.stroke();
    }
    ctx!.restore();

    // 2. District parcels + outer-perimeter district labels (drawn BEFORE buildings!)
    for (const p of L.parcels) {
      const c0 = isoProject(p.x0, p.y0, 0, scale, ox, oy);
      const c1 = isoProject(p.x1, p.y0, 0, scale, ox, oy);
      const c2 = isoProject(p.x1, p.y1, 0, scale, ox, oy);
      const c3 = isoProject(p.x0, p.y1, 0, scale, ox, oy);
      drawPoly([c0, c1, c2, c3], pal.plinthFill, pal.plinthStroke, 1);
    }

    const reservedBoxes: Array<{ x0: number; y0: number; x1: number; y1: number }> = [
      { x0: 0, y0: h - 42, x1: Math.min(320, w * 0.72), y1: h },
    ];
    if (state.selectedId && w >= 600) {
      reservedBoxes.push({ x0: w - 344, y0: h - 304, x1: w, y1: h });
    }

    if (w >= 460) {
      ctx!.save();
      ctx!.font = '500 10px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
      for (const p of L.parcels) {
        const anchor = getOuterParcelAnchor(p);
        const edgePt = isoProject(anchor.edgeX, anchor.edgeY, 0, scale, ox, oy);
        const lblPt = isoProject(anchor.lblX, anchor.lblY, 0, scale, ox, oy);
        const rawLbl = state.en ? p.labelEn : p.labelZh;
        const text = rawLbl.split('·')[0].trim();
        const tw = ctx!.measureText(text).width + 8;
        const th = 16;
        let rx = anchor.align === 'left' ? lblPt.x : anchor.align === 'right' ? lblPt.x - tw : lblPt.x - tw / 2;
        let ry = lblPt.y - th / 2;
        rx = Math.max(8, Math.min(w - tw - 8, rx));
        ry = Math.max(8, Math.min(h - th - 8, ry));
        const box = { x0: rx - 3, y0: ry - 3, x1: rx + tw + 3, y1: ry + th + 3 };
        if (reservedBoxes.some((q) => !(box.x1 < q.x0 || box.x0 > q.x1 || box.y1 < q.y0 || box.y0 > q.y1))) continue;
        reservedBoxes.push(box);

        // Subtle architectural tick connecting label to parcel border
        ctx!.strokeStyle = pal.plinthTick;
        ctx!.lineWidth = 1;
        ctx!.beginPath();
        ctx!.moveTo(edgePt.x, edgePt.y);
        ctx!.lineTo(Math.max(rx, Math.min(rx + tw, edgePt.x)), ry + th / 2);
        ctx!.stroke();

        ctx!.fillStyle = pal.plinthBg;
        ctx!.fillRect(rx, ry, tw, th);
        ctx!.fillStyle = pal.plinthText;
        ctx!.textAlign = 'left';
        ctx!.textBaseline = 'middle';
        ctx!.fillText(text, rx + 4, ry + th / 2);
      }
      ctx!.restore();
    }

    // 3. Buildings back-to-front
    state.hitPolys = [];
    state.renderedHeights = {};
    const roofCenters: Record<string, Pt> = {};
    const labelCandidates: Array<{
      id: string;
      label: string;
      x: number;
      y: number;
      score: number;
      priority: boolean;
      testPct: number;
    }> = [];

    for (const b of L.nodes) {
      const totalSloc = b.prodSloc + b.testSloc;
      const curSloc = b.prodSloc + b.testSloc * state.testFactor;
      const curH = slocToHeight(curSloc, b.maxSloc);
      const fullH = slocToHeight(totalSloc, b.maxSloc);
      const showGhost = state.testFactor < 0.995 && b.testSloc > 0 && fullH > curH + 2;

      state.renderedHeights[b.id] = {
        path: b.path,
        currentHeight: Math.round(curH * 10) / 10,
        fullHeight: Math.round(fullH * 10) / 10,
        prodSloc: b.prodSloc,
        testSloc: b.testSloc,
      };

      const x0 = b.wx - b.half;
      const x1 = b.wx + b.half;
      const y0 = b.wy - b.half;
      const y1 = b.wy + b.half;

      const bp0 = isoProject(x0, y0, 0, scale, ox, oy);
      const bp1 = isoProject(x1, y0, 0, scale, ox, oy);
      const bp2 = isoProject(x1, y1, 0, scale, ox, oy);
      const bp3 = isoProject(x0, y1, 0, scale, ox, oy);

      const t0 = isoProject(x0, y0, curH, scale, ox, oy);
      const t1 = isoProject(x1, y0, curH, scale, ox, oy);
      const t2 = isoProject(x1, y1, curH, scale, ox, oy);
      const t3 = isoProject(x0, y1, curH, scale, ox, oy);

      const isSel = b.id === state.selectedId;
      const isHov = b.id === state.hoverId;

      let colors = pal.norm;
      if (state.highlightCycles) {
        if (b.inCycle) {
          colors = b.cycleKind === 'lazy' ? pal.lazy : b.cycleKind === 'runtime' ? pal.rt : pal.mixed;
        } else {
          colors = pal.dim;
        }
      }
      if (isSel) colors = pal.sel;

      const lw = isSel ? 1.8 : isHov ? 1.5 : 0.95;

      if (curH > 0.5) {
        drawPoly([bp3, bp2, t2, t3], colors.left, colors.stroke, lw);
        drawPoly([bp2, bp1, t1, t2], colors.right, colors.stroke, lw);

        const step = 24;
        if (curH > step * 1.4 && colors.tick) {
          ctx!.save();
          ctx!.strokeStyle = colors.tick;
          ctx!.lineWidth = 0.75;
          for (let z = step; z < curH - 8; z += step) {
            const e1 = isoProject(x0, y1, z, scale, ox, oy);
            const e2 = isoProject(x1, y1, z, scale, ox, oy);
            const e3 = isoProject(x1, y0, z, scale, ox, oy);
            ctx!.beginPath();
            ctx!.moveTo(e1.x, e1.y);
            ctx!.lineTo(e2.x, e2.y);
            ctx!.lineTo(e3.x, e3.y);
            ctx!.stroke();
          }
          ctx!.restore();
        }
        drawPoly([t0, t1, t2, t3], colors.top, colors.stroke, lw);
      } else {
        drawPoly([bp0, bp1, bp2, bp3], pal.plinthFill, colors.stroke, 0.9);
      }

      let hitTop0 = t0;
      let hitTop1 = t1;
      let hitTop3 = t3;
      if (showGhost) {
        const g0 = isoProject(x0, y0, fullH, scale, ox, oy);
        const g1 = isoProject(x1, y0, fullH, scale, ox, oy);
        const g2 = isoProject(x1, y1, fullH, scale, ox, oy);
        const g3 = isoProject(x0, y1, fullH, scale, ox, oy);
        hitTop0 = g0;
        hitTop1 = g1;
        hitTop3 = g3;

        ctx!.save();
        ctx!.strokeStyle = pal.ghostStroke;
        ctx!.lineWidth = 0.95;
        ctx!.setLineDash([3, 3]);
        for (const [a, c] of [
          [t1, g1],
          [t2, g2],
          [t3, g3],
        ] as Array<[Pt, Pt]>) {
          ctx!.beginPath();
          ctx!.moveTo(a.x, a.y);
          ctx!.lineTo(c.x, c.y);
          ctx!.stroke();
        }
        ctx!.restore();
        drawPoly([g0, g1, g2, g3], pal.ghostCap, pal.ghostStroke, 0.95, [3, 3]);
      }

      const silhouette = [hitTop0, hitTop1, bp1, bp2, bp3, hitTop3];
      const centerPt = isoProject(b.wx, b.wy, Math.max(curH * 0.5, 4), scale, ox, oy);
      state.hitPolys.push({ id: b.id, path: b.path, poly: silhouette, center: centerPt });

      const roofTop = isoProject(b.wx, b.wy, Math.max(curH, showGhost ? fullH : curH), scale, ox, oy);
      roofCenters[b.id] = isoProject(b.wx, b.wy, curH, scale, ox, oy);

      const testRatio = totalSloc > 0 ? b.testSloc / totalSloc : 0;
      const autoScore = state.excludeTests
        ? testRatio >= 0.45
          ? b.testSloc * (1 + testRatio * 3) + totalSloc * 0.3
          : totalSloc * 0.4
        : totalSloc;

      labelCandidates.push({
        id: b.id,
        label: b.label,
        x: roofTop.x,
        y: roofTop.y - 8,
        score: (isSel ? 1e12 : 0) + (isHov ? 5e11 : 0) + autoScore,
        priority: isSel || isHov,
        testPct: Math.round(testRatio * 100),
      });
    }

    // 4. Cycle viaduct arcs
    if (state.highlightCycles && repo.cycleEdges.length) {
      ctx!.save();
      for (const edge of repo.cycleEdges) {
        const pa = roofCenters[edge.from];
        const pb = roofCenters[edge.to];
        if (!pa || !pb) continue;
        const arcColor = edge.kind === 'lazy' ? pal.lazy.arc : edge.kind === 'runtime' ? pal.rt.arc : pal.mixed.arc;
        ctx!.strokeStyle = arcColor;
        ctx!.fillStyle = arcColor;
        ctx!.lineWidth = edge.kind === 'runtime' ? 1.75 : 1.4;
        if (edge.kind === 'lazy') ctx!.setLineDash([4, 3]);
        else if (edge.kind === 'mixed') ctx!.setLineDash([6, 2]);
        else ctx!.setLineDash([]);

        if (edge.from === edge.to) {
          ctx!.beginPath();
          ctx!.arc(pa.x, pa.y - 14, 11, 0.25 * Math.PI, 1.85 * Math.PI);
          ctx!.stroke();
          continue;
        }

        const dist = Math.hypot(pb.x - pa.x, pb.y - pa.y);
        const lift = Math.min(90, Math.max(26, dist * 0.32));
        const cx1 = (pa.x + pb.x) * 0.5;
        const cy1 = Math.min(pa.y, pb.y) - lift;

        ctx!.beginPath();
        ctx!.moveTo(pa.x, pa.y);
        ctx!.quadraticCurveTo(cx1, cy1, pb.x, pb.y);
        ctx!.stroke();

        ctx!.setLineDash([]);
        ctx!.beginPath();
        ctx!.arc(pa.x, pa.y, 2.3, 0, Math.PI * 2);
        ctx!.fill();

        const tt = 0.88;
        const px = (1 - tt) * (1 - tt) * pa.x + 2 * (1 - tt) * tt * cx1 + tt * tt * pb.x;
        const py = (1 - tt) * (1 - tt) * pa.y + 2 * (1 - tt) * tt * cy1 + tt * tt * pb.y;
        const ang = Math.atan2(pb.y - py, pb.x - px);
        const ah = 6;
        ctx!.beginPath();
        ctx!.moveTo(pb.x, pb.y);
        ctx!.lineTo(pb.x - ah * Math.cos(ang - 0.42), pb.y - ah * Math.sin(ang - 0.42));
        ctx!.lineTo(pb.x - ah * Math.cos(ang + 0.42), pb.y - ah * Math.sin(ang + 0.42));
        ctx!.closePath();
        ctx!.fill();
      }
      ctx!.restore();
    }

    // 5. Non-overlapping landmark callout tags (also respecting outer district labels)
    labelCandidates.sort((a, b) => b.score - a.score);
    const placed = reservedBoxes.slice();

    ctx!.save();
    ctx!.font = '500 10.5px "JetBrains Mono", Consolas, "SFMono-Regular", monospace';
    const maxAuto = w < 520 ? 3 : 4;
    let autoCount = 0;

    for (const c of labelCandidates) {
      if (!c.priority && autoCount >= maxAuto) continue;
      if (c.x < 24 || c.x > w - 24 || c.y < 22 || c.y > h - 32) continue;
      const text = state.excludeTests && c.testPct >= 45 ? `${c.label} −${c.testPct}%` : c.label;
      const tw = ctx!.measureText(text).width + 12;
      const th = 19;
      const rx = Math.max(8, Math.min(w - tw - 8, c.x - tw / 2));
      const ry = Math.max(10, c.y - th);
      const box = { x0: rx - 4, y0: ry - 3, x1: rx + tw + 4, y1: ry + th + 3 };
      const collides = placed.some((q) => !(box.x1 < q.x0 || box.x0 > q.x1 || box.y1 < q.y0 || box.y0 > q.y1));
      if (collides && !c.priority) continue;
      placed.push(box);
      if (!c.priority) autoCount++;

      const isSelTag = c.id === state.selectedId;
      ctx!.strokeStyle = isSelTag ? pal.tagSelBorder : pal.tagBorder;
      ctx!.lineWidth = isSelTag ? 1.3 : 1;
      ctx!.beginPath();
      ctx!.moveTo(c.x, c.y + 4);
      ctx!.lineTo(c.x, ry + th);
      ctx!.stroke();

      ctx!.fillStyle = pal.tagBg;
      ctx!.fillRect(rx, ry, tw, th);
      ctx!.strokeRect(rx + 0.5, ry + 0.5, tw - 1, th - 1);
      ctx!.fillStyle = pal.tagText;
      ctx!.textAlign = 'left';
      ctx!.textBaseline = 'middle';
      ctx!.fillText(text, rx + 6, ry + th / 2 + 0.5);
    }
    ctx!.restore();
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

  function updateChrome(): void {
    const repo = getRepo();
    const partialTag = repo.partialScan ? (state.en ? ' · Partial >50K' : ' · Partial >5万文件') : '';
    if (repoNameEl) repoNameEl.textContent = `${repo.name} · ${repo.grade} (${repo.aai} AAI)`;
    if (repoShaEl) repoShaEl.textContent = `${repo.shortSha} · ${repo.language}${partialTag}`;
    if (repoSubEl) repoSubEl.textContent = state.en ? repo.summaryEn : repo.summaryZh;

    const total = repo.totals.prodSloc + repo.totals.testSloc;
    const dropPct = total > 0 ? Math.round((repo.totals.testSloc / total) * 1000) / 10 : 0;
    if (readoutEl) {
      if (state.excludeTests) {
        readoutEl.innerHTML = state.en
          ? `<strong>${fmtK(repo.totals.prodSloc)}</strong> SLOC <span class="icc-delta">−${dropPct}% tests</span>`
          : `<strong>${fmtK(repo.totals.prodSloc)}</strong> SLOC <span class="icc-delta">−${dropPct}% 测试</span>`;
      } else {
        readoutEl.innerHTML = state.en
          ? `<strong>${fmtK(total)}</strong> SLOC · ${repo.totals.buildings} modules`
          : `<strong>${fmtK(total)}</strong> SLOC · ${repo.totals.buildings} 模块`;
      }
    }

    // Dynamic legend tailored to current repo's actual cycle kinds
    if (legendEl) {
      const legParts = [
        `<span class="icc-leg-item"><i class="icc-sw icc-sw-prod"></i>${state.en ? 'Production' : '生产代码'}</span>`,
      ];
      if (state.excludeTests) {
        legParts.push(
          `<span class="icc-leg-item"><i class="icc-sw icc-sw-ghost"></i>${state.en ? 'Excluded tests' : '已剔除测试高度'}</span>`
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
    const dist = repo.districts.find((d) => d.id === b.district);
    const total = b.prodSloc + b.testSloc;
    const prodPct = total > 0 ? (b.prodSloc / total) * 100 : 0;
    const testPct = total > 0 ? Math.round((b.testSloc / total) * 1000) / 10 : 0;

    let srcHtml = '';
    if (repo.githubRepo) {
      const encodedPath = encodeGithubPath(b.topFile.path);
      const url = `https://github.com/${repo.githubRepo}/blob/${repo.fullSha}/${encodedPath}`;
      srcHtml = `<a class="icc-src-link" data-icc-src-link href="${escHtml(url)}" target="_blank" rel="noopener noreferrer">↗ ${escHtml(b.topFile.path)}</a>`;
    } else {
      srcHtml = `<span class="icc-src-static" data-icc-src-static>${escHtml(`${repo.repoSlug}@${repo.shortSha}:${b.topFile.path}`)}</span>`;
    }

    const distLabel = dist ? (state.en ? dist.labelEn : dist.labelZh) : b.district;
    const sccText = state.en ? b.sccLabelEn : b.sccLabelZh;
    const noteText = state.en ? b.noteEn : b.noteZh;
    const fileBase = b.topFile.path.split('/').pop() || b.topFile.path;

    detailEl.innerHTML =
      `<div class="icc-det-head">` +
      `<div class="icc-det-head-text"><div class="icc-det-title">${escHtml(b.path)}</div>` +
      `<div class="icc-det-dist">${escHtml(distLabel)}</div></div>` +
      `<button type="button" class="icc-det-close" data-icc-close aria-label="${state.en ? 'Close' : '关闭'}">×</button>` +
      `</div>` +
      `<div class="icc-bar-wrap">` +
      `<div class="icc-bar-track"><span class="icc-bar-prod" style="width:${prodPct.toFixed(1)}%"></span><span class="icc-bar-test" style="width:${(100 - prodPct).toFixed(1)}%"></span></div>` +
      `<div class="icc-bar-nums"><span>${
        state.en
          ? `Prod ${b.prodSloc.toLocaleString()} SLOC (${b.prodFiles} files)`
          : `生产 ${b.prodSloc.toLocaleString()} SLOC（${b.prodFiles} 文件）`
      }</span><span>${
        state.en
          ? `Test ${b.testSloc.toLocaleString()} (${testPct}%)`
          : `测试 ${b.testSloc.toLocaleString()}（${testPct}%）`
      }</span></div>` +
      `</div>` +
      `<div class="icc-det-row"><span class="icc-det-k">${state.en ? 'Cycle / SCC' : 'SCC 状态'}</span><span class="icc-det-v${b.inCycle ? ' is-cycle' : ''}">${escHtml(sccText)}</span></div>` +
      `<div class="icc-det-row"><span class="icc-det-k">${state.en ? 'Largest file' : '最大单文件'}</span><span class="icc-det-v">${escHtml(fileBase)} · ${b.topFile.lines.toLocaleString()}${state.en ? ' lines' : ' 行'}</span></div>` +
      `<p class="icc-det-note">${escHtml(noteText)}</p>` +
      `<div class="icc-src-wrap">${srcHtml}</div>`;
  }

  function selectRepo(id: string): void {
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
      state[k] = !state[k];
      tog.setAttribute('aria-pressed', String(state[k]));
      if (k === 'excludeTests') animateTo(state.excludeTests ? 0 : 1);
      updateChrome();
      if (k !== 'excludeTests') draw();
      return;
    }
    const zbtn = target.closest<HTMLButtonElement>('[data-icc-zoom]');
    if (zbtn) {
      const act = zbtn.dataset.iccZoom;
      if (act === 'in') state.zoom = Math.min(2.6, state.zoom * 1.2);
      else if (act === 'out') state.zoom = Math.max(0.6, state.zoom / 1.2);
      else {
        state.zoom = 1;
        state.panX = 0;
        state.panY = 0;
      }
      clampPan();
      draw();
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
    // On mobile touch at default zoom (<= 1), let vertical single-finger scroll pass through;
    // allow tap-to-select without hijacking page scroll, and enable touch panning once zoomed in.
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
    const my = e.clientY - rect.top - state.height * 0.59;
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    const nextZoom = Math.max(0.6, Math.min(2.8, state.zoom * factor));
    const ratio = nextZoom / state.zoom;
    state.panX = mx - (mx - state.panX) * ratio;
    state.panY = my - (my - state.panY) * ratio;
    state.zoom = nextZoom;
    clampPan();
    draw();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const repo = getRepo();
    if (e.key === 'Escape') {
      state.selectedId = null;
      renderDetail();
      draw();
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
      state.zoom = Math.min(2.6, state.zoom * 1.2);
      clampPan();
      draw();
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      state.zoom = Math.max(0.6, state.zoom / 1.2);
      clampPan();
      draw();
    } else if (e.key === '0') {
      e.preventDefault();
      state.zoom = 1;
      state.panX = 0;
      state.panY = 0;
      clampPan();
      draw();
    }
  };

  const resize = () => {
    if (!isVisible()) return;
    const w = Math.round(stageEl!.clientWidth);
    const h = Math.round(canvas!.clientHeight || (w < 540 ? 350 : 470));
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
  window.addEventListener('resize', resize);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(stageEl);

  const destroy = () => {
    if (state.raf) cancelAnimationFrame(state.raf);
    ro?.disconnect();
    root.removeEventListener('click', onRootClick);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerCancel);
    canvas.removeEventListener('wheel', onWheel);
    canvas.removeEventListener('keydown', onKeyDown);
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
    for (const inst of instances) inst.resize();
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
