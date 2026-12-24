/* MÁY CHỦ MAZOO: chợ, hàng xóm, Thần Khỉ, quà sáng dùng THẲNG số liệu chung với Nông Trại Vui (farm/rank, farm/u/<mã>, farm/khiev, farm/khi). Mọi việc đều là việc máy chủ đang có sẵn.
   Cùng tên hàm với lang.js (dân làng do máy điều khiển, máy chủ Đất Nặn). X ở cuối tệp tự chọn bên nào theo máy chủ đang chơi. */
import * as L from './luat.js'; import * as M from './mazoo.js'; import * as D from './lang.js';
const { R, CROPS, PENS, PRODUCTS, THING, lau, choMz, viecMz } = L, F = () => L.F, nay = () => L.gio(), gia = k => R.sellPriceOf(k), sao = x => JSON.parse(JSON.stringify(x));
export const chuan = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
/* bảng chung của cả làng: chỉ nghe khi có bảng cần tới, bỏ không 90 giây thì thôi nghe cho nhẹ máy */
let hang = null, thoi = null, luc = 0, baoVe = () => {};
function lay() { luc = Date.now(); if (!thoi) { let dau = true; thoi = M.xem('farm/rank', v => { hang = v || {}; if (dau) { dau = false; baoVe(); } }); } return hang; }
const nghi = () => { if (thoi && !vuon && Date.now() - luc > 90000) { thoi(); thoi = null; } };
const mau = id => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }, AVT = [...Object.values(L.NGUOI).flatMap(g => Object.values(g)), ...L.DACBIET.map(z => z[0])];
export const nhanMat = id => ({ nv: 'nv_' + AVT[mau(id) % AVT.length] });

/* ---------- chợ ---------- */
export const giaTri = m => { const o = R.payOf(m); return o.p + o.items.reduce((s, i) => s + i.q * gia(i.k), 0); };   /* giá một cái, đồ đổi quy ra xu để xếp rẻ trước */
export const loai = c => (CROPS[c] ? 'cay' : PRODUCTS[c] ? 'nuoi' : R.GOODS[c] ? 'xuong' : 'khac');
const tinRao = (o, ttl, f) => { const B = lay(), n = nay(), ds = []; if (!B) return null; for (const [u, r] of Object.entries(B)) { if (!r || u === F().id || !r[o]) continue; for (const [k, m] of Object.entries(r[o])) if (m && m.q > 0 && THING[m.c] && !THING[m.c].old && !R.listExpired(m, n, ttl) && R.hasPay(m)) ds.push({ u, n: r.n || '?', k, m, con: Math.floor(m.q), gt: giaTri(m) }); } return f(ds); };
/* hàng người khác đang bán, rẻ trước. null = đang tải */
const sap = () => tinRao('ml', undefined, ds => ds.sort((a, b) => a.gt - b.gt || b.con - a.con));
/* tin người khác cần mua, trả hời trước (so với giá cửa hàng) */
const can = () => tinRao('wl', R.WANT_TTL, ds => ds.sort((a, b) => b.gt / Math.max(1, gia(b.m.c)) - a.gt / Math.max(1, gia(a.m.c))));
const mua = (u, k, q, t) => choMz(['marketBuy', u, k, q, t ? String(t) : null]), banCho = (u, k, q, t) => choMz(['wantFill', u, k, q, t ? String(t) : null]);
/* t = đồ muốn đổi { x, xq, y, yq }; t.tang = bày cho không */
const rao = (c, q, p, t) => { t = t || {}; return viecMz(() => R.listItem2(F(), c, q, { p, x: t.x || '', xq: t.xq, y: t.y || '', yq: t.yq }, nay(), !!t.tang), ['listItem2', c, q, p, t.x || null, t.xq || null, t.y || null, t.yq || null, ...(t.tang ? ['tang'] : [])]); }, goRao = s => viecMz(() => R.delist(F(), s), ['delist', String(s)]), moSap = () => viecMz(() => R.buySlot(F()), ['buySlot']);
const raoMua = (c, q, p, t) => { t = t || {}; return viecMz(() => R.wantPost2(F(), c, q, { p, x: t.x || '', xq: t.xq, y: t.y || '', yq: t.yq }, nay()), ['wantPost2', c, q, p, t.x || null, t.xq || null, t.y || null, t.yq || null]); }, goMua = s => viecMz(() => R.wantCancel(F(), s), ['wantCancel', String(s)]);
const muaDuoc = () => Object.keys(THING).filter(k => { const T = THING[k]; return !T.old && !T.noMk && !T.hidden && !T.nt && !/^(gx|it)_|^(dog|statue)$/.test(k) && gia(k) > 0 && (!CROPS[k] || CROPS[k].lv <= F().lv + 2); }).sort((a, b) => ['cay', 'nuoi', 'xuong', 'khac'].indexOf(loai(a)) - ['cay', 'nuoi', 'xuong', 'khac'].indexOf(loai(b)) || (CROPS[a]?.lv || 0) - (CROPS[b]?.lv || 0) || gia(a) - gia(b));
const reNhat = c => { const z = (sap() || []).find(x => x.m.c === c && !R.payOf(x.m).items.length && x.gt > 0); return z ? z.gt : 0; };

