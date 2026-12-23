/* Âm thanh tự tổng hợp bằng WebAudio, không dùng file ngoài. */
let C = null, tong, nhac, hieu, henNhac = 0;
export const cai = JSON.parse(localStorage.getItem('ldn_am') || '{"nhac":1,"hieu":1}');
export function mo() {
  if (C) { if (C.state === 'suspended') C.resume(); return; }
  try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  tong = C.createDynamicsCompressor(); tong.connect(C.destination); hieu = C.createGain(); hieu.gain.value = .5; hieu.connect(tong); nhac = C.createGain(); nhac.gain.value = cai.nhac ? .22 : 0; nhac.connect(tong);
  const dl = C.createDelay(1), fb = C.createGain(); dl.delayTime.value = .31; fb.gain.value = .3; nhac.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(tong); choi();
}
export function dat(k, v) { cai[k] = v; localStorage.setItem('ldn_am', JSON.stringify(cai)); if (k === 'nhac' && nhac) nhac.gain.setTargetAtTime(v ? .22 : 0, C.currentTime, .1); }
function not(f, t, d, kieu = 'sine', g = .5, ra = hieu, f2 = 0) { const o = C.createOscillator(), a = C.createGain(); o.type = kieu; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(a); a.connect(ra); o.start(t); o.stop(t + d + .02); }
function on(t, d, f, g = .3, q = 1) { const n = C.sampleRate * d | 0, b = C.createBuffer(1, n, C.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = C.createBufferSource(), l = C.createBiquadFilter(), a = C.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; a.gain.value = g; s.connect(l); l.connect(a); a.connect(hieu); s.start(t); }
const KEU = {
  xay: t => { on(t, .5, 260, .5, .7); for (let i = 0; i < 4; i++) not(150 + i * 22, t + i * .09, .1, 'triangle', .22, hieu, 110); }, bua: t => { on(t, .05, 1500, .5, 1.4); not(420, t, .07, 'triangle', .3, hieu, 240); }, dat: t => { on(t, .12, 320, .6, .8); not(190, t, .14, 'sine', .45, hieu, 90); }, vut: t => { on(t, .7, 900, .22, .5); not(320, t, .6, 'sine', .10, hieu, 980); },
  bam: t => not(520, t, .09, 'sine', .3, hieu, 780), mo: t => { not(420, t, .1, 'sine', .3, hieu, 640); not(640, t + .06, .12, 'sine', .25, hieu, 880); }, loi: t => { not(220, t, .13, 'triangle', .35); not(180, t + .1, .18, 'triangle', .35); },
  gieo: t => { on(t, .09, 900, .5); not(300, t, .1, 'sine', .4, hieu, 180); }, tuoi: t => { for (let i = 0; i < 5; i++) not(900 + Math.random() * 900, t + i * .05, .09, 'sine', .16, hieu, 500 + Math.random() * 300); on(t, .3, 2600, .16, .6); },
  gat: t => { on(t, .07, 1800, .5); not(520, t, .1, 'sine', .4, hieu, 1040); not(1040, t + .07, .14, 'sine', .28); }, xu: t => { not(1318, t, .09, 'square', .09); not(1760, t + .07, .28, 'square', .09); not(2637, t + .07, .25, 'sine', .12); },
  sau: t => not(700, t, .16, 'sawtooth', .14, hieu, 180), cap: t => [523, 659, 784, 1047, 1319].forEach((f, i) => { not(f, t + i * .1, .4, 'triangle', .3); not(f * 2, t + i * .1, .3, 'sine', .1); }),
  xe: t => { for (let i = 0; i < 9; i++) not(85 + i * 5, t + i * .08, .07, 'sawtooth', .16); not(660, t + .1, .12, 'square', .08); not(660, t + .28, .16, 'square', .08); }, mua: t => { not(660, t, .1, 'triangle', .3); not(880, t + .08, .16, 'triangle', .3); },
  phaoLen: t => { on(t, .55, 1400, .12, .6); not(420, t, .55, 'sine', .07, hieu, 1500); }, phaoNo: t => { on(t, .9, 180, .9, .5); on(t, .5, 1100, .28, .5); not(90, t, .5, 'sine', .5, hieu, 42); for (let i = 0; i < 7; i++) on(t + .25 + Math.random() * .8, .05, 3200 + Math.random() * 2400, .1, 2); },
  hen: t => { not(700, t, .07, 'sawtooth', .09, hieu, 950); not(760, t + .1, .06, 'sawtooth', .09, hieu, 980); not(980, t + .19, .2, 'sawtooth', .1, hieu, 620); }, duck: t => { for (const d of [0, .17]) not(430, t + d, .13, 'sawtooth', .13, hieu, 300); }, pig: t => { for (const d of [0, .15, .27]) { not(170, t + d, .1, 'sawtooth', .16, hieu, 120); on(t + d, .09, 700, .2); } }, cow: t => { not(150, t, .75, 'sawtooth', .15, hieu, 112); not(300, t, .7, 'triangle', .1, hieu, 225); }, cat: t => not(520, t, .42, 'triangle', .2, hieu, 880), dog: t => { for (const d of [0, .2]) not(420, t + d, .1, 'sawtooth', .15, hieu, 210); },
};
export function keu(k) { if (!C || !cai.hieu || !KEU[k]) return; KEU[k](C.currentTime + .005); }
/* nhạc nền: đàn gảy ngũ cung vui, tự ghép câu nên không lặp nhàm */
const CUNG = [0, 2, 4, 7, 9, 12, 14, 16, 19], HOA = [[0, 7, 12], [9, 16, 12], [5, 12, 9], [7, 14, 11]]; let phach = 0, ai = 4;
function day(f, t, g) { not(f, t, .9, 'triangle', g, nhac); not(f * 2, t, .35, 'sine', g * .4, nhac); }
function choi() {
  const nhip = .27; let t = C.currentTime + .1;
  const cau = () => {
    if (!C) return; const o = HOA[Math.floor(phach / 16) % 4], hz = n => 261.63 * 2 ** (n / 12);
    for (let i = 0; i < 8; i++, phach++, t += nhip) {
      const s = t + (i % 2 ? .035 : 0); if (i % 4 === 0) day(hz(o[0] - 12), s, .3); if (i % 4 === 2) { day(hz(o[1] - 12), s, .13); day(hz(o[2] - 12), s, .13); }
      if (Math.random() < (i % 2 ? .42 : .8)) { ai = Math.max(0, Math.min(8, ai + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); day(hz(CUNG[ai] + 12), s, .26); }
    }
    henNhac = setTimeout(cau, Math.max(60, (t - C.currentTime - .5) * 1000));
  }; cau();
}
document.addEventListener('visibilitychange', () => { if (!C) return; if (document.hidden) { clearTimeout(henNhac); C.suspend(); } else { C.resume(); clearTimeout(henNhac); choi(); } });
