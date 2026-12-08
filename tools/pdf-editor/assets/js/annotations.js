function focusEditableTextBox(textDiv, selectAll = false) {
  requestAnimationFrame(() => {
    textDiv.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(textDiv);
    if (!selectAll) range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
  });
}

function renderAnnotationsLayer() {
  annotationsLayer.innerHTML = '';
  const pageAnns = state.annotations.filter((a) => a.page === state.currentPage);
  const mobileMode = isMobileOrTouchDevice();

  pageAnns.forEach((ann) => {
    const el = document.createElement('div');
    el.dataset.id = ann.id;
    const isSelected = ann.id === state.selectedId;
    el.className = `pdf-annotation ${ann.type === 'text' ? 'text-annotation' : ''} ${isSelected ? 'selected' : ''}`;
    el.style.left = `${ann.x * state.scale}px`;
    el.style.top = `${ann.y * state.scale}px`;

    if (ann.type === 'text') {
      const textDiv = document.createElement('div');
      textDiv.className = 'text-editable-box';
      textDiv.contentEditable = 'true';
      textDiv.spellcheck = false;
      textDiv.textContent = ann.text;
      textDiv.style.fontSize = `${ann.fontSize * state.scale}px`;
      textDiv.style.color = ann.color;
      textDiv.style.fontWeight = ann.bold ? '700' : '400';

      let textChanged = false;

      textDiv.addEventListener('focus', () => {
        if (state.selectedId !== ann.id) {
          state.selectedId = ann.id;
          updatePropertiesBar();
          annotationsLayer.querySelectorAll('.pdf-annotation').forEach((node) => {
            node.classList.toggle('selected', node.dataset.id === ann.id);
          });
        }
      });

      textDiv.addEventListener('input', () => {
        ann.text = textDiv.innerText;
        textChanged = true;
      });

      textDiv.addEventListener('paste', (e) => {
        e.preventDefault();
        const pastedText = (e.clipboardData || window.clipboardData).getData('text/plain');
        const selection = window.getSelection();
        if (selection.rangeCount) {
          const range = selection.getRangeAt(0);
          range.deleteContents();
          const textNode = document.createTextNode(pastedText);
          range.insertNode(textNode);
          range.setStartAfter(textNode);
          range.setEndAfter(textNode);
          selection.removeAllRanges();
          selection.addRange(range);
        } else {
          textDiv.textContent += pastedText;
        }
        ann.text = textDiv.innerText;
        textChanged = true;
      });

      textDiv.addEventListener('blur', () => {
        ann.text = textDiv.innerText;
        if (textChanged) {
          textChanged = false;
          pushHistory();
        }
      });

      textDiv.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        if (state.selectedId !== ann.id) {
          state.selectedId = ann.id;
          updatePropertiesBar();
          annotationsLayer.querySelectorAll('.pdf-annotation').forEach((node) => {
            node.classList.toggle('selected', node.dataset.id === ann.id);
          });
        }
      });

      textDiv.addEventListener('touchstart', (e) => {
        e.stopPropagation();
        if (state.selectedId !== ann.id) {
          state.selectedId = ann.id;
          updatePropertiesBar();
          annotationsLayer.querySelectorAll('.pdf-annotation').forEach((node) => {
            node.classList.toggle('selected', node.dataset.id === ann.id);
          });
        }
      }, { passive: true });

      el.appendChild(textDiv);

      if (isSelected && !mobileMode) {
        const dragTab = document.createElement('div');
        dragTab.className = 'text-drag-bar';
        dragTab.textContent = '✥ Drag';
        dragTab.title = 'Drag to move text box';
        dragTab.addEventListener('mousedown', (e) => {
          e.stopPropagation();
          startDesktopDrag(e, ann, el);
        });
        el.appendChild(dragTab);
      }

      if (state.focusTextId === ann.id) {
        state.focusTextId = null;
        focusEditableTextBox(textDiv, ann.text === 'Type text here');
      }
    } else if (ann.type === 'whiteout') {
      el.style.width = `${ann.width * state.scale}px`;
      el.style.height = `${ann.height * state.scale}px`;
      el.style.backgroundColor = '#ffffff';
      el.style.border = isSelected ? '1px dashed #2563eb' : '1px solid #e2e8f0';
    } else if (ann.type === 'image') {
      el.style.width = `${ann.width * state.scale}px`;
      el.style.height = `${ann.height * state.scale}px`;
      const img = document.createElement('img');
      img.src = ann.dataUrl;
      img.alt = 'Inserted PDF Image';
      img.className = 'w-full h-full block pointer-events-none';
      img.style.objectFit = 'fill';
      el.appendChild(img);
    }

    if (isSelected) {
      const hud = document.createElement('div');
      hud.className = 'annotation-hud';
      hud.textContent = ann.type === 'text'
        ? `X:${Math.round(ann.x)} Y:${Math.round(ann.y)} • ${ann.fontSize}pt`
        : `X:${Math.round(ann.x)} Y:${Math.round(ann.y)} • ${Math.round(ann.width)}×${Math.round(ann.height)}`;
      el.appendChild(hud);
    }

    if (ann.type === 'image' || ann.type === 'whiteout') {
      ['nw', 'ne', 'sw', 'se', 'e', 's'].forEach((dir) => {
        const handle = document.createElement('div');
        handle.className = `resize-handle ${dir}`;
        handle.dataset.dir = dir;
        handle.addEventListener('mousedown', (e) => startDesktopResize(e, ann, dir));
        el.appendChild(handle);
      });
    }

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.selectedId !== ann.id) {
        state.selectedId = ann.id;
        updatePropertiesBar();
        if (ann.type !== 'text') {
          renderAnnotationsLayer();
        } else {
          annotationsLayer.querySelectorAll('.pdf-annotation').forEach((node) => {
            node.classList.toggle('selected', node.dataset.id === ann.id);
          });
          const box = el.querySelector('.text-editable-box');
          if (box && document.activeElement !== box) {
            focusEditableTextBox(box, ann.text === 'Type text here');
          }
        }
      }
    });

    if (!mobileMode && ann.type !== 'text') {
      el.addEventListener('mousedown', (e) => {
        if (e.target.classList.contains('resize-handle')) return;
        startDesktopDrag(e, ann, el);
      });
    }

    annotationsLayer.appendChild(el);
  });
}

