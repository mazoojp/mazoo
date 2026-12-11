/* Nông Trại Vui — luật thuần (chạy được bằng node để test). Không phụ thuộc giao diện.
   Mỗi vườn là một đối tượng F, lưu ở farm/u/<id>. Thời gian truyền vào (now, mili giây). */
export const MIN_STEAL_LV = 2;      // từ cấp này mới được đi trộm
export const PROTECT_LV = 3;        // dưới cấp này vườn chưa bị trộm
export const DAILY_STEALS = 10;     // số lần trộm mỗi ngày
export const COOLDOWN = 30 * 60 * 1000;   // chờ 30 phút mới trộm lại cùng một vườn
export const MAX_PLOTS = 24, START_PLOTS = 6;
export const WATER_MAX = 3, WATER_CUT = 0.08;   // mỗi lần tưới rút 8% thời gian lớn
const MIN = 60 * 1000, HOUR = 60 * MIN;

export const CROPS = {   // lãi mỗi giờ mỗi ô xấp xỉ 36 xu cho mọi cây: cây ngắn hợp người chơi nhiều, cây dài hợp người ít vào (cây dài lãi nhỉnh hơn một chút)
  carrot: { n: 'Cà rốt', e: '🥕', lv: 1, seed: 6, grow: 5 * MIN, y: 3, price: 3, xp: 1 },
  strawberry: { n: 'Dâu tây', e: '🍓', lv: 2, seed: 15, grow: 15 * MIN, y: 4, price: 6, xp: 2 },
  corn: { n: 'Ngô', e: '🌽', lv: 3, seed: 30, grow: 45 * MIN, y: 7, price: 8, xp: 4 },
  tomato: { n: 'Cà chua', e: '🍅', lv: 4, seed: 50, grow: 90 * MIN, y: 8, price: 13, xp: 7 },
  melon: { n: 'Dưa hấu', e: '🍉', lv: 5, seed: 100, grow: 3 * HOUR, y: 8, price: 26, xp: 12 },
  pumpkin: { n: 'Bí ngô', e: '🎃', lv: 6, seed: 200, grow: 6 * HOUR, y: 10, price: 43, xp: 24 },
  sunflower: { n: 'Hướng dương', e: '🌻', lv: 8, seed: 400, grow: 12 * HOUR, y: 12, price: 75, xp: 51 },
};
export const ITEMS = {
  dog: { n: 'Chó giữ nhà', e: '🐕', lv: 5, price: 150, dur: 24 * HOUR, d: 'Kẻ trộm có 50% bị cắn: trộm hụt và bị phạt xu (24 giờ)' },
  scare: { n: 'Bù nhìn', e: '🧑‍🌾', lv: 4, price: 100, dur: 24 * HOUR, d: 'Kẻ trộm có 30% sợ bỏ chạy (24 giờ)' },
  fence: { n: 'Rào tre', e: '🎋', lv: 6, price: 200, dur: 2 * HOUR, d: 'Khoá vườn: không ai trộm được (2 giờ)' },
};
export const NPCS = [
  { id: 'npc_ba', name: 'Bác Ba (người máy)', lv: 5, dog: true, off: 0, crops: ['carrot', 'corn', 'tomato'] },
  { id: 'npc_tu', name: 'Cô Tư (người máy)', lv: 4, dog: false, off: 7 * MIN, crops: ['strawberry', 'carrot', 'corn'] },
  { id: 'npc_nam', name: 'Chú Năm (người máy)', lv: 7, dog: true, off: 13 * MIN, crops: ['tomato', 'melon', 'corn'] },
];

