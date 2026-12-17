// 叶隙首屏体检脚本
// 用法：CHROME=/opt/google/chrome/chrome OUTDIR=./data node measure.js plan.json
// plan.json: [{key, path, cpu, net, runs, seed?, warm?}]
// 注意：使用 headless shell + 软件光栅，浏览器内需能被 puppeteer-core 驱动
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const os = require('os');

const CHROME = process.env.CHROME || '/opt/google/chrome/chrome';
const BASE = process.env.BASE || 'http://127.0.0.1:8080';

const NET = {
  local: null,
  // 中国移动 4G 常见档位（下行 9Mbps / 上行 1.5Mbps / RTT 80ms）
  '4g': { offline: false, latency: 80, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 },
  // Lighthouse 移动端 Slow 4G
  'slow4g': { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
};

function seedNotes(count) {
  const notes = [];
  for (let i = 0; i < count; i++) {
    notes.push({
      id: 1766000000000 + i,
      x: 900 + (i % 3) * 380,
      y: 900 + Math.floor(i / 3) * 300,
      v: '今天风从窗缝里进来，纸角一直翻。' + i + ' 我把没写完的那句留在第二页，等晚上想起来再接。',
      t: '12.' + String(10 + i).padStart(2, '0') + ' 21:0' + (i % 10),
      pgs: [{ v: '今天风从窗缝里进来，纸角一直翻。' + i + ' 我把没写完的那句留在第二页，等晚上想起来再接。', p: 1 }],
      pi: 0,
    });
  }
  return JSON.stringify({ n: notes, s: [] });
}

async function runOnce({ path, cpu, net, seed, warm }) {
  const profile = fs.mkdtempSync(os.tmpdir() + '/perf-prof-');
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'shell',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=3'],
    userDataDir: profile,
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');

  const cdp = await page.target().createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Page.enable');
  await cdp.send('Performance.enable');
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  if (NET[net]) await cdp.send('Network.emulateNetworkConditions', NET[net]);

  const reqs = new Map();
  const done = [];
  const inflight = new Set();
  cdp.on('Network.requestWillBeSent', e => {
    inflight.add(e.requestId);
    if (!reqs.has(e.requestId)) reqs.set(e.requestId, { url: e.request.url, type: e.type, start: e.timestamp, host: (() => { try { return new URL(e.request.url).host; } catch (x) { return ''; } })() });
  });
  cdp.on('Network.responseReceived', e => {
    const r = reqs.get(e.requestId);
    if (r) { r.status = e.response.status; r.mime = e.response.mimeType; r.cached = !!e.response.fromDiskCache; r.ttfb = e.timestamp; }
  });
  cdp.on('Network.loadingFinished', e => {
    const r = reqs.get(e.requestId);
    inflight.delete(e.requestId);
    if (r) { r.end = e.timestamp; r.bytes = e.encodedDataLength; done.push(r); }
  });
  cdp.on('Network.loadingFailed', e => {
    const r = reqs.get(e.requestId);
    inflight.delete(e.requestId);
    if (r) { r.fail = e.errorText; r.end = e.timestamp; done.push(r); }
  });

  await page.evaluateOnNewDocument(() => {
    const M = { long: [], paint: {}, lcp: 0, lcpEl: '', timeOrigin: performance.timeOrigin };
    window.__M = M;
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) M.long.push({ s: +e.startTime.toFixed(0), d: +e.duration.toFixed(0) }); }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) M.paint[e.name] = +e.startTime.toFixed(1); }).observe({ entryTypes: ['paint'] }); } catch (e) {}
    try {
      new PerformanceObserver(l => {
        const es = l.getEntries(); const e = es[es.length - 1];
        M.lcp = +e.startTime.toFixed(1);
        M.lcpEl = e.element ? (e.element.id || e.element.className || e.element.tagName) : (e.url ? 'img' : '');
        M.lcpSize = e.size || 0;
      }).observe({ entryTypes: ['largest-contentful-paint'], buffered: true });
    } catch (e) {}
    document.addEventListener('DOMContentLoaded', () => { M.dcl = +performance.now().toFixed(1); });
    window.addEventListener('load', () => { M.load = +performance.now().toFixed(1); });
  });

  if (seed) {
    await page.evaluateOnNewDocument(src => { try { localStorage.setItem('yejian_v3', src); } catch (e) {} }, seed);
  }
  if (warm) {
    await page.goto(BASE + path, { waitUntil: 'networkidle2', timeout: 90000 });
    await page.evaluate(() => { localStorage.clear(); });
    if (seed) await page.evaluate(src => localStorage.setItem('yejian_v3', src), seed);
    await new Promise(r => setTimeout(r, 500));
    reqs.clear(); done.length = 0; inflight.clear();
  }

  const base = await cdp.send('Performance.getMetrics');
  const t0 = Date.now();
  await page.goto(BASE + path, { waitUntil: 'load', timeout: 120000 });
  const loadWall = Date.now() - t0;

  const atLoad = await cdp.send('Performance.getMetrics');

  // 帧内：fj 就绪时刻（导航起点为页面 timeOrigin，可直接与主帧比较）
  const frameReadyAt = await page.evaluate(async () => {
    const fj = document.getElementById('fj');
    const ready = () => {
      try { const d = fj && fj.contentDocument; return !!(d && d.readyState === 'complete' && d.querySelector('body')); } catch (e) { return false; }
    };
    if (!ready()) await new Promise(res => {
      if (!fj) return res();
      fj.addEventListener('load', () => res(), { once: true }); setTimeout(res, 20000);
    });
    return +performance.now().toFixed(0);
  });

  // 可交互：用 CDP 采样整条主线程（含所有子帧）的忙碌时长，连续 300ms 空闲即视为可交互
  let quietAt = null, lastBusy = 0;
  {
    let prev = atLoad;
    const started = Date.now();
    let idleStreak = 0;
    while (Date.now() - started < 25000) {
      await new Promise(r => setTimeout(r, 100));
      const cur = await cdp.send('Performance.getMetrics');
      const m = x => { const o = {}; for (const i of x.metrics) o[i.name] = i.value; return o; };
      const a = m(prev), b = m(cur);
      const busy = (b.TaskDuration - a.TaskDuration) * 1000;
      const now = await page.evaluate(() => +performance.now().toFixed(0));
      if (busy > 8) { idleStreak = 0; lastBusy = now; } else { idleStreak++; if (idleStreak >= 3) { quietAt = now; break; } }
      prev = cur;
    }
  }

  // 等网络静默：0 个在途请求持续 500ms（最多 20s），用于统计完整字节数
  let idleAt = null;
  {
    const started = Date.now();
    let emptyStreak = 0;
    while (Date.now() - started < 20000) {
      await new Promise(r => setTimeout(r, 100));
      if (inflight.size === 0) { emptyStreak++; if (emptyStreak >= 5) { idleAt = Date.now() - t0; break; } }
      else emptyStreak = 0;
    }
  }

  // 交互探针：真实点击底部第 3 个入口，测 输入→样式 延迟
  const click = await page.evaluate(async () => {
    const nav = document.getElementById('nav');
    const b = nav.children[2];
    const t0 = performance.now();
    b.click();
    await new Promise(r => requestAnimationFrame(() => r()));
    const dt = performance.now() - t0;
    nav.children[0].click();
    return +dt.toFixed(1);
  });

  const pageData = await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0] || {};
    const res = performance.getEntriesByType('resource').map(r => ({
      name: r.name, it: r.initiatorType, t: +r.startTime.toFixed(1), d: +r.duration.toFixed(1),
      ts: r.transferSize, ds: r.decodedBodySize, es: r.encodedBodySize,
    }));
    return {
      nav: { ttfb: +(n.responseStart || 0).toFixed(1), di: +(n.domInteractive || 0).toFixed(1), dcl: +(n.domContentLoadedEventEnd || 0).toFixed(1), load: +(n.loadEventEnd || 0).toFixed(1), ts: n.transferSize, ds: n.decodedBodySize },
      M: { paint: window.__M.paint, lcp: window.__M.lcp, lcpEl: window.__M.lcpEl, long: window.__M.long, dcl: window.__M.dcl, load: window.__M.load },
      res,
      dom: { els: document.getElementsByTagName('*').length },
    };
  });

  // 帧内数据
  const frames = [];
  for (const f of page.frames()) {
    try {
      const d = await f.evaluate(() => {
        const n = performance.getEntriesByType('navigation')[0] || {};
        const M = window.__M || {};
        return {
          url: location.href.slice(0, 30),
          origin: +performance.timeOrigin.toFixed(0),
          dcl: +(n.domContentLoadedEventEnd || 0).toFixed(0),
          load: +(n.loadEventEnd || 0).toFixed(0),
          fcp: (M.paint && M.paint['first-contentful-paint']) || null,
          lcp: M.lcp || null,
          els: document.getElementsByTagName('*').length,
          res: performance.getEntriesByType('resource').map(r => ({ it: r.initiatorType, n: r.name, d: +r.duration.toFixed(0), ts: r.transferSize })),
        };
      });
      frames.push(d);
    } catch (e) {}
  }

  const after = await cdp.send('Performance.getMetrics');
  const pm = (x) => { const o = {}; for (const m of x.metrics) o[m.name] = m.value; return o; };
  const pa = pm(base), pb = pm(after);

  await browser.close();
  fs.rmSync(profile, { recursive: true, force: true });

  const long = pageData.M.long || [];
  const tbt = long.reduce((s, e) => s + Math.max(0, e.d - 50), 0);

  return {
    loadWall, netIdleAt: idleAt,
    ttfb: pageData.nav.ttfb,
    fcp: pageData.M.paint['first-contentful-paint'] || null,
    lcp: pageData.M.lcp || null,
    lcpEl: pageData.M.lcpEl,
    dcl: pageData.nav.dcl,
    load: pageData.nav.load,
    frameReadyAt,
    quietAt,
    clickLatency: click,
    tbt, longCount: long.length,
    longTasks: long.slice(0, 12),
    docBytes: pageData.nav.ts,
    docDecoded: pageData.nav.ds,
    els: pageData.dom.els,
    cpu: {
      task: +(pb.TaskDuration - pa.TaskDuration).toFixed(3),
      script: +(pb.ScriptDuration - pa.ScriptDuration).toFixed(3),
      layout: +(pb.LayoutDuration - pa.LayoutDuration).toFixed(3),
      style: +(pb.RecalcStyleDuration - pa.RecalcStyleDuration).toFixed(3),
      compile: +(pb.V8CompileDuration - pa.V8CompileDuration).toFixed(3),
      heapMB: +(pb.JSHeapUsedSize / 1048576).toFixed(1),
    },
    frames,
    reqCount: done.length,
    bytes: done.reduce((s, r) => s + (r.bytes || 0), 0),
    requests: (() => {
      const doc = done.find(r => r.type === 'Document') || done[0];
      const t0 = doc ? doc.start : 0;
      return done.map(r => ({ url: r.url.length > 130 ? r.url.slice(0, 130) : r.url, type: r.type, host: r.host, status: r.status, bytes: r.bytes,
        rs: r.start && t0 ? +((r.start - t0) * 1000).toFixed(0) : null,
        ttfb: r.ttfb ? +((r.ttfb - r.start) * 1000).toFixed(0) : null, dur: r.end ? +((r.end - r.start) * 1000).toFixed(0) : null }));
    })(),
  };
}