function startDesktopDrag(e, ann, el) {
  if (e.button !== 0) return;
  if (state.selectedId !== ann.id) {
    state.selectedId = ann.id;
    updatePropertiesBar();
    renderAnnotationsLayer();
  }

  const startX = e.clientX;
  const startY = e.clientY;
  const origX = ann.x;
  const origY = ann.y;
  let moved = false;

  function onMouseMove(ev) {
    const dx = (ev.clientX - startX) / state.scale;
    const dy = (ev.clientY - startY) / state.scale;
    if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) moved = true;
    if (!moved) return;

    ann.x = Math.max(0, origX + dx);
    ann.y = Math.max(0, origY + dy);
    el.style.left = `${ann.x * state.scale}px`;
    el.style.top = `${ann.y * state.scale}px`;
    const hud = el.querySelector('.annotation-hud');
    if (hud) {
      hud.textContent = ann.type === 'text'
        ? `X:${Math.round(ann.x)} Y:${Math.round(ann.y)} • ${ann.fontSize}pt`
        : `X:${Math.round(ann.x)} Y:${Math.round(ann.y)} • ${Math.round(ann.width)}×${Math.round(ann.height)}`;
    }
  }

  function onMouseUp() {
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    if (moved) {
      pushHistory();
      renderAnnotationsLayer();
    }
  }

  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
}

function startDesktopResize(e, ann, dir) {
  e.stopPropagation();
  e.preventDefault();
  const startX = e.clientX;
  const startY = e.clientY;
  const origX = ann.x;
  const origY = ann.y;
  const origW = ann.width;
  const origH = ann.height;
  const ratio = origW / Math.max(1, origH);

  function onMouseMove(ev) {
    const dx = (ev.clientX - startX) / state.scale;
    const dy = (ev.clientY - startY) / state.scale;

    let newX = origX, newY = origY, newW = origW, newH = origH;
    if (dir.includes('e')) newW = Math.max(16, origW + dx);
    if (dir.includes('s')) newH = Math.max(16, origH + dy);
    if (dir.includes('w')) {
      newW = Math.max(16, origW - dx);
      newX = origX + (origW - newW);
    }
    if (dir.includes('n')) {
      newH = Math.max(16, origH - dy);
      newY = origY + (origH - newH);
    }

    if (state.aspectLocked && (dir === 'nw' || dir === 'ne' || dir === 'sw' || dir === 'se')) {
      newH = Math.max(16, newW / ratio);
      if (dir.includes('n')) newY = origY + (origH - newH);
    }

    ann.x = Math.max(0, newX);
    ann.y = Math.max(0, newY);
    ann.width = newW;
    ann.height = newH;

    updatePropertiesBar();
    renderAnnotationsLayer();
  }

  function onMouseUp() {
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    pushHistory();
  }

  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
}

