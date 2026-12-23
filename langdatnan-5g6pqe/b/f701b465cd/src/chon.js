/* Chọn làng (máy chủ), tạo nhân vật; hình nhân vật cử động vẽ từ chính dải dáng của game. */
import * as L from './luat.js'; import * as NAP from './nap.js'; import * as A from './am.js'; import { NVH } from './nvat.js'; import { DUONGTRANH } from './tranh.js'; import { KHOP } from './khop.js'; import * as RN from './roi.js';
const HA = new Map(), anh = k => { if (!HA.has(k)) { const m = new Image(); m.src = NAP.duong(`${DUONGTRANH}nv/${k}${KHOP[k] ? '_r' : ''}.webp`); HA.set(k, m); } return HA.get(k); }, ic = (k, c = '') => `<img src="${NAP.duong(`${DUONGTRANH}icon/${k}.webp`)}" alt="" draggable="false" class="${c}">`;
/* nhân vật rối: đi tới, quay ngang, quay lưng rồi đứng lại vẫy tay, thấy đủ các góc */
const nhanhDan = u => Math.min(1, Math.max(0, u)); function veRoi2(c, t, K, m) {
  const g = c.getContext('2d'), W = c.width, H = c.height, u = t % 9.6, goc = u < 2.6 || u >= 6.6 ? 'truoc' : u < 4.9 ? 'ngang' : 'sau', V = K.v[goc]; if (!V) return; const di = u < 6.6 ? Math.min(nhanhDan(u / .25), nhanhDan((6.6 - u) / .25)) : 0, vay = u > 7 && u < 9.1 ? Math.min(nhanhDan((u - 7) / .25), nhanhDan((9.1 - u) / .25)) : 0, C = H * .86, k = K.k * C, ds = RN.nguoi(K, goc, { ph: t * 1.35 % 1, di, chay: 0, t, vay }), dau = Math.min(1, ...[0, 2.6, 4.9, 6.6].map(q => u >= q ? .82 + (u - q) * 1.5 : 1));   /* lúc đổi góc thì khẽ thu bề ngang rồi nở ra như đang xoay người */
  g.clearRect(0, 0, W, H); g.fillStyle = '#7a4a1a2e'; g.beginPath(); g.ellipse(W / 2, H * .945, W * .25, H * .028, 0, 0, 7); g.fill(); for (let j = 0; j < ds.n; j++) { const d = ds[j], p = V[d[0]]; g.save(); g.translate(W / 2, H * .955); g.scale(dau, 1); g.translate(d[1] * C, -d[2] * C); g.rotate(-d[3]); g.scale(d[4], d[5]); g.drawImage(m, p[0] * K.o[0] + p[1], p[2], p[3], p[4], -p[5] * k, -p[6] * k, p[3] * k, p[4] * k); if (d[6] > .02) { /* chân tay khuất phía sau thì tối hơn một chút */ g.globalAlpha = Math.min(1, d[6]); g.filter = 'brightness(0)'; g.drawImage(m, p[0] * K.o[0] + p[1], p[2], p[3], p[4], -p[5] * k, -p[6] * k, p[3] * k, p[4] * k); } g.restore(); }
}
/* mọi <canvas data-nv="mã"> đang có trên trang đều cử động */
function ve(c, t) {
  const k = c.dataset.nv, D = NVH[k], K = KHOP[k], m = anh(k); if (K && !K.cho) { if (m.complete && m.naturalWidth) veRoi2(c, t, K, m); return; } if (!D || !m.complete || !m.naturalWidth) return; const g = c.getContext('2d'), W = c.width, H = c.height, [ow] = D.o, [kw, kh] = D.k, B = D.p.filter(d => d[0] === 'b'), vong = 5.4, u = t % vong, bay = !!D.bay; let d = 'dung', y = 0, q = 0;
  if (bay) { const F = D.p.filter(z => z[0] === 'f'); d = F[[0, 1, 2, 1][Math.floor(t * 6) % 4] % F.length]; y = Math.sin(t * 2) * .02; } else if (u < 3.3) { const nh = B.length > 3 ? t * B.length * 1.5 : t * 6; d = B.length > 3 ? B[Math.floor(nh) % B.length] : Math.floor(nh) % 2 ? 'dung' : B[Math.floor(nh / 2) % B.length] || 'dung'; y = -.018 * Math.abs(Math.sin(t * Math.PI * 1.5)); q = Math.sin(t * Math.PI * 3) * .02; } else if (u < 4.7) { d = D.p.includes('vay') ? 'vay' : D.p.includes('ngoi') ? 'ngoi' : 'dung'; q = Math.sin(u * 9) * .03; }
  const j = Math.max(0, D.p.indexOf(d)), s = Math.min(H * .9 / kh, W * .96 / kw), w = kw * s, h = kh * s; g.clearRect(0, 0, W, H); g.fillStyle = '#7a4a1a2e'; g.beginPath(); g.ellipse(W / 2, H * .945, W * .25, H * .028, 0, 0, 7); g.fill(); g.save(); g.translate(W / 2 - (D.n || 0) * w, H * (.955 + y)); g.rotate(q); g.drawImage(m, j * ow + 12, 12, kw, kh, -w / 2, -h, w, h); g.restore();
}
setInterval(() => { if (document.hidden) return; const t = performance.now() / 1000; for (const c of document.querySelectorAll('canvas[data-nv]')) ve(c, t); }, 40);
export const hinhNv = (k, w = 170, h = 190) => `<canvas class="hnv" data-nv="${k}" width="${w * 2}" height="${h * 2}" style="width:${w}px;height:${h}px"></canvas>`;
/* hàng nút chọn nam nữ, dáng người, bộ đồ. Nút mang data-f="chonNv" để dùng chung với bảng trong game */
export function tuChon(k) {
  const T = L.tachNg(k), t = T || { g: 'nu', d: 'vua', o: '' }, nut = (ma, ten, chon, hinh) => `<button class="nchon ${T && chon ? 'chon' : ''}" data-f="chonNv" data-a='["${ma}"]'>${hinh ? ic('nv_' + ma) : ''}<span>${ten}</span></button>`;
  return `<div class="nhang">${[['nu', 'Nữ'], ['nam', 'Nam']].map(([g, n]) => nut(L.maNg(g, t.d, t.o), n, g === t.g)).join('')}</div><div class="nhang">${L.DANG.map(([d, n]) => nut(L.maNg(t.g, d, t.o), n, d === t.d, 1)).join('')}</div><div class="nhang">${L.DO.map(([o, n]) => nut(L.maNg(t.g, t.d, o), n, o === t.o, 1)).join('')}</div>`;
}
/* ---------- tạo nhân vật lần đầu ---------- */
export function taoNv() {
  return new Promise(xong => {
    let k = 'na', ten = ''; const e = document.createElement('div'); e.className = 'mung tao'; const nam = () => L.tachNg(k)?.g === 'nam';
    const veLai = () => { e.innerHTML = `<div><h2>Bạn là ai trong làng?</h2>${hinhNv(k, 178, 196)}${tuChon(k)}${L.MZ ? '' : `<input maxlength="16" placeholder="Tên của bạn (${L.tenMoi(nam())})" value="${ten.replace(/[&<>"]/g, '')}">`}<button class="nut cam" data-ok>Xong, vào làng thôi</button></div>`; };
    for (const g of Object.values(L.NGUOI)) for (const m of Object.values(g)) { anh(m); anh(m + 'tet'); } veLai(); document.body.append(e);
    e.addEventListener('click', v => { const b = v.target.closest('button'); if (!b) return; const i = e.querySelector('input'); if (i) ten = i.value; if ('ok' in b.dataset) { L.chonNv(k); if (!L.MZ) L.F.name = ten.trim().slice(0, 16) || L.dungTen(nam()); L.luu(); A.keu('cap'); e.remove(); return xong(k); } if (b.dataset.a) { k = JSON.parse(b.dataset.a)[0]; A.keu('mo'); veLai(); } });
  });
}
/* ---------- chọn máy chủ: chữ, nền, đồ trang trí đều là hình đất nặn (tranh/k1/sv.py, tranh/chudat.py) ---------- */
export const tenSv = n => (L.SV.find(z => z[0] === n) || L.SV[1])[1];
const dat = (k, alt = '', c = '') => `<img src="${NAP.duong(`${DUONGTRANH}sv${k}.webp`)}" alt="${alt}" draggable="false" class="${c}">`, so = n => String(n).split('').map(c => dat('/so' + c)).join('');
const TRANG = { 1: ['d_soicon', 'd_dentrang'], 2: ['d_tohe', 'd_banxoay'] };
/* biển tên máy chủ đang chọn, bấm vào để đổi */
export const theSv = () => { const z = L.SV.find(z => z[0] === L.sv) || L.SV[1]; return `<button type="button" class="svc" data-svmo aria-label="Máy chủ ${z[1]}, bấm để đổi">${dat('_' + z[2])}${dat('/doi', '', 'svdoi')}</button>`; };
/* trên = tóm tắt vườn trên máy chủ (đã đăng nhập) hoặc null. Trả số máy chủ đã chọn, 0 nếu đóng lại */
export function bangSv(tren, dongDuoc) {
  return new Promise(xong => {
    const e = document.createElement('div'); e.className = 'mung svh'; const co = n => (tren && tren[n]) || L.xemSv(n);
    e.innerHTML = `<div>${dongDuoc ? '<button class="dong svx" data-sv="0" aria-label="Đóng">✕</button>' : ''}${dat('/chon', 'Chọn máy chủ', 'svd')}<div class="svds">${L.SV.map(([n, ten, h]) => { const c = co(n); return `<button class="svt ${n === L.sv ? 'chon' : ''}" data-sv="${n}" aria-label="Máy chủ ${ten}${c ? ', cấp ' + c.lv : ', vườn mới'}">${dat(n === 1 ? '_nenmz' : '_nendn', '', 'svn')}${ic('xd_' + TRANG[n][0], 'sva')}${ic('xd_' + TRANG[n][1], 'svb')}${dat('_' + h, ten, 'svten')}${dat('/t' + n, n === 1 ? 'Chung vườn Nông Trại Vui' : 'Vườn riêng của làng', 'svp')}<span class="svcap">${c ? dat('/cap') + `<i>${so(c.lv || 1)}</i>` : ''}</span>${dat(c || n === 1 ? '/vao' : '/moi', c || n === 1 ? 'Vào chơi' : 'Vườn mới', 'svvao')}</button>`; }).join('')}</div></div>`;
    document.body.append(e); e.addEventListener('click', v => { const b = v.target.closest('[data-sv]'); if (!b) return; A.mo(); A.keu('bam'); e.remove(); xong(+b.dataset.sv); });
  });
}
