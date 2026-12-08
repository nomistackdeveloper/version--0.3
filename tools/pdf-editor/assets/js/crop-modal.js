const cropModal = document.getElementById('crop-modal');
const cropPreviewImg = document.getElementById('crop-preview-img');
const cropBox = document.getElementById('crop-box');

function updateCropBoxUI() {
  const cs = state.cropState;
  cropBox.style.left = `${cs.x}px`;
  cropBox.style.top = `${cs.y}px`;
  cropBox.style.width = `${cs.w}px`;
  cropBox.style.height = `${cs.h}px`;

  const scaleX = cs.naturalWidth / Math.max(1, cs.displayWidth);
  const scaleY = cs.naturalHeight / Math.max(1, cs.displayHeight);
  document.getElementById('crop-dimensions-badge').textContent = `${Math.round(cs.w * scaleX)} × ${Math.round(cs.h * scaleY)} px`;
}

document.getElementById('prop-crop-image').addEventListener('click', () => {
  const ann = state.annotations.find((a) => a.id === state.selectedId);
  if (!ann || ann.type !== 'image') return;

  state.cropState.annotationId = ann.id;
  state.cropState.ratio = null;
  cropPreviewImg.src = ann.dataUrl;
  cropModal.classList.remove('hidden');

  cropPreviewImg.onload = () => {
    const rect = cropPreviewImg.getBoundingClientRect();
    state.cropState.naturalWidth = cropPreviewImg.naturalWidth;
    state.cropState.naturalHeight = cropPreviewImg.naturalHeight;
    state.cropState.displayWidth = rect.width;
    state.cropState.displayHeight = rect.height;
    state.cropState.x = 0;
    state.cropState.y = 0;
    state.cropState.w = rect.width;
    state.cropState.h = rect.height;
    updateCropBoxUI();
  };
});

document.querySelectorAll('.crop-ratio-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.crop-ratio-btn').forEach((b) => {
      b.classList.remove('bg-blue-600', 'text-white');
      b.classList.add('bg-white', 'text-slate-700');
    });
    btn.classList.add('bg-blue-600', 'text-white');
    btn.classList.remove('bg-white', 'text-slate-700');

    const cs = state.cropState;
    const val = btn.dataset.cropRatio;
    if (val === 'free') cs.ratio = null;
    else if (val === 'original') cs.ratio = cs.naturalWidth / Math.max(1, cs.naturalHeight);
    else cs.ratio = parseFloat(val);

    if (cs.ratio) {
      let newW = cs.w;
      let newH = newW / cs.ratio;
      if (cs.y + newH > cs.displayHeight) {
        newH = cs.displayHeight - cs.y;
        newW = newH * cs.ratio;
      }
      cs.w = Math.max(24, newW);
      cs.h = Math.max(24, newH);
      updateCropBoxUI();
    }
  });
});

document.getElementById('crop-inset-btn').addEventListener('click', () => {
  const cs = state.cropState;
  if (cs.w > 48 && cs.h > 48) {
    cs.x += 12; cs.y += 12; cs.w -= 24; cs.h -= 24;
    updateCropBoxUI();
  }
});

document.getElementById('crop-expand-btn').addEventListener('click', () => {
  const cs = state.cropState;
  cs.x = Math.max(0, cs.x - 12);
  cs.y = Math.max(0, cs.y - 12);
  cs.w = Math.min(cs.displayWidth - cs.x, cs.w + 24);
  cs.h = Math.min(cs.displayHeight - cs.y, cs.h + 24);
  updateCropBoxUI();
});

document.getElementById('crop-reset-btn').addEventListener('click', () => {
  const cs = state.cropState;
  cs.x = 0; cs.y = 0; cs.w = cs.displayWidth; cs.h = cs.displayHeight;
  updateCropBoxUI();
});

