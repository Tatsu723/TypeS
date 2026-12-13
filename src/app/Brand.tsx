/**
 * サイト名「TSugite」（読み：つぎて）。
 * TS（TypeScript）と「継ぎ手」を重ねた名前なので、先頭の TS を色で強調して TypeScript が浮かぶようにする。
 */
export function TSugiteWordmark() {
  return (
    <span className="wordmark" aria-label="TSugite">
      <span className="wordmark-ts" aria-hidden="true">TS</span>
      <span aria-hidden="true">ugite</span>
    </span>
  );
}
