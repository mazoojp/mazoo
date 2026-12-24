/* Thế giới tranh đứng: nông trại, chuồng, sân đình, khu xây dựng, nhân vật, máy quay, hiệu ứng. Hình: assets/k1/tranh.webp + ct.webp (tranh/dong.py gom lại). */
import * as THREE from 'three';
import * as L from './luat.js'; const MONX = L.MON;
import { uT, tN, hauKy } from './dep.js';
import { HINH, DAY, CNHA, DUONGTRANH, MAUBO, KHO3, CHOBO } from './tranh.js'; import { LOAIL, BOLE } from './le.js'; import { NEO } from './neo.js'; import { NVH } from './nvat.js'; import { THULX } from './thunuoi.js';
import { taoLop, matDat, tyLe, LEN } from './ve25.js'; import { duong } from './nap.js';

const V3 = THREE.Vector3, { sin, cos, PI, min, max, abs, random, floor, hypot, exp, atan2, sign } = Math, kep = (x, a, b) => min(b, max(a, x)), tron = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + random() * (b - a);
const hat0 = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(77), rd = (a, b) => a + hat0() * (b - a);
export const canh = new THREE.Scene(); export const may = new THREE.PerspectiveCamera(28, 1, 1, 1600);   /* xa 1600: đợt 11 cho máy quay lên cao thấy trọn bản đồ (điện thoại dọc phải lùi tới hơn 300) */
let ve, T = 0, HK, LOP, TA, TB, DAT0; const noi = new THREE.Scene();
export const thongke = { fps: 60 }, nghe = { keu: () => {} };

/* ---------- dựng ---------- */
export async function dung(canvas) {
  ve = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); ve.outputColorSpace = THREE.SRGBColorSpace; ve.info.autoReset = false; canh.background = new THREE.Color('#2f5a24'); if (L.THU) thongke.R = ve;
  const tl = new THREE.TextureLoader(), nap = (u, lap) => tl.loadAsync(duong(DUONGTRANH + u)).then(t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = lap ? 4 : 1; if (lap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  const [ta, tb, co1, loi, sa] = await Promise.all([nap('tranh.webp'), nap('ct.webp'), nap('nen_co.webp', 1), napLoi(), nap('nen_san31.webp')]);
  LOP = taoLop(ta, tb); LOP.tChim.value = tCh; LOP.uHC.value = HCH; HK = hauKy(ve, MAUBO); canh.add(LOP.duoi.m, LOP.dung.m); DAT0 = matDat(LOP, { co: co1, loi: loi.t, mau: loi.mau, sa }, { duong: DUONG, san: L.NUOI.map(k => [CHO[k][0], CHO[k][1], SANW + .05, SANH + .1]), bai: BAICO, quang: QUANG, song: SONG }, tN, MAUBO.co); canh.add(DAT0.m);
  TA = ta; TB = tb; xepCanh(); capChan(); datMuc(); for (const t of [ta, tb, co1, loi.t, sa]) ve.initTexture(t); loi.t.image.data = null; addEventListener('resize', co); new ResizeObserver(() => { if (abs(ve.domElement.clientHeight - TRAN.h) > 1) co(); }).observe(ve.domElement); addEventListener('scroll', () => setTimeout(veDau, 60)); addEventListener('focusout', () => setTimeout(veDau, 80)); if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) veDau(); });
}
/* mười kiểu gạch lót xếp dọc trong một tệp, đưa vào một chồng hình (texture array) để đổi kiểu không phải nạp lại */
async function napLoi() { const im = await new THREE.ImageLoader().loadAsync(duong(DUONGTRANH + 'nen_loi.webp')), S = im.width, n = LOAIL.length, c = document.createElement('canvas'), t = new THREE.DataArrayTexture(null, S, S, n), D = new Uint8Array(S * S * 4 * n); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), mau = []; for (let i = 0; i < n; i++) { g.drawImage(im, 0, -S * i); const d = g.getImageData(0, 0, S, S).data; D.set(d, S * S * 4 * i); const m = [0, 0, 0]; let q = 0; for (let j = 0; j < d.length; j += 4 * 97) { q++; for (let k = 0; k < 3; k++) m[k] += (d[j + k] / 255) ** 2.2; } mau.push(new THREE.Vector4(m[0] / q, m[1] / q, m[2] / q, LOAIL[i][4])); } t.image.data = D; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return { t, mau }; }
/* tấm hình thứ ba: chỉ xin bộ nhớ khi có bộ ngày lễ đầu tiên cần tới; mỗi bộ nạp một lần */
let TC3 = null; const BOCO = {}; const tc3 = () => { if (!TC3) { TC3 = new THREE.FramebufferTexture(...KHO3); TC3.flipY = false; TC3.colorSpace = THREE.SRGBColorSpace; TC3.generateMipmaps = true; TC3.minFilter = THREE.LinearMipmapLinearFilter; TC3.magFilter = THREE.LinearFilter; TC3.needsUpdate = true; ve.initTexture(TC3); LOP.uA3.value = TC3; } return TC3; }; export function napBo(bo) { if (!CHOBO[bo]) return Promise.resolve(); return BOCO[bo] || (BOCO[bo] = (async () => { const t = await new THREE.TextureLoader().loadAsync(duong(`${DUONGTRANH}le/${bo}.webp`)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; tc3(); TC3.generateMipmaps = true; ve.copyTextureToTexture(t, TC3, null, new THREE.Vector2(...CHOBO[bo])); t.dispose(); })().catch(e => { delete BOCO[bo]; console.warn('bộ', bo, e.message); })); }
const BOCUA = {}; for (const b in BOLE) for (const m of BOLE[b][1]) BOCUA[m[0]] = b; export const boCua = k => BOCUA[k];
/* đợt 16: lối tự lót dừng cách đường làng chưa đầy một ô (lối vào nhà có sẵn của mọi người chơi là vậy) thì vẽ thêm một ô nối liền vào đường, khỏi hở một vệt cỏ.
   Ô nối chỉ là hình vẽ: không tính vào số ô đã lót, không đụng dữ liệu của người chơi, gỡ ô thật bên cạnh là ô nối mất theo */
const LOID = new Set(), HUONG4 = [[0, 1], [0, -1], [1, 0], [-1, 0]];
export const datLoi = ds => { LOID.clear(); for (const [x, z] of ds) LOID.add(x + ',' + z); const noi = []; for (const [x, z, t] of ds) { if (DAT0.doc(x + .5, z + .5, 0) > -.5) continue;   /* ô này đã chạm đường rồi, khỏi nối */ for (const [a, c] of HUONG4) { const X = x + a, Z = z + c, k = X + ',' + Z; if (LOID.has(k) || DAT0.doc(X + .5, Z + .5, 0) <= -.5 || !loiDuoc(X, Z)) continue; LOID.add(k); noi.push([X, Z, t]); } } DAT0.datLoi(noi.length ? ds.concat(noi) : ds); anCo(); }, datNen = (d, s) => { const i = k => max(0, LOAIL.findIndex(l => l[0] === k)); DAT0.datNen(i(d), i(s)); };
/* ô này lót được không: trong làng, không phải đường làng, vườn, chuồng, ao, sân đình */
export const loiDuoc = (cx, cz) => { const x = cx + .5, z = cz + .5; if (ngoai(x, z) > -.7 || DAT0.doc(x, z, 0) > .2 || DAT0.doc(x, z, 3) > .1) return false; if (abs(x) < 5.8 && z > -3.9 && z < 16.9) return false; if (trongRM(x, z) || trongSong(x, z, .7)) return false; for (const k in CHUONG) { const C = CHUONG[k]; if (abs(x - C.x) < C.w + .4 && abs(z - C.z) < C.h + .3) return false; } return !(abs(x - CHO.ao[0]) < 3.3 && abs(z - CHO.ao[1]) < 2.7); };
/* vẽ thử một khung lúc còn màn chào, để máy biên dịch xong chương trình vẽ rồi mới vào chơi */
export function lamNong() { quayTick(0); xepLop(); veKhung(); }
/* mức đồ hoạ: 2 đẹp, 1 vừa, 0 nhẹ; 'tu' = máy tự hạ khi giật. Mỗi mức có hạn số điểm ảnh, màn to mấy cũng không vượt */
export const MUC = { v: 2, chon: localStorage.getItem('ldn_dohoa') || 'tu' }; const HANDIEM = [1.1e6, 2.1e6, 3.6e6];
export function chonMuc(k) { MUC.chon = k; localStorage.setItem('ldn_dohoa', k); MUC.v = k === 'tu' ? 2 : +k; datMuc(); }
function datMuc() { neTL = 1; hut = 0; bot = 0; tran = 60; if (MUC.chon !== 'tu') MUC.v = +MUC.chon; co(); }
let neTL = 1, hut = 0, ranhMay = 0, lanLen = 0;   /* độ nét tự co 70–100% khi máy hụt hơi */
/* 23/12/2026 (chủ: trên điện thoại bị viền xanh trên dưới): Safari iPhone cho trang chạy dưới thanh trạng thái và thanh địa chỉ, nên khung vẽ rộng thêm TRAN.t phía trên, TRAN.d phía dưới; toạ độ chạm vẫn tính theo phần nhìn thấy (chieu, datTai trừ TRAN.t) */
const TRAN = { t: 0, d: 0, h: 1 };
/* 23/12/2026 (chủ: trên điện thoại bấm ô dưới lại hiện ô trên): KV = chỗ khung vẽ ĐANG nằm thật trên màn hình, đo lại mỗi khung hình và mỗi lần chạm. Safari iPhone cuộn trang khi mở bàn phím, co giãn thanh địa chỉ, nên không được đoán từ innerHeight */
const KV = { l: 0, t: 0, w: 1, h: 1 }; const doKhung = () => { const r = ve.domElement.getBoundingClientRect(); KV.l = r.left; KV.t = r.top; KV.w = r.width || 1; KV.h = r.height || 1; };
const veDau = () => { if (scrollX || scrollY) scrollTo(0, 0); };   /* bàn phím đóng lại thì kéo trang về đúng chỗ */
function co() { const cs = getComputedStyle(document.documentElement), el = ve.domElement, w = el.clientWidth || innerWidth; TRAN.t = parseFloat(cs.getPropertyValue('--tt')) || 0; TRAN.d = parseFloat(cs.getPropertyValue('--td')) || 0; const h = TRAN.h = el.clientHeight || innerHeight + TRAN.t + TRAN.d, h0 = h - TRAN.t - TRAN.d; ve.setPixelRatio(min(devicePixelRatio || 1, [1, 1.5, 2][MUC.v], Math.sqrt(HANDIEM[MUC.v] / max(1, w * h))) * neTL); ve.setSize(w, h, false); const t = ve.getDrawingBufferSize(new THREE.Vector2()); if (MUC.v) HK.co(t.x, t.y); const b = MUC.v ? 2.5 : 3.5; LOP.rt.setSize(max(2, t.x / b | 0), max(2, t.y / b | 0)); LOP.uK.value.set(1 / t.x, 1 / t.y); may.aspect = w / h0; gocMay(w, h0); if (h > h0) may.setViewOffset(w, h0, 0, -TRAN.t, w, h); else { may.clearViewOffset(); may.updateProjectionMatrix(); } Q.kMin = w < h ? 18 : 15; Q.kTu = w < h ? 60 : 50; doKhung(); tinhVua(); Q.kMax = max(Q.kTu, VUA.kc); }

/* ---------- vị trí ---------- */
/* nửa bề ngang, nửa bề sâu của sân chuồng. Đợt 31 (chủ 24/12/2026: "cho mấy chuồng rộng ra tí để thấy rõ con vật"): trước là 3,4 x 2,65; ba chuồng bên phải vườn giãn hàng từ 5,9 lên 6,9 cho mái chuồng dưới bớt che sân chuồng trên */
const SANW = 3.9, SANH = 3.1;
export const CHO = { nha: [-28.4, .4], kho: [2.9, -8.1], quay: [8.6, -7.7], bang: [-9.7, 9.6], xe: [-10.8, 5.6], hen: [11.7, -.15], cow: [11.7, 6.75], pig: [11.7, 13.65], duck: [-11.6, -.3], ao: [-11.6, -7.0],
  deer: [19.95, .5], dragon: [30.0, .5], banh: [17.3, -8.1], ruou: [23.0, -8.1], bep: [28.7, -8.1], hoa: [34.4, -8.1], bank: [19.6, 10.35], cholang: [-5.4, -7.9], xom: [-15.9, 7.0], khi: [4.6, -5.55], xequa: [3.9, -4.65], tuong: [[.05, -5.95], [-4.5, 16.9], [4.5, 16.9]], dinh: [0, 29.8],   /* đợt 29: đình vẽ lại cao hơn hẳn nên lùi xuống 4,2 cho nóc mái khỏi che cổng vườn */
  chua: [-25.6, -13.1], mieu: [-21.3, -13.0], daugia: [36.6, 2.3], bangtin: [-8.3, 19.2] };   /* đợt 21: chùa và miếu Thần Khỉ bên kia sông sau nhà chính, nhà đấu giá cạnh ruộng mới */
/* XE QUÀ đỗ trên đường làng ngay góc trên bên phải vườn, nằm trong khung nhìn của điện thoại (đợt 28, chủ 24/12: "xe quà đứng chỗ khác cho dễ thấy hơn đi").
   Trước đó xe đỗ ở đầu phố nghề (x = 13,2), mở game nhìn vườn là không bao giờ thấy. Lúc Thần Khỉ đang đứng ở góc đó (cạnh kho thóc) thì xe về chỗ cũ, kẻo che ông */
const XEQ = { gan: [3.9, -4.65], xa: [13.2, -5.0] };
export const QUANG = [[0, 30, 15.2, 10.6]];   /* sân đình lát gạch Bát Tràng */
const BAICO = [[0, 4.1, 7.3, 13.9], [25.2, -1.2, 11.4, 9.6], [25.6, 9.4, 11.6, 3.8], [-28.2, 3.4, 8.7, 8.2]];   /* bãi cỏ cắt phẳng; bãi phía tây là sân nhà (đợt 4: một mảnh liền ôm quanh nhà chính, đường làng vòng qua phía trước) */
export const SAN = [-28.2, 3.6, 8.2, 7.6];
/* ĐẤT DỰ TRỮ (đợt 6, chủ dặn chừa chỗ mở thêm ô đất): bãi cỏ đông nam, dưới chuồng rồng, giữa đường dọc x = 25 và đường ngang z = 12. Vừa một thửa 4 x 3 = 12 ô (ô 25 tới 36), tâm (31.3, 7.8). Không cho bày đồ trang trí lên đây. [x0, x1, z0, z1] */
export const RUONGMOI = [26.9, 35.7, 4.5, 11.1];   /* sân nhà: tâm x, z và nửa bề ngang, nửa bề sâu, chỗ để trang trí */
export const VUNG = { vuon: [0, 1.4], san: [0, 32.4], pho: [25.6, -1.4], get nha() { return [CHO.nha[0], min(CHO.nha[1] + 1.6, 12)]; }, cho: [-4.8, -5.6] };
const THUTU = [[1, 0], [2, 0], [0, 0], [1, 1], [2, 1], [0, 1], [3, 0], [3, 1]]; for (let r = 2; r < 6; r++) for (const c of [1, 2, 0, 3]) THUTU.push([c, r]);
/* đợt 20 (chủ: "Tăng ô đất"): ô 25 tới 34 là ô đấu giá của Nông Trại Vui (F.xa, tối đa AU_MAX_X = 10).
   đợt 26 (chủ: "lỗi hiển thị những người 25 ô đất không hiện đủ", "tăng kích thước vườn chính lên đi", "mở ruộng chính theo chiều ngang thêm 1 ô", "7 hàng là 35 ô, trên 35 thì sang chỗ khác"):
   VƯỜN CHÍNH NỚI RA NĂM CỘT, BẢY HÀNG = 35 ô. Vườn đủ 24 ô thì bốn cột cũ dịch sang trái nửa ô, nhường CỘT THỨ NĂM bên phải cho ô 25 tới 30 (cot5); đủ 30 ô thì thêm HÀNG THỨ BẢY cho ô 31 tới 35 (hang7),
   hàng rào trước và cổng lùi xuống RAO7. Luật hiện cho tối đa 34 ô nên chưa ai phải ra thửa ruộng riêng RUONGMOI (để dành cho ô 36 trở đi). Đường làng hai bên và phía dưới vườn lùi ra cho vừa */
/* CỠ Ô ĐẤT (đợt 26, chủ: "cho ô đất to ra đi", "cây cũng to", "xuống chút cho cổng đừng che ô đất"): PX = bước ngang, PZ = bước dọc, Z0 = tâm hàng đầu. Ô sâu hơn bề ngang (2,5 so với 2,1) nên trên điện thoại cầm dọc
   năm cột vẫn vừa bề ngang màn hình mà mỗi ô, mỗi cây đều to hơn bản cũ. DNAM = quãng mà đường dưới vườn, biển tên làng, sân gạch và đình lùi xuống phía nam để nhường chỗ cho hàng thứ bảy và cổng (số nguyên để ô lót đường của người chơi dời theo cho khớp lưới) */
export const PX = 2.1, PZ = 2.5, Z0 = -2.1, DNAM = L.DNAM26, KCAY = 1.15;
let cot5 = false, hang7 = false;
export const VUONTO = 35, SOO = 34, trongRM = (x, z, le = 0) => x > RUONGMOI[0] - le && x < RUONGMOI[1] + le && z > RUONGMOI[2] - le && z < RUONGMOI[3] + le;
export const viO = i => { if (i >= VUONTO) { const j = i - VUONTO; return [28.15 + (j & 3) * PX, 5.7 + (j >> 2) * PX]; } if (i >= 30) return [(i - 32) * PX, Z0 + 6 * PZ]; if (i >= 24) return [2 * PX, Z0 + (i - 24) * PZ]; const [c, r] = THUTU[i]; return [((cot5 ? -2 : -1.5) + c) * PX, Z0 + r * PZ]; };
/* khoảnh đất đang có luống của vườn n ô (tính cả ô sắp mở): [x0, z0, x1, z1]. Máy quay dùng để canh cả vườn vào giữa màn */
export const khungVuon = (n, caTrau) => { const hang = hang7 ? 7 : Math.min(6, Math.max(2, Math.ceil(Math.max(0, Math.min(24, n + 1) - 8) / 4) + 2)), x1 = (cot5 ? 2.5 : 2) * PX + .28, z1 = Z0 + (hang - .5) * PZ; return [-x1, Z0 - PZ / 2 - .25, x1, caTrau && !hang7 ? Math.max(z1, Z0 + 5.5 * PZ + 2.05 + PZ + .3) : z1]; };   /* caTrau: khung nhìn thường ngày tính luôn luống trâu cày trước cổng, kẻo trên điện thoại trâu chui xuống dưới thanh công cụ (khung lúc mở khay trồng thì không tính) */
/* vườn đang xem (vườn mình hay vườn hàng xóm) có bao nhiêu ô thì xếp theo bấy nhiêu: c5 = đã mở sang cột thứ năm, h7 = đã mở hàng thứ bảy */
export function datCot(c5, h7) { h7 = !!h7; if (h7 !== hang7) { hang7 = h7; datTrau(); }   /* vườn bảy hàng: hai pho tượng nhỏ trước cổng lùi xuống theo hàng rào, trâu cày đổi chỗ (datTrau) */
  c5 = !!c5; if (c5 === cot5) { datCong(); return; } cot5 = c5; BO = c5 ? 6.55 : 5.55; datCong(); datTrau(); for (const o of O) { if (o.i >= 24) continue; const dx = viO(o.i)[0] - o.x; o.x += dx; o.g.x += dx; o.c.x += dx; for (const k of ['b', 'p']) if (o[k]) o[k].x += dx; } }
const R = (r, ...p) => Object.assign(p, { r });   /* đường có bề rộng riêng */
const DUONG = [[[-6.4, -4.4], [6.65, -4.4]], [[-6.4, -4.4], [-6.45, 7.1], [-9.6, 7.3], [-13.4, 8.7], [-20.6, 12.9], [-25.5, 13.4], [-60, 13.4]],   /* đợt 17 (chủ: "cái đường nhỏ dẫn vô nhà chính bỏ đi"): bỏ nhánh nhỏ R(.6, [-9.8, 7.3], [-14.6, 6.5], [-19.4, 6.4], [-23.4, 6.9], [-26.6, 7.0]) từng chạy từ ngã ba cạnh xe ba gác tới lối vào nhà (đợt 7). Vào nhà chính giờ đi đường làng lớn rồi rẽ lên lối gạch trước cửa */ [[6.65, -4.4], [6.65, 12.7 + DNAM]], R(.52, [2.9, -6.4], [2.9, -4.4]), R(.52, [-5.5, -6.9], [-5.6, -4.4]),   /* đợt 8 (chủ: chợ để gần nhà chính che mất đất nhà chính, dọn chỗ khác): chợ làng dời lên dãy sau đường trên của vườn, giữa ao sen và kho thóc, có lối nhỏ nối ra đường */ R(.52, [8.4, -5.8], [8.2, -4.7]), R(.55, [6.65, -.72], [7.4, -.72]), R(.55, [6.65, 5.8], [7.4, 5.8]), R(.55, [6.65, 12.7], [7.4, 12.7]), R(.55, [-6.4, -.87], [-7.3, -.87]), [[6.65, -4.4], [9.2, -4.9], [16.0, -5.1], [35.6, -5.0]], ...[17.3, 23.0, 28.7, 34.4].map(x => R(.52, [x, -6.6], [x, -5.1])), [[25.0, -5.0], [25.0, 12.0]], R(.55, [25.0, -.07], [24.25, -.07]), R(.55, [25.0, -.07], [25.7, -.07]), [[17.0, 12.0], [35.8, 12.0]], [[35.6, -5.0], [38.4, -4.5], [40.3, -2.4], [40.6, 3.5], [40.4, 9.2], [38.7, 11.4], [35.8, 12.0]],   /* đợt 29 (mở rộng bản đồ): hai đường cụt phía đông nối thành một vòng */ [[-6.45, 7.1], [-6.45, 12.7 + DNAM], [6.65, 12.7 + DNAM]], R(.95, [-6.45, 12.7 + DNAM], [-7.6, 15.6 + DNAM]), R(.95, [6.65, 12.7 + DNAM], [7.6, 15.6 + DNAM])];   /* đợt 26: vườn chính nới ra năm cột nên đường hai bên vườn lùi ra (trái -5,6 thành -6,4; phải 6,0 thành 6,65); đường dưới cùng biển tên làng, sân gạch và đình lùi xuống DNAM */
/* đợt 21 (chủ: "Làm con sông phía sau nhà đi"): con sông chảy từ rừng phía đông, men theo mép bắc làng (sau dãy kho, cửa hàng, xưởng), tới sau ao sen thì rẽ xuống một khúc bắc nam (chỗ bắc cầu khỉ) rồi chảy ngang sau lưng nhà chính và ra rừng phía tây. Nửa bề rộng 1,45 */
export const SONG = [R(1.45, [50, -14.9], [38, -14.1], [26, -14.6], [14, -14.0], [3, -14.5], [-8, -14.0], [-14.4, -14.1], [-17.3, -12.7], [-18.0, -10.6], [-19.8, -9.3], [-23.5, -8.8], [-28.5, -9.2], [-33.5, -8.7], [-38, -9.5], [-44, -10.4], [-50, -11.0])];
export const trongSong = (x, z, le = 0) => DAT0.song(x, z) > -le;
export const CHUONG = {}, O = [], BAM = [];
/* trong làng thì âm, vào rừng thì dương (cùng công thức với shader mặt đất) */
/* đợt 29 (chủ: "mở rộng map ra"): đất làng rộng thêm 7 về mỗi bên đông tây, dải ngang dài thêm 6,5 về phía nam, khu sân đình rộng thêm 5,5 mỗi bên và dài thêm 4,4. Rừng, giới hạn lia máy và khung toàn cảnh đi theo các số này */
export const ngoai = (x, z) => min(max(abs(x - .4) - 44, -12 - z, z - 21), max(abs(x) - 22, 10 - z, z - 41 - DNAM));

/* ---------- vật: một tấm tranh đứng tại (x, z) ---------- */
const VAT = [], NAM = [];   /* VAT đứng, NAM nằm sát đất */
export function vat(ten, x, z, w, o = {}) { if (!HINH[ten]) { console.warn('thiếu tranh', ten); ten = 'bui'; } const v = { ten, x, y: 0, z, w, k: 1, sx: 1, sy: 1, lat: false, nghieng: 0, chan: .06, mo: 0, chop: 0, lay: 0, pha: hat0() * 9, al: 1, bong: 1, visible: true, uu: 0, lx: 0, hien: 1, ...o }; (o.nam ? NAM : VAT).push(v); if (v.bam) BAM.push(v); return v; }
export const bo = v => { for (const D of [VAT, NAM, BAM]) { const i = D.indexOf(v); if (i >= 0) D.splice(i, 1); } };
export const cao = v => v.w / tyLe(v.ten);
const CAYC = { cotthu: [5.6, .012], tre: [5.4, .02], dua: [5.0, .02], chuoi: [4.2, .02], dao: [4.8, .012], buihoa: [2.6, .012], bui: [1.7, .01], hoa: [1.35, .02], da: [1.6, 0], c_mai: [4.4, .012], c_tim: [4.6, .012], c_cam: [3.9, .012], c_lieu: [5.0, .02], c_phuong: [5.0, .012], c_thong: [3.8, .01], c_cau: [3.6, .02], c_da: [6.0, .008] };
const cay = (t, x, z, k = 1, o) => vat(t, x, z, CAYC[t][0] * k, { lay: CAYC[t][1], chan: t === 'bui' || t === 'hoa' || t === 'da' ? .16 : .05, lat: hat0() < .5, ...o });
const cum = (x, z, w = .9, o) => vat('co' + floor(hat0() * 7), x, z, w * rd(.85, 1.15), { chan: .1, lat: hat0() < .5, lay: .012, bong: 0, kieu: 3, ...o });   /* cụm cỏ hoa; kiểu 3: lá đổi màu theo mùa */
/* RÀO CHUỒNG (đợt 31, chủ: "hàng rào hoa đỏ ở mấy chuồng nhìn chưa đẹp, tìm cái khác hợp hơn đi"): rào tre bốn phía, chân cọc có dương xỉ với cỏ hoa trắng, Midjourney vẽ ngay trên nền đất chụp trong game (tranh/cat_rao31.py).
   Dải trước và dải sau là hình đứng như mọi hình khác. Hai hàng bên chạy dọc theo chiều sâu nên mỗi hàng chia bốn khúc, mỗi khúc là một tấm nằm ngang ở tầm đầu cọc và ăn theo chân cọc đứng trước của khúc: nhà chuồng, con vật đứng trước hay sau cọc nào thì che đúng cọc ấy; máy quay lên xuống thì các khúc vẫn liền nhau.
   RAOB: chân bốn cọc (và cọc góc sau) tính từ giữa sân, bề cao từng khúc trong hình. rao_cua là bên có cổng, quay về phía đường làng; chuồng bên trái làng thì lật lại. Bóng của hai hàng bên cũng lấy từ tranh (rao_bcua, rao_bkin), trải trên đất, luôn đổ về bên phải */
const RAOB = { rao_cua: [[2.95, 1.827, .393, -1.474, -3.001], [85, 109, 141, 116]], rao_kin: [[2.95, 1.827, .48, -1.237, -3.001], [85, 102, 130, 134]] }, RAOC = .86, RAOR = 1.12, RAONOI = .7;   /* RAONOI: chuồng không có rào sau riêng thì dãn hàng bên ra bấy nhiêu cho chạm rào trước của chuồng phía trên */
const raoZ = (h, sau) => { const k = (2 * h + (sau ? .05 : RAONOI)) / 5.951; return z => h - (2.95 - z) * k; };   /* chỗ các cọc trong tranh (sân sâu 2,95 mỗi bên) đổi ra sân của game */
function rao(cx, cz, w, h, p, sau) {
  const lat = p < 0, dai = (t, z, r, duoi, H) => vat(t, cx, cz + z, r * 2, { chan: duoi / H, kieu: 1, lat, bong: .9 }), Z = raoZ(h, sau);
  if (sau) dai('rao_sau', -h, 3.76, .44, 1.34); dai('rao_truoc', h, 4.75, .46, 1.36);
  for (const t in RAOB) { const [zs, cao] = RAOB[t], tong = cao[0] + cao[1] + cao[2] + cao[3], o = HINH[t], X = cx + (t === 'rao_cua' ? -p : p) * w; let y = o[1];
    for (let i = 3; i >= 0; i--) { const c = o[3] * cao[i] / tong; HINH[t + i] = [o[0], y, o[2], c, o[4]]; y += c; vat(t + i, X, cz + Z(zs[i]), RAOR, { y: RAOC * LEN[1], dz: RAOC * LEN[2], R: [RAOR, 0, 0], U: [!sau && i === 3 && t === 'rao_cua' ? -.1 * p : 0, 0, Z(zs[i + 1]) - Z(zs[i])], H: 1.2, kieu: 1, bong: 0, lat }); }
    const [a, b] = [Z(3.2), Z(-3.05)]; vat(t.replace('_', '_b'), X + .45, cz + a, 1.1, { R: [1.1, 0, 0], U: [0, 0, b - a], H: 1.2, bong: .9 }); } }
const NHA = { hen: 'ch_ga', duck: 'ch_vit', pig: 'ch_heo', cow: 'ch_bo', deer: 'ch_huou', dragon: 'ch_rong' }, CON = { hen: ['ga', 1.12], duck: ['vit', .98], pig: ['heo', 1.5], cow: ['bo', 1.95], deer: ['huou', 1.45], dragon: ['rong', 1.75] };
/* đợt 30 (chủ: "xem lại mấy chuồng nghỉ, cách tiếp xúc với đất chân thật hơn đi, giờ nhìn như bay"): sáu nhà chuồng vẽ lại nhìn thẳng, đứng ngay trên nền cát. Rơm vương, cỏ dại, sỏi quanh chân và bóng đổ của nhà nằm sẵn trong hình
   (tranh/cat_chuong.py tách bóng thành lớp mờ), nên nhà chuồng không cần máy đổ bóng, không lún chân, không vạt đất quanh chân (cờ nen). [bề ngang cả tấm hình, chân vách cách đáy hình mấy phần bề cao, tâm nhà nằm ở đâu theo bề ngang hình, nhà lệch khỏi giữa sân bao nhiêu theo chiều ngang, chiều sâu].
   Chuồng bò, chuồng heo nhích xuống và sang phải một chút để mái đỡ che sân của chuồng đứng ngay phía trên */
const NHACH = { hen: [5.51, .163, .493, 1.5, -1.3], duck: [5.49, .169, .406, 1.5, -1.3], pig: [5.39, .238, .495, 1.5, -1.1], cow: [5.77, .172, .46, 1.5, -1.2], deer: [6.38, .262, .479, 1.4, -1.25], dragon: [5.47, .218, .491, 1.5, -1.3] }, LEMANG = { hen: -1.2, duck: 1.15, pig: -1.2, cow: -1.25, deer: 1.3, dragon: -1.2 };
let xe, xe0, be, cun, nhaV, xeqV, khiV, cong, choL, trauV, dinhV, tenSv = null; const XUONGV = {}, TUONGV = []; let bankV; const CT = [];   /* CT: công trình cố định, dùng để tính chân đất và chỗ được xây */
/* tượng Thần Nông: mỗi cấp một pho, cấp càng cao càng lớn. Chỗ 0 là tượng chính ở đầu vườn (tượng nhà mình, rồi tới cấp cao nhất), hai chỗ kia nhỏ hơn, đứng hai góc vườn phía trước */
const TNCAO = [0, 2.9, 3.6, 4.4, 5.3], TNCHAN = [0, .1, .1, .1, .1], GIUTN = []; const ganTn = (v, l) => { v.ten = 'tuong' + l; v.w = TNCAO[l] * (v.i ? .5 : 1) * tyLe(v.ten); v.chan = TNCHAN[l]; };
export const XV = XUONGV;
const ct = (...a) => { const v = vat(...a); v.chim = 1; CT.push(v); return v; };   /* mọi công trình cố định đều lún chân vào đất (đợt 18) */
function xepCanh() {
  HINH.nhaz = [...HINH.s_nha]; nhaV = ct('nhaz', ...CHO.nha, 7.2, { chan: .10, bam: { t: 'nha' }, cua: [.30, .52], cung: 1, visible: false }); ct('kho', ...CHO.kho, 5.5, { chan: .14, bam: { t: 'kho' }, cua: [.40, .62] }); ct('cho', ...CHO.quay, 5.6, { chan: .10, bam: { t: 'quay' }, cua: [.4, .6] }); ct('bang', ...CHO.bang, 3.9, { chan: .10, bam: { t: 'bang' }, cua: [0, 1] });
  vat('ao', CHO.ao[0], CHO.ao[1], 6.4, { chan: .42, uu: -2.2, bong: 0 }); for (const a of [.35, .8, 2.3, 2.75]) cum(CHO.ao[0] + cos(a) * 3.1, CHO.ao[1] + sin(a) * 2.55 + .15, .9);
  // phố nghề: bốn xưởng, ngân hàng, chợ làng
  for (const k of L.XUONG) XUONGV[k] = { v: ct('x_' + k, ...CHO[k], 5.4, { chan: .12, bam: { t: 'xuong', k }, cua: [.42, .6] }), x: CHO[k][0], z: CHO[k][1], bong: null };
  bankV = ct('nganhang', ...CHO.bank, 5.9, { chan: .15, bam: { t: 'bank' }, cua: [.3, .5] }); ct('cholang', ...CHO.cholang, 7.2, { chan: .10, bam: { t: 'cholang' }, cua: [.2, .8] }); vat('bienxom', ...CHO.xom, 2.0, { chan: .06, bam: { t: 'xom' }, chim: 1 });
  // sân đình để trống: chỉ có ngôi đình, còn lại người chơi tự bày (xay.js)
  // đợt 10: đình vẽ lại nhìn từ trên cao (chủ: "đình làng góc không hợp"), vẫn nằm ngang (chủ dặn trước đó: "đừng nằm xéo"). Bề ngang 11 để vừa màn điện thoại và mái không trùm lên chân vườn
  dinhV = ct('d_dinh', ...CHO.dinh, 10.6, { chan: .02, bam: { t: 'dinh' }, cua: [0, 1], cung: 1 });
  CHO.tuong.forEach(([x, z], i) => { const v = ct('tuong4', x, z, 1, { visible: false, bam: { t: 'tuong' }, cung: 1, l: 0, i }); ganTn(v, 4); TUONGV.push(v); const g = { ten: v.ten, x, z, w: v.w, k: 1, chan: v.chan, lat: false, bam: v.bam }; GIUTN.push(g); });
  xeqV = vat('xe_giong', ...CHO.xequa, 4.2, { chan: .1, visible: false, bam: { t: 'xequa' } }); khiV = vat('khi', ...CHO.khi, 1.9, { chan: .08, visible: false, tho: 1, bam: { t: 'khi' } });

  // vài cây to nép sát rìa làng, chừa đất trống cho người chơi
  [['c_phuong', 12.8, -11.0, 1], ['c_cau', 5.6, -11.3, 1], ['tre', -15.9, -9.6, 1.05], ['dua', -8.2, -11.2, 1.05], ['c_tim', 20.0, -11.2, .95], ['dao', 25.9, -11.2, .95], ['c_mai', 31.6, -11.2, .95], ['c_phuong', 36.6, -10.6, 1.0], ['c_da', 36.0, 13.4, .9], ['c_phuong', -36.4, -6.2, .95], ['c_cam', -37.2, 10.2, .85]].forEach(a => cay(...a));
  // chuồng
  for (const k of L.NUOI) { const [x, z] = CHO[k], w = SANW, h = SANH, p = x < 0 || k === 'deer' ? -1 : 1; /* p: cổng nằm bên trái (1) hay bên phải (-1), nhà chuồng ở bên kia. Chuồng hươu quay cổng ra đường gạch bên phải, vì bên trái sát rào chuồng gà, người đứng không lọt */ rao(x, z, w, h, p, k !== 'pig' && k !== 'cow'); const [nw, nc, nu, nx, nz] = NHACH[k], nha = ct(NHA[k], x + p * nx, z + nz, nw, { chan: nc, lx: .5 - nu, bam: { t: 'chuong', k }, cua: [0, 1], cung: 1, nen: 1, bong: 0, kieu: 1 }), le = LEMANG[k], mang = vat('mang', x + le, z + .22, 1.55, { chan: .2, bam: { t: 'chuong', k } });   /* đợt 29 (chủ: "cái máng để trước chuồng cho gọn, để giữa sân chuồng chắn không thấy con vật"): trước nằm giữa sân (z + 1.75) */ CHUONG[k] = { k, x, z, w, h, p, le, bamB: { t: 'chuong', k }, nha, mang, noi: k === 'pig' || k === 'cow', day: { visible: false }, con: [], bong: null, san: 1 }; }
  // ô đất
  for (let i = 0; i < SOO; i++) { const [x, z] = viO(i), g = vat('o_co', x, z, 2.06, { nam: 1, nz: PZ / PX, lat: i % 3 === 1, visible: i < 24, rm: i >= 24 }); const c = vat('mam', x, z + .52, 1, { chan: .15, visible: false, cay: 1, rm: i >= 24 });   /* rm: ô thêm từ đợt 20, 26 không tính lúc rải cỏ hoa để cỏ hoa cả làng mọc đúng chỗ cũ */ O.push({ g, c, i, x, z, ma: '' }); }
  bienO = vat('bien', 0, 0, 1.25, { chan: .05, bam: { t: 'mo', i: 0 } });
  xe = vat('xe_khong', ...CHO.xe, 3.5, { chan: .10, bam: { t: 'xe' } });   /* đợt 6: chạm xe là giao hàng, bảng đơn mới là chỗ xem đơn */ xe0 = { x: xe.x, z: xe.z };
  for (const a of ['be', 'cun']) for (const d of a === 'be' ? ['dung', 'vay'] : ['dung', 'ngoi', 'ngu']) HINH[a + '_' + d] = HINH[a === 'be' ? 's_nv0' : 's_tc0'];
  be = nv(vat('be_dung', -1.6, -4.4, 2.0, { chan: .03, bam: { t: 'be' } }), 'be'); cun = nv(vat('cun_dung', -2.8, -4.7, 1.2, { chan: .05, bam: { t: 'cho' } }), 'cun'); Object.assign(cun, { vx: 0, vy: 0, vz: 0, hen: 12, troi: 0 });
  cong = dao('congnhan', BO - .75, 2, 2.25, [[BO - .75, Z0 + .3], [BO - .75, Z0 + 5 * PZ + .2]], { t: 'nhancong' }); choL = dao('cho_lua', 7.0, 7.4, 1.18, [[7.0, 7.4], [6.6, 1.4]], { t: 'cholam' });
  trauV = vat('trauc_0', -2.2, RAOTRUOC + LUONGTRAU, 3.5, { chan: .05, visible: false, bam: { t: 'cholam' } }); trauV.lx = TRAULX.trauc_0;
  // cụm cỏ mọc quanh chân công trình cố định
  for (const v of CT) if (!v.cung) coChan(v);
  // hoa cỏ rải quanh, chừa đường, sân và luống
  const chan = (x, z, r) => (abs(x) < 5 + r && z > -4 - r && z < 11 + r) || L.NUOI.some(k => abs(x - CHO[k][0]) < SANW + .2 + r && abs(z - CHO[k][1]) < SANH + .25 + r) || DAT0.doc(x, z, 0) > -.28 - r || DAT0.doc(x, z, 3) > -.3 - r || VAT.some(v => !v.rm && hypot(v.x - x, (v.z - z) * 1.3) < v.w * .42 + r);   /* rm: ô của ruộng mới (đợt 20) không tính, để hoa cỏ cả làng vẫn mọc đúng chỗ cũ; cỏ rơi vào ruộng mới thì nhổ ở dòng dưới */
  for (let t = 0, n = 0; t < 2600 && n < 46; t++) { const x = rd(-36, 37), z = rd(-12, 14.5), l = ['co', 'co', 'hoa', 'co', 'co', 'da', 'co', 'co'][floor(hat0() * 8)]; if (chan(x, z, .25)) continue; if (abs(DAT0.doc(x, z, 2)) < 9 && x < -17 && l !== 'co') continue; if (x < -17 && t % 5 < 3) { n++; continue; }   /* bãi xây để thoáng */ l === 'co' ? cum(x, z, .95, { tn: 1 }) : cay(l, x, z, rd(.5, .85), { tn: 1 }); n++; }
  for (const v of VAT.filter(v => v.tn && (trongRM(v.x, v.z, .6) || trongSong(v.x, v.z, .5) || (abs(v.x) < 5.75 && v.z > -3.7 && v.z < 17.0)))) bo(v);   /* đợt 26: hai dải cỏ hai bên vườn và dải dưới hàng luống thứ sáu giờ là chỗ của cột thứ năm, hàng thứ bảy: không để cỏ hoa mọc đè lên luống */
  { const da = VAT.find(v => v.ten === 'c_da' && abs(v.x - 36.0) < .01 && abs(v.z - 13.4) < .3); if (da) { da.x = 43.2; da.z += 1.1; } const tre = VAT.find(v => v.ten === 'tre' && abs(v.x + 15.9) < .01 && abs(v.z + 9.6) < .3); if (tre) { tre.x = -11.4; tre.z -= 2.3; } }   /* đợt 23: bụi tre lùi thêm về phía đông cho khỏi che đầu cầu lớn */   /* cây đa góc đông nam che mất cột phải của ruộng mới: dời ra sát rìa. Dời SAU khi rải cỏ để hoa cỏ cả làng không đổi chỗ */
  // rừng cây ôm quanh
  const RG = []; for (let t = 0; t < 26000 && RG.length < 700; t++) { const x = rd(-69, 70), z = rd(-34, 59 + DNAM); const ng = ngoai(x, z) - .5 + (x < -17 && z < 0 ? max(0, -5.4 - z + 6.6) * 0 : 0); if (ng < .3) continue; if (z > 21 && z < 41 + DNAM && abs(x) < 24.5 && ng < .9) continue; if (x < -35 && abs(z - 13.4) < 1.7 + (z > 13.4 ? 2.4 : 0)) continue; const gan = ng < 1.6, truoc = (z > 19.5 && ng < 8 && abs(x) > 22.5) || (z > 39.4 + DNAM && ng < 7); let l = gan || truoc ? ['buihoa', 'bui', 'hoa', 'bui', 'buihoa'][floor(hat0() * 5)] : ['c_cau', 'tre', 'cotthu', 'dua', 'chuoi', 'tre', 'dao', 'buihoa', 'c_cau', 'dua', 'c_phuong', 'c_mai', 'c_da'][floor(hat0() * 13)]; const rr = gan || truoc ? 1.15 : 2.15; if (RG.some(a => hypot(a[0] - x, (a[1] - z) * 1.15) < rr * .5 + a[2] * .5) || (ng < 3 && VAT.some(v => v.w > 2.5 && hypot(v.x - x, v.z - z) < v.w * .4))) continue; RG.push([x, z, rr]); cay(l, x, z, rd(.85, 1.2), { mo: kep((ng - 3) / 22, 0, .55), bong: ng < 5 ? 1 : 0, rg: 1 }); }
  for (const v of VAT.filter(v => v.rg && trongSong(v.x, v.z, v.w > 3 ? .55 : .3))) bo(v);   /* cây rừng mọc trúng lòng sông: nhổ SAU vòng rải, để cả cánh rừng đứng nguyên chỗ cũ */
  /* đợt 29: dải đất vừa nới thêm quanh làng được rải ít cỏ hoa cho khỏi trơ (bộ số riêng, không đụng dãy số chung). tn: đồ tự mọc, người chơi đặt đồ lên thì nhổ */
  { const gieo = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(2929), cu = (x, z) => min(max(abs(x - .4) - 37, -12 - z, z - 14.5), max(abs(x) - 16.5, 10 - z, z - 36.6 - DNAM));
    for (let t = 0, n = 0; t < 1800 && n < 72; t++) { const x = -43 + gieo() * 87, z = -11 + gieo() * (51 + DNAM), k = gieo(), c = gieo(); if (ngoai(x, z) > -.9 || cu(x, z) < -.6 || DAT0.doc(x, z, 0) > -.4 || DAT0.doc(x, z, 3) > -.4 || trongSong(x, z, .5) || VAT.some(v => !v.rg && hypot(v.x - x, (v.z - z) * 1.3) < v.w * .42 + .8)) continue; n++; k < .18 ? cay('hoa', x, z, .5 + c * .35, { tn: 1 }) : k < .23 ? cay('da', x, z, .5 + c * .3, { tn: 1 }) : cum(x, z, .8 + c * .3, { tn: 1 }); } }
  xepSong();
}
/* đồ bày dọc sông (đợt 21): cỏ lau và đá ở hai bờ, cầu khỉ bắc qua khúc bắc nam, xuồng, ghe, dừa nước, vó cá, nhà sàn bên kia sông. Hình lấy từ bộ miền Tây có sẵn. Dùng bộ số ngẫu nhiên riêng để không đụng tới dãy số chung */
function xepSong() { const gieo = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(4107), P = SONG[0], r = P.r;
  for (let s = 1; s < P.length; s++) { const [ax, az] = P[s - 1], [bx, bz] = P[s], dai = hypot(bx - ax, bz - az), nx = -(bz - az) / dai, nz = (bx - ax) / dai; for (let d = gieo() * 1.2; d < dai; d += .9 + gieo() * 1.5) for (const ben of [-1, 1]) { if (gieo() < .28) continue; const k = d / dai, xa = r + .18 + gieo() * .5, x = ax + (bx - ax) * k + nx * xa * ben, z = az + (bz - az) * k + nz * xa * ben, g = gieo(); if (trongSong(x, z, .12) || abs(x) > 47 || VAT.some(v => !v.tn && !v.rg && v.w > 1.6 && hypot(v.x - x, (v.z - z) * 1.3) < v.w * .4)) continue;
      g < .13 ? vat('da', x, z + .1, .34 + gieo() * .3, { chan: .16, lat: gieo() < .5, bong: 0, tn: 1 }) : vat('co' + floor(gieo() * 7), x, z, .85 + gieo() * .5, { chan: .1, lat: gieo() < .5, lay: .014, bong: 0, kieu: 3, tn: 1 }); } }
  const D = (ten, x, z, w, o) => HINH[ten] && vat(ten, x, z, w, { chan: .16, bong: 0, ...o });
  D('mt_xuong', -30.6, -8.55, 2.9, { chan: .3 });   /* đợt 23 (chủ gửi ảnh: "Bỏ cầu này, làm cây cầu to bắt ngang sông"): bỏ cầu khỉ nhỏ ở khúc sông rẽ, thay bằng cầu gỗ cong lan can đỏ (lg_cau, dựng bên dưới cùng chùa và miếu) */ D('mt_xuong', -1.1, -14.15, 2.9, { chan: .3, lat: true }); D('mt_ghe', 27.5, -14.05, 3.3, { chan: .26 }); D('mt_vo', 20.6, -16.0, 2.9, { chan: .2 });
  D('mt_nhasan', -33.2, -12.9, 4.6, { chan: .14, bong: 1 }); for (const [x, z, l] of [[-12.2, -15.9, 0], [1.5, -16.3, 1], [12.6, -16.1, 0], [33.5, -16.4, 1]]) D('mt_duanuoc', x, z, 3.0, { chan: .12, lat: !!l });
  /* ba công trình cho trò tìm Thần Khỉ (chủ: "làm thêm map cho hợp với trò tìm thần khỉ"): hình nằm ở ô 'hoi' của tấm thứ ba nên nạp ô đó xong mới dựng. Dọn cây rừng, cỏ mọc trúng chỗ đặt */
  napBo('hoi').then(() => { if (!HINH.lg_chua) return; const cho = [[CHO.chua, 3.5], [CHO.mieu, 2.7], [CHO.daugia, 2.9]]; for (const v of VAT.filter(v => (v.rg || v.tn) && cho.some(([c, r]) => abs(v.x - c[0]) < r && v.z > c[1] - 2.4 && v.z < c[1] + 1.5))) bo(v);
    const ds = [ct('lg_chua', ...CHO.chua, 5.6, { chan: .1, bam: { t: 'chua' } }), ct('lg_mieu', ...CHO.mieu, 4.0, { chan: .08, bam: { t: 'khi' } }), ct('lg_daugia', ...CHO.daugia, 4.2, { chan: .1, bam: { t: 'daugia' } })]; for (const v of ds) coChan(v);
    /* CẦU LỚN qua khúc sông chảy bắc nam (đợt 23): nằm ngang, hai trụ gỗ đứng sát hai mép nước, hai đầu bậc đá gối lên hai bờ. Dọn cỏ lau, đá, cây mọc trúng chỗ cầu */
    if (HINH.lg_cau) { const [cx, cz] = CAU; for (const v of VAT.filter(v => (v.rg || v.tn) && abs(v.x - cx) < 4.2 && v.z > cz - 2.2 && v.z < cz + .9)) bo(v); const c = vat('lg_cau', cx, cz, 7.2, { chan: .05, bong: 0 }); c.chim = 1; CT.push(c); }
    /* BẢNG TIN LÀNG (đợt 23): tấm bảng gỗ mái ngói có loa, đứng bên trái con đường, ngay lối vào sân đình. Chạm là mở Bảng tin làng; có tin lớn chưa đọc thì nổi bong bóng báo */
    if (HINH.lg_bangtin) { const [bx, bz] = CHO.bangtin; for (const v of VAT.filter(v => (v.rg || v.tn) && abs(v.x - bx) < 2.0 && v.z > bz - 1.8 && v.z < bz + 1.1)) bo(v); coChan(ct('lg_bangtin', bx, bz, 2.6, { chan: .04, bam: { t: 'bangtin' } })); tinCo(); }
    capChan(); }); }
export const CAU = [-17.65, -11.4];
const TINB = { bamB: { t: 'bangtin' } }; let tinMoi = false; const tinCo = () => { const [x, z] = CHO.bangtin; bong(TINB, HINH.lg_bangtin ? (tinMoi ? 'h_tin' : 'h_loa') : '', x - .1, 3.3, z, tinMoi ? 1.0 : BONGNHO); };   /* đợt 26: lúc không có tin mới vẫn có bóng nhỏ hình cái loa cho biết bảng này bấm được */
/* BONG BÓNG "CHẠM ĐƯỢC" (đợt 26, chủ: "những nhà nào là công trình tương tác được thì có hiện bong bóng có ký hiệu trên đầu để người chơi biết mà click vào"): đặt một bóng nhỏ mang ký hiệu ngay trên nóc công trình có loại chạm t.
   Bóng nhắc việc (đơn đủ hàng, mẻ bánh xong, tin mới...) vẫn to như cũ nên nhìn là phân biệt được */
export const BONGNHO = 1.0;
export function bongTren(chu, ten, t, k = null, co = BONGNHO, them = 0) { const v = ten ? BAM.find(v => v.bam && v.bam.t === t && (k == null || v.bam.k === k) && !v.nam && v.visible) : null; if (!v) return bong(chu, '', 0, 0, 0); const h = cao(v) * v.k * (t === 'dinh' ? .72 : .84);   /* đình: bóng nằm trên mái, chừa đôi rồng với mặt trời trên nóc */ bong(chu, ten, v.x, h * LEN[1] + .45 + them, v.z + h * LEN[2], co); }   /* .84: tấm hình công trình thường còn một khoảng trống phía trên nóc */ export function datTin(co) { co = !!co; if (co === tinMoi) return; tinMoi = co; tinCo(); }
let bienO;
/* ---------- chân công trình ---------- */
/* ---------- CÔNG TRÌNH LÚN VÀO ĐẤT (đợt 18, chủ: "cho công trình chìm vào đất 1 chút để trông chân thực, tự nhiên hơn") ----------
   Vật có cờ chim được vẽ thấp xuống một đoạn (lunCua) và phần sát mép chân bị xoá trong ve25.js, nên trông như chân nó nằm dưới mặt cỏ, cỏ và đất phủ lên mép.
   Mép chân nhìn thấy vẫn ở đúng chỗ cũ, vì vậy vệt tối, đất nện, cụm cỏ quanh chân không phải dời.
   Tấm tra tCh: mỗi hình một hàng, 32 ô theo bề ngang, ô sáng = cột đó chạm đất. Lấy từ viền chân DAY: chỉ những cột nằm sát BAO LỒI PHÍA DƯỚI của viền mới là chạm đất;
   gầm ghế, thanh rào giữa hai cọc, sàn nhà sàn nằm cao hơn bao lồi nên không bị gặm. Hình đổi viền chân lúc chạy (nhà chính đổi kiểu) thì gọi hangChim(tên, true) */
const NCH = 32, HCH = 256, dCh = new Uint8Array(NCH * HCH * 4), tCh = new THREE.DataTexture(dCh, NCH, HCH), HANGC = {}; tCh.minFilter = tCh.magFilter = THREE.LinearFilter; let soHC = 0;
function hangChim(ten, lai) { let r = HANGC[ten]; if (r !== undefined && !lai) return r; const d = DAY[ten]; if (!d) return HANGC[ten] = -1; if (r === undefined || r < 0) { if (soHC >= HCH) return HANGC[ten] = -1; r = HANGC[ten] = soHC++; }
  const P = [], H = []; d.forEach((f, j) => { if (f >= 0) P.push([j, f]); }); for (const p of P) { while (H.length >= 2) { const a = H[H.length - 2], b = H[H.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) <= 0) H.pop(); else break; } H.push(p); }
  const bao = j => { for (let i = 1; i < H.length; i++) if (j <= H[i][0]) { const a = H[i - 1], b = H[i]; return a[1] + (b[1] - a[1]) * (j - a[0]) / max(1e-6, b[0] - a[0]); } return H.length ? H[H.length - 1][1] : 9; };
  for (let i = 0; i < NCH; i++) { const j = Math.round((i + .5) / NCH * 20), f = d[j]; dCh[(r * NCH + i) * 4] = f >= 0 && f - bao(j) <= .022 ? 255 : 0; } tCh.needsUpdate = true; return r; }