pdfStageWrapper.addEventListener('click', async (e) => {
  if (e.target !== pdfRenderCanvas && e.target !== annotationsLayer) return;

  const rect = pdfStageWrapper.getBoundingClientRect();
  const clickX = (e.clientX - rect.left) / state.scale;
  const clickY = (e.clientY - rect.top) / state.scale;

  if (state.activeTool === 'text') {
    const detectedFontSize = await detectFontSizeAtPoint(state.currentPage, clickX, clickY);
    const newText = {
      id: generateId(),
      page: state.currentPage,
      type: 'text',
      x: Math.max(10, clickX),
      y: Math.max(10, clickY - detectedFontSize * 0.65),
      text: 'Type text here',
      fontSize: detectedFontSize,
      color: '#0f172a',
      bold: false
    };
    state.annotations.push(newText);
    state.selectedId = newText.id;
    state.focusTextId = newText.id;
    setActiveTool('select');
    pushHistory();
    updatePropertiesBar();
    renderAnnotationsLayer();
    showToast(`Added text (${detectedFontSize}pt)`);
  } else if (state.activeTool === 'whiteout') {
    const newWhiteout = {
      id: generateId(),
      page: state.currentPage,
      type: 'whiteout',
      x: Math.max(10, clickX),
      y: Math.max(10, clickY),
      width: 160,
      height: 32
    };
    state.annotations.push(newWhiteout);
    state.selectedId = newWhiteout.id;
    setActiveTool('select');
    pushHistory();
    updatePropertiesBar();
    renderAnnotationsLayer();
  } else {
    state.selectedId = null;
    state.focusTextId = null;
    updatePropertiesBar();
    renderAnnotationsLayer();
  }
});

function setActiveTool(tool) {
  state.activeTool = tool;
  document.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.classList.toggle('active-tool', btn.dataset.tool === tool);
  });

  const hints = {
    select: 'Select an item on the page to move, crop, or customize its size, or choose Add Text / Add Image.',
    text: 'Tap anywhere on the PDF page to add text (automatically matches nearby PDF font size).',
    whiteout: 'Tap on the PDF page to place a whiteout mask over old text.'
  };
  document.getElementById('tool-instruction-text').textContent = hints[tool] || hints.select;
}

document.querySelectorAll('.tool-btn').forEach((btn) => {
  btn.addEventListener('click', () => setActiveTool(btn.dataset.tool));
});

function updatePropertiesBar() {
  const selected = state.annotations.find((a) => a.id === state.selectedId);
  const defaultHint = document.getElementById('default-tool-hint');
  const selectedControls = document.getElementById('selected-controls');
  const textProps = document.getElementById('text-props');
  const boxProps = document.getElementById('box-props');
  const cropBtn = document.getElementById('prop-crop-image');

  if (!selected) {
    defaultHint.classList.remove('hidden');
    selectedControls.classList.add('hidden');
    selectedControls.classList.remove('flex');
    return;
  }

  defaultHint.classList.add('hidden');
  selectedControls.classList.remove('hidden');
  selectedControls.classList.add('flex');

  if (selected.type === 'text') {
    textProps.classList.remove('hidden');
    textProps.classList.add('flex');
    boxProps.classList.add('hidden');
    boxProps.classList.remove('flex');

    document.getElementById('prop-font-size').value = selected.fontSize;
    document.getElementById('prop-font-color').value = selected.color;
    document.getElementById('prop-font-bold').classList.toggle('bg-blue-100', selected.bold);
  } else {
    textProps.classList.add('hidden');
    textProps.classList.remove('flex');
    boxProps.classList.remove('hidden');
    boxProps.classList.add('flex');

    document.getElementById('prop-box-width').value = Math.round(selected.width);
    document.getElementById('prop-box-height').value = Math.round(selected.height);

    if (selected.type === 'image') {
      cropBtn.classList.remove('hidden');
    } else {
      cropBtn.classList.add('hidden');
    }
  }
}

document.getElementById('prop-font-size').addEventListener('input', (e) => {
  const ann = state.annotations.find((a) => a.id === state.selectedId);
  if (ann && ann.type === 'text') {
    ann.fontSize = Math.max(4, Math.min(200, Number(e.target.value) || 12));
    renderAnnotationsLayer();
  }
});
document.getElementById('prop-font-size').addEventListener('change', pushHistory);

