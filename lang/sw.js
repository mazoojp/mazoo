/* GIỮ GAME TRONG MÁY (đợt 40, chủ 25/12/2026: "có cách nào cho người dùng tải 1 lần rồi dùng ấy, đợi tải lâu 1 chút cũng được").
   Hình trong game đã được src/nap.js cất ở kho 'ldn-hinh' (soát từng tệp đúng cỡ, đúng mã băm). Tệp này lo phần còn lại: mã, kiểu chữ màu, ảnh bìa, vài hình nền của bảng nút, để lần sau mở là lấy ngay trong máy.
   - Trang index.html: luôn hỏi mạng trước (có bản mới là thấy ngay), mạng quá 5 giây hoặc mất mạng thì dùng bản đã cất.
   - b/<bản>/..., tệp có ?v=, ?h=: tên đã gắn với nội dung, không bao giờ đổi, nên lấy trong máy trước. Có bản mã mới thì xoá bản mã cũ.
   - Nhạc nền (assets/am, đợt 41): tên tệp có mã băm nên cũng lấy trong máy trước; bài nào thay bản mới (mã băm mới) thì xoá bản cũ. Lời nói (assets/am/noi) cũng vậy, tải khi cần; mỗi lần tệp này đổi thì dọn lời cũ một lượt.
   - Còn lại (ảnh bìa, nền bảng): đưa ngay bản trong máy, đồng thời hỏi mạng xem có bản mới không để dành cho lần sau.
   Muốn bỏ hẳn: đổi tệp này thành bản chỉ gọi registration.unregister() và xoá các kho tên ldn-ma-*. */
const K = 'ldn-ma-1', HINH = 'ldn-hinh', GOC = new URL('./', self.location.href).pathname, nguyen = r => r && r.status === 200 && r.type === 'basic' && !r.redirected;
const AM = /^(assets\/am\/.+)\.[0-9a-f]{8,10}\.m4a$/;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('ldn-ma-') && k !== K) await caches.delete(k); await self.clients.claim(); const c = await caches.open(K); for (const q of await c.keys()) if (q.url.includes('/assets/am/noi/')) await c.delete(q); })()));
const cat = async (khoa, r) => { try { const c = await caches.open(K); await c.put(khoa, r); const a0 = new URL(khoa.url || khoa), am = a0.pathname.slice(GOC.length).match(AM); if (am) { for (const q of await c.keys()) { const v = new URL(q.url).pathname, m = v.slice(GOC.length).match(AM); if (m && m[1] === am[1] && v !== a0.pathname) await c.delete(q); } return; } const b = String(khoa.url || khoa).match(/\/b\/([0-9a-f]{6,})\/src\/main\.js/); if (b) for (const q of await c.keys()) { const m = q.url.match(/\/b\/([0-9a-f]{6,})\//), v = new URL(q.url).searchParams.get('v'); if ((m && m[1] !== b[1]) || (v && v !== b[1])) await c.delete(q); } } catch {} };
const trang = async u => {   /* trang chính */
  const khoa = new URL(GOC, u).href, cu = () => caches.open(K).then(c => c.match(khoa)); let het; const cho = new Promise(ok => { het = setTimeout(ok, 5000); });
  const mang = fetch(u.href, { cache: 'no-cache', credentials: 'same-origin' }).then(async r => { if (nguyen(r)) await cat(khoa, r.clone()); return r.redirected ? Response.redirect(r.url, 302) : r; });
  try { const r = await Promise.race([mang, cho]); clearTimeout(het); if (r && r.status < 500) return r; return (await cu()) || r || await mang; } catch (e) { clearTimeout(het); const r = await cu(); if (r) return r; throw e; } };
const mayTruoc = async q => { const c = await caches.open(K), r = (await c.match(q)) || (await (await caches.open(HINH)).match(q)); if (r) return r; const m = await fetch(q); if (nguyen(m) && !new URL(q.url).searchParams.has('h')) await cat(q, m.clone()); return m; };
const vuaDua = async (q, e) => { const c = await caches.open(K), r = await c.match(q), m = fetch(q).then(async x => { if (nguyen(x)) await cat(q, x.clone()); return x; }); if (!r) return m; e.waitUntil(m.catch(() => {})); return r; };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(GOC) || q.headers.has('range') || q.cache === 'no-store' || q.cache === 'reload') return;
  const p = u.pathname.slice(GOC.length); if (u.searchParams.has('_') || u.searchParams.has('r') || p === 'sw.js') return;   /* hỏi bản mới, tải lại tệp lệch: để nguyên cho đi thẳng ra mạng */
  if (q.mode === 'navigate') { if (p === '' || p === 'index.html') e.respondWith(trang(u)); return; }
  if (/^b\/[0-9a-f]{6,}\//.test(p) || u.searchParams.has('v') || u.searchParams.has('h') || AM.test(p)) return e.respondWith(mayTruoc(q));
  if (p.startsWith('assets/')) return e.respondWith(vuaDua(q, e));
});
/* lần đầu vào, trang tải xong trước khi tệp này kịp chạy: main.js gửi danh sách những tệp vừa dùng để cất luôn, khỏi phải tới lần thứ hai mới đủ */
self.addEventListener('message', e => { const ds = e.data && e.data.giu; if (!Array.isArray(ds)) return; e.waitUntil((async () => { const c = await caches.open(K); for (const x of ds.slice(0, 160)) try { const u = new URL(x); if (u.origin !== self.location.origin || !u.pathname.startsWith(GOC) || await c.match(u.href)) continue; const r = await fetch(u.href); if (nguyen(r)) await c.put(u.href, r); } catch {} })()); });
