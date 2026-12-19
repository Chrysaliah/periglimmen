/* 叶隙的缓存壳
   目标：断网也能打开、能写；正文宋体与其余六页不占首屏，装好之后在后台攒进缓存。
   改版本号（V）即可让老缓存在下次访问时整批换掉。 */
var V = 'yj-2026-12-20-10';

/* 首屏必需：没有它们就开不了门 */
var SHELL = [
  './', './index.html', './manifest.webmanifest',
  './icon-180.png', './icon-192.png', './icon-512.png',
  './favicon-16.png', './favicon-32.png',
  './assets/fonts.css',
  './assets/fonts/serif-ui.woff2',
  './assets/fonts/cormorant-300.woff2',
  './assets/fonts/cormorant-400.woff2',
  './assets/paper.webp'
];

/* 第二梯队：首屏用不到，装好后在后台取 */
var WARM = [
  './pages/fm.html', './pages/fd.html', './pages/fy.html',
  './pages/fk.html', './pages/fb.html', './pages/fi.html', './pages/fs.html',
  /* 正文宋体按常用度切了 12 片，用到哪片先取哪片，剩下的在这里补齐 */
  './assets/fonts/serif-00.woff2', './assets/fonts/serif-01.woff2',
  './assets/fonts/serif-02.woff2', './assets/fonts/serif-03.woff2',
  './assets/fonts/serif-04.woff2', './assets/fonts/serif-05.woff2',
  './assets/fonts/serif-06.woff2', './assets/fonts/serif-07.woff2',
  './assets/fonts/serif-08.woff2', './assets/fonts/serif-09.woff2',
  './assets/fonts/serif-10.woff2', './assets/fonts/serif-11.woff2'
];

function abs(u) { return new URL(u, self.registration.scope).href; }

function addEach(cache, list, required) {
  return Promise.all(list.map(function (u) {
    return cache.add(abs(u)).catch(function (err) {
      if (required && u === './index.html') throw err;
    });
  }));
}

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(V)
      .then(function (c) { return addEach(c, SHELL, true); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.map(function (k) { return k === V ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* 后台攒第二梯队：一次一件，失败不重试，下次打开再来 */
var warming = false;
function warm() {
  if (warming) return Promise.resolve();
  warming = true;
  return caches.open(V).then(function (c) {
    return WARM.reduce(function (p, u) {
      return p.then(function () {
        return c.match(abs(u)).then(function (hit) {
          return hit ? null : c.add(abs(u)).catch(function () {});
        });
      });
    }, Promise.resolve());
  }).then(function () { warming = false; }, function () { warming = false; });
}

self.addEventListener('message', function (e) {
  if (e.data && e.data.t === 'warm') e.waitUntil(warm());
});

/* 同源一律先看缓存：打开快，断网也照旧；缓存里拿到的同时顺手向网络要一份新的，
   这样改了 index.html 或某页，下次打开就是新的，不用每次手动改版本号 */
function cacheFirst(req, fallback) {
  return caches.open(V).then(function (c) {
    return c.match(req).then(function (hit) {
      if (hit) {
        fetch(req).then(function (res) {
          if (res && res.ok && res.type === 'basic') c.put(req, res.clone());
        }).catch(function () {});
        return hit;
      }
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') c.put(req, res.clone());
        return res;
      }).catch(function (err) {
        if (fallback) {
          return c.match(abs(fallback)).then(function (fb) { return fb || Promise.reject(err); });
        }
        return Promise.reject(err);
      });
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  /* 预览页放行：只走网络，不进缓存，也不拦截 */
  try { if (new URL(req.url).pathname.indexOf('/preview/') >= 0) return; } catch (err) {}
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(cacheFirst(req, './index.html'));
  } else {
    e.respondWith(cacheFirst(req));
  }
});
