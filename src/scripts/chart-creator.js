/*
 * Chart Creator — Calmer Internet
 * Hand-rolled SVG charts in vanilla JS. No chart library, no dependencies,
 * no network requests, no storage. Everything happens in this browser tab.
 */
(function () {
  'use strict';

  var root = document.getElementById('tool-app');
  if (!root) return;

  var MAX_POINTS = 50;
  // Generic stack on purpose: SVG-as-image (PNG export) cannot load web fonts,
  // so preview and export both use the same system font to stay identical.
  var FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

  var PALETTES = [
    { id: 'brand', name: 'Calmer', colors: ['#246352', '#cbe188', '#102a22', '#7fb59c', '#8fae4a', '#4b5f56', '#b9d2c4', '#5a7d2a', '#6b7f3a', '#a3b8ab'] },
    { id: 'earth', name: 'Muted earth', colors: ['#6b4f3a', '#b08968', '#d9c5a0', '#7d8f69', '#a3b18a', '#9c6644', '#5e503f', '#c9ada7', '#8a817c', '#3d405b'] },
    { id: 'ocean', name: 'Ocean', colors: ['#0b3c5d', '#1d70a2', '#4fa3c7', '#8fd0e6', '#2a9d8f', '#5c7c99', '#a8d5e2', '#16425b', '#7fb7be', '#3e5c76'] },
    { id: 'sunset', name: 'Warm sunset', colors: ['#9d3a2f', '#d9693b', '#f2a65a', '#f4cf85', '#c14953', '#e07a5f', '#7a2e3a', '#f6b894', '#b5651d', '#5b2a3a'] }
  ];

  var THEMES = {
    paper: { bg: '#f7f8f3', ink: '#13251f', muted: '#4b5f56', grid: '#d6dfd4', axis: '#7d9086' },
    white: { bg: '#ffffff', ink: '#13251f', muted: '#4b5f56', grid: '#d6dfd4', axis: '#7d9086' },
    dark: { bg: '#102a22', ink: '#f7f8f3', muted: '#b7c7bd', grid: '#2b4a3f', axis: '#6f8a7d' },
    transparent: { bg: null, ink: '#13251f', muted: '#4b5f56', grid: '#d6dfd4', axis: '#7d9086' }
  };

  var state = {
    rows: [
      { label: 'Jan', value: '1240' }, { label: 'Feb', value: '1580' }, { label: 'Mar', value: '1320' },
      { label: 'Apr', value: '1910' }, { label: 'May', value: '2250' }, { label: 'Jun', value: '2630' }
    ],
    type: 'bar', palette: 'brand', bg: 'paper',
    title: 'Newsletter signups', subtitle: 'Sample data, first half of the year',
    labels: true, grid: true, legend: true, area: false, markers: true, scale: 2,
    current: null, lastW: 0
  };

  /* ---------- small utilities ---------- */

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function rd(n) { return Math.round(n * 100) / 100; }
  function hexToRgb(h) {
    h = h.replace('#', '');
    return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
  }
  function lum(h) {
    var c = hexToRgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function ratio(a, b) {
    var x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  function mix(a, b, t) {
    var x = hexToRgb(a), y = hexToRgb(b);
    return '#' + x.map(function (v, i) {
      var m = Math.round(v + (y[i] - v) * t);
      return (m < 16 ? '0' : '') + m.toString(16);
    }).join('');
  }
  function textOn(bg) { return ratio('#ffffff', bg) >= ratio('#102a22', bg) ? '#ffffff' : '#102a22'; }

  var mctx = null;
  try { mctx = document.createElement('canvas').getContext('2d'); } catch (e) { mctx = null; }
  function tw(text, size, weight) {
    if (!mctx) return String(text).length * size * 0.56;
    mctx.font = (weight || 400) + ' ' + size + 'px ' + FONT;
    return mctx.measureText(String(text)).width;
  }
  function truncate(text, size, weight, maxW) {
    text = String(text);
    if (tw(text, size, weight) <= maxW) return text;
    var k = text.length;
    while (k > 1 && tw(text.slice(0, k) + '\u2026', size, weight) > maxW) k--;
    return text.slice(0, k).replace(/\s+$/, '') + '\u2026';
  }
  function wrapText(text, size, weight, maxW, maxLines) {
    var words = String(text).split(/\s+/).filter(Boolean), lines = [], cur = '';
    words.forEach(function (w) {
      while (w.length > 1 && tw(w, size, weight) > maxW) {
        var k = w.length;
        while (k > 1 && tw(w.slice(0, k), size, weight) > maxW) k--;
        if (cur) { lines.push(cur); cur = ''; }
        lines.push(w.slice(0, k));
        w = w.slice(k);
      }
      var t = cur ? cur + ' ' + w : w;
      if (tw(t, size, weight) <= maxW) cur = t;
      else { if (cur) lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    if (!lines.length) lines = [''];
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var l = lines[maxLines - 1];
      while (l.length > 1 && tw(l + '\u2026', size, weight) > maxW) l = l.slice(0, -1);
      lines[maxLines - 1] = l.replace(/\s+$/, '') + '\u2026';
    }
    return lines;
  }

  /* ---------- number parsing & formatting ---------- */

  function parseNum(s) {
    if (s === null || s === undefined) return null;
    s = String(s).trim().replace(/^["']|["']$/g, '').replace(/[\s\u00a0]/g, '').replace(/[$\u20ac\u00a3%]/g, '').replace('\u2212', '-');
    if (s === '') return null;
    if (/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    else if (/^[-+]?\d+,\d+$/.test(s)) s = s.replace(',', '.');
    if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  }

  function compact(v) {
    var a = Math.abs(v), d = v, sfx = '';
    if (a >= 1e9) { d = v / 1e9; sfx = 'B'; }
    else if (a >= 1e6) { d = v / 1e6; sfx = 'M'; }
    else if (a >= 1e3) { d = v / 1e3; sfx = 'k'; }
    if (sfx) return String(Math.round(d * 100) / 100) + sfx;
    return String(Number(d.toFixed(4)));
  }
  function fmtVal(v) {
    if (Math.abs(v) >= 10000) return compact(v);
    return Number(v.toFixed(2)).toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  function fmtPct(p) {
    if (p >= 10) return Math.round(p) + '%';
    return String(Math.round(p * 10) / 10) + '%';
  }

  function niceStep(raw) {
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var n = raw / mag;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
  }
  function nextStep(step) {
    var mag = Math.pow(10, Math.floor(Math.log10(step) + 1e-9));
    var n = Math.round(step / mag);
    return (n === 1 ? 2 : n === 2 ? 5 : 10) * mag;
  }
  function niceTicks(min, max) {
    var step = niceStep((max - min) / 5), lo, hi, count = 2;
    for (var g = 0; g < 10; g++) {
      lo = Math.floor(min / step + 1e-9) * step;
      hi = Math.ceil(max / step - 1e-9) * step;
      count = Math.round((hi - lo) / step) + 1;
      if (count <= 6) break;
      step = nextStep(step);
    }
    var ticks = [];
    for (var i = 0; i < count; i++) ticks.push(Number((lo + i * step).toFixed(10)));
    return { min: Number(lo.toFixed(10)), max: Number(hi.toFixed(10)), ticks: ticks };
  }

  /* ---------- paste import ---------- */

  function splitLine(line) {
    var sep = null;
    if (line.indexOf('\t') > -1) sep = '\t';
    else if (line.indexOf(';') > -1) sep = ';';
    else if (line.indexOf(',') > -1) sep = ',';
    if (sep) {
      var i = line.lastIndexOf(sep);
      return [line.slice(0, i), line.slice(i + 1)];
    }
    var m = line.match(/^(.*\S)\s+(\S+)$/);
    return m ? [m[1], m[2]] : null;
  }

  function parsePaste(text) {
    var out = { rows: [], errors: [], header: false };
    var lines = String(text).split(/\r?\n/), seenFirst = false;
    lines.forEach(function (raw, idx) {
      var line = raw.trim();
      if (!line) return;
      var parts = splitLine(line);
      var first = !seenFirst;
      seenFirst = true;
      if (!parts) {
        out.errors.push('Line ' + (idx + 1) + ': \u201c' + truncate(line, 12, 400, 160) + '\u201d has no value. Use \u201clabel, value\u201d.');
        return;
      }
      var label = parts[0].trim().replace(/^["']|["']$/g, '').trim();
      var v = parseNum(parts[1]);
      if (v === null) {
        if (first && !/\d/.test(parts[1])) { out.header = true; return; }
        out.errors.push('Line ' + (idx + 1) + ': \u201c' + truncate(parts[1].trim(), 12, 400, 100) + '\u201d is not a number.');
        return;
      }
      out.rows.push({ label: label, value: String(v) });
    });
    return out;
  }

  /* ---------- data ---------- */

  function dataset() {
    var pts = [], skipped = 0;
    state.rows.forEach(function (r, i) {
      var v = parseNum(r.value), label = String(r.label).trim();
      if (v === null) { if (label || String(r.value).trim()) skipped++; return; }
      pts.push({ label: label || 'Item ' + (i + 1), value: v });
    });
    return { pts: pts, skipped: skipped };
  }

  function paletteColors() {
    var pal = PALETTES.filter(function (p) { return p.id === state.palette; })[0] || PALETTES[0];
    var c = pal.colors.slice();
    if (state.bg === 'dark') {
      var f = c.filter(function (h) { return ratio(h, THEMES.dark.bg) >= 1.8; });
      if (f.length >= 5) c = f;
    }
    return c;
  }
  function colorFor(colors, i, th) {
    var base = colors[i % colors.length], round = Math.floor(i / colors.length);
    if (!round) return base;
    return mix(base, th.bg && state.bg === 'dark' ? '#000000' : '#ffffff', Math.min(0.7, 0.28 * round));
  }

  /* ---------- SVG building ---------- */

  function T(x, y, s, o) {
    return '<text x="' + rd(x) + '" y="' + rd(y) + '" font-size="' + (o.size || 12) + '" fill="' + o.fill + '"' +
      (o.weight ? ' font-weight="' + o.weight + '"' : '') +
      (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') +
      (o.rotate ? ' transform="rotate(' + o.rotate + ' ' + rd(x) + ' ' + rd(y) + ')"' : '') +
      '>' + esc(s) + '</text>';
  }

  function header(W, th) {
    var small = W < 500, pad = small ? 16 : 32, sz = small ? 18 : 24;
    var t = state.title.trim(), s = state.subtitle.trim(), out = '', y = pad;
    if (t) {
      y = pad + sz;
      out += T(pad, y, truncate(t, sz, 600, W - pad * 2), { size: sz, weight: 600, fill: th.ink });
    }
    if (s) {
      y = t ? y + 22 : pad + 13;
      out += T(pad, y, truncate(s, 13, 400, W - pad * 2), { size: 13, fill: th.muted });
    }
    return { svg: out, bottom: (t || s) ? y + 22 : pad };
  }

  function wrapSvg(W, H, th, body, aria, pw, ph) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + pw + '" height="' + ph + '" viewBox="0 0 ' + W + ' ' + H +
      '" font-family="' + FONT + '" role="img" aria-label="' + esc(aria) + '"><title>' + esc(aria) + '</title>' +
      (th.bg ? '<rect width="' + W + '" height="' + H + '" fill="' + th.bg + '"/>' : '') + body + '</svg>';
  }

  function cartesian(pts, W, th, colors, type) {
    var small = W < 500, pad = small ? 14 : 28;
    var H = small ? Math.round(W * 0.95) : Math.round(W * 0.625);
    var hd = header(W, th);
    var vals = pts.map(function (p) { return p.value; });
    var lo = Math.min.apply(null, vals.concat(0)), hi = Math.max.apply(null, vals.concat(0));
    if (hi === lo) hi = lo + 1;
    var tk = niceTicks(lo, hi);
    lo = tk.min; hi = tk.max;
    var tl = tk.ticks.map(compact);
    var axisW = Math.max.apply(null, tl.map(function (t) { return tw(t, 11, 400); })) + 12;
    var left = pad + axisW, right = pad + 4, plotW = W - left - right;
    var n = pts.length, slot = plotW / n;

    var cap = small ? 64 : 110;
    var labs = pts.map(function (p) { return truncate(p.label, 11, 400, cap); });
    var widest = Math.max.apply(null, labs.map(function (t) { return tw(t, 11, 400); }));
    var rotate = widest > slot - 6;
    var lstride = rotate ? Math.max(1, Math.ceil(14 / (slot * 0.643))) : 1;
    var bottom = (rotate ? Math.round(widest * 0.65) + 22 : 30) + 8;
    var top = hd.bottom + (state.labels ? 18 : 8);
    var plotH = H - top - bottom;
    if (plotH < 150) { H += 150 - plotH; plotH = 150; }

    function yv(v) { return top + (hi - v) / (hi - lo) * plotH; }
    var y0 = yv(0), plotBottom = top + plotH, color = colors[0];
    var body = hd.svg;

    tk.ticks.forEach(function (t, i) {
      var y = yv(t);
      if (state.grid) body += '<line x1="' + rd(left) + '" x2="' + rd(W - right) + '" y1="' + rd(y) + '" y2="' + rd(y) + '" stroke="' + th.grid + '" stroke-width="1" shape-rendering="crispEdges"/>';
      body += T(left - 8, y + 4, tl[i], { size: 11, fill: th.muted, anchor: 'end' });
    });
    body += '<line x1="' + rd(left) + '" x2="' + rd(W - right) + '" y1="' + rd(y0) + '" y2="' + rd(y0) + '" stroke="' + th.axis + '" stroke-width="1.2" shape-rendering="crispEdges"/>';

    var vl = pts.map(function (p) { return fmtVal(p.value); });
    var vw = Math.max.apply(null, vl.map(function (t) { return tw(t, 11, 600); })) + 8;
    var vstride = Math.max(1, Math.ceil(vw / slot));

    var xs = pts.map(function (p, i) { return left + slot * (i + 0.5); });

    if (type === 'bar') {
      var bw = Math.max(1.5, Math.min(slot * 0.64, 96));
      pts.forEach(function (p, i) {
        var y = yv(p.value), top1 = Math.min(y, y0), h = Math.abs(y - y0);
        if (h > 0) body += '<rect x="' + rd(xs[i] - bw / 2) + '" y="' + rd(top1) + '" width="' + rd(bw) + '" height="' + rd(h) + '" fill="' + color + '"><title>' + esc(p.label + ': ' + fmtVal(p.value)) + '</title></rect>';
      });
    } else {
      var d = xs.map(function (x, i) { return (i ? 'L' : 'M') + rd(x) + ' ' + rd(yv(pts[i].value)); }).join(' ');
      if (state.area && n > 1) {
        body += '<path d="' + d + ' L' + rd(xs[n - 1]) + ' ' + rd(y0) + ' L' + rd(xs[0]) + ' ' + rd(y0) + ' Z" fill="' + color + '" fill-opacity="0.18"/>';
      }
      if (n > 1) body += '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
      if (state.markers || n === 1) {
        pts.forEach(function (p, i) {
          body += '<circle cx="' + rd(xs[i]) + '" cy="' + rd(yv(p.value)) + '" r="' + (slot < 10 ? 2.5 : 4) + '" fill="' + (th.bg || '#ffffff') + '" stroke="' + color + '" stroke-width="2"><title>' + esc(p.label + ': ' + fmtVal(p.value)) + '</title></circle>';
        });
      }
    }

    if (state.labels) {
      pts.forEach(function (p, i) {
        if (i % vstride) return;
        var y = yv(p.value);
        body += T(xs[i], p.value >= 0 ? y - (type === 'line' ? 10 : 6) : y + (type === 'line' ? 18 : 15), vl[i], { size: 11, weight: 600, fill: th.ink, anchor: 'middle' });
      });
    }

    labs.forEach(function (t, i) {
      if (i % lstride) return;
      if (rotate) body += T(xs[i] + 4, plotBottom + 16, t, { size: 11, fill: th.muted, anchor: 'end', rotate: -40 });
      else body += T(xs[i], plotBottom + 20, t, { size: 11, fill: th.muted, anchor: 'middle' });
    });

    return { W: W, H: H, body: body, th: th, aria: (state.title.trim() || (type === 'bar' ? 'Bar chart' : 'Line chart')) };
  }

  function arcPt(cx, cy, r, a) { return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }

  function pie(pos, W, th, colors, donut) {
    var small = W < 500, narrow = W < 560, pad = small ? 16 : 32;
    var hd = header(W, th);
    var total = pos.reduce(function (s, p) { return s + p.value; }, 0);
    var legendOn = state.legend, fs = 12;
    var legendW = narrow ? W - pad * 2 : Math.min(260, Math.floor(W * 0.34));
    var textW = legendW - 10 - 8;
    var items = legendOn ? pos.map(function (p) { return wrapText(p.label, fs, 400, textW, 2); }) : [];
    var rowH = items.map(function (l) { return l.length * 15 + 8; });
    var legendH = rowH.reduce(function (s, v) { return s + v; }, 0);
    var top = hd.bottom + 6, R, cx, cy, lx, ly, H;

    if (legendOn && !narrow) {
      R = Math.max(60, Math.min(170, (W - pad * 2 - legendW - 28) / 2));
      var block = 2 * R + 28 + legendW, x0 = (W - block) / 2;
      var contentH = Math.max(2 * R, legendH);
      cx = x0 + R; cy = top + contentH / 2; lx = x0 + 2 * R + 28; ly = top + (contentH - legendH) / 2;
      H = Math.round(top + contentH + pad);
    } else {
      R = Math.max(60, Math.min(170, (W - pad * 2) / 2));
      cx = W / 2; cy = top + R; lx = pad; ly = top + 2 * R + 22;
      H = Math.round(top + 2 * R + pad + (legendOn ? 22 + legendH : 0));
    }
    var r = donut ? R * 0.58 : 0;
    var body = hd.svg, a0 = -Math.PI / 2, stroke = th.bg ? ' stroke="' + th.bg + '" stroke-width="2"' : '';

    pos.forEach(function (p, i) {
      var frac = p.value / total, a1 = a0 + frac * Math.PI * 2, col = colorFor(colors, i, th), d;
      var tip = '<title>' + esc(p.label + ': ' + fmtVal(p.value) + ' (' + fmtPct(frac * 100) + ')') + '</title>';
      if (frac > 0.9999) {
        d = 'M' + rd(cx - R) + ' ' + rd(cy) + 'a' + rd(R) + ' ' + rd(R) + ' 0 1 0 ' + rd(2 * R) + ' 0a' + rd(R) + ' ' + rd(R) + ' 0 1 0 ' + rd(-2 * R) + ' 0Z';
        if (donut) d += 'M' + rd(cx - r) + ' ' + rd(cy) + 'a' + rd(r) + ' ' + rd(r) + ' 0 1 0 ' + rd(2 * r) + ' 0a' + rd(r) + ' ' + rd(r) + ' 0 1 0 ' + rd(-2 * r) + ' 0Z';
      } else {
        var s = arcPt(cx, cy, R, a0), e = arcPt(cx, cy, R, a1), large = frac > 0.5 ? 1 : 0;
        d = 'M' + rd(s[0]) + ' ' + rd(s[1]) + 'A' + rd(R) + ' ' + rd(R) + ' 0 ' + large + ' 1 ' + rd(e[0]) + ' ' + rd(e[1]);
        if (donut) {
          var e2 = arcPt(cx, cy, r, a1), s2 = arcPt(cx, cy, r, a0);
          d += 'L' + rd(e2[0]) + ' ' + rd(e2[1]) + 'A' + rd(r) + ' ' + rd(r) + ' 0 ' + large + ' 0 ' + rd(s2[0]) + ' ' + rd(s2[1]) + 'Z';
        } else d += 'L' + rd(cx) + ' ' + rd(cy) + 'Z';
      }
      body += '<path d="' + d + '" fill="' + col + '"' + (frac > 0.9999 && donut ? ' fill-rule="evenodd"' : '') + stroke + '>' + tip + '</path>';
      if (state.labels && frac * 100 >= 3) {
        var mid = (a0 + a1) / 2, rr = donut ? (R + r) / 2 : R * 0.64, lp = arcPt(cx, cy, rr, mid);
        var pt = fmtPct(frac * 100);
        // skip a label that would not fit inside its slice
        if (frac * Math.PI * 2 * rr >= tw(pt, 12, 600) + 6) {
          body += T(lp[0], lp[1] + 4, pt, { size: 12, weight: 600, fill: textOn(col), anchor: 'middle' });
        }
      }
      a0 = a1;
    });

    if (legendOn) {
      var y = ly;
      pos.forEach(function (p, i) {
        body += '<rect x="' + rd(lx) + '" y="' + rd(y + 1) + '" width="10" height="10" rx="2" fill="' + colorFor(colors, i, th) + '"/>';
        items[i].forEach(function (line, k) {
          body += T(lx + 18, y + 10 + k * 15, line, { size: fs, fill: th.ink });
        });
        y += rowH[i];
      });
    }
    return { W: W, H: H, body: body, th: th, aria: (state.title.trim() || (donut ? 'Donut chart' : 'Pie chart')) };
  }

  function canvasW() {
    var cw = stage ? stage.clientWidth : 0;
    if (!cw) cw = 360;
    return cw >= 720 ? 800 : Math.max(320, Math.floor(cw / 8) * 8);
  }

  function buildChart(d) {
    var th = THEMES[state.bg], colors = paletteColors(), W = canvasW(), res = null;
    if (state.type === 'bar' || state.type === 'line') {
      if (!d.pts.length) return null;
      res = cartesian(d.pts, W, th, colors, state.type);
    } else {
      var pos = d.pts.filter(function (p) { return p.value > 0; });
      if (!pos.length) return null;
      res = pie(pos, W, th, colors, state.type === 'donut');
    }
    res.make = function (pw, ph) { return wrapSvg(res.W, res.H, res.th, res.body, res.aria, pw, ph); };
    return res;
  }

  /* ---------- UI ---------- */

  var TYPES = [['bar', 'Bar'], ['line', 'Line'], ['pie', 'Pie'], ['donut', 'Donut']];
  var BGS = [['paper', 'Paper'], ['white', 'White'], ['dark', 'Dark (forest)'], ['transparent', 'Transparent']];

  function chips(p) {
    return '<svg class="ch-chips" viewBox="0 0 60 12" width="60" height="12" aria-hidden="true" focusable="false">' +
      p.colors.slice(0, 5).map(function (c, i) { return '<rect x="' + (i * 12) + '" width="12" height="12" fill="' + c + '"/>'; }).join('') + '</svg>';
  }

  root.innerHTML =
    '<div class="ch-layout">' +
    '<section class="ch-preview" aria-label="Chart preview">' +
    '<div class="ch-stage" id="ch-stage"></div>' +
    '<p class="status ch-status" id="ch-status" role="status"></p>' +
    '</section>' +
    '<div class="ch-controls">' +

    '<section class="ch-card" aria-labelledby="ch-h-data">' +
    '<h2 class="ch-h" id="ch-h-data">1. Data</h2>' +
    '<div class="ch-rowhead" aria-hidden="true"><span>Label</span><span>Value</span><span></span></div>' +
    '<div id="ch-rows"></div>' +
    '<div class="actions ch-actions"><button class="button" type="button" data-act="add" id="ch-add">Add row</button><span class="ch-count" id="ch-count"></span></div>' +
    '<details class="ch-paste"><summary>Paste CSV or TSV</summary>' +
    '<div class="field"><label for="ch-paste">One \u201clabel, value\u201d pair per line. Commas, semicolons, tabs or spaces work. A header row is optional.</label>' +
    '<textarea class="ch-in" id="ch-paste" rows="6" spellcheck="false" placeholder="Label, Value&#10;North, 120&#10;South, 85"></textarea></div>' +
    '<div class="actions"><button class="button" type="button" data-act="import">Replace table with pasted data</button></div>' +
    '<div class="ch-msg" id="ch-msg" role="alert"></div>' +
    '</details>' +
    '</section>' +

    '<section class="ch-card" aria-labelledby="ch-h-style">' +
    '<h2 class="ch-h" id="ch-h-style">2. Chart</h2>' +
    '<fieldset class="ch-fs"><legend>Chart type</legend><div class="ch-seg">' +
    TYPES.map(function (t) {
      return '<label class="ch-opt"><input type="radio" name="ch-type" value="' + t[0] + '"' + (state.type === t[0] ? ' checked' : '') + '><span>' + t[1] + '</span></label>';
    }).join('') + '</div></fieldset>' +
    '<div class="field"><label for="ch-title">Title (optional)</label><input class="ch-in" id="ch-title" type="text" maxlength="100" autocomplete="off" value="' + esc(state.title) + '"></div>' +
    '<div class="field"><label for="ch-sub">Subtitle (optional)</label><input class="ch-in" id="ch-sub" type="text" maxlength="140" autocomplete="off" value="' + esc(state.subtitle) + '"></div>' +
    '<fieldset class="ch-fs"><legend>Palette</legend><div class="ch-pals">' +
    PALETTES.map(function (p) {
      return '<label class="ch-pal"><input type="radio" name="ch-palette" value="' + p.id + '"' + (state.palette === p.id ? ' checked' : '') + '><span>' + chips(p) + '<b>' + p.name + '</b></span></label>';
    }).join('') + '</div></fieldset>' +
    '<div class="field"><label for="ch-bg">Background</label><select class="ch-in" id="ch-bg">' +
    BGS.map(function (b) { return '<option value="' + b[0] + '"' + (state.bg === b[0] ? ' selected' : '') + '>' + b[1] + '</option>'; }).join('') + '</select></div>' +
    '<div class="ch-checks">' +
    '<label class="ch-check"><input type="checkbox" id="ch-labels" checked><span>Value labels</span></label>' +
    '<label class="ch-check" data-for="bar line"><input type="checkbox" id="ch-grid" checked><span>Gridlines</span></label>' +
    '<label class="ch-check" data-for="pie donut"><input type="checkbox" id="ch-legend" checked><span>Legend</span></label>' +
    '<label class="ch-check" data-for="line"><input type="checkbox" id="ch-area"><span>Area fill</span></label>' +
    '<label class="ch-check" data-for="line"><input type="checkbox" id="ch-markers" checked><span>Point markers</span></label>' +
    '</div>' +
    '</section>' +

    '<section class="ch-card" aria-labelledby="ch-h-export">' +
    '<h2 class="ch-h" id="ch-h-export">3. Export</h2>' +
    '<div class="field"><label for="ch-scale">PNG scale</label><select class="ch-in" id="ch-scale"><option value="2" selected>2\u00d7</option><option value="3">3\u00d7</option></select></div>' +
    '<div class="actions"><button class="button" type="button" data-act="png" id="ch-png">Download PNG</button>' +
    '<button class="button ch-ghost" type="button" data-act="svg" id="ch-svg">Download SVG</button></div>' +
    '<p class="ch-hint">Exports match the preview. A transparent background gives a transparent PNG and SVG.</p>' +
    '</section>' +
    '</div></div>';

  var stage = root.querySelector('#ch-stage');
  var statusEl = root.querySelector('#ch-status');
  var rowsEl = root.querySelector('#ch-rows');
  var countEl = root.querySelector('#ch-count');
  var msgEl = root.querySelector('#ch-msg');
  var pngBtn = root.querySelector('#ch-png');
  var svgBtn = root.querySelector('#ch-svg');
  var addBtn = root.querySelector('#ch-add');

  function renderRows(focusIdx, focusRole) {
    rowsEl.innerHTML = state.rows.map(function (r, i) {
      var bad = String(r.value).trim() !== '' && parseNum(r.value) === null;
      return '<div class="ch-row">' +
        '<input class="ch-in" type="text" data-role="label" data-i="' + i + '" value="' + esc(r.label) + '" aria-label="Label, row ' + (i + 1) + '" maxlength="120" autocomplete="off">' +
        '<input class="ch-in ch-num" type="text" data-role="value" data-i="' + i + '" value="' + esc(r.value) + '" aria-label="Value, row ' + (i + 1) + '" autocomplete="off" autocapitalize="off" spellcheck="false"' + (bad ? ' aria-invalid="true"' : '') + '>' +
        '<button class="ch-x" type="button" data-act="remove" data-i="' + i + '" aria-label="Remove row ' + (i + 1) + '">\u00d7</button></div>';
    }).join('') || '<p class="ch-none">No rows. Add one or paste data.</p>';
    var n = state.rows.length;
    countEl.textContent = n + ' / ' + MAX_POINTS + ' rows';
    addBtn.disabled = n >= MAX_POINTS;
    if (focusIdx !== undefined) {
      var el = rowsEl.querySelector('[data-role="' + (focusRole || 'label') + '"][data-i="' + focusIdx + '"]');
      if (el) el.focus();
    }
  }

  function syncToggles() {
    root.querySelectorAll('.ch-check[data-for]').forEach(function (el) {
      var on = el.getAttribute('data-for').split(' ').indexOf(state.type) > -1;
      el.classList.toggle('hide', !on);
    });
    stage.classList.toggle('ch-stage--clear', state.bg === 'transparent');
  }

  function render() {
    var d = dataset();
    syncToggles();
    var res = buildChart(d);
    state.current = res;
    state.lastW = canvasW();
    var notes = [];
    if (res) {
      stage.innerHTML = res.make(res.W, res.H);
    } else {
      var isPie = state.type === 'pie' || state.type === 'donut';
      stage.innerHTML = '<div class="ch-empty"><strong>Nothing to chart yet</strong><span>Add at least one row with a number' +
        (isPie ? ' greater than zero' : '') + '.</span></div>';
    }
    if (d.skipped) notes.push(d.skipped + ' row' + (d.skipped === 1 ? '' : 's') + ' without a valid number ' + (d.skipped === 1 ? 'is' : 'are') + ' not charted.');
    if (state.type === 'pie' || state.type === 'donut') {
      var ex = d.pts.filter(function (p) { return p.value <= 0; }).length;
      if (ex) notes.push(ex + ' row' + (ex === 1 ? ' has' : 's have') + ' a zero or negative value and ' + (ex === 1 ? 'is' : 'are') + ' excluded from the ' + state.type + ' chart.');
    }
    if (state.rows.length >= MAX_POINTS) notes.push('Maximum of ' + MAX_POINTS + ' data points reached.');
    statusEl.textContent = notes.join(' ');
    pngBtn.disabled = svgBtn.disabled = !res;
  }

  var timer = null;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(render, 90);
  }

  /* ---------- export ---------- */

  function fileBase() {
    var s = state.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    return (s || 'chart') + '-' + state.type;
  }
  function download(blob, name) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function exportSvg() {
    var res = state.current; if (!res) return;
    var xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + res.make(res.W, res.H);
    download(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }), fileBase() + '.svg');
  }
  function exportPng() {
    var res = state.current; if (!res) return;
    var scale = state.scale, w = res.W * scale, h = res.H * scale;
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var g = c.getContext('2d');
      g.drawImage(img, 0, 0, w, h);
      c.toBlob(function (b) {
        if (!b) { statusEl.textContent = 'PNG export failed in this browser. Try the SVG export.'; return; }
        download(b, fileBase() + '-' + scale + 'x.png');
      }, 'image/png');
    };
    img.onerror = function () { statusEl.textContent = 'PNG export failed in this browser. Try the SVG export.'; };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(res.make(w, h));
  }

  /* ---------- events ---------- */

  root.addEventListener('input', function (e) {
    var t = e.target, role = t.getAttribute('data-role');
    if (role) {
      var i = +t.getAttribute('data-i');
      state.rows[i][role] = t.value;
      if (role === 'value') {
        if (t.value.trim() !== '' && parseNum(t.value) === null) t.setAttribute('aria-invalid', 'true');
        else t.removeAttribute('aria-invalid');
      }
      schedule();
    } else if (t.id === 'ch-title') { state.title = t.value; schedule(); }
    else if (t.id === 'ch-sub') { state.subtitle = t.value; schedule(); }
  });

  root.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'ch-type') state.type = t.value;
    else if (t.name === 'ch-palette') state.palette = t.value;
    else if (t.id === 'ch-bg') state.bg = t.value;
    else if (t.id === 'ch-scale') state.scale = +t.value;
    else if (t.id === 'ch-labels') state.labels = t.checked;
    else if (t.id === 'ch-grid') state.grid = t.checked;
    else if (t.id === 'ch-legend') state.legend = t.checked;
    else if (t.id === 'ch-area') state.area = t.checked;
    else if (t.id === 'ch-markers') state.markers = t.checked;
    else return;
    render();
  });

  root.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b || b.disabled) return;
    var act = b.getAttribute('data-act');
    if (act === 'add') {
      if (state.rows.length >= MAX_POINTS) return;
      state.rows.push({ label: '', value: '' });
      renderRows(state.rows.length - 1, 'label');
      render();
    } else if (act === 'remove') {
      state.rows.splice(+b.getAttribute('data-i'), 1);
      renderRows();
      render();
    } else if (act === 'import') {
      var res = parsePaste(root.querySelector('#ch-paste').value);
      msgEl.className = 'ch-msg';
      if (res.errors.length) {
        var shown = res.errors.slice(0, 6);
        msgEl.className = 'ch-msg ch-msg--err';
        msgEl.innerHTML = '<strong>Nothing was imported.</strong> Fix these lines and try again:<ul>' +
          shown.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>' +
          (res.errors.length > shown.length ? '<p>\u2026and ' + (res.errors.length - shown.length) + ' more.</p>' : '');
      } else if (!res.rows.length) {
        msgEl.className = 'ch-msg ch-msg--err';
        msgEl.textContent = 'Nothing to import. Paste at least one \u201clabel, value\u201d line.';
      } else if (res.rows.length > MAX_POINTS) {
        msgEl.className = 'ch-msg ch-msg--err';
        msgEl.textContent = 'Too many rows: ' + res.rows.length + ' (maximum ' + MAX_POINTS + '). Nothing was imported.';
      } else {
        state.rows = res.rows;
        renderRows();
        render();
        msgEl.className = 'ch-msg ch-msg--ok';
        msgEl.textContent = 'Imported ' + res.rows.length + ' row' + (res.rows.length === 1 ? '' : 's') + (res.header ? ' (header row skipped).' : '.');
      }
    } else if (act === 'png') exportPng();
    else if (act === 'svg') exportSvg();
  });

  var rt = null;
  function onResize() {
    clearTimeout(rt);
    rt = setTimeout(function () { if (canvasW() !== state.lastW) render(); }, 150);
  }
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(onResize).observe(stage);
  else window.addEventListener('resize', onResize);

  renderRows();
  render();
})();
