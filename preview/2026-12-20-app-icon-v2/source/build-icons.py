#!/usr/bin/env python3
# 叶隙主屏图标：纸底 + 缩小后的叶隙图案（不放中文、不放英文）
# 依赖：Pillow、numpy；字体/系统字体只在对照图脚本里用
# 用法：python3 build-icons.py
#   → 上一级目录生成 icons/（5 个尺寸）和 source/icon-master-1024.png
# 图案来源：优先用仓库根目录的 icon-512.png，不存在时用同目录的 mark-source.png。
import os
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
REPO_ICON = os.path.join(OUT, '..', '..', '..', 'icon-512.png')
SRC = REPO_ICON if os.path.exists(REPO_ICON) else os.path.join(HERE, 'mark-source.png')

PAPER = (250, 247, 240)     # 沿用现行图标底纸，没换色
MARK_SCALE = 0.55           # 图案缩到现在的 55%
OPTICAL_LIFT = 1.5          # 视觉中心比几何中心略高一点（按 512 画布计）
SS = 4                      # 大图超采样倍数


def load_mark():
    im = Image.open(SRC).convert('RGB')
    arr = np.array(im).astype(int)
    m = np.abs(arr - np.array(PAPER)).sum(2) > 40
    ys, xs = np.where(m)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    return im.crop(box), Image.fromarray((m[box[1]:box[3], box[0]:box[2]] * 255).astype('uint8'), 'L')


def slit_rows(mask):
    """逐行找出叶隙（图案内部被墨色夹住的纸色缝隙）。"""
    h, w = mask.shape
    rows = []
    for y in range(h):
        runs, s = [], None
        for i, v in enumerate(mask[y]):
            if v and s is None:
                s = i
            if not v and s is not None:
                runs.append((s, i - 1)); s = None
        if s is not None:
            runs.append((s, w - 1))
        if len(runs) >= 2:
            rows.append((y, *runs[-2], *runs[-1]))
    return rows


def render_mark(target_w, slit_min_ratio=0.0, smooth=0.0):
    """图案渲染成 target_w 宽的 RGBA。slit_min_ratio：缝隙最小宽度占图案宽度的比例；
    smooth：按图案宽度比例的平滑半径，小尺寸用来去掉锯齿边。"""
    crop, mask = load_mark()
    w, h = crop.size
    tw, th = target_w, int(round(target_w * h / w))
    rgb = np.array(crop.resize((tw, th), Image.LANCZOS))
    alpha_img = mask.resize((tw, th), Image.LANCZOS)
    if smooth > 0:
        alpha_img = alpha_img.filter(ImageFilter.GaussianBlur(smooth * tw))
        alpha_img = alpha_img.point(lambda v: 255 if v > 120 else 0)
    alpha = np.array(alpha_img).astype(np.float32) / 255.0

    rows = slit_rows(np.array(mask) > 127)
    if rows and slit_min_ratio > 0:
        layer = Image.new('L', (tw, th), 0)
        d = ImageDraw.Draw(layer)
        y0, y1 = rows[0][0], rows[-1][0]
        left, right = [], []
        for y, _, xl_end, xr_start, _ in rows:
            t = (y - y0) / max(1, (y1 - y0))
            cx = (xl_end + xr_start + 1) / 2 / w * tw
            wpx = max((xr_start - xl_end) / w, slit_min_ratio * (0.18 + 0.82 * t)) * tw
            left.append((cx - wpx / 2, y / h * th))
            right.append((cx + wpx / 2, y / h * th))
        d.polygon(left + right[::-1], fill=255)
        slit = np.array(layer.filter(ImageFilter.GaussianBlur(tw * 0.008))).astype(np.float32) / 255
        alpha = np.clip(alpha - slit, 0, 1)

    rgba = np.dstack([rgb, (alpha * 255).astype('uint8')])
    return Image.fromarray(rgba, 'RGBA')


def compose(size, out_path, scale=MARK_SCALE):
    """纸底 + 居中的图案，没有字。"""
    canvas = size * SS
    u = canvas / 512
    img = Image.new('RGBA', (canvas, canvas), PAPER + (255,))
    mark = render_mark(int(round(280 * scale * u)))
    x = (canvas - mark.size[0]) / 2
    y = (canvas - mark.size[1]) / 2 - OPTICAL_LIFT * u
    img.alpha_composite(mark, (int(round(x)), int(round(y))))
    img.convert('RGB').resize((size, size), Image.LANCZOS).save(out_path)


def compose_small(size, out_path, frac=0.70, smooth=0.012, slit=0.095):
    """小尺寸同样只放图案；因为像素太少，图案放到约七成、缝隙保底、边缘去锯齿，
    否则 16px 里只剩一个点。"""
    canvas = size * 16
    img = Image.new('RGBA', (canvas, canvas), PAPER + (255,))
    mark = render_mark(int(round(canvas * frac)), slit_min_ratio=slit, smooth=smooth)
    img.alpha_composite(mark, (int(round((canvas - mark.size[0]) / 2)),
                               int(round((canvas - mark.size[1]) / 2))))
    img.convert('RGB').resize((size, size), Image.LANCZOS).save(out_path)


if __name__ == '__main__':
    icons, srcd = os.path.join(OUT, 'icons'), HERE
    os.makedirs(icons, exist_ok=True)
    compose(512, os.path.join(icons, 'icon-512.png'))
    compose(192, os.path.join(icons, 'icon-192.png'))
    compose(180, os.path.join(icons, 'icon-180.png'))
    compose_small(32, os.path.join(icons, 'favicon-32.png'))
    compose_small(16, os.path.join(icons, 'favicon-16.png'), smooth=0.006, slit=0.07)
    crop, _ = load_mark()
    crop.save(os.path.join(srcd, 'mark-source.png'))
    compose(1024, os.path.join(srcd, 'icon-master-1024.png'))
    print('done →', icons)
