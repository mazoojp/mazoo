/* GỘP các bảng của "Cả làng" vào một chỗ cho main.js nối: BANG (hình bảng), HAM (việc của nút), batDau (mở đường nghe), cham (chạm ngoài vườn khi đang trêu chọc). */
import * as L from './luat.js'; import * as U from './phu.js';
import hoi from './hoi.js'; import pha from './pha.js'; import chua from './chua.js'; import dau from './dau.js'; import vui from './vui.js'; import tet from './tet.js'; import nhaMinh from './nhaminh.js';
export default function them(K) {
  U.datKit(K); const D = [hoi, pha, chua, dau, vui, tet, nhaMinh].map(f => f(K)), BANG = Object.assign({}, ...D.map(d => d.BANG)), HAM = Object.assign({}, ...D.map(d => d.HAM)); let chay = false, hong = 0;
  const nhip = () => { if (!chay || document.hidden || !L.F) return; for (const d of D) if (d.nhip) try { d.nhip(); } catch (e) { if (hong++ < 3) console.warn('nhip', e); } const t = L.gio(); document.querySelectorAll('.bang.hien [data-dem]').forEach(e => { const s = U.demNguoc(+e.dataset.dem - t); if (e.textContent !== s) e.textContent = s; }); };
  setInterval(nhip, 500);
  return { BANG, HAM, cham: (b, x, y) => D[1].cham(b, x, y), dem: () => Object.values(U.DEM).reduce((s, f) => { try { return s + (f() || 0); } catch { return s; } }, 0), batDau() { if (chay) return; chay = true; for (const d of D) if (d.batDau) d.batDau(); } };
}
