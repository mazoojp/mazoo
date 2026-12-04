// Luật game "Dự án" (board game suy luận phe ẩn, 4–8 người) — chỉ có luật thuần, không đụng giao diện/Firebase.
// Chạy ở trình duyệt chủ phòng (và ở test node). Mọi hàm nhận/ trả về object JSON thuần để lưu thẳng lên Firebase.
// Lưu ý Firebase bỏ mảng rỗng/null: mọi chỗ đọc đều dùng `|| []`; hàm norm() dựng lại cấu trúc sau khi đọc.
export const MIN = 4, MAX = 8;
export const POISON_FROM = 13, POISON_FROM2 = 20;   // từ vòng 13 đầu mỗi vòng ai cũng mất 1 máu, từ vòng 20 mất 2
export const TURN_MS = 90000;   // người thật không bấm trong 90 giây thì người máy chơi thay lượt đó

export const FACTION = { S: 'Phe Bóng', H: 'Phe Lính gác', N: 'Trung lập' };
// Nhân vật (tên và khả năng tự đặt). hp = số sát thương chịu được trước khi gục.
export const CHARS = {
  bongdem: { n: 'Bóng Đêm', f: 'S', hp: 12, ab: 'Mỗi lần gây sát thương cho ai, bạn hồi 1 máu.' },
  soixam: { n: 'Sói Xám', f: 'S', hp: 14, ab: 'Ai tấn công bạn cũng chịu lại 1 sát thương.' },
  honma: { n: 'Hồn Ma', f: 'S', hp: 11, ab: 'Một lần mỗi ván: đòn tấn công gây từ 3 sát thương trở lên vào bạn bị né hoàn toàn (bạn lộ mặt).' },
  danu: { n: 'Dạ Nữ', f: 'S', hp: 9, ab: 'Khi tấn công mà tung ra 0 sát thương, bạn được tung lại một lần.' },
  linhgac: { n: 'Lính Gác An', f: 'H', hp: 12, ab: 'Một lần mỗi ván, đầu lượt: hồi 4 máu (bạn lộ mặt).', act: 'Hồi 4 máu' },
  tho: { n: 'Thợ Săn Bình', f: 'H', hp: 13, ab: 'Thay vì tấn công, bạn được cướp 1 trang bị của người trong tầm.' },
  xathu: { n: 'Xạ Thủ Chi', f: 'H', hp: 11, ab: 'Một lần mỗi ván, đầu lượt: bắn một người bất kỳ, gây sát thương bằng một xúc xắc 6 mặt (bạn lộ mặt).', act: 'Bắn một người' },
  yso: { n: 'Y Sĩ Đào', f: 'H', hp: 10, ab: 'Cuối lượt của bạn, bạn hồi 1 máu.' },
  songsot: { n: 'Kẻ Sống Sót', f: 'N', hp: 10, ab: 'Thắng nếu bạn còn sống khi ván kết thúc.' },
  baothu: { n: 'Kẻ Báo Thù', f: 'N', hp: 12, ab: 'Thắng ngay khi tự tay gây tổng cộng 20 sát thương.' },
  thuongnhan: { n: 'Thương Nhân', f: 'N', hp: 11, ab: 'Thắng ngay khi có 4 trang bị trước mặt.' },
  hienmang: { n: 'Kẻ Hiến Mạng', f: 'N', hp: 8, ab: 'Thắng nếu bạn là người chết đầu tiên của ván.' }
};
export const WIN_TXT = {
  S: 'Thắng khi mọi Lính gác đã gục, hoặc khi 3 người Trung lập đã gục.',
  H: 'Thắng khi mọi người phe Bóng đã gục.',
  N: null
};
// số người mỗi phe theo số người chơi: [Bóng, Lính gác, Trung lập]
export const SPLIT = { 4: [2, 2, 0], 5: [2, 2, 1], 6: [2, 2, 2], 7: [2, 2, 3], 8: [3, 3, 2] };

