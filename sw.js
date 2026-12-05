/* Tigalapan HRIS — service worker aplikasi HP.
   Tampilan aplikasi disimpan di HP agar terbuka instan; data tetap diambil dari server (Apps Script). */
var VERSI = 'tgl-hris-93f91debd1';
var INTI = ['./', './index.html', './config.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
var CDN = ['cdn.jsdelivr.net'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) {
    return Promise.all(INTI.map(function (u) { return fetch(u, { cache: 'reload' }).then(function (r) { if (r.ok) return c.put(u, r); }).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSI && k.indexOf('tgl-hris-') === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function simpan(req, res) {
  if (res && (res.ok || res.type === 'opaque')) { var salin = res.clone(); caches.open(VERSI).then(function (c) { c.put(req, salin); }); }
  return res;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return; // panggilan data (POST ke Apps Script) selalu langsung ke server
  var url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate') {
      // tampilkan halaman tersimpan seketika, perbarui di belakang
      e.respondWith(caches.match('./index.html').then(function (hit) {
        var jaringan = fetch(req).then(function (r) { if (r.ok) { var s = r.clone(); caches.open(VERSI).then(function (c) { c.put('./index.html', s); }); } return r; });
        if (hit) { jaringan.catch(function () {}); return hit; }
        return jaringan;
      }));
      return;
    }
    if (/\/config\.js$/.test(url.pathname)) {
      e.respondWith(fetch(req).then(function (r) { return simpan(req, r); }).catch(function () { return caches.match(req, { ignoreSearch: true }); }));
      return;
    }
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || fetch(req).then(function (r) { return simpan(req, r); }); }));
    return;
  }
  if (CDN.indexOf(url.hostname) >= 0) {
    e.respondWith(caches.match(req).then(function (hit) {
      var jaringan = fetch(req).then(function (r) { return simpan(req, r); });
      if (hit) { jaringan.catch(function () {}); return hit; }
      return jaringan;
    }));
  }
});
