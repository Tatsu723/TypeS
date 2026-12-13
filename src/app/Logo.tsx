/**
 * TSugite のロゴ。広い所と幅の狭い所で、2 種類の画像を使い分ける。
 * - variant="hero"  ：木のピースを継ぎ手で組み、一部を青いペンキで塗った「TSugite」の文字（LP の見出し）
 * - variant="header"：一部を青いペンキで塗った木の「TS」のマーク（ヘッダーなど幅の狭い所）
 *
 * 画像は scripts/logo/generate.py で scripts/logo/ の元画像から書き出す。
 */
import logoLarge from '../assets/logo/tsugite.webp';
import logoMark from '../assets/logo/tsugite-mark.webp';

/** 書き出した画像の大きさ（縦横比を保つため、img の width / height に入れる） */
const LOGO_SIZE = {
  header: { src: logoMark, width: 151, height: 96 },
  hero: { src: logoLarge, width: 1200, height: 281 },
} as const;

export function Logo({ variant, className }: { variant: 'header' | 'hero'; className?: string }) {
  const { src, width, height } = LOGO_SIZE[variant];
  return (
    <img
      src={src}
      alt="TSugite"
      width={width}
      height={height}
      className={className}
      decoding="async"
      fetchPriority={variant === 'hero' ? 'high' : undefined}
      draggable={false}
    />
  );
}
