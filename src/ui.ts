// Minimal DOM helpers for shoumei-poc (no framework, vanilla TS).

import { COLOR_PRESETS, SIZE_PRESETS, type SizePreset } from './presets';

export function renderShell(root: HTMLElement) {
  root.innerHTML = `
    <header class="app-header">
      <h1>Shoumei Photo POC</h1>
      <p class="tagline">ブラウザ完結・サーバー送信ゼロの証明写真メーカー (技術検証 MVP)</p>
    </header>

    <main class="app-main">
      <section class="card" id="upload-section">
        <h2>1. 画像をアップロード</h2>
        <div id="drop-zone" class="drop-zone">
          <p class="drop-hint">ここに画像をドラッグ&ドロップ<br>または下のボタンから選択</p>
          <div class="upload-buttons">
            <label class="btn">
              📁 ファイルから選択
              <input type="file" id="file-input" accept="image/*" hidden>
            </label>
            <label class="btn">
              📷 カメラで撮影
              <input type="file" id="camera-input" accept="image/*" capture="user" hidden>
            </label>
          </div>
        </div>
      </section>

      <section class="card" id="processing-section" hidden>
        <h2>2. 処理中...</h2>
        <div id="progress-text">準備中</div>
        <div class="progress-bar"><div id="progress-bar-fill" class="progress-bar-fill"></div></div>
      </section>

      <section class="card" id="preview-section" hidden>
        <h2>3. プレビュー</h2>
        <div class="preview-wrap">
          <canvas id="preview-canvas"></canvas>
        </div>
        <p class="preview-note" id="preview-note"></p>
      </section>

      <section class="card" id="bg-section" hidden>
        <h2>4. 背景色</h2>
        <div class="color-grid" id="color-grid"></div>
      </section>

      <section class="card" id="size-section" hidden>
        <h2>5. サイズ</h2>
        <div class="size-grid" id="size-grid"></div>
        <div class="custom-size">
          <label>カスタム (mm):</label>
          <input type="number" id="custom-w" min="10" max="200" step="1" placeholder="幅" value="35">
          <span>×</span>
          <input type="number" id="custom-h" min="10" max="200" step="1" placeholder="高さ" value="45">
          <button class="btn-small" id="apply-custom">適用</button>
        </div>
      </section>

      <section class="card" id="download-section" hidden>
        <h2>6. ダウンロード / 印刷</h2>
        <button class="btn primary" id="download-btn">📥 PNG をダウンロード</button>
        <button class="btn" id="print-guide-btn">📄 印刷ガイドを表示</button>
      </section>
    </main>

    <div id="modal-backdrop" class="modal-backdrop" hidden>
      <div class="modal">
        <button class="modal-close" id="modal-close">&times;</button>
        <div id="modal-content"></div>
      </div>
    </div>

    <footer class="app-footer">
      <p>すべての処理はあなたのブラウザ内で完結します — 画像は外部サーバーに送信されません。</p>
      <p><small>RMBG-1.4 (Apache 2.0) / @huggingface/transformers</small></p>
    </footer>
  `;
}

export function renderColorGrid(container: HTMLElement, onSelect: (hex: string) => void, currentHex: string) {
  container.innerHTML = '';
  COLOR_PRESETS.forEach((c) => {
    const btn = document.createElement('button');
    btn.className = 'color-swatch' + (c.hex === currentHex ? ' active' : '');
    btn.style.backgroundColor = c.hex;
    btn.title = c.name;
    btn.setAttribute('aria-label', c.name);
    btn.addEventListener('click', () => onSelect(c.hex));
    container.appendChild(btn);
  });
}

export function renderSizeGrid(
  container: HTMLElement,
  onSelect: (preset: SizePreset) => void,
  currentId: string | null
) {
  container.innerHTML = '';
  SIZE_PRESETS.forEach((s) => {
    const btn = document.createElement('button');
    btn.className = 'size-btn' + (s.id === currentId ? ' active' : '');
    btn.innerHTML = `<strong>${s.name}</strong><br><small>${s.widthMm}×${s.heightMm}mm</small>`;
    btn.addEventListener('click', () => onSelect(s));
    container.appendChild(btn);
  });
}

export function showSection(id: string) {
  const el = document.getElementById(id);
  if (el) el.hidden = false;
}

export function hideSection(id: string) {
  const el = document.getElementById(id);
  if (el) el.hidden = true;
}

export function setProgress(text: string, percent: number) {
  const t = document.getElementById('progress-text');
  const f = document.getElementById('progress-bar-fill') as HTMLElement | null;
  if (t) t.textContent = text;
  if (f) f.style.width = `${Math.max(0, Math.min(100, percent))}%`;
}

export function openModal(html: string) {
  const c = document.getElementById('modal-content');
  const b = document.getElementById('modal-backdrop');
  if (c) c.innerHTML = html;
  if (b) b.hidden = false;
}

export function closeModal() {
  const b = document.getElementById('modal-backdrop');
  if (b) b.hidden = true;
}
