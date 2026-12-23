/* RỐI ĐẤT NẶN: nhân vật và chó ghép từ mảnh (thân, đầu, chân, tay, đuôi), mỗi khung hình tính lại góc từng khớp nên bước đi liền mạch, không nhảy hình.
   Ba góc nhìn: truoc (đi về phía mình), ngang (vẽ quay phải, đi trái thì lật), sau (đi ra xa). Bàn chân đang chống đất thì đứng yên trên đất, thân lướt qua nó, nên không bị trượt.
   Toạ độ trong hình: x sang phải, y lên trên, gốc ở mặt đất giữa thân, đơn vị = chiều cao nhân vật (chó: chiều dài thân).
   Bộ mảnh do tranh/khop.py cắt: R.v[góc][mảnh] = [ô, x, y, w, h, khớp x, khớp y, đặt x, đặt y]; R.k = đơn vị mỗi điểm ảnh. */
const { sin, cos, PI, min, max, abs, hypot, atan2, sqrt } = Math, TAU = 2 * PI, KG = .69;   /* KG: bước tới gần máy quay thì chân thấp xuống trên màn */
const em = u => u * u * (3 - 2 * u), kep = (x, a, b) => min(b, max(a, x)), tron = (a, b, t) => a + (b - a) * t, le = x => x - Math.floor(x);

/* một chân ở pha p (0..1): D = phần thời gian chống đất. Trả [trước/sau −1..1, nhấc 0..1] */
const B2 = [0, 0]; function chan(p, D) { p = le(p); if (p < D) { B2[0] = 1 - 2 * p / D; B2[1] = 0; } else { const u = (p - D) / (1 - D); B2[0] = -1 + 2 * em(u); B2[1] = sin(PI * u) * (1 - .25 * u); } return B2; }

/* các mảnh cần vẽ, xếp sẵn từ sau ra trước: [mảnh, x, y, góc, dãn ngang, dãn dọc, tối đi] */
const DS = []; let nd = 0; const them = (m, x, y, q = 0, kx = 1, ky = 1, toi = 0) => { const d = DS[nd] || (DS[nd] = []); d[0] = m; d[1] = x; d[2] = y; d[3] = q; d[4] = kx; d[5] = ky; d[6] = toi; nd++; };
/* thân: nghiêng quanh hông, nhún, dẹt. Mọi khớp đi theo thân */
const TH = { x: 0, y: 0, q: 0, kx: 1, ky: 1, hx: 0, hy: 0 }; const P2 = [0, 0]; function theo(x, y) { const a = (x - TH.hx) * TH.kx, b = (y - TH.hy) * TH.ky, c = cos(TH.q), s = sin(TH.q); P2[0] = TH.hx + a * c - b * s + TH.x; P2[1] = TH.hy + a * s + b * c + TH.y; return P2; }
const thanh = (m, V, q = 0, kx = 1, ky = 1, toi = 0) => { const p = V[m]; if (!p) return; theo(p[7], p[8]); them(m, P2[0], P2[1], TH.q + q, TH.kx * kx, TH.ky * ky, toi); };
/* chân: nối từ hông (đi theo thân) xuống đúng chỗ bàn chân, dài ngắn chút ít cho vừa */
function chanV(m, V, k, hx, fx, fy, toi, mx = 1) { const p = V[m]; if (!p) return; theo(hx, p[8]); const L = (p[4] - p[6]) * k, x = P2[0], y = P2[1], dx = fx - x, dy = y - fy, d = max(.01, hypot(dx, dy)); them(m, x, y, atan2(dx, dy), mx, kep(d / L, .55, 1.22), toi); }

