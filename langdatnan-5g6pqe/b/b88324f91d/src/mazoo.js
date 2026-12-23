/* MÁY CHỦ MAZOO: vườn ở đây CHÍNH LÀ vườn Nông Trại Vui của người chơi (farm/u/<mã> trên máy chủ mazoo-farm), không chép ra bản thứ hai, nên cấp, xu, kho, luống hai game lúc nào cũng như nhau.
   Máy chỉ gửi TÊN việc và đối số; máy chủ chạy luật rồi trả vườn mới. db.js là bản chép nguyên của masoi-web/db.js.
   Thử ở máy: thêm ?mz=<cổng> để nối bản máy chủ chạy ở localhost thay cho máy chủ thật. */
import * as DB from './db.js';
const NHA = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), CONG = new URLSearchParams(location.search).get('mz'), TOK = 'ldn_wtok', TEN = 'ldn_mz_ten', RA = 'ldn_mz_ra';   /* phiên riêng của game này: đổi hay thoát tài khoản ở đây không đụng Nông Trại Vui (farm_wtok) */
export const MAYTHU = NHA && /^\d{4,5}$/.test(CONG || ''); window.DB_URL = MAYTHU ? `ws://${location.hostname}:${CONG}/ws` : 'wss://mazoo-farm.mazoo.workers.dev/ws';
const db = () => DB.getDatabase(), ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, bo: k => { try { localStorage.removeItem(k); } catch {} } };
/* tài khoản đang vào: {id, ten} hoặc null */
const doc1 = k => { try { return JSON.parse(ls.get(k) || 'null'); } catch { return null; } }, con = o => !!(o && o.id && o.token && o.exp > Date.now());
export const ai = () => { let o = doc1(TOK); if (!con(o)) { o = ls.get(RA) ? null : doc1('farm_wtok'); if (!con(o)) return null; const c = doc1('caro_auth'); ls.set(TOK, JSON.stringify({ id: o.id, token: o.token, exp: o.exp })); if (c && c.key === o.id && c.name) ls.set(TEN, c.name); else ls.bo(TEN); }   /* đang đăng nhập Nông Trại Vui trên cùng web thì vào thẳng */
  return { id: o.id, ten: ls.get(TEN) || o.id }; };
export async function dangNhap(ten, mk) { const r = await DB.login(db(), ten, mk); if (r.ok) { ls.set(TEN, r.name || ten); ls.bo(RA); } return r; }
/* lập tài khoản mới, đổi mật khẩu: cùng một sổ tài khoản với Nông Trại Vui. Máy chủ tự kiểm tên, mật khẩu và báo lỗi */
export async function taoTk(ten, mk) { const r = await DB.register(db(), ten, mk); if (r.ok) { ls.set(TEN, r.name || ten); ls.bo(RA); } return r; }
export async function doiMk(mk, moi) { const a = ai(); return a ? DB.changePw(db(), a.ten, mk, moi) : { ok: false, m: 'Hết phiên đăng nhập, vào lại giúp nhé.' }; }
export const dangXuat = () => { ls.bo(TOK); ls.bo(TEN); ls.set(RA, '1'); };
export const lech = () => (MO ? db().off || 0 : 0);
/* cú chạm thật gần nhất, gửi kèm như Nông Trại Vui (máy chủ ghi sổ dấu hiệu dùng tool) */
let chamT = 0, chamP = '', MO = false; for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, e => { if (!e.isTrusted) return; chamT = Date.now(); chamP = e.clientX || e.clientY ? Math.round(e.clientX) + ',' + Math.round(e.clientY) : ''; }, { capture: true, passive: true });
const goi = (n, g) => DB.act(db(), n, g, { z: (Date.now() - chamT < 6000 ? 1 : 0) + 10, p: chamP });

