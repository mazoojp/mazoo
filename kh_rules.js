// Luật "Khai Hoang" (xây dựng trên đảo lục giác, 2–4 người): chỉ có luật thuần + người máy, không đụng giao diện/Firebase.
// Cơ chế: đặt làng, xây đường, tung xúc xắc thu tài nguyên, đổi bài với ngân hàng/cảng/người chơi, thẻ phát triển, đường dài nhất, quân đội lớn nhất.
// Tên gọi, hình vẽ, thẻ đều tự đặt (cơ chế luật không bị bảo hộ; không dùng tên hay hình của hãng).
// Mọi hàm nhận/trả object JSON thuần để lưu thẳng lên Firebase. Firebase bỏ mảng/đối tượng rỗng: mọi chỗ đọc dùng norm().
export const MIN = 2, MAX = 4;
export const TURN_MS = 90000;       // người thật không bấm trong 90 giây thì người máy chơi thay
export const RES = ['w', 'b', 's', 'g', 'o'];
export const RN = { w: 'Gỗ', b: 'Gạch', s: 'Len', g: 'Lúa', o: 'Quặng' };
export const RICON = { w: '🪵', b: '🧱', s: '🐑', g: '🌾', o: '⛏️' };
export const TERR = { f: { n: 'Rừng', r: 'w' }, h: { n: 'Đồi gạch', r: 'b' }, p: { n: 'Đồng cỏ', r: 's' }, g: { n: 'Ruộng lúa', r: 'g' }, m: { n: 'Núi quặng', r: 'o' }, d: { n: 'Hoang mạc', r: null } };
export const COST = { r: { w: 1, b: 1 }, s: { w: 1, b: 1, s: 1, g: 1 }, c: { g: 2, o: 3 }, d: { s: 1, g: 1, o: 1 } };
export const DEVN = { kn: 'Hiệp sĩ', vp: 'Điểm thưởng', rb: 'Làm đường', yp: 'Bội thu', mo: 'Độc quyền' };
export const DEVD = { kn: 'Dời Kẻ trộm và lấy một lá của người ở cạnh. Đủ 3 Hiệp sĩ thì được thẻ Quân đội lớn nhất (+2 điểm).', vp: '+1 điểm, giữ kín cho tới khi đủ điểm thắng.', rb: 'Xây ngay 2 con đường miễn phí.', yp: 'Lấy 2 tài nguyên bất kỳ từ ngân hàng.', mo: 'Chọn một loại: mọi người phải đưa bạn hết loại đó.' };
export const VP_OPTS = [8, 10];
export const TUT_VP = 5;   // ván tập có hướng dẫn: chỉ cần 5 điểm, đồng hồ lượt dài gấp 3 để người mới kịp suy nghĩ
export const turnMs = r => r && r.cfg && r.cfg.tut ? TURN_MS * 3 : TURN_MS;
export const LIM = { r: 15, s: 5, c: 4 };

/* ---------------- hình học bàn cờ (ô lục giác kiểu "đỉnh nhọn", cạnh = 1) ---------------- */
const S3 = Math.sqrt(3);
export const HEXQ = []; for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) if (Math.abs(q + r) <= 2) HEXQ.push([q, r]);
export const HEXC = HEXQ.map(([q, r]) => [S3 * (q + r / 2), 1.5 * r]);
const vk = (x, y) => Math.round(x * 100) + ',' + Math.round(y * 100);
const _vs = new Map();
HEXC.forEach(([cx, cy]) => { for (let k = 0; k < 6; k++) { const a = (60 * k - 30) * Math.PI / 180, x = cx + Math.cos(a), y = cy + Math.sin(a); _vs.set(vk(x, y), [x, y]); } });
const _sorted = [...(_vs.entries())].sort((a, b) => a[1][1] - b[1][1] || a[1][0] - b[1][0]);
export const VPOS = _sorted.map(([, p]) => p);
const _vid = new Map(_sorted.map(([k], i) => [k, i]));
export const HEXV = HEXC.map(([cx, cy]) => [0, 1, 2, 3, 4, 5].map(k => { const a = (60 * k - 30) * Math.PI / 180; return _vid.get(vk(cx + Math.cos(a), cy + Math.sin(a))); }));
const _es = new Map();
HEXV.forEach((vs, h) => { for (let k = 0; k < 6; k++) { const a = vs[k], b = vs[(k + 1) % 6], key = Math.min(a, b) + '-' + Math.max(a, b); const o = _es.get(key) || { v: [Math.min(a, b), Math.max(a, b)], h: [] }; o.h.push(h); _es.set(key, o); } });
const _el = [..._es.values()].sort((a, b) => a.v[0] - b.v[0] || a.v[1] - b.v[1]);
export const EV = _el.map(e => e.v);            // EV[e] = [v1, v2]
export const EH = _el.map(e => e.h);            // EH[e] = các ô chứa cạnh này (1 = ven biển)
export const NV = VPOS.length, NE = EV.length;  // 54 đỉnh, 72 cạnh
export const VADJ = VPOS.map(() => []), VE = VPOS.map(() => []), VH = VPOS.map(() => []);
EV.forEach(([a, b], e) => { VADJ[a].push(b); VADJ[b].push(a); VE[a].push(e); VE[b].push(e); });
HEXV.forEach((vs, h) => vs.forEach(v => VH[v].push(h)));
export const HADJ = HEXC.map((_, h) => HEXC.map((__, j) => j).filter(j => j !== h && HEXV[h].filter(v => HEXV[j].includes(v)).length >= 2));
const _coast = EV.map((_, e) => e).filter(e => EH[e].length === 1).map(e => { const [a, b] = EV[e], mx = (VPOS[a][0] + VPOS[b][0]) / 2, my = (VPOS[a][1] + VPOS[b][1]) / 2; return { e, ang: Math.atan2(my, mx) }; }).sort((x, y) => x.ang - y.ang).map(o => o.e);
export const PORT_E = [0, 3, 6, 10, 13, 16, 20, 23, 26].map(i => _coast[i]);   // 9 cảng rải đều quanh đảo
export const PIPS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };

