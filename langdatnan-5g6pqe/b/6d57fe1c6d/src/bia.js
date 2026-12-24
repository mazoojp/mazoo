/* ẢNH BÌA THEO HỘI VÀ THEO MÙA (đợt 9, 23/12/2026). Chủ dặn: "Vẽ ảnh đầu game sẵn để hợp chủ đề event", "4 mùa xuân hạ thu đông luôn", "Nét Việt Nam".
   Thứ tự ưu tiên: hội đang mở trên máy chủ Mazoo (farm/ev/tet, ai cũng đọc được, không cần đăng nhập) > dịp lễ theo lịch (Tết Nguyên đán và tám dịp ở le.js, đợt 20) > mùa theo tháng.
   Trang vừa mở thì đoạn mã nhỏ trong index.html lấy ngay bìa đã nhớ từ lần trước (ldn_bia = {k, den}) cho khỏi nháy; tệp này tính lại rồi nhớ cho lần sau.
   Người vào LẦN ĐẦU chưa có gì để nhớ: đoạn mã trong index.html tự chọn theo mùa, riêng hội đang chạy thì có một mốc ngày ghi sẵn ở đó (hiện là hết 4/1/2027)
   để thấy ngay bìa hội, khỏi nháy từ bìa mùa sang. MỞ HỘI MỚI THÌ SỬA MỐC NGÀY ĐÓ trong index.html (quên cũng không sao: máy chủ trả lời xong bìa tự đổi đúng).
   Thêm bìa mới: vẽ bia_<mã>_doc.webp (1440x2412) và bia_<mã>_ngang.webp (2560x1433) vào assets/k1, thêm <mã> vào CO ở đây và vào luật [data-bia] trong giaodien.css. */
import { dipNay } from './le.js';
/* đợt 20 (23/12/2026, chủ: "tạo hình cho event trong tương lai"): thêm bìa cho tám dịp lễ trong lịch (le.js DIP). Tới dịp nào (từ mấy ngày trước tới hết dịp, y như lúc treo đồ lễ) bìa tự đổi theo dịp đó.
   Xem thử một bìa: thêm ?bia=<mã> vào địa chỉ, ví dụ ?bia=trungthu */
export const CO = ['tet', 'xuan', 'ha', 'thu', 'dong', 'trungthu', 'hungvuong', 'quockhanh', 'thieunhi', 'phunu', 'nhagiao', 'quandoi', 'giangsinh'], MUAB = ['xuan', 'ha', 'thu', 'dong'];
/* mùa theo tháng dương lịch, giờ Việt Nam: xuân 2 tới 4, hạ 5 tới 7, thu 8 tới 10, đông 11 tới 1 */
export const muaNay = t => { const m = new Date(t + 252e5).getUTCMonth() + 1; return m >= 2 && m <= 4 ? 'xuan' : m >= 5 && m <= 7 ? 'ha' : m >= 8 && m <= 10 ? 'thu' : 'dong'; };
const dat = (k, den) => { const d = document.documentElement; if (CO.includes(k)) d.dataset.bia = k; else delete d.dataset.bia; try { localStorage.setItem('ldn_bia', JSON.stringify({ k, den })); } catch {} return k; };
const ngayVN = s => Date.parse(s + 'T00:00:00+07:00');
/* hoi = cấu hình hội của máy chủ ({on, end, ...}) hoặc null khi chưa biết */
const theoLich = t => { const d = dipNay(t); return d && CO.includes(d.bo) ? [d.bo, (d.ngay + (d.sau || 0) + 1) * 864e5 - 252e5] : [muaNay(t), (Math.floor((t + 252e5) / 864e5) + 1) * 864e5 - 252e5]; };
export function chonBia(hoi, t = Date.now()) {
  if (hoi && hoi.on === 1 && hoi.end && t < ngayVN(hoi.end) + 864e5) return dat('tet', ngayVN(hoi.end) + 864e5);
  return dat(...theoLich(t));
}
/* hỏi máy chủ Mazoo xem có hội nào đang mở (đọc công khai). Trả undefined khi không hỏi được (mất mạng, máy chủ lỗi): lúc đó giữ nguyên bìa đang có */
export const hoiMz = () => { const g = String(window.DB_URL || 'wss://mazoo-farm.mazoo.workers.dev/ws').replace(/^ws/, 'http').replace(/\/ws$/, ''); return fetch(g + '/r/farm/ev/tet.json', { cache: 'no-store' }).then(r => (r.ok ? r.json() : undefined)).catch(() => undefined); };
/* Lúc mở trang: bìa đang hiện là bìa đã nhớ, hoặc (chưa nhớ gì) bìa do đoạn mã ở index.html chọn tạm. Giữ nguyên nó cho tới khi máy chủ trả lời rồi mới đổi, để khỏi nháy hai lần;
   riêng khi chưa nhớ gì mà hôm nay đang trong một dịp lễ có bìa riêng thì đổi ngay. Không hỏi được máy chủ: còn nhớ thì giữ, chưa nhớ thì theo lịch và mùa. */
export function batDau() {
  { const q = new URLSearchParams(location.search).get('bia'); if (q && CO.includes(q)) { document.documentElement.dataset.bia = q; return; } }
  let nho = null; try { nho = JSON.parse(localStorage.getItem('ldn_bia') || 'null'); } catch {}
  const con = !!(nho && nho.k && Date.now() < nho.den);
  if (!con && !MUAB.includes(theoLich(Date.now())[0])) chonBia(null);
  hoiMz().then(h => { if (h !== undefined) chonBia(h && typeof h === 'object' ? h : null); else if (!con) chonBia(null); });
}