document.getElementById('font-size-minus').addEventListener('click', () => {
  const ann = state.annotations.find((a) => a.id === state.selectedId);
  if (ann && ann.type === 'text') {
    ann.fontSize = Math.max(4, +(ann.fontSize - 1).toFixed(1));
    document.getElementById('prop-font-size').value = ann.fontSize;
    pushHistory();
    renderAnnotationsLayer();
  }
});

document.getElementById('font-size-plus').addEventListener('click', () => {
  const ann = state.annotations.find((a) => a.id === state.selectedId);
  if (ann && ann.type === 'text') {
    ann.fontSize = Math.min(200, +(ann.fontSize + 1).toFixed(1));
    document.getElementById('prop-font-size').value = ann.fontSize;
    pushHistory();
    renderAnnotationsLayer();
  }
});

document.getElementById('prop-font-color').addEventListener('input', (e) => {
  const ann = state.annotations.find((a) => a.id === state.selectedId);
  if (ann && ann.type === 'text') {
    ann.color = e.target.value;
    renderAnnotationsLayer();
  }
});
document.getElementById('prop-font-color').addEventListener('change', pushHistory);

document.getElementById('prop-font-bold').addEventListener('click', () => {
  const ann = state.annotations.find((a) => a.id === state.selectedId);
  if (ann && ann.type === 'text') {
    ann.bold = !ann.bold;
    pushHistory();
    updatePropertiesBar();
    renderAnnotationsLayer();
  }
});

document.getElementById('prop-copy-text').addEventListener('click', async () => {
  const ann = state.annotations.find((a) => a.id === state.selectedId);
  if (!ann || ann.type !== 'text') return;
  try {
    await navigator.clipboard.writeText(ann.text || '');
    showToast('Text copied!');
  } catch (err) {
    showToast('Press and hold text to copy');
  }
});

document.getElementById('prop-paste-text').addEventListener('click', async () => {
  const ann = state.annotations.find((a) => a.id === state.selectedId);
  if (!ann || ann.type !== 'text') return;
  try {
    const clipText = await navigator.clipboard.readText();
    if (clipText) {
      ann.text = (ann.text === 'Type text here' ? '' : ann.text) + clipText;
      state.focusTextId = ann.id;
      pushHistory();
      renderAnnotationsLayer();
      showToast('Pasted text!');
    }
  } catch (err) {
    showToast('Tap inside text box to paste');
  }
});

document.getElementById('prop-box-width').addEventListener('input', (e) => {
  const ann = state.annotations.find((a) => a.id === state.selectedId);
  if (!ann || (ann.type !== 'image' && ann.type !== 'whiteout')) return;
  const val = Math.max(10, Number(e.target.value) || 10);
  if (state.aspectLocked && ann.height > 0) {
    const ratio = ann.width / ann.height;
    ann.height = Math.max(10, Math.round(val / ratio));
    document.getElementById('prop-box-height').value = ann.height;
  }
  ann.width = val;
  renderAnnotationsLayer();
});
document.getElementById('prop-box-width').addEventListener('change', pushHistory);

document.getElementById('prop-box-height').addEventListener('input', (e) => {
  const ann = state.annotations.find((a) => a.id === state.selectedId);
  if (!ann || (ann.type !== 'image' && ann.type !== 'whiteout')) return;
  const val = Math.max(10, Number(e.target.value) || 10);
  if (state.aspectLocked && ann.width > 0) {
    const ratio = ann.width / ann.height;
    ann.width = Math.max(10, Math.round(val * ratio));
    document.getElementById('prop-box-width').value = ann.width;
  }
  ann.height = val;
  renderAnnotationsLayer();
});
document.getElementById('prop-box-height').addEventListener('change', pushHistory);

document.getElementById('prop-aspect-lock').addEventListener('click', () => {
  state.aspectLocked = !state.aspectLocked;
  document.getElementById('aspect-lock-icon').textContent = state.aspectLocked ? '🔒' : '🔓';
  document.getElementById('aspect-lock-label').textContent = state.aspectLocked ? 'Locked' : 'Free Size';
  showToast(state.aspectLocked ? 'Aspect ratio locked' : 'Free custom sizing enabled');
});

