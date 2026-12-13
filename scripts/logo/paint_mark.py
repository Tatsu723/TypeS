"""TS のマークを「木にペンキで部分的に青を塗った」デザインに塗り替える（「TSugite」の文字ロゴと同じ塗り方）。

    python3 scripts/logo/paint_mark.py [元画像] [出力] [乱数の種]

元画像は scripts/logo/tsugite-mark-unpainted.png（青い T と木の S）、出力は scripts/logo/tsugite-mark-source.png。
そのあと generate.py を実行すると、ヘッダー・ファビコンなどの画像が書き出される。

- T と S の画素を色で分け（青みが勝つ＝T、赤みが勝つ＝S）、S を青にするときは明るさの順位で T の青に対応させる。
  T を木にするときは、S の平らな前面の木目を敷き詰めて、明るさだけ T の陰影に合わせる。陰影と立体感は元の画像のまま。
- ペンキの範囲は、刷毛のかすれ（横向きの筋）が出るように、行ごとのゆらぎと横長のノイズで決める。
- 座標（T の柱・S の上の棒の位置など）は元画像に合わせて直書きしているので、元画像を変えたら合わせて直す。
"""
import sys

import numpy as np
from PIL import Image, ImageFilter

from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = sys.argv[1] if len(sys.argv) > 1 else str(HERE / 'tsugite-mark-unpainted.png')
OUT = sys.argv[2] if len(sys.argv) > 2 else str(HERE / 'tsugite-mark-source.png')
SEED = int(sys.argv[3]) if len(sys.argv) > 3 else 7
rng = np.random.default_rng(SEED)

im = np.asarray(Image.open(SRC).convert('RGBA')).astype(np.float32)
H, W = im.shape[:2]
r, g, b, a = (im[..., i] for i in range(4))
L = 0.299 * r + 0.587 * g + 0.114 * b
opaque = a > 0
is_t = opaque & (b > r + 8)  # 木は必ず赤みのほうが強いので、青みが勝つ画素は T（影の暗い紺も含む）
is_s = opaque & ~is_t


def remap(src_mask, ref_mask):
    """src の画素を、明るさの順位が同じ ref の色に置き換えた RGB を返す。"""
    ref_L = L[ref_mask]
    ref_rgb = im[..., :3][ref_mask]
    order = np.argsort(ref_L)
    ref_L, ref_rgb = ref_L[order], ref_rgb[order]
    # 明るさごとの平均色（256 段階）を ref の順位で引けるようにする
    qs = np.linspace(0, 1, 512)
    ref_q = np.quantile(ref_L, qs)
    lut = np.stack([np.interp(ref_q, ref_L, ref_rgb[:, c]) for c in range(3)], axis=1)
    src_L = L[src_mask]
    ranks = np.searchsorted(np.sort(src_L), src_L) / max(len(src_L) - 1, 1)
    idx = np.clip((ranks * (len(qs) - 1)).round().astype(int), 0, len(qs) - 1)
    out = im[..., :3].copy()
    out[src_mask] = lut[idx]
    return out


from scipy.ndimage import gaussian_filter


def blur(arr, radius):
    return gaussian_filter(arr.astype(np.float32), radius)


def masked_blur(arr, mask, radius):
    """mask の内側だけで平均をとるぼかし（外の色が混ざらない）。"""
    m = mask.astype(np.float32)
    return blur(arr * m, radius) / np.maximum(blur(m, radius), 1e-3)


# T を木にする：S の平らな前面（下の棒）の木の画素を敷き詰め、明るさだけ T の陰影（面ごとの明暗）に合わせる
gx0, gy0, gx1, gy1 = 760, 750, 1150, 845
patch = im[gy0:gy1, gx0:gx1, :3]
patch_L = L[gy0:gy1, gx0:gx1]
patch_norm = patch / np.maximum(blur(patch_L, 25), 1)[..., None]  # 木目の模様だけ（明るさ 1 前後）
reps = (H // patch.shape[0] + 1, W // patch.shape[1] + 1)
tex = np.tile(patch_norm, (reps[0], reps[1], 1))[:H, :W]
t_face = masked_blur(L, is_t, 5)
# 継ぎ目や角の暗い線（周りより 12 以上暗い所）だけは残す。青い板の細かい傷は消える
t_shade = t_face + np.minimum(L - t_face + 12, 0) * 1.2
ref_t = np.median(t_face[560:840, 500:620][is_t[560:840, 500:620]])
ref_s = np.median(blur(patch_L, 25))
factor = np.clip(t_shade / ref_t, 0.08, 1.12)  # 縁のハイライトが白く飛ばないよう上限を付ける
t_as_wood = np.clip(tex * (factor * ref_s)[..., None], 0, 255)
s_as_blue = remap(is_s, is_t)


def streak_noise(sx, sy, amp=1.0):
    """横に長い筋のノイズ（-1〜1）。sx, sy は 1 マスの大きさ（px）。"""
    small = rng.uniform(0, 255, (max(H // sy, 2), max(W // sx, 2))).astype(np.uint8)
    big = Image.fromarray(small).resize((W, H), Image.BICUBIC)
    return (np.asarray(big).astype(np.float32) / 127.5 - 1.0) * amp


def row_jitter(scale, smooth=3):
    """行ごとのゆらぎ（px）。刷毛の毛先がそろわない感じを出す。"""
    j = rng.normal(0, 1, H)
    k = np.ones(smooth) / smooth
    j = np.convolve(j, k, mode='same')
    return j * scale


ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
fine = streak_noise(70, 3)  # かすれの筋（横に長い）
coarse = streak_noise(160, 14)  # 大きなムラ

# --- T：上はすべて青。柱の下の方だけ、右下から木の地が出る（境目は右上→左下の斜め） ---
stem_top, stem_bottom = 560.0, 840.0
x_left, x_right = 491.0, 760.0
t_prog = np.clip((ys - stem_top) / (stem_bottom - stem_top), 0, 1)
t_edge = x_right - (x_right - x_left + 40) * t_prog ** 1.15 + row_jitter(10, 9)[:, None] + coarse * 22
t_paint = (t_edge - xs) / 34 + fine * 1.0 > 0
t_paint |= ys < stem_top  # 上の棒と柱の上半分は塗りつぶす

# --- S：上の棒の右端だけ青（境目はほぼ縦。左側に毛先の筋が伸びる） ---
bar_bottom = 497.0
s_edge = 1085 + (ys - 274) * 0.18 + row_jitter(12, 9)[:, None] + coarse * 26
s_paint = ((xs - s_edge) / 34 + fine * 1.0 > 0) & (ys < bar_bottom)

paint = np.where(is_t, t_paint, np.where(is_s, s_paint, False))
mask = np.asarray(Image.fromarray((paint * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))).astype(np.float32) / 255

blue_rgb = np.where(is_t[..., None], im[..., :3], s_as_blue)
wood_rgb = np.where(is_t[..., None], t_as_wood, im[..., :3])
# ペンキの縁はわずかに暗く（塗膜の厚み）
edge = np.abs(np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES)).astype(np.float32)) / 255
blue_rgb = blue_rgb * (1 - 0.12 * edge[..., None])
rgb = blue_rgb * mask[..., None] + wood_rgb * (1 - mask[..., None])
out = np.concatenate([np.clip(rgb, 0, 255), a[..., None]], axis=2).astype(np.uint8)
Image.fromarray(out, 'RGBA').save(OUT)
print('saved', OUT)
