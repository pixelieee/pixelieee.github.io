#!/usr/bin/env node
/**
 * Portable consistency & integrity verification for `src/data/code-city-data.json`.
 *
 * Usage:
 *   node scripts/verify-code-city-data.mjs
 *   node scripts/verify-code-city-data.mjs --repos-config <path/to/local-repos.json>
 *   CODE_CITY_REPOS_CONFIG=<path/to/local-repos.json> node scripts/verify-code-city-data.mjs
 *
 * Checks:
 *  1. Compact JSON size <= 120 KB
 *  2. All 8 repos match pinned 40-char Commit SHAs verbatim
 *  3. Private repos (flowink, orca) strictly enforce githubRepo === null & zero github.com leaks
 *  4. Every building has valid non-NaN SLOC/file counts and prodSloc + testSloc > 0
 *  5. Every cycleEdge references existing buildings and contains no unmeasured `count` field
 *  6. Architecture truth checks (Grok Build 0 crate cycles; Pure Agent tui-src self-loop)
 *  7. FlowInk test-inflated tower SLOC shares match source audit (72%-75% & 62%-66%)
 *  8. When `--repos-config` / `CODE_CITY_REPOS_CONFIG` is provided, verifies all public-repo
 *     topFile paths exist at <fullSha>:<path> via `git cat-file -e` (otherwise prints SKIP [git])
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, '../src/data/code-city-data.json');

const EXPECTED_REPOS = {
  'pure-agent': { sha: '35f96f9b2aab56ce7502d2f72d96c7b1eeb622ea', githubRepo: 'pixelieee/pure-agent' },
  pi: { sha: '6f7551516b84278eb9da1c340c8e7bc66be1a6ba', githubRepo: 'earendil-works/pi' },
  opencode: { sha: '03e67171ab2dc1e7f16e8cebfbc7f778f61b89f0', githubRepo: 'anomalyco/opencode' },
  orca: { sha: 'f437f307760805693f19c31ed3658fbc21c659bf', githubRepo: null },
  hermes: { sha: '0d5fdd60da58153b07f6197d95664389a28e4cb5', githubRepo: 'NousResearch/hermes-agent' },
  codex: { sha: '44fe510ce3ee61c8ef623adcbf89b901c73ddd61', githubRepo: 'openai/codex' },
  'grok-build': { sha: '2bdd1d6a6369de0e8c68132ea4539e9abd9e14a8', githubRepo: 'xai-org/grok-build' },
  flowink: { sha: 'd7ee91355cdfea8a739970397e9ede1b1a333c3f', githubRepo: null },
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

const reposConfigPath = parseReposConfigPath();
let localRepoMap = null;
if (reposConfigPath) {
  assert(fs.existsSync(reposConfigPath), `Repos config file not found: ${reposConfigPath}`);
  localRepoMap = JSON.parse(fs.readFileSync(reposConfigPath, 'utf8'));
}

const raw = fs.readFileSync(DATA_PATH, 'utf8');
const byteLen = Buffer.byteLength(raw, 'utf8');
assert(byteLen <= 120 * 1024, `Dataset exceeds 120 KB budget: ${(byteLen / 1024).toFixed(1)} KB`);
console.log(`PASS [size] ${(byteLen / 1024).toFixed(1)} KB <= 120 KB`);

const data = JSON.parse(raw);
assert(Array.isArray(data.repos) && data.repos.length === 8, `Expected 8 repos, got ${data.repos?.length}`);

const byId = new Map(data.repos.map((r) => [r.id, r]));
let totalBuildings = 0;
let gitVerifiedCount = 0;

for (const [id, exp] of Object.entries(EXPECTED_REPOS)) {
  const repo = byId.get(id);
  assert(Boolean(repo), `Missing repository: ${id}`);
  assert(repo.fullSha === exp.sha, `${id} fullSha mismatch: ${repo.fullSha} !== ${exp.sha}`);
  assert(/^[0-9a-f]{40}$/.test(repo.fullSha), `${id} fullSha is not 40-char hex`);
  assert(repo.githubRepo === exp.githubRepo, `${id} githubRepo mismatch: ${repo.githubRepo} !== ${exp.githubRepo}`);
  assert(
    repo.buildings.length >= 18 && repo.buildings.length <= 32,
    `${id} building count ${repo.buildings.length} out of [18, 32]`
  );

  if (exp.githubRepo === null) {
    const repoJson = JSON.stringify(repo);
    assert(!/github\.com/i.test(repoJson), `Private repo ${id} contains github.com string!`);
  }

  const localPath = localRepoMap ? localRepoMap[id] : null;
  if (localRepoMap && exp.githubRepo !== null) {
    assert(localPath && fs.existsSync(localPath), `Missing local checkout for public repo ${id}: ${localPath}`);
  }

  const bIds = new Set();
  const dIds = new Set(repo.districts.map((d) => d.id));
  for (const b of repo.buildings) {
    totalBuildings++;
    assert(!bIds.has(b.id), `Duplicate building id ${b.id} in ${id}`);
    bIds.add(b.id);
    assert(dIds.has(b.district), `${id}/${b.id} unknown district ${b.district}`);
    assert(Number.isFinite(b.prodSloc) && b.prodSloc >= 0, `${id}/${b.id} invalid prodSloc: ${b.prodSloc}`);
    assert(Number.isFinite(b.testSloc) && b.testSloc >= 0, `${id}/${b.id} invalid testSloc: ${b.testSloc}`);
    assert(b.prodSloc + b.testSloc > 0, `${id}/${b.id} has zero total SLOC`);
    assert(Number.isFinite(b.prodFiles) && b.prodFiles >= 0, `${id}/${b.id} invalid prodFiles`);
    assert(Number.isFinite(b.testFiles) && b.testFiles >= 0, `${id}/${b.id} invalid testFiles`);
    assert(b.topFile && typeof b.topFile.path === 'string' && b.topFile.lines > 0, `${id}/${b.id} invalid topFile`);

    if (localPath && exp.githubRepo !== null) {
      execFileSync('git', ['-C', localPath, 'cat-file', '-e', `${repo.fullSha}:${b.topFile.path}`], {
        stdio: 'ignore',
      });
      gitVerifiedCount++;
    }
  }

  for (const e of repo.cycleEdges) {
    assert(bIds.has(e.from) && bIds.has(e.to), `${id} cycleEdge invalid endpoints: ${e.from} -> ${e.to}`);
    assert(!('count' in e), `${id} cycleEdge contains unmeasured count field: ${e.from} -> ${e.to}`);
  }
}

console.log(`PASS [repos] All 8 repos, SHAs, private-repo null guards, and ${totalBuildings} buildings verified`);

if (localRepoMap) {
  console.log(`PASS [git] Verified ${gitVerifiedCount} public-repo topFile paths via git cat-file -e <fullSha>:<path>`);
} else {
  console.log('SKIP [git] (pass --repos-config <path> or CODE_CITY_REPOS_CONFIG to verify local git trees)');
}

// Architecture truth assertions
const grok = byId.get('grok-build');
assert(grok.cycleEdges.length === 0, `grok-build must have 0 crate cycleEdges, got ${grok.cycleEdges.length}`);
assert(grok.buildings.every((b) => !b.inCycle), 'grok-build must have no buildings marked inCycle=true');

const pa = byId.get('pure-agent');
assert(
  pa.cycleEdges.some((e) => e.from === 'tui-src' && e.to === 'tui-src' && e.kind === 'runtime'),
  'pure-agent must encode tui-src -> tui-src runtime self-loop'
);
assert(
  !pa.cycleEdges.some((e) => e.from === 'tui-src' && e.to === 'tui-input'),
  'pure-agent must not link tui-src -> tui-input'
);
console.log('PASS [graph] Verified grok-build 0 crate cycles, pure-agent tui-src self-loop, and zero count fields');

// FlowInk tower test-ratio assertions
const flowink = byId.get('flowink');
const mpRuntime = flowink.buildings.find((b) => b.path === 'electron/mainProcess/runtime');
const ocRuntime = flowink.buildings.find((b) => b.path === 'providers/opencode/src/internal/runtime');
assert(Boolean(mpRuntime), 'FlowInk missing electron/mainProcess/runtime');
assert(Boolean(ocRuntime), 'FlowInk missing providers/opencode/src/internal/runtime');

const mpRatio = (mpRuntime.testSloc / (mpRuntime.prodSloc + mpRuntime.testSloc)) * 100;
const ocRatio = (ocRuntime.testSloc / (ocRuntime.prodSloc + ocRuntime.testSloc)) * 100;
assert(mpRatio >= 72 && mpRatio <= 75, `FlowInk electron/mainProcess/runtime test share ${mpRatio.toFixed(1)}% not in [72%, 75%]`);
assert(ocRatio >= 62 && ocRatio <= 66, `FlowInk providers/opencode/src/internal/runtime test share ${ocRatio.toFixed(1)}% not in [62%, 66%]`);
console.log(
  `PASS [flowink towers] mainProcess/runtime=${mpRatio.toFixed(1)}% (in 72-75%), opencode/runtime=${ocRatio.toFixed(1)}% (in 62-66%)`
);

// Public copy & placeholder hygiene scan
const PLACEHOLDER_RE = /\b(TODO|FIXME|NaN|undefined)\b/;
assert(!PLACEHOLDER_RE.test(raw), 'Placeholder or NaN token found in code-city-data.json');
console.log('PASS [copy] Clean public dataset with zero placeholder tokens');
