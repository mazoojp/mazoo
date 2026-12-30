// Luật chơi Ma sói. Không phụ thuộc trình duyệt hay Firebase,
// dùng chung cho bot quản trò (Node) và chế độ thử trong trang web.
//
// "Backend" B là đối tượng có: get(path), set(path, value), update({path: value}), watch(path, cb).

import { awardMasoi } from './wallet.js?v=7';
export const ROLE_NAME = { wolf: 'Sói', seer: 'Tiên tri', guard: 'Bảo vệ', witch: 'Phù thủy', hunter: 'Thợ săn', chief: 'Trưởng làng', vill: 'Dân làng', sister: 'Chị em', cupid: 'Cupid', knight: 'Hiệp sĩ', pup: 'Sói con', whitewolf: 'Sói trắng', alpha: 'Sói trùm', cursed: 'Sói nguyền', spirit: 'Tinh linh', halfwolf: 'Nửa người nửa sói', idiot: 'Thằng ngốc', tanner: 'Kẻ chán đời' };
// Vai thêm (chủ phòng bật ở phòng chờ, mặc định tắt hết). min = số người tối thiểu; take = số chỗ Dân bị thay; wolves = số Sói tối thiểu của ván (vai này thay một Sói).
export const EXTRA_ORDER = ['sister', 'halfwolf', 'cupid', 'knight', 'idiot', 'tanner', 'pup', 'whitewolf', 'alpha', 'cursed', 'spirit'];
export const EXTRA_ROLES = {
  sister: { min: 9, take: 2, icon: '👭', desc: 'Hai Dân biết rõ nhau là chị em, ở chung nhà nên nhắn riêng được với nhau cả ngày lẫn đêm, không có khả năng gì khác.' },
  halfwolf: { min: 8, take: 1, icon: '🌗', desc: 'Ban đầu là Dân. Bị Sói cắn thì không chết mà hóa thành Sói.' },
  cupid: { min: 9, take: 1, icon: '💘', desc: 'Đêm 1 ghép hai người thành cặp đôi, một người chết thì người kia chết theo. Ghép Dân với Sói thì hai người thành phe thứ ba.' },
  knight: { min: 10, take: 1, icon: '⚔️', desc: 'Bị Sói cắn chết thì một con Sói trong bầy (đã bỏ phiếu cắn mình) sẽ chết sau 2 đêm. Cả bầy Sói được báo rõ vì sao Sói đó chết.' },
  idiot: { min: 8, take: 1, icon: '🤪', desc: 'Là Dân. Bị cả làng treo cổ thì không chết mà lộ mặt là Thằng ngốc, nhưng từ đó mất quyền bỏ phiếu (vẫn được nói chuyện). Chỉ được tha một lần; bị Sói cắn hoặc bị treo lần nữa vẫn chết.' },
  tanner: { min: 7, take: 1, icon: '😵', desc: 'Chán đời, chỉ muốn chết. Chỉ thắng nếu bị cả làng treo cổ (kể cả hòa phiếu được Trưởng làng chọn hay Đêm Lễ Hội): khi đó ván kết thúc ngay và chỉ mình bạn thắng. Chết vì bất kỳ cách nào khác thì thua. Sống qua 6 đêm mà chưa chết thì bạn chán nản quá, tự treo cổ chết (không thắng). Với Tiên tri thì bạn không phải Sói.' },
  pup: { min: 7, wolves: 2, icon: '🐶', desc: 'Sói con chết (bất kỳ lý do gì) thì đêm sau bầy Sói được cắn 2 người.' },
  spirit: { min: 8, take: 1, icon: '👻', desc: 'Là Dân. Nếu bị Sói cắn chết, hoặc chết theo người yêu bị Sói cắn, đêm kế tiếp linh hồn bạn được báo MỘT LẦN vào chat làng xem ai đã cắn mình (hoặc cắn người yêu mình), nhưng chỉ thấy đúng một con Sói trong số những con đã cắn.' },
  alpha: { min: 7, wolves: 2, icon: '👑', desc: 'Sói đầu đàn, giấu mặt rất kỹ: Tiên tri soi lần đầu thấy “không phải Sói”, phải soi lần thứ hai mới lộ.' },
  cursed: { min: 8, wolves: 2, icon: '🌑', desc: 'Sói nguyền: sau khi bầy Sói chọn người cắn, bạn được quyết định (một lần duy nhất cả ván) có nguyền người vừa bị cắn hay không. Nguyền thì người đó không chết mà hóa thành Sói, bỏ vai cũ. Bị Bảo vệ hoặc Phù thủy cứu thì lời nguyền hỏng.' },
  whitewolf: { min: 10, wolves: 3, icon: '🤍', desc: 'Chơi cùng bầy Sói nhưng thắng một mình. Từ đêm 3, cách một đêm được cắn trộm một Sói. Thắng khi sống sót cuối cùng.' },
};
export const MAX_EXTRA_VILL_LEFT = 0;   // vai thêm chỉ thay vào chỗ Dân thường; sau khi thêm phải còn ít nhất chừng này Dân thường (0 = được dùng hết)
export const wolvesFor = n => n <= 5 ? 1 : n <= 9 ? 2 : n <= 12 ? 3 : n <= 16 ? 4 : 5;   // 17/12/2026 (chủ web): 9 người cũng 2 Sói (trước 3)
/* 17/12/2026 (chủ web): 8–10 người thì BỚT vai chức năng mặc định (trước đây 8 người đã có Tiên tri, Bảo vệ, Trưởng làng, Phù thủy ⇒ Sói qua 1–3 đêm là lộ hết chức năng, ván kết thúc quá nhanh). Giờ: 6 người Tiên tri + Bảo vệ; 7 thêm Trưởng làng; 8–9 chỉ Tiên tri + Bảo vệ; 10 thêm Phù thủy; từ 11 đủ bộ Tiên tri, Bảo vệ, Trưởng làng, Phù thủy, Thợ săn (từ 11). */
export const specialsFor = n => { const a = ['seer']; if (n >= 6) a.push('guard'); if (n === 7) a.push('chief'); if (n === 10) a.push('witch'); if (n >= 11) a.push('chief', 'witch', 'hunter'); return a; };
// Xét các vai thêm chủ phòng chọn với n người chơi -> { ok: [vai dùng được], bad: { vai: lý do } }
export function rolePlan(n, picks) {
  const want = EXTRA_ORDER.filter(k => (picks || []).includes(k)), ok = [], bad = {};
  const wolves = wolvesFor(n);
  let vill = n - wolves - specialsFor(n).length, plain = wolves;
  for (const k of want) {
    const d = EXTRA_ROLES[k], nm = ROLE_NAME[k];
    if (n < d.min) { bad[k] = `${nm} cần ít nhất ${d.min} người (phòng đang có ${n}).`; continue; }
    if (d.take) { if (vill - d.take < MAX_EXTRA_VILL_LEFT) { bad[k] = `${nm}: không còn đủ chỗ Dân để thay (đã có các vai thêm khác chiếm hết).`; continue; } vill -= d.take; }
    else { if (wolves < d.wolves || plain < 2) { bad[k] = `${nm} cần ván có ít nhất ${d.wolves} Sói và còn Sói thường.`; continue; } plain--; }
    ok.push(k);
  }
  return { ok, bad };
}
export const startBlock = room => {   // lý do chưa bắt đầu được (vai thêm chủ phòng chọn chưa đủ điều kiện), hoặc ''
  const n = Object.keys((room && room.players) || {}).length, bad = Object.values(rolePlan(n, extraPicks(room)).bad);
  return bad.length ? bad.join(' ') : '';
};
export const extraPicks = room => EXTRA_ORDER.filter(k => room && room.extraRoles && room.extraRoles[k]);   // các vai thêm chủ phòng đã bật
// Bầy Sói (cùng cắn ban đêm): Sói, Sói con, Sói trắng, và Nửa người nửa sói đã hóa Sói
export const isWolfRole = r => r === 'wolf' || r === 'pup' || r === 'whitewolf' || r === 'alpha' || r === 'cursed';
export const inPack = (room, id) => !!room && (isWolfRole((room.roles || {})[id]) || !!(room.turned || {})[id]);
// Tiên tri soi người này có thấy “LÀ SÓI” không: Sói trùm lần soi đầu hiện “không phải Sói”, từ lần thứ hai mới lộ (room.alphaSeen ghi người nào đã bị soi một lần)
export const seerSeesWolf = (room, id) => inPack(room, id) && !((room.roles || {})[id] === 'alpha' && !(room.alphaSeen || {})[id]);
// Tinh linh (đã chết vì Sói cắn) còn một lần báo vào chat làng ở đêm sau: room.spirit = { id, w: Sói được lộ, r: đêm chết }
export const spiritReady = room => !!room && !!room.spirit && !room.spiritUsed && room.phase === 'night' && room.round > room.spirit.r && !!(room.players || {})[room.spirit.id] && !room.players[room.spirit.id].alive;
export const curseLeft = room => !!room && !room.curseUsed;   // Sói nguyền còn lời nguyền (một lần cả ván)
// Đêm nay Sói nguyền phải quyết định có nguyền người vừa bị cắn hay không (sau khi bầy Sói chốt mục tiêu); trả về mã Sói nguyền hoặc null
export const cursePending = room => {
  const pl = (room && room.players) || {}, n = (room && room.night) || {}, roles = (room && room.roles) || {};
  if (!room || room.phase !== 'night' || !curseLeft(room) || n.cu || !n.target || n.target === 'none' || !pl[n.target] || !pl[n.target].alive) return null;
  if (room.event && room.event.k === 'blood' && room.event.r === room.round) return null;
  return Object.keys(pl).find(id => pl[id].alive && roles[id] === 'cursed') || null;
};
export const coupleOf = room => room && room.couple && room.couple.a && room.couple.b && room.couple.a !== room.couple.b ? [room.couple.a, room.couple.b] : null;
export const canVote = (room, id) => !!room && !((room.idiot || {})[id]);   // Thằng ngốc đã lộ mặt thì mất quyền bỏ phiếu
export const votersOf = room => aliveIds(room).filter(id => canVote(room, id));
export const wwAllowed = room => {   // đêm nay Sói trắng có quyền cắn trộm một Sói: từ đêm 3, cách một đêm, và còn Sói khác để cắn
  const roles = room.roles || {}, al = aliveIds(room), r = room.round;
  const noVill = !al.some(id => !inPack(room, id));   // chỉ còn bầy Sói với nhau: đêm nào Sói trắng cũng được cắn (để ván không bị kẹt)
  return r >= 3 && ((r - 3) % 2 === 0 || noVill) && al.some(id => roles[id] === 'whitewolf') && al.some(id => inPack(room, id) && roles[id] !== 'whitewolf');
};
export const KNIGHT_DELAY = 2;   // số đêm từ lúc Hiệp sĩ bị cắn chết đến lúc Sói trúng kiếm độc chết
export const LOVE_CHAT = 15;   // giây cặp đôi được nói chuyện riêng sau khi Cupid ghép (đêm 1)
export const GUARD_WAIT = 8;   // giây tối đa Phù thủy phải chờ Bảo vệ chọn (sau khi Sói chốt); quá hạn thì coi như Bảo vệ chưa kịp chọn, Phù thủy được quyết định luôn (sửa lỗi 16/12/2026: Bảo vệ treo máy làm Phù thủy bị cắn chết mà không kịp dùng thuốc)
export const WITCH_EXTRA = 15;   // giây cộng thêm cho Phù thủy khi Sói đã chốt mục tiêu
export const VOTE_GRACE = 6000;
export const HIDE_ROLES = true;   // luôn giữ kín vai người chết đến hết ván (không còn chế độ lộ vai)   // mọi người đã bỏ phiếu xong vẫn chờ thêm ngần này ms kể từ lá phiếu cuối (để kịp đổi phiếu/cản), hết giờ thì chốt sớm
export const DUR = { night: 30, day: 120, vote: 60, hunter: 20, tie: 10 };   // giây (mặc định)
export const DAY_OPTIONS = [60, 120, 180, 300, 600];   // thời gian thảo luận ban ngày mà chủ phòng được chọn (giây), lưu ở room.dayTime
export const NIGHT_OPTIONS = [20, 30, 45, 60, 90];   // thời gian ban đêm (cả Sói chọn mục tiêu) mà chủ phòng được chọn, lưu ở room.nightTime
export const durOf = (room, ph) => ph === 'day' && DAY_OPTIONS.includes(room && room.dayTime) ? room.dayTime : ph === 'night' && NIGHT_OPTIONS.includes(room && room.nightTime) ? room.nightTime : DUR[ph];
export const MIN = 4, MAX = 20;
export const CAP_OPTIONS = [12, 15, 20];   // chủ phòng chọn số người chơi tối đa của phòng (mặc định 20)
export const capOf = room => room && CAP_OPTIONS.includes(room.maxPlayers) ? room.maxPlayers : MAX;
export const AGAIN_LOCK = 8;   // giây: hết ván phải chờ chừng này mới bấm được "Chơi ván mới" (để mọi người kịp xem kết quả, không bị một người bấm kéo cả phòng về phòng chờ)
export const LOBBY_WAIT = 60;   // giây: thiếu người mà không ai vào thêm thì tự thêm người máy
export const BOT_NAMES = ['Mít', 'Bơ', 'Na', 'Ổi', 'Xoài', 'Cam', 'Dừa', 'Lê', 'Mận', 'Nho', 'Khế', 'Sấu'];

