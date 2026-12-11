// Luật "Cờ tỷ phú" (board game mua bán đất, 2–6 người) — chỉ có luật thuần + người máy, không đụng giao diện/Firebase.
// Cơ chế theo luật cờ tỷ phú phổ biến; TÊN Ô, TÊN THẺ, ĐƠN VỊ TIỀN tự đặt (tiền tính bằng "tr" = triệu).
// Chạy ở trình duyệt người chạy luật (và ở test node). Mọi hàm nhận/trả object JSON thuần để lưu thẳng lên Firebase.
// Firebase bỏ mảng rỗng/null: mọi chỗ đọc dùng norm(); khoá ô đất dạng 't5' (không dùng số thuần để khỏi bị đổi thành mảng).
export const MIN = 2, MAX = 6;
export const TURN_MS = 90000;      // người thật không bấm trong 90 giây thì người máy chơi thay
export const START = 1000, GO_CASH = 150, FINE = 50;   // mặc định (chủ phòng chọn ở phòng chờ: STARTS)
export const STARTS = [800, 1000, 1500];   // tiền khởi đầu: ít tiền thì phải cân nhắc mua gì (ván 1500 dễ dư tiền, chỉ việc tung xúc xắc)
export const GOS = { 800: 100, 1000: 150, 1500: 200 };   // tiền lương qua Xuất phát theo mức tiền khởi đầu
export const startOf = r => STARTS.includes(r && r.cfg && r.cfg.start) ? r.cfg.start : START;
export const goOf = r => GOS[startOf(r)] || GO_CASH;
export const ROUNDS = [12, 20, 30];  // lựa chọn số vòng tối đa (hết vòng: ai nhiều tài sản nhất thắng)

export const GROUPS = {
  br: { n: 'Nâu', c: '#8b5a2b', h: 50 }, lb: { n: 'Xanh nhạt', c: '#7ec8f0', h: 50 }, pk: { n: 'Hồng', c: '#e56fb0', h: 100 }, or: { n: 'Cam', c: '#f08a24', h: 100 },
  rd: { n: 'Đỏ', c: '#dc3535', h: 150 }, yl: { n: 'Vàng', c: '#f2cf1d', h: 150 }, gr: { n: 'Xanh lá', c: '#2da44e', h: 200 }, bl: { n: 'Xanh đậm', c: '#2457c5', h: 200 }
};
const P = (n, g, p, r) => ({ k: 'p', n, g, p, r });
const RAIL = n => ({ k: 'r', n, p: 200 }), UTIL = n => ({ k: 'u', n, p: 150 });
export const TILES = [
  { k: 'go', n: 'Xuất phát' }, P('Bến Tre', 'br', 60, [2, 10, 30, 90, 160, 250]), { k: 'ch', n: 'Khí vận' }, P('Cà Mau', 'br', 60, [4, 20, 60, 180, 320, 450]), { k: 'tax', n: 'Thuế thu nhập', p: 200 },
  RAIL('Ga Sài Gòn'), P('Buôn Ma Thuột', 'lb', 100, [6, 30, 90, 270, 400, 550]), { k: 'cc', n: 'Cơ hội' }, P('Pleiku', 'lb', 100, [6, 30, 90, 270, 400, 550]), P('Kon Tum', 'lb', 120, [8, 40, 100, 300, 450, 600]),
  { k: 'jail', n: 'Nhà tù (ghé thăm)' }, P('Phan Thiết', 'pk', 140, [10, 50, 150, 450, 625, 750]), UTIL('Điện lực'), P('Nha Trang', 'pk', 140, [10, 50, 150, 450, 625, 750]), P('Quy Nhơn', 'pk', 160, [12, 60, 180, 500, 700, 900]),
  RAIL('Ga Đà Nẵng'), P('Huế', 'or', 180, [14, 70, 200, 550, 750, 950]), { k: 'ch', n: 'Khí vận' }, P('Đà Nẵng', 'or', 180, [14, 70, 200, 550, 750, 950]), P('Hội An', 'or', 200, [16, 80, 220, 600, 800, 1000]),
  { k: 'fp', n: 'Bãi đỗ xe' }, P('Hạ Long', 'rd', 220, [18, 90, 250, 700, 875, 1050]), { k: 'cc', n: 'Cơ hội' }, P('Lạng Sơn', 'rd', 220, [18, 90, 250, 700, 875, 1050]), P('Hải Phòng', 'rd', 240, [20, 100, 300, 750, 925, 1100]),
  RAIL('Ga Hà Nội'), P('Sa Pa', 'yl', 260, [22, 110, 330, 800, 975, 1150]), P('Điện Biên', 'yl', 260, [22, 110, 330, 800, 975, 1150]), UTIL('Nước sạch'), P('Mộc Châu', 'yl', 280, [24, 120, 360, 850, 1025, 1200]),
  { k: 'gj', n: 'Vào tù' }, P('Cần Thơ', 'gr', 300, [26, 130, 390, 900, 1100, 1275]), P('Biên Hòa', 'gr', 300, [26, 130, 390, 900, 1100, 1275]), { k: 'ch', n: 'Khí vận' }, P('Vũng Tàu', 'gr', 320, [28, 150, 450, 1000, 1200, 1400]),
  RAIL('Ga Vinh'), { k: 'cc', n: 'Cơ hội' }, P('Hà Nội', 'bl', 350, [35, 175, 500, 1100, 1300, 1500]), { k: 'tax', n: 'Thuế xa xỉ', p: 100 }, P('TP.HCM', 'bl', 400, [50, 200, 600, 1400, 1700, 2000])
];
export const JAIL = 10;
export const GT = {};   // nhóm -> danh sách ô
TILES.forEach((t, i) => { if (t.g) (GT[t.g] = GT[t.g] || []).push(i); });
const RAILS = TILES.map((t, i) => t.k === 'r' ? i : -1).filter(i => i >= 0), UTILS = TILES.map((t, i) => t.k === 'u' ? i : -1).filter(i => i >= 0);
export const isBuy = i => ['p', 'r', 'u'].includes(TILES[i].k);
export const houseCost = i => GROUPS[TILES[i].g].h;
export const mortVal = i => TILES[i].p >> 1;
export const unmortCost = i => Math.ceil(mortVal(i) * 1.1);

