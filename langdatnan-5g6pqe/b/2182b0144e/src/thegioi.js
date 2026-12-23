/* Thế giới tranh đứng: nông trại, chuồng, sân đình, khu xây dựng, nhân vật, máy quay, hiệu ứng. Hình: assets/k1/tranh.webp + ct.webp (tranh/dong.py gom lại). */
import * as THREE from 'three';
import * as L from './luat.js'; const MONX = L.MON;
import { uT, tN, hauKy } from './dep.js';
import { HINH, DAY, DUONGTRANH, MAUBO } from './tranh.js'; import { NVH } from './nvat.js';
import { taoLop, matDat, tyLe, LEN } from './ve25.js'; import * as RN from './roi.js'; import { KHOP } from './khop.js'; import { duong } from './nap.js';

const V3 = THREE.Vector3, { sin, cos, PI, min, max, abs, random, floor, hypot, exp, atan2, sign } = Math, kep = (x, a, b) => min(b, max(a, x)), tron = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + random() * (b - a);
const hat0 = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(77), rd = (a, b) => a + hat0() * (b - a);
export const canh = new THREE.Scene(); export const may = new THREE.PerspectiveCamera(28, 1, 1, 260);
let ve, T = 0, HK, LOP, TA, DAT0; const noi = new THREE.Scene();
export const thongke = { fps: 60 }, nghe = { keu: () => {} };