const nen = (p, k) => p[8] - (p[4] - p[6]) * k;   /* chỗ bàn chân chạm đất lúc đứng yên */
/* NGƯỜI. st: ph = pha bước (vòng), di = 0 đứng .. 1 đi, chay = 0 đi bộ .. 1 chạy, t = giờ, vay, nhay = 0..1 */
export function nguoi(R, goc, st) {
  nd = 0; const V = R.v[goc], k = R.k, { ph, di, chay, t, vay = 0, nhay = 0 } = st, D = tron(.60, .42, chay), S = tron(R.S || .12, (R.S || .12) * 1.5, chay) * di, N = tron(.055, .10, chay) * di, tho = sin(t * 2.1), c1 = cos(TAU * ph * 2), s1 = sin(TAU * ph);
  TH.hx = 0; TH.hy = R.hy || .26; TH.x = 0; TH.y = di * tron(.013, .022, chay) * (1 - c1) - di * .012; TH.q = 0; TH.ky = 1 + tho * .009 * (1 - di) - di * .012 * c1; TH.kx = 2 - TH.ky;
  if (nhay) { TH.y += nhay * .24; TH.ky *= .95 + .1 * nhay; }
  const A = tron(.5, .82, chay) * di, lac = sin(t * 1.05) * .02 * (1 - di);
  if (goc === 'ngang') {
    TH.q = -(tron(.03, .13, chay) * di) + lac; const h = V.c ? V.c[7] : 0, a = [];
    for (const [i, off] of [[0, 0], [1, .5]]) { const [f, l] = chan(ph + off, D); a[i] = [h + (f * S), l * N + nhay * .22, f]; }
    if (V.t) thanh('t', V, -a[1][2] * A * .95 - .05 + (vay ? 2.3 * vay : 0), .96, .97, .24);   /* tay xa: khuất sau thân, tối hơn */
    if (V.duoi) thanh('duoi', V, sin(TAU * ph * 2 - 1) * .05 * di + sin(t * 1.7) * .02);
    chanV('c', V, k, h - .006, a[0][0] - .006, nen(V.c, k) + a[0][1] + .012, .22, .96); chanV('c', V, k, h, a[1][0], nen(V.c, k) + a[1][1], 0);
    thanh('than', V); if (V.t) thanh('t', V, -a[0][2] * A + .04 + tho * .015 * (1 - di));
  } else {
    const tr = goc === 'truoc' ? 1 : -1; TH.x = s1 * .010 * di; TH.q = s1 * tron(.028, .045, chay) * di + lac; const f = [];
    for (const [i, off] of [[0, 0], [1, .5]]) { const [z, l] = chan(ph + off, D); f[i] = [z, l]; }
    const cv = i => { const m = i ? 'c2' : 'c1', p = V[m]; if (!p) return; const z = f[i][0] * tr; chanV(m, V, k, p[7], p[7] * (1 - .10 * di), nen(p, k) - z * S * KG * .9 + f[i][1] * N * 1.25 + nhay * .22, z < 0 ? .10 * di * -z : 0, 1 + z * .05 * di); };
    /* chân lùi ra xa vẽ trước, chân bước tới vẽ sau */ if (f[0][0] * tr < f[1][0] * tr) { cv(0); cv(1); } else { cv(1); cv(0); }
    /* tay luôn vẽ trước thân nếu ở phía sau người, và vẽ đè lên thân nếu ở phía trước */
    const o = [0, 1].map(i => goc === 'truoc' ? -f[i][0] : f[i][0]); const veT = i => { const m = i ? 't2' : 't1'; if (!V[m]) return; const z = o[i], d = i ? 1 : -1; let q = d * (.04 + .06 * di * abs(z)) + lac * 1.5 * d, ky = 1 + (z > 0 ? .08 : -.14) * abs(z) * di; if (i && vay) q += vay * (2.15 + sin(t * 9.5) * .28); if (nhay) q += d * nhay * 2.1; thanh(m, V, q, 1, ky, z < 0 ? .12 * di * -z : 0); };
    const truocThan = i => (R.tayTruoc ? 1 : (i && vay > .3) || (di > .15 && o[i] > .1 && !nhay)); for (const i of [0, 1]) if (!truocThan(i)) veT(i); thanh('than', V); if (V.duoi) thanh('duoi', V, s1 * .07 * di + sin(t * 1.7) * .02); for (const i of [0, 1]) if (truocThan(i)) veT(i);
  } DS.n = nd; return DS;
}