// Thẻ (tự viết). t: gain/pay/goto/back3/jail/free/rail/util/each/collect/repair
export const CARDS = {
  cc: [
    { x: 'Đi thẳng tới Xuất phát, nhận lương Xuất phát.', t: 'goto', to: 0 }, { x: 'Đi tới Hà Nội. Qua Xuất phát thì nhận lương.', t: 'goto', to: 37 }, { x: 'Đi tới Nha Trang. Qua Xuất phát thì nhận lương.', t: 'goto', to: 13 },
    { x: 'Đi tới Hạ Long. Qua Xuất phát thì nhận lương.', t: 'goto', to: 21 }, { x: 'Đi tới Ga Sài Gòn. Qua Xuất phát thì nhận lương.', t: 'goto', to: 5 },
    { x: 'Đi tới ga gần nhất. Nếu có chủ, trả gấp đôi tiền thuê.', t: 'rail' }, { x: 'Đi tới ga gần nhất. Nếu có chủ, trả gấp đôi tiền thuê.', t: 'rail' },
    { x: 'Đi tới điện hoặc nước gần nhất. Nếu có chủ, tung xúc xắc và trả 10 lần số chấm.', t: 'util' },
    { x: 'Ngân hàng trả lãi: nhận 50.', t: 'gain', n: 50 }, { x: 'Trúng xổ số: nhận 150.', t: 'gain', n: 150 }, { x: 'Lùi 3 ô.', t: 'back3' },
    { x: 'Vào tù ngay. Không qua Xuất phát.', t: 'jail' }, { x: 'Thẻ ra tù miễn phí. Giữ lại dùng sau.', t: 'free' },
    { x: 'Sửa nhà: trả 25 cho mỗi nhà, 100 cho mỗi khách sạn.', t: 'repair', h: 25, H: 100 }, { x: 'Phạt vượt đèn đỏ: trả 15.', t: 'pay', n: 15 },
    { x: 'Được bầu làm trưởng khu phố: trả mỗi người chơi khác 50.', t: 'each', n: 50 }
  ],
  ch: [
    { x: 'Ngân hàng nhầm có lợi cho bạn: nhận 200.', t: 'gain', n: 200 }, { x: 'Tiền khám bệnh: trả 50.', t: 'pay', n: 50 }, { x: 'Bán cổ phiếu: nhận 50.', t: 'gain', n: 50 },
    { x: 'Thẻ ra tù miễn phí. Giữ lại dùng sau.', t: 'free' }, { x: 'Vào tù ngay. Không qua Xuất phát.', t: 'jail' }, { x: 'Sinh nhật bạn: mỗi người chơi khác tặng bạn 10.', t: 'collect', n: 10 },
    { x: 'Hoàn thuế: nhận 20.', t: 'gain', n: 20 }, { x: 'Bảo hiểm đáo hạn: nhận 100.', t: 'gain', n: 100 }, { x: 'Viện phí: trả 100.', t: 'pay', n: 100 }, { x: 'Học phí: trả 50.', t: 'pay', n: 50 },
    { x: 'Tiền tư vấn: nhận 25.', t: 'gain', n: 25 }, { x: 'Sửa đường: trả 40 cho mỗi nhà, 115 cho mỗi khách sạn.', t: 'repair', h: 40, H: 115 }, { x: 'Giải nhì thi sắc đẹp: nhận 10.', t: 'gain', n: 10 },
    { x: 'Thừa kế: nhận 100.', t: 'gain', n: 100 }, { x: 'Đi tới Xuất phát, nhận lương Xuất phát.', t: 'goto', to: 0 }, { x: 'Quyên góp từ thiện: trả 40.', t: 'pay', n: 40 }
  ]
};

const clone = o => JSON.parse(JSON.stringify(o));
const shuf = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const die = rnd => 1 + Math.floor(rnd() * 6);
const arr = v => Array.isArray(v) ? v : Object.values(v || {});

