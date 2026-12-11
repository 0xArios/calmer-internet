const app = document.querySelector('#tool-app');

// 128-word curated list (2^7 = 7 bits of entropy per word)
const WORDS = [
  'acorn','amber','anchor','apple','apron','arrow','aspen','atlas','autumn','badge',
  'bamboo','basil','beacon','birch','breeze','brick','brook','cabin','cactus','calm',
  'candle','canyon','cedar','chalk','cherry','chime','cider','clay','cliff','clover',
  'cobalt','copper','coral','cotton','creek','crisp','crown','daisy','delta','drift',
  'ember','emerald','fable','falcon','fern','field','finch','fjord','flint','flora',
  'forest','fossil','frost','garden','garnet','glade','grain','granite','grove','harbor',
  'hazel','hearth','heron','hollow','honey','horizon','indigo','island','ivory','jasper',
  'juniper','kettle','lagoon','lantern','larch','laurel','lemon','lichen','linen','lotus',
  'maple','marble','meadow','melon','mineral','mint','mist','moss','nectar','needle',
  'north','nutmeg','oak','oasis','ochre','olive','onyx','opal','orchard','otter',
  'pebble','pepper','petal','pine','planet','plum','pond','poplar','prairie','quartz',
  'quill','rain','raven','reed','ridge','ripple','river','robin','sage','sand',
  'shell','sierra','slate','snow','spruce','stone','stream','summit','timber','willow',
];

function randomInt(max) {
  if (max <= 1) return 0;
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let x;
  do {
    crypto.getRandomValues(buf);
    x = buf[0];
  } while (x >= limit);
  return x % max;
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

app.innerHTML = `
<div class="tool-tabs" role="tablist" aria-label="Password and text utilities">
  <button role="tab" aria-selected="true" data-tab="password">Password</button>
  <button role="tab" aria-selected="false" data-tab="passphrase">Passphrase</button>
  <button role="tab" aria-selected="false" data-tab="text">Quick Text</button>
</div>

<section id="password">
  <div class="pw-output-box">
    <output id="pw-out" aria-live="polite"></output>
    <button type="button" id="pw-copy" class="pw-icon-btn">Copy</button>
  </div>
  <div class="pw-meter" aria-hidden="true"><div id="pw-meter-fill" class="pw-meter-fill"></div></div>
  <p id="pw-strength" class="muted small"></p>

  <div class="row">
    <div class="field">
      <label for="pw-range">Length <span id="pw-len-badge" class="range-value">20</span></label>
      <input id="pw-range" type="range" min="8" max="64" value="20"/>
    </div>
    <div class="field" style="max-width:110px">
      <label for="pw-length">Exact</label>
      <input id="pw-length" type="number" min="8" max="64" value="20"/>
    </div>
  </div>

  <div class="pw-presets" role="group" aria-label="Length presets">
    <span class="muted small">Presets:</span>
    <button type="button" class="pw-preset" data-len="12">12</button>
    <button type="button" class="pw-preset" data-len="16">16</button>
    <button type="button" class="pw-preset is-active" data-len="20">20</button>
    <button type="button" class="pw-preset" data-len="32">32</button>
    <button type="button" class="pw-preset" data-len="48">48</button>
  </div>

  <div class="pw-checks">
    <label class="pw-check"><input type="checkbox" id="lower" checked/> Lowercase (a–z)</label>
    <label class="pw-check"><input type="checkbox" id="upper" checked/> Uppercase (A–Z)</label>
    <label class="pw-check"><input type="checkbox" id="digits" checked/> Digits (0–9)</label>
    <label class="pw-check"><input type="checkbox" id="symbols" checked/> Symbols (!@#$)</label>
    <label class="pw-check"><input type="checkbox" id="ambiguous" checked/> Exclude ambiguous (O0Il1|)</label>
  </div>

  <p id="pstatus" class="status" role="status"></p>
  <div class="actions">
    <button type="button" id="generate">Regenerate</button>
    <button type="button" id="generate-bulk" class="button secondary">Generate 5</button>
  </div>
  <ul id="pw-bulk" class="pw-bulk-list hide" aria-label="Additional generated passwords"></ul>
  <p class="hint">Generated locally with unbiased <code>crypto.getRandomValues()</code>. Guarantees at least one character from each selected group.</p>
</section>

<section id="passphrase" class="hide">
  <div class="pw-output-box">
    <output id="pp-out" aria-live="polite"></output>
    <button type="button" id="pp-copy" class="pw-icon-btn">Copy</button>
  </div>
  <p id="pp-strength" class="muted small"></p>

  <div class="row">
    <div class="field">
      <label for="pp-words">Words <span id="pp-words-badge" class="range-value">4</span></label>
      <input id="pp-words" type="range" min="3" max="8" value="4"/>
    </div>
    <div class="field">
      <label for="pp-sep">Separator</label>
      <select id="pp-sep">
        <option value="-" selected>Hyphen (-)</option>
        <option value=".">Dot (.)</option>
        <option value="_">Underscore (_)</option>
        <option value=" ">Space</option>
      </select>
    </div>
  </div>

  <div class="pw-checks">
    <label class="pw-check"><input type="checkbox" id="pp-cap" checked/> Capitalize words</label>
    <label class="pw-check"><input type="checkbox" id="pp-num" checked/> Add 2-digit number</label>
  </div>

  <div class="actions">
    <button type="button" id="pp-generate">New passphrase</button>
  </div>
  <p class="hint">Readable, memorable passphrases drawn from a 128-word list using <code>crypto.getRandomValues()</code>.</p>
</section>

<section id="text" class="hide">
  <div class="field">
    <label for="textinput">Your text</label>
    <textarea id="textinput" rows="8" placeholder="Paste or type text to count words, change case, or remove duplicate lines..."></textarea>
  </div>
  <p id="counts" class="muted">0 words · 0 characters</p>
  <div class="toolbar">
    <button type="button" data-case="upper">UPPER</button>
    <button type="button" data-case="lower">lower</button>
    <button type="button" data-case="title">Title Case</button>
    <button type="button" data-case="sentence">Sentence case</button>
    <button type="button" id="dedupe" class="button secondary">Remove duplicate lines</button>
  </div>
  <p class="hint">Need reading time, sentence count, or paragraph stats? <a href="/tools/word-counter/">Open the full Word Counter →</a></p>
</section>
`;

const $ = (s) => document.querySelector(s);

document.querySelectorAll('[data-tab]').forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    ['password', 'passphrase', 'text'].forEach((id) => {
      $(`#${id}`).classList.toggle('hide', b.dataset.tab !== id);
    });
  };
});

