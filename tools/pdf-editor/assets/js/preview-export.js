function hexToRgbNorm(hex) {
  const clean = (hex || '#0f172a').replace('#', '');
  const num = parseInt(clean, 16) || 0x0f172a;
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255
  };
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function buildEditedPDFBytes() {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const pdfDoc = await PDFDocument.load(state.pdfBytes);
  const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();

  for (const ann of state.annotations) {
    const page = pages[ann.page - 1];
    if (!page) continue;
    const { height: pageH } = page.getSize();

    if (ann.type === 'whiteout') {
      page.drawRectangle({
        x: ann.x,
        y: pageH - ann.y - ann.height,
        width: ann.width,
        height: ann.height,
        color: rgb(1, 1, 1)
      });
    } else if (ann.type === 'text') {
      const c = hexToRgbNorm(ann.color || '#0f172a');
      const lines = (ann.text || '').split('\n');
      const usedFont = ann.bold ? fontBold : fontReg;
      lines.forEach((line, idx) => {
        page.drawText(line, {
          x: ann.x + 4,
          y: pageH - ann.y - ann.fontSize - idx * (ann.fontSize * 1.25),
          size: ann.fontSize,
          font: usedFont,
          color: rgb(c.r, c.g, c.b)
        });
      });
    } else if (ann.type === 'image' && ann.dataUrl) {
      const isPng = ann.dataUrl.startsWith('data:image/png');
      const embeddedImg = isPng ? await pdfDoc.embedPng(ann.dataUrl) : await pdfDoc.embedJpg(ann.dataUrl);
      page.drawImage(embeddedImg, {
        x: ann.x,
        y: pageH - ann.y - ann.height,
        width: ann.width,
        height: ann.height
      });
    }
  }

  return await pdfDoc.save();
}

async function extractAllPagesText() {
  const pagesResult = [];
  for (let p = 1; p <= state.totalPages; p++) {
    const page = await state.pdfJsDoc.getPage(p);
    const textContent = await page.getTextContent();
    const baseText = textContent.items.map((item) => item.str).join(' ').replace(/\s+/g, ' ').trim();
    const addedTexts = state.annotations
      .filter((a) => a.page === p && a.type === 'text' && (a.text || '').trim())
      .map((a) => ({
        text: a.text.trim(),
        color: a.color || '#0f172a',
        bold: Boolean(a.bold)
      }));
    pagesResult.push({ pageNum: p, baseText, addedTexts });
  }
  return pagesResult;
}

const previewModal = document.getElementById('preview-modal');
const previewPagesContainer = document.getElementById('preview-pages-container');

const previewFormatMeta = {
  pdf: {
    label: 'PDF (.pdf)',
    desc: 'Full visual layout, images & annotations',
    downloadBtn: 'Download as PDF'
  },
  doc: {
    label: 'DOC (.doc)',
    desc: 'Classic Microsoft Word document layout',
    downloadBtn: 'Download as DOC'
  },
  txt: {
    label: 'TEXT (.txt)',
    desc: 'Clean unformatted plain text output',
    downloadBtn: 'Download as TEXT'
  },
  docx: {
    label: 'DOCX (.docx)',
    desc: 'Modern Word OpenXML document layout',
    downloadBtn: 'Download as DOCX'
  }
};