/* ---------------- tiện ích ---------------- */
const clone = o => JSON.parse(JSON.stringify(o));
const shuf = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const die = rnd => 1 + Math.floor(rnd() * 6);
const arr = v => Array.isArray(v) ? v : Object.values(v || {});
const zero = () => ({ w: 0, b: 0, s: 0, g: 0, o: 0 });
const zdev = () => ({ kn: 0, vp: 0, rb: 0, yp: 0, mo: 0 });
const sum = o => Object.values(o || {}).reduce((s, x) => s + (+x || 0), 0);
export const cards = p => sum(p.res);
export const vkey = v => 'v' + v, ekey = e => 'e' + e;

export function norm(r) {
  if (!r) return r;
  r.players = r.players || {}; r.vb = r.vb || {}; r.eb = r.eb || {};
  r.order = arr(r.order); r.log = arr(r.log); r.winners = arr(r.winners); r.devDeck = arr(r.devDeck);
  r.hexes = arr(r.hexes); r.ports = arr(r.ports); r.dice = arr(r.dice);
  r.disc = r.disc || {}; r.bank = r.bank || zero();
  for (const p of Object.values(r.players)) { p.res = Object.assign(zero(), p.res || {}); p.dev = Object.assign(zdev(), p.dev || {}); p.nd = Object.assign(zdev(), p.nd || {}); p.kn = p.kn || 0; }
  if (r.trade) { r.trade.give = r.trade.give || {}; r.trade.get = r.trade.get || {}; r.trade.dec = r.trade.dec || {}; }
  r.stealOpts = arr(r.stealOpts);
  return r;
}
export function newRoom(host, name, now) {
  return { phase: 'lobby', host, players: { [host]: { name, t: now, bot: false } }, log: [], created: now, cfg: { vp: 10 } };
}
const say = (r, s) => { r.log.push(s); if (r.log.length > 120) r.log.splice(0, r.log.length - 120); };
const nm = (r, id) => r.players[id].name;

/* ---------------- dựng bàn ---------------- */
function placeNumbers(types, rnd) {
  const toks = shuf([2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12], rnd);
  for (let tries = 0; tries < 300; tries++) {
    const t = shuf(toks, rnd), nums = []; let k = 0; types.forEach(ty => nums.push(ty === 'd' ? 0 : t[k++]));
    let ok = true; for (let h = 0; h < 19 && ok; h++) if (nums[h] === 6 || nums[h] === 8) for (const j of HADJ[h]) if (nums[j] === 6 || nums[j] === 8) { ok = false; break; }
    if (ok) return nums;
  }
  return types.map((ty, i) => ty === 'd' ? 0 : toks[i % 18]);
}
export function newBoard(rnd = Math.random) {
  const types = shuf(['f', 'f', 'f', 'f', 'p', 'p', 'p', 'p', 'g', 'g', 'g', 'g', 'h', 'h', 'h', 'm', 'm', 'm', 'd'], rnd), nums = placeNumbers(types, rnd);
  const pt = shuf(['a', 'a', 'a', 'a', 'w', 'b', 's', 'g', 'o'], rnd);
  return { hexes: types.map((t, i) => ({ t, n: nums[i] })), ports: PORT_E.map((e, i) => ({ t: pt[i], e })), robber: types.indexOf('d') };
}
export function startGame(room0, now, rnd = Math.random) {
  const r = clone(norm(room0));
  let ids = Object.keys(r.players).sort((a, b) => r.players[a].t - r.players[b].t).slice(0, MAX);
  const BN = ['An', 'Bình', 'Chi', 'Dũng'], used = ids.map(i => r.players[i].name);
  for (let i = 0; ids.length < 3; i++) {
    const name = '🤖 ' + (BN.find(x => !used.includes('🤖 ' + x)) || 'Bot' + i); used.push(name);
    let id = 'bot' + i; while (r.players[id]) id += 'x';
    r.players[id] = { name, t: now + i + 1, bot: true }; ids.push(id);
  }
  r.order = r.cfg && r.cfg.fixed ? ids : shuf(ids, rnd);   // hướng dẫn tương tác: giữ nguyên thứ tự (người học đi đầu)
  const players = {}; r.order.forEach((id, i) => { players[id] = { name: r.players[id].name, t: r.players[id].t, bot: !!r.players[id].bot, c: i, res: zero(), dev: zdev(), nd: zdev(), kn: 0 }; });
  const b = newBoard(rnd);
  const deck = shuf([...Array(14).fill('kn'), ...Array(5).fill('vp'), 'rb', 'rb', 'yp', 'yp', 'mo', 'mo'], rnd);
  r.players = players; r.hexes = b.hexes; r.ports = b.ports; r.robber = b.robber; r.devDeck = deck; r.bank = { w: 19, b: 19, s: 19, g: 19, o: 19 };
  r.vb = {}; r.eb = {}; r.disc = {}; r.trade = null; r.stealOpts = []; r.winners = []; r.dice = [0, 0];
  r.phase = 'play'; r.step = 'setup'; r.setup = { i: 0, sub: 's', v: -1 }; r.turn = 0; r.round = 0; r.turnAt = now; r.startedAt = now; r.seen = {}; r.road = null; r.army = null; r.ret = null; r.rb = 0; r.devPlayed = false;
  r.cfg = r.cfg && r.cfg.tut ? { vp: TUT_VP, tut: true, ...(r.cfg.fixed ? { fixed: true } : {}) } : { vp: VP_OPTS.includes(r.cfg && r.cfg.vp) ? r.cfg.vp : 10 };
  r.log = []; say(r, r.cfg.tut ? `Ván tập: ${r.order.length} người, ai đủ ${r.cfg.vp} điểm trong lượt của mình thì thắng.` : `Ván bắt đầu: ${r.order.length} người, ai đủ ${r.cfg.vp} điểm trong lượt của mình thì thắng.`); say(r, `Tới lượt ${nm(r, r.order[0])} đặt làng đầu tiên.`);
  return r;
}

