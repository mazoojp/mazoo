/* Lớp bọc luật: dùng nguyên farm_rules.js của Nông Trại Vui, chỉ thêm phần cho game mới chơi một mình (bản thử, lưu trong trình duyệt). */
import * as R from '../farm_rules.js'; import * as M from './mazoo.js'; import { BOLE, LOAIL, dipNay } from './le.js';
export { R };
export const { CROPS, PENS, PRODUCTS, MATS, FERT, THING } = R;
for (const t of [THING, PRODUCTS]) if (t.flour?.n === 'Túi bột mì') t.flour = { ...t.flour, n: 'Hũ bột mì' };   // tranh vẽ cái hũ
export const CAY = Object.keys(CROPS).filter(k => !CROPS[k].tet).sort((a, b) => CROPS[a].lv - CROPS[b].lv);
export const NUOI = ['hen', 'duck', 'pig', 'cow', 'deer', 'dragon'];
export const LANG = ['Bà Tư bán phở', 'Bác Sáu tiệm thuốc', 'Chị Bảy quán cơm', 'Cậu Tám thợ may', 'Cô giáo Hạnh', 'Anh Ba đầu bếp', 'Chú Năm đánh cá', 'Chú Hai bưu tá', 'Bé Na tiệm chè'];
const LOI = ['Cho {n} xin mớ này nha!', 'Hàng nhà bé ngon nhất làng!', 'Lẹ lẹ giùm nghen, khách đợi!', 'Nay nấu món đặc biệt đó!', 'Nhớ lựa trái tươi nha!', 'Có gì gửi xe ba gác cho nhanh!', 'Cảm ơn bé nhiều nha!'];
export const TK = (() => { try { return JSON.parse(localStorage.getItem('ldn_tk') || 'null'); } catch { return null; } })();   // tài khoản đang vào (tk.js ghi), null = chơi thử
/* hai máy chủ (23/12/2026). 1 Mazoo: vườn dùng chung với Nông Trại Vui, nằm trên máy chủ mazoo-farm (mazoo.js). 2 Đất Nặn: vườn riêng của game này, dùng đúng chỗ lưu của Làng Sen trước đây.
   Vườn ở Làng Tre, Mai, Dừa cũ (khoá :s2, :s3, :s4) không còn hiện ra nhưng vẫn nằm nguyên trong máy. */
export const SV = [[1, 'Mazoo', 'mazoo'], [2, 'Đất Nặn', 'datnan']];
export const KEYTHU = 'ldn_save_v1'; const PHUT = 60000, khoaSv = n => (n === 1 ? 'ldn_mz_xem' : TK ? KEYTHU + ':' + TK.uid : KEYTHU), KSV = 'ldn_maychu';
export let sv = SV.some(z => z[0] === +localStorage.getItem(KSV)) ? +localStorage.getItem(KSV) : 0, KEY = khoaSv(sv || 2), MZ = sv === 1;   // 0 = chưa chọn lần nào
export const khoaKhach = () => KEYTHU;   // vườn chơi thử, để mang vào tài khoản mới
let svF = 0;   /* vườn đang nằm trong bộ nhớ là của máy chủ nào. Vườn Mazoo KHÔNG BAO GIỜ được ghi vào chỗ của Đất Nặn (và ngược lại) */
export const chonSv = n => { if (F && svF && n !== svF) { luuNgay(); khoaLuu = true; clearTimeout(hen); } sv = n; MZ = n === 1; KEY = khoaSv(n); localStorage.setItem(KSV, n); };
export const cuaMz = () => svF === 1;
export const xemSv = n => { try { const f = JSON.parse(localStorage.getItem(khoaSv(n)) || 'null'); return f && (f.p || n === 1) ? { lv: f.lv, ten: f.name } : null; } catch { return null; } };
const p = new URLSearchParams(location.search);
export const THU = p.has('thu') && ['localhost', '127.0.0.1'].includes(location.hostname);   // chế độ thử trên máy: có nút tua giờ
let lech = 0;
export const gio = () => Date.now() + (MZ ? M.lech() : lech);
export const tua = ms => { lech += ms; F._lech = lech; bu(); luu(); };
export let F = null;

