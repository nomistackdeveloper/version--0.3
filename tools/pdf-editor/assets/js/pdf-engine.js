async function extractPageTextMetrics(pageNum) {
  if (state.pageTextItemsCache[pageNum]) return state.pageTextItemsCache[pageNum];
  if (!state.pdfJsDoc) return [];

  try {
    const page = await state.pdfJsDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });
    const textContent = await page.getTextContent();
    const items = [];

    for (const item of textContent.items) {
      if (!item.str || !item.str.trim()) continue;
      const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
      const fontHeight = Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || item.height || 12;
      const roundedSize = Math.max(6, Math.min(144, Math.round(fontHeight * 2) / 2));

      items.push({
        text: item.str,
        x: tx[4],
        y: tx[5] - fontHeight,
        width: item.width || 20,
        height: fontHeight,
        fontSize: roundedSize
      });
    }
    state.pageTextItemsCache[pageNum] = items;
    return items;
  } catch (err) {
    return [];
  }
}

async function detectFontSizeAtPoint(pageNum, clickX, clickY) {
  const items = await extractPageTextMetrics(pageNum);
  if (!items.length) return 12;

  let directHit = null;
  let minDirectDist = Infinity;
  for (const item of items) {
    if (
      clickX >= item.x - 14 &&
      clickX <= item.x + item.width + 14 &&
      clickY >= item.y - 10 &&
      clickY <= item.y + item.height + 10
    ) {
      const dist = Math.abs(clickY - (item.y + item.height / 2));
      if (dist < minDirectDist) {
        minDirectDist = dist;
        directHit = item;
      }
    }
  }
  if (directHit) return directHit.fontSize;

  let nearest = null;
  let minDist = Infinity;
  for (const item of items) {
    const d = Math.hypot(clickX - (item.x + item.width / 2), clickY - (item.y + item.height / 2));
    if (d < minDist) {
      minDist = d;
      nearest = item;
    }
  }
  return nearest ? nearest.fontSize : 12;
}

async function createSamplePDFBytes() {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);

  const pagesData = [
    {
      badge: 'PAGE 1 OF 3 • PROJECT PROPOSAL',
      title: 'OryoHub Multi-Page PDF Sample',
      subtitle: 'Edit text, insert & freely resize images, or crop graphics on every page.',
      body: [
        '1. Select "Add Text" in the toolbar and tap anywhere on this page to write.',
        '2. Use "Whiteout" to cover existing text and place replacement text over it.',
        '3. Click "Add Image" to insert a logo or signature, crop it, and set any custom size.',
        '4. Switch between Page 1, Page 2, and Page 3 using the Pages sidebar.'
      ]
    },
    {
      badge: 'PAGE 2 OF 3 • INVOICE & SUMMARY',
      title: 'Service Breakdown & Deliverables',
      subtitle: 'Each page keeps its own independent text, whiteouts, and image layers.',
      body: [
        '• Client-Side PDF Rendering & High-DPI Mobile Support',
        '• Custom Image Cropping & Free Dimension Resizing',
        '• Multi-Page Merging, Reordering & Blank Page Insertion',
        '• Multi-Format Preview & Export in PDF, DOCX, DOC, or TXT'
      ]
    },
    {
      badge: 'PAGE 3 OF 3 • APPROVAL & SIGNATURE',
      title: 'Authorized Sign-Off Sheet',
      subtitle: 'Place your signature image or approval stamp below.',
      body: [
        'Prepared By: OryoHub Digital Studio (oryohub.com)',
        'Date: December 2026',
        '',
        'Signature / Stamp Area: [Insert & resize your signature image here]'
      ]
    }
  ];

  pagesData.forEach((p) => {
    const page = doc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();

    page.drawRectangle({ x: 45, y: height - 95, width: width - 90, height: 48, color: rgb(0.94, 0.96, 1) });
    page.drawText(p.badge, { x: 60, y: height - 76, size: 11, font: fontBold, color: rgb(0.15, 0.39, 0.92) });
    page.drawText(p.title, { x: 45, y: height - 145, size: 22, font: fontBold, color: rgb(0.06, 0.09, 0.16) });
    page.drawText(p.subtitle, { x: 45, y: height - 170, size: 12, font: fontReg, color: rgb(0.39, 0.45, 0.55) });
    page.drawLine({ start: { x: 45, y: height - 188 }, end: { x: width - 45, y: height - 188 }, thickness: 1, color: rgb(0.88, 0.91, 0.94) });

    let cursorY = height - 225;
    p.body.forEach((line) => {
      page.drawText(line, { x: 45, y: cursorY, size: 12, font: fontReg, color: rgb(0.15, 0.2, 0.28) });
      cursorY -= 26;
    });

    page.drawText('Generated locally by OryoHub PDF Editor • oryohub.com', {
      x: 45, y: 42, size: 9.5, font: fontReg, color: rgb(0.55, 0.6, 0.68)
    });
  });

  return await doc.save();
}

