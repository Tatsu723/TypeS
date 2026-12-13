"""
TSugite のロゴ（案 W1：ジェネリクス × 蜘蛛の巣）の画像を書き出す。

    python3 scripts/logo/generate.py

- public/favicon.svg        … 小サイズ用（< > と TS のみ）。ライト／ダークで色が切り替わる
- public/favicon.png        … 上の PNG 版（SVG に対応していないブラウザ向け）
- public/apple-touch-icon.png … ホーム画面のアイコン（白い背景に、巣のある大きいロゴ）
- public/logo.svg           … 巣のある大きいロゴ（README や資料用）

画面の中のロゴは src/app/Logo.tsx（同じ形を CSS の色で描く）。形を変えたら両方を直す。
"""
import math
from pathlib import Path

import cairosvg

ROOT = Path(__file__).resolve().parents[2]
LIGHT = {'main': '#3178C6', 'fold': '#9CC3EC'}
DARK = {'main': '#62B4FF', 'fold': '#2B4A6B'}

# TS の文字（参考ロゴを測って起こした形。字の座標 3..106 × 4..114）
GLYPH_LINES = ('M12 4 L3 4 L3 31 L31 31 L31 114 L40 114 L40 23 L12 23 L12 12 L98 12 L98 47 L106 47 L106 4 Z '
               'M98 67 L98 75 L106 83 L106 59 L59 59 L59 31 L79 31 L79 47 L87 47 L87 23 L50 23 L50 67 Z '
               'M50 78 L50 114 L78 114 L72 108 L74 106 L59 106 L59 78 Z')
GLYPH_FOLD = 'M98 75 L106 83 L106 86 L78 114 L72 108 L79 101 L79 86 L98 86 Z'


def glyph(height, color, fold):
    """512 の枠の中心に、高さ height の TS を置く"""
    s = height / 110
    x0 = 256 - 103 * s / 2
    y0 = 256 - height / 2
    t = f'translate({x0:.2f} {y0:.2f}) scale({s:.5f}) translate(-3 -4)'
    return (f'<g transform="{t}"><path d="{GLYPH_LINES}" fill="{color}" fill-rule="evenodd"/>'
            f'<path d="{GLYPH_FOLD}" fill="{fold}"/></g>')


def brackets(color, w, h, sw, opacity, lx, rx):
    top, bottom = 256 - h / 2, 256 + h / 2
    common = f'stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" opacity="{opacity}"'
    return (f'<path d="M{lx + w} {top} L{lx} 256 L{lx + w} {bottom}" {common}/>'
            f'<path d="M{rx} {top} L{rx + w} 256 L{rx} {bottom}" {common}/>')


def web(color):
    """8 本の放射線と、中心へ少したるむ 3 重の輪"""
    cx = cy = 256
    out = []
    angles = [math.radians(-90 + 45 * i) for i in range(8)]
    for a in angles:
        out.append(f'<path d="M{cx + 150 * math.cos(a):.0f} {cy + 150 * math.sin(a):.0f} '
                   f'L{cx + 248 * math.cos(a):.0f} {cy + 248 * math.sin(a):.0f}" '
                   f'stroke="{color}" stroke-width="6" stroke-linecap="round" opacity="0.55"/>')
    for r in (166, 206, 240):
        pts = [(cx + r * math.cos(a), cy + r * math.sin(a)) for a in angles]
        d = f'M{pts[0][0]:.0f} {pts[0][1]:.0f}'
        for i in range(8):
            p, q = pts[i], pts[(i + 1) % 8]
            mx, my = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
            d += f' Q{mx + (cx - mx) * 0.1:.0f} {my + (cy - my) * 0.1:.0f} {q[0]:.0f} {q[1]:.0f}'
        out.append(f'<path d="{d}" stroke="{color}" stroke-width="5" stroke-linejoin="round" opacity="0.42"/>')
    return ''.join(out)


def full_mark(c):
    return web(c['main']) + brackets(c['main'], 36, 88, 14, 0.7, 138, 338) + glyph(136, c['main'], c['fold'])


def small_mark(c):
    return brackets(c['main'], 42, 100, 22, 0.85, 118, 352) + glyph(156, c['main'], c['fold'])


def svg(body, view='0 0 512 512', size=512, extra=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="{view}" fill="none">'
            f'{extra}{body}</svg>')


SMALL_VIEW = '106 106 300 300'

# ファビコン（SVG）：OS のダークモードに合わせて色を切り替える
fav_body = small_mark({'main': 'var(--m)', 'fold': 'var(--f)'})
fav_style = ('<style>svg{--m:#3178C6;--f:#9CC3EC}'
             '@media (prefers-color-scheme: dark){svg{--m:#62B4FF;--f:#2B4A6B}}</style>')
(ROOT / 'public/favicon.svg').write_text(svg(fav_body, SMALL_VIEW, 300, fav_style) + '\n')
cairosvg.svg2png(bytestring=svg(small_mark(LIGHT), SMALL_VIEW, 300).encode(),
                 write_to=str(ROOT / 'public/favicon.png'), output_width=64, output_height=64)

# ホーム画面のアイコン：iOS は透過部分を黒くするので、白い背景に余白をとって置く
icon = svg(f'<rect x="-40" y="-40" width="592" height="592" fill="#FFFFFF"/>{full_mark(LIGHT)}', '-40 -40 592 592', 592)
cairosvg.svg2png(bytestring=icon.encode(), write_to=str(ROOT / 'public/apple-touch-icon.png'),
                 output_width=180, output_height=180)

(ROOT / 'public/logo.svg').write_text(svg(full_mark(LIGHT)) + '\n')
print('ok')
