# Shomei Photo

ブラウザ完結・サーバー送信ゼロの証明写真メーカー。

[![Deploy with Cloudflare Pages](https://img.shields.io/badge/Cloudflare-Pages-orange)](https://pages.cloudflare.com/) [![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

## 何をしているか

- Vite + バニラ TypeScript
- `@huggingface/transformers` (v4, Apache 2.0) で `Xenova/rmbg-1.4` ONNX モデルをブラウザ内推論
- Canvas API で背景合成 + サイズプリセット (300 DPI)
- 入力画像は外部サーバーに一切送信されない (モデル DL のみ HuggingFace から)

## 機能

1. 画像アップロード (DnD / ファイル選択 / カメラ撮影)
2. AI 背景除去 (初回 ~44MB モデル DL、以降ブラウザキャッシュ)
3. 背景色 10 プリセット (白 / 薄ピンク / 水色 / 薄緑 / 薄グレー / ベージュ / クリーム / 薄黄 / 薄紫 / 黒)
4. サイズプリセット (履歴書 / マイナンバー / パスポート / 運転免許 / カスタム)
5. PNG ダウンロード
6. 印刷ガイド (コンビニプリント手順込み)

## 開発

```bash
npm install
npm run dev      # localhost:5173
npm run build    # → dist/
npm run preview  # 本番ビルドをローカル確認
```

## デプロイ (Cloudflare Pages)

### Option A: wrangler CLI
```bash
npx wrangler pages deploy dist --project-name shomei-photo
```
(Cloudflare アカウントの API token 必要)

### Option B: GitHub 経由
1. このリポジトリを GitHub に push
2. Cloudflare Pages ダッシュボードで該当 repo を connect
3. Build command: `npm run build`、Output dir: `dist`

### Option C: 手動アップロード
1. `npm run build` で `dist/` 生成
2. Cloudflare Pages ダッシュボード → Create Project → Upload assets → `dist/` フォルダごとドラッグ

## ビルドサイズ

- HTML: 0.5 KB
- CSS: 4 KB (gzip 1.4 KB)
- App JS: 530 KB (gzip 154 KB)
- ONNX Runtime WASM: 23.5 MB (gzip 5.8 MB) — ONNX 推論ランタイム、初回 DL のみ
- 推論モデル (RMBG-1.4): ~44 MB (HuggingFace CDN から DL、ブラウザキャッシュ)

合計初回 DL: ~30-80 MB (回線次第)、2 回目以降はキャッシュで瞬時。

## ライセンス

MIT (本リポジトリのコード)。依存ライブラリ:
- `@huggingface/transformers`: Apache 2.0
- `Xenova/rmbg-1.4` (ONNX): Apache 2.0 (元の RMBG-1.4 は briaai / non-commercial だが、Xenova export は商用可)
- Vite / TypeScript: MIT
