// Motion CAPTCHA prototype — random-dot kinematogram.
// Dots inside the glyph mask move coherently; background dots move randomly.
// The character exists only in motion: any single frame is pure noise.
// Client-side only, no server, no tracking. Research prototype (CHAMSIN 2019).
const app = document.querySelector('#tool-app');
app.innerHTML = `
<style>
.app-motion-captcha .mc-controls{display:flex;gap:12px;flex-wrap:wrap;align-items:end}
.app-motion-captcha button,.app-motion-captcha select,.app-motion-captcha input{min-height:44px}
.app-motion-captcha canvas{touch-action:none;width:100%;max-width:480px;height:auto;background:#111;border-radius:8px;display:block}
@media (max-width:480px){.app-motion-captcha .mc-controls{flex-direction:column;align-items:stretch}.app-motion-captcha button{width:100%}}
</style>
<div class="mc-controls">
  <div class="field"><label for="mc-difficulty">Difficulty</label>
    <select id="mc-difficulty" aria-label="Difficulty">
      <option value="easy">Easy</option>
      <option value="medium" selected>Medium</option>
      <option value="hard">Hard</option>
    </select></div>
  <button id="mc-pause" class="button secondary" aria-pressed="false">Pause</button>
</div>
<canvas id="mc-canvas" width="480" height="320" role="img" aria-label="Moving dots hiding one character" aria-describedby="mc-hint"></canvas>
<p class="hint" id="mc-hint">Watch the motion — one letter or digit is hidden in the dots. A screenshot shows only noise.</p>
<div class="mc-controls">
  <div class="field"><label for="mc-answer">What character do you see?</label>
    <input id="mc-answer" type="text" maxlength="1" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase" aria-describedby="mc-status"/></div>
  <button id="mc-verify">Verify</button>
  <button id="mc-new" class="button secondary">New challenge</button>
</div>
<p id="mc-status" class="status" role="status" aria-live="polite"></p>
<div class="mc-controls">
  <button id="mc-fallback" class="button secondary">I can't use motion — use alternative challenge</button>
</div>
<div id="mc-alt" hidden>
  <p class="hint" id="mc-alt-question"></p>
  <div class="mc-controls">
    <div class="field"><label for="mc-alt-answer">Alternative answer</label>
      <input id="mc-alt-answer" type="text" inputmode="numeric" autocomplete="off" aria-describedby="mc-alt-status"/></div>
    <button id="mc-alt-verify">Verify alternative</button>
  </div>
  <p id="mc-alt-status" class="status" role="status" aria-live="polite"></p>
</div>
<section aria-label="Accessible alternative">
  <h3>Accessible alternative</h3>
  <p class="hint">Motion perception varies, and some people cannot use this challenge at all. That is a real limit of the idea: any production use must offer another path, such as a plain-text or audio alternative. The button above opens a separate non-motion demo challenge instead; it never reveals the motion character.</p>
</section>
<p class="hint">Generated and checked entirely in your browser. No server, no tracking, no cookies.</p>`;

const $ = (s) => document.querySelector(s);
const canvas = $('#mc-canvas');
const ctx = canvas.getContext('2d');
const W = 480, H = 320;
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
// Uniform spatial density everywhere: glyph dots are a subset of a uniform
// field; only their velocity differs. A static frame leaks nothing.
const LEVELS = {
  easy:   { dots: 1600, speed: 1.0, coherence: 1.0 },
  medium: { dots: 2200, speed: 1.4, coherence: 0.85 },
  hard:   { dots: 3000, speed: 1.8, coherence: 0.65 },
};
// Matched palettes: glyph and noise dots share colours, no near-black dots
// that could read as static text in a single frame.
const PALETTE = ['#f5f5f5', '#d9d9d9', '#bfbfbf', '#e8e8e8', '#cccccc'];

let answer = '';
let dots = [];
let mask = null;
let raf = null;
let paused = false;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = Math.min(canvas.clientWidth || W, W);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssW * (H / W) * dpr);
}
new ResizeObserver(fitCanvas).observe(canvas);
fitCanvas();

function buildMask(char) {
  const off = document.createElement('canvas');
  off.width = W; off.height = H;
  const octx = off.getContext('2d');
  octx.fillStyle = '#000';
  octx.fillRect(0, 0, W, H);
  octx.fillStyle = '#fff';
  octx.font = 'bold 240px Arial, sans-serif';
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';
  // soft outline pass widens the glyph slightly for coherent grouping
  octx.strokeStyle = 'rgba(255,255,255,0.55)';
  octx.lineWidth = 6;
  octx.strokeText(char, W / 2, H / 2 + 8);
  octx.fillText(char, W / 2, H / 2 + 8);
  return octx.getImageData(0, 0, W, H).data;
}