export function norm(r) {
  if (!r) return r;
  r.players = r.players || {}; r.props = r.props || {};
  r.order = arr(r.order); r.log = arr(r.log); r.winners = arr(r.winners);
  r.decks = r.decks || {}; for (const k of ['cc', 'ch']) r.decks[k] = arr(r.decks[k]);
  r.dice = arr(r.dice); for (const q of Object.values(r.players)) q.fd = arr(q.fd);
  if (r.auc) r.auc.act = arr(r.auc.act);
  if (r.trade) { r.trade.give = arr(r.trade.give); r.trade.get = arr(r.trade.get); }
  return r;
}
export function newRoom(host, name, now) {
  return { phase: 'lobby', host, players: { [host]: { name, t: now, bot: false } }, log: [], created: now, cfg: { maxRound: 20, start: START } };
}
const say = (r, s) => { r.log.push(s); if (r.log.length > 100) r.log.splice(0, r.log.length - 100); };
const nm = (r, id) => r.players[id].name;
export const prop = (r, i) => r.props['t' + i];
export const alive = r => r.order.filter(id => !r.players[id].out);
export const actor = r => r.auc ? r.auc.who : r.trade ? r.trade.to : r.order[r.turn];
export const ownedBy = (r, id) => TILES.map((t, i) => i).filter(i => prop(r, i) && prop(r, i).o === id);
export const fullSet = (r, id, g) => GT[g].every(i => prop(r, i) && prop(r, i).o === id);
export const groupHouses = (r, g) => GT[g].reduce((s, i) => s + (prop(r, i) ? prop(r, i).h : 0), 0);
export const supply = r => { let h = 0, H = 0; for (const [k, p] of Object.entries(r.props)) { if (p.h === 5) H++; else h += p.h; } return { houses: 32 - h, hotels: 12 - H }; };
export function netWorth(r, id) {
  const p = r.players[id]; let w = p.cash;
  for (const i of ownedBy(r, id)) { const pr = prop(r, i); w += pr.m ? mortVal(i) : TILES[i].p; if (pr.h) w += pr.h * houseCost(i); }
  return w;
}
export function liquid(r, id) {   // tiền mặt + bán hết nhà + cầm hết đất
  let w = r.players[id].cash;
  for (const i of ownedBy(r, id)) { const pr = prop(r, i); if (pr.h) w += pr.h * houseCost(i) >> 1; if (!pr.m) w += mortVal(i); }
  return w;
}
export function rentOf(r, i, roll, mode) {   // mode: 'rail2' (thẻ: gấp đôi), 'util10' (thẻ: 10 lần)
  const t = TILES[i], pr = prop(r, i), o = pr.o;
  if (t.k === 'r') { const n = RAILS.filter(x => prop(r, x) && prop(r, x).o === o).length; return [25, 50, 100, 200][n - 1] * (mode === 'rail2' ? 2 : 1); }
  if (t.k === 'u') { const n = UTILS.filter(x => prop(r, x) && prop(r, x).o === o).length; return roll * (mode === 'util10' ? 10 : n === 2 ? 10 : 4); }
  if (pr.h > 0) return t.r[pr.h];
  return t.r[0] * (fullSet(r, o, t.g) ? 2 : 1);
}

export function startGame(room0, now, rnd = Math.random) {
  const r = clone(norm(room0));
  let ids = Object.keys(r.players).sort((a, b) => r.players[a].t - r.players[b].t).slice(0, MAX);
  const BN = ['An', 'Bình', 'Chi', 'Dũng', 'Hà', 'Khoa'], used = ids.map(i => r.players[i].name);
  for (let i = 0; ids.length < 3; i++) {   // ít hơn 3 người: thêm người máy cho đủ 3
    const name = '🤖 ' + (BN.find(x => !used.includes('🤖 ' + x)) || 'Bot' + i); used.push(name);
    let id = 'bot' + i; while (r.players[id]) id += 'x';
    r.players[id] = { name, t: now + i + 1, bot: true }; ids.push(id);
  }
  r.order = shuf(ids, rnd);
  const players = {}; r.order.forEach((id, i) => { players[id] = { ...r.players[id], cash: startOf(r), pos: 0, jail: 0, free: 0, fd: [], out: false, c: i }; });
  r.players = players; r.startedAt = now; r.phase = 'play'; r.turn = 0; r.step = 'roll'; r.turnAt = now; r.round = 1; r.props = {}; r.dice = [0, 0]; r.dbl = false; r.dblN = 0; r.debt = null; r.auc = null; r.trade = null; r.winners = [];
  r.cfg = { maxRound: (r.cfg && r.cfg.maxRound) || 20, start: startOf(r) };
  r.decks = { cc: shuf(CARDS.cc.map((_, i) => i), rnd), ch: shuf(CARDS.ch.map((_, i) => i), rnd) };
  r.log = []; say(r, `Ván bắt đầu: ${r.order.length} người, mỗi người ${startOf(r)}tr, lương Xuất phát ${goOf(r)}tr, tối đa ${r.cfg.maxRound} vòng.`); say(r, 'Lượt của ' + nm(r, r.order[0]) + '.');
  return r;
}

