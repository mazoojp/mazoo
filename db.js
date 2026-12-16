/* KHO DỮ LIỆU TRÊN CLOUDFLARE, thay thư viện Firebase Realtime Database (từ 17/12/2026). Cùng tên hàm và cùng cách dùng với firebase-app + firebase-database nên mã game giữ nguyên, chỉ đổi dòng import.
   Server: worker/src (tree.js, sock.js, index.js). Địa chỉ: window.DB_URL trong config.js. */
const BAD = /[.#$[\]\x00-\x1f\x7f]/, INT = /^(0|-?[1-9]\d{0,9})$/;
const isO = x => x !== null && typeof x === 'object', cmp = (a, b) => { const x = INT.test(a), y = INT.test(b); return x && y ? +a - +b : x ? -1 : y ? 1 : a < b ? -1 : a > b ? 1 : 0; };
function load(v) {   // như snapshot.val(): bản sao mới, khoá xếp thứ tự, khoá 0..n thành mảng
  if (v === undefined || v === null) return null; if (!isO(v)) return v; const ks = Object.keys(v).sort(cmp); if (!ks.length) return null; let mx = 0, all = true; for (const k of ks) { if (/^(0|[1-9]\d*)$/.test(k)) mx = Math.max(mx, +k); else { all = false; break; } }
  if (all && mx < 2 * ks.length) { const a = []; for (const k of ks) a[k] = load(v[k]); for (let i = 0; i <= mx; i++) if (a[i] === undefined) a[i] = null; return a; } const o = {}; for (const k of ks) o[k] = load(v[k]); return o;
}
const norm = p => { const a = String(p ?? '').split('/').filter(Boolean); if (a[0] !== '.info') for (const k of a) if (BAD.test(k)) throw new Error('Đường dẫn không hợp lệ: ' + p); return a.join('/'); };
const hasInc = v => isO(v) && (('.sv' in v && isO(v['.sv'])) || Object.values(v).some(hasInc));
/* mã ngẫu nhiên của trình duyệt này, chỉ để server biết hai tài khoản chơi trên cùng một máy (chống tài khoản phụ); không chứa thông tin gì về người hay máy */
const may = () => { try { let d = localStorage.getItem('mz_may'); if (!/^[a-z0-9]{8,24}$/.test(d || '')) { d = (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + 'a').slice(0, 14); localStorage.setItem('mz_may', d); } return d; } catch (e) { return ''; } };
const snap = (p, v) => ({ key: p.split('/').pop() || null, val: () => load(v), exists: () => v !== null && v !== undefined });
class Conn {
  constructor(url) { this.url = url; this.n = 0; this.pend = new Map(); this.subs = new Map(); this.byN = new Map(); this.off = 0; this.manual = false; this.up = false; this.wait = 400; this.info = { '.info/serverTimeOffset': new Set(), '.info/connected': new Set() }; this.open(); setInterval(() => { if (!this.up) return; if (Date.now() - this.seen > 80000) { try { this.ws.close(); } catch (e) {} this.lost(); } else if (Date.now() - this.sent > 35000) this.raw({ a: 'k' }); }, 10000); }
  open() {
    if (this.manual || this.ws) return; let ws; try { ws = new WebSocket(this.url); } catch (e) { return this.again(); } this.ws = ws; this.seen = Date.now();
    ws.onmessage = e => { if (this.ws === ws) this.got(JSON.parse(e.data)); }; ws.onclose = ws.onerror = () => { if (this.ws === ws) this.lost(); }; setTimeout(() => { if (this.ws === ws && !this.up) { try { ws.close(); } catch (e) {} this.lost(); } }, 12000);
  }
  sign() { try { const o = JSON.parse(localStorage.getItem('farm_wtok') || 'null'); if (o && o.token && o.exp > Date.now()) { this.raw({ a: 'A', t: o.token, d: may() }); return true; } } catch (e) {} return false; }   // danh tính lấy từ lần đăng nhập Nông Trại
  again() { clearTimeout(this.tm); if (!this.manual) { this.tm = setTimeout(() => this.open(), this.wait * (0.7 + Math.random() * 0.6)); this.wait = Math.min(15000, this.wait * 1.8); } }
  lost() { this.ws = null; const was = this.up; this.up = false; for (const [i, q] of [...this.pend]) if (q.once && q.out) { this.pend.delete(i); q.no(new Error('disconnect')); } if (was) this.tell('.info/connected', false); this.again(); }
  raw(o) { this.sent = Date.now(); this.ws.send(JSON.stringify(o)); }
  got(m) {
    this.seen = Date.now();
    if (m.h) { this.off = m.h - Date.now(); if (!this.up) { this.up = true; this.wait = 400; this.sign(); for (const s of this.subs.values()) this.raw({ a: 'l', n: s.n, p: s.p, ...(s.q ? { q: s.q } : {}) }); for (const q of this.pend.values()) { q.out = true; this.raw(q.m); } this.tell('.info/connected', true); } this.tell('.info/serverTimeOffset', this.off); return; }
    if (m.i != null) { const q = this.pend.get(m.i); if (!q) return; this.pend.delete(m.i); if (m.e) q.no(Object.assign(new Error(m.e), { code: m.e })); else q.ok(m.r); return; }
    const s = this.byN.get(m.n); if (!s) return; if (m.e) { s.bad = true; console.warn('db', s.p, m.e); for (const f of s.err) f(new Error(m.e)); return; }
    if ('v' in m) s.v = m.v; else for (const [p, v] of m.c) { const ks = p.split('/'); if (!isO(s.v)) { if (v === null) continue; s.v = {}; } let o = s.v, gone = false; const way = []; for (const k of ks.slice(0, -1)) { way.push([o, k]); if (!isO(o[k])) { if (v === null) { gone = true; break; } o[k] = {}; } o = o[k]; } if (gone) continue; const k = ks[ks.length - 1]; if (v === null) { delete o[k]; for (const [a, b] of way.reverse()) if (!Object.keys(a[b]).length) delete a[b]; else break; } else o[k] = v; }
    s.has = true; s.bad = false; for (const f of [...s.cb]) this.call(f, s);
  }
  call(f, s) { try { f(snap(s.p, s.v)); } catch (e) { setTimeout(() => { throw e; }); } }
  tell(p, v) { for (const f of [...this.info[p]]) try { f(snap(p, v)); } catch (e) { setTimeout(() => { throw e; }); } }
  ask(m, once) { return new Promise((ok, no) => { const i = ++this.n; m = { i, ...m }; const q = { m, ok, no, once, out: this.up }; this.pend.set(i, q); if (this.up) this.raw(m); else this.open(); if (m.a === 'g' || once) setTimeout(() => { if (this.pend.delete(i)) no(new Error('quá lâu không có trả lời')); }, 25000); }); }
  listen(p, q, cb, er) {
    if (this.info[p]) { this.info[p].add(cb); if (this.up) setTimeout(() => this.info[p].has(cb) && cb(snap(p, p === '.info/connected' ? true : this.off))); else if (p === '.info/connected') setTimeout(() => this.info[p].has(cb) && !this.up && cb(snap(p, false))); return () => this.info[p].delete(cb); }
    const id = p + '|' + JSON.stringify(q || null); let s = this.subs.get(id); if (!s) { s = { n: ++this.n, p, q, v: null, has: false, cb: new Set(), err: new Set() }; this.subs.set(id, s); this.byN.set(s.n, s); if (this.up) this.raw({ a: 'l', n: s.n, p, ...(q ? { q } : {}) }); } else if (s.has) setTimeout(() => s.cb.has(cb) && this.call(cb, s));
    s.cb.add(cb); if (er) s.err.add(er); return () => { if (!s.cb.delete(cb)) return; if (er) s.err.delete(er); if (!s.cb.size) { this.subs.delete(id); this.byN.delete(s.n); if (this.up) this.raw({ a: 'x', n: s.n }); } };
  }
}
/* ---- tài khoản và thao tác: server xử lý, trình duyệt không bao giờ thấy mật khẩu băm ---- */
const WTK = 'farm_wtok', httpBase = db => db.url.replace(/^ws/, 'http').replace(/\/ws$/, '');
async function pwFlow(db, body) {   // băm mật khẩu ở server chia nhiều lượt
  let b = body, hai = 0; for (let i = 0; i < 80; i++) { let r, j; try { r = await fetch(httpBase(db) + '/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); j = await r.json(); } catch (e) { if (hai++ < 3) { await new Promise(x => setTimeout(x, 800)); continue; } return { ok: false, m: 'Chưa kết nối được máy chủ, thử lại nhé.' }; } if (j.more) { b = { more: j.more }; continue; } if (!j.token) return { ok: false, m: j.m || 'Chưa được, thử lại nhé.' };
    try { localStorage.setItem(WTK, JSON.stringify({ id: j.id, token: j.token, exp: j.exp })); } catch (e) {} db.signed = j.token; signIn(db); return { ok: true, key: j.id, name: j.name, hash: 'phien' }; } return { ok: false, m: 'Chưa được, thử lại nhé.' };
}
export const login = (db, name, pw) => pwFlow(db, { name, pw }), register = (db, name, pw) => pwFlow(db, { w: 'reg', name, pw, may: may() }), changePw = (db, name, pw, moi) => pwFlow(db, { w: 'doimk', name, pw, moi });
export const act = (db, n, g, m) => db.ask({ a: 'G', n, g, ...(m ? { z: m.z, q: m.p } : {}) }, true);
export const award = (db, id, g, r, n, na) => db.ask({ a: 'W', id, g, r, n, na: na ? 1 : 0 }, true);
const apps = new Map();
export const initializeApp = (cfg, name = '[DEFAULT]') => ({ cfg, name });
export const getDatabase = () => { const url = window.DB_URL; if (!apps.has(url)) { const c = new Conn(url); apps.set(url, c); window.__mazooAward = (...a) => award(c, ...a); } return apps.get(url); };
export const ref = (db, p = '') => ({ db, p: norm(p) });
export const orderByKey = () => ({}), limitToFirst = n => ({ first: n }), limitToLast = n => ({ last: n }), startAt = v => ({ from: v }), endAt = v => ({ to: v });
export const query = (r, ...c) => ({ db: r.db, p: r.p, q: Object.assign({}, r.q, ...c) });
const qOf = r => (r.q && Object.keys(r.q).length ? r.q : undefined);
export const get = async r => snap(r.p, await r.db.ask({ a: 'g', p: r.p, ...(qOf(r) ? { q: r.q } : {}) }));
export const set = (r, v) => update({ db: r.db, p: '' }, { [r.p]: v });
export const remove = r => set(r, null);
export const update = async (r, o) => { const m = {}; for (const k of Object.keys(o)) m[norm(r.p ? r.p + '/' + k : k)] = o[k] === undefined ? null : o[k]; await r.db.ask({ a: 'u', o: m }, hasInc(m)); };
export const increment = n => ({ '.sv': { increment: n } }), serverTimestamp = () => ({ '.sv': 'timestamp' });
export const onValue = (r, cb, er) => r.db.listen(r.p, qOf(r), cb, typeof er === 'function' ? er : null);
export const runTransaction = async (r, fn) => { let cur = await r.db.ask({ a: 'g', p: r.p }); for (let i = 0; i < 25; i++) { const v = fn(load(cur)); if (v === undefined) return { committed: false, snapshot: snap(r.p, cur) }; const a = await r.db.ask({ a: 't', p: r.p, o: cur, v }, true); if (a.k) return { committed: true, snapshot: snap(r.p, v) }; cur = a.v; } throw new Error('maxretry'); };
export const onDisconnect = r => ({ remove: () => r.db.ask({ a: 'd', p: r.p, v: null }), set: v => r.db.ask({ a: 'd', p: r.p, v }), cancel: async () => { if (r.db.up) r.db.raw({ a: 'c', p: r.p }); } });
export const signIn = db => { if (db.up && db.sign()) for (const s of db.subs.values()) if (s.bad) db.raw({ a: 'l', n: s.n, p: s.p, ...(s.q ? { q: s.q } : {}) }); };
export const goOffline = db => { db.manual = true; clearTimeout(db.tm); const w = db.ws; if (w) { db.lost(); try { w.close(); } catch (e) {} } };
export const goOnline = db => { db.manual = false; db.wait = 400; clearTimeout(db.tm); db.open(); };
