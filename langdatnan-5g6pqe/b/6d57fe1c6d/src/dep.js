/* Phần làm đẹp: vân đất nặn, nền cỏ có đường mòn, cỏ mọc, nước, biển mây, ánh trời, hậu kỳ. */
import * as THREE from 'three';
const { sin, cos, PI, min, max, abs, floor, hypot, random, exp } = Math, kep = (x, a, b) => min(b, max(a, x));
export const uT = { value: 0 };

/* ---------- hoạ tiết nhiễu tự sinh, lặp liền mép ---------- */
const N = 256; const hr = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(12345);
function nhieu(o) { const g = Float32Array.from({ length: o * o }, hr), r = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * o, v = y / N * o, i = floor(u), j = floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (p, t) => g[(t % o) * o + p % o]; r[y * N + x] = (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; } return r; }
const tron = (...ds) => { const r = new Float32Array(N * N); let t = 0; for (const [o, k] of ds) { const a = nhieu(o); t += k; for (let i = 0; i < r.length; i++) r[i] += a[i] * k; } for (let i = 0; i < r.length; i++) r[i] /= t; return r; };
function gan(o) { const P = Float32Array.from({ length: o * o * 2 }, hr), r = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * o, v = y / N * o, i = floor(u), j = floor(v); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const k = (((j + q + o) % o) * o + (i + p + o) % o) * 2, d = hypot(i + p + P[k] - u, j + q + P[k + 1] - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; } r[y * N + x] = min(1, (b - a) * 1.5); } return r; }
const n1 = tron([4, 1], [9, .55], [20, .3]), n2 = tron([5, 1], [12, .5]), n3 = gan(7), n4 = tron([32, 1], [64, .8]);
const hoaTiet = (f, them) => { const d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const c = f(i); for (let k = 0; k < 4; k++) d[i * 4 + k] = kep(c[k], 0, 1) * 255; } const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
export const tN = { value: hoaTiet(i => [n1[i], n2[i], n3[i], n4[i]]) };
const cao = tron([7, 1], [15, .5], [34, .16]), dH = (i, dx, dy) => { const x = i % N, y = i / N | 0; return (cao[((y + dy + N) % N) * N + (x + dx + N) % N] - cao[((y - dy + N) % N) * N + (x - dx + N) % N]); };
const tV = { value: hoaTiet(i => [.5 + dH(i, 2, 0) * 3.2, .5 + dH(i, 0, 2) * 3.2, cao[i], 1]) };   // vân tay đất nặn
const RONG = 36, uNen = { value: null };

