#!/usr/bin/env python3
# 叶隙主屏图标：纸底 + 缩小后的叶隙图案 + 只留中文「叶隙」
# 依赖：Pillow、numpy；字体 Noto Serif CJK SC
# 用法：python3 build-icons.py
#   → 在上一级目录生成 icons/（5 个尺寸）和 source/icon-master-1024.png
# 图案来源：优先用仓库根目录的 icon-512.png，不存在时用同目录的 mark-source.png。
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
REPO_ICON = os.path.join(OUT, '..', '..', '..', 'icon-512.png')
SRC = REPO_ICON if os.path.exists(REPO_ICON) else os.path.join(HERE, 'mark-source.png')

FONT_CANDIDATES = [
    '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc',
    '/System/Library/Fonts/Supplemental/Songti.ttc',
]
FONT = next(p for p in FONT_CANDIDATES if os.path.exists(p))
FONT_INDEX = 2 if 'NotoSerifCJK' in FONT else 0

PAPER = (250, 247, 240)     # 沿用现行图标底纸，没换色
INK = (58, 52, 42)          # 墨色
INK_ALPHA = int(255 * 0.94)

MARK_SCALE = 0.55           # 图案缩到现在的 55%
TEXT_SIZE = 120             # 512 画布下的字号
TRACKING = 6                # 字距
GAP = 28                    # 图案与中文的间距
SS = 4                      # 大图超采样倍数


def load_mark():
    im = Image.open(SRC).convert('RGB')
    arr = np.array(im).astype(int)
    m = np.abs(arr - np.array(PAPER)).sum(2) > 40
    ys, xs = np.where(m)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    crop = im.crop(box)
    mask = Image.fromarray((m[box[1]:box[3], box[0]:box[2]] * 255).astype('uint8'), 'L')
    return crop, mask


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
    smooth：按图案宽度比例的平滑半径，用来在小尺寸上去掉锯齿边。"""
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


def text_layer(canvas):
    font = ImageFont.truetype(FONT, int(round(TEXT_SIZE * canvas / 512)), index=FONT_INDEX)
    track = TRACKING * canvas / 512
    layer = Image.new('RGBA', (canvas, canvas), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    text = '叶隙'
    total = sum(font.getlength(c) for c in text) + track * (len(text) - 1)
    x = (canvas - total) / 2
    asc, desc = font.getmetrics()
    y = (canvas - (asc + desc)) / 2
    for ch in text:
        d.text((x, y), ch, font=font, fill=INK + (INK_ALPHA,))
        x += font.getlength(ch) + track
    return layer, layer.split()[3].getbbox()


def compose(size, out_path):
    """纸底 + 图案 + 中文名。"""
    canvas = size * SS
    u = canvas / 512
    img = Image.new('RGBA', (canvas, canvas), PAPER + (255,))
    mark = render_mark(int(round(280 * MARK_SCALE * u)))
    layer, tb = text_layer(canvas)
    gap = GAP * u
    th = tb[3] - tb[1]
    top = (canvas - (mark.size[1] + gap + th)) / 2 - 4 * u
    img.alpha_composite(mark, (int(round((canvas - mark.size[0]) / 2)), int(round(top))))
    img.alpha_composite(layer, (int(round((canvas - (tb[2] - tb[0])) / 2 - tb[0])),
                                int(round(top + mark.size[1] + gap - tb[1]))))
    img.convert('RGB').resize((size, size), Image.LANCZOS).save(out_path)


def compose_small(size, out_path, frac=0.70, smooth=0.012, slit=0.095):
    """小尺寸只留图案、不放中文；图案放到可辨识的大小，缝隙保底，边缘去掉锯齿。"""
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
