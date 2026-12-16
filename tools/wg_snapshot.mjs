/* Chụp bảng thành tích Ma sói (meta/wg) thành tệp tĩnh data/wg.json, để trang chủ không phải tải 272 KB từ Firebase mỗi lần mở. Chạy tay trước mỗi lần đẩy web: node tools/wg_snapshot.mjs (tự bỏ qua nếu mới chụp dưới 20 giờ). */
import fs from 'fs';
const F = 'data/wg.json', M = 'data/wg_luc.txt', last = fs.existsSync(M) ? +fs.readFileSync(M, 'utf8') : 0;
if (Date.now() - last < 20 * 3600e3) { console.log('mới chụp, bỏ qua'); process.exit(0); }
const r = await fetch('https://mazoo-2e275-default-rtdb.asia-southeast1.firebasedatabase.app/meta/wg.json'); if (!r.ok) { console.log('không đọc được, giữ bản cũ', r.status); process.exit(0); }
const d = await r.json(), old = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {};
if (!d || Object.keys(d).length < Object.keys(old).length * 0.9) { console.log('dữ liệu ít bất thường, giữ bản cũ'); process.exit(0); }
fs.writeFileSync(F, JSON.stringify(d)); fs.writeFileSync(M, String(Date.now())); console.log('đã chụp', Object.keys(d).length, 'ván');
