'use strict';
const PDFDocument = require('pdfkit');

// ── Color palette ─────────────────────────────────────────────────────────────
const C = {
  primary : '#6c63ff',
  dark    : '#1a1e28',
  mid     : '#2a3040',
  light   : '#f0f2f8',
  text    : '#1e293b',
  text2   : '#475569',
  green   : '#10b981',
  amber   : '#f59e0b',
  red     : '#ef4444',
  white   : '#ffffff',
};

// ── Helper ────────────────────────────────────────────────────────────────────

function addPageHeader(doc, title) {
  doc.rect(0, 0, doc.page.width, 56).fill(C.dark);
  doc.fillColor(C.white).fontSize(18).font('Helvetica-Bold')
     .text('⚡ FlowMind AI — Estimation Report', 30, 18);
  doc.fillColor(C.primary).fontSize(10).font('Helvetica')
     .text(title, 30, 40);
  doc.fillColor(C.text);
}

function sectionTitle(doc, text, y) {
  doc.rect(30, y, doc.page.width - 60, 24).fill(C.primary);
  doc.fillColor(C.white).fontSize(11).font('Helvetica-Bold')
     .text(text, 38, y + 6);
  doc.fillColor(C.text);
  return y + 32;
}

function kv(doc, key, value, x, y, highlight = false) {
  doc.fontSize(9).font('Helvetica-Bold').fillColor(C.text2).text(key + ':', x, y, { continued: false });
  doc.fontSize(9).font('Helvetica').fillColor(highlight ? C.primary : C.text)
     .text(String(value), x + 130, y);
  return y + 14;
}

function tableHeader(doc, cols, x, y, rowH = 18) {
  doc.rect(x, y, cols.reduce((s, c) => s + c.w, 0), rowH).fill(C.mid);
  let cx = x;
  cols.forEach(col => {
    doc.fillColor(C.white).fontSize(8).font('Helvetica-Bold')
       .text(col.label, cx + 4, y + 4, { width: col.w - 8 });
    cx += col.w;
  });
  return y + rowH;
}

function tableRow(doc, cols, row, x, y, rowH = 16, even = true) {
  if (even) doc.rect(x, y, cols.reduce((s, c) => s + c.w, 0), rowH).fill(C.light);
  let cx = x;
  cols.forEach(col => {
    doc.fillColor(C.text).fontSize(8).font('Helvetica')
       .text(String(row[col.key] ?? '—'), cx + 4, y + 3, { width: col.w - 8 });
    cx += col.w;
  });
  return y + rowH;
}

function summaryBox(doc, label, value, x, y, w = 110, h = 44) {
  doc.rect(x, y, w, h).fill(C.dark);
  doc.fillColor(C.primary).fontSize(18).font('Helvetica-Bold')
     .text(String(value), x + 8, y + 8, { width: w - 16, align: 'center' });
  doc.fillColor(C.white).fontSize(7).font('Helvetica')
     .text(label, x + 4, y + 30, { width: w - 8, align: 'center' });
  return x + w + 10;
}

// ── Main generate ─────────────────────────────────────────────────────────────