/* lún sâu bao nhiêu (đơn vị thế giới): công trình to lún nhiều hơn nhưng không quá 0,12 (đợt 20: lún nông lại, phần che chân giờ do cỏ, đá và vạt đất quanh chân lo); đứng trên gạch (sân đình, đường, lối tự lót) thì chỉ nhích 0,045 và mép phẳng */
const lunCua = (v, w0, h0) => { const cung = DAT0.doc(v.x, v.z, 3) > -.2 || DAT0.doc(v.x, v.z, 0) > -.1 || LOID.has(floor(v.x) + ',' + floor(v.z)); return [cung ? .04 : kep(min(w0, h0 * 1.4) * .026, .035, .12), cung]; };
const S2 = sin(.76); const vien = v => { const d = DAY[v.ten]; if (!d) return []; const w = v.w * v.k, h = w / tyLe(v.ten), P = []; d.forEach((f, j) => { if (f < 0) return; const u = j / 20 - .5; P.push([v.x + (v.lat ? -u : u) * w, v.z + (v.chan - f) * h / S2, j / 20]); }); return v.lat ? P.reverse() : P; };
/* cỏ và đá cuội mọc quanh chân một vật, chừa chỗ cửa (v.cua), đường và sân gạch. thua: 0 = dày (công trình cố định), 1 = thưa và nhỏ (đồ người chơi bày), 2 = vừa (nhà chính).
   Đợt 20 (chủ: "nghĩ cách cho các công trình với đất trông tự nhiên hơn"): cụm cỏ to nhỏ không đều, chừng một phần tám là hòn đá cuội, để mép chân công trình bị che lấp lỗ chỗ như ngoài đời
   chứ không lộ nguyên một đường thẳng. Bản viền hố (đợt 19: khe tối và viền đất chạy đều quanh chân) trông như nét viền nên đã bỏ */
function coChan(v, thua) { const P = vien(v), [a, b] = v.cua || [0, 0], G = [], xs = [.86, .5, .8][+thua || 0], co = [.82, .56, .7][+thua || 0]; if (P.length < 3) return G; let x = P[0][0] + .15; for (let i = 1; i < P.length; i++) while (x < P[i][0]) { const [x0, z0, u0] = P[i - 1], [x1, z1] = P[i], t = (x - x0) / max(.01, x1 - x0), z = tron(z0, z1, t);
    if (!(u0 >= a && u0 <= b) && DAT0.doc(x, z, 0) < -.1 && DAT0.doc(x, z, 3) < -.1 && hat0() < xs) G.push(hat0() < .13 ? vat('da', x, z + .14, rd(.3, .46), { chan: .16, lat: hat0() < .5, bong: 0 }) : cum(x, z + .1, co * rd(.72, 1.18))); x += thua === 1 || thua === true ? rd(.6, 1.1) : thua === 2 ? rd(.46, .8) : rd(.42, .74); } return G; }
/* vùng chân đất của một vật: đường viền trước + lưng phía sau */
const vung = v => { const P = vien(v); if (P.length < 3) { const r = v.w * v.k * .34; return Array.from({ length: 10 }, (_, i) => [v.x + cos(i * .628) * r, v.z - r * .2 + sin(i * .628) * r * .5]); } const zs = min(...P.map(p => p[1])) - .7; return [...P.map(p => [p[0], p[1] - .06]), [P[P.length - 1][0] - .3, zs], [P[0][0] + .3, zs]]; };
export const DATDO = [];   /* đồ người chơi đặt (xay.js giữ), mỗi món là một vat có .xd */
/* cụm cỏ, hoa dại tự mọc thì lặn đi dưới chân món đồ và dưới lối gạch */
function anCo() { for (const v of VAT) if (v.tn) v.visible = !LOID.has(floor(v.x) + ',' + floor(v.z)) && !DATDO.some(d => { const h = cao(d); return abs(v.x - d.x) < d.w * .5 + v.w * .3 && v.z > d.z - h * .28 && v.z < d.z + 1.15; }) && !GIUV.some(d => d.bam && abs(v.x - d.x) < d.w * .5 + v.w * .3 && v.z > d.z - .5 && v.z < d.z + .9); }
/* gom(f): dựng một loạt món, chân đất chỉ vẽ lại một lần */
let hoan = 0; export function gom(f) { hoan++; try { f(); } finally { hoan--; capChan(); } }
export function capChan() { if (hoan) return; const ds = []; for (const v of CT) if (v.visible && !v.nen) ds.push({ p: vung(v), dat: v.z > 14 ? 0 : v === nhaV ? .8 : v.cung ? .45 : 1, k: v.w > 3 ? 1 : .6 });   /* đợt 18: nhà chính, tượng, nhà chuồng (nền cứng) cũng có một viền đất hẹp quanh chân, chỗ chân lún xuống */ for (const v of DATDO) ds.push({ p: vung(v), dat: v.w > 3 && DAT0.doc(v.x, v.z, 3) < 0 ? .7 : 0, k: v.w > 3 ? .9 : .5 }); DAT0.chan(ds);
  anCo(); }
