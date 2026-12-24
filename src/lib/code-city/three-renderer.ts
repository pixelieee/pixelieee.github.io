/**
 * Dynamically-loaded True 3D Orthographic Pen-and-Watercolor Renderer (Three.js, v4).
 *
 * Loaded strictly via `await import('./three-renderer')` inside `InteractiveCodeCity`
 * so all other 60 pages pay zero bytes for Three.js.
 *
 * Key architectural principles:
 * - True `THREE.OrthographicCamera` with unbounded 360° azimuth Drag Orbit + 24°–62° polar tilt
 * - Custom GLSL Architectural Pen-and-Watercolor Glass shader (zero plastic specular glare,
 *   watercolor edge pooling, `fwidth()` razor-sharp anti-aliased floor slabs & curtain-wall mullions)
 * - 6 genuine 3D building archetypes (tapered frustum skyscrapers with diagrid bracing & lantern crowns,
 *   stepped composite glass towers, diagrid midrises, cantilevered modernist stacks, pitched pavilions,
 *   and low courtyard skylight blocks)
 * - Crisp 3D technical-pen `EdgesGeometry` outlines, translucent internal structural cores & SCC spines,
 *   soft directional 3D ground cast shadows that scale smoothly with Exclude Tests,
 *   3D cool-slate dashed blueprint wireframe cages on Exclude Tests (zero yellow caps),
 *   delicate micro-vascular 3D Bezier dependency filaments with animated cycle flow beads,
 *   and exact `THREE.Raycaster` picking at any 360° orbit angle.
 */

import * as THREE from 'three';
import type { DecodedRepo, OrganicLayout, OrganicNode } from './types';

export interface CameraState {
  azimuth: number; // radians, unbounded 360°
  elevation: number; // radians above XZ ground plane, clamped [24°, 62°]
  zoom: number; // 0.55 .. 4.0
  panX: number; // screen-space px
  panY: number; // screen-space px
}

export interface ProjectedPt {
  x: number;
  y: number;
  ndcZ: number;
  visible: boolean;
}

export interface RenderFlags {
  dark: boolean;
  excludeTests: boolean;
  highlightCycles: boolean;
  testFactor: number; // 1 = full height, 0 = prod only
  selectedId: string | null;
  hoverId: string | null;
  timeSec: number;
}

interface PaletteTriple {
  light: THREE.Color;
  shade: THREE.Color;
  top: THREE.Color;
  mullion: THREE.Color;
  edge: number;
  core: number;
  alpha: number;
}

const LIGHT_PALETTES: Record<string, PaletteTriple> = {
  ts: {
    light: new THREE.Color('#accfcf'),
    shade: new THREE.Color('#7eaab0'),
    top: new THREE.Color('#d4eae8'),
    mullion: new THREE.Color('#3e5d64'),
    edge: 0x3b535a,
    core: 0x82acb2,
    alpha: 0.30,
  },
  vue: {
    light: new THREE.Color('#9ecbb8'),
    shade: new THREE.Color('#6ea490'),
    top: new THREE.Color('#c8e6da'),
    mullion: new THREE.Color('#345a4c'),
    edge: 0x345247,
    core: 0x72a692,
    alpha: 0.30,
  },
  rs: {
    light: new THREE.Color('#aebfd0'),
    shade: new THREE.Color('#809ab4'),
    top: new THREE.Color('#d2dee8'),
    mullion: new THREE.Color('#3e5062'),
    edge: 0x3d4e60,
    core: 0x869db4,
    alpha: 0.32,
  },
  py: {
    light: new THREE.Color('#a8c4bc'),
    shade: new THREE.Color('#7ca096'),
    top: new THREE.Color('#cfe2dc'),
    mullion: new THREE.Color('#3b5650'),
    edge: 0x3a524c,
    core: 0x80a49a,
    alpha: 0.30,
  },
  js: {
    light: new THREE.Color('#d8cec2'),
    shade: new THREE.Color('#b6aa9c'),
    top: new THREE.Color('#eae2d8'),
    mullion: new THREE.Color('#625950'),
    edge: 0x5c534a,
    core: 0xb0a496,
    alpha: 0.29,
  },
  doc: {
    light: new THREE.Color('#dcd2c6'),
    shade: new THREE.Color('#beb2a4'),
    top: new THREE.Color('#eee6dc'),
    mullion: new THREE.Color('#685e56'),
    edge: 0x625850,
    core: 0xb6aaa0,
    alpha: 0.28,
  },
  other: {
    light: new THREE.Color('#b6c2ca'),
    shade: new THREE.Color('#8c9ca6'),
    top: new THREE.Color('#dae2e8'),
    mullion: new THREE.Color('#48545e'),
    edge: 0x46525c,
    core: 0x92a0aa,
    alpha: 0.30,
  },
};

const DARK_PALETTES: Record<string, PaletteTriple> = {
  ts: {
    light: new THREE.Color('#6ab4b8'),
    shade: new THREE.Color('#3f828a'),
    top: new THREE.Color('#92d2d6'),
    mullion: new THREE.Color('#a8e0e4'),
    edge: 0x8ecad0,
    core: 0x5eaab0,
    alpha: 0.34,
  },
  vue: {
    light: new THREE.Color('#62b294'),
    shade: new THREE.Color('#3a8268'),
    top: new THREE.Color('#8cd4b8'),
    mullion: new THREE.Color('#a2e0c8'),
    edge: 0x84c8ae,
    core: 0x52a486,
    alpha: 0.34,
  },
  rs: {
    light: new THREE.Color('#74a2cc'),
    shade: new THREE.Color('#46729c'),
    top: new THREE.Color('#9ec4e6'),
    mullion: new THREE.Color('#b0d2f0'),
    edge: 0x90b8dc,
    core: 0x6290bc,
    alpha: 0.35,
  },
  py: {
    light: new THREE.Color('#6eae9c'),
    shade: new THREE.Color('#427e6e'),
    top: new THREE.Color('#96cec0'),
    mullion: new THREE.Color('#aadcd0'),
    edge: 0x8cc6b6,
    core: 0x5e9c8c,
    alpha: 0.34,
  },
  js: {
    light: new THREE.Color('#bba68a'),
    shade: new THREE.Color('#8c785e'),
    top: new THREE.Color('#d4c2aa'),
    mullion: new THREE.Color('#decbb2'),
    edge: 0xc2ae94,
    core: 0xa69072,
    alpha: 0.32,
  },
  doc: {
    light: new THREE.Color('#b8a092'),
    shade: new THREE.Color('#8a7266'),
    top: new THREE.Color('#d2beb2'),
    mullion: new THREE.Color('#dcc8bc'),
    edge: 0xbea698,
    core: 0xa2887a,
    alpha: 0.30,
  },
  other: {
    light: new THREE.Color('#869cb2'),
    shade: new THREE.Color('#5a7086'),
    top: new THREE.Color('#aec2d6'),
    mullion: new THREE.Color('#bcd0e4'),
    edge: 0x9cb2c8,
    core: 0x748aa0,
    alpha: 0.33,
  },
};

const GLASS_VERT = /* glsl */ `
attribute float aHeightNorm;
attribute float aWallU;
attribute float aPrism;

varying vec3 vNormalWorld;
varying vec3 vWorldPos;
varying vec3 vLocalPos;
varying float vHeightNorm;
varying float vWallU;
varying float vPrism;

void main() {
  vLocalPos = position;
  vHeightNorm = aHeightNorm;
  vWallU = aWallU;
  vPrism = aPrism;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const GLASS_FRAG = /* glsl */ `
uniform vec3 uLightCol;
uniform vec3 uShadeCol;
uniform vec3 uTopCol;
uniform vec3 uMullionCol;
uniform float uAlpha;
uniform float uDimmed;
uniform float uZoom;
uniform float uDark;
uniform float uCycleTint; // 0 = normal, 1 = vermilion, 2 = amber
uniform float uSelected;
uniform float uHovered;

varying vec3 vNormalWorld;
varying vec3 vWorldPos;
varying vec3 vLocalPos;
varying float vHeightNorm;
varying float vWallU;
varying float vPrism;