async function loadPDFFromBytes(bytes, resetAnnotations = true) {
  try {
    const cleanBytes = new Uint8Array(bytes);
    state.pdfBytes = cleanBytes;
    state.pageTextItemsCache = {};
    state.pdfJsDoc = await pdfjsLib.getDocument({ data: new Uint8Array(cleanBytes) }).promise;
    state.totalPages = state.pdfJsDoc.numPages;
    state.currentPage = 1;
    state.fitToWidth = true;
    if (resetAnnotations) {
      state.annotations = [];
      state.selectedId = null;
      state.focusTextId = null;
      state.history = [];
      state.historyIndex = -1;
    }
    pushHistory();
    updatePropertiesBar();
    await renderThumbnails();
    await renderCurrentPage();
  } catch (err) {
    showToast('Could not read PDF file.');
  }
}

async function mergePDFBytes(extraBytes) {
  try {
    const { PDFDocument } = PDFLib;
    const baseDoc = await PDFDocument.load(state.pdfBytes);
    const donorDoc = await PDFDocument.load(extraBytes);
    const copiedPages = await baseDoc.copyPages(donorDoc, donorDoc.getPageIndices());
    copiedPages.forEach((p) => baseDoc.addPage(p));

    const mergedBytes = await baseDoc.save();
    state.pdfBytes = new Uint8Array(mergedBytes);
    state.pageTextItemsCache = {};
    state.pdfJsDoc = await pdfjsLib.getDocument({ data: new Uint8Array(mergedBytes) }).promise;
    state.totalPages = state.pdfJsDoc.numPages;
    pushHistory();
    await renderThumbnails();
    await renderCurrentPage();
    showToast(`Merged ${copiedPages.length} page(s)!`);
  } catch (err) {
    showToast('Failed to merge PDF file.');
  }
}

async function renderCurrentPage() {
  if (!state.pdfJsDoc) return;
  const seq = ++state.renderSequence;

  if (state.activeRenderTask) {
    try { state.activeRenderTask.cancel(); } catch (e) {}
    state.activeRenderTask = null;
  }

  const page = await state.pdfJsDoc.getPage(state.currentPage);
  if (seq !== state.renderSequence) return;

  extractPageTextMetrics(state.currentPage);

  const unscaledViewport = page.getViewport({ scale: 1.0 });
  if (state.fitToWidth) {
    const containerPadding = window.innerWidth < 768 ? 24 : 48;
    const availableWidth = Math.max(260, canvasScrollContainer.clientWidth - containerPadding);
    state.scale = Math.min(1.45, Math.max(0.4, availableWidth / unscaledViewport.width));
  }

  const cssViewport = page.getViewport({ scale: state.scale });
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const renderViewport = page.getViewport({ scale: state.scale * dpr });

  pdfRenderCanvas.width = Math.floor(renderViewport.width);
  pdfRenderCanvas.height = Math.floor(renderViewport.height);
  pdfRenderCanvas.style.width = `${Math.floor(cssViewport.width)}px`;
  pdfRenderCanvas.style.height = `${Math.floor(cssViewport.height)}px`;

  pdfStageWrapper.style.width = `${Math.floor(cssViewport.width)}px`;
  pdfStageWrapper.style.height = `${Math.floor(cssViewport.height)}px`;

  const ctx = pdfRenderCanvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, pdfRenderCanvas.width, pdfRenderCanvas.height);

  const renderTask = page.render({ canvasContext: ctx, viewport: renderViewport });
  state.activeRenderTask = renderTask;

  try {
    await renderTask.promise;
  } catch (err) {
    if (err && err.name === 'RenderingCancelledException') return;
  } finally {
    if (state.activeRenderTask === renderTask) state.activeRenderTask = null;
  }

  if (seq !== state.renderSequence) return;

  document.getElementById('zoom-level-label').textContent = `${Math.round(state.scale * 100)}%`;
  document.getElementById('current-page-num').textContent = state.currentPage;
  document.getElementById('total-pages-num').textContent = state.totalPages;
  document.getElementById('page-count-badge').textContent = state.totalPages;
  document.getElementById('prev-page-btn').disabled = state.currentPage <= 1;
  document.getElementById('next-page-btn').disabled = state.currentPage >= state.totalPages;

  renderAnnotationsLayer();
  highlightActiveThumbnail();
}