/* ---------- hàng xóm: người chơi thật và ba nhà do máy điều khiển ---------- */
const bac = lv => (lv < 8 ? 1 : lv < 15 ? 2 : lv < 22 ? 3 : lv < 30 ? 4 : 5), BA = D.XOM;   /* người chưa chơi Làng Đất Nặn thì chưa có bậc nhà, tạm theo cấp */
const thich = () => Object.keys(F().fv || {}).sort((a, b) => F().fv[b] - F().fv[a]);
/* đợt 28 (chủ: "danh sách online cứ nhảy liên tục, cho nó đứng im"): trước xếp theo lúc vừa có mặt nên ai nhúc nhích một cái là cả danh sách đảo chỗ. Giờ: người đã lưu tên đứng đầu, kế đó là nhóm đang có mặt
   (ghé trong 5 phút gần đây) xếp theo cấp rồi theo tên, cuối cùng là người vắng xếp theo lần ghé gần nhất (người vắng thì mốc ấy đứng yên). Danh sách chỉ đổi khi có người mới vào làng hoặc rời đi lâu */
export const xepNguoi = (n, fv) => { const gan = r => (n - (r.s || 0) < 300000 ? 1 : 0), luu = id => (fv(id) ? 1 : 0); return (a, b) => luu(b[0]) - luu(a[0]) || gan(b[1]) - gan(a[1]) || (gan(a[1]) ? (b[1].lv || 1) - (a[1].lv || 1) || String(a[1].n).localeCompare(String(b[1].n), 'vi') : (b[1].s || 0) - (a[1].s || 0)) || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); };
const dsXom = (tim, chiThich) => { const B = lay(); if (!B) return null; const q = chuan(tim), fv = thich(), n = nay(); return Object.entries(B).filter(([id, r]) => r && r.n && id !== F().id && (!chiThich || fv.includes(id)) && (!q || chuan(r.n).includes(q))).sort(xepNguoi(n, id => fv.includes(id))).map(([id, r]) => ({ id, ten: r.n, lv: r.lv || 1, ...nhanMat(id), sao: fv.includes(id), on: n - (r.s || 0) < 120000, cach: Math.max(0, n - (r.s || 0)), moi: (r.lv || 1) < R.PROTECT_LV, truyna: +r.bt || 0 })); };
const doiThich = id => choMz(['favToggle', id]);
const dungBa = i => { const V = R.npcFarm(R.npcScaled(R.NPCS[i], i, R.npcTopLvs(lay() || {})), nay(), F().nst || {}); V.id = R.NPCS[i].id; return V; };
let vuon = null, lan = 0, doiKhach = () => {};
const dongVuon = () => { lan++; if (vuon && vuon.thoi) vuon.thoi(); vuon = null; };
/* i là số: nhà do máy điều khiển, có ngay. i là mã người chơi: xem vườn thật, chủ nhà làm gì mình thấy liền (trả lời hứa; null = không mở được) */
function toi(i) {
  dongVuon(); if (typeof i === 'number') { vuon = { z: { ...BA[i], nha: [3, 2, 4][i], may: 1, nvat: ['ong', 'baba', 'nongdan'][i] || 'ong', thu: 'cun' }, V: dungBa(i) }; return vuon.V; }
  const l = lan; lay(); return new Promise(xong => { let nghe = null; const hen = setTimeout(() => { nghe && nghe(); xong(null); }, 12000); nghe = M.xem('farm/u/' + i, v => { if (l !== lan) { nghe && nghe(); clearTimeout(hen); return xong(null); } if (!v || !v.n) { if (!vuon) { clearTimeout(hen); nghe && nghe(); xong(null); } return; } const V = R.norm(v); V.id = i; if (!vuon) { clearTimeout(hen); vuon = { z: { id: i, ten: V.name || '?', lv: V.lv, ...nhanMat(i), nha: bac(V.lv || 1), nvat: AVT[mau(i) % AVT.length], thu: 'cun' }, V, thoi: nghe }; M.docRieng(i).then(D => { if (!D || !vuon || vuon.z.id !== i) return; const h = L.hinhKhach(D), d = L.dangKhach(D), c = L.canhKhach(D, vuon.V); if (h) vuon.z.hinh = h; if (d && d.nvat) vuon.z.nvat = d.nvat; if (d && d.thu) vuon.z.thu = d.thu; if (c) vuon.z.canh = c; if (h || d || c) doiKhach(); }); xong(V); }   /* đợt 25: ai có chơi Làng Đất Nặn thì thấy đúng bậc nhà và bộ nhà họ đang dùng */ else { vuon.V = V; doiKhach(); } }); });
}
const lamMoi = () => { if (vuon && vuon.z.may) vuon.V = dungBa(vuon.z.i); };
const cuaMinh = o => !!(o && o[F().id]), daNang = o => cuaMinh(vuon?.V.st?.['p' + o]), daNangCh = k => cuaMinh(vuon?.V.ps?.[k]);
/* hỏi luật ngay ở máy trước, hợp lệ mới nhờ máy chủ; trúng hay bị chó cắn là do máy chủ quyết */
async function nang(o) { const { V, z } = vuon, vi = R.canSteal(V, F(), o, F().id, nay()); if (vi) return { ok: false, m: L.sach(vi) }; const r = await choMz(z.may ? ['stealNpc', V.id, o] : ['steal', V.id, o]); lamMoi(); return r; }
async function nangCh(k) { const { V, z } = vuon, vi = R.canStealPen(V, F(), k, F().id, nay()); if (vi) return { ok: false, m: L.sach(vi) }; const r = await choMz(z.may ? ['stealPenNpc', V.id, k] : ['stealPen', V.id, k]); lamMoi(); return r; }
const viGiup = (o, c) => { const { V, z } = vuon; if (z.may) return 'Nhà này tự lo trồng trọt, khỏi giúp nhé.'; if (CROPS[c].tet) return 'Cây Tết chỉ trồng ở vườn mình.'; return L.sach(R.canHelpPlant(V, F(), o, c, nay())); };
/* giống trong kho mình trồng giúp được vào luống trống này; không có thì trả lý do */
const giongGiup = o => { const co = L.CAY.filter(c => F().inv[c] > 0), duoc = co.filter(c => !viGiup(o, c)); return { ds: duoc.reverse(), vi: duoc.length ? '' : co.length ? viGiup(o, co[0]) : 'Kho hết giống, chưa trồng giúp được.' }; };
const daGiup = o => Object.values(vuon?.V.hp || {}).some(e => e && e.i === o);
const trongGiup = (o, c) => choMz(['helpPlant', vuon.V.id, o, c]);
/* hai dòng tóm tắt lượt hôm nay khi đang ở vườn người ta */
const luot = () => { const G = F(), d = R.dayOf(nay()), q = G.dq && G.dq.d === d ? G.dq : {}, ds = G.ds && G.ds.d === d ? G.ds.n : 0, con = Math.max(0, R.DAILY_STEALS - ds); return { con, c: Math.min(con, Math.max(0, R.NPC_DAILY_STEALS - (q.c || 0))), a: Math.min(con, Math.max(0, R.NPC_DAILY_STEALS - (q.a || 0))), cc: Math.max(0, (G.cd?.npc_c || 0) - nay()), ca: Math.max(0, (G.cd?.npc_a || 0) - nay()) }; };
function dongTham(ngan) { if (!vuon || vuon.z.may) return null; const G = F(), V = vuon.V, u = luot(), cd = Math.max(0, (G.cd?.[V.id] || 0) - nay()), d = R.dayOf(nay()), h = G.hd && G.hd.d === d ? G.hd : { n: 0, o: {} }, g = Math.max(0, Math.min(R.HELP_DAILY - h.n, R.HELP_PER_OWNER - ((h.o || {})[V.id] || 0))); return [(V.lv || 1) < R.PROTECT_LV ? 'Vườn mới, chưa nẫng được' : G.lv < R.MIN_STEAL_LV ? `Cấp ${R.MIN_STEAL_LV} mới nẫng được` : !u.con ? 'Nẫng: hết lượt hôm nay' : cd ? `Nẫng trái: nghỉ ${ngan(cd)}` : `Nẫng: còn ${u.con} lượt`, g ? `Trồng giúp: còn ${g} luống` : 'Trồng giúp: đủ rồi']; }
const muaNghe = k => viecMz(() => R.buyGear(F(), k), ['buyGear', k]);

