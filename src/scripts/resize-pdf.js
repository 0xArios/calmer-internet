const app = document.querySelector('#tool-app');
app.innerHTML = `
  <div class="file-drop" id="drop"><label for="files"><span class="drop-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4m0 0 4 4m-4-4-4 4"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg></span><span class="drop-title">Choose a PDF or drop it here</span><span class="hint">One PDF · up to 50 MB · never uploaded</span><input id="files" type="file" accept="application/pdf,.pdf"/></label></div>
  <div class="field"><label for="size">New page size</label><select id="size"><option value="a4">A4 (210 × 297 mm)</option><option value="a5">A5 (148 × 210 mm)</option><option value="letter">Letter (8.5 × 11 in)</option><option value="legal">Legal (8.5 × 14 in)</option><option value="scale">Scale by percentage</option></select></div>
  <div class="field hide" id="scale-field"><label for="scale">Scale (%)</label><input id="scale" type="number" min="10" max="400" step="1" value="50"/></div>
  <p id="info" class="status" role="status"></p><p id="status" class="status" role="status"></p><div class="actions"><button id="make" disabled>Resize PDF</button><a id="download" class="button hide">Download PDF</a></div>`;
const $ = (selector) => document.querySelector(selector);
const input = $('#files');
const status = $('#status');
const info = $('#info');
let file = null;
const SIZES = { a4: [595.28, 841.89], a5: [419.53, 595.28], letter: [612, 792], legal: [612, 1008] };
$('#size').onchange = () => $('#scale-field').classList.toggle('hide', $('#size').value !== 'scale');
async function inspect() {
  if (!file) return;
  try {
    const { PDFDocument } = await import('pdf-lib');
    const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: false });
    const first = doc.getPage(0);
    const { width, height } = first.getSize();
    const rot = first.getRotation().angle;
    const eff = rot % 180 === 90 ? [height, width] : [width, height];
    info.textContent = `${file.name} — ${doc.getPageCount()} page(s), first page ${(eff[0] / 72 * 25.4).toFixed(0)} × ${(eff[1] / 72 * 25.4).toFixed(0)} mm.`;
    info.className = 'status';
    $('#make').disabled = false;
  } catch {
    info.textContent = 'Could not read this PDF. Password-protected PDFs are not supported.';
    info.className = 'status error';
    $('#make').disabled = true;
  }
}
input.onchange = () => {
  const selected = input.files[0];
  if (!selected) return;
  if (selected.type !== 'application/pdf' && !selected.name.toLowerCase().endsWith('.pdf')) {
    status.textContent = 'Only PDF files can be resized.'; status.className = 'status error'; return;
  }
  if (selected.size > 50 * 1024 * 1024) {
    status.textContent = 'The PDF must be 50 MB or smaller.'; status.className = 'status error'; return;
  }
  file = selected;
  $('#download').classList.add('hide');
  status.textContent = '';
  inspect();
};
$('#make').onclick = async () => {
  if (!file) return;
  try {
    status.textContent = 'Resizing on this device…'; status.className = 'status';
    const { PDFDocument, degrees } = await import('pdf-lib');
    const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: false });
    const out = await PDFDocument.create();
    const mode = $('#size').value;
    const pct = Math.min(400, Math.max(10, Number($('#scale').value) || 100)) / 100;
    for (let i = 0; i < src.getPageCount(); i++) {
      const srcPage = src.getPage(i);
      const { width, height } = srcPage.getSize();
      const rot = srcPage.getRotation().angle;
      const effW = rot % 180 === 90 ? height : width;
      const effH = rot % 180 === 90 ? width : height;
      let targetW, targetH;
      if (mode === 'scale') { targetW = effW * pct; targetH = effH * pct; }
      else {
        const [pw, ph] = SIZES[mode];
        if (effW > effH) { targetW = ph; targetH = pw; } else { targetW = pw; targetH = ph; }
      }
      const [embedded] = await out.embedPdf(src, [i]);
      const scale = Math.min(targetW / effW, targetH / effH);
      const drawW = effW * scale;
      const drawH = effH * scale;
      const page = out.addPage([targetW, targetH]);
      const x = (targetW - drawW) / 2;
      const y = (targetH - drawH) / 2;
      if (rot === 0) {
        page.drawPage(embedded, { x, y, width: drawW, height: drawH });
      } else if (rot === 90) {
        page.drawPage(embedded, { x: x + drawW, y, width: drawH, height: drawW, rotate: degrees(90) });
      } else if (rot === 180) {
        page.drawPage(embedded, { x: x + drawW, y: y + drawH, width: drawW, height: drawH, rotate: degrees(180) });
      } else if (rot === 270) {
        page.drawPage(embedded, { x, y: y + drawH, width: drawH, height: drawW, rotate: degrees(270) });
      } else {
        page.drawPage(embedded, { x, y, width: drawW, height: drawH });
      }
    }
    const bytes = await out.save();
    const link = $('#download');
    link.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    link.download = file.name.replace(/\.pdf$/i, '') + '-resized.pdf';
    link.classList.remove('hide');
    status.textContent = `Done — ${src.getPageCount()} page(s) resized. Links, comments and form fields are not carried over.`;
    status.className = 'status success';
  } catch {
    status.textContent = 'Could not resize this PDF. Password-protected or damaged PDFs are not supported.';
    status.className = 'status error';
  }
};

const drop=$('#drop');['dragenter','dragover'].forEach(e=>drop.addEventListener(e,ev=>{ev.preventDefault();drop.classList.add('is-dragover')}));drop.addEventListener('dragleave',ev=>{if(!drop.contains(ev.relatedTarget))drop.classList.remove('is-dragover')});drop.addEventListener('drop',ev=>{ev.preventDefault();drop.classList.remove('is-dragover');const fs=ev.dataTransfer.files;if(fs.length){input.files=fs;input.dispatchEvent(new Event('change',{bubbles:true}))}});
