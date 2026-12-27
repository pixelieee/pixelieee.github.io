/**
 * 2D Transparent Drafting HUD Overlay synced to the Three.js 3D Camera (v4).
 *
 * Draws crisp vector drafting elements over the WebGL canvas every frame:
 * 1. Liang-Barsky zero-piercing sky callouts anchored to projected 3D tower tops (track 360° orbit live!)
 * 2. Selected building vermilion top badge (`<label> · <files>F`) & horizontal file leader (`<topFile> · <lines>L`)
 * 3. Outer district rim labels with screen-space collision culling (adapt cleanly to any 360° orbit angle!)
 * 4. Left-middle `F1–F6` elevation scale ruler
 * 5. Bottom-left real-time organic-silhouette Minimap (with rotated 3D viewport frustum!) + `1:250` scale bar
 */

import type { DecodedRepo, OrganicLayout, OrganicNode } from './types';

interface Rect2D {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface HudProjectionBridge {
  projectWorld: (wx: number, wy: number, wz: number) => { x: number; y: number; visible: boolean };
  getViewportGroundQuad: () => Array<{ wx: number; wz: number }>;
  getBuildingCurrentHeight: (id: string) => number;
}

export interface HudDrawParams {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  repo: DecodedRepo;
  layout: OrganicLayout;
  bridge: HudProjectionBridge;
  dark: boolean;
  zoom: number;
  azimuthDeg: number;
  selectedId: string | null;
  excludeTests: boolean;
}

function overlapsBox(a: Rect2D, b: Rect2D): boolean {
  return !(a.x1 <= b.x0 || a.x0 >= b.x1 || a.y1 <= b.y0 || a.y0 >= b.y1);
}

/**
 * Liang-Barsky exact segment-vs-AABB intersection test (zero leader-line text piercing).
 */
function segIntersectsRect(x1: number, y1: number, x2: number, y2: number, r: Rect2D): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const checks: Array<[number, number]> = [
    [-dx, x1 - r.x0],
    [dx, r.x1 - x1],
    [-dy, y1 - r.y0],
    [dy, r.y1 - y1],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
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

function buildLeaderSegs(
  cx: number,
  cy: number,
  ax: number,
  ly: number,
  elbowAtTop: boolean
): Array<[number, number, number, number]> {
  if (Math.abs(ax - cx) <= 2) return [[cx, cy, cx, ly]];
  const dy = cy - ly;
  const bend = Math.min(Math.abs(ax - cx), Math.max(12, dy * 0.44));
  if (!elbowAtTop) {
    const midY = ly + bend;
    return [
      [cx, cy, cx, midY],
      [cx, midY, ax, ly],
    ];
  }
  const midY = cy - bend;
  return [
    [cx, cy, ax, midY],
    [ax, midY, ax, ly],
  ];
}

export function drawHudOverlay(params: HudDrawParams): void {
  const { ctx, w, h, repo, layout, bridge, dark, zoom, azimuthDeg, selectedId } = params;
  ctx.clearRect(0, 0, w, h);

  // ── 1. Outer District Rim Labels (collision-culled, adapt cleanly to any 360° orbit angle) ──
  if (w >= 420) {
    ctx.save();
    ctx.font = '600 8.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const rimInk = dark ? 'rgba(176, 198, 214, 0.56)' : 'rgba(66, 74, 78, 0.54)';
    const rimHalo = dark ? 'rgba(16, 20, 25, 0.80)' : 'rgba(241, 238, 232, 0.82)';

    const cityCenterScreen = bridge.projectWorld(0, 0, 0);
    // Prioritize ribbon & outer-edge districts so labels sit cleanly outside the skyline rim
    const candidates = layout.parcels
      .map((p) => {
        const cx = (p.x0 + p.x1) * 0.5;
        const cz = (p.z0 + p.z1) * 0.5;
        const rad = Math.hypot(cx, cz);
        const pt = bridge.projectWorld(cx, 0, cz);
        return { p, cx, cz, rad, pt };
      })
      .sort((a, b) => (b.p.tier === 'ribbon' ? 4 : 0) + b.rad - ((a.p.tier === 'ribbon' ? 4 : 0) + a.rad));

    const placedRim: Rect2D[] = [];
    const maxRim = layout.dense ? 6 : 6;
    const avoidBoxes: Rect2D[] = [
      { x0: 0, y0: 0, x1: 270, y1: 112 },
      { x0: w - 420, y0: 0, x1: w, y1: 58 },
      { x0: 0, y0: h - 195, x1: 255, y1: h },
      { x0: 0, y0: h * 0.42, x1: 42, y1: h * 0.72 },
    ];
    if (selectedId) {
      avoidBoxes.push({ x0: w - 340, y0: h - 290, x1: w, y1: h });
    }

    // Collect projected parcel + building-skyline bounding boxes so outer district labels NEVER sit over buildings!
    const parcelMaxH = new Map<string, number>();
    for (const n of layout.nodes) {
      const hCur = bridge.getBuildingCurrentHeight(n.id);
      if (hCur > (parcelMaxH.get(n.district) || 0)) parcelMaxH.set(n.district, hCur);
    }
    const parcelBoxes: Rect2D[] = layout.parcels.map((p) => {
      const topH = parcelMaxH.get(p.id) || 0.5;
      const pts = [
        bridge.projectWorld(p.x0, 0, p.z0),
        bridge.projectWorld(p.x1, 0, p.z0),
        bridge.projectWorld(p.x1, 0, p.z1),
        bridge.projectWorld(p.x0, 0, p.z1),
        bridge.projectWorld((p.x0 + p.x1) * 0.5, topH, (p.z0 + p.z1) * 0.5),
      ];
      return {
        x0: Math.min(...pts.map((pt) => pt.x)) - 6,
        y0: Math.min(...pts.map((pt) => pt.y)) - 8,
        x1: Math.max(...pts.map((pt) => pt.x)) + 6,
        y1: Math.max(...pts.map((pt) => pt.y)) + 6,
      };
    });

    for (const c of candidates) {
      if (placedRim.length >= maxRim) break;
      if (c.p.tier !== 'ribbon' && c.rad < layout.radius * 0.58) continue;

      // Push label outward from projected city center until it clears the parcel perimeter
      const vx = c.pt.x - cityCenterScreen.x;
      const vy = c.pt.y - cityCenterScreen.y;
      const vLen = Math.hypot(vx, vy) || 1;
      const ux = vx / vLen;
      const uy = vy / vLen;
      const tw = ctx.measureText(c.p.code).width + 10;

      let chosen: { lx: number; ly: number; box: Rect2D } | null = null;
      for (const distPush of [30, 44, 58]) {
        const lx = c.pt.x + ux * distPush;
        const ly = c.pt.y + uy * distPush;
        if (lx < 46 || lx > w - 46 || ly < 66 || ly > h - 28) continue;
        const box: Rect2D = { x0: lx - tw * 0.5, y0: ly - 7, x1: lx + tw * 0.5, y1: ly + 7 };
        if (avoidBoxes.some((b) => overlapsBox(box, b))) continue;
        if (placedRim.some((b) => overlapsBox(box, b))) continue;
        if (parcelBoxes.some((b) => overlapsBox(box, b))) continue;
        chosen = { lx, ly, box };
        break;
      }
      if (!chosen) continue;

      ctx.lineWidth = 2.8;
      ctx.strokeStyle = rimHalo;
      ctx.strokeText(c.p.code, chosen.lx, chosen.ly);
      ctx.fillStyle = rimInk;
      ctx.fillText(c.p.code, chosen.lx, chosen.ly);
      placedRim.push(chosen.box);
    }
    ctx.restore();
  }

  // ── 2. Top 4–5 Liang-Barsky Zero-Piercing Sky Callouts + Selected Tower Dissection ──
  const topLandmarks: OrganicNode[] = [];
  const usedIds = new Set<string>();

  if (selectedId) {
    const sel = layout.nodes.find((n) => n.id === selectedId);
    if (sel) {
      topLandmarks.push(sel);
      usedIds.add(sel.id);
    }
  }

  const maxCallouts = w < 540 ? 2 : 5;
  const ranked = layout.nodes
    .slice()
    .sort((a, b) => (b.isLandmark ? 1e9 : 0) + b.prodSloc + b.testSloc - ((a.isLandmark ? 1e9 : 0) + a.prodSloc + a.testSloc));

  for (const n of ranked) {
    if (topLandmarks.length >= maxCallouts) break;
    if (usedIds.has(n.id)) continue;
    if (bridge.getBuildingCurrentHeight(n.id) <= 0.08) continue;
    topLandmarks.push(n);
    usedIds.add(n.id);
  }

  interface CalloutCand {
    node: OrganicNode;
    x: number;
    y: number;
    facadeRightX: number;
    facadeLeftX: number;
    facadeMidY: number;
    isSelected: boolean;
    text: string;
  }

  const cands: CalloutCand[] = [];
  for (const n of topLandmarks) {
    const curH = bridge.getBuildingCurrentHeight(n.id);
    const isSel = n.id === selectedId;
    const topPt = bridge.projectWorld(n.wx, Math.max(0.25, curH) + (isSel ? 0.36 : 0.04), n.wz);
    const midL = bridge.projectWorld(n.wx - n.hw, Math.max(0.2, curH) * 0.56, n.wz + n.hd);
    const midR = bridge.projectWorld(n.wx + n.hw, Math.max(0.2, curH) * 0.56, n.wz - n.hd);

    if (topPt.x < 16 || topPt.x > w - 16 || topPt.y < 14 || topPt.y > h - 18) continue;

    const totalF = n.prodFiles + n.testFiles;
    const text = isSel ? `${n.label} · ${totalF}F` : n.label;
    cands.push({
      node: n,
      x: topPt.x,
      y: topPt.y,
      facadeRightX: Math.max(midL.x, midR.x) + 4,
      facadeLeftX: Math.min(midL.x, midR.x) - 4,
      facadeMidY: (midL.y + midR.y) * 0.5,
      isSelected: isSel,
      text,
    });
  }

  cands.sort((a, b) => (a.isSelected ? -1e6 : 0) - (b.isSelected ? -1e6 : 0) + (a.y - b.y));

  ctx.save();
  ctx.font = '500 10px "JetBrains Mono", Consolas, monospace';
  const lineInk = dark ? 'rgba(176, 196, 212, 0.52)' : 'rgba(66, 72, 76, 0.46)';
  const textInk = dark ? '#dce5ef' : '#262d32';
  const paperHalo = dark ? 'rgba(16, 20, 25, 0.90)' : 'rgba(241, 238, 232, 0.90)';
  const dotInk = dark ? '#ef846e' : '#b83c24';

  const hudBoxes: Rect2D[] =
    w >= 720
      ? [
          { x0: 0, y0: 0, x1: 270, y1: 112 },
          { x0: w - 460, y0: 0, x1: w, y1: 58 },
          { x0: 0, y0: h - 195, x1: 255, y1: h },
        ]
      : [{ x0: 0, y0: 0, x1: w, y1: 24 }];

  const placedCallouts: Array<{
    c: CalloutCand;
    rx: number;
    ly: number;
    ruleW: number;
    box: Rect2D;
    segs: Array<[number, number, number, number]>;
  }> = [];

  // Compute highest skyline peak in screen space so overview callouts float cleanly in the clear sky above the city!
  let skylineTopY = h * 0.42;
  for (const n of layout.nodes) {
    const ch = bridge.getBuildingCurrentHeight(n.id);
    if (ch <= 0.1) continue;
    const tp = bridge.projectWorld(n.wx, ch, n.wz);
    if (tp.x >= 0 && tp.x <= w && tp.y >= 20 && tp.y < skylineTopY) {
      skylineTopY = tp.y;
    }
  }

  const minSkyLy = w >= 720 ? 64 : 36;
  const maxSkyLy =
    zoom > 1.35
      ? Math.min(h * 0.46, 260)
      : Math.max(minSkyLy + 42, Math.min(h * 0.36, skylineTopY + 12));

  for (const c of cands) {
    const tw = ctx.measureText(c.text).width;
    const ruleW = Math.max(46, tw + (c.isSelected ? 16 : 10));
    const dxOffsets = [0, 34, -34, 72, -72, 116, -116, 165, -165];
    const upperCap = c.isSelected ? Math.min(h * 0.48, c.y - 18) : Math.min(maxSkyLy, c.y - 24);
    const startLy = Math.min(upperCap, Math.max(minSkyLy, Math.min(skylineTopY - 10, c.y - 38)));
    const candidateYs: number[] = [];
    for (let y = startLy; y >= minSkyLy; y -= 22) candidateYs.push(y);
    for (let y = startLy + 22; y <= upperCap; y += 22) candidateYs.push(y);

    let best: (typeof placedCallouts)[number] | null = null;
    let bestCost = Infinity;

    for (const dx of dxOffsets) {
      const rx = Math.max(12, Math.min(w - ruleW - 12, c.x + dx - ruleW * 0.5));
      const anchorX = dx === 0 ? Math.max(rx + 6, Math.min(rx + ruleW - 6, c.x)) : rx + ruleW * 0.5;

      for (const ly of candidateYs) {
        if (ly > c.y - 14) continue;
        const padBox: Rect2D = { x0: rx - 6, y0: ly - 17, x1: rx + ruleW + 6, y1: ly + 4 };
        const tightBox: Rect2D = { x0: rx - 2, y0: ly - 16, x1: rx + ruleW + 2, y1: ly + 2 };

        if (hudBoxes.some((hb) => overlapsBox(padBox, hb))) continue;
        if (placedCallouts.some((pl) => overlapsBox(padBox, pl.box))) continue;

        let pierced = false;
        for (const pl of placedCallouts) {
          for (const [sx1, sy1, sx2, sy2] of pl.segs) {
            if (segIntersectsRect(sx1, sy1, sx2, sy2, tightBox)) {
              pierced = true;
              break;
            }
          }
          if (pierced) break;
        }
        if (pierced) continue;

        for (const elbowAtTop of [false, true]) {
          if (Math.abs(anchorX - c.x) <= 2 && elbowAtTop) continue;
          const segs = buildLeaderSegs(c.x, c.y, anchorX, ly, elbowAtTop);

          let piercesOther = false;
          for (const pl of placedCallouts) {
            const pTight: Rect2D = { x0: pl.rx - 2, y0: pl.ly - 16, x1: pl.rx + pl.ruleW + 2, y1: pl.ly + 2 };
            for (const [sx1, sy1, sx2, sy2] of segs) {
              if (segIntersectsRect(sx1, sy1, sx2, sy2, pTight)) {
                piercesOther = true;
                break;
              }
            }
            if (piercesOther) break;
          }
          if (piercesOther) continue;

          const cost = Math.abs(dx) * 1.7 + (maxSkyLy - ly) * 0.85 + (elbowAtTop ? 8 : 0);
          if (cost < bestCost) {
            bestCost = cost;
            best = { c, rx, ly, ruleW, box: padBox, segs };
          }
        }
      }
    }

    if (best) placedCallouts.push(best);
  }

  // Draw leader lines behind labels
  for (const item of placedCallouts) {
    const accent = item.c.isSelected ? dotInk : lineInk;
    ctx.strokeStyle = accent;
    ctx.lineWidth = item.c.isSelected ? 0.95 : 0.72;
    ctx.beginPath();
    for (const [sx1, sy1, sx2, sy2] of item.segs) {
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
    }
    ctx.stroke();

    if (!item.c.isSelected) {
      ctx.fillStyle = item.c.node.inCycle ? dotInk : lineInk;
      ctx.beginPath();
      ctx.arc(item.c.x, item.c.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw text & underline / boxed red badge
  for (const item of placedCallouts) {
    if (item.c.isSelected) {
      const bx = item.rx;
      const by = item.ly - 16;
      const bw = item.ruleW;
      const bh = 16;
      ctx.fillStyle = dark ? 'rgba(26, 20, 22, 0.92)' : 'rgba(249, 245, 239, 0.95)';
      ctx.strokeStyle = dotInk;
      ctx.lineWidth = 0.95;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = dotInk;
      ctx.fillRect(bx, by, 2.5, bh);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = dark ? '#f8d2c6' : '#8a2b1a';
      ctx.fillText(item.c.text, bx + bw * 0.5 + 1, by + bh * 0.5 + 0.5);
    } else {
      ctx.strokeStyle = lineInk;
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.moveTo(item.rx, item.ly);
      ctx.lineTo(item.rx + item.ruleW, item.ly);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = paperHalo;
      ctx.lineJoin = 'round';
      ctx.strokeText(item.c.text, item.rx + item.ruleW * 0.5, item.ly - 2.5);
      ctx.fillStyle = textInk;
      ctx.fillText(item.c.text, item.rx + item.ruleW * 0.5, item.ly - 2.5);
    }
  }

  // Horizontal largest-file leader for selected building
  const selCand = cands.find((c) => c.isSelected);
  if (selCand && w >= 460) {
    const fileBase = selCand.node.topFile.path.split('/').pop() || selCand.node.topFile.path;
    const fText = `${fileBase} · ${selCand.node.topFile.lines.toLocaleString()}L`;
    ctx.font = '500 9.5px "JetBrains Mono", Consolas, monospace';
    const tw = ctx.measureText(fText).width;
    const pillW = tw + 12;
    const pillH = 16;
    const ay = Math.max(68, Math.min(h - 110, selCand.facadeMidY));

    const goRight = selCand.facadeRightX + 34 + pillW < w - 16 && !(ay > h - 305 && selCand.facadeRightX + 34 + pillW > w - 332);
    const goLeft = !goRight && selCand.facadeLeftX - 34 - pillW > 24;
    if (goRight || goLeft) {
      const dir = goRight ? 1 : -1;
      const ax = goRight ? selCand.facadeRightX : selCand.facadeLeftX;
      const armEnd = ax + dir * 28;
      const px = goRight ? armEnd : armEnd - pillW;
      const py = ay - pillH * 0.5;

      ctx.strokeStyle = dark ? 'rgba(182, 202, 214, 0.58)' : 'rgba(68, 76, 80, 0.52)';
      ctx.lineWidth = 0.65;
      ctx.setLineDash([2.2, 2.2]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(armEnd, ay);
      ctx.stroke();
      ctx.setLineDash([]);

      const dmX = ax + dir * 13;
      ctx.fillStyle = dark ? 'rgba(188, 206, 216, 0.72)' : 'rgba(72, 80, 84, 0.68)';
      ctx.beginPath();
      ctx.moveTo(dmX, ay - 2.2);
      ctx.lineTo(dmX + 2.2, ay);
      ctx.lineTo(dmX, ay + 2.2);
      ctx.lineTo(dmX - 2.2, ay);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = dark ? 'rgba(18, 24, 32, 0.90)' : 'rgba(249, 247, 242, 0.92)';
      ctx.strokeStyle = dark ? 'rgba(164, 188, 206, 0.30)' : 'rgba(62, 68, 72, 0.24)';
      ctx.lineWidth = 0.7;
      ctx.fillRect(px, py, pillW, pillH);
      ctx.strokeRect(px, py, pillW, pillH);

      ctx.fillStyle = dark ? '#dce6ef' : '#262d32';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fText, px + pillW * 0.5, py + pillH * 0.5 + 0.5);
    }
  }
  ctx.restore();

  // ── 3. Left-Middle F1–F6 Elevation Scale Ruler ──
  if (w >= 540) {
    ctx.save();
    const rx = 14;
    const baseY = Math.round(h * 0.58);
    const stepY = 12;
    const rulerInk = dark ? 'rgba(166, 186, 204, 0.52)' : 'rgba(72, 78, 82, 0.46)';
    ctx.strokeStyle = rulerInk;
    ctx.fillStyle = rulerInk;
    ctx.lineWidth = 0.7;
    ctx.font = '500 8px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    ctx.beginPath();
    ctx.moveTo(rx, baseY);
    ctx.lineTo(rx, baseY - stepY * 5);
    ctx.stroke();

    for (let i = 0; i < 6; i++) {
      const y = baseY - i * stepY;
      ctx.beginPath();
      ctx.moveTo(rx - 2, y);
      ctx.lineTo(rx + 3.5, y);
      ctx.stroke();
      ctx.fillText(`F${i + 1}`, rx + 6, y + 0.5);
    }
    ctx.restore();
  }

  // ── 4. Bottom-Left Real-Time Organic Minimap + 1:250 Graphic Scale Bar ──
  if (w >= 720) {
    ctx.save();
    const mmW = 100;
    const mmH = 66;
    const mmX = 12;
    const mmY = h - 144;

    ctx.fillStyle = dark ? 'rgba(18, 24, 32, 0.86)' : 'rgba(249, 247, 242, 0.88)';
    ctx.strokeStyle = dark ? 'rgba(164, 188, 206, 0.24)' : 'rgba(56, 60, 62, 0.22)';
    ctx.lineWidth = 0.85;
    ctx.fillRect(mmX, mmY, mmW, mmH);
    ctx.strokeRect(mmX, mmY, mmW, mmH);

    // Map organic parcel coordinates into minimap box
    const pad = 7;
    const sc = Math.min((mmW - pad * 2) / Math.max(1, layout.spanX), (mmH - pad * 2) / Math.max(1, layout.spanZ));
    const cx = mmX + mmW * 0.5 - ((layout.minX + layout.maxX) * 0.5) * sc;
    const cz = mmY + mmH * 0.5 - ((layout.minZ + layout.maxZ) * 0.5) * sc;

    for (const p of layout.parcels) {
      const px = cx + p.x0 * sc;
      const pz = cz + p.z0 * sc;
      const pw = Math.max(2, (p.x1 - p.x0) * sc);
      const pd = Math.max(2, (p.z1 - p.z0) * sc);
      const isDoc = p.dominantLang === 'doc' || p.dominantLang === 'js';
      ctx.fillStyle = isDoc
        ? dark ? 'rgba(184, 158, 138, 0.36)' : 'rgba(196, 176, 158, 0.50)'
        : p.tier === 'cbd'
          ? dark ? 'rgba(102, 176, 178, 0.44)' : 'rgba(116, 164, 166, 0.50)'
          : dark ? 'rgba(92, 148, 156, 0.28)' : 'rgba(136, 174, 176, 0.36)';
      ctx.strokeStyle = dark ? 'rgba(140, 182, 192, 0.42)' : 'rgba(56, 78, 84, 0.36)';
      ctx.lineWidth = 0.55;
      ctx.fillRect(px, pz, pw, pd);
      ctx.strokeRect(px, pz, pw, pd);
    }

    // Live rotated 3D camera viewport frustum projected onto XZ ground plane!
    const quad = bridge.getViewportGroundQuad();
    if (quad.length === 4) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(mmX + 1, mmY + 1, mmW - 2, mmH - 2);
      ctx.clip();
      ctx.strokeStyle = dark ? 'rgba(220, 232, 242, 0.72)' : 'rgba(34, 42, 46, 0.62)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      quad.forEach((pt, idx) => {
        const sx = cx + pt.wx * sc;
        const sz = cz + pt.wz * sc;
        if (idx === 0) ctx.moveTo(sx, sz);
        else ctx.lineTo(sx, sz);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Tiny compass angle badge in top-right of minimap when orbited away from default 45°
    const normAz = (((Math.round(azimuthDeg) % 360) + 360) % 360);
    if (Math.abs(normAz - 45) > 2) {
      ctx.font = '600 7.5px "JetBrains Mono", Consolas, monospace';
      ctx.fillStyle = dark ? 'rgba(176, 212, 218, 0.85)' : 'rgba(52, 92, 94, 0.85)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(`${normAz}°`, mmX + mmW - 3.5, mmY + 3);
    }

    // 1:250 Architectural Graphic Scale Bar cleanly to the right of Minimap
    const sbX = mmX + mmW + 10;
    const sbY = mmY + mmH - 7;
    const scaleRatio = Math.max(50, Math.round(250 / Math.max(0.5, zoom)));
    const totalSloc = repo.totals.prodSloc + repo.totals.testSloc;
    const locUnit = totalSloc > 800_000 ? '10K LOC' : totalSloc > 150_000 ? '5K LOC' : '1K LOC';
    const sbInk = dark ? 'rgba(182, 198, 212, 0.72)' : 'rgba(54, 60, 64, 0.72)';

    ctx.font = '600 8.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = sbInk;
    ctx.strokeStyle = sbInk;
    ctx.lineWidth = 0.8;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`1:${scaleRatio}`, sbX, sbY);

    const barX = sbX + 34;
    const barW = 46;
    ctx.beginPath();
    ctx.moveTo(barX, sbY + 2);
    ctx.lineTo(barX + barW, sbY + 2);
    for (let i = 0; i <= 4; i++) {
      const tx = barX + (barW * i) / 4;
      ctx.moveTo(tx, sbY + 2);
      ctx.lineTo(tx, sbY - (i === 0 || i === 4 ? 3.5 : 1.8));
    }
    ctx.stroke();
    ctx.fillText(locUnit, barX + barW + 5, sbY);
    ctx.restore();
  }
}