function generate({ projectName = 'Project', fpa, ucp, meta = {} }) {
  return new Promise((resolve, reject) => {
    const doc    = new PDFDocument({ size: 'A4', margin: 30, bufferPages: true });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end',  () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const W = doc.page.width - 60; // usable width

    // ── Cover page ────────────────────────────────────────────────────────────
    doc.rect(0, 0, doc.page.width, doc.page.height).fill(C.dark);
    doc.fillColor(C.primary).fontSize(42).font('Helvetica-Bold').text('⚡', 0, 120, { align: 'center' });
    doc.fillColor(C.white).fontSize(28).font('Helvetica-Bold')
       .text('FlowMind AI', 0, 180, { align: 'center' });
    doc.fillColor(C.primary).fontSize(14).font('Helvetica')
       .text('Software Engineering Estimation Report', 0, 215, { align: 'center' });
    doc.moveTo(100, 245).lineTo(doc.page.width - 100, 245).strokeColor(C.primary).lineWidth(1).stroke();
    doc.fillColor(C.white).fontSize(20).font('Helvetica-Bold')
       .text(projectName, 0, 260, { align: 'center' });
    doc.fillColor(C.text2).fontSize(10).font('Helvetica')
       .text(`Generated: ${new Date().toLocaleString()}`, 0, 290, { align: 'center' });
    if (meta.author) doc.text(`Prepared by: ${meta.author}`, 0, 308, { align: 'center' });

    // ── Page 2 — FPA ──────────────────────────────────────────────────────────
    if (fpa) {
      doc.addPage();
      addPageHeader(doc, 'Function Point Analysis (FPA)');
      let y = 70;

      // Summary boxes
      const { summary, breakdown } = fpa;
      summaryBox(doc, 'UFP', summary.UFP, 30, y);
      summaryBox(doc, 'TDI', summary.TDI, 150, y);
      summaryBox(doc, 'VAF', summary.VAF, 270, y);
      summaryBox(doc, 'AFP', summary.AFP, 390, y, 120);
      y += 60;
      summaryBox(doc, 'Effort (hrs)', summary.effortHours, 30, y);
      summaryBox(doc, 'Effort (months)', summary.effortMonths, 150, y, 130);
      y += 60;

      // Breakdown tables
      const types = [
        { key: 'EI',  label: 'External Inputs (EI)'  },
        { key: 'EO',  label: 'External Outputs (EO)' },
        { key: 'EQ',  label: 'External Inquiries (EQ)'},
        { key: 'ILF', label: 'Internal Logical Files (ILF)' },
        { key: 'EIF', label: 'External Interface Files (EIF)'},
      ];
      const cols = [
        { key: 'name',       label: 'Name',       w: 140 },
        { key: 'complexity', label: 'Complexity', w: 80 },
        { key: 'weight',     label: 'Weight',     w: 60 },
        { key: 'count',      label: 'Count',      w: 50 },
        { key: 'fp',         label: 'FP',         w: 60 },
      ];

      for (const { key, label } of types) {
        const grp = breakdown[key];
        if (!grp || !grp.items.length) continue;
        if (y > 700) { doc.addPage(); addPageHeader(doc, 'FPA (continued)'); y = 70; }
        y = sectionTitle(doc, `${label} — Total FP: ${grp.totalFP}`, y) + 4;
        y = tableHeader(doc, cols, 30, y);
        grp.items.forEach((item, i) => { y = tableRow(doc, cols, item, 30, y, 16, i % 2 === 0); });
        y += 8;
      }

      // GSC table
      if (y > 650) { doc.addPage(); addPageHeader(doc, 'FPA — GSC'); y = 70; }
      y = sectionTitle(doc, 'General System Characteristics (GSC)', y) + 4;
      const gscCols = [
        { key: 'name',  label: 'Factor', w: 270 },
        { key: 'value', label: 'Value (0–5)', w: 80 },
      ];
      y = tableHeader(doc, gscCols, 30, y);
      fpa.gscDetail.forEach((g, i) => { y = tableRow(doc, gscCols, g, 30, y, 15, i % 2 === 0); });
    }

    // ── Page — UCP ────────────────────────────────────────────────────────────
    if (ucp) {
      doc.addPage();
      addPageHeader(doc, 'Use Case Points (UCP)');
      let y = 70;
      const { summary } = ucp;

      summaryBox(doc, 'UAW',  summary.UAW,   30, y);
      summaryBox(doc, 'UUCW', summary.UUCW, 150, y);
      summaryBox(doc, 'UUCP', summary.UUCP, 270, y);
      summaryBox(doc, 'TCF',  summary.TCF,  390, y);
      y += 60;
      summaryBox(doc, 'ECF',  summary.ECF,   30, y);
      summaryBox(doc, 'UCP',  summary.UCP,  150, y, 120);
      summaryBox(doc, 'Effort (hrs)', summary.effortHours, 290, y);
      summaryBox(doc, 'Effort (mo)', summary.effortMonths, 410, y);
      y += 60;

      doc.fillColor(C.text2).fontSize(9).font('Helvetica')
         .text(`Productivity rate: ${summary.rateHrsPerUCP} hrs/UCP (${summary.productivity})`, 30, y);
      y += 20;

      // Actors
      if (ucp.actors.length) {
        y = sectionTitle(doc, 'Actors', y) + 4;
        const aCols = [{ key:'name', label:'Name', w:200},{ key:'complexity', label:'Complexity', w:100},{ key:'weight', label:'Weight', w:80}];
        y = tableHeader(doc, aCols, 30, y);
        ucp.actors.forEach((a, i) => { y = tableRow(doc, aCols, a, 30, y, 15, i%2===0); });
        y += 8;
      }

      // Use Cases
      if (ucp.useCases.length) {
        if (y > 680) { doc.addPage(); addPageHeader(doc, 'UCP — Use Cases'); y = 70; }
        y = sectionTitle(doc, 'Use Cases', y) + 4;
        const ucCols = [{ key:'name', label:'Name', w:160},{ key:'transactions', label:'Transactions', w:90},{ key:'complexity', label:'Complexity', w:90},{ key:'weight', label:'Weight', w:70}];
        y = tableHeader(doc, ucCols, 30, y);
        ucp.useCases.forEach((u, i) => { y = tableRow(doc, ucCols, u, 30, y, 15, i%2===0); });
        y += 8;
      }

      // TCF table
      if (y > 600) { doc.addPage(); addPageHeader(doc, 'UCP — Technical Factors'); y = 70; }
      y = sectionTitle(doc, `Technical Complexity Factors — TFactor: ${summary.TFactor} → TCF: ${summary.TCF}`, y) + 4;
      const tCols = [{ key:'id', label:'ID', w:40},{ key:'name', label:'Factor', w:220},{ key:'weight', label:'Weight', w:60},{ key:'value', label:'Value', w:60},{ key:'contribution', label:'Contribution', w:80}];
      y = tableHeader(doc, tCols, 30, y);
      ucp.tcf.forEach((t, i) => { y = tableRow(doc, tCols, t, 30, y, 14, i%2===0); });
      y += 8;

      // ECF table
      if (y > 600) { doc.addPage(); addPageHeader(doc, 'UCP — Environmental Factors'); y = 70; }
      y = sectionTitle(doc, `Environmental Factors — EFactor: ${summary.EFactor} → ECF: ${summary.ECF}`, y) + 4;
      const eCols = [{ key:'id', label:'ID', w:40},{ key:'name', label:'Factor', w:220},{ key:'weight', label:'Weight', w:60},{ key:'value', label:'Value', w:60},{ key:'contribution', label:'Contribution', w:80}];
      y = tableHeader(doc, eCols, 30, y);
      ucp.ecf.forEach((e, i) => { y = tableRow(doc, eCols, e, 30, y, 14, i%2===0); });
    }

    // ── Summary page ──────────────────────────────────────────────────────────
    doc.addPage();
    addPageHeader(doc, 'Final Summary');
    let y = 70;
    y = sectionTitle(doc, 'Project Overview', y) + 10;
    y = kv(doc, 'Project Name', projectName, 30, y, true);
    y = kv(doc, 'Report Date', new Date().toLocaleDateString(), 30, y);
    if (meta.author) y = kv(doc, 'Author', meta.author, 30, y);
    y += 10;

    if (fpa) {
      y = sectionTitle(doc, 'FPA Results', y) + 10;
      y = kv(doc, 'Unadjusted FP (UFP)',  fpa.summary.UFP,         30, y, true);
      y = kv(doc, 'Value Adj Factor (VAF)',fpa.summary.VAF,         30, y);
      y = kv(doc, 'Adjusted FP (AFP)',     fpa.summary.AFP,         30, y, true);
      y = kv(doc, 'Effort Estimate',       `${fpa.summary.effortHours} hrs (${fpa.summary.effortMonths} months)`, 30, y, true);
      y += 10;
    }

    if (ucp) {
      y = sectionTitle(doc, 'UCP Results', y) + 10;
      y = kv(doc, 'UAW',                  ucp.summary.UAW,          30, y);
      y = kv(doc, 'UUCW',                 ucp.summary.UUCW,         30, y);
      y = kv(doc, 'UUCP',                 ucp.summary.UUCP,         30, y);
      y = kv(doc, 'TCF',                  ucp.summary.TCF,          30, y);
      y = kv(doc, 'ECF',                  ucp.summary.ECF,          30, y);
      y = kv(doc, 'UCP',                  ucp.summary.UCP,          30, y, true);
      y = kv(doc, 'Effort Estimate',      `${ucp.summary.effortHours} hrs / ${ucp.summary.effortDays} days / ${ucp.summary.effortMonths} months`, 30, y, true);
      y += 10;
    }

    // Footer on all pages
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      doc.fillColor(C.text2).fontSize(7).font('Helvetica')
         .text(`FlowMind AI Estimation Report — ${projectName} — Page ${i + 1} of ${range.count}`,
               30, doc.page.height - 20, { align: 'center', width: W });
    }

    doc.end();
  });
}

module.exports = { generate };
