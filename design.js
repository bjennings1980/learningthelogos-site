// Learning λόγος "Design your own" merchandise page.
// The layout rules here are mirrored in tool/merch_from_code.py, which turns a
// design code into the print file. Change both together.
(function () {
  'use strict';
  var root = document.getElementById('designer');
  if (!root) return;

  // ------------------------------------------------------------ settings
  var LISTINGS = JSON.parse(root.dataset.listings || '{}');
  var SHOP = root.dataset.shop || '';
  var PRODUCTS = {
    tee:    { name: 'T-shirt', colours: ['navy', 'black', 'white', 'heather'] },
    hoodie: { name: 'Hoodie',  colours: ['navy', 'black', 'white', 'heather'] },
    mug:    { name: 'Mug',     colours: ['white'] },
    cap:    { name: 'Cap',     colours: ['navy', 'black', 'white'] }
  };
  var COLOUR = { navy: '#1F2A44', black: '#1C1C1E', white: '#F7F7F5', heather: '#C9CACC' };
  var COLOUR_NAME = { navy: 'Navy', black: 'Black', white: 'White', heather: 'Heather grey' };
  var INK = {
    light: { main: '#F5F7FA', soft: '#BEC8DE', accent: '#F08C3C' },
    dark:  { main: '#0E1A33', soft: '#555E75', accent: '#D66214' }
  };
  var LAYOUT = {                       // start size, max lines (sizes in design-widths)
    stack: { start: 0.16, max: 3 },
    flame: { start: 0.12, max: 2 },
    word:  { start: 0.33, max: 1 },
    cap:   { start: 0.30, max: 1 }
  };
  var CAP_MAX = 14;
  var FONT = '"Gentium Plus", Georgia, serif';
  var K = 1000;                        // measuring scale

  function inkFor(colour) { return (colour === 'navy' || colour === 'black') ? 'light' : 'dark'; }

  // ------------------------------------------------------------ layout (mirror in Python)
  var mctx = document.createElement('canvas').getContext('2d');
  function fontCss(f, size) {
    var w = f === 'bold' ? '700' : '400', s = f === 'italic' ? 'italic' : 'normal';
    return s + ' ' + w + ' ' + size + 'px ' + FONT;
  }
  function measure(text, f, size) { mctx.font = fontCss(f, size * K); return mctx.measureText(text).width / K; }

  function wrap(text, f, size, width, strict) {
    var out = [];
    var paras = text.split('\n');
    for (var p = 0; p < paras.length; p++) {
      var words = paras[p].split(/\s+/).filter(Boolean), line = '';
      for (var i = 0; i < words.length; i++) {
        if (strict && measure(words[i], f, size) > width) return null;
        var test = line ? line + ' ' + words[i] : words[i];
        if (line && measure(test, f, size) > width) { out.push(line); line = words[i]; }
        else line = test;
      }
      if (line) out.push(line);
    }
    return out;
  }
  function fit(text, f, start, maxLines, width, min) {
    for (var s = start; s >= min; s *= 0.96) {
      var lines = wrap(text, f, s, width, true);
      if (lines && lines.length <= maxLines) return { size: s, lines: lines };
    }
    return { size: min, lines: wrap(text, f, min, width, false) };
  }
  function layout(spec) {
    var ops = [], cap = spec.P === 'cap';
    var L = cap ? 'cap' : spec.L, P = LAYOUT[L];
    var y = cap ? 0 : 0.06;
    if (L === 'flame') { ops.push({ t: 'img', y: y, h: 0.40 }); y += 0.45; }
    if (spec.A) {
      var a = fit(spec.A, 'bold', P.start, P.max, 0.9, 0.05);
      a.lines.forEach(function (ln) { ops.push({ t: 'text', f: 'bold', s: a.size, y: y + 0.8 * a.size, text: ln, c: 'main' }); y += 1.22 * a.size; });
    }
    if (!cap) {
      if ((spec.B || spec.R) && spec.A) {
        y += 0.03;
        if (L !== 'flame') { ops.push({ t: 'rule', y: y, w: 0.3, h: 0.006, c: 'accent' }); y += 0.06; }
      }
      if (spec.B) {
        var b = fit(spec.B, 'italic', 0.06, 2, 0.9, 0.03);
        b.lines.forEach(function (ln) { ops.push({ t: 'text', f: 'italic', s: b.size, y: y + 0.8 * b.size, text: ln, c: 'soft' }); y += 1.3 * b.size; });
      }
      if (spec.R) {
        var r = fit(spec.R, 'regular', 0.048, 1, 0.9, 0.025);
        r.lines.forEach(function (ln) { ops.push({ t: 'text', f: 'regular', s: r.size, y: y + 0.8 * r.size, text: ln, c: 'soft' }); y += 1.3 * r.size; });
      }
      y += 0.04;
    }
    return { ops: ops, h: y };
  }

  // Draw ops: cx = centre x in px, top = y of design top in px, u = px per design-width.
  var flameImg = new Image();
  flameImg.src = root.dataset.flame;
  function drawOps(ctx, lay, cx, top, u, ink) {
    var c = INK[ink];
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    lay.ops.forEach(function (o) {
      if (o.t === 'img') {
        if (!flameImg.complete || !flameImg.naturalWidth) return;
        var h = o.h * u, w = h * flameImg.naturalWidth / flameImg.naturalHeight;
        ctx.drawImage(flameImg, cx - w / 2, top + o.y * u, w, h);
      } else if (o.t === 'rule') {
        ctx.fillStyle = c[o.c];
        ctx.fillRect(cx - o.w * u / 2, top + o.y * u, o.w * u, Math.max(1, o.h * u));
      } else {
        ctx.fillStyle = c[o.c];
        ctx.font = fontCss(o.f, o.s * u);
        ctx.fillText(o.text, cx, top + o.y * u);
      }
    });
  }

  // ------------------------------------------------------------ product drawings
  var canvas = document.getElementById('preview');
  var ctx = canvas.getContext('2d');
  var CW = canvas.width, CH = canvas.height;

  function shirtPath(x, y, w, h, back) {
    // simple T-shirt outline, (x, y) = top-left of bounding box
    var p = new Path2D();
    p.moveTo(x + w * 0.36, y);
    p.quadraticCurveTo(x + w * 0.5, y + h * (back ? 0.025 : 0.08), x + w * 0.64, y);
    p.lineTo(x + w * 0.86, y + h * 0.05);
    p.lineTo(x + w, y + h * 0.25);
    p.lineTo(x + w * 0.86, y + h * 0.33);
    p.lineTo(x + w * 0.8, y + h * 0.27);
    p.lineTo(x + w * 0.8, y + h);
    p.lineTo(x + w * 0.2, y + h);
    p.lineTo(x + w * 0.2, y + h * 0.27);
    p.lineTo(x + w * 0.14, y + h * 0.33);
    p.lineTo(x, y + h * 0.25);
    p.lineTo(x + w * 0.14, y + h * 0.05);
    p.closePath();
    return p;
  }
  function outline(colour) { return colour === 'white' ? '#CFD3DA' : 'rgba(0,0,0,0.25)'; }

  function garmentShape(spec, hoodie, x, y, w, h, back) {
    var col = COLOUR[spec.C];
    ctx.fillStyle = col; ctx.strokeStyle = outline(spec.C); ctx.lineWidth = 3;
    if (hoodie) {   // hood behind the neck
      ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * (back ? 0.06 : 0.03), w * 0.17, h * (back ? 0.13 : 0.08), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    var p = shirtPath(x, y, w, h, back);
    ctx.fill(p); ctx.stroke(p);
    if (hoodie && back) {   // hood lying on the back
      ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.07, w * 0.16, h * 0.12, 0, 0, Math.PI); ctx.stroke();
    }
    if (hoodie && !back) {  // pocket
      ctx.beginPath(); ctx.moveTo(x + w * 0.32, y + h * 0.7); ctx.lineTo(x + w * 0.68, y + h * 0.7);
      ctx.lineTo(x + w * 0.73, y + h * 0.9); ctx.lineTo(x + w * 0.27, y + h * 0.9); ctx.closePath(); ctx.stroke();
    }
  }

  function drawGarment(spec, hoodie) {
    var w = CW * 0.44, h = w * 1.1, y = (CH - h) / 2 + CH * 0.03;
    var fx = CW * 0.03, bx = CW * 0.53;
    ctx.fillStyle = '#555E75'; ctx.font = fontCss('regular', CH * 0.04); ctx.textAlign = 'center';
    ctx.fillText('Front', fx + w / 2, y - CH * 0.03);
    ctx.fillText('Back', bx + w / 2, y - CH * 0.03);
    garmentShape(spec, hoodie, fx, y, w, h, false);
    garmentShape(spec, hoodie, bx, y, w, h, true);
    // front: small flame on the wearer's left chest (viewer's right)
    if (flameImg.complete && flameImg.naturalWidth) {
      var fh = h * 0.1, fw = fh * flameImg.naturalWidth / flameImg.naturalHeight;
      ctx.drawImage(flameImg, fx + w * 0.64 - fw / 2, y + h * (hoodie ? 0.2 : 0.17), fw, fh);
    }
    // back: the design (12 inches wide on a real shirt, about 0.4 of the drawn width)
    var pw = w * 0.4, top = y + h * (hoodie ? 0.22 : 0.13);
    var lay = layout(spec), u = pw;
    if (lay.h > 1.2) u = pw * 1.2 / lay.h;
    var maxH = h * (hoodie ? 0.62 : 0.7); if (lay.h * u > maxH) u = maxH / lay.h;
    drawOps(ctx, lay, bx + w / 2, top, u, inkFor(spec.C));
  }

  function drawMug(spec) {
    var bw = CH * 0.62, bh = CH * 0.66, bx = CW / 2 - bw / 2 - CW * 0.05, by = CH * 0.17;
    ctx.lineWidth = 34; ctx.strokeStyle = '#E6E8EC';
    ctx.beginPath(); ctx.ellipse(bx + bw + CW * 0.015, by + bh * 0.48, CW * 0.08, bh * 0.25, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.fillStyle = '#FAFAFA'; ctx.strokeStyle = '#CFD3DA'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 18) : ctx.rect(bx, by, bw, bh); ctx.fill(); ctx.stroke();
    var lay = layout(spec), panelW = bw * 0.8, panelH = bh * 0.84;
    var u = Math.min(panelW, panelH / lay.h);
    drawOps(ctx, lay, bx + bw / 2, by + (bh - lay.h * u) / 2, u, 'dark');
  }

  function drawCap(spec) {
    var col = COLOUR[spec.C];
    var cx = CW / 2, base = CH * 0.68, rw = CW * 0.28, rh = CH * 0.38;
    ctx.fillStyle = col; ctx.strokeStyle = outline(spec.C); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, base, CW * 0.36, CH * 0.11, 0, 0, Math.PI); ctx.fill(); ctx.stroke();  // brim
    ctx.beginPath(); ctx.ellipse(cx, base, rw, rh, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();            // crown
    ctx.beginPath(); ctx.arc(cx, base - rh, CW * 0.018, 0, Math.PI * 2); ctx.fill(); ctx.stroke();                       // button
    var lay = layout(spec), areaW = rw * 1.2, areaH = rh * 0.42;
    var u = Math.min(areaW, areaH / Math.max(lay.h, 0.01));
    drawOps(ctx, lay, cx, base - rh * 0.55 - (lay.h * u) / 2 + rh * 0.08, u, inkFor(spec.C));
  }

  // ------------------------------------------------------------ form state
  var form = document.getElementById('design-form');
  var fields = { A: form.elements.main, B: form.elements.second, R: form.elements.ref };
  var codeBox = document.getElementById('design-code');
  var orderBtn = document.getElementById('order-btn');
  var warn = document.getElementById('design-warn');

  function clean(s) { return s.replace(/[;|]/g, ',').replace(/\r/g, '').trim(); }
  function spec() {
    var P = form.elements.product.value, C = form.elements.colour ? form.elements.colour.value : '';
    if (PRODUCTS[P].colours.indexOf(C) < 0) C = PRODUCTS[P].colours[0];
    return { P: P, C: C, L: form.elements.layout.value,
             A: clean(fields.A.value), B: clean(fields.B.value), R: clean(fields.R.value) };
  }
  function code(s) {
    var parts = ['LL1', 'P=' + s.P, 'C=' + s.C, 'L=' + s.L, 'A=' + s.A.replace(/\n/g, '|')];
    if (s.P !== 'cap') {
      if (s.B) parts.push('B=' + s.B.replace(/\n/g, '|'));
      if (s.R) parts.push('R=' + s.R);
    }
    return parts.join(';');
  }

  function refreshColours() {
    var P = form.elements.product.value, list = PRODUCTS[P].colours;
    var box = document.getElementById('colour-options'), current = form.elements.colour ? form.elements.colour.value : '';
    box.innerHTML = '';
    list.forEach(function (c, i) {
      var id = 'col-' + c;
      var lab = document.createElement('label'); lab.className = 'swatch'; lab.htmlFor = id;
      var inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'colour'; inp.value = c; inp.id = id;
      inp.checked = (c === current) || (list.indexOf(current) < 0 && i === 0);
      var dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = COLOUR[c];
      lab.appendChild(inp); lab.appendChild(dot); lab.appendChild(document.createTextNode(COLOUR_NAME[c]));
      box.appendChild(lab);
    });
    var cap = P === 'cap';
    document.getElementById('extra-lines').hidden = cap;
    document.getElementById('layout-group').hidden = cap;
    document.getElementById('cap-note').hidden = !cap;
  }

  function render() {
    var s = spec();
    ctx.clearRect(0, 0, CW, CH);
    if (s.P === 'mug') drawMug(s); else if (s.P === 'cap') drawCap(s); else drawGarment(s, s.P === 'hoodie');
    var problems = [];
    if (!s.A) problems.push('Type your main text to make a design.');
    if (s.P === 'cap' && s.A.length > CAP_MAX) problems.push('Caps are embroidered: keep it to ' + CAP_MAX + ' letters or fewer.');
    if (s.P === 'cap' && /\n/.test(s.A)) problems.push('Caps have room for one line.');
    warn.textContent = problems.join(' ');
    var ok = problems.length === 0;
    codeBox.value = ok ? code(s) : '';
    orderBtn.href = LISTINGS[s.P] || SHOP;
    orderBtn.setAttribute('aria-disabled', ok ? 'false' : 'true');
    document.getElementById('copy-btn').disabled = !ok;
    canvas.setAttribute('aria-label', PRODUCTS[s.P].name + ' preview, ' + COLOUR_NAME[s.C] + ': ' + (s.A || 'no text yet'));
  }

  form.addEventListener('input', render);
  form.addEventListener('change', function (e) { if (e.target.name === 'product') refreshColours(); render(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  orderBtn.addEventListener('click', function (e) {
    if (orderBtn.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    // copy the code on the way to Etsy so it is ready to paste
    if (navigator.clipboard && codeBox.value) navigator.clipboard.writeText(codeBox.value).catch(function () {});
    warn.textContent = 'Your design code is copied. On Etsy, paste it into the personalization box.';
  });

  document.getElementById('copy-btn').addEventListener('click', function () {
    var btn = this;
    function done() { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy design code'; }, 2000); }
    if (navigator.clipboard) navigator.clipboard.writeText(codeBox.value).then(done, function () { codeBox.select(); document.execCommand('copy'); done(); });
    else { codeBox.select(); document.execCommand('copy'); done(); }
  });
  document.getElementById('save-btn').addEventListener('click', function () {
    var a = document.createElement('a');
    a.download = 'learning-logos-design.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  });

  // ------------------------------------------------------------ Greek keyboard
  var lastField = fields.A;
  [fields.A, fields.B].forEach(function (f) { f.addEventListener('focus', function () { lastField = f; }); });
  var shift = false;
  var MARK_ORDER = '\u0308\u0313\u0314\u0301\u0300\u0342\u0345';
  var BREATHING = '\u0313\u0314', ACCENT = '\u0301\u0300\u0342';

  function insert(text) {
    var f = lastField, s = f.selectionStart, e = f.selectionEnd;
    f.value = f.value.slice(0, s) + text + f.value.slice(e);
    f.selectionStart = f.selectionEnd = s + text.length;
    f.focus(); render();
  }
  function mark(m) {
    var f = lastField, pos = f.selectionStart;
    if (pos === 0) return;
    var before = f.value.slice(0, pos), after = f.value.slice(pos);
    var chars = Array.from(before), last = chars.pop().normalize('NFD');
    var base = last[0], marks = last.slice(1);
    if (!/[α-ωΑ-Ωϲ]/.test(base)) { f.focus(); return; }
    if (marks.indexOf(m) >= 0) marks = marks.replace(m, '');
    else {
      if (BREATHING.indexOf(m) >= 0) marks = marks.replace(/[\u0313\u0314]/g, '');
      if (ACCENT.indexOf(m) >= 0) marks = marks.replace(/[\u0301\u0300\u0342]/g, '');
      marks += m;
    }
    marks = marks.split('').sort(function (x, y) { return MARK_ORDER.indexOf(x) - MARK_ORDER.indexOf(y); }).join('');
    var ch = (base + marks).normalize('NFC');
    f.value = chars.join('') + ch + after;
    f.selectionStart = f.selectionEnd = chars.join('').length + ch.length;
    f.focus(); render();
  }
  function relabel() {
    document.querySelectorAll('.gk-letter').forEach(function (b) {
      var l = b.dataset.l;
      b.textContent = shift ? (l === 'ς' ? 'Σ' : l.toUpperCase()) : l;
    });
    document.getElementById('gk-shift').setAttribute('aria-pressed', shift ? 'true' : 'false');
  }
  document.getElementById('greek-keys').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.l) { insert(b.textContent); if (shift) { shift = false; relabel(); } }
    else if (b.dataset.m) mark(b.dataset.m);
    else if (b.id === 'gk-shift') { shift = !shift; relabel(); lastField.focus(); }
    else if (b.id === 'gk-space') insert(' ');
    else if (b.id === 'gk-back') {
      var f = lastField, s = f.selectionStart, en = f.selectionEnd;
      if (s !== en) { f.value = f.value.slice(0, s) + f.value.slice(en); f.selectionStart = f.selectionEnd = s; }
      else if (s > 0) { var c = Array.from(f.value.slice(0, s)); c.pop(); var keep = c.join(''); f.value = keep + f.value.slice(s); f.selectionStart = f.selectionEnd = keep.length; }
      f.focus(); render();
    }
  });

  // ------------------------------------------------------------ start
  refreshColours();
  Promise.all([document.fonts.load('700 40px "Gentium Plus"'), document.fonts.load('italic 400 40px "Gentium Plus"'),
               document.fonts.load('400 40px "Gentium Plus"')]).then(render, render);
  flameImg.onload = render;
  render();
})();