/* ---------- Thần Khỉ: máy chủ chỉ báo ông đã tới, nấp ở đâu phải tự đi tìm ---------- */
export const NOINAP = [['home', '', 'Nhà mình'], ['chua', 'vt_chua', 'Chùa làng'], ['cho', 'vt_cholang', 'Chợ làng'], ['bank', 'vt_bank', 'Ngân hàng'], ['dg', 'vt_daugia', 'Nhà đấu giá'], ['fac', 'vt_banh', 'Xưởng bánh']];   /* sáu nơi ông nấp, đúng tên với luật Nông Trại Vui (Home, Chùa, Chợ, Ngân hàng, Sàn đấu giá, Xưởng). [mã, hình nhỏ trên bản đồ giấy ('' = nhà mình đang dùng), tên] */
let kEv = null, kW = null, tim = null;
const maMay = () => { try { let d = localStorage.getItem('farm_dev'); if (!/^[a-z0-9]{16,40}$/.test(d || '')) { d = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('') + Date.now().toString(36); localStorage.setItem('farm_dev', d); } return d; } catch { return 'noid' + Date.now().toString(36) + 'abcd'; } };   /* cùng mã máy với Nông Trại Vui: mỗi máy một tài khoản */
const soTim = () => { if (!kEv?.id) return null; if (!tim || tim.id !== kEv.id) tim = { id: kEv.id, da: {}, cho: 0, chw: 0, ans: -1, q: '', ic: [] }; return tim; };
const khiNay = () => { const e = kEv, n = nay(); if (!e || !e.id || n < e.at || n >= e.end) return null; const t = soTim(), w = kW && kW.id === e.id && Array.isArray(kW.w) ? kW.w.filter(Boolean) : []; return { ...e, open: true, left: e.end - n, tim: !!t.loc, want: t.want || {}, w, het: w.length >= R.KHI_SLOTS }; };
async function xemNoi(loc) {
  const r = await choMz(['khiLook', loc, maMay()]), k = r.khi; if (!r.ok || !k) return { ok: false, m: r.m || 'Mạng chập chờn, thử lại nhé.' }; if (k.gone) { kEv = null; return { ok: false, m: 'Ông vừa bay đi mất, đợi lần sau nhé.' }; }
  const t = soTim(); if (!t) return { ok: false, m: '' }; if (k.wait) { t.cho = nay() + k.wait; return { ok: false, m: `Nghỉ chân ${lau(k.wait)} rồi tìm tiếp nhé.` }; }
  if (!k.found) { t.da[loc] = 1; t.cho = nay() + R.KHI_LOOK_MS; return { ok: true, m: 'Ông không nấp ở đây.' }; }
  const moi = !t.loc; Object.assign(t, { loc, want: k.want || {}, q: k.q || '', ic: k.ic || [], chw: k.chw ? nay() + k.chw : 0, ans: -1 }); return { ok: true, thay: moi, m: moi ? 'Thấy ông rồi!' : '' };
}
async function dangKhi(u) { const t = tim; if (!t || !t.loc || !(t.ans >= 0)) return { ok: false, m: 'Trả lời câu đố của ông trước nhé.' }; const r = await choMz(['khiGive', u, maMay(), t.ans]); if (r.khiNew) Object.assign(t, { q: '', ic: [], ans: -1, chw: r.bad ? nay() + R.KHI_CH_WRONG : 0 }); return r.bad ? { ...r, ok: false } : r; }