const median = a => { const s = a.filter(x => typeof x === 'number' && !isNaN(x)).sort((x, y) => x - y); return s.length ? +s[Math.floor(s.length / 2)].toFixed(1) : null; };

(async () => {
  const plan = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const all = {};
  for (const job of plan) {
    const key = job.key;
    all[key] = [];
    for (let i = 0; i < (job.runs || 3); i++) {
      const r = await runOnce(job);
      all[key].push(r);
      console.log(key, i, 'fcp', r.fcp, 'lcp', r.lcp, 'load', r.load, 'quiet', r.quietAt, 'reqs', r.reqCount, 'KB', Math.round(r.bytes / 1024), 'task', r.cpu.task);
    }
  }
  const summary = {};
  for (const k of Object.keys(all)) {
    const rs = all[k];
    summary[k] = {
      fcp: median(rs.map(r => r.fcp)), lcp: median(rs.map(r => r.lcp)),
      ttfb: median(rs.map(r => r.ttfb)), dcl: median(rs.map(r => r.dcl)), load: median(rs.map(r => r.load)),
      frameReady: median(rs.map(r => r.frameReadyAt)), quiet: median(rs.map(r => r.quietAt)), netIdle: median(rs.map(r => r.netIdleAt)),
      click: median(rs.map(r => r.clickLatency)), tbt: median(rs.map(r => r.tbt)),
      reqs: median(rs.map(r => r.reqCount)), kb: median(rs.map(r => Math.round(r.bytes / 1024))),
      docKB: median(rs.map(r => Math.round((r.docBytes || 0) / 1024))),
      task: median(rs.map(r => r.cpu.task)), script: median(rs.map(r => r.cpu.script)),
      layout: median(rs.map(r => r.cpu.layout)), style: median(rs.map(r => r.cpu.style)),
      compile: median(rs.map(r => r.cpu.compile)), heap: median(rs.map(r => r.cpu.heapMB)),
      els: median(rs.map(r => r.els)),
    };
  }
  fs.writeFileSync((process.env.OUTDIR || '/tmp/perf') + '/raw.json', JSON.stringify(all, null, 1));
  fs.writeFileSync((process.env.OUTDIR || '/tmp/perf') + '/summary.json', JSON.stringify(summary, null, 1));
  console.log('\n=== SUMMARY ===');
  for (const [k, v] of Object.entries(summary)) console.log(k.padEnd(22), JSON.stringify(v));
})();
