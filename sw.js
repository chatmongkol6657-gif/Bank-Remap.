const CACHE_VERSION = "tg-lite-v2026.12";
const SHELL_CACHE = `shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `runtime-${CACHE_VERSION}`;

// รายการไฟล์หลักของแอป (App Shell) ที่ต้องโหลดเก็บไว้ใช้งานแบบ Offline 100%
const APP_SHELL = [
  "./",
  "./index.html",
  "./setup.html",
  "./update.html",
  "./app_ble.js",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png"
];

// 1. INSTALL: โหลดไฟล์หลักทั้งหมดลง Cache ทันทีที่ติดตั้ง
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      // ใช้ Promise.allSettled เพื่อไม่ให้พังทั้งชุดหากไฟล์ไอคอนบางตัวไม่มีอยู่จริง
      await Promise.allSettled(
        APP_SHELL.map((url) =>
          fetch(url, { cache: "reload" }).then((res) => {
            if (res.ok) return cache.put(url, res);
          })
        )
      );
    })
  );
  self.skipWaiting();
});

// 2. ACTIVATE: ลบ Cache เวอร์ชันเก่าทิ้งทันที และเข้าควบคุมหน้าเว็บทุกแท็บ
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== SHELL_CACHE && key !== RUNTIME_CACHE)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

// 3. FETCH: แยกกลยุทธ์การดึงข้อมูลตามประเภทของ Request
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // ข้าม Request ที่ไม่ใช่ GET (เช่น POST /api/setup หรือ POST /update)
  if (req.method !== "GET") return;

  // ข้าม API เรียลไทม์ของ ESP32, การอัปโหลด OTA และระบบดักจับ Error
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/update") ||
    url.pathname.startsWith("/__err") ||
    url.hostname === "192.168.4.1"
  ) {
    return;
  }

  // กลยุทธ์ A: ฟอนต์ Google Fonts (Cache-First ตลอดกาล เพื่อไม่ให้เสียเวลาโหลดซ้ำ)
  if (url.hostname.includes("googleapis.com") || url.hostname.includes("gstatic.com")) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req)
            .then((res) => {
              if (res.ok) cache.put(req, res.clone());
              return res;
            })
            .catch(() => new Response("", { status: 408 }));
        })
      )
    );
    return;
  }

  // กลยุทธ์ B: ไฟล์แอปหลัก (Stale-While-Revalidate)
  // เปิดหน้าจอจาก Cache ทันทีใน 0.01 วินาที (Offline-First) พร้อมแอบเช็กอัปเดตเบื้องหลังเมื่อมีเน็ต
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(SHELL_CACHE).then((cache) =>
        cache.match(req, { ignoreSearch: true }).then((cached) => {
          const networkFetch = fetch(req)
            .then((res) => {
              if (res && res.ok) {
                cache.put(req, res.clone());
              }
              return res;
            })
            .catch(() => null);

          // คืนค่าจาก Cache ทันทีถ้ามี (ขี่ในป่าไร้เน็ตเปิดติด 100%)
          if (cached) return cached;

          // หากไม่มีใน Cache ให้รอจากเน็ต หรือ fallback กลับไปที่ index.html
          return networkFetch.then((res) => res || cache.match("./index.html"));
        })
      )
    );
  }
});

// 4. MESSAGE: รองรับคำสั่งบังคับอัปเดตหรือล้าง Cache จากหน้าตั้งค่า
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
  }
  if (event.data === "CLEAR_CACHE") {
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))));
  }
});