/* đồ người chơi: dựng, bỏ, tính lại chân */
export function themDo(m) { if (BOCUA[m.k]) napBo(BOCUA[m.k]); const M = MONX[m.k], v = vat(m.k, m.x, m.z, M.w, { chan: M.c, lat: !!m.l, xd: 1, mon: m, lay: CAYC[m.k] ? CAYC[m.k][1] : 0, tho: 0, chim: CAYC[m.k] ? 0 : 1 }); v.bam = { t: 'xd', v }; BAM.push(v); DATDO.push(v); capDo(v); return v; }
export function capDo(v) { for (const c of v.co || []) bo(c); v.co = v.w > 2.9 && DAT0.doc(v.x, v.z, 3) < 0 && !CAYC[v.ten] ? coChan(v, 1) : []; capChan(); }
export function boDo(v) { for (const c of v.co || []) bo(c); bo(v); const i = DATDO.indexOf(v); if (i >= 0) DATDO.splice(i, 1); }
/* khung hình của một vật trên màn (đơn vị thế giới): [trái, phải, trên, dưới] */
const khung = v => { const w = v.w * v.k, h = w / tyLe(v.ten), n = w * (v.nen ? .35 : .42); return [v.x - n, v.x + n, v.z * S2 - (1 - v.chan) * h * .93, v.z * S2 + v.chan * h]; }, giao = (a, b) => max(0, min(a[1], b[1]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[2], b[2])), dien = a => (a[1] - a[0]) * (a[3] - a[2]);
export const chanV = v => { const P = vien(v), r = v.w * v.k; if (P.length < 3) return [v.x - r * .36, v.x + r * .36, v.z - r * .28, v.z + r * .1]; const z = P.map(p => p[1]); return [P[0][0], P[P.length - 1][0], min(...z) - .5, max(...z)]; }, cham4 = (a, b, r = 0) => a[0] < b[1] + r && a[1] > b[0] - r && a[2] < b[3] + r && a[3] > b[2] - r;
const TENCT = { nha: 'nhà', kho: 'kho thóc', quay: 'cửa hàng', bang: 'bảng đơn hàng', bank: 'ngân hàng', cholang: 'chợ làng', dinh: 'đình làng', xuong: 'xưởng', chuong: 'chuồng', trang: 'chỗ chưng đồ quý', tuong: 'tượng Thần Nông' };
/* đặt được không: '' = được, còn lại là lý do. v: vat tạm có x, z, w, ten, chan; bỏ qua món tru */
export function xetCho(v, tru) {
  const c = chanV(v), K = khung(v), h = v.w / tyLe(v.ten), to = h > 1.5; for (const x of [c[0], v.x, c[1]]) for (const z of [c[2], c[3]]) if (ngoai(x, z) > -.5) return 'Ra khỏi làng rồi';
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 3; j++) if (DAT0.doc(tron(c[0], c[1], i / 6), tron(c[2], c[3], j / 3), 0) > -.05) return 'Chỗ này là đường đi';
  if (cham4(c, [-5.75, 5.75, -3.6, 16.9])) return 'Chỗ này là vườn'; if (cham4(c, RUONGMOI)) return 'Chỗ này để dành mở ruộng mới'; for (const x of [c[0], (c[0] + c[1]) / 2, c[1]]) for (const z of [c[2], (c[2] + c[3]) / 2, c[3]]) if (trongSong(x, z, .3)) return 'Chỗ này là sông'; for (const k in CHUONG) { const C = CHUONG[k]; if (cham4(c, [C.x - C.w - .5, C.x + C.w + .5, C.z - C.h - .1, C.z + C.h + .2])) return 'Chỗ này là chuồng'; if (to && giao(K, [C.x - C.w + .3, C.x + C.w - .3, (C.z - .6) * S2, (C.z + C.h - 1.1) * S2]) > .45) return 'Che mất chuồng'; }
  if (cham4(c, [CHO.ao[0] - 3.2, CHO.ao[0] + 3.2, CHO.ao[1] - 2.6, CHO.ao[1] + 2.6]) || cham4(c, [CHO.xe[0] - 1.8, CHO.xe[0] + 1.8, CHO.xe[1] - .8, CHO.xe[1] + 1.4]) || cham4(c, [CHO.xequa[0] - 2.1, CHO.xequa[0] + 2.1, CHO.xequa[1] - .6, CHO.xequa[1] + .6])) return 'Chỗ này đã có đồ của làng';
  if (to && giao(K, [-5.25, 5.25, -3.3 * S2, 17.0 * S2]) > .35) return 'Che mất luống cây'; for (const g of GIUTN) if (cham4(c, chanV(g), .1) || (v.z > g.z && giao(K, khung(g)) > dien(khung(g)) * .12)) return 'Chỗ này để dành cho tượng Thần Nông';
  for (const g of GIUV) if (g.bam && g !== v && g !== tru && cham4(c, chanV(g), .05)) return 'Vướng đồ giữ vườn';
  for (const D of [CT, DATDO]) for (const g of D) { if (g === v || g === tru) continue; const cd = D === CT, C = chanV(g); if (cham4(c, C, cd && g.w > 3 ? .12 : -.08)) return cd ? 'Vướng ' + (TENCT[g.bam?.t] || 'đồ của làng') : 'Vướng món đã đặt'; const G = khung(g), s = giao(K, G); if (!s) continue; const lon = g.w > 2.6; if (v.z > g.z) { if (s > dien(G) * (lon ? .10 : .34)) return cd ? 'Che mất ' + (TENCT[g.bam?.t] || 'đồ phía sau') : 'Che mất món phía sau'; } else if (s > dien(K) * (cd ? .18 : .34)) return 'Bị món phía trước che mất'; }
  for (const g of [...VAT]) if (!g.tn && !g.xd && !CT.includes(g) && g.w > 1.2 && g !== v && g !== tru && /^(d_|c_|den|dua|tre|chuoi|bien|trau)/.test(g.ten) && ngoai(g.x, g.z) < 0) { if (cham4(c, [g.x - g.w * .22, g.x + g.w * .22, g.z - .3, g.z + .2])) return 'Vướng cây hoặc đồ của làng'; const G = khung(g), s = giao(K, G); if (s > min(dien(K) * .16, dien(G) * .5)) return v.z > g.z ? 'Che mất đồ của làng' : 'Bị đồ của làng che mất'; } return '';
}
/* tìm chỗ hợp lệ gần nhất quanh (x, z) */
export function timCho(v, x, z, tru) { const cx = v.x, cz = v.z; for (let r = 0; r < 26; r += .5) for (let i = 0, n = r ? Math.ceil(r * 7) : 1; i < n; i++) { const a = i / n * 6.283; v.x = Math.round((x + cos(a) * r) * 2) / 2; v.z = Math.round((z + sin(a) * r * .8) * 2) / 2; if (!xetCho(v, tru)) return true; } v.x = cx; v.z = cz; return false; }

/* ---------- BỐN MÙA (đợt 17, chủ: "cho cỏ bớt xanh, và cỏ đổi màu theo mùa, xuân có hoa") ----------
   Mỗi mùa: [nhuộm cỏ r, g, b, độ tươi, màu cỏ úa r, g, b, mức úa, màu lá cụm cỏ r, g, b (1, 1, 1 = giữ nguyên), số khóm hoa dại rải thêm]. Màu tính trong không gian tuyến tính.
   Mùa nào cỏ cũng bớt tươi hơn bản cũ (độ tươi dưới 1). Xuân: xanh non, rải thêm hoa dại khắp bãi cỏ. Hạ: xanh đậm. Thu: ngả vàng ô liu, loang đám cỏ úa màu rơm.
   Đông (kiểu miền Bắc, không tuyết): xanh ô liu nhạt, đám cỏ úa bạc màu. Mùa theo tháng dương lịch lấy ở bia.js (main.js gọi datMua) */
const MUA = { xuan: [1.16, 1.05, 1.0, .88, .5, .4, .15, 0, 1, 1, 1, 210], ha: [1.1, .97, 1.12, .8, .5, .4, .15, 0, 1, 1, 1, 0], thu: [1.42, 1.0, .82, .8, .42, .33, .12, .5, .80, .66, .22, 0], dong: [1.22, .98, .92, .68, .44, .37, .2, .34, .62, .56, .27, 0] };
let muaDang = ''; const HOAMUA = [];
export const muaCanh = () => muaDang;
export function datMua(m) { if (!MUA[m]) m = 'ha'; if (m === muaDang) return; muaDang = m; const M = MUA[m]; DAT0.uMua.value.set(M[0], M[1], M[2], M[3]); DAT0.uKho.value.set(M[4], M[5], M[6], M[7]); LOP.uCoM.value.set(M[8], M[9], M[10]);
  for (const v of HOAMUA.splice(0)) bo(v); const gieo = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(2027);   /* hạt giống cố định: lần nào vào hoa cũng mọc đúng chỗ cũ */
  for (let t = 0; t < 6000 && HOAMUA.length < M[11]; t++) { const x = -43.5 + gieo() * 87.5, z = -11.5 + gieo() * 32, k = gieo(), l = gieo(); if (ngoai(x, z) > -1 || (abs(x) < 6 && z > -4.6 && z < 17.2) || trongRM(x, z, .3) || trongSong(x, z, .45) || DAT0.doc(x, z, 0) > -.5 || DAT0.doc(x, z, 3) > -.4 || DAT0.doc(x, z, 1) > -.6) continue;
    if (abs(x - CHO.ao[0]) < 3.6 && abs(z - CHO.ao[1]) < 3) continue; if (VAT.some(v => !v.tn && v.w > .9 && abs(v.x - x) < v.w * .5 + .25 && z > v.z - cao(v) * .3 && z < v.z + .6)) continue;
    HOAMUA.push(l < .62 ? vat('hoa', x, z, CAYC.hoa[0] * (.42 + k * .34), { lay: CAYC.hoa[1], chan: .16, lat: l < .3, tn: 1, bong: 0 }) : cum(x, z, .5 + k * .3, { tn: 1 })); }
  anCo(); }

/* biển tên máy chủ. Đợt 26 (chủ: "tên server dời ra trước đất của đình đi, đừng để giữa đình và ruộng nữa"): biển ra đứng ở mép trước sân đình (phía nam, chỗ vào sân), không còn chen giữa cổng vườn và mái đình.
   Đặt sau đồ của người chơi, chỗ nào vướng thì tự né sang bên */
const ZTEN = QUANG[0][1] + QUANG[0][3] - 1.3, TTSV = { 1: [['d_tenmz', 0, ZTEN, 3.1, .05]], 2: [['d_tendn', 0, ZTEN, 3.2, .05]] };
export function trangSv(n) { for (const [k, x, z, w, c] of TTSV[n] || []) { const v = vat(k, x, z, w, { chan: c, tn: 1, chim: 1 }), vuong = () => DATDO.some(g => cham4(chanV(v), chanV(g), .25) || (g.z < v.z && g.z > v.z - 3.2 && abs(g.x - v.x) < (g.w * g.k + v.w) * .5));   /* vướng: chạm chân một món của người chơi, hoặc đứng ngay trước mặt món đó (che mất chân nó) */
    if (vuong()) { let ok = false; for (const dx of [-4.4, 4.4, -7.6, 7.6, -10.6, 10.6, -13, 13]) { v.x = x + dx; if (!vuong()) { ok = true; break; } } if (!ok) v.x = x; }   /* đợt 26: chỗ giữa mép trước sân đình có đồ của người chơi (lầu đài) thì biển trượt ngang sang chỗ trống gần nhất, không bao giờ biến mất */
    CT.push(v); tenSv = v; } }
/* đợt 16 (chủ: kiếm mấy chỗ chưa đẹp sửa luôn): biển tên đứng sau lưng đình. Nhìn về vườn thì biển hiện trọn, nhưng kéo màn xuống sân đình là mái đình che mất nửa dòng chữ, trông như lỗi.
   Nên nóc mái sắp lên tới mép dưới tấm chữ là biển mờ nhanh rồi ẩn hẳn, kéo màn về vườn thì hiện lại. Mái mới che phần cọc (một phần tư phía dưới tấm hình) thì biển vẫn hiện đủ;
   che tới 38% là ẩn hẳn (tấm chữ của biển Mazoo bắt đầu từ 35%, biển Đất Nặn từ 45% tính từ dưới lên).
   NOCDINH: nóc mái ở quãng giữa nằm thấp hơn mép trên tấm hình đình chừng 7% (hai đầu nóc và đôi rồng nhô cao hơn), đo trên tranh/k1/cat/d_dinh.png.
   Chỉ tính khi biển nằm ngay sau đình (biển phải né đồ của người chơi sang chỗ khác thì thôi) */
const NOCDINH = .07;
function bienTick(dt) { const v = tenSv, d = dinhV; if (!v || !v.visible) return; let a = 1; if (d && d.visible && v.z < d.z && abs(v.x - d.x) < (d.w + v.w) * .5) { const h = cao(v), H = cao(d) * d.k, [, y0] = chieu(v.x, 0, v.z), [, y1] = chieu(v.x, h * LEN[1], v.z + h * LEN[2]), [, yd] = chieu(d.x, H * LEN[1], d.z + H * LEN[2]), [, yb] = chieu(d.x, 0, d.z), r = (yd + (yb - yd) * NOCDINH - y0) / max(1, y0 - y1); a = kep((r + .38) / .13, 0, 1); } v.al = abs(a - v.al) < .01 ? a : tron(v.al, a, 1 - exp(-dt * 10)); }

/* ---------- ĐỒ GIỮ VƯỜN hiện ngay ngoài cảnh (đợt 5, 23/12/2026): bù nhìn giữa ruộng, rào tre quanh vườn, bẫy kẹp trước vườn, nhà chó, camera, bảng tên bị dán giấy.
   Hình nằm ở ô 'giu' của tấm thứ ba (tranh/giu.py), vườn nào có đồ mới nạp. Rào và bù nhìn không nhận chạm nên luống vẫn bấm được như thường.
   g = { hn: bù nhìn, rao, bay: số bẫy, cho: 0 không nuôi, 1 no, 2 đói, cam, giay: số tờ, hang: số hàng luống đã mở, nha: 1 = vườn mình (hiện bóng nhắc việc) } ---------- */
/* đợt 17 (chủ: "bẫy để phía sau hàng rào đi", "làm cái cổng có tên người chơi ở chỗ trống của hàng rào luôn"): hàng rào trước lùi ra z 11,3 (sát mép cỏ, cách mép đường 0,66)
   để giữa hàng luống cuối (hết ở z 9,15) và rào có một dải cỏ rộng 2: bẫy nằm trong dải này, tức phía sau rào mà mép trên của rào (che tới z 9,94) không che mất bẫy. Chỗ trống giữa hai tấm rào là cổng */
const RAOTRUOC = Z0 + 5.5 * PZ + 2.05, RAO7 = PZ, RAO5 = PX / 2, CONGW = 3.75, NOIRAO = RAO7, LUONGTRAU = .42;   /* đợt 29 (chủ: "mở rộng rào ra cho trâu cày bên trong ấy"): vườn tới sáu hàng thì rào trước và cổng cũng đứng ở RAOTRUOC + NOIRAO như vườn bảy hàng (sát mép đường làng), hai pho tượng nhỏ đứng trước rào; trâu cày ở RAOTRUOC + LUONGTRAU, bên trong rào, đầu trâu vừa khỏi chạm hàng luống cuối. Vườn bảy hàng không còn chỗ nên giữ như cũ */   /* RAOTRUOC: rào trước cách mép hàng luống thứ sáu chừng 2 (cổng cao, đứng gần hơn là che luống); RAO7: vườn đã mở hàng thứ bảy thì rào trước, cổng, bẫy lùi xuống đúng một hàng; RAO5: vườn đã mở cột thứ năm thì rào hai bên nới ra nửa ô */   /* CONGW: bề ngang cả cổng (tính cả hai đoạn rào con hai bên); tấm biển tên rộng chừng 1,36, cao 0,3 */
export const GIUV = [], CHOGIU = { cho: [-3.9, -5.85], bang: [4.82, -3.42], cam: [-4.86, 8.2] }; const GIUB = { cho: { bamB: { t: 'giu', k: 'cho' } }, giay: { bamB: { t: 'giu', k: 'cho' } } }; let giuMa = '', giuLan = 0;
/* TÊN TRÊN CỔNG (đợt 17): chữ được viết lên một tấm nhỏ rồi chép đè vào đúng ô biển gỗ của cổng trong tấm hình thứ ba (ô gv_cong_ten do tranh/giu.py ghi).
   Giữ lại mảnh gỗ gốc để lần sau đổi tên (sang vườn hàng xóm, về nhà) thì viết lại từ mảnh gỗ sạch. Chữ tự co cho vừa biển, dài quá thì cắt bớt */
let goTen = null, tenCong = null; const PHONG = 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold","Nunito","Quicksand",system-ui,sans-serif';
async function khacTen(ten) { const o = HINH.gv_cong_ten; if (!o || !TC3) return; ten = String(ten || '').trim().replace(/\s+/g, ' '); if (ten === tenCong) return; tenCong = ten;
  try { if (!goTen) { const im = await new THREE.ImageLoader().loadAsync(duong(`${DUONGTRANH}le/giu.webp`)), c = document.createElement('canvas'); c.width = o[2]; c.height = o[3]; c.getContext('2d').drawImage(im, o[0] - CHOBO.giu[0], o[1] - CHOBO.giu[1], o[2], o[3], 0, 0, o[2], o[3]); goTen = goTen || c; }
    if (ten !== tenCong) return; const c = document.createElement('canvas'), W = c.width = o[2], H = c.height = o[3], g = c.getContext('2d'); g.drawImage(goTen, 0, 0);
    if (ten) { let chu = ten, co = H * .78; const dat = () => { g.font = `800 ${co}px ${PHONG}`; return g.measureText(chu).width; }; while (dat() > W * .95 && co > H * .46) co -= 1; while (dat() > W * .95 && chu.length > 3) chu = chu.slice(0, -2).trimEnd() + '…';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const x = W / 2, y = H * .54; g.fillStyle = 'rgba(255,238,198,.55)'; g.fillText(chu, x + co * .035, y + co * .045); g.fillStyle = '#4b2409'; g.fillText(chu, x, y); }
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; TC3.generateMipmaps = true; ve.copyTextureToTexture(t, TC3, null, new THREE.Vector2(o[0], o[1])); t.dispose();
  } catch (e) { tenCong = null; console.warn('tên cổng', e.message); } }
/* HOA TRÊN RÀO THEO CẤP (đợt 23, chủ: "Rào tre mỗi cấp có hoa khác nhau đi"). Rào tre có sáu cấp (0 tới 5): bìm bìm hồng, hoa mướp vàng, hoa giấy tím, đậu biếc xanh, hoa nhài trắng, hồng leo đỏ.
   Không vẽ thêm sáu bộ hình (không còn chỗ trong tấm hình): lúc chạy, lấy lại các ô rào, cọc, cổng từ tấm gốc le/giu.webp, đổi màu RIÊNG những điểm ảnh là cánh hoa (sắc hồng đỏ; dây buộc nâu đỏ và tre không đụng tới)
   rồi chép đè vào tấm thứ ba, như cách khắc tên lên cổng. Đổi xong phải khắc lại tên vì ô cổng vừa được chép lại từ hình gốc. [sắc độ đích, hệ số đậm, hệ số sáng] */
const HOARAO = [null, [47, 1.05, 1.08], [292, .95, 1], [226, 1, 1], [40, .13, 1.22], [349, 1.35, .74]], RAOO = ['gv_rao', 'gv_rao2', 'gv_coc', 'gv_coc2', 'gv_coc3', 'gv_cong']; let goGiu = null, capRao = 0, lanRao = 0;
async function hoaRao(cap) { cap = kep(cap | 0, 0, 5); if (cap === capRao || !TC3 || !HINH.gv_cong) return; const lan = ++lanRao;
  try { if (!goGiu) { const im = await new THREE.ImageLoader().loadAsync(duong(`${DUONGTRANH}le/giu.webp`)), c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0); goGiu = goGiu || c; }
    if (lan !== lanRao) return; const g0 = goGiu.getContext('2d', { willReadFrequently: true }), [X0, Y0] = CHOBO.giu, C = HOARAO[cap], BA = [[0, 2, 1], [1, 0, 2], [2, 0, 1]];
    for (const ten of RAOO) { const o = HINH[ten]; if (!o) continue; const w = o[2], h = o[3], D = g0.getImageData(o[0] - X0, o[1] - Y0, w, h), d = D.data;
      if (C) for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 50) continue; const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = max(r, g, b), dd = mx - min(r, g, b); if (dd < .06 || mx < .36) continue; const s = dd / mx; let hh = mx === r ? (g - b) / dd * 60 : mx === g ? ((b - r) / dd + 2) * 60 : ((r - g) / dd + 4) * 60; if (hh > 180) hh -= 360;
          if (!((hh >= -42 && hh <= 6 && s >= .3) || (hh > 6 && hh <= 17 && mx >= .82 && s >= .18 && s <= .62))) continue;   /* cánh hoa: hồng đỏ, hoặc hồng phấn rất sáng. Dây buộc nâu đỏ (sắc 10 tới 22, sẫm, đậm màu) nằm ngoài */
          const H6 = (((C[0] + hh * .35) % 360 + 360) % 360) / 60, S = min(1, s * C[1]), V = min(1, mx * C[2]), q = floor(H6) % 6, f = H6 - floor(H6), p = V * (1 - S), q1 = V * (1 - S * f), t1 = V * (1 - S * (1 - f)), m = [[V, t1, p], [q1, V, p], [p, V, t1], [p, q1, V], [t1, p, V], [V, p, q1]][q]; d[i] = m[0] * 255; d[i + 1] = m[1] * 255; d[i + 2] = m[2] * 255; }
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(D, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; TC3.generateMipmaps = true; ve.copyTextureToTexture(t, TC3, null, new THREE.Vector2(o[0], o[1])); t.dispose(); }
    capRao = cap; tenCong = null;
  } catch (e) { console.warn('hoa rào', e.message); } }
export function datGiu(g) {
  const ma = JSON.stringify(g); if (ma === giuMa) return; const cu = giuMa ? JSON.parse(giuMa) : null; giuMa = ma; const lan = ++giuLan;
  const dung = () => { if (lan !== giuLan) return; for (const v of GIUV.splice(0)) bo(v); const them = (k, ten, x, z, w, o) => { const v = vat(ten, x, z, w, o); if (/^gv_(rao|coc|cong|nhacho|bangten|bunhin|cam)/.test(ten)) v.chim = 1; GIUV.push(v); if (cu && !cu[k] && T > 3) nay(v, .3); return v; };
    const c5x = g.c5 ? RAO5 : 0; datCot(g.c5, g.h7);
    if (g.cam) them('cam', 'gv_cam', CHOGIU.cam[0] - c5x, CHOGIU.cam[1], 1.5,   /* đợt 29 (chủ: "cho cam trong trại to lên"): to gấp đôi (trước .74), dời từ góc sau trái vườn xuống giữa hàng cọc bên trái: góc cũ bị hàng nút bên trái màn điện thoại che mất. Quay ra ngoài nên không che luống */ { chan: .03, bam: { t: 'giu', k: 'cho' } });
    if (g.hn) them('hn', 'gv_bunhin', g.c5 ? PX / 2 : 0, Z0 + PZ * max(1, floor(g.hang / 2)) - PZ / 2, 1.42, { chan: .02, lay: .007, bong: .8 });
    if (g.cho) { const v = them('cho', 'gv_nhacho', ...CHOGIU.cho, 1.56, { chan: .05, bam: { t: 'giu', k: 'cho' } }); if (DATDO.some(d => cham4(chanV(v), chanV(d), .1))) timCho(v, ...CHOGIU.cho, v); }
    /* bẫy nằm trong vườn, giữa hàng luống cuối và hàng rào trước. Có rào thì bẫy dạt ra hai bên, tránh chỗ cổng (cổng và chùm hoa trên cột cổng cao hơn rào nên che mất bẫy đặt sau nó) */
    const coCong = !!HINH.gv_cong, tranh = g.rao || coCong;   /* đợt 23 (chủ: "Khi hàng rào không còn thì cổng bảng tên vẫn hiện chứ"): cổng có tên luôn đứng đó, có rào hay không; bẫy vì vậy luôn dạt ra hai bên cổng */
    const zr = RAOTRUOC + (g.h7 ? RAO7 : NOIRAO), rx = g.c5 ? RAO5 : 0;
    /* đợt 30 (chủ: "mấy cái bẫy xấu quá, làm lại cho chân thật"): bẫy hàm sắt nằm mở trên đất, lá khô rải quanh, bóng sát đất nằm sẵn trong hình nên không để máy đổ bóng. Hai hình quay hai hướng, ba cái to nhỏ khác nhau cho khỏi giống đóng dấu */
    for (let i = 0; i < g.bay; i++) them('bay', ['gv_bay', 'gv_bay2', 'gv_bay2'][i], tranh ? [-3.3, g.h7 ? 2.05 : 3.0, -2.08][i] : [-2.7, 2.6, -.05][i], zr - (tranh ? [1.36, 1.3, 1.52][i] : [1.36, 1.3, 1.5][i]), [1.16, 1.1, .94][i], { chan: .36, bong: 0, kieu: 1, bam: { t: 'giu', k: 'rao' } });
    /* Hàng rào giữ vườn (đợt 12 rồi đợt 15, chủ hai lần: "hàng rào che cây, chưa đẹp, làm lại", "rào chưa đẹp, làm lại"): rào tre quấn bìm bìm vẽ riêng cho cảnh.
       Bản đợt 12 thấp 0,55 nên trên điện thoại chỉ còn là một đường chỉ. Giờ tấm rào to gấp đôi cho rõ cọc, nút dây và hoa: hàng sau hai tấm lớn; hàng trước lùi ra ngoài cách luống cuối
       hai ô (z RAOTRUOC, đợt 17) nên cao gần 1 mà vẫn không chạm tới cây, chừa chỗ cho cổng ở giữa; hai bên là hàng cọc to */
    if (g.rao) { const o = HINH.gv_rao2, co = !!HINH.gv_cong, f = .8;   /* có cổng thì hai tấm rào trước ngắn lại (cắt bớt đầu phía cổng), nép vào sau hai đoạn rào con của cổng */
      if (co && !HINH.gv_rao2n) { HINH.gv_rao2n = [o[0], o[1], Math.round(o[2] * f), o[3], o[4]]; DAY.gv_rao2n = Array.from({ length: 21 }, (_, j) => DAY.gv_rao2[Math.round(j * f)]); }
      for (const d of [-1, 1]) { them('rao', 'gv_rao', d * (2.14 + rx), -3.56, 4.32, { chan: .035, lat: d > 0, bong: .55 }); co ? them('rao', 'gv_rao2n', d * (4.42 - 3.5 * f / 2), zr, 3.5 * f, { chan: .03, lat: d > 0, bong: .55 }) : them('rao', 'gv_rao2', d * 2.62, zr, 3.5, { chan: .03, lat: d > 0, bong: .55 }); if (rx) co ? them('rao', 'gv_rao2n', d * (4.42 + rx - 3.5 * f / 2), zr - .012, 3.5 * f, { chan: .03, lat: d > 0, bong: .55 }) : them('rao', 'gv_rao2', d * (2.62 + rx), zr - .012, 3.5, { chan: .03, lat: d > 0, bong: .55 }); }
      if (rx) them('rao', 'gv_rao', 0, -3.572, 4.32, { chan: .035, bong: .55 });   /* vườn năm cột: thêm một tấm rào sau ở giữa và một tấm rào trước mỗi bên cho kín bề ngang mới */
      for (const s of [-1, 1]) for (let i = 0, z = -2.95; z < zr - .2; z += .62, i++) them('rao', ['gv_coc', 'gv_coc3', 'gv_coc', 'gv_coc2'][i % 4], s * (4.42 + rx), z, .33, { chan: .03, lat: s > 0, bong: .5 }); }
    if (coCong) { them(g.rao ? 'rao' : 'ten', 'gv_cong', 0, zr + .05, CONGW, { chan: .03, bong: .55, bam: { t: 'giu', k: 'rao' } }); hoaRao(g.rl).then(() => khacTen(g.ten)); }   /* cổng tre có biển tên: hết rào vẫn còn cổng */
    if (g.giay) { const x = CHOGIU.bang[0] + (g.c5 ? RAO5 : 0), z = CHOGIU.bang[1], b = them('giay', 'gv_bangten', x, z, 1.02, { chan: .05, bam: { t: 'giu', k: 'cho' } }), h = cao(b); for (let i = 0; i < g.giay; i++) { const t = [.62, .66, .59][i]; const zg = z + t * h * LEN[2]; them('giay', 'gv_giay', x + [0, -.2, .21][i], zg, .3, { chan: 0, y: t * h * LEN[1], uu: z + .02 + i * .004 - zg, bong: 0, nghieng: [.04, -.1, .12][i] });   /* uu: xếp ngay sau tấm bảng để giấy nằm đè lên bảng */ } }
    const [cx, cz] = CHOGIU.cho, bx = CHOGIU.bang[0] + (g.c5 ? RAO5 : 0), bz = CHOGIU.bang[1]; bong(GIUB.cho, g.nha && g.cho === 2 ? 'xuongn' : '', cx, 1.95, cz, 1.0); bong(GIUB.giay, g.nha && g.giay ? 'h_giay' : '', bx, 1.9, bz, 1.0); anCo(); };
  napBo('giu').then(dung);   /* đợt 23: cổng nằm trong bộ hình này nên vườn nào cũng nạp */
}
/* luống bị ném phân, bị phá: đống phân, vệt bùn nằm ngay trên luống. d: 1 dính phân (cây còn), 2 cây chết, 3 luống còn bẩn chưa trồng lại được */
function veBan(o, st) { const d = st.s === 'dead' ? 2 : st.soil ? 1 : st.ban > 0 ? 3 : 0; if (d === (o.bd || 0)) return; o.bd = d; if (!d) { if (o.p) o.p.visible = o.b.visible = false; return; }
  napBo('giu').then(() => { if (o.bd !== d) return; if (!o.p) { o.b = vat('gv_bun', o.x, o.z, 1.5, { nam: 1, visible: false }); o.p = vat('gv_phan', o.x, o.z, .62, { chan: .08, visible: false, bong: .7 }); } o.b.visible = d > 1; o.p.visible = d < 3; if (d === 1) { o.p.w = .62; o.p.x = o.x + .52; o.p.z = o.z + .9; } else { o.p.w = .98; o.p.x = o.x; o.p.z = o.z + .52; } if (o.p.visible && T > 3) nay(o.p, .3); }); }
/* người làm, chó lùa đi dạo trên một đoạn đường: dáng bước vẽ tay nằm sẵn trong tấm tranh lớn. H = chiều cao lúc đứng */
function dao(id, x, z, H, D, bam) { const M = NVH[id], w = H / M.c * M.k[0] / M.k[1], r = nv(vat(id + '_t1', x, z, w, { chan: .04, visible: false, bam }), id); r.D = M; r.W = w; r.lx = -M.n; r.g.lx = r.lx; r.duong = D; r.j = 0; r.cho = 1; r.le = 0; return coBuoc(r); }
/* TRÂU CÀY: ba tấm vẽ trâu kéo cày, đi tới lui trên dải đất cỏ trước vườn, tới đầu bờ thì nghỉ một chút rồi quay lại */
/* BÁC NÔNG DÂN LÀM THUÊ đi dọc bờ cỏ bên phải, phía TRONG hàng rào, giữa cột luống ngoài cùng và rào (đợt 27, chủ 24/12: "nông dân không hiển thị").
   Trước đó bác đi ở lề đường làng x = 6,6; từ khi vườn phóng to cho vừa bề ngang điện thoại (đợt 26) thì chỗ đó nằm ngoài mép phải màn hình, thuê rồi mà không thấy người đâu */