/* ---------- dựng ---------- */
export async function dung(canvas) {
  ve = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); ve.outputColorSpace = THREE.SRGBColorSpace; ve.info.autoReset = false; canh.background = new THREE.Color('#2f5a24'); if (L.THU) thongke.R = ve;
  const tl = new THREE.TextureLoader(), nap = (u, lap) => tl.loadAsync(duong(DUONGTRANH + u)).then(t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = lap ? 4 : 1; if (lap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  const [ta, tb, co1, gach, san] = await Promise.all([nap('tranh.webp'), nap('ct.webp'), nap('nen_co.webp', 1), nap('nen_gach.webp', 1), nap('nen_san.webp', 1)]);
  LOP = taoLop(ta, tb); HK = hauKy(ve, MAUBO); canh.add(LOP.duoi.m, LOP.dung.m); DAT0 = matDat(LOP, { co: co1, gach, san }, { duong: DUONG, san: L.NUOI.map(k => [CHO[k][0], CHO[k][1], 3.45, 2.75]), bai: BAICO, quang: QUANG }, tN, MAUBO.co); canh.add(DAT0.m);
  TA = ta; xepCanh(); capChan(); datMuc(); for (const t of [ta, tb, co1, gach, san]) ve.initTexture(t); addEventListener('resize', co);
}
/* vẽ thử một khung lúc còn màn chào, để máy biên dịch xong chương trình vẽ rồi mới vào chơi */
export function lamNong() { quayTick(0); xepLop(); veKhung(); }
/* mức đồ hoạ: 2 đẹp, 1 vừa, 0 nhẹ; 'tu' = máy tự hạ khi giật. Mỗi mức có hạn số điểm ảnh, màn to mấy cũng không vượt */
export const MUC = { v: 2, chon: localStorage.getItem('ldn_dohoa') || 'tu' }; const HANDIEM = [1.1e6, 2.1e6, 3.6e6];
export function chonMuc(k) { MUC.chon = k; localStorage.setItem('ldn_dohoa', k); MUC.v = k === 'tu' ? 2 : +k; datMuc(); }
function datMuc() { neTL = 1; hut = 0; bot = 0; tran = 60; if (MUC.chon !== 'tu') MUC.v = +MUC.chon; co(); }
let neTL = 1, hut = 0, ranhMay = 0, lanLen = 0;   /* độ nét tự co 70–100% khi máy hụt hơi */
/* 23/12/2026 (chủ: trên điện thoại bị viền xanh trên dưới): Safari iPhone cho trang chạy dưới thanh trạng thái và thanh địa chỉ, nên khung vẽ rộng thêm TRAN.t phía trên, TRAN.d phía dưới; toạ độ chạm vẫn tính theo phần nhìn thấy (chieu, datTai trừ TRAN.t) */
const TRAN = { t: 0, d: 0, h: 1 };
function co() { const cs = getComputedStyle(document.documentElement), w = innerWidth, h0 = innerHeight; TRAN.t = parseFloat(cs.getPropertyValue('--tt')) || 0; TRAN.d = parseFloat(cs.getPropertyValue('--td')) || 0; const h = TRAN.h = h0 + TRAN.t + TRAN.d; ve.setPixelRatio(min(devicePixelRatio || 1, [1, 1.5, 2][MUC.v], Math.sqrt(HANDIEM[MUC.v] / max(1, w * h))) * neTL); ve.setSize(w, h, false); const t = ve.getDrawingBufferSize(new THREE.Vector2()); if (MUC.v) HK.co(t.x, t.y); const b = MUC.v ? 2.5 : 3.5; LOP.rt.setSize(max(2, t.x / b | 0), max(2, t.y / b | 0)); LOP.uK.value.set(1 / t.x, 1 / t.y); may.aspect = w / h0; gocMay(w, h0); if (h > h0) may.setViewOffset(w, h0, 0, -TRAN.t, w, h); else { may.clearViewOffset(); may.updateProjectionMatrix(); } Q.kMin = w < h ? 18 : 15; Q.kMax = w < h ? 60 : 50; }

/* ---------- vị trí ---------- */
export const CHO = { nha: [-4.9, -7.7], kho: [2.9, -8.1], quay: [8.6, -7.7], bang: [-8.9, 9.6], xe: [-10.8, 5.6], hen: [10.6, -1.6], cow: [10.6, 4.3], pig: [10.6, 10.2], duck: [-11.0, -.6], ao: [-11.6, -7.0],
  deer: [20.6, .7], dragon: [29.4, .7], banh: [17.3, -8.1], ruou: [23.0, -8.1], bep: [28.7, -8.1], hoa: [34.4, -8.1], bank: [19.6, 10.2], cholang: [-18.6, 3.2], xom: [-13.9, 5.0], khi: [4.6, -5.55], xequa: [13.2, -5.0], tuong: [[.05, -5.95], [-4.5, 12.0], [4.5, 12.0]], dinh: [0, 23.2], xay: [-22.6, 8.4],
  dc: { fountain: [10.2, 30.6], statue: [0, 31.6], castle: [-10.2, 30.6], tree: [-5.0, 28.6] } }, CHO2 = { tree: [5.0, 28.6] };
export const QUANG = [[0, 25, 15.2, 10.6]];   /* sân đình lát gạch Bát Tràng */
const BAICO = [[0, 1.6, 7.3, 11.4], [25.2, -1.2, 11.4, 9.6], [25.6, 9.4, 11.6, 3.8], [-26.4, .3, 9.9, 5.0], [-26.4, 11.0, 9.9, 3.6]];   /* bãi cỏ cắt phẳng; hai bãi phía tây là khu xây dựng */
export const VUNG = { vuon: [0, 1.4], san: [0, 26.6], pho: [25.6, -1.4], xay: [-27, 5.4], cho: [-17.5, 4.0] };
const THUTU = [[1, 0], [2, 0], [0, 0], [1, 1], [2, 1], [0, 1], [3, 0], [3, 1]]; for (let r = 2; r < 6; r++) for (const c of [1, 2, 0, 3]) THUTU.push([c, r]);
export const viO = i => { const [c, r] = THUTU[i]; return [-3.15 + c * 2.1, -2.3 + r * 2.1]; };
const R = (r, ...p) => Object.assign(p, { r });   /* đường có bề rộng riêng */
const DUONG = [R(.52, [-4.7, -6.3], [-4.7, -4.4]), [[-5.6, -4.4], [6.0, -4.4]], [[-5.6, -4.4], [-5.7, 7.1], [-10, 7.0], [-22, 6.2], [-40, 6.4]], [[6.0, -4.4], [6.0, 12.7]], R(.52, [2.9, -6.4], [2.9, -4.4]), R(.52, [8.4, -5.8], [8.2, -4.7]), R(.55, [6, -1.5], [7.1, -1.5]), R(.55, [6, 4.4], [7.1, 4.4]), R(.55, [6, 10.3], [7.1, 10.3]), R(.55, [-5.6, -.6], [-7.5, -.6]), [[6.0, -4.4], [9.2, -4.9], [16.0, -5.1], [35.6, -5.0]], ...[17.3, 23.0, 28.7, 34.4].map(x => R(.52, [x, -6.6], [x, -5.1])), [[25.0, -5.0], [25.0, 12.0]], [[17.0, 12.0], [35.8, 12.0]], [[-5.7, 7.1], [-5.7, 12.7], [6.0, 12.7]], R(.95, [-5.7, 12.7], [-7.6, 15.6]), R(.95, [6.0, 12.7], [7.6, 15.6])];
export const CHUONG = {}, O = [], BAM = [];
/* trong làng thì âm, vào rừng thì dương (cùng công thức với shader mặt đất) */
export const ngoai = (x, z) => min(max(abs(x - .4) - 37, -12 - z, z - 14.5), max(abs(x) - 16.5, 10 - z, z - 36.6));

/* ---------- vật: một tấm tranh đứng tại (x, z) ---------- */
const VAT = [], NAM = [];   /* VAT đứng, NAM nằm sát đất */
export function vat(ten, x, z, w, o = {}) { if (!HINH[ten]) { console.warn('thiếu tranh', ten); ten = 'bui'; } const v = { ten, x, y: 0, z, w, k: 1, sx: 1, sy: 1, lat: false, nghieng: 0, chan: .06, mo: 0, chop: 0, lay: 0, pha: hat0() * 9, al: 1, bong: 1, visible: true, uu: 0, lx: 0, hien: 1, ...o }; (o.nam ? NAM : VAT).push(v); if (v.bam) BAM.push(v); return v; }
export const bo = v => { for (const D of [VAT, NAM, BAM]) { const i = D.indexOf(v); if (i >= 0) D.splice(i, 1); } };
export const cao = v => v.w / tyLe(v.ten);
const CAYC = { cotthu: [5.6, .012], tre: [5.4, .02], dua: [5.0, .02], chuoi: [4.2, .02], dao: [4.8, .012], buihoa: [2.6, .012], bui: [1.7, .01], hoa: [1.35, .02], da: [1.6, 0], c_mai: [4.4, .012], c_tim: [4.6, .012], c_cam: [3.9, .012], c_lieu: [5.0, .02], c_phuong: [5.0, .012], c_thong: [3.8, .01], c_cau: [3.6, .02], c_da: [6.0, .008] };
const cay = (t, x, z, k = 1, o) => vat(t, x, z, CAYC[t][0] * k, { lay: CAYC[t][1], chan: t === 'bui' || t === 'hoa' || t === 'da' ? .16 : .05, lat: hat0() < .5, ...o });
const cum = (x, z, w = .9, o) => vat('co' + floor(hat0() * 7), x, z, w * rd(.85, 1.15), { chan: .1, lat: hat0() < .5, lay: .012, bong: 0, ...o });   /* cụm cỏ hoa */
/* rào tre trước sau một dải liền, hai bên là hàng dâm bụt */
function rao(cx, cz, w, h, p, sau) { const H = 1.12, them = z => vat('rao', cx, z, w * 2, { R: [w * 2.02, 0, 0], U: [0, H, 0], H, chan: .02 }); if (sau) them(cz - h); them(cz + h);
  for (const s of [-1, 1]) for (let z = cz - h + .5; z < cz + h - .15; z += .74) { if (s === -p && abs(z - cz) < 1.0) continue; vat('v_dam', cx + s * (w + .02), z, 1.16, { chan: .1, lat: hat0() < .5 }); }
  for (let x = cx - w + .4; x < cx + w; x += rd(.9, 1.5)) cum(x, cz + h + .10, .8); }
const NHA = { hen: 'ch_ga', duck: 'ch_vit', pig: 'ch_heo', cow: 'ch_bo', deer: 'ch_huou', dragon: 'ch_rong' }, CON = { hen: ['ga', 1.12], duck: ['vit', .98], pig: ['heo', 1.5], cow: ['bo', 1.78], deer: ['huou', 1.45], dragon: ['rong', 1.75] };
/* đồ có sẵn trong làng: [tên, x, z, bề ngang] */
const TRANG = [
  // sân trước nhà, quanh luống
  ['d_tulip', -8.2, -5.6, 1.7], ['d_ghe', 5.15, -6.0, 1.9], ['d_thung', -2.35, -6.25, 1.0], ['d_thung', -8.3, -8.4, 1.1], ['d_rom', 5.5, -10.6, 2.4], ['lu', -1.35, -9.4, 1.5], ['d_huongduong', -8.6, -10.4, 1.7],
  ['d_xehoa', 11.9, -6.4, 1.9], ['d_oaihuong', -7.6, 7.9, 1.15], ['d_cau', -9.0, -4.35, 2.7], ['d_xichdu', -14.4, -10.2, 2.6], ['d_chim', -15.2, -2.4, 1.3], ['d_ghe', -15.0, -5.6, 1.9],
  // phố nghề, gốc đa giếng nước
  ['d_tulip', 15.0, -3.1, 1.6], ['d_thung', 24.0, -3.2, 1.0], ['d_thung', 26.0, -3.2, 1.0], ['d_oaihuong', 23.4, 5.2, 1.2], ['d_oaihuong', 26.6, 5.2, 1.2], ['d_ban', 34.6, 5.0, 2.2], ['d_xichdu', 34.9, 1.4, 2.6], ['d_chim', 34.0, -3.0, 1.25], ['gieng', 28.0, 10.0, 2.5], ['d_ghe', 34.9, 10.6, 2.0], ['lu', 29.9, 9.4, 1.3], ['d_tulip', 23.0, 13.8, 1.7], ['d_tulip', 27.0, 13.8, 1.7], ['d_ong', 16.0, 13.4, 2.1], ['d_huongduong', 36.0, 13.6, 1.8],
  // phía tây: chợ và đường làng
  ['d_ong', -16.4, 10.6, 2.2], ['d_rom', -20.4, -1.6, 2.2], ['d_thung', -15.9, 5.0, 1.1], ['d_ban', -16.4, 13.0, 2.0],
  // lối vào sân đình
  ['d_xaygio', 12.6, 20.6, 2.0], ['d_ghe', -12.4, 21.6, 2.0], ['d_trong', -7.4, 23.0, 2.2]];
const CHAN = { d_xichdu: .1, d_chim: .08, d_xaygio: .1, d_huongduong: .12, d_cau: .2, d_xehoa: .14, d_ban: .16, d_tulip: .12, d_ghe: .12, d_thung: .1, d_rom: .08, lu: .12, gieng: .16, den: .05, d_co: .02, d_trong: .08, d_vom: .1, d_lancan: .06, d_bontron: .3, d_oaihuong: .12, d_soicon: .14, d_dentrang: .14, d_bienmz: .13, d_tohe: .12, d_banxoay: .16, d_khoidat: .2, d_tenmz: .05, d_tendn: .05 };
let bien, xe, xe0, be, cun, meo, quayTT = [], nhaV, xeqV, khiV, cong, choL, choC; const XUONGV = {}, DCV = {}, BONV = {}, TUONGV = []; let bankV; const CT = [];   /* CT: công trình cố định, dùng để tính chân đất và chỗ được xây */
/* tượng Thần Nông: mỗi cấp một pho, cấp càng cao càng lớn. Chỗ 0 là tượng chính ở đầu vườn (tượng nhà mình, rồi tới cấp cao nhất), hai chỗ kia nhỏ hơn, đứng hai góc vườn phía trước */
const TNCAO = [0, 2.9, 3.6, 4.4, 5.3], TNCHAN = [0, .1, .1, .1, .1], GIUTN = []; const ganTn = (v, l) => { v.ten = 'tuong' + l; v.w = TNCAO[l] * (v.i ? .5 : 1) * tyLe(v.ten); v.chan = TNCHAN[l]; };
export const XV = XUONGV;
const ct = (...a) => { const v = vat(...a); CT.push(v); return v; };
function xepCanh() {
  nhaV = ct('nha', ...CHO.nha, 7.2, { chan: .10, bam: { t: 'nha' }, cua: [.30, .52] }); ct('kho', ...CHO.kho, 5.5, { chan: .14, bam: { t: 'kho' }, cua: [.40, .62] }); ct('cho', ...CHO.quay, 5.6, { chan: .10, bam: { t: 'quay' }, cua: [.4, .6] }); ct('bang', ...CHO.bang, 3.9, { chan: .10, bam: { t: 'bang' }, cua: [0, 1] });
  vat('ao', CHO.ao[0], CHO.ao[1], 6.4, { chan: .42, uu: -2.2, bong: 0 }); for (let i = 0; i < 15; i++) { const a = PI * (.02 + i / 14 * .96); cum(CHO.ao[0] + cos(a) * 3.1, CHO.ao[1] + sin(a) * 2.55 + .15, .9); }
  vat('trau', -13.4, 11.4, 2.7, { chan: .07, bam: { t: 'trau' }, tho: 1 }); vat('rom', -14.9, 9.0, 2.4, { chan: .14 });
  [[-7.7, -4.1], [8.3, 12.6], [-7.2, 10.6], [7.9, -5.5], [-10.0, 21.6], [10.0, 21.6]].forEach(([x, z], i) => { vat('den', x, z, i > 3 ? 1.9 : 1.7, { chan: .05, lat: i % 2 > 0 }); quayTT.push({ x, z }); });
  // phố nghề: bốn xưởng, ngân hàng, chợ làng
  for (const k of L.XUONG) XUONGV[k] = { v: ct('x_' + k, ...CHO[k], 5.4, { chan: .12, bam: { t: 'xuong', k }, cua: [.42, .6] }), x: CHO[k][0], z: CHO[k][1], bong: null };
  bankV = ct('nganhang', ...CHO.bank, 5.9, { chan: .15, bam: { t: 'bank' }, cua: [.3, .5] }); ct('cholang', ...CHO.cholang, 7.2, { chan: .10, bam: { t: 'cholang' }, cua: [.2, .8] }); vat('bienxom', ...CHO.xom, 2.0, { chan: .06, bam: { t: 'xom' } });
  // sân đình: đình làng giữa, thuỷ đình bên trái, hòn non bộ bên phải, tượng trâu vàng và đôi bonsai phía trước
  ct('d_dinh', ...CHO.dinh, 12.6, { chan: .03, bam: { t: 'dinh' }, cua: [0, 1], cung: 1 });
  for (const [k, ten, w, c] of [['castle', 'tt_laudai', 8.2, .20], ['fountain', 'tt_hocaca', 7.4, .20], ['statue', 'tt_tuongdai', 5.0, .16], ['tree', 'tt_bonsai', 3.1, .14]]) DCV[k] = [CHO.dc[k], CHO2[k]].filter(Boolean).map((p, i) => ct(ten, ...p, w, { chan: c, bam: { t: 'trang', k }, cua: [0, 1], lat: i > 0, visible: false })), BONV[k] = [CHO.dc[k], CHO2[k]].filter(Boolean).map(p => vat('d_bontron', p[0], p[1], k === 'tree' ? 2.3 : 3.3, { chan: .3, bam: { t: 'trang', k } }));
  for (const [x, z] of [[-14.2, 17.4], [14.2, 17.4], [-14.2, 25.4], [14.2, 25.4]]) vat('d_co', x, z, 2.5, { chan: .02, lat: x > 0, lay: .02 });
  for (const x of [-13.0, -10.7, -8.4, -6.1, 6.1, 8.4, 10.7, 13.0]) vat('d_lancan', x, 35.4, 2.4, { chan: .06 }); for (const x of [-12.9, -10.6, 10.6, 12.9]) vat('d_lancan', x, 14.75, 2.4, { chan: .06 }); for (const x of [-9.2, 9.2]) vat('d_thung', x, 14.9, 1.2, { chan: .1 }); for (const x of [-4.5, 4.5]) vat('d_thung', x, 35.4, 1.25, { chan: .1 }); for (const x of [-3.4, 3.4]) vat('d_tulip', x, 35.3, 1.5, { chan: .12 });
  for (const [x, z, k] of [[5.0, 23.3, .62], [4.1, 23.9, .55], [-4.7, 22.0, .5], [5.15, 21.75, .6], [4.7, 22.6, .5]]) vat('buihoa', x, z, 2.6 * k, { chan: .08, lat: x < 4.5 });
  CHO.tuong.forEach(([x, z], i) => { const v = ct('tuong4', x, z, 1, { visible: false, bam: { t: 'tuong' }, cung: 1, l: 0, i }); ganTn(v, 4); TUONGV.push(v); const g = { ten: v.ten, x, z, w: v.w, k: 1, chan: v.chan, lat: false, bam: v.bam }; GIUTN.push(g); });
  xeqV = vat('xe_giong', ...CHO.xequa, 4.2, { chan: .1, visible: false, bam: { t: 'xequa' } }); khiV = vat('khi', ...CHO.khi, 1.9, { chan: .08, visible: false, tho: 1, bam: { t: 'khi' } });
  bien = vat('bien', ...CHO.xay, 1.7, { chan: .05, bam: { t: 'xay' } }); cum(CHO.xay[0] - .3, CHO.xay[1] + .1, .8); cum(CHO.xay[0] + .4, CHO.xay[1] + .12, .7);
  // viền quanh luống: cỏ hoa chen nhau, không thành hàng cứng
  for (let x = -4.3; x < 4.6; x += .62) cum(x + rd(-.1, .1), 10.62 + rd(-.06, .1), .95); for (const d of [-1, 1]) for (let z = -2.9; z < 10.4; z += .66) hat0() < .22 ? cay('hoa', d * 4.66, z, .5) : cum(d * 4.66 + rd(-.08, .08), z, .85);
  for (const x of [-3.2, -1.1, 1.1, 3.2]) vat('d_thung', x, 10.66, .95, { chan: .1 });
  for (const [t, x, z, w] of TRANG) { const v = vat(t, x, z, w, { chan: CHAN[t] ?? .16, lat: /ban|ghe|thung|oai|huongd/.test(t) && hat0() < .5, lay: /oai|huongd/.test(t) ? .015 : 0 }); if (w > 1.8) CT.push(v); }
  // cây to trong làng
  [['dua', -8.9, -10.2, 1.05], ['c_phuong', 10.6, -10.8, 1], ['chuoi', 12.6, -9.2, .9], ['c_tim', 14.6, -10.4, 1], ['c_cau', -8.9, -4.9, .8], ['c_cau', 7.6, 1.5, .7], ['c_cau', 7.6, 7.4, .7], ['c_cau', 5.4, -11.2, 1], ['tre', -15.9, -8.6, 1.05], ['tre', -12.6, -11.3, 1], ['c_mai', -9.6, 14.0, .82], ['c_cau', -.8, -11.2, 1.05],
   ['c_tim', 20.0, -10.9, .95], ['dao', 25.9, -10.9, .95], ['c_mai', 31.6, -10.9, .95], ['c_phuong', 36.6, -10.4, 1.0], ['c_lieu', 36.6, -4.2, .95], ['c_cam', 15.4, 2.0, .8], ['c_da', 31.8, 11.0, 1.0], ['c_cau', 15.4, 8.4, .9], ['c_cau', 23.0, 9.6, .8],
   ['c_lieu', -16.2, -3.2, .9], ['c_cau', -14.4, 2.2, .85], ['c_cau', -22.8, 2.0, .85], ['c_phuong', -36.2, -2.8, .95], ['c_cau', -36.6, 5.0, .9], ['c_cam', -36.6, 13.0, .9], ['c_cau', -21.2, 13.6, .9]].forEach(a => cay(...a));
  // chuồng
  for (const k of L.NUOI) { const [x, z] = CHO[k], w = 3.4, h = 2.65, p = x < 0 ? -1 : 1; rao(x, z, w, h, p, k !== 'pig' && k !== 'cow'); const nha = ct(NHA[k], x + p * 1.25, z - 1.1, 4.3, { chan: .12, lat: p > 0, bam: { t: 'chuong', k }, cua: [0, 1], cung: 1 }), mang = vat('mang', x + .2, z + 1.75, 1.75, { chan: .2, bam: { t: 'chuong', k } }); CHUONG[k] = { x, z, w, h, nha, mang, day: { visible: false }, con: [], bong: null, san: 1 }; }
  // ô đất
  for (let i = 0; i < 24; i++) { const [x, z] = viO(i), g = vat('o_co', x, z, 2.06, { nam: 1, lat: i % 3 === 1 }); const c = vat('mam', x, z + .52, 1, { chan: .15, visible: false, cay: 1 }); O.push({ g, c, i, x, z, ma: '' }); }
  bienO = vat('bien', 0, 0, 1.25, { chan: .05 });
  xe = vat('xe_khong', ...CHO.xe, 3.5, { chan: .10, bam: { t: 'bang' } }); xe0 = { x: xe.x, z: xe.z };
  for (const a of ['be', 'cun']) for (const d of a === 'be' ? ['dung', 'vay'] : ['dung', 'ngoi', 'ngu']) HINH[a + '_' + d] = HINH[a === 'be' ? 's_nv0' : 's_tc0'];
  be = nv(vat('be_dung', -1.6, -4.4, 2.0, { chan: .03, bam: { t: 'be' } }), 'be'); cun = nv(vat('cun_dung', -2.8, -4.7, 1.2, { chan: .05, bam: { t: 'cho' } }), 'cun'); meo = nv(vat('meo_ngoi', -2.0, -5.9, .92, { chan: .05, bam: { t: 'meo' } }), 'meo'); Object.assign(cun, { vx: 0, vy: 0, vz: 0, hen: 12, troi: 0 });
  cong = daoR('congnhan', 5.45, 2, 2.25, [[5.45, -2], [5.45, 8.6]], { t: 'nhancong' }); choL = daoR('cho_lua', 7.0, 7.4, 1.42, [[7.0, 7.4], [6.6, 1.4]], { t: 'cholam' }); choC = daoR('cho_cay', -3.6, 11.25, 1.5, DUONGCAY, { t: 'cholam' }); choC.a = 0; cayV = vat('dc_cay_ngang', -5.5, 11.3, CAY.w, { chan: .06, visible: false, bam: { t: 'cholam' } });
  // cụm cỏ mọc quanh chân công trình cố định
  for (const v of CT) if (!v.cung) coChan(v);
  // hoa cỏ rải quanh, chừa đường, sân và luống
  const chan = (x, z, r) => (abs(x) < 5 + r && z > -4 - r && z < 11 + r) || L.NUOI.some(k => abs(x - CHO[k][0]) < 3.6 + r && abs(z - CHO[k][1]) < 2.9 + r) || DAT0.doc(x, z, 0) > -.28 - r || DAT0.doc(x, z, 3) > -.3 - r || VAT.some(v => hypot(v.x - x, (v.z - z) * 1.3) < v.w * .42 + r);
  for (let t = 0, n = 0; t < 5200 && n < 175; t++) { const x = rd(-36, 37), z = rd(-12, 14.5), l = ['hoa', 'co', 'hoa', 'bui', 'da', 'co', 'bui', 'co'][floor(hat0() * 8)]; if (chan(x, z, .25)) continue; if (abs(DAT0.doc(x, z, 2)) < 9 && x < -17 && l !== 'co') continue; if (x < -17 && t % 5 < 3) { n++; continue; }   /* bãi xây để thoáng */ l === 'co' ? cum(x, z, .95, { tn: 1 }) : cay(l, x, z, rd(.5, .85), { tn: 1 }); n++; }
  // rừng cây ôm quanh
  const RG = []; for (let t = 0; t < 24000 && RG.length < 640; t++) { const x = rd(-62, 63), z = rd(-34, 54); const ng = ngoai(x, z) - .5 + (x < -17 && z < 0 ? max(0, -5.4 - z + 6.6) * 0 : 0); if (ng < .3) continue; if (z > 14.5 && z < 36.6 && abs(x) < 19 && ng < .9) continue; if (x < -34 && abs(z - 6.4) < 1.9 + (z > 6.4 ? 3.2 : 0)) continue; const gan = ng < 1.6, truoc = (z > 13 && ng < 5 && abs(x) > 17) || (z > 35 && ng < 7); let l = gan || truoc ? ['buihoa', 'bui', 'hoa', 'bui', 'buihoa'][floor(hat0() * 5)] : ['c_cau', 'tre', 'cotthu', 'dua', 'chuoi', 'tre', 'dao', 'buihoa', 'c_cau', 'dua', 'c_phuong', 'c_mai', 'c_da'][floor(hat0() * 13)]; const rr = gan || truoc ? 1.15 : 2.15; if (RG.some(a => hypot(a[0] - x, (a[1] - z) * 1.15) < rr * .5 + a[2] * .5) || (ng < 3 && VAT.some(v => v.w > 2.5 && hypot(v.x - x, v.z - z) < v.w * .4))) continue; RG.push([x, z, rr]); cay(l, x, z, rd(.85, 1.2), { mo: kep((ng - 3) / 22, 0, .55), bong: ng < 5 ? 1 : 0 }); }
}
let bienO;
/* ---------- chân công trình ---------- */
const S2 = sin(.76); const vien = v => { const d = DAY[v.ten]; if (!d) return []; const w = v.w * v.k, h = w / tyLe(v.ten), P = []; d.forEach((f, j) => { if (f < 0) return; const u = j / 20 - .5; P.push([v.x + (v.lat ? -u : u) * w, v.z + (v.chan - f) * h / S2, j / 20]); }); return v.lat ? P.reverse() : P; };
function coChan(v, thua) { const P = vien(v), [a, b] = v.cua || [0, 0], G = []; if (P.length < 3) return G; let x = P[0][0] + .15; for (let i = 1; i < P.length; i++) while (x < P[i][0]) { const [x0, z0, u0] = P[i - 1], [x1, z1] = P[i], t = (x - x0) / max(.01, x1 - x0), z = tron(z0, z1, t); if (!(u0 >= a && u0 <= b) && DAT0.doc(x, z, 0) < -.1 && DAT0.doc(x, z, 3) < -.1 && hat0() < (thua ? .5 : .86)) G.push(cum(x, z + .1, thua ? .56 : .82)); x += thua ? rd(.6, 1.1) : rd(.42, .74); } return G; }
/* vùng chân đất của một vật: đường viền trước + lưng phía sau */
const vung = v => { const P = vien(v); if (P.length < 3) { const r = v.w * v.k * .34; return Array.from({ length: 10 }, (_, i) => [v.x + cos(i * .628) * r, v.z - r * .2 + sin(i * .628) * r * .5]); } const zs = min(...P.map(p => p[1])) - .7; return [...P.map(p => [p[0], p[1] - .06]), [P[P.length - 1][0] - .3, zs], [P[0][0] + .3, zs]]; };
export const DATDO = [];   /* đồ người chơi đặt (xay.js giữ), mỗi món là một vat có .xd */
export function capChan() { const ds = []; for (const v of CT) if (v.visible) ds.push({ p: vung(v), dat: v.cung || v.z > 14 ? 0 : 1, k: v.w > 3 ? 1 : .6 }); for (const v of DATDO) ds.push({ p: vung(v), dat: v.w > 3 && DAT0.doc(v.x, v.z, 3) < 0 ? .7 : 0, k: v.w > 3 ? .9 : .5 }); DAT0.chan(ds);
  for (const v of VAT) if (v.tn) v.visible = !DATDO.some(d => { const h = cao(d); return abs(v.x - d.x) < d.w * .5 + v.w * .3 && v.z > d.z - h * .28 && v.z < d.z + 1.15; }); }
/* đồ người chơi: dựng, bỏ, tính lại chân */
export function themDo(m) { const M = MONX[m.k], v = vat(m.k, m.x, m.z, M.w, { chan: M.c, lat: !!m.l, xd: 1, mon: m, lay: CAYC[m.k] ? CAYC[m.k][1] : 0, tho: 0 }); v.bam = { t: 'xd', v }; BAM.push(v); DATDO.push(v); capDo(v); return v; }
export function capDo(v) { for (const c of v.co || []) bo(c); v.co = v.w > 2.9 && DAT0.doc(v.x, v.z, 3) < 0 && !CAYC[v.ten] ? coChan(v, true) : []; capChan(); }
export function boDo(v) { for (const c of v.co || []) bo(c); bo(v); const i = DATDO.indexOf(v); if (i >= 0) DATDO.splice(i, 1); }
/* khung hình của một vật trên màn (đơn vị thế giới): [trái, phải, trên, dưới] */
const khung = v => { const w = v.w * v.k, h = w / tyLe(v.ten); return [v.x - w * .42, v.x + w * .42, v.z * S2 - (1 - v.chan) * h * .93, v.z * S2 + v.chan * h]; }, giao = (a, b) => max(0, min(a[1], b[1]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[2], b[2])), dien = a => (a[1] - a[0]) * (a[3] - a[2]);
export const chanV = v => { const P = vien(v), r = v.w * v.k; if (P.length < 3) return [v.x - r * .36, v.x + r * .36, v.z - r * .28, v.z + r * .1]; const z = P.map(p => p[1]); return [P[0][0], P[P.length - 1][0], min(...z) - .5, max(...z)]; }, cham4 = (a, b, r = 0) => a[0] < b[1] + r && a[1] > b[0] - r && a[2] < b[3] + r && a[3] > b[2] - r;
const TENCT = { nha: 'nhà', kho: 'kho thóc', quay: 'cửa hàng', bang: 'bảng đơn hàng', bank: 'ngân hàng', cholang: 'chợ làng', dinh: 'đình làng', xuong: 'xưởng', chuong: 'chuồng', trang: 'chỗ chưng đồ quý', tuong: 'tượng Thần Nông' };
/* đặt được không: '' = được, còn lại là lý do. v: vat tạm có x, z, w, ten, chan; bỏ qua món tru */
export function xetCho(v, tru) {
  const c = chanV(v), K = khung(v), h = v.w / tyLe(v.ten), to = h > 1.5; for (const x of [c[0], v.x, c[1]]) for (const z of [c[2], c[3]]) if (ngoai(x, z) > -.5) return 'Ra khỏi làng rồi';
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 3; j++) if (DAT0.doc(tron(c[0], c[1], i / 6), tron(c[2], c[3], j / 3), 0) > -.05) return 'Chỗ này là đường đi';
  if (cham4(c, [-5.0, 5.0, -3.6, 11.0])) return 'Chỗ này là vườn'; for (const k in CHUONG) { const C = CHUONG[k]; if (cham4(c, [C.x - C.w - .5, C.x + C.w + .5, C.z - C.h - .1, C.z + C.h + .2])) return 'Chỗ này là chuồng'; if (to && giao(K, [C.x - C.w + .3, C.x + C.w - .3, (C.z - .6) * S2, (C.z + C.h - 1.1) * S2]) > .45) return 'Che mất chuồng'; }
  if (cham4(c, [CHO.ao[0] - 3.2, CHO.ao[0] + 3.2, CHO.ao[1] - 2.6, CHO.ao[1] + 2.6]) || cham4(c, [CHO.xe[0] - 1.8, CHO.xe[0] + 1.8, CHO.xe[1] - .8, CHO.xe[1] + 1.4]) || cham4(c, [CHO.xequa[0] - 2.1, CHO.xequa[0] + 2.1, CHO.xequa[1] - .6, CHO.xequa[1] + .6])) return 'Chỗ này đã có đồ của làng';
  if (to && giao(K, [-4.2, 4.2, -3.3 * S2, 10.4 * S2]) > .35) return 'Che mất luống cây'; for (const g of GIUTN) if (cham4(c, chanV(g), .1) || (v.z > g.z && giao(K, khung(g)) > dien(khung(g)) * .12)) return 'Chỗ này để dành cho tượng Thần Nông';
  for (const D of [CT, DATDO]) for (const g of D) { if (g === v || g === tru) continue; const cd = D === CT, C = chanV(g); if (cham4(c, C, cd && g.w > 3 ? .12 : -.08)) return cd ? 'Vướng ' + (TENCT[g.bam?.t] || 'đồ của làng') : 'Vướng món đã đặt'; const G = khung(g), s = giao(K, G); if (!s) continue; const lon = g.w > 2.6; if (v.z > g.z) { if (s > dien(G) * (lon ? .10 : .34)) return cd ? 'Che mất ' + (TENCT[g.bam?.t] || 'đồ phía sau') : 'Che mất món phía sau'; } else if (s > dien(K) * .34) return 'Bị món phía trước che mất'; }
  for (const g of [...VAT]) if (!g.tn && !g.xd && !CT.includes(g) && g.w > 1.2 && g !== v && g !== tru && /^(d_|c_|den|dua|tre|chuoi|bien|trau)/.test(g.ten) && ngoai(g.x, g.z) < 0) { if (cham4(c, [g.x - g.w * .22, g.x + g.w * .22, g.z - .3, g.z + .2])) return 'Vướng cây hoặc đồ của làng'; const G = khung(g), s = giao(K, G); if (s > min(dien(K) * .16, dien(G) * .5)) return v.z > g.z ? 'Che mất đồ của làng' : 'Bị đồ của làng che mất'; } return '';
}
/* tìm chỗ hợp lệ gần nhất quanh (x, z) */
export function timCho(v, x, z, tru) { const cx = v.x, cz = v.z; for (let r = 0; r < 26; r += .5) for (let i = 0, n = r ? Math.ceil(r * 7) : 1; i < n; i++) { const a = i / n * 6.283; v.x = Math.round((x + cos(a) * r) * 2) / 2; v.z = Math.round((z + sin(a) * r * .8) * 2) / 2; if (!xetCho(v, tru)) return true; } v.x = cx; v.z = cz; return false; }