// ---------------- tiền, nợ ----------------
function give(r, from, to, n) { if (from) r.players[from].cash -= n; if (to) r.players[to].cash += n; }
function charge(r, from, to, n, why) {   // trả n cho `to` (null = ngân hàng); thiếu tiền thì vào bước "nợ"
  if (n <= 0) return true;
  const p = r.players[from];
  if (p.cash >= n) { give(r, from, to, n); say(r, `${p.name} trả ${n}tr${to ? ' cho ' + nm(r, to) : ''}${why ? ' (' + why + ')' : ''}.`); return true; }
  r.debt = { n, to: to || null, why: why || '' }; r.step = 'debt';
  say(r, `${p.name} nợ ${n}tr${to ? ' của ' + nm(r, to) : ''}${why ? ' (' + why + ')' : ''} nhưng chỉ có ${p.cash}tr: hãy bán nhà/cầm đất để trả, hoặc tuyên bố phá sản.`);
  return false;
}
function pay2(r, from, others, n, why, receive) {   // trả/nhận n với từng người khác
  if (receive) { for (const o of others) { const q = Math.min(n, r.players[o].cash); give(r, o, from, q); } say(r, `${nm(r, from)} nhận ${n}tr từ mỗi người (${why}).`); return; }
  const tot = n * others.length, p = r.players[from];
  if (p.cash >= tot) { for (const o of others) give(r, from, o, n); say(r, `${p.name} trả mỗi người ${n}tr (${why}).`); }
  else { r.debt = { n: tot, to: null, why, split: others }; r.step = 'debt'; say(r, `${p.name} phải trả mỗi người ${n}tr (${why}) nhưng không đủ tiền.`); }
}
function goJail(r, id, why) {
  const p = r.players[id]; p.pos = JAIL; p.jail = 3; r.dbl = false; r.dblN = 0;
  say(r, `🚔 ${p.name} vào tù${why ? ' (' + why + ')' : ''}.`); if (r.step !== 'debt') r.step = 'end';
}
function bankrupt(r, id) {
  const p = r.players[id], d = r.debt, cr = d && d.to && !r.players[d.to].out ? d.to : null;
  let cash = p.cash;
  for (const i of ownedBy(r, id)) { const pr = prop(r, i); if (pr.h) { cash += (pr.h * houseCost(i)) >> 1; pr.h = 0; } }
  if (cr) { r.players[cr].cash += cash; for (const i of ownedBy(r, id)) { prop(r, i).o = cr; } r.players[cr].fd = r.players[cr].fd.concat(p.fd); r.players[cr].free = r.players[cr].fd.length; }
  else { for (const i of ownedBy(r, id)) delete r.props['t' + i]; }
  if (!cr) for (const f of p.fd) { const [dk, ci] = f.split(':'); r.decks[dk].push(+ci); }
  p.fd = []; p.free = 0; p.cash = 0; p.out = true; p.pos = -1; p.jail = 0; r.debt = null; r.auc = null; r.trade = null;
  say(r, `💥 ${p.name} phá sản${cr ? ', tài sản về tay ' + nm(r, cr) : ', tài sản trả lại ngân hàng'}.`);
}

// ---------------- di chuyển, rơi vào ô ----------------
function moveTo(r, id, to, fwd, rnd, opt) {
  const p = r.players[id];
  if (fwd && to <= p.pos && to !== p.pos || (fwd && to === 0)) { p.cash += goOf(r); say(r, `${p.name} qua Xuất phát, nhận ${goOf(r)}tr.`); }
  p.pos = to; say(r, `${p.name} đi tới ${TILES[to].n}.`);
  land(r, id, rnd, opt);
}
function moveBy(r, id, n, rnd) {
  const p = r.players[id], np = (p.pos + n) % 40;
  if (p.pos + n >= 40) { p.cash += goOf(r); say(r, `${p.name} qua Xuất phát, nhận ${goOf(r)}tr.`); }
  p.pos = np; say(r, `${p.name} đi tới ${TILES[np].n}.`);
  land(r, id, rnd);
}
function startAuction(r, tile, cur) {
  const k = r.order.indexOf(cur), act = [];
  for (let j = 1; j <= r.order.length; j++) { const id = r.order[(k + j) % r.order.length]; if (!r.players[id].out) act.push(id); }
  r.auc = { t: tile, bid: 0, by: null, act, i: 0, who: act[0] }; r.step = 'auction';
  say(r, `🔨 Đấu giá ${TILES[tile].n} (giá gốc ${TILES[tile].p}tr).`);
}
function land(r, id, rnd, opt) {
  const p = r.players[id], t = TILES[p.pos], i = p.pos; opt = opt || {};
  if (t.k === 'p' || t.k === 'r' || t.k === 'u') {
    const pr = prop(r, i);
    if (!pr) { if (p.cash >= t.p) { r.step = 'buy'; say(r, `${p.name} đứng trên ${t.n} chưa có chủ (giá ${t.p}tr).`); } else { say(r, `${p.name} không đủ tiền mua ${t.n}.`); startAuction(r, i, id); } return; }
    if (pr.o === id) { say(r, `${t.n} là đất của ${p.name}.`); }
    else if (pr.m) say(r, `${t.n} đang cầm cố, không thu thuê.`);
    else { const roll = (r.dice[0] || 0) + (r.dice[1] || 0); charge(r, id, pr.o, rentOf(r, i, opt.roll != null ? opt.roll : roll, opt.mode), 'tiền thuê ' + t.n); }
  } else if (t.k === 'tax') charge(r, id, null, t.p, t.n);
  else if (t.k === 'cc' || t.k === 'ch') draw(r, id, t.k, rnd);
  else if (t.k === 'gj') goJail(r, id, 'ô Vào tù');
  if (r.step === 'moving') r.step = 'end';
}
function draw(r, id, deck, rnd) {
  const d = r.decks[deck]; if (!d.length) r.decks[deck] = shuf(CARDS[deck].map((_, i) => i).filter(i => CARDS[deck][i].t !== 'free' || true), rnd);
  const ci = r.decks[deck].shift(), c = CARDS[deck][ci], p = r.players[id], others = alive(r).filter(x => x !== id);
  say(r, `🃏 ${p.name} rút thẻ ${deck === 'cc' ? 'Cơ hội' : 'Khí vận'}: ${c.x}`);
  if (c.t === 'gain') p.cash += c.n;
  else if (c.t === 'pay') charge(r, id, null, c.n, 'thẻ');
  else if (c.t === 'goto') moveTo(r, id, c.to, true, rnd);
  else if (c.t === 'back3') { p.pos = (p.pos + 37) % 40; say(r, `${p.name} lùi về ${TILES[p.pos].n}.`); land(r, id, rnd); }
  else if (c.t === 'jail') goJail(r, id, 'thẻ');
  else if (c.t === 'free') { p.fd.push(deck + ':' + ci); p.free = p.fd.length; }   // thẻ giữ lại, không trả vào bộ cho tới khi dùng
  else if (c.t === 'rail') { const to = RAILS.find(x => x > p.pos) ?? RAILS[0]; moveTo(r, id, to, true, rnd, { mode: 'rail2' }); }
  else if (c.t === 'util') { const to = UTILS.find(x => x > p.pos) ?? UTILS[0]; const pr = prop(r, to); let roll = null; if (pr && pr.o !== id && !pr.m) { const a = die(rnd), b = die(rnd); roll = a + b; say(r, `🎲 ${p.name} tung ${a} + ${b} = ${roll}.`); } moveTo(r, id, to, true, rnd, { mode: 'util10', roll }); }
  else if (c.t === 'each') pay2(r, id, others, c.n, 'thẻ', false);
  else if (c.t === 'collect') pay2(r, id, others, c.n, 'thẻ', true);
  else if (c.t === 'repair') { let h = 0, H = 0; for (const i of ownedBy(r, id)) { const pr = prop(r, i); if (pr.h === 5) H++; else h += pr.h; } charge(r, id, null, h * c.h + H * c.H, `sửa chữa ${h} nhà, ${H} khách sạn`); }
  if (c.t !== 'free') r.decks[deck].push(ci);   // thẻ dùng xong xuống đáy bộ (thẻ ra tù giữ ở người chơi)
}