// 6 khu, ghép đôi liền kề: (0,1) (2,3) (4,5). Tầm đánh = cùng khu hoặc khu ghép đôi.
export const AREAS = [
  { n: 'Thư viện cũ', d: 'Rút một thẻ Mật thư và đưa cho người bạn chọn.' },
  { n: 'Cổng hầm tối', d: 'Rút một thẻ từ bộ bất kỳ (Sáng, Tối hoặc Mật thư).' },
  { n: 'Nhà nguyện', d: 'Rút một thẻ Sáng.' },
  { n: 'Nghĩa địa', d: 'Rút một thẻ Tối.' },
  { n: 'Rừng sương', d: 'Gây 2 sát thương cho một người, hoặc hồi 1 máu cho một người (kể cả bạn).' },
  { n: 'Bàn thờ hoang', d: 'Lấy một trang bị của người khác.' }
];
export const areaOfRoll = s => s <= 3 ? 0 : s <= 5 ? 1 : s === 6 ? 2 : s === 8 ? 3 : s === 9 ? 4 : s === 10 ? 5 : -1;   // 7 = tự chọn khu
export const pairOf = p => p >> 1;
export const inRange = (a, b) => pairOf(a) === pairOf(b);

// Thẻ. Trang bị nằm trước mặt người nhận và có hiệu lực mãi.
export const EQUIP = {
  armor: { n: 'Giáp Bạc', d: 'Mỗi đòn tấn công vào bạn bớt 1 sát thương.' },
  amulet: { n: 'Bùa Hộ Mệnh', d: 'Miễn nhiễm sát thương từ thẻ (thẻ Tối, thẻ Mật thư).' },
  dagger: { n: 'Dao Găm', d: 'Đòn tấn công của bạn (nếu đã gây sát thương) thêm 1.' }
};
const DECK_W = ['potion', 'potion', 'potion', 'potion', 'armor', 'armor', 'amulet', 'amulet', 'light', 'light'];
const DECK_B = ['dagger', 'dagger', 'curse', 'curse', 'curse', 'rob', 'rob', 'blood', 'trap'];
const HER = {   // thẻ Mật thư: nếu điều kiện đúng với người nhận thì có hiệu lực, không thì "không có gì xảy ra"
  s1: { t: 'Nếu bạn thuộc phe Bóng: chịu 1 sát thương.', c: p => CHARS[p.ch].f === 'S', d: 1 },
  s2: { t: 'Nếu bạn thuộc phe Bóng: chịu 2 sát thương.', c: p => CHARS[p.ch].f === 'S', d: 2 },
  h1: { t: 'Nếu bạn thuộc phe Lính gác: chịu 1 sát thương.', c: p => CHARS[p.ch].f === 'H', d: 1 },
  h2: { t: 'Nếu bạn thuộc phe Lính gác: chịu 2 sát thương.', c: p => CHARS[p.ch].f === 'H', d: 2 },
  n1: { t: 'Nếu bạn thuộc phe Trung lập: chịu 1 sát thương.', c: p => CHARS[p.ch].f === 'N', d: 1 },
  n2: { t: 'Nếu bạn thuộc phe Trung lập: hồi 1 máu.', c: p => CHARS[p.ch].f === 'N', h: 1 },
  lo: { t: 'Nếu máu tối đa của bạn từ 9 trở xuống: hồi 1 máu.', c: p => CHARS[p.ch].hp <= 9, h: 1 },
  hi: { t: 'Nếu máu tối đa của bạn từ 12 trở lên: chịu 1 sát thương.', c: p => CHARS[p.ch].hp >= 12, d: 1 },
  s3: { t: 'Nếu bạn thuộc phe Bóng: hồi 1 máu.', c: p => CHARS[p.ch].f === 'S', h: 1 },
  h3: { t: 'Nếu bạn thuộc phe Lính gác: hồi 1 máu.', c: p => CHARS[p.ch].f === 'H', h: 1 }
};
const DECK_H = Object.keys(HER).concat(['s1', 'h1']);
export const CARD_NAME = { potion: 'Bình Thuốc', light: 'Ánh Sáng', curse: 'Lời Nguyền', rob: 'Cướp Đoạt', blood: 'Máu Lạnh', trap: 'Bẫy Độc', ...Object.fromEntries(Object.entries(EQUIP).map(([k, v]) => [k, v.n])) };
export const CARD_DESC = { potion: 'Hồi 2 máu cho một người.', light: 'Bạn hồi 1 máu, rồi gây 1 sát thương cho một người.', curse: 'Gây 2 sát thương cho một người.', rob: 'Lấy một trang bị của người khác.', blood: 'Bạn chịu 2 sát thương, rồi một người khác chịu 2.', trap: 'Mọi người khác chịu 1 sát thương.', ...Object.fromEntries(Object.entries(EQUIP).map(([k, v]) => [k, v.d])) };
export const herText = id => HER[id] ? HER[id].t : '';