/* ---------- vật liệu đất nặn ---------- */
export function dat(gio = 0, them = {}, co = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .52, metalness: 0, ...them });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT, tV, tN, uNen });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vP; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vO = normal;' + (gio ? `
      vec4 g4 = vec4(0.,0.,0.,1.);
      #ifdef USE_INSTANCING
        g4 = instanceMatrix * g4;
      #endif
      vec3 goc = (modelMatrix * g4).xyz; float pha = goc.x * .7 + goc.z * .5; float cao = max(0., position.y);
      transformed.x += (sin(uT * 1.7 + pha) * .5 + sin(uT * 3.1 + pha * 2.) * .2) * cao * cao * ${gio.toFixed(3)}; transformed.z += cos(uT * 1.3 + pha) * cao * cao * ${(gio * .6).toFixed(3)};` : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tV, tN, uNen; varying vec3 vP; varying vec3 vO;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 a = abs(vO); vec2 q = a.y > .62 ? vP.xz : a.x > a.z ? vP.zy : vP.xy; vec2 g = texture2D(tV, q * ${co ? '.21' : '.42'}).xy - .5; vec3 w = a.y > .62 ? vec3(g.x, 0., g.y) : a.x > a.z ? vec3(0., g.y, g.x) : vec3(g.x, g.y, 0.); normal = normalize(normal - (viewMatrix * vec4(w, 0.)).xyz * ${co ? '.55' : '.62'}); }`)
      .replace('#include <opaque_fragment>', `float vien = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.);
      outgoingLight += diffuseColor.rgb * vien * .30 + vec3(1., .95, .84) * vien * .03;
      #include <opaque_fragment>`);
    if (co) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vP.xz; vec4 b = texture2D(uNen, p / ${RONG}. + .5); vec4 n = texture2D(tN, p * .045), m = texture2D(tN, p * .17 + .3); float tren = smoothstep(-.12, -.01, vP.y);
        vec3 c = diffuseColor.rgb; float t = n.r * .7 + m.g * .3; vec3 xanh = mix(vec3(.105,.43,.045), vec3(.30,.70,.075), smoothstep(.28,.70,t)); xanh = mix(xanh, vec3(.50,.80,.12), smoothstep(.58,.80, n.g * .6 + m.r * .4) * .6); xanh *= .90 + .2 * texture2D(tN, p * .5).a;
        c = mix(c, xanh, tren); float r = (m.r - .5) * .42 + (texture2D(tN, p * .5).a - .5) * .16;
        float chuong = smoothstep(.42, .62, b.g + r); c = mix(c, mix(vec3(.62,.60,.17), vec3(.78,.60,.27), m.g), chuong * .62 * tren);
        float duong = b.r + r; float d1 = smoothstep(.40, .47, duong) * tren; vec3 cat = mix(vec3(.80,.56,.28), vec3(.93,.74,.44), m.g * .7 + n.a * .3); c = mix(c, vec3(.17,.33,.06), smoothstep(.30, .43, duong) * (1. - d1) * .55 * tren); c = mix(c, cat * (.74 + .26 * smoothstep(.47, .66, duong)), d1);
        c *= mix(vec3(1.), vec3(.30,.36,.30), b.b * tren); diffuseColor.rgb = c; }`);
  }; m.customProgramCacheKey = () => 'dat2' + gio + co; return m;
}

/* ---------- bản đồ nền: đường mòn, sân chuồng, bóng chân vật (chụp từ dưới đất nhìn lên) ---------- */
export function veNen(ve, canh, an, duong, san) {
  const M = 640, cu = an.map(o => o.visible); an.forEach(o => { o.visible = false; }); const nen = canh.background; canh.background = null;
  const mv = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `varying float y; void main(){ vec4 p = vec4(position, 1.);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
    #endif
    p = modelMatrix * p; y = p.y; gl_Position = projectionMatrix * viewMatrix * p; }`, fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(exp(-max(y - .05, 0.) * 2.1), 0., 0., 1.); }' });
  const cam = new THREE.OrthographicCamera(-RONG / 2, RONG / 2, RONG / 2, -RONG / 2, .1, 14); cam.position.set(0, -2, 0); cam.up.set(0, 0, 1); cam.lookAt(0, 0, 0);
  const rt = new THREE.WebGLRenderTarget(M, M), px = new Uint8Array(M * M * 4), a0 = ve.getClearAlpha(), bg = ve.shadowMap.enabled; ve.shadowMap.enabled = false; canh.overrideMaterial = mv; ve.setRenderTarget(rt); ve.setClearColor(0, 0); ve.clear(); ve.render(canh, cam); ve.readRenderTargetPixels(rt, 0, 0, M, M, px); ve.setRenderTarget(null); canh.overrideMaterial = null; ve.shadowMap.enabled = bg; ve.setClearColor(0, a0); canh.background = nen; an.forEach((o, i) => { o.visible = cu[i]; }); rt.dispose(); mv.dispose();
  const A = new Float32Array(M * M); for (let i = 0; i < A.length; i++) A[i] = px[i * 4] / 255;
  const nhoe = (S, r) => { let a = S; for (let l = 0; l < 2; l++) for (const [d, e] of [[1, M], [M, 1]]) { const b = new Float32Array(M * M); for (let j = 0; j < M; j++) { let t = 0; for (let i = -r; i <= r; i++) t += a[j * e + kep(i, 0, M - 1) * d]; for (let i = 0; i < M; i++) { b[j * e + i * d] = t / (2 * r + 1); t += a[j * e + min(M - 1, i + r + 1) * d] - a[j * e + max(0, i - r) * d]; } } a = b; } return a; };
  const gan1 = nhoe(A, 4), xa = nhoe(A, 15);
  const c = document.createElement('canvas'); c.width = c.height = M; const g = c.getContext('2d', { willReadFrequently: true }), k = M / RONG, X = x => (x + RONG / 2) * k; g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  for (const [w, m] of [[2.0, '#550000'], [1.5, '#550000'], [1.05, '#550000']]) { g.strokeStyle = m; g.lineWidth = w * k; for (const d of duong) { g.beginPath(); d.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x), X(z))); g.stroke(); } }
  for (const [e, m] of [[0, '#005500'], [.35, '#005500'], [.7, '#005500']]) { g.fillStyle = m; for (const [x, z, w, h] of san) { g.beginPath(); g.roundRect(X(x - w + e), X(z - h + e), (w - e) * 2 * k, (h - e) * 2 * k, 1.1 * k); g.fill(); } }
  const D = g.getImageData(0, 0, M, M).data, d = new Uint8Array(M * M * 4); for (let i = 0; i < M * M; i++) { d[i * 4] = D[i * 4]; d[i * 4 + 1] = D[i * 4 + 1]; d[i * 4 + 2] = kep(gan1[i] * .8 + xa[i] * .5, 0, 1) * 255; d[i * 4 + 3] = kep(gan1[i] * 4, 0, 1) * 255; }
  const t = new THREE.DataTexture(d, M, M); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; uNen.value = t; return (x, z) => { const i = (kep((z + RONG / 2) * k | 0, 0, M - 1) * M + kep((x + RONG / 2) * k | 0, 0, M - 1)) * 4; return [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, d[i + 3] / 255]; };
}

/* ---------- cỏ mọc ---------- */
export function trongCo(canh, xem, so) {
  const P = [], C = [], NO = [], I = []; const la = (a, l, w, ng, x0, z0) => { const b = P.length / 3, dx = cos(a), dz = sin(a); [[0, 1], [.5, .85], [1, 0]].forEach(([t, k]) => { const x = x0 + dx * ng * t * t, z = z0 + dz * ng * t * t, y = l * t; (k ? [-1, 1] : [0]).forEach(s => { P.push(x - dz * w * k * s, y, z + dx * w * k * s); NO.push(-dz * s * .35 + dx * .2, 1, dx * s * .35 + dz * .2); const q = .42 + .95 * t; C.push(q * (.86 + .3 * t), q, q * .72); }); }); I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4); };
  for (let i = 0; i < 6; i++) la(i * 1.05 + .3, [1, .78, .9, .66, .84, .7][i], .105, [.18, .42, .34, .5, .3, .46][i], cos(i * 1.05) * .09, sin(i * 1.05) * .09);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NO, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vec3 g0 = (instanceMatrix * vec4(0.,0.,0.,1.)).xyz; float w = sin(uT * 1.6 + g0.x * .55 + g0.z * .4) + .4 * sin(uT * 3.7 + g0.x * 1.7); transformed.x += w * .13 * position.y * position.y; transformed.z += w * .07 * position.y * position.y;`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  const im = new THREE.InstancedMesh(g, m, so), o = new THREE.Object3D(), c = new THREE.Color(), nh = (x, z, k, a) => a[(floor(z * k * N) & 255) * N + (floor(x * k * N) & 255)]; let n = 0;
  for (let t = 0; t < so * 14 && n < so; t++) { const x = (random() * 2 - 1) * 16.7, z = (random() * 2 - 1) * 13.2; if ((abs(x) / 16.8) ** 4.7 + (abs(z) / 13.3) ** 4.7 > 1) continue; const [d, s, , v] = xem(x, z), day = nh(x, z, .045, n1) * .6 + nh(x, z, .17, n2) * .4; if (v > .16 || d > .3 || (s > .5 && random() < .8) || random() > (day - .3) * 3.2) continue;
    o.position.set(x, -.02, z); o.rotation.set(0, random() * 6.3, 0); const k = (.17 + random() * .16) * (d > .05 || s > .5 ? .7 : 1); o.scale.set(k * 1.25, k * (1 + random() * .5), k * 1.25); o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n, c.setRGB(.17 + day * .30 + random() * .06, .60 + day * .32, .05 + random() * .05)); n++; }
  im.count = n; im.userData.du = n; im.receiveShadow = true; im.frustumCulled = false; canh.add(im); return im;
}

