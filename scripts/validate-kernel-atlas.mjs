#!/usr/bin/env node
// Validates src/data/kernel-atlas/*.json. Fails loudly (exit 1) on any problem.
// Run: npm run validate-kernel-atlas (also runs as part of npm run build)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const err = (m) => errors.push(m);

function load(name) {
  try {
    return JSON.parse(readFileSync(join(root, 'src/data/kernel-atlas', name), 'utf8'));
  } catch (e) {
    err(`${name}: cannot parse JSON — ${e.message}`);
    return null;
  }
}
const kernel = load('kernel.json');
const nodesData = load('nodes.json');
const journeys = load('journeys.json');

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isArr = (v, min = 1) => Array.isArray(v) && v.length >= min;

if (kernel) {
  for (const f of ['dataVersion', 'kernelVersion', 'lastUpdated']) {
    if (!isStr(kernel[f])) err(`kernel.json: missing/empty "${f}"`);
  }
  if (!isArr(kernel.sources)) err('kernel.json: "sources" must be a non-empty array');
}

const nodeIds = new Set();
if (nodesData) {
  if (!isArr(nodesData.layers, 3)) err('nodes.json: "layers" must list at least 3 layers');
  const layerIds = new Set((nodesData.layers ?? []).map((l) => l.id));
  for (const l of nodesData.layers ?? []) {
    if (!isStr(l.id) || !isStr(l.label)) err(`nodes.json: layer missing id/label: ${JSON.stringify(l)}`);
    if (typeof l.y !== 'number' || typeof l.height !== 'number') err(`nodes.json: layer "${l.id}" needs numeric y/height`);
  }
  if (!isArr(nodesData.nodes, 18)) err(`nodes.json: need at least 18 nodes, found ${nodesData.nodes?.length ?? 0}`);
  for (const n of nodesData.nodes ?? []) {
    const at = `node "${n.id ?? '(no id)'}"`;
    if (!isStr(n.id)) { err('nodes.json: node without id'); continue; }
    if (nodeIds.has(n.id)) err(`${at}: duplicate id`);
    nodeIds.add(n.id);
    if (!isStr(n.name)) err(`${at}: missing name`);
    if (!layerIds.has(n.layer)) err(`${at}: unknown layer "${n.layer}"`);
    if (typeof n.x !== 'number' || typeof n.y !== 'number') err(`${at}: x/y must be numbers`);
    if (!isStr(n.summary)) err(`${at}: missing summary`);
    if (!isArr(n.keywords, 3)) err(`${at}: keywords must have at least 3 entries`);
    const L = n.learn ?? {};
    if (!isArr(L.what, 3)) err(`${at}: learn.what needs at least 3 bullets`);
    if (!isArr(L.sourcePaths)) err(`${at}: learn.sourcePaths must be a non-empty array`);
    for (const p of L.sourcePaths ?? []) if (!isStr(p)) err(`${at}: empty source path`);
    if (!isArr(L.interfaces, 2)) err(`${at}: learn.interfaces needs at least 2 entries`);
    if (!isArr(L.learnNext, 2)) err(`${at}: learn.learnNext needs at least 2 links`);
    for (const l of L.learnNext ?? []) if (!isStr(l.label) || !/^https:\/\//.test(l.url ?? '')) err(`${at}: bad learnNext link ${JSON.stringify(l)}`);
    const A = n.attack ?? {};
    if (!isArr(A.entryPoints, 2)) err(`${at}: attack.entryPoints needs at least 2 bullets`);
    if (!isArr(A.bugClasses, 2)) err(`${at}: attack.bugClasses needs at least 2 bullets`);
    if (!isStr(A.impact)) err(`${at}: attack.impact missing`);
    if (!isArr(A.mitigations, 2)) err(`${at}: attack.mitigations needs at least 2 bullets (defensive side is mandatory)`);
    if (!['Low', 'Medium', 'High'].includes(A.risk?.level)) err(`${at}: attack.risk.level must be Low/Medium/High`);
    if (!isStr(A.risk?.justification)) err(`${at}: attack.risk.justification missing`);
    if (!isArr(n.references)) err(`${at}: references must be a non-empty array`);
    if (!(n.references ?? []).some((r) => (r.url ?? '').startsWith('https://docs.kernel.org/'))) {
      err(`${at}: needs at least one docs.kernel.org reference`);
    }
  }
  for (const e of nodesData.edges ?? []) {
    if (!nodeIds.has(e.from)) err(`edge from unknown node "${e.from}"`);
    if (!nodeIds.has(e.to)) err(`edge to unknown node "${e.to}"`);
    if (!isStr(e.label)) err(`edge ${e.from}->${e.to}: missing label (edges must mean something)`);
  }
  if (!isArr(nodesData.edges, 10)) err('nodes.json: expected at least 10 meaningful edges');
}

if (journeys) {
  if (!isArr(journeys.scenarios, 3)) err('journeys.json: need at least 3 scenarios');
  for (const s of journeys.scenarios ?? []) {
    if (!isStr(s.id) || !isStr(s.title)) err(`journey missing id/title: ${JSON.stringify(s.id)}`);
    if (!isArr(s.steps, 7) || s.steps.length > 10) err(`journey "${s.id}": needs 7-10 steps, found ${s.steps?.length}`);
    for (const [i, st] of (s.steps ?? []).entries()) {
      if (!nodeIds.has(st.node)) err(`journey "${s.id}" step ${i + 1}: unknown node "${st.node}"`);
      if (st.edge) for (const end of st.edge) if (!nodeIds.has(end)) err(`journey "${s.id}" step ${i + 1}: edge references unknown node "${end}"`);
      if (!isStr(st.title) || !isStr(st.caption)) err(`journey "${s.id}" step ${i + 1}: missing title/caption`);
    }
  }
}

if (errors.length) {
  console.error(`\n✗ Data validation FAILED with ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`✓ Data validation passed: ${nodeIds.size} nodes, ${nodesData.edges.length} edges, ${journeys.scenarios.length} journeys (kernel ${kernel.kernelVersion}, updated ${kernel.lastUpdated}).`);