const clone = o => JSON.parse(JSON.stringify(o));
const shuf = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const die = (rnd, n) => 1 + Math.floor(rnd() * n);

// ---- đọc từ Firebase: dựng lại mảng/trường bị mất ----
export function norm(r) {
  if (!r) return r;
  r.players = r.players || {};
  r.order = Array.isArray(r.order) ? r.order : Object.values(r.order || {});
  r.log = Array.isArray(r.log) ? r.log : Object.values(r.log || {});
  r.notes = Array.isArray(r.notes) ? r.notes : Object.values(r.notes || {});
  r.winners = Array.isArray(r.winners) ? r.winners : Object.values(r.winners || {});
  r.decks = r.decks || {};
  for (const k of ['w', 'b', 'h']) r.decks[k] = Array.isArray(r.decks[k]) ? r.decks[k] : Object.values(r.decks[k] || {});
  for (const p of Object.values(r.players)) p.eq = Array.isArray(p.eq) ? p.eq : Object.values(p.eq || {});
  if (r.pend) r.pend.opts = Array.isArray(r.pend.opts) ? r.pend.opts : Object.values(r.pend.opts || {});
  return r;
}

export function newRoom(host, name, now) {
  return { phase: 'lobby', host, players: { [host]: { name, t: now, bot: false } }, log: [], created: now };
}
export const alive = r => r.order.filter(id => r.players[id].alive);
const nm = (r, id) => r.players[id].name;
const say = (r, s) => { r.log.push(s); if (r.log.length > 80) r.log.splice(0, r.log.length - 80); };
export const maxHp = p => CHARS[p.ch].hp;
export const hpOf = p => Math.max(0, maxHp(p) - p.dmg);

export function startGame(room0, now, rnd = Math.random) {
  const r = clone(norm(room0));
  let ids = Object.keys(r.players).sort((a, b) => r.players[a].t - r.players[b].t);
  const BN = ['An', 'Bình', 'Chi', 'Dũng', 'Hà', 'Khoa', 'Lan', 'Minh'], used = ids.map(i => r.players[i].name);
  for (let i = 0; ids.length < MIN; i++) {   // thiếu người: thêm người máy cho đủ 4
    const name = '🤖 ' + (BN.find(x => !used.includes('🤖 ' + x)) || 'Bot' + i); used.push(name);
    let id = 'bot' + i; while (r.players[id]) id += 'x';
    r.players[id] = { name, t: now + i + 1, bot: true }; ids.push(id);
  }
  ids = ids.slice(0, MAX);
  const [ns, nh, nn] = SPLIT[ids.length];
  const pick = (f, k) => shuf(Object.keys(CHARS).filter(c => CHARS[c].f === f), rnd).slice(0, k);
  const chars = shuf(pick('S', ns).concat(pick('H', nh), pick('N', nn)), rnd);
  r.order = shuf(ids, rnd);
  const players = {};
  r.order.forEach((id, i) => { players[id] = { ...r.players[id], ch: chars[i], dmg: 0, pos: -1, alive: true, rev: false, eq: [], dealt: 0, used: false }; });
  r.players = players; r.phase = 'play'; r.turn = 0; r.step = 'start'; r.turnAt = now; r.firstDead = null; r.pend = null; r.winners = []; r.round = 1;
  r.decks = { w: shuf(DECK_W, rnd), b: shuf(DECK_B, rnd), h: shuf(DECK_H, rnd) };
  r.log = []; say(r, 'Ván bắt đầu. Mỗi người âm thầm nhận một thẻ nhân vật.');
  say(r, 'Lượt của ' + nm(r, r.order[0]) + '.');
  return r;
}

