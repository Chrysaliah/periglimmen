#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从正式版同步生成演示本：preview/demo/

用法：
    python3 tools/build-demo.py

每次运行都会：
  1. 重新读取根目录的 index.html、pages/*.html、assets/；
  2. 去掉 manifest / Service Worker / 图标启动图（预览目录不注册缓存壳）；
  3. 内联存储隔离层：所有 localStorage 键自动加 demo. 前缀；
  4. 加入 demo-seed.js（首次打开或跨天时灌入样例数据）；
  5. 在「我」页右下角加一个不显眼的「重置演示」；
  6. 把整套产物写到 preview/demo/。

正式版文件不会被修改。以后正式版更新了，重跑本脚本即可；
若正式版的数据结构变了，先改 tools/demo-seed.js，再重跑。

发布顺序：在准备上线某一批的分支上运行本脚本，先生成/上线演示本；
用户确认后，再把同一批页面推到正式版。顺序不要反过来。
"""

import os
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "preview" / "demo"
TOOLS = ROOT / "tools"

SHIM = (TOOLS / "demo-shim.js").read_text(encoding="utf-8")
SEED = (TOOLS / "demo-seed.js").read_text(encoding="utf-8")


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def once(text: str, old: str, new: str, what: str) -> str:
    if old not in text:
        raise SystemExit("找不到插入点：%s" % what)
    return text.replace(old, new, 1)


def shim_block() -> str:
    return "<script>\n" + SHIM.strip() + "\n</script>\n"


def page_shim() -> str:
    # 页面里的存储隔离层：紧跟 charset，确保先于页面任何脚本执行
    return shim_block()


def transform_page(name: str, text: str) -> str:
    text = once(
        text,
        '<meta name="viewport"',
        '<meta name="robots" content="noindex,nofollow">\n<meta name="viewport"',
        f"{name} 的 viewport",
    )
    text = once(text, '<meta charset="UTF-8">', '<meta charset="UTF-8">\n' + page_shim(), f"{name} 的 charset")
    if name == "fi.html":
        text = once(text, "</style>", RESET_CSS + "</style>", "我页样式")
        text = once(
            text,
            '<div class="bnote" id="bnote">备份</div>',
            '<div class="bnote" id="bnote">备份</div>\n    <div class="rnote" id="rnote">重置演示</div>',
            "我页重置入口",
        )
        text = once(text, "\nrender();\nwindow.addEventListener('message'", RESET_JS + "\nrender();\nwindow.addEventListener('message'", "我页重置脚本")
    return text


def transform_index(text: str) -> str:
    # 预览目录：不引 manifest、不注册 Service Worker、不请求图标与启动图
    lines = text.split("\n")
    kept = []
    for line in lines:
        if re.search(r'<link rel="(manifest|icon|apple-touch-icon|apple-touch-startup-image)"', line):
            continue
        kept.append(line)
    text = "\n".join(kept)

    text = once(
        text,
        '<meta charset="utf-8">',
        '<meta charset="utf-8">\n<meta name="robots" content="noindex,nofollow">\n<link rel="icon" href="data:,">',
        "index charset",
    )

    # 存储隔离层 + 演示数据
    text = once(text, '<meta charset="utf-8">', '<meta charset="utf-8">\n' + shim_block(), "index 隔离层")
    text = once(text, "</head>", '<script src="demo-seed.js"></script>\n</head>', "index 数据脚本")

    # 笺的 srcdoc 是转义后的一整段 HTML，同样要带上隔离层
    escaped_shim = (
        shim_block()
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )
    text = once(
        text,
        "&lt;meta charset=&quot;UTF-8&quot;&gt;",
        "&lt;meta charset=&quot;UTF-8&quot;&gt;\n" + escaped_shim,
        "笺 srcdoc 隔离层",
    )

    # 断网也能翻：首屏之后把其余几页预先取下来
    text = once(
        text,
        "  go('jian');",
        "  go('jian');\n\n"
        "  /* 演示本：把其余几页也先取下来，断网时照样能翻 */\n"
        "  setTimeout(function(){ Object.keys(SRC).forEach(function(id){ loadPage(id); }); }, 500);",
        "首页预取",
    )

    # 「我」页发来的重置请求
    text = once(
        text,
        "if(m.t==='saveFail'){ say(m.m||'这次没存上'); return; }",
        "if(m.t==='saveFail'){ say(m.m||'这次没存上'); return; }\n"
        "    if(m.t==='resetDemo'){ if(window.__demoReset) window.__demoReset(); return; }",
        "重置消息",
    )

    # 缓存壳整段拿掉（直到脚本结束）
    cut = text.find("  /* 缓存壳：")
    if cut >= 0:
        end = text.find("</script>", cut)
        if end < 0:
            raise SystemExit("缓存壳没有找到结束位置")
        text = text[:cut] + text[end:]
    return text


RESET_CSS = """
/* 演示本：不显眼的重置入口，只在演示副本里出现 */
.rnote{position:absolute;left:8.5%;bottom:7.4%;z-index:8;line-height:1;cursor:pointer;
  font-family:"Noto Serif SC",Georgia,serif;font-weight:300;font-size:7.6px;letter-spacing:.1em;
  color:rgba(58,52,42,.34);white-space:nowrap;-webkit-tap-highlight-color:transparent}
.rnote::before{content:"";position:absolute;left:-18px;right:-18px;top:-12px;bottom:-12px}
"""

RESET_JS = """
/* 演示本：重置只清 demo. 前缀的键，然后重灌 */
document.getElementById('rnote').addEventListener('click',function(e){
  e.stopPropagation();
  if(!confirm('清掉演示里改过的内容，重新灌一遍？只动演示数据，不碰真实记录。')) return;
  if(window.parent!==window){ try{ parent.postMessage({t:'resetDemo'},'*'); }catch(err){} return; }
  if(window.__demoReset) window.__demoReset();
});
"""


def main() -> None:
    if not (ROOT / "index.html").exists():
        raise SystemExit("请在仓库根目录运行：python3 tools/build-demo.py")

    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)

    # index
    write(OUT / "index.html", transform_index(read(ROOT / "index.html")))

    # pages
    src_pages = ROOT / "pages"
    out_pages = OUT / "pages"
    out_pages.mkdir()
    for src in sorted(src_pages.glob("*.html")):
        write(out_pages / src.name, transform_page(src.name, read(src)))

    # assets
    shutil.copytree(ROOT / "assets", OUT / "assets")

    # 演示数据
    write(OUT / "demo-seed.js", SEED)

    # 简单自检：产物里不应残留 manifest / sw / 真实键
    joined = "\n".join(p.read_text(encoding="utf-8") for p in OUT.rglob("*.html") if p.is_file())
    for bad in ("manifest.webmanifest", "serviceWorker.register", "sw.js"):
        if bad in joined:
            raise SystemExit("演示产物里仍然出现：%s" % bad)

    print("演示本已生成：%s" % OUT)
    print("入口：preview/demo/index.html")
    print("文件：index.html、pages/、assets/、demo-seed.js")


if __name__ == "__main__":
    main()