void main() {
  vec3 n = normalize(vNormalWorld);
  vec3 sunDir = normalize(vec3(-0.55, 0.84, 0.42));
  vec3 viewDir = normalize(cameraPosition - vWorldPos);

  float isRoof = smoothstep(0.62, 0.88, n.y);
  float sunDot = dot(n, sunDir);
  float sideLight = smoothstep(-0.35, 0.45, sunDot);

  vec3 baseCol = mix(uShadeCol, uLightCol, sideLight);
  baseCol = mix(baseCol, uTopCol, isRoof);

  // Watercolor height wash: subtly airier near crown, richer pigment near ground
  baseCol = mix(baseCol * 0.94, mix(baseCol, uTopCol, 0.45), smoothstep(0.05, 0.95, vHeightNorm));

  // Whisper-soft prismatic architectural glass sheen on tall flagship towers
  if (vPrism > 0.5 && uDimmed < 0.5 && isRoof < 0.5 && uCycleTint < 0.5) {
    float band = smoothstep(0.08, 0.20, vWallU) * (1.0 - smoothstep(0.40, 0.56, vWallU));
    float vFade = smoothstep(0.08, 0.25, vHeightNorm) * (1.0 - smoothstep(0.75, 0.96, vHeightNorm));
    float t = clamp((vWallU - 0.10) / 0.40, 0.0, 1.0);
    vec3 spec = mix(vec3(0.88, 0.54, 0.50), vec3(0.44, 0.78, 0.70), t);
    spec = mix(spec, vec3(0.46, 0.66, 0.86), smoothstep(0.55, 1.0, t));
    baseCol = mix(baseCol, spec, band * vFade * (uDark > 0.5 ? 0.16 : 0.22));
  }

  // Cycle highlighting tints (vermilion for runtime/mixed/internal, amber for Hermes lazy)
  if (uCycleTint > 0.5) {
    vec3 cycLight = uCycleTint > 1.5 ? vec3(0.86, 0.58, 0.26) : vec3(0.84, 0.40, 0.30);
    vec3 cycShade = uCycleTint > 1.5 ? vec3(0.68, 0.40, 0.14) : vec3(0.66, 0.24, 0.18);
    vec3 cycTop = uCycleTint > 1.5 ? vec3(0.94, 0.72, 0.44) : vec3(0.92, 0.56, 0.46);
    vec3 cycCol = mix(mix(cycShade, cycLight, sideLight), cycTop, isRoof);
    baseCol = mix(baseCol, cycCol, 0.82);
  }

  // Subtle hover / selection illumination
  if (uSelected > 0.5) {
    vec3 selAccent = uDark > 0.5 ? vec3(0.92, 0.48, 0.38) : vec3(0.78, 0.30, 0.22);
    baseCol = mix(baseCol, selAccent, 0.22);
  } else if (uHovered > 0.5) {
    baseCol = mix(baseCol, vec3(1.0, 0.99, 0.97), uDark > 0.5 ? 0.14 : 0.22);
  }

  // Watercolor edge pigment pooling (soft Fresnel — zero glossy plastic specular!)
  float fresnel = pow(1.0 - abs(dot(n, viewDir)), 2.2);
  float alpha = uAlpha + fresnel * 0.09;

  // Razor-sharp anti-aliased procedural floor slabs & vertical curtain-wall mullions via fwidth()
  if (isRoof < 0.5 && uDimmed < 0.5) {
    float floorCoord = vWorldPos.y / 0.24;
    float fwY = max(fwidth(floorCoord), 0.0001);
    float floorLine = 1.0 - smoothstep(0.0, fwY * 1.15, abs(fract(floorCoord + 0.5) - 0.5));
    // Attenuate gracefully when lines are sub-pixel at far zoom
    float floorVis = clamp(1.15 - fwY * 1.45, 0.0, 1.0);

    float mulCoord = vWallU * 4.0;
    float fwU = max(fwidth(mulCoord), 0.0001);
    float mulLine = 1.0 - smoothstep(0.0, fwU * 1.15, abs(fract(mulCoord + 0.5) - 0.5));
    float mulVis = clamp(1.10 - fwU * 1.35, 0.0, 1.0);

    float grid = max(floorLine * floorVis * 0.72, mulLine * mulVis * 0.62);
    float mulStrength = (uZoom >= 1.6 ? 0.42 : 0.30) * grid;
    baseCol = mix(baseCol, uMullionCol, mulStrength);
    alpha = min(0.88, alpha + mulStrength * 0.34);
  }

  // Dimmed non-cycle architectural pencil sketch ghost
  if (uDimmed > 0.5) {
    vec3 ghostCol = uDark > 0.5 ? vec3(0.45, 0.54, 0.62) : vec3(0.76, 0.75, 0.72);
    baseCol = mix(baseCol, ghostCol, 0.75);
    alpha = uDark > 0.5 ? 0.065 : 0.075;
  } else if (uCycleTint > 0.5) {
    alpha = min(0.68, alpha + 0.14);
  }

  gl_FragColor = vec4(baseCol, clamp(alpha, 0.04, 0.90));
}
`;

const GRID_VERT = /* glsl */ `
varying vec3 vWorldPos;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const GRID_FRAG = /* glsl */ `
uniform vec3 uLineCol;
uniform float uBaseAlpha;
uniform float uFadeRadius;
varying vec3 vWorldPos;

void main() {
  vec2 coord = vWorldPos.xz / 1.15;
  vec2 fw = max(fwidth(coord), vec2(0.0001));
  vec2 grid = abs(fract(coord - 0.5) - 0.5) / fw;
  float line = 1.0 - min(min(grid.x, grid.y), 1.0);

  // Subtle major 5-unit drafting grid
  vec2 mCoord = vWorldPos.xz / 5.75;
  vec2 mFw = max(fwidth(mCoord), vec2(0.0001));
  vec2 mGrid = abs(fract(mCoord - 0.5) - 0.5) / mFw;
  float mLine = 1.0 - min(min(mGrid.x, mGrid.y), 1.0);

  float dist = length(vWorldPos.xz);
  float radialFade = 1.0 - smoothstep(uFadeRadius * 0.45, uFadeRadius * 1.45, dist);
  float a = max(line * uBaseAlpha, mLine * uBaseAlpha * 1.75) * radialFade;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uLineCol, a);
}
`;

/**
 * Helper to append a tapered 4-sided frustum (or rectangular prism) into flat arrays
 * with exact per-face normals, normalized height, horizontal wall U, and optional diagrid edge segments.
 */
interface GeomBuilder {
  pos: number[];
  norm: number[];
  hNorm: number[];
  wallU: number[];
  prism: number[];
  edges: number[];
}

function createBuilder(): GeomBuilder {
  return { pos: [], norm: [], hNorm: [], wallU: [], prism: [], edges: [] };
}

function pushEdge(b: GeomBuilder, ax: number, ay: number, az: number, bx: number, by: number, bz: number): void {
  b.edges.push(ax, ay, az, bx, by, bz);
}

function pushQuad(
  b: GeomBuilder,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  h0: number,
  h1: number,
  isRoof: boolean,
  prismFlag: number
): void {
  const ux = p1[0] - p0[0];
  const uy = p1[1] - p0[1];
  const uz = p1[2] - p0[2];
  const vx = p3[0] - p0[0];
  const vy = p3[1] - p0[1];
  const vz = p3[2] - p0[2];
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;

  const verts: Array<{ p: [number, number, number]; hn: number; u: number }> = [
    { p: p0, hn: h0, u: 0 },
    { p: p1, hn: h0, u: 1 },
    { p: p2, hn: h1, u: 1 },
    { p: p0, hn: h0, u: 0 },
    { p: p2, hn: h1, u: 1 },
    { p: p3, hn: h1, u: 0 },
  ];
  for (const v of verts) {
    b.pos.push(v.p[0], v.p[1], v.p[2]);
    b.norm.push(nx, ny, nz);
    b.hNorm.push(v.hn);
    b.wallU.push(isRoof ? 0.5 : v.u);
    b.prism.push(prismFlag);
  }
}

function pushTri(
  b: GeomBuilder,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  h0: number,
  h1: number,
  h2: number
): void {
  const ux = p1[0] - p0[0];
  const uy = p1[1] - p0[1];
  const uz = p1[2] - p0[2];
  const vx = p2[0] - p0[0];
  const vy = p2[1] - p0[1];
  const vz = p2[2] - p0[2];
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;

  const list = [
    { p: p0, hn: h0, u: 0 },
    { p: p1, hn: h1, u: 1 },
    { p: p2, hn: h2, u: 0.5 },
  ];
  for (const v of list) {
    b.pos.push(v.p[0], v.p[1], v.p[2]);
    b.norm.push(nx, ny, nz);
    b.hNorm.push(v.hn);
    b.wallU.push(v.u);
    b.prism.push(0);
  }
}

