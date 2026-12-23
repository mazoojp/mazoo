/* Khoá đăng nhập của máy chủ Đất Nặn (đợt 14, 23/12/2026). Mật khẩu KHÔNG rời khỏi máy người chơi: trình duyệt băm PBKDF2-SHA256 200.000 vòng với muối riêng theo tên,
   chỉ gửi kết quả (64 chữ hex) lên máy chủ; máy chủ băm thêm một lần với muối riêng của nó rồi mới lưu (server/luat-tk.mjs).
   Băm nặng làm ở máy người chơi vì gói miễn phí của Cloudflare chỉ cho mỗi lượt gọi khoảng 10 ms CPU. Tệp này chạy được cả trong trình duyệt lẫn node (thu/taikhoan.mjs). */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const chuanTen = t => String(t || '').normalize('NFKC').trim().toLowerCase();
export const VONG = 200000;
export async function khoaMk(ten, mk) {
  const C = globalThis.crypto && globalThis.crypto.subtle; if (!C) throw new Error('trình duyệt chưa mở phần mã hoá');
  const e = new TextEncoder(), muoi = await C.digest('SHA-256', e.encode('lang-dat-nan|tai-khoan|' + chuanTen(ten))), k = await C.importKey('raw', e.encode(String(mk)), 'PBKDF2', false, ['deriveBits']);
  return hex(await C.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: muoi, iterations: VONG }, k, 256));
}
