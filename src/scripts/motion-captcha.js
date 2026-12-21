// Motion CAPTCHA prototype — random-dot kinematogram (Astra Phase 1).
// Dots inside the glyph mask move coherently; background dots move randomly.
// The character exists only in motion. Uniform spawn is not a guarantee of
// uniform frame density (historical measured ratio 1.053).
// Astra Phase 1: patch/direction jitter removed entirely (0 degrees),
// Candidate B readable defaults, fixed 60Hz timestep. Motion-perception
// experiment, not a security barrier. Client-side only, no server/tracking.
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
      <option value="easy" selected>Readable</option>
    </select></div>
  <button id="mc-pause" class="button secondary" aria-pressed="false">Pause</button>
</div>
<p class="hint" id="mc-params">Readable (Phase 1, pending owner phone verdict): 480×320, 2200 dots, dot size 2.8, speed 84px/s, coherence 1.00, jitter 0°, lifetime 8–16 updates, direction 900ms, drift ±8/±5.28px, glyph 240px, stroke 6. Medium/Hard are pending owner verification and are not shipped.</p>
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
// Candidate B readable defaults. Only easy/readable shipped in Phase 1;
// medium (candidate coherence 0.90) / hard (0.75) pending owner verification.
const LEVELS = {
  easy:     { label: 'Readable', dots: 2200, speed: 84, coherence: 1.0 },
  readable: { label: 'Readable', dots: 2200, speed: 84, coherence: 1.0 },
};
const PALETTE = ['#f5f5f5', '#d9d9d9', '#bfbfbf', '#e8e8e8', '#cccccc'];
const SIM_HZ = 60;
const SIM_DT_MS = 1000 / SIM_HZ;
const MAX_CATCHUP_STEPS = 3;
const DOT_SIZE = 2.8;
const LIFETIME_MIN_UPDATES = 8;
const LIFETIME_MAX_UPDATES = 16;
const GLYPH_PX = 240;
const STROKE_PX = 6;
const JITTER_DEG = 0;
const DRIFT_AMP = 8;
const DRIFT_AMP_X = 8;
const DRIFT_AMP_Y = 5.28;
const DIRECTION_DURATION_MS = 900;
const ROTATE_EVERY = Math.round((DIRECTION_DURATION_MS / 1000) * SIM_HZ); // 54 updates

function createFixedTimestep() {
  let accumulatorMs = 0;
  let lastMs = null;
  let totalSteps = 0;
  return {
    advance(nowMs) {
      if (lastMs === null) { lastMs = nowMs; return 0; }
      let elapsedMs = nowMs - lastMs;
      lastMs = nowMs;
      if (!(elapsedMs > 0)) elapsedMs = 0;
      accumulatorMs += elapsedMs;
      let steps = 0;
      while (accumulatorMs >= SIM_DT_MS - 1e-9 && steps < MAX_CATCHUP_STEPS) {
        accumulatorMs -= SIM_DT_MS;
        if (accumulatorMs < 0 && accumulatorMs > -1e-6) accumulatorMs = 0;
        steps++;
        totalSteps++;
      }
      if (accumulatorMs >= SIM_DT_MS) accumulatorMs = 0;
      return steps;
    },
    reset(nowMs) {
      accumulatorMs = 0;
      lastMs = typeof nowMs === 'number' ? nowMs : null;
    },
    get totalSteps() { return totalSteps; },
    get accumulatorMs() { return accumulatorMs; },
  };
}
const timestep = createFixedTimestep();

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}
function currentLevel() {
  const d = $('#mc-difficulty').value;
  return hasOwn(LEVELS, d) ? LEVELS[d] : LEVELS.easy;
}

let answer = '';
let dots = [];
let mask = null;
let raf = null;
let paused = false;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = Math.min(canvas.clientWidth || W, W);
  const nextW = Math.round(cssW * dpr);
  const nextH = Math.round(cssW * (H / W) * dpr);
  // Do not assign dimensions when unchanged (assignment clears the bitmap).
  if (canvas.width === nextW && canvas.height === nextH) return;
  canvas.width = nextW;
  canvas.height = nextH;
  if (dots.length) drawOnce();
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
  octx.strokeStyle = 'rgba(255,255,255,0.55)';
  octx.lineWidth = STROKE_PX;
  octx.strokeText(char, W / 2, H / 2 + 8);
  octx.fillText(char, W / 2, H / 2 + 8);
  return octx.getImageData(0, 0, W, H).data;
}

