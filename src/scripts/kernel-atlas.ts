// Kernel Atlas — all interactivity. Vanilla TS, no dependencies.
// Content comes from the JSON embedded by index.astro (src/data/*.json).
type Risk = { level: string; justification: string };
type NodeT = {
  id: string; name: string; layer: string; x: number; y: number; summary: string;
  keywords: string[];
  learn: { what: string[]; sourcePaths: string[]; interfaces: string[]; learnNext: { label: string; url: string }[] };
  attack: { entryPoints: string[]; bugClasses: string[]; impact: string; mitigations: string[]; risk: Risk };
  references: { label: string; url: string }[];
};
type Edge = { from: string; to: string; label: string };
type Step = { node: string; edge?: [string, string]; title: string; caption: string };
type Scenario = { id: string; title: string; description: string; steps: Step[] };

const raw = document.getElementById('atlas-data')!.textContent!;
const data = JSON.parse(raw) as { nodes: NodeT[]; edges: Edge[]; journeys: Scenario[]; layerLabel: Record<string, string> };
const byId = new Map(data.nodes.map((n) => [n.id, n]));
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let mode: 'learn' | 'attack' = 'learn';
let selected: string | null = null;

/* ---------------- pan / zoom ---------------- */
const viewport = $('viewport'), stage = $('stage');
const STAGE_W = 1240, STAGE_H = 980;
let scale = 1, tx = 0, ty = 0;
function applyTransform() {
  stage.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
}
function fitView() {
  const r = viewport.getBoundingClientRect();
  const fit = Math.min(r.width / STAGE_W, r.height / STAGE_H);
  // On narrow screens keep nodes tappable: don't shrink below 0.58; user pans instead.
  scale = Math.max(fit, Math.min(0.64, r.width / 500));
  if (r.width >= 900) scale = fit;
  tx = (r.width - STAGE_W * scale) / 2;
  ty = Math.max(0, (r.height - STAGE_H * scale) / 2);
  if (scale > fit) { tx = Math.min(0, tx); ty = 0; }
  applyTransform();
}
function zoomAt(cx: number, cy: number, factor: number) {
  const next = Math.min(2.4, Math.max(0.25, scale * factor));
  const k = next / scale;
  tx = cx - (cx - tx) * k; ty = cy - (cy - ty) * k; scale = next;
  applyTransform();
}
function centerOn(node: NodeT) {
  const r = viewport.getBoundingClientRect();
  if (scale < 0.64) scale = 0.64;
  tx = r.width / 2 - node.x * scale;
  ty = r.height / 2 - node.y * scale;
  applyTransform();
}
$('zoom-in').addEventListener('click', () => { const r = viewport.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, 1.3); });
$('zoom-out').addEventListener('click', () => { const r = viewport.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, 1 / 1.3); });
$('zoom-reset').addEventListener('click', fitView);
viewport.addEventListener('wheel', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  const r = viewport.getBoundingClientRect();
  zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.12 : 1 / 1.12);
}, { passive: false });

const pointers = new Map<number, { x: number; y: number }>();
let pinchDist = 0, dragged = false;
viewport.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  dragged = false;
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
  }
});
viewport.addEventListener('pointermove', (e) => {
  const prev = pointers.get(e.pointerId);
  if (!prev) return;
  const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    if (Math.abs(dx) + Math.abs(dy) > 2) { dragged = true; viewport.classList.add('dragging'); }
    if (dragged) { tx += dx; ty += dy; applyTransform(); }
  } else if (pointers.size === 2) {
    dragged = true;
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const r = viewport.getBoundingClientRect();
    if (pinchDist > 0) zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, d / pinchDist);
    pinchDist = d;
  }
});
const endPointer = (e: PointerEvent) => {
  pointers.delete(e.pointerId);
  if (pointers.size === 0) viewport.classList.remove('dragging');
};
viewport.addEventListener('pointerup', endPointer);
viewport.addEventListener('pointercancel', endPointer);

/* ---------------- edges highlight ---------------- */
const edgeEls = [...document.querySelectorAll<SVGLineElement>('.edge')];
const nodeEls = new Map([...document.querySelectorAll<HTMLButtonElement>('.node')].map((el) => [el.dataset.id!, el]));
function highlightEdges(id: string | null) {
  const connected = new Set<string>();
  for (const el of edgeEls) {
    const on = !!id && (el.dataset.from === id || el.dataset.to === id);
    el.classList.toggle('hl', on);
    el.classList.toggle('dim', !!id && !on);
    if (on) { connected.add(el.dataset.from!); connected.add(el.dataset.to!); }
  }
  for (const [nid, el] of nodeEls) el.classList.toggle('dim', !!id && nid !== id && !connected.has(nid));
}

