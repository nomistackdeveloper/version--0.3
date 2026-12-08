pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

const state = {
  pdfBytes: null,
  pdfJsDoc: null,
  totalPages: 1,
  currentPage: 1,
  scale: 1.0,
  fitToWidth: true,
  activeTool: 'select',
  selectedId: null,
  focusTextId: null,
  aspectLocked: false,
  exportFormat: 'pdf',
  previewFormat: 'pdf',
  annotations: [],
  pageTextItemsCache: {},
  history: [],
  historyIndex: -1,
  activeRenderTask: null,
  renderSequence: 0,
  cropState: {
    annotationId: null,
    naturalWidth: 0,
    naturalHeight: 0,
    displayWidth: 0,
    displayHeight: 0,
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    ratio: null
  }
};

const pdfRenderCanvas = document.getElementById('pdf-render-canvas');
const pdfStageWrapper = document.getElementById('pdf-stage-wrapper');
const annotationsLayer = document.getElementById('annotations-layer');
const canvasScrollContainer = document.getElementById('canvas-scroll-container');
const thumbnailsContainer = document.getElementById('thumbnails-container');

function isMobileOrTouchDevice() {
  return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
}

function showToast(msg) {
  const toast = document.getElementById('toast-notification');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.add('hidden'), 2600);
}

function generateId() {
  return 'ann_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

function sanitizeFileName(rawName, fallback = 'oryohub-edited-document') {
  const cleaned = (rawName || '')
    .trim()
    .replace(/\.(pdf|docx|doc|txt)$/i, '')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || fallback;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function pushHistory() {
  const snapshot = {
    pdfBytes: state.pdfBytes ? new Uint8Array(state.pdfBytes) : null,
    totalPages: state.totalPages,
    currentPage: state.currentPage,
    annotations: JSON.parse(JSON.stringify(state.annotations))
  };
  state.history = state.history.slice(0, state.historyIndex + 1);
  state.history.push(snapshot);
  if (state.history.length > 35) state.history.shift();
  state.historyIndex = state.history.length - 1;
  updateHistoryButtons();
}

function updateHistoryButtons() {
  document.getElementById('undo-btn').disabled = state.historyIndex <= 0;
  document.getElementById('redo-btn').disabled = state.historyIndex >= state.history.length - 1;
}

async function restoreHistorySnapshot(index) {
  if (index < 0 || index >= state.history.length) return;
  state.historyIndex = index;
  const snap = state.history[index];
  state.annotations = JSON.parse(JSON.stringify(snap.annotations));
  state.selectedId = null;
  state.focusTextId = null;
  updateHistoryButtons();
  updatePropertiesBar();

  if (snap.pdfBytes) {
    const bytesCopy = new Uint8Array(snap.pdfBytes);
    state.pdfBytes = bytesCopy;
    state.pageTextItemsCache = {};
    state.pdfJsDoc = await pdfjsLib.getDocument({ data: new Uint8Array(bytesCopy) }).promise;
    state.totalPages = state.pdfJsDoc.numPages;
    state.currentPage = Math.min(Math.max(1, snap.currentPage), state.totalPages);
  }
  await renderThumbnails();
  await renderCurrentPage();
}

document.getElementById('undo-btn').addEventListener('click', () => {
  if (state.historyIndex > 0) {
    restoreHistorySnapshot(state.historyIndex - 1);
    showToast('Undid last change');
  }
});

document.getElementById('redo-btn').addEventListener('click', () => {
  if (state.historyIndex < state.history.length - 1) {
    restoreHistorySnapshot(state.historyIndex + 1);
    showToast('Redid change');
  }
});