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
  <button id="mc-fallback" class="button secondary">I can't use motion — show character as text</button>
</div>
<p class="hint" id="mc-fallback-text" hidden></p>
<section aria-label="Accessible alternative">
  <h3>Accessible alternative</h3>
  <p class="hint">Motion perception varies, and some people cannot use this challenge at all. That is a real limit of the idea: any production use must offer another path, such as a plain-text or audio alternative. The button above reveals the character as text for this demo.</p>
</section>
<p class="hint">Generated and checked entirely in your browser. No server, no tracking, no cookies.</p>`;

const $ = (s) => document.querySelector(s);
const canvas = $('#mc-canvas');
const ctx = canvas.getContext('2d');
const W = 480, H = 320;
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
// Slower motion than v1; glyph dots are the majority of coherent dots.
const LEVELS = {
  easy:   { dots: 1100, speed: 1.0, coherence: 1.0, glyphFraction: 0.62 },
  medium: { dots: 1600, speed: 1.4, coherence: 0.85, glyphFraction: 0.58 },
  hard:   { dots: 2200, speed: 1.8, coherence: 0.65, glyphFraction: 0.55 },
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

function inMask(x, y) {
  const xi = Math.max(0, Math.min(W - 1, x | 0));
  const yi = Math.max(0, Math.min(H - 1, y | 0));
  return mask[(yi * W + xi) * 4] > 128;
}

function spawn(level, dirVx, dirVy) {
  const a = Math.random() * Math.PI * 2;
  const coherent = Math.random() < level.coherence;
  // Majority of dots spawn inside the glyph so coherent motion dominates.
  let x = Math.random() * W, y = Math.random() * H;
  if (Math.random() < level.glyphFraction) {
    for (let tries = 0; tries < 24; tries++) {
      const tx = Math.random() * W, ty = Math.random() * H;
      if (inMask(tx, ty)) { x = tx; y = ty; break; }
    }
  }
  return {
    x, y,
    cvx: coherent ? dirVx : Math.cos(a) * level.speed,
    cvy: coherent ? dirVy : Math.sin(a) * level.speed,
    bvx: Math.cos(a) * level.speed,
    bvy: Math.sin(a) * level.speed,
    life: 20 + Math.random() * 40,
    color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
  };
}

let dirVx = 0, dirVy = 0;
function newChallenge() {
  const level = LEVELS[$('#mc-difficulty').value];
  answer = CHARS[Math.floor(Math.random() * CHARS.length)];
  mask = buildMask(answer);
  const dir = Math.random() * Math.PI * 2;
  dirVx = Math.cos(dir) * level.speed;
  dirVy = Math.sin(dir) * level.speed;
  dots = Array.from({ length: level.dots }, () => spawn(level, dirVx, dirVy));
  $('#mc-answer').value = '';
  $('#mc-status').textContent = '';
  $('#mc-status').className = 'status';
  $('#mc-fallback-text').hidden = true;
  if (reducedMotion.matches && !paused) {
    setPaused(true);
    $('#mc-status').textContent = 'Motion is paused because your system prefers reduced motion. Press Resume to play the challenge, or use the text alternative below.';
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
  const sx = canvas.width / W, sy = canvas.height / H;
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const d of dots) {
    const inside = inMask(d.x, d.y);
    d.x += inside ? d.cvx : d.bvx;
    d.y += inside ? d.cvy : d.bvy;
    if (--d.life <= 0 || d.x < 0 || d.x >= W || d.y < 0 || d.y >= H) {
      Object.assign(d, spawn(level, dirVx, dirVy));
    }
    // Anti-screenshot: each frame shows only ~62% of glyph dots,
    // re-rolled every frame with jitter, so no single frame reveals
    // the full glyph. Noise dots always draw, same palette.
    if (inside && Math.random() > 0.62) continue;
    const jx = inside ? (Math.random() - 0.5) * 1.6 : 0;
    const jy = inside ? (Math.random() - 0.5) * 1.6 : 0;
    ctx.fillStyle = d.color;
    ctx.fillRect((d.x + jx) * sx, (d.y + jy) * sy, 2.4 * sx, 2.4 * sy);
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
$('#mc-fallback').onclick = () => {
  const el = $('#mc-fallback-text');
  el.hidden = false;
  el.textContent = `The character is: ${answer}. This plain-text fallback exists because motion challenges are not accessible to everyone — a production system would need a real alternative path, not this reveal.`;
};

newChallenge();