// Thời điểm phòng chờ sẽ tự thêm người máy và bắt đầu, hoặc null nếu chưa đủ điều kiện:
// còn thiếu người (dưới MIN), có ít nhất 1 người thật và mọi người thật đều đã Sẵn sàng.
export function lobbyFillAt(room) {
  const pl = room && room.players ? room.players : {}, ids = Object.keys(pl);
  const humans = ids.filter(id => !pl[id].bot);
  if (!humans.length || ids.length >= MIN || !humans.every(id => pl[id].ready)) return null;
  return Math.max(...ids.map(id => Math.max(pl[id].t || 0, pl[id].readyAt || 0))) + LOBBY_WAIT * 1000;
}

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export const PREV_WOLF_W = 0.25;   // người ván trước làm Sói: sức nặng khi bốc vai Sói chỉ còn 1/4 (giảm chứ không cắt); và dù có bấm "Muốn làm Sói" cũng KHÔNG được ưu tiên (xem assignRoles)
export const TANNER_TURN_NIGHT = 6;   // Kẻ chán đời còn sống sau chừng này đêm thì tự treo cổ chết
export const REPEAT_W = 0.9;
export const repeatWVill = n => n <= 12 ? 0.8 : n <= 16 ? 0.65 : n <= 18 ? 0.6 : 0.5;   // Dân đông thì phải lọc mạnh hơn mới giảm lặp được ~10% (đã đo bằng mô phỏng)   // người vừa giữ vai nào ván trước thì xác suất lại nhận đúng vai đó giảm 10% (vai thường: ngược lại, dễ được chia chức năng hơn ~11%); riêng Sói có luật riêng (PREV_WOLF_W)
export function assignRoles(ids, extras = [], want = [], prev = [], prevRoles = {}) {
  const n = ids.length, wolves = wolvesFor(n);
  const roles = Array(wolves).fill('wolf'); roles.push(...specialsFor(n));   // đông người thì thêm Phù thủy (từ 8), Thợ săn (từ 10)
  while (roles.length < n) roles.push('vill');
  for (const k of rolePlan(n, extras).ok) {   // vai thêm: thay Dân (hoặc thay một Sói)
    const d = EXTRA_ROLES[k];
    if (d.take) for (let i = 0; i < d.take; i++) roles[roles.lastIndexOf('vill')] = k === 'sister' ? 'sister' : k;
    else roles[roles.lastIndexOf('wolf')] = k;
  }
  // chọn người làm Sói (vai 'wolf' thường): người bấm "Muốn làm Sói" được ưu tiên, bốc ngẫu nhiên có trọng số; người ván trước làm Sói có trọng số thấp hơn (PREV_WOLF_W)
  const W = roles.filter(r => r === 'wolf').length, others = roles.filter(r => r !== 'wolf');
  const wt = id => prev.includes(id) ? PREV_WOLF_W : 1;
  const draw = (pool, k) => { const p = [...pool], got = []; while (got.length < k && p.length) { let t = p.reduce((s, id) => s + wt(id), 0) * Math.random(), i = 0; for (; i < p.length - 1; i++) { t -= wt(p[i]); if (t < 0) break; } got.push(p.splice(i, 1)[0]); } return got; };
  const wanters = ids.filter(id => want.includes(id) && !prev.includes(id)), wolfIds = draw(wanters, W);   // người vừa làm Sói ván trước bấm ưu tiên cũng không được ưu tiên nữa: chỉ bốc ngẫu nhiên như người thường (trọng số thấp)
  wolfIds.push(...draw(ids.filter(id => !wolfIds.includes(id)), W - wolfIds.length));
  const out = {}; wolfIds.forEach(id => out[id] = 'wolf');
  // các vai còn lại (chức năng + Dân): bốc ngẫu nhiên đều, rồi "lọc lặp vai": mỗi người nhận lại đúng vai ván trước thì lượt bốc bị giữ lại với xác suất REPEAT_W (chức năng) hoặc REPEAT_W_VILL (Dân); không đạt thì bốc lại (tối đa 40 lần). Cách này giảm lặp vai cỡ 10% ở MỌI cỡ phòng, kể cả Dân là số đông
  const pr = prevRoles || {};
  const dealRest = () => { const o = { ...out }, bag = shuffle([...others]); ids.filter(id => !o[id]).forEach(id => { o[id] = bag.pop(); }); return o; };
  const keep = o => ids.reduce((p, id) => o[id] !== 'wolf' && pr[id] && o[id] === pr[id] ? p * (o[id] === 'vill' ? repeatWVill(ids.length) : REPEAT_W) : p, 1);
  let best = dealRest();
  for (let k = 0; k < 40; k++) { if (Math.random() < keep(best)) break; best = dealRest(); }
  Object.assign(out, best);
  return out;
}
export function tally(votes, weight = () => 1) {   // weight(người bỏ phiếu) = số phiếu của người đó (Trưởng làng được 2)
  const c = {}; Object.entries(votes || {}).forEach(([voter, t]) => { if (t) c[t] = (c[t] || 0) + weight(voter); });
  const max = Math.max(0, ...Object.values(c));
  return { top: Object.keys(c).filter(k => c[k] === max), max };
}
/* ---------- Thành tích: mỗi ván kết thúc ghi một bản ghi meta/wg/<mã phòng>_<giờ> (ghi lặp lại vẫn cùng nội dung), bảng xếp hạng cộng dồn từ các bản ghi ---------- */
export const scoreKey = n => String(n || '').normalize('NFC').toLowerCase().trim().replace(/\s+/g, '_').replace(/[.$#\[\]\/]/g, '_').slice(0, 40);
const winKey = win => { const w = String(win); return w.startsWith('Kẻ chán đời') ? 'tanner' : w.startsWith('Dân') ? 'vill' : w.startsWith('Cặp đôi') ? 'love' : w.startsWith('Sói trắng') ? 'white' : 'wolf'; };
export function sideOf(room, id) {   // phe của người này khi ván kết thúc: vill | wolf | love (cặp đôi khác phe) | white | tanner (Kẻ chán đời, thắng một mình khi bị treo cổ)
  if ((room.roles || {})[id] === 'tanner') return 'tanner';
  const c = coupleOf(room);
  if (c && c.includes(id) && inPack(room, c[0]) !== inPack(room, c[1])) return 'love';
  if ((room.roles || {})[id] === 'whitewolf') return room.winSide === 'wolf' && room.players && room.players[id] && room.players[id].alive ? 'wolf' : 'white';   // Sói trắng còn sống lúc bầy Sói thắng: tính thắng cùng phe Sói
  return inPack(room, id) ? 'wolf' : 'vill';
}
/* ---------- Tổng kết ván: danh sách người chơi (vai, sống/chết, lý do chết, cặp đôi, hóa Sói, Thằng ngốc), dùng cho phòng chờ ván sau và cho "5 ván gần nhất" ở trang chủ ---------- */
export const summaryPlayers = room => Object.entries(room.players || {}).filter(([id]) => (room.roles || {})[id]).sort((a, b) => (a[1].t || 0) - (b[1].t || 0)).map(([id, p]) => ({ n: p.name, r: (room.roles || {})[id] || null, a: !!p.alive, ...((room.why || {})[id] ? { w: room.why[id] } : {}), ...(p.bot ? { bot: true } : {}), ...(((coupleOf(room) || []).includes(id)) ? { cp: 1 } : {}), ...((room.turned || {})[id] ? { tn: 1 } : {}), ...((room.bloodTurn || {})[id] ? { bl: room.bloodTurn[id] } : {}), ...((room.curseTurn || {})[id] ? { cu: room.curseTurn[id] } : {}), ...((room.idiot || {})[id] ? { ig: 1 } : {}), ...((room.tannerTurn || {})[id] ? { tt: room.tannerTurn[id] } : {}) }));   // tt: từng là Kẻ chán đời, hóa Thằng ngốc đêm đó; cp: cặp đôi, tn: hóa Sói (Nửa người nửa sói), bl: hóa Sói đêm Trăng Máu, ig: Thằng ngốc đã lộ mặt
export function applyUpdate(room, u) {   // áp một bản cập nhật kiểu { 'a/b/c': giá_trị, 'x': null } lên bản sao của phòng
  const o = JSON.parse(JSON.stringify(room || {}));
  for (const [path, v] of Object.entries(u || {})) {
    const ks = path.split('/'); let c = o;
    for (let i = 0; i < ks.length - 1; i++) { if (c[ks[i]] == null || typeof c[ks[i]] !== 'object') c[ks[i]] = {}; c = c[ks[i]]; }
    if (v === null || v === undefined) delete c[ks[ks.length - 1]]; else c[ks[ks.length - 1]] = v;
  }
  return o;
}
export const gameKey = (now, code) => now.toString(36).padStart(9, '0') + '_' + code;   // khóa sắp theo thời gian để lấy "5 ván gần nhất"
export function fullGameRecord(room, u, code, now) {   // bản ghi đầy đủ một ván vừa kết thúc (lưu ở meta/games/<khóa>, hiện ở trang chủ)
  const f = applyUpdate(room, u); if (!f.winner) return null;
  const p = summaryPlayers(f); if (!p.length) return null;
  return { t: now, c: String(code || ''), w: String(f.winner), round: f.round || 0, p, log: f.log || {}, ...(f.hist ? { hist: f.hist } : {}) };
}
const withStat = (room, u) => ({ ...room, stat: applyUpdate(room, u).stat || null });   // gộp thống kê vừa ghi trong lượt cuối vào phòng trước khi lập bản ghi
export function gameRecord(room0, win, now) {
  const room = { ...room0, winSide: winKey(win) };   // chỉ tính người thật, và ván phải có từ 2 người thật trở lên (chơi với người máy một mình không tính)
  const p = {}; let humans = 0;
  for (const [id, pl] of Object.entries(room.players || {})) {
    const r = (room.roles || {})[id]; if (pl.bot || !r) continue;
    humans++; const st = room.stat || {}, sb = (st.b || {})[id], sbt = (st.bt || {})[id], shg = (st.hg || {})[id], sgs = (st.gs || {})[id], sws = (st.ws || {})[id], ssf = (st.sf || {})[id], shs = (st.hs || {})[id], sig = (room.idiot || {})[id];   // thống kê cho tượng vinh danh: b = số người cắn chết, bt = bị Sói cắn chết, hg = bị treo cổ oan
    p[scoreKey(pl.name) || id] = { n: pl.name, r, s: sideOf(room, id), ...(sb ? { b: sb } : {}), ...(sbt ? { bt: sbt } : {}), ...(shg ? { hg: shg } : {}), ...(sgs ? { gs: sgs } : {}), ...(sws ? { ws: sws } : {}), ...(ssf ? { sf: ssf } : {}), ...(shs ? { hs: shs } : {}), ...(sig ? { ig: 1 } : {}), ...(((coupleOf(room) || []).includes(id)) ? { cp: 1, ...(() => { const c = coupleOf(room), o = c[0] === id ? c[1] : c[0], po = (room.players || {})[o]; return po && !po.bot ? { cq: scoreKey(po.name) || o } : {}; })() } : {}) };
  }
  return humans >= 2 ? { t: now, w: winKey(win), p } : null;
}
export function pairTally(recs) {   // cặp đôi (hai người thật cùng nằm trong một cặp đôi) thắng nhiều ván nhất; recs: mảng bản ghi meta/wg sắp theo thời gian; at = giờ ván thắng gần nhất (để phân hòa: ai đạt sớm hơn)
  const T = {}, side = (x, rec) => x.s || (x.r === 'wolf' ? 'wolf' : 'vill');
  for (const rec of recs || []) {
    if (!rec || !rec.p) continue;
    for (const [k, x] of Object.entries(rec.p)) {
      if (!x.cq || k > x.cq) continue;   // mỗi cặp đếm một lần
      const y = rec.p[x.cq]; if (!y || y.cq !== k) continue;
      const a = T[k + '|' + x.cq] || (T[k + '|' + x.cq] = { key: k + '|' + x.cq, name: '', w: 0, games: 0, at: 0 });
      a.name = x.n + ' & ' + y.n; a.games++;
      if (side(x, rec) === rec.w && side(y, rec) === rec.w) { a.w++; a.at = rec.t || 0; }   // cả hai cùng thắng
    }
  }
  return Object.values(T);
}
export function tallyScores(wg) {   // -> mảng xếp hạng: nhiều ván thắng nhất đứng đầu, bằng nhau thì ai chơi nhiều hơn xếp trên
  const T = {};
  for (const rec of Object.values(wg || {})) {
    if (!rec || !rec.p) continue;
    for (const [k, x] of Object.entries(rec.p)) {
      const a = T[k] || (T[k] = { key: k, name: x.n, games: 0, win: 0, loss: 0, b: 0, bt: 0, hg: 0, gs: 0, ws: 0, sf: 0, hs: 0, ig: 0, cp: 0, wolfWin: 0, rw: {}, ...Object.fromEntries(Object.keys(ROLE_NAME).map(role => [role, 0])) });   // đếm đủ mọi vai, kể cả vai thêm
      a.name = x.n; a.games++; if (a[x.r] != null) a[x.r]++; a.b += x.b || 0; a.bt += x.bt || 0; a.hg += x.hg || 0; a.gs += x.gs || 0; a.ws += x.ws || 0; a.sf += x.sf || 0; a.hs += x.hs || 0; a.ig += x.ig || 0; a.cp += x.cp || 0;
      if ((x.s || (x.r === 'wolf' ? 'wolf' : 'vill')) === 'wolf' && rec.w === 'wolf') a.wolfWin++;   // thắng với tư cách Sói (cho tượng vinh danh)
      if ((x.s || (x.r === 'wolf' ? 'wolf' : 'vill')) === rec.w) { a.win++; if (x.r) a.rw[x.r] = (a.rw[x.r] || 0) + 1; } else a.loss++;   // rw: số ván thắng theo từng vai (cho tượng của từng chức năng)   // bản ghi cũ chưa có phe (s): Sói là phe Sói, còn lại là phe Dân
    }
  }
  return Object.values(T).sort((a, b) => b.win - a.win || b.games - a.games || String(a.name).localeCompare(String(b.name)));
}
export function winnerOf(players, roles, deadId, ctx = {}) {   // deadId: một người hoặc một mảng người vừa chết (chưa kịp ghi alive=false); ctx: { turned, couple: [a, b] } của vai thêm
  const gone = Array.isArray(deadId) ? deadId : [deadId], turned = ctx.turned || {};
  const alive = Object.keys(players).filter(id => players[id].alive && !gone.includes(id));
  const pack = id => isWolfRole(roles[id]) || !!turned[id];
  const c = ctx.couple, lov = c && pack(c[0]) !== pack(c[1]) && c.every(id => alive.includes(id)) ? c : [];   // cặp đôi khác phe: phe thứ ba
  const rest = alive.filter(id => !lov.includes(id));
  const W = rest.filter(id => roles[id] === 'whitewolf').length, wolves = rest.filter(id => pack(id) && roles[id] !== 'whitewolf').length, others = rest.length - W - wolves;
  if (lov.length && alive.length === 2) return 'Cặp đôi thắng! Hai người yêu nhau sống sót đến cuối cùng.';
  if (W && alive.length === 1) return 'Sói trắng thắng! Một mình sống sót đến cuối cùng.';
  if (!lov.length && W && wolves && wolves + W >= others) return 'Sói thắng! Bầy Sói (cả Sói trắng) đã bằng hoặc hơn dân.';   // Sói trắng còn sống cùng Sói thường thì cùng thắng, không bị tính thua
  if (!lov.length && !W) {
    if (wolves === 0) return 'Dân làng thắng! Đã diệt hết Sói.';
    if (wolves >= others) return 'Sói thắng! Số Sói đã bằng hoặc hơn dân.';
  }
  return null;
}
const ctxOf = (room, over = {}) => ({ turned: over.turned || room.turned || {}, couple: over.couple || coupleOf(room) });
// Người yêu chết theo: trả về danh sách chết đầy đủ và những người chết theo
function withCouple(room, deaths, couple) {
  const c = couple || coupleOf(room), out = [...deaths], chain = [];
  if (c) for (const [a, b] of [[c[0], c[1]], [c[1], c[0]]]) if (out.includes(a) && !out.includes(b) && room.players[b] && room.players[b].alive) { out.push(b); chain.push(b); }
  return { deaths: out, chain };
}
const aliveIds = room => Object.keys(room.players || {}).filter(id => room.players[id].alive);

/* ---------- Kế hoạch bước tiếp theo của một phòng ----------
   Trả về { u } với u là các khóa cập nhật tương đối so với rooms/<mã>/, hoặc null nếu chưa cần làm gì.
   Mọi giá trị là tuyệt đối (không tăng dần), nên chạy lặp hai lần vẫn ra cùng kết quả. */
// Lần cuối người này còn sống. Bot ghi lại GIỜ CỦA BOT lúc nó thấy nhịp tim đổi giá trị (room.seenAt) nên đồng hồ điện thoại lệch bao nhiêu cũng không sao;
// nơi nào không có seenAt (máy chủ phòng tự chạy luật) thì dùng giờ ghi trong nhịp tim như cũ.
const lastAlive = (room, id) => (room.seenAt && room.seenAt[id]) || (room.seen || {})[id] || (room.players[id] || {}).t || 0;
// Nhịp tim bot được ghi lùi về TƯƠNG LAI chừng này: máy cũ (chưa tải lại trang) có đồng hồ nhanh hơn thật dưới ~1,5 phút vẫn thấy bot "đang sống",
// nên không tự chạy luật rồi xóa nhầm người chơi. Máy mới trừ lại hằng số này nên vẫn nhận ra bot chết sau 20 giây.
export const BEAT_AHEAD = 90000;
export const LOBBY_IDLE_MS = 10000;   // phòng chờ: 10 giây không có nhịp tim thì coi là đã thoát (máy gửi nhịp mỗi 3 giây; bị xóa nhầm thì tự vào lại)
// Giữa ván (đêm/ngày/bỏ phiếu) không ai bị xóa khỏi danh sách người chơi (thoát giữa ván chỉ là offline). Nếu danh sách bị mất người
// (máy khách lỗi/ngủ rồi ghi đè bằng dữ liệu cũ...) thì khôi phục từ bản sao `roster` ghi lúc bắt đầu ván.
export function restorePlan(room) {
  if (!room || !room.roster || !room.roles || !['night', 'day', 'vote', 'hunter'].includes(room.phase)) return null;
  const pl = room.players || {}, dead = room.dead || {}, u = {};
  for (const id of Object.keys(room.roles)) {
    const r = room.roster[id]; if (!r || pl[id]) continue;
    u['players/' + id] = { name: r.name, alive: !dead[id], t: r.t || 0, ...(r.bot ? { bot: true, ready: true } : {}) };
  }
  return Object.keys(u).length ? { u } : null;
}
const lastSpecAlive = (room, id) => (room.seenAt && room.seenAt[id]) || (room.seen || {})[id] || ((room.spectators || {})[id] || {}).t || 0;
export const SPEC_IDLE_MS = 10 * 60 * 1000;   // khán giả im (không còn nhịp tim) quá chừng này thì bị dọn khỏi danh sách
export function planStep(room, now) {
  if (!room) return null;
  const rs = restorePlan(room); if (rs) return rs;
  const staleSp = Object.keys(room.spectators || {}).filter(id => now - lastSpecAlive(room, id) > SPEC_IDLE_MS);
  if (staleSp.length) { const u = {}; staleSp.forEach(id => { u['spectators/' + id] = null; u['seen/' + id] = null; }); return { u }; }
  if (!room.players) {   // phòng không còn người chơi nào (ai cũng đã thoát) nhưng còn khán giả: vẫn cho khán giả bấm “Vào chơi”
    const c = room.cmd;
    if (c && c.type === 'play' && (room.phase === 'lobby' || room.phase === 'end')) return { u: switchPlan(room, c, now) };
    return null;
  }

  // 1) Lệnh do người chơi gửi (bắt đầu / ván mới)
  if (room.cmd) {
    const c = room.cmd, ids = Object.keys(room.players);
    if (c.type === 'start' && room.phase === 'lobby' && ids.length >= MIN && ids.length <= MAX && (c.by === room.host || !room.players[room.host])) return startBlock(room) ? { u: { cmd: null } } : startPlan(room, ids, now);   // vai thêm chưa đủ điều kiện: không bắt đầu
    if (c.type === 'again' && room.phase === 'end') return room.endedAt && now - room.endedAt < AGAIN_LOCK * 1000 ? { u: { cmd: null } } : againPlan(room);
    if (c.type === 'kick') {   // chủ phòng mời người chơi chưa sẵn sàng ra khỏi phòng chờ
      const t = room.players[c.target], u = { cmd: null };
      if (room.phase === 'lobby' && c.by === room.host && c.target !== room.host && t && !t.bot && !t.ready) {
        u['players/' + c.target] = null; u['seen/' + c.target] = null; u['ready/' + c.target] = null; u['kicked/' + c.target] = { name: t.name, t: now };
      }
      return { u };
    }
    if ((c.type === 'spec' || c.type === 'play') && (room.phase === 'lobby' || room.phase === 'end')) return { u: switchPlan(room, c, now) };   // xuống khán đài / lên chơi: xử lý tại đây để không bị đua với lúc bắt đầu ván
    return { u: { cmd: null } };   // lệnh không hợp lệ: bỏ
  }

  // 2) Phòng chờ: đủ người và tất cả đã bấm "Sẵn sàng" thì tự bắt đầu
  if (room.phase === 'lobby') {
    // Người đã thoát (quá LOBBY_IDLE_MS không có nhịp tim) thì bị xóa khỏi danh sách phòng chờ
    const stale = Object.keys(room.players).filter(id => { const p = room.players[id]; return !p.bot && (!p.name || now - lastAlive(room, id) > LOBBY_IDLE_MS); });   // không tên = nút rác do bấm Sẵn sàng sau khi bị xóa
    const keep = Object.keys(room.players).filter(id => !stale.includes(id));
    if (stale.length && keep.some(id => !room.players[id].bot)) {
      const u = {};
      stale.forEach(id => { u['players/' + id] = null; u['seen/' + id] = null; });
      if (stale.includes(room.host)) u.host = keep.filter(id => !room.players[id].bot).sort((a, b) => (room.players[a].t || 0) - (room.players[b].t || 0))[0];
      return { u };
    }
    const ids = Object.keys(room.players);
    if (ids.length >= MIN && ids.length <= MAX && ids.every(id => room.players[id].ready) && !startBlock(room)) return startPlan(room, ids, now);
    const at = lobbyFillAt(room);
    if (at && now >= at) {   // chờ đủ lâu mà vẫn thiếu người: thêm người máy cho đủ MIN rồi bắt đầu
      const used = ids.map(id => room.players[id].name), add = [];
      for (let i = 0; ids.length + add.length < MIN; i++) {
        const nm = '🤖 ' + (BOT_NAMES.find(x => !used.includes('🤖 ' + x)) || 'Bot' + i); used.push(nm);
        let id = 'bot_auto' + i; while (room.players[id]) id += 'x';
        add.push([id, nm]);
      }
      const plan = startPlan(room, ids.concat(add.map(a => a[0])), now);
      add.forEach(([id, nm]) => { delete plan.u['players/' + id + '/alive']; delete plan.u['players/' + id + '/ready']; plan.u['players/' + id] = { name: nm, alive: true, t: now, bot: true }; plan.u['roster/' + id] = { name: nm, t: now, bot: true }; });
      return plan;
    }
    return null;
  }

  const expired = room.deadline && now >= room.deadline;
  if (room.hunter) return room.hunterShot || expired ? hunterPlan(room, now) : null;   // đang chờ Thợ săn bắn (phase lưu là 'vote'), không xét phiếu
  if (room.tie && room.phase === 'vote') return room.tieShot || expired ? votePlan(room, now) : null;   // hòa phiếu: đang chờ Trưởng làng chọn người treo cổ (phase vẫn là 'vote'), không xét lại phiếu
  if (room.phase === 'night') {
    const roles = room.roles || {}, n = room.night || {}, wv = n.wolf || {}, al = aliveIds(room);
    const wolves = al.filter(id => inPack(room, id)), wv2 = n.wolf2 || {}, two = needTwo(room);
    const seer = al.find(id => roles[id] === 'seer'), guard = al.find(id => roles[id] === 'guard'), witch = al.find(id => roles[id] === 'witch');
    const cursed = !eventNow(room, 'blood') && curseLeft(room) && al.find(id => roles[id] === 'cursed'), cupid = room.round === 1 && al.find(id => roles[id] === 'cupid'), ww = wwAllowed(room) && !eventNow(room, 'blood') && al.find(id => roles[id] === 'whitewolf');
    if (eventNow(room, 'fog') && !n.fog && wolves.length) return fogPlan(room);   // Đêm Sương Mù: bốc ngẫu nhiên mọi lựa chọn ngay đầu đêm
    const wolvesDone = eventNow(room, 'blood') || wolves.length > 0 && wolves.every(id => wv[id] && (!two || wv2[id]));
    const loveWait = n.cupidAt && now < n.cupidAt + LOVE_CHAT * 1000;   // Cupid vừa ghép: cho cặp đôi vài giây nói chuyện riêng rồi mới sang sáng
    const fogWait = eventNow(room, 'fog') && now < (room.deadline || 0) - durOf(room, 'night') * 1000 + FOG_MIN * 1000;   // Đêm Sương Mù: để mọi người kịp đọc ghi chú trước khi sang sáng
    const all = wolvesDone && (!seer || n.seer) && (!guard || n.guard) && (!witch || n.witch) && (!cupid || n.cupid) && (!ww || n.ww) && (!cursed || n.cu || n.target === 'none') && !loveWait && !fogWait;
    if (expired && !n.target && wolves.length && !wolvesDone && ((witch && !n.witch && (!(room.witchUsed || {}).heal || !(room.witchUsed || {}).poison)) || cursed)) {   // hết giờ đêm mà còn Sói chưa bỏ phiếu: trước đây sang sáng luôn nên Phù thủy không kịp biết ai bị cắn. Giờ chốt mục tiêu theo phiếu hiện có và cho Phù thủy thêm thời gian quyết định
      const u = { 'night/target': pickTarget(room) || 'none', 'night/targetAt': now, deadline: now + (WITCH_EXTRA + (guard && !n.guard ? GUARD_WAIT : 0)) * 1000 };
      if (two) u['night/target2'] = pickTarget2(room, u['night/target']) || 'none';
      return { u };
    }
    if (expired) return nightPlan(room, now);
    if (n.cupid && !n.cupidAt) return { u: { 'night/cupidAt': now, deadline: Math.max(room.deadline || 0, now + LOVE_CHAT * 1000) } };
    if (all) return nightPlan(room, now);
    if (n.target && !n.targetAt) return { u: { 'night/targetAt': now } };   // mốc Sói chốt mục tiêu (để tính hạn chờ Bảo vệ)
    if (n.target && n.targetAt && !n.gw && guard && !n.guard && now >= n.targetAt + GUARD_WAIT * 1000) return { u: { 'night/gw': true } };   // Bảo vệ quá hạn chưa chọn: mở khóa cho Phù thủy
    if (wolvesDone && !n.target) {
      const u = { 'night/target': pickTarget(room) || 'none', 'night/targetAt': now }, used = room.witchUsed || {};
      if (two) u['night/target2'] = pickTarget2(room, u['night/target']) || 'none';
      if (((witch && !n.witch && (!used.heal || !used.poison)) || cursed) && room.deadline) u.deadline = Math.max(room.deadline, now) + (WITCH_EXTRA + (guard && !n.guard ? GUARD_WAIT : 0)) * 1000;   // Sói chốt xong: cộng thêm thời gian cho Phù thủy cân nhắc thuốc (chỉ khi còn thuốc)
      return { u };
    }   // Sói chọn xong: chốt mục tiêu để Phù thủy biết mà quyết định
  } else if (room.phase === 'day') {
    const al = aliveIds(room), rd = room.ready || {};
    if ((al.length && al.every(id => rd[id])) || expired) {
      if (room.round === 0) return { u: { phase: 'night', round: 1, night: null, votes: null, ready: null, deadline: now + durOf(room, 'night') * 1000, announce: 'Đêm 1 bắt đầu. Cả làng đi ngủ…' } };   // buổi sáng mở đầu: không bỏ phiếu, hết giờ là sang đêm 1
      return { u: { phase: 'vote', votes: null, ready: null, deadline: now + DUR.vote * 1000, announce: 'Mọi người bỏ phiếu chọn người bị treo cổ.' } };
    }
  } else if (room.phase === 'vote') {
    const al = votersOf(room), v = room.votes || {};
    if ((al.length && al.every(id => v[id]) && now - (room.voteLast || 0) >= VOTE_GRACE) || expired) return votePlan(room, now);
  }
  return null;
}

function switchPlan(room, c, now) {
  const u = { cmd: null }, by = c.by, pl = room.players || {}, sp = room.spectators || {};
  if (c.type === 'spec') {
    const p = pl[by], rest = Object.keys(pl).filter(id => id !== by && !pl[id].bot).sort((a, b) => (pl[a].t || 0) - (pl[b].t || 0));
    if (!p || p.bot || !rest.length || room.allowSpec === false) return u;   // người thật cuối cùng không xuống được; Khán đài tắt thì không xuống
    u['players/' + by] = null; u['seen/' + by] = null; u['ready/' + by] = null; u['spectators/' + by] = { name: p.name, t: now };
    if (room.host === by) u.host = rest[0];
  } else {
    const s = sp[by];
    if (!s || pl[by] || Object.keys(pl).length >= capOf(room) || Object.values(pl).some(x => String(x.name).trim().toLowerCase() === String(s.name).trim().toLowerCase())) return u;
    u['spectators/' + by] = null; u['players/' + by] = { name: s.name, alive: true, t: now }; u['seen/' + by] = now;
    if (!pl[room.host]) u.host = by;   // chủ phòng cũ đã thoát: người vừa lên chơi làm chủ phòng
  }
  return u;
}
function startPlan(room, ids, now) {
  const picks = extraPicks(room), rp = rolePlan(ids.length, picks), roles = assignRoles(ids, picks, ids.filter(id => room.players[id] && room.players[id].wantWolf && !room.players[id].bot), room.prevWolf || [], room.prevRoles || {}), dropped = Object.values(rp.bad), u = { cmd: null, rolesOrig: null, phase: 'day', round: 0, night: null, votes: null, ready: null, botMem: null, lastGuard: null, seerLog: null, winner: null, log: null, endedAt: null, chat: null, deadline: now + durOf(room, 'day') * 1000, announce: 'Ván bắt đầu! Buổi sáng mở đầu: mọi người làm quen và trò chuyện với nhau. Hết giờ thì trời tối, Đêm 1 bắt đầu.' + (dropped.length ? '\n⚠️ Bỏ vai không đủ điều kiện: ' + dropped.join(' ') : '') };   // mở đầu bằng một buổi sáng nói chuyện (không bỏ phiếu) rồi mới sang đêm 1
  u.why = null; u.dead = null; u.witchUsed = null; u.hunter = null; u.hunterShot = null; u.last = null; u.couple = null; u.turned = null; u.knightMark = null; u.knightLast = null; u.dbl = null; u.tie = null; u.tieShot = null; u.event = null; u.eventUsed = null; u.festPoll = null; u.fest = null; u.bloodTurn = null; u.idiot = null; u.hist = null; u.stat = null; u.tannerTurn = null; u.alphaSeen = null; u.curseUsed = null; u.curseTurn = null; u.spirit = null; u.spiritUsed = null;
  ids.forEach(id => { u['roles/' + id] = roles[id]; u['players/' + id + '/alive'] = true; u['players/' + id + '/ready'] = null; u['players/' + id + '/wantWolf'] = null; const pl = room.players[id]; if (pl) u['roster/' + id] = { name: pl.name, t: pl.t || 0, ...(pl.bot ? { bot: true } : {}) }; });
  return { u };
}
function againPlan(room) {
  const u = { prevRoles: room.roles ? { ...room.roles } : null, prevWolf: Object.keys(room.roles || {}).filter(id => room.roles[id] === 'wolf'), why: null, cmd: null, phase: 'lobby', round: 0, roles: null, rolesOrig: null, night: null, votes: null, ready: null, botMem: null, lastGuard: null, seerLog: null, winner: null, log: null, endedAt: null, roster: null, dead: null, witchUsed: null, couple: null, turned: null, knightMark: null, knightLast: null, dbl: null, tie: null, tieShot: null, hunter: null, hunterShot: null, chat: null, announce: null, deadline: null, event: null, eventUsed: null, fest: null, bloodTurn: null, idiot: null, hist: null, stat: null, tannerTurn: null, alphaSeen: null, curseUsed: null, curseTurn: null, spirit: null, spiritUsed: null };
  Object.entries(room.players || {}).forEach(([id, p]) => { u['players/' + id + '/alive'] = true; u['players/' + id + '/ready'] = p.bot ? true : null; });   // bot luôn sẵn sàng
  // giữ lại kết quả ván vừa rồi (người thắng, diễn biến, vai từng người) để phòng chờ vẫn hiện cho đến khi ván mới bắt đầu
  if (room.winner) u.last = { winner: room.winner, round: room.round || 0, t: room.endedAt || 0, log: room.log || {}, ...(room.hist ? { hist: room.hist } : {}), p: summaryPlayers(room) };
  return { u };
}
const lk = (r, slot) => String(r).padStart(2, '0') + slot;   // khóa nhật ký diễn biến: <vòng 2 số><phần>: 1 = đêm, 2 = Thợ săn sau đêm, 3 = ngày (bỏ phiếu), 4 = Thợ săn sau bỏ phiếu
function pickTarget(room) {   // mục tiêu của Sói: số phiếu cao nhất (hòa thì bốc ngẫu nhiên), chỉ tính Sói còn sống nhắm vào người còn sống
  const players = room.players, n = room.night || {}, al = aliveIds(room), wv = {};
  Object.entries(n.wolf || {}).forEach(([id, t]) => { if (al.includes(id) && inPack(room, id) && players[t] && players[t].alive) wv[id] = t; });
  const t = tally(wv); return t.top.length && t.max > 0 ? t.top[Math.floor(Math.random() * t.top.length)] : null;
}
export const EVENTS = {
  moon: { name: '🌕 Đêm Trăng Rằm', note: 'Đêm nay bầy Sói được cắn 2 người.' },
  fest: { name: '🎉 Đêm Lễ Hội', note: 'Cả làng không ngủ nên không chức năng nào hoạt động, chỉ có trao đổi và bỏ phiếu. Sau lần treo cổ ban ngày, làng bỏ phiếu thêm một người nữa trong đêm, rồi mai bỏ phiếu như thường.' },
  fog: { name: '🌫️ Đêm Sương Mù', note: 'Ai phải chọn mục tiêu đêm nay (Sói, Tiên tri, Bảo vệ, Sói trắng) đều bị chọn ngẫu nhiên, không ai tự chọn được.' },
  blood: { name: '🩸 Đêm Trăng Máu', note: 'Chỉ còn 1 Sói: đêm nay Sói không được cắn. Rạng sáng, một người dân bất kỳ (bất kể chức năng) sẽ bị hóa thành Sói.' },
};
export const FOG_MIN = 8;
export const EVENT_MIN_PLAYERS = 10, EVENT_CHANCE = 0.12;   // chỉ từ 10 người, từ đêm 2, mỗi ván tối đa 1 đêm sự kiện (xác suất mỗi đêm hợp lệ 12% ≈ cứ 2–3 ván có 1 lần)
export const eventOn = room => !!room && room.noEvent !== true;   // chủ phòng có thể tắt sự kiện ở phòng chờ
export const eventNow = (room, k) => !!(room && room.event && (!k || room.event.k === k) && (room.phase === 'night' ? room.event.r === room.round : !!room.fest && room.event.r === room.round + 1));   // Lễ Hội: lượt bỏ phiếu thêm nằm ở vòng ban ngày r, sự kiện ghi cho đêm r+1
const dblNight = room => room.dbl === room.round || (room.event && room.event.k === 'moon' && room.event.r === room.round);   // đêm cắn đôi: Sói con vừa chết hoặc Trăng Rằm
function pickEvent(room, nextRound, left) {   // chọn sự kiện cho đêm nextRound (left = những người còn sống sau lượt này), hoặc null
  if (!eventOn(room) || room.eventUsed || nextRound < 2 || Object.keys(room.players || {}).length < EVENT_MIN_PLAYERS || Math.random() >= (room.eventChance != null ? room.eventChance : EVENT_CHANCE)) return null;
  const pack = left.filter(id => inPack(room, id)).length, vill = left.length - pack, c = [];
  if (pack >= 1 && vill >= 2) c.push('moon');
  if (left.length >= 4) c.push('fest');
  if (pack >= 1 && vill >= 1) c.push('fog');
  if (pack === 1 && vill >= 5) c.push('blood');
  return c.length ? { r: nextRound, k: c[Math.floor(Math.random() * c.length)] } : null;
}
const evOk = (k, left, room) => { const pack = left.filter(id => inPack(room, id)).length, vill = left.length - pack; return k === 'moon' ? pack >= 1 && vill >= 2 : k === 'fest' ? left.length >= 4 : k === 'fog' ? pack >= 1 && vill >= 1 : k === 'blood' ? pack === 1 && vill >= 5 : false; };
export const festPollOn = room => !!(room && room.phase === 'day' && room.round >= 1 && room.event && room.event.k === 'fest' && room.event.r === room.round + 1);   // sáng hôm trước Đêm Lễ Hội: làng bỏ phiếu Có/Không
export const festTally = room => { const al = aliveIds(room), v = room.festPoll || {}; let yes = 0, no = 0; al.forEach(id => { if (v[id] === true) yes++; else if (v[id] === false) no++; }); return { yes, no }; };
function rollEvent(room, u, r, left) {   // vào buổi sáng (sau đêm r): bốc sự kiện cho đêm r+1; Lễ Hội thì mở lượt bỏ phiếu Có/Không ngay trong ngày, sự kiện khác chỉ lộ khi đêm bắt đầu
  const ev = pickEvent(room, r + 1, left);
  u.event = ev; u.festPoll = null;
  if (ev && ev.k === 'fest') u.announce = (u.announce ? u.announce + '\n' : '') + '🎉 Có thể đêm nay sẽ có Lễ Hội! Làng bỏ phiếu Có/Không ở khung bên dưới: đa số bỏ Có thì Lễ Hội diễn ra.';
}
function nextNight(room, u, r, now, left, pre) {   // chuyển từ ban ngày sang đêm r+1: có thể gặp sự kiện (Lễ Hội thì thành một lượt bỏ phiếu nữa thay cho đêm)
  let ev = room.event && room.event.r === r + 1 ? room.event : null, extra = '';
  if (ev && !evOk(ev.k, left, room)) ev = null;   // điều kiện đã đổi sau lượt treo cổ (vd. không còn đúng 1 Sói): bỏ sự kiện
  else if (ev && ev.k === 'fest') { const t = festTally(room); if (!(t.yes > t.no)) { ev = null; u.eventUsed = true; extra = `\n🎉 Làng bỏ phiếu: ${t.yes} Có, ${t.no} Không. Đêm nay không có Lễ Hội.`; } }
  u.event = ev; u.festPoll = null; if (ev) u.eventUsed = true;
  if (ev && ev.k === 'fest') { if (room.dbl === r + 1) u.dbl = r + 2;   /* đêm Lễ Hội không có Sói cắn: giữ cắn đôi sang đêm Sói cắn thật */ u.phase = 'vote'; u.fest = true; u.votes = null; u.voteLast = null; u.ready = null; u.deadline = now + DUR.vote * 1000; u.announce = pre + `\n${EVENTS.fest.name}: ${EVENTS.fest.note}`; return; }
  u.fest = null; u.phase = 'night'; u.round = r + 1; u.deadline = now + durOf(room, 'night') * 1000;
  u.announce = pre + extra + `\nĐêm ${r + 1} bắt đầu…` + (ev ? `\n${EVENTS[ev.k].name}: ${EVENTS[ev.k].note}` : '');
}
function fogPlan(room) {   // Đêm Sương Mù: mọi lựa chọn bắt buộc đều bị bốc ngẫu nhiên, từng con Sói tự bốc riêng
  const roles = room.roles || {}, al = aliveIds(room), u = { 'night/fog': true }, rnd = a => a[Math.floor(Math.random() * a.length)];
  const pack = al.filter(id => inPack(room, id)), vill = al.filter(id => !inPack(room, id)), two = needTwo(room);
  pack.forEach(w => { const f = rnd(vill); if (!f) return; u['night/wolf/' + w] = f; if (two) { const c = vill.filter(x => x !== f); if (c.length) u['night/wolf2/' + w] = rnd(c); } });
  const seer = al.find(id => roles[id] === 'seer'); if (seer) { const t = rnd(al.filter(id => id !== seer)); if (t) u['night/seer'] = t; }
  const guard = al.find(id => roles[id] === 'guard'); if (guard) { const c = al.filter(id => id !== room.lastGuard), t = rnd(c.length ? c : al); if (t) u['night/guard'] = t; }
  const ww = wwAllowed(room) && al.find(id => roles[id] === 'whitewolf'); if (ww) { const c = pack.filter(id => id !== ww), t = rnd(c.concat('none')); u['night/ww'] = t; }
  const cu = !eventNow(room, 'blood') && curseLeft(room) && al.find(id => roles[id] === 'cursed'); if (cu) u['night/cu'] = rnd(['yes', 'no']);
  return { u };
}
export const needTwo = room => room.phase === 'night' && dblNight(room) && aliveIds(room).filter(id => !inPack(room, id)).length >= 2;   // đêm Sói con vừa chết: bầy Sói cắn 2 người
function pickTarget2(room, first) {   // mục tiêu thứ hai (đêm cắn đôi): phiếu thứ hai của các Sói, khác mục tiêu thứ nhất
  const players = room.players, n = room.night || {}, al = aliveIds(room), wv = {};
  Object.entries(n.wolf2 || {}).forEach(([id, t]) => { if (al.includes(id) && inPack(room, id) && t !== first && players[t] && players[t].alive) wv[id] = t; });
  const t = tally(wv); return t.top.length && t.max > 0 ? t.top[Math.floor(Math.random() * t.top.length)] : null;
}
/* Phù thủy chỉ được biết ai SẼ CHẾT đêm nay vì Sói (để cứu). Người bị cắn mà không chết (được Bảo vệ cản, hoặc Bán sói hóa Sói) thì không hiện, để không lộ vai. */
export function witchWait(room) {   // Bảo vệ còn sống mà chưa chọn: Phù thủy chờ, vì lựa chọn của Bảo vệ quyết định ai chết
  const n = room.night || {}, pl = room.players || {}, roles = room.roles || {};
  return (Object.keys(pl).some(id => pl[id].alive && roles[id] === 'guard') && !n.guard && !n.gw) || (!!n.target && n.target !== 'none' && !!cursePending(room));
}
export function witchSees(room) {
  const n = room.night || {}, pl = room.players || {}, roles = room.roles || {}, turned = room.turned || {}, r = room.round;
  const live = id => !!(id && id !== 'none' && pl[id] && pl[id].alive);
  if (room.event && room.event.k === 'blood' && room.event.r === r) return [];   // Trăng Máu: Sói không cắn
  const t1 = live(n.target) ? n.target : null, t2 = live(n.target2) && n.target2 !== t1 ? n.target2 : null;
  const guardAlive = Object.keys(pl).some(id => pl[id].alive && roles[id] === 'guard');
  const gp = guardAlive && live(n.guard) && n.guard !== room.lastGuard ? n.guard : null;   // giống nightPlan: chọn trùng đêm trước thì coi như không bảo vệ
  const cy = n.cu === 'yes' && curseLeft(room) && Object.keys(pl).some(id => pl[id].alive && roles[id] === 'cursed');   // Sói nguyền đã nguyền nạn nhân đầu tiên: người đó không chết nên Phù thủy không thấy
  return [t1, t2].filter((v, i) => v && v !== gp && !(roles[v] === 'halfwolf' && !turned[v]) && !(cy && i === 0));
}
function nightPlan(room, now) {
  const statInc = (u, key, id, k = 1) => { const p = 'stat/' + key + '/' + id; u[p] = (u[p] !== undefined ? u[p] : (((room.stat || {})[key] || {})[id] || 0)) + k; };   // cộng dồn thống kê tượng vinh danh ngay trong bản cập nhật
  const players = room.players, roles = room.roles || {}, r = room.round, n = room.night || {}, al = aliveIds(room), nm = id => players[id].name;
  const live = id => !!(id && id !== 'none' && players[id] && players[id].alive);
  const turned = { ...(room.turned || {}) }, inP = id => isWolfRole(roles[id]) || !!turned[id];
  const bloodNight = !!(room.event && room.event.k === 'blood' && room.event.r === r);   // Trăng Máu: Sói (kể cả Sói trắng) không được cắn đêm nay
  const t1 = bloodNight ? null : n.target ? (live(n.target) ? n.target : null) : pickTarget(room);
  const two = dblNight(room) && al.filter(id => !inP(id)).length >= 2;   // đêm cắn đôi (Sói con vừa chết, hoặc Trăng Rằm)
  const t2 = !two ? null : n.target2 ? (live(n.target2) && n.target2 !== t1 ? n.target2 : null) : pickTarget2(room, t1);
  const victims = [t1, t2].filter(Boolean);
  const guardAlive = al.some(id => roles[id] === 'guard');
  const guardPick = guardAlive && live(n.guard) && n.guard !== room.lastGuard ? n.guard : null;   // Bảo vệ không được bảo vệ cùng một người hai đêm liên tiếp (chọn trùng thì coi như không bảo vệ ai)
  const witchId = al.find(id => roles[id] === 'witch'), wd = n.witch || {}, used = room.witchUsed || {};
  const healTo = wd.save === true ? t1 : (typeof wd.save === 'string' && victims.includes(wd.save) ? wd.save : null);   // save: true = cứu người bị cắn đầu tiên; hoặc mã người được cứu (đêm cắn đôi)
  const healOk = !!(witchId && healTo && !used.heal);   // thuốc cứu: dùng một lần cả ván
  const poisonT = witchId && wd.poison && !used.poison && live(wd.poison) ? wd.poison : null;   // thuốc độc: một lần, Bảo vệ không cản được
  const u = { night: null, votes: null, ready: null, lastGuard: guardPick };   // nhớ người được bảo vệ đêm này để đêm sau không chọn lại
  const seerId = al.find(id => roles[id] === 'seer');
  // Tiên tri chỉ giữ kết quả đêm vừa soi (ghi đè kết quả cũ), không lưu lịch sử để khỏi bị copy dán vào chat
  const seenWolf = !!(seerId && n.seer && players[n.seer] && seerSeesWolf(room, n.seer));
  if (seenWolf) statInc(u, 'sf', seerId);
  if (seerId && n.seer && players[n.seer] && roles[n.seer] === 'alpha' && !(room.alphaSeen || {})[n.seer]) u['alphaSeen/' + n.seer] = r;   // Sói trùm vừa bị soi lần đầu (hiện “không phải Sói”)   // Tiên tri soi trúng một Sói
  u.seerLog = seerId && n.seer && players[n.seer] ? { [r]: `Đêm ${r}: ${players[n.seer].name} ${seenWolf ? 'LÀ SÓI' : 'không phải Sói'}.` } : null;
  if (healOk) u['witchUsed/heal'] = true;
  if (poisonT) u['witchUsed/poison'] = true;
  // Cupid (đêm 1): ghép cặp đôi
  let couple = coupleOf(room);
  if (r === 1 && !couple && al.some(id => roles[id] === 'cupid') && n.cupid && live(n.cupid.a) && live(n.cupid.b) && n.cupid.a !== n.cupid.b) { couple = [n.cupid.a, n.cupid.b]; u.couple = { a: couple[0], b: couple[1] }; }
  // từng người bị Sói cắn: cứu được, hóa Sói (Nửa người nửa sói), hay chết
  const bitDead = [], texts = [], savedBy = {};
  const cursedId = !bloodNight && curseLeft(room) ? al.find(id => roles[id] === 'cursed') : null, cuYes = !!cursedId && n.cu === 'yes';   // Sói nguyền: một lần cả ván, sau lượt cắn quyết định biến nạn nhân đầu tiên thành Sói
  let curseCand = null;
  victims.forEach((v, i) => {
    const g = guardPick === v, h = healOk && healTo === v;
    if (g) { const gid = al.find(id => roles[id] === 'guard'); if (gid) statInc(u, 'gs', gid); }   // Bảo vệ cứu được một người khỏi nanh Sói
    if (h && witchId) statInc(u, 'ws', witchId);   // Phù thủy cứu bằng thuốc
    let t;
    if (g || h) { savedBy[v] = g && h ? 'Bảo vệ và Phù thủy' : h ? 'Phù thủy' : 'Bảo vệ'; t = `Có người bị Sói cắn nhưng được ${savedBy[v]} cứu`; }
    else if (roles[v] === 'halfwolf' && !turned[v]) { turned[v] = true; u['turned/' + v] = room.round;   /* lưu số đêm bị hóa Sói (luôn > 0, các chỗ khác chỉ xét có/không); giao diện dùng để biết thẻ báo còn mới */ t = 'Có người bị Sói cắn nhưng không chết'; }   // Nửa người nửa sói bị cắn: hóa Sói, không chết
    else if (cuYes && i === 0) { curseCand = v; t = 'Có người bị Sói cắn nhưng không chết'; }   // bị nguyền: không chết, sẽ hóa Sói
    else { bitDead.push(v); t = `${nm(v)} bị Sói cắn chết`; }
    texts.push(i ? t.replace(/^Có/, 'có') : t);
  });
  if (bitDead.length) {   // thống kê tượng vinh danh: Sói nào bỏ phiếu cho nạn nhân thì được tính đã cắn chết (không ai bỏ phiếu thì cả bầy), nạn nhân tính một lần bị Sói cắn chết
    const bc = {}, st = room.stat || {};
    bitDead.forEach(v => {
      const vs = [...Object.entries(n.wolf || {}), ...Object.entries(n.wolf2 || {})].filter(([id, t]) => t === v && al.includes(id) && inP(id)).map(([id]) => id);
      (vs.length ? [...new Set(vs)] : al.filter(id => inP(id))).forEach(id => { bc[id] = (bc[id] || 0) + 1; });
      u['stat/bt/' + v] = 1;
    });
    Object.entries(bc).forEach(([id, k]) => { u['stat/b/' + id] = (((st.b || {})[id]) || 0) + k; });
  }
  const wolfTxt = !victims.length ? 'Sói không cắn ai' : texts.join(', ');
  const deaths = [...bitDead]; if (poisonT && !deaths.includes(poisonT)) deaths.push(poisonT);
  const why = {}; bitDead.forEach(d => { why[d] = 'wolf'; }); if (poisonT && !why[poisonT]) why[poisonT] = 'poison';   // lý do chết, chỉ để hiện ở bảng tổng kết cuối ván
  const extra = [];   // câu thêm của vai thêm
  // Hiệp sĩ bị Sói cắn chết: một Sói trong bầy trúng kiếm độc, sẽ chết sau 1 đêm (từ 12 người: 2 đêm)
  const kn = bitDead.find(id => roles[id] === 'knight');
  if (kn) {
    const ws = [...Object.entries(n.wolf || {}), ...Object.entries(n.wolf2 || {})].filter(([id, t]) => t === kn && al.includes(id) && inP(id)).map(([id]) => id);
    const cands = [...new Set(ws.length ? ws : al.filter(id => inP(id) && !deaths.includes(id)))].sort();
    const delay = KNIGHT_DELAY;
    if (cands.length) { u.knightMark = { id: hpick(cands, 'knight' + kn + r), at: r + delay }; extra.push(`Hiệp sĩ ${nm(kn)} trúng kế cuối: một con Sói trong bầy đã trúng kiếm độc và sẽ chết vào đêm ${r + delay}`); }
  }
  const sp = bitDead.find(id => roles[id] === 'spirit');   // Tinh linh bị Sói cắn chết: ghi lại MỘT con Sói đã cắn mình (ngẫu nhiên trong số Sói đã bỏ phiếu cắn)
  if (sp) {
    const vs = [...Object.entries(n.wolf || {}), ...Object.entries(n.wolf2 || {})].filter(([id, t]) => t === sp && al.includes(id) && inP(id)).map(([id]) => id);
    const cs = [...new Set(vs.length ? vs : al.filter(id => inP(id)))].sort();
    if (cs.length) u.spirit = { id: sp, w: hpick(cs, 'spirit' + sp + r), r };
  }
  const km = room.knightMark;
  if (km && km.at <= r) { if (live(km.id) && !deaths.includes(km.id)) { deaths.push(km.id); why[km.id] = 'knight'; extra.push(`${nm(km.id)} chết vì trúng kiếm độc của Hiệp sĩ`); u.knightLast = { id: km.id, r }; } u.knightMark = null; }   // knightLast: để báo riêng cho bầy Sói biết vì sao Sói đó chết (cả khi chế độ căng)
  // Sói trắng cắn trộm một Sói
  const wwId = wwAllowed(room) && !bloodNight ? al.find(id => roles[id] === 'whitewolf') : null;
  if (wwId && live(n.ww) && n.ww !== wwId && inP(n.ww)) {
    if (guardPick === n.ww) { /* Bảo vệ đúng người nên cứu được */ }
    else if (!deaths.includes(n.ww)) { deaths.push(n.ww); why[n.ww] = 'ww'; extra.push(`${nm(n.ww)} bị Sói trắng cắn chết`); }
  }
  // Kẻ chán đời sống qua đêm TANNER_TURN_NIGHT mà chưa chết: chán quá, tự treo cổ chết (không thắng); người yêu chết theo
  const tanDie = r >= TANNER_TURN_NIGHT ? al.filter(id => roles[id] === 'tanner' && !deaths.includes(id)) : [];
  tanDie.forEach(id => { deaths.push(id); why[id] = 'self'; });
  // người yêu chết theo
  const wc = withCouple(room, deaths, couple); const chain = wc.chain; wc.deaths.forEach(d => { if (!deaths.includes(d)) deaths.push(d); });
  chain.forEach(d => { extra.push(`${nm(d)} chết theo vì tình yêu`); why[d] = 'love'; });
  { /* 18/12/2026 (chủ web): Tinh linh CHẾT THEO TÌNH YÊU (người yêu bị Sói cắn chết) cũng được báo mộng MỘT lần: biết con Sói đã cắn NGƯỜI YÊU mình (u.spirit.l = 1) */ const spL = chain.find(id => roles[id] === 'spirit'); if (spL && !u.spirit && couple) { const pr = couple[0] === spL ? couple[1] : couple[0]; if (bitDead.includes(pr)) { const vs = [...Object.entries(n.wolf || {}), ...Object.entries(n.wolf2 || {})].filter(([id, t]) => t === pr && al.includes(id) && inP(id)).map(([id]) => id), cs = [...new Set(vs.length ? vs : al.filter(id => inP(id)))].sort(); if (cs.length) u.spirit = { id: spL, w: hpick(cs, 'spirit' + spL + r), r, l: 1 }; } } }
  if (cuYes) u.curseUsed = r;   // đã dùng lời nguyền (kể cả khi nạn nhân được cứu thì coi như hỏng)
  let curseId = null, curseNote = '';
  if (cuYes) { if (curseCand && !deaths.includes(curseCand)) curseId = curseCand; else curseNote = curseCand ? `🌑 Sói nguyền ${nm(cursedId)} nguyền ${nm(curseCand)} nhưng người đó vẫn chết trong đêm` : `🌑 Sói nguyền ${nm(cursedId)} dùng lời nguyền nhưng nạn nhân đã được cứu (hoặc không có nạn nhân), lời nguyền hỏng`; }
  let bloodId = null, rolesAfter = roles;
  if (curseId) { rolesAfter = { ...roles, [curseId]: 'wolf' }; u['roles/' + curseId] = 'wolf'; if (!(room.rolesOrig || {})[curseId]) u['rolesOrig/' + curseId] = roles[curseId];   /* nhớ vai gốc để dòng “Ván này có” không đổi giữa ván */ u['curseTurn/' + curseId] = r; }   // Đêm Trăng Máu: còn đúng 1 Sói thì một người dân bất kỳ (kể cả chức năng) hóa Sói, đổi vai thành Sói
  if (room.event && room.event.k === 'blood' && room.event.r === r) {
    const cb = al.filter(id => !inP(id) && !deaths.includes(id) && id !== curseId);
    if (al.some(id => inP(id) && !deaths.includes(id)) && cb.length) { bloodId = cb[Math.floor(Math.random() * cb.length)]; rolesAfter = { ...rolesAfter, [bloodId]: 'wolf' }; u['roles/' + bloodId] = 'wolf'; if (!(room.rolesOrig || {})[bloodId]) u['rolesOrig/' + bloodId] = roles[bloodId]; u['bloodTurn/' + bloodId] = r; }
  }
  const wolfDied = bitDead.length > 0;
  let note = wolfTxt + (poisonT ? (wolfDied ? ` và ${nm(poisonT)} bị đầu độc chết` : `, còn ${nm(poisonT)} bị đầu độc chết`) : (!wolfDied && !extra.length ? ' nên không ai chết' : ''));
  note = [note, ...extra].join('. ') + '.';
  const trueNote = note;   // ghi chú đầy đủ (có lý do thật) chỉ để làm lịch sử chi tiết hiện cuối ván
  let announce = 'Đêm qua ' + note.replace(/^Có/, 'có');
  {   // luôn luôn không lộ lý do (đúng luật gốc): không nói Bảo vệ/Phù thủy cứu, đầu độc, Sói trắng, kiếm Hiệp sĩ; chỉ báo ai chết hoặc đêm an toàn (Sói không cắn / Bảo vệ cứu / Phù thủy cứu / đầu độc), chỉ báo ai chết hoặc đêm an toàn
    // Sói không cắn ai và không ai chết: nói rõ "Sói không cắn ai". Có người chết (kể cả bị đầu độc) thì chỉ báo tên, không nói gì thêm để khỏi lộ Phù thủy
    const quiet = 'An toàn, không ai chết.';   // Sói không cắn hay có người cứu đều ghi như nhau, không lộ
    note = deaths.length ? `${deaths.map(nm).join(' và ')} đã chết.` : quiet;
    announce = deaths.length ? `Đêm qua ${note}` : 'Đêm qua an toàn, không ai chết.';
  }
  if (bloodId) { const bt = '🩸 Trăng Máu: một người dân đã bị hóa thành Sói.'; announce += '\n' + bt; note += '\n' + bt; }
  deaths.forEach(d => { u['players/' + d + '/alive'] = false; u['dead/' + d] = true; u['why/' + d] = { r, k: why[d] || '?', d: 'n' }; });
  if (deaths.some(id => roles[id] === 'pup')) u.dbl = r + 1;   // Sói con chết: đêm sau bầy Sói cắn 2 người
  u['log/' + lk(r, 1)] = note; u.announce = announce;
  {   // lịch sử chi tiết từng đêm: chỉ hiện khi hết ván
    const H = [], names = ids => ids.map(nm).join(', ');
    if (bloodNight) H.push('🩸 Đêm Trăng Máu: Sói không được cắn.');
    else {
      const wv = n.wolf || {}, byT = {}; Object.entries(wv).forEach(([w, t]) => { if (live(t) || players[t]) (byT[t] = byT[t] || []).push(w); });
      H.push(victims.length ? `🐺 Bầy Sói cắn ${victims.map(nm).join(' và ')}` + (Object.keys(byT).length ? ' (phiếu: ' + Object.entries(byT).map(([t, ws]) => `${names(ws)} → ${nm(t)}`).join('; ') + ')' : ' (hết giờ, hệ thống chọn thay)') : '🐺 Bầy Sói không cắn ai');
    }
    const guardId = al.find(id => roles[id] === 'guard');
    if (guardId) H.push(!n.guard ? `🛡️ Bảo vệ ${nm(guardId)} không chọn ai` : !live(n.guard) ? `🛡️ Bảo vệ ${nm(guardId)} chọn người đã chết, không có tác dụng` : guardPick ? `🛡️ Bảo vệ ${nm(guardId)} bảo vệ ${nm(guardPick)}` : `🛡️ Bảo vệ ${nm(guardId)} chọn ${nm(n.guard)} nhưng trùng đêm trước nên không có hiệu lực`);
    if (witchId) {
      const wl = [];
      if (healOk) wl.push(`cứu ${nm(healTo)}`); else if (wd.save && used.heal) wl.push('muốn cứu nhưng đã hết thuốc cứu');
      if (poisonT) wl.push(`đầu độc ${nm(poisonT)}`);
      H.push(`🧙 Phù thủy ${nm(witchId)} ` + (wl.length ? wl.join(' và ') : 'không dùng thuốc'));
    }
    if (seerId) H.push(n.seer && players[n.seer] ? `🔮 Tiên tri ${nm(seerId)} soi ${nm(n.seer)}: ${seenWolf ? 'LÀ SÓI' : 'không phải Sói'}${roles[n.seer] === 'alpha' ? (seenWolf ? ' (Sói trùm, lần soi thứ hai)' : ' (thật ra là Sói trùm, lần soi đầu nên không lộ)') : ''}` : `🔮 Tiên tri ${nm(seerId)} không soi ai`);
    if (u.spirit) H.push(u.spirit.l ? `👻 Tinh linh ${nm(u.spirit.id)} chết theo tình yêu; đêm sau linh hồn có thể báo Sói ${nm(u.spirit.w)} đã cắn người yêu mình` : `👻 Tinh linh ${nm(u.spirit.id)} bị Sói cắn chết; đêm sau linh hồn có thể báo Sói ${nm(u.spirit.w)} đã cắn mình`);
    if (couple && u.couple) H.push(`💘 Cupid ghép ${nm(couple[0])} với ${nm(couple[1])}`);
    if (wwId && n.ww && live(n.ww)) H.push(`🤍 Sói trắng ${nm(wwId)} cắn trộm ${nm(n.ww)}` + (guardPick === n.ww ? ' (được Bảo vệ cứu)' : ''));
    if (curseId) H.push(`🌑 Sói nguyền ${nm(cursedId)} nguyền ${nm(curseId)} (người vừa bị cắn): người này hóa thành Sói`); else if (curseNote) H.push(curseNote); else if (cursedId && n.cu === 'no') H.push(`🌑 Sói nguyền ${nm(cursedId)} không nguyền ai đêm nay`);
    if (tanDie.length) H.push('😵 ' + tanDie.map(nm).join(', ') + ' chán đời quá nên tự treo cổ chết (sống qua ' + r + ' đêm mà không ai treo)');
    H.push('➡️ Kết quả thật: ' + trueNote);
    u['hist/' + lk(r, 1)] = H.join('\n');
  }
  const hunterId = deaths.find(id => roles[id] === 'hunter' && id !== poisonT);   // Thợ săn bị đầu độc thì không bắn được
  if (hunterId) {   // chờ Thợ săn chọn người bắn rồi mới xét thắng thua và sang ngày
    u.phase = 'vote'; u.hunter = { id: hunterId, src: 'night' };   // phase lưu là 'vote' để trang cũ (chưa biết bước Thợ săn) không bị lỗi; trang mới nhận ra bước này nhờ room.hunter
    u.votes = null; u.hunterShot = null; u.deadline = now + DUR.hunter * 1000;
    u.hunter.pre = deaths.slice();   // chỉ để gộp thông báo; không công bố ai là Thợ săn
    u.announce = announce;
    return { u, g: null };
  }
  const ctx = { turned, couple };
  const win = winnerOf(players, rolesAfter, deaths, ctx);
  if (win) { u.phase = 'end'; u.winner = win; u.deadline = null; u.endedAt = now; u['log/999'] = '🏁 ' + win; } else { u.phase = 'day'; u.deadline = now + durOf(room, 'day') * 1000; u.announce = announce; rollEvent(room, u, r, al.filter(id => !deaths.includes(id))); }
  return { u, g: win ? gameRecord({ ...withStat(room, u), roles: rolesAfter, turned, couple: couple ? { a: couple[0], b: couple[1] } : null }, win, now) : null };
}
function votePlan(room, now) {
  const players = room.players, roles = room.roles || {}, r = room.round, al = aliveIds(room), vt = votersOf(room);
  const v = {}; Object.entries(room.votes || {}).forEach(([id, t]) => { if (vt.includes(id) && players[t] && players[t].alive) v[id] = t; });
  const wasFest = !!room.fest;   // lượt bỏ phiếu thêm của Đêm Lễ Hội (thay cho đêm r+1)
  const wt = id => roles[id] === 'chief' ? 2 : 1, t = tally(v, wt), u = { night: null, votes: null, ready: null, voteLast: null };   // phiếu của Trưởng làng tính là 2
  const sk = vt.filter(id => (room.votes || {})[id] === 'skip'), skipW = sk.reduce((n, id) => n + wt(id), 0);   // phiếu “Bỏ qua”: không chọn ai; nếu ≥ số phiếu cao nhất thì hôm nay không ai bị treo
  let dead = null, announce, note;
  if (room.tie) {   // bước Trưởng làng phá hòa: chốt theo người Trưởng làng chọn (không chọn kịp thì không ai bị treo)
    const ids = Object.values(room.tie.ids || {}).filter(id => players[id] && players[id].alive), pk = ids.includes(room.tieShot) ? room.tieShot : null;
    u.tie = null; u.tieShot = null;
    if (pk) { dead = pk; announce = `Hòa phiếu, Trưởng làng chọn treo cổ ${players[dead].name}${HIDE_ROLES ? '.' : ` (${ROLE_NAME[roles[dead]]}).`}`; }
    else announce = 'Hòa phiếu và Trưởng làng không quyết kịp, mọi người hòa phiếu đều sống, hôm nay không ai bị treo cổ.';
  } else if (skipW > 0 && skipW >= t.max) { announce = 'Số phiếu “Bỏ qua” không ít hơn số phiếu treo cổ, hôm nay không ai bị treo cổ.';
  } else if (t.top.length > 1 && t.max > 0 && (al.some(id => roles[id] === 'chief') || (HIDE_ROLES && Object.values(roles).includes('chief')))) {   // hòa phiếu: Trưởng làng (còn sống) chọn một trong những người hòa; chế độ căng thì luôn chờ đủ giờ để không lộ Trưởng làng còn sống hay không
    const cid = al.find(id => roles[id] === 'chief') || null;
    return { u: { tie: { ids: t.top, chief: cid }, tieShot: null, deadline: now + DUR.tie * 1000, announce: `Hòa phiếu giữa ${t.top.map(id => players[id].name).join(' và ')}. Trưởng làng đang suy nghĩ để quyết định treo ai (${DUR.tie} giây, không quyết kịp thì mọi người hòa phiếu đều sống).` }, g: null };
  } else if (t.top.length === 1 && t.max > 0) { dead = t.top[0]; announce = `Làng treo cổ ${players[dead].name}${HIDE_ROLES ? '.' : ` (${ROLE_NAME[roles[dead]]}).`}`;   /* hideRoles: chế độ không lộ vai khi chết */ }
  else announce = 'Phiếu hòa hoặc không ai bỏ phiếu, hôm nay không ai bị treo cổ.';
  let idiotId = null;   // Thằng ngốc bị treo lần đầu: lộ mặt, được tha chết, mất quyền bỏ phiếu
  if (dead && roles[dead] === 'idiot' && !(room.idiot || {})[dead]) {
    idiotId = dead; dead = null; u['idiot/' + idiotId] = true;
    announce = `Làng treo cổ ${players[idiotId].name}… nhưng đó là 🤪 THẰNG NGỐC! Dân làng thương hại nên tha chết. ${players[idiotId].name} sống tiếp nhưng từ giờ không còn quyền bỏ phiếu (vẫn được nói chuyện).`;
  }
  if (dead && !inPack(room, dead) && roles[dead] !== 'tanner') u['stat/hg/' + dead] = 1;   // thống kê tượng Oan khuất: không phải Sói mà bị treo cổ (Kẻ chán đời cố bị treo nên không tính)
  const wc = withCouple(room, dead ? [dead] : []), deaths = wc.deaths;   // người yêu của người bị treo chết theo
  deaths.forEach(d => { u['players/' + d + '/alive'] = false; u['dead/' + d] = true; u['why/' + d] = { r, k: d === dead ? 'vote' : 'love', d: 'd' }; });
  if (wc.chain.length) announce += ' ' + wc.chain.map(id => players[id].name).join(' và ') + ' chết theo vì tình yêu.';
  if (deaths.some(id => roles[id] === 'pup')) u.dbl = r + 1;   // Sói con chết: đêm sau bầy Sói cắn 2 người
  note = dead || idiotId ? announce : room.tie ? announce : 'Hòa phiếu, không ai bị treo cổ.';
  // công khai ai bỏ phiếu cho ai (số trong ngoặc là số phiếu, Trưởng làng tính 2)
  const nm = id => players[id].name, by = {};
  Object.entries(v).forEach(([voter, tg]) => (by[tg] = by[tg] || []).push(voter));
  const tot = vs => vs.reduce((n, id) => n + (roles[id] === 'chief' ? 2 : 1), 0);
  // luật gốc: "(5 phiếu)" hoặc, khi có Trưởng làng bầu, "(5 người, 6 phiếu)". Chế độ căng: chỉ ghi số người, không để lộ ai là Trưởng làng
  const cnt = vs => HIDE_ROLES ? `${vs.length} người` : tot(vs) === vs.length ? `${vs.length} phiếu` : `${vs.length} người, ${tot(vs)} phiếu`;
  const parts = Object.entries(by).sort((a, b) => tot(b[1]) - tot(a[1])).map(([tg, vs]) => `${nm(tg)} ← ${vs.map(nm).join(', ')} (${cnt(vs)})`);
  const abst = vt.filter(id => !v[id] && !sk.includes(id)).map(nm);
  const detail = '🗳️ Phiếu bầu:\n' + (parts.length ? parts.join('\n') : sk.length ? 'Không ai bị chọn' : 'Không ai bỏ phiếu') + (sk.length ? `\n⏭️ Bỏ qua: ${sk.map(nm).join(', ')} (${HIDE_ROLES ? sk.length + ' người' : skipW + ' phiếu'})` : '') + (abst.length && (parts.length || sk.length) ? `\nKhông bỏ phiếu: ${abst.join(', ')}` : '');
  announce += '\n' + detail; note += '\n' + detail;
  u['log/' + (wasFest ? lk(r + 1, 1) : lk(r, 3))] = wasFest ? '🎉 Đêm Lễ Hội, làng bỏ phiếu thêm: ' + note : note;
  if (dead && roles[dead] === 'tanner') {   // Kẻ chán đời bị cả làng treo cổ: thắng một mình, ván kết thúc ngay (không xét Thợ săn, Sói thắng hay Dân thắng)
    const tw = `Kẻ chán đời thắng một mình! ${players[dead].name} đã bị cả làng treo cổ đúng như mong muốn.`;
    u.phase = 'end'; u.winner = tw; u.announce = announce + '\n😵 ' + tw; u.deadline = null; u.endedAt = now; u['log/999'] = '🏁 ' + tw; u.fest = null; u.tie = null; u.tieShot = null;
    return { u, g: gameRecord(withStat(room, u), tw, now) };
  }
  const hid = deaths.find(id => roles[id] === 'hunter');
  if (hid) {   // Thợ săn bị treo cổ (hoặc chết theo người yêu): được bắn một người trước khi gục
    u.phase = 'vote'; u.hunter = { id: hid, src: wasFest ? 'fest' : 'vote' };   // xem chú thích ở trên
    u.votes = null; u.hunterShot = null; u.deadline = now + DUR.hunter * 1000;
    u.hunter.pre = deaths.slice();
    u.announce = announce;
    return { u, g: null };
  }
  const win = winnerOf(players, roles, deaths, ctxOf(room));
  if (win) { u.phase = 'end'; u.winner = win; u.announce = announce; u.deadline = null; u.endedAt = now; u['log/999'] = '🏁 ' + win; u.fest = null; }
  else if (wasFest) { u.fest = null; u.phase = 'day'; u.round = r + 1; u.announce = announce + '\nTrời sáng.'; u.deadline = now + durOf(room, 'day') * 1000; }
  else nextNight(room, u, r, now, al.filter(id => !deaths.includes(id)), announce);
  return { u, g: win ? gameRecord(withStat(room, u), win, now) : null };
}
function hunterPlan(room, now) {   // Thợ săn đã chọn người bắn (hoặc hết giờ): bắn xong mới xét thắng thua rồi sang bước kế tiếp
  const players = room.players, roles = room.roles || {}, h = room.hunter || {}, r = room.round;
  const pick = room.hunterShot && players[room.hunterShot] && players[room.hunterShot].alive && room.hunterShot !== h.id ? room.hunterShot : null;
  const hn = players[h.id] ? players[h.id].name : 'Thợ săn', u = { hunter: null, hunterShot: null, votes: null, ready: null };
  if (pick && inPack(room, pick)) u['stat/hs/' + h.id] = (((room.stat || {}).hs || {})[h.id] || 0) + 1;   // Thợ săn bắn trúng một Sói
  let note;
  const wc = withCouple(room, pick ? [pick] : []), deaths = wc.deaths;
  deaths.forEach(d => { u['players/' + d + '/alive'] = false; u['dead/' + d] = true; u['why/' + d] = { r, k: d === pick ? 'hunter' : 'love', d: h.src === 'night' ? 'n' : 'd' }; });
  note = deaths.length ? `${deaths.map(id => players[id].name).join(' và ')} cũng đã chết.` : null;   // nhật ký công khai: không nói ai là Thợ săn, không nói ai bắn ai; Thợ săn không bắn thì không ghi gì
  if (deaths.some(id => roles[id] === 'pup')) u.dbl = r + 1;   // Sói con chết: đêm sau bầy Sói cắn 2 người
  if (note) u['log/' + (h.src === 'night' ? lk(r, 2) : h.src === 'fest' ? lk(r + 1, 2) : lk(r, 4))] = note;
  u['hist/' + (h.src === 'night' ? lk(r, 2) : h.src === 'fest' ? lk(r + 1, 2) : lk(r, 4))] = `🏹 Thợ săn ${hn} ` + (pick ? `bắn ${players[pick].name}` + (deaths.length > 1 ? ` (kéo theo: ${deaths.filter(d => d !== pick).map(d => players[d].name).join(', ')})` : '') : 'không bắn ai');
  const win = winnerOf(players, roles, deaths, ctxOf(room));
  const nmOf = id => players[id].name, pre = (h.pre || []).filter(id => players[id]), shot = deaths.filter(id => !pre.includes(id));
  let pub;   // thông báo chung: không nói ai là Thợ săn, không nói ai bị Thợ săn bắn
  if (h.src === 'night') pub = `Đêm qua ${[...pre, ...shot].map(nmOf).join(' và ')} đã chết.`;
  else pub = `Làng treo cổ ${pre.slice(0, 1).map(nmOf).join('')}.` + (pre.length > 1 || shot.length ? ` ${[...pre.slice(1), ...shot].map(nmOf).join(' và ')} cũng đã chết.` : '');
  if (win) { u.phase = 'end'; u.winner = win; u.announce = pub; u.deadline = null; u.endedAt = now; u['log/999'] = '🏁 ' + win; u.fest = null; }
  else if (h.src === 'night') { u.phase = 'day'; u.announce = pub; u.deadline = now + durOf(room, 'day') * 1000; rollEvent(room, u, r, aliveIds(room).filter(id => !deaths.includes(id))); }
  else if (h.src === 'fest') { u.fest = null; u.phase = 'day'; u.round = r + 1; u.announce = pub + '\nTrời sáng.'; u.deadline = now + durOf(room, 'day') * 1000; }
  else nextNight(room, u, r, now, aliveIds(room).filter(id => !deaths.includes(id)), pub);
  return { u, g: win ? gameRecord(withStat(room, u), win, now) : null };
}

/* ---------- Bot người chơi (người máy) ----------
   Người chơi có cờ bot:true tự hành động theo luật đơn giản, sau một độ trễ ngẫu nhiên cho giống người.
   Độ trễ tính từ giờ bắt đầu bước (deadline - thời lượng) và một giá trị băm theo tên + vòng,
   nên không cần lưu thêm trạng thái và chạy lặp vẫn cho cùng kết quả. */
const hash = s => { let x = 2166136261; for (const c of String(s)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return ((x >>> 0) % 10000) / 10000; };
const hpick = (arr, seed) => arr[Math.floor(hash(seed) * arr.length)];

export function planBots(room, now) {
  if (!room || !room.players || !room.roles || !room.deadline || !DUR[room.phase]) return null;
  const al = aliveIds(room), roles = room.roles, r = room.round, ph = room.phase;
  if (spiritReady(room) && room.players[room.spirit.id].bot) {   // Tinh linh máy (đã chết) báo Sói đã cắn mình vào chat làng sau một lúc
    const sp = room.spirit, pp = room.players[sp.id], els = now - (room.deadline - durOf(room, 'night') * 1000), wp = room.players[sp.w];
    if (wp && els >= 3000 + hash(sp.id + 'sp' + r) * 9000) return { u: { spiritUsed: true, ['chat/' + now.toString(36).padStart(9, '0') + '_sp' + String(sp.id).slice(-4)]: { c: 'day', pid: sp.id, name: pp.name, text: `👻 Tinh linh ${pp.name}: con Sói đã cắn ${sp.l ? 'người yêu của tôi' : 'tôi'} là ${wp.name}.`, t: now, ts: now, spirit: true } } };
  }
  if (room.tie) {   // Trưởng làng máy chọn người treo cổ trong số người hòa phiếu (Sói thì tránh đồng bọn)
    const tt = room.tie, cp = tt.chief && room.players[tt.chief], elt = now - (room.deadline - DUR.tie * 1000);
    if (cp && cp.bot && !room.tieShot && elt >= 1500 + hash(tt.chief + 't' + r) * 4000) {
      let c = Object.values(tt.ids || {}).filter(id => room.players[id] && room.players[id].alive);
      if (inPack(room, tt.chief) && c.some(id => !inPack(room, id))) c = c.filter(id => !inPack(room, id));
      if (c.length) return { u: { tieShot: hpick(c, tt.chief + 'ts' + r) } };
    }
    return null;
  }
  if (room.hunter) {   // Thợ săn máy (đã chết) chọn người bắn sau một lúc
    const h = room.hunter || {}, hp = room.players[h.id], elh = now - (room.deadline - DUR.hunter * 1000);
    if (hp && hp.bot && !room.hunterShot && elh >= 2000 + hash(h.id + 'h' + r) * 8000) { const c = al.filter(id => id !== h.id); if (c.length) return { u: { hunterShot: hpick(c, h.id + 'hs' + r) } }; }
    return null;
  }
  const bots = al.filter(id => room.players[id].bot); if (!bots.length) return null;
  const el = now - (room.deadline - durOf(room, ph) * 1000), mem = room.botMem || {}, u = {};
  if (ph === 'night') {
    const n = room.night || {};
    for (const b of bots) {
      if (el < 2000 + hash(b + 'n' + r) * 10000) continue;
      if (inPack(room, b)) {   // bầy Sói (Sói, Sói con, Sói trắng, Nửa người nửa sói đã hóa Sói)
        if (eventNow(room, 'blood')) continue;   // Trăng Máu: Sói không được cắn
        const c = al.filter(id => !inPack(room, id));
        if (c.length && !(n.wolf || {})[b]) u['night/wolf/' + b] = hpick(c, 'wolf' + r);   // Sói máy cùng chọn một mục tiêu
        else if (c.length > 1 && needTwo(room) && (n.wolf || {})[b] && !(n.wolf2 || {})[b]) {   // đêm cắn đôi: chọn người thứ hai
          const first = hpick(c, 'wolf' + r), c2 = c.filter(id => id !== first); u['night/wolf2/' + b] = hpick(c2, 'wolf2' + r);
        }
        if (roles[b] === 'cursed' && cursePending(room) === b) u['night/cu'] = r >= 2 && hash(b + 'cu' + r) < 0.7 ? 'yes' : 'no';   // Sói nguyền máy: đêm 2 trở đi thường nguyền nạn nhân (đêm đầu chờ xem tình hình)
        if (roles[b] === 'whitewolf' && wwAllowed(room) && !n.ww) {   // Sói trắng máy: thỉnh thoảng cắn trộm một Sói
          const w = al.filter(id => inPack(room, id) && roles[id] !== 'whitewolf'); u['night/ww'] = w.length && hash(b + 'ww' + r) < 0.6 ? hpick(w, b + 'wwt' + r) : 'none';
        }
      } else if (roles[b] === 'cupid' && r === 1 && !n.cupid) {   // Cupid máy: ghép hai người bất kỳ
        const a = hpick(al, b + 'cu1'), c = al.filter(id => id !== a), d = c.length ? hpick(c, b + 'cu2') : null; if (a && d) u['night/cupid'] = { a, b: d };
      } else if (roles[b] === 'seer' && !n.seer) {
        const checked = (mem[b] || {}).checked || {}, others = al.filter(id => id !== b), fresh = others.filter(id => !checked[id]);
        const t = hpick(fresh.length ? fresh : others, b + 'seer' + r); if (t) { u['night/seer'] = t; u['botMem/' + b + '/checked/' + t] = seerSeesWolf(room, t) ? 'wolf' : 'ok'; }
      } else if (roles[b] === 'witch' && !n.witch && n.target && !witchWait(room)) {   // Phù thủy máy: cứu người sắp chết (thường là vậy), không dùng thuốc độc
        const used = room.witchUsed || {}, tg = witchSees(room)[0] || null;
        u['night/witch'] = { save: tg && !used.heal && hash(b + 'ws' + r) < 0.85 ? tg : false, poison: null };
      } else if (roles[b] === 'guard' && !n.guard) {
        const last = (mem[b] || {}).last, c = al.filter(id => id !== last && id !== room.lastGuard), t = hpick(c.length ? c : al, b + 'guard' + r);
        if (t) { u['night/guard'] = t; u['botMem/' + b + '/last'] = t; }
      }
    }
  } else if (ph === 'day') {
    const rd = room.ready || {};
    if (festPollOn(room)) for (const b of bots) if ((room.festPoll || {})[b] === undefined && el >= 6000 + hash(b + 'fp' + r) * 20000) u['festPoll/' + b] = hash(b + 'fpv' + r) < 0.6;   // người máy bỏ phiếu Lễ Hội (60% Có)
    for (const b of bots) if (!rd[b] && el >= 10000 + hash(b + 'd' + r) * 40000) u['ready/' + b] = true;
  } else if (ph === 'vote') {
    const v = room.votes || {}, lead = tally(v);
    for (const b of bots) {
      if (v[b] || !canVote(room, b) || el < 4000 + hash(b + 'v' + r) * 26000) continue;
      let c = al.filter(id => id !== b && !(inPack(room, b) && inPack(room, id))); if (!c.length) continue;
      const known = Object.entries((mem[b] || {}).checked || {}).find(([id, x]) => x === 'wolf' && c.includes(id));
      let t;
      if (known) t = known[0];                                                             // Tiên tri máy bỏ phiếu cho Sói đã soi ra
      else { const hot = lead.top.filter(id => c.includes(id)); t = hot.length && hash(b + 'bw' + r) < 0.5 ? hot[0] : hpick(c, b + 'vote' + r); }
      u['votes/' + b] = t;
    }
  }
  return Object.keys(u).length ? { u } : null;
}

export const planAll = (room, now) => planStep(room, now) || planBots(room, now);

/* ---------- Chạy một bước cho một phòng ---------- */
export async function stepRoom(B, code, room, now) {
  const plan = planAll(room, now); if (!plan) return false;
  const u = {}; for (const [k, v] of Object.entries(plan.u)) u['rooms/' + code + '/' + k] = v;
  if (plan.g) u['meta/wg/' + code + '_' + plan.g.t] = plan.g;   // ván kết thúc: ghi thành tích
  await B.update(u);
  if (plan.g) { try { await awardMasoi(B, code, plan.g, now); } catch (e) {} }   // thắng ván -> xu chung (ví chung của web); lỗi cũng không được làm kẹt ván
  if (plan.u.phase === 'end' && room.phase !== 'end') {   // ván vừa kết thúc: lưu bản ghi đầy đủ riêng (lỗi cũng không được làm kẹt ván)
    try { const rec = fullGameRecord(room, plan.u, code, now); if (rec) await Promise.resolve(B.set('meta/games/' + gameKey(now, code), rec)).catch(() => {}); } catch (e) {}
  }
  return true;
}

/* ---------- Bot quản trò: theo dõi mọi phòng, chạy luật, dọn phòng cũ ---------- */
// Tin nhắn của máy cũ (đồng hồ lệch) có mã/giờ sai nên bị xếp sai chỗ: bot đóng dấu giờ máy chủ `ts` cho mọi tin chưa có, trang xếp theo `ts`.
export function chatStamps(basePath, chat, now) {
  const u = {};
  for (const [id, m] of Object.entries(chat || {})) if (m && typeof m === 'object' && m.ts == null) u[basePath + '/' + id + '/ts'] = now;
  return u;
}
export function runBot(B, { log = console.log, now = () => Date.now(), maxAgeMs = 12 * 3600 * 1000 } = {}) {
  let rooms = {}, caroRooms = {}; const busy = {};
  const track = {};   // track[mã][pid] = { v: giá trị nhịp tim lần trước, at: giờ bot thấy nó đổi }
  const withSeenAt = (code, room) => {
    if (!room || !room.players) return room;
    const t = track[code] || (track[code] = {}), seenAt = {}, nw = now();
    for (const id of [...Object.keys(room.players), ...Object.keys(room.spectators || {})]) {
      const v = (room.seen || {})[id], o = t[id];
      if (!o) t[id] = { v, at: nw }; else if (o.v !== v) { o.v = v; o.at = nw; }
      seenAt[id] = t[id].at;
    }
    for (const id of Object.keys(t)) if (!(id in room.players) && !(id in (room.spectators || {}))) delete t[id];
    return { ...room, seenAt };
  };
  const tick = async () => {
    const stamps = {};
    for (const [code, room] of Object.entries(rooms || {})) if (room && room.chat) Object.assign(stamps, chatStamps('rooms/' + code + '/chat', room.chat, now()));
    for (const [code, room] of Object.entries(caroRooms || {})) if (room && room.chat) Object.assign(stamps, chatStamps('caro/' + code + '/chat', room.chat, now()));
    if (Object.keys(stamps).length) { try { await B.update(stamps); } catch (e) { log('Lỗi đóng dấu giờ tin nhắn', e && e.message); } }
    for (const [code, room] of Object.entries(caroRooms || {})) {   // dọn phòng cờ caro quá cũ
      if (room && room.createdAt && now() - room.createdAt > maxAgeMs && !busy['caro' + code]) {
        busy['caro' + code] = true; try { await B.set('caro/' + code, null); log('Xóa phòng caro cũ', code); } finally { busy['caro' + code] = false; }
      }
    }
    for (const [code, raw] of Object.entries(rooms || {})) {
      const room = withSeenAt(code, raw);
      if (busy[code]) continue;
      if (room && room.createdAt && now() - room.createdAt > maxAgeMs) { busy[code] = true; try { await B.set('rooms/' + code, null); log('Xóa phòng cũ', code); } finally { busy[code] = false; } continue; }
      if (!planAll(room, now())) continue;
      busy[code] = true;
      try { if (await stepRoom(B, code, room, now())) log(new Date().toLocaleTimeString(), 'phòng', code, '→ bước tiếp'); }
      catch (e) { log('Lỗi phòng', code, e && e.message); }
      finally { busy[code] = false; }
    }
  };
  const unwatch = B.watch('rooms', v => { rooms = v || {}; tick(); });
  const unwatch2 = B.watch('caro', v => { caroRooms = v || {}; });
  const iv = setInterval(tick, 1000);
  const beat = () => B.set('meta/botBeat', now() + BEAT_AHEAD).catch(() => {});
  beat(); const iv2 = setInterval(beat, 5000);
  return () => { clearInterval(iv); clearInterval(iv2); if (unwatch) unwatch(); if (unwatch2) unwatch2(); };
}
