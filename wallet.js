/* ===== Ví chung của cả web (tiền chung) =====
   Thắng ván ở các game khác -> nhận "xu chung"; xu chung đổi 1:1 sang xu Nông Trại (sau này đổi sang trò riêng khác cũng theo cách này).
   Dữ liệu: wallet/<khoá tài khoản> = { c: số dư, d: ngày (giờ VN), e: đã nhận hôm nay, n: tên, h: { <mã ván>: { g: game, a: số xu, t: giờ } } }
   Chống gian: mỗi ván chỉ thưởng một lần (mã ván), trần nhận mỗi ngày, chỉ tính ván có từ 2 người thật. */
export const WALLET = {
  RATE: { masoi: 500, caro: 10, sh: 100, ty: 100, kh: 100, typ: 50 },   /* xu chung cho mỗi ván thắng. 21/12/2026 (chủ web "nâng xu thưởng game ma sói, mỗi trận thắng 500 xu"): masoi 100 → 500 */
  DAILY_CAP: 0,                                                          // 0 = không giới hạn xu chung nhận từ thắng ván (chỉ giới hạn khi ĐỔI sang game riêng: EXCHANGE_DAILY)
  KEEP: 12,                                                              // số lịch sử giữ lại
  EXCHANGE: { farm: { rate: 1, name: 'Nông Trại Vui' } },                // 1 xu chung = rate xu của trò
  EXCHANGE_DAILY: 0,                                                     // 0 = không giới hạn đổi xu chung sang game khác (đặt số > 0 để giới hạn mỗi ngày giờ VN)
};
export const GAME_NAME = { masoi: 'Ma sói', caro: 'Cờ caro', sh: 'Săn Bóng', ty: 'Cờ tỷ phú', kh: 'Khai Hoang', typ: 'Gõ Nhanh' };
export const dayVN = t => Math.floor((t + 7 * 3600e3) / (24 * 3600e3));
const safe = s => String(s).replace(/[.#$\[\]\/]/g, '_').slice(0, 60);
const idOk = id => typeof id === 'string' && id.length >= 1 && id.length <= 60 && !/[.#$\[\]\/]/.test(id);

/* tính một lần thưởng (hàm thuần): w = nút ví hiện tại -> { give, set } hoặc { give: 0, why } */
export function planAward(w, game, ref, now) {
  const a = WALLET.RATE[game]; if (!a) return { give: 0, why: 'game' };
  w = w || {}; const rk = safe(ref); if (w.h && w.h[rk]) return { give: 0, why: 'dup' };
  const d = dayVN(now), earned = w.d === d ? Math.max(0, +w.e || 0) : 0, left = WALLET.DAILY_CAP > 0 ? WALLET.DAILY_CAP - earned : Infinity;
  if (left <= 0) return { give: 0, why: 'cap' };
  const give = Math.min(a, left);
  return { give, rk, c: Math.max(0, +w.c || 0) + give, d, e: earned + give };
}
export async function awardWin(B, id, game, ref, now = Date.now(), name = '', opts = {}) {
  if (!idOk(id) || !B || !B.get || !B.update) return { give: 0, why: 'arg' };
  { let aw = globalThis.__mazooAward; try { aw = aw || (parent !== window && parent.__mazooAward); } catch (e) {} if (aw && B.mode === 'firebase') return aw(id, game, String(ref), name, opts.needAccount); }   // ví do server ghi, client không ghi thẳng được
  if (opts.needAccount) { let u = null; try { u = await B.get('users/' + id); } catch (e) {} if (!u) return { give: 0, why: 'noacct' }; }   // game không có tài khoản riêng (pid ngẫu nhiên theo máy) thì chỉ thưởng khi id là tài khoản thật
  const w = await B.get('wallet/' + id), p = planAward(w, game, ref, now); if (!p.give) return p;
  const u = { ['wallet/' + id + '/c']: p.c, ['wallet/' + id + '/d']: p.d, ['wallet/' + id + '/e']: p.e, ['wallet/' + id + '/h/' + p.rk]: { g: game, a: p.give, t: now } };
  if (name) u['wallet/' + id + '/n'] = String(name).slice(0, 30);
  const keys = Object.entries((w && w.h) || {}).sort((x, y) => (y[1].t || 0) - (x[1].t || 0)).slice(WALLET.KEEP - 1);   // bỏ lịch sử cũ
  for (const [k] of keys) u['wallet/' + id + '/h/' + k] = null;
  await B.update(u); return p;
}
/* Ma sói: bản ghi ván g = { t, w: phe thắng, p: { khoá: { n, s, r } } } (chỉ người thật, đã đủ 2 người thật trở lên) */
export async function awardMasoi(B, code, g, now = Date.now()) {
  if (!g || !g.p) return 0; let n = 0;
  for (const [key, x] of Object.entries(g.p)) { const side = x.s || (x.r === 'wolf' ? 'wolf' : 'vill'); if (side !== g.w) continue; const r = await awardWin(B, key, 'masoi', 'ms_' + code + '_' + g.t, now, x.n); if (r.give) n++; }
  return n;
}
/* quy đổi: trả về { ok, amount, got, left } (hàm thuần trên số dư) */
export const exchangedToday = (w, now) => (w && w.xd === dayVN(now) ? Math.max(0, +w.xe || 0) : 0);
export const exchangeLeft = (w, now) => WALLET.EXCHANGE_DAILY > 0 ? Math.max(0, WALLET.EXCHANGE_DAILY - exchangedToday(w, now)) : Infinity;
export function planExchange(w, amount, to = 'farm', now = Date.now()) {
  const ex = WALLET.EXCHANGE[to]; if (!ex) return { ok: false, m: 'Không đổi được sang trò này.' };
  amount = Math.floor(+amount); const bal = Math.max(0, +(w && w.c) || 0), left = exchangeLeft(w, now);
  if (left <= 0) return { ok: false, m: `Hôm nay bạn đã đổi đủ ${WALLET.EXCHANGE_DAILY} xu chung rồi, mai đổi tiếp nhé.` };
  if (!(amount >= 1)) return { ok: false, m: 'Nhập số xu chung muốn đổi.' };
  if (amount > bal) return { ok: false, m: `Ví chung của bạn chỉ có ${bal} xu.` };
  if (left <= 0) return { ok: false, m: `Hôm nay bạn đã đổi đủ ${WALLET.EXCHANGE_DAILY} xu chung rồi, mai đổi tiếp nhé.` };
  if (amount > left) return { ok: false, m: `Mỗi ngày chỉ đổi tối đa ${WALLET.EXCHANGE_DAILY} xu chung, hôm nay bạn còn đổi được ${left}.` };
  return { ok: true, amount, got: Math.floor(amount * ex.rate), left: bal - amount, d: dayVN(now), e: exchangedToday(w, now) + amount };
}
export async function takeForExchange(B, id, amount, to = 'farm', now = Date.now()) {   // trừ xu chung (người gọi cộng xu vào trò đích)
  if (!idOk(id)) return { ok: false, m: 'Chưa đăng nhập.' };
  const w = await B.get('wallet/' + id), p = planExchange(w, amount, to, now); if (!p.ok) return p;
  await B.update({ ['wallet/' + id + '/c']: p.left, ['wallet/' + id + '/xd']: p.d, ['wallet/' + id + '/xe']: p.e }); return p;
}