function addFrustumVolume(
  b: GeomBuilder,
  cx: number,
  cz: number,
  bhw: number,
  bhd: number,
  thw: number,
  thd: number,
  y0: number,
  y1: number,
  totalH: number,
  opts: { roof?: boolean; diagrid?: boolean; prism?: boolean } = {}
): void {
  const b0: [number, number, number] = [cx - bhw, y0, cz + bhd]; // front-left (+Z)
  const b1: [number, number, number] = [cx + bhw, y0, cz + bhd]; // front-right
  const b2: [number, number, number] = [cx + bhw, y0, cz - bhd]; // back-right (-Z)
  const b3: [number, number, number] = [cx - bhw, y0, cz - bhd]; // back-left

  const t0: [number, number, number] = [cx - thw, y1, cz + thd];
  const t1: [number, number, number] = [cx + thw, y1, cz + thd];
  const t2: [number, number, number] = [cx + thw, y1, cz - thd];
  const t3: [number, number, number] = [cx - thw, y1, cz - thd];

  const h0 = y0 / Math.max(0.01, totalH);
  const h1 = y1 / Math.max(0.01, totalH);
  const pf = opts.prism ? 1 : 0;

  // 4 outward-facing side faces (CCW from outside)
  pushQuad(b, b0, b1, t1, t0, h0, h1, false, pf); // +Z front
  pushQuad(b, b1, b2, t2, t1, h0, h1, false, 0); // +X right
  pushQuad(b, b2, b3, t3, t2, h0, h1, false, 0); // -Z back
  pushQuad(b, b3, b0, t0, t3, h0, h1, false, pf); // -X left

  if (opts.roof !== false) {
    pushQuad(b, t0, t1, t2, t3, h1, h1, true, 0);
  }

  // Crisp 3D technical-pen outline edges (12 edges of frustum)
  pushEdge(b, ...b0, ...b1);
  pushEdge(b, ...b1, ...b2);
  pushEdge(b, ...b2, ...b3);
  pushEdge(b, ...b3, ...b0);
  pushEdge(b, ...t0, ...t1);
  pushEdge(b, ...t1, ...t2);
  pushEdge(b, ...t2, ...t3);
  pushEdge(b, ...t3, ...t0);
  pushEdge(b, ...b0, ...t0);
  pushEdge(b, ...b1, ...t1);
  pushEdge(b, ...b2, ...t2);
  pushEdge(b, ...b3, ...t3);

  // Architectural diagrid X-bracing on tapered skyscrapers
  if (opts.diagrid && y1 - y0 > 0.7) {
    const bays = Math.max(1, Math.min(3, Math.round((y1 - y0) / 1.15)));
    const lerp3 = (p: [number, number, number], q: [number, number, number], t: number): [number, number, number] => [
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t,
      p[2] + (q[2] - p[2]) * t,
    ];
    for (let i = 0; i < bays; i++) {
      const fa = i / bays;
      const fb = (i + 1) / bays;
      const a0 = lerp3(b0, t0, fa);
      const a1 = lerp3(b1, t1, fa);
      const a2 = lerp3(b2, t2, fa);
      const a3 = lerp3(b3, t3, fa);
      const c0 = lerp3(b0, t0, fb);
      const c1 = lerp3(b1, t1, fb);
      const c2 = lerp3(b2, t2, fb);
      const c3 = lerp3(b3, t3, fb);
      // X-bracing on all 4 facades (visible from every 360° orbit angle!)
      pushEdge(b, ...a0, ...c1);
      pushEdge(b, ...a1, ...c0);
      pushEdge(b, ...a1, ...c2);
      pushEdge(b, ...a2, ...c1);
      pushEdge(b, ...a2, ...c3);
      pushEdge(b, ...a3, ...c2);
      pushEdge(b, ...a3, ...c0);
      pushEdge(b, ...a0, ...c3);
    }
  }
}

function finalizeGeometry(b: GeomBuilder): { meshGeom: THREE.BufferGeometry; edgeGeom: THREE.BufferGeometry } {
  const meshGeom = new THREE.BufferGeometry();
  meshGeom.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  meshGeom.setAttribute('normal', new THREE.Float32BufferAttribute(b.norm, 3));
  meshGeom.setAttribute('aHeightNorm', new THREE.Float32BufferAttribute(b.hNorm, 1));
  meshGeom.setAttribute('aWallU', new THREE.Float32BufferAttribute(b.wallU, 1));
  meshGeom.setAttribute('aPrism', new THREE.Float32BufferAttribute(b.prism, 1));
  meshGeom.computeBoundingSphere();

  const edgeGeom = new THREE.BufferGeometry();
  edgeGeom.setAttribute('position', new THREE.Float32BufferAttribute(b.edges, 3));
  edgeGeom.computeBoundingSphere();
  return { meshGeom, edgeGeom };
}

/**
 * Builds one of 6 genuine 3D architectural archetypes normalized to fullH (y in [0..fullH]).
 */
function buildBuildingGeometry(node: OrganicNode): { meshGeom: THREE.BufferGeometry; edgeGeom: THREE.BufferGeometry } {
  const b = createBuilder();
  const hw = node.hw;
  const hd = node.hd;
  const h = Math.max(0.18, node.fullH);
  const s = node.seed;

  // 1. Tapered Frustum Skyscraper (podium + 18% tapered diagrid shaft + slender glass lantern crown)
  if (node.archetype === 'tapered_frustum' && h >= 1.35) {
    const podH = Math.min(0.75, h * 0.16);
    const hasCrown = h >= 2.5;
    const shaftTop = hasCrown ? h * 0.85 : h;
    const taper = 0.78 - ((s % 6) * 0.015); // top is 70–78% of base width
    const thw = hw * taper;
    const thd = hd * taper;

    addFrustumVolume(b, 0, 0, hw, hd, hw, hd, 0, podH, h, { roof: false });
    addFrustumVolume(b, 0, 0, hw, hd, thw, thd, podH, shaftTop, h, {
      roof: !hasCrown,
      diagrid: true,
      prism: h >= 2.2,
    });
    if (hasCrown) {
      addFrustumVolume(b, 0, 0, thw * 0.88, thd * 0.88, thw * 0.88, thd * 0.88, shaftTop, h, h, { roof: true });
    }
    return finalizeGeometry(b);
  }

  // 2. Stepped Composite Glass Tower (slender main shaft + staggered asymmetric side bays)
  if (node.archetype === 'stepped_composite' && h >= 1.35) {
    const mainW = hw * 0.80;
    const mainD = hd * 0.80;
    addFrustumVolume(b, 0, 0, mainW, mainD, mainW, mainD, 0, h, h, { roof: true, prism: h >= 2.1 });

    // Staggered wing 1
    const w1H = h * (0.48 + ((s % 18) / 100));
    const side1 = s % 2 === 0 ? 1 : -1;
    addFrustumVolume(b, side1 * mainW * 0.42, mainD * 0.22, hw * 0.56, hd * 0.56, hw * 0.56, hd * 0.56, 0, w1H, h, {
      roof: true,
    });

    // Staggered upper side bay
    if (h >= 2.2) {
      const bayY0 = h * 0.34;
      const bayY1 = h * 0.78;
      addFrustumVolume(b, -side1 * mainW * 0.36, -mainD * 0.25, hw * 0.48, hd * 0.48, hw * 0.48, hd * 0.48, bayY0, bayY1, h, {
        roof: true,
      });
    }
    return finalizeGeometry(b);
  }

  // 3. Diagrid Curtain-Wall Midrise (crisp rectangular glass shaft + subtle setback parapet)
  if (node.archetype === 'diagrid_midrise') {
    const mainTop = h * 0.92;
    addFrustumVolume(b, 0, 0, hw, hd, hw, hd, 0, mainTop, h, { roof: true, diagrid: h >= 1.6, prism: h >= 2.0 });
    addFrustumVolume(b, 0, 0, hw * 0.72, hd * 0.72, hw * 0.72, hd * 0.72, mainTop, h, h, { roof: true });
    return finalizeGeometry(b);
  }

  // 4. Cantilevered Modernist Stack (2–3 subtly shifted overlapping architectural volumes)
  if (node.archetype === 'cantilever_boxes' && h >= 0.75) {
    const tiers = h >= 1.8 ? 3 : 2;
    let cy = 0;
    for (let i = 0; i < tiers; i++) {
      const th = (h / tiers) * (i === 0 ? 1.08 : i === tiers - 1 ? 0.92 : 1.0);
      const shrink = 1 - i * 0.09;
      const ox = (i % 2 === 0 ? 1 : -1) * hw * 0.14 * (s % 2 === 0 ? 1 : -1);
      const oz = (i % 2 === 0 ? -1 : 1) * hd * 0.12;
      addFrustumVolume(b, ox, oz, hw * shrink, hd * shrink, hw * shrink, hd * shrink, cy, Math.min(h, cy + th), h, {
        roof: true,
      });
      cy += th;
    }
    return finalizeGeometry(b);
  }

  // 5. Pitched / Sloped Roof Pavilion (crisp base prism + sloped architectural shed/gable roof)
  if (node.archetype === 'pitched_pavilion' && h >= 0.55) {
    const eaveH = h * 0.74;
    addFrustumVolume(b, 0, 0, hw, hd, hw, hd, 0, eaveH, h, { roof: false });

    // Sloped shed roof sloping cleanly from -Z ridge (h) down to +Z eave (eaveH)
    const r0: [number, number, number] = [-hw, eaveH, hd];
    const r1: [number, number, number] = [hw, eaveH, hd];
    const r2: [number, number, number] = [hw, h, -hd];
    const r3: [number, number, number] = [-hw, h, -hd];
    const b2: [number, number, number] = [hw, eaveH, -hd];
    const b3: [number, number, number] = [-hw, eaveH, -hd];

    pushQuad(b, r0, r1, r2, r3, 0.74, 1.0, true, 0); // sloped roof plane
    pushQuad(b, b2, b3, r3, r2, 0.74, 1.0, false, 0); // tall back wall
    pushTri(b, r1, b2, r2, 0.74, 0.74, 1.0); // right gable triangle
    pushTri(b, b3, r0, r3, 0.74, 0.74, 1.0); // left gable triangle

    pushEdge(b, ...r0, ...r3);
    pushEdge(b, ...r1, ...r2);
    pushEdge(b, ...r3, ...r2);
    pushEdge(b, ...b2, ...r2);
    pushEdge(b, ...b3, ...r3);
    return finalizeGeometry(b);
  }

  // 6. Low Courtyard Skylight Block (low horizontal block + roof skylight box)
  const baseH = h * 0.78;
  addFrustumVolume(b, 0, 0, hw, hd, hw, hd, 0, baseH, h, { roof: true });
  addFrustumVolume(b, 0, 0, hw * 0.48, hd * 0.48, hw * 0.44, hd * 0.44, baseH, h, h, { roof: true });
  return finalizeGeometry(b);
}

