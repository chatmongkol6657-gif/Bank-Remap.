const CACHE_NAME = 'bank-remap-v70-cache-v1';

// รายการไฟล์ทั้งหมดที่จะเก็บลงหน่วยความจำเครื่องเพื่อใช้งานแบบออฟไลน์
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './update.html',
  './setup.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

// 1. ติดตั้ง Service Worker และเก็บไฟล์ลง Cache
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// 2. ลบ Cache เวอร์ชันเก่าออกอัตโนมัติเมื่อมีการอัปเดตเวอร์ชันใหม่
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// 3. ดึงข้อมูล: หากมีอินเทอร์เน็ตจะอัปเดตไฟล์ใหม่ให้ด้วย แต่ถ้าออฟไลน์จะดึงจาก Cache มาเปิดทันที
self.addEventListener('fetch', (event) => {
  // ข้ามการแคชสำหรับคำขอที่ไม่ใช่ GET
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // อัปเดตไฟล์ล่าสุดลง Cache เสมอเมื่อต่อเน็ต
        const responseClone = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseClone);
        });
        return networkResponse;
      })
      .catch(() => {
        // หากไม่มีเน็ต ให้เปิดจาก Cache ในเครื่องทันที
        return caches.match(event.request);
      })
  );
});
