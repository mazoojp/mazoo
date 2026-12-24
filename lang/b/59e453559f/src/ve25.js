/* Vẽ tranh đứng trong không gian: hai tấm hình lớn, một lần vẽ cho cả nông trại. Bóng đổ lấy đúng dáng hình. */
import * as THREE from 'three';
import { uT } from './dep.js';
import { KHO, KHO2, KHO3, HINH } from './tranh.js'; import { LOAIL } from './le.js';
const N = 1900, F = 20;
export const tyLe = t => HINH[t][2] / HINH[t][3];
export const LEN = [0, Math.cos(.76), -Math.sin(.76)];   /* hướng "lên" song song mặt kính máy quay */

/* ie.z: dương = đung đưa theo gió; -1..0 = bước chân; dưới -1 = thân rồng uốn lượn (phần lẻ là biên độ) */
const UON = `vec2 uon(vec2 q, float z, float pb, float nguoc){
  if (z > -1.) { float k = smoothstep(.34, .02, q.y), a = pb + q.x * 11.; q.x -= sin(a) * k * -z; q.y -= max(0., cos(a)) * k * -z * .8; return q; }
  float s = nguoc < 0. ? 1. - q.x : q.x, am = -z - 1., duoi = 1. - s * .72; q.y -= sin(s * 6.4 + pb) * am * duoi; q.x -= cos(s * 5.2 + pb) * am * .35 * duoi * sign(nguoc); return q; }`, LAY = `vec4 lay2(vec2 p, float b){ return vO.x > 3.5 || p.x > 3.5 ? texture2D(uA3, vec2(p.x - 4., p.y), b) : vO.x > 1.5 || p.x > 1.5 ? texture2D(uA2, vec2(p.x - 2., p.y), b) : texture2D(uA, p, b); }`;