/* ---------------- truy vấn ---------------- */
export const setupActor = r => { const n = r.order.length, i = r.setup.i; return r.order[i < n ? i : 2 * n - 1 - i]; };
export const actor = r => r.step === 'setup' ? setupActor(r) : r.order[r.turn];
export const bld = (r, v) => r.vb[vkey(v)] || null;
export const road = (r, e) => r.eb[ekey(e)] || null;
const piece = (r, id, t) => Object.keys(r.vb).filter(k => r.vb[k].o === id && r.vb[k].c === t).length;   // t: 1 làng, 2 thành phố
export const countOf = (r, id) => ({ s: piece(r, id, 1), c: piece(r, id, 2), r: Object.keys(r.eb).filter(k => r.eb[k] === id).length });
export const can = (p, cost) => Object.entries(cost).every(([k, n]) => (p.res[k] || 0) >= n);
const pay = (r, p, cost) => { for (const [k, n] of Object.entries(cost)) { p.res[k] -= n; r.bank[k] += n; } };
const take = (r, p, k, n) => { p.res[k] += n; r.bank[k] -= n; };
export function vpOf(r, id, hidden) {
  const p = r.players[id], c = countOf(r, id);
  return c.s + 2 * c.c + (r.road === id ? 2 : 0) + (r.army === id ? 2 : 0) + (hidden ? p.dev.vp + p.nd.vp : 0);
}
export function longestRoad(r, id) {
  const mine = Object.keys(r.eb).filter(k => r.eb[k] === id).map(k => +k.slice(1)); if (!mine.length) return 0;
  const byV = {}; mine.forEach(e => EV[e].forEach(v => (byV[v] = byV[v] || []).push(e)));
  const blocked = v => { const b = bld(r, v); return b && b.o !== id; };
  let best = 0; const used = new Set();
  const dfs = (v, len) => { if (len > best) best = len; if (len > 0 && blocked(v)) return; for (const e of byV[v] || []) { if (used.has(e)) continue; used.add(e); dfs(EV[e][0] === v ? EV[e][1] : EV[e][0], len + 1); used.delete(e); } };
  Object.keys(byV).forEach(v => dfs(+v, 0));
  return best;
}
function awards(r) {
  const lens = {}; r.order.forEach(id => { lens[id] = longestRoad(r, id); });
  const mx = Math.max(0, ...Object.values(lens));
  if (mx >= 5) { const top = r.order.filter(id => lens[id] === mx); const keep = r.road && top.includes(r.road); const nr = keep ? r.road : top.length === 1 ? top[0] : null; if (nr !== r.road) { if (nr) say(r, `🛣️ ${nm(r, nr)} giữ Đường dài nhất (${mx} đoạn).`); else if (r.road) say(r, '🛣️ Đường dài nhất không còn ai giữ.'); r.road = nr; } }
  else if (r.road) { say(r, '🛣️ Đường dài nhất không còn ai giữ.'); r.road = null; }
  r.lens = lens;
}
export const portRate = (r, id, res) => {
  let rate = 4;
  for (const pt of r.ports) { const [a, b] = EV[pt.e]; const mine = [a, b].some(v => { const x = bld(r, v); return x && x.o === id; }); if (mine) { if (pt.t === 'a') rate = Math.min(rate, 3); else if (pt.t === res) rate = Math.min(rate, 2); } }
  return rate;
};
export function settleSpots(r, id, setup) {
  const out = [];
  for (let v = 0; v < NV; v++) {
    if (bld(r, v) || VADJ[v].some(w => bld(r, w))) continue;
    if (!setup && !VE[v].some(e => road(r, e) === id)) continue;
    out.push(v);
  }
  return out;
}
export function roadSpots(r, id) {
  const out = [];
  for (let e = 0; e < NE; e++) {
    if (road(r, e)) continue;
    if (EV[e].some(v => { const b = bld(r, v); if (b) return b.o === id; return VE[v].some(x => x !== e && road(r, x) === id); })) out.push(e);
  }
  return out;
}
export const citySpots = (r, id) => Object.keys(r.vb).filter(k => r.vb[k].o === id && r.vb[k].c === 1).map(k => +k.slice(1));
const hexPips = (r, v) => VH[v].reduce((s, h) => s + (r.hexes[h].t === 'd' ? 0 : PIPS[r.hexes[h].n] || 0), 0);
export const vertexScore = (r, v, id) => {
  const have = new Set(); if (id) Object.keys(r.vb).forEach(k => { if (r.vb[k].o === id) VH[+k.slice(1)].forEach(h => { const t = TERR[r.hexes[h].t].r; if (t) have.add(t); }); });
  const kinds = new Set(VH[v].map(h => TERR[r.hexes[h].t].r).filter(Boolean));
  let fresh = 0; kinds.forEach(k => { if (!have.has(k)) fresh++; });
  const port = r.ports.some(pt => EV[pt.e].includes(v)) ? 0.8 : 0;
  return hexPips(r, v) + kinds.size * 0.6 + fresh * 0.9 + port;
};
const give2 = (r, id, give, get, to) => { const a = r.players[id], b = r.players[to]; for (const [k, n] of Object.entries(give)) { a.res[k] -= n; b.res[k] += n; } for (const [k, n] of Object.entries(get)) { b.res[k] -= n; a.res[k] += n; } };