// ---------------- xây, cầm cố ----------------
export function canBuild(r, id, i) {
  const t = TILES[i], pr = prop(r, i); if (t.k !== 'p' || !pr || pr.o !== id) return 'Không phải đất của bạn.';
  if (!fullSet(r, id, t.g)) return 'Cần đủ cả bộ màu.';
  if (GT[t.g].some(x => prop(r, x).m)) return 'Trong bộ có đất đang cầm cố.';
  if (pr.h >= 5) return 'Đã có khách sạn.';
  if (GT[t.g].some(x => prop(r, x).h < pr.h)) return 'Phải xây đều: ô khác trong bộ còn ít nhà hơn.';
  if (r.players[id].cash < houseCost(i)) return 'Không đủ tiền.';
  const s = supply(r); if (pr.h === 4 ? s.hotels < 1 : s.houses < 1) return pr.h === 4 ? 'Hết khách sạn.' : 'Hết nhà trong ngân hàng.';
  return '';
}
export function canSell(r, id, i) {
  const pr = prop(r, i); if (!pr || pr.o !== id || !pr.h) return 'Không có nhà để bán.';
  if (GT[TILES[i].g].some(x => prop(r, x).h > pr.h)) return 'Phải bán đều: ô khác còn nhiều nhà hơn.';
  if (pr.h === 5 && supply(r).houses < 4) return 'Không đủ nhà trong ngân hàng để hạ khách sạn.';
  return '';
}
export function canMort(r, id, i) {
  const pr = prop(r, i); if (!pr || pr.o !== id) return 'Không phải đất của bạn.'; if (pr.m) return 'Đã cầm cố.';
  if (TILES[i].g && GT[TILES[i].g].some(x => prop(r, x) && prop(r, x).h > 0)) return 'Phải bán hết nhà trong bộ trước.';
  return '';
}
export function canUnmort(r, id, i) {
  const pr = prop(r, i); if (!pr || pr.o !== id || !pr.m) return 'Không cầm cố.'; if (r.players[id].cash < unmortCost(i)) return 'Không đủ tiền.'; return '';
}

// ---------------- kết thúc ----------------
export function winCheck(r, force) {
  const al = alive(r);
  if (al.length > 1 && !force) return false;
  const best = Math.max(...al.map(id => netWorth(r, id)));
  r.winners = al.length === 1 ? al : al.filter(id => netWorth(r, id) === best);
  r.phase = 'end'; r.auc = null; r.trade = null; r.debt = null;
  say(r, '🏁 Ván kết thúc.'); return true;
}
function endTurn(r, now) {
  if (winCheck(r)) return;
  let k = r.turn; do { k = (k + 1) % r.order.length; if (k === 0) r.round++; } while (r.players[r.order[k]].out);
  r.turn = k; r.step = 'roll'; r.dbl = false; r.dblN = 0; r.turnAt = now; r.auc = null; r.trade = null; r.debt = null;
  if (r.round > (r.cfg.maxRound || 20)) { say(r, `Hết ${r.cfg.maxRound} vòng: ai nhiều tài sản nhất thắng.`); winCheck(r, true); return; }
  say(r, 'Lượt của ' + nm(r, r.order[k]) + '.');
}
function sold(r, to, i, price) {   // bán xong sau đấu giá
  give(r, to, null, price); r.props['t' + i] = { o: to, h: 0, m: false };
  say(r, `✅ ${nm(r, to)} mua ${TILES[i].n} giá ${price}tr.`);
}

