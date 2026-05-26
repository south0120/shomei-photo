// Color and size presets for shomei-photo.
// All sizes assume 300 DPI for print quality (1 mm = 11.811 px).

export interface ColorPreset {
  name: string;
  hex: string;
}

export const COLOR_PRESETS: ColorPreset[] = [
  { name: '白', hex: '#ffffff' },
  { name: '薄ピンク', hex: '#fde7e9' },
  { name: '水色', hex: '#e0f0ff' },
  { name: '薄緑', hex: '#e0f5e9' },
  { name: '薄グレー', hex: '#f0f0f0' },
  { name: 'ベージュ', hex: '#f5f0e0' },
  { name: 'クリーム', hex: '#fffae5' },
  { name: '薄黄', hex: '#fff8d0' },
  { name: '薄紫', hex: '#ede0ff' },
  { name: '黒', hex: '#000000' },
];

const MM_TO_PX_300DPI = 11.811;

export interface SizePreset {
  id: string;
  name: string;
  widthMm: number;
  heightMm: number;
}

export const SIZE_PRESETS: SizePreset[] = [
  { id: 'rireki', name: '履歴書', widthMm: 30, heightMm: 40 },
  { id: 'mynumber', name: 'マイナンバー', widthMm: 35, heightMm: 45 },
  { id: 'passport', name: 'パスポート', widthMm: 35, heightMm: 45 },
  { id: 'license', name: '運転免許', widthMm: 24, heightMm: 30 },
];

export function mmToPx(mm: number): number {
  return Math.round(mm * MM_TO_PX_300DPI);
}

export function presetToPx(preset: SizePreset): { widthPx: number; heightPx: number } {
  return {
    widthPx: mmToPx(preset.widthMm),
    heightPx: mmToPx(preset.heightMm),
  };
}