export function tai() {
  if (MZ) throw new Error('vườn Mazoo phải mở bằng vaoMz'); svF = sv || 2;
  try { F = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { F = null; }
  const moi = !F;
  if (moi) {
    const t = gio(); F = R.newFarm('Bé Na', t); F.nvat = 'na'; F.hd5 = 0; F.id = 'ldn' + Math.floor(Math.random() * 1e9); F.gold = 150; F.inv = { carrot: 4, strawberry: 2 }; F.sl = 1; F.sv2 = 1; F.hs = {}; F.hd3 = 0;
    for (let i = 0; i < 3; i++) F.p['p' + i] = { c: 'carrot', at: t - 6 * PHUT, w: 0, k: 1 };   // ba luống chín sẵn để người mới gặt ngay
  }
  if (THU) lech = +F._lech || 0;
  R.norm(F); giuDo(); if (F.hd3 == null) F.hd3 = 0; if (F.hd5 == null) F.hd5 = F.hd3 >= 4 ? 99 : 0; bu(); lenCap(); don(); luu(); return moi;
}
let hen = 0;
export function luu() { if (MZ) return luuRieng(); clearTimeout(hen); hen = setTimeout(luuNgay, 250); }
let khoaLuu = false; export const thayVuon = s => { khoaLuu = true; clearTimeout(hen); localStorage.setItem(KEY, s); };   // đặt vườn khác vào chỗ lưu rồi tải lại trang
let khiLuu = null; export const nghe = f => { khiLuu = f; };   // tk.js nghe để chép vườn lên máy chủ
export function luuNgay() { if (khoaLuu || MZ || svF === 1 || !F) return; try { F._luc = gio(); localStorage.setItem(KEY, JSON.stringify(F)); khiLuu && khiLuu(F); } catch {} }
/* không đặt tên thì được 'Bé Na 1', người sau 'Bé Na 2', 3... (nam: 'Bé Tí 1'...). Đếm theo máy; F.ten0 giữ tên này để sau xoá trắng ô tên thì trả lại đúng nó */
const KTEN = 'ldn_soten', demTen = () => { try { return JSON.parse(localStorage.getItem(KTEN)) || {}; } catch { return {}; } };
export const tenMoi = nam => (nam ? 'Bé Tí ' : 'Bé Na ') + ((+demTen()[nam ? 'ti' : 'na'] || 0) + 1);
export function dungTen(nam) { const t = tenMoi(nam), d = demTen(), k = nam ? 'ti' : 'na'; d[k] = (+d[k] || 0) + 1; localStorage.setItem(KTEN, JSON.stringify(d)); F.ten0 = t; return t; }
export function xoaHet() { if (MZ) return; clearTimeout(hen); localStorage.removeItem(KEY); }
addEventListener('pagehide', () => F && localStorage.getItem(KEY) && luuNgay());

/* quà lên cấp: mỗi cây mới tặng 3 hạt giống, thêm ít xu */
export function lenCap() {
  const tu = MZ ? slMz : F.sl || 1, den = F.lv || 1; if (den <= tu) return null;
  const cay = CAY.filter(k => CROPS[k].lv > tu && CROPS[k].lv <= den), chuong = NUOI.filter(k => PENS[k].lv > tu && PENS[k].lv <= den);
  if (MZ) { slMz = den; return { lv: den, cay: cay.filter(k => !CROPS[k].side), chuong, xu: 0 }; }   /* máy chủ đã tặng giống, không thưởng xu */
  cay.forEach(k => { F.inv[k] = (F.inv[k] || 0) + 3; }); const xu = den * 50; F.gold += xu; F.sl = den; return { lv: den, cay, chuong, xu };
}
/* đơn hàng: dưới cấp 5 chỉ hỏi cây đang trồng được; giao nhanh hơn cho người mới */
const bam = n => { let x = Math.imul((n >>> 0) + 101, 2654435761) >>> 0; x ^= x >>> 15; return Math.imul(x, 2246822519) >>> 0; };
export const nguoiDat = o => bam(o.n || 0) % 9;
export const loiDat = o => LOI[bam((o.n || 0) + 7) % LOI.length].replace('{n}', LANG[nguoiDat(o)].split(' ').slice(0, 2).join(' '));
export function don() {
  const B = R.ensureOrders(F, gio());
  if (F.lv < 5 && !MZ) for (const i of Object.keys(B.o)) { const o = B.o[i]; if (!o || o.de) continue; B.o[i] = donDe(o.n); }
  return B;
}
function donDe(n) {
  const ks = CAY.filter(k => CROPS[k].lv <= F.lv && !CROPS[k].side), h = bam(n), need = {}, a = ks[h % ks.length]; need[a] = 4 + h % 4;
  if (F.lv >= 2 && (h >>> 5) % 2) { const b = ks[(h >>> 8) % ks.length]; if (b !== a) need[b] = 2 + (h >>> 11) % 3; }
  const sv = Object.entries(need).reduce((s, [k, q]) => s + q * CROPS[k].price, 0); return { need, gold: Math.ceil(sv * 1.6 / 5) * 5 + 10, n, de: 1, who: '' };
}
export const giaoLau = () => MZ ? R.ORDER_SHIP_MS : (F.lv <= 2 ? 1 : F.lv <= 4 ? 3 : F.lv <= 6 ? 8 : F.lv <= 9 ? 15 : 30) * PHUT;
export const duDon = o => R.orderHave(F, o);
export function guiDon(i) {
  if (MZ) { const r = viecMz(() => R.sendOrder(F, i, gio()), ['sendOrder', i]); if (r.ok) { r.m = 'Xe ba gác lên đường!'; F.gd = (F.gd || 0) + 1; luu(); } return r; }
  const B = don(), o = B.o[i]; if (!o) return { ok: false, m: 'Đơn này không còn.' }; if (B.sh) return { ok: false, m: 'Xe đang giao đơn trước, đợi xe về nhé.' };
  const thieu = Object.entries(o.need).filter(([k, q]) => (F.inv[k] || 0) < q); if (thieu.length) return { ok: false, m: 'Còn thiếu ' + thieu.map(([k, q]) => q - (F.inv[k] || 0) + ' ' + THING[k].n).join(', ') };
  for (const [k, q] of Object.entries(o.need)) tru(k, q);
  const d = giaoLau(); B.sh = { t: gio() - (R.ORDER_SHIP_MS - d), slot: i, o: { who: LANG[nguoiDat(o)], gold: o.gold, n: o.n }, d }; delete B.o[i]; F.gd = (F.gd || 0) + 1; luu(); return { ok: true, m: 'Xe ba gác lên đường!' };
}
export const xeCon = () => R.shipLeft(F, gio());
export function xeVe() { if (MZ) { const r = VE.shift() || null; if (!r && F.ob?.sh && !xeCon()) M.dongBo(); return r; } const r = R.settleShip(F, gio()); if (r) { const t = Math.round(r.gold * .03 * (capNha() - 1)); if (t > 0) { F.gold += t; F.earn += t; r.gold += t; } don(); luu(); } return r; }
export function boDon(i) { if (MZ) return viecMz(() => R.rerollOrder(F, i, gio()), ['rerollOrder', i]); const r = R.rerollOrder(F, i, gio()); luu(); return r; }
export const cho = i => R.rerollReady(F, i, gio());

const tru = (k, q) => { F.inv[k] = (F.inv[k] || 0) - q; if (F.inv[k] <= 0) delete F.inv[k]; };
/* vườn */
export const o = i => R.plotState(F, i, gio());
export function gieo(i, c) {
  const C = CROPS[c]; let mua = 0; if (F.lv < C.lv) return { ok: false, m: `Cấp ${C.lv} mới trồng được ${C.n}.` };
  if (F.p['p' + i]) return { ok: false, m: '' };
  if (MZ) { if (!(F.inv[c] > 0)) return { ok: false, het: c, m: `Hết giống ${C.n}, ra chợ mua lại nhé.` }; return viecMz(() => R.plant(F, i, c, gio()), ['plant', i, c]); }
  if (!(F.inv[c] > 0)) { if (F.gold < C.seed) return { ok: false, m: `Hết giống ${C.n}, mua giống cần ${C.seed} xu.` }; F.gold -= C.seed; F.inv[c] = 1; mua = C.seed; }
  const r = R.plant(F, i, c, gio()); if (!r.ok && mua) { F.gold += mua; delete F.inv[c]; } r.mua = mua; luu(); return r;
}
/* lời của luật gốc có hình emoji và tên chỗ của game cũ: đổi cho khớp game này */
const DOI = [[/ở *Sở Địa Chính( \(trang Home\))?/g, 'ở bảng Nâng đất'], [/ \(xem ở Kho; dùng vào phiên đấu giá đất ở Chợ\)/g, ''], [/ở Chợ(?! làng)/g, 'ở Chợ làng'], [/thị trấn/g, 'cửa hàng'], [/ \(người máy\)/g, ''], [/, hãy trộm người chơi thật\.?/g, '.'], [/người máy/g, 'hàng xóm'], [/ra tab Vườn chọn loại phân rồi chạm ô cây đang lớn để dùng \(miễn phí\)/g, 'chọn công cụ Bón để dùng'], [/Vào tab Chuồng để mua con đầu tiên\./g, ''], [/Bạn nhận ảnh đại diện kỷ niệm *\./g, ''], [/tab Kho/g, 'Kho'], [/^\s*Mở bát:[\s,.]*/g, 'Mở bát rồi. '], [/tab Đơn hàng/g, 'bảng Đơn hàng'],
  /* chỗ để ở Nông Trại Vui khác chỗ để ở đây: chỉ cho đúng bảng */
  [/Vào Kho để chưng vào vườn!?/g, 'Mở bảng Thần Nông để chưng ra vườn.'], [/[Vv]ào Kho bấm "Chưng vào vườn"\.?/g, 'mở bảng Thần Nông để chưng ra vườn.'], [/Vào Kho, bấm (\S+ )?Nuôi để đón chó về nhà!?/gu, 'Mở bảng Giữ vườn để đem ra nuôi.'], [/[Vv]ào Kho để rao bán/g, 'Mở bảng Giữ vườn để rao bán'], [/[Vv]ào Kho để (?=nuôi|đem|cho)/g, 'mở bảng Giữ vườn để '], [/mua ở Cửa hàng, mục Đồ nghề/g, 'mua ở bảng Giữ vườn, mục Đồ nghề'], [/(xe rùa|thuốc tiêu chảy|Bùa giữ đất) \((\s*)mua ở Cửa hàng/g, '$1 ($2mua ở bảng Giữ vườn'], [/thuốc tiêu chảy ở Cửa hàng/g, 'thuốc tiêu chảy ở bảng Giữ vườn'], [/(gian )?Chùa \(tab Chợ\)/g, 'Chùa làng'], [/\(tab Chợ, gian Chùa\)/g, '(bảng Chùa làng)'], [/Vào tab Xưởng bấm (\S+ )?Nhận hàng/gu, 'Mở Xưởng làng bấm Nhận hàng'], [/vào tab Xưởng/g, 'mở Xưởng làng'], [/tab (Vườn|Trồng)/g, 'thanh công cụ']];
export const sach = m => { let s = String(m || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D\u{1F1E6}-\u{1F1FF}]/gu, '').replace(/ {2,}/g, ' '); for (const [a, b] of DOI) s = s.replace(a, b); return s.replace(/(?<![\d.,\/]|[Nn]ăm |[Mm]ới |Tết |Xuân )\d{4,}(?![\d.,]\d)/g, n => fmt(+n)).replace(/ +([.,!:;)])/g, '$1').replace(/\( +/g, '(').trim(); };
/* lam(luật, gửi): gửi(...đối số) cho biết việc này trên máy chủ Mazoo tên gì. Mảng rỗng = chỉ làm ở máy; chữ = lời từ chối; bỏ trống = Mazoo chưa có việc này */
const CUA = 'Món này đang chờ mở ở máy chủ Mazoo.', lam = (f, g) => (...a) => { if (MZ) { const v = g ? g(...a) : CUA; return typeof v === 'string' ? { ok: false, m: v } : viecMz(() => f(...a), v); } const r = f(...a); if (r && r.m) r.m = sach(r.m); luu(); return r; };
const tuoi1 = lam(i => R.water(F, i, gio()), i => ['water', i]);
export const tuoi = i => { const r = tuoi1(i); if (MZ && r.ok) for (let n = 1; n < R.WATER_MAX && (F.p['p' + i]?.w || 0) < R.WATER_MAX; n++) tuoi1(i); return r; };   /* Mazoo tưới đủ 3 lần mới rút 5%: chạm một cái là tưới đủ luôn */
export const sau = lam(i => R.killBug(F, i, gio()), i => ['killBug', i]);
export const gat = lam(i => R.harvest(F, i, gio()), i => ['harvest', i]);
export const bon = lam((i, k) => R.applyFert(F, i, k, gio()), (i, k) => ['applyFert', i, k]);
export const donXac = lam(i => R.clearDead(F, i, gio()), i => ['clearDead', i]), donPhan = lam(i => R.cleanSoil(F, i, gio()), i => ['cleanSoil', i]);   /* người chơi thật ném phân, phá luống (chỉ có ở Mazoo) */
export const nho = lam(i => R.uproot(F, i, gio()), i => ['uproot', i]);
/* đợt 20 (chủ: "Tăng ô đất"): máy chủ Đất Nặn không có sàn đấu giá (dân làng do máy đóng) nên ô 25 tới 34 mua thẳng bằng xu, giá nối tiếp giá khởi điểm đấu giá của Nông Trại Vui (40.000). Ghi y như ô đấu giá (F.xa) để hai máy chủ chung một kiểu dữ liệu. Máy chủ Mazoo giữ nguyên luật: phải thắng đấu giá */
export const GIA_RUONG = [40000, 60000, 90000, 130000, 190000, 280000, 400000, 600000, 850000, 1200000];
const ruongMoi = () => !MZ && R.plotBase(F) >= R.LAND_MAX;
export const giaO = () => (ruongMoi() ? GIA_RUONG[R.auPlots(F)] || 0 : R.plotCost(F.n));
export const moO = lam(() => { if (!ruongMoi()) return R.unlockPlot(F); const k = R.auPlots(F), c = GIA_RUONG[k]; if (!c || k >= R.AU_MAX_X) return { ok: false, m: 'Đã mở hết đất.' }; if (F.gold < c) return { ok: false, m: `Cần ${c} xu để mở luống mới.` }; F.gold -= c; F.xa = k + 1; F.n++; return { ok: true, m: 'Đã mở thêm một luống ở ruộng mới.' }; }, () => ['unlockPlot']);
export const muaGiong = lam((c, q = 1) => { const C = CROPS[c], g = C.seed * q; if (F.lv < C.lv) return { ok: false, m: `Cấp ${C.lv} mới mua được.` }; if (F.gold < g) return { ok: false, m: `Cần ${g} xu.` }; F.gold -= g; F.inv[c] = (F.inv[c] || 0) + q; return { ok: true, m: `Mua ${q} giống ${C.n}` }; });
export const ban = lam((k, q) => R.sell(F, k, q, gio()), (k, q) => ['sell', k, q]);
/* chuồng */
export const chuong = k => R.penView(F, k, gio());
export const daMo = k => R.unlocked(F, k), moDuoc = k => R.canOpenPen(F, k);
export const moChuong = lam(k => R.openPen(F, k), k => ['openPen', k]);
export const muaCon = lam(k => R.buyAnimal(F, k, gio()), k => ['buyAnimal', k]), giaCon = k => R.animalCost(F, k);
export const choAn = lam((k, c, q) => R.feedPen(F, k, c, q, gio()), (k, c, q) => ['feedPen', k, c, q]);
export const thuChuong = lam(k => R.collectPen(F, k, gio()), k => ['collectPen', k]);
export const cap = () => { const a = R.xpFor(F.lv), b = R.xpFor(F.lv + 1); return { xp: F.xp - a, can: b - a, t: Math.max(0, Math.min(1, (F.xp - a) / (b - a))) }; };
/* quà mỗi ngày */
let quaMz = null; export const datQua = f => { quaMz = f; };   /* Mazoo: quà điểm danh và hộp quà sáng, cũng ở langmz.js */
export const coQua = () => MZ ? !!(quaMz && quaMz()) : R.dayOf(gio()) !== (F.qn || 0);
export const nhanQua = lam(() => { if (!coQua()) return null; const xu = Math.round((60 + F.lv * 40) * (1 + .5 * (capNha() - 1)) * (1 + thuongDep() / 100)), ks = CAY.filter(k => CROPS[k].lv <= F.lv), k = ks[ks.length - 1 - Math.floor(Math.random() * Math.min(3, ks.length))]; F.qn = R.dayOf(gio()); F.gold += xu; F.inv[k] = (F.inv[k] || 0) + 3; return { xu, k, q: 3 }; });
export const fmt = n => Math.floor(n).toLocaleString('vi-VN');
export const lau = ms => { const s = Math.ceil(ms / 1000); if (s < 60) return s + ' giây'; const m = Math.ceil(s / 60); if (m < 60) return m + ' phút'; const h = Math.floor(m / 60); return h + ' giờ' + (m % 60 ? ' ' + (m % 60) + "'" : ''); };


/* ================= ĐỢT 2: các chức năng còn lại của Nông Trại Vui, bản chơi một mình ================= */
const t = (f, g) => lam((...a) => f(F, ...a), g);
/* người làm: khi tắt game vẫn làm, mở lại thì chạy bù theo giờ đã qua */
function bu() { const nay = gio(), tu = Math.max(+F._luc || nay, nay - 7 * 864e5), den = Math.min(nay, F.wk || 0); if (den > tu + PHUT) { const b = Math.max(PHUT, (den - tu) / 700); for (let x = tu + b; x < den; x += b) R.workerTick(F, x); } }
export const congTick = () => { if (MZ) return congMz(); const r = R.workerTick(F, gio()); if (r.n || r.planted || r.water || r.fert || r.boost || r.speed || r.bugs) luu(); return r; };
/* mỗi nhịp: ngân hàng, đơn VIP về, tượng cấp 10 */
export function nhip2() { if (MZ) return nhipMz(); const n = gio(), kq = []; if (R.bankTick(F, n)) kq.push({ k: 'no' }); let r = R.settleVip(F, n); if (r) kq.push({ k: 'vip', ...r }); r = R.settleVip2(F, n); if (r) kq.push({ k: 'vip2', ...r }); r = R.giveStatue(F, n); if (r) kq.push({ k: 'tuong' }); if (kq.length) luu(); return kq; }
/* xưởng */
export const XUONG = ['banh', 'ruou', 'bep', 'hoa'];
export const xuong = ft => (ft === 'banh' ? F.fa : F.fx[ft]) || { lv: 0, j: {} };
export const xayXuong = t(R.buildFactory, k => ['buildFactory', k]), nangXuong = t(R.buyFacUp, k => ['buyFacUp', k]), lamMon = lam(k => R.startJob(F, k, gio()), k => ['startJob', k]), goMon = lam((ft, o) => R.cancelJob(F, ft, o, gio()), (ft, o) => ['cancelJob', ft, o]);
export const monXong = ft => Object.values(xuong(ft).j || {}).filter(j => R.jobReady(j, gio())).length;
export const thuXuong = lam(() => { const truoc = { ...F.inv }, r = R.collectJobs(F, gio(), () => 1); if (r.ok) r.mon = Object.keys(F.inv).filter(k => F.inv[k] > (truoc[k] || 0)).map(k => [k, F.inv[k] - (truoc[k] || 0)]); return r; }, () => ['collectJobs']);
/* đơn VIP, hoả tốc */
export const vip = () => { don(); return R.ensureVip(F); };
export const vipCon = () => R.vipLeft(F, gio()), vip2Con = () => R.vip2Left(F, gio());
export const guiVip = lam(() => { const r = R.sendVip(F, gio()); if (r.ok) F.gd = (F.gd || 0) + 1; return r; }, () => ['sendVip']), moVip2 = lam(() => R.unlockVip2(F, gio()), () => ['unlockVip2']), guiVip2 = lam(() => { const r = R.sendVip2(F, gio()); if (r.ok) F.gd = (F.gd || 0) + 1; return r; }, () => ['sendVip2']);
export const phiToc = w => (F.inv.it_rush > 0 ? 0 : R.rushFee(F, w, gio()));
/* đợt 13: hoả tốc đơn thường thì luật chốt đơn ngay trong useRush, nên xeVe() không còn gì để báo. Ghi lại r.ve = {who, gold} cho màn hình cho xe phóng về và thả xu.
   Máy chủ Đất Nặn: đơn thường được cộng 3% xu mỗi bậc nhà (như xeVe), trước đây giao hoả tốc bị sót phần này */
export const hoaToc = lam(w => { const sh = w === 'order' ? F.ob?.sh : null, k = F.x2o ? 2 : 1, r = R.useRush(F, w, gio()); if (r.ok && sh) { let gold = (Math.max(0, Math.floor(+sh.o?.gold) || 0)) * k; if (!MZ) { const t = Math.round(gold * .03 * (capNha() - 1)); if (t > 0) { F.gold += t; F.earn = (F.earn || 0) + t; gold += t; } } r.ve = { who: LANG[nguoiDat(sh.o || {})], gold }; } return r; }, w => ['useRush', w]);
/* đồ dùng, thẻ */
export const muaDo = lam(k => R.buyItem(F, k, gio()), k => ['buyItem', k]), dungDo = lam(k => R.useItem(F, k, gio()), k => ['useItem', k]);
export const theChay = () => { const n = gio(), a = []; if ((F.x2 || 0) > n) a.push(['Trái cây ×1,2', F.x2 - n]); if ((F.x2x || 0) > n) a.push(['Kinh nghiệm gặt ×1,2', F.x2x - n]); if ((F.x3 || 0) > n) a.push(['Kinh nghiệm ×3', F.x3 - n]); if (F.x2o) a.push(['Đơn thường kế tiếp ×2', 0]); return a; };
/* nâng đất */
const nangDat1 = lam((i, bua, may) => R.soilUp(F, i, bua, Math.random, may));
export const nangDat = (i, bua, may = []) => (MZ ? choMz(['soilUp', i, bua ? 1 : 0, ...may]) : nangDat1(i, bua, may));
/* ngân hàng */
export const gui = t(R.bankDeposit, a => ['bankDeposit', a]), rut = t(R.bankWithdraw, a => ['bankWithdraw', a]), vay = lam((a, h) => R.bankBorrow(F, a, h, gio()), (a, h) => ['bankBorrow', a, h]), tra = lam(a => R.bankRepay(F, a, gio()), a => ['bankRepay', a]);
/* nhân công */
export const thue = lam(h => R.hireWorker(F, h, gio()), h => ['hireWorkerH', h]), giaoViec = lam(o => R.setWorker(F, o), o => { const [k, v] = Object.entries(o)[0]; return ['setWorker', k, k === 'c' ? v || '' : v ? '1' : '']; }), nghiTam = lam(() => R.pauseWorker(F, gio()), () => ['pauseWorker']), lamLai = lam(() => R.resumeWorker(F, gio()), () => ['resumeWorker']), choNghi = lam(() => R.stopWorker(F, gio()));
export const congCon = () => Math.max(0, (F.wk || 0) - gio());
/* chó làm vườn, trang trí, danh hiệu, khung tên */
export const nangCho = t(R.buyUp, k => ['buyUp', k]), muaTrang = t(R.buyDecor, k => ['buyDecor', k]), muaHieu = t(R.buyTitle, () => ['buyTitle']), muaKhung = t(R.buySkin, () => ['buySkin']);
export const danhHieu = () => R.titleOf(F)?.n || R.lvTitle(F.lv)?.n || '';
/* Thần Khỉ, xe quà */
let khiMz = null, khiDn = null; export const datKhi = (f, dn) => { if (dn) khiDn = f; else khiMz = f; };   /* dn: máy chủ Đất Nặn tự giấu ông ở máy này (lang.js) */   /* Mazoo: ông nấp ở đâu và đòi món gì chỉ máy chủ biết, langmz.js lo */
export const khi = () => (MZ ? (khiMz && khiMz()) || { open: false, left: 0, want: {} } : khiDn ? khiDn() : R.khiEvent(gio())), dangKhi = lam(u => R.khiGive(F, gio(), u, [])), khiDaDang = () => F.kh === khi().id;
export const xeQua = () => R.seedTruck(gio()), moThung1 = lam(() => R.openCrate(F, gio())), moThung = i => (MZ ? choMz(['openCrate', i + 1]) : moThung1()), daMoThung = () => F.tk && F.tk.e === xeQua().id;
/* tượng Thần Nông: tượng nhà mình đứng trước, rồi tới cấp cao hơn (pho đầu là pho lớn ở đầu vườn) */
export const tuongXep = () => R.placedStatues(F).map(([k, d]) => [k, d, R.statueIsOwn(F, d) ? 1 : 0]).sort((a, b) => b[2] - a[2] || b[1].l - a[1].l);
export const chung = lam(k => R.placeStatue(F, k, gio()), k => ['placeStatue', k]), goTuong = lam(k => R.takeStatue(F, gio(), k), k => ['takeStatue', k]), nangTuong = t(R.upgradeStatue, w => ['upgradeStatue', w]);

/* ---------- riêng của Làng Đất Nặn: nhân vật, thú cưng, nhà ---------- */
/* nam, nữ; ba dáng người; đồ thường và áo dài Tết. Bộ đặc biệt là các bạn cũ */
export const DANG = [['vua', 'Vừa người'], ['map', 'Mập tròn'], ['gay', 'Gầy cao']], DO = [['', 'Đồ thường'], ['tet', 'Áo dài Tết']];
export const NGUOI = { nu: { vua: 'na', map: 'mapnu', gay: 'gaynu' }, nam: { vua: 'ti', map: 'mapnam', gay: 'gaynam' } };
export const maNg = (g, d, o) => NGUOI[g][d] + o;
export const tachNg = k => { for (const g in NGUOI) for (const d in NGUOI[g]) for (const [o] of DO) if (maNg(g, d, o) === k) return { g, d, o }; return null; };
export const DACBIET = [['be', 'Bé Na nón rộng'], ['trai', 'Tèo nón lá'], ['aodai', 'Hồng áo dài'], ['baba', 'Út bà ba'], ['nongdan', 'Lực nông dân'], ['aomua', 'My áo mưa'], ['bep', 'Bếp trưởng Ria'], ['ong', 'Ông Râu Bạc'], ['ba', 'Bà Ngoại'], ['gau', 'Bé Gấu'], ['tho', 'Thỏ Trắng']];
const coNg = k => !!tachNg(k) || DACBIET.some(z => z[0] === k);
export const nvat = () => (coNg(F.nvat) ? F.nvat : 'na'), tenNg = k => { const t = tachNg(k); return t ? (t.g === 'nu' ? 'Bé gái' : 'Bé trai') + ' ' + { vua: 'vừa người', map: 'mập tròn', gay: 'gầy cao' }[t.d] : DACBIET.find(z => z[0] === k)?.[1] || ''; };
/* BỘ ĐỒ PHẢI MUA (đợt 6, chủ dặn: áo dài Tết không cho sẵn nữa, để mua bằng xu). Mua một lần, mặc được cho mọi dáng người, nam nữ đều được. F.doCo = { tet: 1 } */
export const GIADO = { tet: 150000 }, coDo = o => !o || !!(F.doCo && F.doCo[o]);
export const chonNv = lam(k => { if (!coNg(k)) return { ok: false, m: '' }; const o = tachNg(k)?.o; if (o && !coDo(o)) { const g = GIADO[o]; if (F.gold < g) return { ok: false, m: `Còn thiếu ${fmt(g - F.gold)} xu để may áo dài Tết.` }; F.gold -= g; F.doCo = { ...F.doCo, [o]: 1 }; F.nvat = k; return { ok: true, moi: 1, m: 'Áo dài Tết đã may xong!' }; } F.nvat = k; return { ok: true, m: '' }; }, k => { const o = tachNg(k)?.o; return o && !coDo(o) ? muaMz('do', o) : []; });
/* ai đang mặc áo dài Tết từ hồi còn cho sẵn thì được giữ */
const giuDo = () => { const o = tachNg(F.nvat)?.o; if (o && !coDo(o)) F.doCo = { ...F.doCo, [o]: 1 }; };
/* con càng đẹp giá càng cao: [mã, tên, giá, lời khen] */
export const THUC = [['cun', 'Cún Vàng', 0], ['vitcon', 'Vịt Con', 5000], ['tam', 'Mèo Tam Thể', 8000], ['heomini', 'Heo Mini', 20000], ['soc', 'Sóc Đuôi Bông', 50000], ['cao', 'Cáo Lửa', 120000], ['gautruc', 'Gấu Trúc', 300000], ['hocon', 'Hổ Con', 700000], ['kylan', 'Kỳ Lân Cầu Vồng', 1500000], ['phuonghoang', 'Phượng Hoàng', 3000000], ['rongvang', 'Rồng Vàng', 6000000]];
export const thu = () => (coThu(F.thu) ? F.thu : 'cun'), coThu = k => k === 'cun' || !!(F.thuCo && F.thuCo[k]);
export const chonThu = lam(k => { const T = THUC.find(z => z[0] === k); if (!T) return { ok: false, m: '' }; if (!coThu(k)) { if (F.gold < T[2]) return { ok: false, m: `Còn thiếu ${fmt(T[2] - F.gold)} xu để rước ${T[1]}.` }; F.gold -= T[2]; F.thuCo = { ...F.thuCo, [k]: 1 }; F.thu = k; return { ok: true, moi: 1, m: `${T[1]} đã về nhà!` }; } F.thu = k; return { ok: true, m: '' }; }, k => (coThu(k) ? [] : muaMz('thu', k)));
/* nhà chính 5 bậc: [tên, giá, cấp cần] */
export const NHAC = [['Nhà gỗ nhỏ', 0, 1], ['Nhà ngói đỏ', 50000, 8], ['Nhà ngói ba gian', 300000, 15], ['Nhà lầu ban công', 1500000, 22], ['Dinh thự mái vàng', 6000000, 30]];
export const capNha = () => Math.min(5, Math.max(1, F.capNha || 1));
export const nangNha = lam(() => { const c = capNha(), N = NHAC[c]; if (!N) return { ok: false, m: 'Nhà đã đẹp nhất làng rồi.' }; if (F.lv < N[2]) return { ok: false, m: `Cấp ${N[2]} mới xây được ${N[0]}.` }; if (F.gold < N[1]) return { ok: false, m: `Còn thiếu ${fmt(N[1] - F.gold)} xu.` }; const bo = boNha(); F.gold -= N[1]; F.capNha = c + 1; F.kn = bo; return { ok: true, m: `Đã lên ${tenNhaDang()}!` }; }, () => muaMz('nha'));

/* BỘ NHÀ (đợt 25, chủ dặn 24/12/2026: "nhà chính càng nâng cấp càng đẹp, càng to hơn", "các bộ nhà khác tất cả đều phải mua, bộ mặc định thì miễn phí"):
   mỗi bộ đủ năm bậc hình, nhà lên bậc nào thì dáng to đẹp theo bậc đó. [mã, tên bộ, giá xu, tên năm bậc]. Bộ mặc định ('') cho sẵn; bộ khác mua một lần dùng mãi, ghi ở F.bnc = { hue: 1 }.
   F.kn = dáng đang dùng: '' = bộ mặc định theo bậc nhà, 'hue' = bộ Huế theo bậc nhà, 'hue2' hay 'nha1' = giữ dáng một bậc thấp hơn. F.no = chỗ dựng nhà [x, z, lật] */
export const BONHA = [['', 'Nhà quê mình', 0, NHAC.map(n => n[0])],
  ['bac', 'Nhà xứ Bắc', 300000, ['Nhà tranh vách đất', 'Nhà ngói ba gian', 'Nhà gỗ năm gian', 'Nhà năm gian hai chái', 'Phủ quan lớn']],
  ['tay', 'Nhà miền Tây', 300000, ['Chòi lá ven sông', 'Nhà sàn lá', 'Nhà sàn hiên rộng', 'Nhà ngói bến sông', 'Nhà vườn cổ']],
  ['hoian', 'Phố cổ Hội An', 600000, ['Nhà phố nhỏ', 'Nhà phố đèn lồng', 'Nhà phố hai tầng', 'Nhà buôn hai gian', 'Thương gia phố Hội']],
  ['hue', 'Nhà rường xứ Huế', 1200000, ['Nhà vườn nhỏ', 'Nhà rường ba gian', 'Nhà rường vườn mai', 'Nhà rường ngói men', 'Phủ đệ xứ Huế']]];
const BOK = Object.fromEntries(BONHA.map(b => [b[0], b])), laBo = bo => typeof bo === 'string' && Object.hasOwn(BOK, bo);   /* hasOwn: mã như 'constructor' không được lọt qua */
export const hinhNha = (bo, c) => (bo ? bo + c : c > 1 ? 'nha' + (c - 1) : 'nha'), coBo = bo => !bo || !!(F.bnc && Object.hasOwn(F.bnc, bo) && F.bnc[bo]);
/* đọc một mã dáng ra [bộ, bậc đang giữ]; bậc 0 = theo bậc nhà. Mã lạ, bộ chưa mua, bậc chưa lên tới thì về bộ mặc định theo bậc nhà */
export const tachKn = (k, co = coBo, cap = capNha()) => { const m = /^(?:nha([1-4]?)|([a-z]+?)([1-5]?))$/.exec(typeof k === 'string' ? k : ''); if (!m) return ['', 0]; const bo = m[2] || '', c = m[2] ? +m[3] || 0 : (+m[1] || 0) + 1; return laBo(bo) && co(bo) ? [bo, c <= cap ? c : 0] : ['', 0]; };
export const knDang = () => tachKn(F.kn), boNha = () => knDang()[0];
export const nhaKieu = () => { const [bo, c] = knDang(); return hinhNha(bo, c || capNha()); }, tenNhaDang = () => { const [bo, c] = knDang(); return BOK[bo][3][(c || capNha()) - 1]; };
/* chọn bộ nhà (c = bậc muốn giữ dáng, 0 = theo bậc nhà); bộ chưa có thì mua luôn */
export const chonKieu = lam((bo, c = 0) => { const B = laBo(bo) ? BOK[bo] : null; c = Math.floor(+c) || 0; if (!B || c < 0 || c > 5) return { ok: false, m: '' }; if (c > capNha()) return { ok: false, m: `Nhà lên bậc ${c} mới có dáng này.` };
  if (!coBo(bo)) { if (F.gold < B[2]) return { ok: false, m: `Còn thiếu ${fmt(B[2] - F.gold)} xu để mua bộ ${B[1]}.` }; F.gold -= B[2]; F.bnc = { ...F.bnc, [bo]: 1 }; F.kn = bo; return { ok: true, moi: 1, m: `Đã mua bộ ${B[1]}!` }; }
  F.kn = c && c < capNha() ? hinhNha(bo, c) : bo; return { ok: true, m: '' }; }, bo => (!laBo(bo) || coBo(bo) ? [] : muaMz('bn', bo)));
/* dáng nhà của người mình ghé thăm (máy chủ Mazoo), đọc từ đồ riêng của họ; chưa chơi Làng Đất Nặn thì trả '' */
/* đợt 28: nhân vật và thú cưng chủ nhà đang dùng (đọc từ đồ riêng của họ), để ai ghé thăm thấy đúng người, đúng con vật của nhà đó */
export const dangKhach = D => { if (!D || !D.s) return null; let s = {}; try { s = JSON.parse(D.s || '{}') || {}; } catch {} return { nvat: coNg(s.nv) ? s.nv : '', thu: s.th === 'cun' || (s.th && D.t && D.t[s.th]) ? s.th : '' }; };
/* đợt 28: sân nhà người khác đúng như họ bày, đọc từ đồ riêng của họ (D) và vườn của họ (V): món đã đặt (chỉ nhận món họ có), gạch lót lối, kiểu nền, dây treo.
   Chỗ bày lưu từ trước lần nới vườn (đợt 26) thì dời theo đúng quãng ấy như máy của chính chủ vẫn làm */
export const canhKhach = (D, V) => { if (!D || !D.s) return null; let s = {}; try { s = JSON.parse(D.s || '{}') || {}; } catch {} if (!s || typeof s !== 'object') return null;
  const cu = !(s.hx && s.hx.nam26), doi = (x, z) => (cu ? doiNam26(x, z) : [x, z]), con = { ...(D.m || {}) }, xd = [];
  for (const k in QUY) { const [, , , , dc, n] = QUY[k], c = dc ? (V && V.dc && V.dc[dc] ? n : 0) : (D.tt && D.tt[k]) || 0; if (c) con[k] = c; }
  for (const z of Array.isArray(s.x) ? s.x.slice(0, XDMAX) : []) if (Array.isArray(z) && MON[z[0]] && con[z[0]] > 0 && isFinite(z[1]) && isFinite(z[2])) { con[z[0]]--; const [a, b] = doi(+z[1], +z[2]); xd.push({ k: z[0], x: a, z: b, l: z[3] ? 1 : 0 }); }
  const lo = [], co = new Set(), l0 = typeof s.l === 'string' ? s.l : ''; for (let i = 0; i + 3 < l0.length && lo.length < LOMAX; i += 4) { const n = parseInt(l0.slice(i, i + 3), 36), t = parseInt(l0[i + 3], 36); if (!(n >= 0 && n < 9216) || co.has(n) || !LOAIL[t]) continue; co.add(n); const x = (n / 96 | 0) - 48, z = n % 96 - 48, [, b] = doi(x + .5, z + .5); lo.push([x, b - .5, t]); }
  const nen = c => { const k = s.n && s.n[c], l = k && LOAIL.find(z => z[0] === k); return l && (!l[3] || (D.o && D.o.nen && D.o.nen[k])) ? k : c === 's' ? 'bt' : 'gach'; }, d = dipHom();
  return { xd, lo, nen: [nen('d'), nen('s')], ao: s.a && s.a !== 'tat' && D.o && D.o.ao && D.o.ao[s.a] ? s.a : s.a !== 'tat' && d && s.ad !== d.ma ? d.bo : '' }; };
export const hinhKhach = D => { if (!D || !(D.n || D.s || D.o)) return ''; let s = {}; try { s = JSON.parse(D.s || '{}') || {}; } catch {} const cap = Math.min(5, Math.max(1, +D.n || 1)), [bo, c] = tachKn(s.kn, b => !b || !!(D.o?.bn && Object.hasOwn(D.o.bn, b) && D.o.bn[b]), cap); return hinhNha(bo, c || cap); };
export const doiNha = lam((x, z, l) => { F.no = [x, z, l ? 1 : 0]; return { ok: true, m: '' }; }, () => []);

/* ---------- xây dựng: người chơi mua món, đặt đâu tuỳ ý. F.xd = món đang đặt [{k, x, z, l}], F.xdk = món cất kho {mã: số} ----------
   mỗi món: [mã, tên, giá, bề ngang, điểm neo chân]. Điểm đẹp = căn của giá, đủ trọn bộ được thưởng thêm */
export const BO = {
  que: ['Làng quê', [['d_oaihuong', 'Khóm sả', 800, 1.2, .12], ['d_thung', 'Chậu cúc', 1000, 1.1, .1], ['v_dam', 'Bờ dâm bụt', 1500, 1.7, .1], ['d_tulip', 'Chậu sen', 2500, 1.7, .12], ['d_chim', 'Nhà chim', 3000, 1.35, .08], ['d_ghe', 'Chõng tre uống trà', 4000, 2.1, .12], ['d_rom', 'Cây rơm', 4000, 2.4, .08], ['den', 'Cột đèn lồng', 5000, 1.9, .05], ['lu', 'Lu nước gáo dừa', 5000, 1.6, .12], ['d_lancan', 'Lan can búp sen', 5000, 2.4, .06], ['d_ban', 'Bàn tre bốn ghế', 6000, 2.3, .16], ['d_huongduong', 'Khóm hướng dương', 8000, 1.9, .12], ['d_xehoa', 'Gánh hoa', 8000, 2.0, .12], ['d_ong', 'Đõ ong mật', 10000, 2.2, .14], ['d_co', 'Cờ hội', 12000, 2.5, .02], ['d_xichdu', 'Võng tre', 15000, 2.7, .1], ['d_cau', 'Cầu tre', 20000, 3.0, .18], ['gieng', 'Giếng làng', 35000, 2.7, .16], ['d_xaygio', 'Cọn nước', 60000, 2.9, .12], ['d_trong', 'Trống hội', 80000, 2.5, .08], ['d_vom', 'Cổng làng', 150000, 4.4, .12]]],
  cay: ['Cây xanh', [['buihoa', 'Bụi hoa hồng', 1500, 2.0, .08], ['chuoi', 'Cây chuối', 5000, 3.6, .05], ['c_cau', 'Cây cau', 6000, 3.0, .05], ['dua', 'Cây dừa', 7000, 4.2, .05], ['tre', 'Bụi tre', 8000, 4.2, .05], ['c_cam', 'Cây cam', 9000, 3.4, .05], ['c_lieu', 'Cây liễu', 12000, 4.4, .05], ['c_mai', 'Cây sứ vàng', 15000, 3.8, .05], ['c_tim', 'Cây bằng lăng', 15000, 3.9, .05], ['dao', 'Cây sứ hồng', 18000, 4.0, .05], ['c_phuong', 'Cây phượng', 22000, 4.4, .05], ['c_da', 'Cây đa cổ thụ', 120000, 6.0, .06]]],
  tet: ['Tết Việt', [['te_quat', 'Chậu quất', 30000, 2.3, .12], ['te_ngu', 'Mâm ngũ quả', 45000, 2.6, .14], ['te_banhchung', 'Nồi bánh chưng', 50000, 2.8, .14], ['te_dao', 'Đào thế ngày Tết', 60000, 2.9, .1], ['te_mai', 'Mai vàng lì xì', 60000, 2.9, .1], ['te_neu', 'Cây nêu', 80000, 3.1, .08], ['te_ongdo', 'Sạp ông đồ', 90000, 3.8, .16], ['te_lan', 'Lân và trống', 120000, 3.2, .12], ['te_cong', 'Cổng chào Tết', 200000, 4.6, .1]]],
  tay: ['Miền Tây', [['mt_thotnot', 'Cây thốt nốt', 25000, 4.2, .14], ['mt_duanuoc', 'Rặng dừa nước', 30000, 4.0, .18], ['mt_ao', 'Ao sen', 60000, 4.4, .28], ['mt_ghe', 'Ghe trái cây', 70000, 3.6, .2], ['mt_vo', 'Vó cá', 80000, 4.0, .18], ['mt_caukhi', 'Cầu khỉ', 90000, 4.4, .18], ['mt_sap', 'Sạp trái cây', 100000, 4.0, .14], ['mt_xuong', 'Ghe chợ nổi', 180000, 4.8, .16], ['mt_nhasan', 'Nhà sàn', 250000, 5.4, .16]]] };
const { sanvuon, ...LEB } = BOLE; Object.assign(BO, { sanvuon }, LEB);
export const MON = {}; for (const b in BO) for (const [k, n, g, w, c] of BO[b][1]) MON[k] = { k, n, g, w, c, b, d: Math.max(1, Math.round(Math.sqrt(g) / 10)) };
/* món quý: không bán trong bảng Xây. Đồ quý mua ở đình (F.dc), tượng top tuần do xếp hạng mà có. Nhận được là tự chưng ra sân đình, dời hay cất tuỳ người chơi.
   [tên, bề ngang, điểm neo chân, điểm đẹp, mã đồ quý, số cái]. F.qg = đã phát bao nhiêu cái, F.qc = đang chờ chưng ra sân */
export const QUY = { tt_bonsai: ['Bonsai cổ', 2.8, .14, 7, 'tree', 2], tt_hocaca: ['Hòn non bộ', 6.2, .20, 22, 'fountain', 1], tt_tuongdai: ['Tượng trâu vàng', 4.4, .16, 71, 'statue', 1], tt_laudai: ['Thuỷ đình', 7.2, .20, 150, 'castle', 1], top1: ['Tượng vàng hạng nhất', 2.5, .06, 100], top2: ['Tượng bạc hạng nhì', 2.4, .06, 70], top3: ['Tượng đồng hạng ba', 2.3, .06, 50] };
for (const k in QUY) { const [n, w, c, d] = QUY[k]; MON[k] = { k, n, g: 0, w, c, b: 'quy', d, q: 1 }; }
const quyCua = (k, tt) => { const [, , , , dc, n] = QUY[k]; return dc ? (F.dc?.[dc] ? n : 0) : tt?.[k] || 0; }, themQuy = (k, n = 1) => { khoXd()[k] = (khoXd()[k] || 0) + n; (F.qg || (F.qg = {}))[k] = (F.qg[k] || 0) + n; (F.qc || (F.qc = [])).push(...Array(n).fill(k)); };
/* đồ quý mới mua thì bỏ vào kho đồ, xếp hàng chờ chưng */
export function soatQuy() { for (const k in QUY) if (QUY[k][4]) { const t = quyCua(k) - (F.qg?.[k] || 0); if (t > 0) themQuy(k, t); } return F.qc || []; }
export const XDMAX = 150, dsXd = () => F.xd || (F.xd = []), khoXd = () => F.xdk || (F.xdk = {}), soXd = k => dsXd().filter(m => m.k === k).length;
const BOTRON = Object.keys(BO).filter(b => b !== 'cay');
export const tronBo = b => BO[b][1].every(m => dsXd().some(z => z.k === m[0]));
export const diemDep = () => dsXd().reduce((s, m) => s + (MON[m.k]?.d || 0), 0) + BOTRON.reduce((s, b) => s + (tronBo(b) ? 60 : 0), 0);
export const thuongDep = () => Math.min(50, Math.floor(diemDep() / 10));   // phần trăm cộng vào quà mỗi ngày
export const datMon = lam((k, x, z, l) => { const M = MON[k], K = khoXd(); if (!M) return { ok: false, m: '' }; if (dsXd().length >= XDMAX) return { ok: false, m: `Làng đã đủ ${XDMAX} món, cất bớt rồi đặt thêm nhé.` }; let mua = 0; if (K[k] > 0) { if (!--K[k]) delete K[k]; } else { if (M.q) return { ok: false, m: 'Món này không bán.' }; if (F.gold < M.g) return { ok: false, m: `Còn thiếu ${fmt(M.g - F.gold)} xu để mua ${M.n}.` }; F.gold -= M.g; mua = M.g; } const cu = BOTRON.filter(tronBo), m = { k, x, z, l: l ? 1 : 0 }; F.xd.push(m); return { ok: true, m: '', mon: m, mua, bo: BOTRON.find(b => !cu.includes(b) && tronBo(b)) || '' }; }, k => (khoXd()[k] > 0 ? [] : muaMz('mon', k)));
export const doiMon = lam((m, x, z, l) => { m.x = x; m.z = z; m.l = l ? 1 : 0; return { ok: true, m: '' }; }, () => []);
export const catMon = lam(m => { const i = dsXd().indexOf(m); if (i < 0) return { ok: false, m: '' }; F.xd.splice(i, 1); khoXd()[m.k] = (khoXd()[m.k] || 0) + 1; return { ok: true, m: `Đã cất ${MON[m.k].n} vào kho đồ.` }; }, () => []);

/* ---------- lối đi tự lót (đợt 4) ----------
   F.lo = chuỗi, mỗi ô bốn chữ: ba chữ cơ số 36 là số ô (x + 48) * 96 + z + 48, chữ cuối là loại gạch (thứ tự trong LOAIL). F.lok = {loại: số viên còn trong kho}. F.nen = {d: gạch đường làng, s: gạch sân đình}, F.nec = {loại: 1} đã mở để đổi đường làng */
export const LOMAX = 420, TANGLO = 30; let loS = null, loM = new Map(); const maO = (x, z) => (x + 48) * 96 + z + 48;
export const loiO = () => { if (loS !== (F.lo || '')) { loS = F.lo || ''; loM = new Map(); for (let i = 0; i + 3 < loS.length; i += 4) { const n = parseInt(loS.slice(i, i + 3), 36), t = parseInt(loS[i + 3], 36); if (n >= 0 && LOAIL[t]) loM.set(n, t); } } return loM; };
export const dsLoi = () => [...loiO()].map(([n, t]) => [(n / 96 | 0) - 48, n % 96 - 48, t]);
const ghiLo = m => { F.lo = loS = [...m].map(([n, t]) => n.toString(36).padStart(3, '0') + t.toString(36)).join(''); loM = m; };
/* đợt 26 (vườn chính nới ra bảy hàng): đường dưới vườn, biển tên làng, sân gạch và đình lùi xuống phía nam DNAM26. Đồ đã bày và ô đã lót ở khu đó (|x| dưới 16,6, z từ 14 trở xuống) dời theo đúng quãng ấy, mỗi người một lần.
   Dấu đã dời nằm trong F.hdx.nam26: bản cũ của trang giữ nguyên các khoá lạ trong hdx, nên có lỡ mở lại bản cũ cũng không bị dời hai lần */
export const DNAM26 = 5, doiNam26 = (x, z) => (Math.abs(x) < 16.6 && z >= 14 ? [x, z + DNAM26] : [x, z]);
export function soatNam26() { if (!F || F.hdx?.nam26) return false; for (const m of dsXd()) [m.x, m.z] = doiNam26(m.x, m.z); const m = new Map(); for (const [x, z, t] of dsLoi()) { const [, b] = doiNam26(x + .5, z + .5); m.set(maO(x, b - .5), t); } if (m.size) ghiLo(m); F.hdx = { ...(F.hdx || {}), nam26: 1 }; return true; }
export const loiKho = k => (F.lok || (F.lok = {}))[k] || 0, giaLoi = k => LOAIL.find(l => l[0] === k)[2];
/* lót một loạt ô [[x, z], ...] bằng loại k ('' = gỡ lên, viên gạch cất vào kho). Trả số ô đã đổi và số xu đã trả */
export const lotLoi = lam((ds, k) => { const m = new Map(loiO()), t = LOAIL.findIndex(l => l[0] === k), K = F.lok || (F.lok = {}); let n = 0, mua = 0, thieu = 0, day = 0; for (const [x, z] of ds) { const o = maO(x, z), cu = m.get(o); if (cu === (t < 0 ? undefined : t)) continue; if (t >= 0) { if (cu === undefined && m.size >= LOMAX) { day = 1; break; } if (K[k] > 0) { if (!--K[k]) delete K[k]; } else if (F.gold >= LOAIL[t][2]) { F.gold -= LOAIL[t][2]; mua += LOAIL[t][2]; } else { thieu = 1; break; } } if (cu !== undefined) { const c = LOAIL[cu][0]; K[c] = (K[c] || 0) + 1; } t < 0 ? m.delete(o) : m.set(o, t); n++; } if (n) ghiLo(m); return { ok: n > 0, n, mua, m: n ? '' : day ? `Vườn đã lót đủ ${LOMAX} ô.` : thieu ? 'Không đủ xu lót thêm.' : '', thieu, day }; }, (ds, k) => (k && !(loiKho(k) >= ds.length) ? muaMz('lo', k, ds.length) : []));
/* đường làng, sân đình: mở kiểu gạch một lần rồi đổi qua lại thoải mái */
export const nenCo = k => { const l = LOAIL.find(z => z[0] === k); return !!l && (!l[3] || !!F.nec?.[k]); }, nenDang = c => { const k = F.nen?.[c]; return k && nenCo(k) ? k : c === 's' ? 'bt' : 'gach'; };
export const doiNen = lam((c, k) => { const l = LOAIL.find(z => z[0] === k); if (!l) return { ok: false, m: '' }; let mua = 0; if (!nenCo(k)) { if (F.gold < l[3]) return { ok: false, m: `Còn thiếu ${fmt(l[3] - F.gold)} xu.` }; F.gold -= l[3]; mua = l[3]; (F.nec || (F.nec = {}))[k] = 1; } (F.nen || (F.nen = {}))[c] = k; return { ok: true, m: '', mua }; }, (c, k) => (nenCo(k) ? [] : muaMz('nen', k)));

/* ---------- áo lễ cho nhà cửa cả làng: mua một lần treo lúc nào cũng được; đúng dịp lễ thì cả làng tự treo, không tốn xu ---------- */
export const AOLE = ['tet', ...Object.keys(LEB)], GIAAO = 200000, aoCo = b => !!F.aoc?.[b], dipHom = () => dipNay(gio());
/* đang treo bộ nào: '' = không treo. F.ao = bộ tự chọn, 'tat' = tháo hết; F.aod = mã dịp lễ đã bấm tháo */
export const aoDang = () => { const d = dipHom(); if (F.ao && F.ao !== 'tat' && aoCo(F.ao)) return F.ao; return d && F.aod !== d.ma ? d.bo : ''; };
export const treoAo = lam(b => { const d = dipHom(); if (!b) { F.ao = ''; if (d) F.aod = d.ma; return { ok: true, m: 'Đã tháo đồ trang hoàng.' }; } if (d && d.bo === b && !aoCo(b)) { F.ao = ''; F.aod = ''; return { ok: true, m: '' }; } if (!AOLE.includes(b)) return { ok: false, m: '' }; let mua = 0; if (!aoCo(b)) { if (F.gold < GIAAO) return { ok: false, m: `Còn thiếu ${fmt(GIAAO - F.gold)} xu.` }; F.gold -= GIAAO; mua = GIAAO; (F.aoc || (F.aoc = {}))[b] = 1; } F.ao = b; return { ok: true, m: '', mua }; }, b => { const d = dipHom(); return !b || aoCo(b) || (d && d.bo === b) ? [] : muaMz('ao', b); });

/* ---------- hoàn tác khi đang trang trí: chụp phần trang trí trước mỗi việc. Vườn riêng thì trả lại xu, vườn Mazoo thì món vừa mua nằm trong kho đồ ---------- */
export const chupTT = () => ({ gold: F.gold, xd: dsXd().map(m => ({ ...m })), xdk: { ...khoXd() }, lo: F.lo || '', lok: { ...(F.lok || {}) }, no: F.no ? [...F.no] : null });
export function traTT(c, chi) { const dem = (xd, k) => { const n = { ...k }; for (const m of xd) n[m.k] = (n[m.k] || 0) + 1; return n; }; const nay = dem(dsXd(), khoXd()), cu = dem(c.xd, c.xdk); if (MZ) { for (const k in nay) { const d = nay[k] - (cu[k] || 0); if (d > 0) c.xdk[k] = (c.xdk[k] || 0) + d; } const g = {}; for (const [, , t] of dsLoi()) { const k = LOAIL[t][0]; g[k] = (g[k] || 0) + 1; } for (const k in F.lok || {}) g[k] = (g[k] || 0) + F.lok[k]; F.xd = c.xd; F.xdk = c.xdk; F.lo = c.lo; const h = {}; for (const [, , t] of dsLoi()) { const k = LOAIL[t][0]; h[k] = (h[k] || 0) + 1; } F.lok = {}; for (const k in g) if (g[k] > (h[k] || 0)) F.lok[k] = g[k] - (h[k] || 0); } else { F.gold += chi || 0; F.xd = c.xd; F.xdk = c.xdk; F.lo = c.lo; F.lok = c.lok; } F.no = c.no; luu(); }

/* ---------- TOP TUẦN: từ 0 giờ thứ hai tới hết chủ nhật (giờ Việt Nam), ai được nhiều kinh nghiệm nhất tuần. Chốt một lần khi sang tuần mới, hạng 1, 2, 3 được tượng vàng, bạc, đồng.
   Máy chủ Đất Nặn (chơi một mình): đua với bà con trong làng, sức của họ tính theo cấp của mình lúc đầu tuần. F.t7 = {w: tuần, x0: kinh nghiệm đầu tuần, lv}, F.t7c = kết quả tuần trước ---------- */
export const tuanSo = t => Math.floor((Math.floor((t + 252e5) / 864e5) - 4) / 7), hetTuan = () => ((tuanSo(gio()) + 1) * 7 + 4) * 864e5 - 252e5 - gio();
const SUC = [1, .84, .7, .58, .47, .37, .28, .2, .12];
/* điểm của một người làng khi tuần đã qua u phần (0 tới 1): mỗi ngày siêng một kiểu, chỉ tăng chứ không giảm */
function diemLang(T, i, u) { const h = bam(T.w * 31 + i * 7), hang = (i + T.w * 4) % 9, n = [0, 1, 2, 3, 4, 5, 6].map(d => .5 + (bam(h + d * 13) % 100) / 100), S = n.reduce((a, b) => a + b, 0); let s = 0; for (let d = 0; d < 7; d++) s += n[d] / S * Math.min(1, Math.max(0, u * 7 - d)); return Math.round(R.orderXp(T.lv) * 60 * SUC[hang] * (.92 + (h % 17) / 100) * s); }
const xepTuan = (T, u, minh) => [...LANG.map((ten, i) => ({ ten, i, d: diemLang(T, i, u) })), { ten: F.name, minh: 1, d: Math.max(0, minh) }].sort((a, b) => b.d - a.d || (b.minh || 0) - (a.minh || 0));
export function topTuan() { const T = F.t7 || { w: tuanSo(gio()), x0: F.xp, lv: F.lv }, u = 1 - hetTuan() / (7 * 864e5); return xepTuan(T, u, F.xp - T.x0); }
/* sang tuần mới thì chốt tuần cũ; trả về hạng của mình (null = chưa sang tuần) */
export function chotTuan() {
  if (MZ) return null; const w = tuanSo(gio()), moi = () => { F.t7 = { w, x0: F.xp, lv: F.lv }; luu(); }; if (!F.t7 || F.t7.w > w) { moi(); return null; } if (F.t7.w === w) return null;
  const T = F.t7, d = Math.max(0, F.xp - T.x0), ds = xepTuan(T, 1, d), h = ds.findIndex(z => z.minh) + 1, k = d > 0 && h <= 3 ? 'top' + h : ''; F.t7c = { w: T.w, h, d, ds: ds.slice(0, 3).map(z => (z.minh ? { minh: 1, d: z.d } : { i: z.i, d: z.d })) }; if (k) themQuy(k); moi(); return d > 0 ? { h, d, k } : null;
}

/* ================= MÁY CHỦ MAZOO: vườn thật nằm ở máy chủ, máy này chỉ xem và gửi việc =================
   Việc nào không may rủi thì chạy thử ngay ở máy bằng cùng bộ luật (bấm là thấy liền), rồi gửi đi; hết việc chờ thì vườn trên màn hình lấy đúng theo máy chủ.
   Các khoản chỉ game này có (quà mỗi ngày, xu lên cấp, giao hàng nhanh, thưởng theo bậc nhà, chợ người máy) đều TẮT ở đây, để chơi bên nào cũng lên cấp như nhau. */
let slMz = 1, bao = () => {}, coRieng = false, idMz = '', rgCu = '', rgHen = 0; const VE = [], KQ = [], RG = ['nvat', 'doCo', 'tr', 'thu', 'thuCo', 'capNha', 'xd', 'xdk', 'hd3', 'hd5', 'hdq', 'hdx', 'gd', 'kn', 'no', 'qg', 'qc', 'bd', 't7c', 'lo', 'lok', 'nen', 'nec', 'ao', 'aoc', 'aod', 'bnc'];
const muaMz = (...a) => (coRieng ? ['ldnMua', ...a] : CUA);
export const riengMo = () => !MZ || coRieng;
/* máy chủ vừa chốt top tuần: đọc lại đồ riêng xem mình có được tượng không, có thì xếp vào hàng chờ chưng */
export async function napTuong() { if (!coRieng || !idMz) return; const D = await M.docRieng(idMz); if (!D || !F) return; for (const k of ['top1', 'top2', 'top3']) { const t = quyCua(k, D.tt) - (F.qg?.[k] || 0); if (t > 0) themQuy(k, t); } F.t7c = D.t7 || F.t7c || null; }
export function viecMz(f, v) {   /* chạy thử không may mắn: đồ hiếm rơi ra do máy chủ quyết, hiện sau */
  const m = Math.random; let r; Math.random = () => .999999; try { r = f() || { ok: false, m: '' }; } finally { Math.random = m; } if (r.m) r.m = sach(r.m); while (v.length && v[v.length - 1] == null) v.pop(); if (r.ok && v.length) M.lam(v); if (r.ok) luu(); return r;
}
export const choMz = v => M.lam(Object.assign(v.map(z => (z === undefined ? null : z)), { im: 1 })).then(r => ({ ...r, m: sach(r.m) || (r.mat ? 'Mạng chập chờn, thử lại nhé.' : '') }));
/* vườn mới từ máy chủ: thay ruột, giữ nguyên F và đồ riêng */
function datMz(G) {
  const cu = { ...F, inv: { ...F.inv } }, r = {}; for (const k of RG) r[k] = F[k]; for (const k of Object.keys(F)) delete F[k]; Object.assign(F, R.norm(JSON.parse(JSON.stringify(G))), r); F.id = idMz;
  const s = cu.ob?.sh, v = cu.ob?.vs, v2 = cu.ob?.v2?.s; if (s && !F.ob?.sh && R.shipLeft(cu, gio()) <= 0) { const k = cu.x2o ? 2 : 1; VE.push({ who: LANG[nguoiDat(s.o || {})], gold: (s.o?.gold || 0) * k, xp: (s.o?.xp ?? R.orderXp(cu.lv)) * k }); }
  if (v && !F.ob?.vs) KQ.push({ k: 'vip', gold: +v.o?.gold || 0, xp: +v.o?.xp || 0 }); if (v2 && !F.ob?.v2?.s) KQ.push({ k: 'vip2', gold: +v2.gold || 0, xp: +v2.xp || 0 });
  xemMz(); bao({ cu });
}
const xemMz = () => { try { localStorage.setItem(khoaSv(1), JSON.stringify({ lv: F.lv, name: F.name, nvat: F.nvat, thu: F.thu })); } catch {} };
const TUBAO = /^(📦|👑|💎|🎉)/u;   /* các tin này game đã tự báo bằng hình */
function xongMz(v, r) {
  const roi = {}; for (const k of [...Object.keys(r.mats || {}), ...Object.keys(r.vips || {})]) roi[k] = (r.mats?.[k] || 0) + (r.vips?.[k] || 0); if (r.ps > 0) roi.phusa = r.ps; if (r.vip && r.vipN) roi[r.vip] = r.vipN; if (r.seal) roi.seal = 1;
  bao({ viec: v, roi, tin: (r.ev || []).filter(e => !TUBAO.test(e[0])).map(e => [sach(e[0]).replace(/^Nhận quà: (.+) từ Rơi: (.+?)\.?$/, '$2 bỏ chạy, làm rớt $1 trong vườn mình.'), !!e[1]]), loi: !r.ok && !v.im && !['sync', 'workerTick'].includes(v[0]) ? sach(r.m) : '', phat: r.pop && !r.pop.c ? 'Mình bị bắt quả tang, mất ' + fmt(Math.max(0, r.pop.b - r.pop.a)) + ' xu.' : '', thu: r.thu || null });
  if (!r.ok && v[0] === 'ldnMua') M.docRieng(idMz).then(D => { if (D) { ganRieng(D); bao({ lai: 1 }); } });
}
/* đồ riêng: farm/ldn/<mã> = {t: thú đã mua, n: bậc nhà, m: {món: số đã mua}, s: chuỗi JSON dáng vẻ và chỗ đặt} */
function ganRieng(D) {
  let s = {}; try { s = JSON.parse(D.s || '{}') || {}; } catch {} const con = { ...(D.m || {}) }, xd = [], qg = {}, qc = []; for (const k in QUY) { const n = quyCua(k, D.tt), cu = Math.min(n, s.q?.[k] || 0); if (n) { con[k] = qg[k] = n; for (let i = cu; i < n; i++) qc.push(k); } } for (const z of Array.isArray(s.x) ? s.x : []) if (Array.isArray(z) && con[z[0]] > 0) { con[z[0]]--; xd.push({ k: z[0], x: z[1], z: z[2], l: z[3] ? 1 : 0 }); } for (const k in con) if (!(con[k] > 0)) delete con[k];
  Object.assign(F, { nvat: s.nv || F.nvat || '', doCo: { ...(D.o?.do || {}) }, thu: s.th || 'cun', thuCo: { ...(D.t || {}) }, capNha: D.n || 1, xd, xdk: con, hdq: 1, hd3: 9, hd5: s.h5 ?? (F.lv > 2 ? 99 : 0), hdx: s.hx || {}, gd: s.gd || 0, kn: s.kn || '', bnc: { ...(D.o?.bn || {}) }, no: s.no || null, qg, qc, bd: s.bd || 0, t7c: D.t7 || null, ...rieng4(D, s) }); giuDo();
}
/* đợt 4: D.o = {ao: {bộ: 1}, nen: {gạch: 1}} đã mua, D.l = {gạch: số viên đã mua}; chỗ lót và bộ đang treo nằm trong chuỗi dáng vẻ */
function rieng4(D, s) { const lo = typeof s.l === 'string' ? s.l : '', g = { ...(D.l || {}) }; g.gach = (g.gach || 0) + TANGLO; for (let i = 0; i + 3 < lo.length; i += 4) { const l = LOAIL[parseInt(lo[i + 3], 36)]; if (l) g[l[0]] = (g[l[0]] || 0) - 1; } for (const k in g) if (!(g[k] > 0)) delete g[k]; return { lo, lok: g, nen: s.n || {}, nec: D.o?.nen || {}, ao: s.a || '', aoc: D.o?.ao || {}, aod: s.ad || '' }; }
const goiRieng = () => JSON.stringify({ l: F.lo || '', n: F.nen || {}, a: F.ao || '', ad: F.aod || '', nv: F.nvat || '', th: F.thu || '', h3: F.hd3 || 0, h5: F.hd5 || 0, hx: F.hdx || {}, gd: F.gd || 0, kn: F.kn || '', no: F.no || 0, q: F.qg || {}, bd: F.bd || 0, x: dsXd().map(m => [m.k, m.x, m.z, m.l ? 1 : 0]) }), KR = () => 'ldn_mz_rieng:' + idMz;
function luuRieng() { if (!F || !idMz) return; clearTimeout(rgHen); rgHen = setTimeout(() => { const s = goiRieng(); if (s === rgCu) return; rgCu = s; if (coRieng) M.lam(['ldnLuu', s]); else try { localStorage.setItem(KR(), s); } catch {} }, 1500); }
/* nhân công: có việc mới nhờ máy chủ làm */
let congLuc = 0; const KHONG = { idx: [], n: 0 };
function congMz() { if (!(F.wk > gio()) || !M.ranh() || Date.now() - congLuc < 3000) return KHONG; const y = R.workerTick(JSON.parse(JSON.stringify(F)), gio()); if (!(y.idx.length || y.keys.length || y.bugs || y.water || y.fert || y.boost || y.speed || y.planted)) return KHONG; congLuc = Date.now(); M.lam(['workerTick']); return y; }
/* cứ 5 giây xem có gì tới hạn (quà, bán được hàng, đơn VIP về, hết hạn vay…) thì nhờ máy chủ chốt */
let soatLuc = 0;
function nhipMz() {
  const n = gio(); if (M.ranh() && Date.now() - soatLuc > 5000) { soatLuc = Date.now(); let c = ['rd', 'hp', 'sale', 'gift', 'fill', 'pen'].some(k => Object.keys(F[k] || {}).length) || Object.values(F.log || {}).some(e => e && R.isCatchable(e.k) && !e.caught && !e.done && !e.sa); if (!c) { const X = JSON.parse(JSON.stringify(F)), e = R.expireMarket(X, n); c = !!(e.l || e.w || R.settleVip(X, n) || R.settleVip2(X, n) || R.bankTick(X, n) || R.dogTick(X, n) || R.dxTick(X, n)); } if (c) M.dongBo(); }
  return KQ.splice(0);
}
/* vào vườn Mazoo. Trả true nếu người chơi chưa chọn nhân vật. nghe(o) nhận tin để vẽ: main.js */
export async function vaoMz(nghe) {
  const a = M.ai(); if (!a) throw Object.assign(new Error('chưa đăng nhập'), { het: 1 }); idMz = a.id; svF = 1; clearTimeout(hen); R.datNuoc(3, .05 / 3); F = {};
  const r = await M.vao(a.id, { dat: datMz, xong: xongMz, tet: v => { R.setTet(v); xepTet(); }, mat: () => bao({ mang: 1 }), het: () => bao({ het: 1 }) }); Object.assign(F, R.norm(r.F)); F.id = idMz; slMz = F.lv || 1; bao = nghe;
  const D = await M.docRieng(a.id); coRieng = !!D; let d = D, chuyen = false; if (!D || !D.s) { let s = ''; try { s = localStorage.getItem(KR()) || ''; } catch {} if (!D) d = { s }; else if (s) { d = { ...D, s }; chuyen = true; } }   /* 24/12/2026: máy chủ vừa có phần của làng mà chưa giữ dáng vẻ của người này: lấy bản đang giữ trong máy (nhân vật, lời dặn đã xem…) rồi chép lên máy chủ một lần, khỏi bắt tạo lại nhân vật */
  ganRieng(d); rgCu = chuyen ? '' : goiRieng(); if (chuyen) luuRieng(); xemMz(); xepTet(); const e = (r.ev || []).map(z => [sach(z[0]), !!z[1]]); setTimeout(() => bao({ tin: e, thu: r.thu || null }), 2500); return !F.nvat;
}
/* cây Tết chỉ trồng được trong dịp Tết của Nông Trại Vui */
function xepTet() { for (const k of ['mai', 'dao', 'quat']) { const i = CAY.indexOf(k), mo = R.tetOpen(gio(), F); if (mo && i < 0) CAY.push(k); if (!mo && i >= 0) CAY.splice(i, 1); } CAY.sort((a, b) => CROPS[a].lv - CROPS[b].lv); }

/* ================= CÁC VIỆC THÊM CHO ĐỦ NHƯ NÔNG TRẠI VUI (bảng Cả làng: hoi.js, pha.js, chua.js, dau.js, vui.js, tet.js) =================
   Đất Nặn chạy luật ngay ở máy; Mazoo gửi đúng tên việc máy chủ đang có. ngau = việc may rủi, Mazoo phải đợi máy chủ trả lời. */
const ngau = (f, ten) => { const o = lam(f); return (...a) => (MZ ? choMz([ten, ...a]) : o(...a)); };
export const gieoHet = lam(k => R.plantAll(F, k, gio()), k => ['plantAll', k]), gatHet = lam(() => R.harvestAll(F, gio()), () => ['harvestAll']);
export const xucPhan = lam(i => R.useShovel(F, i, gio()), i => ['useShovel', i]), goGiay = lam(() => R.tearNotes(F, gio()), () => ['tearNotes']);
export const banNhieu = lam(s => R.sellSelected(F, R.normSel(F, s), gio()), s => ['sellSelected', s]), banCu = lam(() => R.sellRetired(F, gio()), () => ['sellRetired']), traLai = t(R.sellBack, (k, q) => ['sellBack', k, q]);
export const nangGiu = t(R.buyGuard, k => ['buyGuard', k]), muaThiep = t(R.buyCard, () => ['buyCard']), datAnh = t(R.setAvatar, k => ['setAvatar', k]), chonXac = lam(k => R.buryPen(F, k, gio()), k => ['buryPen', k]);
export const choCho = lam(() => R.feedDog(F, gio()), () => ['feedDog']), choChoPhu = lam(() => R.feedDx(F, gio()), () => ['feedDx']), nuoiCho = lam(k => R.adoptDog(F, k, gio()), k => ['adoptDog', k]), chuoc = lam(() => R.payBail(F, gio()), () => ['payBail']);
export const raoCho = lam((k, p) => R.listDog(F, k, p, gio()), (k, p) => ['listDog', k, p]), raoTuong = lam((k, p) => R.listStatue(F, k, p, gio()), (k, p) => ['listStatue', k, p]);
export const dayTuong = t(R.collectChua, k => ['collectChua', k]), dayCho = t(R.collectChuaDog, k => ['collectChuaDog', k]);
export const doiTenVuon = t(R.renameFarm, s => ['renameFarm', s]), doiTenChuong = t(R.renamePen, (k, s) => ['renamePen', k, s]);
export const muaLo = lam((k, so2, n) => R.lottoBet(F, k, so2, n, gio()), (k, so2, n) => ['lottoBet', k, so2, n]), muaJb = ngau(m => R.jbBuy(F, m, gio()), 'jbBuy');
export const datBau = lam((i, n) => R.bnBet(F, i, n, gio()), (i, n) => ['bnBet', i, n]), boBau = lam(() => R.bnClear(F, gio()), () => ['bnClear']);
export const teDang = ngau(() => R.tetOffer(F, gio()), 'tetOffer'), teVao = ngau(() => R.tetJoin(F, gio()), 'tetJoin'), teDoi = ngau(() => R.tetSkip(F, gio()), 'tetSkip'), teCa = ngau(() => R.tetFish(F, gio()), 'tetFish'), phaoHoa = ngau(() => R.phaoQua(F, gio()), 'phaoQua');
/* mấy trò Đất Nặn tự chốt ngay ở máy */
export const keoMay = lam((n, p) => R.rpsPlay(F, n, p, R.rpsBotMove(n, p, Math.random()), gio()));
export const moBau = lam(() => { if (!F.bn || F.bn.r >= R.bnRound(gio())) return { ok: false, m: '' }; const d = Array.from({ length: 3 }, () => Math.floor(Math.random() * 6)).join(''), m = R.bnSettle(F, d, gio()); return { ok: true, d, m: m || '' }; });
export const chotLo = lam(kq => { const ds = R.lottoSettle(F, kq, gio()); return { ok: !!(ds && ds.length), ds: ds || [], m: '' }; }), chotJb = lam(kq => { const e = R.jbSettle(F, kq, gio()); return { ok: !!e, e, m: '' }; });