/* trang trí nhẹ theo máy chủ: biển tên ở lối vào sân, hai món theo chủ đề trước nhà. Đặt sau đồ của người chơi, chỗ nào vướng thì tự né sang bên */
const TTSV = { 1: [['d_tenmz', 0, 14.1, 3.1, .05], ['d_soicon', -7.6, 3.1, 1.25, .14], ['d_dentrang', -2.9, -5.65, 1.35, .14], ['d_bienmz', 6.9, -6.2, 1.3, .13]], 2: [['d_tendn', 0, 14.1, 3.2, .05], ['d_tohe', -7.6, 3.1, 1.45, .12], ['d_banxoay', -2.9, -5.65, 1.5, .16], ['d_khoidat', 6.9, -6.2, 1.35, .2]] };
export function trangSv(n) { for (const [k, x, z, w, c] of TTSV[n] || []) { const v = vat(k, x, z, w, { chan: c, tn: 1 }); if (DATDO.some(g => cham4(chanV(v), chanV(g), .1)) && (!timCho(v, x, z) || hypot(v.x - x, v.z - z) > 7)) { bo(v); continue; } CT.push(v); } }

/* người, thú đi dạo trên một đoạn đường */
function dao(ten, x, z, w, D, bam) { const r = nv(vat(ten, x, z, w, { chan: .05, visible: false, bam }), ten); r.D = D; r.j = 0; r.cho = 1; return r; }
/* người làm, chó lùa, chó cày: rối nhiều góc nhìn, mảnh nằm sẵn trong tấm tranh lớn */
function daoR(id, x, z, H, D, bam) { const O = []; for (let j = 0; j < KHOP[id].n; j++) O.push(HINH[id + '_' + j]); const t = id + '_dung'; HINH[t] = [O[0][0], O[0][1], 240, 300]; const r = dao(t, x, z, H * .8, D, bam); r.O = O; r.le = 0; return coRoi(r, id, H, t); }
/* CHÓ CÀY: đứng, đi và kéo cày thật. Cày dải đất cỏ trước vườn (z ~ 11.2) từ trái sang phải, rồi vòng ra đường gạch quay về; cày nối bằng hai sợi dây nên tự lết theo sau, tự xoay theo hướng kéo. Nghỉ thì đứng cúi ngửi đất, không ngồi */
const DUONGCAY = [[-3.4, 11.25], [0, 11.25], [3.6, 11.25], [5.5, 11.45], [6.2, 12.1], [5.4, 12.75], [0, 12.75], [-5.2, 12.75], [-6.2, 12.1], [-5.5, 11.45]], CAY = { w: 1.75, L: 1.95, dx: 0, dz: 1, goc: 'truoc', di: 0, q: 0, luong: [], s: 0 }; let cayV;
function cayTick(dt) {
  const r = choC, g = r.g, c = cayV; c.visible = g.visible; if (!g.visible) { CAY.luong.length = 0; return; } r.cho -= dt; const nghi = r.cho > 0, d = r.D[r.j], tx = d[0] - g.x, tz = d[1] - g.z; if (hypot(tx, tz) < .55) { r.j = (r.j + 1) % r.D.length; if (random() < .22) r.cho = rnd(2.5, 4.5); }
  if (!nghi) { let q = atan2(tz, tx) - r.a; q = atan2(sin(q), cos(q)); r.a += kep(q, -2.3 * dt, 2.3 * dt); const v = 1.15 * (1 - .35 * min(1, abs(q))); g.x += cos(r.a) * v * dt; g.z += sin(r.a) * v * dt; }
  r.cui = tron(r.cui || 0, nghi ? .75 + sin(T * 5) * .25 : .28, 1 - exp(-dt * 5)); r.huong = r.goc; roiCD(r, dt);
  const x = g.x - c.x, z = g.z - c.z, l = hypot(x, z) || 1; let di = 0; if (l > CAY.L) { const k = (l - CAY.L) / l; c.x += x * k; c.z += z * k; di = (l - CAY.L) / max(dt, .001); } CAY.dx = x / l; CAY.dz = z / l; CAY.di = tron(CAY.di, kep(di, 0, 1.4), 1 - exp(-dt * 8));
  CAY.goc = RN.gocDi(CAY.goc, CAY.dx, CAY.dz); c.ten = CAY.goc === 'ngang' ? 'dc_cay_ngang' : 'dc_cay_truoc'; c.lat = CAY.goc === 'ngang' && CAY.dx < 0; c.w = CAY.goc === 'ngang' ? CAY.w : CAY.w * .82; c.nghieng = sin(T * 11) * .018 * CAY.di; c.y = max(0, sin(T * 13)) * .02 * CAY.di;
  if (CAY.di > .3) { CAY.s += CAY.di * dt; if (c.z < 11.95 && random() < dt * 2.6) hat('dat', c.x, .15, c.z + .05, 1); if (CAY.s > .34 && c.z < 11.62 && abs(c.x) < 4.3) { CAY.s = 0; CAY.luong.push({ x: c.x - CAY.dx * .55 + rnd(-.05, .05), z: c.z - CAY.dz * .4 + rnd(-.05, .05), t: 0, k: rnd(.5, .72), l: random() < .5 }); if (CAY.luong.length > 70) CAY.luong.shift(); } } for (const m of CAY.luong) m.t += dt; while (CAY.luong[0] && CAY.luong[0].t > 30) CAY.luong.shift();
}
/* vệt đất mới lật: mô đất nhỏ nhô lên rồi tan dần vào cỏ */
function luongVe() { const o = HINH.dc_dongdat; for (const m of CAY.luong) { const k = m.k * muot(0, .35, m.t), a = 1 - muot(20, 30, m.t), h = k * o[3] / o[2] * (1 - .5 * (1 - a)); LOP.ghi(LOP.duoi, m.x, -.02, m.z + .1, 0, k, 0, 0, a, 0, h * LEN[1], h * LEN[2], 1, o, m.l, 0, 0, 0, 0); } }
/* hai sợi dây từ đầu càng cày tới đai ngực chó. xa = 1 vẽ sợi phía xa máy quay, 0 sợi phía gần */
export const cayO = () => [choC.g.x, choC.g.z, cayV.x, cayV.z, CAY.goc, CAY.dx];
function dayVe(xa) { const g = choC.g, c = cayV, ng = CAY.goc === 'ngang', ux = ng ? sign(CAY.dx) || 1 : CAY.dx, uz = ng ? CAY.dz * .15 : CAY.dz, /* nhìn ngang thì hình cày luôn duỗi hết bề ngang nên đầu càng ở đúng mép hình */ b = ng ? CAY.w * .46 : CAY.w * .12, yc = ng ? CAY.w * .53 : CAY.w * .40, ca = cos(choC.a), sa = sin(choC.a), H = choC.H; for (const s of [-1, 1]) { const px = -uz * s, pz = ux * s; if (ng && (pz < 0) !== !!xa) continue; const qx = -sa * s, qz = ca * s; RN.day(LOP, [c.x + ux * b + px * .1, yc + c.y, c.z + uz * b + pz * .1], [g.x - ca * .22 + qx * .24, H * .40, g.z - sa * .22 + qz * .24], .075, HINH.h_day, 1, LEN); } }
function daoTick(r, dt) { if (!r.g.visible) return; let v = 0; if ((r.cho -= dt) < 0) { v = 1.7; const d = r.D[r.j]; if (toi(r, d[0], d[1] + r.le, v, dt)) { r.j = (r.j + 1) % r.D.length; r.cho = rnd(1.5, 5); r.le = rnd(-1.2, 1.2) * (r.D[0][1] > r.D[1][1] ? 1 : 1); v = 0; } } if (r.R) return roiCD(r, dt); r.pha += dt * (v ? 9 : 2.2); const s = sin(r.pha), g = r.g; g.y = v ? abs(s) * .09 : 0; g.nghieng = v ? s * .05 : 0; g.sy = v ? 1 : 1 + s * .015; g.sx = 2 - g.sy; g.buoc = v ? .05 : 0; g.pb = r.pha; }
/* Thần Khỉ cưỡi mây từ chỗ trốn bay về đứng cạnh kho thóc */
let khiB = null; export function khiTu(x, z) { const [a, b] = CHO.khi; khiB = { x: x + 1.4, z: z + 1.8, t: 0, d: kep(hypot(a - x, b - z) / 9, 1.3, 3.2) }; khiV.x = khiB.x; khiV.z = khiB.z; hat('khoi', khiB.x, .6, khiB.z, 8); }
function khiTick(dt) { if (!khiB) return; khiB.t += dt; const u = min(1, khiB.t / khiB.d), k = u * u * (3 - 2 * u), [a, b] = CHO.khi; khiV.x = tron(khiB.x, a, k); khiV.z = tron(khiB.z, b, k); khiV.y = sin(u * PI) * 1.7; if (random() < dt * 9) hat('khoi', khiV.x, khiV.y + .2, khiV.z, 1); if (u >= 1) { khiB = null; khiV.y = 0; nay(khiV, .25); hat('sao', a, 1, b, 8); } }
/* ---------- đổi cảnh theo nông trại ---------- */
const NHAW = [7.2, 8.4, 8.8, 8.8, 9.6], NHAC = [.10, .16, .16, .16, .16]; const tenNha = n => (n > 1 ? 'nha' + (n - 1) : 'nha'), gan = n => { nhaV.ten = tenNha(n); nhaV.w = NHAW[n - 1]; nhaV.chan = NHAC[n - 1]; capChan(); };
export function datNha(n, mung) { if (nhaV.ten === tenNha(n) || nhaV.dangXay) return; if (mung) xayLen(nhaV, () => gan(n), { bac: n }); else gan(n); }
export function datCanh({ xuong, trang, tuong, xequa, khi, vua, cong: c, lua, cay }) {
  let doi = 0; for (const k in XUONGV) XUONGV[k].v.mo = xuong[k] || XUONGV[k].v.dangXay ? 0 : -.42;
  for (const k in DCV) { const co = !!trang[k]; DCV[k].forEach((v, i) => { const b = BONV[k][i]; if (co && !v.visible) { doi = 1; if (T > 3) { v.visible = true; v.hien = 0; xayLen(v, () => { b.visible = false; }, {}); } else { v.visible = true; b.visible = false; } } else if (!co && (v.visible || !b.visible)) { v.visible = false; b.visible = true; doi = 1; } }); } if (doi) capChan();
  let doiT = 0; TUONGV.forEach((v, i) => { const l = min(4, tuong[i] || 0); if (l === v.l) return; const cu = v.l; v.l = l; doiT = 1; if (!l) { v.visible = false; return; } if (T > 3 && !v.dangXay && l > cu) { if (!cu) { ganTn(v, l); v.visible = true; v.hien = 0; } xayLen(v, () => { if (v.l) ganTn(v, v.l); }, { bac: l }); } else { ganTn(v, l); v.visible = true; } }); if (doiT) capChan(); if (xequa && !xeqV.visible) nay(xeqV); xeqV.visible = !!xequa; if (xequa) xeqV.ten = xequa === 'fert' ? 'xe_phan' : 'xe_giong';
  if (khi && !khiV.visible) { nay(khiV, .3); hat('khoi', khiV.x, .6, khiV.z, 8); } khiV.visible = !!khi; khiV.k = vua ? 1.3 : 1; cong.g.visible = !!c; choL.g.visible = !!lua; choC.g.visible = !!cay; if (cayV) cayV.visible = !!cay;
}
/* ---------- dựng công trình: giàn tre mọc lên, gõ búa, nhà lên từng tầng, giàn hạ xuống, vòng sáng lan ra ---------- */
const XD = []; export function xayLen(v, doi, { bac = 0, nhanh = 1 } = {}) { if (v.dangXay) return; v.dangXay = 1; XD.push({ v, doi, bac, t: 0, d: 2.35 / nhanh, n: nhanh, go: 0, w0: v.w, h0: cao(v), moi: v.hien === 0 }); nghe.keu('xay'); }
const muot = (a, b, t) => { const u = kep((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
function xdTick(dt) { for (let i = XD.length; i--;) { const x = XD[i], v = x.v; x.t += dt * x.n; const t = x.t; const W = v.w, z = v.z + .25;
    if (t < .4) { v.sy = 1 - .06 * sin(t * 30) * (t < .3 ? 1 : 0); if (random() < dt * 22) hat('khoi', v.x + rnd(-.45, .45) * W, .3, z, 1); }
    if (t >= .42 && !x.xong) { x.xong = 1; v.sy = 1; v.hien = 0; x.doi && x.doi(); x.w0 = v.w; x.h0 = cao(v); }
    if (x.xong && t < 1.8) { const u = kep((t - .5) / 1.2, 0, 1) * 5, n = floor(u); v.hien = min(1, (n + muot(.1, .8, u - n)) / 5); const g = floor((t - .5) / .24); if (t > .5 && t < 1.72 && g !== x.go) { x.go = g; nghe.keu('bua'); const px = v.x + (g % 2 ? .30 : -.30) * W + rnd(-.1, .1) * W, py = .4 + v.hien * x.h0 * .62; hat('gach', px, py, z, 3); hat('sao', px, py, z, 2); if (g % 2) hat('khoi', v.x + rnd(-.4, .4) * W, .3, z, 2); } }
    if (t >= 1.8 && !x.vui) { x.vui = 1; v.hien = 1; nay(v, .16); nghe.keu('cap'); hat('phao', v.x, x.h0 * .55, z, 34); hat('sao', v.x, x.h0 * .4, z, 10); VONGS.push({ x: v.x, z: v.z, r: W * .85, t: 0, d: .95 }, { x: v.x, z: v.z, r: W * .6, t: -.18, d: .9 }); capChan(); }
    if (t > 3.1) { v.dangXay = 0; v.hien = 1; XD.splice(i, 1); } } for (let i = VONGS.length; i--;) { VONGS[i].t += dt; if (VONGS[i].t > VONGS[i].d) VONGS.splice(i, 1); } }
const VONGS = [];
/* món nhỏ: rơi từ trên xuống, nảy một cái, bụi toả */
const ROI = []; export function roiXuong(v) { v.y = 3.4; ROI.push({ v, t: 0 }); } function roiTick(dt) { for (let i = ROI.length; i--;) { const r = ROI[i], v = r.v; r.t += dt; const u = r.t / .34; if (u < 1) { v.y = 3.4 * (1 - u * u); v.sy = 1.06; v.sx = .96; } else { v.y = 0; v.sy = v.sx = 1; nay(v, .24); nghe.keu('dat'); hat('khoi', v.x - v.w * .3, .2, v.z + .1, 2); hat('khoi', v.x + v.w * .3, .2, v.z + .1, 2); hat('sao', v.x, .7, v.z + .1, 6); VONGS.push({ x: v.x, z: v.z, r: v.w * .7, t: 0, d: .7 }); ROI.splice(i, 1); } } }
function xdVe(xoay) { for (const x of XD) { const v = x.v, t = x.t, W = v.w * 1.06, H = max(x.h0, 1) * 1.02, len = muot(.05, .42, t), xuong = muot(1.72, 2.05, t); if (len > 0 && xuong < 1) { const o = HINH.gian, k = len, c = v.chan * x.h0; for (const d of [-1, 1]) { const O0 = [o[0] + (d < 0 ? 0 : o[2] / 2), o[1] + o[3] * (1 - k), o[2] / 2, o[3] * k], hh = H * k; xoay('gian', v.x + d * W * (.25 + xuong * .22), hh / 2 * LEN[1] - c * LEN[1] - xuong * .5, v.z + .12 + hh / 2 * LEN[2] - c * LEN[2], W / 2, hh, -d * xuong * .5, 0, 1 - xuong, O0); } }
    if (t > .5 && t < 1.75) for (const d of [-1, 1]) { const o = HINH.bua, s = sin((t - .5) / .24 * PI + (d > 0 ? 0 : PI / 2)), k = 1.25; xoay('bua', v.x + d * W * .36, .5 + v.hien * x.h0 * .5, v.z + .2, k, k * o[3] / o[2], d * (.2 + abs(s) * .9), 0, muot(.5, .62, t) * (1 - muot(1.6, 1.75, t)), null, d > 0); }
    if (t > 1.78 && t < 3.0) { const u = (t - 1.78) / 1.22, o = HINH.cotsang; for (const d of [-.32, 0, .32]) xoay('cotsang', v.x + d * W, x.h0 * .62, v.z - .05, W * .34, x.h0 * 1.5, 0, 1, (1 - u) * .55 * muot(0, .15, u)); } }
  for (const r of VONGS) { if (r.t < 0) continue; const u = r.t / r.d, s = r.r * 2 * (.25 + .95 * (1 - (1 - u) ** 3)); LOP.ghi(LOP.duoi, r.x, .02, r.z + s * .36, 1, s, 0, 0, (1 - u) * .9, 0, 0, -s * .72, 1, HINH.vong, false, 0, 0, 0, 0); } }

/* ---------- nhân vật và thú cưng: chép dải dáng vào ô để sẵn trên tấm tranh lớn ---------- */
const DAT = {};
export async function doiNguoi(ai, id) {   /* ai: 'be' | 'cun' */
  if (DAT[ai] === id) return; DAT[ai] = id; const r = ai === 'be' ? be : cun, D = NVH[id] || NVH[ai === 'be' ? 'na' : 'cun'], ma = NVH[id] ? id : ai === 'be' ? 'na' : 'cun'; const K = KHOP[ma], t = await new THREE.TextureLoader().loadAsync(duong(`${DUONGTRANH}nv/${ma}${K ? '_r' : ''}.webp`)); if (DAT[ai] !== id) return; t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; const [W, H0] = D.o, [kw, kh] = D.k;
  if (K) { const n = min(K.n, 8), [w, h] = K.o; r.O = []; for (const k of Object.keys(HINH)) if (k.startsWith(ai + '_')) delete HINH[k]; for (let j = 0; j < n; j++) { const S = HINH[(ai === 'be' ? 's_nv' : 's_tc') + j]; TA.generateMipmaps = j === n - 1; ve.copyTextureToTexture(t, TA, new THREE.Box2(new THREE.Vector2(j * w, 0), new THREE.Vector2(j * w + w, h)), new THREE.Vector2(S[0], S[1])); r.O.push(S); } t.dispose();
    r.id = ma; r.D = D; r.B = []; r.bay = false; coRoi(r, ma, ai === 'be' ? 2.2 * (K.w || 1) : 1.14 * (K.w || 1), ai + '_dung'); nay(r.g, .25); return; }
  r.R = null; r.g.roi = null; for (const k of Object.keys(HINH)) if (k.startsWith(ai + '_')) delete HINH[k]; TA.generateMipmaps = false; D.p.forEach((d, j) => { const S = HINH[(ai === 'be' ? 's_nv' : 's_tc') + j]; if (j === D.p.length - 1) TA.generateMipmaps = true; /* chỉ dựng lại các tầng thu nhỏ một lần */ ve.copyTextureToTexture(t, TA, new THREE.Box2(new THREE.Vector2(j * W, 0), new THREE.Vector2(j * W + W, H0)), new THREE.Vector2(S[0], S[1])); HINH[ai + '_' + d] = [S[0] + 12, S[1] + 12, kw, kh]; }); t.dispose();
  r.id = ma; r.B = D.p.filter(d => d[0] === 'b'); r.bay = !!D.bay; r.D = D; r.W = ai === 'be' ? 2.2 / D.c * kw / kh : D.w; r.H = r.W * kh / kw; r.lx = -D.n; r.dang = ''; r.hd = null; r.g.bam && (r.g.w = r.W); doi(r, r.bay ? 'f1' : 'dung'); if (r.bay) { r.g.y = 1.3; r.vx = r.vy = r.vz = 0; r.g.chan = 0; } else { r.g.y = 0; r.g.q = 0; r.g.t2 = ''; r.g.lay = 0; r.g.chan = .05; } nay(r.g, .25);
}

/* ---------- nhân vật: đổi dáng vẽ + nhún, nghiêng ---------- */
function nv(v, ten) { const H = v.w / tyLe(v.ten); return { g: v, ten, pha: random() * 9, v: 0, hd: null, dang: '', W: v.w, H, W0: v.w, H0: H, le: 0, B: [], lx: 0, tq: 1 }; }
const doi = (r, d) => { if (!HINH[r.ten + '_' + d]) d = d === 'ngu' && HINH[r.ten + '_ngoi'] ? 'ngoi' : d === 'an' || d === 'chay' ? 'dung' : r.ten === 'be' && d !== 'dung' ? 'vay' : 'dung'; if (r.dang === d) return; r.dang = d; const t = r.ten + '_' + d; r.g.ten = t; if (r.D && r.D.k) { r.g.w = r.W; r.g.lx = r.lx; return; } const T0 = HINH[t], G = HINH[r.ten === 'meo' ? 'meo_ngoi' : r.ten + '_dung']; r.g.w = r.W * T0[2] / G[2]; };
/* quay mặt: ép hẹp rồi mở ra như lật tấm bìa, không đổi hướng cái rụp */
const quayMat = (r, lat, dt) => { const g = r.g; if (r.R) { g.lat = lat; return 1; } if (g.lat !== lat) { r.tq -= dt * 9; if (r.tq <= .12) { g.lat = lat; r.tq = .12; } } else if (r.tq < 1) r.tq = min(1, r.tq + dt * 9); return r.tq; };
/* ---------- rối đất nặn (roi.js): ba góc nhìn, bước chân khớp quãng đường đi thật ---------- */
function coRoi(r, id, H, ten) { const R = KHOP[id], g = r.g; HINH[ten] = [r.O[0][0], r.O[0][1], Math.round(300 * R.bo[0]), Math.round(300 * R.bo[1])]; Object.assign(r, { R, H, W: H * R.bo[0] / R.bo[1], goc: 'truoc', ph: random(), di: 0, chay: 0, nh: 1, hx: 0, hz: 0, dung: 9, px: g.x, pz: g.z, vayT: 0, tam: '', tq: 1, st: {} }); Object.assign(g, { roi: r, ten, w: r.W, lx: 0, y: 0, q: 0, t2: '', lay: 0, buoc: 0, nghieng: 0, sx: 1, sy: 1, chan: .05, lv: false }); return r; }
function roiCD(r, dt) {
  const g = r.g, R = r.R, dx = g.x - r.px, dz = g.z - r.pz; r.px = g.x; r.pz = g.z; let q = dt > 0 ? hypot(dx, dz) / dt : 0; if (q > 16) q = 0; const di = q > .12, em = k => 1 - exp(-dt * k);
  r.v = tron(r.v, q, em(14)); r.di = tron(r.di, di ? 1 : 0, em(di ? 15 : 9)); r.chay = tron(r.chay, kep((r.v - (R.cho ? 2.2 : 3)) / 2.6, 0, 1), em(7));
  if (di) { r.dung = 0; r.hx = tron(r.hx, dx / dt, em(11)); r.hz = tron(r.hz, dz / dt, em(11)); r.nh = RN.nhip(R, r.H, max(r.v, .6), r.chay, R.cho ? 3.6 : 2.8); } else { r.dung += dt; r.hx *= .9; r.hz *= .9; } if (r.di > .03) r.ph += dt * r.nh;
  let goc = r.goc, lat = g.lv; if (di) { goc = RN.gocDi(r.goc, r.hx, r.hz); if (abs(r.hx) > .2) { g.lat = r.hx < 0; if (goc === 'ngang') lat = g.lat; } } else if (r.dung > (R.cho ? .55 : .22) || r.hd) goc = r.huong || 'truoc'; if (goc === 'ngang' && goc !== r.goc) lat = g.lat; if (goc !== 'ngang') lat = false;
  if (goc !== r.goc || lat !== g.lv) { r.tq -= dt * 10; if (r.tq <= (goc === r.goc ? .2 : .58)) { r.goc = goc; g.lv = lat; } } else if (r.tq < 1) r.tq = min(1, r.tq + dt * 6);   /* xoay người: khép lại rồi mở ra ở góc mới */
  let vay = 0, nhay = 0; if (r.hd) { r.hd.t += dt; const u = r.hd.t / r.hd.d, k = r.hd.k; if (u >= 1) r.hd = null; else if (k === 'vay') vay = u < .86 ? 1 : 0; else if (k === 'nhay') nhay = abs(sin(u * PI * 2)); else if (k === 'tung') nhay = sin(u * PI); }
  r.vayT = tron(r.vayT, vay, em(11)); const tam = !di && R.t ? (r.ngu && R.t.ngu ? 'ngu' : r.ngoi && R.t.ngoi ? 'ngoi' : '') : ''; if (tam !== r.tam) { r.tam = tam; nay(g, .12); }
  Object.assign(r.st, { ph: r.ph, di: r.di, chay: r.chay, t: T + r.pha, vay: r.vayT, nhay, vui: r.hd ? 1 : .45, cui: r.cui || 0 }); g.sx = r.tq; g.sy = 1; g.y = 0;
}
function veNV(v) {
  const r = v.roi, g = LOP.ghi, w = v.w * 1.02, tam = r.tam && r.R.t[r.tam]; g(LOP.bong, v.x, 0, v.z + w * .22, 0, w, 0, 0, v.al * .8, 0, 0, -w * .46, 1, HINH.chan, false, 0, 0, 0, 0);
  if (tam) return RN.veTam(LOP, v, r.R, tam, r.H, r.O, LEN, DO, T); RN.veRoi(LOP, v, r.R, r.R.v[r.goc], r.H, (r.R.cho ? RN.cho : RN.nguoi)(r.R, r.goc, r.st), r.O, LEN, DO);
}
function cuDong(r, dt, v) {   /* v = tốc độ đang đi */
  if (r.R) return roiCD(r, dt);
  const g = r.g; r.v = tron(r.v, v, 1 - exp(-dt * 12)); const di = v > 0 || r.v > .5, nguoi = r.ten === 'be', n = r.B.length; let y = 0, sx = 1, sy = 1, ng = 0, d = r.ten === 'meo' ? (sin(T * .05 + 1) > .2 ? 'ngu' : 'ngoi') : 'dung';
  if (di) { const V = max(r.v, .8), nhip = nguoi ? 1.15 + V * .16 : 1.0 + V * .22;   /* số bước trọn mỗi giây */ r.pha += dt * nhip * 2 * PI; const u = r.pha / (2 * PI);
    if (n > 3) { d = r.B[floor(u * n) % n]; const s = sin(r.pha); y = (nguoi ? .055 : .10) * r.H * (.5 - .5 * cos(r.pha)); ng = (nguoi ? .025 : .03) * s + (nguoi ? .03 : .02) * min(1, V / 5) * (g.lat ? -1 : 1); sy = 1 + .018 * -cos(r.pha); sx = 2 - sy; g.buoc = 0; }
    else { const p = r.pha * 1.0, s = sin(p); y = abs(s) * .09 * r.H; ng = s * .05; sy = 1 + (abs(s) - .5) * .07; sx = 2 - sy; if (n) { d = floor(u * 4) % 2 ? 'dung' : r.B[floor(u * 2) % n]; g.buoc = 0; y *= .6; } else { g.buoc = .05; g.pb = p * 1.15; } } }
  else { g.buoc = 0; r.pha += dt * 2.2; const s = sin(r.pha); sy = 1 + s * .016; sx = 1 - s * .010; if (r.an) d = sin(r.pha * 2.4) > -.35 ? 'an' : 'dung'; else if (r.ngu) d = 'ngu'; else if (r.ngoi) d = 'ngoi'; if (nguoi) ng = sin(r.pha * .5) * .012; }
  if (r.hd) { r.hd.t += dt; const u = r.hd.t / r.hd.d, k = r.hd.k, ra = muot(0, .12, u) * (1 - muot(.88, 1, u)); if (u >= 1) r.hd = null; else if (k === 'vay') { d = 'vay'; ng = sin(r.hd.t * 9) * .045 * ra; y = abs(sin(r.hd.t * 5.2)) * .10 * ra; } else if (k === 'nhay') { d = 'vay'; const w = abs(sin(u * PI * 2)); y = w * .7; sy = .94 + w * .12; sx = 2 - sy; } else if (k === 'tung') { const w = sin(u * PI); y = w * .55; sy = 1 + (w - .5) * .12; sx = 2 - sy; ng = sin(u * PI * 2) * .08; } }
  if (r.tq < 1) sx *= max(.12, r.tq); if (r.dang !== d) doi(r, d); g.y = y; g.sx = sx * (r.ns || 1); g.sy = sy * (r.ns2 || 1); g.nghieng = ng;
}
function toi(r, x, z, v, dt) { const p = r.g, dx = x - p.x, dz = z - p.z, l = hypot(dx, dz); if (l < .08) return true; const b = min(l, v * dt); p.x += dx / l * b; p.z += dz / l * b; if (abs(dx) > .12) { if (r.D && r.D.k) r.mat = dx < 0; else p.lat = dx < 0; } return false; }
/* người, chó không bước vào vườn: chỉ đi dải đường phía trên (z = LO) và hai bờ hai bên (x = ±BO), nên không che luống */
const LO = -4.4, BO = 5.55;
const buocKe = (r, x, z) => { const p = r.g; if (p.z > LO + .35) return abs(x) > BO - .6 && x * p.x > 0 && z > LO + .35 ? [p.x, z] : [p.x, LO]; return z > LO + .35 && abs(p.x - x) > .12 ? [x, LO] : [x, z]; };
function vong(r, x, z, v, dt) { const [a, b] = buocKe(r, x, z), t = toi(r, a, b, v, dt); return t && abs(a - x) < .3 && abs(b - z) < .1; }
/* việc ngoài luống: dụng cụ tự bay tới làm, bé đứng bờ vườn chỉ huy */
let viec = null; const DC = [], DCU = { tuoi: 't_binhdo', gat: 't_liem', gieo: 't_xeng', sau: 't_vot', phan: 't_bao' }, lauDC = d => d.k === 'phan' ? 1.7 : d.k === 'tuoi' ? 1.35 : .85;
export function beLam(i, k, loai) { const o = O[i]; DC.push({ i, loai, k: DCU[k] ? k : 'gieo', x: o.x, z: o.z + .5, t: 0, r: 0 }); if (DC.length > 8) DC.shift(); const p = be.g, s = p.z > LO + .35 ? Math.sign(p.x) : o.x < 0 ? -1 : 1; viec = { x: s * BO, z: kep(o.z + .4, -2.4, 8.6) }; }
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
const choNghi = () => { let x = rnd(-5.2, 5.4); if (TUONGV[0].visible && abs(x) < 2.1) x = x < 0 ? -2.1 - random() * 2 : 2.1 + random() * 2; return x; };   /* lúc rảnh không đứng chắn trước tượng */
function beTick(dt) {
  let v = 0; if (be.hd && viec && be.hd.k === 'vay' && be.hd.t > .5) be.hd = null;
  if (viec && !be.hd) { v = 6.2; ranh = 0; be.dich = null; if (vong(be, viec.x, viec.z, v, dt)) { v = 0; viec = null; be.mat = be.g.x > 0; be.hd = { k: 'vay', t: 0, d: .9 }; } }
  else if (!viec && !be.hd) { ranh += dt; const bo = be.g.z > LO + .35; if (!be.dich && ranh > (bo ? 4 : 6)) { ranh = bo ? 0 : rnd(-4, 0); if (!bo && random() < .4) beVay(); else be.dich = [bo ? be.g.x * .8 : choNghi(), LO + rnd(-.3, .3)]; } if (be.dich) { v = 2.6; if (vong(be, ...be.dich, v, dt)) { be.dich = null; v = 0; } } }
  quayMat(be, !!be.mat, dt); cuDong(be, dt, v); cun.bay ? bayTick(dt) : cunTick(dt); daoTick(cong, dt); daoTick(choL, dt); cayTick(dt); khiTick(dt); cuDong(meo, dt, 0); dcTick(dt);
}
/* thú chạy bộ: theo sau lưng chủ, lúc rảnh thì ngồi, tung tăng một vòng quanh chủ, rồi ngủ */
function cunTick(dt) {
  const p = be.g, q = cun.g, xa = hypot(p.x - q.x, p.z - q.z); let vc = 0;
  if (xa > 2.4 || cun.theo) { cun.quanh = 0; cun.theo = xa > 1.35; vc = kep(xa * 2.1, 2.4, 9); vong(cun, p.x + (p.lat ? 1 : -1) * .9, p.z + .12, vc, dt); if (!cun.theo) vc = 0; cun.nghi = 0; }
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
    else if ((r.cho -= dt) < 0) { r.anT = 0; r.vean = C.day.visible && random() < .45; const p = C.x < 0 ? -1 : 1; r.dich = r.vean ? [C.x + .2 + rnd(-1.5, 1.4), C.z + 1.35 + rnd(-.1, .1)] : [C.x + rnd(-C.w + .8, C.w - .8), C.z + rnd(.1, C.h - .55)]; if (!r.vean && r.dich[0] * p > C.x * p && r.dich[1] < C.z + .6) r.dich[1] = C.z + rnd(.7, 1.9); r.cho = rnd(1.5, 5); }
    else if (r.anT) r.an = true; else if (!r.ngu && k !== 'pig' && sin(T * .7 + r.pha * .1) > .55) r.an = true; for (const q of C.con) if (q !== r) { const dx = r.g.x - q.g.x, dz = (r.g.z - q.g.z) * 1.6, d = hypot(dx, dz), xa = (r.g.w + q.g.w) * .42; if (d < xa) { const l = (xa - d) * dt * 1.6 / (d + .05); r.g.x = kep(r.g.x + dx * l, C.x - C.w + .7, C.x + C.w - .7); r.g.z = kep(r.g.z + (dz || .1) * l, C.z + .05, C.z + C.h - .45); } } cuDong(r, dt, v); } }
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
  const kh = st.s === 'khoa', gd = st.s === 'ripe' ? 3 : st.s === 'grow' ? (st.prog < .3 ? 1 : 2) : 0, ma = kh ? 'k' : (st.c || '') + gd; o.st = st; o.g.ten = kh ? 'o_co' : st.s === 'grow' && st.w > 0 ? 'o_uot' : 'o_kho'; o.g.lat = kh && o.i % 3 === 1; o.g.al = !kh || o.i === mo1 ? 1 : .5; o.g.mo = kh ? -.10 : 0;
  const c = o.c, W = RONGC[st.c] || 1.98; if (gd === 1) { c.w = tron(.62, .95, st.prog / .3); } else if (gd === 2) c.w = W * tron(.55, .92, (st.prog - .3) / .7); else if (gd === 3) c.w = W;
  if (gd) { c.ten = gd === 1 ? 'mam' : gd === 2 ? 'n_' + (NONC[st.c] || st.c) : 'q_' + st.c; c.z = o.z + c.w * HINH[c.ten][3] / HINH[c.ten][2] * ((GIUA[c.ten] ?? .13) - c.chan) / S2; }
  if (ma === o.ma) return false; const cu = o.ma; o.ma = ma; c.visible = gd > 0; if (!gd) return cu !== ''; c.lay = gd === 3 ? .012 : .022; if (cu) nay(c, .3); return true;
}
export const caoO = o => o.c.visible ? max(1.1, cao(o.c) * .74) : 1.1;
let mo1 = -1; export function datBien(i) { if (mo1 !== i) { mo1 = i; O.forEach(o => { o.g.al = o.ma !== 'k' || o.i === i ? 1 : .5; }); } O.forEach(o => { o.g.bam = { t: o.i === i ? 'mo' : 'o', i: o.i }; }); /* gắn chạm TRƯỚC khi thoát: vườn đủ 24 ô không còn biển mở đất nhưng luống vẫn phải chạm được */ if (i >= 24) { bienO.visible = false; return; } bienO.visible = true; const [x, z] = viO(i); bienO.x = x; bienO.z = z + .3; }
/* bong bóng nổi trên vườn/chuồng */
const TEX = {}, tai = new THREE.ImageLoader();
function texBong(ten) { if (TEX[ten]) return TEX[ten]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const ve1 = im => { g.clearRect(0, 0, 128, 128); g.shadowColor = '#1a5b7a55'; g.shadowBlur = 8; g.shadowOffsetY = 4; g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 56, 46, 0, 7); g.fill(); g.beginPath(); g.moveTo(48, 92); g.lineTo(64, 118); g.lineTo(80, 92); g.fill(); g.shadowColor = 'transparent'; if (im) g.drawImage(im, 28, 20, 72, 72); t.needsUpdate = true; }; tai.load(duong(`${DUONGTRANH}icon/${ten}.webp`), ve1, undefined, () => ve1()); return TEX[ten] = t; }
export function bong(chu, ten, x, y, z, k = 1.05) { let s = chu.bong; if (!ten) { if (s) s.visible = false; chu.bt = ''; return; } if (!s) { s = chu.bong = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true, sizeAttenuation: true })); s.renderOrder = 9; noi.add(s); s.userData.p = random() * 6; BONG.push(s); } s.visible = true; if (chu.bt !== ten) { chu.bt = ten; s.material.map = texBong(ten); s.material.needsUpdate = true; } s.userData.y = y; s.position.set(x, y, z); s.scale.setScalar(k); }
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
export const veThem = [];   /* xay.js vẽ bóng mờ chỗ đặt */
function hatVe() { const xoay = XOAY;
  for (const f of veThem) f(xoay, LOP);
  xdVe(xoay); for (const b of BUOM) buomVe(b, xoay);
  dcVe(xoay);
  for (const h of HAT) { const k = h.k * (h.ten === 'h_khoi' ? 1 + h.t : 1), a = 1 - (h.t / h.d) ** 3; xoay(h.ten, h.x, h.y, h.z, k, k * HINH[h.ten][3] / HINH[h.ten][2], h.ten === 'h_nuoc' || h.ten === 'h_tim' ? 0 : h.q, h.add, a * h.al); }
  const R = Q.kc * .55, w = R * 2; for (const t of TROI) { const l = TROIDO.tet && t.i < 16 ? (t.i % 2 ? 'h_mai' : 'h_hoa') : t.l, ro = l !== 'quang', H = ro ? 7 : 5, gx = t.x * w + T * t.v * (ro ? .7 : .15) + sin(T * .6 + t.p) * .5, gz = t.z * w + T * t.v * .1, x = Q.x + ((gx - Q.x) % w + w) % w - R, z = Q.z + ((gz - Q.z) % w + w) % w - R; let y = ro ? H - (t.y * H + T * t.v * .75) % H : .6 + t.y * H + sin(T * .5 + t.p) * .5; const ria = min(1, (1 - max(abs(x - Q.x), abs(z - Q.z)) / R) * 5, ro ? y * 2 : 1); if (ro) xoay(l, x, y, z, max(t.k, .17) * (.5 + .5 * abs(sin(T * 1.7 + t.p))), max(t.k, .17), T * t.v + t.p, 0, ria); else xoay('quang', x, y, z, t.k * (TROIDO.tay ? 2.3 : 1.6), t.k * (TROIDO.tay ? 2.3 : 1.6), 0, 1, ria * (TROIDO.tay ? 1.5 : 1) * (.35 + .55 * max(0, sin(T * t.v * 1.4 + t.p)))); }
  tuongVe(xoay); for (const d of quayTT) xoay('quang', d.x, 1.35, d.z + .05, 2.6, 2.4, 0, 1, .22 + .05 * sin(T * 3 + d.x));
  for (let i = 0; i < 7; i++) { const a = max(0, sin(T * 1.1 + i * 2.1)); if (a > .02) xoay('h_sao', CHO.ao[0] + sin(i * 9.1 + floor((T * 1.1 + i * 2.1) / 6.283)) * 1.5, .1, CHO.ao[1] + cos(i * 5.3 + floor((T * 1.1 + i * 2.1) / 6.283)) * .9, .4 * a, .4 * a, 0, 1, a); }
}
/* ---------- đưa mọi vật vào lớp vẽ ---------- */
const DO = [.62, 0, .66]; const nhin = { cx: 0, cy: 0, cz: 0, th: .25, tv: .25 };
const thay = (x, z, w, h) => { const dx = x - nhin.cx, dy = -nhin.cy, dz = z - nhin.cz, s = sin(DOC), c = cos(DOC), d = -dy * s - dz * c, y = dy * c - dz * s; return abs(dx) < d * nhin.th + w && y < d * nhin.tv + 1.5 && y + h > -d * nhin.tv - 1.5; };
const RE = [0, 0, 0, 0, 0];   /* ô hình tạm, khỏi tạo rác mỗi khung */
const cat = (o, k) => { const h = o[3] * k; RE[0] = o[0]; RE[1] = o[1] + o[3] - h; RE[2] = o[2]; RE[3] = h; RE[4] = o[4]; return RE; };
function xepLop() {
  const g = LOP.ghi; LOP.dau(); nhin.cx = may.position.x; nhin.cy = may.position.y; nhin.cz = may.position.z; nhin.tv = Math.tan(may.fov * PI / 360); nhin.th = nhin.tv * may.aspect; nhin.tv *= 1 + 2 * max(TRAN.t, TRAN.d) / innerHeight; const C1 = LEN[1], C2 = LEN[2];
  for (const v of NAM) { if (!v.visible || !thay(v.x, v.z, v.w, 2)) continue; const w = v.w * (v.nx || 1), h = v.w * (v.nx || 1); g(LOP.duoi, v.x, .01, v.z + h / 2, 0, w, 0, 0, v.al, 0, 0, -h, 2, HINH[v.ten], v.lat, v.mo, max(v.chop, v.sang || 0), 0, 0); }
  if (cayV.visible) luongVe(); VAT.sort((a, b) => (a.z + a.uu) - (b.z + b.uu));
  for (const v of VAT) { if (!v.visible || v.al <= 0 || v.hien <= 0) continue; let o = HINH[v.ten], w0 = v.w * v.k, h0 = v.H || w0 * o[3] / o[2]; if (!thay(v.x, v.z, w0 + 2, h0 + v.y)) continue; if (v.roi) { if (v !== choC.g) veNV(v); else { const ng = CAY.goc === 'ngang'; if (ng || CAY.dz > 0) dayVe(1); veNV(v); if (ng || CAY.dz <= 0) dayVe(0); } continue; } const nx = v.nx || 1, ny = v.ny || 1, w = w0 * v.sx * nx, h = h0 * v.sy * ny; let sx = v.nghieng * h; if (v.tho) h0 && (sx = 0);
    if (v.R) { g(LOP.dung, v.x, 0, v.z, 0, ...v.R, 1, ...v.U, 0, o, v.lat, 0, 0, 0, 0); g(LOP.bong, v.x, 0, v.z, 0, ...v.R, .85, DO[0] * h, 0, DO[2] * h, 1, o, v.lat, 0, 0, 0, 0); continue; }
    const c = v.chan * h, x = v.x + (v.lx ? (v.lat ? -v.lx : v.lx) * w : 0), lay = v.buoc ? -v.buoc : v.lay, pha = v.buoc ? v.pb : v.pha;
    if (v.q !== undefined && v.bay2 !== 0 && v.ten.startsWith('cun_f')) {   /* thú bay: xoay cả hình quanh thân, chồng hai dáng cho mượt */
      const k = cos(v.q), s = sin(v.q), y = v.y + .0, ve1 = (o, al) => g(LOP.dung, x + s * h * .5, y - k * h * .5 * C1, v.z - k * h * .5 * C2, 0, k * w, s * w * C1, s * w * C2, al, -s * h, k * h * C1, k * h * C2, 1, o, v.lat, 0, v.chop, lay, pha); ve1(o, 1); if (v.t2 && v.a2 > .02) ve1(HINH[v.t2], v.a2);
      const r = w * .62, m = max(.18, .55 - y * .07); g(LOP.bong, x + DO[0] * y * .5, 0, v.z + DO[2] * y * .5 + r * .24, 0, r, 0, 0, m, 0, 0, -r * .48, 1, HINH.chan, false, 0, 0, 0, 0); continue; }
    if (v.l && v.bam && v.bam.t === 'tuong') tuongSau(v, XOAY); const sy = v.tho ? 1 + sin(T * 2 + v.pha) * .014 : 1; let hk = 1; if (v.hien < 1) { hk = v.hien; o = cat(o, hk); }
    g(LOP.dung, x, v.y - c * C1, v.z - c * C2, 0, w, 0, 0, v.al, sx, h * hk * C1 * sy, h * hk * C2 * sy, 0, o, v.lat, v.mo, max(v.chop, v.sang || 0), lay, pha);
    if (v.bong) { const b = h * .92 * hk, y = v.y; g(LOP.bong, x + DO[0] * (y - c * .5), 0, v.z + DO[2] * (y - c * .5) - c * .35, 0, w, 0, 0, v.al * v.bong * (1 - min(.5, y * .4)), DO[0] * b, 0, DO[2] * b, 1, o, v.lat, 0, 0, lay, pha); const r = w * .92; g(LOP.bong, v.x, 0, v.z + r * .24, 0, r, 0, 0, v.al * .8 * hk, 0, 0, -r * .48, 1, HINH.chan, false, 0, 0, 0, 0); } }
  hatVe(); LOP.xong();
}