// Anti-stacking: the glyph centre drifts slowly (±24px) and the coherent
// direction rotates every 30 frames, so stacking/averaging many frames or
// averaging a velocity field smears the glyph away instead of revealing it.
// Patch-correlated direction jitter (Round 2): 48px cells each own a
// uniform ±110° offset drawn once per challenge; a coherent dot takes the
// offset of its spawn cell (refreshed from its current cell at each 30-
// frame rotation), so neighbouring signal dots share one exact velocity
// and cone/log-likelihood evidence is correlated, not independent. The
// marginal per-dot distribution is unchanged (uniform ±110°, mean
// resultant 0.49, effective coherence ≈0.49×coherence), which is what
// human motion grouping integrates. Honest limits (Rounds 1–2): a
// distribution-aware attacker and longer captures still recover much of
// the glyph in simulation, and a local motion-energy attacker is stronger
// against patches than against per-dot jitter.
let frameCount = 0;
let driftPhaseX = 0, driftPhaseY = 0;
const DRIFT_AMP = 24;
const ROTATE_EVERY = 30;
// Direction-jitter half-width (degrees), drawn per patch (not per dot);
// mean resultant ≈0.49, effective coherence ≈0.49 easy / 0.42 medium /
// 0.32 hard (readability floor, unchanged from Round 1).
const JITTER_DEG = 110;
const JITTER_RAD = (JITTER_DEG * Math.PI) / 180;
// Patch cell size (px); lookup is two divisions per spawn/rotation over a
// 10×7 table for the 480×320 canvas — negligible on a phone.
const PATCH_PX = 48;
const PATCH_COLS = Math.ceil(W / PATCH_PX);
const PATCH_ROWS = Math.ceil(H / PATCH_PX);
let patchOffsets = null;
function drawPatchTable() {
  patchOffsets = new Float32Array(PATCH_COLS * PATCH_ROWS);
  for (let i = 0; i < patchOffsets.length; i++) {
    patchOffsets[i] = (Math.random() * 2 - 1) * JITTER_RAD;
  }
}
function patchJitterAt(x, y) {
  const cx = Math.min(PATCH_COLS - 1, Math.max(0, (x / PATCH_PX) | 0));
  const cy = Math.min(PATCH_ROWS - 1, Math.max(0, (y / PATCH_PX) | 0));
  return patchOffsets[cy * PATCH_COLS + cx];
}
function driftOffset() {
  return {
    dx: Math.sin(driftPhaseX) * DRIFT_AMP,
    dy: Math.sin(driftPhaseY) * (DRIFT_AMP * 0.66),
  };
}
function inMask(x, y) {
  const { dx, dy } = driftOffset();
  const xi = Math.max(0, Math.min(W - 1, (x - dx) | 0));
  const yi = Math.max(0, Math.min(H - 1, (y - dy) | 0));
  return mask[(yi * W + xi) * 4] > 128;
}

function spawn(level) {
  const a = Math.random() * Math.PI * 2;
  const coherent = Math.random() < level.coherence;
  const x = Math.random() * W, y = Math.random() * H;
  // Patch-correlated jitter: offset of the spawn cell, kept for the dot's
  // lifetime, refreshed from its current cell at each direction rotation.
  const jitter = patchJitterAt(x, y);
  // Uniform spawn over the whole canvas — never biased toward the glyph.
  // Density inside the glyph equals density outside by construction.
  return {
    x, y,
    coherent,
    jitter,
    cvx: coherent ? Math.cos(dirAngle + jitter) * level.speed : Math.cos(a) * level.speed,
    cvy: coherent ? Math.sin(dirAngle + jitter) * level.speed : Math.sin(a) * level.speed,
    bvx: Math.cos(a) * level.speed,
    bvy: Math.sin(a) * level.speed,
    // Short lifetime: re-randomised every few frames so trajectories
    // cannot be tracked long enough for naive optical-flow isolation.
    life: 4 + Math.random() * 8,
    color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
  };
}

