"""
TSugite のロゴから、サイトで使う画像を書き出す。

元の画像は 2 つ（どちらも背景が透明な PNG）。
- scripts/logo/tsugite-source.png      … 木のピースを継ぎ手で組んだ「TSugite」の文字。T と S の一部を青いペンキで塗ったもの（広い所で使う）
- scripts/logo/tsugite-mark-source.png … 立体の木の「TS」のマーク。同じく一部を青いペンキで塗ったもの（幅の狭い所で使う）
元の画像が白い背景のときは、先に `python3 scripts/logo/remove_white_bg.py 入力.png 出力.png` で背景を抜く。
ロゴを差し替えるときは、これらを置き換えてから `python3 scripts/logo/generate.py` を実行する（Pillow が必要）。

書き出すもの
- src/assets/logo/tsugite.webp       … LP の大きいロゴ（幅 1200px。表示は最大 480px 程度）
- src/assets/logo/tsugite-mark.webp  … ヘッダーのマーク（高さ 96px。表示は高さ 28〜32px）
- public/logo.png                    … ロゴ全体（README や資料用。背景透明）
- public/logo-mark.png               … マーク（README や資料用。背景透明）
- public/favicon.png                 … ファビコン（マーク、64px）
- public/apple-touch-icon.png        … ホーム画面のアイコン（白い背景にマーク、180px）
- public/og-image.png                … SNS で共有したときの画像（白い台紙にロゴ全体、1200×630）

画像のサイズ（width / height）は src/app/Logo.tsx の LOGO_SIZE にも書いてあるので、
元の画像の縦横比が変わったら、出力に表示される値で書き換える。
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'scripts/logo/tsugite-source.png'
MARK_SOURCE = ROOT / 'scripts/logo/tsugite-mark-source.png'

src = Image.open(SOURCE).convert('RGBA')

# 文字のまわりの完全に透明な部分を切り落とす（ほぼ透明な画素は無視する）
PAD = 4


def trimmed(img: Image.Image) -> Image.Image:
    left, top, right, bottom = img.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox()
    return img.crop((left - PAD, top - PAD, right + PAD, bottom + PAD))


logo = trimmed(src)
mark = trimmed(Image.open(MARK_SOURCE).convert('RGBA'))
print('logo size', logo.size, 'mark size', mark.size)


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
small = resized(mark, height=96)
small.save(assets / 'tsugite-mark.webp', quality=90, method=6)
print('tsugite.webp', large.size, 'tsugite-mark.webp', small.size)

large.save(ROOT / 'public/logo.png')
resized(mark, width=600).save(ROOT / 'public/logo-mark.png')


def square(img: Image.Image, size: int, margin: float, background: tuple[int, int, int, int]) -> Image.Image:
    inner = round(size * (1 - 2 * margin))
    fitted = img.copy()
    fitted.thumbnail((inner, inner), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), background)
    canvas.alpha_composite(fitted, ((size - fitted.width) // 2, (size - fitted.height) // 2))
    return canvas


square(mark, 64, 0.0, (0, 0, 0, 0)).save(ROOT / 'public/favicon.png')
square(mark, 180, 0.1, (255, 255, 255, 255)).convert('RGB').save(ROOT / 'public/apple-touch-icon.png')

og = Image.new('RGBA', (1200, 630), (255, 255, 255, 255))
og_logo = resized(logo, width=1000)
og.alpha_composite(og_logo, ((1200 - og_logo.width) // 2, (630 - og_logo.height) // 2))
og.convert('RGB').save(ROOT / 'public/og-image.png')
print('done')
