/* Đồ dùng chung cho các bảng của "Cả làng" (hoi.js, pha.js, chua.js, dau.js, vui.js, tet.js): biểu tượng, ô nhập chữ, nghe số liệu chung, gọi máy chủ. */
import * as L from './luat.js'; import * as M from './mazoo.js'; import * as DB from './db.js'; import * as A from './am.js'; import { duong } from './nap.js'; import { nhanMat, chuan, xepNguoi } from './langmz.js';
const { R, THING, fmt, lau } = L;
export const CHIMZ = 'Việc này cần người chơi thật, chỉ có ở máy chủ Mazoo.';

/* ---------- biểu tượng: hình mới chưa vẽ xong thì dùng tạm cái gần nghĩa, có hình trong ds.json là tự đổi ---------- */
const TAM = { v_chonha: 'nhacho', h_chat: 'nv_ba', h_thu: 'nv_be', h_tin: 'v_bang', h_loa: 'chuongg', h_hang: 'xd_top1', h_treo: 'matna', h_xin: 'nv_ong', h_chua: 'xd_d_dinh', h_dau: 'v_vm', h_xuonglang: 'v_xp', h_doi: 'xu', h_baucua: 'xd_d_trong', h_xidach: 'seal', h_xsmb: 'vedat', h_jumbo: 'xd_te_cong', h_keo: 'khan', h_tet: 'xd_te_banhchung', h_phaohoa: 'sao', h_cachep: 'xd_tt_hocaca', h_xong: 'xd_te_lan', h_qua: 'qua', h_nhatky: 'bando', h_luat: 'socho', h_pha: 'matna', h_chuot: 'bohong', h_bun: 'phan', h_giay: 'sau', h_tuot: 'thitxuong', h_giam: 'khoa', h_rao: 'hangrao', h_baylon: 'baysap', h_thuoc: 'giot', it_cam: 'may', h_chum: 'xd_lu', h_banhkeo: 'cake', h_dg: 'v_vm', bc_bau: 'xd_lu', bc_cua: 'rush', bc_tom: 'chili', bc_ca: 'xd_tt_hocaca', bc_ga: 'v_ga', bc_cop: 'tc_hocon', o_bua: 'xay', o_bao: 'khan', o_keo: 'kim', gx_mask: 'matna', gx_scarf: 'khan', gx_cutter: 'kim', gx_steelcut: 'kim', gx_probe: 'chuongg', gx_muzzle: 'khan' };
const co = ma => { const u = 'assets/k1/icon/' + ma + '.webp'; return duong(u) !== u; };
export const ic = ma => (co(ma) ? ma : TAM[ma] || ma);
/* đồ nghề, đồ giữ vườn: hình theo nhóm */
export const icDo = k => { k = String(k); if (/^gx_bone/.test(k)) return 'xuongn'; if (/tool/.test(k)) return 'longtre'; if (k === 'it_dog' || k === 'dog') return 'nhacho'; if (/^(it_)?scare$/.test(k)) return 'bunhin'; if (/^(it_)?fence$/.test(k)) return 'hangrao'; if (/^(it_)?trap$/.test(k)) return 'baysap'; if (k === 'statue') return 'v_tuong1'; return ic(k); };

/* ---------- sổ ghi ô và số đỏ của bảng Cả làng ---------- */
export const O_ = {}, DEM = {}, DT = {}, GO = {};
let K = null; export const datKit = k => { K = k; };
export const kit = () => K;
const bangEl = () => document.querySelector('.bang.hien');
let hen = 0; const goDang = b => { const a = document.activeElement; return !!(a && b.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)); };
/* có tin mới: đang gõ chữ thì chỉ thay phần danh sách (khung data-dt), không thì vẽ lại cả bảng */
export const veLai = () => { if (hen) return; hen = setTimeout(() => { hen = 0; const b = bangEl(); K.veSo(); if (!b) return; if (!goDang(b)) return K.veBang(); thayDs(b); }, 80); };
const thayDs = b => b.querySelectorAll('[data-dt]').forEach(e => { const f = DT[e.dataset.dt]; if (!f) return; const h = f(); if (e._h !== h) e.innerHTML = e._h = h; });
export const dt = (k, f, lop = '') => { DT[k] = f; return `<div data-dt="${k}" class="${lop}">${f()}</div>`; };

