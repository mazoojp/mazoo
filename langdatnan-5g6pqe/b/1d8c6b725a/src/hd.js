/* Dẫn người mới: Bà Ngoại chỉ từng việc, vòng tròn chỉ đúng chỗ cần bấm. Phần đầu chơi liền một mạch; phần sau chờ đủ cấp mới nhắc.
   F.hd5 = đang ở bước mấy, 99 = xong hết. */
import * as L from './luat.js'; import * as W from './thegioi.js'; import * as V from './vong.js'; const { R } = L, $ = s => document.querySelector(s);
export default function hd({ img, mung, ranh, bangMo, dangXay, tay, xong }) {
  const e = document.createElement('div'); e.id = 'hd'; e.hidden = true; document.body.append(e);
  const nut = q => { const b = $(q); if (!b) return null; const r = b.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; }, dem = f => { let n = 0; for (let i = 0; i < L.F.n; i++) if (f(L.o(i))) n++; return n; };
  const oDau = f => { for (let i = 0; i < L.F.n; i++) if (f(L.o(i))) { const O = W.O[i]; return W.chieu(O.x, .4, O.z); } return null; };
  /* vòng công cụ đang mở đúng loại luống thì chỉ vào nút, không thì chỉ vào luống */
  const chi = (f, k) => () => { if (bangMo()) return nut('.bang [data-x]'); const v = V.dangMo(); if (v && v.i != null && f(L.o(v.i))) return nut(`#vong [data-v="${k()}"]`); return oDau(f); };
  const trong = s => s.s === 'empty', khat = s => s.s === 'grow' && !s.w, chin = s => s.s === 'ripe', chuaBon = s => s.s === 'grow' && !s.f, duoc = () => Object.values(L.F.ob?.o || {}).some(o => o && L.duDon(o));
  const B = [
    { k: 'gat', chu: 'Cháu về làng rồi à! Cà rốt chín kìa, chạm vào luống mà gặt. Quẹt một đường là gặt được cả hàng.', dich: () => (bangMo() ? nut('.bang [data-x]') : oDau(chin)), thoi: () => !dem(chin) },
    { k: 'gieo', chu: 'Giờ gieo lứa mới. Chạm luống trống rồi bấm giống cây. Giữ giống cây kéo qua các luống là gieo một loạt.', dich: chi(trong, () => (L.F.inv.carrot ? 'carrot' : L.CAY[0])), thoi: () => !dem(trong) || dem(trong) <= L.F.n - 3 },
    { k: 'tuoi', chu: 'Cây non khát nước rồi. Chạm vào cây, bấm Tưới. Tưới nước thì cây mau lớn hơn.', dich: chi(khat, () => 'tuoi'), thoi: n => n > 0 || !dem(khat) },
    { k: 'don', chu: () => (duoc() ? 'Xóm giềng đặt hàng kìa. Mở Đơn hàng, đủ món thì bấm Gửi xe, xe về mang xu cho cháu.' : 'Chưa đủ hàng cho đơn này. Cứ gặt thêm rồi gửi xe sau cũng được.'), dich: () => (bangMo() === 'bang' ? nut('[data-gui]:not([disabled])') : bangMo() ? nut('.bang [data-x]') : duoc() ? nut('#b_bang') : null), thoi: n => n > 0 || L.xeCon() > 0 },
    { k: 'xay', vao: () => { if (!L.F.hdq) { L.F.hdq = 1; L.khoXd().d_huongduong = (L.khoXd().d_huongduong || 0) + 1; L.luu(); } }, chu: () => (dangXay() ? 'Kéo khóm hoa tới chỗ cháu thích. Ô xanh là đặt được, ô đỏ là vướng đồ khác.' : 'Bà cho cháu khóm hướng dương. Bấm nút Xây, chọn khóm hoa trong Kho đồ rồi đặt cho đẹp làng.'), dich: () => (dangXay() ? nut('#xayb .dat') : bangMo() === 'xay' ? nut('.bang [data-f="chonXay"][data-a*="d_huongduong"]') || nut('.bang [data-f="tabXay"][data-a*="kho"]') : bangMo() ? nut('.bang [data-x]') : nut('#b_xay')), thoi: n => n > 0 || !L.khoXd().d_huongduong,
      qua: () => { L.F.gold += 100; L.F.fz.boost = (L.F.fz.boost || 0) + 3; L.F.hd3 = 9; L.luu(); mung(`<div class="to">${img('nv_ba')}</div><h2>Giỏi quá cháu ơi!</h2><div class="ghi">Biết làm vườn rồi đó. Bà cho ít quà mở đầu, tới cấp mới có gì hay bà lại chỉ tiếp. Quên thì mở bảng Nhà, xem Sổ tay.</div><div class="can"><span class="mon">${img('xu')}+100</span><span class="mon">${img('ph_boost')}+3 phân siêu tốc</span></div>`); } },
    { k: 'bon', khi: () => L.F.lv >= 3, chu: 'Cấp này bón phân được rồi. Chạm cây đang lớn, bấm Phân bón, lúc gặt sẽ được thêm quả.', dich: chi(chuaBon, () => 'fert'), thoi: n => n > 0 },
    { k: 'mochuong', khi: () => L.moDuoc('hen') || L.daMo('hen'), chu: 'Cháu đủ sức nuôi gà rồi đó. Mở bảng Chuồng rồi bấm Mở chuồng. Nhớ cho gà ăn nghen.', dich: () => (bangMo() === 'chuong' ? nut('[data-moch]:not([disabled])') || nut('[data-ch="hen"]') : bangMo() ? nut('.bang [data-x]') : nut('#b_chuong')), thoi: () => L.daMo('hen') },
    { k: 'xuong', khi: () => (L.F.lv >= R.FACS.banh.lv && L.F.lv >= 7 && L.F.gold >= R.FACS.banh.costs[0]) || L.xuong('banh').lv > 0, chu: 'Đủ xu xây xưởng bánh rồi. Vào Phố nghề, mục Xưởng. Bánh bán được giá hơn nông sản nhiều.', dich: () => (bangMo() === 'xuong' ? nut('.bang [data-f="xay"]') : bangMo() === 'pho' ? nut('.bang [data-mo="xuong"]') : bangMo() ? nut('.bang [data-x]') : nut('#b_pho')), thoi: () => L.xuong('banh').lv > 0 },
  ];
  const dau = 5; let vua = -1, dem2 = 0, nhip = 0;
  const buocNay = () => B[L.F.hd5], dangCho = b => !b || (b.khi && !b.khi());
  function sang() { const b = buocNay(); L.F.hd5++; if (L.MZ && buocNay()?.k === 'xay') L.F.hd5++;   /* Mazoo: không phát quà riêng */ if (L.F.hd5 >= B.length) L.F.hd5 = 99; L.luu(); dem2 = 0; if (b && b.qua) setTimeout(b.qua, 900); xong && xong(); ve(); }
  /* main.js báo việc vừa làm; trả true nếu đúng bước đang dẫn */
  function lam(k) { const b = buocNay(); if (dangCho(b) || b.k !== k) return false; dem2++; if (b.thoi(dem2)) setTimeout(() => { if (buocNay() === b) sang(); }, 350); ve(); return true; }
  function ve() {
    const b = buocNay(), an = !ranh() || dangCho(b); e.hidden = an; document.body.classList.toggle('coHd', !an); if (an) { tay(null); return; }
    if (vua !== L.F.hd5) { vua = L.F.hd5; b.vao && b.vao(); if (b.k !== 'don' && b.thoi(0)) return sang(); } else if (++nhip % 90 === 0 && b.k !== 'don' && b.thoi(dem2)) return sang();   /* việc đã xong bằng cách khác thì đi tiếp */
    const chu = typeof b.chu === 'function' ? b.chu() : b.chu, h = `${img('nv_ba')}<div><b>Bà Ngoại</b><p>${chu}</p>${L.F.hd5 < dau ? `<span class="hdc">${B.slice(0, L.MZ ? dau - 1 : dau).map((_, i) => `<i class="${i < L.F.hd5 ? 'x' : i === L.F.hd5 ? 'd' : ''}"></i>`).join('')}</span>` : ''}</div><button data-hdbo>${L.F.hd5 < dau ? 'Bỏ qua' : 'Để sau'}</button>`; if (e._h !== h) e.innerHTML = e._h = h; tay(b.dich());
  }
  e.addEventListener('click', v => { if (!v.target.closest('[data-hdbo]')) return; if (L.MZ) { if (L.F.hd5 < dau) { L.F.hd5 = dau; L.luu(); ve(); } else sang(); return; } if (L.F.hd5 < dau) { const b = B[dau - 1]; L.F.hd5 = dau - 1; b.vao(); vua = dau - 1; sang(); } else sang(); });
  return { lam, ve, dang: () => ranh() && !dangCho(buocNay()), buoc: () => buocNay()?.k, lai: () => { L.F.hd5 = 0; vua = -1; L.luu(); ve(); } };
}
/* sổ tay: xem lại lúc nào cũng được */
export const SOTAY = [
  ['xeng', 'Trồng cây', 'Chạm luống trống, bấm giống cây. Giữ giống cây rồi kéo qua nhiều luống để gieo một loạt. Nông sản trong kho cũng là giống để gieo lại.'],
  ['binh', 'Tưới, bón, bắt sâu', 'Chạm cây đang lớn, vòng công cụ hiện quanh cây. Mỗi lứa tưới một lần. Phân bón cho thêm quả, phân tăng tốc giúp mau chín, mỗi luống chỉ dùng một loại tăng tốc.'],
  ['liem', 'Gặt', 'Cây có bóng tròn ở trên là chín. Chạm để gặt, hoặc quẹt tay qua cả hàng.'],
  ['v_ga', 'Chuồng trại', 'Mua con giống, cho ăn đều. Để đói lâu quá vật nuôi sẽ chết. Có bóng tròn trên chuồng là thu được rồi.'],
  ['v_bang', 'Đơn hàng', 'Đủ món thì gửi xe, xe về mang xu và kinh nghiệm. Đơn khó quá cứ bỏ, một lát có đơn mới.'],
  ['v_banh', 'Phố nghề', 'Xưởng biến nông sản thành món bán được giá. Ngân hàng, nhân công, chó làm vườn cũng ở đây.'],
  ['v_cholang', 'Chợ làng, hàng xóm', 'Bày hàng cho bà con mua, nhờ mua món đang thiếu, hoặc sang vườn hàng xóm nẫng vài trái.'],
  ['xay', 'Xây làng', 'Bấm nút Xây, chọn món, kéo tới chỗ ưng rồi bấm Đặt. Chạm món đã đặt để dời, lật hoặc cất. Đặt đủ trọn bộ Tết hay miền Tây sẽ có cảnh riêng. Làng càng đẹp, quà mỗi ngày càng nhiều.'],
  ['sao', 'Lên cấp', 'Gặt cây, giao đơn đều được kinh nghiệm. Cấp cao mở thêm cây mới, chuồng mới, xưởng mới.'],
];