// ---------------- trao đổi ----------------
export function tradeErr(r, t) {
  const A = r.players[t.from], Bp = r.players[t.to]; if (!A || !Bp || A.out || Bp.out || t.from === t.to) return 'Người nhận không hợp lệ.';
  if (!t.give.length && !t.get.length && !t.gc && !t.rc) return 'Đề nghị trống.';
  for (const i of t.give) { const pr = prop(r, i); if (!pr || pr.o !== t.from) return 'Bạn không có ô ' + (TILES[i] ? TILES[i].n : '?'); }
  for (const i of t.get) { const pr = prop(r, i); if (!pr || pr.o !== t.to) return nm(r, t.to) + ' không có ô ' + (TILES[i] ? TILES[i].n : '?'); }
  for (const i of t.give.concat(t.get)) { const g = TILES[i].g; if (g && groupHouses(r, g) > 0) return 'Bộ ' + GROUPS[g].n + ' còn nhà, hãy bán nhà trước.'; }
  if (!(t.gc >= 0) || !(t.rc >= 0) || t.gc > A.cash) return 'Số tiền không hợp lệ.';
  return '';
}
function doTrade(r, t) {
  const A = r.players[t.from], Bp = r.players[t.to];
  if (t.rc > Bp.cash) { say(r, 'Giao dịch huỷ: người nhận không đủ tiền.'); return false; }
  A.cash += t.rc - t.gc; Bp.cash += t.gc - t.rc;
  for (const i of t.give) { prop(r, i).o = t.to; if (prop(r, i).m) { const f = Math.min(Bp.cash, Math.ceil(mortVal(i) * 0.1)); Bp.cash -= f; } }
  for (const i of t.get) { prop(r, i).o = t.from; if (prop(r, i).m) { const f = Math.min(A.cash, Math.ceil(mortVal(i) * 0.1)); A.cash -= f; } }
  say(r, `🤝 ${A.name} và ${Bp.name} trao đổi: ${A.name} đưa ${t.give.map(i => TILES[i].n).join(', ') || 'không đất'}${t.gc ? ' + ' + t.gc + 'tr' : ''}, nhận ${t.get.map(i => TILES[i].n).join(', ') || 'không đất'}${t.rc ? ' + ' + t.rc + 'tr' : ''}.`);
  return true;
}

