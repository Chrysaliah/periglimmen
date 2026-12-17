# -*- coding: utf-8 -*-
"""从仓库副本生成消融变体，用于首屏单因素归因（不改动仓库本身）。

用法：python3 make-variants.py <仓库目录> <输出目录>
生成的目录：
  orig/          仓库原样副本
  vblank6/       其余 6 个 iframe 的 srcdoc 换成空文档（等价于「只建笺」）
  vnofont/       去掉 7 处外部字体 CSS
  vnotexture/    去掉所有 media.doubao.com 背景图
  v0/            删掉全部 iframe（只剩外壳）
"""
import os
import re
import shutil
import sys

FONT_LINK = re.compile(r'&lt;link rel=&quot;stylesheet&quot; href=&quot;https://miaoda\.feishu\.cn.*?&quot;&gt;')
TEXTURE = re.compile(r'background-image:url\(&quot;https://media\.doubao\.com[^&]*?&quot;\);')
IFRAME_OPEN = re.compile(r'<iframe id="(\w+)" srcdoc="')


def iframe_spans(s):
    return [(m.start(), s.index('"></iframe>', m.end()) + len('"></iframe>'), m.group(1))
            for m in IFRAME_OPEN.finditer(s)]


def build(src, dst, name, fn):
    d = os.path.join(dst, name)
    if os.path.exists(d):
        shutil.rmtree(d)
    shutil.copytree(os.path.join(src, 'orig'), d)
    p = os.path.join(d, 'index.html')
    s = open(p, encoding='utf-8').read()
    s = fn(s)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'{name:12} {len(s):8} 字节  iframe={s.count("<iframe")}  字体CSS={s.count("miaoda.feishu.cn")}  纹理={s.count("media.doubao.com")}')


def blank_hidden(s):
    blank = '&lt;!DOCTYPE html&gt;&lt;html&gt;&lt;body&gt;&lt;/body&gt;&lt;/html&gt;'
    for a, b, name in reversed(iframe_spans(s)):
        if name == 'fj':
            continue
        head = s[a:s.index('srcdoc="', a) + len('srcdoc="')]
        s = s[:a] + head + blank + '"></iframe>' + s[b:]
    return s


def drop(name, s):
    for a, b, n in reversed(iframe_spans(s)):
        if name is None or n == name:
            s = s[:a] + s[b:]
    return s


def main():
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    base = os.path.join(out, 'orig')
    if os.path.exists(base):
        shutil.rmtree(base)
    shutil.copytree(src, base, ignore=shutil.ignore_patterns('.git'))
    print(f'{"orig":12} {len(open(os.path.join(base, "index.html"), encoding="utf-8").read()):8} 字节')

    build(out, out, 'vblank6', blank_hidden)
    build(out, out, 'vnofont', lambda s: FONT_LINK.sub('', s))
    build(out, out, 'vnotexture', lambda s: TEXTURE.sub('', s))
    build(out, out, 'v0', lambda s: drop(None, s))


if __name__ == '__main__':
    main()
