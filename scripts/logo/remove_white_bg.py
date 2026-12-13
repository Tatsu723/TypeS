"""白い背景のロゴ画像から背景を抜いて、透明な PNG にする。

    python3 scripts/logo/remove_white_bg.py 入力.png 出力.png

- ほぼ真っ白（RGB すべて 241 以上）で、ある程度広い（400px 以上）ひとかたまりを背景とみなす。
  文字の穴（g・e・S の内側など）も、広い白なら背景として抜く。木の明るい縁のような細い白は残る。
- 背景に接する輪郭の数ピクセルだけ、白からの離れ具合で半透明にし、白をにじませないよう色を戻す（アンチエイリアス）。
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

src, out = sys.argv[1], sys.argv[2]
rgb = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
d = 255 - rgb.min(axis=2)  # 白からの離れ具合（0＝真っ白）

near_white = d < 14
labels, n = ndimage.label(near_white)
sizes = ndimage.sum(near_white, labels, index=np.arange(1, n + 1))
background = np.isin(labels, np.nonzero(sizes >= 400)[0] + 1)

dist = ndimage.distance_transform_edt(~background)
alpha = np.ones(d.shape, np.float32)
band = (dist > 0) & (dist <= 4)
alpha[band] = np.clip((d[band] - 6) / 45, 0, 1)
alpha[background] = 0

# 半透明の画素は、白と混ざる前の色に戻す（c = a*f + (1-a)*255 → f）
a3 = alpha[..., None]
fg = np.where(a3 > 0.01, (rgb - (1 - a3) * 255) / np.maximum(a3, 0.01), rgb)
out_img = np.concatenate([np.clip(fg, 0, 255), alpha[..., None] * 255], axis=2).round().astype(np.uint8)
Image.fromarray(out_img, 'RGBA').save(out)
print('saved', out, 'background components', int((sizes >= 400).sum()))
