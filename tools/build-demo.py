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
  6. 给笺接上一片天（上天下纸 6:4、天色随时辰、有记录就有星）——这是演示本的
     固定内容，正式版还没有；替换表见 SKY_SRCDOC / SKY_SHELL，正式版改了那些
     位置脚本会直接报错，不会悄悄把天弄丢；
  7. 把整套产物写到 preview/demo/。

正式版文件不会被修改。以后正式版更新了，重跑本脚本即可；
若正式版的数据结构变了，先改 tools/demo-seed.js，再重跑。

发布顺序：在准备上线某一批的分支上运行本脚本，先生成/上线演示本；
用户确认后，再把同一批页面推到正式版。顺序不要反过来。
"""

import html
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

    # 演示本固定内容：笺的天（见 JIAN_SKY_*）
    text = apply_jian_sky(text)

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


def esc(s: str) -> str:
    return html.escape(s, quote=True)


def apply_pairs(text: str, pairs, what: str) -> str:
    for old, new, label in pairs:
        text = once(text, old, new, "%s·%s" % (what, label))
    return text


def apply_span(text: str, start: str, end: str, new: str, what: str) -> str:
    i = text.find(start)
    if i < 0:
        raise SystemExit("找不到起点：%s" % what)
    j = text.find(end, i)
    if j < 0:
        raise SystemExit("找不到终点：%s" % what)
    j += len(end)
    if text.find(start, j) >= 0:
        raise SystemExit("锚点出现不止一处：%s" % what)
    return text[:i] + new + text[j:]


# ---------------------------------------------------------------
# 演示本固定内容：笺的天
# 上天下纸 6:4、天色随时辰、有记录就有星。这一段还没进正式版，
# 在进正式版之前它是演示本的一部分，每次重建都原样带上。
# 下面是「正式版源码 → 演示本」的替换表；正式版哪天改了这些位置，
# 脚本会直接报错停下，不会悄悄把天弄丢。
# ---------------------------------------------------------------

SKY_CSS = """/* 天：整块一色，跟着外面的光走；星画在上面。天和纸之间只留颜色的界线，不画线、不加影 */
#sky{position:fixed;left:0;right:0;top:0;height:var(--pt);z-index:1;pointer-events:none;
  background:#CCD4D4;transition:background-color 1.2s linear}
#skyStars{position:absolute;left:0;top:0;width:100%;height:100%;display:block}