async function renderPreviewByFormat(fmt) {
  if (!state.pdfBytes || !state.pdfJsDoc) return;
  state.previewFormat = fmt;

  document.querySelectorAll('.preview-format-tab').forEach((btn) => {
    btn.classList.toggle('active-preview-tab', btn.dataset.previewFormat === fmt);
  });

  const meta = previewFormatMeta[fmt] || previewFormatMeta.pdf;
  document.getElementById('preview-format-badge').textContent = meta.desc;
  document.getElementById('preview-footer-note').textContent = `Previewing as ${meta.label}`;
  document.getElementById('preview-to-download-btn').textContent = meta.downloadBtn;

  previewPagesContainer.innerHTML = `<div class="text-sm font-semibold text-slate-600 py-10">Rendering ${meta.label} preview...</div>`;

  try {
    if (fmt === 'pdf') {
      const editedBytes = await buildEditedPDFBytes();
      const previewDoc = await pdfjsLib.getDocument({ data: new Uint8Array(editedBytes) }).promise;
      const numPages = previewDoc.numPages;
      document.getElementById('preview-page-summary').textContent = `${numPages} ${numPages === 1 ? 'Page' : 'Pages'} • PDF`;
      previewPagesContainer.innerHTML = '';

      const maxPreviewWidth = Math.min(720, Math.max(260, previewPagesContainer.clientWidth - 36));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (let p = 1; p <= numPages; p++) {
        const page = await previewDoc.getPage(p);
        const unscaledVp = page.getViewport({ scale: 1.0 });
        const displayScale = maxPreviewWidth / unscaledVp.width;
        const cssVp = page.getViewport({ scale: displayScale });
        const renderVp = page.getViewport({ scale: displayScale * dpr });

        const card = document.createElement('div');
        card.className = 'bg-white rounded-xl shadow-md border border-slate-300 p-2.5 flex flex-col items-center gap-2 max-w-full';

        const label = document.createElement('div');
        label.className = 'w-full flex items-center justify-between px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500';
        label.innerHTML = `<span>Page ${p} of ${numPages}</span><span>${Math.round(unscaledVp.width)} × ${Math.round(unscaledVp.height)} pt</span>`;

        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(renderVp.width);
        canvas.height = Math.floor(renderVp.height);
        canvas.style.width = `${Math.floor(cssVp.width)}px`;
        canvas.style.height = `${Math.floor(cssVp.height)}px`;
        canvas.className = 'rounded border border-slate-200 max-w-full block';

        await page.render({ canvasContext: canvas.getContext('2d'), viewport: renderVp }).promise;

        card.appendChild(label);
        card.appendChild(canvas);
        previewPagesContainer.appendChild(card);
      }
    } else if (fmt === 'txt') {
      const pagesData = await extractAllPagesText();
      document.getElementById('preview-page-summary').textContent = `${pagesData.length} ${pagesData.length === 1 ? 'Page' : 'Pages'} • TXT`;
      previewPagesContainer.innerHTML = '';

      const plainTextOutput = pagesData.map((p) => {
        const lines = [`=== Page ${p.pageNum} ===`];
        if (p.baseText) lines.push(p.baseText);
        if (p.addedTexts.length) {
          lines.push('--- Added / Edited Text ---');
          p.addedTexts.forEach((t) => lines.push(t.text));
        }
        return lines.join('\n');
      }).join('\n\n');

      const sheet = document.createElement('div');
      sheet.className = 'bg-slate-900 text-slate-100 rounded-xl shadow-lg border border-slate-700 w-full max-w-3xl p-5 sm:p-7 font-mono text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words';
      sheet.textContent = plainTextOutput || '(No text found in document)';
      previewPagesContainer.appendChild(sheet);
    } else {
      const pagesData = await extractAllPagesText();
      const tagLabel = fmt === 'docx' ? 'DOCX' : 'DOC';
      const badgeColor = fmt === 'docx' ? 'bg-blue-100 text-blue-700' : 'bg-indigo-100 text-indigo-700';
      document.getElementById('preview-page-summary').textContent = `${pagesData.length} ${pagesData.length === 1 ? 'Page' : 'Pages'} • ${tagLabel}`;
      previewPagesContainer.innerHTML = '';

      pagesData.forEach((p) => {
        const wordPage = document.createElement('div');
        wordPage.className = 'bg-white rounded-xl shadow-md border border-slate-300 w-full max-w-3xl p-6 sm:p-10 text-slate-900';
        wordPage.style.fontFamily = "'Calibri', 'Inter', sans-serif";

        const headerBar = document.createElement('div');
        headerBar.className = 'flex items-center justify-between pb-2 mb-4 border-b border-slate-300';
        headerBar.innerHTML = `
          <span class="text-base sm:text-lg font-bold text-blue-900">Page ${p.pageNum}</span>
          <span class="text-[11px] font-mono font-bold px-2 py-0.5 rounded ${badgeColor}">Word ${tagLabel}</span>
        `;
        wordPage.appendChild(headerBar);

        if (p.baseText) {
          const basePara = document.createElement('p');
          basePara.className = 'text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap mb-4';
          basePara.textContent = p.baseText;
          wordPage.appendChild(basePara);
        } else {
          const emptyNote = document.createElement('p');
          emptyNote.className = 'text-xs italic text-slate-400 mb-4';
          emptyNote.textContent = '(No embedded base text on this page)';
          wordPage.appendChild(emptyNote);
        }

        if (p.addedTexts.length > 0) {
          const addedHeading = document.createElement('div');
          addedHeading.className = 'text-xs font-bold uppercase tracking-wider text-blue-700 mt-4 mb-2 pt-3 border-t border-dashed border-slate-200';
          addedHeading.textContent = `Added / Edited Content (Page ${p.pageNum}):`;
          wordPage.appendChild(addedHeading);

          p.addedTexts.forEach((ann) => {
            const annPara = document.createElement('p');
            annPara.className = 'text-xs sm:text-sm leading-relaxed whitespace-pre-wrap mb-2';
            annPara.style.color = ann.color || '#0f172a';
            annPara.style.fontWeight = ann.bold ? '700' : '400';
            annPara.textContent = ann.text;
            wordPage.appendChild(annPara);
          });
        }

        previewPagesContainer.appendChild(wordPage);
      });
    }
  } catch (err) {
    previewPagesContainer.innerHTML = `<div class="text-sm font-semibold text-rose-600 py-10">Could not generate preview.</div>`;
  }
}