/* ---------------- detail panel ---------------- */
const panel = $('panel'), panelBody = $('panel-body');
const ul = (items: string[]) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
const chips = (items: string[]) => `<div class="chips">${items.map((i) => `<code>${esc(i)}</code>`).join('')}</div>`;
const links = (items: { label: string; url: string }[]) =>
  `<ul>${items.map((i) => `<li><a href="${esc(i.url)}" rel="noopener">${esc(i.label)}</a></li>`).join('')}</ul>`;

function renderPanel(n: NodeT) {
  const head = `<span class="layer-tag">${esc(data.layerLabel[n.layer] ?? n.layer)}</span>
    <h2>${esc(n.name)}</h2><p class="summary">${esc(n.summary)}</p>`;
  if (mode === 'learn') {
    panelBody.innerHTML = head + `
      <div class="mode-banner">Mode: Learn</div>
      <h3>What it does</h3>${ul(n.learn.what)}
      <h3>Where it lives in the source tree</h3>${chips(n.learn.sourcePaths)}
      <h3>Syscalls / interfaces that reach it</h3>${chips(n.learn.interfaces)}
      <h3>Learn next</h3>${links(n.learn.learnNext)}
      <h3>References</h3>${links(n.references)}`;
  } else {
    const r = n.attack.risk;
    panelBody.innerHTML = head + `
      <div class="mode-banner">Mode: Attack Surface — educational &amp; defensive only</div>
      <p class="risk-line">Exposure (editorial): <span class="risk-${r.level.toLowerCase()}">${esc(r.level)}</span> — ${esc(r.justification)}</p>
      <h3>Entry points</h3>${ul(n.attack.entryPoints)}
      <h3>Historical bug classes</h3>${ul(n.attack.bugClasses)}
      <h3>Why it matters</h3><p>${esc(n.attack.impact)}</p>
      <h3>Mitigations — the defensive side</h3>${ul(n.attack.mitigations)}
      <h3>References</h3>${links(n.references)}`;
  }
}
function selectNode(id: string, center = false) {
  const n = byId.get(id);
  if (!n) return;
  selected = id;
  for (const [nid, el] of nodeEls) el.classList.toggle('selected', nid === id);
  highlightEdges(id);
  renderPanel(n);
  panel.hidden = false;
  if (center) centerOn(n);
}
function closePanel() {
  panel.hidden = true;
  selected = null;
  for (const el of nodeEls.values()) el.classList.remove('selected');
  highlightEdges(null);
}
$('panel-close').addEventListener('click', closePanel);
for (const [id, el] of nodeEls) {
  el.addEventListener('click', () => { if (!dragged) selectNode(id); });
  el.addEventListener('mouseenter', () => highlightEdges(id));
  el.addEventListener('mouseleave', () => highlightEdges(selected));
  el.addEventListener('focus', () => highlightEdges(id));
  el.addEventListener('blur', () => highlightEdges(selected));
}

/* ---------------- mode toggle ---------------- */
function setMode(m: 'learn' | 'attack') {
  mode = m;
  document.querySelector('.kernel-atlas-app')!.setAttribute('data-mode', m);
  $('mode-learn').setAttribute('aria-pressed', String(m === 'learn'));
  $('mode-attack').setAttribute('aria-pressed', String(m === 'attack'));
  if (selected) renderPanel(byId.get(selected)!);
}
document.querySelector('.kernel-atlas-app')!.setAttribute('data-mode', 'learn');
$('mode-learn').addEventListener('click', () => setMode('learn'));
$('mode-attack').addEventListener('click', () => setMode('attack'));