/* ---------- xe ba gác đi giao ---------- */
let xeT = 0, xeDi = false, xeCho = 0; export function xeGiao(di, ngay) { if (di === xeDi) return; xeDi = di; xeCho = di && !ngay ? 1.1 : 0; if (ngay) xeT = di ? 1 : 0; else if (di) nay(xe, .22); }
function xeTick(dt) {
  if (xeCho > 0) xeCho -= dt; else xeT = kep(xeT + (xeDi ? dt : -dt) / 4.6, 0, 1); const u = xeT, chay = u > 0 && u < 1, e = u * u * (3 - 2 * u); xe.ten = xeDi ? 'xe_day' : 'xe_khong'; xe.visible = u < 1; xe.x = xe0.x - e * 28; xe.z = xe0.z + min(1, e * 5) * 1.2; xe.y = chay ? abs(sin(T * 17)) * .07 : 0; xe.nghieng = chay ? sin(T * 17) * .012 : 0; xe.lat = chay && !xeDi; if (chay && random() < dt * 26) hat('khoi', xe.x + (xeDi ? 1.5 : -1.5), .35, xe.z, 1);
}

/* ---------- máy quay + ngón tay ---------- */
export const Q = { x: -.2, z: .6, kc: 34, yaw: 0, kMin: 18, kMax: 56, vx: 0, vz: 0, dich: null }; /* 23/12/2026: điện thoại quay ngang thì máy lên cao, nhìn từ trên xuống nhiều hơn và ống kính hẹp lại (hết cảnh trước to sau nhỏ). Q.kc vẫn là 'độ xa nhìn thấy', XAMAY đổi ra khoảng cách thật */ let DOC = .76, XAMAY = 1;
function gocMay(w, h) { const g = h < 600 ? kep((w / h - 1.2) / .4, 0, 1) : 0, t0 = Math.tan(14 * PI / 180), t = tron(t0, min(t0, .30 * h / w), g); DOC = .76 + .2 * g; XAMAY = t0 / t; may.fov = Math.atan(t) * 360 / PI; }
/* KHÔNG tự zoom, không tự đổi góc (chủ dặn 23/12/2026). Chỉ trượt vừa đủ khi chỗ cần xem (rộng w, cao h) bị bảng che (le px bên trái, day px bên dưới) hoặc nằm ngoài màn */
const kepQ = (x, z) => { x = kep(x, -31, 31); return [x, kep(z, -11, 13 + 19 * kep((20 - abs(x)) / 6, 0, 1))]; }, datMay = (x, z, kc) => { may.position.set(x, sin(DOC) * kc * XAMAY, z + cos(DOC) * kc * XAMAY); may.lookAt(x, .4, z); may.updateMatrixWorld(); };
/* lia máy vừa đủ để vật w x h ở (x, z) lọt khung, chừa mép trái le và mép dưới day. Đặt thử máy ở đích rồi canh lại vài lượt nên chỗ xa mấy cũng trúng */
export function loRa(x, z, w, h, le = 0, day = 0) {
  const s = Q.kc * .5 / innerHeight, L0 = le + 14, R0 = innerWidth - 14, T0 = 76, B0 = innerHeight - max(day + 8, 20), lech = (a, b, A, B) => (b - a > B - A ? (a + b - A - B) / 2 : a < A ? a - A : b > B ? b - B : 0);
  const xa = hypot(x - Q.x, z - Q.z), g = Q.kc * .45, t = xa > g ? 1 - g / xa : 0; let [cx, cz] = kepQ(tron(Q.x, x, t), tron(Q.z, z, t)), doi = t > 0;
  for (let i = 0; i < 5; i++) { datMay(cx, cz, Q.kc); const [px, py] = chieu(x, 0, z), dx = lech(px - w / 2 / s, px + w / 2 / s, L0, R0), dy = lech(py - h * .75 / s, py + h * .25 / s, T0, B0); if (abs(dx) < 6 && abs(dy) < 6) break; doi = true; [cx, cz] = kepQ(cx + dx * s, cz + dy * s / sin(DOC)); }
  datMay(Q.x, Q.z, Q.kc); if (doi) bayToi(cx, cz);
}
export function bayToi(x, z, kc) { [x, z] = kepQ(x, z); Q.dich = { x, z, kc: kc || Q.kc }; Q.vx = Q.vz = 0; }
function quayTick(dt) {
  if (Q.dich) { const e = 1 - exp(-dt * 5); Q.x = tron(Q.x, Q.dich.x, e); Q.z = tron(Q.z, Q.dich.z, e); Q.kc = tron(Q.kc, Q.dich.kc, e); if (hypot(Q.x - Q.dich.x, Q.z - Q.dich.z) < .05 && abs(Q.kc - Q.dich.kc) < .1) Q.dich = null; } else if (!giu.size) { Q.x += Q.vx * dt; Q.z += Q.vz * dt; const m = exp(-dt * 5); Q.vx *= m; Q.vz *= m; }
  Q.yaw = 0; [Q.x, Q.z] = kepQ(Q.x, Q.z); Q.kc = kep(Q.kc, Q.kMin, Q.kMax); datMay(Q.x, Q.z, Q.kc);
}
const tia = new THREE.Raycaster(), chuot = new THREE.Vector2(), san = new THREE.Plane(new V3(0, 1, 0), 0), giu = new Map();
const datTai = (x, y) => { chuot.set(x / innerWidth * 2 - 1, 1 - (y + TRAN.t) / TRAN.h * 2); tia.setFromCamera(chuot, may); const p = new V3(); return tia.ray.intersectPlane(san, p); };
/* ô mà mắt đang thấy dưới ngón tay: bong bóng trước, rồi cây đứng gần nhất, rồi mới tới mặt đất (ngọn cây che lên ô phía sau) */
function oThay(x, y) {
  let c = null; for (const o of O) { const b = o.bong; if (!b || !b.visible) continue; const [x0, y0] = chieu(b.position.x, b.position.y, b.position.z), [x1] = chieu(b.position.x + b.scale.x * .4, b.position.y, b.position.z); if (hypot(x - x0, y - y0) < max(14, x1 - x0) && (!c || o.z > c.z)) c = o; } if (c) return c;
  for (const o of O) { const v = o.c; if (!v.visible) continue; const h = cao(v) * v.k, k = 1 - v.chan, [x0, y0] = chieu(v.x, 0, v.z), [x1] = chieu(v.x + v.w / 2, 0, v.z), [, y1] = chieu(v.x, h * k * LEN[1], v.z + h * k * LEN[2]), rx = (x1 - x0) * .86, ry = (y0 - y1) * .5; if (((x - x0) / rx) ** 2 + ((y - (y0 + y1) / 2) / ry) ** 2 < 1 && (!c || o.z > c.z)) c = o; } return c;
}
export function trung(x, y) {
  const thay = oThay(x, y); if (thay) return thay.g.bam; const p = datTai(x, y); let r = null, zz = -99; for (const v of BAM) { if (!v.visible || !v.bam || v.nam) continue; const h = cao(v) * v.k, w = v.w * v.k, [x0, y0] = chieu(v.x, 0, v.z), [x1] = chieu(v.x + w / 2, 0, v.z), [, y1] = chieu(v.x, h * LEN[1], v.z + h * LEN[2]); if (abs(x - x0) < max(18, (x1 - x0) * .86) && y < y0 + (y0 - y1) * .1 && y > y0 - (y0 - y1) * .86 && v.z > zz) { zz = v.z; r = v.bam; } }
  if (p) { const o = O.find(o => abs(p.x - o.x) < 1.05 && abs(p.z - o.z) < 1.05); if (o) return o.g.bam; }
  if (!r || r.t === 'be' || r.t === 'cho' || r.t === 'meo') { let c = null; for (const o of O) { const v = o.c; if (!v.visible) continue; const h = cao(v) * v.k, [x0, y0] = chieu(v.x, 0, v.z), [x1] = chieu(v.x + v.w / 2, 0, v.z), [, y1] = chieu(v.x, h * LEN[1], v.z + h * LEN[2]); if (abs(x - x0) < (x1 - x0) * .8 && y < y0 && y > y1 && (!c || v.z > c.c.z)) c = o; } if (c) return c.g.bam; }  /* chạm ngọn cây cũng tính là chạm luống, cây được ưu tiên hơn bé và chó mèo */
  if (r) return r; if (p) for (const k in CHUONG) { const C = CHUONG[k]; if (abs(p.x - C.x) < C.w && abs(p.z - C.z) < C.h) return { t: 'chuong', k }; } return null;
}
export const datO = datTai, LENV = LEN; export const oDuoi = (x, y) => { const p = datTai(x, y); if (!p) return -1; const o = O.find(o => abs(p.x - o.x) < 1.0 && abs(p.z - o.z) < 1.0); return o ? o.i : -1; };
const oTro = (x, y) => { const o = oThay(x, y); return o ? o.i : oDuoi(x, y); };
export function ngonTay(el, { cham, quet, bopQuet, ra = () => {}, bat = () => null, giuLau = () => {} }) {   /* bat(x, y): trả hàm kéo nếu ngón tay trúng món đang xếp; giuLau: giữ yên một lúc */
  let kx = null;
  let keo = null, q0 = null; el.style.touchAction = 'none'; const di = (dx, dy) => { const s = Q.kc * .5 / innerHeight * 1.0, c = cos(Q.yaw), n = sin(Q.yaw), a = -dx * s, b = -dy * s / sin(DOC); return [a * c + b * n, -a * n + b * c]; };
  el.addEventListener('pointerdown', e => { try { el.setPointerCapture(e.pointerId); } catch {} Q.dich = null; ra(oTro(e.clientX, e.clientY)); giu.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }); if (giu.size === 1) { const i = oTro(e.clientX, e.clientY); kx = bat(e.clientX, e.clientY); if (kx) { keo = null; Q.vx = Q.vz = 0; return; } keo = { di: false, xoay: e.button === 2, qu: i >= 0 && e.button !== 2 && bopQuet(i) ? i : -1, da: new Set() }; Q.vx = Q.vz = 0; } else { keo = null; const [a, b] = [...giu.values()]; q0 = { d: hypot(a.x - b.x, a.y - b.y), g: Math.atan2(b.y - a.y, b.x - a.x), kc: Q.kc, yaw: Q.yaw, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; } });
  el.addEventListener('pointerleave', () => ra(-1)); el.addEventListener('pointermove', e => { const g = giu.get(e.pointerId); ra(giu.size > 1 ? -1 : (g ? oDuoi : oTro)(e.clientX, e.clientY), !!g && !!keo && keo.qu >= 0); if (!g) return; if (kx && giu.size === 1) { g.x = e.clientX; g.y = e.clientY; kx(e.clientX, e.clientY); return; } const dx = e.clientX - g.x, dy = e.clientY - g.y; g.x = e.clientX; g.y = e.clientY;
    if (giu.size >= 2 && q0) { const [a, b] = [...giu.values()], d = hypot(a.x - b.x, a.y - b.y), gg = Math.atan2(b.y - a.y, b.x - a.x); Q.kc = kep(q0.kc * q0.d / max(20, d), Q.kMin, Q.kMax); let w = gg - q0.g; w = Math.atan2(sin(w), cos(w)); if (abs(w) > .12) Q.yaw = q0.yaw + w - Math.sign(w) * .12; const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, [x, z] = di(mx - q0.mx, my - q0.my); Q.x += x; Q.z += z; q0.mx = mx; q0.my = my; return; }
    if (!keo) return; if (!keo.di && hypot(g.x - g.x0, g.y - g.y0) > 9) { keo.di = true; if (keo.qu >= 0) { keo.da.add(keo.qu); quet(keo.qu, true); } } if (!keo.di) return;
    if (keo.xoay) { Q.yaw -= dx * .006; return; } if (keo.qu >= 0) { const n = Math.min(80, Math.ceil(hypot(dx, dy) / 12)) || 1; for (let j = 1; j <= n; j++) { const i = oDuoi(g.x - dx * (1 - j / n), g.y - dy * (1 - j / n)); /* rải điểm trên đường quẹt để quẹt nhanh không sót ô */ if (i >= 0 && !keo.da.has(i)) { keo.da.add(i); quet(i, false); } } return; }
    const [x, z] = di(dx, dy), now = performance.now(), dt = max(.008, (now - g.t) / 1000); g.t = now; Q.x += x; Q.z += z; Q.vx = tron(Q.vx, x / dt, .4); Q.vz = tron(Q.vz, z / dt, .4); });
  const tha = e => { if (e.pointerType !== 'mouse') ra(-1); const g = giu.get(e.pointerId); giu.delete(e.pointerId); if (!g) return; if (kx) { if (!giu.size) { kx(e.clientX, e.clientY, true); kx = null; } keo = null; q0 = null; return; } if (giu.size === 0) { if (keo && !keo.di && e.type === 'pointerup' && !keo.xoay) cham(trung(e.clientX, e.clientY), e.clientX, e.clientY); if (performance.now() - g.t > 80) Q.vx = Q.vz = 0; keo = null; } else { keo = null; q0 = null; } };
  el.addEventListener('pointerup', tha); el.addEventListener('pointercancel', tha); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('wheel', e => { e.preventDefault(); Q.dich = null; Q.kc = kep(Q.kc * Math.exp(e.deltaY * .0012), Q.kMin, Q.kMax); }, { passive: false });
}
export function chieu(x, y, z) { const v = new V3(x, y, z).project(may); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * TRAN.h - TRAN.t]; }

