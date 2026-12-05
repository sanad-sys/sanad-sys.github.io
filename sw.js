/* سند — يحفظ صفحة الغلاف والأيقونات في الجوال عشان تفتح بسرعة
   (بيانات النظام نفسها ما تنحفظ هنا، تروح للشيت مباشرة) */
var CACHE = 'sanad-v11';   // v9.84: اهتزاز التعاميم · v9.87: الضغط على الإشعار يفتح مكانه · v11: حارس زر الرجوع («تبغى تطلع من سند؟»)
var FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable.png', './apple-touch-icon.png', './favicon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* ملفات الغلاف: من النت أول (عشان أي تحديث يوصل)، ولو ما فيه نت من المحفوظ
   v8: لو النت علّق (يصير لما تفتح التطبيق بعد فترة) ما ننتظر للأبد على شاشة فاضية: بعد ٤ ثواني نفتح المحفوظ،
   والنسخة الجديدة تنحفظ بالخلفية لما توصل وتطلع بالفتح الجاي */
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  var saved = function () { return caches.match(e.request).then(function (m) { return m || caches.match('./index.html'); }); };
  e.respondWith(new Promise(function (resolve) {
    var done = false, end = function (r) { if (!done && r) { done = true; resolve(r); } };
    var t = setTimeout(function () { saved().then(end); }, 4000);   // المحفوظ ما لقيناه ← نكمّل ننتظر النت
    fetch(e.request).then(function (r) {
      clearTimeout(t);
      if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
      end(r);
    }).catch(function () { clearTimeout(t); saved().then(function (m) { end(m || Response.error()); }); });
  }));
});

/* v7.3: إشعارات الجوال — يوصل من Firebase ويطلع حتى لو التطبيق مسكّر */
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { try { d = { data: { b: e.data.text() } }; } catch (y) {} }
  var m = d.data || d, n = d.notification || {};
  e.waitUntil(self.registration.showNotification(m.t || n.title || 'سند', {
    body: m.b || n.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: m.tag || 'sanad', renotify: true,
    dir: 'auto', vibrate: /^sanad-crc:/.test(m.tag || '') ? [240, 120, 240, 120, 420] : [200, 100, 200], requireInteraction: /^sanad-crc:/.test(m.tag || ''), data: { u: m.u || './', n: String(m.n || '').slice(0, 120) }   // v9.87: n = رقم الشي (مهمة · تعميم) · v9.84: التعاميم الرسمية باهتزاز مميز وتبقى لين تنفتح
  }));
});
/* v9.87: الضغط على الإشعار ← سند يفتح على مكانه بالضبط: مفتوح ← نرسل له الرقم (push-open) ونقدّمه · مسكّر ← نفتحه بالرابط (?n=) */
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var dd = e.notification.data || {}, n = String(dd.n || '').slice(0, 120);
  var u = new URL(dd.u || (n ? './?n=' + encodeURIComponent(n) : './'), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (ws) {
    for (var i = 0; i < ws.length; i++) if (ws[i].url.indexOf(self.registration.scope) === 0 && 'focus' in ws[i]) {
      var w = ws[i];
      if (n) { try { w.postMessage({ sanad: 'push-open', n: n }); } catch (x) {} }
      return w.focus().catch(function () { return self.clients.openWindow(u); });
    }
    return self.clients.openWindow(u);
  }));
});