/* ---------- top tuần: máy chủ giữ mốc kinh nghiệm đầu tuần của từng người ở farm/ldntop = {w: tuần, b: {mã: kinh nghiệm đầu tuần}, cu: {ds, h}}. Máy chủ chưa mở thì chỉ xem ai nhiều kinh nghiệm nhất ---------- */
let top = null, topLuc = 0; const docTop = () => { if (Date.now() - topLuc < 60000) return; topLuc = Date.now(); const cho = v => { top = v && v.w ? v : { cho: 1 }; baoVe(); }; M.doc('farm/ldntop').then(async v => { if (L.riengMo() && !((v && v.w) >= L.tuanSo(nay()))) { const r = await M.lam(['ldnTuan']); if (r && r.ok) { v = await M.doc('farm/ldntop'); await L.napTuong(); } } cho(v); }).catch(() => cho(0)); };
function topMz() { docTop(); const B = lay(); if (!B || !top) return { ds: null, cho: 0 }; const id0 = F().id, w = L.tuanSo(nay()), dung = !top.cho && top.w === w, b = top.b || {}; const ds = Object.entries(B).filter(([, r]) => r && r.n && r.xp > 0).map(([id, r]) => ({ ten: r.n, ...(id === id0 ? { minh: 1 } : { nv: nhanMat(id).nv }), d: dung ? Math.max(0, r.xp - (b[id] || 0)) : r.xp })).filter(z => z.d > 0).sort((x, y) => y.d - x.d); return { ds, cho: dung ? 0 : 1, con: dung ? L.hetTuan() : 0, cu: top.cu && top.cu.ds ? { ds: top.cu.ds.map(z => (z.id === id0 ? { minh: 1, d: z.d } : { ten: z.n, nv: nhanMat(z.id).nv, d: z.d })) } : null }; }
/* tượng máy chủ vừa tặng nằm trong đồ riêng (ganRieng xếp vào hàng chờ chưng): báo một lần */
let baoTop = -1; const chotMz = () => { const w = L.tuanSo(nay()); if (L.riengMo() && (!top || top.w < w)) docTop(); if (baoTop === w) return null; const k = (F().qc || []).find(z => /^top/.test(z)); if (!k) return null; baoTop = w; return { h: +k[3], d: F().t7c?.d || 0, k }; };