function getCharSets() {
  const excl = $('#ambiguous').checked;
  const clean = (s) => (excl ? s.replace(/[O0Il1|]/g, '') : s);
  const sets = [];
  if ($('#lower').checked) sets.push(clean('abcdefghijklmnopqrstuvwxyz'));
  if ($('#upper').checked) sets.push(clean('ABCDEFGHIJKLMNOPQRSTUVWXYZ'));
  if ($('#digits').checked) sets.push(clean('0123456789'));
  if ($('#symbols').checked) sets.push('!@#$%^&*()-_=+[]{}?');
  return sets.filter((s) => s.length > 0);
}

function buildOnePassword(length, sets) {
  const pool = sets.join('');
  const chars = [];
  // Guarantee at least 1 character from each chosen set when length allows
  for (let i = 0; i < sets.length && chars.length < length; i++) {
    const s = sets[i];
    chars.push(s[randomInt(s.length)]);
  }
  while (chars.length < length) {
    chars.push(pool[randomInt(pool.length)]);
  }
  return shuffleArray(chars).join('');
}

function updateRangeFill(input) {
  const min = Number(input.min);
  const max = Number(input.max);
  const val = Number(input.value);
  const pct = ((val - min) / (max - min)) * 100;
  input.style.setProperty('--fill', `${pct}%`);
}

function syncLengthUI(n) {
  const clamped = Math.max(8, Math.min(64, n));
  $('#pw-range').value = String(clamped);
  $('#pw-length').value = String(clamped);
  $('#pw-len-badge').textContent = String(clamped);
  updateRangeFill($('#pw-range'));
  document.querySelectorAll('.pw-preset').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.dataset.len) === clamped);
  });
}