/* ---------- nước ao ---------- */
export function nuocM() { return new THREE.ShaderMaterial({ uniforms: { uT, tN }, vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u = position.xz; w = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w,1.); }',
  fragmentShader: `uniform float uT; uniform sampler2D tN; varying vec2 u; varying vec3 w; void main(){ float r = length(u); vec2 p = w.xz * .11; vec2 l = (texture2D(tN, p * 1.3 + uT * .012).rg - .5) * .09; float g1 = texture2D(tN, p + l + vec2(uT * .010, -uT * .006)).b, g2 = texture2D(tN, p * 1.35 - l + vec2(-uT * .008, uT * .009) + .4).b;
    float sau = smoothstep(1.02, .35, r); vec3 c = mix(vec3(.30,.86,.80), vec3(.02,.42,.72), sau); c = mix(c, vec3(.62,.97,.95), (1. - smoothstep(.0, .16, min(g1, g2 + .05))) * .55 * (1. - sau * .45));
    float b = texture2D(tN, w.xz * .3 + vec2(uT * .02, 0.)).r; c = mix(c, vec3(.97,1.,1.), smoothstep(.95, .975, r + (b - .5) * .07 + .006 * sin(uT * 1.8)) * .85); c = mix(c, vec3(.9,1.,1.), smoothstep(.02, .0, abs(r - .87 + (b - .5) * .09 - .012 * sin(uT * 1.2))) * .35);
    float lap = texture2D(tN, w.xz * .9 + vec2(uT * .05, uT * .03)).a * texture2D(tN, w.xz * .7 - vec2(uT * .04, -uT * .02)).a; c += vec3(1.,.97,.85) * smoothstep(.40, .47, lap) * 1.1; gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
  }` }); }