/* ô nhập: giữ chữ trong GO nên vẽ lại bảng không mất. enter = tên nút sẽ bấm khi gõ Enter */
export const o = (k, chu, x = {}) => `<input class="timo ${x.lop || ''}" data-go="${k}" ${x.so ? 'inputmode="numeric" pattern="[0-9]*"' : ''} ${x.dai ? `maxlength="${x.dai}"` : ''} ${x.enter ? `data-enter="${x.enter}"` : ''} enterkeyhint="${x.tim ? 'search' : x.enter ? 'send' : 'done'}" autocomplete="off" placeholder="${chu}" value="${K.esc(GO[k] ?? '')}">`;
export const so = k => Math.floor(+String(GO[k] ?? '').replace(/[^\d]/g, '')) || 0;
addEventListener('input', e => { const t = e.target, k = t.dataset && t.dataset.go; if (!k) return; GO[k] = t.value; const b = bangEl(); if (b && t.hasAttribute('data-go')) thayDs(b); const n = b && b.querySelector('[data-theo="' + k + '"]'); if (n) n.disabled = !t.value.trim(); });
addEventListener('keydown', e => { const t = e.target, k = t.dataset && t.dataset.enter; if (!k || e.key !== 'Enter' || e.isComposing) return; const n = bangEl()?.querySelector(`[data-rieng="${k}"],[data-f="${k}"]`); e.preventDefault(); e.stopPropagation(); if (!n) return t.blur(); if (n.dataset.f) t.blur(); n.click(); }, true);
/* bàn phím điện thoại che nửa màn hình: báo chiều cao cho hoi.css đẩy bảng lên */
{ const V = window.visualViewport, r = document.documentElement; if (V) { const f = () => { const h = Math.max(0, Math.round(innerHeight - V.height - V.offsetTop)); r.style.setProperty('--kb', (h > 90 ? h : 0) + 'px'); r.classList.toggle('coGo', h > 90 || innerHeight - V.height > 90); }; V.addEventListener('resize', f); V.addEventListener('scroll', f); } }
/* nút riêng: không làm mất chỗ đang gõ (bàn phím điện thoại không tụt xuống) */
export const RIENG = {};
addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('[data-rieng]')) e.preventDefault(); }, true);
addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rieng]'); if (!b || b.disabled) return; e.stopPropagation(); e.preventDefault(); const f = RIENG[b.dataset.rieng]; if (f) f(b); }, true);