async function openDocumentPreview() {
  if (!state.pdfBytes) return;
  previewModal.classList.remove('hidden');
  await renderPreviewByFormat(state.previewFormat || 'pdf');
}

function closeDocumentPreview() {
  previewModal.classList.add('hidden');
}

document.querySelectorAll('.preview-format-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    renderPreviewByFormat(tab.dataset.previewFormat);
  });
});

document.getElementById('preview-doc-btn').addEventListener('click', openDocumentPreview);
document.getElementById('close-preview-modal-btn').addEventListener('click', closeDocumentPreview);
document.getElementById('close-preview-footer-btn').addEventListener('click', closeDocumentPreview);
document.getElementById('preview-to-download-btn').addEventListener('click', () => {
  const chosenPreviewFmt = state.previewFormat || 'pdf';
  closeDocumentPreview();
  setSelectedExportFormat(chosenPreviewFmt);
  openDownloadModal();
});

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createZipBlob(entries) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = typeof entry.data === 'string' ? encoder.encode(entry.data) : entry.data;
    const checksum = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });
}

async function generateDocxBlob(pagesData) {
  const paragraphsXml = [];

  pagesData.forEach((p, idx) => {
    paragraphsXml.push(`
      <w:p>
        <w:pPr><w:pStyle w:val="Heading2"/><w:spacing w:before="200" w:after="100"/></w:pPr>
        <w:r><w:rPr><w:b/><w:color w:val="1E3A8A"/><w:sz w:val="28"/></w:rPr><w:t xml:space="preserve">Page ${p.pageNum}</w:t></w:r>
      </w:p>
    `);

    if (p.baseText) {
      paragraphsXml.push(`
        <w:p>
          <w:pPr><w:spacing w:after="140"/></w:pPr>
          <w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escapeXml(p.baseText)}</w:t></w:r>
        </w:p>
      `);
    }

    if (p.addedTexts.length) {
      paragraphsXml.push(`
        <w:p>
          <w:r><w:rPr><w:b/><w:color w:val="2563EB"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">Added / Edited Text:</w:t></w:r>
        </w:p>
      `);
      p.addedTexts.forEach((item) => {
        const hex = (item.color || '#0f172a').replace('#', '').toUpperCase();
        paragraphsXml.push(`
          <w:p>
            <w:r>
              <w:rPr>${item.bold ? '<w:b/>' : ''}<w:color w:val="${hex}"/><w:sz w:val="22"/></w:rPr>
              <w:t xml:space="preserve">${escapeXml(item.text)}</w:t>
            </w:r>
          </w:p>
        `);
      });
    }

    if (idx < pagesData.length - 1) {
      paragraphsXml.push(`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`);
    }
  });

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats-officedocument.package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphsXml.join('\n')}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  return createZipBlob([
    { name: '[Content_Types].xml', data: contentTypesXml },
    { name: '_rels/.rels', data: relsXml },
    { name: 'word/document.xml', data: documentXml }
  ]);
}