async function renderThumbnails() {
  if (!state.pdfJsDoc) return;
  thumbnailsContainer.innerHTML = '';

  for (let pageNum = 1; pageNum <= state.totalPages; pageNum++) {
    const page = await state.pdfJsDoc.getPage(pageNum);
    const vp = page.getViewport({ scale: 0.22 });

    const card = document.createElement('div');
    card.dataset.page = pageNum;
    card.className = `thumb-card shrink-0 w-24 md:w-full bg-white rounded-xl border-2 p-1.5 flex flex-col items-center gap-1 cursor-pointer transition ${
      pageNum === state.currentPage ? 'border-blue-600 shadow-sm' : 'border-slate-200 hover:border-blue-300'
    }`;

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(vp.width);
    canvas.height = Math.floor(vp.height);
    canvas.className = 'rounded border border-slate-100 max-h-28 object-contain';
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;

    const footer = document.createElement('div');
    footer.className = 'w-full flex items-center justify-between px-1 text-[11px] font-semibold text-slate-600';
    footer.innerHTML = `<span>Page ${pageNum}</span>`;

    if (state.totalPages > 1) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'text-rose-500 hover:text-rose-700 font-bold px-1';
      delBtn.textContent = '✕';
      delBtn.title = `Delete Page ${pageNum}`;
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deletePage(pageNum);
      });
      footer.appendChild(delBtn);
    }

    card.appendChild(canvas);
    card.appendChild(footer);

    card.addEventListener('click', () => {
      state.currentPage = pageNum;
      state.selectedId = null;
      state.focusTextId = null;
      updatePropertiesBar();
      renderCurrentPage();
    });

    thumbnailsContainer.appendChild(card);
  }
}

function highlightActiveThumbnail() {
  document.querySelectorAll('.thumb-card').forEach((el) => {
    const p = Number(el.dataset.page);
    if (p === state.currentPage) {
      el.classList.add('border-blue-600', 'shadow-sm');
      el.classList.remove('border-slate-200');
    } else {
      el.classList.remove('border-blue-600', 'shadow-sm');
      el.classList.add('border-slate-200');
    }
  });
}

document.getElementById('add-blank-page-btn').addEventListener('click', async () => {
  if (!state.pdfBytes) return;
  const { PDFDocument } = PDFLib;
  const doc = await PDFDocument.load(state.pdfBytes);
  const refPage = doc.getPage(state.currentPage - 1);
  const { width, height } = refPage.getSize();
  doc.insertPage(state.currentPage, [width, height]);

  state.annotations.forEach((ann) => {
    if (ann.page > state.currentPage) ann.page += 1;
  });

  const updated = await doc.save();
  state.pdfBytes = new Uint8Array(updated);
  state.pageTextItemsCache = {};
  state.pdfJsDoc = await pdfjsLib.getDocument({ data: new Uint8Array(updated) }).promise;
  state.totalPages = state.pdfJsDoc.numPages;
  state.currentPage += 1;
  state.selectedId = null;
  state.focusTextId = null;
  pushHistory();
  updatePropertiesBar();
  await renderThumbnails();
  await renderCurrentPage();
  showToast(`Added blank Page ${state.currentPage}`);
});

async function deletePage(pageNum) {
  if (state.totalPages <= 1) return;
  const { PDFDocument } = PDFLib;
  const doc = await PDFDocument.load(state.pdfBytes);
  doc.removePage(pageNum - 1);

  state.annotations = state.annotations
    .filter((ann) => ann.page !== pageNum)
    .map((ann) => (ann.page > pageNum ? { ...ann, page: ann.page - 1 } : ann));

  const updated = await doc.save();
  state.pdfBytes = new Uint8Array(updated);
  state.pageTextItemsCache = {};
  state.pdfJsDoc = await pdfjsLib.getDocument({ data: new Uint8Array(updated) }).promise;
  state.totalPages = state.pdfJsDoc.numPages;
  state.currentPage = Math.min(state.currentPage, state.totalPages);
  state.selectedId = null;
  state.focusTextId = null;
  pushHistory();
  updatePropertiesBar();
  await renderThumbnails();
  await renderCurrentPage();
  showToast(`Deleted Page ${pageNum}`);
}