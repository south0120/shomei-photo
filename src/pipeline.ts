// Image loading + AI background removal + composition pipeline.
// All processing happens in the browser via @huggingface/transformers + ONNX Runtime Web.

import { pipeline, RawImage, env } from '@huggingface/transformers';

// Allow remote model fetch from HuggingFace hub.
env.allowLocalModels = false;
env.allowRemoteModels = true;

export type ProgressCallback = (status: string, percent: number) => void;

let segmenterPromise: Promise<any> | null = null;

/**
 * Load (or return cached) RMBG-1.4 segmentation pipeline.
 * First call triggers ~44MB model download; subsequent calls use browser cache.
 */
export async function getSegmenter(progressCb?: ProgressCallback): Promise<any> {
  if (segmenterPromise) return segmenterPromise;
  segmenterPromise = pipeline('image-segmentation', 'Xenova/rmbg-1.4', {
    progress_callback: (data: any) => {
      if (!progressCb) return;
      const status = data.status || 'loading';
      const pct =
        data.progress != null ? Number(data.progress) : (data.loaded && data.total ? (data.loaded / data.total) * 100 : 0);
      progressCb(status, Math.round(pct));
    },
  });
  return segmenterPromise;
}

/**
 * Detect mobile / tablet to pick a sane max source dimension.
 * Larger images = better quality but slower inference + more memory.
 */
export function getMaxSourceDimension(): number {
  const ua = navigator.userAgent || '';
  const isPhone = /iPhone|iPod|Android.*Mobile/.test(ua);
  const isTablet = /iPad|Android(?!.*Mobile)/.test(ua);
  if (isPhone) return 512;
  if (isTablet) return 768;
  return 1024;
}

/** Load a File / Blob / URL into HTMLImageElement. */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

/** Resize HTMLImageElement to fit within maxDim while preserving aspect. */
export function resizeImageToCanvas(img: HTMLImageElement, maxDim: number): HTMLCanvasElement {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas;
}

/**
 * Run background removal on a canvas.
 * Returns a new canvas where the subject is on transparent background.
 */
export async function removeBackground(
  sourceCanvas: HTMLCanvasElement,
  progressCb?: ProgressCallback
): Promise<HTMLCanvasElement> {
  const segmenter = await getSegmenter(progressCb);

  // Convert canvas to RawImage for transformers.js
  const dataUrl = sourceCanvas.toDataURL('image/png');
  const rawImage = await RawImage.fromURL(dataUrl);

  progressCb?.('segmenting', 0);
  const results = await segmenter(rawImage);
  progressCb?.('segmenting', 100);

  // RMBG-1.4 returns [{ mask: RawImage (single channel, alpha), label, score }]
  // The "mask" represents the foreground (subject) alpha.
  const result = Array.isArray(results) ? results[0] : results;
  if (!result || !result.mask) {
    throw new Error('Background removal returned no mask');
  }
  const mask = result.mask as RawImage;

  // Apply mask to source: set alpha channel from mask.
  const out = document.createElement('canvas');
  out.width = sourceCanvas.width;
  out.height = sourceCanvas.height;
  const outCtx = out.getContext('2d')!;
  outCtx.drawImage(sourceCanvas, 0, 0);
  const imgData = outCtx.getImageData(0, 0, out.width, out.height);
  const maskData = mask.data;

  // mask.data may be Uint8Array of length width*height (single channel).
  if (maskData.length === imgData.data.length / 4) {
    for (let i = 0; i < maskData.length; i++) {
      imgData.data[i * 4 + 3] = maskData[i];
    }
  } else {
    // Fallback: assume mask is rgba; take alpha or red.
    for (let i = 0; i < imgData.data.length / 4; i++) {
      imgData.data[i * 4 + 3] = maskData[i * (maskData.length / (imgData.data.length / 4))] || 0;
    }
  }
  outCtx.putImageData(imgData, 0, 0);
  return out;
}

/**
 * Compose final ID photo: target preset size, fill bg color, fit segmented person centered.
 */
export function composeIdPhoto(
  segmentedCanvas: HTMLCanvasElement,
  targetWidthPx: number,
  targetHeightPx: number,
  bgColor: string
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = targetWidthPx;
  out.height = targetHeightPx;
  const ctx = out.getContext('2d')!;

  // Fill background.
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, targetWidthPx, targetHeightPx);

  // Compute scale to fit the segmented image to the target while preserving aspect.
  // For ID photos, we typically want the subject filling most of the frame.
  const srcW = segmentedCanvas.width;
  const srcH = segmentedCanvas.height;
  const srcAspect = srcW / srcH;
  const targetAspect = targetWidthPx / targetHeightPx;

  let drawW: number, drawH: number;
  if (srcAspect > targetAspect) {
    // Source wider than target — fit height, crop width.
    drawH = targetHeightPx;
    drawW = Math.round(drawH * srcAspect);
  } else {
    // Source taller or equal — fit width, crop height.
    drawW = targetWidthPx;
    drawH = Math.round(drawW / srcAspect);
  }
  const dx = Math.round((targetWidthPx - drawW) / 2);
  const dy = Math.round((targetHeightPx - drawH) / 2);
  ctx.drawImage(segmentedCanvas, dx, dy, drawW, drawH);

  return out;
}

/** Trigger PNG download of a canvas. */
export function downloadCanvasAsPng(canvas: HTMLCanvasElement, filename: string): void {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
}
