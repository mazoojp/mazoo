/* Ống nạp game: tải sẵn hình về máy, giữ trong kho của trình duyệt (CacheStorage) theo mã băm, lần sau vào không tải lại.
   Danh sách hình: { đường dẫn: [cỡ, mã băm] } do tranh/ds.mjs ghi. Trên web MỖI BẢN MÃ có danh sách riêng của nó (b/<bản>/ds.json, dung_web.py chép vào)
   để mã và danh sách hình luôn cùng một đợt; ở máy thử (không có b/) thì đọc assets/ds.json.
   Tệp nào cũng phải đúng cỡ và đúng mã băm mới được dùng, được cất vào kho. Tệp lệch (trang đã lên bản mới hơn, hoặc máy chủ phát tệp còn giữ bản cũ) thì bỏ,
   tải lại, và báo 'ldn-lech' cho main.js soát bản mới. Lý do: 24/12/2026 mã cũ đọc tấm tranh lớn mới nên cây hiện thành hình khác. */
const KHO = 'ldn-hinh', TO = 1e6, CO = new Map(), SAI = new Map(), RIENG = /\/b\/[0-9a-f]{6,}\/src\//.test(import.meta.url); let DS = {}, kho = null, daBao = 0;
/* Địa chỉ game đổi sang thư mục ngắn (24/12/2026, chủ: "đổi thành link ngắn cho dễ nhớ dễ vào"). Kho hình của trình duyệt đánh khoá theo địa chỉ đầy đủ,
   nên hình đã tải ở thư mục cũ phải dò lại theo địa chỉ cũ, kẻo ai cũng phải tải lại 50 MB. Tìm thấy thì vẫn soát cỡ, mã băm rồi mới dùng và chép sang khoá mới; don() sẽ xoá khoá cũ. */
const TMCU = ['langdatnan-5g6pqe'], khoaCu = khoa => { const u = new URL(khoa, location.href), m = u.pathname.match(/^(.*\/)([^/]+)(\/assets\/.*)$/); return m ? TMCU.filter(t => t !== m[2]).map(t => u.origin + m[1] + t + m[3] + u.search) : []; };
export const LECH = new Set();   /* hình tải mấy lần vẫn lệch: dùng thẳng đường dẫn gốc, không cất kho */
/* đường dẫn hình đã nằm trong máy; chưa có thì trả đường dẫn gốc */
export const duong = u => CO.get(u) || (DS[u] ? u + '?h=' + DS[u][1] : u);
const layDs = async (u, o) => { const r = await fetch(u, o); if (!r.ok) throw new Error('ds ' + r.status); const d = await r.json(); if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('ds hỏng'); return d; };
const baoLech = u => { console.warn('hình lệch bản:', u); if (daBao) return; daBao = 1; try { dispatchEvent(new CustomEvent('ldn-lech', { detail: u })); } catch {} };
export const doc = async () => {
  DS = {}; if (RIENG) for (let l = 0; l < 3 && !Object.keys(DS).length; l++) try { DS = await layDs(new URL('../ds.json', import.meta.url), l ? { cache: 'reload' } : undefined); } catch { await new Promise(r => setTimeout(r, 400 * (l + 1))); }
  if (!Object.keys(DS).length) { if (RIENG) baoLech('ds.json'); try { DS = await layDs('assets/ds.json', { cache: 'no-cache' }); } catch { DS = {}; } }
  try { kho = await caches.open(KHO); } catch { kho = null; }
};
const bam = async b => { try { const d = new Uint8Array(await crypto.subtle.digest('SHA-1', await b.arrayBuffer())); let s = ''; for (let i = 0; i < 5; i++) s += d[i].toString(16).padStart(2, '0'); return s; } catch { return ''; } };
/* đúng tệp: đúng cỡ; ky = soát thêm mã băm (máy không tính được mã băm thì tin theo cỡ) */
const dung = async (b, co, h, ky) => b.size === co && (!ky || (await bam(b) || h) === h);
const lay = async (u, them) => {
  if (CO.has(u) || !DS[u]) return; const [co, h] = DS[u], khoa = u + '?h=' + h; let r = kho && await kho.match(khoa).catch(() => null), b = null;
  if (r) { b = await r.blob(); if (!await dung(b, co, h, co > TO)) { b = null; kho.delete(khoa).catch(() => {}); } }   /* kho giữ nhầm tệp: bỏ đi, tải lại */
  if (!b && kho) for (const cu of khoaCu(khoa)) { const rc = await kho.match(cu).catch(() => null); if (!rc) continue; const bc = await rc.blob(); if (await dung(bc, co, h, co > TO)) { b = bc; kho.put(khoa, new Response(bc, { headers: { 'content-type': rc.headers.get('content-type') || 'image/webp' } })).catch(() => {}); break; } }   /* hình đã có sẵn từ thư mục cũ */
  if (b) them(co);
  else {
    const lan = SAI.get(u) || 0; r = await fetch(lan ? khoa + '&r=' + lan + Date.now().toString(36) : khoa, lan ? { cache: 'no-store' } : undefined); if (!r.ok) throw new Error('thiếu ' + u);
    const kieu = r.headers.get('content-type') || 'image/webp'; let n = 0; if (r.body && r.body.getReader) { const d = r.body.getReader(), m = []; for (;;) { const { done, value } = await d.read(); if (done) break; m.push(value); const k = Math.min(value.length, co - n); n += k; them(k); } b = new Blob(m, { type: kieu }); } else b = await r.blob();
    if (!await dung(b, co, h, 1)) { them(-n); SAI.set(u, lan + 1); baoLech(u); const e = new Error('lệch ' + u); e.lech = 1; throw e; }
    them(co - n); if (kho) kho.put(khoa, new Response(b, { headers: { 'content-type': kieu } })).catch(() => {});
  }
  LECH.delete(u); CO.set(u, URL.createObjectURL(b));
};
/* nạp một nhóm, sáu luồng một lúc; tien(đã nạp, tổng). Tệp lệch thì thử lại thưa hơn (tấm tranh lớn chờ lâu hơn vì lệch là hỏng cả màn hình) */
export async function nap(ds, tien = () => {}, luong = 6) {
  ds = ds.filter(u => DS[u] && !CO.has(u)); const tong = ds.reduce((s, u) => s + DS[u][0], 0) || 1; let da = 0, i = 0; const them = n => { da += n; tien(da, tong); }; ds.sort((a, b) => DS[b][0] - DS[a][0]);
  await Promise.all(Array.from({ length: luong }, async () => { while (i < ds.length) { const u = ds[i++]; for (let l = 0; ; l++) try { await lay(u, them); break; } catch (e) { if (l > 2) { console.warn(e.message); if (e.lech) LECH.add(u); break; } await new Promise(r => setTimeout(r, e.lech && DS[u][0] > TO ? [1500, 3000, 5000][l] : 500 * (l + 1))); } } }));
}
export const nhom = f => Object.keys(DS).filter(f);
/* bỏ bản cũ khỏi kho cho nhẹ máy */
export async function don() { if (!kho) return; const giu = new Set(Object.entries(DS).map(([u, d]) => new URL(u + '?h=' + d[1], location.href).href)); for (const q of await kho.keys()) if (!giu.has(q.url)) kho.delete(q); }
