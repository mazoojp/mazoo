/* Dân làng do máy điều khiển, để chơi thử chợ và hàng xóm khi chưa có máy chủ. Tin rao, giá, mua bán đều dùng luật chợ của Nông Trại Vui; khi có máy chủ chỉ việc thay dân làng bằng người thật. */
import * as L from './luat.js';
const { R, CROPS, MATS, PRODUCTS, THING } = L, PHUT = 60000, GIO = 60 * PHUT;
const F = () => L.F, gia = k => R.sellPriceOf(k), lam = f => (...a) => { const r = f(...a); if (r && r.m) r.m = L.sach(r.m); L.luu(); return r; };
const may = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const chon = (r, a) => a[Math.floor(r() * a.length)], khoang = (r, a, b) => a + r() * (b - a);
/* ---------- chợ làng: hai giờ dân làng bày hàng mới một lần ---------- */
export const PHIEN = 2 * GIO, phien = () => Math.floor(L.gio() / PHIEN), doiPhien = () => (phien() + 1) * PHIEN - L.gio();
const so = () => { const G = F(), c = phien(); if (!G.cho || G.cho.c !== c) G.cho = { c, lv: G.lv, m: {}, b: {} }; return G.cho; };   // m: số đã mua ở từng sạp, b: số đã bán cho từng tin; lv giữ nguyên trong phiên để hàng không đổi giữa chừng
export function sap() {   /* hàng dân bán */
  const S = so(), r = may(S.c * 7919 + 17), cay = L.CAY.filter(k => CROPS[k].lv <= S.lv + 2), vat = L.NUOI.filter(k => R.PENS[k].lv <= S.lv + 2).map(k => R.PENS[k].prod), mats = Object.keys(MATS), ds = [], them = (c, q, p, o) => { if (ds.some(z => z.m.c === c)) return; ds.push({ i: ds.length, ai: (S.c * 4 + ds.length * 2) % 9, m: { c, q: Math.max(1, Math.round(q)), p: Math.max(Math.ceil(gia(c) * 1.05), Math.round(p)), t: L.gio(), ...o } }); };
  const sl = c => Math.max(2, Math.min(40, khoang(r, 900, 2600) * (1 + S.lv / 12) / Math.max(20, gia(c))));
  for (let i = 0; i < 6; i++) { const c = chon(r, cay.slice(-9)); them(c, sl(c), gia(c) * khoang(r, 1.15, 2.1)); }
  for (let i = 0; i < 3 && vat.length; i++) { const c = chon(r, vat); them(c, sl(c), gia(c) * khoang(r, 1.1, 1.8)); }
  for (let i = 0; i < 3; i++) { const c = chon(r, mats); them(c, khoang(r, 3, 14), gia(c) * khoang(r, 1.6, 3.2)); }
  if (S.lv >= R.SOIL_LV) them('phusa', khoang(r, 2, 8), gia('phusa') * khoang(r, 1.3, 2.2));
  if (S.lv >= 15 && r() < .6) them(chon(r, ['gem', 'phoenix', 'royal']), 1, 0, {}), ds[ds.length - 1].m.vip = 1;
  for (const d of ds) if (THING[d.m.c].vip && d.m.c !== 'phusa') d.m.p = Math.round(gia(d.m.c) * 1.8);
  if (vat.length) { const c = chon(r, mats), x = chon(r, vat), q = Math.max(1, Math.ceil(gia(c) * 1.8 / gia(x))); if (!ds.some(z => z.m.c === c)) ds.push({ i: ds.length, ai: (S.c + 5) % 9, m: { c, q: Math.round(khoang(r, 3, 8)), p: 0, x, xq: q, t: L.gio() } }); }   // một tin đổi ngang
  return ds.map(d => ({ ...d, con: d.m.q - (S.m[d.i] || 0) }));
}
export const mua = lam((i, q) => { const d = sap().find(z => z.i === i), S = so(); if (!d) return { ok: false, m: 'Hàng này không còn.' }; const r = R.marketBuy(F(), d.m, S.m[i] || 0, q, 'dan' + d.ai, F().id, L.gio()); if (r.ok) { S.m[i] = (S.m[i] || 0) + q; R.tlAdd(F(), 'b' + L.gio().toString(36) + i, { t: L.gio(), k: 'buy', n: L.LANG[d.ai], c: d.m.c, q, g: r.cost || 0, ...R.xo(r) }); } return r; });
export function can() {   /* tin dân cần mua */
  const S = so(), r = may(S.c * 6151 + 91), cay = L.CAY.filter(k => CROPS[k].lv <= S.lv), vat = L.NUOI.filter(k => L.daMo(k)).map(k => R.PENS[k].prod), ds = [], dang = Object.fromEntries(sap().map(z => [z.m.c, z.m.p || 1]));
  for (let i = 0; i < 20 && ds.length < 5; i++) { const c = i === 3 && vat.length ? chon(r, vat) : i === 4 ? chon(r, Object.keys(MATS)) : chon(r, cay.slice(-7)); if (ds.some(z => z.w.c === c) || (dang[c] && (S.lv >= 8 || dang[c] <= gia(c)))) continue;   // món đang bày ở sạp thì không hỏi mua (cấp thấp ít món nên cho, nhưng trả dưới giá sạp), khỏi mua đi bán lại
     ds.push({ i: ds.length, ai: (S.c * 2 + i * 2 + 1) % 9, w: { c, q: Math.max(3, Math.min(60, Math.round(khoang(r, 900, 2400) * (1 + S.lv / 10) / Math.max(20, gia(c))))), p: Math.min(dang[c] ? dang[c] - 1 : 1e9, Math.ceil(gia(c) * khoang(r, 1.12, 1.5))), t: L.gio() } }); }
  return ds.map(d => ({ ...d, con: d.w.q - (S.b[d.i] || 0) }));
}
export const banCho = lam((i, q) => { const d = can().find(z => z.i === i), S = so(); if (!d) return { ok: false, m: 'Tin này không còn.' }; const r = R.wantFill(F(), d.w, S.b[i] || 0, q, 'dan' + d.ai, F().id); if (r.ok) { S.b[i] = (S.b[i] || 0) + q; F().earn = (F().earn || 0) + (r.g || 0); R.tlAdd(F(), 'w' + L.gio().toString(36) + i, { t: L.gio(), k: 'wsell', n: L.LANG[d.ai], c: d.w.c, q, g: r.g || 0 }); } return r; });
/* ---------- sạp của mình và tin mình cần mua ---------- */
export const rao = lam((c, q, p) => R.listItem2(F(), c, q, { p }, L.gio())), goRao = lam(s => R.delist(F(), s)), moSap = lam(() => R.buySlot(F())), soSap = () => R.slotsOf(F()), giaSap = () => R.slotCost(F());
export const raoMua = lam((c, q, p) => R.wantPost2(F(), c, q, { p }, L.gio())), goMua = lam(s => R.wantCancel(F(), s));
export const banDuoc = () => Object.keys(F().inv).filter(k => F().inv[k] > 0 && THING[k] && !THING[k].old && !THING[k].noMk && !THING[k].nt && !/^(gx|it)_/.test(k) && gia(k) > 0);
export const muaDuoc = () => [...L.CAY.filter(k => CROPS[k].lv <= F().lv), ...L.NUOI.filter(k => R.PENS[k].lv <= F().lv).map(k => R.PENS[k].prod), ...Object.keys(MATS), ...(F().lv >= R.SOIL_LV ? ['phusa'] : [])];
/* số phút trung bình giữa hai lần có người mua / có người bán cho mình, theo giá so với giá làng */
export const nhipBan = t => (t <= 1.05 ? 1 : t <= 1.3 ? 3 : t <= 1.6 ? 8 : t <= 2.1 ? 25 : t <= 3.1 ? 120 : 0), nhipMua = t => (t >= 3 ? 2 : t >= 2 ? 6 : t >= 1.5 ? 15 : t >= 1.2 ? 45 : 0);
/* mỗi phút trôi qua (kể cả lúc tắt game, bù tối đa 12 giờ) dân làng ghé xem một lượt; trả về các vụ mua bán vừa xong */
export function nhipCho(rnd = Math.random) {
  const G = F(), nay = L.gio(), kq = []; let t = Math.max(+G.choT || nay, nay - 12 * GIO); if (nay - t < PHUT) { if (!G.choT || G.choT > nay) G.choT = nay; return kq; }
  const vua = (k, v) => Math.max(1, Math.min(v, Math.ceil(khoang(rnd, .3, 1) * Math.max(3, (300 + 140 * G.lv) / Math.max(1, gia(k)))))), lan = Math.floor((nay - t) / PHUT);
  for (let n = 0; n < lan; n++) { t += PHUT;
    for (const [s, m] of Object.entries(G.ml || {})) { if (!m || !(m.q > 0) || !(gia(m.c) > 0)) continue; const h = nhipBan(m.p / gia(m.c)); if (!h || rnd() > 1 / h) continue; const q = vua(m.c, m.q); G.sale = { ['n' + t.toString(36) + s]: { q, g: q * m.p, c: m.c, s, bn: L.LANG[Math.floor(rnd() * 9)], t } }; const g = R.settleSales(G); G.earn = (G.earn || 0) + g; for (const d of G._sd || []) kq.push({ k: 'ban', ...d }); delete G._sd; delete G._sx; }
    for (const [s, w] of Object.entries(G.wl || {})) { if (!w || !(w.q > 0) || !(gia(w.c) > 0)) continue; const h = nhipMua(w.p / gia(w.c)); if (!h || rnd() > 1 / h) continue; const q = vua(w.c, w.q), bn = L.LANG[Math.floor(rnd() * 9)]; G.fill = { ['n' + t.toString(36) + s]: { q, c: w.c, s, bn, t } }; R.settleFills(G); kq.push({ k: 'mua', n: bn, c: w.c, q, g: 0 }); } }
  G.choT = t; R.expireMarket(G, nay); L.luu(); return kq;
}
/* ---------- hàng xóm: ba vườn người máy của luật gốc ---------- */
export const XOM = R.NPCS.map((n, i) => ({ id: n.id, ten: n.name.replace(' (người máy)', ''), mat: [6, 4, 1][i], i }));
let vuon = null;
const dungVuon = i => { const lv = Math.max(4, Math.min(30, F().lv + [1, 0, 2][i])); return R.npcFarm(R.npcScaled(R.NPCS[i], i, [lv, lv, lv]), L.gio(), F().nst || {}); };
export const xem = i => dungVuon(i);
export const khach = () => vuon && vuon.V, dangO = () => vuon && XOM[vuon.i], toi = i => { vuon = { i, V: dungVuon(i) }; return vuon.V; }, ve = () => { vuon = null; }, lamMoi = () => { if (vuon) vuon.V = dungVuon(vuon.i); };
export const daNang = o => { const s = vuon && vuon.V.st['p' + o]; return !!(s && s[F().id]); }, daNangCh = k => { const s = vuon && vuon.V.ps && vuon.V.ps[k]; return !!(s && s[F().id]); };
export const choNang = (i, o) => R.canSteal(dungVuon(i), F(), o, F().id, L.gio()), choNangCh = (i, k) => R.canStealPen(dungVuon(i), F(), k, F().id, L.gio());
const nho = (khoa, n) => { const G = F(), nay = L.gio(); G.nst = G.nst || {}; if (n > 0) G.nst[khoa] = { by: G.id, n, t: nay }; for (const [k, v] of Object.entries(G.nst)) if (!v || nay - (v.t || 0) > 6 * GIO) delete G.nst[k]; };
export const nang = lam(o => { const V = vuon.V, p = V.p['p' + o], khoa = p && V.id + '_' + o + '_' + p.at, r = R.steal(V, F(), o, F().id, Math.random, L.gio()); if (r.ok) nho(khoa, r.take || 0); lamMoi(); return r; });
export const nangCh = lam(k => { const V = vuon.V, khoa = V.id + '_' + k + '_' + R.npcCycle(L.gio()), r = R.stealPen(V, F(), k, F().id, Math.random, L.gio()); if (r.ok) nho(khoa, r.take || 0); lamMoi(); return r; });
export const DODI = [['bone', 'xuongn', 'chó mải gặm, không cắn mình'], ['probe', 'chuongg', 'dò trước, khỏi đạp bẫy']], muaNghe = lam(k => R.buyGear(F(), k)), coNghe = k => R.gxn(F(), k);
export const luot = () => { const G = F(), d = R.dayOf(L.gio()), q = G.dq && G.dq.d === d ? G.dq : {}; return { c: Math.max(0, R.NPC_DAILY_STEALS - (q.c || 0)), a: Math.max(0, R.NPC_DAILY_STEALS - (q.a || 0)), cc: Math.max(0, (G.cd.npc_c || 0) - L.gio()), ca: Math.max(0, (G.cd.npc_a || 0) - L.gio()) }; };
/* ---------- bộ đồ thử (chỉ trong chế độ ?thu): cất vườn thật rồi cho đủ cấp, xu, đồ ---------- */
const cat = () => L.KEY + ':truoc_thu';
export const dangThu = () => !!localStorage.getItem(cat());
export function phatDo() { const G = F(); if (!L.THU) return; if (!dangThu()) { L.luuNgay(); localStorage.setItem(cat(), localStorage.getItem(L.KEY)); } const lv = Math.max(40, G.lv); G.lv = G.sl = lv; G.xp = Math.max(G.xp || 0, R.xpFor(lv)); G.gold = Math.max(G.gold, 5e7); G.earn = Math.max(G.earn || 0, 5e6); G.hd3 = 9; G.hd5 = 99;
  for (const [k, T] of Object.entries(THING)) { if (T.old || CROPS[k]?.tet || k === 'dog' || k === 'statue' || /^gx_|^vedg|^it_(trap|scare|fence)/.test(k)) continue; G.inv[k] = Math.max(G.inv[k] || 0, k === 'phusa' ? 2000 : /^it_/.test(k) ? 5 : T.vip ? 30 : 500); } for (const k of ['fert', 'speed', 'speed2', 'boost']) G.fz[k] = Math.max(G.fz[k] || 0, 200); delete G.cho; L.luuNgay(); }