function initCropPointerEvents() {
  let mode = null;
  let startX = 0, startY = 0;
  let orig = { x: 0, y: 0, w: 0, h: 0 };
  const getPoint = (e) => (e.touches && e.touches[0]) ? e.touches[0] : e;

  const onStart = (e) => {
    const pt = getPoint(e);
    if (e.target.classList.contains('crop-handle')) mode = e.target.dataset.cropDir;
    else if (e.target === cropBox) mode = 'move';
    else return;
    e.preventDefault();
    startX = pt.clientX; startY = pt.clientY;
    const cs = state.cropState;
    orig = { x: cs.x, y: cs.y, w: cs.w, h: cs.h };
  };

  const onMove = (e) => {
    if (!mode) return;
    const pt = getPoint(e);
    const dx = pt.clientX - startX;
    const dy = pt.clientY - startY;
    const cs = state.cropState;

    if (mode === 'move') {
      cs.x = Math.min(Math.max(0, orig.x + dx), cs.displayWidth - cs.w);
      cs.y = Math.min(Math.max(0, orig.y + dy), cs.displayHeight - cs.h);
    } else {
      let nx = orig.x, ny = orig.y, nw = orig.w, nh = orig.h;
      if (mode.includes('e')) nw = Math.min(cs.displayWidth - orig.x, Math.max(24, orig.w + dx));
      if (mode.includes('s')) nh = Math.min(cs.displayHeight - orig.y, Math.max(24, orig.h + dy));
      if (mode.includes('w')) {
        const shift = Math.min(orig.w - 24, Math.max(-orig.x, dx));
        nx = orig.x + shift; nw = orig.w - shift;
      }
      if (mode.includes('n')) {
        const shift = Math.min(orig.h - 24, Math.max(-orig.y, dy));
        ny = orig.y + shift; nh = orig.h - shift;
      }
      if (cs.ratio) {
        nh = Math.min(cs.displayHeight - ny, nw / cs.ratio);
        nw = nh * cs.ratio;
      }
      cs.x = nx; cs.y = ny; cs.w = nw; cs.h = nh;
    }
    updateCropBoxUI();
  };

  const onEnd = () => { mode = null; };

  cropBox.addEventListener('mousedown', onStart);
  cropBox.addEventListener('touchstart', onStart, { passive: false });
  window.addEventListener('mousemove', onMove);
  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('mouseup', onEnd);
  window.addEventListener('touchend', onEnd);
}
initCropPointerEvents();

function closeCropModal() { cropModal.classList.add('hidden'); }
document.getElementById('close-crop-modal-btn').addEventListener('click', closeCropModal);
document.getElementById('cancel-crop-btn').addEventListener('click', closeCropModal);

document.getElementById('apply-crop-btn').addEventListener('click', () => {
  const cs = state.cropState;
  const ann = state.annotations.find((a) => a.id === cs.annotationId);
  if (!ann) return closeCropModal();

  const scaleX = cs.naturalWidth / Math.max(1, cs.displayWidth);
  const scaleY = cs.naturalHeight / Math.max(1, cs.displayHeight);
  const sx = Math.round(cs.x * scaleX);
  const sy = Math.round(cs.y * scaleY);
  const sw = Math.max(1, Math.round(cs.w * scaleX));
  const sh = Math.max(1, Math.round(cs.h * scaleY));

  const offCanvas = document.createElement('canvas');
  offCanvas.width = sw; offCanvas.height = sh;
  const offCtx = offCanvas.getContext('2d');
  offCtx.drawImage(cropPreviewImg, sx, sy, sw, sh, 0, 0, sw, sh);

  ann.dataUrl = offCanvas.toDataURL('image/png');
  ann.naturalWidth = sw;
  ann.naturalHeight = sh;
  ann.height = Math.max(16, Math.round(ann.width * (sh / sw)));

  pushHistory();
  updatePropertiesBar();
  renderAnnotationsLayer();
  closeCropModal();
  showToast('Image cropped successfully!');
});