/* ---------- số liệu chung ở máy chủ: bảng nào mở mới nghe, bỏ không một phút thì thôi nghe ---------- */
const NG = {}; const db = () => DB.getDatabase();
export function nghe(k, mo, giu) { const z = NG[k] || (NG[k] = { v: undefined, thoi: null, giu }); z.luc = Date.now(); if (!z.thoi) z.thoi = mo(v => { z.v = v; veLai(); if (z.khi) z.khi(v); }) || (() => {}); return z.v; }
export const nghePath = (p, giu) => nghe(p, f => M.xem(p, f), giu);
export const ngheDuoi = (k, p, n, tu, den, giu) => nghe(k, f => DB.onValue(DB.query(DB.ref(db(), p), DB.orderByKey(), ...(tu ? [DB.startAt(tu), DB.endAt(den)] : []), DB.limitToLast(n)), s => f(s.val())), giu);
export const khiNghe = (k, f) => { if (NG[k]) NG[k].khi = f; };
export const thoiNghe = k => { const z = NG[k]; if (z && z.thoi) { z.thoi(); delete NG[k]; } };
setInterval(() => { for (const k in NG) { const z = NG[k]; if (z.thoi && !z.giu && Date.now() - z.luc > 60000) { z.thoi(); delete NG[k]; } } }, 10000);
/* bảng xếp hạng chung (ai đang có trong làng) */
export const lang = () => nghePath('farm/rank') || null;
export const nguoi = id => (lang() || {})[id] || null;
export const maTen = ten => { const B = lang() || {}; if (B[ten]) return ten; const e = Object.entries(B).find(([, r]) => r && r.n === ten); return e ? e[0] : ''; };
/* danh sách người để chọn (tặng quà, treo thưởng, nhắn tin) */
export const timNguoi = (q, n = 8) => { q = chuan(q); const B = lang(); if (!B) return null; const t = L.gio(), id0 = L.F.id, fv = L.F.fv || {}; return Object.entries(B).filter(([id, r]) => r && r.n && id !== id0 && (!q || chuan(r.n).includes(q))).sort(xepNguoi(t, id => !!fv[id])).slice(0, n).map(([id, r]) => ({ id, n: r.n, lv: r.lv || 1, on: t - (r.s || 0) < 120000, bt: +r.bt || 0 })); };   /* đợt 28: xếp đứng yên như danh sách Hàng xóm, không đảo theo từng nhịp có mặt */

/* ---------- vẽ vặt ---------- */
export const mat = id => `<span class="mg nvm">${K.img(id === L.F.id ? 'nv_' + L.nvat() : nhanMat(id).nv)}</span>`;
export const cach = t => { const d = Math.max(0, L.gio() - (+t || 0)); return d < 60000 ? 'vừa xong' : d < 864e5 ? lau(d) + ' trước' : Math.floor(d / 864e5) + ' ngày trước'; };
export const dongHo = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${p(d.getHours())}:${p(d.getMinutes())}`; };
export const ngayGio = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${dongHo(t)} ${p(d.getDate())}/${p(d.getMonth() + 1)}`; };
export const demNguoc = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return s < 3600 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : lau(ms); };
export const hinh = (k, lop = 'mo2') => K.img(k).replace('<img', `<img class="${lop}"`);
/* dòng: hình, chữ to, chữ nhỏ, nút */
export const dong = (h, to, nho, ph = '') => `<div class="o2 hang hgM">${h}<div class="hgT"><b>${to}</b>${nho ? `<small class="nh">${nho}</small>` : ''}</div>${ph}</div>`;
export const the = (t, than, h = '') => `<div class="o2">${t ? `<h3>${h}<span>${t}</span></h3>` : ''}${than}</div>`;
export const ghi = (...a) => `<div class="ghi">${a.filter(Boolean).join('<br>')}</div>`;
export const cho = '<div class="ghi">Đang tải, đợi chút nhé.</div>';
export const gap = (t, than, mo) => `<details class="o2 gap" ${mo ? 'open' : ''}><summary>${t}</summary><div>${than}</div></details>`;
export const bang = (dau, ds) => `<div class="cuon"><table class="bg"><thead><tr>${dau.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${ds.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
/* chọn người: ô tìm + danh sách; f = tên việc nhận mã người */
export const chonNguoi = (k, f, chon) => o(k, 'Tìm tên người chơi', { tim: 1 }) + dt('ng_' + k, () => { const T = timNguoi(GO[k], 6); if (!T) return cho; if (!T.length) return ghi('Không thấy ai tên như vậy.'); return `<div class="ngL">${T.map(z => `<button class="ngO ${z.id === chon() ? 'chon' : ''}" data-f="${f}" data-a='${JSON.stringify([z.id]).replace(/'/g, '&#39;')}'>${mat(z.id)}<b>${z.on ? '<i class="on"></i>' : ''}${K.esc(z.n)}</b><small>cấp ${z.lv}</small></button>`).join('')}</div>`; });
/* data-a an toàn cho chữ có dấu nháy */
export const nut = (chu, f, a = [], x = {}) => `<button class="nut ${x.c || 'cam'} ${x.to ? 'rong' : 'nho'}" data-f="${f}" data-a='${JSON.stringify(a).replace(/&/g, '&amp;').replace(/'/g, '&#39;')}' ${x.theo ? `data-theo="${x.theo}"` : ''} ${x.k ? 'disabled' : ''}>${chu}</button>`;
export const bat = (chu, on, f, a = [], k) => `<button class="nut nho ${on ? '' : 'nhe'}" data-f="${f}" data-a='${JSON.stringify(a)}' ${k ? 'disabled' : ''}>${chu}</button>`;
/* đầu bảng có nút quay lại Cả làng; muc = các ngăn, mỗi ngăn là một bảng riêng */
export const dau = (i, t, lui = 'pho') => K.H.dau(ic(i), t, lui);
export const ngan = (ds, k, f) => `<div class="hang ngan">${ds.map(([a, n]) => (f ? bat(n, a === k, f, [a]) : `<button class="nut nho ${a === k ? '' : 'nhe'}" data-mo="${a}">${n}</button>`)).join('')}</div>`;
export const im = f => (...a) => { f(...a); A.keu('bam'); return null; };

