/* Chọn làng (máy chủ), tạo nhân vật; hình nhân vật cử động vẽ từ chính dải dáng của game. */
import * as L from './luat.js'; import * as NAP from './nap.js'; import * as A from './am.js'; import { NVH } from './nvat.js'; import { DUONGTRANH } from './tranh.js';
const HA = new Map(), anh = k => { if (!HA.has(k)) { const m = new Image(); m.src = NAP.duong(`${DUONGTRANH}nv/${k}.webp`); HA.set(k, m); } return HA.get(k); }, ic = (k, c = '') => `<img src="${NAP.duong(`${DUONGTRANH}icon/${k}.webp`)}" alt="" draggable="false" class="${c}">`;
/* mọi <canvas data-nv="mã"> đang có trên trang đều cử động: chỉ lật các tấm vẽ tay, đi tới, đi ngang, đi ra rồi đứng lại, thấy đủ các góc */
const LAT4 = [0, 1, 2, 1];
function ve(c, t) {
  const k = c.dataset.nv, D = NVH[k], m = anh(k); if (!D || !m.complete || !m.naturalWidth) return; const P = D.p, g = c.getContext('2d'), W = c.width, H = c.height, [ow] = D.o, [kw, kh] = D.k; let d, lat = false, y = 0;
  if (P.includes('n0')) { const u = t % 8.4, i = LAT4[Math.floor(t * 5.6) % 4]; d = u < 2.5 ? 't' + i : u < 4.6 ? 'n' + i : u < 6.6 ? 's' + i : P.includes('ngoi') ? 'ngoi' : 't1'; if (!P.includes(d)) { if (d[1] === '2') { d = d[0] + '0'; lat = true; } else d = 'n3'; } }
  else if (D.bay) { const F = P.filter(z => z[0] === 'f'); d = F[LAT4[Math.floor(t * 6) % 4] % F.length]; y = Math.sin(t * 2) * .02; }
  else { const B = P.filter(z => z[0] === 'b'), u = t % 5.4; d = u < 3.3 && B.length ? B[Math.floor(t * 8) % B.length] : u < 4.7 && P.includes('ngoi') ? 'ngoi' : 'dung'; }
  const key = d + lat + (D.bay ? y.toFixed(3) : ''); if (c._d === key && c._k === k) return; c._d = key; c._k = k;
  const j = Math.max(0, P.indexOf(d)), s = Math.min(H * .9 / kh, W * .98 / kw), w = kw * s, h = kh * s, lx = (D.n || 0) * w; g.clearRect(0, 0, W, H); g.fillStyle = '#7a4a1a2e'; g.beginPath(); g.ellipse(W / 2, H * .945, W * .25, H * .028, 0, 0, 7); g.fill(); g.save(); g.translate(W / 2, H * (.955 + y)); if (lat) g.scale(-1, 1); g.drawImage(m, j * ow + 12, 12, kw, kh, -w / 2 - lx, -h, w, h); g.restore();
}
setInterval(() => { if (document.hidden) return; const t = performance.now() / 1000; for (const c of document.querySelectorAll('canvas[data-nv]')) ve(c, t); }, 40);
export const hinhNv = (k, w = 170, h = 190) => `<canvas class="hnv" data-nv="${k}" width="${w * 2}" height="${h * 2}" style="width:${w}px;height:${h}px"></canvas>`;
/* hàng nút chọn nam nữ, dáng người, bộ đồ. Nút mang data-f="chonNv" để dùng chung với bảng trong game */
export function tuChon(k, tao) {   /* tao = màn tạo nhân vật lần đầu: chỉ có đồ thường; bộ phải mua (áo dài Tết) nằm trong bảng Nhân vật, chưa mua thì ghi giá */
  const T = L.tachNg(k), t = T || { g: 'nu', d: 'vua', o: '' }, nut = (ma, ten, chon, hinh, gia) => `<button class="nchon ${T && chon ? 'chon' : ''}" data-f="chonNv" data-a='["${ma}"]'>${hinh ? ic('nv_' + ma) : ''}<span>${ten}</span>${gia ? `<small class="ngia">${ic('xu')}${L.fmt(gia)}</small>` : ''}</button>`;
  return `<div class="nhang">${[['nu', 'Nữ'], ['nam', 'Nam']].map(([g, n]) => nut(L.maNg(g, t.d, t.o), n, g === t.g)).join('')}</div><div class="nhang">${L.DANG.map(([d, n]) => nut(L.maNg(t.g, d, t.o), n, d === t.d, 1)).join('')}</div>${tao ? '' : `<div class="nhang">${L.DO.map(([o, n]) => nut(L.maNg(t.g, t.d, o), n, o === t.o, 1, L.coDo(o) ? 0 : L.GIADO[o])).join('')}</div>`}`;
}
/* ---------- tạo nhân vật lần đầu ---------- */
export function taoNv() {
  return new Promise(xong => {
    let k = 'na', ten = ''; const e = document.createElement('div'); e.className = 'mung tao'; const nam = () => L.tachNg(k)?.g === 'nam';
    const veLai = () => { e.innerHTML = `<div><h2>Bạn là ai trong làng?</h2>${hinhNv(k, 178, 196)}${tuChon(k, 1)}${L.MZ ? '' : `<input maxlength="16" placeholder="Tên của bạn (${L.tenMoi(nam())})" value="${ten.replace(/[&<>"]/g, '')}">`}<button class="nut cam" data-ok>Xong, vào làng thôi</button></div>`; };
    for (const g of Object.values(L.NGUOI)) for (const m of Object.values(g)) anh(m); veLai(); document.body.append(e);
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
