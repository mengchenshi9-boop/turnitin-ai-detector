// A minimal PDF writer for the Pro deep-scan report: Helvetica text pages,
// built from the stored report payload. No dependency, no font file — the
// report is headings, score lines and pattern reasons, which Type1 base
// fonts carry fine. Output is real PDF ("%PDF-1.4"), one page per ~40 lines.

function asciiOnly(value) {
  return String(value ?? "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E]/g, "");
}

function escapePdfText(value) {
  return asciiOnly(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN = 56;
const LINE_HEIGHT = 14;
const MAX_CHARS = 92; // 10pt Helvetica fits ~95 characters in 500pt

function wrapLine(text) {
  const clean = asciiOnly(text);
  const lines = [];
  for (const piece of clean.split("\n")) {
    if (piece.length <= MAX_CHARS) {
      lines.push(piece);
      continue;
    }
    let rest = piece;
    while (rest.length > MAX_CHARS) {
      let cut = rest.lastIndexOf(" ", MAX_CHARS);
      if (cut < MAX_CHARS * 0.5) cut = MAX_CHARS;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut).trimStart();
    }
    if (rest) lines.push(rest);
  }
  return lines;
}

// lines: [{ text, bold?, size?, gapBefore? }]
export function buildPdf(lines) {
  const pages = [];
  let current = [];
  let y = PAGE_HEIGHT - MARGIN;
  const bottom = MARGIN + LINE_HEIGHT;
  for (const line of lines) {
    const size = line.size ?? 10;
    const height = (size / 10) * LINE_HEIGHT + (line.gapBefore ?? 0);
    if (y - height < bottom && current.length > 0) {
      pages.push(current);
      current = [];
      y = PAGE_HEIGHT - MARGIN;
    }
    y -= height;
    current.push({ ...line, y });
  }
  if (current.length > 0) pages.push(current);

  const objects = [];
  const pageObjectNumbers = pages.map((_, i) => 5 + i * 2); // page obj, then content obj
  // 1 catalog, 2 pages, 3 font regular, 4 font bold, then page/content pairs.
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageObjectNumbers.map((n) => `${n} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objects[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";

  pages.forEach((pageLines, pageIndex) => {
    const pageNumber = pageObjectNumbers[pageIndex];
    const contentNumber = pageNumber + 1;
    const contentParts = [];
    for (const line of pageLines) {
      const font = line.bold ? "/F2" : "/F1";
      const size = line.size ?? 10;
      contentParts.push(`BT ${font} ${size} Tf 1 0 0 1 ${MARGIN} ${Math.round(line.y)} Tm (${escapePdfText(line.text)}) Tj ET`);
    }
    const content = contentParts.join("\n");
    objects[pageNumber] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentNumber} 0 R >>`;
    objects[contentNumber] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  });

  let pdf = "%PDF-1.4\n";
  const offsets = [];
  for (let n = 1; n < objects.length; n += 1) {
    if (!objects[n]) continue;
    offsets[n] = pdf.length;
    pdf += `${n} 0 obj\n${objects[n]}\nendobj\n`;
  }
  const xrefStart = pdf.length;
  const maxObject = objects.length;
  pdf += `xref\n0 ${maxObject}\n0000000000 65535 f \n`;
  for (let n = 1; n < maxObject; n += 1) {
    pdf += `${String(offsets[n] ?? 0).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${maxObject} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

// The report payload as the PDF's lines: meta, overall score, one block per
// paragraph with pattern names and their one-line reasons.
export function reportToPdfLines(report, { plainOverall }) {
  const lines = [];
  lines.push({ text: "Deep scan report", bold: true, size: 16 });
  lines.push({ text: `Scanned ${report.createdAt} - ${report.words} words, ${report.paragraphCount ?? report.paragraphs?.length ?? 0} paragraphs`, size: 10, gapBefore: 6 });
  lines.push({ text: `Overall estimate: ${report.pct}% AI-like (${report.band?.name ?? plainOverall})`, bold: true, size: 12, gapBefore: 6 });
  lines.push({ text: "This score is an estimate of how much of the text reads as AI-generated.", size: 9 });
  lines.push({ text: "It is not an accusation, a plagiarism finding, or proof that any part was", size: 9 });
  lines.push({ text: "written by AI. Keep your notes and drafts as evidence of your writing process.", size: 9, gapBefore: 2 });
  lines.push({ text: "", size: 10 });
  for (const p of report.paragraphs ?? []) {
    lines.push({ text: `Paragraph ${p.index} - risk ${p.pct}% (${p.band?.name ?? ""})${p.flaggedCount ? `, ${p.flaggedCount} flagged sentence${p.flaggedCount === 1 ? "" : "s"}` : ""}`, bold: true, size: 11, gapBefore: 8 });
    if (p.patterns?.length) {
      lines.push({ text: `Patterns: ${p.patterns.map((pt) => pt.name).join(", ")}`, size: 10, gapBefore: 2 });
      lines.push({ text: `Why flagged: ${p.patterns[0]?.why ?? ""}`, size: 10, gapBefore: 2 });
    } else {
      lines.push({ text: "No AI-style patterns matched in this paragraph.", size: 10, gapBefore: 2 });
    }
  }
  lines.push({ text: "", size: 10 });
  lines.push({ text: "Turnitin AI Detector - estimate for self-checking before submission.", size: 9 });
  return lines;
}
