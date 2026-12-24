/* CHUYỆN MỞ ĐẦU (đợt 7, 23/12/2026, chủ dặn: đứa cháu ở thành phố về quê nghỉ hè, được bà chỉ cho làm vườn, chăn nuôi).
   Vài khung lời hiện trên chính cảnh làng: xe ba gác của chú Bảy chạy từ đầu làng vào, máy quay lia tới nhà bà rồi ra vườn. Chạm để qua khung, bấm Bỏ qua để vào chơi luôn.
   Chỉ dùng hình đang có; hình riêng cho chuyện (bà đứng đón ở cổng, cháu xuống xe) để dành đợt tạo hình. */
import * as L from './luat.js'; import * as W from './thegioi.js'; import * as A from './am.js';
/* tên gọi thân mật: tên mặc định kiểu "Bé Na 3" thì bỏ số */
export const tenGoi = () => String(L.F.name || 'cháu').replace(/\s*\d+$/, '').trim() || 'cháu';
/* mỗi khung: ai nói ('' = lời kể), hình, lời, chỗ máy quay nhìn [x, z, độ xa], việc làm lúc vào khung */
const khung = () => { const t = tenGoi(), [nx, nz] = W.CHO.nha, doc = innerWidth < innerHeight;
  return [
    { ai: '', hinh: 'v_xe', may: [nx + 1.5, 11.6, doc ? 46 : 34], vao: () => { W.xeGiao(true, true); setTimeout(() => W.xeGiao(false), 500); }, loi: `Nghỉ hè năm nay, ba mẹ bận việc trên thành phố nên gửi ${t} về quê ngoại. Xe đò thả xuống đầu làng, chú Bảy chở nốt đoạn đường còn lại bằng chiếc xe ba gác.` },
    { ai: 'Chú Bảy', hinh: 'v_xe', may: [nx + .6, 8.4, doc ? 44 : 32], loi: 'Tới rồi đó nhóc. Nhà bà Ngoại ở cuối con đường gạch này nè. Hè này ở đây chơi cho đã nghen!' },
    { ai: 'Bà Ngoại', hinh: 'nv_ba', may: [nx, nz + 2.6, doc ? 40 : 28], loi: `Ôi, ${t} của bà về rồi! Lớn dữ thần chưa. Đi đường xa có mệt không con?` },
    { ai: 'Bà Ngoại', hinh: 'nv_ba', may: [-.1, doc ? .6 : -.4, doc ? 44 : 32], vao: () => W.beVay(), loi: 'Vườn nhà mình đó. Hồi ông ngoại còn khoẻ, vườn này xanh nhất làng. Giờ bà già rồi, chăm không xuể, cỏ mọc gần hết.' },
    { ai: 'Bà Ngoại', hinh: 'nv_ba', may: [-.1, doc ? .6 : -.4, doc ? 42.5 : 31], loi: 'Hè này cháu phụ bà một tay nghen. Bà chỉ cho cháu trồng rau, nuôi gà, rồi hai bà cháu mình làm cho vườn đẹp lại như xưa.' },
  ]; };
export function moDau({ img }) {
  return new Promise(xong => {
    const K = khung(), e = document.createElement('div'); e.id = 'truyen'; document.body.append(e); document.body.classList.add('coTruyen'); let i = -1, luc = 0, het = false;
    const ra = () => { if (het) return; het = true; document.body.classList.remove('coTruyen'); e.classList.add('di'); W.xeGiao(false, true); setTimeout(() => e.remove(), 350); xong(); };
    const sang = () => { if (Date.now() - luc < 350) return; luc = Date.now(); if (++i >= K.length) return ra(); const k = K[i]; A.keu('mo'); W.bayToi(...k.may); k.vao && k.vao();
      e.innerHTML = `<i class="trT"></i><i class="trD"></i><button class="trB" data-bo>Bỏ qua</button><div class="trK ${k.ai ? '' : 'ke'}">${img(k.hinh)}<div>${k.ai ? `<b>${k.ai}</b>` : ''}<p>${k.loi}</p></div><em>${i + 1}/${K.length} · chạm để tiếp</em></div>`; };
    e.addEventListener('click', v => { if (v.target.closest('[data-bo]')) { A.keu('bam'); return ra(); } sang(); }); sang();
  });
}
