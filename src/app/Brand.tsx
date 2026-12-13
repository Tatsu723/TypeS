/**
 * サイト名「TypeS」（読み：チップス）。
 * Type ＋ TS ＋ Tips を重ねた名前なので、T と S を色で強調して「TS」が浮かぶようにする。
 */
export function TypeSWordmark() {
  return (
    <span className="wordmark" aria-label="TypeS">
      <span className="wordmark-ts" aria-hidden="true">T</span>
      <span aria-hidden="true">ype</span>
      <span className="wordmark-ts" aria-hidden="true">S</span>
    </span>
  );
}
