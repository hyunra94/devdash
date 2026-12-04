// 홈 화면 설치용 최소 서비스 워커: 페이지 셸만 캐시, 데이터는 항상 네트워크
const CACHE = "devdash-v7";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // Supabase 호출은 그대로 통과
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});

// 웹 푸시 알림 (devdash-notify 함수가 보냄)
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: "내 기기", body: e.data?.text() || "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "내 기기", {
    body: d.body || "",
    tag: d.tag,
    renotify: true,
    icon: "icon.svg",
    badge: "icon.svg",
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) if ("focus" in c) { c.navigate(self.registration.scope).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(self.registration.scope);
  })());
});