/* gửi việc lên Mazoo, trả đúng dạng main.js cần: [kết quả, tiếng, có báo chữ không] */
export const goi = (viec, tieng = 'bam', noi = 1) => L.choMz(viec).then(r => [r, tieng, noi]);
/* việc hỏi nền (không báo lỗi lên màn hình) */
export const goiNgam = viec => L.choMz(viec).catch(() => ({ ok: false, m: '' }));
/* chỉ có ở Mazoo: bảng ở Đất Nặn hiện một câu */
export const chiMz = (i, t) => dau(i, t) + `<div class="than">${ghi(CHIMZ, 'Đổi máy chủ trong bảng Nhà để chơi chung với cả làng.')}</div>`;
export const tenDo = k => (k === 'gold' ? 'xu' : THING[k] ? L.sach(THING[k].n) : k);
export const tenCho = d => { const n = L.sach(R.dogTyName(d)), o = K.esc(d.o || '?'); return n + (/nhà$/.test(n) ? ' ' : ' nhà ') + o; };
/* một con chó trong Kho chó: dùng chung cho bảng Giữ vườn và bảng Kho (đợt 30) */
export const hinhCho = d => (d.ty === 'herd' ? 'v_cholua' : d.ty === 'sprout' ? 'v_traucay' : 'v_chonha');
export const theChoKho = (k, d, t) => the(`${tenCho(d)}<br><small class="nh">cấp ${(d.ty ? d.lv : d.ul ? 5 + d.ul : d.gl) || 0}${d.c ? ', đang ở chùa' : d.l ? ', đang rao bán' : d.x ? `, ${L.lau(R.dogLeftMs(d, t))} nữa về chùa` : ''}</small>`, d.c ? nut('Lên chùa đón', 'moChua', [], { c: 'nhe' }) : d.l ? ghi('Gỡ xuống ở Chợ làng, mục Sạp mình.') : `<div class="cO">${o('giaCho_' + k, 'Giá bán', { so: 1 })}${nut('Rao bán', 'raoCho', [k])}</div><div class="hang cH">${nut('Đem ra nuôi', 'nuoiCho', [k], { c: '' })}</div>`, K.img(hinhCho(d)));
export const xuTru = n => (n >= 0 ? '+' : '−') + fmt(Math.abs(n));
export const MAUGIAY = ['Chủ vườn ngủ gật', 'Nông dân tập sự', 'Mới biết trồng cà rốt', 'Đang nợ nần', 'Gà còn giỏi hơn chủ', 'Vườn có ma'];
/* xem số liệu đang nghe mà không mở thêm đường nghe mới */
export const xemNghe = k => (NG[k] ? NG[k].v : undefined);