/* ---------------- phân phối tài nguyên ---------------- */
function produce(r, total) {
  const want = {}; // want[res][id] = số lá
  r.hexes.forEach((hx, h) => {
    if (hx.n !== total || h === r.robber) return; const res = TERR[hx.t].r; if (!res) return;
    HEXV[h].forEach(v => { const b = bld(r, v); if (b) { want[res] = want[res] || {}; want[res][b.o] = (want[res][b.o] || 0) + b.c; } });
  });
  const got = {};
  for (const res of RES) {
    const w = want[res]; if (!w) continue; const ids = Object.keys(w), need = ids.reduce((s, i) => s + w[i], 0);
    if (need <= r.bank[res]) ids.forEach(i => { take(r, r.players[i], res, w[i]); (got[i] = got[i] || []).push(`${w[i]} ${RN[res]}`); });
    else if (ids.length === 1) { const n = r.bank[res]; if (n > 0) { take(r, r.players[ids[0]], res, n); (got[ids[0]] = got[ids[0]] || []).push(`${n} ${RN[res]}`); } say(r, `Ngân hàng hết ${RN[res]}, chỉ phát được ${n}.`); }
    else say(r, `Ngân hàng không đủ ${RN[res]} cho cả hai nên không ai nhận.`);
  }
  const names = Object.keys(got).map(i => `${nm(r, i)} +${got[i].join(', ')}`);
  say(r, names.length ? 'Thu hoạch: ' + names.join(' · ') : 'Không ai thu hoạch được gì.');
}

/* ---------------- áp dụng một lệnh ---------------- */
function afterSetupPlace(r) {   // đặt xong đường ở giai đoạn đầu: sang người kế
  const n = r.order.length;
  r.setup.i++; r.setup.sub = 's'; r.setup.v = -1;
  if (r.setup.i >= 2 * n) { r.step = 'roll'; r.turn = 0; r.round = 1; r.setup = null; say(r, `Hết giai đoạn đặt làng. Lượt của ${nm(r, r.order[0])}.`); }
  else say(r, `Tới lượt ${nm(r, setupActor(r))} đặt ${r.setup.i >= n ? 'làng thứ hai' : 'làng đầu tiên'}.`);
}
function endGame(r, id) { r.phase = 'end'; r.winners = [id]; r.trade = null; say(r, `🏆 ${nm(r, id)} đủ ${vpOf(r, id, true)} điểm và chiến thắng!`); }
function checkWin(r, id) { if (r.phase === 'play' && r.step !== 'setup' && vpOf(r, id, true) >= r.cfg.vp) { endGame(r, id); return true; } return false; }
function robberDone(r) { r.step = r.ret || 'main'; r.ret = null; r.stealOpts = []; }
function startRobber(r, ret) { r.step = 'robber'; r.ret = ret || null; }

