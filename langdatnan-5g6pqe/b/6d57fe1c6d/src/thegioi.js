/* Thế giới tranh đứng: nông trại, chuồng, sân đình, khu xây dựng, nhân vật, máy quay, hiệu ứng. Hình: assets/k1/tranh.webp + ct.webp (tranh/dong.py gom lại). */
import * as THREE from 'three';
import * as L from './luat.js'; const MONX = L.MON;
import { uT, tN, hauKy } from './dep.js';
import { HINH, DAY, CNHA, DUONGTRANH, MAUBO, KHO3, CHOBO } from './tranh.js'; import { LOAIL, BOLE } from './le.js'; import { NEO } from './neo.js'; import { NVH } from './nvat.js';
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
  const [ta, tb, co1, loi] = await Promise.all([nap('tranh.webp'), nap('ct.webp'), nap('nen_co.webp', 1), napLoi()]);
  LOP = taoLop(ta, tb); LOP.tChim.value = tCh; LOP.uHC.value = HCH; HK = hauKy(ve, MAUBO); canh.add(LOP.duoi.m, LOP.dung.m); DAT0 = matDat(LOP, { co: co1, loi: loi.t, mau: loi.mau }, { duong: DUONG, san: L.NUOI.map(k => [CHO[k][0], CHO[k][1], 3.45, 2.75]), bai: BAICO, quang: QUANG, song: SONG }, tN, MAUBO.co); canh.add(DAT0.m);
  TA = ta; TB = tb; xepCanh(); capChan(); datMuc(); for (const t of [ta, tb, co1, loi.t]) ve.initTexture(t); loi.t.image.data = null; addEventListener('resize', co); new ResizeObserver(() => { if (abs(ve.domElement.clientHeight - TRAN.h) > 1) co(); }).observe(ve.domElement); addEventListener('scroll', () => setTimeout(veDau, 60)); addEventListener('focusout', () => setTimeout(veDau, 80)); if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) veDau(); });
}
/* mười kiểu gạch lót xếp dọc trong một tệp, đưa vào một chồng hình (texture array) để đổi kiểu không phải nạp lại */
async function napLoi() { const im = await new THREE.ImageLoader().loadAsync(duong(DUONGTRANH + 'nen_loi.webp')), S = im.width, n = LOAIL.length, c = document.createElement('canvas'), t = new THREE.DataArrayTexture(null, S, S, n), D = new Uint8Array(S * S * 4 * n); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), mau = []; for (let i = 0; i < n; i++) { g.drawImage(im, 0, -S * i); const d = g.getImageData(0, 0, S, S).data; D.set(d, S * S * 4 * i); const m = [0, 0, 0]; let q = 0; for (let j = 0; j < d.length; j += 4 * 97) { q++; for (let k = 0; k < 3; k++) m[k] += (d[j + k] / 255) ** 2.2; } mau.push(new THREE.Vector4(m[0] / q, m[1] / q, m[2] / q, LOAIL[i][4])); } t.image.data = D; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return { t, mau }; }
/* tấm hình thứ ba: chỉ xin bộ nhớ khi có bộ ngày lễ đầu tiên cần tới; mỗi bộ nạp một lần */
let TC3 = null; const BOCO = {}; export function napBo(bo) { if (!CHOBO[bo]) return Promise.resolve(); return BOCO[bo] || (BOCO[bo] = (async () => { const t = await new THREE.TextureLoader().loadAsync(duong(`${DUONGTRANH}le/${bo}.webp`)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; if (!TC3) { TC3 = new THREE.FramebufferTexture(...KHO3); TC3.flipY = false; TC3.colorSpace = THREE.SRGBColorSpace; TC3.generateMipmaps = true; TC3.minFilter = THREE.LinearMipmapLinearFilter; TC3.magFilter = THREE.LinearFilter; TC3.needsUpdate = true; ve.initTexture(TC3); LOP.uA3.value = TC3; } TC3.generateMipmaps = true; ve.copyTextureToTexture(t, TC3, null, new THREE.Vector2(...CHOBO[bo])); t.dispose(); })().catch(e => { delete BOCO[bo]; console.warn('bộ', bo, e.message); })); }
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
export const CHO = { nha: [-28.4, .4], kho: [2.9, -8.1], quay: [8.6, -7.7], bang: [-9.7, 9.6], xe: [-10.8, 5.6], hen: [10.6, -1.6], cow: [10.6, 4.3], pig: [10.6, 10.2], duck: [-11.0, -.6], ao: [-11.6, -7.0],
  deer: [20.6, .7], dragon: [29.4, .7], banh: [17.3, -8.1], ruou: [23.0, -8.1], bep: [28.7, -8.1], hoa: [34.4, -8.1], bank: [19.6, 10.2], cholang: [-5.4, -7.9], xom: [-13.9, 5.0], khi: [4.6, -5.55], xequa: [13.2, -5.0], tuong: [[.05, -5.95], [-4.5, 14.4], [4.5, 14.4]], dinh: [0, 25.6],
  chua: [-25.6, -13.1], mieu: [-21.3, -13.0], daugia: [35.55, 2.3], bangtin: [-8.3, 19.2] };   /* đợt 21: chùa và miếu Thần Khỉ bên kia sông sau nhà chính, nhà đấu giá cạnh ruộng mới */
export const QUANG = [[0, 30, 15.2, 10.6]];   /* sân đình lát gạch Bát Tràng */
const BAICO = [[0, 4.1, 7.3, 13.9], [25.2, -1.2, 11.4, 9.6], [25.6, 9.4, 11.6, 3.8], [-28.2, 3.4, 8.7, 8.2]];   /* bãi cỏ cắt phẳng; bãi phía tây là sân nhà (đợt 4: một mảnh liền ôm quanh nhà chính, đường làng vòng qua phía trước) */
export const SAN = [-28.2, 3.6, 8.2, 7.6];
/* ĐẤT DỰ TRỮ (đợt 6, chủ dặn chừa chỗ mở thêm ô đất): bãi cỏ đông nam, dưới chuồng rồng, giữa đường dọc x = 25 và đường ngang z = 12. Vừa một thửa 4 x 3 = 12 ô (ô 25 tới 36), tâm (31.3, 7.8). Không cho bày đồ trang trí lên đây. [x0, x1, z0, z1] */
export const RUONGMOI = [26.9, 35.7, 4.5, 11.1];   /* sân nhà: tâm x, z và nửa bề ngang, nửa bề sâu, chỗ để trang trí */
export const VUNG = { vuon: [0, 1.4], san: [0, 30.6], pho: [25.6, -1.4], get nha() { return [CHO.nha[0], min(CHO.nha[1] + 1.6, 12)]; }, cho: [-4.8, -5.6] };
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
export const khungVuon = n => { const hang = hang7 ? 7 : Math.min(6, Math.max(2, Math.ceil(Math.max(0, Math.min(24, n + 1) - 8) / 4) + 2)), x1 = (cot5 ? 2.5 : 2) * PX + .28; return [-x1, Z0 - PZ / 2 - .25, x1, Z0 + (hang - .5) * PZ]; };
/* vườn đang xem (vườn mình hay vườn hàng xóm) có bao nhiêu ô thì xếp theo bấy nhiêu: c5 = đã mở sang cột thứ năm, h7 = đã mở hàng thứ bảy */
export function datCot(c5, h7) { h7 = !!h7; if (h7 !== hang7) { hang7 = h7; const zr = RAOTRUOC + (h7 ? RAO7 : 0); [1, 2].forEach(i => { const v = TUONGV[i], g = GIUTN[i]; if (!v) return; v.z = zr + .7; if (g) g.z = v.z; }); if (trauV) trauV.z = zr + (h7 ? .05 : 1.5); }   /* vườn bảy hàng: hai pho tượng nhỏ trước cổng và trâu cày lùi xuống theo hàng rào */
  c5 = !!c5; if (c5 === cot5) return; cot5 = c5; BO = c5 ? 6.55 : 5.55; for (const o of O) { if (o.i >= 24) continue; const dx = viO(o.i)[0] - o.x; o.x += dx; o.g.x += dx; o.c.x += dx; for (const k of ['b', 'p']) if (o[k]) o[k].x += dx; } }
const R = (r, ...p) => Object.assign(p, { r });   /* đường có bề rộng riêng */
const DUONG = [[[-6.4, -4.4], [6.65, -4.4]], [[-6.4, -4.4], [-6.45, 7.1], [-9.6, 7.3], [-13.4, 8.7], [-20.6, 12.9], [-25.5, 13.4], [-60, 13.4]],   /* đợt 17 (chủ: "cái đường nhỏ dẫn vô nhà chính bỏ đi"): bỏ nhánh nhỏ R(.6, [-9.8, 7.3], [-14.6, 6.5], [-19.4, 6.4], [-23.4, 6.9], [-26.6, 7.0]) từng chạy từ ngã ba cạnh xe ba gác tới lối vào nhà (đợt 7). Vào nhà chính giờ đi đường làng lớn rồi rẽ lên lối gạch trước cửa */ [[6.65, -4.4], [6.65, 12.7 + DNAM]], R(.52, [2.9, -6.4], [2.9, -4.4]), R(.52, [-5.5, -6.9], [-5.6, -4.4]),   /* đợt 8 (chủ: chợ để gần nhà chính che mất đất nhà chính, dọn chỗ khác): chợ làng dời lên dãy sau đường trên của vườn, giữa ao sen và kho thóc, có lối nhỏ nối ra đường */ R(.52, [8.4, -5.8], [8.2, -4.7]), R(.55, [6.65, -1.5], [7.3, -1.5]), R(.55, [6.65, 4.4], [7.3, 4.4]), R(.55, [6.65, 10.3], [7.3, 10.3]), R(.55, [-6.4, -.6], [-7.5, -.6]), [[6.65, -4.4], [9.2, -4.9], [16.0, -5.1], [35.6, -5.0]], ...[17.3, 23.0, 28.7, 34.4].map(x => R(.52, [x, -6.6], [x, -5.1])), [[25.0, -5.0], [25.0, 12.0]], [[17.0, 12.0], [35.8, 12.0]], [[-6.45, 7.1], [-6.45, 12.7 + DNAM], [6.65, 12.7 + DNAM]], R(.95, [-6.45, 12.7 + DNAM], [-7.6, 15.6 + DNAM]), R(.95, [6.65, 12.7 + DNAM], [7.6, 15.6 + DNAM])];   /* đợt 26: vườn chính nới ra năm cột nên đường hai bên vườn lùi ra (trái -5,6 thành -6,4; phải 6,0 thành 6,65); đường dưới cùng biển tên làng, sân gạch và đình lùi xuống DNAM */
/* đợt 21 (chủ: "Làm con sông phía sau nhà đi"): con sông chảy từ rừng phía đông, men theo mép bắc làng (sau dãy kho, cửa hàng, xưởng), tới sau ao sen thì rẽ xuống một khúc bắc nam (chỗ bắc cầu khỉ) rồi chảy ngang sau lưng nhà chính và ra rừng phía tây. Nửa bề rộng 1,45 */
export const SONG = [R(1.45, [50, -14.9], [38, -14.1], [26, -14.6], [14, -14.0], [3, -14.5], [-8, -14.0], [-14.4, -14.1], [-17.3, -12.7], [-18.0, -10.6], [-19.8, -9.3], [-23.5, -8.8], [-28.5, -9.2], [-33.5, -8.7], [-38, -9.5], [-44, -10.4], [-50, -11.0])];
export const trongSong = (x, z, le = 0) => DAT0.song(x, z) > -le;
export const CHUONG = {}, O = [], BAM = [];
/* trong làng thì âm, vào rừng thì dương (cùng công thức với shader mặt đất) */
export const ngoai = (x, z) => min(max(abs(x - .4) - 37, -12 - z, z - 14.5), max(abs(x) - 16.5, 10 - z, z - 36.6 - DNAM));

/* ---------- vật: một tấm tranh đứng tại (x, z) ---------- */
const VAT = [], NAM = [];   /* VAT đứng, NAM nằm sát đất */
export function vat(ten, x, z, w, o = {}) { if (!HINH[ten]) { console.warn('thiếu tranh', ten); ten = 'bui'; } const v = { ten, x, y: 0, z, w, k: 1, sx: 1, sy: 1, lat: false, nghieng: 0, chan: .06, mo: 0, chop: 0, lay: 0, pha: hat0() * 9, al: 1, bong: 1, visible: true, uu: 0, lx: 0, hien: 1, ...o }; (o.nam ? NAM : VAT).push(v); if (v.bam) BAM.push(v); return v; }
export const bo = v => { for (const D of [VAT, NAM, BAM]) { const i = D.indexOf(v); if (i >= 0) D.splice(i, 1); } };
export const cao = v => v.w / tyLe(v.ten);
const CAYC = { cotthu: [5.6, .012], tre: [5.4, .02], dua: [5.0, .02], chuoi: [4.2, .02], dao: [4.8, .012], buihoa: [2.6, .012], bui: [1.7, .01], hoa: [1.35, .02], da: [1.6, 0], c_mai: [4.4, .012], c_tim: [4.6, .012], c_cam: [3.9, .012], c_lieu: [5.0, .02], c_phuong: [5.0, .012], c_thong: [3.8, .01], c_cau: [3.6, .02], c_da: [6.0, .008] };
const cay = (t, x, z, k = 1, o) => vat(t, x, z, CAYC[t][0] * k, { lay: CAYC[t][1], chan: t === 'bui' || t === 'hoa' || t === 'da' ? .16 : .05, lat: hat0() < .5, ...o });
const cum = (x, z, w = .9, o) => vat('co' + floor(hat0() * 7), x, z, w * rd(.85, 1.15), { chan: .1, lat: hat0() < .5, lay: .012, bong: 0, kieu: 3, ...o });   /* cụm cỏ hoa; kiểu 3: lá đổi màu theo mùa */
/* rào tre trước sau một dải liền, hai bên là hàng dâm bụt */
function rao(cx, cz, w, h, p, sau) { const H = 1.12, them = z => vat('rao', cx, z, w * 2, { R: [w * 2.02, 0, 0], U: [0, H, 0], H, chan: .02 }); if (sau) them(cz - h); them(cz + h);
  for (const s of [-1, 1]) for (let z = cz - h + .5; z < cz + h - .15; z += .74) { if (s === -p && abs(z - cz) < 1.0) continue; vat('v_dam', cx + s * (w + .02), z, 1.16, { chan: .1, lat: hat0() < .5 }); }
  for (let x = cx - w + .4; x < cx + w; x += rd(.9, 1.5)) cum(x, cz + h + .10, .8); }
const NHA = { hen: 'ch_ga', duck: 'ch_vit', pig: 'ch_heo', cow: 'ch_bo', deer: 'ch_huou', dragon: 'ch_rong' }, CON = { hen: ['ga', 1.12], duck: ['vit', .98], pig: ['heo', 1.5], cow: ['bo', 1.78], deer: ['huou', 1.45], dragon: ['rong', 1.75] };
let xe, xe0, be, cun, meo, nhaV, xeqV, khiV, cong, choL, trauV, dinhV, tenSv = null; const XUONGV = {}, TUONGV = []; let bankV; const CT = [];   /* CT: công trình cố định, dùng để tính chân đất và chỗ được xây */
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
  dinhV = ct('d_dinh', ...CHO.dinh, 11.0, { chan: .02, bam: { t: 'dinh' }, cua: [0, 1], cung: 1 });
  CHO.tuong.forEach(([x, z], i) => { const v = ct('tuong4', x, z, 1, { visible: false, bam: { t: 'tuong' }, cung: 1, l: 0, i }); ganTn(v, 4); TUONGV.push(v); const g = { ten: v.ten, x, z, w: v.w, k: 1, chan: v.chan, lat: false, bam: v.bam }; GIUTN.push(g); });
  xeqV = vat('xe_giong', ...CHO.xequa, 4.2, { chan: .1, visible: false, bam: { t: 'xequa' } }); khiV = vat('khi', ...CHO.khi, 1.9, { chan: .08, visible: false, tho: 1, bam: { t: 'khi' } });

  // vài cây to nép sát rìa làng, chừa đất trống cho người chơi
  [['c_phuong', 12.8, -11.0, 1], ['c_cau', 5.6, -11.3, 1], ['tre', -15.9, -9.6, 1.05], ['dua', -8.2, -11.2, 1.05], ['c_tim', 20.0, -11.2, .95], ['dao', 25.9, -11.2, .95], ['c_mai', 31.6, -11.2, .95], ['c_phuong', 36.6, -10.6, 1.0], ['c_da', 36.0, 13.4, .9], ['c_phuong', -36.4, -6.2, .95], ['c_cam', -37.2, 10.2, .85]].forEach(a => cay(...a));
  // chuồng
  /* chuồng gà, chuồng bò có nhà chuồng khác che bên phải: máng và chỗ con đi lại dồn sang trái cho dễ thấy */
  for (const k of L.NUOI) { const [x, z] = CHO[k], w = 3.4, h = 2.65, p = x < 0 ? -1 : 1; rao(x, z, w, h, p, k !== 'pig' && k !== 'cow'); const nha = ct(NHA[k], x + p * 1.25, z - 1.1, 4.3, { chan: .12, lat: p > 0, bam: { t: 'chuong', k }, cua: [0, 1], cung: 1 }), che = k === 'hen' || k === 'cow', le = che ? -1.3 : .2, mang = vat('mang', x + le, z + 1.75, 1.75, { chan: .2, bam: { t: 'chuong', k } }); CHUONG[k] = { x, z, w, h, le, px: che ? .55 : w - .8, nha, mang, day: { visible: false }, con: [], bong: null, san: 1 }; }
  // ô đất
  for (let i = 0; i < SOO; i++) { const [x, z] = viO(i), g = vat('o_co', x, z, 2.06, { nam: 1, nz: PZ / PX, lat: i % 3 === 1, visible: i < 24, rm: i >= 24 }); const c = vat('mam', x, z + .52, 1, { chan: .15, visible: false, cay: 1, rm: i >= 24 });   /* rm: ô thêm từ đợt 20, 26 không tính lúc rải cỏ hoa để cỏ hoa cả làng mọc đúng chỗ cũ */ O.push({ g, c, i, x, z, ma: '' }); }
  bienO = vat('bien', 0, 0, 1.25, { chan: .05, bam: { t: 'mo', i: 0 } });
  xe = vat('xe_khong', ...CHO.xe, 3.5, { chan: .10, bam: { t: 'xe' } });   /* đợt 6: chạm xe là giao hàng, bảng đơn mới là chỗ xem đơn */ xe0 = { x: xe.x, z: xe.z };
  for (const a of ['be', 'cun']) for (const d of a === 'be' ? ['dung', 'vay'] : ['dung', 'ngoi', 'ngu']) HINH[a + '_' + d] = HINH[a === 'be' ? 's_nv0' : 's_tc0'];
  be = nv(vat('be_dung', -1.6, -4.4, 2.0, { chan: .03, bam: { t: 'be' } }), 'be'); cun = nv(vat('cun_dung', -2.8, -4.7, 1.2, { chan: .05, bam: { t: 'cho' } }), 'cun'); meo = nv(vat('meo_ngoi', -2.0, -5.9, .92, { chan: .05, bam: { t: 'meo' } }), 'meo'); Object.assign(cun, { vx: 0, vy: 0, vz: 0, hen: 12, troi: 0 });
  cong = dao('congnhan', 6.6, 2, 2.25, [[6.6, -2], [6.6, Z0 + 5 * PZ]], { t: 'nhancong' }); choL = dao('cho_lua', 7.0, 7.4, 1.18, [[7.0, 7.4], [6.6, 1.4]], { t: 'cholam' });
  trauV = vat('trauc_0', -3.4, RAOTRUOC + 1.5, 3.5, { chan: .05, visible: false, bam: { t: 'cholam' } });
  // cụm cỏ mọc quanh chân công trình cố định
  for (const v of CT) if (!v.cung) coChan(v);
  // hoa cỏ rải quanh, chừa đường, sân và luống
  const chan = (x, z, r) => (abs(x) < 5 + r && z > -4 - r && z < 11 + r) || L.NUOI.some(k => abs(x - CHO[k][0]) < 3.6 + r && abs(z - CHO[k][1]) < 2.9 + r) || DAT0.doc(x, z, 0) > -.28 - r || DAT0.doc(x, z, 3) > -.3 - r || VAT.some(v => !v.rm && hypot(v.x - x, (v.z - z) * 1.3) < v.w * .42 + r);   /* rm: ô của ruộng mới (đợt 20) không tính, để hoa cỏ cả làng vẫn mọc đúng chỗ cũ; cỏ rơi vào ruộng mới thì nhổ ở dòng dưới */
  for (let t = 0, n = 0; t < 2600 && n < 46; t++) { const x = rd(-36, 37), z = rd(-12, 14.5), l = ['co', 'co', 'hoa', 'co', 'co', 'da', 'co', 'co'][floor(hat0() * 8)]; if (chan(x, z, .25)) continue; if (abs(DAT0.doc(x, z, 2)) < 9 && x < -17 && l !== 'co') continue; if (x < -17 && t % 5 < 3) { n++; continue; }   /* bãi xây để thoáng */ l === 'co' ? cum(x, z, .95, { tn: 1 }) : cay(l, x, z, rd(.5, .85), { tn: 1 }); n++; }
  for (const v of VAT.filter(v => v.tn && (trongRM(v.x, v.z, .6) || trongSong(v.x, v.z, .5) || (abs(v.x) < 5.75 && v.z > -3.7 && v.z < 14.4)))) bo(v);   /* đợt 26: hai dải cỏ hai bên vườn và dải dưới hàng luống thứ sáu giờ là chỗ của cột thứ năm, hàng thứ bảy: không để cỏ hoa mọc đè lên luống */
  { const da = VAT.find(v => v.ten === 'c_da' && abs(v.x - 36.0) < .01 && abs(v.z - 13.4) < .3); if (da) { da.x = 38.5; da.z += 1.1; } const tre = VAT.find(v => v.ten === 'tre' && abs(v.x + 15.9) < .01 && abs(v.z + 9.6) < .3); if (tre) { tre.x = -11.4; tre.z -= 2.3; } }   /* đợt 23: bụi tre lùi thêm về phía đông cho khỏi che đầu cầu lớn */   /* cây đa góc đông nam che mất cột phải của ruộng mới: dời ra sát rìa. Dời SAU khi rải cỏ để hoa cỏ cả làng không đổi chỗ */
  // rừng cây ôm quanh
  const RG = []; for (let t = 0; t < 24000 && RG.length < 640; t++) { const x = rd(-62, 63), z = rd(-34, 54 + DNAM); const ng = ngoai(x, z) - .5 + (x < -17 && z < 0 ? max(0, -5.4 - z + 6.6) * 0 : 0); if (ng < .3) continue; if (z > 14.5 && z < 36.6 + DNAM && abs(x) < 19 && ng < .9) continue; if (x < -35 && abs(z - 13.4) < 1.7 + (z > 13.4 ? 2.4 : 0)) continue; const gan = ng < 1.6, truoc = (z > 13 && ng < 8 && abs(x) > 17) || (z > 35 + DNAM && ng < 7); let l = gan || truoc ? ['buihoa', 'bui', 'hoa', 'bui', 'buihoa'][floor(hat0() * 5)] : ['c_cau', 'tre', 'cotthu', 'dua', 'chuoi', 'tre', 'dao', 'buihoa', 'c_cau', 'dua', 'c_phuong', 'c_mai', 'c_da'][floor(hat0() * 13)]; const rr = gan || truoc ? 1.15 : 2.15; if (RG.some(a => hypot(a[0] - x, (a[1] - z) * 1.15) < rr * .5 + a[2] * .5) || (ng < 3 && VAT.some(v => v.w > 2.5 && hypot(v.x - x, v.z - z) < v.w * .4))) continue; RG.push([x, z, rr]); cay(l, x, z, rd(.85, 1.2), { mo: kep((ng - 3) / 22, 0, .55), bong: ng < 5 ? 1 : 0, rg: 1 }); }
  for (const v of VAT.filter(v => v.rg && trongSong(v.x, v.z, v.w > 3 ? .55 : .3))) bo(v);   /* cây rừng mọc trúng lòng sông: nhổ SAU vòng rải, để cả cánh rừng đứng nguyên chỗ cũ */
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
export function bongTren(chu, ten, t, k = null, co = BONGNHO, them = 0) { const v = ten ? BAM.find(v => v.bam && v.bam.t === t && (k == null || v.bam.k === k) && !v.nam && v.visible) : null; if (!v) return bong(chu, '', 0, 0, 0); const h = cao(v) * v.k * .84; bong(chu, ten, v.x, h * LEN[1] + .45 + them, v.z + h * LEN[2], co); }   /* .84: tấm hình công trình thường còn một khoảng trống phía trên nóc */ export function datTin(co) { co = !!co; if (co === tinMoi) return; tinMoi = co; tinCo(); }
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
export function capChan() { if (hoan) return; const ds = []; for (const v of CT) if (v.visible) ds.push({ p: vung(v), dat: v.z > 14 ? 0 : v === nhaV ? .8 : v.cung ? .45 : 1, k: v.w > 3 ? 1 : .6 });   /* đợt 18: nhà chính, tượng, nhà chuồng (nền cứng) cũng có một viền đất hẹp quanh chân, chỗ chân lún xuống */ for (const v of DATDO) ds.push({ p: vung(v), dat: v.w > 3 && DAT0.doc(v.x, v.z, 3) < 0 ? .7 : 0, k: v.w > 3 ? .9 : .5 }); DAT0.chan(ds);
  anCo(); }
/* đồ người chơi: dựng, bỏ, tính lại chân */
export function themDo(m) { if (BOCUA[m.k]) napBo(BOCUA[m.k]); const M = MONX[m.k], v = vat(m.k, m.x, m.z, M.w, { chan: M.c, lat: !!m.l, xd: 1, mon: m, lay: CAYC[m.k] ? CAYC[m.k][1] : 0, tho: 0, chim: CAYC[m.k] ? 0 : 1 }); v.bam = { t: 'xd', v }; BAM.push(v); DATDO.push(v); capDo(v); return v; }
export function capDo(v) { for (const c of v.co || []) bo(c); v.co = v.w > 2.9 && DAT0.doc(v.x, v.z, 3) < 0 && !CAYC[v.ten] ? coChan(v, 1) : []; capChan(); }
export function boDo(v) { for (const c of v.co || []) bo(c); bo(v); const i = DATDO.indexOf(v); if (i >= 0) DATDO.splice(i, 1); }
/* khung hình của một vật trên màn (đơn vị thế giới): [trái, phải, trên, dưới] */
const khung = v => { const w = v.w * v.k, h = w / tyLe(v.ten); return [v.x - w * .42, v.x + w * .42, v.z * S2 - (1 - v.chan) * h * .93, v.z * S2 + v.chan * h]; }, giao = (a, b) => max(0, min(a[1], b[1]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[2], b[2])), dien = a => (a[1] - a[0]) * (a[3] - a[2]);
export const chanV = v => { const P = vien(v), r = v.w * v.k; if (P.length < 3) return [v.x - r * .36, v.x + r * .36, v.z - r * .28, v.z + r * .1]; const z = P.map(p => p[1]); return [P[0][0], P[P.length - 1][0], min(...z) - .5, max(...z)]; }, cham4 = (a, b, r = 0) => a[0] < b[1] + r && a[1] > b[0] - r && a[2] < b[3] + r && a[3] > b[2] - r;
const TENCT = { nha: 'nhà', kho: 'kho thóc', quay: 'cửa hàng', bang: 'bảng đơn hàng', bank: 'ngân hàng', cholang: 'chợ làng', dinh: 'đình làng', xuong: 'xưởng', chuong: 'chuồng', trang: 'chỗ chưng đồ quý', tuong: 'tượng Thần Nông' };
/* đặt được không: '' = được, còn lại là lý do. v: vat tạm có x, z, w, ten, chan; bỏ qua món tru */
export function xetCho(v, tru) {
  const c = chanV(v), K = khung(v), h = v.w / tyLe(v.ten), to = h > 1.5; for (const x of [c[0], v.x, c[1]]) for (const z of [c[2], c[3]]) if (ngoai(x, z) > -.5) return 'Ra khỏi làng rồi';
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 3; j++) if (DAT0.doc(tron(c[0], c[1], i / 6), tron(c[2], c[3], j / 3), 0) > -.05) return 'Chỗ này là đường đi';
  if (cham4(c, [-5.75, 5.75, -3.6, 16.9])) return 'Chỗ này là vườn'; if (cham4(c, RUONGMOI)) return 'Chỗ này để dành mở ruộng mới'; for (const x of [c[0], (c[0] + c[1]) / 2, c[1]]) for (const z of [c[2], (c[2] + c[3]) / 2, c[3]]) if (trongSong(x, z, .3)) return 'Chỗ này là sông'; for (const k in CHUONG) { const C = CHUONG[k]; if (cham4(c, [C.x - C.w - .5, C.x + C.w + .5, C.z - C.h - .1, C.z + C.h + .2])) return 'Chỗ này là chuồng'; if (to && giao(K, [C.x - C.w + .3, C.x + C.w - .3, (C.z - .6) * S2, (C.z + C.h - 1.1) * S2]) > .45) return 'Che mất chuồng'; }
  if (cham4(c, [CHO.ao[0] - 3.2, CHO.ao[0] + 3.2, CHO.ao[1] - 2.6, CHO.ao[1] + 2.6]) || cham4(c, [CHO.xe[0] - 1.8, CHO.xe[0] + 1.8, CHO.xe[1] - .8, CHO.xe[1] + 1.4]) || cham4(c, [CHO.xequa[0] - 2.1, CHO.xequa[0] + 2.1, CHO.xequa[1] - .6, CHO.xequa[1] + .6])) return 'Chỗ này đã có đồ của làng';
  if (to && giao(K, [-5.25, 5.25, -3.3 * S2, 15.3 * S2]) > .35) return 'Che mất luống cây'; for (const g of GIUTN) if (cham4(c, chanV(g), .1) || (v.z > g.z && giao(K, khung(g)) > dien(khung(g)) * .12)) return 'Chỗ này để dành cho tượng Thần Nông';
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
const MUA = { xuan: [1.16, 1.05, 1.0, .88, .5, .4, .15, 0, 1, 1, 1, 150], ha: [1.1, .97, 1.12, .8, .5, .4, .15, 0, 1, 1, 1, 0], thu: [1.42, 1.0, .82, .8, .42, .33, .12, .5, .80, .66, .22, 0], dong: [1.22, .98, .92, .68, .44, .37, .2, .34, .62, .56, .27, 0] };
let muaDang = ''; const HOAMUA = [];
export const muaCanh = () => muaDang;
export function datMua(m) { if (!MUA[m]) m = 'ha'; if (m === muaDang) return; muaDang = m; const M = MUA[m]; DAT0.uMua.value.set(M[0], M[1], M[2], M[3]); DAT0.uKho.value.set(M[4], M[5], M[6], M[7]); LOP.uCoM.value.set(M[8], M[9], M[10]);
  for (const v of HOAMUA.splice(0)) bo(v); const gieo = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(2027);   /* hạt giống cố định: lần nào vào hoa cũng mọc đúng chỗ cũ */
  for (let t = 0; t < 6000 && HOAMUA.length < M[11]; t++) { const x = -36.5 + gieo() * 73.5, z = -11.5 + gieo() * 25.5, k = gieo(), l = gieo(); if (ngoai(x, z) > -1 || (abs(x) < 6 && z > -4.6 && z < 12.1) || trongRM(x, z, .3) || trongSong(x, z, .45) || DAT0.doc(x, z, 0) > -.5 || DAT0.doc(x, z, 3) > -.4 || DAT0.doc(x, z, 1) > -.6) continue;
    if (abs(x - CHO.ao[0]) < 3.6 && abs(z - CHO.ao[1]) < 3) continue; if (VAT.some(v => !v.tn && v.w > .9 && abs(v.x - x) < v.w * .5 + .25 && z > v.z - cao(v) * .3 && z < v.z + .6)) continue;
    HOAMUA.push(l < .62 ? vat('hoa', x, z, CAYC.hoa[0] * (.42 + k * .34), { lay: CAYC.hoa[1], chan: .16, lat: l < .3, tn: 1, bong: 0 }) : cum(x, z, .5 + k * .3, { tn: 1 })); }
  anCo(); }

/* biển tên máy chủ. Đợt 26 (chủ: "tên server dời ra trước đất của đình đi, đừng để giữa đình và ruộng nữa"): biển ra đứng ở mép trước sân đình (phía nam, chỗ vào sân), không còn chen giữa cổng vườn và mái đình.
   Đặt sau đồ của người chơi, chỗ nào vướng thì tự né sang bên */
const ZTEN = QUANG[0][1] + QUANG[0][3] - 1.3, TTSV = { 1: [['d_tenmz', 0, ZTEN, 3.1, .05]], 2: [['d_tendn', 0, ZTEN, 3.2, .05]] };
export function trangSv(n) { for (const [k, x, z, w, c] of TTSV[n] || []) { const v = vat(k, x, z, w, { chan: c, tn: 1, chim: 1 }); if (DATDO.some(g => cham4(chanV(v), chanV(g), .1)) && (!timCho(v, x, z) || hypot(v.x - x, v.z - z) > 7)) { bo(v); continue; } CT.push(v); tenSv = v; } }
/* đợt 16 (chủ: kiếm mấy chỗ chưa đẹp sửa luôn): biển tên đứng sau lưng đình. Nhìn về vườn thì biển hiện trọn, nhưng kéo màn xuống sân đình là mái đình che mất nửa dòng chữ, trông như lỗi.
   Nên nóc mái sắp lên tới mép dưới tấm chữ là biển mờ nhanh rồi ẩn hẳn, kéo màn về vườn thì hiện lại. Mái mới che phần cọc (một phần tư phía dưới tấm hình) thì biển vẫn hiện đủ;
   che tới 38% là ẩn hẳn (tấm chữ của biển Mazoo bắt đầu từ 35%, biển Đất Nặn từ 45% tính từ dưới lên).
   NOCDINH: nóc mái ở quãng giữa nằm thấp hơn mép trên tấm hình đình chừng 10,5% (hai đầu đao và mặt trời giữa nóc nhô cao hơn), đo trên tranh/k1/cat/d_dinh.png.
   Chỉ tính khi biển nằm ngay sau đình (biển phải né đồ của người chơi sang chỗ khác thì thôi) */
const NOCDINH = .105;
function bienTick(dt) { const v = tenSv, d = dinhV; if (!v || !v.visible) return; let a = 1; if (d && d.visible && v.z < d.z && abs(v.x - d.x) < (d.w + v.w) * .5) { const h = cao(v), H = cao(d) * d.k, [, y0] = chieu(v.x, 0, v.z), [, y1] = chieu(v.x, h * LEN[1], v.z + h * LEN[2]), [, yd] = chieu(d.x, H * LEN[1], d.z + H * LEN[2]), [, yb] = chieu(d.x, 0, d.z), r = (yd + (yb - yd) * NOCDINH - y0) / max(1, y0 - y1); a = kep((r + .38) / .13, 0, 1); } v.al = abs(a - v.al) < .01 ? a : tron(v.al, a, 1 - exp(-dt * 10)); }

/* ---------- ĐỒ GIỮ VƯỜN hiện ngay ngoài cảnh (đợt 5, 23/12/2026): bù nhìn giữa ruộng, rào tre quanh vườn, bẫy kẹp trước vườn, nhà chó, camera, bảng tên bị dán giấy.
   Hình nằm ở ô 'giu' của tấm thứ ba (tranh/giu.py), vườn nào có đồ mới nạp. Rào và bù nhìn không nhận chạm nên luống vẫn bấm được như thường.
   g = { hn: bù nhìn, rao, bay: số bẫy, cho: 0 không nuôi, 1 no, 2 đói, cam, giay: số tờ, hang: số hàng luống đã mở, nha: 1 = vườn mình (hiện bóng nhắc việc) } ---------- */
/* đợt 17 (chủ: "bẫy để phía sau hàng rào đi", "làm cái cổng có tên người chơi ở chỗ trống của hàng rào luôn"): hàng rào trước lùi ra z 11,3 (sát mép cỏ, cách mép đường 0,66)
   để giữa hàng luống cuối (hết ở z 9,15) và rào có một dải cỏ rộng 2: bẫy nằm trong dải này, tức phía sau rào mà mép trên của rào (che tới z 9,94) không che mất bẫy. Chỗ trống giữa hai tấm rào là cổng */
const RAOTRUOC = Z0 + 5.5 * PZ + 2.05, RAO7 = PZ, RAO5 = PX / 2, CONGW = 3.75;   /* RAOTRUOC: rào trước cách mép hàng luống thứ sáu chừng 2 (cổng cao, đứng gần hơn là che luống); RAO7: vườn đã mở hàng thứ bảy thì rào trước, cổng, bẫy lùi xuống đúng một hàng; RAO5: vườn đã mở cột thứ năm thì rào hai bên nới ra nửa ô */   /* CONGW: bề ngang cả cổng (tính cả hai đoạn rào con hai bên); tấm biển tên rộng chừng 1,36, cao 0,3 */
export const GIUV = [], CHOGIU = { cho: [-3.9, -5.85], bang: [4.82, -3.42], cam: [-4.76, -3.46] }; const GIUB = { cho: { bamB: { t: 'giu', k: 'cho' } }, giay: { bamB: { t: 'giu', k: 'cho' } } }; let giuMa = '', giuLan = 0;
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
    if (g.cam) them('cam', 'gv_cam', CHOGIU.cam[0] - c5x, CHOGIU.cam[1], .74, { chan: .03, bam: { t: 'giu', k: 'cho' } });
    if (g.hn) them('hn', 'gv_bunhin', g.c5 ? PX / 2 : 0, Z0 + PZ * max(1, floor(g.hang / 2)) - PZ / 2, 1.42, { chan: .02, lay: .007, bong: .8 });
    if (g.cho) { const v = them('cho', 'gv_nhacho', ...CHOGIU.cho, 1.56, { chan: .05, bam: { t: 'giu', k: 'cho' } }); if (DATDO.some(d => cham4(chanV(v), chanV(d), .1))) timCho(v, ...CHOGIU.cho, v); }
    /* bẫy nằm trong vườn, giữa hàng luống cuối và hàng rào trước. Có rào thì bẫy dạt ra hai bên, tránh chỗ cổng (cổng và chùm hoa trên cột cổng cao hơn rào nên che mất bẫy đặt sau nó) */
    const coCong = !!HINH.gv_cong, tranh = g.rao || coCong;   /* đợt 23 (chủ: "Khi hàng rào không còn thì cổng bảng tên vẫn hiện chứ"): cổng có tên luôn đứng đó, có rào hay không; bẫy vì vậy luôn dạt ra hai bên cổng */
    const zr = RAOTRUOC + (g.h7 ? RAO7 : 0), rx = g.c5 ? RAO5 : 0;
    for (let i = 0; i < g.bay; i++) them('bay', 'gv_bay', tranh ? [-3.15, 2.75, -2.05][i] : [-2.7, 2.6, -.05][i], zr - (tranh ? [1.38, 1.34, 1.44][i] : [1.32, 1.26, 1.14][i]), .8, { chan: .16, lat: i === 1, bong: .5, bam: { t: 'giu', k: 'rao' } });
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
const TRAU = { d: 1, qd: 0, cho: 0, luong: [], s: 0 }, TRAUD = ['trauc_0', 'trauc_1', 'trauc_2', 'trauc_1'];
function trauTick(dt) {
  const g = trauV; if (!g.visible) { TRAU.luong.length = 0; return; } if ((TRAU.cho -= dt) > 0) g.ten = 'trauc_0';
  else { const b = .95 * dt; g.x += b * TRAU.d; TRAU.qd += b; g.lat = TRAU.d < 0; g.ten = TRAUD[floor(TRAU.qd / .27) % 4]; if (g.x * TRAU.d > 3.4) { g.x = 3.4 * TRAU.d; TRAU.d *= -1; TRAU.cho = rnd(1.6, 3.4); }
    const cx = g.x - TRAU.d * 1.42; if (random() < dt * 2.4) hat('dat', cx, .15, g.z + .05, 1); if ((TRAU.s += b) > .34) { TRAU.s = 0; TRAU.luong.push({ x: cx + rnd(-.05, .05), z: g.z + rnd(-.05, .05), t: 0, k: rnd(.5, .72), l: random() < .5 }); if (TRAU.luong.length > 60) TRAU.luong.shift(); } }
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
export function datCanh({ xuong, tuong, xequa, khi, vua, cong: c, lua, cay }) {
  for (const k in XUONGV) XUONGV[k].v.mo = xuong[k] || XUONGV[k].v.dangXay ? 0 : -.42;
  let doiT = 0; TUONGV.forEach((v, i) => { const l = min(4, tuong[i] || 0); if (l === v.l) return; const cu = v.l; v.l = l; doiT = 1; if (!l) { v.visible = false; return; } if (T > 3 && !v.dangXay && l > cu) { if (!cu) { ganTn(v, l); v.visible = true; v.hien = 0; } xayLen(v, () => { if (v.l) ganTn(v, v.l); }, { bac: l }); } else { ganTn(v, l); v.visible = true; } }); if (doiT) capChan(); if (xequa && !xeqV.visible) nay(xeqV); xeqV.visible = !!xequa; if (xequa) xeqV.ten = xequa === 'fert' ? 'xe_phan' : 'xe_giong';
  if (khi && !khiV.visible) { nay(khiV, .3); hat('khoi', khiV.x, .6, khiV.z, 8); } khiV.visible = !!khi; khiV.k = vua ? 1.3 : 1; cong.g.visible = !!c; choL.g.visible = !!lua; trauV.visible = !!cay;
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
function xdVe(xoay) { for (const x of XD) { const v = x.v, t = x.t, W = v.w * 1.06, H = max(x.h0, 1) * 1.02, len = muot(.05, .42, t), xuong = muot(1.72, 2.05, t); if (len > 0 && xuong < 1) { const o = HINH.gian, k = len, c = v.chan * x.h0;
      /* giàn tre là tranh đất nặn gần vuông (đợt 10): ôm vừa công trình, nhà bè ngang hay tượng cao thì chỉ kéo dãn tối đa 1,3 lần cho khỏi méo, phần dư để giàn nhô lên khỏi mái */
      let Wg = v.w * 1.02, Hg = max(x.h0, 1) * 1.12; const tl = o[2] / o[3] * 1.3; if (Wg > Hg * tl) Hg = Wg / tl; else if (Hg * o[2] / o[3] > Wg * 1.3) Wg = Hg * o[2] / o[3] / 1.3;
      for (const d of [-1, 1]) { const O0 = [o[0] + (d < 0 ? 0 : o[2] / 2), o[1] + o[3] * (1 - k), o[2] / 2, o[3] * k], hh = Hg * k; xoay('gian', v.x + d * Wg * (.25 + xuong * .22), hh / 2 * LEN[1] - c * LEN[1] - xuong * .5, v.z + .12 + hh / 2 * LEN[2] - c * LEN[2], Wg / 2, hh, -d * xuong * .5, 0, 1 - xuong, O0); } }
    if (t > .5 && t < 1.75) for (const d of [-1, 1]) { const o = HINH.bua, s = sin((t - .5) / .24 * PI + (d > 0 ? 0 : PI / 2)), k = 1.25; xoay('bua', v.x + d * W * .36, .5 + v.hien * x.h0 * .5, v.z + .2, k, k * o[3] / o[2], d * (.2 + abs(s) * .9), 0, muot(.5, .62, t) * (1 - muot(1.6, 1.75, t)), null, d > 0); }
    if (t > 1.78 && t < 3.0) { const u = (t - 1.78) / 1.22, o = HINH.cotsang; for (const d of [-.32, 0, .32]) xoay('cotsang', v.x + d * W, x.h0 * .62, v.z - .05, W * .34, x.h0 * 1.5, 0, 1, (1 - u) * .55 * muot(0, .15, u)); } }
  for (const r of VONGS) { if (r.t < 0) continue; const u = r.t / r.d, s = r.r * 2 * (.25 + .95 * (1 - (1 - u) ** 3)); LOP.ghi(LOP.duoi, r.x, .02, r.z + s * .36, 1, s, 0, 0, (1 - u) * .9, 0, 0, -s * .72, 1, HINH.vong, false, 0, 0, 0, 0); } }

/* ---------- nhân vật và thú cưng: chép dải dáng vào ô để sẵn trên tấm tranh lớn ---------- */
const DAT = {};
export async function doiNguoi(ai, id) {   /* ai: 'be' | 'cun' */
  if (DAT[ai] === id) return; DAT[ai] = id; const r = ai === 'be' ? be : cun, ma = NVH[id] ? id : ai === 'be' ? 'na' : 'cun', D = NVH[ma], t = await new THREE.TextureLoader().loadAsync(duong(`${DUONGTRANH}nv/${ma}.webp`)); if (DAT[ai] !== id) return; t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; const [W, H0] = D.o, [kw, kh] = D.k;
  for (const k of Object.keys(HINH)) if (k.startsWith(ai + '_')) delete HINH[k]; TA.generateMipmaps = false; D.p.forEach((d, j) => { const S = HINH[(ai === 'be' ? 's_nv' : 's_tc') + j]; if (j === D.p.length - 1) TA.generateMipmaps = true; /* chỉ dựng lại các tầng thu nhỏ một lần */ ve.copyTextureToTexture(t, TA, new THREE.Box2(new THREE.Vector2(j * W, 0), new THREE.Vector2(j * W + W, H0)), new THREE.Vector2(S[0], S[1])); HINH[ai + '_' + d] = [S[0] + 12, S[1] + 12, kw, kh]; }); t.dispose();
  r.id = ma; r.B = D.p.filter(d => d[0] === 'b'); r.bay = !!D.bay; r.D = D; r.W = ai === 'be' ? 2.2 / D.c * kw / kh : D.w; r.H = r.W * kh / kw; r.lx = -D.n; r.dang = ''; r.hd = null; r.g.bam && (r.g.w = r.W); if (D.p.includes('n0')) coBuoc(r); else { r.V = 0; doi(r, r.bay ? 'f1' : 'dung'); } if (r.bay) { r.g.y = 1.3; r.vx = r.vy = r.vz = 0; r.g.chan = 0; } else { r.g.y = 0; r.g.q = 0; r.g.t2 = ''; r.g.lay = 0; r.g.chan = .05; } nay(r.g, .25);
}

/* ---------- nhân vật: đổi dáng vẽ + nhún, nghiêng ---------- */
function nv(v, ten) { const H = v.w / tyLe(v.ten); return { g: v, ten, pha: random() * 9, v: 0, hd: null, dang: '', W: v.w, H, W0: v.w, H0: H, le: 0, B: [], lx: 0, tq: 1 }; }
const doi = (r, d) => { if (!HINH[r.ten + '_' + d]) d = d === 'ngu' && HINH[r.ten + '_ngoi'] ? 'ngoi' : d === 'an' || d === 'chay' ? 'dung' : r.ten === 'be' && d !== 'dung' ? 'vay' : 'dung'; if (r.dang === d) return; r.dang = d; const t = r.ten + '_' + d; r.g.ten = t; if (r.D && r.D.k) { r.g.w = r.W; r.g.lx = r.lx; return; } const T0 = HINH[t], G = HINH[r.ten === 'meo' ? 'meo_ngoi' : r.ten + '_dung']; r.g.w = r.W * T0[2] / G[2]; };
/* quay mặt: ép hẹp rồi mở ra như lật tấm bìa, không đổi hướng cái rụp */
const quayMat = (r, lat, dt) => { const g = r.g; if (r.V) return 1; if (g.lat !== lat) { r.tq -= dt * 9; if (r.tq <= .12) { g.lat = lat; r.tq = .12; } } else if (r.tq < 1) r.tq = min(1, r.tq + dt * 9); return r.tq; };
/* ---------- BƯỚC ĐI VẼ TAY ----------
   Mỗi dáng là một tấm vẽ: n0 sải chân, n1 thu chân, n2 sải chân kia, n3 đứng (nhìn ngang, quay phải); t0, t2 nhấc từng chân, t1 đứng (đi về phía mình); s0, s1, s2 (đi ra xa).
   Máy chỉ lật tấm theo quãng đường đã đi, không bẻ, không nghiêng, không nhún hình. */
const NHIP = { ngang: ['n0', 'n1', 'n2', 'n1'], truoc: ['t0', 't1', 't2', 't1'], sau: ['s0', 's1', 's2', 's1'] }, DUNG = { ngang: 'n3', truoc: 't1', sau: 's1' };
/* góc nhìn theo hướng đi, có độ ì để không đổi qua đổi lại khi đi chéo */
const gocDi = (cu, dx, dz) => { const x = abs(dx), z = abs(dz); if (x < 1e-4 && z < 1e-4) return cu; if (cu === 'ngang' ? x > z * .62 : x > z * 1.15) return 'ngang'; return dz > 0 ? 'truoc' : 'sau'; };
function coBuoc(r) { const g = r.g; Object.assign(r, { V: 1, goc: 'truoc', qd: 0, hx: 0, hz: 0, dung: 9, px: g.x, pz: g.z, tq: 1, dang: '' }); Object.assign(g, { nghieng: 0, sx: 1, sy: 1, buoc: 0, lx: r.lx, w: r.W }); tam(r, 't1', false); return r; }
/* thú không có t2, s2 thì lật gương tấm t0, s0; bộ nào còn thiếu tấm nhìn trước, sau thì dùng tấm nhìn ngang */
const tam = (r, d, lat) => { const g = r.g, co = d => HINH[r.ten + '_' + d]; if (!co(d) && d[1] === '2' && d[0] !== 'n' && co(d[0] + '0')) { d = d[0] + '0'; lat = !lat; } if (!co(d)) { d = d[1] === '1' || d[1] === '3' ? 'n3' : d[1] === '2' ? 'n2' : 'n0'; lat = !!r.trai; } r.dang = d; g.ten = r.ten + '_' + d; g.lat = lat; };
function buocCD(r, dt) {
  const g = r.g, D = r.D, dx = g.x - r.px, dz = g.z - r.pz; r.px = g.x; r.pz = g.z; let l = hypot(dx, dz), q = dt > 0 ? l / dt : 0; if (q > 16) q = l = 0; const di = q > .12, em = 1 - exp(-dt * 14); r.v = q; g.y = 0; g.sy = g.sx = 1;
  if (di) { r.dung = 0; r.hx = tron(r.hx, dx / dt, em); r.hz = tron(r.hz, dz / dt, em); const goc = gocDi(r.goc, r.hx, r.hz); if (goc !== r.goc) { r.goc = goc; r.qd = 0; } if (abs(r.hx) > .2) r.trai = r.hx < 0;
    const buoc = r.W * D.k[1] / D.k[0] * D.c * (D.s || .4) * .5; r.qd += min(l, dt * buoc * 11.5); const i = floor(r.qd / buoc) % 4; tam(r, NHIP[r.goc][i], r.goc === 'ngang' && !!r.trai); }
  else { r.dung += dt; if (r.dung > .3) r.goc = r.huong || 'truoc'; if (r.ngu && HINH[r.ten + '_ngu']) tam(r, 'ngu', !!r.trai); else if (r.ngoi && HINH[r.ten + '_ngoi']) tam(r, 'ngoi', !!r.trai); else tam(r, DUNG[r.goc], r.goc === 'ngang' && !!r.trai); g.sy = 1 + sin(T * 2.2 + r.pha) * .008; }
  if (r.hd) { r.hd.t += dt; const u = r.hd.t / r.hd.d, k = r.hd.k; if (u >= 1) r.hd = null; else if (!di) { if (k === 'vay') { tam(r, NHIP.truoc[floor(r.hd.t * 5) % 4], false); } else { g.y = (k === 'nhay' ? abs(sin(u * PI * 2)) : sin(u * PI)) * .55; tam(r, u > .5 ? 't2' : 't0', false); } } }
}
/* thú cưng, vật nuôi: cũng chỉ lật tấm vẽ theo quãng đường đã đi, không nhún, không bẻ chân bằng máy. Vật nuôi trong chuồng có bốn tấm n0..n3, thú cưng có năm tấm b1..b5 */
function cuDong(r, dt, v) {   /* v = tốc độ đang đi */
  if (r.V) return buocCD(r, dt);
  const g = r.g, M = HINH[r.ten + '_n0'] && NVH[r.ten], n = r.B.length; let d = r.ten === 'meo' ? (sin(T * .05 + 1) > .2 ? 'ngu' : 'ngoi') : 'dung', sy = 1;
  if (v > 0) { r.qd = (r.qd || 0) + v * dt; d = M ? NHIP.ngang[floor(r.qd / (r.H * M.s * .5)) % 4] : n ? r.B[floor(r.qd / (r.H * .17)) % n] : 'dung'; }
  else { r.pha += dt * 2.2; sy = 1 + sin(r.pha) * .008; if (r.an) d = sin(r.pha * 1.2) > -.5 ? 'an' : 'dung'; else if (r.ngu) d = 'ngu'; else if (r.ngoi) d = 'ngoi'; }
  if (M && d === 'dung') d = 'n3'; if (r.dang !== d) doi(r, d); if (M) { const b = d[0] === 'n' && d !== 'ngu'; g.lx = b ? -M.n : 0; if (b) g.w = Math.sqrt(r.W * r.H * M.k[0] / M.k[1]) * .97; }   /* cùng diện tích với tấm đứng cũ nên con không phình ra khi bước */
  g.y = 0; g.buoc = 0; g.nghieng = 0; g.sx = r.tq < 1 ? max(.12, r.tq) : 1; g.sy = sy;
}
function toi(r, x, z, v, dt) { const p = r.g, dx = x - p.x, dz = z - p.z, l = hypot(dx, dz); if (l < .08) return true; const b = min(l, v * dt); p.x += dx / l * b; p.z += dz / l * b; if (abs(dx) > .12) { if (r.D && r.D.k) r.mat = dx < 0; else p.lat = dx < 0; } return false; }
/* người, chó không bước vào vườn: chỉ đi dải đường phía trên (z = LO) và hai bờ hai bên (x = ±BO), nên không che luống */
const LO = -4.4; let BO = 5.55;   /* vườn năm cột thì bờ đi nằm ra tới đường làng (datCot) */
const buocKe = (r, x, z) => { const p = r.g; if (p.z > LO + .35) return abs(x) > BO - .6 && x * p.x > 0 && z > LO + .35 ? [p.x, z] : [p.x, LO]; return z > LO + .35 && abs(p.x - x) > .12 ? [x, LO] : [x, z]; };
function vong(r, x, z, v, dt) { const [a, b] = buocKe(r, x, z), t = toi(r, a, b, v, dt); return t && abs(a - x) < .3 && abs(b - z) < .1; }
/* việc ngoài luống: dụng cụ tự bay tới làm, bé đứng bờ vườn chỉ huy */
let viec = null; const DC = [], DCU = { tuoi: 't_binhdo', gat: 't_liem', gieo: 't_xeng', sau: 't_vot', phan: 't_bao' }, lauDC = d => d.k === 'phan' ? 1.7 : d.k === 'tuoi' ? 1.35 : .85;
export function beLam(i, k, loai) { const o = O[i]; DC.push({ i, loai, k: DCU[k] ? k : 'gieo', x: o.x, z: o.z + .5, t: 0, r: 0 }); if (DC.length > 8) DC.shift(); const p = be.g, s = p.z > LO + .35 ? Math.sign(p.x) : o.x < 0 ? -1 : 1; viec = { x: s * BO, z: kep(o.z + .4, -2.4, Z0 + 6 * PZ + .4) }; }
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
export const moBe = (x, z) => { for (const r of [be, cun]) { const g = r.g, che = x != null && z - .3 < g.z && abs(g.x - x) < 2.6 && g.z - z < 4.5; g.al = tron(g.al, che ? .22 : 1, .2); } };   /* đang xếp đồ thì người, thú đứng chắn phía trước mờ đi */
export const beVay = () => { be.hd = { k: 'vay', t: 0, d: 1.7 }; }, beNhay = () => { be.hd = { k: 'nhay', t: 0, d: 1.4 }; };
export const conKeu = k => { if (k === 'cho') { if (cun.bay) { cun.hen = 0; return; } cun.nghi = 0; cun.hd = { k: 'tung', t: 0, d: .6 }; } else nay(meo.g, .22); };
let ranh = 0;
/* lúc rảnh bé không đứng chắn trước tượng, nhà chó, ông khỉ, con mèo, cũng không nấp sau bảng tên, cột camera. Đợt 16: trước chỉ né một khoảng cố định 2,1 quanh tượng, tượng lên cấp to ra là bé, cún và mèo đứng đè lên chân tượng ngay màn vào làng.
   Giờ tính các khoảng còn trống trên lối trước vườn theo bề ngang thật của từng thứ rồi chọn trong đó; cho x0 thì lấy chỗ trống gần x0 nhất */
const NGHI = 3.6;   /* bé chỉ đứng nghỉ trong quãng giữa lối: ra sát hai đầu thì cún ngồi cạnh bị mép màn điện thoại cắt mất */
const NEGIU = { gv_nhacho: .5, gv_bangten: .65, gv_cam: .55 };   /* nhà chó nằm sau lối, bảng tên và cột camera nằm ngay trước lối: bé đứng trùng là che nhau */
const khoangNghi = () => { const cam = [], t = TUONGV[0]; if (t.visible) cam.push([t.x, t.w / 2 + .9]); for (const v of GIUV) if (NEGIU[v.ten]) cam.push([v.x, v.w / 2 + NEGIU[v.ten]]); if (khiV.visible) cam.push([khiV.x, khiV.w / 2 + .5]); if (meo.g.visible) cam.push([meo.g.x, meo.g.w / 2 + .75]); let ds = [[-NGHI, NGHI]]; for (const [c, r] of cam) ds = ds.flatMap(([a, b]) => [[a, min(b, c - r)], [max(a, c + r), b]].filter(([p, q]) => q - p > .12)); return ds; };
const choNghi = x0 => { const ds = khoangNghi(); if (!ds.length) return x0 ?? rnd(-NGHI, NGHI); if (x0 != null) { let t = x0, d = 99; for (const [a, b] of ds) { const x = kep(x0, a, b), e = abs(x - x0); if (e < d) { d = e; t = x; } } return t; } let u = random() * ds.reduce((s, [a, b]) => s + b - a, 0); for (const [a, b] of ds) { if (u <= b - a) return a + u; u -= b - a; } return ds[0][0]; };
/* mèo nằm cạnh chân tượng chứ không nằm đè lên: tượng to ra thì mèo nhích ra theo */
const choMeo = () => { const t = TUONGV[0]; return t.visible ? min(-2, t.x - t.w / 2 - .6) : -2; };
function beTick(dt) {
  let v = 0; if (be.hd && viec && be.hd.k === 'vay' && be.hd.t > .5) be.hd = null;
  if (viec && !be.hd) { v = 6.2; ranh = 0; be.dich = null; if (vong(be, viec.x, viec.z, v, dt)) { v = 0; viec = null; be.mat = be.g.x > 0; be.hd = { k: 'vay', t: 0, d: .9 }; } }
  else if (!viec && !be.hd) { ranh += dt; const bo = be.g.z > LO + .35; if (!be.dich && ranh > (bo ? 4 : 6)) { ranh = bo ? 0 : rnd(-4, 0); if (!bo && random() < .4) beVay(); else be.dich = [bo ? choNghi(be.g.x * .8) : choNghi(), LO + rnd(-.3, .3)]; } if (!be.dich && !bo && (be.soat = (be.soat || 0) - dt) < 0) { be.soat = 1.2; const x = choNghi(be.g.x); if (abs(x - be.g.x) > .3) be.dich = [x, LO + rnd(-.3, .3)]; }   /* đang đứng chắn (vừa vào làng, tượng vừa lên cấp, khỉ vừa ghé) thì bước sang chỗ trống */ if (be.dich) { v = 2.6; if (vong(be, ...be.dich, v, dt)) { be.dich = null; v = 0; } } }
  quayMat(be, !!be.mat, dt); cuDong(be, dt, v); cun.bay ? bayTick(dt) : cunTick(dt); daoTick(cong, dt); daoTick(choL, dt); trauTick(dt); khiTick(dt); meo.g.x = tron(meo.g.x, choMeo(), 1 - exp(-dt * 4)); cuDong(meo, dt, 0); dcTick(dt);
}
/* thú chạy bộ: theo sau lưng chủ, lúc rảnh thì ngồi, tung tăng một vòng quanh chủ, rồi ngủ */
function cunTick(dt) {
  const p = be.g, q = cun.g, xa = hypot(p.x - q.x, p.z - q.z); let vc = 0;
  const tg = TUONGV[0], gt = tg.visible && abs(p.x - tg.x) < tg.w / 2 + 2.6, ben = gt ? (p.x < tg.x ? -1 : 1) : p.lat ? 1 : -1;   /* đợt 16: bé đứng gần tượng thì cún ngồi phía ngoài, không chen vào trước chân tượng */
  if (xa > 2.4 || cun.theo) { cun.quanh = 0; cun.theo = xa > 1.35; vc = kep(xa * 2.1, 2.4, 9); vong(cun, p.x + ben * .9, p.z + .12, vc, dt); if (!cun.theo) vc = 0; cun.nghi = 0; cun.ne = 0; }
  else if (cun.ne || (cun.nghi > .6 && ((gt && abs(q.x - tg.x) < tg.w / 2 + .8) || (abs(q.x - p.x) < .75 && abs(q.z - p.z) < .6)))) { cun.quanh = 0; cun.ne = vong(cun, p.x + ben * .9, p.z + .12, 2.6, dt) ? 0 : 1; vc = cun.ne ? 2.6 : 0; cun.nghi = cun.ne ? .7 : 0; }   /* theo chủ tới nơi mà lại ngồi ngay trước tượng, hoặc bị chủ bước tới đứng che mất, thì lon ton sang bên cạnh chủ */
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
export function soCon(k, n) { const C = CHUONG[k], [ten, w] = CON[k]; while (C.con.length > n) bo(C.con.pop().g); while (C.con.length < n) { const r = nv(vat(ten + '_dung', C.x + rnd(-2.3, 1.2), C.z + rnd(.1, 1.9), w, { chan: .06, lat: random() < .5, bam: { t: 'chuong', k } }), ten); r.cho = rnd(0, 3); C.con.push(r); nay(r.g); } }
export const cheChuong = (k, mo) => { const C = CHUONG[k]; C.mo = mo; C.nha.mo = mo ? 0 : -.38; C.mang.visible = mo; };
function danTick(dt) {
  for (const k in CHUONG) { const C = CHUONG[k]; C.mang.mo = C.day.visible ? 0 : -.45; for (const r of C.con) { let v = 0; r.an = false;
    if (r.dich) { r.ngu = 0; v = k === 'cow' || k === 'pig' || k === 'dragon' ? .8 : 1.2; if (toi(r, ...r.dich, v, dt)) { if (r.vean) { r.cho = rnd(2, 5); r.anT = 1; } else if (random() < .28) { r.ngu = 1; r.cho = rnd(4, 9); } r.dich = null; v = 0; } }
    else if ((r.cho -= dt) < 0) { r.anT = 0; r.vean = C.day.visible && random() < .45; const p = C.x < 0 ? -1 : 1; r.dich = r.vean ? [C.x + C.le + rnd(-1.3, 1.4), C.z + 1.35 + rnd(-.1, .1)] : [C.x + rnd(-C.w + .8, C.px), C.z + rnd(.1, C.h - .55)]; if (!r.vean && r.dich[0] * p > C.x * p && r.dich[1] < C.z + .6) r.dich[1] = C.z + rnd(.7, 1.9); r.cho = rnd(1.5, 5); }
    else if (r.anT) r.an = true; else if (!r.ngu && k !== 'pig' && sin(T * .7 + r.pha * .1) > .55) r.an = true; for (const q of C.con) if (q !== r) { const dx = r.g.x - q.g.x, dz = (r.g.z - q.g.z) * 1.6, d = hypot(dx, dz), xa = (r.g.w + q.g.w) * .42; if (d < xa) { const l = (xa - d) * dt * 1.6 / (d + .05); r.g.x = kep(r.g.x + dx * l, C.x - C.w + .7, C.x + C.px + .1); r.g.z = kep(r.g.z + (dz || .1) * l, C.z + .05, C.z + C.h - .45); } } cuDong(r, dt, v); } }
}
export function conVui(k) { for (const r of CHUONG[k].con) { r.ngu = 0; nay(r.g, .25); hat('tim', r.g.x, 1.3, r.g.z, 2); } }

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
  if (ma === o.ma) return false; const cu = o.ma; o.ma = ma; c.visible = gd > 0; if (!gd) return cu !== ''; c.lay = gd === 3 ? .012 : .022; if (cu) nay(c, .3); return true;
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
    if (v.R) { g(LOP.dung, v.x, 0, v.z, 0, ...v.R, 1, ...v.U, 0, o, v.lat, 0, 0, 0, 0); g(LOP.bong, v.x, 0, v.z, 0, ...v.R, .85, DO[0] * h, 0, DO[2] * h, 1, o, v.lat, 0, 0, 0, 0); continue; }
    const c = v.chan * h, x = v.x + (v.lx ? (v.lat ? -v.lx : v.lx) * w : 0), lay = v.buoc ? -v.buoc : v.lay, pha = v.buoc ? v.pb : v.pha; let kieu = v.kieu || 0, cs = c;
    if (v.chim && MUC.v) { const r = hangChim(v.ten); if (r >= 0) { const [cm, cung] = lunCua(v, w0, h0); cs = c + cm; kieu = 4 + r * 2 + (cung ? 1 : 0) + kep(cm / max(.05, h * (v.hien < 1 ? v.hien : 1)), .002, .9); } }   /* công trình lún vào đất: vẽ thấp xuống cm, ve25 xoá phần dưới mặt đất. Mức đồ hoạ nhẹ (MUC.v = 0) thì bỏ, đỡ cho máy yếu ba lần lấy mẫu mỗi điểm ảnh */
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
function treoVe(v, w, h, c) { const N = NEO[v === nhaV ? nhaTen : v.ten]; if (!N || v.dangXay || v.hien < 1) return; const o = HINH['treo_' + AOB], q = HINH['hh_' + AOB], C1 = LEN[1], C2 = LEN[2], X = u => v.x + (v.lat ? .5 - u : u - .5) * w, Y = t => (1 - t) * h - c;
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
const VUA = { x: 0, z: 11, kc: 60 }, MAPB = [-37.8, -12.6, 38.6, 37 + DNAM];
const kepQ = (x, z, kc = Q.kc) => { const u = kep((kc - Q.kTu) / max(1, VUA.kc - Q.kTu), 0, 1); x = kep(x, tron(-32, VUA.x, u), tron(31, VUA.x, u)); return [x, kep(z, tron(-11, VUA.z, u), tron(13 + (19 + DNAM) * kep((20 - abs(x)) / 6, 0, 1), VUA.z, u))]; }, datMay = (x, z, kc) => { may.position.set(x, sin(DOC) * kc * XAMAY, z + cos(DOC) * kc * XAMAY); may.lookAt(x, .4, z); may.updateMatrixWorld(); };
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
  for (; kc < 900; kc *= 1.03) { const s = kc * .5 / innerHeight; for (let i = 0; i < 4; i++) { datMay(cx, cz, kc); const P = [chieu(x0, 0, z0), chieu(x1, 0, z0), chieu(x0, 0, 14.5), chieu(x1, 0, 14.5), chieu(-16.5, 0, z1), chieu(16.5, 0, z1), chieu(x0, C * LEN[1], z0 + C * LEN[2]), chieu(x1, C * LEN[1], z0 + C * LEN[2])]; a = min(...P.map(p => p[0])); b = max(...P.map(p => p[0])); c = min(...P.map(p => p[1])); d = max(...P.map(p => p[1])); cx += (a + b - L0 - R0) / 2 * s; cz += (c + d - T0 - B0) / 2 * s / sin(DOC); } if (b - a <= R0 - L0 && d - c <= B0 - T0) break; }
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
export function trung(x, y) {
  for (const b of BONG) { const c = b.userData.chu; if (!b.visible || !c || !c.bamB) continue; const [x0, y0] = chieu(b.position.x, b.position.y, b.position.z), [x1] = chieu(b.position.x + b.scale.x * .5, b.position.y, b.position.z); if (hypot(x - x0, y - y0) < max(20, x1 - x0)) return c.bamB; }   /* bóng nhắc việc trên xe, nhà chó, bảng tên: chạm vào bóng cũng như chạm vào món đó */
  const thay = oThay(x, y); if (thay) return thay.g.bam; const p = datTai(x, y); let r = null, zz = -99; for (const v of BAM) { if (!v.visible || !v.bam || v.nam) continue; const h = cao(v) * v.k, w = v.w * v.k, [x0, y0] = chieu(v.x, 0, v.z), [x1] = chieu(v.x + w / 2, 0, v.z), [, y1] = chieu(v.x, h * LEN[1], v.z + h * LEN[2]); if (abs(x - x0) < max(18, (x1 - x0) * .86) && y < y0 + (y0 - y1) * .1 && y > y0 - (y0 - y1) * .86 && v.z > zz) { zz = v.z; r = v.bam; } }
  if (p) { const o = O.find(o => o.g.visible && abs(p.x - o.x) < PX / 2 && abs(p.z - o.z) < PZ / 2); if (o) return o.g.bam; }
  if (!r || r.t === 'be' || r.t === 'cho' || r.t === 'meo') { let c = null; for (const o of O) { const v = o.c; if (!v.visible) continue; const h = cao(v) * v.k, [x0, y0] = chieu(v.x, 0, v.z), [x1] = chieu(v.x + v.w / 2, 0, v.z), [, y1] = chieu(v.x, h * LEN[1], v.z + h * LEN[2]); if (abs(x - x0) < (x1 - x0) * .8 && y < y0 && y > y1 && (!c || v.z > c.c.z)) c = o; } if (c) return c.g.bam; }  /* chạm ngọn cây cũng tính là chạm luống, cây được ưu tiên hơn bé và chó mèo */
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
export function chay(moiKhung) {
  /* nhịp vẽ đúng ước số của tần số màn (60, 75, 90, 120, 144 Hz): cứ đều đặn n nhịp vẽ một khung. Bình thường khoảng 60–90 khung một giây cho máy mát; đang kéo hay lia máy mà máy còn sức thì vẽ hết cỡ màn cho thật mượt */
  let cu = performance.now(), dem = 0, moc = cu, no = 0, nn = 0, hz = 16.7, nhanh = 1, dNhanh = 0, tNhanh = 0; const DO0 = [];
  const khung = t => { requestAnimationFrame(khung); if (document.hidden) { cu = t; return; } const d0 = t - cu; cu = t; no += d0; if (d0 > 2 && d0 < 40) { DO0.push(d0); if (DO0.length >= 41) { DO0.sort((a, b) => a - b); hz = DO0[14]; DO0.length = 0; } }
    const dong = giu.size || Q.dich || hypot(Q.vx, Q.vz) > .4, b0 = max(1, Math.round(16.7 / hz)), b = dong && nhanh && MUC.v ? 1 : b0; if (++nn < b && no < 30) return; nn = 0;
    if (b < b0) { tNhanh += no; dNhanh++; if (tNhanh > 900) { if (tNhanh / dNhanh > hz * 1.45) nhanh = 0; tNhanh = dNhanh = 0; } }   /* chạy hết cỡ mà không kịp thì thôi, về nhịp thường */
    const dt = min(.05, no / 1000); no = 0; T += dt; uT.value = T; dem++; if (t - moc > 1000) { thongke.fps = Math.round(dem * 1000 / (t - moc)); thongke.hz = Math.round(1000 / hz); dem = 0; moc = t; thongke.ve = ve.info.render.calls; thongke.tam = ve.info.render.triangles; tuChinh(); }
    beTick(dt); danTick(dt); nayTick(dt); xdTick(dt); roiTick(dt); xeTick(dt); hatTick(dt); phaoTick(dt); caTick(dt); for (const b of BONG) if (b.visible) b.position.y = b.userData.y + sin(T * 3 + b.userData.p) * .1;
    quayTick(dt); bienTick(dt); { const u = DAT0.uLuoi; u.value += (luoiD - u.value) * (1 - exp(-dt * 8)); } moiKhung && moiKhung(dt, T); xepLop(); veKhung(); }; requestAnimationFrame(khung);
}
/* máy hụt hơi thì bớt nét, vẫn hụt thì hạ mức. Nếu bớt hai lần mà số khung không nhích lên thì là trình duyệt tự ghìm nhịp (tiết kiệm pin, cửa sổ phụ), trả lại nét như cũ */
let tran = 60, f0 = 0, bot = 0; function tuChinh() {
  const f = thongke.fps; if (T < 6 || document.hidden || f < 8) return; tran = max(tran, min(60, f));   /* dưới 8 khung là cửa sổ bị che, không phải máy yếu */ if (f < min(50, tran * .85)) { ranhMay = 0; if (++hut < 3) return; hut = 0; if (!bot) f0 = f; if (bot >= 2 && f < f0 * 1.12) { tran = f; bot = 0; neTL = 1; return co(); }
    if (neTL > .72) { neTL = max(.7, neTL - .15); bot++; co(); } else if (MUC.chon === 'tu' && MUC.v > 0 && f < 40) { MUC.v--; bot = 0; neTL = 1; co(); } return; }
  hut = 0; if (neTL < 1 && f >= min(57, tran * .96) && lanLen < 6) { if (++ranhMay >= 8) { ranhMay = 0; lanLen++; neTL = min(1, neTL + .15); bot = 0; co(); } } else ranhMay = 0;
}