// ---------------- một lệnh của người chơi. Trả về { r } hoặc { err } ----------------
export function apply(room0, c, now, rnd = Math.random) {
  const r = clone(norm(room0)), by = c.by;
  if (r.phase !== 'play') return { err: 'Ván chưa chạy.' };
  const p = r.players[by]; if (!p || p.out) return { err: 'Bạn không còn trong ván.' };
  const cur = r.order[r.turn], act = actor(r);
  if (c.k === 'tradecancel' && r.trade && r.trade.from === by) { r.trade = null; r.turnAt = now; say(r, 'Đề nghị trao đổi bị rút lại.'); return { r }; }
  if (by !== act) return { err: 'Chưa tới lượt bạn.' };

  if (r.auc) {   // ---- đấu giá ----
    const a = r.auc, k = a.act.indexOf(by);
    if (c.k === 'bid') {
      const amt = Math.floor(+c.amt); if (!(amt > a.bid) || amt > p.cash) return { err: 'Giá không hợp lệ.' };
      a.bid = amt; a.by = by; a.i = (k + 1) % a.act.length; a.who = a.act[a.i]; say(r, `${p.name} trả ${amt}tr.`);
    } else if (c.k === 'pass') {
      a.act.splice(k, 1); say(r, `${p.name} bỏ đấu giá.`);
      if (!a.act.length) { say(r, 'Không ai mua, ô đất vẫn chưa có chủ.'); r.auc = null; r.step = 'end'; return { r }; }
      a.i = k % a.act.length; a.who = a.act[a.i];
    } else return { err: 'Đang đấu giá.' };
    if (a.by && a.who === a.by) { sold(r, a.by, a.t, a.bid); r.auc = null; r.step = 'end'; return { r }; }
    r.turnAt = now; return { r };
  }
  if (r.trade) {   // ---- người nhận trả lời ----
    const t = r.trade;
    if (c.k === 'tradeyes') { const e = tradeErr(r, t); r.trade = null; r.turnAt = now; if (e) say(r, 'Giao dịch huỷ: ' + e); else doTrade(r, t); return { r }; }
    if (c.k === 'tradeno') { r.trade = null; r.turnAt = now; say(r, `${p.name} từ chối trao đổi.`); return { r }; }
    return { err: 'Hãy trả lời đề nghị.' };
  }

  if (['build', 'sell', 'mort', 'unmort'].includes(c.k) && !(Number.isInteger(c.t) && c.t >= 0 && c.t < 40)) return { err: 'Ô không hợp lệ.' };
  if (c.k === 'tradeoffer' && !r.players[c.to]) return { err: 'Người nhận không hợp lệ.' };
  const manage = r.step === 'roll' || r.step === 'end' || r.step === 'debt';
  if (c.k === 'build' && manage && r.step !== 'debt') { const e = canBuild(r, by, c.t); if (e) return { err: e }; const pr = prop(r, c.t); pr.h++; give(r, by, null, houseCost(c.t)); say(r, `🏠 ${p.name} xây ${pr.h === 5 ? 'khách sạn' : 'nhà thứ ' + pr.h} ở ${TILES[c.t].n} (${houseCost(c.t)}tr).`); return { r }; }
  if (c.k === 'sell' && manage) { const e = canSell(r, by, c.t); if (e) return { err: e }; const pr = prop(r, c.t); pr.h--; give(r, null, by, houseCost(c.t) >> 1); say(r, `${p.name} bán một nhà ở ${TILES[c.t].n} (+${houseCost(c.t) >> 1}tr).`); return { r }; }
  if (c.k === 'mort' && manage) { const e = canMort(r, by, c.t); if (e) return { err: e }; prop(r, c.t).m = true; give(r, null, by, mortVal(c.t)); say(r, `${p.name} cầm cố ${TILES[c.t].n} (+${mortVal(c.t)}tr).`); return { r }; }
  if (c.k === 'unmort' && manage && r.step !== 'debt') { const e = canUnmort(r, by, c.t); if (e) return { err: e }; prop(r, c.t).m = false; give(r, by, null, unmortCost(c.t)); say(r, `${p.name} chuộc ${TILES[c.t].n} (-${unmortCost(c.t)}tr).`); return { r }; }
  if (c.k === 'tradeoffer' && (r.step === 'roll' || r.step === 'end')) {
    const t = { from: by, to: c.to, give: arr(c.give).map(Number), get: arr(c.get).map(Number), gc: Math.floor(+c.gc || 0), rc: Math.floor(+c.rc || 0) };
    const e = tradeErr(r, t); if (e) return { err: e };
    r.trade = t; r.turnAt = now; if (c.bt) r.btk = String(c.bt).slice(0, 12); say(r, `🤝 ${p.name} đề nghị trao đổi với ${nm(r, t.to)}.`); return { r };
  }

  if (r.step === 'debt') {
    if (c.k === 'settle') {
      if (p.cash < r.debt.n) return { err: 'Chưa đủ tiền trả nợ.' };
      const d = r.debt; r.debt = null; p.cash -= d.n;
      if (d.split) { const e = Math.floor(d.n / d.split.length); for (const o of d.split) r.players[o].cash += e; } else if (d.to) r.players[d.to].cash += d.n;
      say(r, `${p.name} trả nợ ${d.n}tr${d.to ? ' cho ' + nm(r, d.to) : ''}.`); r.step = p.pos === JAIL && p.jail > 0 ? 'end' : 'end'; return { r };
    }
    if (c.k === 'bankrupt') { bankrupt(r, by); if (winCheck(r)) return { r }; endTurn(r, now); return { r }; }
    return { err: 'Bạn đang nợ: bán nhà/cầm đất rồi trả nợ, hoặc phá sản.' };
  }
  if (r.step === 'buy') {
    const t = TILES[p.pos];
    if (c.k === 'buy') { if (p.cash < t.p) return { err: 'Không đủ tiền.' }; give(r, by, null, t.p); r.props['t' + p.pos] = { o: by, h: 0, m: false }; say(r, `✅ ${p.name} mua ${t.n} giá ${t.p}tr.`); r.step = 'end'; return { r }; }
    if (c.k === 'auction') { startAuction(r, p.pos, by); r.turnAt = now; return { r }; }
    return { err: 'Hãy chọn mua hoặc đấu giá.' };
  }
  if (r.step === 'roll') {
    if (p.jail > 0 && c.k === 'jailpay') { if (p.cash < FINE) return { err: 'Không đủ tiền nộp phạt.' }; give(r, by, null, FINE); p.jail = 0; say(r, `${p.name} nộp phạt ${FINE}tr, ra tù.`); return { r }; }
    if (p.jail > 0 && c.k === 'jailcard') { if (!p.fd.length) return { err: 'Bạn không có thẻ ra tù.' }; { const [dk, ci] = p.fd.pop().split(':'); r.decks[dk].push(+ci); p.free = p.fd.length; } p.jail = 0; say(r, `${p.name} dùng thẻ ra tù miễn phí.`); return { r }; }
    if (c.k === 'roll') {
      const a = die(rnd), b = die(rnd); r.dice = [a, b]; const dbl = a === b;
      say(r, `🎲 ${p.name} tung ${a} + ${b} = ${a + b}${dbl ? ' (đôi!)' : ''}.`);
      r.turnAt = now;
      if (p.jail > 0) {
        if (dbl) { p.jail = 0; r.dbl = false; say(r, `${p.name} tung được đôi, ra tù.`); r.step = 'moving'; moveBy(r, by, a + b, rnd); }
        else { p.jail--; if (p.jail > 0) { say(r, `${p.name} vẫn ở trong tù (còn ${p.jail} lần thử).`); r.step = 'end'; r.dbl = false; } else { const f = Math.min(FINE, p.cash); give(r, by, null, f); p.jail = 0; say(r, `${p.name} hết 3 lần thử, nộp phạt ${f}tr và ra tù.`); r.step = 'moving'; moveBy(r, by, a + b, rnd); } }
      } else {
        if (dbl) { r.dblN++; if (r.dblN >= 3) { say(r, `${p.name} tung đôi 3 lần liền!`); goJail(r, by, 'đôi 3 lần'); return { r }; } r.dbl = true; } else { r.dbl = false; r.dblN = 0; }
        r.step = 'moving'; moveBy(r, by, a + b, rnd);
      }
      if (r.phase === 'play') winCheck(r);
      return { r };
    }
    if (c.k === 'end') return { err: 'Hãy tung xúc xắc trước.' };
  }
  if (r.step === 'end' && c.k === 'end') {
    if (r.dbl && !p.out && p.jail === 0) { r.dbl = false; r.step = 'roll'; r.turnAt = now; say(r, `${p.name} được tung thêm (đôi).`); return { r }; }
    endTurn(r, now); return { r };
  }
  return { err: 'Lệnh không hợp lệ lúc này.' };
}