/* 墨：墙上随手画的线，压在字下面 */
#ink{position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;overflow:visible;
  clip-path:inset(var(--pt) 0 0 0)}"""

SKY_JS = """  /* ---------- 天：整块一色，跟着外面的光走 ---------- */
  /* 天色只做整块明暗：白天偏冷、傍晚偏暖、夜里暗。
     不叠第二层渐变；纸始终是纸，不跟着天一起变暗。 */
  var SKY=[
    [0,   [16,18,24]],
    [4.6, [20,22,28]],
    [5.6, [70,76,82]],
    [6.6, [166,166,158]],
    [8.2, [196,208,210]],
    [12,  [204,212,212]],
    [16,  [206,208,200]],
    [17.3,[204,178,152]],
    [18.1,[158,124,112]],
    [19,  [104,82,74]],
    [20.2,[46,42,44]],
    [21.5,[25,26,32]],
    [23.5,[17,19,25]],
    [24,  [16,18,24]],
    [27,  [16,18,24]]
  ];
  function mix(a,b2,k){ return [Math.round(a[0]+(b2[0]-a[0])*k),Math.round(a[1]+(b2[1]-a[1])*k),Math.round(a[2]+(b2[2]-a[2])*k)]; }
  function sstep(k){ return k*k*(3-2*k); }
  function at(hh){
    var i=0; while(i<SKY.length-2 && hh>SKY[i+1][0]) i++;
    var A=SKY[i], B=SKY[i+1];
    var k=Math.max(0,Math.min(1,(hh-A[0])/Math.max(.001,(B[0]-A[0]))));
    return mix(A[1],B[1],sstep(k));
  }
  /* 星在白天不藏，只是被光盖住：正午约六个点，入夜才清楚 */
  function starVis(hh){
    if(hh<4.6) return 1;
    if(hh<6.4) return 1-.94*sstep((hh-4.6)/1.8);
    if(hh<16.6) return .06;
    if(hh<18.4) return .06+.22*sstep((hh-16.6)/1.8);
    if(hh<19.6) return .28+.72*sstep((hh-18.4)/1.2);
    return 1;
  }
  function nowHour(){
    var q=null;
    try{
      var qs=(window.parent!==window)?parent.location.search:location.search;
      q=new URLSearchParams(qs).get('t');
    }catch(e){}
    if(q&&/^\\d{1,2}(:\\d{2})?$/.test(q)){
      var a=q.split(':'); var h=(+a[0])+(a[1]?+a[1]/60:0); return h<3?h+24:h;
    }
    var d=new Date(); return d.getHours()+d.getMinutes()/60;
  }

  /* ---------- 星：有记录就有星。一段一颗，按日期散开，旧的暗、今天的亮 ---------- */
  var starPts=[];
  function hash01(s){
    var h=2166136261;
    for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); }
    /* 打散：只差最后一位的日期，也要落在天的不同高度 */
    h^=h>>>16; h=Math.imul(h,2246822507);
    h^=h>>>13; h=Math.imul(h,3266489909);
    h^=h>>>16;
    return (h>>>0)/4294967296;
  }
  function mdOf(t){
    var m=/(\\d{1,2})\\.(\\d{1,2})/.exec(String(t||''));
    return m?{m:+m[1],d:+m[2]}:null;
  }
  function ageOf(md){
    var now=new Date(), y=now.getFullYear();
    var day=new Date(y,md.m-1,md.d), t0=new Date(y,now.getMonth(),now.getDate());
    var diff=Math.round((t0-day)/86400000);
    if(diff<-180) diff+=365;
    return Math.max(0,diff);
  }
  function buildStars(){
    var notes=[];
    try{
      var raw=localStorage.getItem(SK);
      if(raw){ var o=JSON.parse(raw); if(o&&Array.isArray(o.n)) notes=o.n; }
    }catch(e){}
    var rows=[], per={};
    notes.forEach(function(n){
      if(!n||typeof n.v!=='string'||!n.v.trim()) return;
      var md=mdOf(n.t), key=md?(md.m+'.'+md.d):'near';
      var idx=(per[key]==null)?0:(per[key]+1);
      per[key]=idx;
      rows.push({age:(md?ageOf(md):0),key:key,idx:idx,r:hash01(key)});
    });
    var span=7;
    rows.forEach(function(r){ if(r.age>span) span=r.age; });
    starPts=rows.map(function(r){
      var k=1-Math.min(1,r.age/span);
      var ang=r.idx*2.399963;
      var rad=(r.idx===0)?0:Math.min(3.2,1.05*Math.sqrt(r.idx));
      return {
        k:k, ax:r.r,
        dx:Math.cos(ang)*rad,
        dy:Math.sin(ang)*rad*.9,
        a:.22+.68*Math.pow(k,1.2),
        s:.72+.36*r.r+((r.age===0)?.26:0)
      };
    });
  }
  function drawStars(){
    var w=skyEl.clientWidth||0, h=skyEl.clientHeight||0;
    if(!w||!h) return;
    var dpr=Math.min(3,window.devicePixelRatio||1);
    if(starCvs.width!==Math.round(w*dpr)||starCvs.height!==Math.round(h*dpr)){
      starCvs.width=Math.round(w*dpr); starCvs.height=Math.round(h*dpr);
      starCvs.style.width=w+'px'; starCvs.style.height=h+'px';
    }
    starCtx.setTransform(dpr,0,0,dpr,0,0);
    starCtx.clearRect(0,0,w,h);
    var vis=starVis(nowHour());
    if(vis<=.02) return;
    var night=Math.max(0,Math.min(1,(vis-.06)/.22));
    var c=mix([58,52,42],[247,241,224],sstep(night));
    for(var i=0;i<starPts.length;i++){
      var p=starPts[i];
      starCtx.beginPath();
      starCtx.arc(w*.08+w*.84*p.k+p.dx,h*.16+h*.68*p.ax+p.dy,Math.max(.5,p.s),0,6.2832);
      starCtx.fillStyle='rgba('+c[0]+','+c[1]+','+c[2]+','+Math.min(1,p.a*vis).toFixed(3)+')';
      starCtx.fill();
    }
  }
  /* 纸永远是纸：不把天色报给外层去染，入口那一条也始终是纸色 */
  function paintSky(){
    var hh=nowHour();
    skyEl.style.backgroundColor='rgb('+at(hh).join(',')+')';
    drawStars();
    try{ if(window.parent!==window) parent.postMessage({t:'jianTone',c:[246,240,228],v:0},'*'); }catch(e){}
  }
  var starT=null;
  function starsSoon(){
    if(starT) return;
    starT=setTimeout(function(){ starT=null; buildStars(); drawStars(); },700);
  }
  buildStars();
  paintSky();
  setInterval(paintSky,60000);"""

SKY_LAYOUT = """  /* 纸从整屏四成处开始（上面是天）；键盘起来时纸铺满，天先让开 */
  function layout(){
    var kbOn=(kbH>40);
    var total=(VPH>0)?VPH:(innerHeight+NAVH);
    PT=kbOn?0:Math.round(total*.6);
    var top=kbOn?52:(PT+116);                 /* 页头（日期与横线）下面是正文 */
    var unit=(paper==='quad')?LINE*2:LINE;    /* 四格按两行取整，一页正好四格 */
    var avail=innerHeight-kbH-top-36;         /* 底下正好留出换纸那一行 */
    var h=Math.max(unit,Math.floor(avail/unit)*unit);
    var R=document.documentElement.style;
    R.setProperty('--pt',PT+'px');
    R.setProperty('--tt',top+'px');
    R.setProperty('--th',h+'px');
    drawStars();
  }
  function applyKb(){"""

# 笺页面（index.html 里的 srcdoc，插入时统一转义）
SKY_SRCDOC = [
    (
        ":root{--ui:58,52,42;--ua:.34;--ub:.38;--ink:46,42,34;--inka:.58;--kb:0px}",
        ":root{--ui:58,52,42;--ua:.34;--ub:.38;--ink:46,42,34;--inka:.58;--kb:0px;--pt:0px}",
        "天的占位变量",
    ),
    (
        "/* 墨：墙上随手画的线，压在字下面 */\n"
        "#ink{position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;overflow:visible}",
        SKY_CSS,
        "天的样式",
    ),
    (
        "#datewrap{position:fixed;left:8.5%;right:8.5%;top:70px;",
        "#datewrap{position:fixed;left:8.5%;right:8.5%;top:calc(var(--pt) + 30px);",
        "日期行让开天",
    ),
    (
        "#rule{position:fixed;left:8.5%;right:8.5%;top:148px;",
        "#rule{position:fixed;left:8.5%;right:8.5%;top:calc(var(--pt) + 100px);",
        "横线让开天",
    ),
    (
        '<div id="wall"></div>',
        '<div id="wall"></div>\n<div id="sky"><canvas id="skyStars"></canvas></div>',
        "天的节点",
    ),
    (
        "  var wall=document.getElementById('wall'), ink=document.getElementById('ink'),",
        "  var skyEl=document.getElementById('sky'), starCvs=document.getElementById('skyStars'),\n"
        "      starCtx=starCvs.getContext('2d'), ink=document.getElementById('ink'),",
        "天的取节点",
    ),
    (
        "  var H0=innerHeight, kbFromParent=0, kbH=0;",
        "  var H0=innerHeight, kbFromParent=0, kbH=0, VPH=0, NAVH=58, PT=0;",
        "天的尺寸变量",
    ),
    (
        "      writeNow();\n    },240);",
        "      writeNow(); starsSoon();\n    },240);",
        "写完落星",
    ),
    (
        "    if(d.t==='kb'){ kbFromParent=Math.max(0,+d.h||0); applyKb(); }\n"
        "    else if(d.t==='askTone'){ paintWall(); }",
        "    if(d.t==='kb'){ kbFromParent=Math.max(0,+d.h||0);\n"
        "      if(+d.vh>0) VPH=+d.vh;\n"
        "      if(+d.nav>0) NAVH=+d.nav;\n"
        "      applyKb(); }\n"
        "    else if(d.t==='askTone'){ paintSky(); }",
        "键盘尺寸与天色",
    ),
    (
        "      var wrote=writeNow();\n      try{ if(window.parent!==window) parent.postMessage({t:'flushed'",
        "      var wrote=writeNow();\n      starsSoon();\n      try{ if(window.parent!==window) parent.postMessage({t:'flushed'",
        "写盘后落星",
    ),
    (
        "    if(e.target&&e.target.closest&&e.target.closest('#sheet,#bar,#ppop,#hint')) return;\n",
        "    if(e.target&&e.target.closest&&e.target.closest('#sheet,#bar,#ppop,#hint')) return;\n"
        "    if(PT>0&&e.clientY<PT) return;                 /* 天上面不落墨 */\n",
        "天不落墨",
    ),
    (
        "    if(document.visibilityState==='hidden'){ stash(); if(dirty) writeNow(); }\n  });",
        "    if(document.visibilityState==='hidden'){ stash(); if(dirty) writeNow(); }\n"
        "    else { buildStars(); paintSky(); }\n  });",
        "回到前台重画",
    ),
]

# 外层（index.html 本身）：笺的天在纸上面，纸不跟着暗
SKY_SHELL = [
    (
        "  /* 笺的天色随时辰变；先直接问它，外层与导航第一帧就是同一个色 */\n"
        "  function jianToneNow(){\n"
        "    try{\n"
        "      var d=fj.contentDocument;\n"
        "      if(!d) return '';\n"
        "      var c=getComputedStyle(d.documentElement).getPropertyValue('--wall');\n"
        "      return c?c.trim():'';\n"
        "    }catch(e){ return ''; }\n"
        "  }\n"
        "  /* 天色：--sky 是压在纸上的那一层正片叠底，白 = 不染 */",
        "  /* 天色：--sky 是压在纸上的那一层正片叠底，白 = 不染。\n"
        "     笺的天在纸上面，纸始终不染；别的页照旧把自己的色报上来。 */",
        "外层不再问笺要墙色",
    ),
    (
        "  (function(){ var c=jianToneNow(); if(c) setSky(c); })();\n",
        "",
        "外层首帧不染色",
    ),
    (
        "    /* 离开笺就立刻回到纸色；回笺则先读它当前的墙色，导航与外层都不先暗一下或亮一下 */\n"
        "    if(p!=='jian'){ document.body.dataset.dark='0'; setSky(''); }\n"
        "    else { var jc=jianToneNow(); if(jc) setSky(jc); }",
        "    /* 入口永远坐在纸上：换页先回到原纸色，等那一页把自己的色报上来 */\n"
        "    document.body.dataset.dark='0';\n"
        "    setSky('');",
        "换页先回纸色",
    ),
    (
        "      var c=m.c||[243,239,230];\n      setSky('rgb('+c.join(',')+')');",
        "      /* 演示本：笺的天在纸上面，纸不跟着暗，入口始终是纸色 */\n      setSky('');",
        "纸不染色",
    ),
]


def apply_jian_sky(text: str) -> str:
    text = apply_pairs(text, [(esc(o), esc(n), l) for o, n, l in SKY_SRCDOC], "笺的天")
    text = apply_span(
        text,
        esc("  /* ---------- 墙的颜色跟着一天走 ---------- */"),
        esc("  setInterval(paintWall,60000);\n"),
        esc(SKY_JS) + "\n",
        "笺的天色与星",
    )
    text = apply_span(
        text,
        esc("  function layout(){"),
        esc("  }\n  function applyKb(){"),
        esc(SKY_LAYOUT),
        "笺的上下两段",
    )
    text = apply_pairs(text, SKY_SHELL, "外层")
    return text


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