/* ---------- hộp quà sáng (5 giờ sáng, mấy người sớm nhất) và quà điểm danh ---------- */
let hop = { d: 0, con: 0, luc: 0 };
const conHop = d => { if (hop.d !== d) hop = { d, con: -1, luc: 0 }; if (hop.con !== 0 && Date.now() - hop.luc > 180000) { hop.luc = Date.now(); M.doc('farm/rank').then(v => { if (v) hop.con = Math.max(0, R.GIFT_SLOTS - R.giftBoard(v, nay()).length); }); } return hop.con > 0; };
const loaiQua = () => { const G = F(), n = nay(), d = R.dayOf(n); if (!G || !G.name) return ''; if (G.g7 === d && G.gp && G.gp.d === d && !G.gp.k) return 'mo'; if (R.giftOpen(n) && G.g7 !== d && conHop(d)) return 'sang'; const s = R.dgState(G, n); return s.left > 0 && !(s.wait > 0) ? 'dd' : ''; };
async function nhanQua() { const l = loaiQua(); if (!l) return { ok: false, m: 'Hôm nay nhận quà rồi, mai ghé tiếp nhé.' }; if (l === 'dd') return { ...(await choMz(['dgClaim'])), xu: R.DAILY_GIFT }; if (l === 'sang') { const r = await choMz(['giftClaim', maMay()]); if (!r.ok) { hop.con = 0; return r; } } return { ...(await choMz(['giftOpenBox'])), hop: 1 }; }

/* gọi một lần sau khi vào vườn Mazoo */
export function batDau({ ve, khach }) { baoVe = ve; doiKhach = khach; M.xem('farm/khiev', v => { kEv = v; ve(); }); M.xem('farm/khi', v => { kW = v; }); L.datKhi(khiNay); L.datQua(loaiQua); setInterval(nghi, 15000); }

const MZ = { XOM: BA, sap, can, mua, banCho, rao, goRao, moSap, raoMua, goMua, muaDuoc, reNhat, dsXom, doiThich, toi, ve: dongVuon, khach: () => vuon && vuon.V, dangO: () => vuon && vuon.z, lamMoi, xem: dungBa, daNang, daNangCh, nang, nangCh, giongGiup, daGiup, trongGiup, luot, dongTham, muaNghe, xemNoi, dangKhi, soTim, nhanQua, topMz, chotMz, maMay };
/* một đối tượng cho cả hai máy chủ: Mazoo có hàm riêng thì dùng, không thì lấy của lang.js */
export const X = new Proxy({}, { get: (_, k) => (L.MZ && k in MZ ? MZ[k] : D[k]) });
