/* Puts the answers from the Teacher review page into the PDF and Excel sheets, and reads them back out of a filled-in file.
   Answers look like { rows: { E1: { v: 'correct' | 'change' | 'unsure' | '', n: 'comment' } }, who: { name, from, date } }.
   PDF fields are named <ref>_correct, _change, _unsure and _note, and reviewer_name, _from and _date. */
(function (AL) {
'use strict';
const VERDICTS = { correct: 'Correct', change: 'Needs a change', unsure: 'Not sure' };
const WHO = { name: 'Reviewer', from: 'Where your Arabic is from', date: 'Date' };
const clean = s => String(s || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/\r\n?/g, '\n').trim();
const problem = msg => Object.assign(new Error(msg), { forUser: true });

const loading = {};
const need = src => loading[src] = loading[src] || new Promise((done, fail) => {
  const s = document.createElement('script'); s.src = src; s.onload = done;
  s.onerror = () => { delete loading[src]; s.remove(); fail(problem('Part of the app didn’t load. Try again.')); };
  document.head.appendChild(s);
});
const headOf = data => String.fromCharCode(...data.subarray(0, 1024)), isPdf = data => headOf(data).includes('%PDF-');
const bytes = base64 => Uint8Array.from(atob(base64), c => c.charCodeAt(0));

/* ---------- PDF ---------- */
/* Calls fn(name, widget, field) for each form field. A viewer may split a field from its box, so the name can sit on the parent. */
const eachField = (doc, fn) => {
  const { PDFName, PDFDict, PDFArray, PDFString, PDFHexString } = PDFLib;
  for (const page of doc.getPages()) {
    const annots = page.node.Annots(); if (!annots) continue;
    for (let i = 0; i < annots.size(); i++) {
      const w = annots.lookup(i); if (!(w instanceof PDFDict)) continue;
      const parent = w.lookup(PDFName.of('Parent'));
      const f = w.has(PDFName.of('T')) || !(parent instanceof PDFDict) ? w : parent;
      const t = f.lookup(PDFName.of('T'));
      if (t instanceof PDFString || t instanceof PDFHexString) fn(t.decodeText(), w, f);
    }
  }
};
/* The PDF's own typeface has no Arabic, so typed text is drawn by the browser and placed in the box as a picture.
   The text itself is still the field's value, and stays editable. */
const drawText = (text, w, h, one) => {
  const K = 3, c = document.createElement('canvas'); c.width = Math.round(w * K); c.height = Math.round(h * K);
  const g = c.getContext('2d'); g.scale(K, K); g.fillStyle = '#24332f'; g.textBaseline = 'middle';
  let size = 10, lines;
  for (; ; size -= 0.5) {
    g.font = `${size}px "Noto Sans", "Helvetica Neue", Arial, "Noto Naskh Arabic", "Geeza Pro", sans-serif`; lines = [];
    for (const para of text.split('\n')) {
      let line = '';
      for (const word of para.split(' ')) {
        const next = line ? line + ' ' + word : word;
        if (line && g.measureText(next).width > w - 6) { lines.push(line); line = word; } else line = next;
      }
      lines.push(line);
    }
    if (size <= 4 || (lines.length * size * 1.45 <= h - 4 && lines.every(l => g.measureText(l).width <= w - 6))) break;
  }
  const lh = size * 1.45;
  lines.forEach((l, i) => {
    const first = l.match(/[A-Za-z\u00c0-\u02af\u1e00-\u1eff\u0590-\u08ff\ufb1d-\ufefc]/), rtl = !!first && /[\u0590-\u08ff\ufb1d-\ufefc]/.test(first[0]);
    g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = rtl ? 'right' : 'left';
    g.fillText(l, rtl ? w - 3 : 3, one ? h / 2 : 2 + lh * (i + 0.5));
  });
  return bytes(c.toDataURL('image/png').split(',')[1]);
};
/* A field's value as text. Some viewers save a tick as a name, others as text. */
const valueOf = f => { const v = f.lookup(PDFLib.PDFName.of('V')); return v && v.decodeText ? v.decodeText() : ''; };
/* Makes every field match the answers, and leaves the rest of the file, and fields that already match, as they are. */
const fillPdf = async (file, a) => {
  const { PDFDocument, PDFName, PDFDict, PDFHexString } = PDFLib, N = PDFName.of;
  const doc = await PDFDocument.load(file, { updateMetadata: false }), texts = [];
  const form = (code, w, h, more = {}) => doc.context.register(doc.context.stream(code, Object.assign({ Type: 'XObject', Subtype: 'Form', BBox: [0, 0, w, h], Resources: {} }, more)));
  let looks = null;
  const tickLooks = () => {
    const box = '1 1 1 rg 0.36 0.42 0.4 RG 0.9 w 0.5 0.5 11.47 11.47 re B ';
    return looks = looks || { Off: form(box, 12.47, 12.47), Yes: form(box + '0.71 0.27 0.12 RG 1.9 w 1 J 1 j 2.8 6.4 m 5.3 3.4 l 9.8 9.4 l S', 12.47, 12.47) };
  };
  eachField(doc, (name, w, f) => {
    const [ref, k] = name.split('_'), r = a.rows[ref] || {}, was = valueOf(f);
    if (VERDICTS[k]) {
      const want = r.v === k ? 'Yes' : 'Off'; f.set(N('V'), N(want)); w.set(N('AS'), N(want));
      /* Preview replaces the two looks of a box it has changed with a single one. */
      const ap = w.lookup(N('AP')), n = ap instanceof PDFDict && ap.lookup(N('N'));
      if (!(n instanceof PDFDict && n.has(N('Yes')))) w.set(N('AP'), doc.context.obj({ N: tickLooks() }));
      return;
    }
    if (k !== 'note' && ref !== 'reviewer') return;
    const text = clean(ref === 'reviewer' ? a.who[k] : r.n);
    if (text !== clean(was)) texts.push([w, f, text, ref === 'reviewer']);
  });
  for (const [w, f, text, one] of texts) {
    const r = w.lookup(N('Rect')).asRectangle(), W = r.width, H = r.height;
    const box = `.985 .98 .965 rg .72 .75 .72 RG .7 w .35 .35 ${(W - 0.7).toFixed(2)} ${(H - 0.7).toFixed(2)} re B `;
    f.set(N('V'), PDFHexString.fromText(text));
    const img = text && await doc.embedPng(drawText(text, W, H, one));
    const look = img ? form(box + `/Tx BMC q ${W.toFixed(2)} 0 0 ${H.toFixed(2)} 0 0 cm /Im Do Q EMC`, W, H, { Resources: { XObject: { Im: img.ref } } }) : form(box + '/Tx BMC EMC', W, H);
    w.set(N('AP'), doc.context.obj({ N: look }));
  }
  return doc.save({ updateFieldAppearances: false });
};
const readPdf = async file => {
  const { PDFDocument, PDFName, PDFString, PDFHexString } = PDFLib;
  let doc; try { doc = await PDFDocument.load(file, { updateMetadata: false }); } catch (e) { throw problem('That PDF can’t be read. If it has a password, save a copy without one.'); }
  const out = { rows: {}, who: {}, twice: [] }; let found = 0;
  eachField(doc, (name, w, f) => {
    const [ref, k] = name.split('_'); if (!(VERDICTS[k] || k === 'note' || ref === 'reviewer')) return;
    found++;
    const v = f.lookup(PDFName.of('V'));
    if (VERDICTS[k]) {
      /* The field's value decides. Preview on the Mac saves it as text, and leaves the box's own look (AS) as it was before. */
      const on = v || w.lookup(PDFName.of('AS')); if (!on || ['', 'Off'].includes(on.decodeText())) return;
      const r = out.rows[ref] = out.rows[ref] || {}; if (r.v) out.twice.push(ref); r.v = k; return;
    }
    const text = v instanceof PDFString || v instanceof PDFHexString ? clean(v.decodeText()) : ''; if (!text) return;
    if (ref === 'reviewer') out.who[k] = text; else (out.rows[ref] = out.rows[ref] || {}).n = text;
  });
  if (!found) throw problem('That PDF has no boxes to read. Choose the review sheet itself, saved rather than printed to a new PDF.');
  /* Two boxes ticked on one row says nothing certain: leave the verdict out. */
  out.twice = [...new Set(out.twice)]; out.twice.forEach(ref => { delete out.rows[ref].v; });
  return out;
};

/* ---------- Excel ---------- */
const tags = (el, name) => [...el.getElementsByTagNameNS('*', name)];
const xml = (zip, path) => { const f = zip[path]; if (!f) return null; const d = new DOMParser().parseFromString(fflate.strFromU8(f), 'application/xml'); return tags(d, 'parsererror').length ? null : d; };
const column = ref => { const m = /^[A-Z]+/.exec(ref || ''); return m ? [...m[0]].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1 : -1; };
/* Every sheet as { path, doc, rows: [[cell, text], ...] by column }. */
const sheets = zip => {
  const book = xml(zip, 'xl/workbook.xml'), rels = xml(zip, 'xl/_rels/workbook.xml.rels');
  if (!book || !rels) throw problem('That isn’t an Excel file. In Numbers or Google Sheets, export it as Excel first.');
  const target = Object.fromEntries(tags(rels, 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
  const plain = el => tags(el, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
  const sst = xml(zip, 'xl/sharedStrings.xml'), shared = sst ? tags(sst, 'si').map(plain) : [];
  return tags(book, 'sheet').map(s => {
    const id = s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || s.getAttribute('r:id');
    const t = target[id] || '', path = t[0] === '/' ? t.slice(1) : 'xl/' + t, doc = xml(zip, path); if (!doc) return null;
    const rows = tags(doc, 'row').map(row => {
      const cells = []; let at = -1;
      for (const c of tags(row, 'c')) {
        const n = column(c.getAttribute('r')); at = n < 0 ? at + 1 : n;
        const v = tags(c, 'v')[0], type = c.getAttribute('t');
        cells[at] = [c, clean(type === 'inlineStr' ? plain(c) : !v ? '' : type === 's' ? shared[+v.textContent] : v.textContent)];
      }
      return cells;
    });
    return { path, doc, rows };
  }).filter(Boolean);
};
/* Finds the answer cells by their headings, so moved columns and extra rows on top don't matter. */
const eachAnswer = (list, fn) => {
  for (const s of list) {
    let cols = null;
    for (const cells of s.rows) {
      const texts = Array.from(cells, c => c ? c[1] : ''), v = texts.indexOf('Verdict'), n = texts.indexOf('Correction or comment'), ref = texts.indexOf('Ref');
      if (ref >= 0 && v >= 0 && n >= 0) cols = { ref, v, n };
      else if (cols && texts[cols.ref]) fn('row', texts[cols.ref], cells, cols, s);
      else if (!cols) for (const [k, label] of Object.entries(WHO)) { const i = texts.indexOf(label); if (i >= 0) fn('who', k, cells, { v: i + 1 }, s); }
    }
  }
};
const setCell = (s, cells, col, text) => {
  if ((cells[col] ? cells[col][1] : '') === text) return;
  let c = cells[col] && cells[col][0]; const ns = s.doc.documentElement.namespaceURI;
  if (!c) { const left = cells.slice(0, col).filter(Boolean).pop()[0]; c = s.doc.createElementNS(ns, 'c'); c.setAttribute('r', String.fromCharCode(65 + col) + left.getAttribute('r').replace(/\D/g, '')); left.after(c); cells[col] = [c, text]; }
  c.textContent = ''; c.removeAttribute('t'); if (!text) return;
  c.setAttribute('t', 'inlineStr');
  const is = s.doc.createElementNS(ns, 'is'), t = s.doc.createElementNS(ns, 't');
  t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); t.textContent = text; is.appendChild(t); c.appendChild(is);
};
const fillXlsx = (file, a) => {
  const zip = fflate.unzipSync(file), list = sheets(zip);
  const write = (path, doc) => { zip[path] = fflate.strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + new XMLSerializer().serializeToString(doc.documentElement)); };
  eachAnswer(list, (kind, key, cells, cols, s) => {
    if (kind === 'who') return setCell(s, cells, cols.v, clean(a.who[key]));
    const r = a.rows[key] || {};
    setCell(s, cells, cols.v, VERDICTS[r.v] || ''); setCell(s, cells, cols.n, clean(r.n));
  });
  list.forEach(s => write(s.path, s.doc));
  /* Have the totals on the first sheet worked out again when the file is opened. */
  const book = xml(zip, 'xl/workbook.xml'), calc = tags(book, 'calcPr')[0];
  if (calc) { calc.setAttribute('fullCalcOnLoad', '1'); write('xl/workbook.xml', book); }
  return fflate.zipSync(zip);
};
const readXlsx = file => {
  let zip; try { zip = fflate.unzipSync(file); } catch (e) { throw problem('That file can’t be opened. Try saving it again.'); }
  const out = { rows: {}, who: {}, twice: [] }; let found = 0;
  eachAnswer(sheets(zip), (kind, key, cells, cols) => {
    const text = i => cells[i] ? cells[i][1] : '';
    if (kind === 'who') { if (text(cols.v)) out.who[key] = text(cols.v); return; }
    found++;
    const said = text(cols.v).toLowerCase(), v = Object.keys(VERDICTS).find(k => VERDICTS[k].toLowerCase() === said), n = text(cols.n);
    if (v || n) out.rows[key] = Object.assign({}, v && { v }, n && { n });
  });
  if (!found) throw problem('No review rows were found in that file. Choose the Excel sheet you downloaded here.');
  return out;
};

/* ---------- One part of the sheet, made here ----------
   rows are the sheet's own rows and keep their refs, so an answer in a part file loads back just like one in the whole sheet. */
const PAGE = [595, 842], EDGE = 40, INK = '#24332f', SOFT = '#5b6964';
const wrap = (g, text, w) => {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) { const next = line ? line + ' ' + word : word; if (line && g.measureText(next).width > w) { out.push(line); line = word; } else line = next; }
    out.push(line);
  }
  return out;
};
/* kind 'check': each row with boxes to tick and room for a comment. kind 'translate': Arabic with a box for the English, and the answers at the end.
   items: rows of the sheet, or questions from AL.teacher.task. The words are drawn by the browser, because the PDF library can't shape Arabic. */
const partPdf = async (kind, title, about, items) => {
  const { PDFDocument, StandardFonts, rgb } = PDFLib, doc = await PDFDocument.create(), font = await doc.embedFont(StandardFonts.Helvetica), form = doc.getForm();
  const probe = document.body.appendChild(Object.assign(document.createElement('span'), { className: 'ar', textContent: 'ب' })), face = getComputedStyle(probe).fontFamily; probe.remove();
  await Promise.all([400, 700].map(w => document.fonts.load(`${w} 18px ${face}`, 'بِسْم'))).catch(() => { });
  const K = 2.2, W = PAGE[0] - 2 * EDGE, sans = '"Noto Sans","Helvetica Neue",Arial,"Noto Naskh Arabic","Geeza Pro",sans-serif';
  let c, g, y, page, n = 0;
  const flush = async () => { if (!c) return; const img = await doc.embedJpg(bytes(c.toDataURL('image/jpeg', .86).split(',')[1])); page.drawImage(img, { x: 0, y: 0, width: PAGE[0], height: PAGE[1] }); };
  const text = (lines, x, size, lh, colour, weight = 400, arabic = false) => {
    g.font = `${weight} ${size}px ${arabic ? face : sans}`; g.fillStyle = colour; g.textBaseline = 'middle';
    lines.forEach((l, i) => { g.direction = arabic ? 'rtl' : 'ltr'; g.textAlign = arabic ? 'right' : 'left'; g.fillText(l, x, y + lh * (i + .5)); });
  };
  const fresh = async () => {
    await flush(); page = doc.addPage(PAGE); n++;
    c = document.createElement('canvas'); c.width = Math.round(PAGE[0] * K); c.height = Math.round(PAGE[1] * K); g = c.getContext('2d'); g.scale(K, K); g.fillStyle = '#fff'; g.fillRect(0, 0, ...PAGE);
    y = PAGE[1] - 34; text([`Arabic Lab · ${title}`], EDGE, 8.5, 12, SOFT); text([String(n)], PAGE[0] - EDGE - 14, 8.5, 12, SOFT); y = EDGE;
  };
  const measure = (str, w, size, weight = 400, arabic = false) => { g.font = `${weight} ${size}px ${arabic ? face : sans}`; return wrap(g, str, w); };
  const box = (name, x, top, w, h, multi) => { const f = form.createTextField(name); if (multi) f.enableMultiline(); f.addToPage(page, { x, y: PAGE[1] - top - h, width: w, height: h, borderWidth: .7, borderColor: rgb(.72, .75, .72), backgroundColor: rgb(.985, .98, .965), font }); f.setFontSize(10); };
  const heading = (t, sub) => { text([t], EDGE, 19, 28, INK, 700); y += 30; const l = measure(sub, W, 10); text(l, EDGE, 10, 15, SOFT); y += l.length * 15 + 12; };
  await fresh(); heading(title, about);
  if (kind === 'check') { Object.entries(WHO).forEach(([k, label], i) => { const w = (W - 24) / 3, x = EDGE + i * (w + 12); text([label], x, 9, 14, SOFT); box('reviewer_' + k, x, y + 15, w, 20); }); y += 52; }
  const L = W * .52, R = W * .45;
  for (const it of items) {
    const check = kind === 'check', [ref, ar, tr, en, q, , only] = check ? it : [it.ref, it.ar, '', it.line ? 'What does this word mean in the sentence below?' : ''];
    const word = check ? (only && only !== ar ? only : '') : '', long = ar.length > 60;
    const enL = en ? measure(en, L - 34, 10.5) : [], qL = q ? measure('Please check: ' + q, L - 34, 9.5) : [], arS = long ? 14 : 18, arL = ar ? measure(ar, check ? R : W - 40, arS, 400, true) : [], wordL = word ? measure(word, R, 18, 700, true) : [], trL = tr ? measure(tr, R, 9) : [], lineL = !check && it.line ? measure(it.line, W - 40, 13, 400, true) : [];
    const left = enL.length * 15 + (qL.length ? qL.length * 14 + 4 : 0), right = (arL.length * arS + wordL.length * 18) * 1.8 + trL.length * 13;
    const beside = !check && !it.line && arL.length === 1 && ar.length < 40;   /* a short line has its box next to it */
    const top = check ? Math.max(left, right) : enL.length * 15 + arL.length * arS * 1.8 + lineL.length * 24, h = beside ? 46 : top + (check ? 38 : 40) + 14;
    if (y + h > PAGE[1] - 44) await fresh();
    const y0 = y; g.strokeStyle = '#d9ddd6'; g.lineWidth = .7; g.beginPath(); g.moveTo(EDGE, y0 - 5); g.lineTo(EDGE + W, y0 - 5); g.stroke();
    text([ref], EDGE, 8.5, 15, SOFT);
    text(enL, EDGE + 34, 10.5, 15, check ? INK : SOFT); y += enL.length * 15;
    if (qL.length) { y += 4; text(qL, EDGE + 34, 9.5, 14, '#8a3d12'); }
    if (check) y = y0;
    if (wordL.length) { text(wordL, EDGE + W, 18, 32, INK, 700, true); y += wordL.length * 32.4; }
    text(arL, EDGE + W, arS, arS * 1.8, INK, 400, true); y += arL.length * arS * 1.8;
    if (lineL.length) text(lineL, EDGE + W, 13, 24, SOFT, 400, true);
    if (trL.length) { g.font = `400 9px ${sans}`; trL.forEach((l, i) => { g.fillStyle = SOFT; g.direction = 'ltr'; g.textAlign = 'right'; g.fillText(l, EDGE + W, y + 13 * (i + .5)); }); }
    y = y0 + top + 6;
    if (check) {
      let x = EDGE + 34;
      for (const [k, label] of Object.entries(VERDICTS)) { form.createCheckBox(`${ref}_${k}`).addToPage(page, { x, y: PAGE[1] - y - 21, width: 12.5, height: 12.5, borderWidth: .9, borderColor: rgb(.36, .42, .4) }); y += 7; text([label], x + 17, 9, 14, INK); y -= 7; x += 24 + g.measureText(label).width + 8; }
      box(`${ref}_note`, EDGE + 34 + 222, y, W - 256, 30, true);
    } else if (beside) box(`${ref}_english`, EDGE + 34, y0 + 2, W * .56, 30, true);
    else box(`${ref}_english`, EDGE + 34, y, W - 34, 32, true);
    y = y0 + h;
  }
  if (kind === 'translate') {
    await fresh(); heading('Answers', 'Other translations can be right too: check that yours means the same.');
    for (const it of items) { const l = measure(it.en, W - 40, 10); if (y + l.length * 15 > PAGE[1] - 44) await fresh(); text([it.ref], EDGE, 8.5, 15, SOFT); text(l, EDGE + 40, 10, 15, INK); y += l.length * 15 + 3; }
  }
  await flush();
  return doc.save({ updateFieldAppearances: false });
};
/* sheets: [{ name, rows }], one worksheet each. */
const partXlsx = (title, sheets, a) => {
  const x = s => clean(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const cell = (col, n, text, style) => `<c r="${'ABCDEFGH'[col]}${n}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${x(text)}</t></is></c>`;
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PK = 'http://schemas.openxmlformats.org/package/2006', head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const heads = ['Ref', 'Arabic', 'Said as', 'Meaning', 'Please check', 'Where in the app', 'Verdict', 'Correction or comment'], widths = [8, 38, 28, 44, 36, 30, 16, 40];
  const cols = w => `<cols>${w.map((n, i) => `<col min="${i + 1}" max="${i + 1}" width="${n}" customWidth="1"/>`).join('')}</cols>`;
  const start = `<worksheet xmlns="${NS}">${cols([26, 60])}<sheetData>${[[title, ''], ['Choose a verdict for each row, and write a better version if it needs a change.', ''], ...Object.entries(WHO).map(([k, l]) => [l, a.who[k] || ''])].map(([l, v], i) => `<row r="${i + 1}">${cell(0, i + 1, l, i ? 0 : 1)}${i > 1 ? cell(1, i + 1, v, 2) : ''}</row>`).join('')}</sheetData></worksheet>`;
  const sheet = rows => `<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols(widths)}<sheetData><row r="1">${heads.map((h, i) => cell(i, 1, h, 1)).join('')}</row>${rows.map(([ref, ar, tr, en, q, where, form], i) => { const n = i + 2, r = a.rows[ref] || {}; return `<row r="${n}">${[ref, form && form !== ar ? form + '\n' + ar : ar, tr, en, q, where, VERDICTS[r.v] || '', r.n || ''].map((t, j) => cell(j, n, t, j === 1 ? 3 : 2)).join('')}</row>`; }).join('')}</sheetData><autoFilter ref="A1:H${rows.length + 1}"/><dataValidations count="1"><dataValidation type="list" allowBlank="1" sqref="G2:G${rows.length + 1}"><formula1>"${Object.values(VERDICTS).join(',')}"</formula1></dataValidation></dataValidations></worksheet>`;
  const pages = [['Start here', start], ...sheets.filter(s => s.rows.length).map(s => [s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31), sheet(s.rows)])], zip = {}, put = (path, s) => { zip[path] = fflate.strToU8(head + s); };
  put('[Content_Types].xml', `<Types xmlns="${PK}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${pages.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`);
  put('_rels/.rels', `<Relationships xmlns="${PK}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  put('xl/workbook.xml', `<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${pages.map(([n], i) => `<sheet name="${x(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
  put('xl/_rels/workbook.xml.rels', `<Relationships xmlns="${PK}/relationships">${pages.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${pages.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`);
  put('xl/styles.xml', `<styleSheet xmlns="${NS}"><fonts count="3"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="12"/><name val="Arial"/></font><font><sz val="15"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right" vertical="top" wrapText="1" readingOrder="2"/></xf></cellXfs></styleSheet>`);
  pages.forEach(([, s], i) => put(`xl/worksheets/sheet${i + 1}.xml`, s));
  return fflate.zipSync(zip);
};
/* The refs a file has a row for: a part, or an older copy, doesn't have them all. */
const refsIn = async data => {
  const refs = new Set();
  if (isPdf(data)) eachField(await PDFLib.PDFDocument.load(data, { updateMetadata: false }), name => { const [ref, k] = name.split('_'); if (k === 'note') refs.add(ref); });
  else eachAnswer(sheets(fflate.unzipSync(data)), (kind, key) => { if (kind === 'row') refs.add(key); });
  return refs;
};

AL.reviewFiles = {
  VERDICTS, WHO,
  async pdf(answers) {
    await Promise.all([need('js/review-pdf.js'), need('js/pdf-lib.min.js')]);
    return { name: window.AL_REVIEW_PDF.file, type: 'application/pdf', data: await fillPdf(bytes(window.AL_REVIEW_PDF.pdf), answers) };
  },
  async xlsx(answers) {
    await need('js/fflate.min.js');
    return { name: window.AL_REVIEW.file, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', data: fillXlsx(bytes(window.AL_REVIEW.xlsx), answers) };
  },
  /* One stage to check, or to translate, as a PDF. */
  async partPdf(kind, title, about, items, answers) {
    await need('js/pdf-lib.min.js'); const made = await partPdf(kind, title, about, items);
    return { name: `Arabic Lab, ${title}.pdf`, type: 'application/pdf', data: kind === 'check' ? await fillPdf(made, answers) : made };
  },
  async partXlsx(title, list, answers) {
    await need('js/fflate.min.js');
    return { name: `Arabic Lab, ${title}.xlsx`, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', data: partXlsx(title, list, answers) };
  },
  /* Puts the answers into a copy of a file someone already has, and checks they all arrived before handing it back.
     put is what went in. left is how many answers are to rows the file doesn't have. */
  async update(data, answers) {
    await need(isPdf(data) ? 'js/pdf-lib.min.js' : 'js/fflate.min.js');
    const refs = await refsIn(data), given = Object.entries(answers.rows).filter(([, r]) => r.v || clean(r.n)), put = { rows: Object.fromEntries(given.filter(([ref]) => refs.has(ref))), who: answers.who };
    const out = await (isPdf(data) ? fillPdf(data, put) : fillXlsx(data, put));
    if (this.same(await this.read(new Blob([out])), put)) return { out, put, left: given.filter(([ref]) => !refs.has(ref)).length };
    throw problem('The app couldn’t put every answer into that file, so it wasn’t changed. Download a new copy instead.');
  },
  /* The answers in one fixed order, without blanks, so two sets can be compared. */
  key(a) {
    const rows = Object.entries(a.rows).map(([ref, r]) => [ref, r.v || '', clean(r.n)]).filter(r => r[1] || r[2]).sort((x, y) => x[0] < y[0] ? -1 : 1);
    return JSON.stringify([rows, Object.keys(WHO).map(k => clean(a.who[k])), a.twice || []]);
  },
  same(a, b) { return this.key(a) === this.key(b); },
  async read(file) {
    const data = new Uint8Array(await file.arrayBuffer()), head = headOf(data);
    if (isPdf(data)) { await need('js/pdf-lib.min.js'); return readPdf(data); }
    if (head.startsWith('PK')) { await need('js/fflate.min.js'); return readXlsx(data); }
    throw problem('Choose the review sheet as a PDF or an Excel (.xlsx) file.');
  },
};
})(window.AL = window.AL || {});