export function taoLop(tex, tex2) {
  const uA = { value: tex }, uA2 = { value: tex2 }, uA3 = { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, uB = { value: null }, uK = { value: new THREE.Vector2(1, 1) }, uCoM = { value: new THREE.Vector3(1, 1, 1) }, tChim = { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, uHC = { value: 1 };   /* uCoM: màu nhuộm cụm cỏ theo mùa (đợt 17); tChim, uHC: tấm tra cột nào của hình chạm đất và số hàng của nó (đợt 18) */
  const hinhHoc = () => { const g = new THREE.InstancedBufferGeometry(); const DT = 10, P = [], I = []; for (let j = 0; j <= DT; j++) { P.push(-.5, j / DT, 0, .5, j / DT, 0); if (j < DT) { const k = j * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2); } } /* chia đốt theo chiều cao để thân uốn cong, gốc đứng yên */ g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); const b = new THREE.InstancedInterleavedBuffer(new Float32Array(N * F), F).setUsage(THREE.DynamicDrawUsage); ['a', 'b', 'c', 'd', 'e'].forEach((n, i) => g.setAttribute('i' + n, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = 0; return [g, b]; };
  /* ia: chân xyz + độ sáng cộng; ib: trục ngang + đậm nhạt; ic: trục đứng + kiểu; id: ô hình; ie: mờ xa, chớp sáng, đung đưa, lệch pha */
  const VS = `attribute vec4 ia, ib, ic, id, ie; uniform float uT; varying vec2 u; varying vec4 vO; varying vec4 vE; varying float vA; varying float vC; varying float vK; varying vec2 vQ;
    void main(){ vec2 q = position.xy; float ng = max(0., q.y - .36) / .64, lay = max(ie.z, 0.) * ng * ng * (sin(uT * 1.25 + ie.w) + .45 * sin(uT * 2.9 + ie.w * 1.7)); vec3 p = ia.xyz + ib.xyz * (q.x + lay) + ic.xyz * q.y; u = id.xy + vec2(q.x + .5, 1. - q.y) * id.zw; vO = id; vE = ie; vA = ib.w; vC = ia.w; vK = ic.w; vQ = vec2(q.x + .5, q.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
  const tren = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT, uA, uA2, uA3, uB, uK, uCoM, tChim, uHC }, vertexShader: VS, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    fragmentShader: `uniform sampler2D uA, uA2, uA3, uB, tChim; uniform vec2 uK; uniform vec3 uCoM; uniform float uHC; varying vec2 u; varying vec4 vE, vO; varying float vA, vC, vK; varying vec2 vQ;
    ${UON} ${LAY}
    void main(){ vec2 uu = u; if (vE.z < 0.) { vec2 q = uon(vQ, vE.z, vE.w, vO.z); if (q.y < 0. || q.y > 1. || q.x < 0. || q.x > 1.) discard; uu = vO.xy + vec2(q.x, 1. - q.y) * vO.zw; } vec4 t = lay2(uu, -.6); float a = t.a * vA;
      /* đợt 28 (chủ gửi ảnh: "hàng rào lộ đường xanh lá"): hai mẫu của phần lún đất phải lấy Ở ĐÂY, trước mọi lệnh bỏ điểm ảnh và ngoài mọi nhánh đổi theo từng điểm ảnh. Trước chúng nằm trong nhánh "cột có chạm đất và ở dưới 60% bề cao";
         đúng hàng 60% (và ở mép các cột chạm đất) máy không tính được độ thu nhỏ của hình cho mẫu ấy, lấy nhầm tầng hình bé tí nên tưởng bên dưới là khoảng trống rồi xoá mất một vệt mảnh, cỏ phía sau lộ ra thành đường xanh.
         vK không đổi trong một hình nên nhánh này an toàn */
      float ad = 1., am = 1.; if (vK > 3.5) { float rg0 = fract(vK - 4.); ad = lay2(vec2(uu.x, uu.y + rg0 * vO.w), 0.).a; am = lay2(vec2(uu.x, min(uu.y + rg0 * 2.8 * vO.w, vO.y + vO.w)), 2.4).a; }
      if (a < .004) discard; vec3 c = t.rgb;
      /* kiểu từ 4 trở lên: CÔNG TRÌNH LÚN VÀO ĐẤT (đợt 18, chủ: "cho công trình chìm vào đất 1 chút để trông chân thực, tự nhiên hơn"). vK = 4 + 2 * hàng tra + (1 nếu đứng trên nền cứng) + phần bề cao bị lấp.
         Hình đã được vẽ thấp xuống đúng bằng phần bị lấp (thegioi.js); ở đây xoá dải sát mép chân: điểm nào mà ngay bên dưới nó một đoạn bằng phần lấp đã là khoảng trống thì coi như nằm dưới mặt đất.
         Chỉ xoá ở những cột thật sự chạm đất (tChim), để gầm ghế, thanh rào giữa hai cọc, sàn nhà sàn không bị gặm. Mép lấp đi đúng theo hình chân công trình (đợt 19, chủ: "đất lõm xuống đúng hình căn nhà"; đã thử mép răng cưa rồi mép lượn sóng, đều không ra hình cái hố nên bỏ). Sát mép tối dần như nằm trong bóng hố.
         Đợt 19 có thêm kiểu 3000 vẽ khe tối và viền đất quanh chân (viền hố); chủ xem thấy chưa tự nhiên nên đợt 20 bỏ */
      if (vK > 3.5) { float kq = vK - 4., hang = floor(kq * .5 + .001), cung = mod(floor(kq + .001), 2.), df = fract(kq), cx = vO.z < 0. ? 1. - vQ.x : vQ.x;
        float rg = df, cham = smoothstep(.35, .65, texture2D(tChim, vec2(cx, (hang + .5) / uHC)).r) * (1. - smoothstep(.5, .6, vQ.y)) * step(.0005, df);   /* phần lún nhạt dần từ 50% tới 60% bề cao, không còn cắt cái rụp ở 60% */
        ad *= step(rg, vQ.y); a *= 1. - cham * (1. - smoothstep(.3, .7, ad)); if (a < .004) discard;
        am *= clamp(vQ.y / max(rg * 2.8, .0001), 0., 1.); c *= mix(vec3(.46,.42,.36), vec3(1.), mix(1., smoothstep(.1, .9, am), cham));   /* mẫu mờ lấy ở dưới điểm này 2,8 lần phần lấp (không vượt đáy ô hình), càng sát đáy càng tối: liền mạch, không có vạch */
        c *= mix(vec3(.80,.86,.90), vec3(1.), smoothstep(-.05, .30, vQ.y)); }
      else if (vK > 2.5) { float g0 = dot(c, vec3(.2126,.7152,.0722)); c = mix(c, g0 * uCoM * 1.6, clamp((c.g - max(c.r, c.b)) * 6., 0., 1.) * step(.001, abs(uCoM.r - uCoM.g) + abs(uCoM.g - uCoM.b))); c *= mix(vec3(.80,.86,.90), vec3(1.), smoothstep(-.05, .30, vQ.y)); }   /* cụm cỏ: chỉ phần lá xanh đổi màu theo mùa, hoa giữ nguyên */
      else if (vK > 1.5) c *= mix(vec3(1.), vec3(.34,.38,.56), texture2D(uB, gl_FragCoord.xy * uK).r);
      else if (vK > .5) c = t.rgb;
      else c *= mix(vec3(.80,.86,.90), vec3(1.), smoothstep(-.05, .30, vQ.y));
      float l = dot(c, vec3(.2126,.7152,.0722)); c = vE.x >= 0. ? mix(c, mix(vec3(.10,.27,.13), vec3(.62,.74,.34), l * 1.5 + vQ.y * .25), vE.x) : c * (1. + vE.x); c = mix(c, vec3(1.,.96,.8), vE.y);
      gl_FragColor = vec4(c * a, a * (1. - vC));
      #include <colorspace_fragment>
    }` });
  /* bóng: một lần lấy mẫu ở tầng hình thu nhỏ, tự mềm mép, nhẹ gấp năm so với lấy năm mẫu */
  const bongM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT, uA, uA2, uA3 }, vertexShader: VS, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.MaxEquation,
    fragmentShader: `uniform sampler2D uA, uA2, uA3; varying vec2 u; varying vec4 vO, vE; varying float vA; varying vec2 vQ;
    ${UON} ${LAY}
    void main(){ vec2 uu = u; if (vE.z < 0.) { vec2 q = clamp(uon(vQ, vE.z, vE.w, vO.z), 0., 1.); uu = vO.xy + vec2(q.x, 1. - q.y) * vO.zw; } float a = lay2(uu, 1.6).a; gl_FragColor = vec4(vec3(a * vA * (1. - vQ.y * .28)), 1.); }` });
  const mk = (mat, thu) => { const [g, b] = hinhHoc(), m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = thu; return { m, g, b, a: b.array, n: 0 }; };
  const L = { duoi: mk(tren, 1), dung: mk(tren, 2), bong: mk(bongM, 0), uB, uK, uA3, uCoM, tChim, uHC, rt: new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), canhBong: new THREE.Scene() }; L.canhBong.add(L.bong.m); uA3.value.needsUpdate = true; uB.value = L.rt.texture;
  const ghi = (l, x, y, z, add, rx, ry, rz, al, ux, uy, uz, kieu, o, lat, mo, chop, lay, pha) => { if (l.n >= N) return; const a = l.a, i = l.n++ * F, X = o[0], Y = o[1], w = o[2], h = o[3], so = o[4], K = so === 3 ? KHO3 : so === 2 ? KHO2 : KHO, th = so === 3 ? 4 : so === 2 ? 2 : 0; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = add; a[i + 4] = rx; a[i + 5] = ry; a[i + 6] = rz; a[i + 7] = al; a[i + 8] = ux; a[i + 9] = uy; a[i + 10] = uz; a[i + 11] = kieu; a[i + 12] = (lat ? X + w : X) / K[0] + th; a[i + 13] = Y / K[1]; a[i + 14] = (lat ? -w : w) / K[0]; a[i + 15] = h / K[1]; a[i + 16] = mo; a[i + 17] = chop; a[i + 18] = lay; a[i + 19] = pha; };
  L.ghi = ghi; L.dau = () => { L.duoi.n = L.dung.n = L.bong.n = 0; };
  L.xong = () => { for (const l of [L.duoi, L.dung, L.bong]) { l.g.instanceCount = l.n; l.b.clearUpdateRanges(); l.b.addUpdateRange(0, l.n * F); l.b.needsUpdate = true; } };
  return L;
}

/* ---------- mặt đất ----------
   Ranh giới đường, sân, bãi cỏ là khoảng cách tới mép (không phải ảnh tô), nên nhìn gần vẫn nét, ngã ba tự lượn tròn. */
const R0 = 96, M = 640;
export function matDat(lop, tEX, { duong, san, bai, quang, song }, tN, uCo = .5) {
  const { min, max, abs, hypot, sqrt } = Math, d = new Float32Array(M * M * 4).fill(4), k = M / R0, I = v => (v + R0 / 2) * k - .5, tron = (a, b, r) => { const h = max(r - abs(a - b), 0) / r; return min(a, b) - h * h * r * .25; };
  const quet = (x0, x1, z0, z1, f) => { for (let j = max(0, I(z0) | 0); j <= min(M - 1, I(z1) + 1 | 0); j++) for (let i = max(0, I(x0) | 0); i <= min(M - 1, I(x1) + 1 | 0); i++) f((j * M + i) * 4, (i + .5) / k - R0 / 2, (j + .5) / k - R0 / 2); };
  for (const D of duong) { const r = D.r || .74, n = D.length; for (let s = 1; s < n; s++) { const [ax, az] = D[s - 1], [bx, bz] = D[s], u = bx - ax, v = bz - az, l = u * u + v * v || 1; quet(min(ax, bx) - 3.4, max(ax, bx) + 3.4, min(az, bz) - 3.4, max(az, bz) + 3.4, (i, x, z) => { const t = min(1, max(0, ((x - ax) * u + (z - az) * v) / l)); d[i] = tron(d[i], hypot(x - ax - u * t, z - az - v * t) - r, 1.15); }); } }
  const hop = (ch, ds, bo, r) => { for (const [x0, z0, w, h] of ds) quet(x0 - w - 3, x0 + w + 3, z0 - h - 3, z0 + h + 3, (i, x, z) => { const a = abs(x - x0) - w + bo, b = abs(z - z0) - h + bo; d[i + ch] = tron(d[i + ch], min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - bo, r); }); };
  hop(1, san, 1.5, .5); hop(2, bai, 2.4, 2.2); hop(3, quang, 1.4, .3);
  const b = new Uint8Array(M * M * 4); for (let i = 0; i < b.length; i++) b[i] = max(0, min(255, (.5 - d[i] / 4) * 255)); const t = new THREE.DataTexture(b, M, M); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  /* đợt 21 (chủ: "Làm con sông phía sau nhà đi"): con sông là những đường gấp khúc có bề rộng như đường làng, nhưng nằm ở một tấm khoảng cách riêng (kênh đỏ, tầm ±2 ô). Ra khỏi tấm thì mép tấm lặp lại nên sông chạy thẳng tiếp vào rừng */
  const dS = new Float32Array(M * M).fill(4); for (const D of song || []) { const r = D.r || 1.45, n = D.length; for (let s = 1; s < n; s++) { const [ax, az] = D[s - 1], [bx, bz] = D[s], u = bx - ax, v = bz - az, l = u * u + v * v || 1; quet(min(ax, bx) - 4.2, max(ax, bx) + 4.2, min(az, bz) - 4.2, max(az, bz) + 4.2, (i, x, z) => { const tt = min(1, max(0, ((x - ax) * u + (z - az) * v) / l)), j = i >> 2; dS[j] = tron(dS[j], hypot(x - ax - u * tt, z - az - v * tt) - r, 1.7); }); } }
  const bS = new Uint8Array(M * M * 4); for (let i = 0; i < M * M; i++) bS[i * 4] = max(0, min(255, (.5 - dS[i] / 4) * 255)); const tS = new THREE.DataTexture(bS, M, M); tS.minFilter = tS.magFilter = THREE.LinearFilter; tS.needsUpdate = true;
  /* tấm chân vật: đỏ = tối sát chân, lục = đất nện quanh chân. Vẽ lại mỗi khi đặt, dời công trình */
  const C = 1024, cv = document.createElement('canvas'); cv.width = cv.height = C; const g = cv.getContext('2d'), kc = C / R0, X = v => (v + R0 / 2) * kc, tc = new THREE.CanvasTexture(cv); tc.flipY = false; tc.generateMipmaps = false; tc.minFilter = THREE.LinearFilter;
  const chan = ds => { g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, C, C); g.globalCompositeOperation = 'lighter'; g.lineJoin = g.lineCap = 'round'; for (const { p, dat, k: m = 1 } of ds) { const ve = (rong, mau) => { g.beginPath(); p.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x), X(z))); g.closePath(); g.fillStyle = g.strokeStyle = mau; g.fill(); if (rong) { g.lineWidth = rong * 2 * kc; g.stroke(); } }; for (const e of [.72, .44, .24, .11]) ve(e * m, '#3a0000');   /* đợt 17: vệt tối bó sát chân hơn (trước lan tới 0,9 nên chỉ thấy một quầng mờ, không ra đường tiếp đất) */
    if (m >= .9) for (const e of [1.5, 1.25, 1.0]) ve(e * m, '#000048');   /* đợt 20: kênh lam = vành đất hơi gồ lên quanh chỗ công trình ấn xuống, shader làm sáng nhẹ phần nằm ngoài vệt tối */ if (dat) for (const e of [1.0, .7, .42, .2]) ve(e * dat, '#003a00'); } tc.needsUpdate = true; };
  /* ô người chơi tự lót: đỏ = có gạch, lục = loại gạch (ô trống cạnh ô có gạch mượn loại của hàng xóm để mép không lộ màu lạ) */
  const LB = new Uint8Array(R0 * R0 * 4), tl = new THREE.DataTexture(LB, R0, R0), nen = new THREE.Vector2(0, 1), khuS = new THREE.Vector4(0, 0, 1, 1), uLuoi = { value: 0 }, uMua = { value: new THREE.Vector4(1, 1, 1, 1) }, uKho = { value: new THREE.Vector4(.6, .5, .25, 0) };   /* uMua: màu nhuộm cỏ (rgb) và độ tươi (a); uKho: màu cỏ úa (rgb) và mức úa (a) */ tl.minFilter = tl.magFilter = THREE.LinearFilter; tl.needsUpdate = true;
  const datLoi = ds => { LB.fill(0); const o = (x, z) => ((z + R0 / 2) * R0 + x + R0 / 2) * 4; for (const [x, z, t] of ds) { LB[o(x, z)] = 255; LB[o(x, z) + 1] = t; } for (const [x, z, t] of ds) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const i = o(x + a, z + c); if (!LB[i] && !LB[i + 1]) LB[i + 1] = t; } tl.needsUpdate = true; };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uT, tCo: { value: tEX.co }, tLa: { value: tEX.loi }, tL: { value: tl }, uNen: { value: nen }, uSan: { value: khuS }, uLuoi, uMua, uKho, uLo: { value: tEX.mau }, tM: { value: t }, tS: { value: tS }, tC: { value: tc }, tN, uB: lop.uB, uK: lop.uK, tSa: { value: tEX.sa }, uSa: { value: san.map((q, i) => new THREE.Vector3(q[0], q[1], i & 1 ? -1 : 1)) } }, vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tCo, tL, tM, tS, tC, tN, uB, tSa; uniform vec3 uSa[${san.length}]; uniform highp sampler2DArray tLa; uniform vec4 uLo[${LOAIL.length}]; uniform vec2 uK, uNen; uniform vec4 uSan, uMua, uKho; uniform float uT, uLuoi; varying vec2 p;
    vec3 lat(float k, vec2 dx, vec2 dy){ float s = 1. / uLo[int(k + .5)].w; return textureGrad(tLa, vec3(p * s, k), dx * s, dy * s).rgb; }
    float L(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
    void main(){ vec4 n = texture2D(tN, p * .021), m = texture2D(tN, p * .083 + .3), s = texture2D(tN, p * .31), f = texture2D(tN, p * .9 + .17);
      vec3 a = texture2D(tCo, p / 4.6, .8).rgb, b = texture2D(tCo, vec2(-p.y, p.x) / 6.3 + .37, .8).rgb; vec3 co = mix(a, b, smoothstep(.42, .58, m.g)); float l = clamp(L(co) * 1.9, 0., 1.6);
      float to = smoothstep(.25, .75, n.r * .65 + m.r * .35); vec3 xanh = mix(vec3(.045,.235,.030), vec3(.150,.455,.040), to); xanh = mix(xanh, vec3(.30,.56,.06), smoothstep(.58,.80, n.g * .6 + s.r * .4) * .5); vec3 c = xanh * (.66 + l * .42); c = mix(c, co * vec3(.80,.95,.55), ${uCo.toFixed(2)});
      vec2 q = p + (s.rg - .5) * .16; vec4 k = (texture2D(tM, q / ${R0}. + .5) - .5) * 4.; float ra = (f.r - .5) * .16 + (s.g - .5) * .14;   /* k > 0: ở trong; ra: mép cỏ lởm chởm */
      float bai = smoothstep(-.75, .55, k.b + (m.r - .5) * 1.1 + ra); vec2 ps = vec2(p.x + p.y * .25, p.y); float soc = smoothstep(.40, .60, abs(fract(ps.x / 3.1) - .5) * 2.); vec3 cb = mix(vec3(.155,.480,.055), vec3(.205,.550,.070), soc) * (.80 + l * .24); cb = mix(cb, cb * vec3(1.18,1.08,.85), smoothstep(.35,.75,n.r)); c = mix(c, cb, bai * .72);
      /* đợt 17 (chủ: "cho cỏ bớt xanh, và cỏ đổi màu theo mùa"): hạ độ tươi, nhuộm theo mùa, mùa thu đông loang những đám cỏ úa */
      { float lg = L(c); c = mix(vec3(lg), c, uMua.a) * uMua.rgb; float ua = uKho.a * smoothstep(.34, .70, n.b * .5 + m.g * .35 + s.r * .15); c = mix(c, uKho.rgb * (.45 + lg * 2.4), ua); }
      /* sân chuồng: cỏ lan dần vào mép. Đợt 31: mặt sân là tranh đất nện Midjourney vẽ trên chính nền này (nen_san31.webp), mỗi sân một tấm trải kín 8,6 x 6,8, sân kề nhau thì lật ngang cho khỏi giống hệt; cùng một màu đất với đất vẽ sẵn quanh chân nhà chuồng nên không còn thấy đường ráp */
      float ds = k.g + (m.g - .5) * .55 + ra * 1.6, trongSan = smoothstep(-.10, .42, ds); c *= 1. - .30 * smoothstep(-.75, .0, ds) * (1. - smoothstep(.0, .5, ds));
      vec2 hx = dFdx(p), hy = dFdy(p); if (ds > -.12) { vec2 e = vec2(9.); float lt = 1.; for (int i = 0; i < ${san.length}; i++) { vec2 z = p - uSa[i].xy; if (abs(z.x) + abs(z.y) * 1.2 < abs(e.x) + abs(e.y) * 1.2) { e = z; lt = uSa[i].z; } } vec2 ti = vec2(lt / 8.6, 1. / 6.8); vec3 cr = textureGrad(tSa, e * ti + .5, hx * ti, hy * ti).rgb; c = mix(c, cr, trongSan); }
      /* đợt 21: con sông. Bờ đất ẩm, mép nước sẫm, lòng sông xanh ngọc sẫm dần ra giữa, vệt sóng sáng trôi chậm, viền bọt sát bờ */
      { float ks = (texture2D(tS, q / ${R0}. + .5).r - .5) * 4., dg = -ks + (s.r - .5) * .20 + (m.g - .5) * .42;
        if (dg < 1.3) { vec3 bo = mix(vec3(.40,.30,.16), vec3(.62,.50,.28), s.g * .6 + m.r * .4) * (.82 + l * .20); c = mix(c, bo, (1. - smoothstep(.15, .80, dg)) * .88); c *= 1. - .38 * (1. - smoothstep(.0, .24, abs(dg - .03)));
          vec2 u1 = p * vec2(.055, .16) + vec2(-uT * .014, uT * .004), u2 = p * vec2(.13, .30) + vec2(-uT * .022, -uT * .006) + .37; float g1 = texture2D(tN, u1).r, g2 = texture2D(tN, u2).g, sau = clamp(-dg / 1.3, 0., 1.);
          vec3 nuoc = mix(vec3(.06,.38,.43), vec3(.10,.52,.50), smoothstep(.30, .70, g1)); nuoc = mix(nuoc, vec3(.035,.25,.35), sau * .60); nuoc += vec3(.50,.60,.48) * smoothstep(.60, .68, g2 * .55 + g1 * .45) * (.22 + .34 * sau);
          nuoc = mix(nuoc, vec3(.58,.78,.70), (1. - smoothstep(.0, .12, abs(dg + .12))) * .50); c = mix(c, nuoc, 1. - smoothstep(-.06, .05, dg)); } }
      /* chân công trình: vệt đất nện mềm rồi tối dần sát tường */
      vec4 ch = texture2D(tC, q / ${R0}. + .5); float dn = smoothstep(.22, .66, ch.g + (s.r - .5) * .35 + ra * .8); c = mix(c, mix(vec3(.47,.31,.15), vec3(.66,.47,.24), s.g * .6 + m.r * .4) * (.80 + l * .20), dn * .80);
      /* đường gạch nghiêng: hàng gạch viền, rồi mép cỏ phủ lên */
      vec2 dx = dFdx(p) * .87, dy = dFdy(p) * .87; vec3 da = lat(uNen.x, dx, dy); da *= .90 + .22 * smoothstep(.3,.7,m.r); da = mix(da, da * vec3(.80,.90,.66), smoothstep(.55,.78, n.g * .5 + s.b * .5) * .35);
      float dr = k.r + ra * .55; vec3 vi = uLo[int(uNen.x + .5)].rgb * mix(.78, 1.12, f.g); da = mix(vi, da, smoothstep(.13, .17, dr)); da *= 1. - .45 * (1. - smoothstep(.0, .045, abs(dr - .155)));
      c *= 1. - .46 * smoothstep(-.42, -.02, dr) * (1. - smoothstep(-.02, .03, dr)); c = mix(c, da, smoothstep(-.02, .035, dr));
      /* quảng trường lát gạch Bát Tràng, viền hai lớp */
      vec3 sa = lat(uNen.y, dx, dy); sa *= .90 + .20 * smoothstep(.3,.7,m.r); float dq = k.a + ra * .22; vec3 v2 = mix(vec3(.50,.24,.15), vec3(.70,.40,.27), f.g) * (.8 + .3 * m.g); sa = mix(v2, sa, smoothstep(.40, .44, dq)); sa *= 1. - .42 * (1. - smoothstep(.0, .05, abs(dq - .42))); sa *= 1. - .30 * (1. - smoothstep(.0, .035, abs(dq - .20)));
      c *= 1. - .46 * smoothstep(-.45, -.02, dq) * (1. - smoothstep(-.02, .03, dq)); c = mix(c, sa, smoothstep(-.02, .035, dq));
      /* lối đi tự lót */
      vec2 gl = (p + (s.rg - .5) * .12) / ${R0}. + .5; float oc = texture2D(tL, gl).r; if (oc > .02) { float ty = floor(texture2D(tL, (floor(gl * ${R0}.) + .5) / ${R0}.).g * 255. + .5), dl = oc - .47 + ra * .30; vec3 lo = lat(ty, dx, dy); lo *= .90 + .20 * smoothstep(.3,.7,m.r); lo = mix(uLo[int(ty + .5)].rgb * mix(.70, 1.05, f.g), lo, smoothstep(.09, .13, dl)); lo *= 1. - .40 * (1. - smoothstep(.0, .04, abs(dl - .11))); c *= 1. - .42 * smoothstep(-.34, -.02, dl) * (1. - smoothstep(-.02, .03, dl)); c = mix(c, lo, smoothstep(-.02, .035, dl)); }
      /* đang trang trí: lưới mờ trong sân nhà, viền nét đứt quanh sân */
      if (uLuoi > .01) { vec2 e = abs(p - uSan.xy) - uSan.zw; float dg = max(e.x, e.y); vec2 g0 = abs(fract(p) - .5); c = mix(c, vec3(1., 1., .82), uLuoi * .20 * smoothstep(.465, .495, max(g0.x, g0.y)) * step(dg, 0.)); float net = smoothstep(.30, .34, abs(fract((e.x > e.y ? p.y : p.x) * .8) - .5) * 1.4); c = mix(c, vec3(1., .96, .66), (1. - smoothstep(.035, .085, abs(dg))) * (1. - net) * uLuoi * .85); }
      c *= 1. + .16 * smoothstep(.1, .8, ch.b) * (1. - smoothstep(.06, .42, ch.r));   /* công trình nặng ấn lõm nền đất: sát chân tối (rãnh), ra ngoài một chút sáng hơn (mép đất gồ lên), không có nét cứng nào */
      c *= 1. - .58 * smoothstep(.0, 1., ch.r) ;
      float xa = smoothstep(.0, 13., min(max(abs(p.x - .4) - 37., max(-12. - p.y, p.y - 14.5)), max(abs(p.x) - 16.5, max(10. - p.y, p.y - 41.6)))); c *= mix(vec3(1.), vec3(.42,.60,.46), xa);
      float loang = texture2D(tN, p * .034 + vec2(uT * .0035, uT * .002)).r * .6 + texture2D(tN, p * .07 - uT * .003).g * .4; c *= mix(mix(vec3(.72,.84,.92), vec3(1.22,1.12,.86), smoothstep(.36, .64, loang)), vec3(1.), trongSan * .92);   /* trong sân chuồng mảng sáng tối trôi rất nhẹ, để đất sân khớp với đất vẽ sẵn trong hình nhà chuồng */
      c *= mix(vec3(1.), vec3(.25,.33,.47), texture2D(uB, gl_FragCoord.xy * uK).r); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` })); m.renderOrder = 0; m.frustumCulled = false;
  const docS = (x, z) => { const i = max(0, min(M - 1, I(x) + .5 | 0)), j = max(0, min(M - 1, I(z) + .5 | 0)); return -dS[j * M + i]; };   /* > 0: trong lòng sông */
  const doc = (x, z, c) => { const i = max(0, min(M - 1, I(x) + .5 | 0)), j = max(0, min(M - 1, I(z) + .5 | 0)); return -d[(j * M + i) * 4 + c]; };   /* > 0: ở trong đường (0), sân (1), bãi (2), quảng trường (3) */
  return { m, chan, doc, song: docS, datLoi, datNen: (d, s) => nen.set(d, s), khuS, uLuoi, uMua, uKho };
}
