/**
 * TSugite のロゴ（案 W1：ジェネリクス × 蜘蛛の巣）。
 * 中央に参考ロゴを起こした TS の文字、その左右に型引数の < >、まわりに蜘蛛の巣。
 *
 * - variant="small"：< > と TS だけ（ヘッダーなど 48px 未満で使う）
 * - variant="full" ：巣のある大きいロゴ（LP など 48px 以上で使う）
 *
 * 色は CSS 変数 --c-logo / --c-logo-fold（ライト／ダークで切り替わる）。
 * ファビコンなどの画像は scripts/logo/generate.py で同じ形から書き出す。形を変えたら両方を直す。
 */

const GLYPH_LINES =
  'M12 4 L3 4 L3 31 L31 31 L31 114 L40 114 L40 23 L12 23 L12 12 L98 12 L98 47 L106 47 L106 4 Z ' +
  'M98 67 L98 75 L106 83 L106 59 L59 59 L59 31 L79 31 L79 47 L87 47 L87 23 L50 23 L50 67 Z ' +
  'M50 78 L50 114 L78 114 L72 108 L74 106 L59 106 L59 78 Z';
const GLYPH_FOLD = 'M98 75 L106 83 L106 86 L78 114 L72 108 L79 101 L79 86 L98 86 Z';

/** 8 本の放射線と、中心へ少したるむ 3 重の輪 */
const WEB = (() => {
  const c = 256;
  const angles = Array.from({ length: 8 }, (_, i) => ((-90 + 45 * i) * Math.PI) / 180);
  const r = (n: number) => Math.round(n);
  const spokes = angles.map(
    (a) => `M${r(c + 150 * Math.cos(a))} ${r(c + 150 * Math.sin(a))} L${r(c + 248 * Math.cos(a))} ${r(c + 248 * Math.sin(a))}`,
  );
  const rings = [166, 206, 240].map((radius) => {
    const pts = angles.map((a) => [c + radius * Math.cos(a), c + radius * Math.sin(a)]);
    let d = `M${r(pts[0][0])} ${r(pts[0][1])}`;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const mx = (p[0] + q[0]) / 2;
      const my = (p[1] + q[1]) / 2;
      d += ` Q${r(mx + (c - mx) * 0.1)} ${r(my + (c - my) * 0.1)} ${r(q[0])} ${r(q[1])}`;
    });
    return d;
  });
  return { spokes, rings };
})();

function Glyph({ height }: { height: number }) {
  const s = height / 110;
  const x0 = 256 - (103 * s) / 2;
  const y0 = 256 - height / 2;
  return (
    <g transform={`translate(${x0} ${y0}) scale(${s}) translate(-3 -4)`}>
      <path d={GLYPH_LINES} fill="var(--c-logo)" fillRule="evenodd" />
      <path d={GLYPH_FOLD} fill="var(--c-logo-fold)" />
    </g>
  );
}

function Brackets({ w, h, sw, opacity, lx, rx }: { w: number; h: number; sw: number; opacity: number; lx: number; rx: number }) {
  const top = 256 - h / 2;
  const bottom = 256 + h / 2;
  const common = {
    stroke: 'var(--c-logo)',
    strokeWidth: sw,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    opacity,
  };
  return (
    <>
      <path d={`M${lx + w} ${top} L${lx} 256 L${lx + w} ${bottom}`} {...common} />
      <path d={`M${rx} ${top} L${rx + w} 256 L${rx} ${bottom}`} {...common} />
    </>
  );
}

export function LogoMark({ variant = 'small', size, className }: { variant?: 'small' | 'full'; size: number; className?: string }) {
  if (variant === 'small') {
    return (
      <svg className={className} width={size} height={size} viewBox="106 106 300 300" fill="none" aria-hidden="true">
        <Brackets w={42} h={100} sw={22} opacity={0.85} lx={118} rx={352} />
        <Glyph height={156} />
      </svg>
    );
  }
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 512 512" fill="none" aria-hidden="true">
      {WEB.spokes.map((d) => (
        <path key={d} d={d} stroke="var(--c-logo)" strokeWidth={6} strokeLinecap="round" opacity={0.55} />
      ))}
      {WEB.rings.map((d) => (
        <path key={d} d={d} stroke="var(--c-logo)" strokeWidth={5} strokeLinejoin="round" opacity={0.42} />
      ))}
      <Brackets w={36} h={88} sw={14} opacity={0.7} lx={138} rx={338} />
      <Glyph height={136} />
    </svg>
  );
}
