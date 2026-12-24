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
  /* Puts the answers into a copy of a file someone already has, and checks they all arrived before handing it back. */
  async update(data, answers) {
    const out = await (isPdf(data) ? (await need('js/pdf-lib.min.js'), fillPdf(data, answers)) : (await need('js/fflate.min.js'), fillXlsx(data, answers)));
    if (this.same(await this.read(new Blob([out])), answers)) return out;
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
