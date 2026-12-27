/**
 * Interactive True-3D Orthographic Code City Orchestrator (v4).
 *
 * - Dynamically loads Three.js (`await import('./code-city/three-renderer')`) strictly on client mount
 *   so non-CodeCity pages pay 0 extra bundle bytes.
 * - Combines non-rectangular organic urban layout (`organic-layout.ts`),
 *   Three.js orthographic pen-and-watercolor WebGL engine (`three-renderer.ts`),
 *   and synced 2D drafting HUD overlay (`hud-overlay.ts`).
 * - Supports true 360° free Drag Orbit (azimuth unbounded + polar elevation 24°–62°),
 *   bounded pan (`clampPan`), 0.55×–4.0× zoom, exact 3D Raycaster picking,
 *   Exclude Tests smooth height drop + 3D cool-slate dashed blueprint cages,
 *   Highlight Cycles SCC spotlight + animated 3D flow beads, and light/dark theme sync.
 */

import { computeOrganicLayout, decodeRepo, LANG_DISPLAY } from './code-city/organic-layout';
import { drawHudOverlay, type HudProjectionBridge } from './code-city/hud-overlay';
import type { ThreeCodeCityRenderer } from './code-city/three-renderer';
import type { CodeCityDataset, CodeCityInstanceApi, DecodedRepo, OrganicLayout } from './code-city/types';

export type { CodeCityDataset, CodeCityInstanceApi } from './code-city/types';

const DEFAULT_AZIMUTH = Math.PI / 4; // 45° classic isometric architectural view
const DEFAULT_ELEVATION = (34 * Math.PI) / 180; // 34° above ground plane
const MIN_ELEVATION = (24 * Math.PI) / 180;
const MAX_ELEVATION = (62 * Math.PI) / 180;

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

const paperDataUrlCache: Partial<Record<'light' | 'dark', string>> = {};

/**
 * Generates an offscreen tileable Arches cold-pressed watercolor paper background URL once per theme
 * (calibrated to sampled VibeMap paper #f1eee8 light / #101419 dark).
 */
function getPaperBgUrl(dark: boolean): string {
  const key = dark ? 'dark' : 'light';
  if (paperDataUrlCache[key]) return paperDataUrlCache[key]!;

  const tile = document.createElement('canvas');
  tile.width = 256;
  tile.height = 256;
  const g = tile.getContext('2d');
  if (!g) return '';

  g.fillStyle = dark ? '#101419' : '#f1eee8';
  g.fillRect(0, 0, 256, 256);

  let s = dark ? 13379 : 42069;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const img = g.getImageData(0, 0, 256, 256);
  const d = img.data;
  const baseR = dark ? 16 : 241;
  const baseG = dark ? 20 : 238;
  const baseB = dark ? 25 : 232;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() + rand() - 1) * (dark ? 4.0 : 5.0);
    d[i] = Math.max(0, Math.min(255, baseR + n));
    d[i + 1] = Math.max(0, Math.min(255, baseG + n * 0.97));
    d[i + 2] = Math.max(0, Math.min(255, baseB + n * 0.92));
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);

  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const len = 1.6 + rand() * 4.6;
    const ang = rand() * Math.PI;
    g.strokeStyle = dark
      ? rand() > 0.5
        ? 'rgba(156, 184, 204, 0.025)'
        : 'rgba(0, 0, 0, 0.055)'
      : rand() > 0.5
        ? 'rgba(164, 156, 142, 0.058)'
        : 'rgba(255, 254, 250, 0.14)';
    g.lineWidth = 0.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }

  const url = tile.toDataURL('image/png');
  paperDataUrlCache[key] = url;
  return url;
}

