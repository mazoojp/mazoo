// Để null thì game chạy "chế độ thử" (chỉ chơi giữa các tab cùng một trình duyệt).
// Muốn chơi online: tạo dự án Firebase, bật Realtime Database, dán cấu hình vào đây (xem README.md).
//
// window.FIREBASE_CONFIG = {
//   apiKey: "...",
//   authDomain: "ten-du-an.firebaseapp.com",
//   databaseURL: "https://ten-du-an-default-rtdb.asia-southeast1.firebasedatabase.app",
//   projectId: "ten-du-an",
//   appId: "..."
// };
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyDe_ex5yppH0NdI2-V4sHXJsjPFoHVcxls",
  authDomain: "mazoo-2e275.firebaseapp.com",
  databaseURL: "https://mazoo-2e275-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "mazoo-2e275",
  appId: "1:719000258250:web:a5eaf3e197b7bbf24b9633"
};

// ---- Tab "Ủng hộ 1 bát ramen" ----
// Bật/tắt tab: false = ẩn hẳn khỏi thanh bên và trang đầu (link ?game=donate cũng không mở được). Đổi thành true để hiện lại.
window.SHOW_DONATE = true;
// Tab "Ngủ đêm": false = ẩn hẳn (đổi thành true để hiện lại).
window.SHOW_NGU = false;
window.SHOW_MENU = false;   // true thì hiện tab Thực đơn
window.SHOW_SH = true; 
window.SHOW_THU = false;   // 31/12/2026 chủ: "thủ thành cho lên sau", chủ bảo mở thì đổi lại true. true thì hiện tab Thủ Thành (giữ làng, chơi một mình hoặc chung một máy, thu_thanh.html)
window.SHOW_TY = true;    // true thì hiện tab Cờ tỷ phú (2–6 người, ty.html). Đang ẩn: vào thử bằng đường dẫn trực tiếp ty.html    // true thì hiện tab Săn Bóng (game suy luận phe ẩn, 4–8 người)
window.SHOW_FARM = true;   // true thì hiện tab Nông Trại Vui (làm vườn, có trộm cắp, farm.html). Luật "farm" đã dán vào Firebase (11/12)
window.SHOW_TYPE = false;   // true thì hiện tab Gõ Nhanh (đua gõ chữ nhiều người, type.html). Trước khi bật trên web: dán luật "typ" trong database.rules.json vào Firebase
window.SHOW_KH = false;   // true thì hiện tab Khai Hoang (trò xây dựng trên đảo lục giác, 2–4 người, kh.html). Đang ẩn: vào thử bằng đường dẫn trực tiếp kh.html. Trước khi bật: dán luật "kh" trong database.rules.json vào Firebase
window.SHOW_SHOP = true;   // true thì hiện tab Mua sắm (shop.html: trang mua sắm kiểu chợ, link tiếp thị Amazon Nhật; mã Associates đặt trong shop.html)
window.SHOW_PA = false;   // true thì hiện tab Phá án (nhập vai suy luận án mạng, 3–5 người, pa.html). Trước khi bật: dán luật "pa" trong database.rules.json vào Firebase
window.SHOW_DECOY = false;   // true thì hiện 3 tab nguỵ trang (Hộp thư, Bảng tính, Tài liệu); chủ đã tắt 2/12
window.SHOW_TUVI = true;  // true thì hiện tab Tử vi (lá số Tử vi Đẩu số)
// Điền thông tin NHẬN ỦNG HỘ CỦA CHÍNH BẠN. Để trống thì tab hiện "Tác giả chưa thêm cách ủng hộ".
// Lưu ý: file này công khai nếu bạn đăng repo công khai lên GitHub, số tài khoản sẽ ai cũng thấy.
window.DONATE = {
  message: '',                 // lời nhắn (để trống dùng câu mặc định)
  coderImage: 'coder-cho.png',              // ảnh coder ngồi chờ, ví dụ 'coder-cho.jpg' (đặt cạnh index.html) hoặc link https
  coderCaption: '',            // chú thích dưới ảnh (để trống dùng câu mặc định)
  subMessage: '',              // dòng nhắn thêm dưới lời nhắn (để trống: "Không nhất thiết phải cả 1 bát đâu, 1 đũa ramen cũng được!")
  consentText: '',             // câu tick trước khi hiện mã QR (để trống dùng câu mặc định)
  // Mã QR, mỗi mã một dòng (chủ đổi ngày 30/12/2026). image = ảnh đặt cạnh index.html; link = địa chỉ mở thẳng app trên điện thoại (không có thì bỏ)
  qrs: [
    { label: 'PayPay', note: 'Người ở Nhật, quét bằng app PayPay', image: 'donate-paypay.png', link: 'https://qr.paypay.ne.jp/p2p01_cR0481QMMoerzFse', linkLabel: 'Mở PayPay' },
    { label: 'MoMo', note: 'Người ở Việt Nam, quét bằng app MoMo hoặc app ngân hàng', image: 'donate-momo.png' },
  ],
  accounts: [
    // { label: 'Vietcombank', value: '0123456789', note: 'Chủ tài khoản: NGUYEN VAN A' },
  ],
  links: [
    // { label: 'PayPal', url: 'https://paypal.me/tenban' },
  ]
};
// Link kênh YouTube hiện ở trang chủ và cuối ván (để trống = ẩn). Phải bắt đầu bằng https://www.youtube.com/ hoặc https://youtu.be/
window.YT_URL = '';
window.YT_NAME = '▶ Xem clip YouTube';

// ---- Kho dữ liệu và server Nông Trại trên Cloudflare (từ 17/12/2026, thay Firebase; mã ở worker/ và db.js) ----
window.DB_URL = 'wss://mazoo-farm.mazoo.workers.dev/ws';
window.FARM_WORKER_URL = 'https://mazoo-farm.mazoo.workers.dev';   // server tính toán Nông Trại (chống hack). Luật kho dữ liệu cấm ghi thẳng nông trại nên KHÔNG để trống