let dirVx = 0, dirVy = 0;
let dirAngle = 0;
function newChallenge() {
  const level = LEVELS[$('#mc-difficulty').value];
  answer = CHARS[Math.floor(Math.random() * CHARS.length)];
  mask = buildMask(answer);
  const dir = Math.random() * Math.PI * 2;
  dirAngle = dir;
  dirVx = Math.cos(dir) * level.speed;
  dirVy = Math.sin(dir) * level.speed;
  frameCount = 0;
  driftPhaseX = Math.random() * Math.PI * 2;
  driftPhaseY = Math.random() * Math.PI * 2;
  drawPatchTable();
  dots = Array.from({ length: level.dots }, () => spawn(level));
  $('#mc-answer').value = '';
  $('#mc-status').textContent = '';
  $('#mc-status').className = 'status';
  $('#mc-alt').hidden = true;
  if (reducedMotion.matches && !paused) {
    setPaused(true);
    $('#mc-status').textContent = 'Motion is paused because your system prefers reduced motion. Press Resume to play the challenge, or use the alternative challenge below.';
  }
  if (!raf && !paused) raf = requestAnimationFrame(frame);
  else drawOnce();
}

function drawOnce() {
  const sx = canvas.width / W, sy = canvas.height / H;
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const d of dots) {
    ctx.fillStyle = d.color;
    ctx.fillRect(d.x * sx, d.y * sy, 2.4 * sx, 2.4 * sy);
  }
}

function frame() {
  raf = null;
  if (paused || document.hidden) return;
  const level = LEVELS[$('#mc-difficulty').value];
  frameCount++;
  driftPhaseX += 0.011;
  driftPhaseY += 0.0073;
  if (frameCount % ROTATE_EVERY === 0) {
    const dir = Math.random() * Math.PI * 2;
    dirAngle = dir;
    dirVx = Math.cos(dir) * level.speed;
    dirVy = Math.sin(dir) * level.speed;
    for (const d of dots) if (d.coherent) {
      d.jitter = patchJitterAt(d.x, d.y);
      d.cvx = Math.cos(dirAngle + d.jitter) * level.speed;
      d.cvy = Math.sin(dirAngle + d.jitter) * level.speed;
    }
  }
  const sx = canvas.width / W, sy = canvas.height / H;
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const d of dots) {
    const inside = inMask(d.x, d.y);
    d.x += inside ? d.cvx : d.bvx;
    d.y += inside ? d.cvy : d.bvy;
    if (--d.life <= 0 || d.x < 0 || d.x >= W || d.y < 0 || d.y >= H) {
      Object.assign(d, spawn(level));
    }
    // Every dot draws every frame, same size and palette: static density
    // is uniform inside and outside the glyph.
    ctx.fillStyle = d.color;
    ctx.fillRect(d.x * sx, d.y * sy, 2.4 * sx, 2.4 * sy);
  }
  raf = requestAnimationFrame(frame);
}

function setPaused(value) {
  paused = value;
  const btn = $('#mc-pause');
  btn.textContent = paused ? 'Resume' : 'Pause';
  btn.setAttribute('aria-pressed', String(paused));
  if (paused) {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    drawOnce();
  } else if (!raf) {
    raf = requestAnimationFrame(frame);
  }
}
$('#mc-pause').onclick = () => setPaused(!paused);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  } else if (!paused && !raf) {
    raf = requestAnimationFrame(frame);
  }
});

$('#mc-verify').onclick = () => {
  const guess = $('#mc-answer').value.trim().toUpperCase();
  const status = $('#mc-status');
  if (!guess) {
    status.textContent = 'Type the character you see first.';
    status.className = 'status error';
    return;
  }
  if (guess === answer) {
    status.textContent = 'Correct — human motion perception wins this round. New challenge loaded.';
    status.className = 'status success';
    setTimeout(newChallenge, 1200);
  } else {
    status.textContent = 'Not that one. Keep watching the motion, or load a new challenge.';
    status.className = 'status error';
  }
};
$('#mc-new').onclick = newChallenge;
$('#mc-difficulty').onchange = newChallenge;
$('#mc-answer').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') $('#mc-verify').click();
});
let altAnswer = null;
$('#mc-fallback').onclick = () => {
  // Separate non-motion demo challenge. Never reveals the motion answer.
  const a = 3 + Math.floor(Math.random() * 12);
  const b = 3 + Math.floor(Math.random() * 12);
  altAnswer = a + b;
  $('#mc-alt-question').textContent = `Alternative demo challenge (separate from the motion character): what is ${a} + ${b}?`;
  $('#mc-alt-answer').value = '';
  $('#mc-alt-status').textContent = '';
  $('#mc-alt').hidden = false;
  $('#mc-alt-answer').focus();
};
$('#mc-alt-verify').onclick = () => {
  const guess = parseInt($('#mc-alt-answer').value.trim(), 10);
  const status = $('#mc-alt-status');
  if (guess === altAnswer) {
    status.textContent = 'Correct — alternative demo challenge passed. (A production system would verify this server-side.)';
    status.className = 'status success';
  } else {
    status.textContent = 'Not that one. Try again, or press the alternative button for a new question.';
    status.className = 'status error';
  }
};

newChallenge();