/* ---------- vòng lặp ---------- */
const den = new THREE.Color(0); const veKhung = () => { ve.info.reset(); ve.autoClear = true; const nen = canh.background; ve.setRenderTarget(LOP.rt); ve.setClearColor(den, 1); ve.render(LOP.canhBong, may); ve.setRenderTarget(null); canh.background = nen; if (MUC.v) HK.ve(canh, may); else ve.render(canh, may); ve.autoClear = false; ve.render(noi, may); ve.autoClear = true; };
export function chay(moiKhung) {
  let cu = performance.now(), dem = 0, moc = cu, no = 0;
  const khung = t => { requestAnimationFrame(khung); if (document.hidden) { cu = t; return; } const d0 = t - cu; no += d0; if (no < 15.2) { cu = t; return; } /* màn 120 Hz thì vẽ 60 khung mỗi giây, máy đỡ nóng một nửa */ const dt = min(.05, max(0, no / 1000)); no = 0; cu = t; T += dt; uT.value = T; dem++; if (t - moc > 1000) { thongke.fps = Math.round(dem * 1000 / (t - moc)); dem = 0; moc = t; thongke.ve = ve.info.render.calls; thongke.tam = ve.info.render.triangles; tuChinh(); }
    beTick(dt); danTick(dt); nayTick(dt); xdTick(dt); roiTick(dt); xeTick(dt); hatTick(dt); for (const b of BONG) if (b.visible) b.position.y = b.userData.y + sin(T * 3 + b.userData.p) * .1;
    quayTick(dt); moiKhung && moiKhung(dt, T); xepLop(); veKhung(); }; requestAnimationFrame(khung);
}
/* máy hụt hơi thì bớt nét, vẫn hụt thì hạ mức. Nếu bớt hai lần mà số khung không nhích lên thì là trình duyệt tự ghìm nhịp (tiết kiệm pin, cửa sổ phụ), trả lại nét như cũ */
let tran = 60, f0 = 0, bot = 0; function tuChinh() {
  const f = thongke.fps; if (T < 6 || document.hidden || f < 8) return; tran = max(tran, min(60, f));   /* dưới 8 khung là cửa sổ bị che, không phải máy yếu */ if (f < min(50, tran * .85)) { ranhMay = 0; if (++hut < 3) return; hut = 0; if (!bot) f0 = f; if (bot >= 2 && f < f0 * 1.12) { tran = f; bot = 0; neTL = 1; return co(); }
    if (neTL > .72) { neTL = max(.7, neTL - .15); bot++; co(); } else if (MUC.chon === 'tu' && MUC.v > 0 && f < 40) { MUC.v--; bot = 0; neTL = 1; co(); } return; }
  hut = 0; if (neTL < 1 && f >= min(57, tran * .96) && lanLen < 6) { if (++ranhMay >= 8) { ranhMay = 0; lanLen++; neTL = min(1, neTL + .15); bot = 0; co(); } } else ranhMay = 0;
}