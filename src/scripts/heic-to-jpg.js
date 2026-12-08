import { zipSync } from 'fflate';

const app = document.querySelector('#tool-app');
const UPLOAD_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4m0 0 4 4m-4-4-4 4"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>`;
app.innerHTML = `
  <div class="file-drop" id="drop">
    <label for="file"><span class="drop-icon">${UPLOAD_ICON}</span><span class="drop-title">Choose HEIC photos or drop them here</span><span class="hint">.heic / .heif · up to 25 MB each · batch supported</span><input id="file" type="file" accept=".heic,.heif,image/heic,image/heif" multiple/></label>
  </div>
  <p id="status" class="status" role="status"></p>
  <div id="controls" class="hide">
    <div class="tool-tabs" role="tablist" aria-label="Output format">
      <button type="button" role="tab" data-format="image/jpeg" aria-selected="true">JPG</button>
      <button type="button" role="tab" data-format="image/png" aria-selected="false">PNG</button>
    </div>
    <div class="row">
      <div class="field" id="quality-field"><label for="quality">JPG quality <span id="qval" class="range-value">90%</span></label><input id="quality" type="range" min="10" max="100" value="90"/></div>
    </div>
  </div>
  <div id="list" class="result"></div>
  <div class="actions"><button id="download-all" disabled>Download all as ZIP</button><button id="reset" class="button secondary hide" type="button">Start over</button></div>`;

const $ = (s) => document.querySelector(s);
const file = $('#file'), status = $('#status'), quality = $('#quality'), list = $('#list');
let libheif = null, target = 'image/jpeg', items = [], busy = false;

const bytes = (n) => n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;
const ext = (m) => (m === 'image/png' ? 'png' : 'jpg');
const baseName = (n) => n.replace(/\.[^.]+$/, '') || 'photo';
const isHeic = (f) => /\.(heic|heif)$/i.test(f.name) || f.type === 'image/heic' || f.type === 'image/heif';

function setFill(el) { el.style.setProperty('--fill', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); }

function syncControls() {
  document.querySelectorAll('.tool-tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.format === target)));
  $('#quality-field').classList.toggle('hide', target === 'image/png');
}

async function loadLibheif() {
  if (libheif) return libheif;
  status.textContent = 'Loading the HEIC decoder (about 2 MB, once)…';
  status.className = 'status';
  // libheif-js wasm-bundle: the WASM binary is embedded in the JS bundle,
  // so no separate .wasm file is fetched or copied at build time.
  const factory = (await import('libheif-js/libheif-wasm/libheif-bundle.mjs')).default;
  libheif = await factory();
  return libheif;
}

function decodeToCanvas(bytes8) {
  const decoder = new libheif.HeifDecoder();
  const data = decoder.decode(bytes8);
  if (!data || !data.length) throw new Error('No image found in this file.');
  const image = data[0];
  const width = image.get_width(), height = image.get_height();
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  const imageData = ctx.createImageData(width, height);
  return new Promise((resolve, reject) => {
    image.display(imageData, (displayData) => {
      if (!displayData) return reject(new Error('HEIF processing error.'));
      ctx.putImageData(imageData, 0, 0);
      resolve({ canvas, width, height, count: data.length });
    });
  });
}

const toBlobP = (canvas, type, q) => new Promise((res) => canvas.toBlob(res, type, q));

function renderList() {
  if (!items.length) { list.innerHTML = ''; return; }
  list.innerHTML = items.map((it, i) => {
    const pct = it.blob ? Math.round((1 - it.blob.size / it.file.size) * 100) : null;
    const pill = pct === null ? '' : pct > 0 ? `−${pct}%` : pct < 0 ? `+${-pct}%` : '0%';
    return `<div class="file-row" data-i="${i}">
      <span class="file-row-name">${it.file.name}</span>
      <span class="file-row-size">${bytes(it.file.size)}${it.blob ? ` → ${bytes(it.blob.size)} ${pill}` : ''}</span>
      <span class="file-row-status">${it.error ? it.error : it.blob ? `${it.width} × ${it.height} px · ${target === 'image/png' ? 'PNG' : 'JPG'}` : 'Waiting…'}</span>
      <button type="button" class="file-row-change" data-dl="${i}" ${it.blob ? '' : 'disabled'}>Download</button>
    </div>`;
  }).join('');
  list.querySelectorAll('[data-dl]').forEach((b) => {
    b.onclick = () => downloadOne(Number(b.dataset.dl));
  });
  $('#download-all').disabled = !items.some((it) => it.blob);
}

function downloadOne(i) {
  const it = items[i];
  if (!it || !it.blob) return;
  const a = document.createElement('a');
  a.href = it.url;
  a.download = `${baseName(it.file.name)}.${ext(target)}`;
  a.click();
  status.textContent = `${a.download} downloaded.`;
  status.className = 'status success';
}

async function convertAll() {
  if (busy || !items.length) return;
  busy = true;
  $('#download-all').disabled = true;
  try {
    await loadLibheif();
  } catch (e) {
    status.textContent = 'The HEIC decoder could not be loaded. Check your connection and try again.';
    status.className = 'status error';
    busy = false;
    return;
  }
  let done = 0, failed = 0, multiNote = false;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.blob || it.error) continue;
    status.textContent = `Converting ${i + 1} of ${items.length}: ${it.file.name}…`;
    status.className = 'status';
    try {
      const buf = new Uint8Array(await it.file.arrayBuffer());
      const { canvas, width, height, count } = await decodeToCanvas(buf);
      const blob = await toBlobP(canvas, target, target === 'image/png' ? undefined : Number(quality.value) / 100);
      if (!blob) throw new Error('This browser cannot create that format.');
      it.blob = blob; it.url = URL.createObjectURL(blob); it.width = width; it.height = height;
      if (count > 1) multiNote = true;
      done++;
    } catch (e) {
      it.error = e && /no image|not.*heic|invalid/i.test(e.message || '')
        ? 'Not a readable HEIC file.'
        : 'Could not convert this file.';
      failed++;
    }
    renderList();
  }
  busy = false;
  if (failed === 0) {
    status.textContent = `Done: ${done} photo${done === 1 ? '' : 's'} converted to ${target === 'image/png' ? 'PNG' : 'JPG'}. Nothing was uploaded.${multiNote ? ' Note: a file contained several images — the first one was converted.' : ''}`;
    status.className = 'status success';
  } else if (done === 0) {
    status.textContent = 'None of the files could be converted. Make sure they are real .heic / .heif photos from an iPhone.';
    status.className = 'status error';
  } else {
    status.textContent = `Done: ${done} converted, ${failed} could not be converted (see the list).`;
    status.className = 'status';
  }
  renderList();
}