/**
 * Builds a dashed 3D wireframe bounding box (for Exclude Tests blueprint ghost or selected red cage).
 */
function buildDashedBoxGeometry(hw: number, hd: number, y0: number, y1: number): THREE.BufferGeometry {
  const pts: number[] = [];
  const add = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
    pts.push(ax, ay, az, bx, by, bz);
  };
  add(-hw, y0, hd, hw, y0, hd);
  add(hw, y0, hd, hw, y0, -hd);
  add(hw, y0, -hd, -hw, y0, -hd);
  add(-hw, y0, -hd, -hw, y0, hd);

  add(-hw, y1, hd, hw, y1, hd);
  add(hw, y1, hd, hw, y1, -hd);
  add(hw, y1, -hd, -hw, y1, -hd);
  add(-hw, y1, -hd, -hw, y1, hd);

  add(-hw, y0, hd, -hw, y1, hd);
  add(hw, y0, hd, hw, y1, hd);
  add(hw, y0, -hd, hw, y1, -hd);
  add(-hw, y0, -hd, -hw, y1, -hd);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

interface BuildingRecord {
  node: OrganicNode;
  group: THREE.Group;
  glassMesh: THREE.Mesh;
  glassMat: THREE.ShaderMaterial;
  edgeLines: THREE.LineSegments;
  edgeMat: THREE.LineBasicMaterial;
  coreMesh: THREE.Mesh | null;
  coreMat: THREE.MeshBasicMaterial | null;
  spineLine: THREE.LineSegments | null;
  spineMat: THREE.LineBasicMaterial | null;
  ghostCage: THREE.LineSegments | null;
  ghostMat: THREE.LineDashedMaterial | null;
  currentH: number;
}

interface FilamentRecord {
  from: OrganicNode;
  to: OrganicNode;
  kind: 'overview' | 'runtime' | 'mixed' | 'internal' | 'lazy';
  line: THREE.Line;
  mat: THREE.LineBasicMaterial;
  curvePts: THREE.Vector3[];
  selfLoop: boolean;
}

export class ThreeCodeCityRenderer {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private worldRoot: THREE.Group;
  private repoGroup: THREE.Group | null = null;
  private raycaster = new THREE.Raycaster();

  private width = 820;
  private height = 580;
  private baseHalfH = 8;
  private defaultTarget = new THREE.Vector3(0, 0.9, 0);
  private currentLayout: OrganicLayout | null = null;
  private currentRepo: DecodedRepo | null = null;

  private buildings: BuildingRecord[] = [];
  private buildingMap = new Map<string, BuildingRecord>();
  private pickMeshes: THREE.Object3D[] = [];

  private gridMat: THREE.ShaderMaterial | null = null;
  private shadowGeom: THREE.BufferGeometry | null = null;
  private shadowMat: THREE.MeshBasicMaterial | null = null;
  private shadowPosArr: Float32Array | null = null;
  private parcelFillMat: THREE.MeshBasicMaterial | null = null;
  private parcelEdgeMat: THREE.LineBasicMaterial | null = null;
  private roadMat: THREE.LineBasicMaterial | null = null;
  private propLineMat: THREE.LineBasicMaterial | null = null;
  private propFillMat: THREE.MeshBasicMaterial | null = null;

  private filaments: FilamentRecord[] = [];
  private beadPoints: THREE.Points | null = null;
  private beadPosArr: Float32Array | null = null;
  private beadMat: THREE.PointsMaterial | null = null;

