import './style.css';
import {
  loadImage,
  resizeImageToCanvas,
  removeBackground,
  composeIdPhoto,
  downloadCanvasAsPng,
  getMaxSourceDimension,
} from './pipeline';
import {
  renderShell,
  renderColorGrid,
  renderSizeGrid,
  showSection,
  hideSection,
  setProgress,
  openModal,
  closeModal,
} from './ui';
import { SIZE_PRESETS, mmToPx, presetToPx, type SizePreset } from './presets';
import { PRINT_GUIDE_HTML } from './print-guide';

interface AppState {
  segmentedCanvas: HTMLCanvasElement | null;
  bgColor: string;
  currentSizePreset: SizePreset | null;
  customWidthMm: number;
  customHeightMm: number;
}

const state: AppState = {
  segmentedCanvas: null,
  bgColor: '#ffffff',
  currentSizePreset: SIZE_PRESETS[0],
  customWidthMm: 35,
  customHeightMm: 45,
};

function getTargetSizePx(): { widthPx: number; heightPx: number } {
  if (state.currentSizePreset) return presetToPx(state.currentSizePreset);
  return { widthPx: mmToPx(state.customWidthMm), heightPx: mmToPx(state.customHeightMm) };
}

function updatePreview() {
  if (!state.segmentedCanvas) return;
  const previewCanvas = document.getElementById('preview-canvas') as HTMLCanvasElement | null;
  if (!previewCanvas) return;
  const { widthPx, heightPx } = getTargetSizePx();
  const final = composeIdPhoto(state.segmentedCanvas, widthPx, heightPx, state.bgColor);
  const maxDisplay = 320;
  const scale = Math.min(1, maxDisplay / Math.max(widthPx, heightPx));
  previewCanvas.width = Math.round(widthPx * scale);
  previewCanvas.height = Math.round(heightPx * scale);
  const ctx = previewCanvas.getContext('2d')!;
  ctx.drawImage(final, 0, 0, previewCanvas.width, previewCanvas.height);
  const note = document.getElementById('preview-note');
  if (note) {
    const label = state.currentSizePreset
      ? `${state.currentSizePreset.name} (${state.currentSizePreset.widthMm}×${state.currentSizePreset.heightMm}mm)`
      : `カスタム (${state.customWidthMm}×${state.customHeightMm}mm)`;
    note.textContent = `${label} / 300 DPI = ${widthPx}×${heightPx}px`;
  }
}

async function processFile(file: File) {
  hideSection('upload-section');
  showSection('processing-section');
  setProgress('画像を読み込み中…', 5);

  try {
    const url = URL.createObjectURL(file);
    const img = await loadImage(url);
    URL.revokeObjectURL(url);

    const maxDim = getMaxSourceDimension();
    const sourceCanvas = resizeImageToCanvas(img, maxDim);
    setProgress(`AI モデルを準備中… (初回のみ ~44MB DL)`, 10);

    const segmented = await removeBackground(sourceCanvas, (status, pct) => {
      if (status === 'segmenting') {
        setProgress('背景を除去中…', 80 + Math.round(pct * 0.15));
      } else {
        setProgress(`モデル準備中 (${status})…`, 10 + Math.round(pct * 0.7));
      }
    });

    state.segmentedCanvas = segmented;
    setProgress('完了', 100);
    hideSection('processing-section');
    showSection('preview-section');
    showSection('bg-section');
    showSection('size-section');
    showSection('download-section');
    updatePreview();
  } catch (e) {
    console.error(e);
    setProgress(`エラー: ${(e as Error).message || e}`, 100);
  }
}

function wireUploadHandlers() {
  const dropZone = document.getElementById('drop-zone')!;
  const fileInput = document.getElementById('file-input') as HTMLInputElement;
  const cameraInput = document.getElementById('camera-input') as HTMLInputElement;

  const handleFile = (file: File | undefined | null) => {
    if (file && file.type.startsWith('image/')) processFile(file);
  };

  fileInput.addEventListener('change', (e) => handleFile((e.target as HTMLInputElement).files?.[0]));
  cameraInput.addEventListener('change', (e) => handleFile((e.target as HTMLInputElement).files?.[0]));

  ['dragenter', 'dragover'].forEach((evt) =>
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.add('drag-over');
    })
  );
  ['dragleave', 'drop'].forEach((evt) =>
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
    })
  );
  dropZone.addEventListener('drop', (e: DragEvent) => {
    handleFile(e.dataTransfer?.files?.[0]);
  });
}

function wireControlsHandlers() {
  const colorGrid = document.getElementById('color-grid')!;
  const refreshColors = () =>
    renderColorGrid(
      colorGrid,
      (hex) => {
        state.bgColor = hex;
        refreshColors();
        updatePreview();
      },
      state.bgColor
    );
  refreshColors();

  const sizeGrid = document.getElementById('size-grid')!;
  const refreshSize = () => renderSizeGrid(sizeGrid, onSizeSelect, state.currentSizePreset?.id ?? null);
  const onSizeSelect = (preset: SizePreset) => {
    state.currentSizePreset = preset;
    refreshSize();
    updatePreview();
  };
  refreshSize();

  const customW = document.getElementById('custom-w') as HTMLInputElement;
  const customH = document.getElementById('custom-h') as HTMLInputElement;
  const applyCustom = document.getElementById('apply-custom')!;
  applyCustom.addEventListener('click', () => {
    const w = parseFloat(customW.value);
    const h = parseFloat(customH.value);
    if (!isFinite(w) || !isFinite(h) || w <= 0 || h <= 0) return;
    state.customWidthMm = w;
    state.customHeightMm = h;
    state.currentSizePreset = null;
    refreshSize();
    updatePreview();
  });

  document.getElementById('download-btn')!.addEventListener('click', () => {
    if (!state.segmentedCanvas) return;
    const { widthPx, heightPx } = getTargetSizePx();
    const final = composeIdPhoto(state.segmentedCanvas, widthPx, heightPx, state.bgColor);
    const label = state.currentSizePreset?.id ?? `custom_${state.customWidthMm}x${state.customHeightMm}`;
    const ts = Date.now();
    downloadCanvasAsPng(final, `shoumei_${label}_${ts}.png`);
  });

  document.getElementById('print-guide-btn')!.addEventListener('click', () => openModal(PRINT_GUIDE_HTML));
  document.getElementById('modal-close')!.addEventListener('click', closeModal);
  document.getElementById('modal-backdrop')!.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).id === 'modal-backdrop') closeModal();
  });
}

function init() {
  const root = document.getElementById('app');
  if (!root) return;
  renderShell(root);
  wireUploadHandlers();
  wireControlsHandlers();
}

init();