/* ---------------- search ---------------- */
const search = $<HTMLInputElement>('search'), results = $('search-results');
let resultIds: string[] = [], activeIdx = -1;
function runSearch(q: string) {
  q = q.trim().toLowerCase();
  if (!q) { results.hidden = true; resultIds = []; return; }
  const hits = data.nodes.filter((n) =>
    n.name.toLowerCase().includes(q) || n.summary.toLowerCase().includes(q) ||
    n.keywords.some((k) => k.toLowerCase().includes(q)) ||
    n.learn.interfaces.some((i) => i.toLowerCase().includes(q)));
  resultIds = hits.map((n) => n.id);
  activeIdx = hits.length ? 0 : -1;
  results.innerHTML = hits.length
    ? hits.map((n, i) => `<li><button role="option" data-id="${n.id}" class="${i === 0 ? 'active' : ''}" aria-selected="${i === 0}"><span>${esc(n.name)}</span><small>${esc(data.layerLabel[n.layer] ?? '')}</small></button></li>`).join('')
    : '<li><button disabled>No matching subsystem</button></li>';
  results.hidden = false;
  results.querySelectorAll<HTMLButtonElement>('button[data-id]').forEach((b) =>
    b.addEventListener('click', () => chooseResult(b.dataset.id!)));
}
function chooseResult(id: string) {
  results.hidden = true;
  search.value = '';
  selectNode(id, true);
  nodeEls.get(id)?.focus({ preventScroll: true });
}
function moveActive(delta: number) {
  if (!resultIds.length) return;
  activeIdx = (activeIdx + delta + resultIds.length) % resultIds.length;
  results.querySelectorAll<HTMLButtonElement>('button[data-id]').forEach((b, i) => {
    b.classList.toggle('active', i === activeIdx);
    b.setAttribute('aria-selected', String(i === activeIdx));
  });
}
search.addEventListener('input', () => runSearch(search.value));
search.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1); }
  else if (e.key === 'Enter' && activeIdx >= 0) { e.preventDefault(); chooseResult(resultIds[activeIdx]); }
  else if (e.key === 'Escape') { results.hidden = true; search.blur(); }
});
document.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement;
  const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
  if (e.key === '/' && !typing) { e.preventDefault(); search.focus(); }
  else if (e.key === 'Escape' && !panel.hidden) closePanel();
});
document.addEventListener('click', (e) => {
  if (!(e.target as HTMLElement).closest('.search-wrap')) results.hidden = true;
});

/* ---------------- journey player ---------------- */
const tabs = $('scenario-tabs');
let scenario: Scenario | null = null, stepIdx = -1, timer: number | undefined;
data.journeys.forEach((s, i) => {
  const b = document.createElement('button');
  b.textContent = s.title;
  b.setAttribute('aria-pressed', String(i === 0));
  b.addEventListener('click', () => loadScenario(s, b));
  tabs.appendChild(b);
});
function loadScenario(s: Scenario, btn?: HTMLButtonElement) {
  stopPlay();
  scenario = s; stepIdx = -1;
  tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  $('j-title').textContent = s.title;
  $('j-caption').textContent = s.description + (reducedMotion ? ' Reduced motion is on: use Next/Previous to step through.' : ' Press Play, or step through manually.');
  updateJourneyUI();
  clearJourneyHighlight();
}
function clearJourneyHighlight() {
  for (const el of nodeEls.values()) el.classList.remove('journey-active');
  for (const el of edgeEls) el.classList.remove('journey');
}
function showStep(i: number) {
  if (!scenario) return;
  stepIdx = Math.max(0, Math.min(scenario.steps.length - 1, i));
  const st = scenario.steps[stepIdx];
  $('j-title').textContent = `${stepIdx + 1}. ${st.title}`;
  $('j-caption').textContent = st.caption;
  clearJourneyHighlight();
  nodeEls.get(st.node)?.classList.add('journey-active');
  if (st.edge) {
    const [a, b] = st.edge;
    for (const el of edgeEls) {
      if ((el.dataset.from === a && el.dataset.to === b) || (el.dataset.from === b && el.dataset.to === a)) el.classList.add('journey');
    }
  }
  const n = byId.get(st.node);
  if (n) centerOn(n);
  updateJourneyUI();
}
function updateJourneyUI() {
  const total = scenario?.steps.length ?? 0;
  $('j-counter').textContent = `${stepIdx + 1} / ${total}`;
  ($('j-progress') as HTMLElement).style.width = total ? `${((stepIdx + 1) / total) * 100}%` : '0';
  ($('j-prev') as HTMLButtonElement).disabled = stepIdx <= 0;
  ($('j-next') as HTMLButtonElement).disabled = stepIdx >= total - 1;
}
function stopPlay() {
  if (timer) { clearInterval(timer); timer = undefined; }
  $('j-play').textContent = '▶ Play';
}
$('j-play').addEventListener('click', () => {
  if (!scenario) return;
  if (timer) { stopPlay(); return; }
  if (stepIdx >= scenario.steps.length - 1) stepIdx = -1;
  $('j-play').textContent = '❚❚ Pause';
  showStep(stepIdx + 1);
  timer = window.setInterval(() => {
    if (!scenario || stepIdx >= scenario.steps.length - 1) { stopPlay(); return; }
    showStep(stepIdx + 1);
  }, reducedMotion ? 6000 : 4200);
});
$('j-next').addEventListener('click', () => { stopPlay(); showStep(stepIdx + 1); });
$('j-prev').addEventListener('click', () => { stopPlay(); showStep(stepIdx - 1); });

/* ---------------- init ---------------- */
fitView();
window.addEventListener('resize', fitView);
if (data.journeys[0]) loadScenario(data.journeys[0], tabs.querySelector('button') ?? undefined);
