import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/scripts/motion-captcha.js', import.meta.url), 'utf8');

test('no glyph-biased spawning or answer reveal', () => {
  assert.ok(!src.includes('glyphFraction'));
  assert.ok(!/character is:/i.test(src));
  assert.ok(!src.includes('show character as text'));
});

test('uniform spawn is not uniform frame density (ratio approx 1, measured sim)', () => {
  const W = 480, H = 320, N = 2200, speed = 84 / 60;
  const inMask = (x, y) => ((x - 240) / 90) ** 2 + ((y - 160) / 110) ** 2 < 1;
  let maskArea = 0;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (inMask(x, y)) maskArea++;
  const areaFrac = maskArea / ((W / 2) * (H / 2));
  let seed = 42;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const spawn = () => {
    const a = rnd() * Math.PI * 2;
    return { x: rnd() * W, y: rnd() * H, bvx: Math.cos(a) * speed, bvy: Math.sin(a) * speed, life: 8 + rnd() * 8 };
  };
  let dots = Array.from({ length: N }, spawn);
  let inside = 0, total = 0;
  for (let f = 0; f < 600; f++) {
    for (const d of dots) {
      const ins = inMask(d.x, d.y);
      if (f >= 100) { total++; if (ins) inside++; }
      d.x += ins ? speed : d.bvx;
      d.y += ins ? 0 : d.bvy;
      if (--d.life <= 0 || d.x < 0 || d.x >= W || d.y < 0 || d.y >= H) Object.assign(d, spawn());
    }
  }
  const densityRatio = (inside / total) / areaFrac / ((1 - inside / total) / (1 - areaFrac));
  console.log('density ratio inside/outside:', densityRatio.toFixed(3));
  assert.ok(densityRatio > 0.9 && densityRatio < 1.1, `ratio ${densityRatio}`);
});

test('jitter removed entirely: 0 degrees, no patch offsets', () => {
  assert.ok(src.includes('const JITTER_DEG = 0'));
  assert.ok(!src.includes('PATCH_PX'));
  assert.ok(!src.includes('patchJitterAt'));
  assert.ok(!src.includes('patchOffsets'));
  assert.ok(!src.includes('drawPatchTable'));
  assert.ok(!src.includes('d.jitter'));
  assert.ok(!src.includes('dirAngle +'));
  assert.ok(!src.includes('dirVx'));
  assert.ok(!src.includes('dirVy'));
});

test('Candidate B defaults + Readable-only difficulty in Calmer demo', () => {
  assert.ok(src.includes("value=\"easy\" selected>Readable"));
  assert.ok(src.includes('dots: 2200, speed: 84, coherence: 1.0'));
  assert.ok(src.includes('const DOT_SIZE = 2.8'));
  assert.ok(src.includes('const DRIFT_AMP_X = 8'));
  assert.ok(src.includes('const DRIFT_AMP_Y = 5.28'));
  assert.ok(src.includes('const DIRECTION_DURATION_MS = 900'));
  assert.ok(src.includes('LIFETIME_MIN_UPDATES = 8'));
  assert.ok(src.includes('LIFETIME_MAX_UPDATES = 16'));
  assert.ok(src.includes("'bold 240px Arial"));
  assert.ok(src.includes('const STROKE_PX = 6'));
  assert.ok(!src.includes('medium:'));
  assert.ok(!src.includes('hard:'));
  assert.ok(src.includes('pending owner verification'));
});

test('fixed timestep in shipped demo code: 10s at 30/60/90/120Hz -> ~600 steps', () => {
  assert.ok(src.includes('const SIM_HZ = 60'));
  assert.ok(src.includes('const MAX_CATCHUP_STEPS = 3'));
  assert.ok(src.includes('function createFixedTimestep()'));
  // Extract the shipped createFixedTimestep and exercise it (not a copy).
  const start = src.indexOf('function createFixedTimestep()');
  const end = src.indexOf('\nconst timestep = createFixedTimestep();', start);
  assert.ok(start >= 0 && end > start);
  const factory = new Function('SIM_DT_MS', 'MAX_CATCHUP_STEPS',
    `${src.slice(start, end)}; return createFixedTimestep;`)(1000 / 60, 3);
  for (const hz of [30, 60, 90, 120]) {
    const ts = factory();
    const callbacks = hz * 10;
    for (let i = 0; i <= callbacks; i++) ts.advance((i * 1000) / hz);
    console.log(`calmer fixed timestep ${hz}Hz -> ${ts.totalSteps} steps in 10s`);
    assert.ok(Math.abs(ts.totalSteps - 600) <= 2, `${hz}Hz gave ${ts.totalSteps}`);
  }
  const ts = factory();
  ts.advance(0);
  assert.equal(ts.advance(1000), 3); // catch-up cap
  ts.reset();
  assert.equal(ts.advance(5000), 0);
});

test('drift+rotate present, drift once per update, resize guard', () => {
  assert.ok(src.includes('const DRIFT_AMP_X = 8'));
  assert.ok(src.includes('ROTATE_EVERY'));
  assert.ok(src.includes('function inMask(x, y, dx, dy)'));
  assert.ok(src.includes('const { dx, dy } = driftOffset(); // once per update'));
  assert.equal((src.match(/driftOffset\(\)/g) || []).length, 2);
  assert.ok(/updateCount % ROTATE_EVERY/.test(src));
  assert.ok(src.includes('if (canvas.width === nextW && canvas.height === nextH) return;'));
  assert.ok(src.includes('if (dots.length) drawOnce();'));
});