export const lvOf = xp => 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 20));
export const xpFor = lv => (lv - 1) * (lv - 1) * 20;
export const plotCost = n => 120 * (n - START_PLOTS + 1) * (n - START_PLOTS + 1);   // ô thứ n+1
export const dayOf = now => Math.floor((now + 7 * HOUR) / (24 * HOUR));   // đổi ngày theo giờ Việt Nam
const hash = (a, b) => { let h = (a * 2654435761 + b * 40503) >>> 0; h ^= h >>> 13; h = Math.imul(h, 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; };

export function newFarm(name, now) {
  return { name: String(name || 'Nông dân').slice(0, 16), xp: 0, lv: 1, gold: 60, n: START_PLOTS, p: {}, inv: {}, st: {}, log: {}, seen: now, day: 0, streak: 0, ds: { d: 0, n: 0 }, cd: {}, pen: {}, tt: 0, made: now };
}
export function norm(F) {
  F = F || {}; F.p = F.p || {}; F.inv = F.inv || {}; F.st = F.st || {}; F.log = F.log || {}; F.cd = F.cd || {}; F.pen = F.pen || {};
  F.ds = F.ds || { d: 0, n: 0 }; F.n = F.n || START_PLOTS; F.xp = F.xp || 0; F.gold = F.gold || 0; F.lv = lvOf(F.xp); F.tt = F.tt || 0; F.streak = F.streak || 0; F.day = F.day || 0;
  return F;
}

/* ---- trạng thái một ô ---- */
export const growMs = p => CROPS[p.c].grow * (1 - WATER_CUT * Math.min(WATER_MAX, p.w || 0));
export const ripeAt = p => p.at + growMs(p);
export const hasBug = (i, p, now) => !p.k && hash(i + 1, p.at % 100003) % 3 === 0 && now >= p.at + 0.45 * growMs(p);
export function plotState(F, i, now) {
  const p = F.p['p' + i];
  if (!p || !CROPS[p.c]) return { s: 'empty' };
  const g = growMs(p), t = now - p.at, ripe = t >= g;
  return { s: ripe ? 'ripe' : 'grow', c: p.c, prog: Math.min(1, t / g), left: Math.max(0, p.at + g - now), bug: !ripe && hasBug(i, p, now), bugLate: ripe && hasBug(i, p, now), w: p.w || 0 };
}
export const stolenOn = (F, i) => Object.values(F.st['p' + i] || {}).reduce((a, b) => a + (+b || 0), 0);
export const baseYield = (F, i, now) => { const p = F.p['p' + i]; if (!p) return 0; return Math.max(1, CROPS[p.c].y - (hasBug(i, p, now) ? 1 : 0)); };
export const capSteal = y => Math.max(1, Math.floor(y * 0.4));
export const takeOne = y => Math.max(1, Math.floor(y * 0.2));
export const addXp = (F, x) => { F.xp += x; F.lv = lvOf(F.xp); };
export const worth = F => F.gold + Object.entries(F.inv).reduce((a, [c, n]) => a + (CROPS[c] ? CROPS[c].price * n : 0), 0);

const ok = (m, extra) => ({ ok: true, m, ...extra }), no = m => ({ ok: false, m });

/* ---- hành động của chủ vườn (sửa F tại chỗ) ---- */
export function plant(F, i, c, now) {
  const C = CROPS[c]; if (!C) return no('Hạt này không có.');
  if (i < 0 || i >= F.n) return no('Ô này chưa mở.');
  if (F.p['p' + i]) return no('Ô đã có cây.');
  if (F.lv < C.lv) return no(`Cần cấp ${C.lv} mới trồng được ${C.n}.`);
  if (F.gold < C.seed) return no('Không đủ xu mua hạt.');
  F.gold -= C.seed; F.p['p' + i] = { c, at: now, w: 0, k: 0 }; return ok(`Đã gieo ${C.n}.`);
}
export function water(F, i, now) {
  const p = F.p['p' + i], s = plotState(F, i, now);
  if (s.s !== 'grow') return no('Ô này không cần tưới.');
  if ((p.w || 0) >= WATER_MAX) return no('Cây đã đủ nước.');
  p.w = (p.w || 0) + 1; addXp(F, 1); return ok('Đã tưới nước, cây lớn nhanh hơn.');
}
export function killBug(F, i, now) {
  const p = F.p['p' + i], s = plotState(F, i, now);
  if (!p || !(s.bug || s.bugLate)) return no('Không có sâu.');
  p.k = 1; addXp(F, 2); return ok('Đã bắt sâu.');
}
export function harvest(F, i, now) {
  const s = plotState(F, i, now); if (s.s !== 'ripe') return no('Chưa chín.');
  const p = F.p['p' + i], C = CROPS[p.c], by = baseYield(F, i, now), n = Math.max(1, by - stolenOn(F, i)), lost = by - n;
  F.inv[p.c] = (F.inv[p.c] || 0) + n; addXp(F, C.xp); delete F.p['p' + i]; delete F.st['p' + i];
  return ok(`Thu ${n} ${C.n}${lost ? ` (bị trộm ${lost})` : ''}.`, { n, c: p.c, lost });
}
export function harvestAll(F, now) {
  let n = 0, msg = [];
  for (let i = 0; i < F.n; i++) { const r = harvest(F, i, now); if (r.ok) { n += r.n; } }
  return n ? ok(`Thu hoạch ${n} nông sản.`, { n }) : no('Chưa có ô nào chín.');
}
export function sell(F, c, k) {
  const C = CROPS[c]; const have = F.inv[c] || 0; k = k == null ? have : Math.min(k, have);
  if (!C || k <= 0) return no('Không có gì để bán.');
  F.inv[c] = have - k; if (F.inv[c] <= 0) delete F.inv[c]; F.gold += C.price * k; return ok(`Bán ${k} ${C.n}: +${C.price * k} xu.`, { gold: C.price * k });
}
export function sellAll(F) {
  let g = 0; for (const c of Object.keys(F.inv)) { const r = sell(F, c); if (r.ok) g += r.gold; }
  return g ? ok(`Bán hết: +${g} xu.`, { gold: g }) : no('Kho đang trống.');
}
export function unlockPlot(F) {
  if (F.n >= MAX_PLOTS) return no('Đã mở hết ô.');
  const c = plotCost(F.n); if (F.gold < c) return no(`Cần ${c} xu để mở ô mới.`);
  F.gold -= c; F.n++; return ok('Đã mở thêm một ô đất.');
}
export function buyItem(F, k, now) {
  const I = ITEMS[k]; if (!I) return no('Không có món này.');
  if (F.lv < (I.lv || 1)) return no(`Cần cấp ${I.lv} mới mua được ${I.n}.`);
  if (F.gold < I.price) return no('Không đủ xu.');
  F.gold -= I.price; F[k] = Math.max(F[k] || 0, now) + I.dur; if (F[k] > now + 3 * I.dur) F[k] = now + 3 * I.dur;
  return ok(`Đã mua ${I.n}.`);
}
export const active = (F, k, now) => (F[k] || 0) > now;
export function daily(F, now) {
  const d = dayOf(now); if (F.day === d) return no('Hôm nay đã nhận quà rồi.');
  F.streak = F.day === d - 1 ? Math.min(7, F.streak + 1) : 1; F.day = d;
  const g = 20 + 10 * F.streak; F.gold += g; addXp(F, 15); return ok(`Quà điểm danh ngày ${F.streak}: +${g} xu.`, { gold: g });
}

/* ---- trộm ---- */
export function canSteal(V, M, i, myId, now) {
  if (M.lv < MIN_STEAL_LV) return `Cần cấp ${MIN_STEAL_LV} mới đi trộm được.`;
  if (V.lv < PROTECT_LV) return 'Vườn người mới được bảo vệ, chưa trộm được.';
  if (active(V, 'fence', now)) return 'Vườn có rào tre, không vào được!';
  const s = plotState(V, i, now); if (s.s !== 'ripe') return 'Ô này chưa chín.';
  const used = M.ds.d === dayOf(now) ? M.ds.n : 0; if (used >= DAILY_STEALS) return `Hôm nay đã trộm đủ ${DAILY_STEALS} lần.`;
  if ((M.cd[V.id] || 0) > now) return `Vừa trộm vườn này, đợi ${Math.ceil((M.cd[V.id] - now) / MIN)} phút nữa.`;
  const by = baseYield(V, i, now), mine = (V.st['p' + i] || {});
  if (mine[myId]) return 'Bạn đã trộm ô này rồi.';
  if (stolenOn(V, i) >= capSteal(by)) return 'Ô này đã bị trộm hết phần được phép.';
  return '';
}
/* Chạy một lần trộm. Sửa M (người trộm) và V (vườn bị trộm) tại chỗ.
   Trả { ok, bitten, fled, take, c, log:{key, entry}, m }. rnd: hàm 0..1 (để test). */
export function steal(V, M, i, myId, rnd, now) {
  const why = canSteal(V, M, i, myId, now); if (why) return no(why);
  const d = dayOf(now); if (M.ds.d !== d) M.ds = { d, n: 0 };
  M.ds.n++; M.cd[V.id] = now + COOLDOWN;
  const p = V.p['p' + i], C = CROPS[p.c], key = 'l' + now.toString(36) + myId.slice(-3);
  const live = now - (V.seen || 0) < 40 * 1000;
  let out;
  if (V.dogAlways || active(V, 'dog', now)) {
    if (rnd() < 0.5) { const fine = Math.min(M.gold, 20 + 10 * M.lv); M.gold -= fine; out = { ok: true, bitten: true, take: 0, c: p.c, fine, m: `🐕 Chó nhà ${V.name} cắn bạn! Trộm hụt, mất ${fine} xu.` }; }
  }
  if (!out && active(V, 'scare', now) && rnd() < 0.3) out = { ok: true, fled: true, take: 0, c: p.c, m: `🧑‍🌾 Bù nhìn làm bạn hết hồn, bỏ chạy tay không.` };
  if (!out) {
    const by = baseYield(V, i, now), take = Math.min(takeOne(by), capSteal(by) - stolenOn(V, i));
    V.st['p' + i] = { ...(V.st['p' + i] || {}), [myId]: take }; M.inv[p.c] = (M.inv[p.c] || 0) + take; M.tt = (M.tt || 0) + take; addXp(M, 1);
    out = { ok: true, take, c: p.c, m: `🤫 Bạn nẫng ${take} ${C.n} của ${V.name}!` };
  }
  const kind = out.bitten ? 'dog' : out.fled ? 'scare' : 'steal';
  out.log = { key, entry: { k: kind, by: myId, bn: M.name, c: p.c, n: out.take, t: now, live: live ? 1 : 0, ...(out.fine ? { f: out.fine } : {}) } };
  V.log[key] = out.log.entry; return out;
}
/* chủ vườn bắt quả tang: phạt kẻ trộm. Trả số xu phạt (ghi vào pen của kẻ trộm). */
export function catchThief(V, key, now) {
  const e = V.log[key]; if (!e || e.k !== 'steal' || e.caught) return no('Không bắt được nữa.');
  if (now - e.t > 90 * 1000) return no('Quá muộn, kẻ trộm đã chạy mất.');
  e.caught = 1; const fine = 60; V.gold += Math.floor(fine / 2); addXp(V, 3);
  return ok(`Bắt quả tang ${e.bn}! Họ bị phạt ${fine} xu, bạn nhận ${Math.floor(fine / 2)}.`, { fine, by: e.by });
}
export function takePen(F) { let t = 0; for (const [k, v] of Object.entries(F.pen)) t += +v || 0; const f = Math.min(F.gold, t); F.gold -= f; F.pen = {}; return f; }
export function pruneLog(F, keep = 30) { const ks = Object.keys(F.log).sort((a, b) => (F.log[a].t || 0) - (F.log[b].t || 0)); while (ks.length > keep) delete F.log[ks.shift()]; }

/* ---- người máy: vườn tính từ giờ, không lưu trên Firebase ---- */
export function npcFarm(npc, now, localSt) {
  const F = newFarm(npc.name.replace(' (người máy)', ''), now); F.id = npc.id; F.xp = xpFor(npc.lv); F.lv = npc.lv; F.n = 8; F.gold = 500; F.dogAlways = !!npc.dog; F.seen = 0;
  for (let i = 0; i < 8; i++) {
    const c = npc.crops[hash(i, 7) % npc.crops.length], C = CROPS[c], per = C.grow * 1.6, off = (npc.off + i * 3 * MIN) % per;
    const at = Math.floor((now - off) / per) * per + off; F.p['p' + i] = { c, at, w: 0, k: 1 };
    const k = npc.id + '_' + i + '_' + at; if (localSt && localSt[k]) F.st['p' + i] = { [localSt[k].by]: localSt[k].n };
  }
  return F;
}
/* ---- bảng xếp hạng ---- */
export const rankRow = F => ({ n: F.name, w: worth(F), lv: F.lv, t: F.tt || 0, s: F.seen || 0 });