function generatePassword(showBulk = false) {
  const n = Number($('#pw-length').value);
  const status = $('#pstatus');
  if (!Number.isInteger(n) || n < 8 || n > 64) {
    status.textContent = 'Choose a length from 8 to 64.';
    status.className = 'status error';
    return;
  }
  const sets = getCharSets();
  if (!sets.length) {
    status.textContent = 'Choose at least one character set.';
    status.className = 'status error';
    return;
  }
  status.textContent = '';
  status.className = 'status';

  const poolSize = sets.join('').length;
  const pw = buildOnePassword(n, sets);
  $('#pw-out').textContent = pw;

  const entropy = Math.round(n * Math.log2(poolSize));
  const pct = Math.min(100, Math.round((entropy / 128) * 100));
  const fill = $('#pw-meter-fill');
  fill.style.width = `${pct}%`;
  fill.style.background = entropy < 50 ? 'var(--warn)' : entropy < 80 ? 'var(--accent)' : 'var(--accent-dark)';
  const label = entropy < 50 ? 'fair — consider more length' : entropy < 80 ? 'strong' : 'very strong';
  $('#pw-strength').textContent = `Estimated entropy: ${entropy} bits · ${label}`;

  const bulkEl = $('#pw-bulk');
  if (showBulk) {
    bulkEl.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const item = buildOnePassword(n, sets);
      const li = document.createElement('li');
      const code = document.createElement('span');
      code.textContent = item;
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'button secondary pw-icon-btn';
      copyBtn.textContent = 'Copy';
      copyBtn.onclick = () => copyText(item, copyBtn);
      li.append(code, copyBtn);
      bulkEl.appendChild(li);
    }
    bulkEl.classList.remove('hide');
  } else {
    bulkEl.classList.add('hide');
  }
}

async function copyText(value, btn) {
  try {
    await navigator.clipboard.writeText(value);
    const prev = btn.textContent;
    btn.textContent = 'Copied ✓';
    setTimeout(() => {
      btn.textContent = prev;
    }, 1500);
  } catch {
    $('#pstatus').textContent = 'Clipboard access is not available. Select and copy manually.';
    $('#pstatus').className = 'status error';
  }
}

$('#pw-range').oninput = (e) => {
  syncLengthUI(Number(e.target.value));
  generatePassword(false);
};
$('#pw-length').oninput = (e) => {
  const val = Number(e.target.value);
  if (Number.isInteger(val) && val >= 8 && val <= 64) {
    syncLengthUI(val);
    generatePassword(false);
  }
};
document.querySelectorAll('.pw-preset').forEach((btn) => {
  btn.onclick = () => {
    syncLengthUI(Number(btn.dataset.len));
    generatePassword(false);
  };
});
['#lower', '#upper', '#digits', '#symbols', '#ambiguous'].forEach((id) => {
  $(id).onchange = () => generatePassword(false);
});
$('#generate').onclick = () => generatePassword(false);
$('#generate-bulk').onclick = () => generatePassword(true);
$('#pw-copy').onclick = () => copyText($('#pw-out').textContent, $('#pw-copy'));

// Passphrase generator
function generatePassphrase() {
  const count = Number($('#pp-words').value);
  const sep = $('#pp-sep').value;
  const cap = $('#pp-cap').checked;
  const addNum = $('#pp-num').checked;
  $('#pp-words-badge').textContent = String(count);
  updateRangeFill($('#pp-words'));

  const picked = [];
  for (let i = 0; i < count; i++) {
    let w = WORDS[randomInt(WORDS.length)];
    if (cap) w = w[0].toUpperCase() + w.slice(1);
    picked.push(w);
  }
  if (addNum) {
    picked.push(String(10 + randomInt(90)));
  }
  $('#pp-out').textContent = picked.join(sep);
  const bits = count * 7 + (addNum ? 6 : 0);
  $('#pp-strength').textContent = `Estimated entropy: ~${bits} bits · ${count} random words${addNum ? ' + 2-digit number' : ''}`;
}

$('#pp-words').oninput = generatePassphrase;
$('#pp-sep').onchange = generatePassphrase;
$('#pp-cap').onchange = generatePassphrase;
$('#pp-num').onchange = generatePassphrase;
$('#pp-generate').onclick = generatePassphrase;
$('#pp-copy').onclick = () => copyText($('#pp-out').textContent, $('#pp-copy'));

// Quick text tools
const text = $('#textinput');
const counts = $('#counts');
function updateCounts() {
  const s = text.value;
  const words = s.trim() ? s.trim().split(/\s+/).length : 0;
  counts.textContent = `${words} words · ${s.length} characters`;
}
text.oninput = updateCounts;
document.querySelectorAll('[data-case]').forEach((b) => {
  b.onclick = () => {
    let s = text.value;
    switch (b.dataset.case) {
      case 'upper':
        s = s.toUpperCase();
        break;
      case 'lower':
        s = s.toLowerCase();
        break;
      case 'title':
        s = s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
        break;
      case 'sentence':
        s = s.toLowerCase().replace(/(^|[.!?]\s+)([a-z])/g, (m, a, c) => a + c.toUpperCase());
        break;
    }
    text.value = s;
    updateCounts();
  };
});
$('#dedupe').onclick = () => {
  text.value = [...new Set(text.value.split(/\r?\n/))].join('\n');
  updateCounts();
};

// Initialize on load
syncLengthUI(20);
generatePassword(false);
generatePassphrase();