// ---- hiệu ứng ----
function kill(r, id, src) {
  const p = r.players[id]; p.alive = false; p.rev = true; p.pos = -1;
  if (r.firstDead == null) r.firstDead = id;
  say(r, `💀 ${p.name} đã gục. Thẻ lật ngửa: ${CHARS[p.ch].n} (${FACTION[CHARS[p.ch].f]}).`);
  if (src && src !== id && r.players[src].alive && p.eq.length) {   // kẻ hạ gục lấy một trang bị
    const e = p.eq.shift(); r.players[src].eq.push(e); say(r, `${nm(r, src)} lấy ${CARD_NAME[e]} của ${p.name}.`);
  }
  p.eq = [];
}
function dmg(r, to, n, src, kind) {
  const p = r.players[to]; if (!p || !p.alive || n <= 0) return 0;
  if (kind !== 'attack' && kind !== 'reflect' && p.eq.includes('amulet') && kind !== 'ability' && kind !== 'self') { say(r, `🧿 Bùa Hộ Mệnh của ${p.name} chặn sát thương.`); return 0; }
  if (kind === 'attack' && p.eq.includes('armor')) n = Math.max(0, n - 1);
  if (n <= 0) { say(r, `${p.name} không bị thương.`); return 0; }
  p.dmg += n;
  if (src && src !== to && r.players[src]) r.players[src].dealt += n;
  say(r, `${p.name} chịu ${n} sát thương (còn ${hpOf(p)}/${maxHp(p)}).`);
  if (p.dmg >= maxHp(p)) kill(r, to, src);
  return n;
}
function heal(r, to, n) {
  const p = r.players[to]; if (!p || !p.alive || n <= 0) return;
  const h = Math.min(n, p.dmg); p.dmg -= h;
  say(r, `${p.name} hồi ${h} máu (còn ${hpOf(p)}/${maxHp(p)}).`);
}
function attack(r, from, to, rnd) {
  const a = r.players[from], t = r.players[to];
  let x = die(rnd, 6), y = die(rnd, 4), d = Math.abs(x - y);
  if (d === 0 && a.ch === 'danu') { x = die(rnd, 6); y = die(rnd, 4); d = Math.abs(x - y); say(r, `${a.name} tung lại.`); }
  say(r, `🎲 ${a.name} tấn công ${t.name}: xúc xắc ${x} và ${y} → ${d} sát thương.`);
  if (d > 0 && a.eq.includes('dagger')) { d += 1; say(r, '🗡️ Dao Găm: thêm 1.'); }
  if (d >= 3 && t.ch === 'honma' && !t.used) { t.used = true; t.rev = true; say(r, `👻 ${t.name} lộ mặt (${CHARS[t.ch].n}) và né hoàn toàn đòn đó.`); return; }
  const got = dmg(r, to, d, from, 'attack');
  if (got > 0 && a.alive && a.ch === 'bongdem') { heal(r, from, 1); }
  if (got > 0 && t.alive && t.ch === 'soixam' && a.alive) dmg(r, from, 1, to, 'reflect');
}
const others = (r, id) => alive(r).filter(x => x !== id);
const optsOf = (r, ids, fn) => ids.map(i => ({ l: nm(r, i), a: fn(i) }));