function datCong() { if (!cong) return; BAC.s = kep(BAC.s, 0, daiBac(duongBac())); }
/* Đợt 29 (chủ 24/12/2026: "nông dân đi sát mép rào nhìn vào ruộng cho sinh động"): bác men theo MÉP NGOÀI hàng rào, dọc rào bên phải rồi vòng ra rào trước tới gần cổng, xong đi ngược lại. Cứ vài bước lại dừng,
   quay mặt vào ruộng mà ngắm: ở bên hông vườn thì nhìn ngang vào, ở trước vườn thì quay lưng về phía người chơi. Lúc ngắm có đổi dáng (che tay lên trán, chống cuốc, cúi xem cây), hình vẽ riêng ở bộ 'bac' của tấm thứ ba.
   Vừa tưới, bắt sâu, gặt xong luống nào thì rảo bước tới ngang hàng luống đó (main.js gọi bacToi). Bác không bước qua rào nên không che luống nào */
const SATRAO = .44, BAC = { s: 1, moi: 1, dich: null, v: 1.1, chieu: 1, cho: 1, tu: [], co: false }; const dangBac = () => { if (!BAC.co) napBo('bac').then(() => { BAC.co = !!BOCO.bac; }); };   /* hình chưa về thì bác chỉ đứng dáng thường, không bao giờ biến mất */
const duongBac = () => { const x = 4.42 + (cot5 ? RAO5 : 0) + SATRAO, zr = RAOTRUOC + (hang7 ? RAO7 : NOIRAO), z0 = GIUV.some(v => v.ten === 'gv_bangten') ? .3 : Z0 + .1, t = TUONGV[2];   /* có bảng tên bị dán giấy ở góc trên thì dừng thấp hơn cho khỏi che bảng */
  return t && t.visible ? [[x, z0], [x, zr - 1.9]] : [[x, z0], [x, zr + SATRAO], [hang7 && !(trauV && trauV.visible) ? 3.5 : 2.55, zr + SATRAO]]; };   /* vườn bảy hàng: đứng ngang góc trống của hàng bảy cho bong bóng trên đầu không đè lên luống */   /* pho tượng nhỏ bên phải cổng đứng chắn góc rào: chỉ đi bên hông vườn */