// Anti-stacking: glyph centre drifts ±8px x / ±5.28px y; coherent direction
// re-randomised every 900ms (54 updates). Jitter removed entirely (0 deg).
let updateCount = 0;
let driftPhaseX = 0, driftPhaseY = 0;
let dirAngle = 0;
function driftOffset() {
  return {
    dx: Math.sin(driftPhaseX) * DRIFT_AMP_X,
    dy: Math.sin(driftPhaseY) * DRIFT_AMP_Y,
  };
}
function inMask(x, y, dx, dy) {
  const xi = Math.max(0, Math.min(W - 1, (x - dx) | 0));
  const yi = Math.max(0, Math.min(H - 1, (y - dy) | 0));
  return mask[(yi * W + xi) * 4] > 128;
}

function spawn(level) {
  const a = Math.random() * Math.PI * 2;
  const coherent = Math.random() < level.coherence;
  const x = Math.random() * W, y = Math.random() * H;
  const stepSpeed = level.speed / SIM_HZ;
  // Uniform spawn — never biased toward the glyph. (Uniform spawn does not
  // imply uniform frame density; see header.)
  return {
    x, y,
    coherent,
    cvx: coherent ? Math.cos(dirAngle) * stepSpeed : Math.cos(a) * stepSpeed,
    cvy: coherent ? Math.sin(dirAngle) * stepSpeed : Math.sin(a) * stepSpeed,
    bvx: Math.cos(a) * stepSpeed,
    bvy: Math.sin(a) * stepSpeed,
    life: LIFETIME_MIN_UPDATES + Math.random() * (LIFETIME_MAX_UPDATES - LIFETIME_MIN_UPDATES),
    color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
  };
}

function newChallenge() {
  const level = currentLevel();
  answer = CHARS[Math.floor(Math.random() * CHARS.length)];
  mask = buildMask(answer);
  dirAngle = Math.random() * Math.PI * 2;
  updateCount = 0;
  driftPhaseX = Math.random() * Math.PI * 2;
  driftPhaseY = Math.random() * Math.PI * 2;
  dots = Array.from({ length: level.dots }, () => spawn(level));
  $('#mc-answer').value = '';
  $('#mc-status').textContent = '';
  $('#mc-status').className = 'status';
  $('#mc-alt').hidden = true;
  if (reducedMotion.matches && !paused) {
    setPaused(true);
    $('#mc-status').textContent = 'Motion is paused because your system prefers reduced motion. Press Resume to play the challenge, or use the alternative challenge below.';
  }
  if (!raf && !paused) { timestep.reset(); raf = requestAnimationFrame(frame); }
  else drawOnce();
}

function drawOnce() {
  const sx = canvas.width / W, sy = canvas.height / H;
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const d of dots) {
    ctx.fillStyle = d.color;
    ctx.fillRect(d.x * sx, d.y * sy, DOT_SIZE * sx, DOT_SIZE * sy);
  }
}

// One fixed 60Hz update; drift computed once per update, not per dot.
function stepSimulation() {
  const level = currentLevel();
  const stepSpeed = level.speed / SIM_HZ;
  updateCount++;
  driftPhaseX += 0.011;
  driftPhaseY += 0.0073;
  if (updateCount % ROTATE_EVERY === 0) {
    dirAngle = Math.random() * Math.PI * 2;
    const cvx = Math.cos(dirAngle) * stepSpeed;
    const cvy = Math.sin(dirAngle) * stepSpeed;
    for (const d of dots) if (d.coherent) { d.cvx = cvx; d.cvy = cvy; }
  }
  const { dx, dy } = driftOffset(); // once per update
  for (const d of dots) {
    const inside = inMask(d.x, d.y, dx, dy);
    d.x += inside ? d.cvx : d.bvx;
    d.y += inside ? d.cvy : d.bvy;
    if (--d.life <= 0 || d.x < 0 || d.x >= W || d.y < 0 || d.y >= H) {
      Object.assign(d, spawn(level));
    }
  }
}

function frame(nowMs) {
  raf = null;
  if (paused || document.hidden) { timestep.reset(); return; }
  const steps = timestep.advance(nowMs);
  for (let i = 0; i < steps; i++) stepSimulation();
  if (steps > 0) drawOnce();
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
    timestep.reset();
    drawOnce();
  } else if (!raf) {
    timestep.reset();
    raf = requestAnimationFrame(frame);
  }
}
$('#mc-pause').onclick = () => setPaused(!paused);
document.addEventListener('visibilitychange', () => {
  timestep.reset();
  if (document.hidden) {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    timestep.reset();
  } else if (!paused && !raf) {
    timestep.reset();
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