export function apply(room0, c, now, rnd = Math.random) {
  const r = clone(norm(room0)), by = c.by, k = c.k;
  if (r.phase !== 'play') return { err: 'Ván chưa chạy.' };
  const p = r.players[by]; if (!p) return { err: 'Bạn không ở trong ván.' };
  const cur = actor(r), me = nm(r, by);
  const bad = m => ({ err: m });

  // ----- phản hồi ngoài lượt: bỏ bài khi ra 7, trả lời đề nghị đổi -----
  if (k === 'discard') {
    if (r.step !== 'discard' || !r.disc[by]) return bad('Bạn không phải bỏ bài.');
    const need = r.disc[by], d = c.res || {}; let n = 0;
    for (const x of RES) { const q = Math.floor(+d[x] || 0); if (q < 0 || q > p.res[x]) return bad('Bạn không có đủ lá đó.'); n += q; }
    if (n !== need) return bad(`Phải bỏ đúng ${need} lá.`);
    for (const x of RES) { const q = Math.floor(+d[x] || 0); p.res[x] -= q; r.bank[x] += q; }
    delete r.disc[by]; say(r, `${me} bỏ ${need} lá.`);
    if (!Object.keys(r.disc).length) { startRobber(r, null); r.turnAt = now; say(r, `${nm(r, r.order[r.turn])} dời Kẻ trộm.`); }
    return { r };
  }
  if (k === 'tradeaccept' || k === 'tradedecline') {
    const t = r.trade; if (!t || t.from === by) return bad('Không có đề nghị để trả lời.');
    if (k === 'tradedecline') { t.dec[by] = 1; return { r }; }
    const from = r.players[t.from];
    if (!can(p, t.get)) return bad('Bạn không đủ tài nguyên để đổi.');
    if (!can(from, t.give)) { r.trade = null; return bad('Người đề nghị không còn đủ tài nguyên.'); }
    give2(r, t.from, t.give, t.get, by);
    say(r, `🤝 ${nm(r, t.from)} đổi ${fmt(t.give)} lấy ${fmt(t.get)} của ${me}.`); r.trade = null;
    return { r };
  }
  if (k === 'tradecancel') { if (r.trade && r.trade.from === by) { r.trade = null; return { r }; } return bad('Không có đề nghị của bạn.'); }
  if (by !== cur) return bad('Chưa tới lượt bạn.');
  if (r.step === 'discard') return bad('Đang chờ mọi người bỏ bài.');

  // ----- giai đoạn đặt làng đầu ván -----
  if (r.step === 'setup') {
    if (r.setup.sub === 's' && k === 'place_s') {
      const v = c.v; if (!Number.isInteger(v) || v < 0 || v >= NV || !settleSpots(r, by, true).includes(v)) return bad('Không đặt làng ở đây được (phải cách làng khác ít nhất 2 đoạn đường).');
      r.vb[vkey(v)] = { o: by, c: 1 }; r.setup.sub = 'r'; r.setup.v = v;
      if (r.setup.i >= r.order.length) { const got = {}; VH[v].forEach(h => { const res = TERR[r.hexes[h].t].r; if (res && r.bank[res] > 0) { take(r, p, res, 1); got[res] = (got[res] || 0) + 1; } }); say(r, `${me} đặt làng thứ hai${sum(got) ? ' và nhận ' + fmt(got) : ''}.`); }
      else say(r, `${me} đặt làng đầu.`);
      r.turnAt = now; return { r };
    }
    if (r.setup.sub === 'r' && k === 'place_r') {
      const e = c.e; if (!Number.isInteger(e) || e < 0 || e >= NE || road(r, e) || !EV[e].includes(r.setup.v)) return bad('Đường phải nối với làng vừa đặt.');
      r.eb[ekey(e)] = by; r.turnAt = now; afterSetupPlace(r); awards(r); return { r };
    }
    return bad(r.setup.sub === 's' ? 'Hãy đặt một ngôi làng.' : 'Hãy đặt một con đường cạnh ngôi làng vừa đặt.');
  }

  // ----- tung xúc xắc -----
  if (k === 'roll') {
    if (r.step !== 'roll') return bad('Bạn đã tung rồi.');
    let a = die(rnd), b = die(rnd);
    const q = r.cfg && r.cfg.tutRolls; if (q && q.length && !p.bot) { const f = Math.max(2, Math.min(12, +q.shift() || 7)); a = Math.max(1, f - 6); b = f - a; }   // hướng dẫn tương tác: xúc xắc của người học ra đúng số theo kịch bản
    const t = a + b; r.dice = [a, b]; r.turnAt = now; say(r, `🎲 ${me} tung ${a} + ${b} = ${t}.`);
    if (t === 7) {
      r.disc = {}; r.order.forEach(id => { const n = cards(r.players[id]); if (n > 7) r.disc[id] = Math.floor(n / 2); });
      if (Object.keys(r.disc).length) { r.step = 'discard'; say(r, `Ra 7: ${Object.keys(r.disc).map(id => `${nm(r, id)} bỏ ${r.disc[id]} lá`).join(', ')}.`); }
      else { say(r, 'Ra 7: không ai phải bỏ bài. Dời Kẻ trộm.'); startRobber(r, null); }
    } else { produce(r, t); r.step = 'main'; }
    return { r };
  }

  // ----- Kẻ trộm -----
  if (k === 'robber') {
    if (r.step !== 'robber') return bad('Chưa phải lúc dời Kẻ trộm.');
    const h = c.h; if (!Number.isInteger(h) || h < 0 || h >= 19 || h === r.robber) return bad('Phải dời sang ô khác.');
    r.robber = h; r.turnAt = now;
    const vic = [...new Set(HEXV[h].map(v => bld(r, v)).filter(b => b && b.o !== by && cards(r.players[b.o]) > 0).map(b => b.o))];
    say(r, `${me} dời Kẻ trộm sang ${TERR[r.hexes[h].t].n}${r.hexes[h].n ? ' ' + r.hexes[h].n : ''}.`);
    if (vic.length === 1) { stealFrom(r, by, vic[0], rnd); robberDone(r); }
    else if (vic.length > 1) { r.step = 'steal'; r.stealOpts = vic; }
    else robberDone(r);
    return { r };
  }
  if (k === 'steal') {
    if (r.step !== 'steal' || !r.stealOpts.includes(c.to)) return bad('Hãy chọn một người ở cạnh Kẻ trộm.');
    stealFrom(r, by, c.to, rnd); robberDone(r); r.turnAt = now; return { r };
  }

  // ----- xây đường làm miễn phí (thẻ Làm đường) -----
  if (r.step === 'road2') {
    if (k !== 'build_r') return bad('Hãy đặt đường miễn phí.');
    const e = c.e; if (!Number.isInteger(e) || !roadSpots(r, by).includes(e)) return bad('Đường này không đặt được.');
    r.eb[ekey(e)] = by; r.rb--; say(r, `${me} xây đường miễn phí.`); awards(r);
    if (r.rb <= 0 || !roadSpots(r, by).length || countOf(r, by).r >= LIM.r) { r.step = 'main'; r.rb = 0; }
    r.turnAt = now; checkWin(r, by); return { r };
  }
  if (r.step === 'robber' || r.step === 'steal') return bad('Hãy xử lý Kẻ trộm trước.');

  // ----- thẻ phát triển (hiệp sĩ được dùng trước khi tung xúc xắc) -----
  if (k === 'play_dev') {
    const t = c.d; if (!['kn', 'rb', 'yp', 'mo'].includes(t)) return bad('Thẻ không dùng được.');
    if (r.devPlayed) return bad('Mỗi lượt chỉ dùng một thẻ phát triển.');
    if (r.step !== 'main' && !(r.step === 'roll' && t === 'kn')) return bad('Chưa dùng được thẻ này lúc này.');
    if (p.dev[t] < 1) return bad('Bạn không có thẻ này (thẻ mới mua phải đợi lượt sau).');
    if (t === 'yp') { const a = c.a, b = c.b; if (!RES.includes(a) || !RES.includes(b)) return bad('Chọn 2 tài nguyên.'); const need = {}; need[a] = (need[a] || 0) + 1; need[b] = (need[b] || 0) + 1; if (Object.entries(need).some(([x, n]) => r.bank[x] < n)) return bad('Ngân hàng không đủ loại đó.'); p.dev.yp--; r.devPlayed = true; take(r, p, a, 1); take(r, p, b, 1); say(r, `🃏 ${me} dùng Bội thu, lấy ${RN[a]} và ${RN[b]}.`); }
    else if (t === 'mo') { const x = c.r; if (!RES.includes(x)) return bad('Chọn một tài nguyên.'); p.dev.mo--; r.devPlayed = true; let n = 0; r.order.forEach(id => { if (id !== by) { const q = r.players[id].res[x]; r.players[id].res[x] = 0; p.res[x] += q; n += q; } }); say(r, `🃏 ${me} dùng Độc quyền ${RN[x]} và thu ${n} lá.`); }
    else if (t === 'rb') { p.dev.rb--; r.devPlayed = true; r.step = 'road2'; r.rb = 2; say(r, `🃏 ${me} dùng Làm đường.`); if (!roadSpots(r, by).length) { r.step = 'main'; r.rb = 0; } }
    else { p.dev.kn--; p.kn++; r.devPlayed = true; say(r, `🃏 ${me} dùng Hiệp sĩ (đã ${p.kn}).`); if (p.kn >= 3 && r.army !== by && p.kn > (r.army ? r.players[r.army].kn : 2)) { r.army = by; say(r, `⚔️ ${me} giữ Quân đội lớn nhất.`); } startRobber(r, r.step); }
    r.turnAt = now; checkWin(r, by); return { r };
  }
  if (r.step === 'roll') return bad('Hãy tung xúc xắc trước.');

  // ----- hành động trong lượt (step 'main') -----
  if (k === 'end') {
    r.trade = null; for (const t of Object.keys(p.nd)) { p.dev[t] += p.nd[t]; p.nd[t] = 0; }
    let n = r.turn; n = (n + 1) % r.order.length; if (n === 0) r.round++; r.turn = n; r.step = 'roll'; r.devPlayed = false; r.turnAt = now; r.dice = [0, 0];
    say(r, `Lượt của ${nm(r, r.order[n])}.`); return { r };
  }
  if (k === 'build_r') {
    const e = c.e; if (!Number.isInteger(e) || !roadSpots(r, by).includes(e)) return bad('Đường này không đặt được (phải nối với đường hoặc làng của bạn).');
    if (countOf(r, by).r >= LIM.r) return bad('Hết đường.'); if (!can(p, COST.r)) return bad('Cần 1 Gỗ + 1 Gạch.');
    pay(r, p, COST.r); r.eb[ekey(e)] = by; say(r, `${me} xây đường.`); awards(r); r.trade = null; r.turnAt = now; checkWin(r, by); return { r };
  }
  if (k === 'build_s') {
    const v = c.v; if (!Number.isInteger(v) || !settleSpots(r, by, false).includes(v)) return bad('Không đặt làng ở đây được (phải nối với đường của bạn và cách làng khác 2 đoạn).');
    if (countOf(r, by).s >= LIM.s) return bad('Hết làng (hãy nâng lên thành phố).'); if (!can(p, COST.s)) return bad('Cần Gỗ + Gạch + Len + Lúa.');
    pay(r, p, COST.s); r.vb[vkey(v)] = { o: by, c: 1 }; say(r, `${me} xây làng.`); awards(r); r.trade = null; r.turnAt = now; checkWin(r, by); return { r };
  }
  if (k === 'build_c') {
    const v = c.v; if (!Number.isInteger(v) || !citySpots(r, by).includes(v)) return bad('Chỉ nâng được làng của bạn.');
    if (countOf(r, by).c >= LIM.c) return bad('Hết thành phố.'); if (!can(p, COST.c)) return bad('Cần 2 Lúa + 3 Quặng.');
    pay(r, p, COST.c); r.vb[vkey(v)] = { o: by, c: 2 }; say(r, `${me} nâng làng thành thành phố.`); r.trade = null; r.turnAt = now; checkWin(r, by); return { r };
  }
  if (k === 'buy_dev') {
    if (!r.devDeck.length) return bad('Hết thẻ phát triển.'); if (!can(p, COST.d)) return bad('Cần Len + Lúa + Quặng.');
    pay(r, p, COST.d); const t = r.devDeck.shift(); p.nd[t]++; say(r, `${me} mua một thẻ phát triển.`); r.trade = null; r.turnAt = now; checkWin(r, by); return { r };
  }
  if (k === 'bank') {
    const g = c.give, x = c.get; if (!RES.includes(g) || !RES.includes(x) || g === x) return bad('Chọn 2 loại khác nhau.');
    const rate = portRate(r, by, g); if (p.res[g] < rate) return bad(`Cần ${rate} ${RN[g]} để đổi (tỉ lệ ${rate}:1).`); if (r.bank[x] < 1) return bad('Ngân hàng hết loại đó.');
    p.res[g] -= rate; r.bank[g] += rate; take(r, p, x, 1); say(r, `${me} đổi ${rate} ${RN[g]} lấy 1 ${RN[x]} với ngân hàng.`); r.turnAt = now; return { r };
  }
  if (k === 'offer') {
    const give = clean(c.give), get = clean(c.get);
    if (!sum(give) || !sum(get)) return bad('Đề nghị phải có cả phần cho và phần nhận.');
    if (RES.some(x => give[x] && get[x])) return bad('Không thể vừa cho vừa nhận cùng một loại.');
    if (!can(p, give)) return bad('Bạn không đủ tài nguyên để cho.');
    r.trade = { from: by, give, get, dec: {} }; say(r, `📣 ${me} đề nghị: cho ${fmt(give)}, nhận ${fmt(get)}.`); return { r };
  }
  return bad('Lệnh không hợp lệ.');
}
const clean = o => { const x = {}; for (const k of RES) { const n = Math.floor(+(o || {})[k] || 0); if (n > 0) x[k] = Math.min(n, 19); } return x; };
export const fmt = o => Object.entries(o || {}).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${RN[k]}`).join(' + ') || 'không gì';
function stealFrom(r, by, to, rnd) {
  const v = r.players[to], pool = []; RES.forEach(x => { for (let i = 0; i < v.res[x]; i++) pool.push(x); });
  if (!pool.length) return; const x = pool[Math.floor(rnd() * pool.length)]; v.res[x]--; r.players[by].res[x]++;
  say(r, `${nm(r, by)} lấy trộm một lá của ${nm(r, to)}.`);
}

/* ---------------- người máy ---------------- */
const need = (p, cost) => { const m = {}; for (const [k, n] of Object.entries(cost)) { const d = n - (p.res[k] || 0); if (d > 0) m[k] = d; } return m; };
const bestOf = (xs, f) => xs.reduce((b, x) => { const s = f(x); return !b || s > b.s ? { x, s } : b; }, null);
function botSettle(r, id, setup) {
  const sp = settleSpots(r, id, setup); if (!sp.length) return null;
  return bestOf(sp, v => vertexScore(r, v, id) + (setup ? 0 : 0.5 * Math.random())).x;
}
function botRoad(r, id, setupV) {
  const sp = setupV != null ? VE[setupV].filter(e => !road(r, e)) : roadSpots(r, id); if (!sp.length) return null;
  const score = e => {
    const [a, b] = EV[e]; let s = Math.random() * 0.3;
    for (const v of [a, b]) { if (bld(r, v)) continue; const far = VADJ[v]; if (!far.some(w => bld(r, w))) s = Math.max(s, vertexScore(r, v, id)) ; else s += 0.2; }
    if (setupV != null) { const o = EV[e][0] === setupV ? EV[e][1] : EV[e][0]; s += vertexScore(r, o, id) * 0.6; }
    return s;
  };
  return bestOf(sp, score).x;
}
function botDiscard(r, id) {
  const p = r.players[id], n = r.disc[id], hand = []; RES.forEach(x => { for (let i = 0; i < p.res[x]; i++) hand.push(x); });
  const d = {}; let left = n; const cnt = { ...p.res };
  while (left-- > 0) { const x = RES.slice().sort((a, b) => cnt[b] - cnt[a])[0]; cnt[x]--; d[x] = (d[x] || 0) + 1; }
  return { k: 'discard', by: id, res: d };
}
function botRobber(r, id) {
  const hs = []; for (let h = 0; h < 19; h++) if (h !== r.robber) hs.push(h);
  const score = h => {
    let s = (PIPS[r.hexes[h].n] || 0) * 0.5; if (r.hexes[h].t === 'd') s -= 1;
    HEXV[h].forEach(v => { const b = bld(r, v); if (!b) return; if (b.o === id) s -= 6 * b.c; else s += (PIPS[r.hexes[h].n] || 0) * b.c * (1 + vpOf(r, b.o, false) / 6); });
    return s + Math.random() * 0.5;
  };
  return { k: 'robber', by: id, h: bestOf(hs, score).x };
}
function botPickVictim(r, id) { return { k: 'steal', by: id, to: bestOf(r.stealOpts, x => vpOf(r, x, false) + cards(r.players[x]) * 0.1 + Math.random()).x }; }
function wantedBuild(r, id) {   // thứ bot đang nhắm tới
  const p = r.players[id], c = countOf(r, id);
  if (citySpots(r, id).length && c.c < LIM.c && (c.s >= 2 || c.c === 0)) return 'c';
  if (c.s < LIM.s && settleSpots(r, id, false).length) return 's';
  if (c.r < LIM.r && roadSpots(r, id).length && c.r < 12) return 'r';
  return 'd';
}
export function botTurn(r, id) {
  const p = r.players[id], c = countOf(r, id), h = { by: id };
  if (r.step === 'setup') {
    if (r.setup.sub === 's') return { ...h, k: 'place_s', v: botSettle(r, id, true) };
    return { ...h, k: 'place_r', e: botRoad(r, id, r.setup.v) };
  }
  if (r.step === 'roll') { if (p.dev.kn > 0 && !r.devPlayed && HEXV[r.robber].some(v => { const b = bld(r, v); return b && b.o === id; })) return { ...h, k: 'play_dev', d: 'kn' }; return { ...h, k: 'roll' }; }
  if (r.step === 'robber') return botRobber(r, id);
  if (r.step === 'steal') return botPickVictim(r, id);
  if (r.step === 'road2') return { ...h, k: 'build_r', e: botRoad(r, id) };
  // ----- main -----
  const w = wantedBuild(r, id);
  if (citySpots(r, id).length && c.c < LIM.c && can(p, COST.c)) { const v = bestOf(citySpots(r, id), v => hexPips(r, v)).x; return { ...h, k: 'build_c', v }; }
  if (c.s < LIM.s && can(p, COST.s) && settleSpots(r, id, false).length) { const v = botSettle(r, id, false); if (v != null) return { ...h, k: 'build_s', v }; }
  if (!r.devPlayed) {
    if (p.dev.kn > 0 && (HEXV[r.robber].some(v => { const b = bld(r, v); return b && b.o === id; }) || p.dev.kn > 1)) return { ...h, k: 'play_dev', d: 'kn' };
    if (p.dev.rb > 0 && c.r <= 12 && roadSpots(r, id).length > 1) return { ...h, k: 'play_dev', d: 'rb' };
    if (p.dev.yp > 0) { const m = need(p, COST[w === 'c' ? 'c' : w === 's' ? 's' : 'd']), ks = Object.keys(m); const a = ks[0] || 'o', b = ks[1] || ks[0] || 'g'; if (r.bank[a] > 0 && r.bank[b] > (a === b ? 1 : 0)) return { ...h, k: 'play_dev', d: 'yp', a, b }; }
    if (p.dev.mo > 0) { const x = RES.slice().sort((a, b) => r.order.reduce((s, i) => s + (i === id ? 0 : r.players[i].res[b]), 0) - r.order.reduce((s, i) => s + (i === id ? 0 : r.players[i].res[a]), 0))[0]; if (r.order.reduce((s, i) => s + (i === id ? 0 : r.players[i].res[x]), 0) >= 3) return { ...h, k: 'play_dev', d: 'mo', r: x }; }
  }
  if (c.r < LIM.r && can(p, COST.r) && roadSpots(r, id).length && (w === 'r' || (w === 's' && !settleSpots(r, id, false).length) || cards(p) > 6)) return { ...h, k: 'build_r', e: botRoad(r, id) };
  if (r.devDeck.length && can(p, COST.d) && (w === 'd' || Math.random() < 0.4)) return { ...h, k: 'buy_dev' };
  // đổi với ngân hàng để đủ thứ đang nhắm tới
  const target = w === 'c' ? COST.c : w === 's' ? COST.s : w === 'r' ? COST.r : COST.d, miss = need(p, target), mk = Object.keys(miss);
  if (mk.length === 1 || (mk.length && cards(p) > 7)) {
    const want = mk[0];
    for (const g of RES.slice().sort((a, b) => p.res[b] - p.res[a])) { const spare = p.res[g] - (target[g] || 0), rate = portRate(r, id, g); if (g !== want && spare >= rate && r.bank[want] > 0) return { ...h, k: 'bank', give: g, get: want }; }
  }
  if (cards(p) > 7) { const g = RES.slice().sort((a, b) => p.res[b] - p.res[a])[0], rate = portRate(r, id, g); const x = RES.slice().sort((a, b) => p.res[a] - p.res[b])[0]; if (g !== x && p.res[g] >= rate && r.bank[x] > 0) return { ...h, k: 'bank', give: g, get: x }; }
  return { ...h, k: 'end' };
}
export function botRespond(r, id) {   // người máy trả lời đề nghị đổi bài của người khác
  const t = r.trade, p = r.players[id]; if (!t) return null;
  if (!can(p, t.get)) return { k: 'tradedecline', by: id };
  const w = wantedBuild(r, id), target = w === 'c' ? COST.c : w === 's' ? COST.s : w === 'r' ? COST.r : COST.d;
  const before = need(p, target), after = { ...p.res }; for (const [x, n] of Object.entries(t.get)) after[x] -= n; for (const [x, n] of Object.entries(t.give)) after[x] += n;
  const q = { res: after }, afterNeed = need(q, target);
  const gain = sum(before) - sum(afterNeed);
  const proposerLead = vpOf(r, t.from, false) >= r.cfg.vp - 2;
  return gain > 0 && !proposerLead && sum(t.give) >= sum(t.get) ? { k: 'tradeaccept', by: id } : { k: 'tradedecline', by: id };
}
export function botMove(r0, now, away = []) {   // trả về lệnh mà người máy (hoặc người vắng mặt / hết giờ) nên làm, hoặc null
  const r = norm(r0); if (r.phase !== 'play') return null;
  const isB = id => r.players[id] && (r.players[id].bot || away.includes(id)), late = now - (r.turnAt || 0) > turnMs(r);
  if (r.step === 'discard') { for (const id of Object.keys(r.disc)) if (isB(id) || late) return botDiscard(r, id); return null; }
  if (r.trade) { for (const id of r.order) { if (id === r.trade.from || r.trade.dec[id]) continue; if (r.players[id].bot || away.includes(id)) { const m = botRespond(r, id); if (m) return m; } } }
  const cur = actor(r); if (isB(cur) || late) return botTurn(r, cur);
  return null;
}