/* ---------- biển dưới đảo ---------- */
export function bien() { const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-PI / 2), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { uT, tN }, vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w,1.); }',
  fragmentShader: `uniform float uT; uniform sampler2D tN; varying vec3 w; void main(){ vec2 p = w.xz * .012; vec2 l = (texture2D(tN, p * 1.7 + uT * .004).rg - .5) * .12; float n = texture2D(tN, p * .5 + .2).r, g1 = texture2D(tN, p * 1.6 + l + uT * vec2(.003,.002)).b, g2 = texture2D(tN, p * 2.3 - l - uT * vec2(.002,.003)).b; float xa = smoothstep(30., 150., length(w.xz - cameraPosition.xz));
    vec3 c = mix(vec3(.00,.36,.74), vec3(.03,.62,.86), smoothstep(.3,.7,n)); c = mix(c, vec3(.45,.92,.95), (1. - smoothstep(0., .10, g1)) * .38 + (1. - smoothstep(0., .07, g2)) * .22); c = mix(c, vec3(.0,.24,.52), smoothstep(24., 8., length(w.xz * vec2(.85, 1.05) + vec2(9., 6.))) * .45);
    float lap = texture2D(tN, w.xz * .10 + uT * .012).a * texture2D(tN, w.xz * .083 - uT * .010).a; c += vec3(1.,.97,.86) * smoothstep(.47,.56,lap) * .7 * (1. - xa); c = mix(c, vec3(.60,.90,1.), xa * .85); gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
  }` })); m.position.y = -26; m.renderOrder = -5; m.frustumCulled = false; return m; }

/* ---------- ánh trời phản lên vật (làm bóng như đồ chơi) ---------- */
export function anhTroi(ve) { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: `varying vec3 d; void main(){ vec3 n = normalize(d); float y = n.y; vec3 c = mix(vec3(.95,.97,1.), vec3(.36,.68,1.), smoothstep(0., .8, y)); c = mix(c, vec3(.42,.58,.22), smoothstep(.04,-.12,y)); vec3 s = normalize(vec3(.42,.84,.30)); c += vec3(1.,.90,.70) * (pow(max(dot(n,s),0.), 60.) * 9. + pow(max(dot(n,s),0.), 6.) * .7); c += vec3(.8,.9,1.) * smoothstep(.93,.97,dot(n, normalize(vec3(-.7,.5,.45)))) * 2.2; gl_FragColor = vec4(c, 1.); }` }); s.add(new THREE.Mesh(g, m)); const p = new THREE.PMREMGenerator(ve), t = p.fromScene(s, .035).texture; p.dispose(); return t; }

