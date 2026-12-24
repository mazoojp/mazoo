/* Vòng công cụ hiện ngay tại chỗ vừa chạm: các nút xếp quanh điểm chạm, trôi theo khi kéo bản đồ.
   Bấm nút = làm ngay. Giữ nút rồi kéo qua nhiều luống = làm một loạt. */
import * as W from './thegioi.js'; import * as A from './am.js';
const e = document.createElement('div'); e.id = 'vong'; e.hidden = true; const coc = document.createElement('div'); coc.id = 'coc'; coc.hidden = true; let V = null, tay = null;
export const gan = cha => { cha.after(e); e.after(coc); };
export const dangMo = () => V;
/* o: { x, y, z: chỗ neo trong làng; dau: chữ; nut: [{k, h: hình, n: tên, s: số nhỏ, t: tắt, x: đã làm, keo: kéo được}], khi(k), quet(k, i), het() } */
export function mo(o) { const moi = !V || V.ma !== o.ma; V = o; ve(moi); if (moi) { A.keu('mo'); e.classList.remove('ra'); void e.offsetWidth; } e.hidden = false; e.classList.add('ra'); if (moi) { const k = lot(); W.duaVao(o.x, o.y, o.z, innerWidth < 640 ? [26, Math.min(k[1], 150), innerWidth - 26, k[3]] : k); }   /* đợt 26: màn hẹp thì không lia ngang nữa (vườn năm cột rộng gần bằng màn, lia ngang là mất một cột); vòng tự nép vào trong màn ở cap() */ document.body.classList.add('coVong'); cap(); }
export function dong() { if (!V) return; V = null; document.body.classList.remove('coVong'); W.raO(-1); e.classList.remove('ra'); e.hidden = true; }
function ve(moi) {
  const n = V.nut.length, B = Math.min(60, innerWidth / 6.6, innerHeight / 7), R = Math.max(B * 1.38, n * B * 1.2 / (2 * Math.PI)); V.R = R + B * .5;
  e.innerHTML = `<i style="width:${2 * R + B + 12}px;height:${2 * R + B + 12}px"></i><p style="bottom:${R + B * .5 + 12}px">${V.dau}</p>` + V.nut.map((b, j) => { const a = -Math.PI / 2 + j / n * 2 * Math.PI + (n % 2 ? 0 : Math.PI / n); return `<button data-v="${b.k}" class="${b.t ? 'tat' : ''} ${b.x ? 'xg' : ''}" style="width:${B}px;height:${B}px;--x:${(Math.cos(a) * R).toFixed(1)}px;--y:${(Math.sin(a) * R).toFixed(1)}px;${moi ? `animation-delay:${j * 18}ms` : 'animation:none'}">${b.h}<span>${b.n}</span>${b.s ? `<em class="${b.m ? 'mua' : ''}">${b.s}</em>` : ''}</button>`; }).join('');
}
export const lai = (dau, nut) => { if (!V) return; const h = JSON.stringify(nut); if (V._h === h) return chuDau(dau); V._h = h; V.dau = dau; V.nut = nut; ve(false); };
export const chuDau = d => { if (!V || V.dau === d) return; V.dau = d; const p = e.querySelector('p'); if (p) p.innerHTML = d; };
/* chỗ tâm vòng được phép đứng; màn nằm ngang thấp thì thanh nút dưới tự lặn nên khỏi chừa */
const lot = () => { const r = V.R + 8, thap = innerHeight < 521, B0 = innerHeight - 8 - r - (thap || document.body.classList.contains('coBang') ? 0 : 92); return [r, Math.min(B0, r + (thap ? 34 : 96)), innerWidth - r, B0]; };
export function cap() { if (!V) return; let [x, y] = W.chieu(V.x, V.y, V.z); if (x < -90 || x > innerWidth + 90 || y < -60 || y > innerHeight + 60) return dong(); const [L0, T0, R0, B0] = lot(); x = Math.min(R0, Math.max(L0, x)); y = Math.min(B0, Math.max(T0, y)); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
e.addEventListener('pointerdown', ev => { const b = ev.target.closest('[data-v]'); if (!b || !V) return; ev.preventDefault(); A.mo(); const n = V.nut.find(z => z.k === b.dataset.v); if (!n) return; try { b.setPointerCapture(ev.pointerId); } catch {} b.classList.add('nhan'); tay = { id: ev.pointerId, b, n, V, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, keo: false, da: new Set() }; });
addEventListener('pointermove', ev => { const t = tay; if (!t || ev.pointerId !== t.id) return; const dx = ev.clientX - t.x, dy = ev.clientY - t.y; if (!t.keo) { if (!t.n.keo || Math.hypot(ev.clientX - t.x0, ev.clientY - t.y0) < 14) return; t.keo = true; e.classList.add('mo'); coc.innerHTML = t.n.h; coc.hidden = false; }
  const m = Math.min(60, Math.ceil(Math.hypot(dx, dy) / 12)) || 1; for (let j = 1; j <= m; j++) { const i = W.oDuoi(t.x + dx * j / m, t.y + dy * j / m); if (i >= 0 && !t.da.has(i)) { t.da.add(i); t.V.quet && t.V.quet(t.n.k, i); } } t.x = ev.clientX; t.y = ev.clientY; W.raO(W.oDuoi(t.x, t.y)); coc.style.transform = `translate(${t.x}px,${t.y}px)`; });
const tha = ev => { const t = tay; if (!t || ev.pointerId !== t.id) return; tay = null; t.b.classList.remove('nhan'); e.classList.remove('mo'); coc.hidden = true; if (t.keo) { W.raO(-1); t.V.het && t.V.het(t.n.k, t.da.size); } else if (ev.type === 'pointerup') { if (t.n.t || t.n.x) { A.keu('loi'); t.V.tat && t.V.tat(t.n.k); } else t.V.khi(t.n.k); } };
addEventListener('pointerup', tha); addEventListener('pointercancel', tha);
