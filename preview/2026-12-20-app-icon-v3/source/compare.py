#!/usr/bin/env python3
# 生成新旧对照图（宽 390pt @3x，手机宽度量）
# 用法：python3 compare.py  → 在上一级目录生成 compare.png
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
OLD = os.path.join(HERE, 'old-icons')
NEW = os.path.join(OUT, 'icons')

W, SS, PAD = 1170, 3, 66
BG = (251, 250, 246)
HAIR = (34, 34, 34, 46)
EDGE = (34, 34, 34, 26)
FONT_R = next(p for p in ['/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc',
                          '/System/Library/Fonts/Supplemental/Songti.ttc'] if os.path.exists(p))
IDX = 2 if 'NotoSerifCJK' in FONT_R else 0


def F(pt):
    return ImageFont.truetype(FONT_R, int(round(pt * SS)), index=IDX)


def tracked(d, xy, s, font, fill, track_pt=0.0):
    x, y = xy
    for ch in s:
        d.text((x, y), ch, font=font, fill=fill)
        x += d.textlength(ch, font=font) + track_pt * SS


def tw(d, s, font, track_pt=0.0):
    return sum(d.textlength(c, font=font) for c in s) + track_pt * SS * max(0, len(s) - 1)


def rounded_mask(size, radius_pt):
    mask = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size * 4 - 1, size * 4 - 1],
                                           radius=radius_pt * SS * 4, fill=255)
    return mask.resize((size, size), Image.LANCZOS)


def build():
    d0 = ImageDraw.Draw(Image.new('RGB', (10, 10)))
    f_sec, f_lab, f_note, f_small = F(12), F(14), F(10.5), F(11)
    parts = []

    # 一 · 主屏实际大小
    sec1 = 46
    y = sec1 + 68
    icon_pt, r_pt, gap = 60, 13.5, 64
    total = icon_pt * SS * 2 + gap * SS
    left = (W - total) / 2
    for i, src in enumerate([os.path.join(OLD, 'icon-180.png'), os.path.join(NEW, 'icon-180.png')]):
        x = int(left + i * (icon_pt * SS + gap * SS))
        im = Image.open(src).convert('RGB').resize((icon_pt * SS, icon_pt * SS), Image.LANCZOS)
        parts.append(('img', im, rounded_mask(icon_pt * SS, r_pt), (x, int(y))))
        parts.append(('edge_r', (x, int(y), x + icon_pt * SS - 1, int(y) + icon_pt * SS - 1), int(r_pt * SS)))
    lab_y = y + icon_pt * SS + 30
    for i, name in enumerate(['现在', '改后']):
        cx = left + icon_pt * SS / 2 + i * (icon_pt * SS + gap * SS)
        parts.append(('text', name, (cx - tw(d0, name, f_lab) / 2, lab_y), f_lab, (34, 34, 34, 160)))
    note_y = lab_y + 54
    note = '60 × 60 pt，与 iPhone 主屏一样大；圆角是系统遮罩。'
    parts.append(('text', note, ((W - tw(d0, note, f_note)) / 2, note_y), f_note, (34, 34, 34, 135)))
    end1 = note_y + 46

    # 二 · 放大细看
    sec2 = end1 + 60
    y = sec2 + 68
    big_pt, big_gap = 150, 56
    total_big = big_pt * SS * 2 + big_gap * SS
    lb = (W - total_big) / 2
    for i, src in enumerate([os.path.join(OLD, 'icon-512.png'), os.path.join(NEW, 'icon-512.png')]):
        x = int(lb + i * (big_pt * SS + big_gap * SS))
        im = Image.open(src).convert('RGB').resize((big_pt * SS, big_pt * SS), Image.LANCZOS)
        parts.append(('img', im, None, (x, int(y))))
        parts.append(('edge', (x, int(y), x + big_pt * SS - 1, int(y) + big_pt * SS - 1)))
    lab2 = y + big_pt * SS + 30
    for i, name in enumerate(['现在', '改后']):
        cx = lb + big_pt * SS / 2 + i * (big_pt * SS + big_gap * SS)
        parts.append(('text', name, (cx - tw(d0, name, f_lab) / 2, lab2), f_lab, (34, 34, 34, 160)))
    note2 = '图案缩到原来的 80%，只留图案，不放字。'
    parts.append(('text', note2, ((W - tw(d0, note2, f_note)) / 2, lab2 + 54), f_note, (34, 34, 34, 135)))
    end2 = lab2 + 54 + 46

    # 三 · 小尺寸
    sec3 = end2 + 76
    y = sec3 + 60
    cols = [
        ('旧 32', os.path.join(OLD, 'favicon-32.png'), 32, 6),
        ('新 32', os.path.join(NEW, 'favicon-32.png'), 32, 6),
        ('旧 16', os.path.join(OLD, 'favicon-16.png'), 16, 12),
        ('新 16', os.path.join(NEW, 'favicon-16.png'), 16, 12),
    ]
    colx = [326, 560, 794, 1028]
    for (name, src, px, z), cx in zip(cols, colx):
        parts.append(('text', name, (cx - tw(d0, name, f_small) / 2, y), f_small, (34, 34, 34, 160)))
    act_y = y + 40
    parts.append(('text', '实际大小', (PAD, act_y + 8), f_small, (34, 34, 34, 125)))
    for (name, src, px, z), cx in zip(cols, colx):
        im = Image.open(src).convert('RGB')
        parts.append(('img', im, None, (int(cx - px / 2), int(act_y + (32 - px) / 2))))
    zoom_y = act_y + 32 + 52
    parts.append(('text', '放大看', (PAD, zoom_y + 84), f_small, (34, 34, 34, 125)))
    for (name, src, px, z), cx in zip(cols, colx):
        size = px * z
        im = Image.open(src).convert('RGB').resize((size, size), Image.NEAREST)
        parts.append(('img', im, None, (int(cx - size / 2), int(zoom_y))))
        parts.append(('edge', (int(cx - size / 2), int(zoom_y), int(cx + size / 2) - 1, int(zoom_y + size) - 1)))
    y_end = zoom_y + 192 + 44
    note3 = '16 / 32 同样是纯图案，放大到约七成、缝隙保底、边缘重画。'
    parts.append(('text', note3, ((W - tw(d0, note3, f_note)) / 2, y_end), f_note, (34, 34, 34, 135)))
    y_end += 50

    img = Image.new('RGB', (W, int(y_end)), BG)
    d = ImageDraw.Draw(img)
    for p in parts:
        if p[0] == 'img':
            img.paste(p[1], p[3], p[2])
        elif p[0] == 'edge':
            d.rectangle(list(p[1]), outline=EDGE, width=1)
        elif p[0] == 'edge_r':
            d.rounded_rectangle(list(p[1]), radius=p[2], outline=EDGE, width=1)
        elif p[0] == 'text':
            tracked(d, p[2], p[1], p[3], p[4], 0.4)

    for label, yy in [('一 · 主屏上实际大小', sec1), ('二 · 放大细看', sec2), ('三 · 小尺寸 favicon', sec3)]:
        d.line([(PAD, yy - 22), (W - PAD, yy - 22)], fill=HAIR, width=2)
        d.line([(PAD, yy + 10), (PAD + 16, yy + 10)], fill=(34, 34, 34, 110), width=2)
        tracked(d, (PAD + 28, yy), label, f_sec, (34, 34, 34, 175), 1.6)

    out = os.path.join(OUT, 'compare.png')
    img.save(out)
    print('saved', out, img.size)


if __name__ == '__main__':
    build()