export function mountCodeCity(root: HTMLElement, rawData: CodeCityDataset): CodeCityInstanceApi | null {
  const en = root.dataset.iccLang === 'en';
  const stageEl = root.querySelector<HTMLElement>('[data-icc-stage]');
  const webglCanvas = root.querySelector<HTMLCanvasElement>('[data-icc-canvas]');
  const hudCanvas = root.querySelector<HTMLCanvasElement>('[data-icc-hud]');
  const fallbackEl = root.querySelector<HTMLElement>('[data-icc-fallback]');
  if (!stageEl || !webglCanvas || !hudCanvas) return null;
  const hudCtx = hudCanvas.getContext('2d');
  if (!hudCtx) return null;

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
    orbitMode: false,
    fullscreen: false,
    testFactor: 1,
    zoom: 1,
    azimuth: DEFAULT_AZIMUTH,
    elevation: DEFAULT_ELEVATION,
    panX: 0,
    panY: 0,
    hoverId: null as string | null,
    selectedId: null as string | null,
    layout: null as OrganicLayout | null,
    width: 820,
    height: 580,
    destroyed: false,
    webglReady: false,
    rendererMode: 'webgl-3d' as 'webgl-3d' | 'fallback-2d',
    inViewport: true,
    animRaf: 0,
    pulseRaf: 0,
  };

  let renderer3d: ThreeCodeCityRenderer | null = null;
  let lastPaperTheme: 'light' | 'dark' | null = null;

  function isVisible(): boolean {
    return !state.destroyed && root.offsetParent !== null && stageEl!.clientWidth > 0;
  }

  function getRepo(): DecodedRepo {
    return decodedRepos.get(state.repoId) || decodedRepos.values().next().value!;
  }

  function applyPaperTexture(): void {
    const dark = isDark();
    const key = dark ? 'dark' : 'light';
    if (lastPaperTheme === key) return;
    lastPaperTheme = key;
    const url = getPaperBgUrl(dark);
    if (url) {
      stageEl!.style.backgroundImage = `url(${url})`;
      stageEl!.style.backgroundSize = '256px 256px';
    }
  }

  function panBounds(): { maxPanX: number; maxPanY: number } {
    return {
      maxPanX: Math.max(state.width * 0.46, state.width * 0.46 * state.zoom),
      maxPanY: Math.max(state.height * 0.46, state.height * 0.46 * state.zoom),
    };
  }

  function clampPan(): void {
    const { maxPanX, maxPanY } = panBounds();
    state.panX = Math.max(-maxPanX, Math.min(maxPanX, state.panX));
    state.panY = Math.max(-maxPanY, Math.min(maxPanY, state.panY));
    webglCanvas!.classList.toggle('is-touch-pan', state.zoom > 1.001 || state.orbitMode);
  }

  function renderFrame(timeMs = performance.now()): void {
    if (state.destroyed || !isVisible() || !state.layout) return;
    applyPaperTexture();

    const dark = isDark();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = state.width;
    const h = state.height;

    if (hudCanvas!.width !== Math.round(w * dpr) || hudCanvas!.height !== Math.round(h * dpr)) {
      hudCanvas!.width = Math.round(w * dpr);
      hudCanvas!.height = Math.round(h * dpr);
    }

    if (renderer3d && renderer3d.isHealthy()) {
      renderer3d.render(
        {
          azimuth: state.azimuth,
          elevation: state.elevation,
          zoom: state.zoom,
          panX: state.panX,
          panY: state.panY,
        },
        {
          dark,
          excludeTests: state.excludeTests,
          highlightCycles: state.highlightCycles,
          testFactor: state.testFactor,
          selectedId: state.selectedId,
          hoverId: state.hoverId,
          timeSec: timeMs * 0.001,
        }
      );

      const bridge: HudProjectionBridge = {
        projectWorld: (wx, wy, wz) => renderer3d!.projectWorld(wx, wy, wz),
        getViewportGroundQuad: () => renderer3d!.getViewportGroundQuad(),
        getBuildingCurrentHeight: (id) => renderer3d!.getBuildingCurrentHeight(id),
      };

      hudCtx!.save();
      hudCtx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawHudOverlay({
        ctx: hudCtx!,
        w,
        h,
        repo: getRepo(),
        layout: state.layout,
        bridge,
        dark,
        zoom: state.zoom,
        azimuthDeg: (state.azimuth * 180) / Math.PI,
        selectedId: state.selectedId,
        excludeTests: state.excludeTests,
      });
      hudCtx!.restore();
    }
  }

  function syncPulseLoop(): void {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const repo = getRepo();
    const shouldPulse =
      !reduced &&
      state.webglReady &&
      state.inViewport &&
      isVisible() &&
      state.highlightCycles &&
      repo.cycleEdges.length > 0;

    if (shouldPulse && !state.pulseRaf) {
      const tick = (now: number) => {
        if (state.destroyed || !state.highlightCycles || !state.inViewport || !isVisible()) {
          state.pulseRaf = 0;
          return;
        }
        renderFrame(now);
        state.pulseRaf = requestAnimationFrame(tick);
      };
      state.pulseRaf = requestAnimationFrame(tick);
    } else if (!shouldPulse && state.pulseRaf) {
      cancelAnimationFrame(state.pulseRaf);
      state.pulseRaf = 0;
    }
  }

  function animateTestFactor(target: number): void {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !isVisible()) {
      state.testFactor = target;
      renderFrame();
      return;
    }
    const startVal = state.testFactor;
    const t0 = performance.now();
    const dur = 420;
    if (state.animRaf) cancelAnimationFrame(state.animRaf);
    const step = (now: number) => {
      if (!isVisible()) {
        state.testFactor = target;
        state.animRaf = 0;
        return;
      }
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      state.testFactor = startVal + (target - startVal) * ease;
      renderFrame(now);
      if (p < 1) state.animRaf = requestAnimationFrame(step);
      else state.animRaf = 0;
    };
    state.animRaf = requestAnimationFrame(step);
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
        readoutEl.innerHTML = `<strong>${fmtK(repo.totals.prodSloc)}</strong> SLOC <span class="icc-delta">−${dropPct}%</span>`;
      } else {
        readoutEl.innerHTML = `<strong>${fmtK(totalSloc)}</strong> SLOC`;
      }
    }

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

    if (legendEl) {
      const legParts: string[] = [];
      if (state.excludeTests) {
        legParts.push(
          `<span class="icc-leg-item" data-icc-leg="ghost"><i class="icc-sw icc-sw-ghost"></i>${state.en ? 'Excluded tests' : '已剔除测试虚线笼'}</span>`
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

  function setToggle(kind: 'excludeTests' | 'highlightCycles' | 'orbitMode', val: boolean): void {
    state[kind] = val;
    const btn = root.querySelector<HTMLButtonElement>(`[data-icc-toggle="${kind}"]`);
    btn?.setAttribute('aria-pressed', String(val));
    if (kind === 'orbitMode') {
      webglCanvas!.classList.toggle('is-orbit', val);
      clampPan();
      renderFrame();
      return;
    }
    if (kind === 'excludeTests') animateTestFactor(val ? 0 : 1);
    updateChrome();
    syncPulseLoop();
    if (kind !== 'excludeTests') renderFrame();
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
    state.azimuth = DEFAULT_AZIMUTH;
    state.elevation = DEFAULT_ELEVATION;
    state.panX = 0;
    state.panY = 0;
    clampPan();
    updateZoomReadout();
    renderFrame();
  }

  function selectRepo(id: string): void {
    if (!decodedRepos.has(id)) return;
    state.repoId = id;
    state.selectedId = null;
    state.hoverId = null;
    state.zoom = 1;
    state.azimuth = DEFAULT_AZIMUTH;
    state.elevation = DEFAULT_ELEVATION;
    state.panX = 0;
    state.panY = 0;
    clampPan();
    const repo = getRepo();
    state.layout = computeOrganicLayout(repo);
    if (renderer3d && renderer3d.isHealthy()) {
      renderer3d.loadRepo(repo, state.layout, isDark());
    }
    updateChrome();
    syncPulseLoop();
    renderFrame();
  }

  function pickAtClient(clientX: number, clientY: number): string | null {
    if (!renderer3d || !renderer3d.isHealthy()) return null;
    const rect = webglCanvas!.getBoundingClientRect();
    return renderer3d.pickAt(clientX - rect.left, clientY - rect.top);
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
      const k = tog.dataset.iccToggle as 'excludeTests' | 'highlightCycles' | 'orbitMode';
      setToggle(k, !state[k]);
      return;
    }
    const zbtn = target.closest<HTMLButtonElement>('[data-icc-zoom]');
    if (zbtn) {
      const act = zbtn.dataset.iccZoom;
      if (act === 'in') state.zoom = Math.min(4.0, state.zoom * 1.24);
      else if (act === 'out') state.zoom = Math.max(0.55, state.zoom / 1.24);
      else {
        resetView();
        return;
      }
      clampPan();
      updateZoomReadout();
      renderFrame();
      return;
    }
    if (target.closest('[data-icc-fullscreen]')) {
      setFullscreen(!state.fullscreen);
      return;
    }
    if (target.closest('[data-icc-close]')) {
      state.selectedId = null;
      renderDetail();
      renderFrame();
    }
  };

  let drag: {
    mode: 'orbit' | 'pan' | 'none';
    sx: number;
    sy: number;
    px: number;
    py: number;
    az0: number;
    el0: number;
    moved: boolean;
    button: number;
  } | null = null;

  const onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  const onPointerDown = (e: PointerEvent) => {
    const isRight = e.pointerType === 'mouse' && e.button === 2;
    const isLeft = e.pointerType !== 'mouse' || e.button === 0;
    if (!isRight && !isLeft) return;

    const wantOrbit = isRight || e.shiftKey || state.orbitMode;
    const touchAllowed = e.pointerType !== 'touch' || state.zoom > 1.001 || state.orbitMode;
    const mode: 'orbit' | 'pan' | 'none' = !touchAllowed ? 'none' : wantOrbit ? 'orbit' : 'pan';

    drag = {
      mode,
      sx: e.clientX,
      sy: e.clientY,
      px: state.panX,
      py: state.panY,
      az0: state.azimuth,
      el0: state.elevation,
      moved: false,
      button: e.button,
    };
    if (mode !== 'none') {
      webglCanvas!.classList.add('is-dragging');
      try {
        webglCanvas!.setPointerCapture(e.pointerId);
      } catch (_) {}
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (drag) {
      const dx = e.clientX - drag.sx;
      const dy = e.clientY - drag.sy;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      if (drag.mode === 'orbit') {
        // Silky unbounded 360° azimuth orbit + 24°–62° polar tilt
        state.azimuth = drag.az0 - dx * 0.0075;
        state.elevation = Math.max(MIN_ELEVATION, Math.min(MAX_ELEVATION, drag.el0 + dy * 0.0055));
        renderFrame();
      } else if (drag.mode === 'pan') {
        state.panX = drag.px + dx;
        state.panY = drag.py + dy;
        clampPan();
        renderFrame();
      }
      return;
    }
    if (e.pointerType !== 'mouse') return;
    const hit = pickAtClient(e.clientX, e.clientY);
    if (hit !== state.hoverId) {
      state.hoverId = hit;
      webglCanvas!.classList.toggle('is-hover', Boolean(hit));
      renderFrame();
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!drag) return;
    const wasMoved = drag.moved;
    const wasRight = drag.button === 2;
    drag = null;
    webglCanvas!.classList.remove('is-dragging');
    if (!wasMoved && !wasRight) {
      const hit = pickAtClient(e.clientX, e.clientY);
      state.selectedId = hit;
      renderDetail();
      renderFrame();
    }
  };

  const onPointerCancel = () => {
    drag = null;
    webglCanvas!.classList.remove('is-dragging');
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const rect = webglCanvas!.getBoundingClientRect();
    const mx = e.clientX - rect.left - state.width * 0.5;
    const my = e.clientY - rect.top - state.height * 0.5;
    const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
    const nextZoom = Math.max(0.55, Math.min(4.0, state.zoom * factor));
    const ratio = nextZoom / state.zoom;
    state.panX = mx - (mx - state.panX) * ratio;
    state.panY = my - (my - state.panY) * ratio;
    state.zoom = nextZoom;
    clampPan();
    updateZoomReadout();
    renderFrame();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    const repo = getRepo();
    if (e.key === 'Escape') {
      if (state.selectedId) {
        e.stopPropagation();
        state.selectedId = null;
        renderDetail();
        renderFrame();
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
    } else if (key === 'o') {
      e.preventDefault();
      setToggle('orbitMode', !state.orbitMode);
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
      renderFrame();
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      state.zoom = Math.min(4.0, state.zoom * 1.24);
      clampPan();
      updateZoomReadout();
      renderFrame();
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      state.zoom = Math.max(0.55, state.zoom / 1.24);
      clampPan();
      updateZoomReadout();
      renderFrame();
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
    const h = Math.round(webglCanvas!.clientHeight || (w < 540 ? 390 : 580));
    if (w > 0 && h > 0) {
      state.width = w;
      state.height = h;
      clampPan();
      renderer3d?.setSize(w, h);
      renderFrame();
    }
  };

  root.addEventListener('click', onRootClick);
  webglCanvas.addEventListener('contextmenu', onContextMenu);
  webglCanvas.addEventListener('pointerdown', onPointerDown);
  webglCanvas.addEventListener('pointermove', onPointerMove);
  webglCanvas.addEventListener('pointerup', onPointerUp);
  webglCanvas.addEventListener('pointercancel', onPointerCancel);
  webglCanvas.addEventListener('wheel', onWheel, { passive: false });
  webglCanvas.addEventListener('keydown', onKeyDown);
  window.addEventListener('keydown', onGlobalKeyDown);
  window.addEventListener('resize', resize);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(stageEl);

  const io =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            state.inViewport = entries.some((enItem) => enItem.isIntersecting);
            syncPulseLoop();
            if (state.inViewport) renderFrame();
          },
          { threshold: 0.05 }
        )
      : null;
  io?.observe(stageEl);

  // Prepare initial layout & chrome immediately while Three.js async chunk loads
  state.layout = computeOrganicLayout(getRepo());
  updateChrome();
  applyPaperTexture();

  // Dynamically import Three.js 3D orthographic renderer (0 bytes on other 60 pages!)
  void (async () => {
    try {
      const { ThreeCodeCityRenderer } = await import('./code-city/three-renderer');
      if (state.destroyed) return;
      renderer3d = new ThreeCodeCityRenderer(webglCanvas, () => {
        state.webglReady = false;
        if (fallbackEl) fallbackEl.hidden = false;
      });
      state.webglReady = renderer3d.isHealthy();
      state.rendererMode = 'webgl-3d';
      if (fallbackEl) fallbackEl.hidden = true;

      const w = Math.round(stageEl.clientWidth || 820);
      const h = Math.round(webglCanvas.clientHeight || (w < 540 ? 390 : 580));
      state.width = w;
      state.height = h;
      renderer3d.setSize(w, h);
      if (state.layout) {
        renderer3d.loadRepo(getRepo(), state.layout, isDark());
      }
      renderFrame();
      syncPulseLoop();
    } catch (_) {
      state.webglReady = false;
      state.rendererMode = 'fallback-2d';
      if (fallbackEl) fallbackEl.hidden = false;
    }
  })();

  const destroy = () => {
    state.destroyed = true;
    if (state.animRaf) cancelAnimationFrame(state.animRaf);
    if (state.pulseRaf) cancelAnimationFrame(state.pulseRaf);
    if (state.fullscreen) document.documentElement.classList.remove('icc-lock-scroll');
    ro?.disconnect();
    io?.disconnect();
    renderer3d?.destroy();
    renderer3d = null;
    root.removeEventListener('click', onRootClick);
    webglCanvas.removeEventListener('contextmenu', onContextMenu);
    webglCanvas.removeEventListener('pointerdown', onPointerDown);
    webglCanvas.removeEventListener('pointermove', onPointerMove);
    webglCanvas.removeEventListener('pointerup', onPointerUp);
    webglCanvas.removeEventListener('pointercancel', onPointerCancel);
    webglCanvas.removeEventListener('wheel', onWheel);
    webglCanvas.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keydown', onGlobalKeyDown);
    window.removeEventListener('resize', resize);
  };

  const api: CodeCityInstanceApi = {
    lang: state.en ? 'en' : 'zh',
    isVisible,
    resize,
    redraw: () => {
      lastPaperTheme = null;
      updateChrome();
      renderFrame();
    },
    destroy,
    getState: () => {
      const bounds = panBounds();
      const metrics = renderer3d?.isHealthy()
        ? renderer3d.collectMetrics()
        : { renderedHeights: {}, hitPoints: [] };
      return {
        repoId: state.repoId,
        rendererMode: state.rendererMode,
        webglReady: Boolean(state.webglReady && renderer3d?.isHealthy()),
        excludeTests: state.excludeTests,
        highlightCycles: state.highlightCycles,
        orbitMode: state.orbitMode,
        fullscreen: state.fullscreen,
        testFactor: state.testFactor,
        zoom: Math.round(state.zoom * 1000) / 1000,
        azimuthDeg: Math.round(((state.azimuth * 180) / Math.PI) * 10) / 10,
        elevationDeg: Math.round(((state.elevation * 180) / Math.PI) * 10) / 10,
        panX: Math.round(state.panX * 10) / 10,
        panY: Math.round(state.panY * 10) / 10,
        maxPanX: Math.round(bounds.maxPanX * 10) / 10,
        maxPanY: Math.round(bounds.maxPanY * 10) / 10,
        selectedId: state.selectedId,
        renderedHeights: metrics.renderedHeights,
        hitPoints: metrics.hitPoints,
      };
    },
    selectBuilding: (id: string | null) => {
      state.selectedId = id;
      renderDetail();
      renderFrame();
    },
    setCameraAngles: (azimuthDeg: number, elevationDeg?: number) => {
      state.azimuth = (azimuthDeg * Math.PI) / 180;
      if (typeof elevationDeg === 'number') {
        state.elevation = Math.max(MIN_ELEVATION, Math.min(MAX_ELEVATION, (elevationDeg * Math.PI) / 180));
      }
      renderFrame();
    },
  };

  (root as any).__iccApi = api;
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
      inst.redraw();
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