export function traVuon() { const s = localStorage.getItem(cat()); if (!s) return false; L.thayVuon(s); localStorage.removeItem(cat()); return true; }
/* ---------- THẦN KHỈ Ở MÁY CHỦ ĐẤT NẶN (đợt 6, chủ dặn: tìm ông như bên Nông Trại Vui). Ông nấp một trong sáu chỗ của làng (luật R.khiEvent đã chọn sẵn chỗ), nhìn một chỗ xong phải nghỉ R.KHI_LOOK_MS mới nhìn chỗ khác;
   tìm ra thì ông ra đứng cạnh kho thóc, phải trả lời đúng câu đố (R.khiChal) mới dâng quà được, sai thì đợi R.KHI_CH_WRONG rồi nghe câu khác. Cùng tên hàm với langmz.js ---------- */
let timK = null; const khiLuc = () => R.khiEvent(L.gio());
export const soTim = () => { const e = khiLuc(); if (!e.open) return null; if (!timK || timK.id !== e.id) timK = { id: e.id, da: {}, cho: 0, chw: 0, ans: -1, a: -1, q: '', ic: [] }; return timK; };
L.datKhi(() => { const e = khiLuc(), t = e.open ? soTim() : null; return { ...e, tim: !!(t && t.loc), want: t && t.loc ? e.want : {}, w: [], het: false }; }, 1);
const deMoi = t => { const c = R.khiChal(Math.random); Object.assign(t, { q: L.sach(c.q), ic: c.ic, a: c.a, ans: -1 }); };
export async function xemNoi(loc) {
  const e = khiLuc(), t = soTim(), n = L.gio(); if (!t) return { ok: false, m: 'Ông vừa bay đi mất, đợi lần sau nhé.' };
  if (t.loc) { if (n < t.chw) return { ok: false, m: `Đợi ${L.lau(t.chw - n)} rồi nghe câu khác nhé.` }; if (!t.q) deMoi(t); return { ok: true, m: '' }; }   /* đã thấy ông: bấm là nghe câu đố */
  if (n < t.cho) return { ok: false, m: `Nghỉ chân ${L.lau(t.cho - n)} rồi tìm tiếp nhé.` }; if (t.da[loc]) return { ok: false, m: 'Chỗ này tìm rồi, ông không có ở đây.' };
  if (loc !== e.loc) { t.da[loc] = 1; t.cho = n + R.KHI_LOOK_MS; return { ok: true, m: 'Ông không nấp ở đây.' }; }
  Object.assign(t, { loc, chw: 0 }); deMoi(t); return { ok: true, thay: true, m: 'Thấy ông rồi!' };
}
export async function dangKhi(u) { const t = timK; if (!t || !t.loc || !(t.ans >= 0)) return { ok: false, m: 'Trả lời câu đố của ông trước nhé.' }; if (t.ans !== t.a) { Object.assign(t, { q: '', ic: [], ans: -1, a: -1, chw: L.gio() + R.KHI_CH_WRONG }); return { ok: false, bad: 1, m: 'Trả lời sai rồi, đợi một lát ông ra câu khác.' }; } return L.dangKhi(u); }