/* ---------- hàng đợi: từng việc một, đúng thứ tự người chơi làm ---------- */
const HANG = []; let dang = false, goc = null, coGoc = false, B = { dat() {}, xong() {}, mat() {}, het() {} }; const LUOT = [];   /* máy chủ cho 60 việc mỗi 10 giây; giữ dưới 50 */
export const ranh = () => !dang && !HANG.length, dangCho = () => HANG.length;
export function lam(viec) { return new Promise(xong => { HANG.push({ viec, xong }); chay(); }); }
async function chay() {
  if (dang) return; dang = true;
  while (HANG.length) {
    const q = HANG[0], nay = Date.now(); while (LUOT.length && nay - LUOT[0] > 10000) LUOT.shift(); if (LUOT.length >= 50) { await new Promise(x => setTimeout(x, 10050 - (nay - LUOT[0]))); continue; } LUOT.push(Date.now());
    let r; try { r = await goi(q.viec[0], q.viec.slice(1)); } catch { r = null; }
    if (!r) { const bo = HANG.splice(0); for (const z of bo) z.xong({ ok: false, mat: 1, m: '' }); B.mat(); setTimeout(dongBo, 2500); break; }   /* mất mạng: không biết việc đã tới chưa, bỏ các việc sau rồi hỏi lại máy chủ */
    HANG.shift(); if (r.auth) { HANG.splice(0).forEach(z => z.xong({ ok: false, m: '' })); q.xong({ ok: false, m: '' }); dang = false; return B.het(); }
    if (r.slow) { await new Promise(x => setTimeout(x, 3000)); if (!(q.lan > 2)) { q.lan = (q.lan || 0) + 1; HANG.unshift(q); continue; } } if (r.F) { goc = r.F; coGoc = true; } else if (!r.ok && goc) coGoc = true;   
    const f = r.F; delete r.F; r.coF = !!f; if (!HANG.length) trai(true); B.xong(q.viec, r); q.xong(r);
  }
  dang = false; trai();
}
/* hết việc chờ thì vườn trên màn hình lấy đúng theo máy chủ */
function trai(ep) { if (!coGoc || (!ep && !ranh())) return; coGoc = false; B.dat(goc); }
let dbT = 0; export const dongBo = () => { if (!MO || !ranh() || Date.now() - dbT < 1500) return; dbT = Date.now(); return lam(['sync']); };

/* ---------- vào vườn ---------- */
const P = id => 'farm/u/' + id, RP = id => 'farm/ldn/' + id;
export async function vao(id, nghe) {
  B = { ...B, ...nghe }; MO = true; const F = await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('chậm')), 20000); goi('sync', []).then(r => { clearTimeout(t); r && r.F ? (goc = r.F, ok(r)) : no(Object.assign(new Error(r && r.m || 'lỗi'), { het: !!(r && r.auth) })); }, no); });
  DB.onValue(DB.ref(db(), P(id)), s => { const v = s.val(); if (!v || v._an) return; goc = v; coGoc = true; trai(); });   /* chơi ở Nông Trại Vui, người khác ghé vườn: thấy ngay ở đây */
  DB.onValue(DB.ref(db(), 'farm/ev/tet'), s => B.tet && B.tet(s.val()));
  const nhip = () => { if (!document.hidden) DB.update(DB.ref(db()), { [P(id) + '/seen']: Date.now() + lech() }).catch(() => {}); }; nhip(); setInterval(nhip, 25000); return F;
}
/* đồ riêng của Làng Đất Nặn. null = máy chủ chưa có phần này */
export async function docRieng(id) { try { return (await DB.get(DB.ref(db(), RP(id)))).val() || {}; } catch { return null; } }
/* số liệu chung của cả làng (chợ, hàng xóm, Thần Khỉ): xem = nghe liên tục, trả hàm ngừng nghe; doc = hỏi một lần */
export const xem = (duong, cb) => DB.onValue(DB.ref(db(), duong), s => cb(s.val()));
export const doc = async duong => { try { return (await DB.get(DB.ref(db(), duong))).val(); } catch { return null; } };