function equip(r, id, card) { r.players[id].eq.push(card); say(r, `${nm(r, id)} nhận ${CARD_NAME[card]}.`); }
function drawFrom(r, deck, by, rnd) {
  if (!r.decks[deck].length) r.decks[deck] = shuf(deck === 'w' ? DECK_W : deck === 'b' ? DECK_B : DECK_H, rnd);
  const c = r.decks[deck].shift(), nmDeck = deck === 'w' ? 'thẻ Sáng' : deck === 'b' ? 'thẻ Tối' : 'thẻ Mật thư';
  const who = nm(r, by);
  if (deck === 'h') { say(r, `${who} rút một ${nmDeck}.`); r.pend = { by, p: `Thẻ Mật thư của bạn: “${HER[c].t}” Đưa thẻ cho ai?`, opts: others(r, by).map(i => ({ l: `Đưa thẻ cho ${nm(r, i)}`, a: { t: 'giveH', to: i, c } })) }; return; }
  say(r, `${who} rút ${nmDeck}: ${CARD_NAME[c]}.`);
  if (EQUIP[c]) { equip(r, by, c); return; }
  const VERB = { potion: 'Hồi 2 máu cho', light: 'Gây 1 sát thương cho', curse: 'Gây 2 sát thương cho', rob: 'Lấy trang bị của', blood: 'Gây 2 sát thương cho' };
  const opts = (ids, f) => { if (ids.length) r.pend = { by, p: `${CARD_NAME[c]}: ${CARD_DESC[c]} Chọn người nhận.`, opts: ids.map(i => ({ l: `${VERB[c]} ${nm(r, i)}${i === by ? ' (bạn)' : ''}${c === 'rob' ? ' (' + r.players[i].eq.map(e => CARD_NAME[e]).join(', ') + ')' : ''}`, a: f(i) })) }; };
  if (c === 'potion') opts(alive(r), i => ({ t: 'heal', to: i, n: 2 }));
  else if (c === 'light') { heal(r, by, 1); opts(others(r, by), i => ({ t: 'dmg', to: i, n: 1, k: 'card' })); }
  else if (c === 'curse') opts(others(r, by), i => ({ t: 'dmg', to: i, n: 2, k: 'card' }));
  else if (c === 'rob') { const l = others(r, by).filter(i => r.players[i].eq.length); if (l.length) opts(l, i => ({ t: 'steal', from: i })); else say(r, 'Không ai có trang bị để cướp.'); }
  else if (c === 'blood') { dmg(r, by, 2, null, 'self'); if (r.players[by].alive) opts(others(r, by), i => ({ t: 'dmg', to: i, n: 2, k: 'card' })); }
  else if (c === 'trap') { for (const i of others(r, by)) dmg(r, i, 1, by, 'card'); }
}
function hermit(r, by, to, c) {
  const p = r.players[to], h = HER[c];
  say(r, `${nm(r, by)} đưa thẻ Mật thư cho ${p.name}.`);
  if (h.c(p)) {
    say(r, `📜 Thẻ có hiệu lực với ${p.name}.`);
    if (h.d) dmg(r, to, h.d, null, 'hermit'); if (h.h) heal(r, to, h.h);
  } else say(r, 'Không có gì xảy ra.');
}
function resolve(r, a, by, rnd) {
  const p = r.players[by];
  if (a.t === 'move') { p.pos = a.to; say(r, `${p.name} chọn đi tới ${AREAS[a.to].n}.`); r.step = 'area'; }
  else if (a.t === 'draw') drawFrom(r, a.d, by, rnd);
  else if (a.t === 'giveH') hermit(r, by, a.to, a.c);
  else if (a.t === 'dmg') dmg(r, a.to, a.n, by, a.k || 'card');
  else if (a.t === 'heal') heal(r, a.to, a.n);
  else if (a.t === 'steal') { const f = r.players[a.from]; if (f.eq.length) { const e = f.eq.splice(Math.floor(rnd() * f.eq.length), 1)[0]; p.eq.push(e); say(r, `${p.name} lấy ${CARD_NAME[e]} của ${f.name}.`); } }
  else if (a.t === 'shot') { const x = die(rnd, 6); say(r, `🎯 ${p.name} (${CHARS[p.ch].n}) bắn ${nm(r, a.to)}: xúc xắc ${x}.`); dmg(r, a.to, x, by, 'ability'); }
  else if (a.t === 'woods') { /* chỉ đánh dấu, các lựa chọn nằm trong opts */ }
}
function useArea(r, by, rnd) {
  const pos = r.players[by].pos;
  if (pos === 0) drawFrom(r, 'h', by, rnd);
  else if (pos === 1) r.pend = { by, p: 'Cổng hầm tối: chọn bộ thẻ để rút một lá.', opts: [{ l: 'Thẻ Sáng (thường có lợi: hồi máu, giáp, bùa hộ mệnh…)', a: { t: 'draw', d: 'w' } }, { l: 'Thẻ Tối (thường gây hại: nguyền, cướp, bẫy, dao găm…)', a: { t: 'draw', d: 'b' } }, { l: 'Thẻ Mật thư (đưa cho một người để dò xem họ thuộc phe nào)', a: { t: 'draw', d: 'h' } }] };
  else if (pos === 2) drawFrom(r, 'w', by, rnd);
  else if (pos === 3) drawFrom(r, 'b', by, rnd);
  else if (pos === 4) {
    const all = alive(r);
    r.pend = { by, p: 'Rừng sương: chọn hiệu ứng', opts: others(r, by).map(i => ({ l: 'Gây 2 sát thương: ' + nm(r, i), a: { t: 'dmg', to: i, n: 2, k: 'card' } })).concat(all.map(i => ({ l: 'Hồi 1 máu: ' + nm(r, i) + (i === by ? ' (bạn)' : ''), a: { t: 'heal', to: i, n: 1 } }))) };
  } else if (pos === 5) {
    const l = others(r, by).filter(i => r.players[i].eq.length);
    if (l.length) r.pend = { by, p: 'Bàn thờ hoang: lấy một trang bị của một người khác (chọn người, trang bị lấy ngẫu nhiên).', opts: l.map(i => ({ l: `Lấy trang bị của ${nm(r, i)} (${r.players[i].eq.map(e => CARD_NAME[e]).join(', ')})`, a: { t: 'steal', from: i } })) }; else say(r, 'Không ai có trang bị để lấy.');
  }
}

