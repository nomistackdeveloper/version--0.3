if (window.lucide && typeof window.lucide.createIcons === 'function') {
  window.lucide.createIcons();
}

const yearEl = document.getElementById('footer-year');
if (yearEl) {
  yearEl.textContent = Math.max(2026, new Date().getFullYear());
}

// Zoom Controls & Mobile Pinch-to-Zoom
document.getElementById('zoom-in-btn').addEventListener('click', () => {
  state.fitToWidth = false;
  state.scale = Math.min(3.0, +(state.scale + 0.2).toFixed(2));
  renderCurrentPage();
});

document.getElementById('zoom-out-btn').addEventListener('click', () => {
  state.fitToWidth = false;
  state.scale = Math.max(0.4, +(state.scale - 0.2).toFixed(2));
  renderCurrentPage();
});

document.getElementById('zoom-fit-btn').addEventListener('click', () => {
  state.fitToWidth = true;
  renderCurrentPage();
});

let initialPinchDist = null;
let initialPinchScale = 1;
canvasScrollContainer.addEventListener('touchstart', (e) => {
  if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    initialPinchDist = Math.hypot(dx, dy);
    initialPinchScale = state.scale;
  }
}, { passive: true });

canvasScrollContainer.addEventListener('touchmove', (e) => {
  if (e.touches.length === 2 && initialPinchDist) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const factor = Math.hypot(dx, dy) / initialPinchDist;
    state.fitToWidth = false;
    state.scale = Math.min(3.0, Math.max(0.4, +(initialPinchScale * factor).toFixed(2)));
    renderCurrentPage();
  }
}, { passive: true });

canvasScrollContainer.addEventListener('touchend', () => {
  initialPinchDist = null;
});

// Page Navigation
document.getElementById('prev-page-btn').addEventListener('click', () => {
  if (state.currentPage > 1) {
    state.currentPage--;
    state.selectedId = null;
    state.focusTextId = null;
    updatePropertiesBar();
    renderCurrentPage();
  }
});

document.getElementById('next-page-btn').addEventListener('click', () => {
  if (state.currentPage < state.totalPages) {
    state.currentPage++;
    state.selectedId = null;
    state.focusTextId = null;
    updatePropertiesBar();
    renderCurrentPage();
  }
});

// File Upload & Merge Handlers
async function handlePDFFiles(files) {
  const pdfFiles = Array.from(files).filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
  if (!pdfFiles.length) return;

  const baseName = sanitizeFileName(pdfFiles[0].name.replace(/\.pdf$/i, '') + '-edited');
  const filenameInput = document.getElementById('export-filename-input');
  if (filenameInput) filenameInput.value = baseName;

  const firstBuf = await pdfFiles[0].arrayBuffer();
  await loadPDFFromBytes(firstBuf, true);

  for (let i = 1; i < pdfFiles.length; i++) {
    const extraBuf = await pdfFiles[i].arrayBuffer();
    await mergePDFBytes(extraBuf);
  }

  document.getElementById('editor-workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
  showToast(`Loaded ${pdfFiles[0].name}`);
}

document.getElementById('hero-upload-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  document.getElementById('pdf-upload-input').click();
});
document.getElementById('header-upload-btn').addEventListener('click', () => {
  document.getElementById('pdf-upload-input').click();
});
document.getElementById('hero-dropzone').addEventListener('click', () => {
  document.getElementById('pdf-upload-input').click();
});
document.getElementById('pdf-upload-input').addEventListener('change', (e) => {
  handlePDFFiles(e.target.files);
  e.target.value = '';
});

document.getElementById('merge-pdf-btn').addEventListener('click', () => {
  document.getElementById('pdf-merge-input').click();
});
document.getElementById('pdf-merge-input').addEventListener('change', async (e) => {
  for (const f of Array.from(e.target.files)) {
    await mergePDFBytes(await f.arrayBuffer());
  }
  e.target.value = '';
});

// Drag & Drop onto Hero Dropzone and PDF Stage
const heroDropzone = document.getElementById('hero-dropzone');
['dragenter', 'dragover'].forEach((evtName) => {
  heroDropzone.addEventListener(evtName, (e) => {
    e.preventDefault();
    heroDropzone.classList.add('drop-active');
  });
  pdfStageWrapper.addEventListener(evtName, (e) => {
    e.preventDefault();
    pdfStageWrapper.classList.add('ring-4', 'ring-blue-500/40');
  });
});

['dragleave', 'drop'].forEach((evtName) => {
  heroDropzone.addEventListener(evtName, () => heroDropzone.classList.remove('drop-active'));
  pdfStageWrapper.addEventListener(evtName, () => pdfStageWrapper.classList.remove('ring-4', 'ring-blue-500/40'));
});

heroDropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  if (e.dataTransfer.files.length) handlePDFFiles(e.dataTransfer.files);
});

pdfStageWrapper.addEventListener('drop', async (e) => {
  e.preventDefault();
  const files = Array.from(e.dataTransfer.files);
  if (!files.length) return;

  const rect = pdfStageWrapper.getBoundingClientRect();
  const dropX = (e.clientX - rect.left) / state.scale;
  const dropY = (e.clientY - rect.top) / state.scale;

  const imageFile = files.find((f) => f.type.startsWith('image/'));
  if (imageFile) {
    const reader = new FileReader();
    reader.onload = (ev) => insertImageFromDataUrl(ev.target.result, dropX, dropY);
    reader.readAsDataURL(imageFile);
    return;
  }

  const pdfFiles = files.filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
  if (pdfFiles.length) await handlePDFFiles(pdfFiles);
});

// Sample PDF Loader
async function triggerLoadSamplePDF(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  showToast('Loading 3-page sample PDF...');
  const sampleBytes = await createSamplePDFBytes();
  await loadPDFFromBytes(sampleBytes, true);
  document.getElementById('editor-workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

document.getElementById('loadSampleBtn').addEventListener('click', triggerLoadSamplePDF);

// Responsive Resize Listener (Ignores mobile virtual keyboard height changes)
let resizeTimer = null;
let lastWindowWidth = window.innerWidth;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (document.activeElement && (document.activeElement.classList.contains('text-editable-box') || document.activeElement.isContentEditable)) {
      return;
    }
    if (window.innerWidth === lastWindowWidth) {
      return;
    }
    lastWindowWidth = window.innerWidth;
    if (state.pdfJsDoc) renderCurrentPage();
  }, 250);
});

// App Entrypoint
(async function initApp() {
  const initialBytes = await createSamplePDFBytes();
  await loadPDFFromBytes(initialBytes, true);
})();