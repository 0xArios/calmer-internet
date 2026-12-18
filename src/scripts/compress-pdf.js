const app = document.querySelector('#tool-app');
app.innerHTML = `
  <div class="file-drop" id="drop"><label for="files"><span class="drop-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4m0 0 4 4m-4-4-4 4"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg></span><span class="drop-title">Choose a PDF or drop it here</span><span class="hint">One PDF · up to 50 MB · never uploaded</span><input id="files" type="file" accept="application/pdf,.pdf"/></label></div>
  <div class="field"><label for="level">Compression level</label><select id="level"><option value="balanced">Balanced — good quality, much smaller</option><option value="small">Smallest file — lower image quality</option><option value="high">High quality — gentle compression</option></select></div>
  <p id="info" class="status" role="status"></p><p id="status" class="status" role="status"></p><div class="actions"><button id="make" disabled>Compress PDF</button><a id="download" class="button hide">Download PDF</a></div>`;
const $ = (selector) => document.querySelector(selector);
const input = $('#files');
const status = $('#status');
const info = $('#info');
let file = null;
const LEVELS = {
  balanced: { quality: 0.75, maxDim: 1800 },
  small: { quality: 0.55, maxDim: 1200 },
  high: { quality: 0.88, maxDim: 2400 },
};
const fmt = (n) => n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(2)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;

async function imageToJpeg(rgba, width, height, quality, maxDim) {
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const src = document.createElement('canvas');
  src.width = width; src.height = height;
  src.getContext('2d').putImageData(new ImageData(rgba, width, height), 0, 0);
  const dst = document.createElement('canvas');
  dst.width = w; dst.height = h;
  const ctx = dst.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(src, 0, 0, w, h);
  const blob = await new Promise((resolve) => dst.toBlob(resolve, 'image/jpeg', quality));
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width: w, height: h };
}

input.onchange = () => {
  const selected = input.files[0];
  if (!selected) return;
  if (selected.type !== 'application/pdf' && !selected.name.toLowerCase().endsWith('.pdf')) {
    status.textContent = 'Only PDF files can be compressed.'; status.className = 'status error'; return;
  }
  if (selected.size > 50 * 1024 * 1024) {
    status.textContent = 'The PDF must be 50 MB or smaller.'; status.className = 'status error'; return;
  }
  file = selected;
  $('#download').classList.add('hide');
  status.textContent = '';
  info.textContent = `${file.name} — ${fmt(file.size)}.`;
  info.className = 'status';
  $('#make').disabled = false;
};

$('#make').onclick = async () => {
  if (!file) return;
  try {
    status.textContent = 'Compressing on this device…'; status.className = 'status';
    const { PDFDocument, PDFName, PDFNumber, PDFRawStream, decodePDFRawStream } = await import('pdf-lib');
    const { quality, maxDim } = LEVELS[$('#level').value];
    const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: false });
    const context = doc.context;
    let processed = 0;
    let skipped = 0;
    for (const [ref, obj] of context.enumerateIndirectObjects()) {
      if (!(obj instanceof PDFRawStream)) continue;
      const dict = obj.dict;
      const subtype = dict.get(PDFName.of('Subtype'));
      if (!subtype || subtype.toString() !== '/Image') continue;
      const width = dict.get(PDFName.of('Width'))?.asNumber();
      const height = dict.get(PDFName.of('Height'))?.asNumber();
      const bpc = dict.get(PDFName.of('BitsPerComponent'))?.asNumber() ?? 8;
      const colorSpace = dict.get(PDFName.of('ColorSpace'))?.toString();
      const filter = dict.get(PDFName.of('Filter'))?.toString();
      if (!width || !height || bpc !== 8 || dict.has(PDFName.of('SMask')) ||
          !['/DeviceRGB', '/DeviceGray'].includes(colorSpace)) { skipped++; continue; }
      let rgba;
      try {
        if (filter === '/DCTDecode') {
          const bitmap = await createImageBitmap(new Blob([obj.contents], { type: 'image/jpeg' }));
          const canvas = document.createElement('canvas');
          canvas.width = bitmap.width; canvas.height = bitmap.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(bitmap, 0, 0);
          rgba = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
          if (bitmap.width !== width || bitmap.height !== height) { skipped++; continue; }
        } else if (filter === '/FlateDecode' || !filter) {
          const decoded = decodePDFRawStream(obj).decode();
          const channels = colorSpace === '/DeviceGray' ? 1 : 3;
          if (decoded.length < width * height * channels) { skipped++; continue; }
          rgba = new Uint8ClampedArray(width * height * 4);
          for (let i = 0, j = 0; i < width * height; i++, j += channels) {
            const o = i * 4;
            if (channels === 1) { rgba[o] = rgba[o + 1] = rgba[o + 2] = decoded[j]; }
            else { rgba[o] = decoded[j]; rgba[o + 1] = decoded[j + 1]; rgba[o + 2] = decoded[j + 2]; }
            rgba[o + 3] = 255;
          }
        } else { skipped++; continue; }
      } catch { skipped++; continue; }
      const jpeg = await imageToJpeg(rgba, width, height, quality, maxDim);
      if (jpeg.bytes.length >= obj.contents.length && jpeg.width === width && jpeg.height === height) { skipped++; continue; }
      const dictObj = dict.clone(context);
      dictObj.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
      dictObj.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB'));
      dictObj.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));
      dictObj.set(PDFName.of('Width'), PDFNumber.of(jpeg.width));
      dictObj.set(PDFName.of('Height'), PDFNumber.of(jpeg.height));
      dictObj.delete(PDFName.of('DecodeParms'));
      dictObj.delete(PDFName.of('Decode'));
      dictObj.set(PDFName.of('Length'), PDFNumber.of(jpeg.bytes.length));
      context.assign(ref, PDFRawStream.of(dictObj, jpeg.bytes));
      processed++;
    }
    const bytes = await doc.save({ useObjectStreams: true });
    const link = $('#download');
    const smaller = bytes.length < file.size;
    const outBytes = smaller ? bytes : new Uint8Array(await file.arrayBuffer());
    link.href = URL.createObjectURL(new Blob([outBytes], { type: 'application/pdf' }));
    link.download = file.name.replace(/\.pdf$/i, '') + '-compressed.pdf';
    link.classList.remove('hide');
    if (smaller) {
      const saved = Math.round((1 - bytes.length / file.size) * 100);
      status.textContent = `Done — ${fmt(file.size)} → ${fmt(bytes.length)} (${saved}% smaller). ${processed} image(s) recompressed${skipped ? `, ${skipped} left as-is` : ''}. Text stays selectable.`;
      status.className = 'status success';
    } else {
      status.textContent = 'This PDF is already well optimized — compression could not make it smaller, so the download is your original file.';
      status.className = 'status';
    }
  } catch {
    status.textContent = 'Could not compress this PDF. Password-protected or damaged PDFs are not supported.';
    status.className = 'status error';
  }
};

const drop=$('#drop');['dragenter','dragover'].forEach(e=>drop.addEventListener(e,ev=>{ev.preventDefault();drop.classList.add('is-dragover')}));drop.addEventListener('dragleave',ev=>{if(!drop.contains(ev.relatedTarget))drop.classList.remove('is-dragover')});drop.addEventListener('drop',ev=>{ev.preventDefault();drop.classList.remove('is-dragover');const fs=ev.dataTransfer.files;if(fs.length){input.files=fs;input.dispatchEvent(new Event('change',{bubbles:true}))}});