// ---------------- người máy ----------------
function setValue(r, id, i) { return TILES[i].p; }
export function botCmd(r0, rnd = Math.random) {
  const r = norm(r0), by = actor(r), p = r.players[by], reserve = 150;
  const mine = ownedBy(r, by);
  if (r.auc) {
    const a = r.auc, t = TILES[a.t]; let lim = t.p * 0.95;
    if (t.g) { const have = GT[t.g].filter(i => prop(r, i) && prop(r, i).o === by).length; if (have === GT[t.g].length - 1) lim = t.p * 1.8; else if (have) lim = t.p * 1.2; }
    if (t.k === 'r') lim = t.p * 1.2;
    lim = Math.min(lim, p.cash - 20);
    const next = a.bid + (a.bid < 100 ? 10 : 20);
    if (next <= lim) return { k: 'bid', amt: next, by };
    return { k: 'pass', by };
  }
  if (r.trade) {
    const t = r.trade; let ev = 0; const was = new Set(mine);
    const val = i => (prop(r, i).m ? TILES[i].p * 0.5 : TILES[i].p);
    const after = new Set(mine); t.get.forEach(i => after.add(i)); t.give.forEach(i => after.delete(i));
    ev += t.get.reduce((s, i) => s + val(i), 0) - t.give.reduce((s, i) => s + val(i), 0) + t.gc - t.rc;
    for (const g of Object.keys(GT)) { const had = GT[g].every(i => was.has(i)), has = GT[g].every(i => after.has(i)); if (!had && has) ev += 150; if (had && !has) ev -= 250; }
    // đưa cho đối thủ trọn bộ?
    const opp = new Set(ownedBy(r, t.from)); t.get.forEach(i => opp.delete(i)); t.give.forEach(i => opp.add(i));
    for (const g of Object.keys(GT)) { const had = GT[g].every(i => ownedBy(r, t.from).includes(i)), has = GT[g].every(i => opp.has(i)); if (!had && has) ev -= 200; }
    if (t.rc > p.cash) ev = -1e9;
    return { k: ev >= 30 ? 'tradeyes' : 'tradeno', by };
  }
  if (r.step === 'debt') {
    if (p.cash >= r.debt.n) return { k: 'settle', by };
    const mo = mine.filter(i => !canMort(r, by, i)).sort((a, b) => TILES[a].p - TILES[b].p);
    if (mo.length) return { k: 'mort', t: mo[0], by };
    const sl = mine.filter(i => !canSell(r, by, i)).sort((a, b) => houseCost(a) - houseCost(b));
    if (sl.length) return { k: 'sell', t: sl[0], by };
    return { k: 'bankrupt', by };
  }
  if (r.step === 'buy') {
    const t = TILES[p.pos]; let want = p.cash - t.p >= reserve;
    if (t.g && GT[t.g].filter(i => prop(r, i) && prop(r, i).o === by).length === GT[t.g].length - 1 && p.cash >= t.p) want = true;
    if (t.k === 'r' && p.cash - t.p >= 50) want = true;
    return { k: want ? 'buy' : 'auction', by };
  }
  if (r.step === 'roll' || r.step === 'end') {
    // xây nhà khi đủ bộ
    const bl = mine.filter(i => !canBuild(r, by, i) && p.cash - houseCost(i) >= reserve).sort((a, b) => TILES[b].p - TILES[a].p);
    if (bl.length) return { k: 'build', t: bl[0], by };
    const um = mine.filter(i => !canUnmort(r, by, i) && p.cash - unmortCost(i) >= reserve + 200);
    if (um.length) return { k: 'unmort', t: um[0], by };
    // đề nghị mua nốt ô còn thiếu để đủ bộ (mỗi lượt một lần)
    const tk = r.round + ':' + r.turn;
    if (r.step === 'roll' && r.round >= 2 && r.btk !== tk && p.jail === 0) {
      for (const g of Object.keys(GT)) {
        const miss = GT[g].filter(i => !(prop(r, i) && prop(r, i).o === by));
        if (miss.length !== 1) continue;
        const m = miss[0], pr = prop(r, m); if (!pr || pr.m || r.players[pr.o].out || groupHouses(r, g) > 0) continue;
        const gc = Math.min(Math.floor(TILES[m].p * (1.5 + rnd() * 0.4)), p.cash - 60);
        if (gc < TILES[m].p) continue;
        return { k: 'tradeoffer', to: pr.o, give: [], get: [m], gc, rc: 0, by, bt: tk };
      }
    }
    if (r.step === 'roll') {
      if (p.jail > 0) { if (p.fd.length) return { k: 'jailcard', by }; if (p.cash > 500 && r.round < 12) return { k: 'jailpay', by }; }
      return { k: 'roll', by };
    }
    return { k: 'end', by };
  }
  return { k: 'end', by };
}
export function isBotTurn(r, now, away = []) {
  if (r.phase !== 'play') return false;
  const id = actor(r), p = r.players[id];
  return !!p && (p.bot || away.includes(id) || now - (r.turnAt || 0) > TURN_MS);
}
