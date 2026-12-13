/**
 * TSugite のロゴ（木の継ぎ手で組んだ「TSugite」の文字。先頭の T の上だけが TypeScript の青）。
 * 名前の文字も入ったロゴなので、ヘッダーと LP ではこの画像だけで名前を表す。
 *
 * 画像は scripts/logo/generate.py で scripts/logo/tsugite-source.png から書き出す。
 * - variant="header"：ヘッダー用の小さい画像
 * - variant="hero"  ：LP の見出し用の大きい画像
 */
import logoLarge from '../assets/logo/tsugite.webp';
import logoSmall from '../assets/logo/tsugite-sm.webp';

/** 書き出した画像の大きさ（縦横比を保つため、img の width / height に入れる） */
const LOGO_SIZE = {
  header: { src: logoSmall, width: 269, height: 72 },
  hero: { src: logoLarge, width: 1200, height: 321 },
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
