"""
TSugite のロゴ（木の継ぎ手で組んだ「TSugite」の文字）から、サイトで使う画像を書き出す。

元の画像は scripts/logo/tsugite-source.png（背景が透明な PNG）。ロゴを差し替えるときは、
この画像を置き換えてから `python3 scripts/logo/generate.py` を実行する（Pillow が必要）。

書き出すもの
- src/assets/logo/tsugite.webp     … LP の大きいロゴ（幅 1200px。表示は最大 600px 程度）
- src/assets/logo/tsugite-sm.webp  … ヘッダーの小さいロゴ（高さ 72px。表示は高さ 28〜32px）
- public/logo.png                  … ロゴ全体（README や資料用。背景透明）
- public/favicon.png               … ファビコン（「TS」の部分だけを正方形に切り出したもの、64px）
- public/apple-touch-icon.png      … ホーム画面のアイコン（白い背景に「TS」、180px）
- public/og-image.png              … SNS で共有したときの画像（白い台紙にロゴ全体、1200×630）

画像のサイズ（width / height）は src/app/Logo.tsx の LOGO_SIZE にも書いてあるので、
元の画像の縦横比が変わったら、出力に表示される値で書き換える。
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'scripts/logo/tsugite-source.png'

src = Image.open(SOURCE).convert('RGBA')

# 文字のまわりの完全に透明な部分を切り落とす（ほぼ透明な画素は無視する）
alpha = src.getchannel('A')
left, top, right, bottom = alpha.point(lambda v: 255 if v > 5 else 0).getbbox()
PAD = 4
logo = src.crop((left - PAD, top - PAD, right + PAD, bottom + PAD))
print('logo size', logo.size)


def resized(img: Image.Image, width: int | None = None, height: int | None = None) -> Image.Image:
    w, h = img.size
    if width is None:
        width = round(w * height / h)
    if height is None:
        height = round(h * width / w)
    return img.resize((width, height), Image.LANCZOS)


assets = ROOT / 'src/assets/logo'
assets.mkdir(parents=True, exist_ok=True)
large = resized(logo, width=1200)
large.save(assets / 'tsugite.webp', quality=88, method=6)
small = resized(logo, height=72)
small.save(assets / 'tsugite-sm.webp', quality=90, method=6)
print('tsugite.webp', large.size, 'tsugite-sm.webp', small.size)

large.save(ROOT / 'public/logo.png')

# 「TS」の部分。S の右には u がくっついているので、u にあたる部分（S の上の棒より下）を消してから切り出す
ts = src.crop((left, top, 668, 600)).copy()
U_LEFT, U_TOP = 636 - left, 362 - top
px = ts.load()
for x in range(U_LEFT, ts.width):
    for y in range(U_TOP, ts.height):
        px[x, y] = (0, 0, 0, 0)
ts = ts.crop(ts.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox())


def square(img: Image.Image, size: int, margin: float, background: tuple[int, int, int, int]) -> Image.Image:
    inner = round(size * (1 - 2 * margin))
    fitted = img.copy()
    fitted.thumbnail((inner, inner), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), background)
    canvas.alpha_composite(fitted, ((size - fitted.width) // 2, (size - fitted.height) // 2))
    return canvas


square(ts, 64, 0.02, (0, 0, 0, 0)).save(ROOT / 'public/favicon.png')
square(ts, 180, 0.12, (255, 255, 255, 255)).convert('RGB').save(ROOT / 'public/apple-touch-icon.png')

og = Image.new('RGBA', (1200, 630), (255, 255, 255, 255))
og_logo = resized(logo, width=1000)
og.alpha_composite(og_logo, ((1200 - og_logo.width) // 2, (630 - og_logo.height) // 2))
og.convert('RGB').save(ROOT / 'public/og-image.png')
print('done')