// ---- thắng thua ----
export function winCheck(r, force = false) {
  const al = r.order.filter(id => r.players[id].alive), P = id => r.players[id], F = id => CHARS[P(id).ch].f;
  const hunters = r.order.filter(id => F(id) === 'H'), shadows = r.order.filter(id => F(id) === 'S');
  const deadN = r.order.filter(id => F(id) === 'N' && !P(id).alive).length;
  const shW = hunters.length > 0 && hunters.every(id => !P(id).alive) || deadN >= 3, huW = shadows.length > 0 && shadows.every(id => !P(id).alive);
  const bao = r.order.some(id => P(id).ch === 'baothu' && P(id).dealt >= 20), thu = r.order.some(id => P(id).ch === 'thuongnhan' && P(id).eq.length >= 4);
  if (!(shW || huW || bao || thu || force || al.length <= 1)) return false;
  r.winners = r.order.filter(id => {
    const c = P(id).ch, f = F(id);
    return (f === 'S' && shW) || (f === 'H' && huW) || (c === 'songsot' && P(id).alive) || (c === 'hienmang' && r.firstDead === id) || (c === 'baothu' && P(id).dealt >= 20) || (c === 'thuongnhan' && P(id).eq.length >= 4);
  });
  r.phase = 'end'; r.pend = null;
  for (const id of r.order) P(id).rev = true;
  say(r, '🏁 Ván kết thúc.');
  return true;
}
function endTurn(r, now) {
  const cur = r.order[r.turn], p = r.players[cur];
  if (p.alive && p.ch === 'yso') heal(r, cur, 1);
  if (winCheck(r)) return;
  let k = r.turn; do { k = (k + 1) % r.order.length; if (k === 0) r.round++; } while (!r.players[r.order[k]].alive);
  const newRound = r.round > (r.lastRound || 1); r.lastRound = r.round;
  r.turn = k; r.step = 'start'; r.turnAt = now; r.pend = null;
  if (newRound && r.round >= POISON_FROM) {   // Sương độc: chống ván kéo dài vô tận
    const n = r.round >= POISON_FROM2 ? 2 : 1; say(r, `☠️ Sương độc (vòng ${r.round}): mọi người chịu ${n} sát thương.`);
    for (const i of alive(r)) dmg(r, i, n, null, 'self');
    if (winCheck(r)) return;
    if (!r.players[r.order[r.turn]].alive) { endTurn(r, now); return; }
  }
  if (r.round > 120) { say(r, 'Ván quá dài, kết thúc hoà.'); winCheck(r, true); return; }
  say(r, 'Lượt của ' + nm(r, r.order[k]) + '.');
}
const after = (r, now) => {
  if (r.phase !== 'play' || winCheck(r)) return;
  if (!r.pend && !r.players[r.order[r.turn]].alive) { endTurn(r, now); return; }   // người đang chơi vừa gục giữa lượt
  if (!r.pend && r.step === 'resolving') r.step = 'attack';
};

