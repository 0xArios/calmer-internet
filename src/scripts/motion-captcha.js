// Motion CAPTCHA prototype — random-dot kinematogram.
// Dots inside the glyph mask move coherently; background dots move randomly.
// The character exists only in motion: any single frame is pure noise.
// Client-side only, no server, no tracking. Research prototype (CHAMSIN 2019).
const app = document.querySelector('#tool-app');
app.innerHTML = `
<div class="row">
  <div class="field"><label for="mc-difficulty">Difficulty</label>
    <select id="mc-difficulty">
      <option value="easy">Easy</option>
      <option value="medium" selected>Medium</option>
      <option value="hard">Hard</option>
    </select></div>
</div>
<canvas id="mc-canvas" width="480" height="320" style="width:100%;max-width:480px;height:auto;background:#111;border-radius:8px;display:block" aria-label="Moving dots hiding one character"></canvas>
<p class="hint">Watch the motion — one letter or digit is hidden in the dots. A screenshot shows only noise.</p>
<div class="row">
  <div class="field"><label for="mc-answer">What character do you see?</label>
    <input id="mc-answer" type="text" maxlength="1" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase"/></div>
</div>
<p id="mc-status" class="status" role="status"></p>
<div class="actions">
  <button id="mc-verify">Verify</button>
  <button id="mc-new" class="button secondary">New challenge</button>
</div>
<p class="hint">Generated and checked entirely in your browser. No server, no tracking, no cookies.</p>`;

const $ = (s) => document.querySelector(s);
const canvas = $('#mc-canvas');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LEVELS = {
  easy:   { dots: 900,  speed: 1.6, coherence: 1.0 },
  medium: { dots: 1400, speed: 2.2, coherence: 0.85 },
  hard:   { dots: 2000, speed: 2.8, coherence: 0.65 },
};

let answer = '';
let dots = [];
let mask = null;
let raf = null;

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
  octx.fillText(char, W / 2, H / 2 + 8);
  return octx.getImageData(0, 0, W, H).data;
}

function inMask(x, y) {
  const xi = Math.max(0, Math.min(W - 1, x | 0));
  const yi = Math.max(0, Math.min(H - 1, y | 0));
  return mask[(yi * W + xi) * 4] > 128;
}

function newChallenge() {
  const level = LEVELS[$('#mc-difficulty').value];
  answer = CHARS[Math.floor(Math.random() * CHARS.length)];
  mask = buildMask(answer);
  const dir = Math.random() * Math.PI * 2;
  const vx = Math.cos(dir) * level.speed;
  const vy = Math.sin(dir) * level.speed;
  dots = Array.from({ length: level.dots }, () => {
    const coherent = Math.random() < level.coherence;
    const a = Math.random() * Math.PI * 2;
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      // velocity used only while the dot is inside the glyph
      cvx: coherent ? vx : Math.cos(a) * level.speed,
      cvy: coherent ? vy : Math.sin(a) * level.speed,
      // background velocity: always random, re-rolled on respawn
      bvx: Math.cos(a) * level.speed,
      bvy: Math.sin(a) * level.speed,
      life: 20 + Math.random() * 40,
    };
  });
  $('#mc-answer').value = '';
  $('#mc-status').textContent = '';
  $('#mc-status').className = 'status';
  if (!raf) raf = requestAnimationFrame(frame);
}

function frame() {
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f5f5f5';
  for (const d of dots) {
    const inside = inMask(d.x, d.y);
    d.x += inside ? d.cvx : d.bvx;
    d.y += inside ? d.cvy : d.bvy;
    if (--d.life <= 0 || d.x < 0 || d.x >= W || d.y < 0 || d.y >= H) {
      d.x = Math.random() * W;
      d.y = Math.random() * H;
      const a = Math.random() * Math.PI * 2;
      const sp = LEVELS[$('#mc-difficulty').value].speed;
      d.bvx = Math.cos(a) * sp;
      d.bvy = Math.sin(a) * sp;
      d.life = 20 + Math.random() * 40;
    }
    ctx.fillRect(d.x, d.y, 2.4, 2.4);
  }
  raf = requestAnimationFrame(frame);
}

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

newChallenge();
