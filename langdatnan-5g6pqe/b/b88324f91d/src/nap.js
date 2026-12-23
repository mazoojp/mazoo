/* Ống nạp game: tải sẵn hình về máy, giữ trong kho của trình duyệt (CacheStorage) theo mã băm, lần sau vào không tải lại.
   Danh sách: assets/ds.json do tranh/ds.mjs ghi: { đường dẫn: [cỡ, mã băm] }. */
const KHO = 'ldn-hinh', CO = new Map(); let DS = {}, kho = null;
/* đường dẫn hình đã nằm trong máy; chưa có thì trả đường dẫn gốc */
export const duong = u => CO.get(u) || (DS[u] ? u + '?h=' + DS[u][1] : u);
export const doc = async () => { try { DS = await (await fetch('assets/ds.json', { cache: 'no-cache' })).json(); } catch { DS = {}; } try { kho = await caches.open(KHO); } catch { kho = null; } };
const lay = async (u, them) => {
  if (CO.has(u) || !DS[u]) return; const [co, h] = DS[u], khoa = u + '?h=' + h; let r = kho && await kho.match(khoa).catch(() => null), b;
  if (r) { b = await r.blob(); them(co); }
  else { r = await fetch(khoa); if (!r.ok) throw new Error('thiếu ' + u); const kieu = r.headers.get('content-type') || 'image/webp'; let n = 0; if (r.body && r.body.getReader) { const d = r.body.getReader(), m = []; for (;;) { const { done, value } = await d.read(); if (done) break; m.push(value); const k = Math.min(value.length, co - n); n += k; them(k); } b = new Blob(m, { type: kieu }); } else b = await r.blob(); them(co - n); if (kho) kho.put(khoa, new Response(b, { headers: { 'content-type': kieu } })).catch(() => {}); }
  CO.set(u, URL.createObjectURL(b));
};
/* nạp một nhóm, sáu luồng một lúc; tien(đã nạp, tổng) */
export async function nap(ds, tien = () => {}, luong = 6) {
  ds = ds.filter(u => DS[u] && !CO.has(u)); const tong = ds.reduce((s, u) => s + DS[u][0], 0) || 1; let da = 0, i = 0; const them = n => { da += n; tien(da, tong); }; ds.sort((a, b) => DS[b][0] - DS[a][0]);
  await Promise.all(Array.from({ length: luong }, async () => { while (i < ds.length) { const u = ds[i++]; for (let l = 0; ; l++) try { await lay(u, them); break; } catch (e) { if (l > 2) { console.warn(e.message); break; } await new Promise(r => setTimeout(r, 500 * (l + 1))); } } }));
}
export const nhom = f => Object.keys(DS).filter(f);
/* bỏ bản cũ khỏi kho cho nhẹ máy */
export async function don() { if (!kho) return; const giu = new Set(Object.entries(DS).map(([u, d]) => new URL(u + '?h=' + d[1], location.href).href)); for (const q of await kho.keys()) if (!giu.has(q.url)) kho.delete(q); }