/* CHÓ và thú bốn chân. Đi bộ: bốn chân lần lượt; nhanh hơn: chạy nước kiệu, hai chân chéo cùng nhịp */
export function cho(R, goc, st) {
  nd = 0; const V = R.v[goc], k = R.k, { ph, di, chay, t, vui = .5, nhay = 0, cui = 0 } = st, D = tron(.64, .44, chay), S = tron(R.S || .10, (R.S || .10) * 1.7, chay) * di, N = tron(.05, .10, chay) * di, tho = sin(t * 2.6), kieu = em(kep(chay * 2.2, 0, 1)), c2 = cos(TAU * ph * 2), s1 = sin(TAU * ph), F = [0, tron(.5, .5, kieu), tron(.75, .5, kieu), tron(.25, 0, kieu)];   /* sau gần, sau xa, trước gần, trước xa */
  TH.hx = 0; TH.hy = R.hy || .3; TH.x = 0; TH.ky = 1 + tho * .010 * (1 - di) - di * .015 * c2; TH.kx = 2 - TH.ky; TH.y = di * tron(.010, .035, chay) * (1 - c2) + nhay * .2; TH.q = 0; const vay = sin(t * tron(7, 15, max(vui, di)) + 1) * tron(.10, .30, max(vui, di * .8));
  if (goc === 'ngang') {
    TH.q = di * (sin(TAU * ph * 2 + .8) * tron(.012, .035, chay)) - cui * .05; const cv = (m, i, xa) => { const p = V[m]; if (!p) return; const [f, l] = chan(ph + F[i], D); chanV(m, V, k, p[7] + (xa ? .028 : 0), p[7] + (xa ? .028 : 0) + f * S, nen(p, k) + l * N + (xa ? .016 : 0) + nhay * .19, xa ? .22 : 0, xa ? .96 : 1); };
    cv('cs', 1, 1); cv('ct', 3, 1); thanh('duoi', V, vay); thanh('than', V); cv('cs', 0, 0); cv('ct', 2, 0); thanh('dau', V, di * sin(TAU * ph * 2 - .9) * .05 + (1 - di) * sin(t * .9) * .035 - cui * .32); if (V.dai) thanh('dai', V);
  } else {
    const tr = goc === 'truoc' ? 1 : -1; TH.x = s1 * .012 * di; TH.q = s1 * .03 * di; const cv = i => { const m = i ? 'c2' : 'c1', p = V[m]; if (!p) return; const [f, l] = chan(ph + (i ? .5 : 0), D), z = f * tr; chanV(m, V, k, p[7], p[7], nen(p, k) - z * S * KG + l * N * 1.2 + nhay * .19, z < 0 ? .12 * di * -z : 0, 1 + z * .05 * di); };
    const xa = (m, lp) => { const p = V[m]; if (!p) return; const [f, l] = chan(ph + lp, D); chanV(m, V, k, p[7], p[7], nen(p, k) - f * tr * S * KG + l * N, .06); };   /* cặp chân phía xa thấy thấp thoáng sau thân */
    if (goc === 'truoc') { thanh('duoi', V, vay * .9); xa('c4', .33); xa('c3', .83); cv(0); cv(1); thanh('than', V); thanh('dau', V, s1 * .035 * di + (1 - di) * sin(t * .9) * .04); } else { thanh('dau', V, s1 * .03 * di); xa('c3', .08); cv(0); cv(1); thanh('than', V); thanh('duoi', V, vay * 1.25); }
  } DS.n = nd; return DS;
}

/* góc nhìn theo hướng đi, có độ ì để không đổi qua đổi lại khi đi chéo */
export function gocDi(cu, dx, dz) { const x = abs(dx), z = abs(dz); if (x < 1e-4 && z < 1e-4) return cu; if (cu === 'ngang' ? x > z * .62 : x > z * 1.15) return 'ngang'; return dz > 0 ? 'truoc' : 'sau'; }
/* số vòng bước mỗi giây để bàn chân chống đất đứng yên: quãng đi được trong một vòng = 2S / D */
export const nhip = (R, H, v, chay, toi = 2.7) => min(toi, v / (2 * tron(R.S || .12, (R.S || .12) * (R.cho ? 1.7 : 1.5), chay) * H / tron(R.cho ? .64 : .60, R.cho ? .44 : .42, chay)));

