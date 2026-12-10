const CACHE_NAME = 'haram-city-sofaraa-v1.2';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

// تثبيت ملف التشغيل وتخزين ملفات التطبيق الأساسية للعمل السريع
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

// مسح أي كاش قديم بأثر رجعي لضمان وصول أي تحديث جديد للتطبيق لجميع الخدام فوراً
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// استراتيجية ذكية:
// - استثناء طلبات قاعدة بيانات Firebase الحية (لأن Firebase يدير طابور الأوفلاين الخاص به تلقائياً)
// - تخزين ملفات التطبيق والخطوط والأيقونات تلقائياً لتعمل 100% أوفلاين عند ضعف الشبكة
self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  if (
    url.includes('firestore.googleapis.com') ||
    url.includes('identitytoolkit.googleapis.com') ||
    event.request.method !== 'GET'
  ) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone)).catch(() => {});
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('', { status: 503, statusText: 'Offline' });
        });
      })
  );
});