function generateDocHtmlBlob(pagesData) {
  let fullHtmlContent = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>OryoHub Document Export</title>
      <style>
        body { font-family: 'Calibri', 'Arial', sans-serif; font-size: 11pt; color: #111827; line-height: 1.5; margin: 1in; }
        h2 { color: #1e3a8a; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 24px; }
        p { margin-bottom: 12px; white-space: pre-wrap; }
      </style>
    </head>
    <body>
  `;

  pagesData.forEach((p, idx) => {
    fullHtmlContent += `<h2>Page ${p.pageNum}</h2>`;
    if (p.baseText) {
      fullHtmlContent += `<p>${escapeXml(p.baseText)}</p>`;
    }
    if (p.addedTexts.length > 0) {
      fullHtmlContent += `<h3>Added / Edited Content (Page ${p.pageNum}):</h3>`;
      p.addedTexts.forEach((ann) => {
        fullHtmlContent += `<p style="color: ${ann.color}; font-weight: ${ann.bold ? 'bold' : 'normal'};">${escapeXml(ann.text)}</p>`;
      });
    }
    if (idx < pagesData.length - 1) {
      fullHtmlContent += `<br clear="all" style="page-break-before:always;" />`;
    }
  });

  fullHtmlContent += `</body></html>`;
  return new Blob(['\ufeff' + fullHtmlContent], { type: 'application/msword' });
}

function generateTxtBlob(pagesData) {
  const blocks = pagesData.map((p) => {
    const lines = [`=== Page ${p.pageNum} ===`];
    if (p.baseText) lines.push(p.baseText);
    if (p.addedTexts.length) {
      lines.push('--- Added / Edited Text ---');
      p.addedTexts.forEach((t) => lines.push(t.text));
    }
    return lines.join('\n');
  });
  return new Blob([blocks.join('\n\n')], { type: 'text/plain;charset=utf-8' });
}

const downloadModal = document.getElementById('download-modal');
const exportFilenameInput = document.getElementById('export-filename-input');
const exportExtensionBadge = document.getElementById('export-extension-badge');

function setSelectedExportFormat(fmt) {
  state.exportFormat = fmt;
  exportExtensionBadge.textContent = `.${fmt}`;
  document.querySelectorAll('.format-option-card').forEach((card) => {
    card.classList.toggle('active-format', card.dataset.exportFormat === fmt);
  });
}

function openDownloadModal() {
  if (!state.pdfBytes || !state.pdfJsDoc) return;
  setSelectedExportFormat(state.exportFormat || 'pdf');
  downloadModal.classList.remove('hidden');
  requestAnimationFrame(() => {
    exportFilenameInput.focus();
    exportFilenameInput.select();
  });
}

function closeDownloadModal() {
  downloadModal.classList.add('hidden');
}

document.getElementById('open-download-modal-btn').addEventListener('click', openDownloadModal);
document.getElementById('close-download-modal-btn').addEventListener('click', closeDownloadModal);
document.getElementById('cancel-download-btn').addEventListener('click', closeDownloadModal);

document.querySelectorAll('.format-option-card').forEach((card) => {
  card.addEventListener('click', () => setSelectedExportFormat(card.dataset.exportFormat));
});

exportFilenameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    document.getElementById('confirm-download-btn').click();
  }
});

document.getElementById('confirm-download-btn').addEventListener('click', async () => {
  if (!state.pdfBytes || !state.pdfJsDoc) return;

  const baseName = sanitizeFileName(exportFilenameInput.value, 'oryohub-edited-document');
  const fmt = state.exportFormat;
  const fullFileName = `${baseName}.${fmt}`;

  closeDownloadModal();
  showToast(`Preparing ${fullFileName}...`);

  try {
    if (fmt === 'pdf') {
      const outBytes = await buildEditedPDFBytes();
      triggerBlobDownload(new Blob([outBytes], { type: 'application/pdf' }), fullFileName);
      showToast(`Downloaded ${fullFileName}`);
    } else if (fmt === 'docx') {
      const pagesData = await extractAllPagesText();
      const docxBlob = await generateDocxBlob(pagesData);
      triggerBlobDownload(docxBlob, fullFileName);
      showToast(`Downloaded ${fullFileName}`);
    } else if (fmt === 'doc') {
      const pagesData = await extractAllPagesText();
      const docBlob = generateDocHtmlBlob(pagesData);
      triggerBlobDownload(docBlob, fullFileName);
      showToast(`Downloaded ${fullFileName}`);
    } else if (fmt === 'txt') {
      const pagesData = await extractAllPagesText();
      const txtBlob = generateTxtBlob(pagesData);
      triggerBlobDownload(txtBlob, fullFileName);
      showToast(`Downloaded ${fullFileName}`);
    }
  } catch (err) {
    showToast(`Error exporting ${fmt.toUpperCase()} file.`);
  }
});