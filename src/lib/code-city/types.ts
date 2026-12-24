export interface CodeCityDistrict {
  id: string;
  code: string;
  labelZh: string;
  labelEn: string;
  ribbon?: boolean;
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

export type Archetype =
  | 'tapered_frustum'
  | 'stepped_composite'
  | 'diagrid_midrise'
  | 'cantilever_boxes'
  | 'pitched_pavilion'
  | 'low_courtyard';

export interface OrganicParcel {
  id: string;
  code: string;
  labelZh: string;
  labelEn: string;
  dominantLang: string;
  tier: 'cbd' | 'mid' | 'ribbon';
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  buildingCount: number;
  totalSloc: number;
}

export interface ParkProp {
  wx: number;
  wz: number;
  kind: 'tree' | 'conifer' | 'dome' | 'pond';
  r: number;
  seed: number;
}

export interface RoadSegment {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  major: boolean;
}

export interface OrganicNode extends DecodedBuilding {
  wx: number;
  wz: number;
  hw: number;
  hd: number;
  fullH: number;
  prodH: number;
  maxSloc: number;
  seed: number;
  archetype: Archetype;
}

export interface OverviewBridge {
  from: string;
  to: string;
}

export interface OrganicLayout {
  parcels: OrganicParcel[];
  nodes: OrganicNode[];
  props: ParkProp[];
  roads: RoadSegment[];
  overviewBridges: OverviewBridge[];
  maxSloc: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  spanX: number;
  spanZ: number;
  radius: number;
  dense: boolean;
}

export interface CodeCityInstanceApi {
  lang: 'zh' | 'en';
  isVisible: () => boolean;
  resize: () => void;
  redraw: () => void;
  destroy: () => void;
  getState: () => {
    repoId: string;
    rendererMode: 'webgl-3d' | 'fallback-2d';
    webglReady: boolean;
    excludeTests: boolean;
    highlightCycles: boolean;
    orbitMode: boolean;
    fullscreen: boolean;
    testFactor: number;
    zoom: number;
    azimuthDeg: number;
    elevationDeg: number;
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
  setCameraAngles: (azimuthDeg: number, elevationDeg?: number) => void;
}