export const rangeTargets = (r, id) => others(r, id).filter(i => inRange(r.players[id].pos, r.players[i].pos));

// ---- một lệnh của người chơi. Trả về { r, err } (r là bản mới) ----
export function apply(room0, c, now, rnd = Math.random) {
  const r = clone(norm(room0)), by = c.by;
  if (r.phase !== 'play') return { err: 'Ván chưa chạy.' };
  const cur = r.order[r.turn], p = r.players[by];
  if (!p || !p.alive || by !== cur) return { err: 'Chưa tới lượt bạn.' };
  if (r.pend) {
    if (c.k !== 'pick') return { err: 'Hãy chọn trước.' };
    const o = r.pend.opts[c.i]; if (!o) return { err: 'Lựa chọn không có.' };
    r.pend = null;
    if (o.a.t === 'giveH') {   // lời nhắn riêng kèm thẻ Mật thư: chỉ người nhận (và người gửi) thấy, không vào nhật ký công khai
      const t = String(c.note || '').replace(/\s+/g, ' ').trim().slice(0, 100);
      if (t) { r.notes = (r.notes || []).concat({ to: o.a.to, from: by, t, r: r.round }).slice(-30); say(r, '✉️ Thẻ có kèm lời nhắn riêng.'); }
    }
    resolve(r, o.a, by, rnd); if (!r.pend && r.step === 'move') r.step = 'area'; after(r, now); return { r };
  }
  if (c.k === 'roll' && r.step === 'start') {
    const x = die(rnd, 6), y = die(rnd, 4), s = x + y, a = areaOfRoll(s);
    say(r, `🎲 ${p.name} tung ${x} + ${y} = ${s}.`);
    if (a < 0) { r.step = 'move'; r.pend = { by, p: 'Bạn tung được 7: chọn một khu bất kỳ để đi tới (hiệu ứng khu dùng ở bước sau).', opts: AREAS.map((z, i) => ({ l: `Đi tới ${z.n}`, a: { t: 'move', to: i } })).filter((o, i) => i !== p.pos) }; }
    else if (a === p.pos) { say(r, `${p.name} ở nguyên ${AREAS[a].n}.`); r.step = 'area'; }
    else { p.pos = a; say(r, `${p.name} đi tới ${AREAS[a].n}.`); r.step = 'area'; }
    return { r };
  }
  if (c.k === 'ability' && r.step === 'start') {
    if (!CHARS[p.ch].act || p.used) return { err: 'Không dùng được.' };
    if (p.ch === 'linhgac') { p.used = true; p.rev = true; say(r, `✨ ${p.name} lộ mặt (${CHARS[p.ch].n}) và hồi 4 máu.`); heal(r, by, 4); }
    else if (p.ch === 'xathu') { p.used = true; p.rev = true; r.pend = { by, p: 'Bắn một người bất kỳ: tung 1 xúc xắc 6 mặt, bằng bao nhiêu thì người đó chịu bấy nhiêu sát thương.', opts: others(r, by).map(i => ({ l: `Bắn ${nm(r, i)}`, a: { t: 'shot', to: i } })) }; }
    after(r, now); return { r };
  }
  if (c.k === 'use' && r.step === 'area') { r.step = 'resolving'; useArea(r, by, rnd); after(r, now); return { r }; }
  if (c.k === 'skip' && r.step === 'area') { r.step = 'attack'; return { r }; }
  if (c.k === 'attack' && r.step === 'attack') {
    if (!rangeTargets(r, by).includes(c.to)) return { err: 'Ngoài tầm.' };
    attack(r, by, c.to, rnd); if (r.phase === 'play' && winCheck(r)) return { r };
    endTurn(r, now); return { r };
  }
  if (c.k === 'steal' && r.step === 'attack' && p.ch === 'tho') {
    if (!rangeTargets(r, by).includes(c.to) || !r.players[c.to].eq.length) return { err: 'Không cướp được.' };
    resolve(r, { t: 'steal', from: c.to }, by, rnd); if (winCheck(r)) return { r };
    endTurn(r, now); return { r };
  }
  if (c.k === 'end' && r.step === 'attack') { endTurn(r, now); return { r }; }
  return { err: 'Lệnh không hợp lệ lúc này.' };
}