function adjustBoxSize(dw, dh) {
  const ann = state.annotations.find((a) => a.id === state.selectedId);
  if (!ann || (ann.type !== 'image' && ann.type !== 'whiteout')) return;
  const step = Number(document.getElementById('nudge-step-select').value) || 5;
  if (dw !== 0) {
    ann.width = Math.max(12, ann.width + dw * step);
    if (state.aspectLocked && ann.naturalWidth && ann.naturalHeight) {
      ann.height = Math.max(12, Math.round(ann.width * (ann.naturalHeight / ann.naturalWidth)));
    }
  }
  if (dh !== 0) {
    ann.height = Math.max(12, ann.height + dh * step);
    if (state.aspectLocked && ann.naturalWidth && ann.naturalHeight) {
      ann.width = Math.max(12, Math.round(ann.height * (ann.naturalWidth / ann.naturalHeight)));
    }
  }
  updatePropertiesBar();
  renderAnnotationsLayer();
  pulseSelectedElement();
}

document.getElementById('size-w-minus').addEventListener('click', () => { adjustBoxSize(-1, 0); pushHistory(); });
document.getElementById('size-w-plus').addEventListener('click', () => { adjustBoxSize(1, 0); pushHistory(); });
document.getElementById('size-h-minus').addEventListener('click', () => { adjustBoxSize(0, -1); pushHistory(); });
document.getElementById('size-h-plus').addEventListener('click', () => { adjustBoxSize(0, 1); pushHistory(); });

function nudgeSelected(dir) {
  const ann = state.annotations.find((a) => a.id === state.selectedId);
  if (!ann) return;
  const step = Number(document.getElementById('nudge-step-select').value) || 5;
  if (dir === 'left') ann.x = Math.max(0, ann.x - step);
  if (dir === 'right') ann.x += step;
  if (dir === 'up') ann.y = Math.max(0, ann.y - step);
  if (dir === 'down') ann.y += step;
  renderAnnotationsLayer();
  pulseSelectedElement();
}

function pulseSelectedElement() {
  const el = annotationsLayer.querySelector(`.pdf-annotation[data-id="${state.selectedId}"]`);
  if (el) {
    el.classList.add('pulse-move');
    clearTimeout(el._pulseTimer);
    el._pulseTimer = setTimeout(() => el.classList.remove('pulse-move'), 350);
  }
}

document.querySelectorAll('.nudge-btn').forEach((btn) => {
  let holdInterval = null;
  let movedDuringHold = false;

  const startHold = (e) => {
    e.preventDefault();
    movedDuringHold = true;
    nudgeSelected(btn.dataset.nudge);
    holdInterval = setInterval(() => nudgeSelected(btn.dataset.nudge), 90);
  };

  const endHold = () => {
    if (holdInterval) {
      clearInterval(holdInterval);
      holdInterval = null;
    }
    if (movedDuringHold) {
      movedDuringHold = false;
      pushHistory();
    }
  };

  btn.addEventListener('mousedown', startHold);
  btn.addEventListener('touchstart', startHold, { passive: false });
  btn.addEventListener('mouseup', endHold);
  btn.addEventListener('mouseleave', endHold);
  btn.addEventListener('touchend', endHold);
});

document.getElementById('delete-selected-btn').addEventListener('click', () => {
  if (!state.selectedId) return;
  state.annotations = state.annotations.filter((a) => a.id !== state.selectedId);
  state.selectedId = null;
  state.focusTextId = null;
  pushHistory();
  updatePropertiesBar();
  renderAnnotationsLayer();
  showToast('Item removed');
});

function insertImageFromDataUrl(dataUrl, dropX = 70, dropY = 90) {
  const img = new Image();
  img.onload = () => {
    const maxInitW = 190;
    const scaleDown = img.naturalWidth > maxInitW ? maxInitW / img.naturalWidth : 1;
    const initW = Math.round(img.naturalWidth * scaleDown);
    const initH = Math.round(img.naturalHeight * scaleDown);

    const newImg = {
      id: generateId(),
      page: state.currentPage,
      type: 'image',
      x: Math.max(10, dropX),
      y: Math.max(10, dropY),
      width: initW,
      height: initH,
      dataUrl,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight
    };
    state.annotations.push(newImg);
    state.selectedId = newImg.id;
    setActiveTool('select');
    pushHistory();
    updatePropertiesBar();
    renderAnnotationsLayer();
    showToast('Image added!');
  };
  img.src = dataUrl;
}

document.getElementById('add-image-tool-btn').addEventListener('click', () => {
  document.getElementById('image-upload-input').click();
});

document.getElementById('image-upload-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => insertImageFromDataUrl(ev.target.result);
  reader.readAsDataURL(file);
  e.target.value = '';
});