const daiBac = P => P.reduce((t, p, i) => t + (i ? hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
const mepBac = P => cot5 && P.length > 2 && innerWidth < innerHeight, truocBac = P => daiBac(P) - rnd(0, hang7 ? .6 : 1.5);   /* chỗ đứng ở rào trước: cách mép màn điện thoại vừa đủ để không bị cắt mất nửa người */
const trenBac = (P, s) => { for (let i = 1; ; i++) { const a = P[i - 1], b = P[i], l = hypot(b[0] - a[0], b[1] - a[1]); if (s <= l || i === P.length - 1) { const k = kep(s / l, 0, 1); return [tron(a[0], b[0], k), tron(a[1], b[1], k), i > 1]; } s -= l; } };
export function bacToi(i) { const o = O[i]; if (!o || i >= 24 || !cong || !cong.g.visible) return; const P = duongBac(); if (mepBac(P)) { BAC.dich = truocBac(P); BAC.v = 1.5; return; } BAC.dich = kep(o.z + .3 - P[0][1], 0, P[1][1] - P[0][1]); BAC.v = 2.2; BAC.lam = 1; }
function bacTick(r, dt) {
  const p = r.g; if (!p.visible) return; const P = duongBac(), D = daiBac(P); if (BAC.moi) { BAC.moi = 0; if (mepBac(P)) BAC.s = D; } BAC.s = kep(BAC.s, 0, D);
  if (BAC.dich != null) { const d = kep(BAC.dich, 0, D) - BAC.s, b = BAC.v * dt; r.tuThe = null; if (abs(d) <= b) { BAC.s += d; BAC.dich = null; BAC.cho = 0; const truoc = trenBac(P, BAC.s)[2], co = !BAC.co ? [] : (truoc ? ['y0', 'y1'] : ['x0', 'x1', 'x2']).filter(k => k !== BAC.cu), k = BAC.lam && BAC.co && !truoc ? 'x3' : co[floor(random() * co.length)]; BAC.cu = k;
      BAC.tu = [[null, rnd(.8, 1.5)], ...(k ? [[k, rnd(2.2, 3.8)], [null, rnd(.5, 1.1)]] : [[null, rnd(1.5, 3)]])]; BAC.lam = 0; } else BAC.s += sign(d) * b; }
  else if ((BAC.cho -= dt) <= 0) { const t = BAC.tu.shift(); if (t) [r.tuThe, BAC.cho] = t; else { if (random() < .15) BAC.chieu *= -1; let s = BAC.s + BAC.chieu * rnd(2.1, 5.2); if (s > D - .4) { s = D; BAC.chieu = -1; } else if (s < .4) { s = 0; BAC.chieu = 1; } if (abs(s - BAC.s) < .5) s = BAC.s + BAC.chieu * 2; if (mepBac(P) && random() < .75) s = truocBac(P);   /* điện thoại cầm dọc mà vườn năm cột thì bờ rào bên phải nằm ngoài mép màn: phần lớn thời gian bác đứng ở rào trước, cạnh cổng, cho thấy được */ BAC.dich = s; BAC.v = rnd(1, 1.25); } }
  const [x, z, truoc] = trenBac(P, BAC.s); p.x = x; p.z = z; r.huong = truoc ? 'sau' : 'ngang'; if (BAC.dich == null && !truoc) r.trai = true; buocCD(r, dt); }
/* Đợt 27 (chủ 24/12: "trâu cày bị chớp tắt", "trâu cày di chuyển xa cổng 1 chút, đang bị dính vào cổng"):
   - Ba tấm vẽ không cùng dáng người: tấm giữa (trauc_1) trâu ngẩng đầu, duỗi chân, cao hơn hai tấm kia gần một phần mười, nên xen vào là trâu phình lên xẹp xuống ba bốn lần mỗi giây và sừng trùm lên biển tên ở cổng. Chỉ dùng hai tấm cùng cỡ (trauc_0, trauc_2).
   - g.x là TÂM THÂN TRÂU (TRAULX dời hình sang cho thân nằm đúng g.x; cái cày nằm phía sau), nên lúc quay đầu thân đứng yên, chỉ cái cày đổi bên, không còn giật ngang cả mét.
   - Luống cày cách rào trước 2,2: trâu cao gần 2 nên đứng gần hơn là che cổng; xa hơn nữa thì trên điện thoại trâu chui xuống dưới thanh công cụ. Vườn bảy hàng thì không còn dải cỏ đủ sâu để cày: trâu đỗ cày nghỉ (TRAU.dau) ở góc trống bên trong rào */
const TRAU = { d: 1, qd: 0, cho: 0, luong: [], s: 0, a: -2.2, b: 2.2, dau: false }, TRAUD = ['trauc_0', 'trauc_2'], TRAULX = { trauc_0: -.158, trauc_1: -.16, trauc_2: -.175 };
function datTrau() { const g = trauV; if (!g) return; const z = RAOTRUOC + (hang7 ? RAO7 - 1.22 : LUONGTRAU); TRAU.dau = hang7; g.k = hang7 ? .8 : 1;   /* đợt 29: vườn bảy hàng thì trâu cũng đứng nghỉ BÊN TRONG rào, ở khoảng trống góc dưới bên phải (hàng bảy chỉ dùng bốn ô 31 tới 34) */ TRAU.b = 2.2 + (cot5 ? RAO5 : 0); TRAU.a = -TRAU.b; if (g.z !== z) { g.z = z; TRAU.luong.length = 0; } if (hang7) { g.x = 3.74; g.lat = true; g.ten = 'trauc_0'; g.lx = TRAULX.trauc_0; TRAU.d = -1; } else g.x = kep(g.x, TRAU.a, TRAU.b); }
function trauTick(dt) {
  const g = trauV; if (!g.visible) { TRAU.luong.length = 0; return; } if (TRAU.dau || (TRAU.cho -= dt) > 0) { g.ten = 'trauc_0'; g.lx = TRAULX.trauc_0; }
  else { const b = .95 * dt; g.x += b * TRAU.d; TRAU.qd += b; g.lat = TRAU.d < 0; g.ten = TRAUD[floor(TRAU.qd / .3) % 2]; g.lx = TRAULX[g.ten]; if (TRAU.d > 0 ? g.x > TRAU.b : g.x < TRAU.a) { g.x = TRAU.d > 0 ? TRAU.b : TRAU.a; TRAU.d *= -1; TRAU.cho = rnd(1.6, 3.4); }
    const cx = g.x - TRAU.d * 1.92; if (random() < dt * 2.4) hat('dat', cx, .15, g.z + .05, 1); if ((TRAU.s += b) > .34) { TRAU.s = 0; TRAU.luong.push({ x: cx + rnd(-.05, .05), z: g.z + rnd(-.05, .05), t: 0, k: rnd(.5, .72), l: random() < .5 }); if (TRAU.luong.length > 60) TRAU.luong.shift(); } }
  for (const m of TRAU.luong) m.t += dt; while (TRAU.luong[0] && TRAU.luong[0].t > 30) TRAU.luong.shift();
}
/* vệt đất mới lật: mô đất nhỏ nhô lên rồi tan dần vào cỏ */
function luongVe() { const o = HINH.dc_dongdat; for (const m of TRAU.luong) { const k = m.k * muot(0, .35, m.t), a = 1 - muot(20, 30, m.t), h = k * o[3] / o[2] * (1 - .5 * (1 - a)); LOP.ghi(LOP.duoi, m.x, -.02, m.z + .1, 0, k, 0, 0, a, 0, h * LEN[1], h * LEN[2], 1, o, m.l, 0, 0, 0, 0); } }
function daoTick(r, dt) { if (!r.g.visible) return; if ((r.cho -= dt) < 0) { const d = r.duong[r.j]; if (toi(r, d[0], d[1] + r.le, 1.5, dt)) { r.j = (r.j + 1) % r.duong.length; r.cho = rnd(1.5, 5); r.le = rnd(-1.2, 1.2); } } buocCD(r, dt); }
/* Thần Khỉ cưỡi mây từ chỗ trốn bay về đứng cạnh kho thóc */
let khiB = null; export function khiTu(x, z) { const [a, b] = CHO.khi; khiB = { x: x + 1.4, z: z + 1.8, t: 0, d: kep(hypot(a - x, b - z) / 9, 1.3, 3.2) }; khiV.x = khiB.x; khiV.z = khiB.z; hat('khoi', khiB.x, .6, khiB.z, 8); }
function khiTick(dt) { if (!khiB) return; khiB.t += dt; const u = min(1, khiB.t / khiB.d), k = u * u * (3 - 2 * u), [a, b] = CHO.khi; khiV.x = tron(khiB.x, a, k); khiV.z = tron(khiB.z, b, k); khiV.y = sin(u * PI) * 1.7; if (random() < dt * 9) hat('khoi', khiV.x, khiV.y + .2, khiV.z, 1); if (u >= 1) { khiB = null; khiV.y = 0; nay(khiV, .25); hat('sao', a, 1, b, 8); } }
/* ---------- đổi cảnh theo nông trại ---------- */
/* NHÀ CHÍNH (đợt 25): năm bộ nhà, mỗi bộ năm bậc, bậc sau TO HƠN bậc trước (chủ: "nhà chính càng nâng cấp càng đẹp, càng to hơn"). Mỗi dáng một tệp hình, dùng dáng nào thì chép vào ô để sẵn. [bề ngang, điểm neo chân] */
const NHAK = { nha: [6.4, .10], nha1: [7.6, .10], nha2: [8.8, .16], nha3: [9.4, .16], nha4: [11.4, .12],
  bac1: [6.8, .14], bac2: [8.0, .16], bac3: [9.6, .10], bac4: [10.6, .16], bac5: [11.8, .16], hue1: [6.8, .08], hue2: [8.4, .08], hue3: [9.4, .16], hue4: [10.6, .16], hue5: [11.8, .18],
  hoian1: [5.4, .04], hoian2: [7.6, .05], hoian3: [8.6, .06], hoian4: [10.2, .05], hoian5: [11.4, .08], tay1: [6.6, .06], tay2: [7.8, .10], tay3: [9.0, .10], tay4: [10.4, .12], tay5: [11.8, .14] }, NHATO = 11.8;
export const tenNha = n => (n > 1 ? 'nha' + (n - 1) : 'nha'); let nhaTen = '', nhaLan = 0; export const nhaVat = () => nhaV;
const nhaChan = () => { for (const c of nhaV.co || []) bo(c); nhaV.co = nhaV.visible && DAT0.doc(nhaV.x, nhaV.z, 3) < 0 ? coChan(nhaV, 2) : []; capChan(); };
export async function datNha(ten, mung) {
  if (!NHAK[ten]) ten = 'nha'; if (nhaTen === ten) return; nhaTen = ten; const lan = ++nhaLan, t = await new THREE.TextureLoader().loadAsync(duong(`${DUONGTRANH}nha/${ten}.webp`)); if (lan !== nhaLan) return; t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  const gan = () => { const S = HINH.s_nha; TB.generateMipmaps = true; ve.copyTextureToTexture(t, TB, new THREE.Box2(new THREE.Vector2(0, 0), new THREE.Vector2(S[2], S[3])), new THREE.Vector2(S[0], S[1])); t.dispose(); HINH.nhaz = [S[0] + 12, S[1] + 12, ...CNHA[ten], 2]; DAY.nhaz = DAY[ten]; hangChim('nhaz', true); [nhaV.w, nhaV.chan] = NHAK[ten]; nhaV.visible = true; nhaChan(); };
  if (mung && nhaV.visible && !nhaV.dangXay) xayLen(nhaV, gan, {}); else gan();
}
/* dời nhà; không nói chỗ thì về chỗ mặc định giữa bãi đất, vướng đồ của người chơi thì tự né */
const NHA0 = [...CHO.nha]; export function choNha(o) { const v = nhaV; if (o) { v.x = o[0]; v.z = o[1]; v.lat = !!o[2]; } else { v.x = NHA0[0]; v.z = NHA0[1]; v.lat = false; const g = { ...v, w: NHATO, chan: .1, ten: nhaV.visible ? 'nhaz' : 'kho' }; if (xetCho(g, v) && timCho(g, ...NHA0, v)) { v.x = g.x; v.z = g.z; } } CHO.nha = [v.x, v.z]; nhaChan(); return [v.x, v.z, v.lat ? 1 : 0]; }
export function datCanh({ xuong, tuong, xequa, khi, vua, cong: c, lua, cay, im }) {   /* im: vừa đổi sang vườn khác (sang thăm hoặc về nhà) thì đặt tượng luôn, không diễn cảnh dựng giàn */
  for (const k in XUONGV) XUONGV[k].v.mo = xuong[k] || XUONGV[k].v.dangXay ? 0 : -.42;
  let doiT = 0; TUONGV.forEach((v, i) => { const l = min(4, tuong[i] || 0); if (l === v.l) return; const cu = v.l; v.l = l; doiT = 1; if (!l) { v.visible = false; return; } if (T > 3 && !v.dangXay && l > cu && !im) { if (!cu) { ganTn(v, l); v.visible = true; v.hien = 0; } xayLen(v, () => { if (v.l) ganTn(v, v.l); }, { bac: l }); } else { ganTn(v, l); v.visible = true; } }); if (doiT) capChan(); { const p = khi ? XEQ.xa : XEQ.gan; if (CHO.xequa[0] !== p[0] || CHO.xequa[1] !== p[1]) { CHO.xequa[0] = xeqV.x = p[0]; CHO.xequa[1] = xeqV.z = p[1]; } } if (xequa && !xeqV.visible) nay(xeqV); xeqV.visible = !!xequa; if (xequa) xeqV.ten = xequa === 'fert' ? 'xe_phan' : 'xe_giong';
  if (khi && !khiV.visible) { nay(khiV, .3); hat('khoi', khiV.x, .6, khiV.z, 8); } khiV.visible = !!khi; khiV.k = vua ? 1.3 : 1; cong.g.visible = !!c; if (c) dangBac(); choL.g.visible = !!lua; trauV.visible = !!cay;
}
/* ---------- dựng công trình: giàn tre mọc lên, gõ búa, nhà lên từng tầng, giàn hạ xuống, vòng sáng lan ra ---------- */
const XD = []; export function xayLen(v, doi, { bac = 0, nhanh = 1 } = {}) { if (v.dangXay) return; v.dangXay = 1; XD.push({ v, doi, bac, t: 0, d: 2.35 / nhanh, n: nhanh, go: 0, w0: v.w, h0: cao(v), moi: v.hien === 0 }); nghe.keu('xay'); }
const muot = (a, b, t) => { const u = kep((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
function xdTick(dt) { for (let i = XD.length; i--;) { const x = XD[i], v = x.v; x.t += dt * x.n; const t = x.t; const W = v.w, z = v.z + .25;
    if (t < .4) { v.sy = 1 - .05 * sin(t / .4 * PI); if (random() < dt * 22) hat('khoi', v.x + rnd(-.45, .45) * W, .3, z, 1); }
    if (t >= .42 && !x.xong) { x.xong = 1; v.sy = 1; v.hien = 0; x.doi && x.doi(); x.w0 = v.w; x.h0 = cao(v); }
    if (x.xong && t < 1.8) { const u = kep((t - .5) / 1.2, 0, 1) * 5, n = floor(u); v.hien = min(1, (n + muot(.1, .8, u - n)) / 5); const g = floor((t - .5) / .24); if (t > .5 && t < 1.72 && g !== x.go) { x.go = g; nghe.keu('bua'); const px = v.x + (g % 2 ? .30 : -.30) * W + rnd(-.1, .1) * W, py = .4 + v.hien * x.h0 * .62; hat('gach', px, py, z, 3); hat('sao', px, py, z, 2); if (g % 2) hat('khoi', v.x + rnd(-.4, .4) * W, .3, z, 2); } }
    if (t >= 1.8 && !x.vui) { x.vui = 1; v.hien = 1; nay(v, .16); nghe.keu('cap'); hat('phao', v.x, x.h0 * .55, z, 34); hat('sao', v.x, x.h0 * .4, z, 10); VONGS.push({ x: v.x, z: v.z, r: W * .85, t: 0, d: .95 }, { x: v.x, z: v.z, r: W * .6, t: -.18, d: .9 }); capChan(); }
    if (t > 3.1) { v.dangXay = 0; v.hien = 1; XD.splice(i, 1); } } for (let i = VONGS.length; i--;) { VONGS[i].t += dt; if (VONGS[i].t > VONGS[i].d) VONGS.splice(i, 1); } }
const VONGS = [];
/* món nhỏ: rơi từ trên xuống, nảy một cái, bụi toả */
const ROI = []; export function roiXuong(v) { v.y = 3.4; ROI.push({ v, t: 0 }); } function roiTick(dt) { for (let i = ROI.length; i--;) { const r = ROI[i], v = r.v; r.t += dt; const u = r.t / .34; if (u < 1) { v.y = 3.4 * (1 - u * u); v.sy = 1.06; v.sx = .96; } else { v.y = 0; v.sy = v.sx = 1; nay(v, .24); nghe.keu('dat'); hat('khoi', v.x - v.w * .3, .2, v.z + .1, 2); hat('khoi', v.x + v.w * .3, .2, v.z + .1, 2); hat('sao', v.x, .7, v.z + .1, 6); VONGS.push({ x: v.x, z: v.z, r: v.w * .7, t: 0, d: .7 }); ROI.splice(i, 1); } } }
function xdVe(xoay) { for (const x of XD) { const v = x.v, t = x.t, W = v.w * 1.06, H = max(x.h0, 1) * 1.02, len = muot(.05, .42, t), xuong = muot(1.72, 2.05, t); if (len > 0 && xuong < 1) { const o = HINH.gian, k = len, c = v.chan * x.h0 * (v.nen ? .5 : 1);
      /* giàn tre là tranh đất nặn gần vuông (đợt 10): ôm vừa công trình, nhà bè ngang hay tượng cao thì chỉ kéo dãn tối đa 1,3 lần cho khỏi méo, phần dư để giàn nhô lên khỏi mái */
      let Wg = v.w * (v.nen ? .84 : 1.02), Hg = max(x.h0, 1) * (v.nen ? .98 : 1.12);   /* nhà chuồng (nen): tấm hình gồm cả rơm và bóng đổ nên rộng hơn thân nhà, giàn chỉ ôm thân nhà */ const tl = o[2] / o[3] * 1.3; if (Wg > Hg * tl) Hg = Wg / tl; else if (Hg * o[2] / o[3] > Wg * 1.3) Wg = Hg * o[2] / o[3] / 1.3;
      for (const d of [-1, 1]) { const O0 = [o[0] + (d < 0 ? 0 : o[2] / 2), o[1] + o[3] * (1 - k), o[2] / 2, o[3] * k], hh = Hg * k; xoay('gian', v.x + d * Wg * (.25 + xuong * .22), hh / 2 * LEN[1] - c * LEN[1] - xuong * .5, v.z + .12 + hh / 2 * LEN[2] - c * LEN[2], Wg / 2, hh, -d * xuong * .5, 0, 1 - xuong, O0); } }
    if (t > .5 && t < 1.75) for (const d of [-1, 1]) { const o = HINH.bua, s = sin((t - .5) / .24 * PI + (d > 0 ? 0 : PI / 2)), k = 1.25; xoay('bua', v.x + d * W * .36, .5 + v.hien * x.h0 * .5, v.z + .2, k, k * o[3] / o[2], d * (.2 + abs(s) * .9), 0, muot(.5, .62, t) * (1 - muot(1.6, 1.75, t)), null, d > 0); }
    if (t > 1.78 && t < 3.0) { const u = (t - 1.78) / 1.22, o = HINH.cotsang; for (const d of [-.32, 0, .32]) xoay('cotsang', v.x + d * W, x.h0 * .62, v.z - .05, W * .34, x.h0 * 1.5, 0, 1, (1 - u) * .55 * muot(0, .15, u)); } }
  for (const r of VONGS) { if (r.t < 0) continue; const u = r.t / r.d, s = r.r * 2 * (.25 + .95 * (1 - (1 - u) ** 3)); LOP.ghi(LOP.duoi, r.x, .02, r.z + s * .36, 1, s, 0, 0, (1 - u) * .9, 0, 0, -s * .72, 1, HINH.vong, false, 0, 0, 0, 0); } }

/* ---------- nhân vật và thú cưng: chép dải dáng vào ô để sẵn trên tấm tranh lớn ---------- */
const DAT = {};
export async function doiNguoi(ai, id) {   /* ai: 'be' | 'cun' */
  if (DAT[ai] === id) return; DAT[ai] = id; const r = ai === 'be' ? be : cun, ma = NVH[id] ? id : ai === 'be' ? 'na' : 'cun', D = NVH[ma], t = await new THREE.TextureLoader().loadAsync(duong(`${DUONGTRANH}nv/${ma}.webp`)); if (DAT[ai] !== id) return; t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; const [W, H0] = D.o, [kw, kh] = D.k;
  /* đợt 28 (chủ: "tạo nhiều ảnh để di chuyển tự nhiên"): dải dáng có thể dài hơn mười dáng, xếp mười ô một hàng. Mười dáng đầu vẫn chép vào mười ô để sẵn trên tấm tranh lớn; dáng thứ mười một trở đi chép vào dải ô thêm ở đáy tấm thứ ba (NV2Y) */
  for (const k of Object.keys(HINH)) if (k.startsWith(ai + '_')) delete HINH[k]; const soD = D.p.length, T3 = soD > 10 ? tc3() : null; TA.generateMipmaps = false; if (T3) T3.generateMipmaps = false;
  D.p.forEach((d, j) => { const them = j >= 10, S = them ? [(j - 10) * W, NV2Y, W, H0] : HINH[(ai === 'be' ? 's_nv' : 's_tc') + j], x = (j % 10) * W, y = floor(j / 10) * H0; if (j === min(soD, 10) - 1) TA.generateMipmaps = true; /* chỉ dựng lại các tầng thu nhỏ một lần */ if (them && j === soD - 1) T3.generateMipmaps = true; ve.copyTextureToTexture(t, them ? T3 : TA, new THREE.Box2(new THREE.Vector2(x, y), new THREE.Vector2(x + W, y + H0)), new THREE.Vector2(S[0], S[1])); HINH[ai + '_' + d] = them ? [S[0] + 12, S[1] + 12, kw, kh, 3] : [S[0] + 12, S[1] + 12, kw, kh]; }); t.dispose();
  r.id = ma; r.B = D.p.filter(d => d[0] === 'b'); r.bay = !!D.bay; r.D = D; r.W = ai === 'be' ? 2.2 / D.c * kw / kh : D.w; r.H = r.W * kh / kw; r.lx = -D.n; r.dang = ''; r.hd = null; r.g.bam && (r.g.w = r.W); if (D.p.includes('n0')) { coBuoc(r); r.nhip = nhipCua(D.p); } else { r.V = 0; doi(r, r.bay ? 'f1' : 'dung'); } if (r.bay) { r.g.y = 1.3; r.vx = r.vy = r.vz = 0; r.g.chan = 0; } else { r.g.y = 0; r.g.q = 0; r.g.t2 = ''; r.g.lay = 0; r.g.chan = .05; } nay(r.g, .25);
}

/* ---------- nhân vật: đổi dáng vẽ + nhún, nghiêng ---------- */
function nv(v, ten) { const H = v.w / tyLe(v.ten); return { g: v, ten, pha: random() * 9, v: 0, hd: null, dang: '', W: v.w, H, W0: v.w, H0: H, le: 0, B: [], lx: 0, tq: 1 }; }
const doi = (r, d) => { if (!HINH[r.ten + '_' + d]) d = d === 'ngu' && HINH[r.ten + '_ngoi'] ? 'ngoi' : d === 'an' || d === 'chay' ? 'dung' : r.ten === 'be' && d !== 'dung' ? 'vay' : 'dung'; if (r.dang === d) return; r.dang = d; const t = r.ten + '_' + d; r.g.ten = t; if (r.D && r.D.k) { r.g.w = r.W; r.g.lx = r.lx; return; } const T0 = HINH[t], G = HINH[r.ten + '_dung']; r.g.w = r.W * T0[2] / G[2]; };
/* quay mặt: ép hẹp rồi mở ra như lật tấm bìa, không đổi hướng cái rụp */
const quayMat = (r, lat, dt) => { const g = r.g; if (r.V) return 1; if (g.lat !== lat) { r.tq -= dt * 9; if (r.tq <= .12) { g.lat = lat; r.tq = .12; } } else if (r.tq < 1) r.tq = min(1, r.tq + dt * 9); return r.tq; };
/* ---------- BƯỚC ĐI VẼ TAY ----------
   Mỗi dáng là một tấm vẽ: n0 sải chân, n1 thu chân, n2 sải chân kia, n3 đứng (nhìn ngang, quay phải); t0, t2 nhấc từng chân, t1 đứng (đi về phía mình); s0, s1, s2 (đi ra xa).
   Máy chỉ lật tấm theo quãng đường đã đi, không bẻ, không nghiêng, không nhún hình. */
const NHIP = { ngang: ['n0', 'n1', 'n2', 'n1'], truoc: ['t0', 't1', 't2', 't1'], sau: ['s0', 's1', 's2', 's1'] }, DUNG = { ngang: 'n3', truoc: 't1', sau: 's1' };
/* đợt 28: bộ dáng nào có vẽ thêm dáng giữa thì nhịp dài hơn, bước mềm hơn. n4, n5: bàn chân trước vừa đặt xuống (sau n0, sau n2); n6: thu chân bên kia; t3, s3 (t4, s4): hai chân chạm đất, gối hơi chùng, thay cho dáng đứng im giữa hai bước */
const NV2Y = 3072 + 6, nhipCua = p => { const co = d => p.includes(d); return { ngang: co('n4') && co('n5') ? ['n0', 'n4', 'n1', 'n2', 'n5', co('n6') ? 'n6' : 'n1'] : NHIP.ngang, truoc: co('t3') ? ['t0', 't3', 't2', co('t4') ? 't4' : 't3'] : NHIP.truoc, sau: co('s3') ? ['s0', 's3', 's2', co('s4') ? 's4' : 's3'] : NHIP.sau }; };
/* góc nhìn theo hướng đi, có độ ì để không đổi qua đổi lại khi đi chéo */
const gocDi = (cu, dx, dz) => { const x = abs(dx), z = abs(dz); if (x < 1e-4 && z < 1e-4) return cu; if (cu === 'ngang' ? x > z * .62 : x > z * 1.15) return 'ngang'; return dz > 0 ? 'truoc' : 'sau'; };
function coBuoc(r) { const g = r.g; Object.assign(r, { V: 1, goc: 'truoc', qd: 0, hx: 0, hz: 0, dung: 9, px: g.x, pz: g.z, tq: 1, dang: '' }); Object.assign(g, { nghieng: 0, sx: 1, sy: 1, buoc: 0, lx: r.lx, w: r.W }); tam(r, 't1', false); return r; }
/* thú không có t2, s2 thì lật gương tấm t0, s0; bộ nào còn thiếu tấm nhìn trước, sau thì dùng tấm nhìn ngang */
const tam = (r, d, lat) => { const g = r.g, co = d => HINH[r.ten + '_' + d]; if (!co(d) && d[1] === '2' && d[0] !== 'n' && co(d[0] + '0')) { d = d[0] + '0'; lat = !lat; } if (!co(d)) { d = d[1] === '1' || d[1] === '3' ? 'n3' : d[1] === '2' ? 'n2' : 'n0'; lat = !!r.trai; } r.dang = d; g.ten = r.ten + '_' + d; g.lat = lat; };
function buocCD(r, dt) {
  const g = r.g, D = r.D, dx = g.x - r.px, dz = g.z - r.pz; r.px = g.x; r.pz = g.z; let l = hypot(dx, dz), q = dt > 0 ? l / dt : 0; if (q > 16) q = l = 0; const di = q > .12, em = 1 - exp(-dt * 14); r.v = q; g.y = 0; g.sy = g.sx = 1;
  if (di) { r.dung = 0; r.hx = tron(r.hx, dx / dt, em); r.hz = tron(r.hz, dz / dt, em); const goc = gocDi(r.goc, r.hx, r.hz); if (goc !== r.goc) { r.goc = goc; r.qd = 0; } if (abs(r.hx) > .2) r.trai = r.hx < 0;
    const N = (r.nhip || NHIP)[r.goc], buoc = r.W * D.k[1] / D.k[0] * D.c * (D.s || .4) * 2 / N.length; r.qd += min(l, dt * buoc * 11.5 * N.length / 4); const i = floor(r.qd / buoc) % N.length; tam(r, N[i], r.goc === 'ngang' && !!r.trai); }   /* một vòng nhịp vẫn dài đúng hai sải chân, dù bốn hay sáu dáng */
  else { r.dung += dt; if (r.dung > .3) r.goc = r.huong || 'truoc'; if (r.ngu && HINH[r.ten + '_ngu']) tam(r, 'ngu', !!r.trai); else if (r.ngoi && HINH[r.ten + '_ngoi']) tam(r, 'ngoi', !!r.trai); else if (r.tuThe && r.dung > .3 && HINH[r.ten + '_' + r.tuThe]) tam(r, r.tuThe, r.goc === 'ngang' && !!r.trai); else tam(r, DUNG[r.goc], r.goc === 'ngang' && !!r.trai); g.sy = 1 + sin(T * 2.2 + r.pha) * .008; }
  if (r.hd) { r.hd.t += dt; const u = r.hd.t / r.hd.d, k = r.hd.k; if (u >= 1) r.hd = null; else if (!di) { if (k === 'vay') { tam(r, NHIP.truoc[floor(r.hd.t * 5) % 4], false); } else { g.y = (k === 'nhay' ? abs(sin(u * PI * 2)) : sin(u * PI)) * .55; tam(r, u > .5 ? 't2' : 't0', false); } } }
}
/* thú cưng, vật nuôi: cũng chỉ lật tấm vẽ theo quãng đường đã đi, không nhún, không bẻ chân bằng máy. Vật nuôi trong chuồng có bốn dáng bước n0..n3 và dáng đứng riêng; thú cưng có năm tấm b1..b5 */
const SAIBUOC = { bo: .32, ga: .49, vit: .26, heo: .23, huou: .22, rong: .25, vang: .32, bcon: .35 }, NHIP4 = ['n0', 'n1', 'n2', 'n3'];   /* vịt mới (đợt 29): bốn dáng là MỘT bước chân (gót chạm đất, đặt bàn chân, đứng một chân, vung chân), bước sau lặp lại y vậy vì hai chân giống hệt nhau.
   [quãng đi của một bước (phần chiều cao), rồi các mốc đổi dáng trong bước]. Bàn chân trên hình lùi không đều nên bốn dáng không dài bằng nhau; mốc đo thẳng trên hình */
const COVO = { vit: .5, ga: .4 };   /* con nào biết vỗ cánh, và hay vỗ tới đâu mỗi lần dừng chân */
let coVo = false; const napVo = (lan = 0) => napBo('vitvo').then(() => { if (BOCO.vitvo) coVo = true; else if (lan < 4) setTimeout(napVo, 15000, lan + 1); });   /* hai dáng vỗ cánh nằm ở tấm thứ ba, vào làng rồi mới nạp; chưa có thì vịt, gà chỉ đứng yên */
const MOCBUOC = { vit: [.52, .04, .18, .50, .87], ga: [.434, .046, .286, .59, .85] };   /* gà mới (đợt 31): gót chạm đất, nhấc chân sau, hai chân lướt qua nhau, vung chân; mốc đo trên hình */
/* đợt 29: khoảng cách hai bàn chân lúc sải (phần chiều cao), đo thẳng trên hình bước, để móng không trượt trên cỏ. Bốn dáng đều vẽ riêng, đứng yên thì dùng hình đứng chứ không mượn n3 (n3 giờ là dáng co chân) */
function cuDong(r, dt, v) {   /* v = tốc độ đang đi */
  if (r.V) return buocCD(r, dt);
  const g = r.g, sai = SAIBUOC[r.ten], moc = MOCBUOC[r.ten], n = r.B.length; let d = 'dung', sy = 1;
  if (v > 0) { r.qd = (r.qd || 0) + v * dt; r.vo = 0; if (moc) { const u = r.qd / (r.H * moc[0]) % 1; d = u < moc[1] || u >= moc[4] ? 'n0' : u < moc[2] ? 'n1' : u < moc[3] ? 'n2' : 'n3'; } else d = sai ? NHIP4[floor(r.qd / (r.H * sai * .5)) % 4] : n ? r.B[floor(r.qd / (r.H * (r.D && r.D.sb || .17))) % n] : 'dung'; }
  else { r.pha += dt * 2.2; sy = 1 + sin(r.pha) * .008; if (r.vo > 0) { r.vo -= dt; if (coVo) d = floor(max(0, r.vo) * 8.5) % 2 ? 'vo' : 'vo2'; }   /* vỗ cánh: hai hình vẽ, cánh giương cao và cánh hạ, lật qua lật lại */ else if (r.an) d = 'an'; else if (r.nam) d = 'nam'; else if (r.ngu) d = 'ngu'; else if (r.ngoi) d = 'ngoi'; }
  if (r.dang !== d) doi(r, d); if (sai) g.lx = THULX[g.ten] || 0;   /* mọi dáng cùng tỉ lệ điểm ảnh (tranh/thu_nuoi.py) nên doi() đã cho đúng bề ngang, chỉ còn dời hình cho thân đứng yên */
  g.y = 0; g.buoc = 0; g.nghieng = 0; g.sx = r.tq < 1 ? max(.12, r.tq) : 1; g.sy = sy;
}
function toi(r, x, z, v, dt) { const p = r.g, dx = x - p.x, dz = z - p.z, l = hypot(dx, dz); if (l < .08) return true; const b = min(l, v * dt); p.x += dx / l * b; p.z += dz / l * b; if (abs(dx) > .12) { if (r.D && r.D.k) r.mat = dx < 0; else p.lat = dx < 0; } return false; }
/* người, chó không bước vào vườn: chỉ đi dải đường phía trên (z = LO) và hai bờ hai bên (x = ±BO), nên không che luống */
const LO = -4.4; let BO = 5.55;   /* vườn năm cột thì bờ đi nằm ra tới đường làng (datCot) */
const buocKe = (r, x, z) => { const p = r.g; if (p.z > LO + .35) return abs(x) > BO - .6 && x * p.x > 0 && z > LO + .35 ? [p.x, z] : [p.x, LO]; return z > LO + .35 && abs(p.x - x) > .12 ? [x, LO] : [x, z]; };
function vong(r, x, z, v, dt) { const [a, b] = buocKe(r, x, z), t = toi(r, a, b, v, dt); return t && abs(a - x) < .3 && abs(b - z) < .1; }
/* việc ngoài luống: dụng cụ tự bay tới làm, bé đứng bờ vườn chỉ huy */
let viec = null; const DC = [], DCU = { tuoi: 't_binhdo', gat: 't_liem', gieo: 't_xeng', sau: 't_vot', phan: 't_bao' }, lauDC = d => d.k === 'phan' ? 1.7 : d.k === 'tuoi' ? 1.35 : .85;
export function beLam(i, k, loai) { const o = O[i]; DC.push({ i, loai, k: DCU[k] ? k : 'gieo', x: o.x, z: o.z + .5, t: 0, r: 0 }); if (DC.length > 8) DC.shift(); const p = be.g, s = p.z > LO + .35 && abs(p.x) > BO - .7 ? Math.sign(p.x) : o.x < 0 ? -1 : 1; viec = { x: s * BO, z: kep(o.z + .4, -2.4, Z0 + 6 * PZ + .4) }; }
let oRa = -1; export const raO = i => { oRa = i; };
function raTick(dt) { const e = 1 - exp(-dt * 16); for (const o of O) { const d = o.i === oRa ? 1 : 0; o.sang = tron(o.sang || 0, d, e); o.g.sang = o.sang * .13; o.c.sang = o.sang * .07; } }
function dcTick(dt) { raTick(dt);  for (let i = DC.length; i--;) { const d = DC[i]; d.t += dt; if (d.t > (d.k === 'phan' ? 1.35 : 1.1) && !d.xong && (d.k === 'phan' || d.k === 'tuoi')) { d.xong = 1; if (d.k === 'phan') hat('sao', d.x, .6, d.z, 7); const o = O[d.i]; if (o && o.c.visible) nay(o.c, .26); } if (d.t > lauDC(d)) DC.splice(i, 1); } }
/* đổ phân, tưới nước: bao hoặc bình nghiêng quanh miệng, từng hạt rời rơi theo đường cong xuống luống. mx, my: miệng cách tâm hình bao nhiêu phần bề ngang, bề cao */
const em2 = (a, b, t) => { const u = kep((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, sl = n => { const x = sin(n * 127.1 + 3.7) * 43758.5453; return x - floor(x); };
const DO2 = { phan: { ten: 't_bao', w: 1.0, mx: -.34, my: -.16, q0: -.5, q1: .16, so: 15, t0: .34, t1: 1.02, roi: .42 }, tuoi: { ten: 't_binhdo', w: 1.02, mx: -.40, my: -.36, q0: -.5, q1: .06, so: 10, t0: .28, t1: .86, roi: .36 } };
/* phân tăng tốc: bao đứng miệng ở trên nên nghiêng nhiều hơn mới đổ */
const BAOTT = { ...DO2.phan, w: .78, mx: 0, my: .44, q0: .5, q1: 1.95 };
function doVe(d, xoay) {
  const tt = d.k === 'phan' && d.loai && d.loai !== 'fert', D = tt ? { ...BAOTT, ten: 't_' + d.loai } : DO2[d.k], t = d.t, H0 = HINH[D.ten], w = D.w, h = w * H0[3] / H0[2], vao = em2(0, .2, t), ra = 1 - em2(D.t1 + .12, D.t1 + .4, t), nuoc = d.k === 'tuoi';
  const q = D.q0 + (D.q1 - D.q0) * em2(.1, .36, t) * (1 - em2(D.t1, D.t1 + .25, t)) + sin(t * 17) * .022 * em2(.3, .5, t) * ra, mx = d.x + .2, my = 1.42 + sin(t * 5) * .03 + (1 - vao) * .4 + (1 - ra) * .35, c = cos(q), s = sin(q), ax = -D.mx * w, ay = -D.my * h, vx = ax * c - ay * s, vy = ax * s + ay * c;
  for (let j = 0; j < D.so; j++) { const a = sl(j + d.i * 31), b = sl(j * 3 + 7 + d.i), tb = D.t0 + (D.t1 - D.t0) * j / D.so, u = (t - tb) / D.roi, gx = (a - .5) * (nuoc ? .95 : 1.05) + .02, gz = (b - .5) * .55; if (u <= 0) continue;
    if (u < 1) { const la = !nuoc && j % 4 === 3, ten = nuoc ? 'p_giot' : la ? (tt ? 'h_sao' : 'p_la') : 'p_hat', k = nuoc ? .05 + a * .028 : la ? .17 : .075 + b * .045, o = HINH[ten], x = mx + (gx - .12) * u + (nuoc ? (a - .5) * .28 * (1 - u) : (b - .5) * .12), y = my * (1 - (u * .35 + u * u * .65)) + .05, z = d.z + (gz - .5) * u; xoay(ten, x, y, z, k, k * o[3] / o[2], nuoc ? (gx - .1) * -.35 : a * 6 + u * (la ? 3 : 5), nuoc ? 0 : la ? (tt ? .85 : 0) : .3, min(1, u * 9)); }
    else if (nuoc && j % 2 === 0 && u < 1.7) { const e = (u - 1) / .7, o = HINH.p_toe, k = .09 + .12 * e; xoay('p_toe', d.x + gx, .06, d.z + gz - .5, k, k * o[3] / o[2] * (1 - e * .5), 0, 0, 1 - e); }
    else if (!nuoc && u < 2.6) xoay('p_hat', d.x + gx, .06 + max(0, sin(min(1, (u - 1) / .5) * PI)) * .1, d.z + gz - .5, .085, .083, a * 6, 0, 1 - em2(1.9, 2.6, u)); }
  xoay(D.ten, mx + vx, my + vy * LEN[1], d.z + vy * LEN[2], w, h, q, 0, min(vao, ra));
}
function dcVe(xoay) { for (const d of DC) { if (DO2[d.k]) { doVe(d, xoay); continue; } const u = d.t / lauDC(d), vao = min(1, d.t / .14), ra = kep((1 - u) / .18, 0, 1), k = vao * (.7 + .3 * ra), s = sin(kep((u - .15) / .65, 0, 1) * PI); let x = d.x, y = 1.2, q = 0, w = 1.15;
  if (d.k === 'gat') { const g = sin(kep((u - .1) / .7, 0, 1) * PI * 2); x += .35 - g * .45; y = .95; q = .3 + g * .8; w = 1.05; } else { y = 1.25 - abs(sin(u * PI * 2)) * .4; x += .3; q = sin(u * PI * 2) * .28; }
  const T0 = HINH[DCU[d.k]]; xoay(DCU[d.k], x, y + (1 - vao) * .7, d.z, w * k, w * k * T0[3] / T0[2], q, 0, ra); } }
export const moBe = (x, z) => { for (const r of [be, cun, ...BOV.con]) { const g = r.g, che = x != null && z - .3 < g.z && abs(g.x - x) < 2.6 && g.z - z < 4.5; g.al = tron(g.al, che ? .22 : 1, .2); } };   /* đang xếp đồ thì người, thú đứng chắn phía trước mờ đi */
export const beVay = () => { be.hd = { k: 'vay', t: 0, d: 1.7 }; }, beNhay = () => { be.hd = { k: 'nhay', t: 0, d: 1.4 }; };
export const conKeu = k => { if (k === 'cho') { if (cun.bay) { cun.hen = 0; return; } cun.nghi = 0; cun.hd = { k: 'tung', t: 0, d: .6 }; } };
let ranh = 0;
/* lúc rảnh bé không đứng chắn trước tượng, nhà chó, ông khỉ, con mèo, cũng không nấp sau bảng tên, cột camera. Đợt 16: trước chỉ né một khoảng cố định 2,1 quanh tượng, tượng lên cấp to ra là bé, cún và mèo đứng đè lên chân tượng ngay màn vào làng.
   Giờ tính các khoảng còn trống trên lối trước vườn theo bề ngang thật của từng thứ rồi chọn trong đó; cho x0 thì lấy chỗ trống gần x0 nhất */
const NGHI = 3.6;   /* bé chỉ đứng nghỉ trong quãng giữa lối: ra sát hai đầu thì cún ngồi cạnh bị mép màn điện thoại cắt mất */
const NEGIU = { gv_nhacho: .5, gv_bangten: .65 };   /* nhà chó nằm sau lối, bảng tên và cột camera nằm ngay trước lối: bé đứng trùng là che nhau */
const khoangNghi = () => { const cam = [], t = TUONGV[0]; if (t.visible) cam.push([t.x, t.w / 2 + .9]); for (const v of GIUV) if (NEGIU[v.ten]) cam.push([v.x, v.w / 2 + NEGIU[v.ten]]); if (khiV.visible) cam.push([khiV.x, khiV.w / 2 + .5]); let ds = [[-NGHI, NGHI]]; for (const [c, r] of cam) ds = ds.flatMap(([a, b]) => [[a, min(b, c - r)], [max(a, c + r), b]].filter(([p, q]) => q - p > .12)); return ds; };
const choNghi = x0 => { const ds = khoangNghi(); if (!ds.length) return x0 ?? rnd(-NGHI, NGHI); if (x0 != null) { let t = x0, d = 99; for (const [a, b] of ds) { const x = kep(x0, a, b), e = abs(x - x0); if (e < d) { d = e; t = x; } } return t; } let u = random() * ds.reduce((s, [a, b]) => s + b - a, 0); for (const [a, b] of ds) { if (u <= b - a) return a + u; u -= b - a; } return ds[0][0]; };
/* mèo nằm cạnh chân tượng chứ không nằm đè lên: tượng to ra thì mèo nhích ra theo */
/* ---------- BÉ ĐI THEO LỘ TRÌNH (đợt 26) ----------
   Chủ dặn 24/12/2026: "thu thập ở công trình nào thì nhân vật chính chạy lại chỗ đó đi, như thu trứng thì chạy lại trước chuồng trứng" và "lúc đợi thì nhân vật chính bước chậm quanh vườn, nhìn quanh các thứ,
   động tác ít thôi cũng được, tránh đứng im là được". Bé vẫn KHÔNG bước vào vườn: quanh vườn có một VÒNG ĐI (đường trên, hai bờ hai bên, dải cỏ ngoài rào trước); đi đâu bé cũng men theo vòng này
   rồi mới rẽ ra cổng chuồng, cửa xưởng. Lộ trình là dãy điểm nối bằng đoạn thẳng, không đoạn nào cắt qua luống. */
const vongDi = () => { const zb = RAOTRUOC + (hang7 ? RAO7 : NOIRAO) + .95, H = zb - LO; return { B: BO, zb, H, L: 4 * BO + 2 * H }; };
/* quãng đường s tính dọc vòng (bắt đầu ở góc trên trái, đi theo chiều kim đồng hồ) đổi ra toạ độ, và ngược lại (lấy điểm gần nhất trên vòng) */
const tuS = (s, V) => { s = ((s % V.L) + V.L) % V.L; if (s < 2 * V.B) return [s - V.B, LO]; s -= 2 * V.B; if (s < V.H) return [V.B, LO + s]; s -= V.H; if (s < 2 * V.B) return [V.B - s, V.zb]; return [-V.B, V.zb - (s - 2 * V.B)]; };
const raS = (x, z, V) => { const a = kep(x, -V.B, V.B), b = kep(z, LO, V.zb), C = [[a, LO, a + V.B], [V.B, b, 2 * V.B + b - LO], [a, V.zb, 2 * V.B + V.H + V.B - a], [-V.B, b, 4 * V.B + V.H + V.zb - b]]; let t = C[0], d = 1e9; for (const c of C) { const e = hypot(c[0] - x, c[1] - z); if (e < d) { d = e; t = c; } } return t[2]; };
/* các điểm phải đi qua khi men theo vòng từ s1 tới s2 bằng lối ngắn hơn (kể cả điểm đích) */
function quaVong(s1, s2, V) { const L = V.L, d = (((s2 - s1) % L) + L) % L, G = [0, 2 * V.B, 2 * V.B + V.H, 4 * V.B + V.H], ds = [];
  if (d <= L / 2) { for (const g of [...G, ...G.map(x => x + L)]) if (g > s1 + .02 && g < s1 + d - .02) ds.push(g); ds.sort((a, b) => a - b); }
  else { const e = L - d; for (const g of [...G, ...G.map(x => x - L)]) if (g < s1 - .02 && g > s1 - e + .02) ds.push(g); ds.sort((a, b) => b - a); }
  return [...ds.map(s => tuS(s, V)), tuS(s2, V)]; }
/* be.o = chỗ bé đang đứng ngoài vòng: { vao: điểm rẽ ra trên vòng, ra: [các điểm đi tiếp tới trước công trình] }. Muốn đi nơi khác thì lần ngược các điểm này về vòng trước */
function veVong() { const o = be.o; if (!o) return []; const ds = [o.vao, ...o.ra], p = be.g; let j = 0, d = 1e9; ds.forEach((q, i) => { const e = hypot(q[0] - p.x, q[1] - p.z); if (e < d) { d = e; j = i; } }); return ds.slice(0, j + 1).reverse(); }
/* lộ trình từ chỗ đang đứng tới điểm (vx, vz) trên vòng, rồi rẽ tiếp theo dãy điểm ra (nếu có) */
function loTrinh(vx, vz, ra) { const V = vongDi(), lo = veVong(), tu = lo.length ? lo[lo.length - 1] : [be.g.x, be.g.z]; lo.push(...quaVong(raS(tu[0], tu[1], V), raS(vx, vz, V), V)); if (ra && ra.length) lo.push(...ra); be.o = ra && ra.length ? { vao: [vx, vz], ra } : null; return lo; }
const diLo = (r, v, dt) => { const d = r.lo && r.lo[0]; if (!d) return true; if (toi(r, d[0], d[1], v, dt)) r.lo.shift(); return !r.lo.length; };
/* chỗ đứng trước một công trình: chuồng (cổng chuồng phía vườn), xưởng (lối gạch trước cửa), xe ba gác, xe quà */
function dichCT(t, k) { const B = BO;
  if (t === 'chuong' && CHUONG[k]) { const C = CHUONG[k], p = C.p, gx = C.x - p * (C.w + .6), gz = C.z + raoZ(C.h, !C.noi)(-.54); return abs(C.x) < 14 ? { vao: [p * B, gz], ra: [[gx, gz]], nhin: C.x } : { vao: [B, LO], ra: [[9.2, -4.9], [gx, -4.97], [gx, gz]], nhin: C.x }; }
  if (t === 'xuong' && XUONGV[k]) { const x = XUONGV[k].x; return { vao: [B, LO], ra: [[9.2, -4.9], [x, -5.0], [x, -5.85]], nhin: x + .01 }; }
  if (t === 'xe') return { vao: [-B, 7.05], ra: [[-8.75, 7.1]], nhin: CHO.xe[0] };
  if (t === 'xequa') { const x = CHO.xequa[0]; return x > 9 ? { vao: [B, LO], ra: [[9.2, -4.9], [x - 2.7, -4.92]], nhin: x } : { vao: [B, LO], ra: [[x - 2.45, LO + .05]], nhin: x }; }   /* xe đỗ cạnh vườn: bé đi dọc đường trên, đứng bên trái xe */
  return null; }
/* bé chạy tới trước công trình vừa thu hoạch (main.js gọi). Đang sang nhà người khác thì thôi */
export function beToi(t, k) { const d = dichCT(t, k); if (!d || !be) return; be.toi = d; be.lo = null; be.loV = null; }
function beTick(dt) {
  let v = 0; if (be.hd && (viec || be.toi) && be.hd.k === 'vay' && be.hd.t > .5) be.hd = null;
  if (viec && !be.hd) {   /* làm vườn: chạy men theo vòng tới bờ ngang hàng luống rồi vẫy tay */
    ranh = 0; be.toi = null; if (!be.lo || be.loV !== viec) { be.lo = loTrinh(viec.x, viec.z); be.loV = viec; } v = 6.2;
    if (diLo(be, v, dt)) { v = 0; viec = null; be.lo = be.loV = null; be.mat = be.g.x > 0; be.hd = { k: 'vay', t: 0, d: .9 }; be.nghi = 2.2; } }
  else if (be.toi && !be.hd) {   /* thu hoạch ở công trình: chạy tới trước công trình đó, quay mặt vào rồi vẫy tay */
    ranh = 0; const D = be.toi; if (!be.lo || be.loV !== D) { be.lo = loTrinh(D.vao[0], D.vao[1], D.ra); be.loV = D; be.xa = D.nhin < D.ra[D.ra.length - 1][0] ? 1 : -1; } v = 6.2;
    if (diLo(be, v, dt)) { v = 0; be.toi = null; be.lo = be.loV = null; be.mat = D.nhin < be.g.x; be.hd = { k: 'vay', t: 0, d: 1.1 }; be.nghi = 3.4; } }
  else if (!be.hd) {   /* rảnh: đi chậm quanh vườn, tới chỗ nào dừng một chút ngó nghiêng rồi đi tiếp, không đứng im một chỗ */
    ranh += dt;
    if (!be.lo) { be.nghi = (be.nghi ?? 1.5) - dt;
      if (be.nghi > 0) { if ((be.ngo = (be.ngo ?? .8) - dt) < 0) { be.ngo = rnd(.9, 1.9); be.mat = !be.mat; if (random() < .12 && be.g.z < LO + .35) beVay(); } }   /* đứng ngó nghiêng: quay mặt qua lại, thỉnh thoảng vẫy tay */
      else { const V = vongDi(); if (be.o) be.lo = loTrinh(...be.o.vao);   /* đang đứng trước công trình thì thong thả quay về vòng */
        else { if (random() < .2) be.chieu = -(be.chieu || 1); const s = raS(be.g.x, be.g.z, V); let [x, z] = tuS(s + (be.chieu || 1) * rnd(3.4, 7.6), V); if (z < LO + .02) x = choNghi(kep(x, -NGHI, NGHI)); be.lo = quaVong(s, raS(x, z, V), V); }
        be.loT = rnd(1.05, 1.4); } }
    if (be.lo) { v = be.loT || 1.2; if (diLo(be, v, dt)) { v = 0; be.lo = null; be.nghi = rnd(1.3, 3.0); be.ngo = rnd(.5, 1.0); } } }
  ghiVet(); quayMat(be, !!be.mat, dt); cuDong(be, dt, v); cun.bay ? bayTick(dt) : cunTick(dt); bacTick(cong, dt); daoTick(choL, dt); trauTick(dt); khiTick(dt); dcTick(dt);
}
/* VỆT CHÂN CỦA CHỦ: thú chạy bộ lần theo đúng lối chủ vừa đi, nên chủ đi vòng quanh vườn hay rẽ ra chuồng thì thú cũng không băng qua luống, không chui qua rào chuồng */
const VET = []; function ghiVet() { const p = be.g, c = VET[VET.length - 1]; if (c && hypot(p.x - c[0], p.z - c[1]) < .3) return; VET.push([p.x, p.z]); if (VET.length > 400) { VET.shift(); if (cun.vi > 0) cun.vi--; } }
/* thú đi tiếp dọc vệt chân; trả true khi đã tới sát chủ. Lạc khỏi vệt (vừa vào làng, vệt bị cắt) thì bắt lại điểm gần nhất */
function theoVet(r, v, dt) { const q = r.g, n = VET.length; if (!n) return true; if (!(r.vi >= 0 && r.vi < n) || hypot(VET[r.vi][0] - q.x, VET[r.vi][1] - q.z) > 2.2) { let j = 0, d = 1e9; for (let i = n - 1; i >= 0; i--) { const e = hypot(VET[i][0] - q.x, VET[i][1] - q.z); if (e < d - .01) { d = e; j = i; } } r.vi = j; }
  if (r.vi >= n - 3) return true; if (toi(r, VET[r.vi + 1][0], VET[r.vi + 1][1], v, dt)) r.vi++; return false; }
/* thú chạy bộ: theo sau lưng chủ, lúc rảnh thì ngồi, tung tăng một vòng quanh chủ, rồi ngủ */
const benCun = ben => { const p = be.g; if (be.o && be.xa) return be.xa; /* chủ đứng ở cổng chuồng: thú ngồi phía đường, không chui qua rào vào sân */ return p.z > LO + .35 && abs(abs(p.x) - BO) < .6 ? sign(p.x) : ben; };   /* chủ đứng ở bờ vườn thì thú ngồi phía ngoài bờ, không ngồi lên luống */
function cunTick(dt) {
  const p = be.g, q = cun.g, xa = hypot(p.x - q.x, p.z - q.z); let vc = 0;
  const tg = TUONGV[0], gt = tg.visible && abs(p.x - tg.x) < tg.w / 2 + 2.6, ben = gt ? (p.x < tg.x ? -1 : 1) : p.lat ? 1 : -1;   /* đợt 16: bé đứng gần tượng thì cún ngồi phía ngoài, không chen vào trước chân tượng */
  if (xa > 2.4 || cun.theo) { cun.quanh = 0; const con = max(0, VET.length - 1 - (cun.vi >= 0 ? cun.vi : 0)) * .3; vc = kep(max(xa, con) * 2.1, 2.4, 9); cun.theo = !theoVet(cun, vc, dt); if (!cun.theo) vc = 0; cun.nghi = 0; cun.ne = cun.theo ? 0 : 1; }   /* đợt 26: lần theo vệt chân của chủ thay vì chạy thẳng tới (chạy thẳng là băng qua luống khi chủ ở dải cỏ trước cổng) */
  else if (cun.ne || (cun.nghi > .6 && ((gt && abs(q.x - tg.x) < tg.w / 2 + .8) || (abs(q.x - p.x) < .75 && abs(q.z - p.z) < .6)))) { cun.quanh = 0; cun.ne = toi(cun, p.x + benCun(ben) * .9, p.z + .12, 2.6, dt) ? 0 : 1; vc = cun.ne ? 2.6 : 0; cun.nghi = cun.ne ? .7 : 0; }   /* theo chủ tới nơi mà lại ngồi ngay trước tượng, hoặc bị chủ bước tới đứng che mất, thì lon ton sang bên cạnh chủ */
  else if (cun.quanh > 0) { cun.quanh -= dt; const a = cun.quanh * 2.5; vc = 3.4; if (toi(cun, p.x + cos(a) * 1.5, LO + .06 + sin(a) * .26, 4.2, dt)) vc = 2; cun.nghi = 0; }
  else { cun.nghi = (cun.nghi || 0) + dt; if (cun.nghi > 6 && cun.nghi < 13 && p.z < LO + .4 && random() < dt * .12) cun.quanh = 5.02; if (cun.nghi > 2 && cun.nghi < 3 && random() < dt * .5) cun.hd = { k: 'tung', t: 0, d: .55 }; }
  cun.ngoi = cun.nghi > 3; cun.ngu = cun.nghi > 16; quayMat(cun, !!cun.mat, dt); cuDong(cun, dt, vc);
}
/* thú bay: lò xo mềm kéo về cạnh chủ, thỉnh thoảng vút lên trời lượn vài vòng rồi đáp về */
const LUON = 10.5; function bayTick(dt) {
  const p = be.g, g = cun.g, c = cun, huong = p.lat ? -1 : 1; let tx, ty, tz, k = 9, cc = 4.6;
  if (c.troi > 0) { const u = 1 - c.troi / LUON; c.troi -= dt; const len = muot(0, .2, u) * (1 - muot(.78, 1, u)), a = c.goc + u * 2 * PI * 2.5 * c.quay, r = 1.3 + min(4.4, Q.kc * .13) * len;   /* vòng lượn trôi về giữa khung nhìn cho người chơi ngắm được */ tx = tron(p.x, kep(Q.x, p.x - 8, p.x + 8), len * .85) + cos(a) * r; tz = tron(p.z - .4, kep(Q.z + 1, p.z - 3, p.z + 9), len * .8) + sin(a) * r * .56; ty = 1.35 + len * 3.3 + sin(a * 2 + 1) * .55 * len; k = 15; cc = 6.2; if (random() < dt * 9 * len) hatNho('h_sao', g.x - sign(c.vx) * .8, g.y + rnd(-.2, .3), g.z); if (c.troi <= 0) { c.hen = rnd(16, 34); hat('sao', g.x, g.y, g.z, 4); } }
  else { c.hen -= dt; tx = p.x - huong * 1.55; tz = p.z - .25; ty = 1.28 + sin(T * 1.5) * .17 + sin(T * .63) * .08; if (c.hen < 0) { c.troi = LUON; c.goc = atan2((g.z - p.z) / .42, g.x - p.x); c.quay = random() < .5 ? 1 : -1; nghe.keu('vut'); } }
  const n = max(1, Math.ceil(dt / .02)), h = dt / n; for (let i = 0; i < n; i++) { c.vx += ((tx - g.x) * k - c.vx * cc) * h; c.vy += ((ty - g.y) * k - c.vy * cc) * h; c.vz += ((tz - g.z) * k - c.vz * cc) * h; g.x += c.vx * h; g.y += c.vy * h; g.z += c.vz * h; }
  const V = hypot(c.vx, c.vy * .6); if (abs(c.vx) > .5) c.mat = c.vx < 0; else if (c.troi <= 0 && V < .4) c.mat = p.lat; const e = quayMat(c, !!c.mat, dt), s = g.lat ? -1 : 1, up = c.vy * LEN[1] - c.vz * abs(LEN[2]) * .6; c.ngh = tron(c.ngh || 0, kep(atan2(up, max(1.4, abs(c.vx))), -.6, .62) * s, 1 - exp(-dt * 5)); g.q = c.ngh + sin(T * 1.9) * .03; g.sx = max(.12, e); g.sy = 1; g.nghieng = 0;
  if (c.hd) c.hd = null; c.pha += dt * (3.4 + V * 1.1);
  if (c.id === 'rongvang') { const u = .5 + .5 * sin(c.pha * .42); g.ten = 'cun_f1'; g.t2 = 'cun_f2'; g.a2 = muot(.3, .7, u); g.lay = -1.034; g.pha = -c.pha; }
  else { const nh = (1.0 + min(1.5, max(0, c.vy) * .5 + V * .12)) * 2.1; c.canh = (c.canh || 0) + dt * nh * 4 / 2; const D = ['f1', 'f2', 'f3', 'f2'], i = floor(c.canh) % 4, f = c.canh % 1; g.ten = 'cun_' + D[i]; g.t2 = 'cun_' + D[(i + 1) % 4]; g.a2 = muot(.45, 1, f); g.y += sin((c.canh - .8) * PI / 2) * .5 * dt; g.lay = -1.008; g.pha = -c.pha; }
}
const hatNho = (ten, x, y, z) => HAT.length < 240 && HAT.push({ x, y, z, vx: 0, vy: .2, vz: 0, g: .5, t: 0, d: rnd(.6, 1), k: rnd(.16, .28), q: rnd(0, 6), vq: 1, ten, add: .85, al: 1 });

/* ---------- đàn vật nuôi ---------- */
export function soCon(k, n) { const C = CHUONG[k], [ten, w] = CON[k]; while (C.con.length > n) bo(C.con.pop().g); while (C.con.length < n) { const r = nv(vat(ten + '_dung', C.x + rnd(-2.3, 1.2), C.z + rnd(.5, 1.9), w, { chan: .06, lat: random() < .5, bam: { t: 'chuong', k } }), ten); r.viec = random() < .5 ? 'ngu' : 'dung'; r.cho = rnd(.3, 5); r.ke = []; [r.g.x, r.g.z] = choThoang(C, r); C.con.push(r); nay(r.g); } }
export const cheChuong = (k, mo) => { const C = CHUONG[k]; C.mo = mo; C.nha.mo = mo ? 0 : -.38; C.mang.visible = mo; };
/* CHỖ CON VẬT ĐỨNG ĐƯỢC TRONG SÂN (đợt 31, sân nới rộng). Mép trước chừa một quãng cho rào khỏi che chân. Mép trong: trước nhà chuồng và cái máng thì đứng từ ngoài vào, còn bên cổng trống trải nên vào tận gần rào sau.
   Sân gà, sân bò có mái chuồng khác che ở mép dưới bên phải: mép phải đo bằng cách chiếu thẳng hình lên màn, dò từ trái sang (tranh/do_san.py), thân bị mái che quá hai phần mười là thôi, không đứng */
const DAY_ = .95, mepSau = (C, x) => C.z + tron(-1.0, .5, kep(((x - C.x) * C.p + 2.2) / .5, 0, 1));
const mepTrai = (C, w) => C.x - C.w + max(.8, w * .5 + .15), mepPhai = (C, w) => C.x + C.w - max(.8, w * .5 + .15);   /* con to đứng xa rào hơn, mình không lấn ra ngoài rào */
const mepSan = (C, z, w = 1) => { const d = z - C.z; return C.k === 'hen' && d > 1.4 ? C.x + 1.0 - (d - 1.6) : C.k === 'cow' && d > 1.12 ? C.x + .35 - (d - 1.45) : mepPhai(C, w); };
const cachDan = (C, r, x, z) => { let e = 9; for (const o of C.con) if (o !== r) { const [a, b] = o.dich || [o.g.x, o.g.z]; e = min(e, hypot(x - a, (z - b) * 1.6) - (o.W + r.W) * .4); } return e; };   /* còn hở bao nhiêu tới con gần nhất, âm là chồm lên nhau */
/* bốc thử nhiều chỗ, lấy chỗ hở với các con khác, trong những chỗ đủ hở thì ưu tiên chỗ gần: sân đỡ dồn một góc, không con nào đứng che con nào */
function choThoang(C, r, di) {   /* di: đang chọn chỗ để đi tới, ưu tiên chỗ cách chừng hai bước rưỡi cho con thú đi được một quãng ra hồn */
  const p = C.p, x0 = mepTrai(C, r.W), x1 = mepPhai(C, r.W);
  let t = [x0, C.z + 1.2], d = -99;
  for (let i = 0; i < 30; i++) { let x = rnd(x0, x1), z = C.z + rnd(.5, C.h - DAY_); if (i % 5 === 0) { x = p > 0 ? rnd(x0, C.x - 2) : rnd(C.x + 2, x1); z = C.z + rnd(-1, .5); }   /* cứ năm lần thử thì một lần thử khoảng trống bên cổng */
    if (x > mepSan(C, z, r.W) || x < x0 || z < mepSau(C, x)) continue; const l = hypot(x - r.g.x, z - r.g.z), e = min(cachDan(C, r, x, z), C.k === 'cow' ? 1.1 : .75) * 2 - l * .05 - (di ? max(0, 1.8 - l) * .4 : 0) + rnd(0, .2); if (e > d) { d = e; t = [x, z]; } }
  return t;
}
/* Một bước của con đang đi: nhắm thẳng chỗ định tới, gặp con khác chắn trước mặt thì lách sang bên. Trả 1 = tới nơi, 2 = lách mãi không gần thêm thì dừng luôn tại đó, 0 = còn đi.
   Bản cũ cho cả đàn đẩy nhau: chuồng bò đủ năm con là khoá cứng, chân bước hoài mà thân đứng yên; con đang đứng, đang ngủ còn bị đẩy trượt đi */
function diDan(C, r, v, dt) {
  const p = r.g, tx = r.dich[0] - p.x, tz = r.dich[1] - p.z, l = hypot(tx, tz); if (l < .1) return 1;
  if (l < r.gan - .03) { r.gan = l; r.ket = 0; } else if ((r.ket += dt) > .9) return 2;
  const ux = tx / l, uz = tz / l; let nx = ux, nz = uz;
  for (const q of C.con) if (q !== r) { const ex = q.g.x - p.x, ez = q.g.z - p.z, d = hypot(ex, ez * 1.6), xa = (r.W + q.W) * .4; if (d < xa && d < l + .2 && ex * ux + ez * uz > 0) { const m = (xa - d) / xa * 1.8 * (ux * ez - uz * ex > 0 ? 1 : -1); nx += uz * m; nz -= ux * m; } }
  const n = min(l, v * dt) / (hypot(nx, nz) || 1); if (C === BOV) { p.x = kep(p.x + nx * n, BAI[0], BAI[2]); p.z = kep(p.z + nz * n, BAI[1], BAI[3]); } else { const x0 = mepTrai(C, r.W); let x = kep(p.x + nx * n, x0 - .05, max(x0, mepPhai(C, r.W))), z = kep(p.z + nz * n, mepSau(C, x), C.z + C.h - DAY_);
    if (x > mepSan(C, z, r.W)) { if (z > p.z) z = max(p.z, mepSau(C, x)); if (x > mepSan(C, z, r.W)) x = max(x0, mepSan(C, z, r.W), min(p.x, x)); }   /* không chui ra sau mái chuồng phía dưới: đi ngang dọc mép mái trước, tới chỗ trống mới đi xuống */
    p.x = x; p.z = z; }
  if (abs(tx) > .12) p.lat = tx < 0; return 0;
}
/* NHỊP SINH HOẠT (chủ 24/12/2026: "hoạt động của động vật giãn ra đi, ví dụ đi 3s nằm 5s ăn 1s"). Trước đó con nào cũng đổi dáng lia lịa.
   Giờ mỗi con làm trọn một việc rồi mới sang việc khác: đi chừng 3 giây, tới nơi cúi ăn chừng 1 giây hoặc đứng ngó, nằm chừng 5 giây, dậy đứng một nhịp rồi lại đi.
   Quãng đường dài ngắn khác nhau thì đi nhanh chậm khác nhau để lúc nào cũng chừng 3 giây. Mỗi con lệch giờ nhau. r.ke là những việc còn lại trước khi đi tiếp */
const GIOTHU = { an: [.9, 1.3], dung: [.7, 1.4], ngu: [4.6, 5.8] }, NHANHTHU = { hen: 1.15, duck: 1.05, deer: .95 }, MANGXA = { hen: 1.04 };   /* gà mới cúi mổ vươn đầu ra xa: đứng xa máng hơn cho hai con khỏi cụng đầu */
const viecThu = (r, k) => { r.viec = k; r.cho = rnd(...GIOTHU[k]); if (k === 'dung' && COVO[r.ten] && random() < COVO[r.ten]) { r.vo = rnd(.8, 1.2); r.cho = r.vo + rnd(.4, .8); } };
/* đi tiếp tới một chỗ; r.con là số giây đi còn lại của lượt này. Sân chật nên chỗ tới thường gần, tới nơi mà chưa đi đủ thì đi luôn sang chỗ khác, khỏi thành đi vài bước lại dừng */
const nhamThu = (C, r, nhanh, dich) => { r.dich = dich || choThoang(C, r, 1); r.v = kep(hypot(r.dich[0] - r.g.x, r.dich[1] - r.g.z) / max(.9, r.con), nhanh * .5, nhanh); r.gan = 99; r.ket = 0; };
function danTick(dt) {
  for (const k in CHUONG) { const C = CHUONG[k], nhanh = NHANHTHU[k] || .8; C.mang.mo = C.day.visible ? 0 : -.45; for (const r of C.con) { let v = 0;
    if (r.dich) { v = r.v; r.con -= dt; const xong = diDan(C, r, v, dt); if (xong && !r.vean && r.con > .8 && (r.doan = (r.doan || 0) + 1) < 4) nhamThu(C, r, nhanh); else if (xong) { r.doan = 0; r.dich = null; v = 0; r.vean = xong === 1 && r.vean; if (r.vean) r.g.lat = r.ben > 0;
      r.ke = r.vean ? ['an', 'dung', 'an'] : cachDan(C, r, r.g.x, r.g.z) < -r.W * .3 ? ['dung'] : [k !== 'pig' && random() < .6 ? 'an' : 'dung', 'ngu', 'dung']; viecThu(r, r.ke.shift()); } }   /* dừng ở chỗ chật thì chỉ đứng một chút rồi tìm chỗ khác. Hình heo ăn có vẽ nắm thóc nên heo chỉ ăn ở máng */
    else if ((r.cho -= dt) < 0) { if (r.ke.length) viecThu(r, r.ke.shift()); else { const an = C.con.filter(q => q !== r && q.vean); r.vean = !r.vean && C.day.visible && an.length < 2 && random() < .45; r.ben = an[0] ? -an[0].ben : random() < .5 ? -1 : 1;   /* mỗi lúc nhiều nhất hai con ra máng, đứng hai đầu máng và quay mặt vào nhau, sân không chen chúc */
      r.con = rnd(2.7, 3.3); nhamThu(C, r, nhanh, r.vean ? [max(mepTrai(C, r.W), C.x + C.le + r.ben * (MANGXA[k] || .55 + r.W * .22)), C.z + .66 + rnd(-.05, .1)] : 0); } }
    const yen = !v; r.an = yen && r.viec === 'an'; r.ngu = yen && r.viec === 'ngu'; cuDong(r, dt, v); } }
}
export function conVui(k) { for (const r of CHUONG[k].con) { if (!r.dich) { r.viec = 'dung'; r.cho = rnd(1.4, 2.2); if (COVO[r.ten]) r.vo = rnd(.9, 1.3); } nay(r.g, .25); hat('tim', r.g.x, 1.3, r.g.z, 2); } }

/* ---------- BÒ VÀNG THẢ NGOÀI BÃI CỎ (đợt 29, chủ 24/12/2026: "bò vàng em thả ở bãi nào rộng rộng cho nó đi lại đi") ----------
   Bãi cỏ đông nam, dưới con đường ngang, từ chân chuồng heo ra tới gốc đa. Hai con bò với một con bê, là cảnh của làng: không cho ăn, không ra sữa, không tính vào chuồng.
   Cả đàn có một chỗ gặm chung (BOV.x, BOV.z), cứ chừng mười giây nhích thêm một quãng, tới mép bãi thì vòng lại, nên cả đàn thong thả đi hết bãi. Nhịp của từng con giống thú trong chuồng: đi chừng 3 giây, gặm chừng 1 giây rưỡi,
   nằm chừng 5 giây (có lúc ngủ), dậy đứng ngó rồi đi tiếp. Bê đi lạc xa mẹ thì rảo bước chạy theo. Chân bước là hình vẽ (vang_n0..n3, bcon_n0..n3), thân không nhún */
const BAI = [17.3, 14.4, 42, 20.1], BOV = { k: 'bai', con: [], can: [], x: 23, z: 16.6, doi: 8, huong: 1, soat: 0 };
/* chỗ bò đứng được: trong bãi, ngoài sân đình, không trúng cây hay món đồ người chơi bày. Dưới chân toàn cỏ hoa tự mọc thì cứ đi */
const baiTrong = (x, z, w) => x > BAI[0] && x < BAI[2] && z > BAI[1] && z < (x < 17.6 ? 18 : BAI[3]) && !BOV.can.some(c => x > c[0] - w * .45 && x < c[1] + w * .45 && z > c[2] - .25 && z < c[3] + .5);
const soatBai = () => { BOV.can = VAT.filter(v => !v.bv && !v.tn && !v.rg && v.visible && v.x > BAI[0] - 4 && v.x < BAI[2] + 4 && v.z > BAI[1] - 1.5 && v.z < BAI[3] + 3).map(chanV); };
const duongTrong = (r, x, z) => { const p = r.g, n = Math.ceil(hypot(x - p.x, z - p.z) / .4), ket = !baiTrong(p.x, p.z, r.W); for (let i = 1; i <= n; i++) { const k = i / n; if (!baiTrong(tron(p.x, x, k), tron(p.z, z, k), r.W) && !(ket && k < .6)) return false; } return true; };   /* ket: người chơi vừa đặt đồ đè lên chỗ bò đang đứng, cho nó bước ra */
/* tìm chỗ trống quanh (x, z). Hình chỉ vẽ nhìn ngang nên không chọn hướng đi dọc; đang quay mặt bên nào thì ưu tiên đi tiếp bên đó */
function timBai(r, x, z, gan, xa) { const p = r.g; let t = null, d = -99; for (let i = 0; i < 32; i++) { const a = rnd(0, 6.28), l = rnd(gan, xa), X = x + cos(a) * l, Z = z + sin(a) * l * .5, dx = abs(X - p.x); if (dx < .5 || abs(Z - p.z) > dx * .55 || !baiTrong(X, Z, r.W) || !duongTrong(r, X, Z)) continue; const e = min(cachDan(BOV, r, X, Z), .5) + rnd(0, .25) + ((X < p.x) === p.lat ? .2 : 0); if (e > d) { d = e; t = [X, Z]; } } return t; }
const diBai = (r, t, v) => { if (!t) { r.viec = 'dung'; r.cho = rnd(.8, 1.6); return; } r.dich = t; r.v = v || kep(hypot(t[0] - r.g.x, t[1] - r.g.z) / rnd(2.7, 3.3), .5, .95); r.gan = 99; r.ket = 0; };
/* việc kế tiếp của một con đang ở yên */
const GIOBO = { an: [1.2, 1.9], dung: [.8, 1.6], nam: [4.6, 6], ngu: [4.6, 6] }, viecKe = (r, k) => { r.viec = k; r.cho = rnd(...GIOBO[k]); };
function viecBo(r) {
  const p = r.g, me = BOV.con[0];
  if (r.ten === 'bcon' && hypot(me.g.x - p.x, me.g.z - p.z) > 3.8) { r.ke = []; return diBai(r, timBai(r, ...(me.dich || [me.g.x, me.g.z]), 1.2, 2.4), 1.15); }
  if (r.ke.length) return viecKe(r, r.ke.shift());
  const xa = hypot(BOV.x - p.x, BOV.z - p.z) > 3.4; diBai(r, xa ? timBai(r, p.x + kep(BOV.x - p.x, -2.6, 2.6), p.z + kep(BOV.z - p.z, -1.3, 1.3), 0, 1) || timBai(r, p.x, p.z, 1.6, 2.9) : timBai(r, p.x, p.z, 1.6, 2.9));
}
function bovTick(dt) {
  const D = BOV.con; if (!D.length) return;
  if ((BOV.soat -= dt) < 0) { BOV.soat = 2; soatBai(); for (const r of D) if (!r.dich && !baiTrong(r.g.x, r.g.z, r.W)) { r.viec = 'dung'; diBai(r, timBai(r, r.g.x, r.g.z, 1.2, 5), .9); } }
  if ((BOV.doi -= dt) < 0) { BOV.doi = rnd(9, 13); if (random() < .1) BOV.huong *= -1; for (let i = 0; i < 12; i++) { const x = BOV.x + BOV.huong * rnd(2, 3.4), z = kep(BOV.z + rnd(-1.6, 1.6), BAI[1] + .9, BAI[3] - .9); if (x < BAI[0] + 1.6 || x > BAI[2] - 1.6) { BOV.huong *= -1; continue; } if (baiTrong(x, z, 2.2)) { BOV.x = x; BOV.z = z; break; } } }
  for (const r of D) { let v = 0;
    if (r.nhin > 0) r.nhin -= dt;
    else if (r.dich) { v = r.v; if (diDan(BOV, r, v, dt)) { r.dich = null; v = 0; const nam = random() < .3 ? 'ngu' : 'nam'; r.ke = random() < .3 ? ['dung', 'an', 'dung'] : ['an', nam, 'dung']; viecKe(r, r.ke.shift()); } }
    else if ((r.cho -= dt) < 0) viecBo(r);
    const yen = !v && !(r.nhin > 0); r.an = yen && r.viec === 'an'; r.nam = yen && r.viec === 'nam'; r.ngu = yen && r.viec === 'ngu'; cuDong(r, dt, v); }
}
/* chạm vào bò: đang đi hay gặm thì đứng lại nhìn, đang ngủ thì mở mắt, thả mấy trái tim */
export function bovVui(i) { const r = BOV.con[i]; if (!r) return; if (r.viec === 'ngu' && !r.dich) { r.viec = 'nam'; r.cho = rnd(2, 3); } else if (r.dich || r.viec !== 'nam') r.nhin = 1.8; nay(r.g, .2); hat('tim', r.g.x, cao(r.g) * .9, r.g.z, 3); }
export const choBo = () => { const D = BOV.con; return D.length ? [(D[0].g.x + D[1].g.x) / 2, (D[0].g.z + D[1].g.z) / 2] : [BOV.x, BOV.z]; };
/* hình nằm riêng một dải của tấm thứ ba, nạp sau khi đã vào làng cho khỏi chậm lúc mở game; rớt mạng thì thử lại */
function thaBo(lan = 0) { napBo('bovang').then(() => { if (BOV.con.length) return; if (!BOCO.bovang) return lan < 4 && setTimeout(thaBo, 15000, lan + 1); [['vang', 2.05, 19.0, 16.4], ['vang', 1.9, 22.8, 17.2], ['bcon', 1.38, 20.8, 17.5]].forEach(([ten, w, x, z], i) => { const r = nv(vat(ten + '_dung', x, z, w, { chan: .05, lat: i === 1, bv: 1, bam: { t: 'bovang', i } }), ten); Object.assign(r, { viec: i === 2 ? 'nam' : i ? 'dung' : 'an', cho: 1 + i * 1.7, ke: [], nhin: 0 }); BOV.con.push(r); }); soatBai(); }); }

/* ---------- chuyển động nảy ---------- */
const NAY = []; export function nay(g, m = .2) { const c = NAY.find(a => a.g === g); if (c) { c.t = 0; return; } NAY.push({ g, t: 0, m }); }
function nayTick(dt) { for (let i = NAY.length; i--;) { const a = NAY[i]; a.t += dt; const u = a.t / .55; if (u >= 1) { a.g.nx = a.g.ny = 1; a.g.chop = 0; NAY.splice(i, 1); } else { const s = sin(u * PI * 3) * (1 - u) * a.m; a.g.nx = 1 - s * .7; a.g.ny = 1 + s; a.g.chop = max(0, .25 - u) * .8; } } }
/* ---------- vườn ---------- */
const NONC = { bellpepper: 'pumpkin', yam: 'potato', lotus: 'grape', orange: 'cay', blueberry: 'cay', chestnut: 'cay', peanut: 'cay', rose: 'potato', truffle: 'potato', mai: 'cay', dao: 'cay', quat: 'cay' }, RONGC = { corn: 1.9, orange: 2.0, blueberry: 2.0, chestnut: 2.0, peanut: 2.0, olive: 2.05, ginger: 1.75, grape: 1.75, lotus: 1.8, potato: 1.95 };
/* phần nào của hình (tính từ đáy lên) nằm đúng giữa ô: ụ đất, gốc cây; cây thấp bè thì lấy giữa khối. Gốc đứng một chỗ từ lúc nảy mầm tới lúc chín */
const GIUA = { mam: .24, n_carrot: .08, n_cay: .07, n_corn: .1, n_ginger: .05, n_grape: .08, n_potato: .12, n_olive: .1, n_pumpkin: .24, n_strawberry: .34, q_blueberry: .13, q_ginger: .13, q_lotus: .11, q_olive: .1, q_orange: .13, q_potato: .2, q_quat: .13, q_yam: .16, q_chestnut: .11, q_strawberry: .42, q_corn: .12, q_carrot: .18, q_grape: .1, q_peanut: .13, q_pumpkin: .38, q_mai: .14, q_dao: .14, q_bellpepper: .36, q_rose: .38, q_truffle: .4 };
export function veO(o, st) {   /* st = trạng thái luật */
  veBan(o, st);
  const kh = st.s === 'khoa', gd = st.s === 'ripe' ? 3 : st.s === 'grow' ? (st.prog < .3 ? 1 : 2) : 0, ma = kh ? 'k' : (st.c || '') + gd; o.st = st; o.g.ten = kh ? 'o_co' : 'dat' + min(5, st.dat || 0) + (st.s === 'grow' && st.w > 0 ? 'u' : ''); o.g.lat = kh && o.i % 3 === 1; o.g.al = !kh || o.i === mo1 ? 1 : .5; o.g.mo = kh ? -.10 : 0;
  const c = o.c, W = (RONGC[st.c] || 1.98) * KCAY; if (gd === 1) { c.w = tron(.62, .95, st.prog / .3) * KCAY; } else if (gd === 2) c.w = W * tron(.55, .92, (st.prog - .3) / .7); else if (gd === 3) c.w = W;
  if (gd) { c.ten = gd === 1 ? 'mam' : gd === 2 ? 'n_' + (NONC[st.c] || st.c) : 'q_' + st.c; c.z = o.z + c.w * HINH[c.ten][3] / HINH[c.ten][2] * ((GIUA[c.ten] ?? .13) - c.chan) / S2; }
  if (ma === o.ma) return false; const cu = o.ma; o.ma = ma; c.visible = gd > 0; if (!gd) return cu !== ''; c.lay = gd === 3 ? .019 : .033;   /* đợt 29 (chủ: "cho cây trồng đung đưa mạnh thêm chút"): trước .012 và .022 */ if (cu) nay(c, .3); return true;
}
export const caoO = o => o.c.visible ? max(1.1, cao(o.c) * .74) : 1.1;
let mo1 = -1; export function datBien(i) { if (mo1 !== i) { mo1 = i; O.forEach(o => { o.g.al = o.ma !== 'k' || o.i === i ? 1 : .5; }); } O.forEach(o => { o.g.bam = { t: o.i === i ? 'mo' : 'o', i: o.i }; if (o.i >= 24) o.g.visible = (o.ma !== 'k' || o.i === i) && (o.i < 30 ? cot5 : hang7); /* cột thứ năm, hàng thứ bảy: chỉ hiện ô đã có và ô sắp mở, và chỉ khi vườn đã nới ra tới đó */ }); /* gắn chạm TRƯỚC khi thoát: vườn đủ ô không còn biển mở đất nhưng luống vẫn phải chạm được */ if (i >= SOO) { bienO.visible = false; return; } bienO.visible = true; bienO.bam.i = i;
  if (i >= 30 ? !hang7 : i >= 24 && !cot5) { bienO.x = (cot5 ? 2.5 : 2) * PX - .5; bienO.z = RAOTRUOC - 1.55; return; }   /* ô sắp mở nằm ở cột hay hàng chưa nới (vườn vừa đủ 24 hoặc 30 ô): chỉ cắm tấm biển ở góc vườn, chạm biển vẫn mở bảng mua đất */
  const [x, z] = viO(i); bienO.x = x; bienO.z = z + .3; }
/* bong bóng nổi trên vườn/chuồng */
const TEX = {}, tai = new THREE.ImageLoader();
function texBong(ten) { if (TEX[ten]) return TEX[ten]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const ve1 = im => { g.clearRect(0, 0, 128, 128); g.shadowColor = '#1a5b7a55'; g.shadowBlur = 8; g.shadowOffsetY = 4; g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 56, 46, 0, 7); g.fill(); g.beginPath(); g.moveTo(48, 92); g.lineTo(64, 118); g.lineTo(80, 92); g.fill(); g.shadowColor = 'transparent'; if (im) g.drawImage(im, 28, 20, 72, 72); t.needsUpdate = true; }; tai.load(duong(`${DUONGTRANH}icon/${ten}.webp`), ve1, undefined, () => ve1()); return TEX[ten] = t; }
export function bong(chu, ten, x, y, z, k = 1.05) { let s = chu.bong; if (!ten) { if (s) s.visible = false; chu.bt = ''; return; } if (!s) { s = chu.bong = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true, sizeAttenuation: true })); s.renderOrder = 9; noi.add(s); s.userData.p = random() * 6; s.userData.chu = chu; BONG.push(s); } s.visible = true; if (chu.bt !== ten) { chu.bt = ten; s.material.map = texBong(ten); s.material.needsUpdate = true; } s.userData.y = y; s.position.set(x, y, z); s.scale.setScalar(k); }
const BONG = [];
/* ---------- BÁC NÔNG DÂN ĐƯỢC THUÊ BIẾT NÓI ----------
   đợt 29 (chủ: "trên đầu bác nông dân được thuê cũng có bong bóng nói chuyện cho người chơi biết mà click vào").
   Trên đầu bác luôn có bóng nhỏ ba chấm nhấp nhô đi theo; lâu lâu bác nói một câu thì bóng mở thành bóng chữ. Câu do main.js đưa vào (congNoi), trả '' là lúc này đừng nói.
   Bóng chữ giữ cỡ theo điểm ảnh trên màn, không theo độ xa máy quay, nên ở điện thoại vẫn đọc được. Chạm bóng nào cũng như chạm bác: mở bảng Nhân công */
const BCONG = { bamB: { t: 'nhancong' } }, NOI = { s: null, t: -1, hen: 5, w: 0, h: 0, f: .5 }; let cauCong = null; export const congNoi = f => { cauCong = f; };
function bongCham(i) { const ten = 'cham3_' + i; if (TEX[ten]) return ten; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.shadowColor = '#1a5b7a55'; g.shadowBlur = 8; g.shadowOffsetY = 4; g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 56, 46, 0, 7); g.fill(); g.beginPath(); g.moveTo(48, 92); g.lineTo(64, 118); g.lineTo(80, 92); g.fill(); g.shadowColor = 'transparent';
  for (let j = 0; j < 3; j++) { const x = 40 + j * 24, y = 57 - (j === i ? 9 : 0), d = g.createRadialGradient(x - 3, y - 4, 1, x, y, 10.5); d.addColorStop(0, '#f6a75f'); d.addColorStop(1, '#c8662a'); g.fillStyle = d; g.beginPath(); g.arc(x, y, 9.6, 0, 7); g.fill(); } const t = TEX[ten] = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return ten; }
function veCau(chu, X) {   /* vẽ bóng chữ, nét gấp ba cho khỏi nhoè; câu dài thì xuống dòng cho bóng gọn */
  if (!NOI.s) { NOI.c = document.createElement('canvas'); NOI.s = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); NOI.s.renderOrder = 10; noi.add(NOI.s); }
  const c = NOI.c, g = c.getContext('2d'), k = 3, co = 15, dong = 20, font = `800 ${co}px ${PHONG}`; g.font = font; const roi = [], toi = min(230, innerWidth - 60); let d = ''; for (const t of chu.split(' ')) { const u = d ? d + ' ' + t : t; if (d && g.measureText(u).width > toi) { roi.push(d); d = t; } else d = u; } roi.push(d);
  const w = Math.ceil(max(...roi.map(t => g.measureText(t).width))) + 28, h = roi.length * dong + 18, W = w + 12, H = h + 22; NOI.w = W; NOI.h = H; const x0 = kep(X - W * .5, 6, max(6, innerWidth - W - 6)); NOI.f = kep((X - x0) / W, 28 / W, 1 - 28 / W);
  c.width = W * k; c.height = H * k; g.scale(k, k); const tx = NOI.f * W; g.shadowColor = '#1a5b7a55'; g.shadowBlur = 7 * k; g.shadowOffsetY = 2 * k; g.fillStyle = '#fffdf6'; g.beginPath(); g.moveTo(6 + 15, 5); g.arcTo(6 + w, 5, 6 + w, 5 + h, 15); g.arcTo(6 + w, 5 + h, tx, 5 + h, 15); g.lineTo(tx + 9, 5 + h); g.lineTo(tx, H - 5); g.lineTo(tx - 9, 5 + h); g.arcTo(6, 5 + h, 6, 5, 15); g.arcTo(6, 5, 6 + w, 5, 15); g.closePath(); g.fill(); g.shadowColor = 'transparent';
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5b3a1e'; roi.forEach((t, i) => g.fillText(t, 6 + w / 2, 5 + 9 + dong * (i + .5) + .5));
  const m = NOI.s.material; m.map && m.map.dispose(); m.map = new THREE.CanvasTexture(c); m.map.colorSpace = THREE.SRGBColorSpace; m.needsUpdate = true; NOI.s.center.set(NOI.f, 5 / H);
}
function noiTick(dt) {
  const g = cong.g, co = g.visible && cauCong; if (!co) { bong(BCONG, ''); if (NOI.s) NOI.s.visible = false; NOI.t = -1; NOI.hen = 5; return; }
  const h = 2.25, y = h * LEN[1], z = g.z + h * LEN[2], [X, Y] = chieu(g.x, y, z);
  if (NOI.t < 0 && (NOI.hen -= dt) < 0) { const thay = X > 12 && X < innerWidth - 12 && Y > 150 && Y < innerHeight - 120 && !(hang7 && g.z > RAOTRUOC),   /* vườn bảy hàng mà bác đứng rào trước thì bóng chữ sẽ đè lên hàng luống cuối: chỉ để bóng ba chấm */ chu = thay ? cauCong() : ''; NOI.hen = chu ? rnd(34, 55) : 4; if (chu) { veCau(chu, X); NOI.t = 0; NOI.d = 3 + chu.length * .045; } }
  if (NOI.t >= 0 && ((NOI.t += dt) > NOI.d || !cauCong(1))) NOI.t = -1;   /* đang nói mà người chơi mở bảng, mở khay thì bác thôi */
  const dangNoi = NOI.t >= 0; if (NOI.s) NOI.s.visible = dangNoi; if (!dangNoi) { const i = floor(T * 3.4) % 6; return bong(BCONG, bongCham(i < 3 ? i : 3), g.x, y + .46, z, 1.12); } bong(BCONG, '');
  const px = abs(chieu(g.x + 1, y, z)[0] - X) || 1, u = min(1, NOI.t / .22), k = (u < 1 ? .55 + .45 * (1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2) : 1) / px; NOI.s.position.set(g.x, y + sin(T * 2.4) * .04, z); NOI.s.scale.set(NOI.w * k, NOI.h * k, 1); NOI.s.material.opacity = min(1, (NOI.d - NOI.t) / .25);
}
const noiTrung = (x, y) => { if (!NOI.s || !NOI.s.visible) return false; const p = NOI.s.position, [X, Y] = chieu(p.x, p.y, p.z), x0 = X - NOI.f * NOI.w; return x > x0 && x < x0 + NOI.w && y > Y - NOI.h && y < Y + 4; };
/* ---------- hạt bay ---------- */
const HAT = [], bt = { la: ['h_la'], dat: ['h_dat'], nuoc: ['p_giot'], xu: ['h_xu'], tim: ['h_tim'], sao: ['h_sao'], phao: ['h_p1', 'h_p2', 'h_p3', 'h_p4', 'h_sao'], khoi: ['h_khoi'], gach: ['h_gach', 'h_go', 'h_gach'], phan: ['p_hat', 'p_hat', 'p_hat', 'p_la'] };
export function hat(loai, x, y, z, n = 10) { const nhe2 = loai === 'tim' || loai === 'khoi'; for (let i = 0; i < n && HAT.length < 260; i++) { const a = random() * 6.28, v = rnd(.6, 2.2) * (loai === 'phao' ? 2 : 1); HAT.push({ x: x + rnd(-.3, .3), y, z: z + rnd(-.3, .3), vx: cos(a) * v * (nhe2 ? .3 : 1), vy: nhe2 ? rnd(.8, 1.6) : loai === 'nuoc' || loai === 'phan' ? -rnd(.2, 1.2) : rnd(2.2, 4.6) * (loai === 'phao' ? 1.6 : 1), vz: sin(a) * v * (nhe2 ? .3 : 1), g: nhe2 ? -.2 : loai === 'sao' ? 4 : 9, t: 0, d: rnd(.5, 1) * (loai === 'phao' ? 2 : loai === 'sao' ? 1.3 : 1), k: rnd(.18, .36) * (loai === 'phan' ? .62 : 1) * (loai === 'khoi' ? 3 : loai === 'sao' ? 1.6 : 1), q: rnd(0, 6), vq: rnd(-6, 6), ten: bt[loai][random() * bt[loai].length | 0], add: loai === 'sao' ? .85 : 0, al: loai === 'khoi' ? .6 : 1 }); } }
function hatTick(dt) { for (let i = HAT.length; i--;) { const h = HAT[i]; h.t += dt; if (h.t > h.d) { HAT.splice(i, 1); continue; } h.vy -= h.g * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt; if (h.y < .1 && h.vy < 0) { h.y = .1; h.vy *= -.35; h.vx *= .6; h.vz *= .6; } h.q += h.vq * dt; } }
/* cánh đào rơi, đốm nắng, bướm: bay quanh chỗ đang nhìn */
export const TROIDO = { tet: 0, tay: 0 };   /* đủ bộ Tết: hoa mai, hoa đào bay; đủ bộ miền Tây: đom đóm */
const TROI = []; for (let i = 0; i < 27; i++) TROI.push({ i, l: i < 6 ? 'h_hoa' : i < 9 ? 'h_la' : 'quang', x: random(), y: random(), z: random(), p: random() * 9, v: rnd(.5, 1), k: i < 9 ? rnd(.16, .28) : rnd(.10, .30) });
const BUOM = []; for (let i = 0; i < 4; i++) BUOM.push({ ten: 'buom' + (1 + i), p: rnd(0, 9), x: [-7, 6, -2, 9][i], z: [-1, 3, 8, -4][i], r: rnd(2.2, 3.6), v: rnd(.2, .32), k: rnd(.62, .78), q: 0 });
/* bướm nhìn từ trên: hai cánh là hai nửa hình gập quanh thân; vỗ vài nhịp rồi lượn; đầu quay theo hướng bay, có bóng dưới đất */
function buomVe(b, xoay) {
  const cho = t => { const a = t * b.v + b.p; return [b.x + cos(a) * b.r + sin(a * 2.7) * .7, b.z + sin(a * 1.4) * b.r * .8 + cos(a * 3.1) * .4]; }, [x, z] = cho(T), [x2, z2] = cho(T + .25), { atan2 } = Math;
  const dich = atan2(-(x2 - x), -(z2 - z)); b.q += atan2(sin(dich - b.q), cos(dich - b.q)) * .06; const luon = kep(sin(T * .9 + b.p * 3) * 2.2 + .9, 0, 1), nh = T * 15 + b.p * 5, mo = .92 - (.5 + .5 * sin(nh)) * .72 * luon, y = 1.25 + sin(T * 1.1 + b.p) * .35 + cos(nh) * .05 * luon;
  const [X, Y, w, h] = HINH[b.ten], W = b.k, H = W * h / w, ng = (1 - mo) * .4; for (const d of [-1, 1]) { const q = b.q - d * ng * .5, r = d * W * .25 * mo; xoay(b.ten, x + cos(q) * r, y + sin(q) * r * LEN[1], z + sin(q) * r * LEN[2], W * .5 * mo, H, q, 0, 1, [d < 0 ? X : X + w / 2, Y, w / 2, h]); }
  const r = W * .55 * (.5 + .5 * mo); LOP.ghi(LOP.bong, x + .5, 0, z + .55 + r * .24, 0, r, 0, 0, .4, 0, 0, -r * .48, 1, HINH.chan, false, 0, 0, 0, 0);
}
const XOAY = (ten, x, y, z, w, h, q, add, al, o, lat) => { const g = LOP.ghi, D = LOP.dung, C1 = LEN[1], C2 = LEN[2], c = cos(q), s = sin(q); g(D, x + s * h * .5, y - c * h * .5 * C1, z - c * h * .5 * C2, add, c * w, s * w * C1, s * w * C2, al, -s * h, c * h * C1, c * h * C2, 1, o || HINH[ten], !!lat, 0, 0, 0, 0); };
/* ánh sáng quanh tượng: cấp 2 ửng nhẹ, cấp 3 thêm đốm lấp lánh, cấp 4 có vầng hào quang toả và cột sáng mảnh. Thưa và nhỏ, không che mất pho tượng */
function tuongSau(v, xoay) { if (v.l < 2 || v.dangXay) return; const H = cao(v), W = v.w, t = T + v.x, th = .5 + .5 * sin(t * 1.3), dat = (q, w, h, ten, al) => { const y = (q - v.chan) * H; xoay(ten, v.x, y * LEN[1], v.z + y * LEN[2], w, h, 0, 1, al); };
  dat(.60, W * (1.75 + .08 * th), H * 1.35, 'quang', [0, 0, .20, .34, .55][v.l] * (.8 + .2 * th)); if (v.l > 3 && !v.i) dat(.86, W * .95, H * 1.55, 'cotsang', .20 + .08 * th); }
function tuongVe(xoay) { for (const v of TUONGV) { if (!v.visible || v.l < 3 || v.dangXay) continue; const H = cao(v), W = v.w, t = T + v.x;
  for (let i = 0, n = (v.l - 2) * 3; i < n; i++) { const p = t * .55 + i * 1.7, j = floor(p), a = sin((p - j) * PI) ** 3, u = sin(j * 7.3 + i * 4.1) * .46, q = .12 + .8 * abs(sin(j * 3.7 + i * 2.3)), yy = q * H; if (a > .03) xoay('h_sao', v.x + u * W, yy * LEN[1], v.z + yy * LEN[2] + .1, .34 * a, .34 * a, 0, 1, a * .9); } } }
/* ---------- PHÁO HOA (đợt 5, 23/12/2026): quả pháo rít lên trời rồi nở thành chùm tia nhiều màu, tia rơi chậm và lấp lánh trước khi tắt. Trời tối dần cho pháo nổi (demToi).
   banPhao(x, z): bắn một quả từ mặt đất tại (x, z). kieu: 0 cầu tròn, 1 hai lớp, 2 liễu rủ, 3 trái tim ---------- */
const PHAO = [], TIA = [], MAUP = [['h_p1', 'h_sao'], ['h_p2', 'h_sao'], ['h_p3', 'h_sao'], ['h_p4', 'h_p2'], ['h_p1', 'h_p3'], ['h_tim', 'h_p1']]; let demK = 0, demDich = 0;
export const demToi = k => { demDich = k; }, phaoDang = () => PHAO.length + TIA.length;
/* hội pháo hoa: bật thì trời tối dần, pháo tự bắn liên hồi trong khung đang nhìn (màn dọc hay ngang đều lọt). Tắt thì trời sáng lại */
let hoiBat = false, hoiCho = 0; export const phaoHoi = b => { hoiBat = !!b; demDich = b ? 1 : 0; };
const nuaNgang = () => { const [a] = chieu(Q.x, 6, Q.z + 4), [b] = chieu(Q.x + 1, 6, Q.z + 4); return KV.w / 2 / max(1, b - a); };
export function banPhao(x, z, o = {}) { if (PHAO.length > 7) return; PHAO.push({ x, z, y: .2, cao: o.cao || rnd(5.5, 8.5), t: 0, d: rnd(.8, 1.05), mau: o.mau ?? floor(random() * 5), lx: rnd(-.7, .7), kieu: o.kieu ?? [0, 0, 1, 1, 2, 3][floor(random() * 6)] }); nghe.keu('phaoLen'); }
function phaoNo(p) { const n = MUC.v > 1 ? 60 : MUC.v ? 42 : 26, [m1, m2] = MAUP[p.kieu === 3 ? 5 : p.mau], x = p.x + p.lx, y = p.cao, z = p.z; nghe.keu('phaoNo'); TIA.push({ x, y, z, vx: 0, vy: 0, vz: 0, g: 0, t: 0, d: .34, k: 4.4, lon: 1.8, ten: 'quang', add: 1, al: 1.8 });
  for (let i = 0; i < n; i++) { let a = i / n * 6.283 + rnd(-.06, .06), dx = cos(a), dy = sin(a), v = rnd(6.6, 7.4); if (p.kieu === 3) { const t = i / n * 6.283; dx = 16 * sin(t) ** 3 / 16; dy = (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 16; v = 6.2; } else { const e = rnd(.35, 1); dx *= e; dy *= e; }   /* e: chiếu khối cầu lên mặt phẳng nhìn */
    TIA.push({ x, y, z: z + rnd(-.4, .4), vx: dx * v, vy: dy * v + (p.kieu === 2 ? 1.2 : .4), vz: 0, g: p.kieu === 2 ? 3.4 : 1.5, can: p.kieu === 2 ? 1.0 : 1.7, t: 0, d: rnd(1.25, 1.75) * (p.kieu === 2 ? 1.35 : 1), k: rnd(.40, .56), ten: m1, add: 1, al: 2.6, q: rnd(0, 6), nhay: 1, vet: p.kieu === 2 ? .4 : .1 });
    if (p.kieu === 1 && i % 2) TIA.push({ x, y, z, vx: dx * v * .5, vy: dy * v * .5 + .3, vz: 0, g: 1.3, can: 1.7, t: 0, d: rnd(1.0, 1.4), k: rnd(.30, .40), ten: m2, add: 1, al: 2.2, q: rnd(0, 6), nhay: 1 }); } }
function phaoTick(dt) { if (hoiBat && (hoiCho -= dt) <= 0) { hoiCho = rnd(.45, 1.5); const R = nuaNgang(); for (let i = random() < .3 ? 2 : 1; i--;) banPhao(Q.x + rnd(-.82, .82) * R, Q.z + rnd(2.5, 8), { cao: rnd(5.5, 8.5) }); }
  if (abs(demDich - demK) > .002) { demK += (demDich - demK) * (1 - exp(-dt * 1.5)); HK.dem(demK); } else if (demK !== demDich) { demK = demDich; HK.dem(demK); }
  for (let i = PHAO.length; i--;) { const p = PHAO[i]; p.t += dt; const u = p.t / p.d; if (u >= 1) { PHAO.splice(i, 1); phaoNo(p); continue; } p.y = p.cao * (1 - (1 - u) ** 2); if (random() < dt * 55 && TIA.length < 520) TIA.push({ x: p.x + p.lx * u + rnd(-.05, .05), y: p.y, z: p.z, vx: rnd(-.25, .25), vy: rnd(-1.2, -.3), vz: 0, g: 2, t: 0, d: rnd(.25, .5), k: .17, ten: 'h_sao', add: 1, al: 1.6, q: 0 }); }
  for (let i = TIA.length; i--;) { const h = TIA[i]; h.t += dt; if (h.t > h.d) { TIA.splice(i, 1); continue; } const c = exp(-dt * (h.can || 1.6)); h.vx *= c; h.vy = h.vy * c - h.g * dt; h.x += h.vx * dt; h.y += h.vy * dt; if (h.vet && random() < dt * 30 * h.vet && TIA.length < 520) TIA.push({ x: h.x, y: h.y, z: h.z, vx: 0, vy: -.3, vz: 0, g: .6, t: 0, d: .45, k: h.k * .5, ten: 'h_sao', add: 1, al: 1.1, q: 0 }); } }
function phaoVe(xoay) { for (const p of PHAO) xoay('h_sao', p.x + p.lx * p.t / p.d, p.y, p.z, .36, .36, T * 9, 1, 2.2);
  /* tia chính: cánh sáng kéo dài theo hướng bay (đầu tròn đi trước, đuôi nhọn theo sau), sáng gấp mấy lần màu thường để rực lên giữa trời tối; gần tắt thì lấp lánh */
  for (const h of TIA) { const u = h.t / h.d, a = (1 - u ** 3) * (h.nhay && u > .55 ? .5 + .5 * sin(T * 38 + h.q * 7) : 1) * h.al; if (h.nhay && h.ten !== 'h_tim') { const v = hypot(h.vx, h.vy), k = h.k * (1 - u * .4); xoay(h.ten, h.x, h.y, h.z, k * .62, k * (1 + min(1.9, v * .42)), atan2(h.vx, -h.vy), h.add, a); continue; }
    const k = h.k * (h.lon ? 1 + u * h.lon : 1 - u * .45); xoay(h.ten, h.x, h.y, h.z, k, k * HINH[h.ten][3] / HINH[h.ten][2], 0, h.add, a); } }
/* ---------- HỘI: THẢ CÁ CHÉP XUỐNG AO SEN (đợt 9). Con cá (hình ca_<bậc> ở ô 'hoi' của tấm thứ ba, tranh/hoi.py) nhảy một vòng cung từ bờ xuống ao rồi nước toé lên; cá bậc cao thì nhảy cao hơn và có sao lấp lánh ---------- */
const CANHAY = []; export function thaCa(bac) { return napBo('hoi').then(() => { const [ax, az] = CHO.ao, ten = 'ca_' + bac; if (!HINH[ten]) return; const v = vat(ten, ax + 3.0, az + 2.5, 1.15 + bac * .07, { chan: .5, bong: 0 }); v.uu = 3; CANHAY.push({ v, t: 0, d: 1.3, x0: ax + 3.0, z0: az + 2.5, x1: ax + rnd(-.5, .7), z1: az + .5, cao: 2.5 + bac * .14, bac }); nghe.keu('vut'); }); }
function caTick(dt) { for (let i = CANHAY.length; i--;) { const c = CANHAY[i], v = c.v; c.t += dt; const u = min(1, c.t / c.d); v.x = tron(c.x0, c.x1, u); v.z = tron(c.z0, c.z1, u); v.y = sin(u * PI) * c.cao + .3; v.nghieng = (u - .5) * .5; if (c.bac >= 7 && random() < dt * 22) hat('sao', v.x, v.y + .3, v.z, 1);
    if (u >= 1) { hat('nuoc', c.x1, .4, c.z1, 16 + c.bac * 2); if (c.bac >= 7) hat('sao', c.x1, .9, c.z1, 4 + c.bac); VONGS.push({ x: c.x1, z: c.z1, r: 1.5 + c.bac * .08, t: 0, d: .95 }, { x: c.x1, z: c.z1, r: .9, t: -.2, d: .8 }); nghe.keu('tuoi'); bo(v); CANHAY.splice(i, 1); } } }
export const veThem = [];   /* xay.js vẽ bóng mờ chỗ đặt */
function hatVe() { const xoay = XOAY;
  for (const f of veThem) f(xoay, LOP);
  xdVe(xoay); for (const b of BUOM) buomVe(b, xoay); phaoVe(xoay);
  dcVe(xoay);
  for (const h of HAT) { const k = h.k * (h.ten === 'h_khoi' ? 1 + h.t : 1), a = 1 - (h.t / h.d) ** 3; xoay(h.ten, h.x, h.y, h.z, k, k * HINH[h.ten][3] / HINH[h.ten][2], h.ten === 'h_nuoc' || h.ten === 'h_tim' ? 0 : h.q, h.add, a * h.al); }
  const R = Q.kc * .55, w = R * 2; for (const t of TROI) { const l = TROIDO.tet && t.i < 16 ? (t.i % 2 ? 'h_mai' : 'h_hoa') : t.l, ro = l !== 'quang', H = ro ? 7 : 5, gx = t.x * w + T * t.v * (ro ? .7 : .15) + sin(T * .6 + t.p) * .5, gz = t.z * w + T * t.v * .1, x = Q.x + ((gx - Q.x) % w + w) % w - R, z = Q.z + ((gz - Q.z) % w + w) % w - R; let y = ro ? H - (t.y * H + T * t.v * .75) % H : .6 + t.y * H + sin(T * .5 + t.p) * .5; const ria = min(1, (1 - max(abs(x - Q.x), abs(z - Q.z)) / R) * 5, ro ? y * 2 : 1); if (ro) xoay(l, x, y, z, max(t.k, .17) * (.5 + .5 * abs(sin(T * 1.7 + t.p))), max(t.k, .17), T * t.v + t.p, 0, ria); else xoay('quang', x, y, z, t.k * (TROIDO.tay ? 2.3 : 1.6), t.k * (TROIDO.tay ? 2.3 : 1.6), 0, 1, ria * (TROIDO.tay ? 1.5 : 1) * (.35 + .55 * max(0, sin(T * t.v * 1.4 + t.p)))); }
  tuongVe(xoay);
  for (let i = 0; i < 7; i++) { const a = max(0, sin(T * 1.1 + i * 2.1)); if (a > .02) xoay('h_sao', CHO.ao[0] + sin(i * 9.1 + floor((T * 1.1 + i * 2.1) / 6.283)) * 1.5, .1, CHO.ao[1] + cos(i * 5.3 + floor((T * 1.1 + i * 2.1) / 6.283)) * .9, .4 * a, .4 * a, 0, 1, a); }
}
/* ---------- đưa mọi vật vào lớp vẽ ---------- */
/* hướng bóng đổ: mỗi đơn vị bề cao thì bóng lệch sang phải DO[0], về phía người xem DO[2].
   Đợt 17 (chủ: "mấy công trình gắn vào map cảm tưởng như đang bay"): trước là [.62, 0, .66], bóng đổ hẳn về phía người xem nên dưới chân nền nhà, nền đình có một dải tối rời ra,
   nhìn như nhà lơ lửng trên bóng của nó. Giờ bóng ngả sang bên là chính. Cùng lúc bỏ quầng bóng tròn dưới chân các công trình đã có viền chân (DAY): chân chúng đã có vệt tối ôm sát viền */
const DO = [.66, 0, .2]; const nhin = { cx: 0, cy: 0, cz: 0, th: .25, tv: .25 };
const thay = (x, z, w, h) => { const dx = x - nhin.cx, dy = -nhin.cy, dz = z - nhin.cz, s = sin(DOC), c = cos(DOC), d = -dy * s - dz * c, y = dy * c - dz * s; return abs(dx) < d * nhin.th + w && y < d * nhin.tv + 1.5 && y + h > -d * nhin.tv - 1.5; };
const RE = [0, 0, 0, 0, 0];   /* ô hình tạm, khỏi tạo rác mỗi khung */
const cat = (o, k) => { const h = o[3] * k; RE[0] = o[0]; RE[1] = o[1] + o[3] - h; RE[2] = o[2]; RE[3] = h; RE[4] = o[4]; return RE; };
function xepLop() {
  const g = LOP.ghi; LOP.dau(); nhin.cx = may.position.x; nhin.cy = may.position.y; nhin.cz = may.position.z; nhin.tv = Math.tan(may.fov * PI / 360); nhin.th = nhin.tv * may.aspect; nhin.tv *= 1 + 2 * max(TRAN.t, TRAN.d) / innerHeight; const C1 = LEN[1], C2 = LEN[2];
  for (const v of NAM) { if (!v.visible || !thay(v.x, v.z, v.w, 2)) continue; const w = v.w * (v.nx || 1), h = w * (v.nz || 1); g(LOP.duoi, v.x, .01, v.z + h / 2, 0, w, 0, 0, v.al, 0, 0, -h, 2, HINH[v.ten], v.lat, v.mo, max(v.chop, v.sang || 0), 0, 0); }
  if (trauV.visible) luongVe(); VAT.sort((a, b) => (a.z + a.uu) - (b.z + b.uu));
  for (const v of VAT) { if (!v.visible || v.al <= 0 || v.hien <= 0) continue; let o = HINH[v.ten], w0 = v.w * v.k, h0 = v.H || w0 * o[3] / o[2]; if (!thay(v.x, v.z, w0 + 2, h0 + v.y)) continue; const nx = v.nx || 1, ny = v.ny || 1, w = w0 * v.sx * nx, h = h0 * v.sy * ny; let sx = v.nghieng * h; if (v.tho) h0 && (sx = 0);
    if (v.R) { g(v.bong ? LOP.bong : LOP.dung, v.x, v.y, v.z + (v.dz || 0), 0, ...v.R, v.bong || 1, ...v.U, 1, o, v.lat, 0, 0, 0, 0); continue; }   /* tấm đặt theo hai trục cho sẵn: khúc rào bên (hình) hay vệt bóng của nó (bong > 0) */
    const c = v.chan * h, x = v.x + (v.lx ? (v.lat ? -v.lx : v.lx) * w : 0), lay = v.buoc ? -v.buoc : v.lay, pha = v.buoc ? v.pb : v.pha; let kieu = v.kieu || 0, cs = c;
    if (v.chim && !v.nen && MUC.v) { const r = hangChim(v.ten); if (r >= 0) { const [cm, cung] = lunCua(v, w0, h0); cs = c + cm; kieu = 4 + r * 2 + (cung ? 1 : 0) + kep(cm / max(.05, h * (v.hien < 1 ? v.hien : 1)), .002, .9); } }   /* công trình lún vào đất: vẽ thấp xuống cm, ve25 xoá phần dưới mặt đất. Mức đồ hoạ nhẹ (MUC.v = 0) thì bỏ, đỡ cho máy yếu ba lần lấy mẫu mỗi điểm ảnh */
    if (v.q !== undefined && v.bay2 !== 0 && v.ten.startsWith('cun_f')) {   /* thú bay: xoay cả hình quanh thân, chồng hai dáng cho mượt */
      const k = cos(v.q), s = sin(v.q), y = v.y + .0, ve1 = (o, al) => g(LOP.dung, x + s * h * .5, y - k * h * .5 * C1, v.z - k * h * .5 * C2, 0, k * w, s * w * C1, s * w * C2, al, -s * h, k * h * C1, k * h * C2, 1, o, v.lat, 0, v.chop, lay, pha); ve1(o, 1); if (v.t2 && v.a2 > .02) ve1(HINH[v.t2], v.a2);
      const r = w * .62, m = max(.18, .55 - y * .07); g(LOP.bong, x + DO[0] * y * .5, 0, v.z + DO[2] * y * .5 + r * .24, 0, r, 0, 0, m, 0, 0, -r * .48, 1, HINH.chan, false, 0, 0, 0, 0); continue; }
    if (v.l && v.bam && v.bam.t === 'tuong') tuongSau(v, XOAY); const sy = v.tho ? 1 + sin(T * 2 + v.pha) * .014 : 1; let hk = 1; if (v.hien < 1) { hk = v.hien; o = cat(o, hk); }
    g(LOP.dung, x, v.y - cs * C1, v.z - cs * C2, 0, w, 0, 0, v.al, sx, h * hk * C1 * sy, h * hk * C2 * sy, kieu, o, v.lat, v.mo, max(v.chop, v.sang || 0), lay, pha); if (AOB && v.bam) treoVe(v, w, h, cs);
    if (v.bong) { const b = h * .92 * hk, y = v.y; g(LOP.bong, x + DO[0] * (y - c * .5), 0, v.z + DO[2] * (y - c * .5) - c * .35, 0, w, 0, 0, v.al * v.bong * (1 - min(.5, y * .4)), DO[0] * b, 0, DO[2] * b, 1, o, v.lat, 0, 0, lay, pha); if (!DAY[v.ten]) { const r = w * .92; g(LOP.bong, v.x, 0, v.z + r * .24, 0, r, 0, 0, v.al * .8 * hk, 0, 0, -r * .48, 1, HINH.chan, false, 0, 0, 0, 0); } } }
  hatVe(); LOP.xong();
}

/* ---------- áo lễ: dây hoa treo dọc mái và huy hiệu của ngày lễ, treo lên mọi công trình trong làng ----------
   NEO[tên hình] = [[u0, v0, u1, v1, bề cao dây so với bề ngang nhà], ..., [u, v, cỡ huy hiệu]]; u, v tính theo khung hình của công trình, từ góc trên trái */
let AOB = ''; export const aoTreo = () => AOB; export function datAo(b) { if (!b) { AOB = ''; return Promise.resolve(); } return napBo('treo').then(() => { AOB = HINH['treo_' + b] ? b : ''; }); }
function treoVe(v, w, h, c) { const N = NEO[v === nhaV ? nhaTen : v.ten]; if (!N || v.dangXay || v.hien < 1) return; const o = HINH['treo_' + AOB], q = HINH['hh_' + AOB], C1 = LEN[1], C2 = LEN[2], X = u => v.x + ((v.lat ? .5 - u : u - .5) + (v.lx || 0)) * w, Y = t => (1 - t) * h - c;
  for (const n of N) if (n.length === 5) { let [u0, v0, u1, v1, k] = n; if (v.lat) [u0, v0, u1, v1] = [u1, v1, u0, v0]; const x0 = X(u0), x1 = X(u1), y0 = Y(v0), y1 = Y(v1), H = k * w, y = (y0 + y1) / 2 - H * .72; LOP.ghi(LOP.dung, (x0 + x1) / 2, y * C1, v.z + y * C2 + .01, 0, x1 - x0, (y1 - y0) * C1, (y1 - y0) * C2, v.al, 0, H * C1, H * C2, 0, o, false, v.mo, v.chop, .006, v.pha); }
    else if (q) { const [u, t, k] = n, s = k * w, y = Y(t) - s / 2; LOP.ghi(LOP.dung, X(u), y * C1, v.z + y * C2 + .02, 0, s, 0, 0, v.al, 0, s * C1, s * C2, 0, q, false, v.mo, v.chop, 0, 0); } }

/* ---------- xe ba gác đi giao ---------- */
let xeT = 0, xeDi = false, xeCho = 0, xeK = 1; export function xeGiao(di, ngay) { if (di === xeDi) return; xeDi = di; xeK = 1; xeCho = di && !ngay ? 1.1 : 0; if (ngay) xeT = di ? 1 : 0; else if (di) nay(xe, .22); }
/* HOẢ TỐC (đợt 13, chủ: "gửi đơn hoả tốc xe không chạy về ngay"): xe quay đầu phóng về liền, nhanh gấp bốn chuyến thường và tung nhiều bụi hơn; xe chưa kịp lăn bánh thì nhún một cái tại chỗ. Trả về số giây xe còn phải chạy */
export function xeVeGap() { xeDi = false; xeCho = 0; xeK = 4; if (xeT < .04) { xeT = 0; xeK = 1; nay(xe, .3); hat('khoi', xe0.x - 1.2, .35, xe0.z, 5); hat('sao', xe0.x, 1.2, xe0.z, 6); return 0; } return xeT * 4.6 / xeK; }
/* xe chạy đúng lòng đường: nội suy theo các khúc đường phía tây, bẻ lái mềm ở chỗ cua */
const XEZ = [[-41, 13.75], [-25, 13.75], [-20, 12.8], [-14, 9.4], [-11.6, 7.4], [-10.8, 5.6]], xeZ = x => { let s = 0; for (const o of [-1.2, -.6, 0, .6, 1.2]) { const X = kep(x + o * kep((xe0.x - x) / 1.5, 0, 1), -41, -10.8); let i = 1; while (i < XEZ.length - 1 && XEZ[i][0] < X) i++; const [a, b] = XEZ[i - 1], [c, d] = XEZ[i]; s += b + (d - b) * (X - a) / (c - a); } return s / 5; };
function xeTick(dt) {
  if (xeCho > 0) xeCho -= dt; else xeT = kep(xeT + (xeDi ? dt : -dt) * xeK / 4.6, 0, 1); if (!xeT) xeK = 1; const u = xeT, chay = u > 0 && u < 1, e = u * u * (3 - 2 * u); xe.ten = xeDi ? 'xe_day' : 'xe_khong'; xe.visible = u < 1; xe.x = xe0.x - e * 28; xe.z = xeZ(xe.x); xe.y = 0; xe.lat = chay && !xeDi; if (chay && random() < dt * 26 * (xeK > 1 ? 2.4 : 1)) hat('khoi', xe.x + (xeDi ? 1.5 : -1.5), .35, xe.z, 1);
}

/* ---------- máy quay + ngón tay ---------- */
export const Q = { x: -.2, z: .6, kc: 34, yaw: 0, kMin: 18, kMax: 56, kTu: 56, vx: 0, vz: 0, dich: null }; /* 23/12/2026: điện thoại quay ngang thì máy lên cao, nhìn từ trên xuống nhiều hơn và ống kính hẹp lại (hết cảnh trước to sau nhỏ). Q.kc vẫn là 'độ xa nhìn thấy', XAMAY đổi ra khoảng cách thật */ let DOC = .76, XAMAY = 1;
function gocMay(w, h) { const g = h < 600 ? kep((w / h - 1.2) / .4, 0, 1) : 0, d = w < h ? kep((h / w - 1.2) / .6, 0, 1) : 0, t0 = Math.tan(14 * PI / 180), t = tron(t0, min(t0, .30 * h / w), g) * tron(1, ONGDOC, d); DOC = .76 + .2 * g; XAMAY = t0 / t; may.fov = Math.atan(t) * 360 / PI; }
/* đợt 26 (chủ: "cho ô đất to ra đi"): điện thoại cầm dọc cũng dùng ống kính hẹp hơn (máy lùi ra xa tương ứng, góc nhìn giữ nguyên) để hàng luống phía xa không bị nhỏ đi so với hàng gần:
   vườn năm cột, bảy hàng vì vậy nằm vừa bề ngang màn mà ô nào cũng to gần bằng nhau. ONGDOC = tỉ lệ ống kính so với bản cũ */
const ONGDOC = .6;
/* KHÔNG tự zoom, không tự đổi góc (chủ dặn 23/12/2026). Chỉ trượt vừa đủ khi chỗ cần xem (rộng w, cao h) bị bảng che (le px bên trái, day px bên dưới) hoặc nằm ngoài màn */
/* K = máy quay đang hiện trên màn, Q = chỗ muốn tới. K đuổi theo Q thật nhanh nhưng êm, nên kéo tay, lăn chuột hay sự kiện chạm tới không đều cũng không thấy khựng (chủ 23/12/2026: mượt, không giật lắc) */
const K = { x: Q.x, z: Q.z, kc: Q.kc };
/* Phóng xa (đợt 11, chủ: "làm cam có thể phóng cao hơn, để nhìn được toàn map"): Q.kTu là mức xa của các lần máy tự lia (như cũ: 60 dọc, 50 ngang), Q.kMax là mức xa nhất khi người chơi tự chụm tay hay lăn chuột = VUA.kc, vừa đủ thấy trọn bản đồ.
   Càng lên cao, chỗ được kéo máy tới càng co dần về VUA (giữa bản đồ), lên hết cỡ thì cả làng nằm gọn giữa màn. */
const VUA = { x: 0, z: 11, kc: 60 }, MAPB = [-44.8, -12.6, 45.6, 41.4 + DNAM];
const kepQ = (x, z, kc = Q.kc) => { const u = kep((kc - Q.kTu) / max(1, VUA.kc - Q.kTu), 0, 1); x = kep(x, tron(-39, VUA.x, u), tron(38, VUA.x, u)); return [x, kep(z, tron(-11, VUA.z, u), tron(19.5 + (16.9 + DNAM) * kep((25.5 - abs(x)) / 6, 0, 1), VUA.z, u))]; }, datMay = (x, z, kc) => { may.position.set(x, sin(DOC) * kc * XAMAY, z + cos(DOC) * kc * XAMAY); may.lookAt(x, .4, z); may.updateMatrixWorld(); };
/* lia máy vừa đủ để vật w x h ở (x, z) lọt khung, chừa mép trái le và mép dưới day. Đặt thử máy ở đích rồi canh lại vài lượt nên chỗ xa mấy cũng trúng */
export function loRa(x, z, w, h, le = 0, day = 0) {
  const s = Q.kc * .5 / innerHeight, L0 = le + 14, R0 = innerWidth - 14, T0 = 76, B0 = innerHeight - max(day + 8, 20), lech = (a, b, A, B) => (b - a > B - A ? (a + b - A - B) / 2 : a < A ? a - A : b > B ? b - B : 0);
  const xa = hypot(x - Q.x, z - Q.z), g = Q.kc * .45, t = xa > g ? 1 - g / xa : 0; let [cx, cz] = kepQ(tron(Q.x, x, t), tron(Q.z, z, t)), doi = t > 0;
  for (let i = 0; i < 5; i++) { datMay(cx, cz, Q.kc); const [px, py] = chieu(x, 0, z), dx = lech(px - w / 2 / s, px + w / 2 / s, L0, R0), dy = lech(py - h * .75 / s, py + h * .25 / s, T0, B0); if (abs(dx) < 6 && abs(dy) < 6) break; doi = true; [cx, cz] = kepQ(cx + dx * s, cz + dy * s / sin(DOC)); }
  datMay(K.x, K.z, K.kc); if (doi) bayToi(cx, cz);
}
/* lia máy để điểm (x, y, z) nằm trong khung [trái, trên, phải, dưới] của màn hình */
export function duaVao(x, y, z, [L0, T0, R0, B0], kc = Q.kc) {
  veDau(); doKhung(); let cx = Q.x, cz = Q.z, doi = kc !== Q.kc; const s = kc * .5 / innerHeight, l = (p, A, B) => A > B ? p - (A + B) / 2 : p < A ? p - A : p > B ? p - B : 0;
  for (let i = 0; i < 5; i++) { datMay(cx, cz, kc); const [px, py] = chieu(x, y, z), dx = l(px, L0, R0), dy = l(py, T0, B0); if (abs(dx) < 3 && abs(dy) < 3) break; doi = true; [cx, cz] = kepQ(cx + dx * s, cz + dy * s / sin(DOC), kc); }
  datMay(K.x, K.z, K.kc); if (doi) bayToi(cx, cz, kc); return doi;
}
/* lia và lùi máy vừa đủ để cả khoảnh đất [x0..x1] x [z0..z1] (vật đứng trên đó cao h) nằm gọn trong phần màn không bị khay che */
export function trumKhung(x0, z0, x1, z1, h, day, nho = 30, tren = 74) {
  doKhung(); const L0 = 12, R0 = innerWidth - 12, T0 = tren, B0 = innerHeight - day; let cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, kc = nho; for (; ; kc += 2) { const s = kc * .5 / innerHeight; let a, b, c, d; for (let i = 0; i < 4; i++) { datMay(cx, cz, kc); const P = [chieu(x0, 0, z0), chieu(x1, 0, z0), chieu(x0, 0, z1), chieu(x1, 0, z1), chieu((x0 + x1) / 2, h * LEN[1], z0 + h * LEN[2])]; a = min(...P.map(p => p[0])); b = max(...P.map(p => p[0])); c = min(...P.map(p => p[1])); d = max(...P.map(p => p[1])); cx += (a + b - L0 - R0) / 2 * s; cz += (c + d - T0 - B0) / 2 * s / sin(DOC); [cx, cz] = kepQ(cx, cz, kc); } if ((b - a <= R0 - L0 + 4 && d - c <= B0 - T0 + 4) || kc + 2 > Q.kTu) break; }
  datMay(K.x, K.z, K.kc); bayToi(cx, cz, kc);
}
/* tính VUA: lùi máy dần tới khi bốn góc làng, hai góc sân đình và ngọn cây hàng sau cùng lọt trong phần màn không bị thanh trên, thanh dưới che */
function tinhVua() {
  const [x0, z0, x1, z1] = MAPB, L0 = 4, R0 = innerWidth - 4, T0 = 62, B0 = innerHeight - 94, C = 7; let cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, kc = Q.kTu, a, b, c, d;
  for (; kc < 900; kc *= 1.03) { const s = kc * .5 / innerHeight; for (let i = 0; i < 4; i++) { datMay(cx, cz, kc); const P = [chieu(x0, 0, z0), chieu(x1, 0, z0), chieu(x0, 0, 21), chieu(x1, 0, 21), chieu(-22, 0, z1), chieu(22, 0, z1), chieu(x0, C * LEN[1], z0 + C * LEN[2]), chieu(x1, C * LEN[1], z0 + C * LEN[2])]; a = min(...P.map(p => p[0])); b = max(...P.map(p => p[0])); c = min(...P.map(p => p[1])); d = max(...P.map(p => p[1])); cx += (a + b - L0 - R0) / 2 * s; cz += (c + d - T0 - B0) / 2 * s / sin(DOC); } if (b - a <= R0 - L0 && d - c <= B0 - T0) break; }
  VUA.x = cx; VUA.z = cz; VUA.kc = kc; datMay(K.x, K.z, K.kc);
}
/* lia máy kiểu lò xo tắt dần: nhấc êm, dừng êm, không chồm lên lúc bắt đầu */
export function bayToi(x, z, kc) { [x, z] = kepQ(x, z, kc || Q.kc); const c = Q.dich; Q.dich = { x, z, kc: kc || Q.kc, a: c ? c.a : 0, b: c ? c.b : 0, c: c ? c.c : 0, w: 6.2 / (1 + min(1, hypot(x - Q.x, z - Q.z) / 40) * .7) }; Q.vx = Q.vz = 0; }
const loxo = (p, q, v, w, dt) => { const o = w * 1.0, d = p - q, e = exp(-o * dt), t = (v + o * d) * dt; return [q + (d + t) * e, (v - o * t) * e]; };
const dungLai = () => { Q.dich = null; Q.x = K.x; Q.z = K.z; Q.kc = K.kc; Q.vx = Q.vz = 0; }, memBien = d => Math.sign(d) * 2.4 * (1 - exp(-abs(d) / 5));
function quayTick(dt) { doKhung();
  if (Q.dich) { const D = Q.dich; [Q.x, D.a] = loxo(Q.x, D.x, D.a, D.w, dt); [Q.z, D.b] = loxo(Q.z, D.z, D.b, D.w, dt); [Q.kc, D.c] = loxo(Q.kc, D.kc, D.c, D.w, dt); if (hypot(Q.x - D.x, Q.z - D.z) < .01 && abs(Q.kc - D.kc) < .02 && hypot(D.a, D.b) < .02) Q.dich = null; } else if (!giu.size) { Q.x += Q.vx * dt; Q.z += Q.vz * dt; const m = exp(-dt * 4.2); Q.vx *= m; Q.vz *= m; }
  Q.yaw = 0; Q.kc = kep(Q.kc, Q.kMin, Q.kMax); let [x, z] = kepQ(Q.x, Q.z); const dx = Q.x - x, dz = Q.z - z;   /* tới mép làng thì ghì lại từ từ, thả tay thì trôi về */
  if (dx || dz) { if (giu.size) { Q.x = x + kep(dx, -9, 9); Q.z = z + kep(dz, -9, 9); x += memBien(dx); z += memBien(dz); } else { const e = 1 - exp(-dt * 9); Q.vx *= 1 - e; Q.vz *= 1 - e; Q.x -= dx * e; Q.z -= dz * e; x = Q.x; z = Q.z; if (abs(dx) < .01) Q.x = kepQ(Q.x, Q.z)[0]; if (abs(dz) < .01) Q.z = kepQ(Q.x, Q.z)[1]; } }
  const e = 1 - exp(-dt * (giu.size ? 26 : 18)); K.x = tron(K.x, x, e); K.z = tron(K.z, z, e); K.kc = tron(K.kc, Q.kc, e); datMay(K.x, K.z, K.kc);
}
const tia = new THREE.Raycaster(), chuot = new THREE.Vector2(), san = new THREE.Plane(new V3(0, 1, 0), 0), giu = new Map();
const datTai = (x, y) => { chuot.set((x - KV.l) / KV.w * 2 - 1, 1 - (y - KV.t) / KV.h * 2); tia.setFromCamera(chuot, may); const p = new V3(); return tia.ray.intersectPlane(san, p); };
/* ô mà mắt đang thấy dưới ngón tay: bong bóng trước, rồi cây đứng gần nhất, rồi mới tới mặt đất (ngọn cây che lên ô phía sau) */
function oThay(x, y) {
  let c = null; for (const o of O) { const b = o.bong; if (!b || !b.visible) continue; const [x0, y0] = chieu(b.position.x, b.position.y, b.position.z), [x1] = chieu(b.position.x + b.scale.x * .4, b.position.y, b.position.z); if (hypot(x - x0, y - y0) < max(14, x1 - x0) && (!c || o.z > c.z)) c = o; } if (c) return c;
  for (const o of O) { const v = o.c; if (!v.visible) continue; const h = cao(v) * v.k, k = 1 - v.chan, [x0, y0] = chieu(v.x, 0, v.z), [x1] = chieu(v.x + v.w / 2, 0, v.z), [, y1] = chieu(v.x, h * k * LEN[1], v.z + h * k * LEN[2]), rx = (x1 - x0) * .86, ry = (y0 - y1) * .5; if (((x - x0) / rx) ** 2 + ((y - (y0 + y1) / 2) / ry) ** 2 < 1 && (!c || o.z > c.z)) c = o; } return c;
}
/* nhà chuồng có mái dốc và đứng ngay dưới sân của chuồng khác: chạm phải trúng hình nhà mới tính, kẻo chạm con gà đứng cạnh mái lại mở chuồng bò. NOC = nóc nhà ở 21 chỗ chia đều bề ngang hình, tính từ mép trên (1 = chỗ đó không có nhà) */
const NOC = { hen: [1, 1, .68, .56, .44, .27, .24, .21, .18, .11, .02, .11, .19, .22, .25, .28, .47, 1, 1, 1, 1], duck: [1, .25, .12, .01, .13, .04, .1, .15, .13, .13, .15, .16, .24, .13, .16, .23, 1, 1, 1, 1, 1], pig: [1, 1, .62, .46, .22, .19, .15, .01, .09, .06, .01, .05, .09, .12, .15, .19, .23, 1, 1, 1, 1],
  cow: [1, 1, .58, .39, .25, .21, .16, .08, .05, .02, .02, .04, .11, .19, .22, .29, .5, 1, 1, 1, 1], deer: [1, 1, .66, .46, .44, .28, .21, .12, .06, .02, .03, .05, .07, .22, .29, .45, .62, 1, 1, 1, 1], dragon: [1, 1, .52, .34, .21, .15, .11, .07, .04, .01, .01, .04, .06, .08, .13, .18, .29, 1, 1, 1, 1] };
function trongNha(v, x, y) { const w = v.w * v.k, h = cao(v) * v.k, c = 1 - v.chan, xc = v.x + (v.lx || 0) * w, [x0, y0] = chieu(xc, 0, v.z), [x1] = chieu(xc + w / 2, 0, v.z), [, y1] = chieu(xc, h * c * LEN[1], v.z + h * c * LEN[2]), u = .5 + (x - x0) / (x1 - x0) * .5, t = c * (1 - (y0 - y) / (y0 - y1)); if (u < 0 || u > 1) return false; const n = NOC[v.bam.k][Math.round(u * 20)]; return n < 1 && t > n - .02 && t < c + .08; }
export function trung(x, y) { if (noiTrung(x, y)) return BCONG.bamB;
  for (const b of BONG) { const c = b.userData.chu; if (!b.visible || !c || !c.bamB) continue; const [x0, y0] = chieu(b.position.x, b.position.y, b.position.z), [x1] = chieu(b.position.x + b.scale.x * .5, b.position.y, b.position.z); if (hypot(x - x0, y - y0) < max(20, x1 - x0)) return c.bamB; }   /* bóng nhắc việc trên xe, nhà chó, bảng tên: chạm vào bóng cũng như chạm vào món đó */
  const thay = oThay(x, y); if (thay) return thay.g.bam; const p = datTai(x, y); let r = null, zz = -99; for (const v of BAM) { if (!v.visible || !v.bam || v.nam) continue; if (v.nen) { if (v.z > zz && trongNha(v, x, y)) { zz = v.z; r = v.bam; } continue; } const h = cao(v) * v.k, w = v.w * v.k, [x0, y0] = chieu(v.x, 0, v.z), [x1] = chieu(v.x + w / 2, 0, v.z), [, y1] = chieu(v.x, h * LEN[1], v.z + h * LEN[2]); if (abs(x - x0) < max(18, (x1 - x0) * .86) && y < y0 + (y0 - y1) * .1 && y > y0 - (y0 - y1) * .86 && v.z > zz) { zz = v.z; r = v.bam; } }
  if (p) { const o = O.find(o => o.g.visible && abs(p.x - o.x) < PX / 2 && abs(p.z - o.z) < PZ / 2); if (o) return o.g.bam; }
  if (!r || r.t === 'be' || r.t === 'cho') { let c = null; for (const o of O) { const v = o.c; if (!v.visible) continue; const h = cao(v) * v.k, [x0, y0] = chieu(v.x, 0, v.z), [x1] = chieu(v.x + v.w / 2, 0, v.z), [, y1] = chieu(v.x, h * LEN[1], v.z + h * LEN[2]); if (abs(x - x0) < (x1 - x0) * .8 && y < y0 && y > y1 && (!c || v.z > c.c.z)) c = o; } if (c) return c.g.bam; }  /* chạm ngọn cây cũng tính là chạm luống, cây được ưu tiên hơn bé và chó mèo */
  if (r) return r; if (p) for (const k in CHUONG) { const C = CHUONG[k]; if (abs(p.x - C.x) < C.w && abs(p.z - C.z) < C.h) return { t: 'chuong', k }; } return null;
}
export const dangCham = () => giu.size > 0;
/* tờ bản đồ: tìm công trình theo loại chạm (t, k), nhún một cái cho dễ thấy; trả [x, bề cao, z, bề ngang] */
export function nhunCho(t, k) { const v = BAM.find(v => v.visible && v.bam && v.bam.t === t && (k == null || v.bam.k === k) && !v.nam); if (!v) return null; nay(v, .2); return [v.x, cao(v) * v.k * .5, v.z, v.w * v.k]; }
/* đang trang trí: bật lưới sân nhà */
let luoiD = 0; export const luoi = b => { luoiD = b ? 1 : 0; DAT0.khuS.set(...SAN); }; export const datO = datTai, LENV = LEN; export const oDuoi = (x, y) => { const p = datTai(x, y); if (!p) return -1; const o = O.find(o => abs(p.x - o.x) < PX / 2 - .05 && abs(p.z - o.z) < PZ / 2 - .05); return o ? o.i : -1; };
const oTro = (x, y) => { const o = oThay(x, y); return o ? o.i : oDuoi(x, y); };
export function ngonTay(el, { cham, quet, bopQuet, ra = () => {}, bat = () => null, giuLau = () => {} }) {   /* bat(x, y): trả hàm kéo nếu ngón tay trúng món đang xếp; giuLau: giữ yên một lúc */
  let kx = null;
  let keo = null, q0 = null; el.style.touchAction = 'none'; const di = (dx, dy) => { const s = Q.kc * .5 / innerHeight * 1.0, c = cos(Q.yaw), n = sin(Q.yaw), a = -dx * s, b = -dy * s / sin(DOC); return [a * c + b * n, -a * n + b * c]; };
  el.addEventListener('pointerdown', e => { doKhung(); try { el.setPointerCapture(e.pointerId); } catch {} dungLai(); ra(oTro(e.clientX, e.clientY)); giu.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }); if (giu.size === 1) { const i = oTro(e.clientX, e.clientY); kx = bat(e.clientX, e.clientY); if (kx) { keo = null; Q.vx = Q.vz = 0; return; } keo = { di: false, xoay: e.button === 2, qu: i >= 0 && e.button !== 2 && bopQuet(i) ? i : -1, da: new Set() }; Q.vx = Q.vz = 0; } else { if (kx) { kx(null); kx = null; } /* đặt thêm ngón thứ hai là muốn dời màn, bỏ việc đang kéo */ keo = null; const [a, b] = [...giu.values()]; q0 = { d: hypot(a.x - b.x, a.y - b.y), g: Math.atan2(b.y - a.y, b.x - a.x), kc: Q.kc, yaw: Q.yaw, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; } });
  el.addEventListener('pointerleave', () => ra(-1)); el.addEventListener('pointermove', e => { const g = giu.get(e.pointerId); ra(giu.size > 1 ? -1 : (g ? oDuoi : oTro)(e.clientX, e.clientY), !!g && !!keo && keo.qu >= 0); if (!g) return; if (kx && giu.size === 1) { g.x = e.clientX; g.y = e.clientY; kx(e.clientX, e.clientY); return; } const dx = e.clientX - g.x, dy = e.clientY - g.y; g.x = e.clientX; g.y = e.clientY;
    if (giu.size >= 2 && q0) { const [a, b] = [...giu.values()], d = hypot(a.x - b.x, a.y - b.y), gg = Math.atan2(b.y - a.y, b.x - a.x); Q.kc = kep(q0.kc * q0.d / max(20, d), Q.kMin, Q.kMax); let w = gg - q0.g; w = Math.atan2(sin(w), cos(w)); if (abs(w) > .12) Q.yaw = q0.yaw + w - Math.sign(w) * .12; const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, [x, z] = di(mx - q0.mx, my - q0.my); Q.x += x; Q.z += z; q0.mx = mx; q0.my = my; return; }
    if (!keo) return; if (!keo.di && hypot(g.x - g.x0, g.y - g.y0) > 9) { keo.di = true; if (keo.qu >= 0) { keo.da.add(keo.qu); quet(keo.qu, true); } } if (!keo.di) return;
    if (keo.xoay) { Q.yaw -= dx * .006; return; } if (keo.qu >= 0) { const n = Math.min(80, Math.ceil(hypot(dx, dy) / 12)) || 1; for (let j = 1; j <= n; j++) { const i = oDuoi(g.x - dx * (1 - j / n), g.y - dy * (1 - j / n)); /* rải điểm trên đường quẹt để quẹt nhanh không sót ô */ if (i >= 0 && !keo.da.has(i)) { keo.da.add(i); quet(i, false); } } return; }
    const [x, z] = di(dx, dy), now = performance.now(), dt = max(.008, (now - g.t) / 1000); g.t = now; Q.x += x; Q.z += z; const tl = 1 - exp(-dt * 28); Q.vx = tron(Q.vx, x / dt, tl); Q.vz = tron(Q.vz, z / dt, tl); });
  const tha = e => { if (e.pointerType !== 'mouse') ra(-1); const g = giu.get(e.pointerId); giu.delete(e.pointerId); if (!g) return; if (kx) { if (!giu.size) { kx(e.clientX, e.clientY, true); kx = null; } keo = null; q0 = null; return; } if (giu.size === 0) { if (keo && !keo.di && e.type === 'pointerup' && !keo.xoay) cham(trung(e.clientX, e.clientY), e.clientX, e.clientY); if (performance.now() - g.t > 80) Q.vx = Q.vz = 0; keo = null; } else { keo = null; q0 = null; } };
  el.addEventListener('pointerup', tha); el.addEventListener('pointercancel', tha); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('wheel', e => { e.preventDefault(); Q.dich = null; Q.kc = kep(Q.kc * Math.exp(kep(e.deltaY, -160, 160) * (e.ctrlKey ? .008 : .0012)), Q.kMin, Q.kMax); }, { passive: false });
}
const Vc = new V3(); export function chieu(x, y, z) { const v = Vc.set(x, y, z).project(may); return [KV.l + (v.x + 1) / 2 * KV.w, KV.t + (1 - v.y) / 2 * KV.h]; }

/* ---------- vòng lặp ---------- */
const den = new THREE.Color(0); const veKhung = () => { ve.info.reset(); ve.autoClear = true; const nen = canh.background; ve.setRenderTarget(LOP.rt); ve.setClearColor(den, 1); ve.render(LOP.canhBong, may); ve.setRenderTarget(null); canh.background = nen; if (MUC.v) HK.ve(canh, may); else ve.render(canh, may); ve.autoClear = false; ve.render(noi, may); ve.autoClear = true; };
export function chay(moiKhung) { setTimeout(thaBo, 1200); setTimeout(napVo, 2600);
  /* nhịp vẽ đúng ước số của tần số màn (60, 75, 90, 120, 144 Hz): cứ đều đặn n nhịp vẽ một khung. Bình thường khoảng 60–90 khung một giây cho máy mát; đang kéo hay lia máy mà máy còn sức thì vẽ hết cỡ màn cho thật mượt */
  let cu = performance.now(), dem = 0, moc = cu, no = 0, nn = 0, hz = 16.7, nhanh = 1, dNhanh = 0, tNhanh = 0; const DO0 = [];
  const khung = t => { requestAnimationFrame(khung); if (document.hidden) { cu = t; return; } const d0 = t - cu; cu = t; no += d0; if (d0 > 2 && d0 < 40) { DO0.push(d0); if (DO0.length >= 41) { DO0.sort((a, b) => a - b); hz = DO0[14]; DO0.length = 0; } }
    const dong = giu.size || Q.dich || hypot(Q.vx, Q.vz) > .4, b0 = max(1, Math.round(16.7 / hz)), b = dong && nhanh && MUC.v ? 1 : b0; if (++nn < b && no < 30) return; nn = 0;
    if (b < b0) { tNhanh += no; dNhanh++; if (tNhanh > 900) { if (tNhanh / dNhanh > hz * 1.45) nhanh = 0; tNhanh = dNhanh = 0; } }   /* chạy hết cỡ mà không kịp thì thôi, về nhịp thường */
    const dt = min(.05, no / 1000); no = 0; T += dt; uT.value = T; dem++; if (t - moc > 1000) { thongke.fps = Math.round(dem * 1000 / (t - moc)); thongke.hz = Math.round(1000 / hz); dem = 0; moc = t; thongke.ve = ve.info.render.calls; thongke.tam = ve.info.render.triangles; tuChinh(); }
    beTick(dt); danTick(dt); bovTick(dt); nayTick(dt); xdTick(dt); roiTick(dt); xeTick(dt); hatTick(dt); phaoTick(dt); caTick(dt); for (const b of BONG) if (b.visible) b.position.y = b.userData.y + sin(T * 3 + b.userData.p) * .1;
    quayTick(dt); noiTick(dt); bienTick(dt); { const u = DAT0.uLuoi; u.value += (luoiD - u.value) * (1 - exp(-dt * 8)); } moiKhung && moiKhung(dt, T); xepLop(); veKhung(); }; requestAnimationFrame(khung);
}
/* máy hụt hơi thì bớt nét, vẫn hụt thì hạ mức. Nếu bớt hai lần mà số khung không nhích lên thì là trình duyệt tự ghìm nhịp (tiết kiệm pin, cửa sổ phụ), trả lại nét như cũ */
let tran = 60, f0 = 0, bot = 0; function tuChinh() {
  const f = thongke.fps; if (T < 6 || document.hidden || f < 8) return; tran = max(tran, min(60, f));   /* dưới 8 khung là cửa sổ bị che, không phải máy yếu */ if (f < min(50, tran * .85)) { ranhMay = 0; if (++hut < 3) return; hut = 0; if (!bot) f0 = f; if (bot >= 2 && f < f0 * 1.12) { tran = f; bot = 0; neTL = 1; return co(); }
    if (neTL > .72) { neTL = max(.7, neTL - .15); bot++; co(); } else if (MUC.chon === 'tu' && MUC.v > 0 && f < 40) { MUC.v--; bot = 0; neTL = 1; co(); } return; }
  hut = 0; if (neTL < 1 && f >= min(57, tran * .96) && lanLen < 6) { if (++ranhMay >= 8) { ranhMay = 0; lanLen++; neTL = min(1, neTL + .15); bot = 0; co(); } } else ranhMay = 0;
}