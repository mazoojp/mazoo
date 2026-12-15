// Lấy kết quả xổ số MIỀN BẮC (XSMB) thật từ trang kết quả công khai và ghi thành file tĩnh data/xsmb/YYYY-MM-DD.json (+ latest.json)
// để game (trang tĩnh trên GitHub Pages) đọc cùng nguồn, không cần máy chủ. Chạy bằng GitHub Actions mỗi ngày sau giờ quay số (xem .github/workflows/xsmb.yml).
// Dùng:  node tools/xsmb_fetch.mjs            (ghi vào ./data/xsmb)
//        node tools/xsmb_fetch.mjs --html file.html --out thu-muc   (đọc từ file HTML đã lưu, để thử)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SRC = 'https://xskt.com.vn/xsmb';
const SPEC = [['db', 1, 5], ['g1', 1, 5], ['g2', 2, 5], ['g3', 6, 5], ['g4', 4, 4], ['g5', 6, 4], ['g6', 3, 3], ['g7', 4, 2]];   // khoá, số giải, số chữ số
const TITLE = { db: 'Giải ĐB', g1: 'Giải nhất', g2: 'Giải nhì', g3: 'Giải ba', g4: 'Giải tư', g5: 'Giải năm', g6: 'Giải sáu', g7: 'Giải bảy' };

export function parseXsmb(html) {
  const out = [];
  for (const blk of html.split('<div class="box-ketqua">').slice(1)) {
    const m = /data-url="thu-do\/(\d{2})-(\d{2})-(\d{4})"/.exec(blk); if (!m) continue; const date = `${m[3]}-${m[2]}-${m[1]}`;
    const res = { date };
    for (const [k, n, dg] of SPEC) {
      const re = new RegExp('<td[^>]*title="' + TITLE[k] + '"[^>]*>[^<]*</td>\\s*<td[^>]*>([\\s\\S]*?)</td>');
      const c = re.exec(blk); if (!c) { res[k] = null; continue; }
      res[k] = (c[1].replace(/<[^>]+>/g, ' ').match(/\d+/g) || []);
      if (res[k].length !== n || !res[k].every(s => s.length === dg)) res[k] = null;
    }
    if (SPEC.every(([k]) => res[k])) out.push(res);   // chỉ nhận ngày đủ 27 giải đúng độ dài
  }
  return out;
}

// Đối chiếu chéo với nguồn thứ hai (minhngoc.net.vn): đủ cả 27 số của ngày đó phải có mặt trong trang của họ. Nguồn thứ hai không truy cập được thì bỏ qua (không chặn).
async function crossCheck(r) {
  try {
    const [y, m, d] = r.date.split('-'); const res = await fetch(`https://www.minhngoc.net.vn/ket-qua-xo-so/mien-bac/${d}-${m}-${y}.html`, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; mazoo-xsmb/1.0)' } });
    if (!res.ok) { console.error(`(đối chiếu ${r.date}: nguồn thứ hai trả ${res.status}, bỏ qua)`); return true; }
    const t = (await res.text()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    if (!t.includes('Giải') && !t.includes('ĐB')) return true;   // trang không phải trang kết quả: không đủ cơ sở để chặn
    return SPEC.every(([k]) => r[k].every(n => new RegExp('(?<!\\d)' + n + '(?!\\d)').test(t)));
  } catch (e) { console.error(`(đối chiếu ${r.date} lỗi mạng: ${e.message}, bỏ qua)`); return true; }
}

async function main() {
  const a = process.argv.slice(2), arg = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const dir = arg('--out') || 'data/xsmb'; mkdirSync(dir, { recursive: true });
  let html; if (arg('--html')) html = readFileSync(arg('--html'), 'utf8'); else { const r = await fetch(SRC, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; mazoo-xsmb/1.0)' } }); if (!r.ok) throw new Error('HTTP ' + r.status); html = await r.text(); }
  const rows = parseXsmb(html); if (!rows.length) throw new Error('Không đọc được kết quả nào (trang đổi cấu trúc?)');
  let wrote = 0, skipped = 0;
  for (const r of rows) {
    const f = join(dir, r.date + '.json'); const body = JSON.stringify(r) + '\n'; if (existsSync(f) && readFileSync(f, 'utf8') === body) continue;
    if (!arg('--html') && !(await crossCheck(r))) { skipped++; console.error(`CẢNH BÁO: ${r.date} không khớp nguồn đối chiếu, chưa ghi (sẽ thử lại lần sau)`); rows.splice(rows.indexOf(r), 1); continue; }
    writeFileSync(f, body); wrote++;
  }
  if (!rows.length) throw new Error('Không có ngày nào qua kiểm tra đối chiếu');
  rows.sort((x, y) => (x.date < y.date ? 1 : -1)); const latest = JSON.stringify({ date: rows[0].date, dates: rows.map(r => r.date) }) + '\n';
  if (!existsSync(join(dir, 'latest.json')) || readFileSync(join(dir, 'latest.json'), 'utf8') !== latest) { writeFileSync(join(dir, 'latest.json'), latest); wrote++; }
  console.log(`XSMB: đọc ${rows.length} ngày (${rows[0].date} mới nhất), ghi ${wrote} file${skipped ? `, bỏ ${skipped} ngày không khớp` : ''}`);
}
if (process.argv[1] && process.argv[1].endsWith('xsmb_fetch.mjs')) main().catch(e => { console.error('LỖI:', e.message); process.exit(1); });