  private selectionGroup: THREE.Group | null = null;
  private contextLost = false;
  private onContextLostCb: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement, onContextLost?: () => void) {
    this.canvas = canvas;
    this.onContextLostCb = onContextLost || null;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.sortObjects = true;

    this.scene = new THREE.Scene();
    this.worldRoot = new THREE.Group();
    this.scene.add(this.worldRoot);

    this.camera = new THREE.OrthographicCamera(-10, 10, 7, -7, -120, 220);

    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLostCb?.();
  };

  private handleContextRestored = () => {
    this.contextLost = false;
  };

  public isHealthy(): boolean {
    if (this.contextLost) return false;
    const gl = this.renderer.getContext();
    return Boolean(gl && !gl.isContextLost());
  }

  public setSize(width: number, height: number): void {
    this.width = Math.max(1, Math.round(width));
    this.height = Math.max(1, Math.round(height));
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.width, this.height, false);
    if (this.currentLayout) {
      this.computeBaseFraming(this.currentLayout);
    }
  }

  /**
   * Computes exact orthographic framing so the organic city sits centered in the canvas
   * occupying ~56–62% visual width/height with serene museum-plate watercolor margins!
   */
  private computeBaseFraming(layout: OrganicLayout): void {
    const aspect = this.width / Math.max(1, this.height);
    const defAz = Math.PI / 4;
    const defEl = (34 * Math.PI) / 180;

    const dir = new THREE.Vector3(
      Math.cos(defEl) * Math.sin(defAz),
      Math.sin(defEl),
      Math.cos(defEl) * Math.cos(defAz)
    ).normalize();
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();

    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;

    for (const p of layout.parcels) {
      const pts = [
        [p.x0, 0, p.z0],
        [p.x1, 0, p.z0],
        [p.x1, 0, p.z1],
        [p.x0, 0, p.z1],
      ];
      for (const [x, y, z] of pts) {
        const u = x * right.x + y * right.y + z * right.z;
        const v = x * up.x + y * up.y + z * up.z;
        if (u < minU) minU = u;
        if (u > maxU) maxU = u;
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      }
    }
    for (const n of layout.nodes) {
      const u = n.wx * right.x + n.fullH * right.y + n.wz * right.z;
      const v = n.wx * up.x + n.fullH * up.y + n.wz * up.z;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }

    const spanU = Math.max(2, maxU - minU);
    const spanV = Math.max(2, maxV - minV);

    // Golden exhibition framing: city spans ~56–60% of canvas width and ~52% of canvas height with generous calm paper margins!
    const targetWFrac = this.width < 540 ? 0.70 : 0.58;
    const targetHFrac = this.width < 540 ? 0.56 : 0.52;
    const halfHForW = spanU / (2 * aspect * targetWFrac);
    const halfHForH = spanV / (2 * targetHFrac);
    this.baseHalfH = Math.max(3.6, Math.max(halfHForW, halfHForH));

    // Shift default target slightly upward in screen space so tall skyline callouts float in calm drafting sky
    const midU = (minU + maxU) * 0.5;
    const midV = (minV + maxV) * 0.5 + spanV * 0.11;
    this.defaultTarget
      .set(0, 0, 0)
      .addScaledVector(right, midU)
      .addScaledVector(up, midV);
  }

  public loadRepo(repo: DecodedRepo, layout: OrganicLayout, dark: boolean): void {
    this.disposeRepoGroup();
    this.currentRepo = repo;
    this.currentLayout = layout;
    this.computeBaseFraming(layout);

    const group = new THREE.Group();
    this.repoGroup = group;
    this.worldRoot.add(group);

    this.buildings = [];
    this.buildingMap.clear();
    this.pickMeshes = [];
    this.filaments = [];

    // 1. Radial-faded 3D isometric drafting grid plane (y = 0)
    const gridSpan = Math.max(55, layout.radius * 5.2);
    const gridGeom = new THREE.PlaneGeometry(gridSpan, gridSpan);
    gridGeom.rotateX(-Math.PI / 2);
    this.gridMat = new THREE.ShaderMaterial({
      vertexShader: GRID_VERT,
      fragmentShader: GRID_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uLineCol: { value: new THREE.Color(dark ? '#5a788c' : '#7a756c') },
        uBaseAlpha: { value: dark ? 0.11 : 0.052 },
        uFadeRadius: { value: Math.max(10, layout.radius * 1.5) },
      },
    });
    const gridMesh = new THREE.Mesh(gridGeom, this.gridMat);
    gridMesh.position.y = 0;
    gridMesh.renderOrder = 0;
    group.add(gridMesh);

    // 2. Soft 45° directional ground cast shadows (merged dynamic BufferGeometry for all buildings!)
    const shadowVerts = new Float32Array(layout.nodes.length * 6 * 3);
    this.shadowPosArr = shadowVerts;
    this.shadowGeom = new THREE.BufferGeometry();
    this.shadowGeom.setAttribute('position', new THREE.BufferAttribute(shadowVerts, 3));
    this.shadowMat = new THREE.MeshBasicMaterial({
      color: dark ? 0x04070b : 0x7a8286,
      transparent: true,
      opacity: dark ? 0.24 : 0.11,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const shadowMesh = new THREE.Mesh(this.shadowGeom, this.shadowMat);
    shadowMesh.renderOrder = 1;
    group.add(shadowMesh);

    // 3. Organic district parcel plinth pads & hairline curbs (y = 0.004..0.005)
    const pFillPos: number[] = [];
    const pEdgePos: number[] = [];
    for (const p of layout.parcels) {
      const y = 0.004;
      pFillPos.push(
        p.x0, y, p.z0, p.x1, y, p.z0, p.x1, y, p.z1,
        p.x0, y, p.z0, p.x1, y, p.z1, p.x0, y, p.z1
      );
      const ey = 0.0055;
      pEdgePos.push(
        p.x0, ey, p.z0, p.x1, ey, p.z0,
        p.x1, ey, p.z0, p.x1, ey, p.z1,
        p.x1, ey, p.z1, p.x0, ey, p.z1,
        p.x0, ey, p.z1, p.x0, ey, p.z0
      );
    }
    const pFillGeom = new THREE.BufferGeometry();
    pFillGeom.setAttribute('position', new THREE.Float32BufferAttribute(pFillPos, 3));
    this.parcelFillMat = new THREE.MeshBasicMaterial({
      color: dark ? 0x243442 : 0x9aa6a8,
      transparent: true,
      opacity: dark ? 0.16 : 0.075,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const pFillMesh = new THREE.Mesh(pFillGeom, this.parcelFillMat);
    pFillMesh.renderOrder = 1;
    group.add(pFillMesh);

    const pEdgeGeom = new THREE.BufferGeometry();
    pEdgeGeom.setAttribute('position', new THREE.Float32BufferAttribute(pEdgePos, 3));
    this.parcelEdgeMat = new THREE.LineBasicMaterial({
      color: dark ? 0x5c7c8e : 0x627276,
      transparent: true,
      opacity: dark ? 0.30 : 0.24,
      depthWrite: false,
    });
    const pEdgeLines = new THREE.LineSegments(pEdgeGeom, this.parcelEdgeMat);
    pEdgeLines.renderOrder = 2;
    group.add(pEdgeLines);

    // 4. Double-line architectural avenues & ribbon spine roads (y = 0.006)
    const roadPos: number[] = [];
    for (const r of layout.roads) {
      const dx = r.x1 - r.x0;
      const dz = r.z1 - r.z0;
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len;
      const nz = dx / len;
      const halfW = r.major ? 0.14 : 0.09;
      const ry = 0.0065;
      roadPos.push(
        r.x0 + nx * halfW, ry, r.z0 + nz * halfW, r.x1 + nx * halfW, ry, r.z1 + nz * halfW,
        r.x0 - nx * halfW, ry, r.z0 - nz * halfW, r.x1 - nx * halfW, ry, r.z1 - nz * halfW
      );
    }
    if (roadPos.length > 0) {
      const roadGeom = new THREE.BufferGeometry();
      roadGeom.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
      this.roadMat = new THREE.LineBasicMaterial({
        color: dark ? 0x668496 : 0x6d7474,
        transparent: true,
        opacity: dark ? 0.28 : 0.22,
        depthWrite: false,
      });
      const roadLines = new THREE.LineSegments(roadGeom, this.roadMat);
      roadLines.renderOrder = 2;
      group.add(roadLines);
    }

    // 5. Merged 3D micro-architecture streetscape props (wireframe domes, architectural trees, ponds)
    this.buildMicroProps(group, layout, dark);

    // 6. Real 3D Buildings (6 archetypes + pen-watercolor shader + crisp Edges + internal core + ghost cage)
    const palettes = dark ? DARK_PALETTES : LIGHT_PALETTES;
    const nodeMap = new Map<string, OrganicNode>();

    for (const node of layout.nodes) {
      nodeMap.set(node.id, node);
      const pal = palettes[node.lang] || palettes.other;

      const bGroup = new THREE.Group();
      bGroup.position.set(node.wx, 0.008, node.wz);
      group.add(bGroup);

      const { meshGeom, edgeGeom } = buildBuildingGeometry(node);
      const glassMat = new THREE.ShaderMaterial({
        vertexShader: GLASS_VERT,
        fragmentShader: GLASS_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
        uniforms: {
          uLightCol: { value: pal.light.clone() },
          uShadeCol: { value: pal.shade.clone() },
          uTopCol: { value: pal.top.clone() },
          uMullionCol: { value: pal.mullion.clone() },
          uAlpha: { value: pal.alpha },
          uDimmed: { value: 0 },
          uZoom: { value: 1 },
          uDark: { value: dark ? 1 : 0 },
          uCycleTint: { value: 0 },
          uSelected: { value: 0 },
          uHovered: { value: 0 },
        },
      });

      const glassMesh = new THREE.Mesh(meshGeom, glassMat);
      glassMesh.userData.buildingId = node.id;
      glassMesh.renderOrder = 5;
      bGroup.add(glassMesh);
      this.pickMeshes.push(glassMesh);

      const edgeMat = new THREE.LineBasicMaterial({
        color: pal.edge,
        transparent: true,
        opacity: dark ? 0.44 : 0.44,
        depthWrite: false,
      });
      const edgeLines = new THREE.LineSegments(edgeGeom, edgeMat);
      edgeLines.renderOrder = 6;
      bGroup.add(edgeLines);

      // Translucent internal structural core & subtle SCC conduit spine on mid/tall towers
      let coreMesh: THREE.Mesh | null = null;
      let coreMat: THREE.MeshBasicMaterial | null = null;
      let spineLine: THREE.LineSegments | null = null;
      let spineMat: THREE.LineBasicMaterial | null = null;

      if (node.fullH >= 1.25) {
        const ch = node.fullH * 0.88;
        const cGeom = new THREE.BoxGeometry(node.hw * 0.56, ch, node.hd * 0.56);
        cGeom.translate(0, ch * 0.5, 0);
        coreMat = new THREE.MeshBasicMaterial({
          color: pal.core,
          transparent: true,
          opacity: dark ? 0.16 : 0.14,
          depthWrite: false,
        });
        coreMesh = new THREE.Mesh(cGeom, coreMat);
        coreMesh.renderOrder = 4;
        bGroup.add(coreMesh);

        if (node.inCycle || node.isLandmark) {
          const spPts: number[] = [0, 0.04, 0, 0, ch * 0.96, 0];
          // Tiny top capillary branches on tall cycle towers (echoes VibeMap core/src!)
          if (node.inCycle && node.fullH >= 2.2) {
            const by = ch * 0.72;
            const ty = ch * 0.92;
            spPts.push(0, by, 0, node.hw * 0.36, ty, node.hd * 0.24);
            spPts.push(0, by, 0, -node.hw * 0.34, ty * 0.98, -node.hd * 0.22);
          }
          const spGeom = new THREE.BufferGeometry();
          spGeom.setAttribute('position', new THREE.Float32BufferAttribute(spPts, 3));
          const isLazy = node.cycleKind === 'lazy';
          spineMat = new THREE.LineBasicMaterial({
            color: node.inCycle ? (isLazy ? 0xc87a24 : 0xb83c26) : pal.edge,
            transparent: true,
            opacity: node.inCycle ? 0.44 : 0.25,
            depthWrite: false,
          });
          spineLine = new THREE.LineSegments(spGeom, spineMat);
          spineLine.renderOrder = 4;
          bGroup.add(spineLine);
        }
      }

      // 3D Cool-Slate Dashed Blueprint Wireframe Cage for Exclude Tests (mounted outside bGroup so it stays at fullH!)
      let ghostCage: THREE.LineSegments | null = null;
      let ghostMat: THREE.LineDashedMaterial | null = null;
      if (node.testSloc > 0) {
        const gGeom = buildDashedBoxGeometry(node.hw * 1.01, node.hd * 1.01, 0, node.fullH);
        ghostMat = new THREE.LineDashedMaterial({
          color: dark ? 0x74bcc8 : 0x486c78,
          dashSize: 0.13,
          gapSize: 0.09,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        ghostCage = new THREE.LineSegments(gGeom, ghostMat);
        ghostCage.computeLineDistances();
        ghostCage.position.set(node.wx, 0.008, node.wz);
        ghostCage.visible = false;
        ghostCage.renderOrder = 7;
        group.add(ghostCage);
      }

      const rec: BuildingRecord = {
        node,
        group: bGroup,
        glassMesh,
        glassMat,
        edgeLines,
        edgeMat,
        coreMesh,
        coreMat,
        spineLine,
        spineMat,
        ghostCage,
        ghostMat,
        currentH: node.fullH,
      };
      this.buildings.push(rec);
      this.buildingMap.set(node.id, rec);
    }

    // 7. 3D Micro-Vascular Dependency Filaments + Animated Cycle Flow Beads
    this.buildFilaments(group, repo, layout, nodeMap, dark);

    // 8. 3D Selection Cage & Vermilion Base Frame (initially hidden)
    this.selectionGroup = new THREE.Group();
    this.selectionGroup.visible = false;
    this.selectionGroup.renderOrder = 9;
    group.add(this.selectionGroup);

    this.updateDynamicShadows(1);
  }

  private buildMicroProps(group: THREE.Group, layout: OrganicLayout, dark: boolean): void {
    const linePts: number[] = [];
    const fillPts: number[] = [];

    for (const pr of layout.props) {
      const r = pr.r;
      const x = pr.wx;
      const z = pr.wz;

      if (pr.kind === 'dome') {
        // Miniature ribbed architectural pavilion dome (wireframe meridians + ring base)
        const segs = 12;
        const h = r * 1.15;
        for (let i = 0; i < segs; i++) {
          const a0 = (i / segs) * Math.PI * 2;
          const a1 = ((i + 1) / segs) * Math.PI * 2;
          linePts.push(x + Math.cos(a0) * r, 0.015, z + Math.sin(a0) * r, x + Math.cos(a1) * r, 0.015, z + Math.sin(a1) * r);
          // 4 meridians arching to apex
          if (i % 3 === 0) {
            const mx = x + Math.cos(a0) * r * 0.68;
            const mz = z + Math.sin(a0) * r * 0.68;
            linePts.push(x + Math.cos(a0) * r, 0.015, z + Math.sin(a0) * r, mx, h * 0.72, mz);
            linePts.push(mx, h * 0.72, mz, x, h, z);
          }
          // Subtle dome shell triangles
          fillPts.push(
            x + Math.cos(a0) * r, 0.015, z + Math.sin(a0) * r,
            x + Math.cos(a1) * r, 0.015, z + Math.sin(a1) * r,
            x, h, z
          );
        }
      } else if (pr.kind === 'conifer') {
        const h = r * 2.1;
        linePts.push(x, 0.01, z, x, h, z);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          linePts.push(x + Math.cos(a) * r * 0.65, h * 0.24, z + Math.sin(a) * r * 0.65, x, h, z);
        }
      } else if (pr.kind === 'tree') {
        const h = r * 1.65;
        const cr = r * 0.56;
        linePts.push(x, 0.01, z, x, h * 0.6, z);
        const segs = 8;
        for (let i = 0; i < segs; i++) {
          const a0 = (i / segs) * Math.PI * 2;
          const a1 = ((i + 1) / segs) * Math.PI * 2;
          linePts.push(
            x + Math.cos(a0) * cr, h * 0.72, z + Math.sin(a0) * cr,
            x + Math.cos(a1) * cr, h * 0.72, z + Math.sin(a1) * cr
          );
        }
      } else if (pr.kind === 'pond') {
        const segs = 12;
        for (let i = 0; i < segs; i++) {
          const a0 = (i / segs) * Math.PI * 2;
          const a1 = ((i + 1) / segs) * Math.PI * 2;
          linePts.push(x + Math.cos(a0) * r, 0.01, z + Math.sin(a0) * r, x + Math.cos(a1) * r, 0.01, z + Math.sin(a1) * r);
          fillPts.push(x, 0.009, z, x + Math.cos(a0) * r, 0.009, z + Math.sin(a0) * r, x + Math.cos(a1) * r, 0.009, z + Math.sin(a1) * r);
        }
      }
    }

    if (fillPts.length > 0) {
      const fGeom = new THREE.BufferGeometry();
      fGeom.setAttribute('position', new THREE.Float32BufferAttribute(fillPts, 3));
      this.propFillMat = new THREE.MeshBasicMaterial({
        color: dark ? 0x4c7874 : 0xbfd4cc,
        transparent: true,
        opacity: dark ? 0.22 : 0.28,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const fMesh = new THREE.Mesh(fGeom, this.propFillMat);
      fMesh.renderOrder = 3;
      group.add(fMesh);
    }

    if (linePts.length > 0) {
      const lGeom = new THREE.BufferGeometry();
      lGeom.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
      this.propLineMat = new THREE.LineBasicMaterial({
        color: dark ? 0x7ea29e : 0x5c6d6a,
        transparent: true,
        opacity: dark ? 0.42 : 0.44,
        depthWrite: false,
      });
      const lLines = new THREE.LineSegments(lGeom, this.propLineMat);
      lLines.renderOrder = 4;
      group.add(lLines);
    }
  }

  private buildFilaments(
    group: THREE.Group,
    repo: DecodedRepo,
    layout: OrganicLayout,
    nodeMap: Map<string, OrganicNode>,
    dark: boolean
  ): void {
    const edgeSpecs: Array<{ from: OrganicNode; to: OrganicNode; kind: FilamentRecord['kind'] }> = [];
    for (const br of layout.overviewBridges) {
      const a = nodeMap.get(br.from);
      const b = nodeMap.get(br.to);
      if (a && b) edgeSpecs.push({ from: a, to: b, kind: 'overview' });
    }
    for (const ce of repo.cycleEdges) {
      const a = nodeMap.get(ce.from);
      const b = nodeMap.get(ce.to);
      if (a && b) {
        const k = (ce.kind === 'lazy' || ce.kind === 'mixed' || ce.kind === 'internal' ? ce.kind : 'runtime') as FilamentRecord['kind'];
        edgeSpecs.push({ from: a, to: b, kind: k });
      }
    }

    let cycleCount = 0;
    for (const sp of edgeSpecs) {
      const selfLoop = sp.from.id === sp.to.id;
      const pts = this.computeFilamentPoints(sp.from, sp.to, selfLoop, 1);
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const isOverview = sp.kind === 'overview';
      const col = isOverview
        ? dark ? 0x5caea8 : 0x428b86
        : sp.kind === 'lazy'
          ? dark ? 0xe09644 : 0xc47622
          : dark ? 0xe0745c : 0xbd6548;

      const mat = new THREE.LineBasicMaterial({
        color: col,
        transparent: true,
        opacity: isOverview ? (dark ? 0.24 : 0.25) : (dark ? 0.30 : 0.31),
        depthWrite: false,
      });
      const line = new THREE.Line(geom, mat);
      line.renderOrder = 8;
      group.add(line);
      this.filaments.push({ from: sp.from, to: sp.to, kind: sp.kind, line, mat, curvePts: pts, selfLoop });
      if (!isOverview) cycleCount++;
    }

    // Animated directional flow beads along cycle arcs (visible during Highlight Cycles)
    if (cycleCount > 0) {
      const beadsPerArc = 2;
      this.beadPosArr = new Float32Array(cycleCount * beadsPerArc * 3);
      const bGeom = new THREE.BufferGeometry();
      bGeom.setAttribute('position', new THREE.BufferAttribute(this.beadPosArr, 3));
      const hasLazyOnly = repo.cycleEdges.length > 0 && repo.cycleEdges.every((e) => e.kind === 'lazy');
      this.beadMat = new THREE.PointsMaterial({
        color: hasLazyOnly ? (dark ? 0xffb85c : 0xd07a18) : (dark ? 0xff8068 : 0xc6361c),
        size: 4.5,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      });
      this.beadPoints = new THREE.Points(bGeom, this.beadMat);
      this.beadPoints.visible = false;
      this.beadPoints.renderOrder = 10;
      group.add(this.beadPoints);
    }
  }

  /**
   * Low-altitude micro-vascular 3D Bezier curve anchored at 26–40% facade height.
   */
  private computeFilamentPoints(a: OrganicNode, b: OrganicNode, selfLoop: boolean, testFactor: number): THREE.Vector3[] {
    const ha = a.prodH + (a.fullH - a.prodH) * testFactor;
    const hb = b.prodH + (b.fullH - b.prodH) * testFactor;
    const steps = 22;

    if (selfLoop) {
      const y = Math.max(0.25, ha * 0.36);
      const r = Math.max(a.hw, a.hd) * 1.9 + 0.35;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        pts.push(new THREE.Vector3(a.wx + Math.cos(t) * r, y + Math.sin(t * 2) * 0.14, a.wz + Math.sin(t) * r));
      }
      return pts;
    }

    const ya = Math.max(0.18, Math.min(1.65, ha * 0.34));
    const yb = Math.max(0.18, Math.min(1.65, hb * 0.34));
    const dx = b.wx - a.wx;
    const dz = b.wz - a.wz;
    const dist = Math.hypot(dx, dz) || 1;
    const nx = -dz / dist;
    const nz = dx / dist;
    const sideBend = (((a.seed + b.seed) % 2 === 0 ? 1 : -1) * Math.min(0.85, dist * 0.12));

    const p0 = new THREE.Vector3(a.wx, ya, a.wz);
    const p2 = new THREE.Vector3(b.wx, yb, b.wz);
    const midY = Math.max(ya, yb) + Math.min(0.85, 0.18 + dist * 0.055);
    const p1 = new THREE.Vector3((a.wx + b.wx) * 0.5 + nx * sideBend, midY, (a.wz + b.wz) * 0.5 + nz * sideBend);

    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    return curve.getPoints(steps);
  }

  private updateDynamicShadows(testFactor: number): void {
    if (!this.shadowPosArr || !this.shadowGeom) return;
    // Soft directional architectural ground cast shadow toward (+0.52, -0.34)
    const sx = 0.52;
    const sz = -0.34;
    let idx = 0;
    const y = 0.0025;

    for (const rec of this.buildings) {
      const n = rec.node;
      const curH = n.prodH + (n.fullH - n.prodH) * testFactor;
      const len = Math.min(2.2, curH * 0.42);
      const x0 = n.wx - n.hw;
      const x1 = n.wx + n.hw;
      const z0 = n.wz - n.hd;
      const z1 = n.wz + n.hd;

      // Shadow polygon cast from building base footprint along (sx, sz)
      const ox = sx * len;
      const oz = sz * len;

      // Quad approximating elongated cast shadow footprint (clean, soft, zero z-fighting)
      const ax = x0;
      const az = z1;
      const bx = x1;
      const bz = z1;
      const cx = x1 + ox;
      const cz = z0 + oz;
      const dx = x0 + ox;
      const dz = z0 + oz;

      this.shadowPosArr[idx++] = ax; this.shadowPosArr[idx++] = y; this.shadowPosArr[idx++] = az;
      this.shadowPosArr[idx++] = bx; this.shadowPosArr[idx++] = y; this.shadowPosArr[idx++] = bz;
      this.shadowPosArr[idx++] = cx; this.shadowPosArr[idx++] = y; this.shadowPosArr[idx++] = cz;
      this.shadowPosArr[idx++] = ax; this.shadowPosArr[idx++] = y; this.shadowPosArr[idx++] = az;
      this.shadowPosArr[idx++] = cx; this.shadowPosArr[idx++] = y; this.shadowPosArr[idx++] = cz;
      this.shadowPosArr[idx++] = dx; this.shadowPosArr[idx++] = y; this.shadowPosArr[idx++] = dz;
    }

    (this.shadowGeom.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  private rebuildSelectionCage(selectedId: string | null, dark: boolean): void {
    if (!this.selectionGroup) return;
    while (this.selectionGroup.children.length > 0) {
      const c = this.selectionGroup.children[0] as THREE.LineSegments;
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
      this.selectionGroup.remove(c);
    }
    if (!selectedId) {
      this.selectionGroup.visible = false;
      return;
    }
    const rec = this.buildingMap.get(selectedId);
    if (!rec) {
      this.selectionGroup.visible = false;
      return;
    }
    const n = rec.node;
    const pad = 0.08;
    const h = Math.max(0.35, rec.currentH) + 0.36;
    const accent = dark ? 0xf2826c : 0xb83822;

    // 1. Tall 3D dashed vermilion bounding cage
    const cageGeom = buildDashedBoxGeometry(n.hw + pad, n.hd + pad, 0, h);
    const cageMat = new THREE.LineDashedMaterial({
      color: accent,
      dashSize: 0.14,
      gapSize: 0.09,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    const cage = new THREE.LineSegments(cageGeom, cageMat);
    cage.computeLineDistances();
    this.selectionGroup.add(cage);

    // 2. Crisp solid vermilion ground footprint frame
    const bw = n.hw + pad * 1.15;
    const bd = n.hd + pad * 1.15;
    const basePts = [
      -bw, 0.018, bd, bw, 0.018, bd,
      bw, 0.018, bd, bw, 0.018, -bd,
      bw, 0.018, -bd, -bw, 0.018, -bd,
      -bw, 0.018, -bd, -bw, 0.018, bd,
    ];
    const baseGeom = new THREE.BufferGeometry();
    baseGeom.setAttribute('position', new THREE.Float32BufferAttribute(basePts, 3));
    const baseMat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.96, depthWrite: false });
    this.selectionGroup.add(new THREE.LineSegments(baseGeom, baseMat));

    this.selectionGroup.position.set(n.wx, 0.008, n.wz);
    this.selectionGroup.visible = true;
  }

  public updateCamera(cam: CameraState): void {
    const aspect = this.width / Math.max(1, this.height);
    const halfH = this.baseHalfH / Math.max(0.4, cam.zoom);
    const halfW = halfH * aspect;

    this.camera.left = -halfW;
    this.camera.right = halfW;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();

    // Compute view basis for azimuth + elevation around defaultTarget + screen-space pan
    const dist = 52;
    const cosEl = Math.cos(cam.elevation);
    const dir = new THREE.Vector3(
      cosEl * Math.sin(cam.azimuth),
      Math.sin(cam.elevation),
      cosEl * Math.cos(cam.azimuth)
    ).normalize();

    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();

    // Convert screen-space pixel pan into exact world-space target offset
    const worldPerPx = (2 * halfH) / Math.max(1, this.height);
    const target = this.defaultTarget
      .clone()
      .addScaledVector(right, -cam.panX * worldPerPx)
      .addScaledVector(up, cam.panY * worldPerPx);

    this.camera.position.copy(target).addScaledVector(dir, dist);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(target);
    this.camera.updateMatrixWorld();
  }

  public render(cam: CameraState, flags: RenderFlags): void {
    if (!this.isHealthy() || !this.currentLayout) return;

    this.updateCamera(cam);
    const palettes = flags.dark ? DARK_PALETTES : LIGHT_PALETTES;

    // Sync theme colors on ground & streetscape
    if (this.gridMat) {
      this.gridMat.uniforms.uLineCol.value.set(flags.dark ? '#5a788c' : '#7a756c');
      this.gridMat.uniforms.uBaseAlpha.value = flags.dark ? 0.11 : 0.052;
    }
    if (this.shadowMat) {
      this.shadowMat.color.setHex(flags.dark ? 0x04070b : 0x7a8286);
      this.shadowMat.opacity = flags.dark ? 0.24 : 0.11;
    }
    if (this.parcelFillMat) {
      this.parcelFillMat.color.setHex(flags.dark ? 0x243442 : 0x9aa6a8);
      this.parcelFillMat.opacity = flags.dark ? 0.16 : 0.075;
    }
    if (this.parcelEdgeMat) {
      this.parcelEdgeMat.color.setHex(flags.dark ? 0x5c7c8e : 0x627276);
      this.parcelEdgeMat.opacity = flags.dark ? 0.30 : 0.24;
    }
    if (this.roadMat) {
      this.roadMat.color.setHex(flags.dark ? 0x668496 : 0x6d7474);
      this.roadMat.opacity = flags.dark ? 0.28 : 0.22;
    }
    if (this.propLineMat) {
      this.propLineMat.color.setHex(flags.dark ? 0x7ea29e : 0x5c6d6a);
    }
    if (this.propFillMat) {
      this.propFillMat.color.setHex(flags.dark ? 0x4c7874 : 0xbfd4cc);
    }

    // Update every building's height (Exclude Tests), glass shader uniforms, edge contrast, & ghost cages
    const ghostAlpha = (1 - flags.testFactor) * (flags.dark ? 0.72 : 0.68);
    for (const rec of this.buildings) {
      const n = rec.node;
      const pal = palettes[n.lang] || palettes.other;
      const curH = n.prodH + (n.fullH - n.prodH) * flags.testFactor;
      rec.currentH = curH;

      const visible = curH > 0.02;
      rec.group.visible = visible;
      if (visible) {
        rec.group.scale.y = curH / Math.max(0.01, n.fullH);
      }

      const dimmed = flags.highlightCycles && !n.inCycle;
      const cycTint = flags.highlightCycles && n.inCycle ? (n.cycleKind === 'lazy' ? 2 : 1) : 0;
      const isSel = flags.selectedId === n.id;
      const isHov = flags.hoverId === n.id;

      const u = rec.glassMat.uniforms;
      u.uLightCol.value.copy(pal.light);
      u.uShadeCol.value.copy(pal.shade);
      u.uTopCol.value.copy(pal.top);
      u.uMullionCol.value.copy(pal.mullion);
      u.uAlpha.value = pal.alpha;
      u.uDimmed.value = dimmed ? 1 : 0;
      u.uZoom.value = cam.zoom;
      u.uDark.value = flags.dark ? 1 : 0;
      u.uCycleTint.value = cycTint;
      u.uSelected.value = isSel ? 1 : 0;
      u.uHovered.value = isHov ? 1 : 0;

      // Crisp 3D pen outlines
      if (isSel) {
        rec.edgeMat.color.setHex(flags.dark ? 0xf28872 : 0xb83822);
        rec.edgeMat.opacity = 0.92;
      } else if (cycTint > 0) {
        rec.edgeMat.color.setHex(cycTint === 2 ? (flags.dark ? 0xf0a650 : 0x985210) : (flags.dark ? 0xf2826c : 0x9c2c1a));
        rec.edgeMat.opacity = 0.84;
      } else if (dimmed) {
        rec.edgeMat.color.setHex(flags.dark ? 0x5c7286 : 0x7a8286);
        rec.edgeMat.opacity = flags.dark ? 0.22 : 0.24;
      } else {
        rec.edgeMat.color.setHex(pal.edge);
        rec.edgeMat.opacity = isHov ? 0.85 : flags.dark ? 0.44 : 0.44;
      }

      if (rec.coreMat) {
        if (cycTint > 0) {
          rec.coreMat.color.setHex(cycTint === 2 ? 0xd48024 : 0xc63e24);
          rec.coreMat.opacity = 0.34;
        } else {
          rec.coreMat.color.setHex(pal.core);
          rec.coreMat.opacity = dimmed ? 0.04 : flags.dark ? 0.16 : 0.14;
        }
      }

      if (rec.spineMat) {
        if (n.inCycle) {
          rec.spineMat.color.setHex(n.cycleKind === 'lazy' ? (flags.dark ? 0xf6a84c : 0xc6761c) : (flags.dark ? 0xf47a62 : 0xb83822));
          rec.spineMat.opacity = flags.highlightCycles ? 0.94 : 0.44;
        } else {
          rec.spineMat.color.setHex(pal.edge);
          rec.spineMat.opacity = dimmed ? 0.08 : 0.24;
        }
      }

      if (rec.ghostCage && rec.ghostMat) {
        const showGhost = ghostAlpha > 0.02 && n.testSloc > 0;
        rec.ghostCage.visible = showGhost;
        if (showGhost) {
          rec.ghostMat.color.setHex(flags.dark ? 0x74bcc8 : 0x486c78);
          rec.ghostMat.opacity = ghostAlpha * (dimmed ? 0.45 : 1);
        }
      }
    }

    this.updateDynamicShadows(flags.testFactor);
    this.rebuildSelectionCage(flags.selectedId, flags.dark);

    // Update micro-vascular 3D dependency filaments & animated cycle beads
    let beadIdx = 0;
    const showBeads = flags.highlightCycles && Boolean(this.beadPoints && this.beadPosArr);
    for (const f of this.filaments) {
      const isOverview = f.kind === 'overview';
      if (isOverview) {
        f.line.visible = !flags.highlightCycles;
        f.mat.color.setHex(flags.dark ? 0x5caea8 : 0x3b8c84);
        f.mat.opacity = flags.dark ? 0.30 : 0.34;
      } else {
        f.line.visible = true;
        if (flags.highlightCycles) {
          f.mat.color.setHex(
            f.kind === 'lazy' ? (flags.dark ? 0xf2a44a : 0xc8741c) : (flags.dark ? 0xf07860 : 0xc43c24)
          );
          f.mat.opacity = 0.88;
        } else {
          f.mat.color.setHex(
            f.kind === 'lazy' ? (flags.dark ? 0xd29044 : 0xc07634) : (flags.dark ? 0xc8705a : 0xc26546)
          );
          f.mat.opacity = flags.dark ? 0.35 : 0.39;
        }
      }

      // Sync filament anchor height when Exclude Tests animates
      if (flags.testFactor < 0.999) {
        const pts = this.computeFilamentPoints(f.from, f.to, f.selfLoop, flags.testFactor);
        f.curvePts = pts;
        f.line.geometry.setFromPoints(pts);
      }

      if (showBeads && !isOverview && this.beadPosArr) {
        const pts = f.curvePts;
        const maxIdx = pts.length - 1;
        for (let b = 0; b < 2; b++) {
          const u = ((flags.timeSec * 0.32 + b * 0.5 + (f.from.seed % 10) * 0.07) % 1 + 1) % 1;
          const exact = u * maxIdx;
          const i0 = Math.floor(exact);
          const i1 = Math.min(maxIdx, i0 + 1);
          const frac = exact - i0;
          const p0 = pts[i0];
          const p1 = pts[i1];
          this.beadPosArr[beadIdx++] = p0.x + (p1.x - p0.x) * frac;
          this.beadPosArr[beadIdx++] = p0.y + (p1.y - p0.y) * frac;
          this.beadPosArr[beadIdx++] = p0.z + (p1.z - p0.z) * frac;
        }
      }
    }

    if (this.beadPoints) {
      this.beadPoints.visible = showBeads;
      if (showBeads) {
        (this.beadPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Projects any 3D world point into 2D CSS canvas pixel coordinates synced with Three.js camera!
   */
  public projectWorld(wx: number, wy: number, wz: number): ProjectedPt {
    const v = new THREE.Vector3(wx, wy, wz);
    v.project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * this.width,
      y: (-v.y * 0.5 + 0.5) * this.height,
      ndcZ: v.z,
      visible: v.z >= -1 && v.z <= 1,
    };
  }

  /**
   * Unprojects the 4 viewport corners onto the ground plane (y = 0) so the real-time Minimap
   * displays an exact rotated camera viewport trapezoid during 360° orbit!
   */
  public getViewportGroundQuad(): Array<{ wx: number; wz: number }> {
    const ndcCorners: Array<[number, number]> = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ];
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const out: Array<{ wx: number; wz: number }> = [];
    const hit = new THREE.Vector3();
    for (const [nx, ny] of ndcCorners) {
      this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
      if (this.raycaster.ray.intersectPlane(plane, hit)) {
        out.push({ wx: hit.x, wz: hit.z });
      }
    }
    return out;
  }

  /**
   * Exact 3D Raycaster picking across all visible 3D buildings at any 360° orbit angle!
   */
  public pickAt(cssX: number, cssY: number): string | null {
    if (!this.isHealthy() || this.pickMeshes.length === 0) return null;
    const ndcX = (cssX / Math.max(1, this.width)) * 2 - 1;
    const ndcY = -(cssY / Math.max(1, this.height)) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = this.raycaster.intersectObjects(this.pickMeshes, false);
    for (const h of hits) {
      if (h.object.parent?.visible && h.object.userData.buildingId) {
        return String(h.object.userData.buildingId);
      }
    }
    return null;
  }

  /**
   * Returns current building rendered heights and projected screen hit centers (for HUD + E2E verification).
   */
  public collectMetrics(): {
    renderedHeights: Record<
      string,
      { path: string; currentHeight: number; fullHeight: number; prodSloc: number; testSloc: number }
    >;
    hitPoints: Array<{ id: string; path: string; x: number; y: number }>;
  } {
    const renderedHeights: Record<
      string,
      { path: string; currentHeight: number; fullHeight: number; prodSloc: number; testSloc: number }
    > = {};
    const hitPoints: Array<{ id: string; path: string; x: number; y: number }> = [];

    for (const rec of this.buildings) {
      const n = rec.node;
      renderedHeights[n.id] = {
        path: n.path,
        currentHeight: Math.round(rec.currentH * 100) / 100,
        fullHeight: Math.round(n.fullH * 100) / 100,
        prodSloc: n.prodSloc,
        testSloc: n.testSloc,
      };
      if (rec.currentH > 0.05) {
        const pt = this.projectWorld(n.wx, rec.currentH * 0.56, n.wz);
        hitPoints.push({
          id: n.id,
          path: n.path,
          x: Math.round(pt.x),
          y: Math.round(pt.y),
        });
      }
    }
    return { renderedHeights, hitPoints };
  }

  public getBuildingCurrentHeight(id: string): number {
    return this.buildingMap.get(id)?.currentH ?? 0;
  }

  private disposeRepoGroup(): void {
    if (!this.repoGroup) return;
    this.repoGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
      const mat = (obj as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
    });
    this.worldRoot.remove(this.repoGroup);
    this.repoGroup = null;
    this.buildings = [];
    this.buildingMap.clear();
    this.pickMeshes = [];
    this.filaments = [];
    this.beadPoints = null;
    this.beadPosArr = null;
    this.beadMat = null;
    this.selectionGroup = null;
  }

  public destroy(): void {
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.disposeRepoGroup();
    this.renderer.dispose();
  }
}