// ---- người máy ----
const sideOf = (r, id) => CHARS[r.players[id].ch].f;
export function botCmd(r0, rnd = Math.random) {
  const r = norm(r0), by = r.order[r.turn], p = r.players[by], f = CHARS[p.ch].f;
  const enemy = id => { const q = r.players[id]; if (!q.rev && r.phase === 'play') return null; const g = CHARS[q.ch].f; return f === 'S' ? g === 'H' : f === 'H' ? g === 'S' : false; };
  const ally = id => { const q = r.players[id]; if (!q.rev) return false; return CHARS[q.ch].f === f && f !== 'N'; };
  const score = a => {
    if (a.t === 'move') return rnd();
    if (a.t === 'draw') return a.d === 'w' ? (p.dmg > 3 ? 3 : 1) + rnd() : a.d === 'b' ? 1.5 + rnd() : 1 + rnd();
    const T = a.to != null ? a.to : a.from;
    if (a.t === 'heal') return (T === by ? (p.dmg > 0 ? 2 + p.dmg / 3 : -1) : ally(T) ? 1 : -0.5) + rnd();
    if (a.t === 'giveH') return (ally(T) ? -3 : 0) + rnd();
    if (a.t === 'steal') return (ally(T) ? -3 : 1) + rnd();
    // sát thương: kẻ địch lộ mặt đáng đánh nhất, đồng minh lộ mặt thì tránh, người lạ thì vừa phải
    return (T === by ? -9 : enemy(T) === true ? 4 : ally(T) ? -6 : 1) + (hpOf(r.players[T]) <= (a.n || 3) ? 1.5 : 0) + rnd();
  };
  if (r.pend) { let b = 0, bs = -1e9; r.pend.opts.forEach((o, i) => { const s = score(o.a); if (s > bs) { bs = s; b = i; } }); return { k: 'pick', i: b, by }; }
  if (r.step === 'start') {
    if (p.ch === 'linhgac' && !p.used && p.dmg >= 4) return { k: 'ability', by };
    if (p.ch === 'xathu' && !p.used && rnd() < 0.5 && others(r, by).some(i => enemy(i) !== false && !ally(i))) return { k: 'ability', by };
    return { k: 'roll', by };
  }
  if (r.step === 'area') return { k: 'use', by };
  if (r.step === 'attack') {
    const t = rangeTargets(r, by).filter(i => !ally(i));
    if (p.ch === 'tho') { const s = t.filter(i => r.players[i].eq.length); if (s.length && rnd() < 0.6) return { k: 'steal', to: s[Math.floor(rnd() * s.length)], by }; }
    if (!t.length) return { k: 'end', by };
    let best = null, bs = -1e9;
    for (const i of t) { const s = (enemy(i) === true ? 5 : 1) + (hpOf(r.players[i]) <= 4 ? 1 : 0) + rnd(); if (s > bs) { bs = s; best = i; } }
    if (f === 'N' || enemy(best) !== true) { if (rnd() < 0.25) return { k: 'end', by }; }
    return { k: 'attack', to: best, by };
  }
  return { k: 'end', by };
}
export function isBotTurn(r, now, away = []) {   // away: người thật đã mất kết nối (không gửi nhịp tim), người máy chơi thay ngay
  if (r.phase !== 'play') return false;
  const id = r.order[r.turn], p = r.players[id];
  return !!p && (p.bot || away.includes(id) || now - (r.turnAt || 0) > TURN_MS);
}
