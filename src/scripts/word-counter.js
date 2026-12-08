const app = document.querySelector('#tool-app');
app.innerHTML = `
  <div class="field"><label for="textinput">Your text</label><textarea id="textinput" rows="10" placeholder="Type or paste your text here…"></textarea></div>
  <div class="result"><div class="count-grid">
    <div class="count-stat"><strong id="c-words">0</strong><span>Words</span></div>
    <div class="count-stat"><strong id="c-chars">0</strong><span>Characters</span></div>
    <div class="count-stat"><strong id="c-chars-nospace">0</strong><span>Characters (no spaces)</span></div>
    <div class="count-stat"><strong id="c-sentences">0</strong><span>Sentences</span></div>
    <div class="count-stat"><strong id="c-paragraphs">0</strong><span>Paragraphs</span></div>
    <div class="count-stat"><strong id="c-reading">—</strong><span>Reading time</span></div>
    <div class="count-stat"><strong id="c-longest">—</strong><span>Longest word</span></div>
  </div></div>
  <p id="status" class="status" role="status"></p>
  <div class="actions"><button id="copy">Copy text</button><button id="clear" class="button secondary" type="button">Clear</button></div>`;

const $ = (s) => document.querySelector(s);
const text = $('#textinput'), status = $('#status');

function update() {
  const s = text.value;
  const trimmed = s.trim();
  // Same word rule as the password generator's text tab: split on whitespace.
  const words = trimmed ? trimmed.split(/\s+/) : [];
  const wordCount = words.length;
  const chars = s.length;
  const charsNoSpace = s.replace(/\s/g, '').length;
  const sentences = trimmed ? s.split(/[.!?]+/).filter((seg) => seg.trim().length > 0).length : 0;
  const paragraphs = trimmed ? s.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length : 0;
  const totalSec = Math.round((wordCount / 200) * 60);
  const reading = wordCount === 0 ? '—'
    : totalSec < 60 ? `${totalSec} sec`
    : totalSec < 3600 ? `${Math.floor(totalSec / 60)} min${totalSec % 60 ? ` ${totalSec % 60} sec` : ''}`
    : `${Math.floor(totalSec / 3600)} h ${Math.floor((totalSec % 3600) / 60)} min`;
  let longest = '—';
  if (words.length) {
    const clean = words.map((w) => w.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')).filter(Boolean);
    if (clean.length) {
      const w = clean.reduce((a, b) => (b.length > a.length ? b : a));
      longest = `${w} (${w.length})`;
    }
  }
  $('#c-words').textContent = wordCount;
  $('#c-chars').textContent = chars;
  $('#c-chars-nospace').textContent = charsNoSpace;
  $('#c-sentences').textContent = sentences;
  $('#c-paragraphs').textContent = paragraphs;
  $('#c-reading').textContent = reading;
  $('#c-longest').textContent = longest;
}

text.addEventListener('input', update);

$('#copy').onclick = async () => {
  if (!text.value) { status.textContent = 'Nothing to copy yet — type or paste some text first.'; status.className = 'status error'; return; }
  try {
    await navigator.clipboard.writeText(text.value);
    status.textContent = 'Text copied to clipboard.';
    status.className = 'status success';
  } catch (_) {
    text.select();
    status.textContent = 'Clipboard access is not available — the text is selected, press Ctrl+C / Cmd+C to copy it.';
    status.className = 'status error';
  }
};

$('#clear').onclick = () => {
  text.value = '';
  update();
  status.textContent = '';
  status.className = 'status';
  text.focus();
};

update();