document.querySelectorAll('.tool-tabs button').forEach((b) => {
  b.onclick = () => {
    if (target === b.dataset.format) return;
    target = b.dataset.format;
    syncControls();
    // Re-convert with the new target.
    for (const it of items) { if (it.url) URL.revokeObjectURL(it.url); it.blob = null; it.url = null; it.error = ''; }
    renderList();
    convertAll();
  };
});
quality.addEventListener('input', () => { $('#qval').textContent = quality.value + '%'; setFill(quality); });
quality.addEventListener('change', () => {
  if (target !== 'image/jpeg' || !items.some((it) => it.blob)) return;
  for (const it of items) { if (it.url) URL.revokeObjectURL(it.url); it.blob = null; it.url = null; it.error = ''; }
  renderList();
  convertAll();
});

file.addEventListener('change', () => {
  const picked = [...file.files];
  if (!picked.length) return;
  const bad = picked.filter((f) => !isHeic(f));
  const big = picked.filter((f) => f.size > 25 * 1024 * 1024);
  const ok = picked.filter((f) => isHeic(f) && f.size <= 25 * 1024 * 1024);
  if (bad.length) { status.textContent = `Skipped ${bad.length} file${bad.length === 1 ? '' : 's'} — only .heic / .heif photos are accepted.`; status.className = 'status error'; }
  if (big.length) { status.textContent = `Skipped ${big.length} file${big.length === 1 ? '' : 's'} over the 25 MB limit.`; status.className = 'status error'; }
  if (!ok.length) { file.value = ''; return; }
  items = ok.map((f) => ({ file: f, blob: null, url: null, error: '', width: 0, height: 0 }));
  $('#controls').classList.remove('hide');
  $('#reset').classList.remove('hide');
  $('#drop').classList.add('hide');
  renderList();
  convertAll();
});

$('#download-all').onclick = async () => {
  const ready = items.filter((it) => it.blob);
  if (!ready.length) return;
  if (ready.length === 1) { downloadOne(items.indexOf(ready[0])); return; }
  const btn = $('#download-all');
  btn.disabled = true;
  status.textContent = 'Building your ZIP…';
  status.className = 'status';
  try {
    const entries = {};
    const used = new Set();
    for (const it of ready) {
      let name = `${baseName(it.file.name)}.${ext(target)}`;
      let n = 2;
      while (used.has(name)) name = `${baseName(it.file.name)}-${n++}.${ext(target)}`;
      used.add(name);
      entries[name] = new Uint8Array(await it.blob.arrayBuffer());
    }
    const zip = zipSync(entries, { level: 6 });
    const blob = new Blob([zip], { type: 'application/zip' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'heic-converted.zip';
    a.click();
    status.textContent = `Done: ${ready.length} photos in heic-converted.zip (${bytes(blob.size)}).`;
    status.className = 'status success';
  } catch (_) {
    status.textContent = 'The ZIP could not be built — download the photos one by one instead.';
    status.className = 'status error';
  }
  btn.disabled = false;
};

$('#reset').onclick = () => {
  for (const it of items) if (it.url) URL.revokeObjectURL(it.url);
  items = [];
  file.value = '';
  status.textContent = ''; status.className = 'status';
  list.innerHTML = '';
  $('#drop').classList.remove('hide');
  $('#controls').classList.add('hide');
  $('#reset').classList.add('hide');
  $('#download-all').disabled = true;
};

const drop = $('#drop');
drop.addEventListener('dragenter', (e) => { e.preventDefault(); drop.classList.add('is-dragover'); });
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('is-dragover'); });
drop.addEventListener('dragleave', (e) => { if (!drop.contains(e.relatedTarget)) drop.classList.remove('is-dragover'); });
drop.addEventListener('drop', (e) => {
  e.preventDefault(); drop.classList.remove('is-dragover');
  const f = e.dataTransfer.files;
  if (f.length) { file.files = f; file.dispatchEvent(new Event('change', { bubbles: true })); }
});
setFill(quality);
syncControls();