/* ---------- hậu kỳ: loé sáng, mờ xa kiểu mô hình thu nhỏ, chỉnh màu ---------- */
export function hauKy(ve, mau) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tam = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))), sc = new THREE.Scene(); tam.frustumCulled = false; sc.add(tam); const VS = 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', mt = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: 'varying vec2 u; ' + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
  const rt = o => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }), R0 = rt() /* tranh cắt sẵn viền mịn, không cần khử răng cưa và chiều sâu: nhẹ hơn nhiều */, D = [rt(), rt(), rt(), rt()], E = [rt(), rt(), rt()];
  const xuong = mt({ t: { value: null }, p: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = texture2D(t, u).rgb * 4.; c += texture2D(t, u + p * vec2(-1.,-1.)).rgb + texture2D(t, u + p * vec2(1.,-1.)).rgb + texture2D(t, u + p * vec2(-1.,1.)).rgb + texture2D(t, u + p).rgb; gl_FragColor = vec4(min(c / 8., 6.), 1.); }');
  const len = mt({ t: { value: null }, s: { value: null }, p: { value: new THREE.Vector2() }, k: { value: .5 } }, 'uniform sampler2D t, s; uniform vec2 p; uniform float k; void main(){ vec3 c = vec3(0.); c += texture2D(t, u + p * vec2(-1.,0.)).rgb * 2. + texture2D(t, u + p * vec2(1.,0.)).rgb * 2. + texture2D(t, u + p * vec2(0.,1.)).rgb * 2. + texture2D(t, u + p * vec2(0.,-1.)).rgb * 2. + texture2D(t, u + p * vec2(-1.,-1.)).rgb + texture2D(t, u + p * vec2(1.,-1.)).rgb + texture2D(t, u + p * vec2(-1.,1.)).rgb + texture2D(t, u + p).rgb; gl_FragColor = vec4(mix(texture2D(s, u).rgb, c / 12., k), 1.); }');
  const cuoi = mt({ t: { value: R0.texture }, a: { value: null }, b: { value: null }, mo: { value: 1 }, uT, tl: { value: 1 }, tia: { value: mau.tia }, sac: { value: mau.sac }, sang: { value: mau.sang }, cong: { value: mau.cong }, dem: { value: 0 } }, `uniform sampler2D t, a, b; uniform float mo, uT, tl, tia, sac, sang, cong, dem; void main(){ vec3 c = texture2D(t, u).rgb; float d = (smoothstep(.88, 1.10, u.y) + smoothstep(.06, -.06, u.y) * .5) * mo; c = mix(c, texture2D(a, u).rgb, clamp(d * 1.25, 0., 1.)); vec3 h = texture2D(b, u).rgb; c += max(h - .95, 0.) * .26 + h * .008; { vec2 g = vec2((u.x - .04) * tl, 1.12 - u.y); float r = g.x / max(g.y, .05); float v = sin(r * 7. + uT * .05) * .5 + sin(r * 17. - uT * .07 + 1.) * .3 + sin(r * 31. + uT * .04) * .2; v = smoothstep(.0, .9, v) * smoothstep(1.35, .1, length(g)) * smoothstep(-.35, .1, r); c += vec3(1., .80, .42) * v * tia; c += vec3(1., .80, .42) * tia * .3 * smoothstep(.9, .0, length(g)); }
    c *= sang; { float mm = max(c.r, max(c.g, c.b)); c = mix(c, c * vec3(.17, .23, .52), dem * smoothstep(1.7, .6, mm)); }   /* đêm pháo hoa: cảnh tối và ngả xanh, chỗ sáng rực (tia pháo) giữ nguyên */ float m = max(c.r, max(c.g, c.b)); float n = m < .72 ? m : .72 + .28 * (1. - exp(-(m - .72) / .28 * .9)); c *= n / max(m, 1e-4); c = mix(c, vec3(n), clamp((m - 1.5) * .22, 0., .45));
    float l = dot(c, vec3(.2126,.7152,.0722)); c = max(mix(vec3(l), c, sac), 0.); c = mix(c * vec3(.90,.95,1.12), c * vec3(.985,1.0,.99), smoothstep(.02,.45,l)); c = mix(c, c * c * (3. - 2. * min(c, vec3(1.))), cong); vec2 q = u - .5; c *= 1. - dot(q, q) * .22;
    c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`);
  const qua = (m, dich) => { tam.material = m; ve.setRenderTarget(dich); ve.render(sc, cam); };
  return { dem(k) { cuoi.uniforms.dem.value = k; cuoi.uniforms.tia.value = mau.tia * (1 - k); }, co(w, h) { cuoi.uniforms.tl.value = w / h; R0.setSize(w, h); D.forEach((d, i) => d.setSize(max(2, w >> i + 1), max(2, h >> i + 1))); E.forEach((d, i) => d.setSize(max(2, w >> i + 1), max(2, h >> i + 1))); },
    ve(canh, may) { ve.setRenderTarget(R0); ve.render(canh, may); let s = R0; for (const d of D) { xuong.uniforms.t.value = s.texture; xuong.uniforms.p.value.set(1 / s.width, 1 / s.height); qua(xuong, d); s = d; }
      for (let i = 2; i >= 0; i--) { len.uniforms.t.value = s.texture; len.uniforms.s.value = D[i].texture; len.uniforms.p.value.set(1 / s.width, 1 / s.height); len.uniforms.k.value = i ? .72 : .6; qua(len, E[i]); s = E[i]; }
      cuoi.uniforms.a.value = E[0].texture; cuoi.uniforms.b.value = E[1].texture; qua(cuoi, null); } };
}