/* vẽ vào lớp tranh và lớp bóng. v: vật (x, y, z, lat, al, mo, chop, sang), H: cao thật, O: ô của từng dải trên tấm tranh */
const RE = [0, 0, 0, 0, 0];
export function veRoi(LOP, v, R, V, H, ds, O, LEN, DO) {
  const g = LOP.ghi, C1 = LEN[1], C2 = LEN[2], ls = v.lv ? -1 : 1, sx = (v.sx || 1) * (v.nx || 1), sy = (v.sy || 1) * (v.ny || 1), chop = max(v.chop || 0, v.sang || 0), k = R.k * H; let i = 0;
  for (; i < ds.n; i++) { const d = ds[i], p = V[d[0]], o = O[p[0]], w = p[3] * k * d[4], h = p[4] * k * d[5], c = cos(d[3]), s = sin(d[3]), a = (p[3] / 2 - p[5]) * k * d[4], b = -(p[4] - p[6]) * k * d[5];   /* a, b: từ khớp tới giữa cạnh đáy */
    const X = (d[1] * H + a * c - b * s) * sx * ls, Y = (d[2] * H + a * s + b * c) * sy, rx = w * c * sx * ls, ry = w * s * sy, ux = -h * s * sx * ls, uy = h * c * sy, m = ls < 0 ? -1 : 1; RE[0] = o[0] + p[1]; RE[1] = o[1] + p[2]; RE[2] = p[3]; RE[3] = p[4]; RE[4] = o[4];
    g(LOP.dung, v.x + X, v.y + Y * C1, v.z + Y * C2, 0, rx * m, ry * m * C1, ry * m * C2, v.al, ux, uy * C1, uy * C2, 1, RE, ls < 0, (v.mo || 0) - d[6], chop, 0, 0);
    if (v.bong) { const B = .92, y0 = v.y + Y * B; g(LOP.bong, v.x + X + DO[0] * y0, 0, v.z + DO[2] * y0, 0, rx * m + DO[0] * ry * m * B, 0, DO[2] * ry * m * B, v.al * v.bong * (1 - min(.5, v.y * .4)), ux + DO[0] * uy * B, 0, DO[2] * uy * B, 1, RE, ls < 0, 0, 0, 0, 0); } }
  return i;
}
/* dáng nguyên tấm (chó ngồi, nằm ngủ): T = R.t[tên] = [ô, x, y, w, h, cao], thở phập phồng */
export function veTam(LOP, v, R, T, H, O, LEN, DO, t) {
  const o = O[T[0]], h = T[5] * H * (v.ny || 1) * (v.sy || 1) * (1 + sin(t * 2.2) * .014), w = T[5] * H * T[3] / T[4] * (v.nx || 1) * (v.sx || 1) * (1 - sin(t * 2.2) * .007), b = h * .92; RE[0] = o[0] + T[1]; RE[1] = o[1] + T[2]; RE[2] = T[3]; RE[3] = T[4]; RE[4] = o[4]; const y = -h * .035;
  LOP.ghi(LOP.dung, v.x, y * LEN[1], v.z + y * LEN[2], 0, w, 0, 0, v.al, 0, h * LEN[1], h * LEN[2], 1, RE, v.lv, v.mo || 0, max(v.chop || 0, v.sang || 0), 0, 0); if (v.bong) LOP.ghi(LOP.bong, v.x, 0, v.z, 0, w, 0, 0, v.al * v.bong, DO[0] * b, 0, DO[2] * b, 1, RE, v.lv, 0, 0, 0, 0);
}
/* sợi dây hay thanh mảnh nối hai điểm trong không gian, luôn quay mặt về máy */
export function day(LOP, a, b, day, o, al, LEN) { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], p = x, q = y * LEN[1] + z * LEN[2], l = hypot(p, q) || 1, m = day * q / l, n = -day * p / l; LOP.ghi(LOP.dung, a[0], a[1], a[2], 0, m, n * LEN[1], n * LEN[2], al, x, y, z, 1, o, false, 0, 0, 0, 0); }
