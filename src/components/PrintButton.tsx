"use client";

// フィードバックをPDF化するボタン。
// ブラウザの印刷ダイアログ（「PDFに保存」）を利用し、印刷用CSS（@media print）で
// ナビ等を隠した整形済みレイアウトを出力する。日本語フォントもそのまま反映される。
export function PrintButton({ label = "PDFでダウンロード" }: { label?: string }) {
  return (
    <button onClick={() => window.print()} className="btn-primary no-print">
      <span>⬇</span> {label}
    </button>
  );
}
