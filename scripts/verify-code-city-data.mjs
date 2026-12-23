#!/usr/bin/env node
/**
 * Portable consistency & integrity verification for `src/data/code-city-data.json` (schema v2).
 *
 * Usage:
 *   node scripts/verify-code-city-data.mjs
 *   node scripts/verify-code-city-data.mjs --repos-config <path/to/local-repos.json>
 *   CODE_CITY_REPOS_CONFIG=<path/to/local-repos.json> node scripts/verify-code-city-data.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, '../src/data/code-city-data.json');

const EXPECTED_REPOS = {
  'pure-agent': { sha: '35f96f9b2aab56ce7502d2f72d96c7b1eeb622ea', githubRepo: 'pixelieee/pure-agent', minB: 45, maxB: 55, minD: 10, maxD: 14 },
  pi: { sha: '6f7551516b84278eb9da1c340c8e7bc66be1a6ba', githubRepo: 'earendil-works/pi', minB: 150, maxB: 260, minD: 16, maxD: 32 },
  opencode: { sha: '03e67171ab2dc1e7f16e8cebfbc7f778f61b89f0', githubRepo: 'anomalyco/opencode', minB: 150, maxB: 260, minD: 16, maxD: 32 },
  orca: { sha: 'f437f307760805693f19c31ed3658fbc21c659bf', githubRepo: null, minB: 150, maxB: 260, minD: 16, maxD: 32 },
  hermes: { sha: '0d5fdd60da58153b07f6197d95664389a28e4cb5', githubRepo: 'NousResearch/hermes-agent', minB: 150, maxB: 260, minD: 16, maxD: 32 },
  codex: { sha: '44fe510ce3ee61c8ef623adcbf89b901c73ddd61', githubRepo: 'openai/codex', minB: 150, maxB: 260, minD: 16, maxD: 32 },
  'grok-build': { sha: '2bdd1d6a6369de0e8c68132ea4539e9abd9e14a8', githubRepo: 'xai-org/grok-build', minB: 150, maxB: 260, minD: 16, maxD: 32 },
  flowink: { sha: 'd7ee91355cdfea8a739970397e9ede1b1a333c3f', githubRepo: null, minB: 220, maxB: 256, minD: 24, maxD: 36 },
};

function parseReposConfigPath() {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--repos-config' && args[i + 1]) return args[i + 1];
    if (args[i].startsWith('--repos-config=')) return args[i].slice('--repos-config='.length);
  }
  return process.env.CODE_CITY_REPOS_CONFIG || null;
}

function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    process.exitCode = 1;
    throw new Error(msg);
  }
}

function decodeTopFilePath(buildingPath, topRel) {
  if (topRel.startsWith('/')) return topRel.slice(1);
  return `${buildingPath}/${topRel}`;
}

function decodeBuilding(tuple, repo) {
  const [id, label, bPath, distIdx, langIdx, prodSloc, testSloc, prodFiles, testFiles, sccIdx, topRel, topLines] = tuple;
  const scc = repo.sccCatalog[sccIdx] || ['none', 0, '无环（DAG）', 'Acyclic (DAG)'];
  return {
    id,
    label,
    path: bPath,
    distIdx,
    langIdx,
    prodSloc,
    testSloc,
    prodFiles,
    testFiles,
    sccIdx,
    inCycle: sccIdx > 0 && scc[0] !== 'none',
    cycleKind: scc[0],
    sccSize: scc[1],
    topFile: { path: decodeTopFilePath(bPath, topRel), lines: topLines },
  };
}

const reposConfigPath = parseReposConfigPath();
let localRepoMap = null;
if (reposConfigPath) {
  assert(fs.existsSync(reposConfigPath), `Repos config file not found: ${reposConfigPath}`);
  localRepoMap = JSON.parse(fs.readFileSync(reposConfigPath, 'utf8'));
}

const raw = fs.readFileSync(DATA_PATH, 'utf8');
const rawBytes = Buffer.byteLength(raw, 'utf8');
const gzBytes = zlib.gzipSync(Buffer.from(raw, 'utf8')).length;
assert(rawBytes <= 210 * 1024, `Dataset exceeds 210 KB raw budget: ${(rawBytes / 1024).toFixed(1)} KB`);
assert(gzBytes <= 68 * 1024, `Dataset exceeds 68 KB gzip budget: ${(gzBytes / 1024).toFixed(1)} KB`);
console.log(`PASS [size] ${(rawBytes / 1024).toFixed(1)} KB raw (<= 210 KB) | ${(gzBytes / 1024).toFixed(1)} KB gzip (<= 68 KB)`);

const data = JSON.parse(raw);
assert(data.schemaVersion === 2, `Expected schemaVersion 2, got ${data.schemaVersion}`);
assert(Array.isArray(data.repos) && data.repos.length === 8, `Expected 8 repos, got ${data.repos?.length}`);

const byId = new Map(data.repos.map((r) => [r.id, r]));
let totalBuildings = 0;
let totalDistricts = 0;
let gitVerifiedCount = 0;

for (const [id, exp] of Object.entries(EXPECTED_REPOS)) {
  const repo = byId.get(id);
  assert(Boolean(repo), `Missing repository: ${id}`);
  assert(repo.fullSha === exp.sha, `${id} fullSha mismatch: ${repo.fullSha} !== ${exp.sha}`);
  assert(/^[0-9a-f]{40}$/.test(repo.fullSha), `${id} fullSha is not 40-char hex`);
  assert(repo.githubRepo === exp.githubRepo, `${id} githubRepo mismatch: ${repo.githubRepo} !== ${exp.githubRepo}`);
  assert(
    Array.isArray(repo.districts) && repo.districts.length >= exp.minD && repo.districts.length <= exp.maxD,
    `${id} district count ${repo.districts?.length} out of [${exp.minD}, ${exp.maxD}]`
  );
  assert(
    Array.isArray(repo.b) && repo.b.length >= exp.minB && repo.b.length <= exp.maxB,
    `${id} building count ${repo.b?.length} out of [${exp.minB}, ${exp.maxB}]`
  );
  totalDistricts += repo.districts.length;

  if (exp.githubRepo === null) {
    const repoJson = JSON.stringify(repo);
    assert(!/github\.com/i.test(repoJson), `Private repo ${id} contains github.com string!`);
  }

  const localPath = localRepoMap ? localRepoMap[id] : null;
  if (localRepoMap && exp.githubRepo !== null) {
    assert(localPath && fs.existsSync(localPath), `Missing local checkout for public repo ${id}: ${localPath}`);
  }

  let treeSet = null;
  if (localPath && exp.githubRepo !== null) {
    const lsTree = execFileSync('git', ['-C', localPath, '-c', 'core.quotepath=false', 'ls-tree', '-r', '--name-only', repo.fullSha], {
      encoding: 'utf8',
      maxBuffer: 128 * 1024 * 1024,
    });
    treeSet = new Set(lsTree.split(/\r?\n/).filter(Boolean));
  }

  const bIds = new Set();
  for (const tuple of repo.b) {
    assert(Array.isArray(tuple) && tuple.length === 12, `${id} malformed building tuple`);
    const b = decodeBuilding(tuple, repo);
    totalBuildings++;
    assert(!bIds.has(b.id), `Duplicate building id ${b.id} in ${id}`);
    bIds.add(b.id);
    assert(b.distIdx >= 0 && b.distIdx < repo.districts.length, `${id}/${b.id} invalid distIdx ${b.distIdx}`);
    assert(b.langIdx >= 0 && b.langIdx < data.langs.length, `${id}/${b.id} invalid langIdx ${b.langIdx}`);
    assert(b.sccIdx >= 0 && b.sccIdx < repo.sccCatalog.length, `${id}/${b.id} invalid sccIdx ${b.sccIdx}`);
    assert(Number.isFinite(b.prodSloc) && b.prodSloc >= 0, `${id}/${b.id} invalid prodSloc: ${b.prodSloc}`);
    assert(Number.isFinite(b.testSloc) && b.testSloc >= 0, `${id}/${b.id} invalid testSloc: ${b.testSloc}`);
    assert(b.prodSloc + b.testSloc > 0, `${id}/${b.id} has zero total SLOC`);
    assert(Number.isFinite(b.prodFiles) && b.prodFiles >= 0, `${id}/${b.id} invalid prodFiles`);
    assert(Number.isFinite(b.testFiles) && b.testFiles >= 0, `${id}/${b.id} invalid testFiles`);
    assert(b.topFile && typeof b.topFile.path === 'string' && b.topFile.lines > 0, `${id}/${b.id} invalid topFile`);

    if (treeSet) {
      assert(treeSet.has(b.topFile.path), `${id}/${b.id} topFile missing at ${repo.fullSha}:${b.topFile.path}`);
      gitVerifiedCount++;
    }
  }

  if (localPath && exp.githubRepo !== null) {
    for (const lmId of repo.landmarks || []) {
      const tuple = repo.b.find((t) => t[0] === lmId);
      if (tuple) {
        const b = decodeBuilding(tuple, repo);
        execFileSync('git', ['-C', localPath, 'cat-file', '-e', `${repo.fullSha}:${b.topFile.path}`], {
          stdio: 'ignore',
        });
      }
    }
  }

  for (const e of repo.cycleEdges) {
    assert(Array.isArray(e) && e.length === 3, `${id} malformed cycleEdge (must be [from, to, kind] without count)`);
    assert(bIds.has(e[0]) && bIds.has(e[1]), `${id} cycleEdge invalid endpoints: ${e[0]} -> ${e[1]}`);
  }
}

console.log(`PASS [repos] All 8 repos, SHAs, private-repo null guards, ${totalDistricts} districts & ${totalBuildings} buildings verified`);

if (localRepoMap) {
  console.log(`PASS [git] Verified all ${gitVerifiedCount} public-repo topFile paths at <fullSha>:<path> (ls-tree + cat-file -e)`);
} else {
  console.log('SKIP [git] (pass --repos-config <path> or CODE_CITY_REPOS_CONFIG to verify local git trees)');
}

const grok = byId.get('grok-build');
assert(grok.cycleEdges.length === 0, `grok-build must have 0 crate cycleEdges, got ${grok.cycleEdges.length}`);
assert(grok.b.every((t) => t[9] === 0), 'grok-build must have no buildings marked in cycle');

const pa = byId.get('pure-agent');
assert(
  pa.cycleEdges.some((e) => e[0] === 'tui-src' && e[1] === 'tui-src' && e[2] === 'runtime'),
  'pure-agent must encode tui-src -> tui-src runtime self-loop'
);
assert(
  !pa.cycleEdges.some((e) => e[0] === 'tui-src' && e[1] === 'tui-input'),
  'pure-agent must not link tui-src -> tui-input'
);
console.log('PASS [graph] Verified grok-build 0 crate cycles, pure-agent tui-src self-loop, and zero count fields');

const flowink = byId.get('flowink');
const mpTuple = flowink.b.find((t) => t[2] === 'electron/mainProcess/runtime');
const ocTuple = flowink.b.find((t) => t[2] === 'providers/opencode/src/internal/runtime');
assert(Boolean(mpTuple), 'FlowInk missing electron/mainProcess/runtime');
assert(Boolean(ocTuple), 'FlowInk missing providers/opencode/src/internal/runtime');

const mpRatio = (mpTuple[6] / (mpTuple[5] + mpTuple[6])) * 100;
const ocRatio = (ocTuple[6] / (ocTuple[5] + ocTuple[6])) * 100;
assert(mpRatio >= 72 && mpRatio <= 75, `FlowInk electron/mainProcess/runtime test share ${mpRatio.toFixed(1)}% not in [72%, 75%]`);
assert(ocRatio >= 62 && ocRatio <= 66, `FlowInk providers/opencode/src/internal/runtime test share ${ocRatio.toFixed(1)}% not in [62%, 66%]`);
console.log(
  `PASS [flowink towers] mainProcess/runtime=${mpRatio.toFixed(1)}% (in 72-75%), opencode/runtime=${ocRatio.toFixed(1)}% (in 62-66%)`
);

const PLACEHOLDER_RE = /\b(TODO|FIXME|NaN|undefined)\b/;
assert(!PLACEHOLDER_RE.test(raw), 'Placeholder or NaN token found in code-city-data.json');
assert(!/[A-Z]:\\|[A-Z]:\/(scratch|WorkStation|FlowInk|orca)/i.test(raw), 'Local filesystem path leaked into code-city-data.json');
console.log('PASS [copy] Clean public dataset with zero placeholder tokens or local paths');
