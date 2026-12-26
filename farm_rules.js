/* Nông Trại Vui — luật thuần (chạy được bằng node để test). Không phụ thuộc giao diện.
   Mỗi vườn là một đối tượng F, lưu ở farm/u/<id>. Thời gian truyền vào (now, mili giây).
   Bản 2 (12/2026): phân bón, chuồng gà/chuồng bò (trứng, sữa), troll nâng cấp (nẫng trứng sữa, thả sâu, nhổ cây, dọa gà bò, dán giấy, bẫy kẹp). */
export const MIN_STEAL_LV = 2;      // từ cấp này mới được đi trộm
export const PROTECT_LV = 3;        // dưới cấp này vườn chưa bị trộm
export const DAILY_STEALS = 20;     // 17/12/2026 (chủ web: giới hạn lại): trộm tối đa 20 lần mỗi ngày (trộm cây, chuồng); trước đó 10, rồi bỏ, nay 20
export const NPC_DAILY_STEALS = 5;   // 17/12/2026 (chủ web): trộm vườn NGƯỜI MÁY (Bác Ba, Cô Tư, Chú Năm) tối đa 5 lần mỗi ngày, tính chung vào 20 lần/ngày; người máy là chỗ tập, không để thành máy in tiền
export const isNpcId = id => typeof id === 'string' && id.startsWith('npc_');
const npcQuota = (M, now, kind) => (M.dq && M.dq.d === dayOf(now) ? (+M.dq[kind] || 0) : 0);   // kind: 'c' = trộm cây, 'a' = trộm chuồng
export const COOLDOWN = 30 * 60 * 1000;   // chờ 30 phút mới trộm lại cùng một vườn
export const NPC_POOL = 30;   // 17/12/2026 (chủ web): mỗi người máy chỉ có NPC_POOL món (trái cây, trứng, sữa, thịt...) để trộm MỖI NGÀY cho CẢ LÀNG gộp lại; hết thì hôm sau (0h giờ Việt Nam) mới có lại
export const NPC_COOLDOWN = 3 * 3600 * 1000;   // 17/12/2026 (chủ web): trộm vườn NGƯỜI CHƠI chờ 30 phút (kể cả bị chó cắn/bẫy), trộm vườn NGƯỜI MÁY chờ 3 GIỜ mới trộm lại cùng một người máy
export const NPC_GAP = 30 * 60 * 1000;   // 17/12/2026 (chủ web): trộm người máy theo VÒNG: mỗi lần được 1 TRÁI (1 ô cây) + 1 món GIA SÚC/GIA CẦM (đúng 1 loại: trứng, sữa HOẶC thịt, không lấy hai loại cùng lúc), hai việc tách riêng; xong mỗi việc chờ 30 phút mới trộm lại việc đó (ở BẤT KỲ người máy nào); cộng với 3 giờ chờ riêng cho cùng một người máy
export const BITE_COOLDOWN = 30 * 60 * 1000;   // 18/12/2026 (chủ web): bị chó cắn hoặc dính bẫy thì chỉ chờ 5 phút là trộm lại được vườn đó
export const MAX_PLOTS = 24, START_PLOTS = 6;
export const GROW_FLOOR = 0.2;   /* 21/12/2026 tối (chủ web): tổng giảm thời gian khi áp dụng tất cả không quá trần 80% (trước 70%) */   // 17/12/2026 (chủ web): cộng mọi thứ (tưới, phân siêu tốc, tượng, chó cày) thời gian trồng tối thiểu còn 30% thời gian gốc
export const WATER_MAX = 1, WATER_CUT = 0.05, WATER_XP = 3;   /* 24/12/2026 (chủ web: "Nông trại vui sửa tưới cây thành 1 lần"): mỗi lứa tưới MỘT lần là rút đủ 5% thời gian lớn và được đủ 3 kinh nghiệm, bằng ba lần tưới trước đây. Cây đang tưới dở 1 hay 2 lần theo luật cũ thì tính là đã tưới đủ. Trước đó: 3 lần, mỗi lần 5%/3 và 1 kinh nghiệm (19/12/2026: "tưới nước 3 lần giảm 5% thôi"). Làng Đất Nặn dùng chung luật này */
const MIN = 60 * 1000, HOUR = 60 * MIN;

/* 18/12/2026 (chủ web: "tìm cây ít ai trồng, ít tác dụng bỏ đi" … "chừa lại 8 cây cần nhất thôi", "thời gian trồng tự tính lại cho hợp lý"): CHỈ BỎ CÂY DƯỚI CẤP 26 (chủ web cùng ngày: "giảm thêm 3 loại trái cây", "đảm bảo có 2 loại cây cho người mới", "chỉ bỏ những cây dưới cấp 25, cây cấp 26 trở đi giữ nguyên"): còn 12 cây = cà rốt + ngô (cùng cấp 1, cho người mới) + 5 cây nguyên liệu xưởng (dâu, bí, khoai, nho, cam, cấp 2–16) + 5 cây cấp 26–34 giữ nguyên. 18 cây bỏ nằm ở RETIRED_CROPS. Cây cấp 2–16: giờ chín, sản lượng, kinh nghiệm tính lại theo mức lãi mỗi giờ của cấp mới (giá bán mỗi quả giữ nguyên). */
/* 18/12/2026 (chủ web): CẤP MỞ CÂY 1-4-7-10-13-16-19-22-25-28-31 (cà rốt + ngô cùng cấp 1). Tặng hạt: cấp ≤ 10 tặng 3 hạt khi lên cấp, cấp 11–25 phải nhặt ở xe hạt giống/mua, cấp ≥ 26 tặng 3 hạt (giveHighSeeds). */
/* 18/12/2026 (góp ý Funkyydota, chủ web cho làm): DÂU TÂY lên cấp 1 (15 phút), NGÔ xuống cấp 4 (30 phút) để cây cấp cao hơn chín lâu hơn; cây cấp 13–31 chín 5→23 giờ (mỗi bậc +3 giờ), sản lượng/kinh nghiệm tính lại để lãi/giờ tăng đều ~160 → 600 xu. */
export const CROPS = {   // lãi mỗi giờ mỗi ô xấp xỉ 36 xu cho mọi cây: cây ngắn hợp người chơi nhiều, cây dài hợp người ít vào (cây dài lãi nhỉnh hơn một chút)
  carrot: { n: 'Cà rốt', e: '🥕', lv: 1, seed: 12, grow: 5 * MIN, y: 3, price: 3, xp: 1, hx: 4 },
  strawberry: { n: 'Dâu tây', e: '🍓', lv: 1, seed: 24, grow: 15 * MIN, y: 4, price: 6, xp: 2, hx: 8 },
  corn: { n: 'Ngô', e: '🌽', lv: 4, seed: 28, grow: 30 * MIN, y: 7, price: 7, xp: 4, hx: 14 },
  pumpkin: { n: 'Bí ngô', e: '🎃', lv: 7, seed: 80, grow: 1 * HOUR, y: 5, price: 20, xp: 6, hx: 26 },
  potato: { n: 'Khoai tây', e: '🥔', lv: 10, seed: 208, grow: 150 * MIN, y: 6, price: 52, xp: 12, hx: 55 },
  bellpepper: { n: 'Dưa hấu', e: '🍉', lv: 10, seed: 364, grow: 210 * MIN, y: 5, price: 91, xp: 21, hx: 70, side: true },   // 18/12/2026 (góp ý Funkyydota, chủ web cho làm): 3 CÂY PHỤ mới ở đầu mỗi chặng cấp (10, 22, 31), CHỈ có ở xe hạt giống ngoài chợ, không tặng khi lên cấp
  grape: { n: 'Nho tím', e: '🍇', lv: 13, seed: 340, grow: 5 * HOUR, y: 9, price: 85, xp: 35 },
  orange: { n: 'Cam sành', e: '🍊', lv: 16, seed: 472, grow: 8 * HOUR, y: 16, price: 118, xp: 64 },
  blueberry: { n: 'Táo mật', e: '🍎', lv: 19, seed: 1860, grow: 11 * HOUR, y: 7, price: 465, xp: 121 },   // 18/12/2026 (chủ web): 5 cây cấp 26–34 giữ lại khi bỏ bớt cây; đủ cấp thì tặng 3 hạt (giveHighSeeds). Chủ web: "giảm giờ cho các cây cấp cao, thời gian tăng đều": chín 10/11/12/13/14 giờ (trước 22–24), số quả và kinh nghiệm chỉnh để lãi mỗi giờ như cũ
  chestnut: { n: 'Hạt dẻ', e: '🌰', lv: 22, seed: 2280, grow: 14 * HOUR, y: 9, price: 570, xp: 168 },
  ginger: { n: 'Hướng dương', e: '🌻', lv: 22, seed: 2468, grow: 15 * HOUR, y: 9, price: 617, xp: 180, side: true },
  olive: { n: 'Dừa xiêm', e: '🥥', lv: 25, seed: 2400, grow: 17 * HOUR, y: 13, price: 600, xp: 221 },
  peanut: { n: 'Xoài cát', e: '🥭', lv: 28, seed: 2700, grow: 20 * HOUR, y: 15, price: 675, xp: 280 },
  lotus: { n: 'Kiwi', e: '🥝', lv: 31, seed: 2840, grow: 23 * HOUR, y: 19, price: 710, xp: 345 },
  yam: { n: 'Khoai lang tím', e: '🍠', lv: 31, seed: 2916, grow: 21 * HOUR, y: 17, price: 729, xp: 315, side: true },
  /* 21/12/2026 (chủ web: "cây mới mở cấp 35 và 39, 2 loại em tự chọn tên nghe sang 1 xíu, lên cấp nhận được 3 hạt giống"): cây chính tuyến nên lên cấp tặng LV_SEEDS = 3 hạt. Chín 24 giờ (không kéo quá 1 ngày), tăng số quả thay giờ; lời/giờ/ô ≈ 613 (cấp 35) và 708 (cấp 39), tiếp đà Kiwi 556. Biểu tượng cũ để Safari hiện được. */
  rose: { n: 'Hồng nhung Hoàng gia', e: '🌹', lv: 35, seed: 3040, grow: 24 * HOUR, y: 20, price: 760, xp: 395 },   /* chủ web "cân bằng với đồ cũ, trái cây tăng 1 ít": giá quả nhỉnh hơn Kiwi (710) một bậc */
  truffle: { n: 'Nấm Truffle trắng', e: '🍄', lv: 39, seed: 3280, grow: 24 * HOUR, y: 21, price: 820, xp: 430 },
  /* 26/12/2026 (chủ web: "3 cấp 1 loại cây mới đi"): từ cấp 39 trở lên cứ ba cấp một cây chính. Chủ web dặn thêm: sầu riêng, măng cụt chín quá 24 giờ, nên 30 và 36 giờ; sản lượng, kinh nghiệm, nguyên liệu tăng theo giờ */
  pitaya: { n: 'Thanh long ruột đỏ', e: '🌵', lv: 42, seed: 3520, grow: 24 * HOUR, y: 22, price: 880, xp: 465 },
  durian: { n: 'Sầu riêng', e: '🍈', lv: 45, seed: 3800, grow: 30 * HOUR, y: 27, price: 950, xp: 615 },
  mangosteen: { n: 'Măng cụt', e: '🟣', lv: 48, seed: 4080, grow: 36 * HOUR, y: 31, price: 1020, xp: 780 },
  /* 22/12/2026 (chủ web "event Tết", chọn "Cây Tết: bán giá cao + dâng mâm"): 3 CÂY TẾT (tet: 1) cấp 1, chỉ TRỒNG được trong dịp Tết (tetOpen); không tặng khi lên cấp, không vào đơn VIP, khỉ, người máy. Lãi mỗi giờ cao hơn cây thường cùng thời gian. */
  mai: { n: 'Hoa mai', e: '🌼', lv: 1, seed: 60, grow: 2 * HOUR, y: 5, price: 60, xp: 6, tet: 1, noMk: true },
  dao: { n: 'Hoa đào', e: '🌸', lv: 1, seed: 220, grow: 4 * HOUR, y: 6, price: 220, xp: 24, tet: 1, noMk: true },
  quat: { n: 'Cây quất', e: '🪴', lv: 1, seed: 380, grow: 8 * HOUR, y: 8, price: 380, xp: 48, tet: 1, noMk: true },   /* 22/12/2026 (chủ web "cây của event không giao dịch được"): không rao bán, rao mua, đổi, tặng, trồng giúp */
};
export const SIDE_CROPS = Object.keys(CROPS).filter(k => CROPS[k].side);   // cây phụ: chỉ có ở xe hạt giống
/* cây đã bỏ (18/12/2026): chỉ để ĐỔI đồ cũ (kho, ô đang trồng, tin rao) thành nguyên liệu rơi của chính cây đó theo giá (retireCrops) */
export const RETIRED_CROPS = { peach: { n: 'Đào tiên', e: '🍑', price: 228, y: 15, pool: ['honey', 'herb'] }, pear: { n: 'Lê ngọc', e: '🍐', price: 259, y: 15, pool: ['honey', 'mushroom'] }, lemon: { n: 'Chanh vàng', e: '🍋', price: 347, y: 16, pool: ['chili', 'oil'] }, tomato: { n: 'Cà chua', e: '🍅', price: 9, y: 8, pool: ['chili', 'herb'] }, melon: { n: 'Dưa hấu', e: '🍉', price: 12, y: 8, pool: ['flour', 'mushroom'] }, eggplant: { n: 'Cà tím', e: '🍆', price: 32, y: 10, pool: ['chili', 'herb'] }, sunflower: { n: 'Hướng dương', e: '🌻', price: 39, y: 12, pool: ['oil', 'honey'] }, broccoli: { n: 'Cà phê', e: '☕', price: 68, y: 12, pool: ['mushroom', 'chili'] }, apple: { n: 'Táo vàng', e: '🍎', price: 105, y: 12, pool: ['mushroom', 'herb'] }, pineapple: { n: 'Dứa mật', e: '🍍', price: 142, y: 13, pool: ['oil', 'herb'] }, banana: { n: 'Chuối ngự', e: '🍌', price: 157, y: 14, pool: ['honey', 'flour'] }, mango: { n: 'Xoài kim cương', e: '🥭', price: 186, y: 14, pool: ['mushroom', 'chili'] }, coconut: { n: 'Dừa xiêm', e: '🥥', price: 199, y: 15, pool: ['oil', 'flour'] }, kiwi: { n: 'Kiwi vàng', e: '🥝', price: 274, y: 16, pool: ['herb', 'chili'] }, cherry: { n: 'Anh đào', e: '🍒', price: 309, y: 16, pool: ['herb', 'flour'] }, honeydew: { n: 'Dưa lê', e: '🍈', price: 365, y: 17, pool: ['honey', 'flour'] }, avocado: { n: 'Bơ sáp', e: '🥑', price: 407, y: 17, pool: ['oil', 'mushroom'] }, greenapple: { n: 'Táo ngọc', e: '🍏', price: 453, y: 17, pool: ['mushroom', 'chili'] } };
/* 17/12/2026 (chủ web): THÊM CÂY CHO MỌI CẤP TỪ 7 ĐẾN 16 (trước đây thiếu cấp 7, 9, 10, 11, 13, 14, 15). Lãi mỗi giờ mỗi ô tăng đều theo cấp (cà tím ~73 xu/giờ … chuối ~572 xu/giờ). NEW_CROPS_1217 = cây mới để tặng giống bù một lần cho người đã qua cấp đó. */
export const NEW_CROPS_1217 = ['eggplant', 'potato', 'broccoli', 'grape', 'orange', 'pineapple', 'banana'];
export const PRODUCTS = {   // sản phẩm chăn nuôi (nằm chung kho với nông sản)
  egg: { n: 'Trứng gà', e: '🥚', price: 9 },
  duckegg: { n: 'Trứng vịt', e: '🥚', price: 18 },
  pork: { n: 'Thịt heo', e: '🥩', price: 110 },   /* 19/12/2026 (Fu): 🥓 trùng Giò chả, đổi 🥩 */
  milk: { n: 'Sữa', e: '🥛', price: 65 },
  antler: { n: 'Nhung hươu', e: '🦴', price: 1000 },
  scale: { n: 'Vảy rồng', e: '🔮', price: 7200 },
  koi: { n: 'Cá chép vàng', e: '🐠', price: 2600 },
  birdnest: { n: 'Tổ yến', e: '🪺', price: 12000 },
};
export const GOODS = {   // hàng chế biến ở xưởng
  cake: { n: 'Bánh kem', e: '🍰', price: 500 },   /* 21/12/2026 (chủ web duyệt tính lại xưởng): 440 → 500, bán thẳng lời ~36% (trước 20%, kém xa Bánh bí 130%) */
  cheese: { n: 'Phô mai', e: '🧀', price: 660 },
  jam: { n: 'Mứt dâu', e: '🥤', price: 150 },   /* 19/12/2026 (chủ web: mứt dâu và mật ong 🍯 giống nhau; chủ chọn "lấy cái ly nước màu đỏ"): 🥤, máy nào cũng hiện */
  pie: { n: 'Bánh bí', e: '🥧', price: 350 },
  wine: { n: 'Rượu nho', e: '🍷', price: 1250 },   /* 21/12/2026 (chủ web duyệt tính lại xưởng): 1.100 → 1.250, bán thẳng lời ~23% (trước 8%, làm 7,5 giờ lời 80 xu) */
  gio: { n: 'Giò chả heo', e: '🥓', price: 1040 },   // 18/12/2026 (chủ web): 6 MÓN XƯỞNG MỚI dùng thịt heo, trứng, sữa, trái cây (cấp mở 26–32), mỗi món có một Xưởng Làng riêng (VF_G3)
  flan: { n: 'Bánh flan', e: '🍮', price: 620 },
  bbao: { n: 'Bánh bao thịt', e: '🥟', price: 1130 },
  kem: { n: 'Kem trái cây', e: '🍨', price: 1630 },
  tiec: { n: 'Tiệc heo quay', e: '🍖', price: 2850 },
  hqua: { n: 'Hộp quà trái cây', e: '🧺', price: 4420 },
  ruoudua: { n: 'Rượu dừa', e: '🍶', price: 4250 },   /* 19/12/2026 (Fu): Xưởng Rượu thêm 2 món; giá ≈ 1,18 × nguyên liệu như Hộp quà */
  cocktail: { n: 'Cocktail kiwi', e: '🍸', price: 5030 },
  /* 21/12/2026 (chủ web "lên danh sách món xưởng, mở xưởng hoa"): XƯỞNG HOA cấp 35 làm từ 🌹 Hồng nhung Hoàng gia; món Truffle vào Bếp Tiệc. Giá ≈ 1,23 × nguyên liệu (bán thẳng lời ~23% như Rượu nho sau khi chỉnh), đơn hàng trả 1,8 × giá như hàng xưởng khác. */
  bohong: { n: 'Bó hồng Hoàng gia', e: '💐', price: 5400 },
  nuochoa: { n: 'Nước hoa hồng', e: '🌸', price: 5700 },
  giohoa: { n: 'Giỏ hoa trái cây', e: '🎀', price: 6000 },
  /* 26/12/2026 (chủ web: "tối nay lên plan làm cho xong kế hoạch cấp 50"): XƯỞNG SẤY (cấp 42) và TIỆM CHÈ (cấp 46) */
  camca: { n: 'Cám cá', e: '🫘', price: 400 },
  saythanhlong: { n: 'Thanh long sấy', e: '🍥', price: 6200 },
  sayxoai: { n: 'Xoài sấy dẻo', e: '🟨', price: 6400 },
  saysaurieng: { n: 'Sầu riêng sấy', e: '🫓', price: 6700 },
  saykiwi: { n: 'Kiwi sấy', e: '🫕', price: 7500 },
  chethanhlong: { n: 'Chè thanh long', e: '🍧', price: 4500 },
  chesaurieng: { n: 'Chè sầu riêng', e: '🥮', price: 4800 },
  chemangcut: { n: 'Chè măng cụt', e: '🍘', price: 6300 },
  yenchung: { n: 'Yến chưng', e: '🍡', price: 19200 },
  mytruffle: { n: 'Mì Ý nấm Truffle', e: '🍝', price: 6250 },   // 17/12/2026 (chủ web): xưởng làng thứ 4 — Xưởng Rượu
};
/* 18/12/2026 (chủ web): NGUYÊN LIỆU TĂNG GẤP ĐÔI nhưng mỗi mẻ vẫn ra 1 thành phẩm, thành phẩm TĂNG GIÁ gấp đôi (giữ nguyên tỉ lệ lời, lời tuyệt đối gấp đôi). Cùng ngày: THỜI GIAN LÀM TĂNG GẤP 3 (sản lượng mỗi giờ giảm còn 1/3) nên lời mỗi giờ ≈ 2/3 so với trước khi chỉnh. */
export const ORDER_GOODS_LV = { jam: 20, pie: 20, cake: 20, cheese: 20 };   // 18/12/2026 (chủ web): HÀNG XƯỞNG CHỈ XUẤT HIỆN TRONG ĐƠN TỪ CẤP 20 (dưới cấp 20 đơn không đòi hàng xưởng dù đã xây xưởng), và GẮN THEO CẤP: 4 món cũ từ cấp 20, món mới có RECIPES[g].lv (26–32). Món cấp thấp vẫn xoay vòng chen cùng món cấp cao.
export const goodsLv = g => ((RECIPES[g] && RECIPES[g].lv) || ORDER_GOODS_LV[g] || 0);
export const ORDER_FAC_LV = 20, FAC_FORCE_P = 0.75;   // 18/12/2026 (chủ web): CẤP CÀNG CAO TỈ LỆ ĐƠN CÓ HÀNG XƯỞNG CÀNG CAO (cấp 20 ~84%, 28 ~90%, 30 ~97%, 36+ 100%): xác suất ép thêm 1 món vào đơn chưa có hàng xưởng (facForceP)
export const facForceP = lv => (lv >= ORDER_FAC_LV ? 1 : 0);   // 18/12/2026 (chủ web): LÀM CHẬM NHỊP GIAO ĐƠN BẰNG HÀNG XƯỞNG (giống Hay Day: thời gian làm hàng là thứ giữ nhịp): từ cấp 20 ĐƠN NÀO CŨNG có ít nhất 1 món xưởng
export const FAC_TWO_P = lv => (lv >= 35 ? 0.9 : lv >= 30 ? 0.8 : lv >= 25 ? 0.65 : 0.5);   /* 20/12/2026 (chủ web "tăng đơn hàng có hàng xưởng lên", chọn cả hai): xác suất món xưởng thứ hai +0,25 (trước 0,25/0,4/0,55/0,7) */
export const ORD_GOODS_X = 1.4, ORD_GOODS_MORE = 0;   /* 20/12/2026: hàng xưởng trong đơn trả 200% giá bán (đồ chuồng giữ 130%). ORD_GOODS_MORE (đòi thêm cái mỗi món xưởng) để 0: thử +1 thì 5 đơn/ngày cần 43–55 giờ công xưởng nhà (t119 trần 36) và chỉ kịp ~2,6 đơn/ngày (t134), nên chỉ tăng XÁC SUẤT món xưởng thứ hai */   // xác suất đơn đòi thêm món xưởng THỨ HAI (khác món đầu)
export const ORD_GOODS_XK = { bohong: 1.25, nuochoa: 1.25, giohoa: 1.25, mytruffle: 1.25, saythanhlong: 1.25, sayxoai: 1.25, saysaurieng: 1.25, saykiwi: 1.25, chethanhlong: 1.25, chesaurieng: 1.25, chemangcut: 1.25, yenchung: 1.25 };   /* 21/12/2026 (chủ web chọn "số 2": hạ thưởng riêng 4 món mới trong đơn): món Xưởng Hoa + Mì Truffle hệ số 1,67 × ORDER_GOLD_X 0,9 ≈ 1,5 × giá (món khác ORD_GOODS_X = 2 → 1,8) */
export const ORDER_SKIP = ['flan', 'camca'];   /* 19/12/2026 (Fu): bỏ Bánh flan khỏi Xưởng Bếp Tiệc (trùng nguyên liệu Bánh kem) nên đơn hàng không đòi nữa; công thức giữ lại để hàng đang làm dở vẫn thu được, Xưởng Làng Bánh flan giữ nguyên */   // 18/12/2026 (chủ web): Xưởng Rượu cấp 25 nên Rượu nho vào đơn hàng từ cấp 25 (trước đây bị loại)   // 17/12/2026: Rượu nho chỉ để bán/xưởng làng, đơn hàng KHÔNG đòi (giữ cân bằng giờ công xưởng)
export const RECIPES = {
  jam: { need: { strawberry: 12 }, time: 135 * MIN },
  cake: { need: { egg: 12, milk: 4 }, time: 270 * MIN },
  cheese: { need: { milk: 6 }, time: 340 * MIN },
  pie: { need: { pumpkin: 4, egg: 8 }, time: 225 * MIN },
  wine: { need: { grape: 12 }, time: 450 * MIN, lv: 25 },
  gio: { need: { pork: 6, duckegg: 8 }, time: 340 * MIN, lv: 30 },   // lv = cấp tối thiểu để làm món này (xưởng nhà) và để món vào đơn hàng
  flan: { need: { milk: 4, duckegg: 10 }, time: 225 * MIN, lv: 30 },
  bbao: { need: { pork: 4, egg: 10, potato: 6 }, time: 340 * MIN, lv: 30 },
  kem: { need: { milk: 6, orange: 8 }, time: 450 * MIN, lv: 30 },
  tiec: { need: { pork: 8, duckegg: 10, orange: 10 }, time: 450 * MIN, lv: 30 },
  hqua: { need: { orange: 16, grape: 22 }, time: 450 * MIN, lv: 30 },
  ruoudua: { need: { olive: 6 }, time: 450 * MIN, lv: 28 },
  cocktail: { need: { lotus: 6 }, time: 450 * MIN, lv: 32 },
  bohong: { need: { rose: 6 }, time: 450 * MIN, lv: 35 },   /* 21/12 chủ web "cân bằng với đồ xưởng cũ, món tăng 1 ít": như Rượu dừa/Cocktail (6 quả, lời ~18%), giá nối tiếp Cocktail 5.030 → 5.400 → 5.700 → 6.000 → 6.250 */
  nuochoa: { need: { rose: 6, milk: 4 }, time: 450 * MIN, lv: 36 },
  giohoa: { need: { rose: 4, orange: 10, grape: 10 }, time: 450 * MIN, lv: 37 },
  mytruffle: { need: { truffle: 6, egg: 12, milk: 4 }, time: 450 * MIN, lv: 39 },
  camca: { need: { corn: 100, pumpkin: 50, potato: 24 }, time: 45 * MIN, lv: 42, out: 5 },   // 26/12/2026 (chủ web: "xây nhà máy làm thức ăn cá cạnh ao"): một mẻ 5 bao, một bao một con cá ăn 1 giờ
  saythanhlong: { need: { pitaya: 6 }, time: 450 * MIN, lv: 42 },
  sayxoai: { need: { peanut: 8 }, time: 450 * MIN, lv: 43 },
  saysaurieng: { need: { durian: 6 }, time: 450 * MIN, lv: 45 },
  saykiwi: { need: { lotus: 9 }, time: 450 * MIN, lv: 47 },
  chethanhlong: { need: { pitaya: 4, milk: 4 }, time: 450 * MIN, lv: 46 },
  chesaurieng: { need: { durian: 4, milk: 4 }, time: 450 * MIN, lv: 47 },
  chemangcut: { need: { mangosteen: 5, milk: 4 }, time: 450 * MIN, lv: 48 },
  yenchung: { need: { birdnest: 1, lotus: 6 }, time: 450 * MIN, lv: 49 },
};
export const FACTORY = [20000, 3000, 5000, 8000, 12000, 17000, 23000, 30000, 40000].map(cost => ({ cost }));   // cấp N = N ô xếp hàng (làm lần lượt từng món), tối đa 9; càng nhiều ô giá mở càng cao (17/12/2026, chủ web: trước chỉ 3 ô)
/* ======== nguyên liệu (rơi khi thu hoạch) + đơn hàng thị trấn: mỗi người rơi NHIỀU 2 loại, VỪA 2 loại, ÍT 2 loại (khác nhau theo từng người, theo F.mp) nên phải giao dịch với nhau mới đủ làm đơn ======== */
/* 18/12/2026 (chủ web): GIÁ GỐC nguyên liệu rơi TĂNG GẤP 3 LẦN giá cũ (thị giá, giá bán hệ thống, mốc chống bán phá giá ở Chợ). Giá rao tối đa ở Chợ = 50 lần giá gốc mới (MATS_MAX_X). Thưởng đơn hàng, đơn VIP và vốn/sản lượng xưởng làng vẫn tính theo giá CŨ (MATS_P0) để không làm tăng tiền thưởng hay lệch cân bằng đã chỉnh. */
export const MATS_P0 = { herb: 8, mushroom: 9, honey: 11, oil: 7, chili: 9, flour: 7 };
/* 19/12/2026 khuya (Fu: nguyên liệu 21–33 xu bèo quá, đề nghị 50–70): giá gốc nguyên liệu rơi lên 50–65 xu (thảo mộc 55, nấm 60, mật ong 65, dầu ăn 50, ớt bột 60, bột mì 50). Thưởng đơn hàng vẫn tính theo MATS_P0 nên không đổi; Xưởng Làng suất mới tính vốn theo giá này nên nhận về nhiều món hơn. */
export const MATS = {
  herb: { n: 'Gói thảo mộc', e: '🍵', price: 55 },
  mushroom: { n: 'Nấm khô', e: '🥫', price: 60 },
  honey: { n: 'Hũ mật ong', e: '🍯', price: 65 },
  oil: { n: 'Chai dầu ăn', e: '🧴', price: 50 },
  chili: { n: 'Ớt bột', e: '🧂', price: 60 },
  flour: { n: 'Túi bột mì', e: '🛍️', price: 50 },
};
export const sellPriceOf = c => ((THING[c] || {}).price || 0);   // giá bán cho hệ thống = giá gốc
const pr0 = k => (MATS_P0[k] != null ? MATS_P0[k] : ((THING[k] || {}).price || 0));
export const THING = { ...CROPS, ...PRODUCTS, ...GOODS, ...MATS };
export const FERT = {   // 17/12/2026 (chủ web): LÀM LẠI PHẦN PHÂN. Không cần mua dự trữ nữa: chọn loại phân rồi chạm vào ô, xu bị TRỪ THẲNG theo từng lần bón (còn phân cũ trong kho F.fz thì dùng hết trước, miễn phí). Giá TĂNG THEO GIÁ TRỊ CÂY (một lứa = sản lượng × giá bán) nên cây rẻ bón rất rẻ, cây đắt bón mới tốn: giá = max(giá sàn, tỉ lệ × giá trị một lứa).
  fert: { n: 'Phân bón', e: '🌿', lv: 3, price: 25, d: 'Cây đang lớn thu thêm quả (ít nhất +1). Cây càng cao cấp thì thêm càng ít: cây cấp 1 thêm 30%, mỗi cấp bớt 0,5%, cây cấp 25 còn 18%. Giá cố định 25 xu mỗi lần bón. Mỗi ô bón một lần, dùng chung được với phân tăng tốc.' },
  speed: { n: 'Phân tăng tốc I', e: '💨', lv: 3, price: 50, cut: 0.10, rate: 0.04, d: 'Cây lớn nhanh hơn 10%. Giá = 4% giá trị một lứa (tối thiểu 50 xu).' },
  speed2: { n: 'Phân tăng tốc II', e: '🚀', lv: 4, price: 125, cut: 0.20, rate: 0.10, d: 'Cây lớn nhanh hơn 20%. Giá = 10% giá trị một lứa (tối thiểu 125 xu).' },
  boost: { n: 'Phân siêu tốc', e: '⚡', lv: 4, price: 375, cut: 0.30, rate: 0.24, d: 'Cây lớn nhanh hơn 30%. Giá = 24% giá trị một lứa (tối thiểu 375 xu).' },
/* 22/12/2026 (chủ web "Tăng giá xẻng xúc phân lên 200 1 cái", rồi "lên 1000 1 cái"): 30 → 1000 xu */
  wash: { n: 'Xẻng hốt phân', e: '🪏', lv: 3, price: 1000, d: 'Sau khi bị ỉa bậy: chạm vào ô để xúc sạch, MIỄN phí dọn xác cây và trồng lại được ngay (khỏi chờ 1 giờ). Mỗi lần dùng hết 1 xẻng.' },
};
export const SPEED_KEYS = ['speed', 'speed2', 'boost'], SPEED_FLAG = { speed: 'sp', speed2: 'sq', boost: 'b' };   // mỗi ô chỉ dùng MỘT loại phân tăng tốc
/* giá một lần bón: phân thêm quả cố định; phân tăng tốc theo giá trị một lứa của cây (cây rẻ thì chạm giá sàn) */
export const cropRev = c => (CROPS[c] ? CROPS[c].y * CROPS[c].price : 0);
export const fertCost = (k, c) => { const X = FERT[k]; if (!X) return 0; if (!X.rate) return X.price; return Math.max(X.price, Math.round(X.rate * cropRev(c) / 5) * 5); };
export const fertGain = (k, c) => (k === 'fert' ? fertMore(c) * ((CROPS[c] || {}).price || 0) : Math.round((FERT[k].cut || 0) * cropRev(c)));   // giá trị đem lại (xu) để biết có lời không
/* 20/12/2026 (chủ web "mở rộng kho phân bón"): kho mỗi loại phân 30 → 300 bao (đủ chứa quà Vua Thần Khỉ ước được mùa 250 bao) */
export const FERT_MAX = 500, FERT_YIELD = 0.3, BOOST_CUT = 0.30, SPEED2_CUT = 0.20, SPEED_CUT = 0.10;
export const FERT_FEE = { fert: 0, boost: 0 };   // 16/12/2026 (chủ web): mua phân rồi thì bón KHÔNG tốn phí nữa (trước đây phí 10%/15% giá hạt của cây)
export const fertFee = (k, c) => Math.floor(((CROPS[c] || {}).seed || 0) * (FERT_FEE[k] || 0));
export const ITEMS = {
  dog: { n: 'Chó giữ nhà', e: '🐕', lv: 5, price: 150, dur: 24 * HOUR, d: 'Mua một lần, nuôi mãi, nhưng cửa hàng chỉ bán 1 con mỗi tuần. Kẻ trộm/phá hoại có thể bị cắn: hụt và bị phạt xu. Phải CHO ĂN mỗi ngày, đói quá lâu thì chó chết. Chó bị trộm thì phải lên Chợ mua lại. Nâng cấp để cắn trúng nhiều hơn.' },
  scare: { n: 'Bù nhìn', e: '🧑‍🌾', lv: 4, price: 100, dur: 24 * HOUR, d: 'Kẻ trộm/phá hoại có thể sợ bỏ chạy (24 giờ). Nâng cấp để dọa trúng nhiều hơn.' },
  fence: { n: 'Rào tre', e: '🎋', lv: 6, price: 120, dur: HOUR, d: 'Khoá vườn: không ai trộm hay phá được. Nâng cấp để rào giữ lâu hơn (cấp 0: 1 giờ, cấp 5: 6 giờ).' },
  rush: { n: 'Phí ship hỏa tốc', e: '🚀', lv: 4, price: 500, rush: true, d: 'Đơn thường đang giao: giao ngay. Đơn VIP đang giao: rút ngắn 6 giờ. Không cần mua trước: dùng thẳng ở tab Đơn hàng, trả PHÍ SHIP HỎA TỐC theo giá trị đơn (lần 1–5 trong ngày 10% thưởng của đơn, lần 6–15 20%, lần 16–25 40%; tối thiểu 50 xu). Mỗi ngày tối đa 25 lần.' },
  cart: { n: 'Xe rùa', e: '🛺', lv: 10, price: 3000, cart: true, d: 'Xe rùa đẩy tượng về: dùng 1 cái mỗi chuyến để (1) lấy tượng nhà mình từ ⛩️ Chùa (tab Chợ) về Kho, hoặc (2) qua vườn người khác đẩy tượng nhà mình đang chưng ở đó về Kho. Mua cất trong Kho.' },
  bua: { n: 'Bùa giữ đất', e: '📿', lv: 15, price: 50000, ng: true, d: 'Dùng kèm khi NÂNG CẤP ĐẤT ở 🏛️ Sở Địa Chính (trang Home): nếu nâng thất bại thì ô đất KHÔNG bị rớt cấp. Mất 1 bùa mỗi lần dùng, dù thành hay bại.' },   /* 19/12/2026 (chủ web): bùa cho nâng cấp đất */
  /* 22/12/2026 (chủ web "thêm bùa tăng % đập ô đất, bùa to nhất 10%, mỗi lần đập dùng được 2 bùa"): 3 cỡ bùa may mắn; giá do em đặt */
  may1: { n: 'Bùa may mắn nhỏ (+3%)', e: '🍀', lv: 15, price: 60000, ng: true, d: 'Dùng kèm khi NÂNG CẤP ĐẤT ở 🏛️ Sở Địa Chính: tỉ lệ thành công +3%. Mỗi lần nâng gắn được tối đa 3 bùa may mắn. Mất bùa dù thành hay bại.' },
  may2: { n: 'Bùa may mắn vừa (+6%)', e: '🌟', lv: 15, price: 150000, ng: true, d: 'Dùng kèm khi NÂNG CẤP ĐẤT: tỉ lệ thành công +6%. Mỗi lần nâng gắn được tối đa 3 bùa may mắn. Mất bùa dù thành hay bại.' },
  may3: { n: 'Bùa may mắn lớn (+10%)', e: '💫', lv: 15, price: 300000, ng: true, noShop: true,   /* 22/12/2026 (chủ web "cửa hàng k bán thẻ 10%"): chỉ ra từ cá chép */ d: 'Dùng kèm khi NÂNG CẤP ĐẤT: tỉ lệ thành công +10%. Mỗi lần nâng gắn được tối đa 3 bùa may mắn. Mất bùa dù thành hay bại.' },
  trap: { n: 'Bẫy kẹp', e: '🪤', lv: 3, price: 50, cnt: true, max: 3, d: 'Mỗi cái bẫy kẻ xấu một lần: có thể sập khi có người trộm/phá, kẻ đó bị phạt nặng và bị lộ mặt (dùng hết thì mua lại). Nâng cấp để sập nhiều hơn.' },
};
/* cấp độ món phòng thủ (F.up['g_'+k], 0..5): bắt đầu tỉ lệ thấp, nâng dần. fence: số giờ giữ vườn. */
export const GUARD = {
  dog: { rate: [0.2, 0.25, 0.3, 0.35, 0.4, 0.5], mul: 1 },   // 17/12/2026 (chủ web): chó giữ nhà cấp 5 cắn 50% thôi (trước 70%)
  scare: { rate: [0.1, 0.15, 0.2, 0.25, 0.3, 0.4], mul: 0.7 },
  trap: { rate: [0.2, 0.25, 0.3, 0.35, 0.4, 0.5], mul: 0.5 },   // 17/12/2026 (chủ web): bẫy cấp 5 sập 50% thôi (trước 75%)
  fence: { hours: [1, 1.5, 2, 3, 4, 6], mul: 1.2 },
};
export const GUARD_COST = [100, 300, 800, 2000, 5000], GUARD_MAX = 5;
export const glv = (F, k) => Math.max(0, Math.min(GUARD_MAX, Math.floor(+(F && F.up && F.up['g_' + k]) || 0)));
export const guardRate = (F, k) => GUARD[k].rate[glv(F, k)];
export const fenceHours = F => GUARD.fence.hours[glv(F, 'fence')];
export const guardCost = (F, k) => { const l = glv(F, k); return l >= GUARD_MAX ? 0 : Math.round(GUARD_COST[l] * GUARD[k].mul); };
export function buyGuard(F, k) {
  if (!GUARD[k] || !ITEMS[k]) return no('Không có món này.'); const c = guardCost(F, k);
  if (!c) return no('Món này đã nâng tối đa.'); if (F.gold < c) return no(`Cần ${c} xu để nâng cấp ${ITEMS[k].n}.`);
  F.up = F.up || {}; F.gold -= c; F.up['g_' + k] = glv(F, k) + 1; return ok(`Đã nâng ${ITEMS[k].n} lên cấp ${glv(F, k)}!`);
}
THING.dog = { n: 'Chó', e: '🐕', price: ITEMS.dog.price, hidden: true };
THING.statue = { n: 'Tượng Thần Nông', e: '🗿', price: 1000, hidden: true, noNpc: true };   // chỉ để hiện trong chợ (chó trộm được rao bán); không nằm trong kho nông sản
/* VẬT PHẨM VIP (quý hiếm), mỗi loại có nguồn rơi riêng. KHÔNG bán cho thị trấn (NPC), không tặng; RAO BÁN / mua / đổi ở Chợ được. price chỉ là GIÁ THAM KHẢO.
   Rơi theo thời gian: xác suất GEM_RATE mỗi GIỜ (ô cây lớn, hoặc mỗi giờ sinh sản của một sản phẩm chuồng). tier 2 = cực hiếm, chỉ người có chuồng hươu/rồng. */
export const VIPS = {   // w = độ hiếm (≈ số ngày công cần để có 1 cái so với Ngọc Thần Nông = 1); thưởng đơn VIP tăng theo tổng độ hiếm; giá tham khảo = 10.000 × w
  gem: { n: 'Ngọc Thần Nông', e: '💠', w: 1, price: 5000, tier: 1, how: 'Rơi khi THU HOẠCH cây (tỉ lệ cao nhất trong các vật phẩm VIP; 2 cây đầu là cà rốt, dâu tây không ra)' },
  phoenix: { n: 'Trứng Phượng Hoàng', e: '🪺', w: 1.5, price: 7500, tier: 1, how: 'Rơi khi THU TRỨNG ở Chuồng gà, Chuồng vịt, hoặc hiếm hơn khi THU HOẠCH cây' },
  royal: { n: 'Bình Sứ Hoàng Gia', e: '🏺', w: 2.2, price: 11000, tier: 1, how: 'Rơi khi THU THỊT, SỮA ở Chuồng heo, Chuồng bò, hoặc hiếm hơn khi THU HOẠCH cây' },
  seal: { n: 'Ấn Thương Hội', e: '🏅', w: 4.5, price: 22500, tier: 1, how: 'Hiếm rơi (2%) mỗi lần GIAO XONG một đơn hàng thường' },
  jade: { n: 'Ngọc Hươu Thần', e: '🧿', w: 6, price: 30000, tier: 2, how: 'Rơi khi THU NHUNG ở Chuồng hươu thần, hoặc cực hiếm khi THU HOẠCH cây' },
  heart: { n: 'Tim Rồng', e: '🐲', w: 8, price: 40000, tier: 2, how: 'Rơi khi THU VẢY ở Chuồng rồng, hoặc cực hiếm khi THU HOẠCH cây' },
};
for (const [k, v] of Object.entries(VIPS)) THING[k] = { n: v.n, e: v.e, price: v.price, vip: true };
/* 18/12/2026 (chủ web): CÂY PHỤ chỉ rơi QUẢ + NGUYÊN LIỆU HIẾM của nó (tỉ lệ thấp) + rất hiếm 1 trong 2 NGỌC VIP 2 của nó; không rơi nguyên liệu thường, không rơi vật phẩm VIP cũ. 6 ngọc dùng cho 6 bậc ĐƠN VIP 2. Tỉ lệ tính theo số giờ cây đã lớn nên cây ngắn/dài như nhau theo thời gian. Không bán cho thị trấn, không tặng; rao bán ở Chợ được. */
/* 19/12/2026 11:02 (Funkyydota: Edge không hiện 🫑): bellpepper Ớt chuông → Dưa hấu 🍉, chiliex Tinh chất ớt → Nước cốt dưa hấu 🧃. */
/* 19/12/2026 (chủ web: "cây cấp thấp tên bình dân, tên sang để cho cấp sau"): peanut Xoài kim cương → Xoài cát, yam Khoai Tím Okinawa → Khoai lang tím. */
/* 19/12/2026 10:16 (Funkyydota: tên gần gũi, đồ Tây như Ô liu/Truffle để cấp 40–50): olive Ô liu Hoàng Gia 🫒 → Dừa xiêm 🥥, lotus Nấm Truffle Trắng → Kiwi 🥝, giữ khoá. */
/* 19/12/2026 (chủ web chuyển yêu cầu người chơi Funkyydota: Safari không hiện 🫐 🫚 🪻): ĐỔI TÊN + biểu tượng, GIỮ KHOÁ: blueberry Việt quất→Táo mật 🍎, ginger Gừng→Hướng dương 🌻 (Tinh dầu gừng→Tinh dầu hướng dương), peanut Nhụy Nghệ Tây→Xoài kim cương 🥭. Kho, đơn, chợ của người chơi giữ nguyên vì khoá không đổi. */
export const RARE_MATS = { chiliex: { n: 'Nước cốt dưa hấu', e: '🧃', price: 3000, crop: 'bellpepper' }, gingeroil: { n: 'Tinh dầu hướng dương', e: '🧪', price: 6000, crop: 'ginger' }, yamflour: { n: 'Bột khoai tím', e: '🫙', price: 9000, crop: 'yam' } };
export const VIP2_GEMS = { ruby: { n: 'Hồng ngọc', e: '🔴', price: 60000, crop: 'bellpepper' }, sapphire: { n: 'Lam ngọc', e: '🔵', price: 80000, crop: 'bellpepper' }, emerald: { n: 'Lục bảo', e: '🟢', price: 100000, crop: 'ginger' }, amethyst: { n: 'Thạch anh tím', e: '🟣', price: 120000, crop: 'ginger' }, topaz: { n: 'Hoàng ngọc', e: '🟡', price: 150000, crop: 'yam' }, diamond: { n: 'Kim cương', e: '💎', price: 200000, crop: 'yam' } };
export const VIP2_KEYS = Object.keys(VIP2_GEMS), RARE_P_H = 0.03, GEM_P = 0.005;   /* chủ web: ngọc 0,5% mỗi vụ cho cả 3 cây phụ (gừng, khoai tím trước cao quá) */   /* nguyên liệu hiếm 3% mỗi GIỜ cây lớn (ớt chuông ~10%/vụ, gừng ~45%, khoai tím ~63%) */
for (const [k, v] of Object.entries({ ...RARE_MATS, ...VIP2_GEMS })) THING[k] = { n: v.n, e: v.e, price: v.price, vip: true, rare2: true };
/* 18/12/2026 (chủ web: "thôi không quy đổi nữa, đồ có trong kho chuyển về như cũ, cây đã bị xoá thì chỉ có thể bán cho hệ thống"): cây đã bỏ vẫn là món trong kho (old: true), CHỈ bán cho thị trấn; không trồng, không vào đơn, không rao/mua ở Chợ, không tặng */
/* 19/12/2026: cây mới đổi tên trùng tên cây cũ (Hướng dương, Dừa xiêm, Dưa hấu…) nên cây đã bỏ có thêm chữ "(cũ)" cho khỏi nhầm */
for (const [k, v] of Object.entries(RETIRED_CROPS)) THING[k] = { n: v.n + ' (cũ)', e: v.e, price: v.price, old: true, hint: 'cây đã bỏ, chỉ bán cho thị trấn' };
/* 19/12/2026 (chủ web: "thêm tính năng nâng cấp ô đất", "nâng cấp có tỷ lệ rớt", "tạo thêm một cái gì để nâng cấp đất", "cây chín nhanh hơn và số trái cây nhiều hơn"):
   NÂNG CẤP ĐẤT. Mỗi ô nâng riêng (F.dl = { 'số ô': cấp }), tối đa SOIL_MAX cấp, từ cấp người chơi SOIL_LV. Mỗi lần nâng tốn PHÙ SA + xu, có tỉ lệ thành công SOIL_P;
   thất bại thì mất phù sa và xu, lên cấp SOIL_DROP_FROM trở lên thì RỚT 1 CẤP (trừ khi dùng 📿 Bùa giữ đất). Đất cấp L: cây GIEO SAU ĐÓ chín nhanh hơn SOIL_CUT[L] (p.gd)
   và ra thêm SOIL_MORE[L] số quả (p.gy, phần lẻ xét theo xác suất cố định lúc gieo). PHÙ SA 🟤 rơi khi thu hoạch: xác suất = SOIL_DROP_H × số giờ chín gốc của cây (cà rốt gần như không rơi), tối đa SOIL_DROP_MAX; rao Chợ, tặng được, thị trấn không mua. */
export const SOIL_LV = 15, SOIL_MAX = 5, SOIL_CUT = [0, 0.04, 0.08, 0.12, 0.24, 0.40], SOIL_MORE = [0, 0.05, 0.10, 0.15, 0.30, 0.50];   /* 19/12/2026 (chủ web: "gấp đôi"): chín nhanh 4–20%, thêm quả 5–25% (trước 2–10% / 2–10%) */
export const SOIL_NEED = [0, 5, 10, 20, 40, 80], SOIL_XU = [0, 5000, 20000, 50000, 120000, 300000], SOIL_P = [0, 0.6, 0.45, 0.3, 0.11, 0.06], SOIL_DROP_FROM = 4;   /* 21/12/2026 lần 2 (chủ web "tỷ lệ đập trúng của ô 4 và 5 thấp xuống một chút"): cấp 4: 14% → 11%, cấp 5: 8% → 6% */   /* 21/12/2026 (chủ web "phù sa cấp 4 và 5 giảm tỷ lệ thành công đi"): cấp 4: 19% → 14%, cấp 5: 11% → 8% (khoảng 3/4 như lần giảm trước) */   /* 19/12/2026 (chủ web: "giảm tỉ lệ đập thành công lại", rồi "giảm tỉ lệ thành công 3/4"): 60/45/30/19/11% (lần trước 80/60/40/25/15%, đầu tiên 100/80/60/40/25%) */
export const SOIL_KEY = 'phusa', SOIL_DROP_H = 0.13, SOIL_DROP_MAX = 3;   /* 19/12/2026 chiều (chủ web: "mỗi ngày thông thường rơi tầm 50 phù sa"): KỲ VỌNG số phù sa mỗi lần thu = 0,13 × giờ chín gốc (tối đa 3); phần nguyên chắc chắn rơi, phần lẻ theo xác suất. 24 ô ≈ 50/ngày người chơi thường */   /* 19/12/2026 (chủ web, chỉnh nhiều lần; lần cuối "giảm tỉ lệ rơi phân nửa"): tối đa 2% mỗi lần thu (cây ≥ 17 giờ), cây ngắn ít hơn theo giờ chín (0,12%/giờ) ≈ 0,5 phù sa/ngày với 24 ô cây lâu chín */
THING[SOIL_KEY] = { n: 'Phù sa', e: '🟤', price: 500, vip: true, hint: 'nâng cấp đất ở Sở Địa Chính', use: '🟫 Dùng để NÂNG CẤP Ô ĐẤT ở 🏛️ Sở Địa Chính (trang Home): đất cấp cao cây chín nhanh hơn, ra thêm quả.', go: 'land' };   /* 19/12/2026: use/go hiện rõ công dụng + nút đi tới trong Kho */
export const soilLv = (F, i) => Math.max(0, Math.min(SOIL_MAX, Math.floor(+((F && F.dl) || {})[i]) || 0));
export const soilDropP = c => (CROPS[c] ? Math.min(SOIL_DROP_MAX, SOIL_DROP_H * CROPS[c].grow / (60 * 60 * 1000)) : 0);
export const soilDropN = (c, rnd = Math.random) => { const e = soilDropP(c), f = Math.floor(e); return f + (rnd() < e - f ? 1 : 0); };
export const soilExtra = (y, l, seed) => { const e = y * (SOIL_MORE[l] || 0), f = Math.floor(e); return f + (((Math.floor(+seed) >>> 0) % 1000) / 1000 < e - f ? 1 : 0); };
/* 18/12/2026 (chủ web: "24 ô bằng tiền, ô thứ 25 phải đấu giá"): mở bằng xu tối đa LAND_MAX = MAX_PLOTS (24) ô; từ ô 25 chỉ có qua ĐẤU GIÁ. (Vật liệu mở đất Sổ đỏ/Cọc mốc/Búa làm thử cùng ngày đã BỎ, chưa từng lên web.) */
export const LAND_MAX = MAX_PLOTS;
/* 18/12/2026 (chủ web): ĐẤU GIÁ Ô ĐẤT mỗi ngày. Chỉ ai có 🎟️ VÉ MỜI (rơi khi thu hàng ở xưởng nhà, AU_TICKET_P mỗi món; không rao chợ, không tặng) mới vào phiên được (vào phiên tốn 1 vé). Phiên mở AU_OPEN_H giờ, đóng AU_CLOSE_H giờ (giờ VN); ra giá trong AU_EXT cuối thì phiên kéo dài thêm AU_EXT. Mỗi lần ra giá phải cao hơn giá đang dẫn ít nhất AU_STEP (và ít nhất AU_STEP_MIN xu). 18/12 (chủ web chốt lại): phiên 8h–15h; ra giá TRỪ THẲNG TIỀN TRONG TÚI (F.gold, không dùng tiền ngân hàng, không đấu bằng vật phẩm), lần sau của cùng người chỉ trừ thêm PHẦN CHÊNH (lần 1 50k trừ 50k, lần 2 70k trừ thêm 20k); xu chỉ hoàn khi phiên CHỐT mà mình không thắng. Người ra giá cao nhất lúc đóng phiên THẮNG: xu bị đốt; vườn CHƯA mở hết ô mua được (LAND_MAX) thì ô thắng tính vào ô mua được (như mua thêm 1 ô, ô kế tiếp vẫn giá/vật liệu như thường); vườn ĐÃ ĐẦY thì cộng thêm 1 Ô ĐẤU GIÁ (F.xa) ngoài số đó. Tối đa AU_MAX_X ô đấu giá mỗi người. Dữ liệu phiên: farm/dg = { d: ngày, b: giá dẫn, w: mã người dẫn, n: tên, e: giờ đóng, k: số lần ra giá, r: {mã: tên người vào phiên}, l: kết quả phiên trước {d,w,n,b}, x: 1 khi đã báo kết quả }. Phần giữ xu của từng người: F.au = { j: ngày đã vào phiên, p: xu đang giữ }. */
export const AU_TICKET = 'vedg', AU_TICKET_P = 0.03, AU_OPEN_H = 8, AU_CLOSE_H = 15, AU_EXT = 5 * MIN, AU_MIN = Math.ceil(120 * (MAX_PLOTS - START_PLOTS) ** 2 / 10000) * 10000 /* 18/12/2026 (chủ web): khởi điểm phải LỚN HƠN giá ô 24 mở bằng xu (plotCost(23) = 38.880) ⇒ 40.000 */, AU_STEP = 0.05, AU_STEP_MIN = 1000, AU_MAX_X = 10, AU_START_N = 5;
/* 18/12/2026 (chủ web): phải có AU_START_N = 5 người ĐĂNG KÝ thì phiên mới bắt đầu ra giá (trong giờ mở). Đăng ký thì TRỪ VÉ ngay (giữ vé); cổng đăng ký mở suốt cho tới khi đủ người; chưa đủ người mà qua ngày thì danh sách đăng ký (farm/dg/r) giữ nguyên sang ngày sau, không tốn thêm vé. Vé chỉ coi là mất khi phiên đấu giá chạy xong có người thắng (khi đó danh sách đăng ký xoá để đợt sau đăng ký lại). */
THING[AU_TICKET] = { n: 'Vé mời đấu giá đất', e: '🎟️', price: 0, noNpc: true, nt: true, hint: 'vào phiên đấu giá ô đất mỗi ngày, không rao chợ, không tặng' };
const auBase = d => d * 24 * HOUR - 7 * HOUR;   // 00:00 giờ Việt Nam của ngày d
export const auOpenAt = d => auBase(d) + AU_OPEN_H * HOUR, auCloseAt = d => auBase(d) + AU_CLOSE_H * HOUR;
export const auFresh = d => ({ d, b: 0, w: '', n: '', e: auCloseAt(d), k: 0, r: {} });
/* phiên của hôm nay + kết quả phiên trước, từ dữ liệu farm/dg (có thể còn là phiên của ngày cũ) */
/* h = sổ người thắng theo ngày {ngày: mã} (giữ AU_KEEP ngày) để người thắng vắng mặt nhiều ngày vẫn nhận được ô */
export const AU_KEEP = 30;
const auHist = (dg, d) => { const h = {}; for (const [k, v] of Object.entries((dg && dg.h) || {})) if (+k > d - AU_KEEP) h[k] = v; if (dg && dg.d < d && auOk(dg)) h[dg.d] = dg.w; return h; };
/* 21/12/2026 (chủ web "giá khởi điểm của ô đất càng ngày càng tăng: ô đầu 40, ô thứ hai 50, ô thứ ba 60"): c = số phiên ĐÃ CÓ người thắng trước phiên này (lưu ở farm/dg/c; dữ liệu cũ chưa có c thì đếm sổ h); khởi điểm = AU_MIN + AU_INC × c */
export const AU_INC = 10000;
const auC0 = dg => (dg && dg.c != null ? Math.max(0, Math.floor(+dg.c) || 0) : Object.keys((dg && dg.h) || {}).filter(k => +k < +(dg && dg.d)).length);
/* 26/12/2026 (chủ web "mảnh cuối 150k thì giá trở về 50k rồi cứ tiếp vòng lặp"): mảnh đầu tiên của cả làng 40.000, sau đó chạy vòng 50.000, 60.000 … 150.000 rồi quay lại 50.000 */
export const AU_BACK = 50000, AU_TOP = 150000, AU_VONG = (AU_TOP - AU_BACK) / AU_INC + 1;
export const auStart = cur => { const c = Math.max(0, Math.floor(+(cur && cur.c)) || 0); return c ? AU_BACK + AU_INC * ((c - 1) % AU_VONG) : AU_MIN; };
/* 21/12/2026 (chủ web "đấu giá phải có ít nhất 3 bước giá, phải tăng 50% giá trị của ô đất của ngày đó, nếu không đấu giá sẽ không thành công"): phiên chỉ THÀNH CÔNG khi có ≥ AU_OK_K lượt ra giá VÀ giá cuối ≥ khởi điểm × AU_OK_X. Không đạt: không ai được ô, mọi người được hoàn đủ xu, danh sách đăng ký giữ sang hôm sau (không mất vé), giá khởi điểm hôm sau không tăng. */
export const AU_OK_K = 3, AU_OK_X = 1.5;
export const auGoal = dg => Math.ceil(auStart({ c: auC0(dg) }) * AU_OK_X / 1000) * 1000;
export const auOk = dg => !!(dg && dg.w) && (Math.floor(+dg.k) || 0) >= AU_OK_K && (+dg.b || 0) >= auGoal(dg);
export function auCur(dg, now) { const d = dayOf(now); if (dg && dg.d === d) return { cur: { ...dg, c: auC0(dg), r: { ...(dg.r || {}) }, h: auHist(dg, d) }, last: dg.l || null }; const okd = dg && dg.d < d && auOk(dg), last = dg && dg.d < d ? (okd ? { d: dg.d, w: dg.w, n: dg.n, b: dg.b } : dg.l || null) : null; return { cur: { ...auFresh(d), c: dg ? auC0(dg) + (okd ? 1 : 0) : 0, l: last, h: auHist(dg, d), r: dg && !okd ? { ...(dg.r || {}) } : {} }, last }; }   // phiên trước không có người thắng (chưa đủ 5 người) thì giữ danh sách đăng ký
export const auReady = cur => Object.keys((cur && cur.r) || {}).length >= AU_START_N;
export const AU_SOON = 15 * MIN;   /* 20/12/2026: báo "sắp kết thúc" khi còn 15 phút */
export const auIsOpen = (cur, now) => now >= auOpenAt(cur.d) && now < cur.e && auReady(cur);   // ra giá được: trong giờ và đã đủ người
export const auInHours = (cur, now) => now >= auOpenAt(cur.d) && now < cur.e;
export const auMinBid = cur => (cur.b > 0 ? Math.max(cur.b + AU_STEP_MIN, Math.ceil(cur.b * (1 + AU_STEP) / 100) * 100) : auStart(cur));
export const auPlots = F => Math.max(0, Math.floor(+F.xa || 0));
export const plotBase = F => (F.n || START_PLOTS) - auPlots(F);   // số ô mua bằng xu/vật liệu (không tính ô đấu giá)
export function auJoin(F, id, dg, now) {
  const { cur } = auCur(dg, now); if (cur.w && now >= cur.e) return no('Phiên hôm nay đã chốt, mai đăng ký đợt mới nhé.'); if (cur.r[id]) return no(auReady(cur) ? 'Bạn đã đăng ký rồi, cứ ra giá thôi.' : `Bạn đã đăng ký rồi. Đang có ${Object.keys(cur.r).length}/${AU_START_N} người, đủ ${AU_START_N} người phiên mới bắt đầu.`);
  if (plotBase(F) >= LAND_MAX && auPlots(F) >= AU_MAX_X) return no(`Vườn bạn đã có tối đa ô đất (thêm ${AU_MAX_X} ô đấu giá).`);
  if ((F.inv[AU_TICKET] || 0) < 1) return no('Cần 🎟️ Vé mời đấu giá đất. Vé rơi khi thu hàng ở xưởng nhà hoặc nhận hàng ở xưởng làng.');
  F.inv[AU_TICKET]--; if (F.inv[AU_TICKET] <= 0) delete F.inv[AU_TICKET]; cur.r[id] = String(F.name || '').slice(0, 24); const n = Object.keys(cur.r).length;
  return ok(`🎟️ Đã đăng ký đấu giá đất (giữ 1 vé). ${n >= AU_START_N ? (auInHours(cur, now) ? `Đủ ${AU_START_N} người, phiên ĐÃ BẮT ĐẦU, ra giá thôi!` : `Đủ ${AU_START_N} người, phiên bắt đầu lúc ${AU_OPEN_H}:00.`) : `Đang có ${n}/${AU_START_N} người, đủ ${AU_START_N} người phiên mới bắt đầu (qua ngày vẫn giữ chỗ, không tốn thêm vé).`}`, { dg: cur, ...(n === AU_START_N ? { news: [`🔨 Đấu giá đất: đã đủ ${AU_START_N} người đăng ký${auInHours(cur, now) ? ', phiên BẮT ĐẦU ra giá!' : `, phiên bắt đầu lúc ${AU_OPEN_H}:00.`}`] } : {}) });
}
export function auBid(F, id, dg, amt, now) {
  const { cur } = auCur(dg, now); amt = Math.floor(+amt); if (!cur.r[id]) return no('Bạn chưa đăng ký đấu giá (cần 1 🎟️ vé mời).'); if (!auReady(cur)) return no(`Chưa đủ ${AU_START_N} người đăng ký (đang ${Object.keys(cur.r).length}), phiên chưa bắt đầu.`); if (!auIsOpen(cur, now)) return no(`Phiên đấu giá chỉ ra giá từ ${AU_OPEN_H}:00 đến ${AU_CLOSE_H}:00.`); if (!F.au || F.au.j !== cur.d) F.au = { j: cur.d, p: 0 };
  const min = auMinBid(cur); if (cur.w === id) return no(`Bạn đang dẫn đầu với ${fmN(cur.b)} xu rồi.`); if (!(amt >= min)) return no(`Phải ra giá ít nhất ${fmN(min)} xu.`); if (amt > 1e8) return no('Giá quá lớn.');
  const held = Math.max(0, +F.au.p || 0), pay = amt - held; if (F.gold < pay) return no(`Lần này cần trừ thêm ${fmN(pay)} xu tiền mặt trong túi (đã trả ${fmN(held)} xu trước), bạn chỉ có ${fmN(Math.floor(F.gold))} xu. Tiền trong ngân hàng không dùng để đấu giá được.`);
  F.gold -= pay; F.au.p = amt; const prev = cur.n; cur.b = amt; cur.w = id; cur.n = String(F.name || '').slice(0, 24); cur.k = (cur.k || 0) + 1; if (cur.e - now < AU_EXT) cur.e = now + AU_EXT;
  return ok(`🔨 Bạn ra giá ${fmN(amt)} xu, đang dẫn đầu! Đã trừ ${fmN(pay)} xu tiền mặt${held ? ` (trước đó đã trả ${fmN(held)} xu)` : ''}. Thua phiên thì hoàn lại đủ.`, { dg: cur, prev, news: [`🔨 Đấu giá đất: ${F.name} ra giá ${fmN(amt)} xu${prev && prev !== cur.n ? `, vượt ${prev}` : ''}!`] });
}
/* chốt phần của một người KHI PHIÊN ĐÃ ĐÓNG: thua thì hoàn đủ xu đã trả; thắng thì thêm 1 ô (chưa đầy: tính vào ô mua được; đầy: ô đấu giá F.xa). Phiên còn mở thì giữ nguyên (ra giá lại chỉ trừ phần chênh). */
export function auSettle(F, id, dg, now) {
  if (!F.au || !(F.au.p > 0)) return null; const { cur, last } = auCur(dg, now), j = F.au.j, p = F.au.p;
  const lost = () => { F.gold += p; F.au.p = 0; return { refund: p }; }, won = () => { F.au.p = 0; const full = plotBase(F) >= LAND_MAX; if (full) F.xa = auPlots(F) + 1; F.n = (F.n || START_PLOTS) + 1; return { won: p, d: j, full }; };
  if (cur.d === j) { if (now < cur.e) return null; return cur.w === id && auOk(cur) ? won() : lost(); }
  return (last && last.d === j && last.w === id) || (cur.h && cur.h[j] === id) ? won() : lost();
}
export const VIP_KEYS = Object.keys(VIPS), VIP_BASIC = VIP_KEYS.filter(k => VIPS[k].tier === 1), VIP_PREM = VIP_KEYS.filter(k => VIPS[k].tier === 2);
export const PEN_VIP = { hen: 'phoenix', duck: 'phoenix', pig: 'royal', cow: 'royal', deer: 'jade', dragon: 'heart' }, SEAL_RATE = 0.02;   /* 20/12/2026 (chủ web "tăng tỉ lệ ấn thương hội"; 2 đơn VIP cuối đều cần Ấn): 0,5% → 2% mỗi đơn thường giao xong */
/* chặn gian lận VIP: mỗi lần thu chuồng xét tối đa 64 sản phẩm (chuồng gà chứa nhiều nhất 8×8), xác suất mỗi sản phẩm tối đa 0,3%, nhận tối đa 2 vật phẩm VIP mỗi lần */
export const PEN_VIP_NET_MAX = 64, PEN_VIP_P_MAX = 0.003, PEN_VIP_MAX_PER_COLLECT = 2;
export const PEN_VIP_P_CAP = { dragon: 0.009 };   /* 19/12/2026 tối (chủ web): gỡ trần cho chuồng rồng (trần chung 0,003 làm 3 rồng chỉ ra ~1 Tim Rồng/28 ngày, ít hơn trồng cây); 0,009 = đúng GEM_RATE × 6 giờ ⇒ ~1 Tim Rồng/9 ngày */
export const GEM_RATE = 0.0015;   // xác suất rơi MỖI GIỜ một ô cây lớn (0,1%): mỗi lần thu hoạch roll với xác suất GEM_RATE × số giờ cây đã lớn. Chủ web chốt 15/12 (lần 2): 24 ô luôn đang lớn thì ~3,5 ngày đủ 2 ngọc làm đơn VIP, 12 ô ~7 ngày
export const NO_VIP_CROPS = ['carrot', 'strawberry'];   // 2 cây đầu không rơi vật phẩm VIP (vẫn rơi nguyên liệu thường)
/* 16/12/2026 (chủ web chốt lại): mọi cây (trừ 2 cây đầu) đều có thể rơi vật phẩm VIP khi THU HOẠCH, tỉ lệ KHÔNG phụ thuộc loại cây hay thời gian lớn, mà phụ thuộc từng LOẠI vật phẩm (hiếm hơn thì tỉ lệ thấp hơn). Mỗi lần thu hoạch một ô, mỗi loại roll riêng. Ấn Thương Hội chỉ rơi khi giao đơn. */
/* 16/12/2026 (chủ web: cây ngắn hạn phải rơi rất thấp): TỈ LỆ TÍNH THEO THỜI GIAN LỚN CỦA LOẠI CÂY: xác suất mỗi ô thu = CROP_VIP_RATE[loại] × số giờ cây cần để chín (tối đa VIP_MAX_H giờ; không tính thời gian bỏ quên). Ngô 45 phút gần như không rơi, cây 24 giờ trở lên rơi nhiều nhất. Mỗi giờ-ô-đất cho cùng cơ hội. */
export const CROP_VIP_RATE = { gem: 0.00065, phoenix: 0.0004, royal: 0.000325, jade: 0.00005625, heart: 0.00004125 }, VIP_MAX_H = 24;   /* 19/12/2026 tối (chủ web, Fu báo ai cũng có 2–3 Ngọc Hươu Thần): jade, heart từ cây giảm 4 lần (24 ô ≈ 1 viên/tháng) để chuồng hươu, rồng là nguồn chính */   // 17/12/2026: giảm một nửa nữa (chủ web)   // mỗi GIỜ cây lớn
export const cropVipChance = (C, k, hours) => (!C || NO_VIP_CROPS.some(x => CROPS[x] === C) ? 0 : (CROP_VIP_RATE[k] || 0) * Math.min(VIP_MAX_H, Math.max(0, hours != null ? hours : C.grow / HOUR)));
export function rollCropVip(F, C, rnd = Math.random, hours) { const hit = []; for (const k of Object.keys(CROP_VIP_RATE)) if (rnd() < cropVipChance(C, k, hours)) hit.push(k); const got = {}; if (hit.length) { const k = hit[Math.min(hit.length - 1, Math.floor(rnd() * hit.length))]; got[k] = 1; F.inv[k] = (F.inv[k] || 0) + 1; } return got; }   // 17/12/2026 (chủ web): mỗi lần thu chỉ ra TỐI ĐA 1 vật phẩm đặc biệt (1 loại, 1 cái); trúng nhiều loại cùng lúc thì chọn ngẫu nhiên một
export const vipText = got => Object.entries(got || {}).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${VIPS[k].e} ${VIPS[k].n.toUpperCase()}`).join(', ');
export const gemChance = C => cropVipChance(C, 'gem');
export const DK_MAX = 5;   // kho chó (F.dk = { khoá: { o: tên nhà cũ, oid, t, l: 1 nếu đang rao bán } })
const sellable = c => !!THING[c] && !THING[c].hidden && !THING[c].old && !THING[c].noMk;   // cây đã bỏ không rao/mua ở Chợ
/* chuồng trại: mở khoá theo TỔNG XU ĐÃ KIẾM (F.earn). Con thứ n+1 giá buy·(n+1)² như mua đất. */
export const PENS = {
  hen: { n: 'Chuồng gà', a: 'Gà', e: '🐔', lv: 6, unlock: 7000, buy: 50, capMax: 8, prod: 'egg', every: 15 * MIN, store: 8, feed: { carrot: 30 * MIN, corn: 90 * MIN } },
  duck: { n: 'Chuồng vịt', a: 'Vịt', e: '🦆', lv: 8, unlock: 14000, buy: 120, capMax: 8, prod: 'duckegg', every: 25 * MIN, store: 6, feed: { strawberry: 40 * MIN, corn: 100 * MIN } },
  pig: { n: 'Chuồng heo', a: 'Heo', e: '🐖', lv: 10, unlock: 50000, buy: 300, capMax: 6, prod: 'pork', every: 60 * MIN, store: 3, feed: { corn: 60 * MIN, pumpkin: 2 * HOUR } },
  cow: { n: 'Chuồng bò', a: 'Bò', e: '🐄', lv: 12, unlock: 100000, buy: 600, capMax: 5, prod: 'milk', every: 30 * MIN, store: 4, feed: { corn: 60 * MIN, pumpkin: 3 * HOUR } },
  deer: { n: 'Chuồng hươu thần', a: 'Hươu', e: '🦌', lv: 30, unlock: 1000000, buy: 5000, capMax: 4, prod: 'antler', every: 120 * MIN, store: 2, feed: { pumpkin: Math.round(20 * 120 * MIN * 1.5 / 540), potato: Math.round(52 * 120 * MIN * 1.5 / 540), blueberry: Math.round(465 * 120 * MIN * 1.5 / 540), chestnut: Math.round(570 * 120 * MIN * 1.5 / 540), yam: Math.round(729 * 120 * MIN * 1.5 / 540) } },   /* 23/12/2026 (chủ web "giảm lượng ăn của hươu 10%"): /1000 → /900, rồi "giảm thêm 10%" → /810, tiền ăn ~540 xu/nhung; 26/12/2026 tối ("Lượng ăn của rồng và hưu giảm đi 1/3"): /810 → /540, mỗi món no lâu gấp rưỡi, tiền ăn ~360 xu/nhung; rồng cùng đợt: /3600 → /2400, mỗi ống tiền ăn 2.400 xu/vảy */   /* 23/12/2026 (chủ web: thêm món cao cấp để lượng cần ít lại): táo mật ~84 phút, hạt dẻ ~103 phút, khoai lang tím ~131 phút mỗi quả một con, cùng mức lời 50% */   /* 19/12/2026 khuya (chủ web "tăng độ đói"): hươu đói nhanh: lần 3 ("lời 50% là được"): tiền ăn = giá nhung / 1,5 (lời 50% trên tiền ăn): khoai tây no ~9,4 phút, bí ngô ~3,6 phút */
  dragon: { n: 'Chuồng rồng', a: 'Rồng', e: '🐉', lv: 35, unlock: 2500000, buy: 50000, capMax: 3, prod: 'scale', every: 6 * HOUR, store: 1, feed: { pork: Math.round(110 * 360 * MIN * 1.5 / 2400), milk: Math.round(65 * 360 * MIN * 1.5 / 2400) }, pipes: { milk: 'f2' } },   /* 20/12/2026 (chủ web "tăng" độ đói rồng như hươu): nho 12 giờ → 20 phút, cam 12 giờ → 30 phút, tiền ăn ≈ 20% giá vảy; ("rồng ăn đồ đặc biệt nữa") thêm cây hiếm 🌻 hướng dương (~2,6 giờ) và 🍠 khoai lang tím (~3 giờ), cùng tỉ lệ 20%; lần sau ("tăng đồ ăn rồng"): như hươu, lời 50% trên tiền ăn (tiền ăn = giá vảy / 1,5): nho ~6,4 phút, cam ~8,9 phút, hướng dương ~46 phút, khoai lang tím ~55 phút; 20/12 ("rồng ăn 2 loại, thịt heo trứng gà"): CHỈ ăn 🥩 thịt heo (~8 phút 15 giây) và ("ăn heo ăn bò") 🥛 sữa bò (~4 phút 53 giây), vẫn lời 50%; 20/12 ("có 2 ống, bắt buộc đủ 2 loại, thiếu loại nào rồng cũng chết"): HAI ỐNG ĂN RIÊNG: thịt heo vào ống P.fed, sữa vào ống P.f2 (pipes); chỉ ra vảy khi CẢ HAI ống còn, một ống cạn là tính đói (chết đói theo STARVE_MS); mỗi ống no gấp đôi trước (thịt ~16,5 phút, sữa ~9,75 phút) để tổng tiền ăn vẫn ≈ giá vảy / 1,5 */
  /* 26/12/2026 (chủ web: "tối nay lên plan làm cho xong kế hoạch cấp 50"): AO CÁ CHÉP cấp 42, NHÀ YẾN cấp 47 */
  carp: { n: 'Ao cá chép', a: 'Cá chép', e: '🐠', lv: 42, unlock: 6000000, buy: 100000, capMax: 5, prod: 'koi', every: 3 * HOUR, store: 2, feed: { camca: HOUR } },
  swift: { n: 'Nhà yến', a: 'Chim yến', e: '🐦', lv: 47, unlock: 15000000, buy: 300000, capMax: 4, prod: 'birdnest', every: 8 * HOUR, store: 1, feed: { lotus: Math.round(CROPS.lotus.price * 480 * MIN * 1.5 / 12000), pitaya: Math.round(CROPS.pitaya.price * 480 * MIN * 1.5 / 12000) } },
};
/* 16/12/2026: mở chuồng cần ĐỒNG THỜI đủ tổng xu đã kiếm (unlock) VÀ đủ cấp (lv: gà 6, vịt 8, heo 10, bò 12, hươu 18, rồng 25; giảm xu gà 10.000→7.000, vịt 20.000→14.000), VÀ người chơi phải BẤM "Mở chuồng" (openPen) mới được mở, không tự mở. F.po = { gà: 1, … } là các chuồng đã mở. Người chơi cũ: chuồng đã được mở theo luật cũ (F.ms) hoặc đang nuôi thì tự ghi vào F.po một lần khi tải (migrate trong norm). */
export const canOpenPen = (F, kind) => !!PENS[kind] && (F.earn || 0) >= PENS[kind].unlock && (F.lv || 1) >= PENS[kind].lv;
export const unlocked = (F, kind) => !!(F.po && F.po[kind]);
export function openPen(F, kind) {
  const D = PENS[kind]; if (!D) return no('Không có chuồng này.'); if (unlocked(F, kind)) return no(`${D.n} bạn đã mở rồi.`);
  if ((F.earn || 0) < D.unlock) return no(`Chưa đủ tổng xu đã kiếm: cần ${fmtN(D.unlock)} xu (hiện ${fmtN(F.earn || 0)}).`); if ((F.lv || 1) < D.lv) return no(`Chưa đủ cấp: cần cấp ${D.lv} (bạn cấp ${F.lv || 1}).`);
  F.po = F.po && typeof F.po === 'object' ? F.po : {}; F.po[kind] = 1; if (!F.av || PENS[F.av]) F.av = kind;   // không đè ảnh mặc định người chơi đã chọn
  return ok(`🎉 Đã mở ${D.n} ${D.e}! Bạn nhận ảnh đại diện kỷ niệm ${D.e}. Vào tab Chuồng để mua con đầu tiên.`, { kind });
}
export const unlockedList = F => Object.keys(PENS).filter(k => unlocked(F, k));
export const animalCost = (F, kind) => { const P = F.an[kind], n = P ? P.n : 0; return Math.max(PENS[kind].buy, Math.round(PENS[kind].buy * Math.pow(n + 1, 1.5) / 10) * 10); };   // giá con thứ n+1 = giá gốc × (n+1)^1,5 (trước là ^2, quá đắt, không hoàn vốn)
export const STARVE_MS = 24 * HOUR;   // hết thức ăn liền 24 giờ thì chết đói một con, rồi cứ 24 giờ nữa chết thêm
export const MAXFED = 12 * HOUR;       // máng ăn đầy tối đa 12 giờ (chủ web nâng từ 4 giờ, 19/12/2026)
export const SCARE_MS = 10 * MIN;     // bị dọa thì nghỉ đẻ/cho sữa 10 phút
/* troll */
export const PRANKS = {
  bug: { n: 'Thả sâu', e: '🐛', cost: 12, d: 'Thả sâu vào một ô đang lớn: chủ vườn không bắt thì mất 1 sản lượng' },
  poo: { n: 'Nhổ cây', e: '🪴', cost: 20, d: 'Nhổ bật gốc một cây: chủ vườn phải trồng lại mới tưới/thu hoạch được, và sản lượng ô đó bị giảm 25% (ít nhất 1)' },
  fright: { n: 'Dọa thú', e: '👻', cost: 20, d: 'Dọa gà hoặc bò nhà người ta: nghỉ đẻ/cho sữa 10 phút' },
  dump: { n: 'Ỉa bậy', e: '🚽', cost: 60, d: 'Ỉa lên một ô cây: cây CHẾT, ô bị ô nhiễm 1 giờ không trồng lại được; có Xẻng hốt phân thì xúc sạch ngay (ỉa vào chuồng: 1 con chết, mua con mới được ngay). Mỗi ngày 3 lần, mỗi lần cách nhau 3 giờ' },
  note: { n: 'Dán giấy', e: '📝', cost: 5, d: 'Viết gì tuỳ thích (tối đa 40 chữ) rồi dán lên bảng tên vườn (3 giờ, chủ vườn gỡ được)' },
};
export const STICKERS = ['😴 Chủ vườn ngủ gật', '🤡 Nông dân tập sự', '🥕 Mới biết trồng cà rốt', '💸 Đang nợ nần', '🐔 Gà còn giỏi hơn chủ', '🧟 Vườn có ma'];
export const NOTE_MAX = 40;
/* làm sạch nội dung giấy dán: gộp khoảng trắng, bỏ ký tự điều khiển, cắt 40 ký tự; trả '' nếu rỗng */
export const cleanNote = t => String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX);
const hasLink = t => /(https?:|www\.|\.(com|net|org|vn|jp|xyz|io)\b)/i.test(t);
export const DAILY_PRANKS = 30, PRANK_CD = 10 * MIN, NOTE_MS = 3 * HOUR, DUMP_CD = 3 * HOUR, DUMP_DAILY = 3, PILL_DAILY = 5;   // 16/12/2026 (chốt lại): ỉa TỰ NHIÊN 3 lần/ngày, mỗi lần cách nhau 3 giờ; thuốc tiêu chảy: uống là ỉa liền, không hồi chiêu, không tính vào lượt tự nhiên; hết lượt ngày hoặc đang hồi chiêu thì UỐNG 💊 thuốc tiêu chảy để ỉa tiếp (không cần đợi hồi chiêu), tối đa PILL_DAILY viên mỗi ngày
const CATCHABLE = new Set(['dogsteal', 'stasteal', 'steal', 'egg', 'duckegg', 'pork', 'milk', 'antler', 'scale', 'bug', 'poo', 'dump', 'fright', 'note']);
export const isCatchable = k => CATCHABLE.has(k);

export const NPCS = [
  { id: 'npc_ba', name: 'Bác Ba (người máy)', lv: 5, dog: true, off: 0, crops: ['carrot', 'corn', 'strawberry'], pens: { hen: 4 } },
  { id: 'npc_tu', name: 'Cô Tư (người máy)', lv: 4, dog: false, off: 7 * MIN, crops: ['strawberry', 'carrot', 'corn'], pens: { hen: 3 } },
  { id: 'npc_nam', name: 'Chú Năm (người máy)', lv: 7, dog: true, off: 13 * MIN, crops: ['corn', 'pumpkin', 'potato'], pens: { hen: 4, pig: 2, cow: 2 } },
];

/* Kinh nghiệm để lên cấp: dưới cấp 10 như cũ ((cấp−1)²·20). Từ cấp 10 mỗi cấp cần nhiều hơn hẳn: 2000 xp để lên cấp 11, mỗi cấp sau tăng thêm 8% (≈ 1 cấp/ngày với người chơi đều tay). Chỉnh ở đây. */
export const SLOW_FROM = 10, SLOW_BASE = 2000, SLOW_GROW = 1.08;
/* 18/12/2026 (chủ web): PHANH LÊN CẤP = TĂNG KINH NGHIỆM CẦN từ cấp 25 (lúc đó chưa ai tới cấp 25 nên không ai bị đổi cấp): cấp 25 ×1,05, mỗi cấp thêm 0,05 tới cấp 34 ×1,5 (vừa phải vì hàng xưởng cũng đã giữ nhịp 4–6 đơn/ngày); từ cấp 35 mỗi cấp cần thêm đều HARD_ADD (tăng đều như Hay Day, không tăng theo cấp số nhân) */
export const HARD_FROM = 25, HARD_TOP = 34, HARD_ADD = 1000;
/* 18/12/2026 (chủ web: "từ cấp 26 số kinh nghiệm cần để lên cấp sẽ tăng, để người chơi không thể chỉ spam cây mà phải đi đơn"): từ Cấp UP26_FROM nhân thêm 1,25 + 5% mỗi cấp */
export const UP26_FROM = 30, UP26_X = k => (k >= UP26_FROM ? 4 : 1);   /* chủ web "từ 30 tăng thêm": ×3 so với cũ (trước ×2) */   /* chủ web chốt: tăng (×2) từ Cấp 30 (người cao nhất đang Cấp 28 nên không ai bị lệch mốc kinh nghiệm) */   /* chủ web "tăng thêm đi": ×2 so với cũ (trước ×1,5) */   /* chủ web chốt: "mỗi cấp tăng số kinh nghiệm cần 50% so với cũ, tăng từ cấp 26" */
export const UP35_FROM = 35, UP35_X = k => (k >= UP35_FROM ? 1.452 : 1);   /* 21/12/2026 lần 3 (chủ web "thêm 10% nữa"): 1,32 × 1,1 = 1,452 */   /* 21/12/2026 lần 2 (chủ web "thêm 10% kinh nghiệm cần lên cấp từ 35 nữa"): 1,2 × 1,1 = 1,32 */   /* 21/12/2026 (chủ web "bắt đầu từ cấp 35, nâng kinh nghiệm cần lên một xíu"): từ cấp 35 mỗi cấp cần thêm 20% (lúc đổi người cao nhất mới cấp 32 nên không ai bị lệch mốc) */
export const stepXp = k => Math.round(stepXp0(k) * UP26_X(k) * UP35_X(k) / 10) * 10;
const stepXp0 = k => { const b = x => SLOW_BASE * Math.pow(SLOW_GROW, x - SLOW_FROM) * (x >= HARD_FROM ? 1 + 0.05 * (x - HARD_FROM + 1) : 1); return Math.round((k <= HARD_TOP ? b(k) : b(HARD_TOP) + HARD_ADD * (k - HARD_TOP)) / 10) * 10; };   // xp cần để từ cấp k lên k+1 (k ≥ 10)
export const xpFor = lv => { let x = (Math.min(lv, SLOW_FROM) - 1) ** 2 * 20; for (let k = SLOW_FROM; k < lv; k++) x += stepXp(k); return x; };
export const lvOf = xp => { xp = Math.max(0, xp || 0); const lo = xpFor(SLOW_FROM); if (xp < lo) return 1 + Math.floor(Math.sqrt(xp / 20)); let lv = SLOW_FROM, x = lo; while (lv < 200 && x + stepXp(lv) <= xp) { x += stepXp(lv); lv++; } return lv; };
export const plotCost = n => 120 * (n - START_PLOTS + 1) * (n - START_PLOTS + 1);   // ô thứ n+1
export const dayOf = now => Math.floor((now + 7 * HOUR) / (24 * HOUR));   // đổi ngày theo giờ Việt Nam
const hash = (a, b) => { let h = (a * 2654435761 + b * 40503) >>> 0; h ^= h >>> 13; h = Math.imul(h, 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; };

export function newFarm(name, now) {
  return { name: String(name || 'Nông dân').slice(0, 20), xp: 0, lv: 1, gold: 60, n: START_PLOTS, p: {}, inv: {}, st: {}, log: {}, seen: now, day: 0, streak: 0, ds: { d: 0, n: 0 }, dp: { d: 0, n: 0 }, cd: {}, pen: {}, tt: 0, pk: 0, rn: 0, rd: {}, rps: { d: 0, n: 0 }, sk: 0, dc: {}, ti: 0, up: {}, ck: 0, fa: { lv: 0, j: {} }, wk: 0, ll: 0, sale: {}, gift: {}, hp: {}, hd: { d: 0, n: 0, o: {} }, dg: { d: 0, n: 0, t: 0 }, gx: {}, ann: {}, annv: 1, ol: {}, rs: { w: 0, l: 0, gw: 0, gl: 0 }, earn: 0, av: '', ms: 0, made: now, an: {}, fz: {}, ps: {}, trap: 0 };
}
export function norm(F) {
  F = F || {}; F.p = F.p || {}; F.inv = F.inv || {}; F.st = F.st || {}; F.log = F.log || {}; F.cd = F.cd || {}; F.pen = F.pen || {};
  F.tl = F.tl && typeof F.tl === 'object' ? F.tl : {};
  F.an = F.an || {}; x2Split(F);
  if (F.gx && typeof F.gx === 'object' && Object.keys(F.gx).length) { for (const [k, n] of Object.entries(F.gx)) if (GEAR[k] && +n > 0) F.inv[GEAR_PFX + k] = (F.inv[GEAR_PFX + k] || 0) + Math.floor(+n); F.gx = {}; }   // đồ nghề cũ (F.gx) chuyển vào Kho một lần
  if (!F.po || typeof F.po !== 'object') { F.po = {}; Object.keys(PENS).forEach((k, i) => { if ((F.ms || 0) > i || (F.an[k] && F.an[k].n > 0)) F.po[k] = 1; }); }   // người chơi cũ: giữ chuồng đã mở theo luật cũ
  F.fz = F.fz || {}; F.ps = F.ps || {}; F.trap = F.trap || 0; F.pk = F.pk || 0; F.earn = F.earn || 0; F.rn = F.rn || 0; F.rps = F.rps || { d: 0, n: 0 }; F.rd = F.rd || {}; F.sk = F.sk || 0; F.dc = F.dc || {}; F.ti = F.ti || 0; F.up = F.up || {}; F.ck = F.ck || 0; F.fa = F.fa || { lv: 0, j: {} };
  F.fx = F.fx && typeof F.fx === 'object' ? F.fx : {}; F.fa.lv = F.fa.lv || 0; F.fa.j = F.fa.j || {}; F.wk = F.wk || 0; F.ll = F.ll || 0; F.sale = F.sale || {}; F.gift = F.gift || {}; F.wl = F.wl || {}; F.fill = F.fill || {}; F.pn = F.pn || {}; F.dk = F.dk || {}; F.hp = F.hp || {}; F.dg = F.dg || { d: 0, n: 0, t: 0 }; F.ann = F.ann || {}; F.gx = F.gx || {}; F.hd = F.hd || { d: 0, n: 0, o: {} }; F.hd.o = F.hd.o || {}; F.ol = F.ol || {}; F.rs = F.rs || {}; F.rs.w = F.rs.w || 0; F.rs.l = F.rs.l || 0; F.rs.gw = F.rs.gw || 0; F.rs.gl = F.rs.gl || 0; F.av = F.av || ''; F.ms = F.ms || 0;
  F.ml = F.ml || {}; F.mslot = F.mslot || 0; if (F.mk) { if (!F.ml[0]) F.ml[0] = F.mk; F.mk = null; }   // chuyển mặt hàng cũ (một ô) sang kiểu nhiều ô
  if (F.inv.salt) { F.inv.oil = (F.inv.oil || 0) + F.inv.salt; delete F.inv.salt; } for (const m of Object.values(F.ml)) if (m && m.c === 'salt') m.c = 'oil';   // Muối đổi thành Dầu ăn
  for (const [k, m] of Object.entries(F.ml)) if (m && m.c === 'dog' && !(F.dk && F.dk[m.dk])) delete F.ml[k];   // tin rao chó mà chó đã mất khỏi kho (bị chủ giành lại, đã bán) thì gỡ
  for (const [k, d] of Object.entries(F.dk)) if (d && d.l && !Object.values(F.ml).some(m => m && m.c === 'dog' && m.dk === k)) d.l = 0;
  F.tg = F.tg && typeof F.tg === 'object' ? F.tg : {}; if (!F.ts || typeof F.ts !== 'object' || !(F.ts.l >= 1)) F.ts = null; F.tx = F.tx && typeof F.tx === 'object' ? F.tx : {}; for (const k of Object.keys(F.tx)) if (!(F.tx[k] && F.tx[k].l >= 1)) delete F.tx[k]; if (!F.ts && Object.keys(F.tx).length) { const k0 = Object.keys(F.tx)[0]; F.ts = F.tx[k0]; delete F.tx[k0]; } if (!F.ts) stripSm(F);
  for (const [k, m] of Object.entries(F.ml)) if (m && m.c === 'statue' && !(F.tg[m.tg])) delete F.ml[k];   // tin rao tượng mà tượng không còn trong kho thì bỏ
  for (const [k, d] of Object.entries(F.tg)) if (d && d.s && !Object.values(F.ml).some(m => m && m.c === 'statue' && m.tg === k)) d.s = 0;
  F.mp = F.mp || (1 + Math.floor(Math.random() * 1e9)); F.od = F.od || { d: 0, done: [] };
  F.ds = F.ds || { d: 0, n: 0 }; F.dq = F.dq || { d: 0, c: 0, a: 0 }; F.rq = F.rq || { d: 0, n: 0 }; F.dp = F.dp || { d: 0, n: 0 }; F.n = F.n || START_PLOTS; F.xp = F.xp || 0; F.gold = F.gold || 0; F.lv = Math.max(F.lv || 1, lvOf(F.xp));   // cấp không bao giờ bị hạ (người chơi cũ giữ cấp đã có)
  F.tt = F.tt || 0; F.streak = F.streak || 0; F.day = F.day || 0;
  return F;
}

/* ---- hiệu ứng troll suy ra từ nhật ký (chỉ chủ vườn sửa 'done') ---- */
const fxOn = (F, k, pred) => Object.entries(F.log || {}).filter(([key, e]) => e && e.k === k && !e.done && pred(e));
const bugEntries = (F, i, p) => (F ? fxOn(F, 'bug', e => e.i === i && (e.t || 0) >= p.at).sort((a, b) => (a[1].t || 0) - (b[1].t || 0)) : []);
export const forcedBug = (F, i, p) => bugEntries(F, i, p).length > 0;
const natBug = (i, p, now) => !p.k && hash(i + 1, p.at % 100003) % 3 === 0 && now >= p.at + 0.45 * growMs(p);
/* mỗi người thả TỐI ĐA MỘT con sâu mỗi ô; nhiều người thả thì ô có nhiều con (cộng thêm sâu tự nhiên nếu có). Bắt từng con một. */
export const bugCount = (i, p, now, F) => bugEntries(F, i, p).length + (natBug(i, p, now) ? 1 : 0);
export const pooEntries = (F, i, p) => (F ? fxOn(F, 'poo', e => e.i === i && (e.t || 0) >= p.at).sort((a, b) => (pooZ(b[1].z) - pooZ(a[1].z)) || ((a[1].t || 0) - (b[1].t || 0))) : []);
export const pooCount = (F, i, p) => pooEntries(F, i, p).length;
export const fxDead = (F, kind) => (F && F.log ? fxOn(F, 'dump', e => e.p === kind).length : 0);
export const DUMP_BAN_PLOT = HOUR, DUMP_BAN_PEN = 12 * HOUR, POO_CUT = 0.25;
/* thời gian còn lại ô/chuồng bị ô nhiễm sau vụ ỉa bậy (vẫn tính sau khi chủ đã dọn xác; bắt quả tang kịp thì không bị) */
export const dumpBan = (F, i, now) => (F && F.log ? Object.values(F.log).reduce((m, e) => (e && e.k === 'dump' && e.i === i && !e.caught && !e.cl ? Math.max(m, (e.t || 0) + DUMP_BAN_PLOT - now) : m), 0) : 0);
export const penBan = (F, kind, now) => (F && F.log ? Object.values(F.log).reduce((m, e) => (e && e.k === 'dump' && e.p === kind && !e.caught ? Math.max(m, (e.t || 0) + DUMP_BAN_PEN - now) : m), 0) : 0);
export const pooHit = (F, i, p) => !!F && !!F.log && Object.values(F.log).some(e => e && e.k === 'poo' && e.i === i && !e.caught && (e.t || 0) >= p.at);
export const dead = (F, i, p) => !!F && fxOn(F, 'dump', e => e.i === i && (e.t || 0) >= p.at).length > 0;
export const soiled = (F, i, p) => !!F && fxOn(F, 'poo', e => e.i === i && (e.t || 0) >= p.at).length > 0;
export const scareEnd = (F, kind) => (F && F.log ? fxOn(F, 'fright', e => e.p === kind).reduce((m, [, e]) => Math.max(m, (e.t || 0) + SCARE_MS), 0) : 0);
export const activeNotes = (F, now) => fxOn(F, 'note', e => now - (e.t || 0) < NOTE_MS).sort((a, b) => (b[1].t || 0) - (a[1].t || 0));   // tất cả giấy còn hạn, mới nhất trước (bảng tên dài ra theo số giấy)
export const NOTE_CAP = 40;

/* ---- trạng thái một ô ---- */
export const growMs = p => { const f = (1 - WATER_CUT * Math.min(WATER_MAX, p.w || 0)) * (1 - (p.b ? BOOST_CUT : p.sq ? SPEED2_CUT : p.sp ? SPEED_CUT : 0)) * (p.sm || 1) * (p.dm || 1) * (p.gd || 1); return ((CROPS[p.c] || {}).grow || 0) * Math.max(GROW_FLOOR, f); };   // p.sm = giảm do TƯỢNG đang chưng lúc gieo; p.dm = giảm do CHÓ CÀY lúc gieo (có chó cày thì tổng hệ số tối thiểu 0,3)
export const ripeAt = p => p.at + growMs(p);
export const hasBug = (i, p, now, F) => bugCount(i, p, now, F) > 0;
export function plotState(F, i, now) {
  const p = F.p['p' + i];
  if (!p || !CROPS[p.c]) return { s: 'empty', ban: Math.max(0, dumpBan(F, i, now)) };
  if (dead(F, i, p)) return { s: 'dead', c: p.c };
  const g = growMs(p), t = now - p.at, ripe = t >= g, bug = hasBug(i, p, now, F);
  return { s: ripe ? 'ripe' : 'grow', c: p.c, prog: Math.min(1, t / g), left: Math.max(0, p.at + g - now), bug: !ripe && bug, bugLate: ripe && bug, nb: bugCount(i, p, now, F), np: pooCount(F, i, p), w: p.w || 0, f: p.f ? 1 : 0, b: p.b ? 1 : 0, sp: p.sp ? 1 : 0, sq: p.sq ? 1 : 0, soil: soiled(F, i, p) };
}
export const stolenOn = (F, i) => Object.values(F.st['p' + i] || {}).reduce((a, b) => a + (+b || 0), 0);
/* 17/12/2026 (chủ web): cây càng cao cấp thì phân bón càng ít tác dụng: FERT_YIELD ở cây cấp 1, mỗi cấp cây bớt 0,5% (17/12/2026, chủ web: trước đây 1%). p.f = 2: bón theo luật này; p.f = 1: ô đã bón từ trước, giữ nguyên 30% như lúc bón */
export const fertRate = c => Math.max(0.05, FERT_YIELD - 0.005 * (CROPS[c].lv - 1));
export const fertMore = c => Math.max(1, Math.round(CROPS[c].y * fertRate(c)));
export const fullYield = p => { const y = (CROPS[p.c] || {}).y || 0; return y + (p.f === 1 ? Math.max(1, Math.round(y * FERT_YIELD)) : p.f ? fertMore(p.c) : 0) + (Math.floor(+p.gy) || 0); };   /* p.gy: quả thêm nhờ đất đã nâng (19/12/2026) */
export const baseYield = (F, i, now) => { const p = F.p['p' + i]; if (!p) return 0; const y0 = fullYield(p), y = pooHit(F, i, p) ? Math.max(1, Math.floor(y0 * (1 - POO_CUT))) : y0; return Math.max(1, y - bugCount(i, p, now, F)); };
export const capSteal = y => Math.max(1, Math.floor(y * 0.4));   // dùng cho CHUỒNG (trứng, sữa): tối đa 40%
/* 16/12/2026 (chủ web chốt): ô CÂY bị trộm cho tới khi chủ vườn chỉ còn thu được đúng 1 cây (thấp nhất là 1, không bao giờ về 0). Mỗi lần trộm lấy ĐÚNG 1 quả của 1 ô (takeOne = 1) và mỗi người chỉ trộm một lần trên một ô. */
export const capStealPlot = y => Math.max(0, y - 1);
export const takeOne = (y, rnd = Math.random) => 1 + (rnd() < 0.5 ? 1 : 0);   // 18/12/2026 (chủ web chốt): mỗi lần trộm lấy NGẪU NHIÊN 1 hoặc 2 quả của 1 ô (mỗi người một lần mỗi ô; chủ vườn luôn còn lại ít nhất 1)
/* 19/12/2026 (chủ web): THẺ X2 (quà admin, không bán ở cửa hàng): dùng thì 24 giờ x2 kinh nghiệm và x2 sản lượng (thu hoạch + thu chuồng). F.x2 = mốc hết hạn. */
export const X2_KEY = 'it_x2', X2_DUR = 24 * HOUR, X2_MAX = 3 * X2_DUR;
/* thẻ x2 NHỎ (30 phút) rơi từ chuồng hươu/rồng (chủ web 19/12/2026); thẻ 24 giờ chỉ là quà admin */
export const X2S_KEY = 'it_x2s', X2S_DUR = 30 * MIN;
/* 20/12/2026 (chủ web "thẻ x2 chỉ x2 nông sản, có 2 loại thẻ x2 là x2 trái cây và x2 kinh nghiệm từ trồng trọt", "k x2 chăn nuôi"): it_x2/it_x2s = x2 TRÁI CÂY khi thu hoạch (F.x2), it_x2x/it_x2xs = x2 KINH NGHIỆM khi thu hoạch (F.x2x). Không còn x2 chuồng, không x2 kinh nghiệm nguồn khác. Mỗi loại: 24 giờ mỗi ngày 1 lần, không cộng dồn với thẻ cùng loại. Thẻ cũ: mỗi thẻ đổi thêm 1 thẻ kinh nghiệm cùng thời hạn (x2Split, F.x2v = 2). */
export const X2X_KEY = 'it_x2x', X2XS_KEY = 'it_x2xs', X2O_KEY = 'it_x2o', X2_MUL = 1.2;   /* 20/12/2026 (chủ web "x2 đổi thành x1,2"): thẻ trái cây/kinh nghiệm chỉ còn ×1,2, chỉ có từ quà Thần Khỉ (bỏ rơi ở chuồng). THẺ X2 ĐƠN (it_x2o): bật thì ĐƠN THƯỜNG giao kế tiếp được x2 xu và x2 kinh nghiệm rồi mất; không dùng cho đơn VIP. */
export const x2Mul = (n, rnd) => { const e = n * (X2_MUL - 1), w = Math.floor(e); return n + w + (rnd() < e - w ? 1 : 0); };
const X2_CARDS = { x2: [X2_KEY, X2_DUR, 'Thẻ x1,2 trái cây', 'x2', 'x2d'], x2s: [X2S_KEY, X2S_DUR, 'Thẻ x1,2 trái cây (30 phút)', 'x2', 'x2d'], x2x: [X2X_KEY, X2_DUR, 'Thẻ x1,2 kinh nghiệm trồng trọt', 'x2x', 'x2xd'], x2xs: [X2XS_KEY, X2S_DUR, 'Thẻ x1,2 kinh nghiệm trồng trọt (30 phút)', 'x2x', 'x2xd'] };   /* 20/12/2026 (chủ web): mỗi loại (trái cây / kinh nghiệm) mỗi ngày chỉ dùng 1 thẻ, kể cả thẻ 30 phút */
export const X2O_DAY = 5;   /* thẻ x2 đơn hàng tối đa 5 thẻ mỗi ngày */
export const x2Split = F => { if (!F || !F.inv || +F.x2v === 2) return; for (const [a, b] of [[X2_KEY, X2X_KEY], [X2S_KEY, X2XS_KEY]]) { const n = Math.max(0, Math.floor(+F.inv[a]) || 0); if (n) F.inv[b] = (F.inv[b] || 0) + n; } if (+F.x2 > 0) F.x2x = +F.x2; F.x2v = 2; };
/* thẻ x2 rơi RẤT HIẾM khi thu chuồng hươu/rồng: xác suất mỗi sản phẩm (tính theo số gốc, không theo x2), tối đa 1 thẻ mỗi lần thu. Chủ web (19/12 chiều): chuồng chỉ rơi THẺ 30 PHÚT, tỉ lệ cao hơn, rồng cao hơn hươu: hươu 1%/gạc (~48 gạc/ngày đủ đàn ⇒ ~0,5 thẻ/ngày), rồng 4%/vảy (~12 vảy/ngày ⇒ ~0,5 thẻ/ngày) */
export const X2_DROP = { deer: 0.01, dragon: 0.04 };
export const x2On = (F, now = Date.now()) => (+F.x2 || 0) > now;   /* x2 trái cây */
export const x2xOn = (F, now = Date.now()) => (+F.x2x || 0) > now;   /* x2 kinh nghiệm trồng trọt */
/* 21/12/2026 (chủ web "thêm thẻ đặc biệt x3 kinh nghiệm trong một ngày cho bạn ấy"): THẺ ĐẶC BIỆT x3 KINH NGHIỆM (it_x3, chỉ admin tặng, không bán/rao/tặng lại): dùng thì 24 giờ MỌI kinh nghiệm nhận được ×3 (F.x3 = hết hạn); đang chạy thì không dùng thêm */
export const X3_KEY = 'it_x3', X3_DUR = 24 * HOUR, X3_MUL = 3;
export const x3On = (F, now = Date.now()) => (+(F && F.x3) || 0) > now;
export const addXp = (F, x) => { F.xp += x * (x > 0 && x3On(F) ? X3_MUL : 1); F.lv = Math.max(F.lv || 1, lvOf(F.xp)); };
export const worth = F => F.gold + Object.entries(F.inv).reduce((a, [c, n]) => a + (THING[c] ? sellPriceOf(c) * n : 0), 0);

const ok = (m, extra) => ({ ok: true, m, ...extra }), no = m => ({ ok: false, m });

/* ---- hành động của chủ vườn (sửa F tại chỗ) ---- */
/* 21/12/2026 (chủ web): cây cấp 35 trở lên chỉ trồng được trên ô ĐẤT CẤP 2 trở lên */
export const HI_CROP_LV = 35, HI_SOIL_LV = 2;
export const soilOkFor = (F, i, c) => !CROPS[c] || CROPS[c].lv < HI_CROP_LV || soilLv(F, i) >= HI_SOIL_LV;
export function plant(F, i, c, now) {
  const C = CROPS[c]; if (!C) return no('Hạt này không có.');
  if (i < 0 || i >= F.n) return no('Ô này chưa mở.');
  if (F.p['p' + i]) return no('Ô đã có cây.');
  const ban = dumpBan(F, i, now); if (ban > 0) return no(`Ô ${i + 1} bị ô nhiễm sau vụ ỉa bậy, còn ${Math.ceil(ban / HOUR)} giờ nữa mới trồng được.`);
  if (F.lv < C.lv) return no(`Cần cấp ${C.lv} mới trồng được ${C.n}.`);
  if (C.tet && !tetOpen(now, F)) return no(`${C.e} ${C.n} là cây Tết, hết dịp Tết rồi nên không trồng được nữa. Cây còn trong kho vẫn bán được.`);
  if (!soilOkFor(F, i, c)) return no(`${C.n} là cây cấp ${C.lv}: chỉ trồng được trên ô ĐẤT CẤP ${HI_SOIL_LV} trở lên. Ô ${i + 1} đang là đất cấp ${soilLv(F, i)}, nâng đất ở tab Vườn trước nhé.`);
  if ((F.inv[c] || 0) < 1) return no(`Hết giống ${C.n}: giống chính là cây ${C.n} trong kho. Hết thì lên Chợ mua lại, cửa hàng không bán giống.`);
  F.inv[c] -= 1; if (F.inv[c] <= 0) delete F.inv[c]; const sm = statueMul(F, c), dm = 1 - sproutCut(F, c), gl = soilLv(F, i), gy = gl ? soilExtra(C.y, gl, hash(Math.floor(now / 1000) >>> 0, i + 7)) : 0; F.p['p' + i] = { c, at: now, w: 0, k: 0, ...(sm < 1 ? { sm } : {}), ...(dm < 1 ? { dm } : {}), ...(gl ? { gd: 1 - SOIL_CUT[gl] } : {}), ...(gy ? { gy } : {}) }; return ok(`Đã gieo ${C.n} (dùng 1 ${C.n} trong kho làm giống)${sm < 1 ? `, 🗿 tượng giúp chín nhanh hơn ${Math.round((1 - sm) * 100)}%` : ''}${dm < 1 ? `, 🦮 chó cày giúp thêm ${Math.round((1 - dm) * 100)}%` : ''}${gl ? `, 🟫 đất cấp ${gl}: chín nhanh hơn ${Math.round(SOIL_CUT[gl] * 100)}%${gy ? `, thêm ${gy} quả` : ''}` : ''}.`);
}
/* GIỐNG (16/12/2026, chủ web chốt): trồng 1 ô tốn 1 CÂY cùng loại trong kho, KHÔNG còn mua hạt bằng xu ở cửa hàng. Bán hết cây thì hết giống: muốn trồng phải trồng trước rồi mới bán, lỡ bán hết thì lên Chợ mua lại của người chơi khác. Người chơi mới và người chơi cũ được tặng một gói giống nhỏ MỘT lần (F.sv). KHÔNG có nút xin giống cứu đói (chủ web không muốn): hết giống thì chỉ còn cách mua ở Chợ. */
/* PHÁT GIỐNG MỘT LẦN (16/12/2026, chủ web chốt): mỗi tài khoản (người mới và người cũ, kể cả người lỡ bán hết trước khi có luật giống) được tặng, cho MỖI loại cây mà cấp của mình trồng được, đúng bằng SỐ Ô ĐẤT đang có. Ví dụ cấp 6 có 8 ô thì nhận 8 cây mỗi loại (cà rốt, dâu tây, ngô, cà chua, dưa hấu, bí ngô). Đánh dấu F.sv2 nên chỉ nhận một lần. */
export function giveSeedPack(F) {
  if (F.sv2) return null; F.sv2 = 1; F.sl = F.lv || 1; const n = Math.max(1, F.n || START_PLOTS), list = [];
  for (const [k, C] of Object.entries(CROPS)) if (C.lv <= (F.lv || 1) && !NEW_SEED_CROPS.includes(k) && !C.tet) { F.inv[k] = (F.inv[k] || 0) + n; list.push(k); }
  return { n, list };
}
/* 16/12/2026 (chủ web): MỞ CÂY MỚI THÌ ĐƯỢC TẶNG GIỐNG CÂY MỚI: mỗi lần lên cấp, với mỗi loại cây vừa mở khoá (cấp cây trong khoảng (cấp trước, cấp mới]) nhận đúng bằng SỐ Ô ĐẤT. F.sl = cấp đã phát giống tới đâu. Người nhận gói giống cũ (F.sv2) mà chưa có F.sl: bù MỘT LẦN cho cây mở khoá trong 2 cấp gần nhất mà họ không có và không đang trồng. */
export function giveLevelSeeds(F) {
  const lv = F.lv || 1, n = LV_SEEDS; if (!F.sv2) return null; const list = [], fin = () => (list.length ? { n, list } : null);
  if (F.sl == null) {   // bù một lần cho người đã nhận gói trước khi có luật này
    const planted = new Set(Object.values(F.p || {}).filter(Boolean).map(p => p.c));
    for (const [k, C] of Object.entries(CROPS)) if (C.lv <= lv && C.lv > lv - 3 && !NEW_SEED_CROPS.includes(k) && !C.tet && !(F.inv[k] > 0) && !planted.has(k)) { F.inv[k] = (F.inv[k] || 0) + n; list.push(k); }
    F.sl = lv; return fin();
  }
  if (lv <= F.sl) return fin();
  F.hs = F.hs && typeof F.hs === 'object' ? F.hs : {}; for (const [k, C] of Object.entries(CROPS)) if (C.lv > F.sl && C.lv <= lv && !NEW_SEED_CROPS.includes(k) && !C.tet && !F.hs[k]) { F.inv[k] = (F.inv[k] || 0) + n; F.hs[k] = 1; list.push(k); }   // CÂY MỚI (NEW_SEED_CROPS) KHÔNG tặng khi lên cấp, chỉ nhận từ hộp quà 5 giờ, lô đề, xe hạt giống
  F.sl = lv; return fin();
}
/* 17/12/2026 (chủ web): 7 CÂY MỚI (cấp 7, 9, 10, 11, 13, 14, 15) KHÔNG được tặng giống khi lên cấp. Hạt giống chỉ có từ: (1) HỘP QUÀ 5 giờ sáng (5 người đầu), (2) TRÚNG LÔ ĐỀ, (3) XE HẠT GIỐNG chạy ngang chợ 3 lần mỗi ngày. Mỗi lần được 1 hạt (1 cây dùng làm giống) của loại MÀ MÌNH ĐỦ CẤP trồng. */
export const NEW_CROPS_1217B = ['coconut', 'peach', 'pear', 'kiwi', 'cherry', 'lemon', 'honeydew', 'avocado', 'greenapple'];
export const NEW_CROPS_1218 = ['blueberry', 'chestnut', 'olive', 'peanut', 'lotus'];   // 18/12/2026: cây cấp 26–34, không tặng hạt khi lên cấp (hộp quà 5 giờ, lô đề, xe hạt giống như 9 cây trước)   // 17/12: cây cấp 17–25 (giờ chín 13–21 giờ, nới trần 12 giờ theo chủ web)
/* 18/12/2026 (chủ web: "hạt giống tới cấp 10 vẫn cấp 3 hạt khi lên cấp, từ cấp 10 tới cấp 20 phải nhặt ngoài chợ hoặc mua"): cây HIẾM (không tặng khi lên cấp, chỉ có ở xe hạt giống/Chợ/quà) = cây trên cấp 10 (nho, cam) + cây cấp 26+ (cây 26+ có giveHighSeeds tặng 3 hạt riêng). Cây cấp ≤ 10 tặng LV_SEEDS = 3 hạt khi lên cấp mở cây. */
export const NEW_SEED_CROPS = Object.keys(CROPS).filter(k => CROPS[k].side);   // 18/12/2026 (chủ web): CHỈ cây phụ là cây hiếm (xe hạt giống); mọi cây chính tuyến tặng 3 hạt khi lên cấp
export const LV_SEEDS = 3;
export const seedables = F => NEW_SEED_CROPS.filter(k => CROPS[k] && CROPS[k].lv <= ((F && F.lv) || 1));
/* 18/12 (chủ web): hạt giống từ hộp quà, lô đề và thùng xe bốc trong MỌI cây mới, kể cả cấp cao hơn người nhận (ai cũng có cơ hội nhận hạt tốt), nhưng phải đủ cấp mới TRỒNG được (plant kiểm cấp) */
export function giveRareSeed(F, rnd = Math.random, grade = 0) { let ks = NEW_SEED_CROPS.filter(k => CROPS[k]).sort((a, b) => CROPS[a].lv - CROPS[b].lv); if (grade >= 1 && grade < GIFT_SLOTS) ks = ks.slice(0, Math.max(1, Math.ceil(ks.length * (grade + 1) / (GIFT_SLOTS + 1)))); const k = ks[Math.floor(rnd() * ks.length)]; F.inv[k] = (F.inv[k] || 0) + 1; return k; }
export const seedLvNote = (F, k) => CROPS[k] && (F.lv || 1) < CROPS[k].lv ? ` (cần cấp ${CROPS[k].lv} mới trồng được)` : '';
/* XE HẠT GIỐNG (chủ web chốt 17/12): chạy MỖI GIỜ từ 8h tới 16h (giờ Việt Nam), mỗi lần mở SEED_TRUCK_MS; MỖI LOẠI cây mới có SEED_TRUCK_CRATES (3) THÙNG, mỗi thùng 1 hạt, chỉ người ĐỦ CẤP trồng loại đó mới nhặt được; mỗi người nhặt 1 THÙNG DUY NHẤT mỗi lần xe. Hạt vào thẳng Kho (là 1 cây cùng loại, dùng để trồng). */
export const SEED_TRUCK_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16], SEED_TRUCK_MS = 30 * MIN, SEED_TRUCK_CRATES = 3;   // 17/12 (chủ web): xe chạy rải rác từ 8h tới 16h, MỖI GIỜ 1 CHUYẾN, mỗi chuyến 30 phút (9 chuyến/ngày)
export function seedTruck(now) {
  const d = dayOf(now), base = d * 24 * HOUR - 7 * HOUR;   // 00:00 giờ Việt Nam của ngày d
  for (let i = SEED_TRUCK_HOURS.length - 1; i >= 0; i--) { const at = base + SEED_TRUCK_HOURS[i] * HOUR; if (now >= at) { const left = at + SEED_TRUCK_MS - now; return { id: d + '_' + i, slot: i, at, open: left > 0, left: Math.max(0, left), next: left > 0 ? null : (SEED_TRUCK_HOURS[i + 1] != null ? base + SEED_TRUCK_HOURS[i + 1] * HOUR : base + 24 * HOUR + SEED_TRUCK_HOURS[0] * HOUR) }; } }
  return { id: (d - 1) + '_' + (SEED_TRUCK_HOURS.length - 1), slot: -1, at: 0, open: false, left: 0, next: base + SEED_TRUCK_HOURS[0] * HOUR };
}
export const tb36 = t => Math.floor(t).toString(36).padStart(9, '0');   // giờ dạng base36 để khoá xếp theo thời gian
/* 18/12/2026 (chủ web): cây cấp CÀNG CAO thì xe chở CÀNG NHIỀU thùng (cấp ≤10: 3 thùng; 11–13: 4; 14–16: 5; 17–19: 6; từ 20: 7) để người cấp cao có hạt hợp cấp. */
export const truckCrates = crop => { const C = CROPS[crop]; return C ? Math.min(7, 3 + Math.max(0, Math.floor((C.lv - 8) / 3))) : SEED_TRUCK_CRATES; };
export const truckKey = (ev, crop, n = 1) => tb36(ev.at) + '_' + crop + '_' + n;   // thùng số n (1..SEED_TRUCK_CRATES) của loại crop (ghi dưới tiền tố TRUCK_PFX, KHÔNG nằm trong bản tin)
export const seedTruckDayStart = now => dayOf(now) * 24 * HOUR - 7 * HOUR + SEED_TRUCK_HOURS[0] * HOUR;   // giờ chuyến đầu tiên trong ngày
export function canPickSeed(F, crop, now) {
  const ev = seedTruck(now); if (!ev.open) return no('Xe hạt giống đã đi rồi, đợi lần sau nhé.'); if (!NEW_SEED_CROPS.includes(crop)) return no('Xe không chở hạt này.');
  if (F.lv < CROPS[crop].lv) return no(`Cần cấp ${CROPS[crop].lv} mới nhặt được hạt ${CROPS[crop].n}.`); if (F.tk && F.tk.e === ev.id && (+F.tk.n || 0) >= 1) return no('Bạn đã nhặt hạt ở chuyến xe này rồi, đợi chuyến sau nhé.');
  return ok('Nhặt được!', { ev });
}
/* 18/12/2026 (chủ web): XE HẠT GIỐNG và XE PHÂN BÓN chạy XEN KẼ (chuyến chẵn = hạt giống 8h,10h…, chuyến lẻ = phân bón 9h,11h…), mỗi chuyến RƠI TRUCK_CRATES thùng NGẪU NHIÊN, KHÔNG thấy gì bên trong. Mỗi người mở ĐÚNG 1 thùng mỗi chuyến, mỗi thùng 1 món, mở xong báo lên tin làng. Ai bấm thùng trước giữ thùng đó (khoá tạo-một-lần trong 0c_), món bên trong bốc ngẫu nhiên LÚC MỞ nên không ai chọn thùng theo nội dung được. */
export const TRUCK_CRATES = 15;
export const truckKind = ev => ((ev && ev.slot) || 0) % 2 === 0 ? 'seed' : 'fert';
export const TRUCK_FERT_W = { wash: 30, boost: 15 };   // 17/12/2026 (chủ web): quà/thùng KHÔNG có phân thường, chỉ phân cao cấp (siêu tốc) và xẻng.   // trọng số món trong thùng xe phân bón (phân siêu tốc hiếm nhất)
export const canOpenCrate = (F, now) => {
  const ev = seedTruck(now); if (!ev.open) return no('Xe đã đi rồi, đợi chuyến sau nhé.');
  if (F.tk && F.tk.e === ev.id) return no('Bạn đã mở thùng ở chuyến xe này rồi, đợi chuyến sau nhé.');
  return ok('Mở thùng!', { ev });
};
export function openCrate(F, now, rnd = Math.random) {
  const r = canOpenCrate(F, now); if (!r.ok) return r; const ev = r.ev; F.fz = F.fz || {};
  /* 18/12 (chủ web): người CHƯA đủ cấp cũng có cơ hội nhận hạt giống tốt (bốc trong MỌI cây mới), nhưng phải đủ cấp mới được TRỒNG (plant kiểm cấp) */
  const kind = truckKind(ev); const seed = kind === 'seed' ? giveRareSeed(F, rnd) : '';
  let fk = '';
  if (kind === 'fert') {
    const ok2 = Object.keys(TRUCK_FERT_W).filter(k => (F.lv || 1) >= FERT[k].lv && (F.fz[k] || 0) < FERT_MAX); const pool = ok2.length ? ok2 : ['boost'];
    let tot = pool.reduce((a, k) => a + TRUCK_FERT_W[k], 0), x = rnd() * tot; fk = pool[0]; for (const k of pool) { if ((x -= TRUCK_FERT_W[k]) < 0) { fk = k; break; } }
    F.fz[fk] = Math.min(FERT_MAX, (F.fz[fk] || 0) + 1);
  }
  F.tk = { e: ev.id, n: 1, w: seed || fk };
  const label = seed ? `${CROPS[seed].e} hạt giống ${CROPS[seed].n}${seedLvNote(F, seed)}` : `${FERT[fk].e} ${FERT[fk].n}`;
  return ok(`📦 Bạn mở thùng và nhận được ${label}!${seed ? '' : ' Cất trong kho phân: ra tab Vườn chọn loại phân rồi chạm ô cây đang lớn để dùng (miễn phí).'}`, { what: seed || fk, seed: !!seed, label });
}
export function pickSeed(F, crop, now) { const r = canPickSeed(F, crop, now); if (!r.ok) return r; const ev = r.ev; F.tk = { e: ev.id, n: 1 }; F.inv[crop] = (F.inv[crop] || 0) + 1; return ok(`🚚 Bạn nhặt được 1 hạt giống ${CROPS[crop].e} ${CROPS[crop].n}!`, { crop }); }
export function water(F, i, now) {
  const p = F.p['p' + i], s = plotState(F, i, now);
  if (s.s !== 'grow') return no('Ô này không cần tưới.');
  if (s.soil) return no('Cây bị nhổ bật gốc, trồng lại đã!');
  if ((p.w || 0) >= WATER_MAX) return no('Cây này tưới rồi, mỗi lứa chỉ cần tưới một lần.');
  p.w = (p.w || 0) + 1; addXp(F, WATER_XP); return ok('Đã tưới nước, cây lớn nhanh hơn.');
}
export function killBug(F, i, now) {
  const p = F.p['p' + i], s = plotState(F, i, now);
  if (!p || !(s.bug || s.bugLate)) return no('Không có sâu.');
  if (s.soil) return no('Cây bị nhổ bật gốc, trồng lại đã!');
  const es = bugEntries(F, i, p); let keys = [];
  if (es.length) { keys = [es[0][0]]; F.log[keys[0]].done = 1; } else p.k = 1;   // hết sâu do người thả thì mới đến sâu tự nhiên
  addXp(F, 2); const left = bugCount(i, p, now, F); return ok(left ? `Đã bắt 1 con sâu, còn ${left} con nữa!` : 'Đã bắt hết sâu.', { keys });
}
export function clearDead(F, i, now) {
  const p = F.p['p' + i]; if (!p || !dead(F, i, p)) return no('Ô này không có cây chết.');
  const gp = gpOn(F, now), freeTp = !!(gp && gp.tp > 0), cc = freeTp ? 0 : clearCost(F);
  if (F.gold < cc) return no(`Dọn xác cây tốn ${cc} xu, bạn chưa đủ.`); F.gold -= cc; if (freeTp) gp.tp--;
  const keys = fxOn(F, 'dump', e => e.i === i && (e.t || 0) >= p.at).map(([k]) => k); keys.forEach(k => { F.log[k].done = 1; });
  delete F.p['p' + i]; delete F.st['p' + i]; return ok(freeTp ? '🧻 Đã dọn xác cây miễn phí! Gieo lại thôi.' : `Đã dọn xác cây (−${cc} xu). Gieo lại thôi, hứ! 😤`, { keys });
}
/* cỡ cục phân: càng to càng đắt; tiền dọn bằng NỬA tiền ném; cỡ to nhất che luôn cây */
export const cleanCost = (F, i, p) => Math.floor(pooCost(pooSize(F, i, p)) / 2);
export const POO_SZ = [{ n: 'Nhẹ tay', cost: 20 }, { n: 'Mạnh tay', cost: 60 }, { n: 'Hết sức', cost: 160 }, { n: 'Tận gốc', cost: 400 }];
export const pooZ = z => Math.max(0, Math.min(POO_SZ.length - 1, Math.floor(+z) || 0));
export const pooCost = z => POO_SZ[pooZ(z)].cost;
export const pooSize = (F, i, p) => !!F && !!p ? fxOn(F, 'poo', e => e.i === i && (e.t || 0) >= p.at).reduce((m, [, e]) => Math.max(m, pooZ(e.z)), 0) : 0;
export const clearCost = () => Math.floor(PRANKS.dump.cost / 2);   // dọn xác cây (ỉa bậy) = nửa tiền ỉa
/* 18/12/2026 (chủ web): TRỒNG 1 LƯỢT vào mọi ô trống (đúng luật gieo từng ô: tốn 1 cây giống mỗi ô, bỏ qua ô đang bị ô nhiễm) và NHỔ BỎ từng ô (cây đang trồng bị bỏ, không hoàn giống) */
export function plantAll(F, c, now) {
  const C = CROPS[c]; if (!C) return no('Chọn một loại giống để gieo.'); if (F.lv < C.lv) return no(`Cần cấp ${C.lv} mới trồng được ${C.n}.`);
  let n = 0, ban = 0, empty = 0, lo = 0; for (let i = 0; i < F.n; i++) { if (F.p['p' + i]) continue; empty++; if (dumpBan(F, i, now) > 0) { ban++; continue; } if (!soilOkFor(F, i, c)) { lo++; continue; } if ((F.inv[c] || 0) >= 1 && plant(F, i, c, now).ok) n++; }
  if (!empty) return no('Không còn ô trống nào.'); if (!n) return no((F.inv[c] || 0) < 1 ? `Hết giống ${C.n} trong kho.` : lo ? `${C.n} là cây cấp ${C.lv}: chỉ trồng được trên ô ĐẤT CẤP ${HI_SOIL_LV} trở lên, ô trống của bạn chưa đủ cấp đất.` : 'Các ô trống đang bị ô nhiễm, chưa trồng được.');
  const left = empty - n - ban - lo; return ok(`🌱 Đã gieo ${C.n} vào ${n} ô (dùng ${n} ${C.n} trong kho làm giống).${left > 0 ? ` Còn ${left} ô trống vì hết giống.` : ''}${ban ? ` ${ban} ô đang bị ô nhiễm chưa trồng được.` : ''}${lo ? ` ${lo} ô đất dưới cấp ${HI_SOIL_LV} không trồng được ${C.n}.` : ''}`, { n });
}
export function uproot(F, i, now) {
  const p = F.p['p' + i]; if (i < 0 || i >= F.n) return no('Ô này chưa mở.'); if (!p) return no('Ô này đang trống.');
  const s = plotState(F, i, now); if (s.s === 'dead') return no('Cây chết rồi, chạm ô để dọn xác.'); if (s.soil) return no('Cây đang bật gốc, trồng lại đã rồi mới nhổ bỏ.');
  const C = CROPS[p.c] || { n: 'cây' }; delete F.p['p' + i]; return ok(`🪓 Đã nhổ bỏ ${C.n} ở ô ${i + 1}. Ô trống rồi, gieo lại được.`);
}
export function cleanSoil(F, i, now) {
  const p = F.p['p' + i]; if (!p || !soiled(F, i, p)) return no('Ô này sạch rồi.');
  const es = pooEntries(F, i, p), z = pooZ(es[0][1].z), gp = gpOn(F, now), freeTp = !!(gp && gp.tp > 0), cc = freeTp ? 0 : Math.floor(pooCost(z) / 2);
  if (F.gold < cc) return no(`Trồng lại cây bị nhổ tốn ${cc} xu, bạn chưa đủ. Chưa trồng lại thì ô này không làm gì được!`); F.gold -= cc; if (freeTp) gp.tp--;
  const keys = [es[0][0]]; F.log[keys[0]].done = 1; const left = pooCount(F, i, p);
  addXp(F, 1); return ok(freeTp ? `🧻 Đã trồng lại miễn phí${left ? `, còn ${left} lượt nhổ` : ''}!` : `Đã trồng lại cây (−${cc} xu)${left ? `, còn ${left} lượt nhổ nữa` : ', xong rồi'}, hứ! 😤`, { keys });
}
export function tearNotes(F, now) {
  const a = activeNotes(F, now); if (!a.length) return no('Không có giấy nào để gỡ.');
  a.forEach(([k]) => { F.log[k].done = 1; }); return ok('Đã gỡ giấy troll khỏi bảng vườn.', { keys: a.map(([k]) => k) });
}
export function useShovel(F, i, now) {
  const X = FERT.wash; if (F.lv < X.lv) return no(`Cần cấp ${X.lv} mới dùng được ${X.n}.`);
  if (i < 0 || i >= F.n) return no('Ô này chưa mở.');
  const p = F.p['p' + i], dd = p && dead(F, i, p), ks = F.log ? Object.entries(F.log).filter(([, e]) => e && e.k === 'dump' && e.i === i && !e.caught && !e.cl && (e.t || 0) + DUMP_BAN_PLOT > now).map(([k]) => k) : [];
  if (!dd && !ks.length) return no('Ô này không có phân để xúc.');
  { const stock = (F.fz.wash || 0) > 0; if (!stock) { if (F.gold < X.price) return no(`${X.n} giá ${X.price} xu mỗi lần, bạn chưa đủ xu.`); F.gold -= X.price; } else { F.fz.wash--; if (F.fz.wash <= 0) delete F.fz.wash; } }   // 17/12/2026 (chủ web): Cửa hàng không bán phân nữa: còn xẻng cũ thì dùng trước, hết thì trừ thẳng xu mỗi lần xúc
  const dk = dd ? fxOn(F, 'dump', e => e.i === i && (e.t || 0) >= p.at).map(([k]) => k) : []; dk.forEach(k => { F.log[k].done = 1; });
  const all = [...new Set([...ks, ...dk])]; all.forEach(k => { F.log[k].cl = 1; });
  if (dd) { delete F.p['p' + i]; delete F.st['p' + i]; } addXp(F, 1);
  return ok('🪏 Xúc sạch phân rồi, gieo lại được ngay!', { keys: all, done: dk });
}
export function applyFert(F, i, k, now) {
  const X = FERT[k]; if (!X) return no('Không có loại phân này.');
  if (k === 'wash') return no('🪏 Xẻng chỉ dùng cho ô bị ỉa bậy hoặc cây chết, không bón cây được.');
  const p = F.p['p' + i], s = plotState(F, i, now);
  if (F.lv < X.lv) return no(`Cần cấp ${X.lv} mới dùng được ${X.n}.`);
  if (s.s === 'empty') return no('Ô trống, gieo hạt trước đã.');
  if (s.s === 'dead') return no('Cây chết rồi, dọn xác đi.');
  if (s.s === 'ripe') return no('Cây đã chín rồi, bón phân muộn mất rồi.');
  if (s.soil) return no('Cây bị nhổ bật gốc, trồng lại đã!');
  const flag = k === 'fert' ? 'f' : SPEED_FLAG[k]; if (p[flag]) return no('Ô này đã bón loại phân này rồi.');
  if (SPEED_KEYS.includes(k) && (p.b || p.sp || p.sq)) return no('Mỗi ô chỉ dùng một loại phân tăng tốc (đã bón rồi).');
  const stock = (F.fz[k] || 0) > 0, fee = stock ? 0 : fertCost(k, p.c);   // còn phân cũ trong kho thì dùng trước (miễn phí), hết thì TRỪ THẲNG xu
  if (F.gold < fee) return no(`${X.n} cho ${CROPS[p.c].n.toLowerCase()} giá ${fee} xu, bạn chưa đủ xu.`);
  F.gold -= fee; if (stock) { F.fz[k]--; if (F.fz[k] <= 0) delete F.fz[k]; } p[flag] = k === 'fert' ? 2 : 1; addXp(F, 1);
  return ok('', { fee });   // 17/12/2026 (chủ web): bón phân xong KHÔNG hiện thông báo gì
}
export function buyFert(F, k, q) { return no('Cửa hàng không bán phân nữa: chọn loại phân ở tab Vườn rồi chạm vào ô, xu được trừ thẳng khi bón.'); }   // 17/12/2026 (chủ web)
/* kinh nghiệm: trồng trọt chỉ ra ÍT (1/5 so với trước); lên cấp chủ yếu nhờ làm đơn hàng (mỗi đơn = 1/ORDER_N bậc cấp hiện tại, giao đủ trong ngày ≈ một cấp) */
export const CROP_XP_RATE = 0.2;
/* 18/12/2026 (chủ web: "kinh nghiệm trồng cây chỉnh lại, đảm bảo Cấp 1→10 người chơi tích cực 1 ngày là đạt"): cây Cấp ≤ 10 có kinh nghiệm mỗi vụ riêng (hx), tính bằng mô phỏng tools/kiem_ui/sim_cap10.mjs; cây khác vẫn theo CROP_XP_RATE */
export const CROP_HX_LV = 10;   // chỉ người chơi Cấp ≤ 10 được kinh nghiệm hx (tránh người cấp cao cày cà rốt lấy kinh nghiệm)
export const cropXp = (C, lv = 1) => (C.hx && (lv || 1) <= CROP_HX_LV ? C.hx : (lv || 1) > CROP_HX_LV ? (C.xp || 1) * CROP_XP_RATE : Math.max(1, Math.round((C.xp || 1) * CROP_XP_RATE)));   // 18/12/2026: trên Cấp 10 kinh nghiệm vụ có thể lẻ (cà rốt 0,2), khi thu cộng phần nguyên + phần lẻ theo xác suất ⇒ không còn tối thiểu 1/vụ (chặn cày cây ngắn)
export const cropXpRoll = (C, lv, rnd = Math.random) => { const x = cropXp(C, lv), n = Math.floor(x); return n + (rnd() < x - n ? 1 : 0); };
/* 15/12/2026: số đơn thường cần để lên MỘT cấp: cấp 1–5 ≈ 2 đơn; cấp 6–7 ≈ 3; cấp 8–10 ≈ 4; cấp 11 trở đi ≈ 5. Kinh nghiệm mỗi đơn = bậc cấp hiện tại / số đơn đó (đơn không giới hạn nên chắc chắn lên tới cấp 10) */
export const ORDER_VAR = 0.5;   // 18/12/2026 (chủ web, học Hay Day): mỗi đơn dao động TIỀN và KINH NGHIỆM NGƯỢC CHIỀU ±50% quanh giá trị chuẩn (tiền × v, kinh nghiệm × (2 − v), v từ 0,5 đến 1,5; trung bình 1) nên có đơn thiên về tiền, đơn thiên về kinh nghiệm
export const orderVar = o => { const v = +(o && o.v); return v >= 1 - ORDER_VAR && v <= 1 + ORDER_VAR ? v : 1; };
export const orderXpOf = (lv, o) => { const base = orderXp(lv); if (lv <= 2 || !o || !Object.keys(o.need || {}).some(k => CROPS[k])) return base; const m = Math.min(2.2, Math.max(0.7, orderPoints(o) / orderP0(lv))); return Math.max(5, Math.round(base * m * (2 - orderVar(o)) / 5) * 5); };
export const ordersPerLevel = lv => (lv <= 5 ? 2 : lv <= 7 ? 3 : lv <= 10 ? 4 : lv <= 12 ? 5 : Math.min(10, 5 + Math.floor((lv - 10) / 3)));   // càng lên cao càng cần nhiều đơn: cấp 13 → 6, 16 → 7, 19 → 8, 22 → 9, từ cấp 25 → 10
/* KINH NGHIỆM THEO KÍCH CỠ ĐƠN (16/12/2026): đơn càng nhiều đồ (nguyên liệu + trái cây) thì kinh nghiệm càng nhiều, tiền thưởng cũng đã tính theo giá trị đồ. Điểm đơn = số nguyên liệu + số trái cây × trọng số theo giá (cây rẻ 1, vừa 1,5, đắt 2,5, rất đắt 4). Kinh nghiệm = orderXp(cấp) × (điểm đơn / ORDER_P0), kẹp 0,7–1,8 nên đơn trung bình vẫn cho đúng mức cũ. Cấp 1–2 và đơn cũ không có trái cây giữ nguyên mức cũ. */
const cropW = k => { if (GOODS[k]) return Math.min(6, 1.5 + GOODS[k].price / 400);   // 18/12/2026: hàng xưởng càng khó/đắt kinh nghiệm càng cao (mứt 1,9 ... heo quay/hộp quà 6)
  if (!CROPS[k]) { const p = (PRODUCTS[k] || GOODS[k]).price; return p <= 20 ? 1 : p <= 150 ? 1.5 : 2; }   // đồ chăn nuôi/xưởng: trọng số nhẹ (giá đã tăng nhiều)
  const p = CROPS[k].price; return p <= 13 ? 1 : p <= 75 ? 1.5 : p <= 400 ? 2.5 : 4; };
export const ORD_CROP_PTS = 0.5;   // 18/12/2026: đơn đòi gấp ~2,5 lần số quả nên mỗi quả chỉ tính 0,4 điểm kinh nghiệm, kinh nghiệm mỗi đơn giữ như cũ
export const orderPoints = o => Object.entries((o && o.need) || {}).reduce((s, [k, q]) => s + (CROPS[k] || PRODUCTS[k] || GOODS[k] ? cropW(k) * (CROPS[k] && o.dk !== k ? ORD_CROP_PTS : 1) : 1) * (o.dk === k ? Math.min(+q || 0, 4) : +q || 0), 0);   // món dọn kho (o.dk) chỉ tính tối đa 4 cái để số lượng lớn không làm kinh nghiệm phình ra
export const ORDER_P0 = 17.6;   // 16/12/2026: nâng từ 15,5 vì số nguyên liệu mỗi đơn tăng (2–4 thay 1–3), giữ nguyên kinh nghiệm trung bình mỗi đơn
export const XP_FLAT_LV = 20;   // 18/12/2026 (chủ web): TỪ CẤP 20 kinh nghiệm cơ bản mỗi đơn GIỮ ĐỀU (không tăng % theo cấp); mỗi cấp cần xp tăng 8% nên cấp càng cao càng phải giao NHIỀU ĐƠN hơn mới lên cấp. Đơn đòi hàng khó (hàng xưởng đắt) thì nhân thêm kinh nghiệm (orderXpOf)
const orderXp0 = lv => Math.max(5, Math.round((lv >= SLOW_FROM ? stepXp(lv) : (2 * lv - 1) * 20) / ordersPerLevel(lv) / 5) * 5);
export const ORDER_GOLD_X = 0.64;   /* 21/12/2026 lần 2 (chủ web "giảm tiền tất cả các đơn, không bắt buộc cao hơn tổng đơn, giảm xuống 0,8"): 0,8 → 0,64, sàn ORD_MIN_X 0,7 ⇒ đơn thường ≈ 0,75–0,83 × giá các món. Lần 1: 0,9 → 0,8; cùng ORD_GOODS_X 2 → 1,4, món mới 1,67 → 1,25, sàn ORD_MIN_X 1,1 → 0,85: đơn trả ≈ 0,92–1,02 × giá các món (trước 1,14–1,39) */   // 18/12/2026 (tính đường dài): TIỀN đơn giảm còn 90% chứ không 70%: ở 70% tiền đơn thấp hơn bán thẳng hàng cho hệ thống (cấp 35: bằng 85%) nên không ai giao đơn nữa
export const ORDER_REWARD_X = 0.7;   // 18/12/2026 (chủ web): GIAO ĐƠN TỨC THÌ nên GIẢM THƯỞNG còn 70% (tiền và kinh nghiệm mỗi đơn) để giao được nhiều đơn mà không lên cấp/giàu quá nhanh; cấp càng cao càng phải giao nhiều đơn
export const ORDER_XP_FAC = 1.7;   // 18/12/2026 (chủ web: 40 ngày lên cấp 35 là lâu quá): từ cấp 20 đơn nào cũng đòi hàng xưởng nên kinh nghiệm cơ bản ×1,7 (920) thay vì ×0,7; từ cấp 24 lên 35 còn khoảng 2–3 tuần
export const orderXp = lv => Math.max(5, Math.round(orderXp0(Math.min(lv, XP_FLAT_LV)) * (lv >= XP_FLAT_LV ? ORDER_XP_FAC : ORDER_REWARD_X) / 5) * 5);
export const ordersNeeded = lv => (lv >= SLOW_FROM ? stepXp(lv) : (2 * lv - 1) * 20) / orderXp(lv);   // số đơn (mức trung bình) để lên một cấp
const MAT_KEYS = Object.keys(MATS), MAT_W = [16, 16, 10, 10, 4, 4], MAT_DROP = 0.7;   // 16/12/2026 (chủ web): chênh nhiều/vừa/ít giảm từ 36:10:4 còn 16:10:4 (×1,6 / ×1 / ×0,4)
const matPerm = seed => { const a = MAT_KEYS.slice(); let x = (Math.floor(+seed) >>> 0) || 1; for (let i = a.length - 1; i > 0; i--) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* 16/12/2026 (chủ web): CHUYÊN MÔN NGUYÊN LIỆU ĐỔI THEO NGÀY: mỗi người mỗi ngày (giờ Việt Nam) có 2 loại rơi NHIỀU (×1,6), 2 loại VỪA, 2 loại ÍT (×0,4), tính từ mã riêng F.mp trộn với số ngày nên khác nhau giữa người và xoay vòng mỗi ngày; cả làng trung bình mỗi loại bằng nhau (đã cân lại CROP_MATS). */
export const MAT_RICH = 1.6, MAT_POOR = 0.4;   // chỉ để hiển thị (tỉ lệ thật là MAT_W 16:10:4)
export const matSeed = (F, now = Date.now()) => ((Math.floor(+(F && F.mp) || 1) ^ Math.imul(dayOf(now) + 1, 2654435761)) >>> 0) || 1;
export const matProfile = (F, now = Date.now()) => { const a = matPerm(matSeed(F, now)); return { rich: a.slice(0, 2), mid: a.slice(2, 4), poor: a.slice(4) }; };
/* n = số nông sản vừa thu: 1 lần thu có 70% rơi 1 nguyên liệu, thu nhiều (6+, 12+) thêm lượt rơi */
/* mỗi cây chỉ rơi những nguyên liệu hợp lý với nó; trong nhóm đó vẫn chia nhiều/vừa/ít theo hồ sơ từng người */
/* 16/12/2026 (chủ web): CÂN LẠI để MỖI nguyên liệu có tổng rơi kỳ vọng bằng nhau (~12,3) trên cả tất cả cây, và cũng đều theo từng nhóm cấp (≤10, 11–16, ≥17); tìm bằng tối ưu hoá, giữ 13/25 cây như cũ. */
export const CROP_MATS = {
  carrot: ['herb', 'mushroom'], strawberry: ['honey', 'chili'], corn: ['flour', 'oil'], pumpkin: ['honey', 'flour', 'oil', 'herb'], potato: ['mushroom', 'flour', 'herb'], grape: ['oil', 'chili', 'herb'], orange: ['honey', 'herb', 'mushroom'], blueberry: ['honey', 'chili'], chestnut: ['herb', 'oil'], olive: ['mushroom', 'chili'], peanut: ['honey', 'herb'], lotus: ['oil', 'flour', 'chili'], bellpepper: ['mushroom', 'flour'], ginger: ['herb', 'chili'], yam: ['honey', 'oil'], rose: ['honey', 'herb'], truffle: ['mushroom', 'chili', 'oil'], pitaya: ['honey', 'herb', 'flour'], durian: ['honey', 'oil', 'mushroom'], mangosteen: ['honey', 'herb', 'chili'],
  mai: ['honey', 'flour', 'herb'], dao: ['honey', 'oil'], quat: ['herb', 'mushroom', 'chili']
};   /* 19/12/2026 khuya (Fu: thảo mộc khan, dưới cấp 13 chỉ cà rốt ra mà cà rốt gần như không rơi): thêm thảo mộc vào Bí ngô (cấp 7) và Khoai tây (cấp 10) */   // 18/12/2026 (chủ web hỏi đã chia đều chưa): mỗi nguyên liệu 4–5 cây rơi (ớt bột trước chỉ 3)
/* xác suất rơi nguyên liệu mỗi lượt thu hoạch theo cây: cây trồng nhanh rơi ÍT hơn, cây lâu chín rơi nhiều hơn (thu cà rốt 5 phút một lần nên không được rơi dày như táo 24 giờ) */
export const CROP_DROP = { carrot: 0.10, strawberry: 0.18, corn: 0.30, pumpkin: 0.55, potato: 0.8, grape: 0.95, orange: 1, blueberry: 1, chestnut: 1, olive: 1, peanut: 1, lotus: 1, bellpepper: 0.9, ginger: 1, yam: 1, rose: 1, truffle: 1, pitaya: 1, durian: 1, mangosteen: 1, mai: 0.55, dao: 0.9, quat: 1 };   /* 22/12/2026: cây Tết theo thời gian chín */
/* 16/12/2026 (chủ web chốt): TĂNG TỈ LỆ RƠI NGUYÊN LIỆU để người chơi bình thường làm được 5–6 đơn thường mỗi ngày. MATS_E = số nguyên liệu rơi TRUNG BÌNH mỗi lần thu hoạch một ô (phần nguyên rơi chắc chắn, phần lẻ là xác suất); chia theo loại cây, mỗi cây vẫn chỉ rơi các loại hợp với nó và vẫn chia nhiều/vừa/ít theo hồ sơ từng người. */
export const MATS_E = { carrot: 1.2, strawberry: 1.44, corn: 1.68, pumpkin: 1.84, potato: 2, grape: 2.6, orange: 4.32, blueberry: 6.16, chestnut: 8.12, olive: 10.2, peanut: 12.4, lotus: 14.72, bellpepper: 2.04, ginger: 8.85, yam: 13.5, rose: 16, truffle: 17.3, pitaya: 18.6, durian: 25, mangosteen: 32, mai: 1.84, dao: 2.4, quat: 4.32 };   // 18/12/2026: nguyên liệu/giờ/ô tăng đều theo độ dài cây 0,30 (cà rốt) → 0,64 (sen vàng); cây cấp cao chín 5/8/11/14/17/20/23 giờ, mỗi bậc +3 giờ (góp ý Funkyydota + chủ web "cho giãn cách ra")
/* 16/12/2026: CHỐNG CÀY DỒN: số nguyên liệu rơi mỗi lần thu hoạch nhân hệ số = min(1, số giờ cây đã nằm trên ô / MATS_FULL_H). Người vào 4–5 giờ mới thu một lần (đủ chu kỳ) nhận đủ; người thu dồn mỗi 30 phút chỉ nhận một phần mỗi lần nên tổng không vượt quá nhiều so với người chơi bình thường. */
export const MATS_FULL_H = 4;
export const matsFactor = hours => (hours == null ? 1 : Math.min(1, Math.max(0, hours) / MATS_FULL_H));
export function rollMats(F, n, rnd = Math.random, crop = '', hours, now = Date.now()) {
  const a = matPerm(matSeed(F, now)), got = {}, pool = (CROP_MATS[crop] || MAT_KEYS).filter(k => MATS[k]);
  const w = pool.map(k => MAT_W[a.indexOf(k)] || 4), tot = w.reduce((x, y) => x + y, 0);
  const e = (MATS_E[crop] != null ? MATS_E[crop] : 1) * matsFactor(hours), tries = Math.floor(e) + (rnd() < e - Math.floor(e) ? 1 : 0);
  for (let t = 0; t < tries; t++) { let r = rnd() * tot, k = pool[pool.length - 1]; for (let q = 0; q < pool.length; q++) { if ((r -= w[q]) < 0) { k = pool[q]; break; } } got[k] = (got[k] || 0) + 1; }
  for (const [k, q] of Object.entries(got)) F.inv[k] = (F.inv[k] || 0) + q; return got;
}
export const matText = got => Object.entries(got || {}).map(([k, q]) => `${q} ${MATS[k].e} ${MATS[k].n}`).join(', ');
export function harvest(F, i, now, rnd = Math.random, noVip = false) {
  const s = plotState(F, i, now); if (s.s !== 'ripe') return no('Chưa chín.');
  if (s.soil) return no('Cây bị nhổ bật gốc, trồng lại đã!');
  const p = F.p['p' + i], C = CROPS[p.c], by = x2On(F, now) ? x2Mul(baseYield(F, i, now), rnd) : baseYield(F, i, now), n = Math.max(1, by - stolenOn(F, i)), lost = by - n;
  F.inv[p.c] = (F.inv[p.c] || 0) + n; addXp(F, x2xOn(F, now) ? x2Mul(cropXpRoll(C, F.lv, rnd), rnd) : cropXpRoll(C, F.lv, rnd)); delete F.p['p' + i]; delete F.st['p' + i];
  const ps = (F.lv || 1) >= SOIL_LV ? soilDropN(p.c, rnd) : 0; if (ps) F.inv[SOIL_KEY] = (F.inv[SOIL_KEY] || 0) + ps;   /* 19/12/2026: phù sa rơi khi thu hoạch */
  if (C.side) { const r = harvestSide(F, p, C, n, lost, now, rnd); if (ps) { r.ps = ps; r.m += ` 🟤 Nhặt được ${ps} Phù sa (nâng cấp đất).`; } return r; }   // cây phụ: chỉ quả + nguyên liệu hiếm + ngọc VIP 2
  const mats = rollMats(F, n, rnd, p.c, (now - (+p.at || now)) / HOUR, now), mt = matText(mats), vips = noVip ? {} : rollCropVip(F, C, rnd), gem = vips.gem || 0;
  return ok(`Thu ${n} ${C.n}${lost ? ` (bị trộm ${lost})` : ''}.${mt ? ' Nhặt thêm ' + mt + '.' : ''}${ps ? ` 🟤 Nhặt được ${ps} Phù sa (nâng cấp đất).` : ''}${Object.keys(vips).length ? ' ✨ BẠN NHẶT ĐƯỢC ' + vipText(vips) + ' (vật phẩm đặc biệt, cất kỹ cho đơn VIP)!' : ''}`, { n, c: p.c, lost, mats, gem, vips, ps });
}
function harvestSide(F, p, C, n, lost, now, rnd) {
  const h = Math.min(24, Math.max(0, (now - (+p.at || now)) / HOUR)), got = {}; const rk = Object.keys(RARE_MATS).find(k => RARE_MATS[k].crop === p.c);
  if (rk && rnd() < Math.min(0.95, RARE_P_H * h)) { F.inv[rk] = (F.inv[rk] || 0) + 1; got[rk] = 1; }
  const gs = VIP2_KEYS.filter(k => VIP2_GEMS[k].crop === p.c); if (gs.length && rnd() < GEM_P) { const g = gs[Math.floor(rnd() * gs.length) % gs.length]; F.inv[g] = (F.inv[g] || 0) + 1; got[g] = 1; }
  const gt = Object.keys(got).map(k => THING[k].e + ' ' + THING[k].n).join(', '), gem2 = Object.keys(got).find(k => VIP2_GEMS[k]);
  return ok(`Thu ${n} ${C.n}${lost ? ` (bị trộm ${lost})` : ''}.${gt ? ` ✨ Nhặt được ${gt}${gem2 ? ' (NGỌC cho Đơn VIP 2, cực hiếm!)' : ''}!` : ''}`, { n, c: p.c, lost, mats: {}, gem: 0, vips: {}, rare2: got, ...(gem2 ? { news: [`💎 ${F.name} trồng ${C.n} nhặt được ${THING[gem2].e} ${THING[gem2].n} (ngọc Đơn VIP 2)!`] } : {}) });
}
/* 17/12/2026 (chủ web): THU NHANH (thu hết) một lần chỉ rơi TỐI ĐA 1 vật phẩm đặc biệt (ngọc…); ai thu từng ô thì mỗi lần bấm tung xúc xắc riêng như cũ. */
export function harvestAll(F, now, rnd = Math.random) {
  let n = 0, dirty = 0, gems = 0, ps = 0; const mats = {}, vips = {};
  for (let i = 0; i < F.n; i++) { const s = plotState(F, i, now); if (s.s === 'ripe' && s.soil) { dirty++; continue; } const r = harvest(F, i, now, rnd, Object.keys(vips).length > 0); if (r.ok) { n += r.n; gems += r.gem || 0; ps += r.ps || 0; for (const [k, q] of Object.entries(r.vips || {})) vips[k] = (vips[k] || 0) + q; for (const [k, q] of Object.entries(r.mats || {})) mats[k] = (mats[k] || 0) + q; } }
  if (n) return ok(`Thu hoạch ${n} nông sản.${Object.keys(mats).length ? ' Nhặt thêm ' + matText(mats) + '.' : ''}${ps ? ` 🟤 Nhặt được ${ps} Phù sa.` : ''}${Object.keys(vips).length ? ` ✨ BẠN NHẶT ĐƯỢC ${vipText(vips)} (vật phẩm đặc biệt, cất kỹ cho đơn VIP)!` : ''}${dirty ? ` Còn ${dirty} ô bị nhổ bật gốc, trồng lại rồi thu tiếp.` : ''}`, { n, gems, vips });
  return no(dirty ? `${dirty} ô chín đang bị nhổ bật gốc, trồng lại đã!` : 'Chưa có ô nào chín.');
}
export function sell(F, c, k, now) {
  const C = THING[c]; const have = F.inv[c] || 0; k = k == null ? have : Math.min(k, have);
  if (C && C.vip) return no('Vật phẩm đặc biệt quý giá, thị trấn không mua. Hãy dùng cho đơn VIP hoặc rao bán ở Chợ.');
  if (c === 'statue') return no('🗿 Tượng không bán cho hệ thống (thị trấn) được. Chỉ có thể rao bán ở 🏪 Chợ hoặc trả lại cho người bị trộm.');
  if (C && C.noNpc) return no(`${C.n} không bán cho thị trấn, chỉ rao bán ở 🏪 Chợ hoặc dùng.`);
  if (!C || k <= 0) return no('Không có gì để bán.');
  F.inv[c] = have - k; if (F.inv[c] <= 0) delete F.inv[c]; { const sp = Math.round(sellPriceOf(c) * sellMul(c, now, F)); F.gold += sp * k; F.earn = (F.earn || 0) + sp * k; return ok(`Bán ${k} ${C.n}: +${sp * k} xu.`, { gold: sp * k }); }
}
/* NÚT BÁN NHANH (16/12/2026): chỉ bán NÔNG SẢN TRỒNG ĐƯỢC (các cây trong CROPS). Nguyên liệu làm đơn hàng, sản phẩm chuồng, vật phẩm VIP và mọi thứ khác KHÔNG bị bán, muốn bán thì vào Kho bán từng món. */
export const quickSellable = F => Object.keys(F.inv || {}).filter(c => (CROPS[c] || (THING[c] && THING[c].old)) && (F.inv[c] || 0) > 0);   // gồm cả cây đã bỏ
export const quickSellValue = F => quickSellable(F).reduce((a, c) => a + THING[c].price * F.inv[c], 0);
/* NÚT BÁN NHANH CHỌN LOẠI VÀ SỐ LƯỢNG (16/12/2026): sel = { loại_cây: số_lượng_muốn_bán } (hoặc mảng loại = bán hết số cây của các loại đó). Chỉ bán cây trồng được; số lượng bị kẹp trong khoảng 1..số đang có; loại không chọn, nguyên liệu, sản phẩm chuồng, VIP giữ nguyên. */
export function normSel(F, sel) {
  const m = Array.isArray(sel) ? Object.fromEntries(sel.map(c => [c, Infinity])) : (sel && typeof sel === 'object' ? sel : {}), out = {};
  for (const [c, q0] of Object.entries(m)) { const have = F.inv[c] || 0; if (!(CROPS[c] || (THING[c] && THING[c].old)) || have <= 0) continue; const q = Math.min(have, q0 === Infinity ? have : Math.floor(+q0)); if (q >= 1) out[c] = q; }
  return out;
}
export const selValue = (F, sel) => Object.entries(normSel(F, sel)).reduce((a, [c, q]) => a + THING[c].price * q, 0);
/* Chỉ cảnh báo khi bán xong là HẾT SẠCH giống: không còn cây trồng được nào trong kho VÀ không có ô nào đang trồng. Còn không thì bán luôn, không hỏi. */
export function seedsAfterSale(F, sel) {
  const s = normSel(F, sel); const inv = Object.keys(CROPS).reduce((a, c) => a + Math.max(0, (F.inv[c] || 0) - (s[c] || 0)), 0), planted = Object.keys(F.p || {}).length;
  return { inv, planted, none: inv <= 0 && planted <= 0 };
}
/* 18/12/2026 (chủ web: "tích x cho các cây không còn trồng được cho ae dễ bán"): bán hết cây đã bỏ một lần */
export function sellRetired(F, now) { const s = Object.fromEntries(Object.keys(F.inv || {}).filter(c => THING[c] && THING[c].old && F.inv[c] > 0).map(c => [c, F.inv[c]])); if (!Object.keys(s).length) return no('Không còn cây ❌ (cây đã bỏ) nào trong kho.'); return sellSelected(F, s, now); }
export function sellSelected(F, sel, now) {
  const s = normSel(F, sel), keys = Object.keys(s); if (!keys.length) return no('Chưa chọn cây và số lượng muốn bán. Nhập số lượng ở loại cây muốn bán trước.');
  let g = 0, n = 0; for (const c of keys) { const r = sell(F, c, s[c], now); if (r.ok) { g += r.gold; n += s[c]; } }
  return ok(`${thanTai(now, F) ? '💰 Vía Thần Tài x2! ' : ''}Bán ${keys.map(c => `${s[c]} ${THING[c].e}${THING[c].n}`).join(', ')}: +${g} xu. Phần còn lại và các loại khác giữ nguyên.`, { gold: g, n, list: keys });
}
export function sellAll(F, now) {
  let g = 0; for (const c of quickSellable(F)) { const r = sell(F, c, undefined, now); if (r.ok) g += r.gold; }
  if (g) return ok(`Bán nông sản: +${g} xu. (Nguyên liệu, sản phẩm chuồng và vật phẩm khác được giữ lại; muốn bán thì vào Kho.)`, { gold: g });
  const other = Object.keys(F.inv || {}).filter(c => (F.inv[c] || 0) > 0).length;
  return no(other ? 'Không có nông sản trồng được để bán nhanh. Nguyên liệu và vật phẩm khác thì vào Kho bán từng món.' : 'Kho đang trống.');
}
export function unlockPlot(F) {
  const bn = (F.n || START_PLOTS) - auPlots(F); if (bn >= LAND_MAX) return no(`Đã mở hết ${LAND_MAX} ô mua bằng xu. Muốn thêm đất thì vào Chợ › 🔨 Đấu giá đất.`);
  const c = plotCost(bn);
  if (F.gold < c) return no(`Cần ${c} xu để mở ô mới.`);
  F.gold -= c; F.n++; return ok('Đã mở thêm một ô đất.');
}
/* chó giữ nhà: mua MỘT lần, sống mãi nếu được cho ăn. F.dog = thời điểm hết no. Còn no thì canh nhà; đói thì không canh; đói quá DOG_STARVE thì chết (phải mua lại, cấp nâng cấp vẫn giữ). */
export const DOG_WEEK = 7 * 24 * HOUR;   // cửa hàng chỉ bán 1 chó mỗi tuần; chó bị trộm thì 1 tuần không mua chó mới ở cửa hàng (phải tìm mua lại ở chợ)
export const dogShopBlock = (F, now) => {
  if (F.dgl && now - F.dgl < DOG_WEEK) { const left = Math.ceil((DOG_WEEK - (now - F.dgl)) / (24 * HOUR)); return F.dgr === 'hu' ? `😢 Chó nhà bạn đã chết đói vì không được cho ăn, bạn quá hối hận, chưa dám nuôi chó mới. Cửa hàng chỉ bán chó mỗi tuần một lần, hãy lên Chợ tìm mua chó nhé! (còn ${left} ngày)` : `😢 Chó nhà bạn vừa bị trộm mất, bạn quá đau lòng, chưa muốn nuôi chó mới. Hãy lên Chợ tìm mua lại con chó đã mất nhé! (còn ${left} ngày)`; }
  if (F.dbuy && now - F.dbuy < DOG_WEEK) return `Cửa hàng chỉ bán 1 chó mỗi tuần, bạn vừa mua rồi. Còn ${Math.ceil((DOG_WEEK - (now - F.dbuy)) / (24 * HOUR))} ngày nữa.`;
  return '';
};
export const DOG_FEED = 24 * HOUR, DOG_FOOD = 20, DOG_CAP = 72 * HOUR, DOG_STARVE = 24 * HOUR;
export const dogState = (F, now) => { const d = +(F && F.dog) || 0; if (d <= 0) return { s: 'none' }; if (d > now) return { s: 'fed', left: d - now }; if (now - d < DOG_STARVE) return { s: 'hungry', left: DOG_STARVE - (now - d) }; return { s: 'dead' }; };
export function dogTick(F, now) { if (dogState(F, now).s === 'dead') { F.dgl = (+F.dog || 0) + DOG_STARVE; F.dgr = 'hu'; F.dog = 0; F.dn = ''; F.dv = ''; return true; } return false; }   // chó chết đói: tính từ lúc chết thật, 7 ngày không mua chó mới ở cửa hàng
export function feedDog(F, now) {
  const st = dogState(F, now); if (st.s === 'none' || st.s === 'dead') return no('Bạn chưa có chó để cho ăn.');
  if (+F.dfd === dayOf(now)) return no('Hôm nay đã cho chó ăn rồi, mỗi ngày chỉ cho ăn 1 lần (no 24 giờ), mai cho tiếp nhé.');   /* 20/12/2026 (chủ web "chó cho ăn ngày 1 lần thôi") */
  if (st.s === 'fed' && st.left > DOG_CAP - DOG_FEED) return no('Chó đang no căng bụng rồi, lát nữa hãy cho ăn.');
  if (F.gold < DOG_FOOD) return no(`Thức ăn cho chó ${DOG_FOOD} xu, bạn chưa đủ.`);
  F.gold -= DOG_FOOD; F.dog = Math.max(F.dog, now) + DOG_FEED; F.dfd = dayOf(now); return ok(st.s === 'hungry' ? '🍖 Chó đói ngấu nghiến bữa ăn, lại canh nhà rồi!' : '🍖 Chó ăn no, vẫy đuôi rối rít!');
}
/* 19/12/2026: NÂNG CẤP ĐẤT ô i (0-based). bua = 1: dùng 📿 Bùa giữ đất (thất bại không rớt cấp). Đất mới có tác dụng với cây gieo SAU khi nâng. */
export const SOIL_LUCK = { may1: 0.03, may2: 0.06, may3: 0.10 }, SOIL_LUCK_MAX = 3;   /* 26/12/2026 (chủ web "cho dùng tối đa 3 bùa +% khi nâng cấp ô đất") */
export const soilChance = (to, luck) => Math.min(1, (SOIL_P[to] || 0) + (luck || []).reduce((a, k) => a + (SOIL_LUCK[k] || 0), 0));
export function soilUp(F, i, bua, rnd = Math.random, luck = []) {
  i = Math.floor(+i); if (!(i >= 0 && i < F.n)) return no('Ô này chưa mở.');
  if ((F.lv || 1) < SOIL_LV) return no(`Cần cấp ${SOIL_LV} mới nâng cấp đất được.`);
  const cur = soilLv(F, i), to = cur + 1; if (cur >= SOIL_MAX) return no(`Ô ${i + 1} đã đạt cấp đất tối đa (${SOIL_MAX}).`);
  const need = SOIL_NEED[to], xu = SOIL_XU[to], have = F.inv[SOIL_KEY] || 0, bk = ITEM_PFX + 'bua';
  if (have < need) return no(`Nâng ô ${i + 1} lên đất cấp ${to} cần ${need} 🟤 Phù sa (bạn có ${have}). Phù sa rơi khi thu hoạch cây lâu chín, hoặc mua ở Chợ.`);
  if (F.gold < xu) return no(`Nâng ô ${i + 1} lên đất cấp ${to} cần ${fmN(xu)} xu.`);
  const useB = !!bua && to >= SOIL_DROP_FROM; if (bua && !useB) return no(`Lên cấp ${to} thất bại không bị rớt cấp, không cần dùng bùa.`);
  if (useB && (F.inv[bk] || 0) < 1) return no('Bạn không có 📿 Bùa giữ đất (mua ở Cửa hàng).');
  const lk = (Array.isArray(luck) ? luck : []).filter(k => k); if (lk.length > SOIL_LUCK_MAX) return no(`Mỗi lần nâng chỉ gắn được ${SOIL_LUCK_MAX} bùa may mắn.`);
  const needL = {}; for (const k of lk) { if (!Object.hasOwn(SOIL_LUCK, k)) return no('Bùa không hợp lệ.'); needL[k] = (needL[k] || 0) + 1; }
  for (const [k, q] of Object.entries(needL)) if ((F.inv[ITEM_PFX + k] || 0) < q) return no(`Bạn không đủ ${ITEMS[k].e} ${ITEMS[k].n} (mua ở Cửa hàng).`);
  const p = soilChance(to, lk); for (const [k, q] of Object.entries(needL)) { F.inv[ITEM_PFX + k] -= q; if (F.inv[ITEM_PFX + k] <= 0) delete F.inv[ITEM_PFX + k]; }
  F.inv[SOIL_KEY] = have - need; if (F.inv[SOIL_KEY] <= 0) delete F.inv[SOIL_KEY]; F.gold -= xu; if (useB) { F.inv[bk]--; if (F.inv[bk] <= 0) delete F.inv[bk]; }
  F.dl = F.dl && typeof F.dl === 'object' ? F.dl : {};
  if (rnd() < p) { F.dl[i] = to; const tx = `🟫 Ô ${i + 1} lên ĐẤT CẤP ${to}: cây gieo từ giờ chín nhanh hơn và ra thêm quả.`; return ok(tx, { up: 1, lv: to, news: [`🟫 ${F.name} nâng thành công một ô lên ĐẤT CẤP ${to}!`]   /* 19/12/2026 (chủ web): mọi lần nâng thành công đều lên tin làng (trước chỉ từ cấp 4) */ }); }
  const down = to >= SOIL_DROP_FROM && !useB; if (down) { if (cur - 1 > 0) F.dl[i] = cur - 1; else delete F.dl[i]; }
  return ok(`💥 Nâng ô ${i + 1} thất bại, mất ${need} phù sa và ${fmN(xu)} xu.${down ? ` Đất RỚT về cấp ${cur - 1}.` : useB ? ' 📿 Bùa giữ đất nên không rớt cấp.' : ' Đất giữ nguyên cấp.'}`, { up: 0, bad: 1, lv: soilLv(F, i) });
}
export function buyItem(F, k, now) {
  const I = ITEMS[k]; if (!I) return no('Không có món này.');
  if (I.noShop) return no(`${I.n} không bán ở cửa hàng, chỉ ra từ thả cá chép (hoặc mua lại của người khác ở Chợ).`);
  if (I.rush) return no('Ship hỏa tốc không cần mua phiếu nữa: dùng thẳng ở tab Đơn hàng, trả phí ship theo giá trị đơn.');
  if (F.lv < (I.lv || 1)) return no(`Cần cấp ${I.lv} mới mua được ${I.n}.`);
  if (k === 'dog') { const blk = dogShopBlock(F, now), st0 = dogState(F, now); if (blk && st0.s !== 'fed' && st0.s !== 'hungry') return no(blk); }
  if (F.gold < I.price) return no('Không đủ xu.');
  if (k === 'dog') { const st = dogState(F, now); if (st.s === 'fed' || st.s === 'hungry') return no('Bạn đã có chó rồi, chỉ cần cho ăn thôi.'); F.gold -= I.price; F.dog = now + DOG_FEED; F.dbuy = now; F.dn = String(F.name || '').slice(0, 24); return ok('Đã đón chó về nhà 🐕 Nhớ cho ăn mỗi ngày nhé!'); }
  if (STOCK_ITEMS.includes(k)) { const have = F.inv[ITEM_PFX + k] || 0; if (have >= GEAR_MAX) return no(`Kho chỉ giữ tối đa ${GEAR_MAX} ${I.n}, hãy dùng bớt hoặc rao bán.`); F.gold -= I.price; F.inv[ITEM_PFX + k] = have + 1; return ok(k === 'bua' ? `Đã mua ${I.n} ${I.e}, cất trong Kho. Dùng kèm khi nâng cấp đất ở 🏛️ Sở Địa Chính (trang Home).` : `Đã mua ${I.n} ${I.e}, cất trong Kho. Vào tab Kho bấm Dùng để đặt vào vườn.`); }
  if (I.cnt) { if ((F[k] || 0) >= I.max) return no(`Chỉ giữ tối đa ${I.max} ${I.n}.`); F.gold -= I.price; F[k] = (F[k] || 0) + 1; return ok(`Đã đặt ${I.n}.`); }
  const dur = k === 'fence' ? fenceHours(F) * HOUR * (upLv(F, 'tough') ? 3 : 1) : I.dur;   // tường rào kiên cố: rào tre giữ 6 giờ
  F.gold -= I.price; F[k] = Math.max(F[k] || 0, now) + dur; if (F[k] > now + 3 * dur) F[k] = now + 3 * dur;
  return ok(`Đã mua ${I.n}.`);
}
/* DÙNG vật phẩm chống trộm lấy từ Kho: bẫy kẹp (đặt vào vườn, tối đa 3 cái đang đặt), bù nhìn và rào tre (bật theo thời gian, cộng dồn tối đa 3 lần). */
/* 17/12/2026: PHIẾU HỎA TỐC: dùng cho đơn đang giao. which='order' (đơn thường: giao ngay) hoặc 'vip' (rút ngắn VIP_RUSH_MS). Chốt thưởng ở vòng settleShip/settleVip bình thường. */
export const VIP_RUSH_MS = 6 * HOUR;
/* 17/12/2026 (chủ web): ship hỏa tốc tối đa RUSH_DAILY = 25 lần mỗi ngày (giờ Việt Nam), tính chung đơn thường và đơn VIP */
export const RUSH_TIERS = [[5, 0.10], [15, 0.20], [25, 0.40]], RUSH_MIN = 50, RUSH_DAILY = RUSH_TIERS[RUSH_TIERS.length - 1][0], RUSH_PCT = RUSH_TIERS[0][1], RUSH_PCT2 = RUSH_TIERS[1][1], RUSH_FIRST = RUSH_TIERS[0][0];   // 17/12/2026 (chủ web): tối đa 25 lần/ngày; PHÍ SHIP HỎA TỐC theo GIÁ TRỊ ĐƠN và theo số lần trong ngày: lần 1–5 thu 10%, lần 6–15 thu 20%, lần 16–25 thu 40% tiền thưởng của đơn của đơn đang giao, tối thiểu RUSH_MIN xu; không cần mua phiếu trước, phiếu cũ còn trong kho thì dùng trước (miễn phí)
export const rushUsed = (F, now) => (F.rq && F.rq.d === dayOf(now) ? (+F.rq.n || 0) : 0);
export const rushPct = (F, now) => { const n = rushUsed(F, now); return (RUSH_TIERS.find(([upTo]) => n < upTo) || RUSH_TIERS[RUSH_TIERS.length - 1])[1]; };
/* 18/12/2026 (chủ web: "thêm phí cố định 500"): phí ship hỏa tốc = RUSH_BASE xu cố định + % tiền thưởng của đơn */
export const RUSH_BASE = 500;
export const rushFee = (F, which, now) => { const B = ensureOrders(F, now), o = which === 'vip' ? (B.vs && B.vs.o) : (B.sh && B.sh.o); return RUSH_BASE + Math.max(RUSH_MIN, Math.round(Math.max(0, Math.floor(+(o && o.gold)) || 0) * rushPct(F, now))); };
export function useRush(F, which, now, rnd = Math.random) {
  if (rushUsed(F, now) >= RUSH_DAILY) return no(`Hôm nay đã ship hỏa tốc đủ ${RUSH_DAILY} lần, các đơn sau chỉ giao thường (${Math.round(ORDER_SHIP_MS / MIN)} phút), mai dùng hỏa tốc tiếp nhé.`);
  const I = ITEMS.rush, key = ITEM_PFX + 'rush'; if (F.lv < I.lv) return no(`Cần cấp ${I.lv} mới ship hỏa tốc được.`);
  const B = ensureOrders(F, now), vip = which === 'vip';
  if (vip) { const vs = B.vs; if (!vs || now >= (+vs.t || 0) + VIP_SHIP_MS) return no('Không có đơn VIP nào đang giao.'); }
  else { const sh = B.sh; if (!sh || now >= (+sh.t || 0) + ORDER_SHIP_MS) return no('Không có đơn thường nào đang giao.'); }
  const stock = (F.inv[key] || 0) > 0, fee = stock ? 0 : rushFee(F, vip ? 'vip' : 'order', now); if (!stock && F.gold < fee) return no(`Phí ship hỏa tốc đơn này là ${fee} xu (${RUSH_BASE} xu + ${Math.round(rushPct(F, now) * 100)}% giá trị đơn), bạn chưa đủ xu.`);
  if (stock) { F.inv[key]--; if (F.inv[key] <= 0) delete F.inv[key]; } else F.gold -= fee;
  F.rq = { d: dayOf(now), n: rushUsed(F, now) + 1 };
  if (vip) { B.vs.t = (+B.vs.t || 0) - VIP_RUSH_MS; return ok(`🚀 Ship hỏa tốc${fee ? ' (phí −' + fee + ' xu)' : ' (dùng phiếu cũ)'}: đơn VIP được rút ngắn 6 giờ (còn ${Math.ceil(vipLeft(F, now) / HOUR)} giờ).`); }
  B.sh.t = now - ORDER_SHIP_MS; const who = (B.sh.o || {}).who || 'khách', sd = settleShip(F, now, rnd);   // 18/12/2026: trả thưởng ngay khi ship hỏa tốc
  return ok(`🚀 Ship hỏa tốc${fee ? ' (phí −' + fee + ' xu)' : ' (dùng phiếu)'}: đơn của ${who} đã giao xong${sd ? `: +${fmtN(sd.gold)} xu, +${fmtN(sd.xp)} kinh nghiệm${sd.seal ? ', nhặt được 🏅 Ấn Thương Hội' : ''}` : ''}!`, sd ? { seal: sd.seal } : {});
}
export function useItem(F, k, now) {
  if (k === 'x2o') { if ((F.inv[X2O_KEY] || 0) <= 0) return no('Trong Kho không có Thẻ x2 đơn hàng.'); const od = F.x2od && +F.x2od.d === dayOf(now) ? Math.floor(+F.x2od.n) || 0 : 0; if (od >= X2O_DAY) return no(`Hôm nay đã bật đủ ${X2O_DAY} Thẻ x2 đơn hàng, mai bật tiếp nhé.`);   /* 20/12/2026 (chủ web): bỏ luật không dùng chung; thẻ x2 đơn tối đa 5 thẻ/ngày */ if (F.x2o) return no('Đã có một Thẻ x2 đơn hàng đang bật, giao xong đơn thường kế tiếp rồi mới bật thẻ khác.'); F.inv[X2O_KEY]--; if (F.inv[X2O_KEY] <= 0) delete F.inv[X2O_KEY]; F.x2o = 1; F.x2od = { d: dayOf(now), n: od + 1 }; return ok('🎟️ Đã bật Thẻ x2 đơn hàng: ĐƠN THƯỜNG giao kế tiếp được x2 xu và x2 kinh nghiệm (không áp cho đơn VIP), giao xong thẻ mất.'); }   /* 20/12/2026 (chủ web) */
  if (k === 'x3') { if ((F.inv[X3_KEY] || 0) <= 0) return no('Trong Kho không có Thẻ đặc biệt x3 kinh nghiệm.'); if (x3On(F, now)) return no('Thẻ x3 kinh nghiệm đang chạy, hết hạn rồi mới dùng thẻ khác.'); F.inv[X3_KEY]--; if (F.inv[X3_KEY] <= 0) delete F.inv[X3_KEY]; F.x3 = now + X3_DUR; return ok('🌟 Đã dùng Thẻ đặc biệt x3 kinh nghiệm: 24 giờ tới mọi kinh nghiệm nhận được ×3!'); }
  if (X2_CARDS[k]) { x2Split(F); const [key, dur, nm, fld, dfl] = X2_CARDS[k], what = fld === 'x2' ? 'x1,2 trái cây khi thu hoạch' : 'x1,2 kinh nghiệm khi thu hoạch'; if ((F.inv[key] || 0) <= 0) return no(`Trong Kho không có ${nm}.`); if (dfl && +F[dfl] === dayOf(now)) return no(`Hôm nay đã dùng 1 thẻ ${fld === 'x2' ? 'x1,2 trái cây' : 'x1,2 kinh nghiệm'} rồi, mỗi ngày chỉ 1 thẻ mỗi loại, mai dùng tiếp nhé.`);   /* 20/12/2026 (chủ web) */ if ((+F[fld] || 0) > now) { const e = new Date(+F[fld] + 7 * HOUR).toISOString(); return no(`Thẻ không cộng dồn: ${what} đang chạy tới ${e.slice(11, 16)} ngày ${e.slice(8, 10)}/${e.slice(5, 7)} (giờ VN), hết rồi mới dùng thẻ cùng loại.`); }   /* 20/12/2026 (chủ web "Ko cộng dồn") */ const t = now + dur; F[fld] = t; if (dfl) F[dfl] = dayOf(now); F.inv[key]--; if (F.inv[key] <= 0) delete F.inv[key]; const vn = new Date(t + 7 * HOUR).toISOString(); return ok(`🎴 Đã dùng ${nm}: ${what} tới ${vn.slice(11, 16)} ngày ${vn.slice(8, 10)}/${vn.slice(5, 7)} (giờ VN).`); }
  const I = ITEMS[k]; if (!I || !STOCK_ITEMS.includes(k)) return no('Món này không dùng được.'); const key = ITEM_PFX + k;
  if (k === 'rush') return no('🚀 Ship hỏa tốc dùng ở tab Đơn hàng khi có đơn đang giao.');
  if (k === 'cart') return no('🛺 Xe rùa dùng ở ⛩️ Chùa (tab Chợ) hoặc khi qua vườn người khác đẩy tượng nhà mình về.');
  if (k === 'may1' || k === 'may2' || k === 'may3') return no('Bùa may mắn dùng kèm khi nâng cấp đất ở 🏛️ Sở Địa Chính (trang Home).');
  if (k === 'bua') return no('📿 Bùa giữ đất dùng kèm khi nâng cấp đất ở 🏛️ Sở Địa Chính (trang Home), bật nút "Dùng bùa".');
  if ((F.inv[key] || 0) <= 0) return no(`Trong Kho không có ${I.n}.`); if (F.lv < (I.lv || 1)) return no(`Cần cấp ${I.lv} mới dùng được ${I.n}.`);
  if (I.cnt) { if ((F[k] || 0) >= I.max) return no(`Vườn đã đặt đủ ${I.max} ${I.n} rồi.`); F[k] = (F[k] || 0) + 1; }
  else { const dur = k === 'fence' ? fenceHours(F) * HOUR * (upLv(F, 'tough') ? 3 : 1) : I.dur; F[k] = Math.max(F[k] || 0, now) + dur; if (F[k] > now + 3 * dur) F[k] = now + 3 * dur; }
  F.inv[key]--; if (F.inv[key] <= 0) delete F.inv[key];
  return ok(I.cnt ? `Đã đặt ${I.n} ${I.e} vào vườn (${F[k]}/${I.max}).` : `Đã dùng ${I.n} ${I.e}, vườn được bảo vệ.`);
}
export const active = (F, k, now) => (F[k] || 0) > now;
export function daily(F, now) {
  const d = dayOf(now); if (F.day === d) return no('Hôm nay đã nhận quà rồi.');
  F.streak = F.day === d - 1 ? Math.min(7, F.streak + 1) : 1; F.day = d;
  const g = 20 + 10 * F.streak; F.gold += g; F.earn = (F.earn || 0) + g; addXp(F, 15); return ok(`Quà điểm danh ngày ${F.streak}: +${g} xu.`, { gold: g });
}

/* ---- chuồng trại ---- */
const psSum = (F, kind) => Object.values((F.ps && F.ps[kind]) || {}).reduce((a, b) => a + (+b || 0), 0);
/* 20/12/2026: chuồng có NHIỀU ỐNG ĂN (D.pipes, ví dụ rồng: thịt heo ống fed, sữa ống f2): mức no thật = ống cạn sớm nhất. Chuồng cũ chưa có ống 2 thì chép mức ống 1 sang (không ai bị chết oan khi đổi luật). */
export const penPipes = D => ['fed', ...new Set(Object.values((D && D.pipes) || {}))];
export const pipeOf = (D, c) => ((D && D.pipes) || {})[c] || 'fed';
export const penFedEnd = (D, P) => Math.min(...penPipes(D).map(k => +P[k] || 0));
/* cộng dồn sản phẩm theo thời gian (sửa F.an[kind] tại chỗ). Chỉ sản xuất khi còn thức ăn; hết ăn thì mất phần dở dang. */
export function penTick(F, kind, now) {
  const D = PENS[kind], P = F.an && F.an[kind]; if (!D || !P) return null;
  P.n = P.n || 0; P.held = P.held || 0; P.fed = P.fed || 0; P.cap = D.capMax; P.dead = P.dead || 0; if (!P.hb) P.hb = now;
  for (const k of penPipes(D)) if (k !== 'fed' && P[k] == null) P[k] = P.fed;
  const alive = Math.max(0, P.n - fxDead(F, kind));
  const sc = scareEnd(F, kind); let at = Math.max(P.at || now, sc);
  const fe = penFedEnd(D, P), end = Math.min(now, fe);
  if (alive > 0 && end > at) { const ev = penEvery(F, D), k = Math.floor((end - at) / ev); if (k > 0) { P.held = Math.min(alive * D.store, P.held + k * alive); at += k * ev; } }
  if (fe < now) at = Math.max(now, sc);
  P.at = at;
  const base = Math.max(fe, P.hb);   // chết đói: tính từ lúc hết thức ăn (hoặc lúc mua con)
  if (alive > 0 && now - base >= STARVE_MS) { const k = Math.min(alive, Math.floor((now - base) / STARVE_MS)); P.n -= k; P.dead += k; P.hb = base + k * STARVE_MS; }
  return P;
}
/* xem chuồng mà không sửa dữ liệu gốc */
export function penView(F, kind, now) {
  const D = PENS[kind], src = F.an && F.an[kind]; if (!D || !src) return null;
  const G = { an: { [kind]: { ...src } }, log: F.log }; const P = penTick(G, kind, now), stolen = psSum(F, kind), sc = scareEnd(F, kind), fx = fxDead(F, kind);
  const n = Math.max(0, P.n - fx), dead = P.dead + Math.min(fx, P.n);
  const fe = penFedEnd(D, P), fedLeft = Math.max(0, fe - now), full = P.held >= n * D.store, pipeLeft = Object.fromEntries(penPipes(D).map(k => [k, Math.max(0, (+P[k] || 0) - now)]));
  const nextIn = n > 0 && !full && fedLeft > 0 && now >= sc ? Math.max(0, Math.min(P.at + penEvery(F, D), fe) - now) : null;
  const starveIn = n > 0 && fedLeft <= 0 ? Math.max(0, STARVE_MS - (now - Math.max(fe, P.hb))) : null;
  return { n, dead, cap: P.cap, held: P.held, stolen: Math.min(stolen, P.held), net: Math.max(0, P.held - stolen), fedLeft, full, scared: Math.max(0, sc - now), nextIn, starveIn, max: n * D.store, pipeLeft };
}
export function buyAnimal(F, kind, now) {
  const D = PENS[kind]; if (!D) return no('Không có chuồng này.');
  if (!unlocked(F, kind)) return no((F.earn || 0) < D.unlock ? `Cần kiếm tổng cộng ${D.unlock} xu để mở ${D.n.toLowerCase()}.` : `Cần đạt cấp ${D.lv} để mở ${D.n.toLowerCase()} (bạn cấp ${F.lv || 1}).`);
  if (!F.an[kind]) F.an[kind] = { n: 0, cap: D.capMax, held: 0, at: now, fed: 0 };
  const P = F.an[kind]; P.cap = D.capMax; penTick(F, kind, now);
  /* 18/12/2026 (chủ web): con vật chết (đói hoặc bị ỉa bậy) KHÔNG chặn mua con mới: tự chôn xác khi mua. Chỉ chó chết mới phải đợi 7 ngày. */
  const bk = fxOn(F, 'dump', e => e.p === kind).map(([k]) => k); if (bk.length || P.dead) { bk.forEach(k => { F.log[k].done = 1; }); P.n = Math.max(0, P.n - bk.length); P.dead = 0; }
  if (P.n <= 0) P.hb = now;   /* chuồng trống lâu ngày: đồng hồ đói tính lại từ con mới, nếu không con vừa mua chết ngay */
  if (P.n >= P.cap) return no(`Chuồng đã đầy (${P.cap} con).`);
  const c = animalCost(F, kind); if (F.gold < c) return no(`Cần ${c} xu mua con ${D.a.toLowerCase()} này.`);
  F.gold -= c; P.n++; return ok(`Đã mua một con ${D.a.toLowerCase()} ${D.e}`, { keys: bk });
}
export function buryPen(F, kind, now) {
  const D = PENS[kind], P = F.an[kind]; if (!D || !P) return no('Chưa có chuồng.');
  const ks = fxOn(F, 'dump', e => e.p === kind).map(([k]) => k), fx = ks.length, total = (P.dead || 0) + Math.min(fx, P.n);
  if (!total) return no('Không có xác con nào để chôn.');
  ks.forEach(k => { F.log[k].done = 1; }); P.n = Math.max(0, P.n - fx); P.dead = 0; addXp(F, 1);
  return ok(`Đã chôn cất ${total} con ${D.a.toLowerCase()} 🪦. Mua con mới thôi.`, { keys: ks });
}
/* đổi tên vườn (bảng gỗ): lần đầu miễn phí, lần thứ k+1 tốn 150·k² xu (150, 600, 1350, 2400…) */
export const renameCost = F => { const k = F.rn || 0; return k > 0 ? 150 * k * k : 0; };
export const gnameOf = F => (F.gn && String(F.gn).trim()) || 'Vườn của ' + F.name;
export function renameFarm(F, name) {
  let n = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, 24);
  if (!n) return no('Tên vườn không được để trống.');
  if (n === gnameOf(F)) return no('Tên mới trùng tên cũ, không đổi gì cả.');
  const c = renameCost(F); if (F.gold < c) return no(`Cần ${c} xu để đổi tên vườn.`);
  F.gold -= c; F.rn = (F.rn || 0) + 1; F.gn = n === 'Vườn của ' + F.name ? '' : n;
  return ok(c ? `Đã đổi tên vườn thành "${n}" (-${c} xu). Lần sau tốn ${renameCost(F)} xu.` : `Đã đổi tên vườn thành "${n}" (lần đầu miễn phí). Lần sau tốn ${renameCost(F)} xu.`, { cost: c });
}
/* đặt tên chuồng (bảng gỗ ở mỗi chuồng, người đến thăm cũng thấy): lần đầu của mỗi chuồng miễn phí, đổi tiếp tốn PEN_RENAME xu; để trống = về tên mặc định */
export const PEN_RENAME = 100, PEN_NAME_MAX = 20;
export const penNameOf = (F, kind) => { const n = F && F.pn && F.pn[kind]; return (n && String(n).trim()) || (PENS[kind] || {}).n || kind; };
export function renamePen(F, kind, name) {
  const D = PENS[kind]; if (!D) return no('Không có chuồng này.'); if (!unlocked(F, kind)) return no((F.earn || 0) >= D.unlock ? `Chuồng này cần đạt cấp ${D.lv} mới mở được.` : 'Chuồng này chưa mở khoá.');
  F.pn = F.pn || {}; const cur = F.pn[kind] || '', n = String(name == null ? '' : name).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, PEN_NAME_MAX);
  if (!n || n === D.n) { if (!cur) return no('Chuồng đang dùng tên mặc định rồi.'); delete F.pn[kind]; return ok(`Đã trả tên chuồng về "${D.n}".`); }
  if (n === cur) return no('Tên mới trùng tên cũ, không đổi gì cả.');
  const c = cur ? PEN_RENAME : 0; if (F.gold < c) return no(`Cần ${c} xu để đổi tên chuồng.`);
  F.gold -= c; F.pn[kind] = n; return ok(c ? `Đã đổi tên chuồng thành "${n}" (-${c} xu).` : `Đã đặt tên chuồng là "${n}" (lần đầu miễn phí, lần sau ${PEN_RENAME} xu).`, { cost: c });
}
/* ---- oẳn tù tì với Bác Ba (người máy): thắng +cược, thua −cược, hoà không đổi. Không tính vào tổng xu kiếm được (earn). ---- */
export const RPS_MAX = 100000;   /* 19/12/2026 (chủ web): cược oẳn tù tì tối đa 100.000 xu (cả Bác Ba lẫn thách người chơi) */
export const RPS_BETS = [10, 20, 50, 100, 200], RPS_MIN = 1, RPS_DAILY = Infinity,   /* 19/12/2026 (chủ web): bỏ giới hạn số ván với Bác Ba (trước 20 ván/ngày) */ RPS_SYM = ['✊', '✋', '✌️'], RPS_NAME = ['Búa', 'Bao', 'Kéo'];
export const rpsLeft = (F, now) => RPS_DAILY - (F.rps && F.rps.d === dayOf(now) ? F.rps.n : 0);
const RPS_WIN = ['Bác Ba gãi đầu: "Trời, thua nhóc rồi!"', 'Bác Ba than: "Ván này bác nhường đấy nhé!"', 'Bác Ba móc ví đưa xu, mặt méo xệch.'];
const RPS_LOSE = ['Bác Ba cười ha hả: "Còn non lắm cháu ơi!"', 'Bác Ba nhét xu vào túi, huýt sáo.', 'Bác Ba: "Hôm nay bác có số đỏ!"'];
const RPS_TIE = ['Hoà! Hai bên nhìn nhau trân trối.', 'Hoà rồi, đấu lại nào!'];
/* nước đi ngẫu nhiên đều, chỉ dùng ở chế độ thử trên máy. Bản chơi thật do máy chủ quyết (worker/src/rps_bot.js, không đưa lên web) */
export function rpsBotMove(bet, pick, u) { return Math.min(2, Math.floor(u * 3)); }
/* 0 = hoà, 1 = a thắng, 2 = b thắng (0 búa, 1 bao, 2 kéo) */
export const rpsOutcome = (a, b) => (a - b + 3) % 3;
/* trừ tiền thua oẳn tù tì với người chơi thật (người thắng ghi vào F.rd), không trừ quá số xu đang có */
/* thống kê oẳn tù tì (cả với Bác Ba lẫn người chơi): số ván thắng/thua, số xu thắng/thua */
export const rsWin = (F, g) => { F.rs = F.rs || { w: 0, l: 0, gw: 0, gl: 0 }; F.rs.w++; F.rs.gw += g; };
export const rsLose = (F, g) => { F.rs = F.rs || { w: 0, l: 0, gw: 0, gl: 0 }; F.rs.l++; F.rs.gl += g; };
export function takeRd(F) { let t = 0, n = 0; for (const v of Object.values(F.rd || {})) { const x = Math.max(0, +v || 0); t += x; if (x > 0) n++; } const f = Math.min(F.gold, t); F.gold -= f; F.rd = {}; if (n) { const per = Math.floor(f / n); for (let i = 0; i < n; i++) rsLose(F, i === n - 1 ? f - per * (n - 1) : per); } return f; }
export function rpsPlay(F, bet, pick, bot, now) {
  bet = Math.floor(+bet); if (!(bet >= RPS_MIN) || !Number.isFinite(bet)) return no(`Nhập số xu cược (ít nhất ${RPS_MIN}).`); if (bet > RPS_MAX) return no(`Cược tối đa ${fmN(RPS_MAX)} xu một ván.`);
  if (!(pick >= 0 && pick <= 2) || !(bot >= 0 && bot <= 2)) return no('Chọn búa, bao hoặc kéo.');
  if (rpsLeft(F, now) <= 0) return no(`Hôm nay đã chơi đủ ${RPS_DAILY} ván với Bác Ba, mai chơi tiếp nhé.`);
  if (F.gold < bet) return no(`Cần ít nhất ${bet} xu để cược.`);
  const d = dayOf(now); if (!F.rps || F.rps.d !== d) F.rps = { d, n: 0 };
  F.rps.n++; const r = (pick - bot + 3) % 3, i = Math.floor(now / 1000);
  const base = `Bạn ${RPS_SYM[pick]} ${RPS_NAME[pick]} · Bác Ba ${RPS_SYM[bot]} ${RPS_NAME[bot]}. `;
  if (r === 0) return ok(base + RPS_TIE[i % RPS_TIE.length], { res: 'tie', delta: 0, bot });
  if (r === 1) { F.gold += bet; rsWin(F, bet); return ok(base + `🎉 Thắng! +${bet} xu. ` + RPS_WIN[i % RPS_WIN.length], { res: 'win', delta: bet, bot }); }
  F.gold -= bet; rsLose(F, bet); return ok(base + `😢 Thua! −${bet} xu. ` + RPS_LOSE[i % RPS_LOSE.length], { res: 'lose', delta: -bet, bot });
}
/* ảnh đại diện mặc định (ai cũng chọn được, vẽ bằng SVG ở farm.html); khác với ảnh kỷ niệm mở khoá theo chuồng */
export const AVATARS = { boy: { n: 'Chàng trai', e: '👦' }, girl: { n: 'Cô gái', e: '👧' }, thin: { n: 'Bạn ốm', e: '🧍' }, fat: { n: 'Bạn mập', e: '🧑‍🍳' } };
export function setAvatar(F, kind) {
  if (kind && !AVATARS[kind] && !PENS[kind]) return no('Không có ảnh đại diện này.');
  if (kind && PENS[kind] && !unlocked(F, kind)) return no('Chưa mở khoá ảnh đại diện này.');
  F.av = kind || ''; return ok(kind ? `Đã đặt ảnh đại diện ${(AVATARS[kind] || PENS[kind]).e}.` : 'Đã bỏ ảnh đại diện.');
}
/* gặp mốc mới thì báo và tặng ảnh đại diện kỷ niệm. Trả danh sách chuồng mới mở. */
export function checkMilestones(F) {   // từ 16/12/2026 chuồng không tự mở nữa (xem openPen), hàm giữ lại cho tương thích
  return [];

}
export const avOf = F => (F.av && (PENS[F.av] || AVATARS[F.av]) ? (PENS[F.av] || AVATARS[F.av]).e : '');
export function feedPen(F, kind, crop, q, now) {
  const D = PENS[kind], P = F.an[kind]; if (!D || !P) return no('Chưa có chuồng.');
  const dur = D.feed[crop]; if (!dur) return no(`${D.a} không ăn món này.`);
  penTick(F, kind, now); const alive = Math.max(0, P.n - fxDead(F, kind)); if (alive <= 0) return no(`Chưa có con ${D.a.toLowerCase()} nào còn sống, mua trước đã.`);
  let used = 0; q = q || 1;
  const pk = pipeOf(D, crop); P[pk] = +P[pk] || 0;   /* 20/12/2026: món đổ vào đúng ống của nó (rồng: sữa vào ống 2) */
  while (used < q && (F.inv[crop] || 0) > 0 && Math.max(P[pk], now) - now < MAXFED) { P[pk] = Math.max(P[pk], now) + dur / alive; F.inv[crop]--; used++; }
  if (F.inv[crop] <= 0) delete F.inv[crop];
  if (!used) return no((F.inv[crop] || 0) <= 0 ? `Kho hết ${THING[crop].n}.` : 'Máng ăn đã đầy.');
  const lf = Math.max(0, P[pk] - now);   /* 20/12/2026 (Taasm tưởng lỗi): nói rõ máng đủ ăn bao lâu; cho ăn tiếp chỉ bù phần đã ăn */
  return ok(`Đã cho ${D.a.toLowerCase()} ăn ${used} ${THING[crop].n}. Máng ${PENS[kind].pipes ? 'ống này ' : ''}đủ ăn ${lf >= HOUR ? (lf / HOUR).toFixed(1).replace('.', ',') + ' giờ' : Math.ceil(lf / MIN) + ' phút'} (đầy tối đa ${MAXFED / HOUR} giờ; ${D.a.toLowerCase()} ăn liên tục nên lần sau cho tiếp chỉ bù phần đã ăn).`, { used });
}
export function collectPen(F, kind, now, rnd = Math.random) {
  const D = PENS[kind], P = F.an[kind]; if (!D || !P) return no('Chưa có chuồng.');
  penTick(F, kind, now); const lost = Math.min(psSum(F, kind), P.held), net0 = Math.max(0, P.held - psSum(F, kind)), net = net0;   /* 20/12/2026: thẻ x2 không còn x2 chuồng */
  if (net <= 0) return no(P.held > 0 ? `Sản phẩm bị nẫng sạch rồi 😭` : `Chưa có ${PRODUCTS[D.prod].n.toLowerCase()}.`);
  F.inv[D.prod] = (F.inv[D.prod] || 0) + net; P.held = 0; F.ps[kind] = {}; addXp(F, 1);
  const vk = PEN_VIP[kind], pv = GEM_RATE * penEvery(F, D) / HOUR;   // chó lùa làm ra nhiều sản phẩm hơn nên xác suất ngọc mỗi sản phẩm giảm tương ứng, ngọc/giờ không tăng
   let got = 0; if (vk) for (let u = 0; u < Math.min(net0, PEN_VIP_NET_MAX); u++) if (rnd() < Math.min(pv, PEN_VIP_P_CAP[kind] || PEN_VIP_P_MAX)) got++; got = Math.min(got, PEN_VIP_MAX_PER_COLLECT); if (got) F.inv[vk] = (F.inv[vk] || 0) + got;   // 16/12 (chủ web, vụ iupa nhận 15 Bình Sứ một lượt): chặn trần số sản phẩm xét, xác suất và số vật phẩm VIP mỗi lần thu chuồng
  let x2d = 0; if (X2_DROP[kind]) { for (let u = 0; u < net0 && !x2d; u++) if (rnd() < X2_DROP[kind]) x2d = 1; x2d = 0; }   /* 20/12/2026 (chủ web): thẻ x1,2 chỉ có từ quà Thần Khỉ, chuồng không rơi nữa */
  return ok(`Thu ${net} ${PRODUCTS[D.prod].n}${lost ? ` (bị nẫng ${lost})` : ''}.${x2d ? ` 🎴 HÊN QUÁ, NHẶT ĐƯỢC 1 ${x2d === X2S_KEY ? 'THẺ X2 TRÁI CÂY' : 'THẺ X2 KINH NGHIỆM TRỒNG TRỌT'} 30 PHÚT (bấm Dùng ở tab Trồng)!` : ''}${got ? ` ${VIPS[vk].e} BẠN NHẶT ĐƯỢC ${got} ${VIPS[vk].n.toUpperCase()} (vật phẩm đặc biệt, cất kỹ cho đơn VIP)!` : ''}`, { n: net, lost, prod: D.prod, vip: got ? vk : '', vipN: got });
}

/* ---- trộm + troll ---- */
/* ======== đồ nghề kẻ trộm: khắc chế từng lớp phòng thủ, TỰ DÙNG khi lớp phòng thủ đó thật sự phát huy (mỗi lần tốn 1 cái) ======== */
export const GEAR = {
  bone: { n: 'Xương nướng thơm', e: '🥩', price: 2 * ITEMS.dog.price, tier: 1, d: 'DỤ CHÓ: chó mải gặm xương, không cắn. Chỉ dụ được chó cấp 0 đến 1; chó cấp cao hơn cần thịt nướng mạnh hơn (xem bên dưới). Tự dùng khi bị chó cắn, mất 1 cái.' },
  mask: { n: 'Mặt nạ bù nhìn', e: '🎭', price: 30, d: 'Không bị bù nhìn hù chạy' },
  probe: { n: 'Que dò bẫy', e: '🔦', price: 60, d: 'Tránh được bẫy kẹp (bẫy lớn chỉ 60%), bẫy của chủ vẫn còn nguyên' },
  scarf: { n: 'Khăn bịt mặt', e: '🧣', price: 120, d: 'Camera không phạt được; nhật ký chủ vườn ghi "Người lạ" (nếu bị bắt quả tang kịp vẫn phạt như cũ)' },
  cutter: { n: 'Kìm cắt rào', e: '✂️', price: 250, d: 'Chui qua rào tre thường' },
  steelcut: { n: 'Kìm thép', e: '🔩', price: 1500, d: 'Chui qua cả rào kiên cố' },
  dogtool: { n: 'Lưới bắt chó', e: '🥅', price: 2 * ITEMS.dog.price, manual: true, tier: 1, d: 'DÙNG TAY: vào vườn người khác, chọn 🐕 Trộm chó để bắt chó cấp 0 đến 1 của họ (chó cấp cao hơn cần lưới mạnh hơn bên dưới). Giá gấp đôi giá chó. Mất 1 cái mỗi lần. Chó trộm được vào Kho chó của bạn, có thể nuôi hoặc rao bán ở Chợ.' },
};
/* giá trị một con chó theo cấp (giá mua 150 + tổng tiền đã nâng cấp): cấp 0..5 thường, 6..8 = Chó săn 1..3. Lưới bắt chó cấp nào có giá GẤP ĐÔI giá trị con chó cấp đó. */
export const DOG_VALUE = [150, 250, 550, 1350, 3350, 8350, 28350, 128350, 628350];
const DOGTOOLS = [[2, 'Lưới thép', 'cấp 2'], [3, 'Rọ sắt', 'cấp 3'], [4, 'Rọ thép', 'cấp 4'], [5, 'Rọ hợp kim', 'cấp 5']];
/* 17/12/2026 (chủ web): THỊT NƯỚNG DỤ CHÓ THEO CẤP, tương ứng với rọ bắt chó: chó cấp N chỉ bị dụ bởi thịt nướng cấp N trở lên (dùng loại thấp nhất đủ mạnh, tự dùng khi chó định cắn, mất 1 cái, dụ chắc chắn). Giá = GẤP ĐÔI giá trị con chó cấp đó (17/12/2026, chủ web), bằng giá rọ bắt chó cùng cấp. */
const DOGBAITS = [[2, 'Thịt nướng cấp 2', 'cấp 2'], [3, 'Thịt nướng cấp 3', 'cấp 3'], [4, 'Thịt nướng cấp 4', 'cấp 4'], [5, 'Thịt nướng cấp 5', 'cấp 5']];
for (const [t, n, lab] of DOGBAITS) GEAR['bone' + t] = { n, e: '🥩', price: 2 * DOG_VALUE[t], tier: t, d: `DỤ CHÓ: chó mải gặm thịt, không cắn. Dụ được chó ${lab} và các chó thấp hơn. Tự dùng khi bị chó cắn, mất 1 cái.` };
for (const [t, n, lab] of DOGTOOLS) GEAR['dogtool' + t] = { n, e: '🥅', price: 2 * DOG_VALUE[t], manual: true, tier: t, d: `DÙNG TAY: chọn 🐕 Trộm chó ở vườn người khác để bắt chó ${lab} (và các chó thấp hơn). Giá gấp đôi giá trị con chó. Mất 1 cái mỗi lần.` };
/* 16/12/2026: ĐỒ NGHỀ KẺ TRỘM và VẬT PHẨM CHỐNG TRỘM nằm TRONG KHO như món thường (F.inv['gx_<đồ nghề>'], F.inv['it_<món>']): hiện ở tab Kho, rao bán/mua/đổi được ở Chợ, nhận từ hộp quà thì vào kho. KHÔNG bán được cho thị trấn (noNpc) để khỏi cày tổng xu bằng cách mua rồi bán lại cùng giá. */
export const GEAR_PFX = 'gx_', ITEM_PFX = 'it_', STOCK_ITEMS = ['trap', 'scare', 'fence', 'rush', 'cart', 'bua', 'may1', 'may2', 'may3'], GUARD_STOCK = ['trap', 'scare', 'fence'];
/* 18/12/2026 (chủ web: "thêm rọ mõm chó", "rọ mõm chó của quà sáng đều là cấp 5, chỉ rọ mõm chó giữ nhà", "quà sáng random"): RỌ MÕM CHÓ chỉ có trong quà sáng (một giải bí ẩn ngẫu nhiên, không theo cấp). Tự dùng khi CHÓ GIỮ NHÀ cấp 0–5 định cắn: chó bị bịt mõm, không cắn. Không có tác dụng với Chó săn (cấp 6–8). Không bán ở Cửa hàng, không bán lại cho hệ thống; trao đổi ở Chợ được. */
GEAR.muzzle = { n: 'Rọ mõm chó', e: '😷', price: 2 * DOG_VALUE[5], tier: 5, gift: true, d: 'CHỈ CÓ TRONG QUÀ SÁNG. Bịt mõm CHÓ GIỮ NHÀ cấp 0 đến 5: tự dùng khi chó định cắn, chó không cắn được, mất 1 cái. Không dùng được với Chó săn.' };
for (const [k, G] of Object.entries(GEAR)) THING[GEAR_PFX + k] = { n: G.n, e: G.e, price: G.price, noNpc: true, gear: k, hint: G.manual ? 'dùng tay khi đi trộm chó' : 'tự dùng khi đi trộm' };
for (const k of STOCK_ITEMS) THING[ITEM_PFX + k] = { ...(k.startsWith('may') ? { noBack: true } : {}), n: k === 'rush' ? 'Phiếu miễn phí ship hỏa tốc' : ITEMS[k].n, e: ITEMS[k].e, price: ITEMS[k].price, noNpc: true, ...(k === 'rush' ? { hint: 'dùng ở tab Đơn hàng khi có đơn đang giao' } : k === 'bua' ? { stock: k, hint: 'dùng kèm khi nâng cấp đất ở Sở Địa Chính' } : { stock: k, hint: 'bấm Dùng để đặt vào vườn' }) };
THING[X2_KEY] = { n: 'Thẻ x1,2 trái cây', e: '🎴', price: 0, noNpc: true, noBack: true, noMk: true, stock: 'x2', hint: 'quà tặng, không bán', use: 'Bấm Dùng: 24 giờ ×1,2 số quả khi thu hoạch (mỗi ngày 1 lần).' };
THING[X2S_KEY] = { n: 'Thẻ x1,2 trái cây (30 phút)', e: '🎴', price: 0, noNpc: true, noBack: true, noMk: true, stock: 'x2s', hint: 'quà Thần Khỉ; không bán', use: 'Bấm Dùng: 30 phút ×1,2 số quả khi thu hoạch.' };
THING[X2X_KEY] = { n: 'Thẻ x1,2 kinh nghiệm trồng trọt', e: '🃏', price: 0, noNpc: true, noBack: true, noMk: true, stock: 'x2x', hint: 'quà tặng, không bán', use: 'Bấm Dùng: 24 giờ ×1,2 kinh nghiệm khi thu hoạch (mỗi ngày 1 lần).' };
THING[X3_KEY] = { n: 'Thẻ đặc biệt x3 kinh nghiệm (1 ngày)', e: '🌟', price: 0, noNpc: true, noBack: true, noMk: true, nt: true, stock: 'x3', hint: 'quà đặc biệt từ chủ làng, không bán, không tặng', use: 'Bấm Dùng: 24 giờ mọi kinh nghiệm nhận được ×3' };   /* 21/12/2026 */
THING[X2XS_KEY] = { n: 'Thẻ x1,2 kinh nghiệm trồng trọt (30 phút)', e: '🃏', price: 0, noNpc: true, noBack: true, noMk: true, stock: 'x2xs', hint: 'quà Thần Khỉ; không bán', use: 'Bấm Dùng: 30 phút ×1,2 kinh nghiệm khi thu hoạch.' };
THING[X2O_KEY] = { n: 'Thẻ x2 đơn hàng', e: '🎟️', price: 0, noNpc: true, noBack: true, noMk: true, stock: 'x2o', hint: 'quà Thần Khỉ; không bán', use: 'Bấm Dùng: đơn thường giao kế tiếp được x2 xu và x2 kinh nghiệm (không áp cho đơn VIP), giao xong thẻ mất.' };
export const dogTier = V => (upLv(V, 'dog') > 0 ? 5 + Math.min(3, upLv(V, 'dog')) : glv(V, 'dog'));
export const boneKey = tier => (tier <= 1 ? 'bone' : 'bone' + Math.min(8, tier));
export const boneFor = (M, tier) => { for (let t = Math.max(1, tier); t <= 8; t++) { const k = boneKey(t); if (gxn(M, k) > 0) return k; } return ''; };   // dùng thịt nướng thấp nhất đủ mạnh
export const dogToolKey = tier => (tier <= 1 ? 'dogtool' : 'dogtool' + Math.min(8, tier));
export const dogToolFor = (M, tier) => { for (let t = Math.max(1, tier); t <= 8; t++) { const k = dogToolKey(t); if (gxn(M, k) > 0) return k; } return ''; };   // dùng lưới thấp nhất đủ mạnh
export const GEAR_MAX = 5;
export const gxn = (M, k) => (M.inv && M.inv[GEAR_PFX + k]) || 0;
export function buyGear(F, k) {
  const G = GEAR[k]; if (!G) return no('Không có món này.'); if (G.gift) return no(`${G.n} chỉ có trong quà sáng, cửa hàng không bán.`); if (F.lv < MIN_STEAL_LV) return no(`Cần cấp ${MIN_STEAL_LV} mới dùng đồ nghề được.`);
  if (gxn(F, k) >= GEAR_MAX) return no(`Chỉ giữ tối đa ${GEAR_MAX} ${G.n}.`); if (F.gold < G.price) return no(`Cần ${G.price} xu.`);
  F.gold -= G.price; F.inv[GEAR_PFX + k] = gxn(F, k) + 1; return ok(`Đã mua ${G.n} ${G.e}, cất trong Kho.`);
}
/* 17/12/2026 (chủ web): BÁN LẠI cho hệ thống đồ mua ở Cửa hàng (phân bón, đồ chống trộm cất kho, đồ nghề), đúng GIÁ GỐC: mua bao nhiêu bán bấy nhiêu. k = 'fert'|'boost'|'wash' hoặc khoá trong kho ('it_trap', 'gx_bone'…). */
export function sellBack(F, k, q) {
  k = String(k); let have = 0, price = 0, name = '', take = null;
  if (/^it_may[123]$/.test(k)) return no('Bùa may mắn không bán lại cho cửa hàng được (rao ở Chợ thì được).');
  if (FERT[k]) return no('Phân bón không bán lại cho cửa hàng được.');   // 17/12/2026 (chủ web): tắt bán lại phân cho hệ thống
  else if (k.startsWith(ITEM_PFX) && STOCK_ITEMS.includes(k.slice(ITEM_PFX.length))) { const I = ITEMS[k.slice(ITEM_PFX.length)]; have = F.inv[k] || 0; price = I.price; name = I.n; take = n => { F.inv[k] = have - n; if (F.inv[k] <= 0) delete F.inv[k]; }; }
  else if (k.startsWith(GEAR_PFX) && GEAR[k.slice(GEAR_PFX.length)] && GEAR[k.slice(GEAR_PFX.length)].gift) return no('Quà sáng không bán lại cho cửa hàng được (rao ở Chợ thì được).');
  else if (k.startsWith(GEAR_PFX) && GEAR[k.slice(GEAR_PFX.length)]) { const G = GEAR[k.slice(GEAR_PFX.length)]; have = F.inv[k] || 0; price = G.price; name = G.n; take = n => { F.inv[k] = have - n; if (F.inv[k] <= 0) delete F.inv[k]; }; }
  else return no('Món này không bán lại cho cửa hàng được.');
  if (!(have > 0)) return no(`Bạn không có ${name} để bán.`);
  q = Math.max(1, Math.min(Math.floor(+q) || 1, have)); take(q); F.gold += price * q; return ok(`Đã bán lại ${q} ${name} cho cửa hàng, nhận ${price * q} xu (giá gốc).`);
}
const useGear = (M, k) => { if (gxn(M, k) <= 0) return false; M.inv[GEAR_PFX + k]--; if (M.inv[GEAR_PFX + k] <= 0) delete M.inv[GEAR_PFX + k]; (M._g = M._g || []).push(k); return true; };
const fenceKey = (V, M, now) => { if (!active(V, 'fence', now)) return ''; const need = upLv(V, 'tough') ? ['steelcut'] : ['cutter', 'steelcut']; return need.find(k => gxn(M, k) > 0) || null; };   // '' không có rào, null có rào mà thiếu kìm
const gearStart = (V, M, now) => { M._g = []; const fk = fenceKey(V, M, now); if (fk) useGear(M, fk); };
const guardWhy = (V, M, now) => {
  { const j = jailNo(M, now); if (j) return j; }
  if (M.lv < MIN_STEAL_LV) return `Cần cấp ${MIN_STEAL_LV} mới đi trộm/phá được.`;
  if (V.lv < PROTECT_LV) return 'Vườn người mới được bảo vệ.';
  if (fenceKey(V, M, now) === null) return upLv(V, 'tough') ? 'Vườn có rào kiên cố, cần Kìm thép mới vào được!' : 'Vườn có rào tre, không vào được! (cần Kìm cắt rào)';
  return '';
};
const stealQuota = (M, now) => (M.ds && M.ds.d === dayOf(now) ? M.ds.n : 0);
export function canSteal(V, M, i, myId, now) {
  { const q = V && V.p && V.p['p' + i]; if (q && TET_ON === 2 && CROPS[q.c] && CROPS[q.c].tet && !(M && M.tth)) return 'Ô này chưa trộm được.'; }
  const g = guardWhy(V, M, now); if (g) return g;
  const s = plotState(V, i, now); if (s.s !== 'ripe') return 'Ô này chưa chín.';
  if (stealQuota(M, now) >= DAILY_STEALS) return `Hôm nay đã trộm đủ ${DAILY_STEALS} lần.`;
  if (isNpcId(V.id) && npcQuota(M, now, 'c') >= NPC_DAILY_STEALS) return `Hôm nay đã nẫng trái của người máy đủ ${NPC_DAILY_STEALS} lần, hãy trộm người chơi thật.`;
  if (isNpcId(V.id) && (M.cd.npc_c || 0) > now) return `Vừa nẫng trái của người máy, đợi ${Math.ceil((M.cd.npc_c - now) / MIN)} phút nữa mới nẫng tiếp được.`;
  if ((M.cd[V.id] || 0) > now) return `Vừa trộm vườn này, đợi ${Math.ceil((M.cd[V.id] - now) / MIN)} phút nữa.`;
  const by = baseYield(V, i, now), mine = (V.st['p' + i] || {});
  if (mine[myId]) return 'Bạn đã trộm ô này rồi.';
  if (stolenOn(V, i) >= capStealPlot(by)) return 'Ô này chỉ còn phần cuối cho chủ vườn, không trộm được nữa.';
  return '';
}
/* ======== trồng giúp: khách thăm trồng cây vào ô trống của chủ vườn, tiền hạt trừ vào ví KHÁCH ======== */
export const HELP_DAILY = 20, HELP_PER_OWNER = 5;
export function canHelpPlant(V, M, i, c, now) {
  const C = CROPS[c]; if (!C) return 'Chọn loại hạt để trồng giúp.'; if (!(i >= 0 && i < V.n)) return 'Ô này chưa mở.';
  if (V.p['p' + i]) return 'Ô này đã có cây rồi.'; if (Object.values(V.hp || {}).some(e => e && e.i === i)) return 'Ô này đã có người trồng giúp rồi, chờ chủ vườn vào.';
  const ban = dumpBan(V, i, now); if (ban > 0) return `Ô này đang ô nhiễm, còn ${Math.ceil(ban / HOUR)} giờ nữa mới trồng được.`;
  if (M.lv < C.lv) return `Cần Cấp ${C.lv} mới trồng được ${C.n}.`; if ((V.lv || 1) < C.lv) return `Vườn này mới Cấp ${V.lv || 1}, chưa trồng được ${C.n} (Cấp ${C.lv}).`; if ((M.inv[c] || 0) < 1) return `Bạn cần có 1 ${C.n} trong kho để làm giống trồng giúp.`;   // 18/12/2026: chủ vườn cũng phải đủ cấp
  const d = dayOf(now), hd = M.hd && M.hd.d === d ? M.hd : { n: 0, o: {} };
  if (hd.n >= HELP_DAILY) return `Hôm nay đã trồng giúp đủ ${HELP_DAILY} ô rồi.`; if (((hd.o || {})[V.id] || 0) >= HELP_PER_OWNER) return `Hôm nay bạn đã trồng giúp ${V.name} ${HELP_PER_OWNER} ô rồi, để người khác giúp nữa.`;
  return '';
}
/* Khách trồng giúp: trừ tiền hạt ở ví khách. Trả hp (yêu cầu ghi vào vườn chủ, chủ vườn tự gieo khi online) và nhật ký. */
export function helpPlant(V, M, i, c, myId, now) {
  if (CROPS[c] && CROPS[c].tet) return no('Cây của sự kiện chỉ tự trồng ở vườn mình, không trồng giúp được.');
  const why = canHelpPlant(V, M, i, c, now); if (why) return no(why); const C = CROPS[c], d = dayOf(now);
  if (!M.hd || M.hd.d !== d) M.hd = { d, n: 0, o: {} }; M.hd.n++; M.hd.o[V.id] = (M.hd.o[V.id] || 0) + 1; M.inv[c] -= 1; if (M.inv[c] <= 0) delete M.inv[c]; addXp(M, 1);
  const key = 'h' + now.toString(36) + myId.slice(-3), entry = { k: 'help', by: myId, bn: M.name, c, i, n: 1, u: 1, t: now };
  return ok(`🌱 Bạn trồng giúp ${C.n} ${C.e} ở ô ${i + 1} của ${V.name}, trừ 1 ${C.n} trong kho của bạn.`, { hp: { c, i, by: myId, bn: M.name, p: 0, u: 1, t: now }, log: { key, entry } });
}
/* Chủ vườn áp dụng các yêu cầu trồng giúp: ô còn trống thì gieo (tính giờ lớn từ lúc khách trồng), ô đã có cây thì hoàn tiền hạt cho khách. */
/* 18/12/2026 (chủ web: "cây bị bỏ đang trồng thì chỉ nhận nguyên liệu của cây đó, quả trong kho chuyển thành nguyên liệu rơi tương ứng, tỉ lệ tự tính cho đúng"): ĐỔI THEO GIÁ (chỉ RETIRE_RATE = 15% giá trị, chủ web cho giảm): giá trị = số quả × giá thị trấn của cây × 15%, chia đều cho các loại nguyên liệu cây đó rơi, rồi chia cho giá thị trấn của từng loại nguyên liệu (MATS[].price, làm tròn xuống). Ô đang trồng tính như đã thu xong một vụ (sản lượng của cây) rồi đổi luôn, ô trống ra. Tin rao chợ, tin rao mua của cây đã bỏ: gỡ, trả đồ/xu rồi đổi. Đơn thường/đơn VIP đòi cây đã bỏ: đổi đơn khác. Gọi mỗi lần server chốt (an toàn khi gọi nhiều lần). */
/* 18/12/2026 (chủ web: "tỉ lệ chuyển đổi cho mấy loại bị xoá giảm lại"): chỉ đổi RETIRE_RATE = 15% giá trị (cả làng giữ ~2,1 triệu xu cây sẽ bỏ, đổi đủ giá sẽ ra ~85.000 nguyên liệu làm nguyên liệu mất giá) */
export const RETIRE_RATE = 0.15;   // chủ web: "giảm nữa đi" (30% → 15%)
/* chủ web: "cùng số mỗi loại": mỗi loại nguyên liệu của cây nhận CÙNG SỐ CÁI = giá trị (× RETIRE_RATE) ÷ tổng giá thị trấn các loại đó (có phần lẻ, làm tròn xuống ở cuối) */
export const retireValue = (k, q) => { const D = RETIRED_CROPS[k]; if (!D || !(q > 0)) return {}; const each = q * D.price * RETIRE_RATE / D.pool.reduce((a, m) => a + MATS[m].price, 0), o = {}; for (const m of D.pool) o[m] = each; return o; };
export function retireCrops(F) {   /* 18/12/2026 (chủ web đổi ý): KHÔNG quy đổi nữa. Quả cây đã bỏ trong kho giữ nguyên (chỉ bán cho thị trấn); ô đang trồng cây đã bỏ thì thu luôn một vụ vào kho; tin rao chợ/rao mua gỡ trả đồ; đơn đòi cây đã bỏ đổi đơn khác */
  const R0 = RETIRED_CROPS, src = {}; let any = false;
  for (const [sl, m] of Object.entries(F.ml || {})) if (m && R0[m.c]) { if (!delist(F, sl).ok) { F.inv[m.c] = (F.inv[m.c] || 0) + Math.max(0, +m.q || 0); delete F.ml[sl]; } any = true; }
  for (const [sl, w] of Object.entries(F.wl || {})) if (w && (R0[w.c] || (w.x && R0[w.x]))) { if (!wantCancel(F, sl).ok) delete F.wl[sl]; any = true; }
  const plots = []; for (const [pk, p] of Object.entries(F.p || {})) if (p && R0[p.c]) { const q = R0[p.c].y; F.inv[p.c] = (F.inv[p.c] || 0) + q; src[p.c] = (src[p.c] || 0) + q; delete F.p[pk]; plots.push(+pk.slice(1)); }
  const B = F.ob; if (B && B.o) for (const [sl, o] of Object.entries(B.o)) if (o && o.need && Object.keys(o.need).some(k => R0[k])) { B.s = (B.s || 0) + 1; B.o[sl] = genOrder(F, B.s); any = true; }
  if (B && B.vo && B.vo.need && Object.keys(B.vo.need).some(k => R0[k]) && !B.vs) { B.vo = genVip(F, Math.max(0, Math.floor(+B.vi) || 0)); any = true; }
  if (F.wo && F.wo.c && R0[F.wo.c]) { delete F.wo.c; any = true; }
  return plots.length || any ? { src, plots } : null;
}
/* 18/12/2026 (chủ web: "cây cấp 26 phát đi, ai chưa phát thì phát bù"): cây cấp 26–34 (NEW_CROPS_1218) tặng hạt khi ĐỦ CẤP, mỗi loại một lần (F.hs), HIGH_SEEDS = 3 hạt; người đã qua cấp đó từ trước được phát bù ngay lần vào game tới */
export const HIGH_SEEDS = 3, HIGH_GIFT_LV = 11;   // chỉ cây cấp ≥ 26 mới tặng 3 hạt; cây cấp 11–25 phải nhặt/mua   // chủ web: "từ cấp 26 tặng 3 hạt mỗi khi lên cấp thôi"
export function giveHighSeeds(F) {   /* 18/12/2026 (chủ web: "các cây chính tuyến tặng 3 hạt khi lên cấp"): phát BÙ 3 hạt cho cây chính tuyến cấp ≥ HIGH_GIFT_LV mà người chơi đã qua cấp nhưng chưa từng được tặng (F.hs); cây lên cấp sau này do giveLevelSeeds tặng và cũng đánh dấu F.hs */
  const n = HIGH_SEEDS, got = []; F.hs = F.hs && typeof F.hs === 'object' ? F.hs : {};
  for (const [k, C] of Object.entries(CROPS)) { if (C.side || C.lv < HIGH_GIFT_LV || (F.lv || 1) < C.lv || F.hs[k]) continue; F.inv[k] = (F.inv[k] || 0) + n; F.hs[k] = 1; got.push(k); }
  return got.length ? { n, list: got } : null;
}
export function applyHelp(F, now) {
  const planted = [], refunds = [], keys = Object.keys(F.hp || {});
  for (const k of keys) { const e = F.hp[k]; if (!e || !CROPS[e.c]) continue; const i = e.i;
    if (i >= 0 && i < F.n && !F.p['p' + i] && dumpBan(F, i, now) <= 0 && (F.lv || 1) >= CROPS[e.c].lv && soilOkFor(F, i, e.c)) { { const sm = statueMul(F, e.c), dm = 1 - sproutCut(F, e.c); F.p['p' + i] = { c: e.c, at: Math.min(now, Math.max(e.t || now, now - 6 * HOUR)), w: 0, k: 0, ...(sm < 1 ? { sm } : {}), ...(dm < 1 ? { dm } : {}) }; }   /* 17/12/2026: cây hàng xóm trồng giúp cũng được tượng chưng / chó cày giảm giờ như cây tự gieo (trước đây bị bỏ sót) */ planted.push({ i, c: e.c, bn: e.bn }); }
    else if (e.by) refunds.push({ to: e.by, g: e.u ? 0 : Math.max(0, Math.min(1e6, Math.floor(+e.p || (CROPS[e.c] || {}).seed || 0))), item: e.u ? 1 : 0, c: e.c, k });   // trồng giúp kiểu mới (u:1) hoàn lại 1 cây giống; kiểu cũ hoàn xu
  }
  F.hp = {}; return { planted, refunds, n: keys.length };
}

/* ======== thông báo mốc lên bản tin chung (mỗi mốc mỗi người một lần; mỗi mốc có vài câu, chọn theo tên) ======== */
const ANN = {
  lv10: ['{n} đạt cấp 10! Từ nay hết là nông dân tập sự, giờ là nông dân tập sự CÓ KINH NGHIỆM 😎🌾', '{n} lên cấp 10, cuốc đất chưa mỏi tay đã thăng hạng! 🌱'],
  lv15: ['{n} đạt cấp 15, cá chép hoá rồng vươn mây, mà là rồng ăn cà rốt! 🐉🥕', '{n} cấp 15! Mới hôm qua còn trồng cà rốt, hôm nay đã cá chép hoá rồng vươn mây 🐉☁️'],
  lv20: ['{n} cấp 20, đỉnh của chóp, nhìn xuống cả làng chỉ thấy toàn bù nhìn! 🏔️', '{n} đạt cấp 20, người không phải ngẫu nhiên mà giỏi, giỏi vì rảnh! 🔥'],
  lv25: ['{n} cấp 25! Cả làng xin phép cúi đầu... rồi đi trộm cà chua nhà bạn ấy 🙇🍅', '{n} đạt cấp 25, anh em xếp hàng xin vía, ai xin trước được mùa 🙏'],
  lv30: ['{n} cấp 30, nhìn anh đi các em, đẹp trai nhà giàu cày giỏi 😎', '{n} đạt cấp 30 rồi, ai còn dám bảo cày game là vô ích? 🚜'],
  lv40: ['{n} cấp 40, huyền thoại sống! Hỏi thần nông ai giỏi nhất làng, thần nông cũng nói tên anh 🏆'],
  lv50: ['{n} cấp 50, thần nông giáng thế, bù nhìn còn phải xin chữ ký ⚡'],
  'pen:hen': ['{n} mở chuồng gà: từ nay sáng nào cũng trứng ốp la, tối nào cũng gà ơi là gà 🐔🥚', '{n} có gà rồi, bắt đầu sự nghiệp trứng vàng... à nhầm, trứng thường 🥚'],
  'pen:duck': ['{n} mở chuồng vịt, vịt kêu cạp cạp, tiền về ào ào 🦆', '{n} nuôi vịt rồi, vịt đi ăn đồng, chủ đi đếm tiền 🦆💰'],
  'pen:pig': ['{n} mở chuồng heo, ăn no ngủ kỹ, đợi ngày thịt xông khói 🐖', '{n} nuôi heo rồi, heo ăn cho mập, chủ ăn cho vui 🥓'],
  'pen:cow': ['{n} mở chuồng bò, sữa chảy thành sông, tắm sữa luôn đi 🐄🥛', '{n} có bò rồi, giờ chỉ thiếu mỗi cái chuồng... à có rồi 🐄'],
  'pen:deer': ['{n} đã mở được hươu thần, nhung hươu tẩm bổ, anh em xếp hàng hỏi mua! 🦌', '{n} có hươu thần, ai cần bổ thì liên hệ, giá hữu nghị 🦌💪'],
  'pen:dragon': ['{n} đã mở được rồng! Các em gái nhìn anh chỉ biết ước, các anh trai nhìn anh chỉ biết xin vía 🐉💖', '{n} nuôi rồng rồi, bù nhìn quỳ lạy, các em gái nhìn anh chỉ biết ước 🐲'],
  'gold:100000': ['{n} có 100.000 xu, chính thức thoát khỏi hội "nghèo mà vẫn vui" 💰'],
  'gold:1000000': ['{n} thành triệu phú! Anh em thân thiết giờ đồng loạt nhớ ra sinh nhật anh ấy 💸🎂'],
  'gold:10000000': ['{n} có 10 triệu xu: nhìn anh đi các em, đừng nhìn túi anh, nó đang khóc vì nặng 🤑'],
  'gold:50000000': ['{n} có 50 triệu xu, cả làng ước được làm bù nhìn đứng canh cho anh ấy 👑'],
  'ti:1': ['{n} lên chức Địa chủ, ruộng cò bay thẳng cánh, chỉ có nông dân bay màu 🌾'],
  'ti:2': ['{n} thành Đại gia, đi đâu cũng có người rót nước, kể cả chó nhà hàng xóm 💰🐕'],
  'ti:3': ['{n} là Tỷ phú rồi, xin phép chụp chung cái ảnh kỷ niệm 🤑📸'],
  'ti:4': ['{n} Thiên hạ đệ nhất giàu, giàu đến hết chỗ tiêu, đang tính mua luôn cái làng 👑🏘️'],
  'sk:3': ['{n} đổi bảng tên sang vàng, đi ngang qua nhà ai cũng bị lóa mắt 🥇'],
  'sk:4': ['{n} lên bảng tên kim cương! Trộm nhìn thôi cũng bị chói mù 💎✨'],
  'dc:castle': ['{n} xây lâu đài trong vườn, hàng xóm chỉ dám đứng xa nhìn 🏰'],
  top: ['👑 {n} vừa lên ngôi Phú hộ số 1, từ nay mọi cuộc đi trộm đều bắt đầu từ nhà anh ấy! 😈', '👑 {n} giờ là Phú hộ số 1: giàu nhất làng, cũng bị rình nhất làng 😅'],
  rps: ['{n} thắng oẳn tù tì ăn {g} xu! Bác Ba nhìn trời thở dài 🎰', '{n} vừa kéo búa bao ăn {g} xu, vận đỏ như son 🎰✌️'],
};
const annPick = (key, name, extra) => { const a = ANN[key]; if (!a) return ''; let h = 0; for (const ch of name + key) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return a[h % a.length].replace('{n}', name).replace('{g}', extra == null ? '' : extra.toLocaleString('vi')); };
/* trả về các câu cần đăng (tối đa 3). Tài khoản cũ (chưa có annv) chỉ ghi nhận im lặng các mốc đã đạt, không đăng lại. */
export function announceNew(F, now) {
  F.ann = F.ann || {}; const cand = []; let lvTop = null;
  for (const lv of [10, 15, 20, 25, 30, 40, 50]) if (F.lv >= lv) { cand.push(['lv' + lv, 'lv']); lvTop = 'lv' + lv; }
  for (const k of unlockedList(F)) cand.push(['pen:' + k]);
  for (const g of [100000, 1000000, 10000000, 50000000]) if (F.gold >= g) cand.push(['gold:' + g]);
  for (let i = 1; i <= (F.ti || 0); i++) cand.push(['ti:' + i]);
  if ((F.sk || 0) >= 3) cand.push(['sk:3']); if ((F.sk || 0) >= 4) cand.push(['sk:4']); if (F.dc && F.dc.castle) cand.push(['dc:castle']);
  const fresh = cand.filter(([k]) => !F.ann[k]);
  if (!F.annv) { fresh.forEach(([k]) => { F.ann[k] = 1; }); F.annv = 1; return []; }
  fresh.filter(([, t]) => t === 'lv').forEach(([k]) => { F.ann[k] = 1; });   // các mốc cấp thấp hơn coi như đã qua
  const send = fresh.filter(([k, t]) => t !== 'lv' || k === lvTop).slice(0, 3);
  send.forEach(([k]) => { F.ann[k] = 1; });   // phần dư (nếu có hơn 3) để lần lưu sau
  return send.map(([k]) => annPick(k, F.name)).filter(Boolean);
}
/* thắng oẳn tù tì lớn (từ 5.000 xu), mỗi 10 phút một tin */
export function announceRps(F, g, now) {
  if (g < 5000 || now - ((F.ann && F.ann.rpt) || 0) < 10 * 60e3) return ''; F.ann = F.ann || {}; F.ann.rpt = now; return annPick('rps', F.name, g);
}
/* lên ngôi phú hộ số 1: gọi khi mình đang đứng đầu; trả câu đăng nếu mới lên ngôi; hết đứng đầu thì reset để báo lại lần sau */
export function announceTop(F, isTop) {
  F.ann = F.ann || {}; if (isTop) { if (F.ann.top) return ''; F.ann.top = 1; return F.annv ? annPick('top', F.name) : ''; } if (F.ann.top) delete F.ann.top; return '';
}

/* ======== quà điểm danh: mỗi ngày nhận tối đa 2 lần, mỗi lần 10 xu, hai lần cách nhau ít nhất 12 giờ ======== */
export const DAILY_GIFT = 10, DAILY_GIFT_TIMES = 2, DAILY_GIFT_GAP = 12 * HOUR;
export const msToNextDay = now => (dayOf(now) + 1) * 24 * HOUR - 7 * HOUR - now;
export function dgState(F, now) {
  const d = dayOf(now), dg = F.dg || { d: 0, n: 0, t: 0 }, n = dg.d === d ? dg.n : 0, left = DAILY_GIFT_TIMES - n, wait = Math.max(0, (dg.t || 0) + DAILY_GIFT_GAP - now);
  return { d, n, left, wait, can: left > 0 && wait === 0 };
}
export function dgClaim(F, now) {
  const st = dgState(F, now); if (st.left <= 0) return no(`Hôm nay đã nhận đủ ${DAILY_GIFT_TIMES} lần quà điểm danh, mai nhận tiếp nhé.`);
  if (st.wait > 0) return no(`Chưa tới giờ, đợi thêm ${Math.ceil(st.wait / 60000)} phút nữa.`);
  F.dg = { d: st.d, n: st.n + 1, t: now }; F.gold += DAILY_GIFT; clampGold(F); return ok(`🎁 Quà điểm danh: +${DAILY_GIFT} xu (lần ${st.n + 1}/${DAILY_GIFT_TIMES} hôm nay).`, { gold: DAILY_GIFT });
}

/* ======== quà vào game sớm: mỗi ngày 5 giờ sáng giờ Việt Nam (= 7 giờ sáng giờ Nhật) có 5 suất 100 xu cho 5 tài khoản bấm nhận sớm nhất; mỗi tài khoản một lần ======== */
export const GIFT_HOUR = 5, GIFT_SLOTS = 7, GIFT_GOLD = 100;   // 17/12/2026 (chủ web): 7 hộp quà mỗi ngày (trước 5)
/* 17/12/2026 (chủ web: tăng phần thưởng cho 5 người sớm nhất): tiền mặt theo HẠNG (nhất 2.000 … năm 500 xu), mũi hề 200 xu, thêm giải Xe rùa và 3 Phân siêu tốc */
export const GIFT_GOLD_RANK = [2000, 1500, 1000, 700, 500, 400, 300], GIFT_CLOWN = 200;
/* thưởng KÈM CỐ ĐỊNH theo hạng (ngoài giải bí ẩn): hạng 1–5 nhận thêm xe rùa và phân siêu tốc */
export const GIFT_BONUS = [{ cart: 2, boost: 20 }, { cart: 1, boost: 18 }, { cart: 1, boost: 16 }, { boost: 14 }, { boost: 12 }, { boost: 11 }, { boost: 10 }];   /* 19/12/2026 (chủ web: "phân 10 tới 20 bao"): phân siêu tốc 🔒 số cố định 10–20 bao theo hạng (trước 2–10), không cộng theo cấp; kho phân vẫn tối đa FERT_MAX */
/* mỗi người mỗi ngày bốc NGẪU NHIÊN một mức thưởng trong GIFT_SLOTS mức (băm từ mã người chơi và ngày nên không bấm lại để đổi được) */
export const giftTier = (F, d) => 1 + hash(String(F.id || F.name || 'a').split('').reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7), (+d || 0) + 12345) % GIFT_SLOTS;
/* 18/12 (chủ web): quà sáng chia 7 CẤP (cấp 7 tốt nhất): cấp quyết định tiền mặt, thưởng kèm và CHẤT LƯỢNG hạt giống (cấp thấp chỉ ra hạt cây thấp, cấp 7 ra được cả cây cao nhất). Cấp = GIFT_SLOTS + 1 − mức bốc (mức 1 = 2.000 xu = cấp 7). */
export const GIFT_GRADES = [{ e: '🪵', n: 'Gỗ' }, { e: '🥉', n: 'Đồng' }, { e: '🥈', n: 'Bạc' }, { e: '🥇', n: 'Vàng' }, { e: '💠', n: 'Bạch kim' }, { e: '💎', n: 'Kim cương' }, { e: '👑', n: 'Huyền thoại' }];
export const giftGrade = r => { const x = Math.floor(+r); return x >= 1 ? GIFT_SLOTS + 1 - Math.min(GIFT_SLOTS, x) : 0; };   // 0 = chưa rõ
export const giftGradeText = r => { const c = giftGrade(r); return c ? `${GIFT_GRADES[c - 1].e} Quà cấp ${c}/${GIFT_SLOTS} (${GIFT_GRADES[c - 1].n})` : ''; };
export const giftBonusOf = (r, lv = 1) => { const b = GIFT_BONUS[Math.max(0, Math.min(GIFT_BONUS.length - 1, (Math.floor(+r) || GIFT_BONUS.length) - 1))], L = Math.floor(+lv) || 1; return { cart: (b.cart || 0) + (L >= 20 ? 1 : 0), boost: b.boost || 0 };   /* 19/12/2026 (chủ web): phân siêu tốc là SỐ CỐ ĐỊNH theo hạng, không cộng theo cấp (trước + cấp/10) */ };
/* 18/12/2026 (chủ web: "quà ít vậy", "tăng quà lên đi"): QUÀ SÁNG TĂNG THEO CẤP NGƯỜI CHƠI. Tiền mặt = cấp × GIFT_GOLD_LV[hạng] (không dưới mức cũ GIFT_GOLD_RANK); mọi hộp thêm LÌ XÌ = cấp × GIFT_LX xu; mũi hề an ủi = cấp × 30 (ít nhất 200); thưởng kèm thêm cấp/10 phân siêu tốc và từ cấp 20 thêm 1 xe rùa. Số thật đã trao lưu ở F.gp.gg (tiền mặt), F.gp.lx (lì xì) để màn hình hiện đúng. */
export const GIFT_GOLD_LV = [400, 300, 200, 150, 120, 100, 80], GIFT_LX = 50, GIFT_CLOWN_LV = 30;
const giftIx = r => Math.max(0, Math.min(GIFT_GOLD_RANK.length - 1, (Math.floor(+r) || GIFT_GOLD_RANK.length) - 1));
export const giftGoldOf = (r, lv = 1) => Math.max(GIFT_GOLD_RANK[giftIx(r)], Math.round((Math.floor(+lv) || 1) * GIFT_GOLD_LV[giftIx(r)]));
export const giftLxOf = lv => (Math.floor(+lv) || 1) * GIFT_LX;
export const giftClownOf = lv => Math.max(GIFT_CLOWN, (Math.floor(+lv) || 1) * GIFT_CLOWN_LV);
export const giftOpenAt = d => d * 24 * HOUR - 7 * HOUR + GIFT_HOUR * HOUR;   // mốc 5:00 giờ Việt Nam của ngày d (dayOf)
export const giftOpen = now => now >= giftOpenAt(dayOf(now));
export const msToGift = now => giftOpenAt(dayOf(now)) - now;   // dương: còn bao lâu tới 7:00 hôm nay; âm/0: đã mở
/* bảng nhận quà hôm nay từ bảng xếp hạng (mỗi người ghi rank/<id>/g7 = {d: ngày, t: giờ máy chủ}); xếp theo giờ bấm, ba người đầu trúng */
export function giftBoard(rank, now) {
  const d = dayOf(now), t0 = giftOpenAt(d);
  return Object.entries(rank || {}).filter(([, r]) => r && r.g7 && r.g7.d === d && +r.g7.t >= t0 - 2000).sort((a, b) => (+a[1].g7.t - +b[1].g7.t) || (a[0] < b[0] ? -1 : 1)).map(([id, r], i) => ({ id, n: r.n || '?', t: +r.g7.t, win: i < GIFT_SLOTS, k: i + 1 }));
}
/* trúng suất: nhận một HỘP QUÀ ĐÓNG (F.gp = {d, k:''}); bấm mở mới biết bên trong là gì (giftOpenBox). Hiệu lực trong ngày d. */
export const PRIZES = {
  gold: { w: 35, e: '💰', n: 'Tiền mặt', d: 'Tiền mặt theo cấp: từ cấp × 80 đến cấp × 400 xu tuỳ cấp quà' },
  pill: { w: 9, e: '💊', n: 'Thuốc sổ', d: 'Hôm nay ỉa không kiểm soát: thêm 2 lần ỉa bậy và bỏ hồi chiêu 3 giờ' },
  tp: { w: 9, e: '🧻', n: 'Giấy vệ sinh thần thánh', d: 'Hôm nay trồng lại cây bị nhổ và dọn xác cây MIỄN PHÍ 3 lần' },
  gear: { w: 12, e: '🎒', n: 'Đồ nghề kẻ trộm', d: 'Nhận ngẫu nhiên 1 món đồ nghề' },
  fp: { w: 10, e: '🪴', n: 'Phiếu nhổ cây thần', d: 'Hôm nay nhổ 1 cây MIỄN PHÍ, nhổ mức nào cũng được' },
  banana: { w: 9, e: '🍌', n: 'Vỏ chuối thần', d: 'Trong 2 giờ, kẻ nào mò vào vườn bạn quậy/trộm có 60% trượt vỏ chuối, ngã sấp mặt và rơi 30 xu' },
  muzzle: { w: 10, e: '😷', n: 'Rọ mõm chó', d: 'Bịt mõm chó giữ nhà cấp 0 đến 5, tự dùng khi chó định cắn (không dùng được với Chó săn)' },
  clown: { w: 6, e: '🤡', n: 'Mũi hề', d: 'Chẳng để làm gì cả, nhưng bạn trông cực bựa. Tặng kèm cấp × 30 xu an ủi' },
};
export const GP_BANANA_MS = 2 * HOUR;
export const gpOn = (F, now) => (F && F.gp && F.gp.d === dayOf(now) ? F.gp : null);
export function giftPrize(rnd = Math.random) {
  const tot = Object.values(PRIZES).reduce((a, x) => a + x.w, 0); let r = rnd() * tot;
  for (const [k, x] of Object.entries(PRIZES)) { if ((r -= x.w) < 0) return k; }
  return 'gold';
}
/* ---- đơn hàng thị trấn: mỗi ngày (giờ Việt Nam) ORDER_N đơn giống nhau cho mọi người, mỗi đơn cần 3 loại nguyên liệu, mỗi người giao mỗi đơn 1 lần ---- */
export const ORDER_N = 5;   // 15/12/2026: tăng từ 3 lên 5 đơn mỗi ngày; kinh nghiệm mỗi đơn chia theo ORDER_N nên tổng kinh nghiệm/ngày vẫn bằng khoảng 1 bậc cấp
const fmtN = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const ORDER_WHO = ['Bà Tư bán phở', 'Chú Năm thợ mộc', 'Cô Ba tiệm bánh', 'Anh Hai xe ôm', 'Chị Bảy quán cơm', 'Bác Sáu tiệm thuốc', 'Cậu Tám thợ may', 'Dì Chín bán chè'];
export function townOrders(d) {
  let x = (Math.imul(d >>> 0, 2654435761) >>> 0) || 1; const rnd = () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296, out = [];
  const names = ORDER_WHO.slice(); for (let j = names.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)); [names[j], names[k]] = [names[k], names[j]]; }   // mỗi ngày ORDER_N người đặt hàng khác nhau
  for (let i = 0; i < ORDER_N; i++) {
    const ks = MAT_KEYS.slice(); for (let j = ks.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)); [ks[j], ks[k]] = [ks[k], ks[j]]; }
    const need = {}; let val = 0; ks.slice(0, 3).forEach(k => { const q = 2 + Math.floor(rnd() * 4); need[k] = q; val += q * MATS_P0[k]; });
    out.push({ i, who: names[i], need, gold: Math.round(val * 4 / 10) * 10, xp: 30 });
  }
  return out;
}
export const orderDone = (F, now) => (F.od && F.od.d === dayOf(now) ? Object.values(F.od.done || {}) : []);
export const orderHave = (F, o) => Object.entries(o.need).every(([k, q]) => (F.inv[k] || 0) >= q);
export function deliverOrder(F, i, now) {
  { const j = jailNo(F, now); if (j) return no(j); }
  const d = dayOf(now), o = townOrders(d)[i]; if (!o) return no('Đơn này không có.');
  if (!F.od || F.od.d !== d) F.od = { d, done: [] }; if (!Array.isArray(F.od.done)) F.od.done = Object.values(F.od.done || {});
  if (F.od.done.includes(i)) return no('Bạn đã giao đơn này hôm nay rồi.');
  const lack = Object.entries(o.need).filter(([k, q]) => (F.inv[k] || 0) < q).map(([k, q]) => `${q - (F.inv[k] || 0)} ${(THING[k] || MATS[k] || { n: k }).n}`); if (lack.length) return no('Còn thiếu: ' + lack.join(', ') + '.');
  for (const [k, q] of Object.entries(o.need)) { F.inv[k] -= q; if (F.inv[k] <= 0) delete F.inv[k]; }
  F.od.done.push(i); F.gold += o.gold; F.earn = (F.earn || 0) + o.gold; clampGold(F); const xpGain = orderXp(F.lv); addXp(F, xpGain);
  return ok(`📋 Đã giao đơn của ${o.who}: +${o.gold} xu, +${fmtN(xpGain)} kinh nghiệm!`, { gold: o.gold });
}
/* ---- ĐƠN HÀNG KIỂU MỚI (15/12/2026): số đơn KHÔNG giới hạn. Mỗi người có ORDER_SLOTS đơn đang mở (F.ob.o); bấm Gửi hàng thì trừ nguyên liệu và chạy "ống thời gian" ORDER_SHIP_MS (30 phút, F.ob.sh); xong thì nhận thưởng, đơn đó biến mất và một đơn MỚI được tạo ra, rồi gửi tiếp nếu đủ nguyên liệu. Mỗi lúc chỉ một đơn đang giao. ---- */
/* 18/12/2026 (chủ web, theo góp ý người chơi: "làm đơn hàng cooldown như cũ, bắt anh em mua phiếu hoặc phải chờ; giàu rồi thì chỉ còn thời gian là công bằng"): BẬT LẠI CHỜ GIAO 30 PHÚT, mỗi lần chỉ một đơn trên đường; muốn nhanh thì trả phí ship hỏa tốc (theo % giá trị đơn) hoặc dùng phiếu. */
export const ORDER_SLOTS = 3, ORDER_SHIP_MS = 30 * MIN;   // 18/12/2026 (chủ web, học Hay Day): GIAO ĐƠN THƯỜNG TỨC THÌ (trước 30 phút và chỉ một đơn một lúc): gửi hàng là nhận thưởng và có đơn mới ngay. Đơn VIP vẫn giao theo giờ (VIP_SHIP_MS)
export const orderSlots = lv => { lv = Math.floor(+lv) || 1; return ORDER_SLOTS + (lv >= 25 ? 1 : 0) + (lv >= 30 ? 1 : 0) + (lv >= 35 ? 1 : 0) + (lv >= 41 ? 1 : 0); };   // 18/12/2026 (chủ web, học Hay Day: bảng đơn có thêm ô khi lên cấp): 3 ô, cấp 25 → 4, cấp 30 → 5, cấp 35 → 6
const orderRnd = (F, n) => { let x = (Math.imul(hash((F.id ? String(F.id) : String(F.name || 'a')).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), n + 1), 2654435761) >>> 0) || 1; return () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296; };
/* 16/12/2026: đơn thường chỉ đòi thứ NGƯỜI CHƠI LÀM RA ĐƯỢC: cây = các cây đang trồng ngoài vườn (không có thì cây trong kho, không có nữa thì mọi cây đã đủ cấp); nguyên liệu = các loại mà các cây đó rơi ra (thiếu thì bù bằng các loại của cây đủ cấp). Nhờ vậy người chơi trồng đủ 2–3 loại cây thì đơn nào cũng làm được từ chính vườn của mình. */
export function orderPools(F) {
  const lv = F.lv || 1, ok = c => CROPS[c] && CROPS[c].lv <= lv && ((!CROPS[c].side && !CROPS[c].tet) || (F.inv || {})[c] > 0 || Object.values(F.p || {}).some(p => p && p.c === c)), all = Object.keys(CROPS).filter(ok), cnt = {};   // cây phụ (chỉ có ở xe) chỉ vào đơn khi người chơi đang có/đang trồng
  for (const p of Object.values(F.p || {})) if (p && ok(p.c)) cnt[p.c] = (cnt[p.c] || 0) + 1;
  if (!Object.keys(cnt).length) { const stock = Object.keys(F.inv || {}).filter(c => ok(c) && F.inv[c] > 0); for (const c of (stock.length ? stock : all)) cnt[c] = 1; }
  const supply = {};   // 16/12/2026: chuyên môn đổi theo ngày nên đơn dùng tỉ lệ ĐỀU trong nhóm rơi của cây. Kỳ vọng mỗi loại nguyên liệu vườn này làm ra: số ô × nguyên liệu mỗi lần thu × phần của loại đó trong nhóm rơi của cây
  for (const [c, n] of Object.entries(cnt)) { const pool = (CROP_MATS[c] || []).filter(k => MATS[k]), w = pool.map(() => 1), tot = w.reduce((x, y) => x + y, 0) || 1; pool.forEach((k, q) => { supply[k] = (supply[k] || 0) + n * (MATS_E[c] || 1) * w[q] / tot; }); }
  /* 16/12/2026 (chủ web): ĐƠN CÓ THÊM SẢN PHẨM CHĂN NUÔI VÀ HÀNG XƯỞNG. Đủ cấp mở chuồng (gà 6, vịt 8, heo 10, bò 12, hươu 18, rồng 25) thì đơn có thể đòi sản phẩm chuồng đó (trứng gà, trứng vịt, thịt heo, sữa; nhung hươu và vảy rồng chỉ khi đã có chuồng/có sẵn). Đơn không làm được thì BỎ/ĐỔI đơn (rerollOrder). Hàng xưởng (mứt, bánh, phô mai, bánh bí) chỉ đòi khi đã có xưởng và làm được (đủ chuồng/cây cho công thức). owned = đã có nguồn tự làm ra. */
  const items = [];
  for (const [kind, D] of Object.entries(PENS)) { if (lv < D.lv || !PRODUCTS[D.prod]) continue; const owned = !!(F.an && F.an[kind] && F.an[kind].n > 0); if (owned || (F.inv && F.inv[D.prod] > 0)) items.push({ k: D.prod, owned: true }); else if (PRODUCTS[D.prod].price <= 150) items.push({ k: D.prod, owned: false }); }   // đủ cấp là có đồ: đồ rẻ (trứng, thịt, sữa) chưa có chuồng vẫn bị đòi (mua ở Chợ, hoặc đổi/bỏ đơn); đồ đắt (nhung, vảy) chỉ khi đã có nguồn
  if (lv >= ORDER_FAC_LV) for (const [g, R_] of Object.entries(RECIPES)) if (GOODS[g] && !ORDER_SKIP.includes(g) && lv >= goodsLv(g) && Object.keys(R_.need).every(x => CROPS[x] ? CROPS[x].lv <= lv : items.some(i => i.k === x && i.owned))) items.push({ k: g, owned: true });
  /* 17/12/2026 (chủ web): ĐƠN BẮT BUỘC LÀ THỨ NGƯỜI CHƠI ĐỦ CẤP ĐỂ SẢN XUẤT (không đòi đồ vượt cấp). Nhưng không cần đã làm/đã mở thật: thiếu tiền xây chuồng/xưởng hay chưa trồng cũng được, miễn đủ cấp. ext = cây đủ cấp chưa trồng, đồ chuồng đủ cấp chưa nuôi (kể cả đắt), hàng xưởng có đủ nguyên liệu đủ cấp. Thứ đó người chơi tự làm hoặc mua ở Chợ. */
  const have = new Set([...items.map(i => i.k), ...Object.keys(cnt)]), ext = [], canProd = new Set(all);
  for (const c of all) if (!have.has(c)) ext.push(c);
  for (const D of Object.values(PENS)) if (PRODUCTS[D.prod] && lv >= D.lv) { canProd.add(D.prod); if (!have.has(D.prod)) ext.push(D.prod); }
  if (lv >= ORDER_FAC_LV) for (const [g, R_] of Object.entries(RECIPES)) if (GOODS[g] && !ORDER_SKIP.includes(g) && lv >= goodsLv(g) && !have.has(g) && Object.keys(R_.need).every(x => canProd.has(x))) ext.push(g);   // 18/12/2026 (chủ web): món xưởng MỚI (có R_.lv) chỉ vào đơn khi người chơi ĐÃ MỞ món đó (đủ cấp + có xưởng nhà + có nguyên liệu chuồng thật), không đòi món chưa mở   // 18/12/2026: hàng xưởng CHỈ vào đơn khi người chơi đã xây xưởng (đủ cấp mà chưa mua xưởng thì không có)
  return { crops: Object.keys(cnt), mats: Object.keys(supply), supply, items, ext };
}
/* 17/12/2026 (chủ web): SỐ NGUYÊN LIỆU MỖI ĐƠN TĂNG THEO CẤP, cân với lượng nguyên liệu kiếm ra: người kiếm NHIỀU NHẤT (mở nhiều ô theo cấp, trồng đúng cây rơi loại đó, vào game ORD_VISITS lần/ngày, có tăng tốc ORD_BOOST) làm được ORD_N = 5 đơn mỗi ngày cho loại nguyên liệu đang rơi NHIỀU nhất hôm đó (loại ít rơi thì không đảm bảo). ordQHi(cấp) = số nguyên liệu tối đa mỗi loại trong một đơn; mỗi loại chọn ngẫu nhiên trong [ordQLo, ordQHi]. Thưởng xu và hệ số kinh nghiệm chuẩn hoá để KHÔNG tăng theo (đơn to hơn thì công nhiều hơn nhưng thưởng trung bình giữ như mức q trung bình 3). */
export const ORD_N = 5, ORD_VISITS = 4, ORD_BOOST = 1.25, ORD_SAFE = 0.35;   // 18/12/2026 (chủ web): nguyên liệu rơi (mật ong, thảo mộc, nấm, dầu, ớt, bột) đang HIẾM vì xưởng cũng tiêu thụ nên số nguyên liệu mỗi đơn GIẢM ~30% (ORD_SAFE 0,5 → 0,35: đơn chỉ đòi 35% sản lượng tối đa/ngày chia 5 đơn); thưởng mỗi đơn giữ nguyên (tính theo giá trị)
const _qh = {};
export function ordSupplyMax(lv) {   // số nguyên liệu tối đa/ngày cho từng loại khi loại đó đang rơi nhiều (chỉ tính loại có cây đủ cấp)
  const n = Math.min(MAX_PLOTS, START_PLOTS + lv), out = {};
  for (const m of Object.keys(MATS)) { let best = 0; for (const [c, C] of Object.entries(CROPS)) { if (C.lv > lv) continue; const pool = CROP_MATS[c] || []; if (!pool.includes(m)) continue; const gh = Math.max(C.grow / HOUR, 0.05), per = (MATS_E[c] || 1) * (pool.length === 2 ? 0.5 : 1 / pool.length) * Math.min(ORD_VISITS, 24 / gh); if (per > best) best = per; } if (best > 0) out[m] = best * n * ORD_BOOST; }
  return out;
}
const ordQRaw = lv => { const v = Object.values(ordSupplyMax(lv)), mn = v.length ? Math.min(...v) : 10; return Math.max(4, Math.floor(ORD_SAFE * mn / ORD_N)); };
export function ordQHi(lv) {   // không bao giờ giảm khi lên cấp, tăng tối đa 2 mỗi cấp cho mượt
  lv = Math.max(1, Math.min(60, Math.floor(+lv) || 1)); if (_qh[lv] != null) return _qh[lv];
  let prev = 0; for (let l = 1; l <= lv; l++) { if (_qh[l] == null) _qh[l] = Math.max(prev, Math.min(ordQRaw(l), prev ? prev + 2 : 99)); prev = _qh[l]; } return _qh[lv];
}
export const ordQLo = lv => Math.max(2, Math.round(ordQHi(lv) * 0.5));
export const ordQMean = lv => (ordQLo(lv) + ordQHi(lv)) / 2;
export const ORD_XP_FOLLOW = 0.6;   // 17/12/2026 (chủ web): kinh nghiệm mỗi đơn cũng tăng NHẸ theo số nguyên liệu: điểm chuẩn chỉ tăng 60% so với điểm thật nên đơn to hơn của cấp cao cho thêm ~10% kinh nghiệm so với trước
const facPts = lv => { if (lv < ORDER_FAC_LV) return 0; const gs = Object.keys(RECIPES).filter(g => GOODS[g] && !ORDER_SKIP.includes(g) && goodsLv(g) <= lv); if (!gs.length) return 0; const w = gs.reduce((x, g) => x + cropW(g) * (GOODS[g].price > 1500 ? 1 : 1.4), 0) / gs.length; return (1 + FAC_TWO_P(lv)) * w; };   // 18/12/2026: điểm hàng xưởng TRUNG BÌNH mỗi đơn, cộng vào điểm chuẩn để đơn trung bình vẫn cho đúng kinh nghiệm cơ bản (đơn hàng khó hơn mức TB thì cao hơn, dễ hơn thì thấp hơn)
export const orderP0 = lv => ORDER_P0 + 3 * (ordQMean(lv || 1) - 3) * ORD_XP_FOLLOW + facPts(lv || 1);   // điểm chuẩn tăng theo số nguyên liệu mỗi đơn của cấp đó
/* 18/12/2026 (chủ web): CHIA ĐỀU VÀ XOAY VÒNG trái cây + sản phẩm (chuồng, xưởng) trong đơn: F.ob.u = { món: số lần đã vào đơn }; mỗi lần chọn món cho đơn mới, ưu tiên món ÍT ra nhất (ngang nhau thì ngẫu nhiên) nên đi hết một vòng mọi loại rồi mới lặp lại. Món chưa từng ra (cây mới mở, món xưởng mới) bắt đầu bằng mức thấp nhất đang có, không "tràn" đơn. */
export const DK_P = 0.4, DK_MIN = 60, DK_PRICE = 120;
function balSort(F, keys, rnd) {
  const a = keys.slice(); for (let j = a.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)); [a[j], a[k]] = [a[k], a[j]]; }
  if (!(F.ob && typeof F.ob === 'object')) return a;
  const u = F.ob.u = F.ob.u && typeof F.ob.u === 'object' ? F.ob.u : {}, seen = a.filter(k => u[k] > 0), base = seen.length ? Math.min(...seen.map(k => u[k])) : 0;
  for (const k of a) if (!(u[k] > 0)) u[k] = base;
  return a.sort((x, y) => u[x] - u[y]);
}
const balUse = (F, k) => { if (F.ob && F.ob.u && typeof F.ob.u === 'object') F.ob.u[k] = (F.ob.u[k] > 0 ? F.ob.u[k] : 0) + 1; };
/* 18/12/2026 (góp ý người chơi Funkyydota, chủ web cho làm): trái cây trồng là CHẮC có nên đơn thường đòi NHIỀU trái cây (10–15 quả mỗi loại, cây cấp 26+ 6–10 quả), còn nguyên liệu rơi ngẫu nhiên đòi ÍT loại hơn (ORD_MAT_TYPES = 2, trước 3). Phần trái cây trả ĐÚNG giá bán (ORD_CROP_X = 1, trước 1,3): giao đơn chỉ lời hơn bán thẳng một chút nên tiền vào chậm lại, trái cây phải để dành giao đơn. Kinh nghiệm mỗi đơn giữ như cũ (ORD_CROP_PTS). */
export const ORD_MIN_X = 0.7, ORD_MAT_TYPES = 2, ORD_CROP_X = 1.12, ORD_MAT_GX = 1.15;   // trái cây trả đúng giá bán; đơn còn 2 loại nguyên liệu nên mỗi loại trả cao hơn 15%; giao đơn vẫn lời hơn bán thẳng một chút (t134: 0,99–1,44 lần)
export const ordCropQty = (k, rnd) => (CROPS[k].lv >= 26 ? 5 + Math.floor(rnd() * 4) : 10 + Math.floor(rnd() * 6));
/* 21/12/2026 tối (chủ web "cho đơn thường lời so với nguyên liệu từ 1,0 đến 1,3 lần, không cho dưới"): tiền đơn thường = tổng giá bán các món × ngẫu nhiên từ ORD_PAY_LO đến ORD_PAY_HI (không còn dùng ORDER_GOLD_X/ORD_MIN_X cho đơn thường; đơn VIP giữ như cũ) */
export const ORD_PAY_LO = 1.0, ORD_PAY_HI = 1.3, ORD_PV = 1;
export const ordSell = need => Object.entries(need || {}).reduce((a, [k, q]) => a + q * sellPriceOf(k), 0);
export const ordPay = (sv, u) => { const lo = Math.ceil(sv * ORD_PAY_LO / 10) * 10, hi = Math.max(lo, Math.floor(sv * ORD_PAY_HI / 10) * 10); return Math.min(hi, Math.max(lo, Math.round(sv * (ORD_PAY_LO + (ORD_PAY_HI - ORD_PAY_LO) * Math.min(1, Math.max(0, +u || 0))) / 10) * 10)); };
export function genOrder(F, n) {
  const pools = orderPools(F), rnd = orderRnd(F, n), left = pools.mats.slice(), ks = [];
  /* chọn tối đa 3 loại nguyên liệu theo ĐÚNG tỉ lệ vườn này làm ra được (loại hay rơi thì hay được hỏi, loại hiếm rơi thì ít khi bị hỏi), để thứ đơn đòi khớp với thứ vườn làm ra */
  while (ks.length < ORD_MAT_TYPES && left.length) { const w = left.map(k => pools.supply[k] || 0.1), tot = w.reduce((x, y) => x + y, 0); let r = rnd() * tot, i = 0; for (; i < left.length - 1; i++) { if ((r -= w[i]) < 0) break; } ks.push(left.splice(i, 1)[0]); }
  const need = {}; let val = 0; const qlo = ordQLo(F.lv || 1), qhi = ordQHi(F.lv || 1); ks.forEach(k => { const q = qlo + Math.floor(rnd() * (qhi - qlo + 1)); need[k] = q; val += q * MATS_P0[k]; });   // 17/12/2026: số lượng theo cấp (ordQLo..ordQHi)
  /* 16/12/2026: đơn thường có KÈM hoa quả (cây trồng), CHỈ gồm cây mà người chơi trồng được (cấp ≤ cấp mình, không vượt cấp). Thưởng cộng thêm 1,3 lần giá trị cây. Đơn VIP thì được kèm cả cây vượt cấp. */
  const pool = balSort(F, pools.crops, rnd);
  const nCrop = 1 + (pool.length >= 2 && rnd() < 0.5 ? 1 : 0);   // 1–2 loại trái cây (mỗi loại 10–15 quả)   // 1–3 loại trái cây (ít loại cây thì chỉ 1)
  let cropVal = 0; pool.slice(0, nCrop).forEach(k => { const q = ordCropQty(k, rnd); need[k] = q; cropVal += q * CROPS[k].price; balUse(F, k); });
  let itemVal = 0; const its = pools.items || [];   // 18/12/2026: món xưởng MỚI (cấp 26–32, làm lâu 5,5–9 giờ) chỉ vào đơn với xác suất NEWGOOD_ORDER_P để 5 đơn/ngày không đòi quá ~16 giờ công xưởng (t119)
  if (its.length && rnd() < (its.some(i => i.owned) ? 0.6 : 0.3)) {   // 30–60% đơn có thêm đồ chăn nuôi/xưởng; đơn lớn có thể kèm 2 loại
    const pk = balSort(F, its.map(i => i.k), rnd);
    pk.slice(0, pk.length >= 2 && rnd() < 0.25 ? 2 : 1).forEach(k => { const q = itemQty(k, rnd, F.lv); need[k] = q; itemVal += q * (PRODUCTS[k] || GOODS[k]).price; balUse(F, k); });
  }
  const ex = (pools.ext || []).filter(k => !need[k]);
  if (ex.length && rnd() < 0.45) {   // 45% đơn có thêm 1 món đủ cấp làm nhưng chưa làm/chưa mở (tự làm hoặc mua ở Chợ)
    const k = balSort(F, ex, rnd)[0]; balUse(F, k);
    if (CROPS[k]) { const q = ordCropQty(k, rnd); need[k] = q; cropVal += q * CROPS[k].price; } else { const q = itemQty(k, rnd, F.lv); need[k] = q; itemVal += q * (PRODUCTS[k] || GOODS[k]).price; }
  }
  if ((F.lv || 1) >= ORDER_FAC_LV && !Object.keys(need).some(k => GOODS[k]) && rnd() < facForceP(F.lv || 1)) {   // ép đơn có hàng xưởng từ cấp 20
    const gl = [...its.filter(i => GOODS[i.k]).map(i => i.k), ...ex.filter(k => GOODS[k])];
    if (gl.length) { const k = balSort(F, gl, rnd)[0], q = itemQty(k, rnd, F.lv); need[k] = q; itemVal += q * GOODS[k].price; balUse(F, k); }
  }
  if ((F.lv || 1) >= ORDER_FAC_LV && Object.keys(need).filter(k => GOODS[k]).length === 1 && rnd() < FAC_TWO_P(F.lv)) {   // món xưởng thứ hai
    const gl = [...its.map(i => i.k), ...(pools.ext || [])].filter(k => GOODS[k] && !need[k]);
    if (gl.length) { const k = balSort(F, gl, rnd)[0], q = itemQty(k, rnd, F.lv); need[k] = q; itemVal += q * GOODS[k].price; balUse(F, k); }
  }
  /* 18/12/2026 (chủ web: người chơi phải xả đồ trong kho): MÓN DỌN KHO: đơn hỏi mua số lượng lớn món rẻ người chơi đang tích nhiều nhất (từ DK_MIN cái), chừng 15% số đang có (8–30 cái), trả ~117% giá bán thẳng */
  let dk = ''; if ((F.lv || 1) >= 5 && rnd() < DK_P) {
    const big = Object.keys(F.inv || {}).filter(k => !need[k] && (CROPS[k] || PRODUCTS[k]) && (CROPS[k] || PRODUCTS[k]).price <= DK_PRICE && F.inv[k] >= DK_MIN).sort((x, y) => F.inv[y] - F.inv[x]).slice(0, 4);
    if (big.length) { dk = big[Math.floor(rnd() * big.length)]; const q = Math.max(8, Math.min(30, Math.round(F.inv[dk] * 0.15))); need[dk] = q; itemVal += q * (CROPS[dk] || PRODUCTS[dk]).price; }
  }
  const v = (F.lv || 1) <= 2 ? 1 : Math.round((1 - ORDER_VAR + rnd() * 2 * ORDER_VAR) * 100) / 100;   // v = hệ số tiền; kinh nghiệm theo (2 − v)
  const goodsVal = Object.entries(need).reduce((a, [k, q]) => a + (GOODS[k] && k !== dk ? q * GOODS[k].price : 0), 0);
  const goodsPay = Object.entries(need).reduce((a, [k, q]) => a + (GOODS[k] && k !== dk ? q * GOODS[k].price * (ORD_GOODS_XK[k] || ORD_GOODS_X) : 0), 0);   /* 21/12/2026: hệ số đơn riêng từng món (ORD_GOODS_XK) */   /* 20/12/2026: phần hàng xưởng trả ORD_GOODS_X */
  const g0 = Math.round((val * 6 * ORD_MAT_GX * (3 / ordQMean(F.lv || 1)) + cropVal * ORD_CROP_X + (itemVal - goodsVal) * 1.3 + goodsPay) * v * ORDER_GOLD_X / 10) * 10, sv = Object.entries(need).reduce((a, [k, q]) => a + q * sellPriceOf(k), 0);   /* 18/12/2026 (chủ web: "giao đơn phải lợi hơn bán"): tiền đơn không dưới ORD_MIN_X × giá bán thẳng mọi món trong đơn (hệ số v thấp vẫn được bù kinh nghiệm như cũ) */
  return { who: ORDER_WHO[Math.floor(rnd() * ORDER_WHO.length)], need, gold: ordPay(sv, rnd()), n, ...(v !== 1 ? { v } : {}), ...(dk ? { dk } : {}) };
}
/* số sản phẩm chăn nuôi/hàng xưởng kèm trong đơn: đồ rẻ nhiều, đồ đắt ít */
/* 17/12/2026 (chủ web: giữ số cũ, TỪ CẤP 20 trở lên đòi nhiều hơn, rồi CÂN BẰNG với sức làm của xưởng): hàng XƯỞNG đòi số cũ ở dưới cấp 20; từ cấp 20 cộng thêm: đồ rẻ (≤150 xu, Mứt dâu) +1 ở cấp 20 rồi +1 mỗi 4 cấp (tối đa +4), đồ đắt (Bánh kem, Phô mai, Bánh bí) +1 ở cấp 20 rồi +1 mỗi 8 cấp (tối đa +3). Xưởng làm lần lượt nên 5 đơn/ngày chỉ đòi khoảng 6–12 giờ công xưởng, một lần xếp đầy 9 ô đã đủ ~11 giờ. Đồ chăn nuôi giữ như cũ. */
const goodsBonus = (k, lv) => { const cheap = GOODS[k].price <= 150, L = Math.floor(+lv) || 1;   // 18/12/2026 (chủ web): xưởng nhà LÀM LÂU HƠN xưởng làng (mứt 2 giờ 15, bánh kem 4 giờ 30, bánh bí 3 giờ 45, phô mai 5 giờ 40: cao hơn xưởng làng khoảng 25%) nên số hàng xưởng trong đơn GIẢM tương ứng để vẫn kịp làm trong ngày (5 đơn/ngày ≤ ~16 giờ công xưởng)
  if (L < 14) return cheap ? -2 : -1;   // dưới cấp 14 (mới có xưởng) đòi NHẸ: Mứt 1–2, bánh 1
  if (cheap) return L >= 28 ? 0 : -1;   // Mứt: cấp 14–27 đòi 1–3, từ cấp 28 đòi 2–4
  return L >= 36 ? 0 : -1; };   // bánh/phô mai: dưới cấp 36 đòi 1, từ cấp 36 đòi 1–2
const itemQty = (k, rnd, lv) => { const p = (PRODUCTS[k] || GOODS[k]).price, [lo, sp] = p <= 20 ? [3, 4] : p <= 150 ? [2, 3] : p <= 1500 ? [1, 2] : [1, 1]; return Math.max(1, lo + Math.floor(rnd() * sp) + (GOODS[k] ? goodsBonus(k, lv) + ((Math.floor(+lv) || 1) >= ORDER_FAC_LV ? ORD_GOODS_MORE : 0) : 0)); };
/* số cây kèm trong đơn: cây rẻ nhiều, cây đắt ít (mul = 1 đơn thường, 2 đơn VIP) */
export const cropQty = (k, rnd, mul = 1) => { const p = CROPS[k].price, [lo, sp] = p <= 13 ? [4, 3] : p <= 75 ? [3, 3] : p <= 400 ? [2, 2] : [1, 2]; return (lo + Math.floor(rnd() * sp)) * mul; };   // 16/12/2026: tăng số trái cây kèm theo
export function ensureOrders(F, now = Date.now()) {
  F.ob = F.ob && typeof F.ob === 'object' ? F.ob : {}; F.ob.s = Math.max(0, Math.floor(+F.ob.s) || 0); F.ob.o = F.ob.o && typeof F.ob.o === 'object' ? F.ob.o : {};
  const SL = orderSlots(F.lv);
  for (let i = 0; i < SL; i++) if (!F.ob.o[i] && !(F.ob.sh && F.ob.sh.slot === i)) { if (F.ob.rc && +F.ob.rc[i] > now) continue; if (F.ob.rc) delete F.ob.rc[i]; F.ob.o[i] = genOrder(F, F.ob.s++); }
  /* 21/12/2026 tối: MỘT LẦN, tính lại tiền các đơn thường ĐANG CHỜ theo mức 1,0–1,3 lần giá các món (đơn đang giao giữ nguyên) */
  if (F.ob.pv !== ORD_PV) { for (let i = 0; i < SL; i++) { const o = F.ob.o[i]; if (o && o.need && !o.vip) o.gold = ordPay(ordSell(o.need), (hash((+o.n || 0) >>> 0, i + 31) % 1000) / 1000); } F.ob.pv = ORD_PV; }
  /* 16/12/2026: MỘT LẦN, đổi các đơn thường ĐANG CHỜ (chưa gửi) còn là kiểu cũ (không kèm cây) sang đơn mới có kèm cây trồng được. Đơn đang trên đường giao (F.ob.sh) và đơn VIP không bị đụng tới. */
  if (F.ob.rv !== 2) { for (let i = 0; i < SL; i++) { const o = F.ob.o[i]; if (o && o.need && !Object.keys(o.need).some(k => CROPS[k])) F.ob.o[i] = genOrder(F, F.ob.s++); } F.ob.rv = 2; }
  /* 18/12/2026 (chủ web): đơn thường ĐANG CHỜ có hàng xưởng mà người chơi CHƯA xây xưởng thì đổi sang đơn mới (đơn đang giao F.ob.sh và đơn VIP giữ nguyên). */
  if ((F.lv || 1) < ORDER_FAC_LV) for (let i = 0; i < SL; i++) { const o = F.ob.o[i]; if (o && o.need && Object.keys(o.need).some(k => GOODS[k])) F.ob.o[i] = genOrder(F, F.ob.s++); }
  /* 20/12/2026 (Taasm): đơn thường ĐANG CHỜ tạo trước khi bỏ Bánh flan (ORDER_SKIP) mà còn đòi món đó thì đổi sang đơn mới */
  for (let i = 0; i < SL; i++) { const o = F.ob.o[i]; if (o && o.need && Object.keys(o.need).some(k => ORDER_SKIP.includes(k))) F.ob.o[i] = genOrder(F, F.ob.s++); }
  ensureVip(F);
  return F.ob;
}
export const shipLeft = (F, now) => (F.ob && F.ob.sh ? Math.max(0, (+F.ob.sh.t || 0) + ORDER_SHIP_MS - now) : 0);
/* 18/12/2026 (chủ web, học Hay Day): BỎ ĐƠN thì ô đơn TRỐNG một lúc rồi mới có đơn mới (chờ 6 phút ở cấp 1, tăng theo cấp tới tối đa 30 phút), không còn giới hạn số lần mỗi ngày. F.ob.rc = { ô: giờ có đơn mới }. */
export const rerollWaitMs = lv => Math.min(30, 6 + Math.floor((Math.floor(+lv) || 1) * 0.4)) * MIN;
export const rerollReady = (F, slot, now) => Math.max(0, ((F.ob && F.ob.rc && +F.ob.rc[slot]) || 0) - now);
export function rerollOrder(F, slot, now) {
  { const j = jailNo(F, now); if (j) return no(j); }
  const B = ensureOrders(F, now), o = B.o[slot]; if (!o) return no('Đơn này không có hoặc đang trên đường giao.');
  const w = rerollWaitMs(F.lv); B.rc = B.rc && typeof B.rc === 'object' ? B.rc : {}; B.rc[slot] = now + w; delete B.o[slot];
  return ok(`🔄 Đã bỏ đơn của ${o.who}, đơn mới sẽ có sau ${Math.round(w / MIN)} phút.`);
}
/* 18/12/2026 (chủ web: "đổi cách phanh khác"): BỎ kiểu trừ kinh nghiệm theo số đơn trong ngày. Phanh lên cấp giờ nằm ở stepXp (tăng kinh nghiệm cần từ cấp 25); giao xong có đơn mới NGAY như Hay Day, chỉ BỎ ĐƠN mới phải chờ. Đơn nào cũng đủ 100% tiền và kinh nghiệm. F.ob.dn = { d: ngày, n: số đơn đã giao } chỉ để hiện. */
export const ordersToday = (F, now) => { const x = F.ob && F.ob.dn; return x && x.d === dayOf(now) ? Math.max(0, Math.floor(+x.n) || 0) : 0; };
export function sendOrder(F, slot, now, rnd = Math.random) {
  { const j = jailNo(F, now); if (j) return no(j); }
  const B = ensureOrders(F, now); if (B.sh && ORDER_SHIP_MS <= 0) settleShip(F, now, rnd);   // đơn đang giao từ trước khi đổi sang giao tức thì thì chốt luôn
  if (B.sh) return no('Đang có một đơn trên đường giao, đợi giao xong rồi gửi tiếp nhé.');
  const o = B.o[slot]; if (!o) return no('Đơn này không có.');
  const lack = Object.entries(o.need).filter(([k, q]) => (F.inv[k] || 0) < q).map(([k, q]) => `${q - (F.inv[k] || 0)} ${(THING[k] || MATS[k] || { n: k }).n}`); if (lack.length) return no('Còn thiếu: ' + lack.join(', ') + '.');
  for (const [k, q] of Object.entries(o.need)) { F.inv[k] -= q; if (F.inv[k] <= 0) delete F.inv[k]; }
  o.xp = orderXpOf(F.lv, o); B.dn = { d: dayOf(now), n: ordersToday(F, now) + 1 }; B.sh = { slot: +slot, t: now, o }; delete B.o[slot];   // kinh nghiệm chốt lúc gửi theo kích cỡ đơn
  if (ORDER_SHIP_MS <= 0) { const sd = settleShip(F, now, rnd); return ok(`📦 Đã giao đơn của ${o.who}: +${fmtN(sd ? sd.gold : o.gold)} xu, +${fmtN(sd ? sd.xp : o.xp)} kinh nghiệm${sd && sd.x2o ? ' (🎟️ thẻ x2 đơn hàng: gấp đôi!)' : ''}${sd && sd.seal ? ', nhặt được 🏅 Ấn Thương Hội' : ''}!`, sd || {}); }
  return ok(`📦 Đã gửi đơn của ${o.who}, ${Math.round(ORDER_SHIP_MS / MIN)} phút nữa sẽ giao xong (+${fmtN(o.gold)} xu, +${fmtN(o.xp)} kinh nghiệm).`);
}
/* ---- ĐƠN VIP mỗi ngày (giờ Việt Nam, giống nhau cho mọi người): cần NHIỀU nguyên liệu (4 loại × 6) + VIP_GEMS 💠 Ngọc Thần Nông (rơi cực hiếm), thưởng RẤT LỚN. Mỗi ngày chỉ gửi được một lần, cũng đi qua ống 30 phút. Ngọc giữ qua các ngày nên phải tích rất lâu. ---- */
export const VIP_MATS = 5, VIP_QTY = 10, VIP_SHIP_MS = 24 * HOUR;   // 15/12/2026: tăng nguyên liệu thường từ 4 loại × 6 (24 món) lên 5 loại × 10 (50 món)   // đơn VIP có ống giao riêng 24 giờ (không chặn ống 30 phút của đơn thường)
export const vipLeft = (F, now) => (F.ob && F.ob.vs ? Math.max(0, (+F.ob.vs.t || 0) + VIP_SHIP_MS - now) : 0);
export const lvStep = lv => (lv >= SLOW_FROM ? stepXp(lv) : (2 * lv - 1) * 20);
/* thưởng theo ĐỘ HIẾM của các vật phẩm đặc biệt trong đơn: hệ số = tổng độ hiếm / 2,5 (cặp Ngọc + Trứng Phượng Hoàng ≈ ×1; Ấn + Hoàng Gia ≈ ×2,7; Tim Rồng + Ấn ≈ ×5). need có thể là đơn (need) hoặc số hệ số. */
export const vipMult = need => Math.round(Object.keys(need || {}).reduce((s, k) => s + (VIPS[k] ? VIPS[k].w : 0), 0) / 2.5 * 100) / 100 || 1;
/* 15/12/2026 (chốt lại): tiền = (30.000 + 1.500×cấp) × hệ số hiếm: luôn ≥ 1,5 lần giá tham khảo của các vật phẩm trong đơn nên làm đơn VIP có lời hơn bán vật phẩm; kinh nghiệm = 3 bậc cấp hiện tại cho đơn dễ nhất (×1), tăng chậm hơn theo độ hiếm (đơn ×5 ≈ 9 bậc cấp) để người có Tim Rồng không nhảy cấp quá mạnh */
/* 17/12/2026 (chủ web chốt): KINH NGHIỆM VÀ TIỀN ĐƠN VIP TƯƠNG ỨNG VỚI SỐ LƯỢNG HÀNG, và KHÔNG ĐỔI THEO CẤP.
   Kinh nghiệm = 35 × số nguyên liệu + 50 × điểm cây (mỗi cây × trọng số theo giá: ≤13 xu 1, ≤75 1,5, ≤400 2,5, đắt hơn 4) + 1.200 × độ hiếm các vật phẩm VIP (Ngọc 1, Phượng Hoàng 1,5, Hoàng Gia 2,2, Ấn 4,5, Hươu 6, Rồng 8).
   Tiền = đúng tổng giá trị hàng trong đơn (vật phẩm VIP + nguyên liệu + cây, hệ số 1). Đơn bậc 1 ≈ 9.200 kn / 13.700 xu; bậc 6 ≈ 29.000 kn / 88.000 xu. */
export const VIP_XP_PER = { mat: 35, crop: 50, vip: 1200 }, VIP_GOLD_X = 1;
const cropPt = k => { const p = CROPS[k].price; return p <= 13 ? 1 : p <= 75 ? 1.5 : p <= 400 ? 2.5 : 4; };
export const vipXp = need => { let m = 0, c = 0, v = 0; for (const [k, q] of Object.entries(need || {})) { const n = +q || 0; if (MATS[k]) m += n; else if (CROPS[k]) c += n * cropPt(k); else if (VIPS[k]) v += VIPS[k].w * n; } return Math.round((VIP_XP_PER.mat * m + VIP_XP_PER.crop * c + VIP_XP_PER.vip * v) / 50) * 50; };
/* 20/12/2026 (Taasm, chủ web "hợp lý thì sửa"): thưởng xu đơn VIP thấp hơn cả giá trị hàng phải nộp vì nguyên liệu vẫn tính giá rất cũ (MATS_P0 8–11 xu). Nay tính nguyên liệu theo GIÁ HIỆN TẠI và cả đơn × VIP_PAY_X vì phải chờ giao 24 giờ (bậc 1: 14.400 → 24.300 xu). Đơn đang giao giữ số xu cũ. */
export const VIP_PAY_X = 1.2;
export const vipGold = need => { let g = 0; for (const [k, q] of Object.entries(need || {})) { const n = +q || 0; if (VIPS[k]) g += VIP_GOLD_X * VIPS[k].price * n; else if (MATS[k]) g += MATS[k].price * n; else if (CROPS[k]) g += CROPS[k].price * n; } return Math.round(g * VIP_PAY_X / 100) * 100; };
export const vipReward = (lv, need) => { const n = need && Object.keys(need).length ? need : vipOrder(0, 0).need, m = vipMult(n); return { gold: vipGold(n), xp: vipXp(n), m }; };   // không truyền need: tính cho đơn bậc 1
/* 17/12/2026 (chủ web): ĐƠN VIP ĐI THEO THỨ TỰ 1, 2, 3, 4, 5, 6 (từ dễ đến khó), hết 6 thì quay lại 1. Số đơn đã giao = F.ob.vi, đơn thứ n+1 dùng bậc (n mod 6). Mỗi bậc cố định 2 loại vật phẩm VIP (nguyên liệu và cây vẫn ngẫu nhiên theo từng người). */
export const VIP_TIERS = [['gem', 'phoenix'], ['gem', 'royal'], ['phoenix', 'jade'], ['royal', 'heart'], ['seal', 'jade'], ['seal', 'heart']];   /* 20/12/2026 (chủ web): 6 món hiếm mỗi món đúng 2 lần, Ấn Thương Hội ở 2 đơn cuối; trước gem/phoenix 3 lần, Bình sứ, Ngọc hươu 1 lần. Đơn VIP đang chờ giữ nguyên */
export const vipTier = n => ((Math.floor(+n) || 0) % VIP_TIERS.length + VIP_TIERS.length) % VIP_TIERS.length;
/* 17/12/2026 (chủ web): MỌI NGƯỜI CÙNG BẬC THÌ ĐƠN VIP GIỐNG HỆT NHAU (cùng vật phẩm VIP, cùng nguyên liệu, cùng cây, cùng số lượng), đồ nhỏ cho NHIỀU: cả 6 loại nguyên liệu mỗi loại q cái (17/12: tăng gấp đôi lên 20/25/30/36/44/52 = 120/150/180/216/264/312) + 2 loại cây. */
export const VIP_FIXED = [   // 18/12/2026: đơn VIP dùng các cây còn lại, số lượng tăng dần theo bậc
  { mat: 20, crops: { pumpkin: 20, potato: 10 } },
  { mat: 25, crops: { potato: 18, grape: 8 } },
  { mat: 30, crops: { grape: 16, orange: 8 } },
  { mat: 36, crops: { potato: 24, grape: 12 } },
  { mat: 44, crops: { orange: 20, grape: 14 } },
  { mat: 52, crops: { orange: 24, grape: 18 } },
];
export function vipOrder(d, tier) {
  if (tier != null) {   // đơn cố định theo bậc: giống nhau với mọi người
    const i = vipTier(tier), fx = VIP_FIXED[i], need = {};
    for (const k of MAT_KEYS) need[k] = fx.mat; for (const k of VIP_TIERS[i]) need[k] = 1; for (const [k, q] of Object.entries(fx.crops)) need[k] = q;
    const prem = VIP_TIERS[i].some(k => VIPS[k].tier === 2); return { who: prem ? 'Đại thương gia' : 'Thương gia bí ẩn', need, vip: 1, prem, tr: i + 1, tv: VIP_TV };
  }
  let x = (Math.imul((d >>> 0) + 77, 2246822519) >>> 0) || 1; const rnd = () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296, ks = MAT_KEYS.slice();
  for (let j = ks.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)); [ks[j], ks[k]] = [ks[k], ks[j]]; }
  const need = {}; ks.slice(0, VIP_MATS).forEach(k => { need[k] = VIP_QTY; });
  const bs = VIP_BASIC.slice(); for (let j = bs.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)); [bs[j], bs[k]] = [bs[k], bs[j]]; }
  let prem = rnd() < 0.25; if (tier != null) { const t = VIP_TIERS[vipTier(tier)]; t.forEach(k => { need[k] = 1; }); prem = t.some(k => VIPS[k].tier === 2); } else { need[bs[0]] = 1; need[prem ? VIP_PREM[Math.floor(rnd() * VIP_PREM.length)] : bs[1]] = 1; }   // mỗi ngày cần 2 LOẠI vật phẩm đặc biệt (mỗi loại 1); 25% là đơn đặc biệt có 1 loại cực hiếm (hươu/rồng) nên thưởng cao hơn nhiều
  const cs = Object.keys(CROPS).filter(k => !CROPS[k].tet); for (let j = cs.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)); [cs[j], cs[k]] = [cs[k], cs[j]]; }
  cs.slice(0, 2).forEach(k => { need[k] = cropQty(k, rnd, 2); });   // đơn VIP kèm 2 loại cây, KỂ CẢ cây vượt cấp (phải mua ở Chợ)
  return { who: prem ? 'Đại thương gia' : 'Thương gia bí ẩn', need, vip: 1, prem };
}
/* đơn VIP hiện tại của mỗi người (F.ob.vo) NẰM MÃI cho tới khi được gửi và giao xong, không đổi theo ngày hay tuần; giao xong (24 giờ) mới tạo đơn VIP mới (F.ob.vi đếm số đơn đã giao) */
const vipSeed = (F, n) => hash((F.id ? String(F.id) : String(F.name || 'a')).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 11), n + 5) >>> 0;
export const genVip = (F, n) => vipOrder(vipSeed(F, n), n);   // bậc theo số đơn VIP đã giao
export const VIP_TV = 2;   /* 20/12/2026 (chủ web "đổi đơn vip hiện chưa giao luôn đi, đang giao thì thôi"): đơn VIP đang chờ (chưa gửi) tạo theo bảng VIP_TIERS cũ thì đổi sang bảng mới, cùng bậc; đơn đang giao (B.vs) giữ nguyên */
export function ensureVip(F) { const B = F.ob; if (B && (!B.vo || !B.vo.tr || +B.vo.tv !== VIP_TV) && !B.vs) B.vo = genVip(F, Math.max(0, Math.floor(+B.vi) || 0)); return B; }   // đơn VIP kiểu cũ (ngẫu nhiên, chưa có bậc) đang chờ thì đổi một lần sang đơn cố định theo bậc
export const vipHave = (F, o) => Object.entries(o.need).every(([k, q]) => (F.inv[k] || 0) >= q);
/* 21/12/2026 (chủ web "VIP 1 xong được làm nhiều lần, xong 6 đơn thì trở lại đơn 1 được, nhưng mỗi lần trở lại phải thanh toán 100.000"): gửi đơn VIP BẬC 1 của vòng thứ 2 trở đi (F.ob.vi ≥ 6, chia hết cho 6) phải trả thêm VIP_LOOP_FEE xu */
export const VIP_LOOP_FEE = 100000;
/* 21/12/2026 tối (chủ web): đất cấp 4 gấp 1,5 chỉ số cũ, cấp 5 gấp 2 (SOIL_CUT/SOIL_MORE ở trên). VIP: "vip vòng 2 tăng thêm 10% quà, mỗi lần tăng số vòng tăng 10% quà": vòng thứ n (mỗi vòng 6 đơn) nhân thưởng xu và kinh nghiệm ×(1 + 10% × (n − 1)) */
export const VIP_ROUND_UP = [0, 0.1, 0.3, 0.6, 1];   // 26/12/2026 (chủ web): chạy lại lần 1 +10%, lần 2 +30%, lần 3 +60%, lần 4 trở đi +100%
export const vipRound = F => Math.floor((Math.floor(+((F && F.ob && F.ob.vi) || 0)) || 0) / 6) + 1;
export const vipRoundMul = F => 1 + VIP_ROUND_UP[Math.min(VIP_ROUND_UP.length - 1, vipRound(F) - 1)];
export const vipRewardF = (F, need) => { const r = vipReward(F.lv, need), k = vipRoundMul(F); return { ...r, gold: Math.round(r.gold * k), xp: Math.round(r.xp * k), k }; };
export const vipLoopFee = F => { const i = Math.floor(+((F && F.ob && F.ob.vi) || 0)) || 0; return i >= 6 && i % 6 === 0 ? VIP_LOOP_FEE : 0; };
export function sendVip(F, now) {
  { const j = jailNo(F, now); if (j) return no(j); }
  const B = ensureOrders(F, now); if (B.vs) return no(`Đơn VIP trước vẫn đang trên đường giao, còn ${Math.ceil(vipLeft(F, now) / HOUR)} giờ nữa shipper mới giao xong.`);
  if (vip2Left(F, now) > 0) return no(`Đơn VIP 2 đang trên đường giao (còn ${Math.ceil(vip2Left(F, now) / HOUR)} giờ). Đơn VIP và Đơn VIP 2 không giao song song được, đợi giao xong nhé.`);   /* 21/12/2026 (chủ web "đang giao vip 1 không được giao vip 2, 2 đơn đó không được song song") */
  const o = B.vo; if (!o) return no('Chưa có đơn VIP nào.');
  const lack = Object.entries(o.need).filter(([k, q]) => (F.inv[k] || 0) < q).map(([k, q]) => `${q - (F.inv[k] || 0)} ${THING[k].n}`);
  if (lack.length) return no('Còn thiếu: ' + lack.join(', ') + '.');
  const fee = vipLoopFee(F); if (fee && (F.gold || 0) < fee) return no(`Bắt đầu vòng Đơn VIP mới (quay lại bậc 1) cần trả ${fmtN(fee)} xu, bạn chưa đủ xu.`);
  if (fee) F.gold -= fee;
  for (const [k, q] of Object.entries(o.need)) { F.inv[k] -= q; if (F.inv[k] <= 0) delete F.inv[k]; }
  const r = vipRewardF(F, o.need); B.vs = { t: now, o: { who: o.who, vip: 1, gold: r.gold, xp: r.xp } }; B.vo = null;   // đơn đang giao; đơn VIP mới chỉ có sau khi giao xong
  return ok(`👑 Đã gửi ĐƠN VIP (độ hiếm ×${String(r.m).replace('.', ',')})${r.k > 1 ? `, vòng ${vipRound(F)} thưởng +${Math.round((r.k - 1) * 100)}%` : ''}${fee ? `, trả ${fmtN(fee)} xu mở vòng mới` : ''}! Shipper cần 24 giờ để giao xong: +${fmtN(r.gold)} xu, +${fmtN(r.xp)} kinh nghiệm.`);
}
/* gọi liên tục (khi mở game, mỗi giây): hết 30 phút thì giao hàng, trả thưởng và tạo đơn mới. Trả { gold, xp, who } hoặc null */
export function settleShip(F, now, rnd = Math.random) {
  if (!F.ob || !F.ob.sh) return null; const sh = F.ob.sh; if (now < (+sh.t || 0) + ORDER_SHIP_MS) return null;
  const o = sh.o || {}, x2o = !!F.x2o, gold = Math.max(0, Math.floor(+o.gold) || 0) * (x2o ? 2 : 1), xp = (o.xp != null ? Math.max(0, Math.floor(+o.xp) || 0) : orderXp(F.lv)) * (x2o ? 2 : 1); if (x2o) delete F.x2o;   /* 20/12/2026: Thẻ x2 đơn hàng */
  F.gold += gold; F.earn = (F.earn || 0) + gold; clampGold(F); addXp(F, xp); F.ob.sh = null; F.ob.o = F.ob.o || {};
  F.ob.o[sh.slot] = genOrder(F, F.ob.s++); F.ob.d = (F.ob.d || 0) + 1;
  const seal = rnd() < SEAL_RATE; if (seal) F.inv.seal = (F.inv.seal || 0) + 1;
  return { gold, xp, who: o.who || 'khách', vip: false, seal, x2o };
}
/* 18/12/2026 (chủ web): ĐƠN VIP 2 = chuỗi 6 bậc, mỗi bậc cần 1 NGỌC VIP 2 riêng + nguyên liệu hiếm + quả cây phụ; gửi đi giao trong VIP2_SHIP_MS, giao xong lên bậc kế (hết bậc 6 quay lại bậc 1). F.ob.v2 = { i: bậc tiếp theo 0..5, n: số đơn đã giao, s: { t, gold, xp, i } đang giao }. Mở từ Cấp VIP2_LV. */
export const VIP2_NEED = 6, VIP2_SHIP_MS = 24 * HOUR;   /* chủ web: Đơn VIP 2 chỉ mở và hiện khi đã giao xong 6 đơn VIP (F.ob.vn) */
export const VIP2_FEE = 1000000;   /* chủ web: mở Đơn VIP 2 cần giao xong hết VIP 1 (6 đơn) VÀ trả 1.000.000 xu (một lần, F.ob.v2u = 1) */
export const vip2Ready = F => ((F.ob && +F.ob.vn) || 0) >= VIP2_NEED, vip2Open = F => vip2Ready(F) && !!(F.ob && F.ob.v2u);
export function unlockVip2(F, now) {
  { const j = jailNo(F, now); if (j) return no(j); } if (!vip2Ready(F)) return no(`Cần giao xong ${VIP2_NEED} đơn VIP trước.`); const B = ensureOrders(F, now); if (B.v2u) return no('Bạn đã mở Đơn VIP 2 rồi.');
  if ((F.gold || 0) < VIP2_FEE) return no(`Cần ${fmtN(VIP2_FEE)} xu để mở Đơn VIP 2.`); F.gold -= VIP2_FEE; B.v2u = 1;
  return ok(`💎 Đã mở ĐƠN VIP 2 (−${fmtN(VIP2_FEE)} xu)! Trồng cây phụ để tìm ngọc.`, { news: [`💎 ${F.name} đã mở ĐƠN VIP 2!`] });
}
const V2_PAIR = [['bellpepper', 'chiliex'], ['bellpepper', 'chiliex'], ['ginger', 'gingeroil'], ['ginger', 'gingeroil'], ['yam', 'yamflour'], ['yam', 'yamflour']];
export function vip2Order(i) { i = ((Math.floor(+i) || 0) % 6 + 6) % 6; const [c, m] = V2_PAIR[i], need = { [VIP2_KEYS[i]]: 1, [m]: 6 + 2 * (i % 2), [c]: [10, 12, 6, 7, 5, 6][i] }; return { i, need, gold: [160000, 210000, 280000, 350000, 420000, 560000][i], xp: [22000, 30000, 45000, 57000, 72000, 90000][i] }; }   /* 21/12/2026 (chủ web "tăng thưởng của đơn VIP 2 lên"): trước 60k–240k xu (cả chuỗi 810k, chỉ 0,76–0,87 × giá trị đồ nộp, chưa đủ bù phí mở 1 triệu) → ~2 × giá trị đồ nộp, cả chuỗi 1.980.000 xu; kinh nghiệm × 1,5 (cả chuỗi 316.000) */
export const vip2Of = F => { const B = F.ob || {}; return B.v2 && typeof B.v2 === 'object' ? B.v2 : { i: 0, n: 0 }; };
export const vip2Left = (F, now) => { const v = vip2Of(F); return v.s ? Math.max(0, (+v.s.t || 0) + VIP2_SHIP_MS - now) : 0; };
export function sendVip2(F, now) {
  { const j = jailNo(F, now); if (j) return no(j); } if (!vip2Open(F)) return no(`Đơn VIP 2 mở khi bạn đã giao xong ${VIP2_NEED} đơn VIP và trả ${fmtN(VIP2_FEE)} xu.`);
  const B = ensureOrders(F, now), v = vip2Of(F); if (v.s) return no(`Đơn VIP 2 trước còn ${Math.ceil(vip2Left(F, now) / HOUR)} giờ nữa mới giao xong.`);
  if (B.vs && vipLeft(F, now) > 0) return no(`Đơn VIP đang trên đường giao (còn ${Math.ceil(vipLeft(F, now) / HOUR)} giờ). Đơn VIP và Đơn VIP 2 không giao song song được, đợi giao xong nhé.`);   /* 21/12/2026: không song song */
  const o = vip2Order(v.i), lack = Object.entries(o.need).filter(([k, q]) => (F.inv[k] || 0) < q).map(([k, q]) => `${q - (F.inv[k] || 0)} ${THING[k].n}`); if (lack.length) return no('Còn thiếu: ' + lack.join(', ') + '.');
  for (const [k, q] of Object.entries(o.need)) { F.inv[k] -= q; if (F.inv[k] <= 0) delete F.inv[k]; }
  B.v2 = { ...v, s: { t: now, gold: o.gold, xp: o.xp, i: o.i } }; return ok(`💎 Đã gửi ĐƠN VIP 2 bậc ${o.i + 1}/6! Shipper cần 24 giờ: +${fmtN(o.gold)} xu, +${fmtN(o.xp)} kinh nghiệm.`, { news: [`💎 ${F.name} gửi ĐƠN VIP 2 bậc ${o.i + 1} (${THING[VIP2_KEYS[o.i]].e} ${THING[VIP2_KEYS[o.i]].n})!`] });
}
export function settleVip2(F, now) {
  const v = vip2Of(F); if (!v.s || now < (+v.s.t || 0) + VIP2_SHIP_MS) return null; const i = Math.floor(+v.s.i) || 0, nw = vip2Order(i), gold = Math.max(0, Math.floor(+v.s.gold) || 0, nw.gold), xp = Math.max(0, Math.floor(+v.s.xp) || 0, nw.xp);   /* 21/12/2026: đơn đang giao trước lúc tăng thưởng cũng nhận mức mới */
  F.gold += gold; F.earn = (F.earn || 0) + gold; clampGold(F); addXp(F, xp); F.ob.v2 = { i: (i + 1) % 6, n: (v.n || 0) + 1 };   /* v2u (đã trả phí mở) nằm ở F.ob.v2u nên không mất */ return { gold, xp, i };
}
export function settleVip(F, now) {
  if (!F.ob || !F.ob.vs) return null; const vs = F.ob.vs; if (now < (+vs.t || 0) + VIP_SHIP_MS) return null;
  const o = vs.o || {}, gold = Math.max(0, Math.floor(+o.gold) || 0), xp = Math.max(0, Math.floor(+o.xp) || 0);
  F.gold += gold; F.earn = (F.earn || 0) + gold; clampGold(F); addXp(F, xp); F.ob.vs = null; F.ob.vn = (F.ob.vn || 0) + 1; F.ob.vi = (Math.floor(+F.ob.vi) || 0) + 1; F.ob.vo = genVip(F, F.ob.vi);
  return { gold, xp, who: o.who || 'Thương gia', vip: true };
}
export function giftPay(F, now, rank) {
  const d = dayOf(now); if (F.g7 === d) return no('Hôm nay bạn đã nhận quà rồi.');
  F.g7 = d; F.gp = { d, k: '', r: Math.floor(+rank) >= 1 ? Math.min(GIFT_SLOTS, Math.floor(+rank)) : giftTier(F, d) };
  // phần thưởng NGẪU NHIÊN, không xếp theo thứ tự bấm (rank chỉ dùng cho test)
  return ok('🎁 Bạn trúng một hộp quà! Bấm vào hộp để mở xem bên trong là gì.', { box: 1 });
}
/* 18/12/2026 (chủ web: "sáng người chơi bấm vào nhận được gì thì ghi rõ trên tin làng"): tin làng liệt kê đủ mọi thứ trong hộp đã mở */
export function giftNewsText(F) {
  const g = F.gp || {}, P = PRIZES[g.k] || PRIZES.gold, L = [];
  if (g.k === 'gold') L.push(`💰 ${fmN(g.gg || 0)} xu tiền mặt`); else if (g.k === 'clown') L.push(`🤡 Mũi hề + ${fmN(g.gg || 0)} xu`); else if (g.k === 'gear' && g.g && GEAR[g.g]) L.push(`🎒 ${GEAR[g.g].e} ${GEAR[g.g].n}`); else L.push(`${P.e} ${P.n}`);
  if (g.lx) L.push(`🧧 ${fmN(g.lx)} xu lì xì`); const bo = g.bo || {}; if (bo.cart) L.push(`🛺 ${bo.cart} xe rùa`); if (bo.boost) L.push(`⚡ ${bo.boost} phân siêu tốc`); if (g.sd && CROPS[g.sd]) L.push(`🌱 hạt ${CROPS[g.sd].e} ${CROPS[g.sd].n}`);
  const gr = giftGrade(g.r); return `🎁 ${F.name} mở quà sáng${gr ? ' ' + GIFT_GRADES[gr - 1].e + ' cấp ' + gr + '/' + GIFT_SLOTS : ''}: ${L.join(' + ')}`;
}
export function giftOpenBox(F, now, rnd = Math.random) {
  const g = gpOn(F, now); if (!g || F.g7 !== dayOf(now)) return no('Bạn chưa có hộp quà nào để mở.'); if (g.k) return no('Hộp quà hôm nay bạn đã mở rồi.');
  let k = giftPrize(rnd), extra = '';
  if (k === 'gear') { const keys = Object.keys(GEAR).filter(x => !GEAR[x].manual && !GEAR[x].gift && gxn(F, x) < GEAR_MAX); if (!keys.length) k = 'gold'; else { const gk = keys[Math.floor(rnd() * keys.length)]; F.inv[GEAR_PFX + gk] = gxn(F, gk) + 1; g.g = gk; extra = ` ${GEAR[gk].e} ${GEAR[gk].n}`; } }
  g.k = k;
  if (k === 'gold') { const gg = giftGoldOf(g.r, F.lv); g.gg = gg; F.gold += gg; clampGold(F); extra += ` +${fmN(gg)} xu`; }
  else if (k === 'pill') g.dx = 2;
  else if (k === 'tp') g.tp = 3;
  else if (k === 'fp') g.fp = 1;
  else if (k === 'banana') g.bn = now + GP_BANANA_MS;
  else if (k === 'muzzle') { if (gxn(F, 'muzzle') >= GEAR_MAX) { k = 'gold'; g.k = k; const gg = giftGoldOf(g.r, F.lv); g.gg = gg; F.gold += gg; clampGold(F); extra += ` (đã đủ ${GEAR_MAX} rọ mõm nên đổi thành tiền mặt) +${fmN(gg)} xu`; } else F.inv[GEAR_PFX + 'muzzle'] = gxn(F, 'muzzle') + 1; }
  else if (k === 'clown') { const gg = giftClownOf(F.lv); g.gg = gg; F.gold += gg; clampGold(F); extra += ` +${fmN(gg)} xu an ủi`; }
  { const lx = giftLxOf(F.lv); g.lx = lx; F.gold += lx; clampGold(F); extra += ` + 🧧 ${fmN(lx)} xu lì xì`; }
  { const bn = giftBonusOf(g.r, F.lv); if (bn.cart) F.inv[ITEM_PFX + 'cart'] = (F.inv[ITEM_PFX + 'cart'] || 0) + bn.cart; if (bn.boost) { F.fz = F.fz || {}; F.fz.boost = Math.min(FERT_MAX, (F.fz.boost || 0) + bn.boost); } g.bo = bn; extra += ` + ${bn.cart ? '🛺 ' + bn.cart + ' xe rùa, ' : ''}⚡ ${bn.boost} phân siêu tốc (thưởng kèm)`; }
  const sd = giveRareSeed(F, rnd, giftGrade(g.r)); if (sd) { g.sd = sd; extra += ` + 🌱 hạt giống ${CROPS[sd].e} ${CROPS[sd].n}${seedLvNote(F, sd)}`; }   // hộp quà tặng kèm 1 hạt giống cây mới (mọi loại, phải đủ cấp mới trồng được)
  const P = PRIZES[k]; return ok(`🎉 Mở hộp ${giftGradeText(g.r) || 'quà'}: ${P.e} ${P.n}${extra}! ${P.d}.`, { prize: k, seed: sd });
}

/* ======== chỗ tiêu xu cho người giàu ======== */
export const SKINS = [{ n: 'Gỗ', e: '🪵', cost: 0 }, { n: 'Đồng', e: '🥉', cost: 10000 }, { n: 'Bạc', e: '🥈', cost: 100000 }, { n: 'Vàng', e: '🥇', cost: 1000000 }, { n: 'Kim cương', e: '💎', cost: 10000000 }];
export const DECOR = { tree: { n: 'Cây cảnh', e: '🌳', cost: 5000 }, fountain: { n: 'Đài phun nước', e: '⛲', cost: 50000 }, statue: { n: 'Tượng đài', e: '🗿', cost: 500000 }, castle: { n: 'Lâu đài', e: '🏰', cost: 5000000 } };
export const LV_TITLES = [{ lv: 30, n: 'Lão nông', e: '🌾' }, { lv: 35, n: 'Nông thần', e: '🔱' }, { lv: 40, n: 'Phú nông', e: '🏵️' }, { lv: 45, n: 'Vua vườn', e: '👑' }, { lv: 50, n: 'Huyền thoại làng', e: '🌟' }];   // 18/12/2026: danh hiệu THEO CẤP (mốc 30 và 35), hiện trước tên ở bảng xếp hạng, không cần mua
export const lvTitle = lv => { let r = null; for (const T of LV_TITLES) if ((Math.floor(+lv) || 0) >= T.lv) r = T; return r; };
export const TITLES = [{ n: 'Địa chủ', e: '🌾', cost: 20000 }, { n: 'Đại gia', e: '💰', cost: 200000 }, { n: 'Tỷ phú', e: '🤑', cost: 2000000 }, { n: 'Thiên hạ đệ nhất giàu', e: '👑', cost: 20000000 }];
export const UPS = {
  dog: { hidden: true, n: 'Chó săn', e: '🐕‍🦺', d: 'Nâng chó vượt cấp 5 thường (tối đa 50%): tỉ lệ cắn 75%/82%/90% và tiền phạt kẻ trộm ×1,5/×2/×3. Chó săn bị trộm được bằng Rọ chó săn I/II/III.', lv: [{ cost: 20000, bite: 0.75, fine: 1.5 }, { cost: 100000, bite: 0.82, fine: 2 }, { cost: 500000, bite: 0.9, fine: 3 }] },
  sprout: { n: 'Chó cày (giục cây)', e: '🦮', d: 'Chó làm ruộng: RÚT NGẮN thời gian trồng của cây gieo từ giờ (mọi cây trừ cà rốt): cấp I −5%, cấp II −10%, cấp III −15%, cộng thêm với tượng Thần Nông và tưới nước (thời gian tối thiểu còn 30%). Cây đang trồng giữ nguyên. Không cắn kẻ trộm, mỗi vườn một con. CÓ THỂ BỊ TRỘM bằng rọ riêng (Rọ chó lùa) cấp tương ứng (vào Kho chó kẻ trộm, về chùa sau 7 ngày nếu không nuôi/rao).', lv: [{ cost: 50000, cut: 0.05 }, { cost: 250000, cut: 0.1 }, { cost: 1250000, cut: 0.15 }]   /* 17/12/2026 (chủ web: tăng giá loại chó thứ 3): ×2,5 so với 20k/100k/500k */ },
  herd: { n: 'Chó lùa (chăn gia cầm, gia súc)', e: '🐕‍🦺', d: 'Chó chăn nuôi: RÚT NGẮN thời gian đẻ của mọi chuồng (gà, vịt, heo, bò, hươu, rồng): cấp I −10%, cấp II −20%, cấp III −30% thời gian ra sản phẩm. Không cắn kẻ trộm (chó giữ nhà lo việc đó). Mỗi vườn một con, nâng cấp bằng xu. CÓ THỂ BỊ TRỘM bằng rọ riêng cấp tương ứng (vào Kho chó kẻ trộm, về chùa sau 7 ngày nếu không nuôi/rao).', lv: [{ cost: 20000, cut: 0.1 }, { cost: 100000, cut: 0.2 }, { cost: 500000, cut: 0.3 }] },
  tough: { n: 'Tường rào kiên cố', e: '🧱', cost: 50000, d: 'Rào tre dựng lên giữ vườn lâu GẤP 3 lần' },
  cam: { n: 'Camera an ninh', e: '🎥', cost: 200000, d: 'Mọi kẻ trộm/phá vườn bạn đều bị chụp mặt và phạt thêm ngay, không cần bắt quả tang' },
  trapx: { n: 'Bẫy cỡ lớn', e: '🪤', cost: 30000, d: 'Bẫy kẹp sập 80% (bẫy thường 20% đến 50% tuỳ cấp) và phạt gấp đôi' },
};
/* 17/12/2026 (chủ web): MỖI LOẠI CHÓ có RỌ BẮT RIÊNG: Chó lùa (herd) và Chó cày (sprout), mỗi loại 3 rọ theo cấp I/II/III, rọ cấp N bắt được chó cấp N trở xuống của đúng loại đó. Giá rọ = 2 × tổng tiền đã nâng cấp con chó cấp đó (gấp đôi giá trị, như các rọ chó giữ nhà). */
export const TYTOOL = { herd: 'Rọ chó lùa', sprout: 'Rọ chó cày' };
export const tyToolKey = (ty, lv) => ty + 'tool' + Math.max(1, Math.min(3, lv));
for (const ty of ['herd', 'sprout']) { let acc = 0; for (let l = 1; l <= 3; l++) { acc += UPS[ty].lv[l - 1].cost; const k = tyToolKey(ty, l); GEAR[k] = { n: `${TYTOOL[ty]} ${['I', 'II', 'III'][l - 1]}`, e: '🥅', price: 2 * acc, manual: true, tier: 5 + l, ty, tl: l, d: `DÙNG TAY: chọn 🐕 Trộm chó ở vườn người khác để bắt ${UPS[ty].n.split(' (')[0]} cấp ${['I', 'II', 'III'][l - 1]} (và cấp thấp hơn) của đúng loại này. Giá gấp đôi giá trị con chó. Mất 1 cái mỗi lần.` }; THING[GEAR_PFX + k] = { n: GEAR[k].n, e: GEAR[k].e, price: GEAR[k].price, noNpc: true, gear: k, hint: 'dùng tay khi đi trộm chó' }; } }
export const tyToolFor = (M, ty, lv) => { for (let t = Math.max(1, lv); t <= 3; t++) { const k = tyToolKey(ty, t); if (gxn(M, k) > 0) return k; } return ''; };

export const upLv = (F, k) => (F.up && F.up[k]) || 0;
/* 17/12/2026 (chủ web): CHÓ LÙA rút ngắn thời gian đẻ của chuồng: penEvery = D.every × (1 − cắt) */
export const sproutCut = (F, c) => { const l = upLv(F, 'sprout'); return l > 0 && UPS.sprout.lv[l - 1] && c !== 'carrot' ? UPS.sprout.lv[l - 1].cut : 0; };   // chó cày: giảm thời gian trồng cây
export const herdCut = F => { const l = upLv(F, 'herd'); return l > 0 && UPS.herd.lv[l - 1] ? UPS.herd.lv[l - 1].cut : 0; };
export const penEvery = (F, D) => D.every * (1 - herdCut(F));
export const CARD_PRICE = 2000, CARD_MAX = 5;
export const LOA_COST = 2000, LOA_MAX = 80, LOA_GAP = 30000, BOUNTY_MIN = 100, WORKER_DAY = 3000, WORKER_MAX_DAYS = 7, MK_MAX_PRICE = 1000000;
const cleanText = (t, max) => String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const spend = (F, c) => { if (F.gold < c) return false; F.gold -= c; return true; };
/* ---- NGÂN HÀNG (18/12/2026, chủ web): GỬI / RÚT xu. Tiền trong ngân hàng (F.bk) KHÔNG tính vào bảng xếp hạng (rank.w chỉ lấy F.gold) và không bị rớt khi đi trộm (mọi tiền phạt/ngã chỉ trừ vào ví F.gold); muốn tiêu (mua ở Chợ, Cửa hàng...) phải rút ra ví trước.
   VAY NẶNG LÃI CÓ HẠN TRẢ: người chơi CHỌN thời hạn (LOAN_TERMS); hạn càng ngắn lãi càng ít, càng dài lãi càng nhiều. Lãi chốt ngay lúc vay: F.ln = { p: gốc, d: tổng nợ còn lại (gốc + lãi), u: giờ hết hạn, tm: số giờ hạn }. Trả được bất cứ lúc nào (trả dần cũng được). HẾT HẠN mà còn nợ thì NGÂN HÀNG TỊCH THU: trừ sạch xu trong ngân hàng rồi trong ví về 0, và từ đó mọi xu có thêm (kể cả gửi vào) cũng bị tịch thu cho tới khi trả đủ số nợ còn thiếu. Mỗi lần chỉ vay khi hết nợ cũ. ---- */
export const LOAN_TERMS = [{ h: 1, rate: 0.10 }, { h: 3, rate: 0.30 }, { h: 6, rate: 0.60 }, { h: 12, rate: 1.20 }, { h: 24, rate: 2.40 }], BANK_LOAN_PER_LV = 1000;   // LÃI VAY 10% MỖI GIỜ của hạn đã chọn (chủ web 18/12): 1 giờ +10%, 3 giờ +30%, 6 giờ +60%, 12 giờ +120%, 24 giờ +240% số gốc
export const loanTerm = h => LOAN_TERMS.find(x => x.h === Math.floor(+h)) || null;
export const loanInterest = (a, h) => { const T = loanTerm(h); return T ? Math.floor(a * T.rate) : 0; };
export const LOAN_LV = 5;   // 17/12/2026 (chủ web): từ cấp 5 mới được vay ngân hàng; ai đang nợ thì vẫn trả bình thường
export const loanCap = F => { const lv = Math.max(1, Math.floor(+(F && F.lv) || 1)); if (lv < LOAN_LV) return 0; const c = Math.round(BANK_LOAN_PER_LV * lv * (1 + lv / 10) / 100) * 100; return F && F.earn !== undefined ? Math.min(c, Math.max(0, Math.floor(+F.earn) || 0)) : c; };   /* 17/12/2026: không vay quá tổng xu tự làm ra (chặn tài khoản mới vay rồi bỏ) */
   // hạn mức vay TĂNG NHANH THEO CẤP (chủ web): 1.000 × cấp × (1 + cấp/10) → cấp 1 ≈ 1.100, cấp 5 = 7.500, cấp 10 = 20.000, cấp 15 = 37.500, cấp 20 = 60.000, cấp 25 = 87.500
/* ---- CHỐNG TÀI KHOẢN PHỤ (17/12/2026): có người lập hàng loạt tài khoản mới, vay ngân hàng rồi chuyển hết cho tài khoản chính và bỏ nợ (~99.700 xu). Luật chung cho MỌI cách chuyển của cho người khác (tặng, cho, treo thưởng, mua đắt, bán rẻ, đổi lệch, oẳn tù tì ăn xu):
   đang nợ ngân hàng thì không được; dưới cấp TRADE_LV mỗi ngày tối đa MOVE_NEW xu; còn lại tối đa cấp × MOVE_PER_LV xu mỗi ngày (đồ tính theo thị giá). Mua bán trong khoảng 1/FAIR đến FAIR lần thị giá là bình thường, không tính. F.qv = {d: ngày, n: đã chuyển}. */
export const TRADE_LV = 5, MOVE_PER_LV = 1000, MOVE_NEW = 100, FAIR = 3;
export const tradeWhy = F => ((F.lv || 1) < TRADE_LV ? `Cần cấp ${TRADE_LV} mới làm được việc này (để chặn tài khoản phụ).` : loanOwed(F) > 0 ? 'Bạn đang nợ ngân hàng, trả hết nợ rồi mới làm được việc này.' : '');
export const moveCap = F => { const lv = Math.floor(+F.lv) || 1; return loanOwed(F) > 0 ? 0 : lv < TRADE_LV ? MOVE_NEW : lv * MOVE_PER_LV; };
export const moveLeft = (F, now) => Math.max(0, moveCap(F) - (F.qv && F.qv.d === dayOf(now) ? +F.qv.n || 0 : 0));
export function moveWhy(F, v, now, mk) { if (!(v > 0)) return ''; if (mk && !MARKET_TILT) return loanOwed(F) > 0 ? tradeWhy(F) : ''; if (loanOwed(F) > 0) return tradeWhy(F); const l = moveLeft(F, now); return v > l ? ((F.lv || 1) < TRADE_LV ? `Dưới cấp ${TRADE_LV} mỗi ngày chỉ chuyển cho người khác được ${MOVE_NEW} xu (còn ${fmN(l)}, tính cả giá trị đồ).` : `Hôm nay bạn chỉ còn chuyển được cho người khác ${fmN(l)} xu (mỗi ngày tối đa cấp × ${fmN(MOVE_PER_LV)}, tính cả giá trị đồ).`) : ''; }
export function moveOut(F, v, now, mk) { v = Math.ceil(v); const w = moveWhy(F, v, now, mk); if (w || !(v > 0)) return w; if (mk && !MARKET_TILT) return ''; const d = dayOf(now); F.qv = { d, n: (F.qv && F.qv.d === d ? +F.qv.n || 0 : 0) + v }; return ''; }
const thiGia = c => (THING[c] || {}).price || 0;
/* một giao dịch chợ: pay = xu (hoặc giá trị đồ) người mua đưa, get = thị giá món nhận. Trả [người mua lỗ bao nhiêu, người bán lỗ bao nhiêu] ngoài khoảng bình thường */
export const tilt = (pay, get) => [Math.max(0, Math.ceil(pay - FAIR * get)), Math.max(0, Math.ceil(get / FAIR - pay))];
export const MARKET_TILT = false;   // 18/12/2026 (chủ web: 'Bỏ đi'): BỎ hạn mức "chuyển cho người khác" (cấp × 1.000 mỗi ngày) khi mua bán/rao ở Chợ: giá lệch ngoài 1/3–3 lần thị giá không còn bị chặn/ trừ hạn mức (moveWhy/moveOut nhận cờ mk). VẪN GIỮ: người đang NỢ ngân hàng không chuyển được; tin TẶNG MIỄN PHÍ (fr) và tặng quà vẫn có hạn mức. Bật lại bằng MARKET_TILT = true.
export const tiltOf = (m, q) => { if (!m || m.c === 'dog' || m.c === 'statue') return [0, 0]; const o = payOf(m); const lo = tilt(q * (o.p + o.items.reduce((a, i) => a + i.q * thiGia(i.k), 0)), q * Math.min(MK_MAX_PRICE, thiGia(m.c))); if (!o.items.length && thiGia(m.c) > MK_MAX_PRICE) lo[0] = 0; return lo; };   /* món đắt hơn trần giá chợ thì lấy trần làm thị giá */
export const loanOwed = F => (F && F.ln ? Math.max(0, Math.floor(+F.ln.d || 0)) : 0);
export const loanLeft = (F, now) => (F && F.ln && loanOwed(F) > 0 ? Math.max(0, (+F.ln.u || now) - now) : 0);
export const loanOverdue = (F, now) => !!(F && F.ln && loanOwed(F) > 0 && now >= (+F.ln.u || 0));
export function loanSeize(F, now) {   // quá hạn: tịch thu ngân hàng rồi ví, tối đa bằng số nợ; trả số xu bị tịch thu
  if (!loanOverdue(F, now)) return 0; let need = loanOwed(F), took = 0;
  const fb = Math.min(need, Math.max(0, Math.floor(+F.bk || 0))); F.bk = Math.floor(+F.bk || 0) - fb; need -= fb; took += fb;
  const fg = Math.min(need, Math.max(0, Math.floor(+F.gold || 0))); F.gold -= fg; need -= fg; took += fg;
  F.ln.d = need; if (need <= 0) { F.ln = null; delete F.ln; } return took;
}
export function bankTick(F, now) {   // chuyển đổi nợ kiểu cũ (nếu có), tịch thu khi quá hạn; true nếu có thay đổi
  const L = F.ln; if (!L) return false;
  if (L.u === undefined) { F.ln = { p: Math.floor(+L.p || 0), d: Math.floor(+L.p || 0) + Math.floor(+L.o || 0), u: now + HOUR, tm: 1 }; return true; }   // nợ kiểu cũ: cho 1 giờ để trả
  return loanSeize(F, now) > 0;
}
const amtOf = a => Math.floor(+a);
export function bankDeposit(F, a) { a = amtOf(a); if (!(a >= 1)) return no('Nhập số xu muốn gửi (ít nhất 1).'); if (F.gold < a) return no(`Ví bạn chỉ có ${fmN(Math.floor(F.gold))} xu.`); F.gold -= a; F.bk = Math.floor(+F.bk || 0) + a; return ok(`🏦 Đã gửi ${fmN(a)} xu vào ngân hàng (an toàn, không tính xếp hạng). Trong ngân hàng: ${fmN(F.bk)} xu.`); }
export function bankWithdraw(F, a) { a = amtOf(a); const bk = Math.floor(+F.bk || 0); if (!(a >= 1)) return no('Nhập số xu muốn rút (ít nhất 1).'); if (bk < a) return no(`Trong ngân hàng chỉ có ${fmN(bk)} xu.`); F.bk = bk - a; F.gold += a; clampGold(F); return ok(`💵 Đã rút ${fmN(a)} xu ra ví. Trong ngân hàng còn ${fmN(F.bk)} xu.`); }
export function bankBorrow(F, a, hours, now) {
  bankTick(F, now); a = amtOf(a); if (!(a >= 1)) return no('Nhập số xu muốn vay (ít nhất 1).');
  if ((F.lv || 1) < LOAN_LV) return no(`Cần cấp ${LOAN_LV} mới vay ngân hàng được (bạn cấp ${F.lv || 1}).`);
  const T = loanTerm(hours); if (!T) return no('Chọn thời hạn trả nợ.');
  if (loanOwed(F) > 0) return no(`Bạn còn nợ ${fmN(loanOwed(F))} xu, trả hết nợ cũ rồi mới vay tiếp được.`);
  const cap = loanCap(F); if (a > cap) return no(cap < 1 ? 'Bạn chưa tự làm ra đồng nào nên ngân hàng chưa cho vay. Trồng và bán nông sản trước nhé.' : `Bạn chỉ vay được tối đa ${fmN(cap)} xu (theo cấp ${F.lv || 1} và không quá tổng xu bạn đã tự làm ra).`);
  const lai = loanInterest(a, T.h); F.gold += a; clampGold(F); F.ln = { p: a, d: a + lai, u: now + T.h * HOUR, tm: T.h };
  return ok(`💸 Đã vay ${fmN(a)} xu, hạn trả ${T.h} giờ: phải trả ${fmN(a + lai)} xu (lãi ${fmN(lai)} = ${Math.round(T.rate * 100)}%). QUÁ HẠN mà chưa trả đủ, ngân hàng sẽ tịch thu hết xu trong ví và trong ngân hàng của bạn!`);
}
export function bankRepay(F, a, now) {
  bankTick(F, now); const owed = loanOwed(F); if (!(owed > 0)) return no('Bạn không có khoản nợ nào.');
  a = Math.min(amtOf(a), owed); if (!(a >= 1)) return no('Nhập số xu muốn trả (ít nhất 1).'); if (F.gold < a) return no(`Ví bạn chỉ có ${fmN(Math.floor(F.gold))} xu, rút thêm từ ngân hàng nếu cần.`);
  F.gold -= a; F.ln.d = owed - a; if (F.ln.d <= 0) { F.ln = null; delete F.ln; return ok(`🎉 Đã trả ${fmN(a)} xu và hết nợ ngân hàng!`); }
  return ok(`Đã trả ${fmN(a)} xu. Còn nợ ${fmN(F.ln.d)} xu.`);
}
/* ---- NHÀ GIAM (18/12/2026, chủ web): công an phát hiện người khai thác lỗi Chợ → vào nhà giam. Án ghi cứng theo tên tài khoản (JAIL_SENTENCES), áp dụng MỘT LẦN khi tài khoản đó vào game (F.jl = { u: giờ ra, d: án ms, p: đã nộp phạt }). Đang bị giam thì không mua bán ở Chợ, không tặng quà, không đi trộm/quậy; vẫn làm vườn nhà mình. Nộp phạt JAIL_BAIL_PER_MIN xu mỗi phút còn lại để ra ngay. ---- */
export const JAIL_SENTENCES = { oze: 60 * MIN, vu: 30 * MIN }, JAIL_BAIL_PER_MIN = 100;   // oze 1 giờ (số tiền quá lớn); Vũ 30 phút (giảm 30 phút vì có công báo án)
export const jailLeft = (F, now) => (F && F.jl && +F.jl.u > now ? +F.jl.u - now : 0);
export const bailCost = (F, now) => Math.ceil(jailLeft(F, now) / MIN) * JAIL_BAIL_PER_MIN;
export const JAIL_GARNISH = 1;   // sau khi mãn hạn, xu tăng thêm đồng nào trừ đồng đó vào tiền phạt (100%) cho tới khi trả hết
export function jailCheck(F, id, now) {
  const d = JAIL_SENTENCES[String(id || '').toLowerCase()]; if (!d) return null;
  if (F.jl) {   // đã bị giam từ trước (bản cũ chưa có tiền phạt): bù khoản phạt một lần nếu chưa nộp phạt ra tù
    if (F.jl.f === undefined && F.jl.p === undefined) { F.jl.f = Math.ceil((+F.jl.d || d) / MIN) * JAIL_BAIL_PER_MIN; return `⚖️ Bạn còn nợ tiền phạt ${F.jl.f} xu: mãn hạn xong, xu tăng thêm (trồng trọt, bán hàng…) được đồng nào bị trừ ngay đồng đó cho tới khi trả hết.`; } return null; }
  F.jl = { u: now + d, d, f: Math.ceil(d / MIN) * JAIL_BAIL_PER_MIN }; return `🚔 Công an phát hiện bạn khai thác lỗi Chợ để nhận xu khống! Bạn bị giam ${Math.round(d / MIN)} phút. Trong lúc giam bạn không mua bán ở Chợ, không tặng quà, không làm đơn hàng, không đi trộm/quậy. Nộp phạt ${bailCost(F, now)} xu để ra ngay, hoặc ở hết án rồi trả khoản phạt ${F.jl.f} xu: được đồng nào trừ đồng đó.`;
}
export function payBail(F, now) {
  const left = jailLeft(F, now); if (!left) return no('Bạn không ở trong nhà giam.');
  const c = bailCost(F, now); if (F.gold < c) return no(`Nộp phạt ra tù cần ${c} xu, bạn chưa đủ.`);
  F.gold -= c; F.jl.u = now; F.jl.p = c; F.jl.f = 0; return ok(`🔓 Đã nộp phạt ${c} xu, bạn được thả. Lần sau đừng khai thác lỗi nữa nhé!`, { cost: c });
}
/* trừ tiền phạt: so xu hiện tại với mốc F.jl.b (xu sau lần lưu trước); phần xu TĂNG thêm bị trừ JAIL_GARNISH vào tiền phạt (chỉ khi đã mãn hạn). Gọi mỗi lần lưu. Trả số xu vừa trừ. */
export function garnish(F, now) {
  const J = F && F.jl; if (!J || !(J.f > 0)) return 0;
  if (jailLeft(F, now) > 0 || J.b == null) { J.b = F.gold; return 0; }
  let cut = 0; if (F.gold > J.b) { cut = Math.min(J.f, Math.floor((F.gold - J.b) * JAIL_GARNISH)); F.gold -= cut; J.f -= cut; }
  J.b = F.gold; return cut;
}
const jailNo = (M, now) => { const l = jailLeft(M, now); return l ? `🚔 Bạn đang ở nhà giam, còn ${Math.ceil(l / MIN)} phút (nộp phạt ${bailCost(M, now)} xu để ra ngay).` : ''; };
export function buySkin(F) {
  const S = SKINS[(F.sk || 0) + 1]; if (!S) return no('Bảng tên đã là kim cương, hết nâng rồi!');
  if (!spend(F, S.cost)) return no(`Cần ${S.cost} xu để nâng bảng tên lên ${S.n}.`); F.sk = (F.sk || 0) + 1; return ok(`Bảng tên vườn đã nâng lên ${S.n} ${S.e}!`);
}
export function buyDecor(F, k) {
  const D = DECOR[k]; if (!D) return no('Không có món này.'); if (F.dc[k]) return no('Bạn đã có món này rồi.');
  if (!spend(F, D.cost)) return no(`Cần ${D.cost} xu.`); F.dc[k] = 1; return ok(`Đã dựng ${D.n} ${D.e} trong vườn!`);
}
export function buyTitle(F) {
  const T = TITLES[F.ti || 0]; if (!T) return no('Bạn đã có danh hiệu cao nhất rồi!');
  if (!spend(F, T.cost)) return no(`Cần ${T.cost} xu để lấy danh hiệu "${T.n}".`); F.ti = (F.ti || 0) + 1; return ok(`Từ nay bạn là "${T.n}" ${T.e}!`);
}
export const titleOf = F => ((F.ti || 0) > 0 ? TITLES[F.ti - 1] : null);
export function buyUp(F, k) {
  const U = UPS[k]; if (!U || U.hidden) return no('Không có nâng cấp này (Chó săn đã ngừng bán, thay bằng Chó lùa và Chó cày).'); const cur = upLv(F, k);
  const cost = U.lv ? (U.lv[cur] || {}).cost : (cur ? 0 : U.cost); if (!cost) return no('Đã nâng tối đa.');
  if (!spend(F, cost)) return no(`Cần ${cost} xu.`); F.up[k] = cur + 1; return ok(`Đã nâng cấp ${U.n}!`);
}
export function buyCard(F) {
  if ((F.ck || 0) >= CARD_MAX) return no(`Chỉ giữ tối đa ${CARD_MAX} viên thuốc tiêu chảy.`); if (!spend(F, CARD_PRICE)) return no(`Cần ${CARD_PRICE} xu.`);
  F.ck = (F.ck || 0) + 1; return ok('Đã mua một viên 💊 thuốc tiêu chảy (thẻ tiêu chảy): uống vào là ỉa bậy tiếp được ngay, khỏi chờ hồi chiêu.');
}
/* loa làng: phát một câu 80 ký tự lên chat cho cả làng */
export function makeLoa(F, text, now) {
  const t = cleanText(text, LOA_MAX); if (!t) return no('Hãy nhập nội dung loa.'); if (/^📢/.test(t)) return no('Nội dung không hợp lệ.');
  if (now - (F.ll || 0) < LOA_GAP) return no('Loa vừa kêu xong, đợi ' + Math.ceil((LOA_GAP - (now - F.ll)) / 1000) + ' giây nữa.');
  if (!spend(F, LOA_COST)) return no(`Cần ${LOA_COST} xu để dùng loa làng.`); F.ll = now; return ok('Loa làng đã kêu! 📢', { x: '📢LOA ' + t });
}
export const isLoa = x => typeof x === 'string' && x.startsWith('📢LOA ');
/* treo thưởng lên đầu kẻ trộm: người đặt trả trước, ai bắt quả tang kẻ đó thì nhận */
export const BOUNTY_MAX = 500;   // 18/12/2026 (chủ web): tổng tiền truy nã trên đầu một người tối đa 500 xu (cộng dồn từ nhiều người)
export function postBounty(F, amt, current = 0) {
  amt = Math.floor(+amt); if (!(amt >= BOUNTY_MIN)) return no(`Treo thưởng tối thiểu ${BOUNTY_MIN} xu.`);
  current = Math.max(0, Math.floor(+current) || 0); if (current >= BOUNTY_MAX) return no(`Người này đã bị truy nã tối đa ${BOUNTY_MAX} xu rồi.`);
  if (current + amt > BOUNTY_MAX) return no(`Tổng tiền truy nã tối đa ${BOUNTY_MAX} xu; người này đang bị truy nã ${current}, bạn chỉ treo thêm được tối đa ${BOUNTY_MAX - current} xu.`);
  { const w = tradeWhy(F); if (w) return no(w); } if (!spend(F, amt)) return no('Không đủ xu để treo thưởng.'); return ok(`Đã treo thưởng ${amt} xu.`, { amt });
}
export const bountySum = o => Object.values(o || {}).reduce((a, b) => a + Math.max(0, +(b && b.amt) || 0), 0);
/* xưởng chế biến */
/* ======== 3 LOẠI XƯỞNG CHẾ BIẾN NHÀ (18/12/2026, chủ web): Xưởng Bánh (xưởng đầu, KHÔNG khoá cấp xây; 4 món mứt, bánh kem, bánh bí, phô mai; hàng vào đơn từ cấp 20), Xưởng Rượu (khoá cấp 25), Xưởng Bếp Tiệc (khoá cấp 30: giò chả, bánh flan, bánh bao, kem, heo quay, hộp quà trái cây). Mỗi loại có hàng chờ riêng (xưởng Bánh giữ F.fa như cũ, hai loại sau ở F.fx[loại]) và 3 LẦN NÂNG CẤP giảm dần thời gian làm (F.up['fu_' + loại]). ======== */
export const FACS = {
  banh: { n: 'Xưởng Bánh', e: '🥧', lv: 0, goods: ['jam', 'cake', 'pie', 'cheese'], costs: FACTORY.map(f => f.cost), up: [{ cost: 10000, minLv: 20, cut: 0.2 }, { cost: 25000, minLv: 26, cut: 0.35 }, { cost: 60000, minLv: 32, cut: 0.5 }] },
  ruou: { n: 'Xưởng Rượu', e: '🍷', lv: 25, goods: ['wine', 'ruoudua', 'cocktail'], costs: [30000, 5000, 8000, 12000, 17000, 23000, 30000, 40000, 50000], up: [{ cost: 15000, minLv: 25, cut: 0.2 }, { cost: 35000, minLv: 30, cut: 0.35 }, { cost: 90000, minLv: 35, cut: 0.5 }] },
  bep: { n: 'Xưởng Bếp Tiệc', e: '🍽️', lv: 30, goods: ['gio', 'bbao', 'kem', 'tiec', 'hqua', 'mytruffle'], costs: [60000, 8000, 12000, 17000, 23000, 30000, 40000, 55000, 70000], up: [{ cost: 20000, minLv: 30, cut: 0.2 }, { cost: 50000, minLv: 34, cut: 0.35 }, { cost: 120000, minLv: 38, cut: 0.5 }] },
  hoa: { n: 'Xưởng Hoa', e: '💐', lv: 35, goods: ['bohong', 'nuochoa', 'giohoa'], costs: [80000, 10000, 15000, 22000, 30000, 40000, 52000, 68000, 85000], up: [{ cost: 25000, minLv: 35, cut: 0.2 }, { cost: 60000, minLv: 38, cut: 0.35 }, { cost: 150000, minLv: 40, cut: 0.5 }] },   /* 21/12/2026: xưởng nhà thứ 4 */
  cam: { n: 'Xưởng Cám Cá', e: '🛖', lv: 42, goods: ['camca'], costs: [80000, 8000, 12000, 17000, 23000, 30000, 39000, 50000, 62000], up: [{ cost: 20000, minLv: 42, cut: 0.2 }, { cost: 50000, minLv: 45, cut: 0.35 }, { cost: 120000, minLv: 48, cut: 0.5 }] },
  say: { n: 'Xưởng Sấy', e: '☀️', lv: 42, goods: ['saythanhlong', 'sayxoai', 'saysaurieng', 'saykiwi'], costs: [100000, 12000, 18000, 26000, 35000, 46000, 60000, 76000, 95000], up: [{ cost: 30000, minLv: 42, cut: 0.2 }, { cost: 75000, minLv: 45, cut: 0.35 }, { cost: 180000, minLv: 48, cut: 0.5 }] },
  che: { n: 'Tiệm Chè', e: '🍧', lv: 46, goods: ['chethanhlong', 'chesaurieng', 'chemangcut', 'yenchung'], costs: [130000, 15000, 22000, 30000, 40000, 52000, 68000, 85000, 105000], up: [{ cost: 40000, minLv: 46, cut: 0.2 }, { cost: 90000, minLv: 48, cut: 0.35 }, { cost: 220000, minLv: 50, cut: 0.5 }] },
};
export const facTypeOf = g => Object.keys(FACS).find(k => FACS[k].goods.includes(g)) || '';
export const facPeek = (F, ft) => (ft === 'banh' ? F.fa : F.fx && F.fx[ft]) || { lv: 0, j: {} };
const facGet = (F, ft) => { if (ft === 'banh') return F.fa || (F.fa = { lv: 0, j: {} }); F.fx = F.fx && typeof F.fx === 'object' ? F.fx : {}; const o = F.fx[ft] || (F.fx[ft] = { lv: 0, j: {} }); o.j = o.j || {}; return o; };
export const facUpLv = (F, ft) => Math.max(0, Math.min(3, Math.floor(+(F.up && F.up['fu_' + ft]) || 0)));
export const facCut = (F, ft) => { const l = facUpLv(F, ft); return l > 0 && FACS[ft] ? FACS[ft].up[l - 1].cut : 0; };   // giảm thời gian làm món (0..0,5) của loại xưởng ft
export function buildFactory(F, ft = 'banh') {
  const T = FACS[ft]; if (!T) return no('Không có loại xưởng này.'); if ((F.lv || 1) < T.lv) return no(`Cần cấp ${T.lv} mới xây ${T.n}.`);
  const S = facGet(F, ft), nx = T.costs[S.lv || 0]; if (nx == null) return no('Xưởng đã nâng tối đa.');
  if (!spend(F, nx)) return no(`Cần ${nx} xu.`); S.lv = (S.lv || 0) + 1; return ok(S.lv === 1 ? `Đã xây ${T.n}! ${T.e}` : `${T.n} có thêm ô xếp hàng: giờ xếp được ${S.lv} món chờ làm lần lượt.`);
}
export function buyFacUp(F, ft) {
  const T = FACS[ft]; if (!T) return no('Không có loại xưởng này.'); const S = facPeek(F, ft); if (!(S.lv > 0)) return no(`Cần xây ${T.n} trước.`);
  const cur = facUpLv(F, ft), U = T.up[cur]; if (!U) return no('Đã nâng tối đa.'); if ((F.lv || 1) < U.minLv) return no(`Cần cấp ${U.minLv} mới nâng ${T.n} lên bậc ${cur + 1}.`);
  if (!spend(F, U.cost)) return no(`Cần ${U.cost} xu.`); F.up = F.up || {}; F.up['fu_' + ft] = cur + 1; return ok(`Đã nâng ${T.n} lên bậc ${cur + 1}: giảm ${Math.round(U.cut * 100)}% thời gian làm món.`);
}
/* ---- XƯỞNG LÀNG (18/12/2026, chủ web chốt lại): 3 LOẠI xưởng (VF_TYPES: Mứt, Bánh, Sữa), MỖI LOẠI CHỈ MỞ MỘT CÁI TRONG CẢ LÀNG. Mỗi xưởng có VF_SLOTS suất; một SUẤT = VF_PART_XU xu + nguyên liệu của một món trị giá khoảng VF_MAT_RATIO × số xu (hiện bằng số xu) (VF_BATCHES[món] mẻ). Mỗi người được đầu tư vào NHIỀU loại xưởng nhưng mỗi xưởng tối đa 1/3 số suất (VF_MAX_PER). Bán hết suất thì xưởng mở (không nâng cấp). Xu góp bị đốt. Nguyên liệu nộp được xưởng chế biến dần thành hàng của chính người góp: mỗi ngày VF_RATE số mẻ đã góp, bấm Nhận hàng mỗi ngày. F.vf = { s: {loại: số suất}, c: tổng xu, b: {món: mẻ đã góp}, q: {món: mẻ chờ}, d: ngày nhận gần nhất }; dòng xếp hạng rank/<id>/vf = F.vf.s (số suất đã bán của một xưởng = tổng các dòng). ---- */
export const VF_MAT_RATIO = 1,   // 18/12/2026 (chủ web: tăng nguyên liệu): nguyên liệu mỗi suất trị giá = VF_MAT_RATIO × số xu (trước là 0,5)
  VF_PART_XU = 2000, VF_SLOTS = 12, VF_MAX_PER = Math.floor(VF_SLOTS / 3), VF_DAYS = 3, VF_RATE = 0.33, VF_MAX_DAYS = 10;   // mỗi ngày giao 33% số món (làm tròn lên) ⇒ với số món hiện có (16–35) giao hết đúng trong 3 ngày   // 18/12/2026 (chủ web: "trong 3 ngày thôi"): xưởng giao hết hàng trong VF_DAYS = 3 ngày (mỗi ngày 1/3 số món, làm tròn lên)
/* 18/12/2026 (chủ web): mỗi xưởng một cấp mở: Mứt cấp 8, Bánh cấp 10, Sữa cấp 12 (lv = cấp người chơi tối thiểu để mua suất) */
/* 21/12/2026 (chủ web "tất cả đều thêm cấp hợp lý, tránh người mới vào quá sớm"): cấp mở xưởng làng = cấp làm được món đó ở nhà và có đủ nguyên liệu (Mứt 8, Bánh 10, Sữa 12, Rượu 25, Rượu dừa 28, Bếp Tiệc 30, Cocktail 32; trước 8/10/12/14 và 20 cho xưởng mới). Từng món còn kiểm vfNeedLv (Bánh kem cần 12 vì sữa). */
export const VF_TYPES = { mut: { n: 'Xưởng Mứt', e: '🍓', goods: ['jam'], lv: 8, xu: 2000, xpd: 120 }, banh: { n: 'Xưởng Bánh', e: '🥧', goods: ['cake', 'pie'], lv: 10, xu: 4000, xpd: 180 }, sua: { n: 'Xưởng Sữa', e: '🧀', goods: ['cheese'], lv: 12, xu: 6000, xpd: 240 }, ruou: { n: 'Xưởng Rượu', e: '🍷', goods: ['wine'], lv: 25, xu: 8000, xpd: 312 },
  mut2: { n: 'Xưởng Mứt 2', e: '🍓', goods: ['jam2'], lv: 8, xu: 2000, xpd: 120 }, banh2: { n: 'Xưởng Bánh 2', e: '🥧', goods: ['cake2', 'pie2'], lv: 10, xu: 4000, xpd: 180 }, sua2: { n: 'Xưởng Sữa 2', e: '🧀', goods: ['cheese2'], lv: 12, xu: 6000, xpd: 240 }, ruou2: { n: 'Xưởng Rượu 2', e: '🍷', goods: ['wine2'], lv: 25, xu: 8000, xpd: 312 },
  gio: { n: 'Xưởng Giò chả', e: '🥓', goods: ['gio'], lv: 30, xu: 10000, xpd: 120 }, bbao: { n: 'Xưởng Bánh bao', e: '🥟', goods: ['bbao'], lv: 30, xu: 12000, xpd: 140 }, kem: { n: 'Xưởng Kem', e: '🍨', goods: ['kem'], lv: 30, xu: 12000, xpd: 140 }, tiec: { n: 'Xưởng Heo quay', e: '🍖', goods: ['tiec'], lv: 30, xu: 20000, xpd: 160 }, hqua: { n: 'Xưởng Quà trái cây', e: '🧺', goods: ['hqua'], lv: 30, xu: 30000, xpd: 180 },
  rdua: { n: 'Xưởng Rượu dừa', e: '🍶', goods: ['ruoudua'], lv: 28, xu: 28000, xpd: 180 }, ckiwi: { n: 'Xưởng Cocktail kiwi', e: '🍸', goods: ['cocktail'], lv: 32, xu: 30000, xpd: 180 },
  lhoa1: { n: 'Xưởng Bó hồng', e: '💐', goods: ['bohong'], lv: 35, xu: 32000, xpd: 180 }, lhoa2: { n: 'Xưởng Nước hoa', e: '🌸', goods: ['nuochoa'], lv: 36, xu: 34000, xpd: 180 }, lhoa3: { n: 'Xưởng Giỏ hoa', e: '🎀', goods: ['giohoa'], lv: 37, xu: 36000, xpd: 180 }, mut3: { n: 'Xưởng Mứt 3', e: '🍓', goods: ['jam3'], lv: 8, xu: 2000, xpd: 120 }, banh3: { n: 'Xưởng Bánh 3', e: '🥧', goods: ['cake3', 'pie3'], lv: 10, xu: 4000, xpd: 180 }, sua3: { n: 'Xưởng Sữa 3', e: '🧀', goods: ['cheese3'], lv: 12, xu: 6000, xpd: 240 }, ruou3: { n: 'Xưởng Rượu 3', e: '🍷', goods: ['wine3'], lv: 25, xu: 8000, xpd: 312 }, mut4: { n: 'Xưởng Mứt 4', e: '🍓', goods: ['jam4'], lv: 8, xu: 2000, xpd: 120 }, banh4: { n: 'Xưởng Bánh 4', e: '🥧', goods: ['cake4', 'pie4'], lv: 10, xu: 4000, xpd: 180 }, sua4: { n: 'Xưởng Sữa 4', e: '🧀', goods: ['cheese4'], lv: 12, xu: 6000, xpd: 240 }, ruou4: { n: 'Xưởng Rượu 4', e: '🍷', goods: ['wine4'], lv: 25, xu: 8000, xpd: 312 } };   /* 25/12/2026 (chủ web: "phần xưởng làng hoa"): nhóm thứ tư, ba món của Xưởng Hoa nhà, cùng khuôn Cocktail kiwi */   /* 21/12/2026 (Funkyydota: xưởng làng chưa có rượu dừa và kiwi): thêm 2 xưởng làng Rượu dừa, Cocktail kiwi, cùng mức Quà trái cây */
/* 19/12/2026 chiều (chủ web "thêm chút kinh nghiệm để thu hút người vào"): xpd × 1,5 (Mứt 120, Bánh 180, Sữa 240, Rượu 312); Làng 3 × 3 (60/72) vì trước chỉ 15–18 mỗi suất, quá thấp so với vốn. */
/* 19/12/2026 (chủ web "giảm kinh nghiệm xưởng", "xưởng làng cũng giảm luôn"): xpd còn 1/2: Mứt 80, Bánh 120, Sữa 160, Rượu 208; Làng 3: 20/24. */
/* 18/12/2026 lần 2 (chủ web "hạ chừa 1/3 kinh nghiệm hiện tại"): xpd còn 1/3 mức 1/2 ở trên, chọn số chia hết cho 4 (suất nhỏ = 1/4, khỏi lệch khi làm tròn): Mứt 160, Bánh 240, Sữa 320, Rượu 420; Làng 3: 40/48. */
/* 18/12/2026 (chủ web "chỉnh cho thấp xuống"): kinh nghiệm mọi Xưởng Làng còn 1/2 (Mứt 500, Bánh 750, Sữa 1.000, Rượu 1.250; Làng 3: 125/150). */
/* xpd của Xưởng Làng 3 để THẤP (250–300): một người giữ tối đa 4 phần × 6 xưởng nên 2.500–3.000 như lúc đầu là 64.000 kinh nghiệm/ngày = 7 cấp mỗi ngày ở cấp 30 */
/* 19/12/2026 tối (Fu, chủ web "cái nào hợp lý thì làm"): BỎ Xưởng Làng Bánh flan (bếp tiệc đã bỏ flan); 22 suất đã bán được hoàn xu + nguyên liệu qua quà (tools/hoan_vf_flan.py). Công thức ăn trứng hơn vì trứng gà, trứng vịt thừa: Bánh kem trứng 8→12, Bánh bí 4→8, Bánh bao 6→10, Giò chả trứng vịt 6→8, Heo quay 8→10 (lời vẫn dương, xưởng làng tự tính lại số mẻ theo giá trị). */
/* 21/12/2026 (chủ web duyệt tính lại xưởng): kinh nghiệm 7 xưởng làng Bếp Tiệc + Rượu mới lên 30–45 KN/suất nhỏ/ngày (xpd 120–180, trước 60–72 = 15–18/suất) cho tương xứng vốn góp 2.500–7.500 xu/suất, gần mức Xưởng Bánh/Sữa */
export const VF_G3 = ['gio', 'bbao', 'kem', 'tiec', 'hqua'];   // 18/12/2026 (chủ web): XƯỞNG LÀNG 3 = 6 xưởng mới, mỗi xưởng ứng với một món mới   // 17/12/2026 (chủ web): thêm xưởng làng THỨ HAI cho Mứt/Bánh/Sữa (cùng món, cùng giá, 12 suất mới cho người khác đăng ký, đủ 12 suất thì chạy như xưởng 1). Món ảo 'jam2'... chỉ là khoá riêng của xưởng 2, hàng nhận về vẫn là jam/cake/pie/cheese (vfBase)
export const vfBase = g => (/^(jam|cake|pie|cheese|wine)[234]$/.test(g) ? g.slice(0, -1) : g);   // 17/12/2026: thêm Xưởng Rượu (cấp 14, 8.000 xu/suất, +2.500 kinh nghiệm/ngày)
/* 18/12/2026 (chủ web): giá mỗi suất (xu) tăng dần theo xưởng: Mứt 2.000, Bánh 4.000, Sữa 6.000 (xưởng 3 cao nhất). Nguyên liệu mỗi suất vẫn tính theo VF_PART_XU (2.000 xu) nên không đổi. */
/* 16/12/2026 (chủ web): mỗi ngày xưởng chạy (VF_DAYS ngày), người đầu tư nhận thêm KINH NGHIỆM tuỳ xưởng: Mứt 1.000, Bánh 1.500, Sữa 2.000 (xpd), một lần mỗi xưởng mỗi ngày, không phụ thuộc số suất. */
/* 18/12/2026 (chủ web): CHIA NHỎ SUẤT cho MỌI xưởng làng: mỗi suất cũ chia thành VF_DIV = 4 suất nhỏ (xưởng 48 suất, mỗi người tối đa 1/3 = 16 suất nhỏ); xu và nguyên liệu mỗi suất nhỏ bằng 1/4, kinh nghiệm cũng 1/4 mỗi suất nhỏ. Người đã góp từ trước: số suất cũ được ĐỔI × 4 thành suất nhỏ (tools/migrate_vf_chia_nho.mjs), tiền/nguyên liệu/hàng nhận về của họ không đổi. */
export const VF_DIV = { mut: 4, banh: 4, sua: 4, ruou: 4, mut2: 4, banh2: 4, sua2: 4, ruou2: 4, gio: 4, bbao: 4, kem: 4, tiec: 4, hqua: 4, rdua: 4, ckiwi: 4, lhoa1: 4, lhoa2: 4, lhoa3: 4, mut3: 4, banh3: 4, sua3: 4, ruou3: 4, mut4: 4, banh4: 4, sua4: 4, ruou4: 4 };
/* 21/12/2026 (Funkyydota "Xưởng Bánh làng, Xưởng Rượu làng, Xưởng Bếp Tiệc làng cho dễ follow"): 3 khung xưởng làng xếp theo loại xưởng nhà */
export const VF_GROUPS = [['banh', '🥧 Xưởng Bánh làng', ['mut', 'banh', 'sua', 'mut2', 'banh2', 'sua2', 'mut3', 'banh3', 'sua3', 'mut4', 'banh4', 'sua4']], ['ruou', '🍷 Xưởng Rượu làng', ['ruou', 'ruou2', 'ruou3', 'ruou4', 'rdua', 'ckiwi']], ['bep', '🍽️ Xưởng Bếp Tiệc làng', ['gio', 'bbao', 'kem', 'tiec', 'hqua']], ['hoa', '💐 Xưởng Hoa làng', ['lhoa1', 'lhoa2', 'lhoa3']]];
export const vfDiv = k => VF_DIV[k] || 1;
/* 27/12/2026: các xưởng cùng món (1 tới 4) chung một trần 1/3. Chỉ gộp Mứt, Bánh, Sữa, Rượu: khoá lhoa1..3 là ba xưởng khác nhau */
export const vfFam = k => k.replace(/^(mut|banh|sua|ruou)[234]$/, '$1'), vfPhu = k => vfFam(k) !== k;
export const vfFamKeys = k => Object.keys(VF_TYPES).filter(x => vfFam(x) === vfFam(k));
export const vfPrice = k => { const T = VF_TYPES[k], d = vfDiv(k); return Math.round(((T && T.xu) || VF_PART_XU) / d); };
export const VF_MIN_LV = Math.min(...Object.values(VF_TYPES).map(T => T.lv));
export const vfTypeOf = g => Object.keys(VF_TYPES).find(k => VF_TYPES[k].goods.includes(g)) || '';
export const VF_BATCHES = Object.fromEntries(Object.entries(RECIPES).map(([g, Rc]) => [g, Math.max(1, Math.round((VF_PART_XU * VF_MAT_RATIO) / Object.entries(Rc.need).reduce((a, [k, q]) => a + q * ((THING[k] || {}).price || 0), 0)))]));
/* 18/12/2026 (chủ web: "tính sản lượng hợp lý với vốn bỏ ra"): số MÓN thành phẩm nhận về mỗi suất = VF_ROI × (xu của xưởng + giá trị nguyên liệu nộp) / giá bán món đó, nên xưởng đắt (vốn lớn) nhận nhiều hơn tương ứng; giá trị hàng nhận về ≈ 130% vốn (xu + nguyên liệu), chia đều trong VF_DAYS = 3 ngày. V.b/V.q lưu SỐ MÓN. Suất cũ mua trước đây (1 mẻ = 1 món) vẫn giữ nguyên số đã ghi. */
export const VF_ROI = 1.6, VF_ROI_OLD = 1.3;   /* 20/12/2026 (chủ web "xưởng làng vẫn nguyên liệu đó mà tăng thưởng"): hàng nhận về 130% → 160% vốn, nguyên liệu nộp giữ nguyên; suất đã mua được nâng theo (vfBump) */
export const VF_IDLE_MS = 24 * HOUR;   /* 20/12/2026 (chủ web): đã có người góp mà 1 ngày không ai mua thêm suất thì xưởng tự chạy với số suất đang có */
/* nâng hàng của suất mua trước 20/12 theo VF_ROI mới, một lần (F.vf.xr = 2): phần thêm cộng vào hàng chờ nhận */
export function vfBump(F) { const V = F.vf; if (!V || typeof V !== 'object' || +V.xr >= 2) return 0; let add = 0; for (const g of Object.keys(V.b || {})) { const b = Math.max(0, Math.floor(+V.b[g]) || 0), nb = Math.round(b * VF_ROI / VF_ROI_OLD); if (nb > b && (V.q || {})[g] > 0) { V.q[g] = Math.floor(+V.q[g]) + nb - b; V.b[g] = nb; add += nb - b; } } V.xr = 2; return add; }
export const vfMatValue = g0 => { const g = vfBase(g0); return VF_BATCHES[g] * Object.entries(RECIPES[g].need).reduce((a, [k, q]) => a + q * ((THING[k] || {}).price || 0), 0); };
export const vfCapital = g => vfPrice(vfTypeOf(g)) + vfMatValue(g);   // vốn bỏ ra cho một suất làm món g (xu + giá trị nguyên liệu)
export const VF_OUT = Object.fromEntries(Object.keys(RECIPES).map(g => [g, Math.max(VF_BATCHES[g], Math.round(VF_ROI * (((VF_TYPES[vfTypeOf(g)] || {}).xu || VF_PART_XU) + vfMatValue(g)) / GOODS[g].price))]));
/* 16/12/2026 (chủ web): XƯỞNG LÀNG ĐÒI THÊM NGUYÊN LIỆU RƠI TỪ CÂY (thảo mộc, nấm, mật ong, dầu ăn, ớt bột, bột mì). PHIÊN BẢN YÊU CẦU: xưởng nào đã có người đăng ký (hoặc đang chạy) thì GIỮ yêu cầu cũ (bản 1); xưởng chưa ai đăng ký thì dùng bản mới (VF_VER = 2); người đầu tiên mua suất quyết định bản của đợt đó, lưu ở F.vf.rv[xưởng] và rank.vv[xưởng]. Yêu cầu mới chỉ áp dụng cho xưởng mở đợt SAU. */
export const VF_VER = 2;
export const VF_X = {
  mut2: null, banh2: null, sua2: null, mut: { honey: 40, herb: 20 }, banh: { flour: 50, honey: 30, oil: 20 }, sua: { mushroom: 40, oil: 30, chili: 30 }, ruou: { honey: 40, herb: 25, oil: 20 } };
Object.assign(VF_X, { gio: { oil: 30, chili: 25, mushroom: 20 }, bbao: { flour: 50, mushroom: 25, oil: 20 }, kem: { honey: 50, herb: 20 }, tiec: { chili: 40, herb: 30, oil: 30 }, hqua: { honey: 50, herb: 30, mushroom: 20 }, rdua: { honey: 30, herb: 25, oil: 20 }, ckiwi: { honey: 50, herb: 30, mushroom: 20 }, lhoa1: { honey: 40, herb: 40 }, lhoa2: { herb: 50, oil: 40 }, lhoa3: { honey: 50, herb: 30, flour: 20 } });
VF_X.mut2 = VF_X.mut; VF_X.banh2 = VF_X.banh; VF_X.sua2 = VF_X.sua; VF_X.ruou2 = VF_X.ruou; for (const k of ['mut', 'banh', 'sua', 'ruou']) VF_X[k + '3'] = VF_X[k + '4'] = VF_X[k];   // nguyên liệu rơi thêm mỗi suất (bản 2)
const vfXq = x => Object.fromEntries(Object.entries(x || {}).map(([m, q]) => [m, MATS_PV[m] && THING[m] && THING[m].price ? Math.max(1, Math.round(q * MATS_PV[m] / THING[m].price)) : q]));
const vfNeed0 = (g, ver) => ({ ...Object.fromEntries(Object.entries(RECIPES[vfBase(g)].need).map(([k, q]) => [k, q * VF_BATCHES[vfBase(g)]])), ...(ver >= 2 ? vfXq(VF_X[vfTypeOf(g)]) : {}) });
export const vfNeed = (g, ver = VF_VER) => { const o = vfNeed0(g, ver), d = vfDiv(vfTypeOf(g)); return d === 1 ? o : Object.fromEntries(Object.entries(o).map(([k, q]) => [k, Math.max(1, Math.round(q / d))])); };
export const vfXValue = k => Object.entries(VF_X[k] || {}).reduce((a, [m, q]) => a + q * pr0(m), 0);
/* 19/12/2026 chiều (chủ web: "số sản phẩm nhận được phù hợp với nguyên liệu bỏ vào"): suất nhỏ tính vốn nguyên liệu theo GIÁ HIỆN TẠI (THING.price; nguyên liệu rơi đã tăng gấp 3 từ 18/12) chứ không theo giá cũ MATS_P0, nên nhận về ≈ 130% vốn thật (trước chỉ 98–107% ở Mứt/Bánh/Sữa/Rượu). Suất đã mua giữ số đã ghi. */
export const MATS_PV = { herb: 24, mushroom: 27, honey: 33, oil: 21, chili: 27, flour: 21 };   /* 19/12/2026 khuya: giá nguyên liệu lên 50–65 (Fu); Xưởng Làng đòi SỐ nguyên liệu rơi (VF_X) giảm theo tỉ lệ giá cũ/giá mới nên giá trị góp, số món nhận về (~130% vốn) và cân bằng với xưởng nhà giữ nguyên */
const prNow = k => (THING[k] || {}).price || 0;
export const vfOut = (g, ver = VF_VER) => vfDiv(vfTypeOf(g)) > 1 ? Math.max(1, Math.round(VF_ROI * (vfPrice(vfTypeOf(g)) + Object.entries(vfNeed(g, ver)).reduce((a, [x, q]) => a + q * prNow(x), 0)) / GOODS[vfBase(g)].price)) : ver >= 2 ? Math.max(VF_OUT[vfBase(g)], Math.round(VF_ROI * (vfPrice(vfTypeOf(g)) + vfMatValue(g) + vfXValue(vfTypeOf(g))) / GOODS[vfBase(g)].price)) : VF_OUT[vfBase(g)];   // bản 2: vốn gồm cả nguyên liệu rơi nên số món nhận về tăng tương ứng (~130% vốn)
export const vfVer = (rank, F, myId, sold, k) => {   // phiên bản yêu cầu hiện hành của xưởng k
  if (!((sold && sold[k]) > 0)) return VF_VER; let v = VF_VER;
  for (const [id, r] of Object.entries(rank || {})) if (r && id !== myId && r.vf && +r.vf[k] > 0) v = Math.min(v, (r.vv && +r.vv[k]) || 1);
  if (F && F.vf && F.vf.s && F.vf.s[k] > 0) v = Math.min(v, (F.vf.rv && +F.vf.rv[k]) || 1);
  return v;
};
/* số suất đã bán của từng loại xưởng = tổng các dòng xếp hạng (người khác) + phần của chính mình; mỗi loại không vượt VF_SLOTS */
export const vfSold = (rank, F, myId, openAt) => { const o = {}; for (const k of Object.keys(VF_TYPES)) { if (openAt && typeof openAt[k] === 'number' && openAt[k] > 0) { o[k] = vfSlots(k); continue; }   /* 20/12/2026: xưởng đã chạy (kể cả chạy sớm vì 1 ngày không ai vào) coi như hết suất */ let t = 0; for (const [id, r] of Object.entries(rank || {})) if (r && id !== myId && r.vf && typeof r.vf === 'object') t += Math.max(0, Math.floor(+r.vf[k] || 0)); t += Math.max(0, Math.floor(+(F && F.vf && F.vf.s && F.vf.s[k]) || 0)); o[k] = Math.min(vfSlots(k), t); } return o; };
/* 18/12/2026 (chủ web): XƯỞNG LÀNG BÁN LẠI SUẤT. Chạy đủ VF_DAYS ngày (giao hết hàng) thì sang ĐỢT MỚI: suất đợt cũ hết hiệu lực, bán lại từ 0. Số đợt hiện tại rounds = sv/xuong/_r (chép ra farm/xuong/_r cho client), mặc định 0; F.vf.r[loại] = đợt của suất người đó giữ, chép ra rank.vr. Ai chưa nhận hết hàng đợt cũ thì vfRoll giao nốt thẳng vào kho (kèm kinh nghiệm còn lại) khi người đó vào game, nên không ai mất hàng. Kinh nghiệm từ đợt hai còn VF_XP_AGAIN. */
export const VF_XP_AGAIN = 0.25;
/* 18/12/2026 (chủ web: tin bán lại "cụ thể hơn, nhận được gì ghi rõ ra"): nội dung tin làng khi xưởng sang đợt mới, ghi giá một suất, số món nhận về, kinh nghiệm mỗi ngày và cả đợt, mức tối đa 1/3 */
/* 18/12/2026 (chủ web: "nhận của xưởng làng cũng ghi luôn"): tin MỞ CỬA ghi rõ mỗi suất nhận bao nhiêu món, chia mấy ngày, kinh nghiệm mỗi ngày, bấm nhận ở đâu */
export function vfOpenText(k, round, n) {
  const T = VF_TYPES[k], xp1 = Math.round(vfXpd(k, round) / vfDiv(k));
  if (n > 0 && n < vfSlots(k)) return `🏗️ ${T.e} ${T.n}${round ? ' đợt ' + (round + 1) : ''}: ${VF_IDLE_MS / HOUR} giờ không có thêm ai góp nên xưởng CHẠY LUÔN với ${n}/${vfSlots(k)} suất! Ai đã góp nhận đủ hàng như đã hẹn (giao dần ${VF_DAYS} ngày) + ${fmN(xp1)} kinh nghiệm mỗi ngày mỗi suất. Vào tab Xưởng bấm 🏭 Nhận hàng mỗi ngày.`;
  const outs = T.goods.map(g => { const G = GOODS[vfBase(g)], o = vfOut(g); return `${o} ${G.e} ${G.n}`; });
  return `🏗️ ${T.e} ${T.n}${round ? ' đợt ' + (round + 1) : ''} đã bán hết ${vfSlots(k)} suất và MỞ CỬA! Mỗi suất nhận ${outs.join(' hoặc ')} (giao dần ${VF_DAYS} ngày, mỗi ngày khoảng 1/3) + ${fmN(xp1)} kinh nghiệm mỗi ngày. Ai đã góp thì vào tab Xưởng bấm 🏭 Nhận hàng mỗi ngày, quên ngày nào thì hôm sau nhận dồn.`;
}
export function vfResellText(k, round) {
  const T = VF_TYPES[k], d = vfDiv(k), xp1 = Math.round(vfXpd(k, round) / d), xpMax = Math.round(vfXpd(k, round) * vfMaxPer(k) / d);
  const outs = T.goods.map(g => { const G = GOODS[vfBase(g)]; return `${vfOut(g)} ${G.e} ${G.n}`; }), outMax = T.goods.map(g => { const G = GOODS[vfBase(g)]; return `${vfOut(g) * vfMaxPer(k)} ${G.n}`; });
  return `🏗️ ${T.e} ${T.n} giao xong đợt ${round}, mở bán lại ${vfSlots(k)} suất đợt ${round + 1} (cấp ${T.lv}+). Mỗi suất góp ${fmN(vfPrice(k))} xu + nguyên liệu, nhận về ${outs.join(' hoặc ')} (giao dần ${VF_DAYS} ngày) + ${fmN(xp1)} kinh nghiệm mỗi ngày (${fmN(xp1 * VF_DAYS)} cả đợt). Mỗi người tối đa ${vfMaxPer(k)} suất: ${outMax.join(' hoặc ')} + ${fmN(xpMax * VF_DAYS)} kinh nghiệm. Hàng đợt cũ chưa nhận tự về kho khi vào game.`;
}
export const vfRound = (rounds, k) => Math.max(0, Math.floor(+((rounds || {})[k])) || 0);
export const vfXpd = (k, round) => VF_TYPES[k].xpd * (round > 0 ? VF_XP_AGAIN : 1);
export const vfOver = (openAt, now) => typeof openAt === 'number' && openAt > 0 && dayOf(now) >= dayOf(openAt) + VF_DAYS;   // đã giao đủ số ngày
export const vfRank = (rank, rounds) => { const o = {}; for (const [id, r] of Object.entries(rank || {})) { if (!r || !r.vf || typeof r.vf !== 'object') { o[id] = r; continue; } const vf = {}; for (const [k, n] of Object.entries(r.vf)) if (VF_TYPES[k] && vfRound(r.vr, k) === vfRound(rounds, k)) vf[k] = n; o[id] = { ...r, vf }; } return o; };   // bỏ suất của đợt đã xong
const vfOld = (F, rounds) => Object.keys(VF_TYPES).filter(k => F.vf && F.vf.s && F.vf.s[k] > 0 && vfRound(F.vf.r, k) < vfRound(rounds, k));
export const vfStale = (F, rounds) => vfOld(F, rounds).length > 0;
/* 19/12/2026 chiều (chủ web: "có nhận quà đặc biệt để thu hút người vào"): HỘP QUÀ XƯỞNG LÀNG. Khi nhận HẾT hàng của một xưởng (hoặc đợt kết thúc), mỗi suất đã góp mở 1 hộp: 🟤 Phù sa 3–8, ⚡ phân siêu tốc 🔒 1–2 (kho phân tối đa FERT_MAX), 5% ra 📿 Bùa giữ đất, 1% ra 💠 Ngọc Thần Nông. Mỗi xưởng mỗi đợt chỉ một lần (V.gk). */
export const VF_GIFT = { ps: [3, 8], boost: [3, 5], bua: 0.05, gem: 0.01 };   /* 19/12/2026 tối (chủ web "tăng thêm phân siêu cấp"): phân 1–2 → 3–5 mỗi suất; Làng 3 hạ cấp mở 30 → 20 */
export function vfGift(F, k, rnd = Math.random) {
  const V = F.vf, n = V && V.s ? Math.max(0, Math.floor(+V.s[k]) || 0) : 0; if (!n || (V.gk && V.gk[k])) return null;
  const G = VF_GIFT, o = { n, ps: 0, boost: 0, bua: 0, gem: 0 }, rr = ([a, b]) => a + Math.floor(rnd() * (b - a + 1));
  for (let i = 0; i < n; i++) { o.ps += rr(G.ps); o.boost += rr(G.boost); if (rnd() < G.bua) o.bua++; if (rnd() < G.gem) o.gem++; }
  F.inv[SOIL_KEY] = (F.inv[SOIL_KEY] || 0) + o.ps; F.fz = F.fz || {}; const b0 = F.fz.boost || 0; F.fz.boost = Math.min(FERT_MAX, b0 + o.boost); o.boostIn = F.fz.boost - b0;
  if (o.bua) F.inv[ITEM_PFX + 'bua'] = (F.inv[ITEM_PFX + 'bua'] || 0) + o.bua; if (o.gem) F.inv.gem = (F.inv.gem || 0) + o.gem;
  V.gk = { ...(V.gk || {}), [k]: 1 }; return o;
}
export const vfGiftText = (k, o) => `🎁 Hộp quà ${VF_TYPES[k].n} (${o.n} suất): ${o.ps} 🟤 Phù sa, ${o.boostIn} ⚡ phân siêu tốc 🔒${o.boostIn < o.boost ? ` (kho phân đầy, bỏ ${o.boost - o.boostIn})` : ''}${o.bua ? `, ${o.bua} 📿 Bùa giữ đất` : ''}${o.gem ? `, ${o.gem} 💠 Ngọc Thần Nông` : ''}`;
const vfDone = (V, k) => VF_TYPES[k].goods.every(g => !((V.q || {})[g] > 0));
export function vfRoll(F, rounds, rnd = Math.random) {
  const ks = vfOld(F, rounds); if (!ks.length) return null; const V = F.vf, got = {}; let xp = 0; const gifts = [];
  for (const k of ks) {
    { const o = vfGift(F, k, rnd); if (o) gifts.push(vfGiftText(k, o)); }
    xp += Math.round(vfXpd(k, vfRound(V.r, k)) * V.s[k] / vfDiv(k)) * Math.max(0, VF_DAYS - ((V.dd || {})[k] || 0));
    for (const g of VF_TYPES[k].goods) { const q = Math.max(0, Math.floor(+((V.q || {})[g])) || 0), b = vfBase(g); if (q > 0) { F.inv[b] = (F.inv[b] || 0) + q; got[b] = (got[b] || 0) + q; } for (const o of [V.q, V.b]) if (o) delete o[g]; }
    for (const o of [V.s, V.dk, V.dd, V.rv, V.r, V.gk]) if (o) delete o[k];
  }
  if (xp > 0) addXp(F, xp); return { got, xp, ks, gifts };
}
export const vfSlots = k => VF_SLOTS * vfDiv(k), vfMaxPer = k => VF_MAX_PER * vfDiv(k);
export const vfOpen = (sold, k) => ((sold && sold[k]) || 0) >= vfSlots(k);
/* 21/12/2026 (chủ web: "xưởng làng chế sản phẩm phải đủ cấp với nguyên liệu, trong kho có nguyên liệu mà không đủ cấp thì không được vào"): cấp cần để góp suất = cao nhất của cấp xưởng làng, cấp làm ra món (cấp công thức + cấp xưởng nhà làm món đó) và cấp mở mọi nguyên liệu trong suất (cây: CROPS.lv, đồ chuồng: PENS.lv) */
const vfPenLv = x => { for (const P of Object.values(PENS)) if (P.prod === x) return P.lv || 0; return 0; };
export const vfNeedLv = (g, ver = VF_VER) => { const k = vfTypeOf(g); if (!k) return 0; const b = vfBase(g), ft = facTypeOf(b); let L = Math.max(VF_TYPES[k].lv || 0, (RECIPES[b] && RECIPES[b].lv) || 0, (ft && FACS[ft].lv) || 0); for (const x of Object.keys(vfNeed(g, ver))) L = Math.max(L, (CROPS[x] && CROPS[x].lv) || 0, vfPenLv(x)); return L; };
/* 21/12/2026 (chủ web "ai đã đăng ký xưởng rồi thì bắt đầu từ xưởng sau sẽ luật mới"): ở ĐỢT đang bán lúc đổi luật (VF_LV_ROUND), người ĐÃ có suất ở xưởng đó vẫn mua thêm theo cấp cũ (VF_LV_OLD); người mới vào và mọi đợt sau theo vfNeedLv */
export const VF_LV_ROUND = { mut: 1, banh: 1, sua: 1, ruou: 0, mut2: 0, banh2: 1, sua2: 0, ruou2: 1, gio: 0, bbao: 0, kem: 0, tiec: 0, hqua: 0, rdua: 0, ckiwi: 0 };
export const VF_LV_OLD = { mut: 8, banh: 10, sua: 12, ruou: 14, mut2: 8, banh2: 10, sua2: 12, ruou2: 14, gio: 20, bbao: 20, kem: 20, tiec: 20, hqua: 20, rdua: 20, ckiwi: 20 };
export const vfBuyLv = (F, g, round = 0, ver = VF_VER) => { const k = vfTypeOf(g); if (!k) return 0; const had = ((F && F.vf && F.vf.s) || {})[k] > 0; return had && VF_LV_OLD[k] != null && (Math.floor(+round) || 0) <= (VF_LV_ROUND[k] || 0) ? VF_LV_OLD[k] : vfNeedLv(g, ver); };
export function vfBuy(F, g, sold, now, ver = VF_VER, round = 0) {
  const k = vfTypeOf(g); if (!k) return no('Chọn món để góp nguyên liệu.'); { const j = jailNo(F, now); if (j) return no(j); }
  { const L = vfBuyLv(F, g, round, ver); if ((F.lv || 1) < L) return no(`Cần cấp ${L} mới góp vào ${VF_TYPES[k].n} (phải đủ cấp làm ${GOODS[vfBase(g)].n} và đủ cấp có các nguyên liệu, có sẵn trong kho cũng chưa được).`); }
  if (loanOwed(F) > 0) return no('Bạn đang nợ ngân hàng, trả hết nợ rồi mới đầu tư được.');
  if (((sold && sold[k]) || 0) >= vfSlots(k)) return no(`${VF_TYPES[k].n} đã bán hết ${vfSlots(k)} suất rồi.`);
  const V = F.vf && typeof F.vf === 'object' ? F.vf : { s: {}, c: 0, b: {}, q: {}, d: 0, xr: 2 };
  if (V === F.vf) vfBump(F);   /* 20/12/2026: nâng suất cũ trước khi thêm suất mới (suất mới đã theo VF_ROI mới) */
  const fam = vfFam(k), famU = vfFamKeys(k).reduce((a, x) => a + ((V.s || {})[x] || 0) / vfDiv(x), 0);   // xưởng 1 + xưởng 2 cùng loại tính CHUNG theo ĐƠN VỊ SUẤT CŨ: tối đa VF_MAX_PER (1/3 một xưởng)
  if (famU + 1 / vfDiv(k) > VF_MAX_PER + 1e-9) return no(((V.s || {})[k] || 0) >= vfMaxPer(k) ? `Mỗi người chỉ được tối đa ${vfMaxPer(k)} suất (1/3) ở ${VF_TYPES[k].n}.` : `Bạn đã góp đủ phần tối đa (1/3) cho ${VF_TYPES[fam].n.replace('Xưởng ', '')} (tính chung các xưởng cùng món), không mua thêm được.`);
  const price = vfPrice(k); if (F.gold < price) return no(`Một suất ${VF_TYPES[k].n} cần ${fmN(price)} xu, bạn chưa đủ.`);
  const need = vfNeed(g, ver), lack = Object.entries(need).filter(([x, q]) => (F.inv[x] || 0) < q).map(([x, q]) => `${q - (F.inv[x] || 0)} ${THING[x].n}`);
  if (lack.length) return no('Còn thiếu nguyên liệu: ' + lack.join(', ') + '.');
  F.gold -= price; for (const [x, q] of Object.entries(need)) { F.inv[x] -= q; if (F.inv[x] <= 0) delete F.inv[x]; }
  V.s = { ...(V.s || {}) }; V.s[k] = (V.s[k] || 0) + 1; V.c = (V.c || 0) + price; V.b = { ...(V.b || {}) }; V.q = { ...(V.q || {}) }; const out = vfOut(g, ver); V.rv = { ...(V.rv || {}) }; V.rv[k] = Math.min(V.rv[k] || ver, ver); if (round > 0) V.r = { ...(V.r || {}), [k]: round }; V.b[g] = (V.b[g] || 0) + out; V.q[g] = (V.q[g] || 0) + out; if (!V.d) V.d = dayOf(now); F.vf = V;
  const left = vfSlots(k) - (((sold && sold[k]) || 0) + 1);
  return ok(`🏗️ Bạn mua 1 suất ${VF_TYPES[k].n} (${fmN(price)} xu + nguyên liệu), sẽ nhận về ${out} ${GOODS[vfBase(g)].n} ${GOODS[vfBase(g)].e}. Bạn có ${V.s[k]}/${vfMaxPer(k)} suất ở xưởng này.${left <= 0 ? ' 🎉 Bán hết suất, xưởng mở cửa!' : ` Còn ${left} suất.`}`, { type: k, opened: left <= 0 });
}
/* openAt: {loại: lúc xưởng mở cửa}; ngày trước khi mở không được tính. Bỏ trống (chế độ thử) thì tính từ ngày góp vốn */
export const AU_TICKET_VF = 0.15;   // 18/12/2026: mỗi xưởng làng giao hàng (mỗi lần bấm Nhận) có 15% rơi 1 vé mời đấu giá đất
export function vfClaim(F, sold, now, openAt, rnd = Math.random) {
  const V = F.vf; if (!V || !Object.values(V.s || {}).some(n => n > 0)) return no('Bạn chưa đầu tư vào Xưởng làng nào.');
  /* 17/12/2026 (người chơi báo: góp Sữa, bấm nhận sớm thì không nhận được phô mai): mốc nhận tính RIÊNG TỪNG XƯỞNG (V.dk[loại] = ngày nhận gần nhất của xưởng đó) thay vì một mốc chung V.d, và NGÀY XƯỞNG MỞ cũng tính là một ngày có hàng. Bấm Nhận lấy hết hàng của mọi xưởng đang mở đã tới hạn; xưởng mở sau lúc nhận xưởng khác vẫn nhận được ngay. V.d cũ chỉ còn dùng cho xưởng chưa có mốc riêng và đã mở TRƯỚC ngày V.d. */
  const today = dayOf(now), openDay = k => (openAt ? (openAt[k] == null ? today : dayOf(+openAt[k] || 0)) : 0), lastOf = k => { const o = openDay(k); if (V.dk && V.dk[k] != null) return +V.dk[k] || 0; if (!openAt) return V.d || today; return (V.d || 0) > o ? V.d : -1; };
  const dOf = k => Math.max(0, Math.min(VF_MAX_DAYS, today - (openAt ? Math.max(openDay(k) - 1, lastOf(k)) : lastOf(k))));
  const open0 = Object.keys(V.q || {}).filter(g => vfTypeOf(g) && V.q[g] > 0 && vfOpen(sold, vfTypeOf(g))), opened = open0.filter(g => dOf(vfTypeOf(g)) >= 1); if (!open0.length) return no('Xưởng của bạn chưa mở (chờ bán hết suất) hoặc không còn nguyên liệu chờ chế biến.');
  if (!opened.length) return no('Hôm nay bạn đã nhận hết hàng của các xưởng đang mở rồi, mai nhận tiếp nhé.');
  const xpGot = {}; for (const g of opened) { const k = vfTypeOf(g); if (xpGot[k] != null) continue; const left = Math.max(0, VF_DAYS - ((V.dd || {})[k] || 0)), dk = Math.min(dOf(k), left); xpGot[k] = dk; }
  const got = {}, gotK = {}; for (const g of opened) { const pend = V.q[g], per = Math.max(1, Math.ceil((V.b[g] || 0) * VF_RATE)), take = Math.min(pend, per * dOf(vfTypeOf(g))); V.q[g] = pend - take; if (V.q[g] <= 0) delete V.q[g]; F.inv[vfBase(g)] = (F.inv[vfBase(g)] || 0) + take; got[vfBase(g)] = (got[vfBase(g)] || 0) + take; gotK[g] = take; }
  V.d = today; V.dk = { ...(V.dk || {}) }; for (const g of opened) V.dk[vfTypeOf(g)] = today; V.dd = { ...(V.dd || {}) }; const xpLines = []; let xpTot = 0;
  for (const [k, dk] of Object.entries(xpGot)) { if (dk <= 0) continue; const mine = (V.s || {})[k] || 0, perDay = Math.round(vfXpd(k, vfRound(V.r, k)) * mine / vfDiv(k)), x = perDay * dk; V.dd[k] = (V.dd[k] || 0) + dk; xpTot += x; xpLines.push(`${VF_TYPES[k].n} ${mine} suất × ${dk} ngày = ${fmN(x)}`); }   /* 18/12/2026 (chủ web): kinh nghiệm TƯƠNG ỨNG PHẦN ĐÃ GÓP: xpd là mức cho trọn 1 suất cỡ cũ; mỗi suất nhỏ (chia vfDiv) được xpd/vfDiv mỗi ngày, góp bao nhiêu suất thì nhân bấy nhiêu (trước đây mỗi xưởng một mức cố định, không tính theo số suất) */
  if (xpTot > 0) addXp(F, xpTot);
  const byK = {}; for (const g of opened) { const k = vfTypeOf(g); (byK[k] = byK[k] || []).push(g); }
  const lines = Object.entries(byK).map(([k, gs]) => { const left = gs.map(g => (V.q || {})[g] || 0).reduce((a, x) => a + x, 0), dLeft = Math.max(0, VF_DAYS - ((V.dd || {})[k] || 0)); return `${VF_TYPES[k].n}: ${gs.map(g => `${gotK[g]} ${GOODS[vfBase(g)].e} ${GOODS[vfBase(g)].n}`).join(', ')}${left > 0 ? ` (còn ${left} món${dLeft > 0 ? `, ${dLeft} ngày nữa` : ''})` : ' (đã nhận hết)'}`; });
  let tk = 0; for (const k of Object.keys(byK)) if (rnd() < AU_TICKET_VF) tk++; if (tk) F.inv[AU_TICKET] = (F.inv[AU_TICKET] || 0) + tk;
  const gifts = []; for (const k of Object.keys(byK)) if (vfDone(V, k)) { const o = vfGift(F, k, rnd); if (o) gifts.push(vfGiftText(k, o)); }
  return ok(`🏭 Xưởng làng giao hàng vào Kho: ${lines.join(' · ')}.${tk ? ` 🎟️ Nhặt được ${tk} vé mời đấu giá đất!` : ''}${xpTot > 0 ? ` ✨ +${fmN(xpTot)} kinh nghiệm (${xpLines.join('; ')}).` : ''}${gifts.length ? ' ' + gifts.join(' · ') + '.' : ''}`, { got, xp: xpTot, tk, gifts: gifts.length });
}
/* 17/12/2026 (chủ web): XƯỞNG LÀM LẦN LƯỢT. Các ô là chỗ XẾP HÀNG: bỏ món vào ô, xưởng làm từng món một, món trước xong món sau mới bắt đầu (j.st = lúc bắt đầu làm; mẻ cũ chưa có st thì coi như bắt đầu lúc j.at). */
export const jobStart = j => (j.st != null ? +j.st : +j.at) || 0;
/* 18/12/2026: xưởng nhà làm lâu hơn. Mẻ xếp từ trước đó (chưa có j.tm) giữ thời gian cũ; mẻ mới ghi j.tm = thời gian lúc xếp. */
export const OLD_JOB_MS = { jam: 45 * MIN, cake: 60 * MIN, cheese: 90 * MIN, pie: 120 * MIN };
export const jobTime = j => (+j.tm > 0 ? +j.tm : OLD_JOB_MS[j.r] || (RECIPES[j.r] || {}).time || 0);
export const jobEnd = j => (RECIPES[j.r] ? jobStart(j) + jobTime(j) : Infinity);
export const jobReady = (j, now) => !!RECIPES[j.r] && now >= jobEnd(j);
export function startJob(F, rk, now) {
  const Rc = RECIPES[rk]; if (!Rc) return no('Không có công thức này.'); const ft = facTypeOf(rk), T = FACS[ft]; if (!T) return no('Món này chưa có xưởng.');
  if ((F.lv || 1) < Math.max(T.lv, Rc.lv || 0)) return no(`Cần cấp ${Math.max(T.lv, Rc.lv || 0)} mới làm được ${GOODS[rk].n}.`);
  const S = facPeek(F, ft), lv = S.lv || 0; if (!lv) return no(`Chưa có ${T.n}.`); S.j = S.j || {};
  if (Object.keys(S.j).length >= lv) return no('Hàng chờ của xưởng đã đầy ô, thu hàng xong hoặc mở thêm ô.');
  for (const [c, n] of Object.entries(Rc.need)) if ((F.inv[c] || 0) < n) return no(`Thiếu nguyên liệu: cần ${n} ${THING[c].n}.`);
  for (const [c, n] of Object.entries(Rc.need)) { F.inv[c] -= n; if (F.inv[c] <= 0) delete F.inv[c]; }
  const slot = Array.from({ length: T.costs.length }, (_, i) => 'j' + i).find(k => !S.j[k]); const last = Object.values(S.j).reduce((m, j) => Math.max(m, jobEnd(j) === Infinity ? 0 : jobEnd(j)), 0), st = Math.max(now, last); S.j[slot] = { r: rk, at: now, st, tm: Math.round(Rc.time * (1 - facCut(F, ft))) };
  return ok(st > now ? `Đã xếp ${GOODS[rk].n} ${GOODS[rk].e} vào hàng chờ, xưởng làm xong món trước sẽ làm món này.` : `Bắt đầu làm ${GOODS[rk].n} ${GOODS[rk].e}.`);
}
/* 21/12/2026 (oze, chủ web "thêm cái chức năng gỡ hàng trên xưởng"): GỠ một món CHƯA XONG (đang làm hoặc đang chờ) khỏi xưởng nhà: hoàn đủ nguyên liệu vào Kho, các món xếp sau dồn lên (món chờ bắt đầu ngay khi món trước nó xong; đang làm thì giữ nguyên). Món đã xong thì phải thu, không gỡ. */
export function cancelJob(F, ft, slot, now) {
  const T = FACS[ft]; if (!T) return no('Không có xưởng này.'); const S = facPeek(F, ft), j = (S.j || {})[slot]; if (!j || !/^j\d+$/.test(String(slot))) return no('Ô này không có món nào.');
  const Rc = RECIPES[j.r]; if (Rc && jobReady(j, now)) return no('Món này làm xong rồi, bấm Thu hàng nhé.');
  if (Rc) for (const [c, n] of Object.entries(Rc.need)) F.inv[c] = (F.inv[c] || 0) + n; delete S.j[slot];
  let prev = 0; for (const x of Object.values(S.j).filter(x => RECIPES[x.r]).sort((a, b) => jobStart(a) - jobStart(b))) { if (jobStart(x) <= now) { prev = Math.max(prev, jobEnd(x)); continue; } x.st = Math.max(now, prev); prev = jobEnd(x); }
  const G = GOODS[j.r] || { n: 'món', e: '' }; return ok(`Đã gỡ ${G.n} ${G.e} khỏi ${T.n}, hoàn ${Rc ? Object.entries(Rc.need).map(([c, n]) => n + ' ' + THING[c].e + ' ' + THING[c].n).join(', ') : 'nguyên liệu'} vào Kho.`);
}
/* 18/12/2026 LỖI ĐÃ SỬA: kết quả từng trả về khoá 'drop' (đồ rơi) trùng cờ 'drop' của server (transact: r.drop = không ghi) nên thu hàng xưởng không được lưu suốt từ 09:42 tới khi sửa. Đồ rơi giờ trả về ở 'got'. KHÔNG dùng tên 'drop' trong kết quả hành động. */
export function collectJobs(F, now, rnd = Math.random) {
  let n = 0; const drop = {}; for (const ft of Object.keys(FACS)) { const S = facPeek(F, ft); for (const [k, j] of Object.entries(S.j || {})) if (jobReady(j, now)) { const q = RECIPES[j.r]?.out || 1; F.inv[j.r] = (F.inv[j.r] || 0) + q; delete S.j[k]; n += q; if (rnd() < AU_TICKET_P) { F.inv[AU_TICKET] = (F.inv[AU_TICKET] || 0) + 1; drop[AU_TICKET] = (drop[AU_TICKET] || 0) + 1; } } }
  const dl = Object.entries(drop).map(([d, q]) => `${q > 1 ? q + ' ' : ''}${THING[d].e} ${THING[d].n}`).join(', ');
  return n ? ok(`Thu ${n} món từ xưởng.${dl ? ` 🎉 Nhặt được ${dl} (xem ở Kho; dùng vào phiên đấu giá đất ở Chợ)!` : ''}`, { n, got: drop, ...(dl ? { news: [`🟫 ${F.name} thu hàng xưởng nhặt được ${dl}!`] } : {}) }) : no('Chưa có món nào xong.');
}
/* nhân công: tự bắt sâu, TƯỚI NƯỚC (miễn phí), thu hoạch và gieo lại. 18/12/2026 (chủ web): có nút DỪNG/TIẾP TỤC (dừng thì thời gian thuê còn lại được giữ nguyên, F.wo.pl), CHỌN CÂY để gieo (F.wo.c; trống = gieo lại đúng cây vừa thu, và có chọn cây thì gieo luôn vào ô trống), và dùng PHÂN BÓN 🌿 / SIÊU TỐC ⚡ chỉ khi đã bật (F.wo.f / F.wo.b) VÀ đã mua sẵn phân trong kho (F.fz), không có phân thì không bón. */
export const woOf = F => { const o = F && F.wo && typeof F.wo === 'object' ? F.wo : {}, on = v => (v === undefined || v === null ? 1 : (v ? 1 : 0)); return { c: CROPS[o.c] ? o.c : '', f: o.f ? 1 : 0, b: o.b ? 1 : 0, sp: o.sp ? 1 : 0, sq: o.sq ? 1 : 0, ab: o.ab ? 1 : 0, ad: o.ad && typeof o.ad === 'object' ? { d: +o.ad.d || 0, n: +o.ad.n || 0 } : { d: 0, n: 0 }, w: on(o.w), s: on(o.s), h: on(o.h), pl: Math.max(0, +o.pl || 0) }; };   // w = tự tưới nước, s = tự bắt sâu, h = tự thu hoạch + gieo lại (mặc định bật); f/b = phân bón / siêu tốc (mặc định tắt)
/* 17/12/2026 (chủ web: tính lại giá thuê cho hợp lý): GIÁ THUÊ MỖI NGÀY THEO CẤP = 8 × cấp² (làm tròn 50, tối thiểu 100, tính tối đa đến cấp 30). Trước đây giá chung 3.000 xu: quá đắt với người cấp thấp (kiếm trung vị ~270 xu/ngày ở cấp 1–5, ~2.400 ở cấp 6–9), quá rẻ với cấp cao. Giá mới ≈ 20% thu nhập trung vị mỗi ngày của cấp đó. */
export const workerDay = lv => Math.max(100, Math.round(8 * Math.min(30, Math.max(1, Math.floor(+lv) || 1)) ** 2 / 50) * 50);
/* 17/12/2026 (chủ web: cân đối tiện lợi và lợi nhuận, KHÔNG lợi hơn tự trồng bằng tay, cho thuê THEO GIỜ): thuê theo GIỜ (giá giờ = giá ngày theo cấp / 24, tối thiểu 5 xu) + HOA HỒNG WORKER_CUT = 20% giá trị nông sản nhân công thu hoạch (trừ thẳng vào ví lúc thu). Nhờ hoa hồng, mỗi giờ nhân công làm chỉ ăn tối đa 80% so với chính bạn đứng thu hoạch giờ đó, nên tự làm luôn lợi hơn; nhân công chỉ hơn ở chỗ làm lúc bạn vắng. */
/* 18/12/2026 (chủ web): ⭐ YÊU THÍCH hàng xóm. F.fv = {mã người: giờ thêm}, tối đa FAV_MAX; server cộng/trừ bộ đếm công khai farm/fav/<mã> để có bảng top 3 được yêu thích nhất. */
export const FAV_MAX = 100;
export function favToggle(F, id, self, exists) {
  id = String(id || '').slice(0, 60); if (!id) return no('Chọn người cần lưu.'); if (id === self) return no('Không tự yêu thích chính mình được.');
  F.fv = F.fv && typeof F.fv === 'object' ? F.fv : {};
  if (F.fv[id]) { delete F.fv[id]; return ok('Đã bỏ khỏi danh sách yêu thích.', { on: false }); }
  if (!exists) return no('Người chơi này không còn nữa.'); if (Object.keys(F.fv).length >= FAV_MAX) return no(`Danh sách yêu thích tối đa ${FAV_MAX} người.`);
  F.fv[id] = Date.now(); return ok('⭐ Đã thêm vào yêu thích.', { on: true });
}
export const favTop = (cnt, rank, n = 3) => Object.entries(cnt || {}).filter(([id, v]) => +v > 0 && rank && rank[id]).sort((a, b) => b[1] - a[1] || (rank[b[0]].s || 0) - (rank[a[0]].s || 0)).slice(0, n).map(([id, v]) => ({ id, n: +v, name: rank[id].n }));
export const WORKER_CUT = 0.20;
export const workerHour = lv => Math.max(5, Math.round(workerDay(lv) / 24 / 5) * 5);
export function hireWorker(F, hours, now) {
  hours = Math.floor(+hours); if (!(hours >= 1)) return no('Thuê ít nhất 1 giờ.'); const W = woOf(F), paused = W.pl > 0, cur = paused ? W.pl : Math.max((F.wk || 0) - now, 0);
  if (cur + hours * HOUR > WORKER_MAX_DAYS * 24 * HOUR) return no(`Chỉ thuê trước tối đa ${WORKER_MAX_DAYS} ngày (${WORKER_MAX_DAYS * 24} giờ).`);
  const wh = workerHour(F.lv), cost = hours * wh; if (!spend(F, cost)) return no(`Cần ${cost} xu để thuê ${hours} giờ (${wh} xu/giờ theo cấp ${F.lv}).`);
  const txt = hours % 24 === 0 ? hours / 24 + ' ngày' : hours + ' giờ';
  if (paused) { F.wo = { ...W, pl: W.pl + hours * HOUR }; return ok(`Đã thuê thêm ${txt} (nhân công đang dừng, bấm Tiếp tục để làm việc).`); }
  F.wk = Math.max(F.wk || 0, now) + hours * HOUR; return ok(`Đã thuê nhân công ${txt}.`);
}
export function setWorker(F, o) {
  const W = woOf(F); if (o && 'c' in o) { if (o.c && !CROPS[o.c]) return no('Cây này không có.'); if (o.c && F.lv < CROPS[o.c].lv) return no(`Cần cấp ${CROPS[o.c].lv} mới chọn được ${CROPS[o.c].n}.`); W.c = o.c || ''; }
  for (const k of ['f', 'b', 'sp', 'sq', 'ab', 'w', 's', 'h']) if (o && k in o) W[k] = o[k] ? 1 : 0;
  F.wo = W; return ok('Đã lưu cài đặt nhân công.');
}
export function stopWorker(F, now) {
  if ((F.wk || 0) <= now && !(woOf(F).pl > 0)) return no('Nhân công đang không làm việc.'); F.wk = 0; F.wo = { ...woOf(F), pl: 0 }; return ok('⏹ Đã cho nhân công nghỉ việc hẳn (không hoàn tiền thuê).');
}
export function pauseWorker(F, now) {
  const W = woOf(F); if ((F.wk || 0) <= now) return no('Nhân công đang không làm việc.'); F.wo = { ...W, pl: (F.wk - now) + W.pl }; F.wk = 0; return ok('⏸ Đã cho nhân công dừng. Thời gian thuê còn lại được giữ nguyên.');
}
export function resumeWorker(F, now) {
  const W = woOf(F); if (!(W.pl > 0)) return no('Nhân công không ở trạng thái dừng.'); F.wk = Math.max(F.wk || 0, now) + W.pl; F.wo = { ...W, pl: 0 }; return ok('▶️ Nhân công đã làm việc lại.');
}
/* NHÂN CÔNG BÓN PHÂN: dùng phân còn trong kho trước; hết thì (nếu bật 💰 tự trả tiền) trừ xu thẳng, chỉ khi LỜI (giá trị đem lại ≥ giá) và trong hạn mức WORKER_BUY_CAP xu mỗi ngày (giờ Việt Nam), tiền lấy từ ví. Mỗi ô chỉ một loại phân tăng tốc. */
export const WORKER_BUY_CAP = 10000;
const workerFert = (F, W, k, i, now, r) => {
  const X = FERT[k], p = F.p['p' + i]; if (!X || !p || F.lv < X.lv) return false;
  if ((F.fz[k] || 0) > 0) return applyFert(F, i, k, now).ok;
  if (!W.ab) return false; const price = fertCost(k, p.c);   // 18/12/2026 (chủ web chọn phương án 2): đã chọn loại phân và bật 💰 thì nhân công BÓN LUÔN, KỂ CẢ BÓN LỖ (cây rẻ); vẫn trong hạn mức WORKER_BUY_CAP xu mỗi ngày và ví phải đủ xu
  const d = dayOf(now), ad = W.ad && W.ad.d === d ? W.ad : { d, n: 0 }; if (ad.n + price > WORKER_BUY_CAP || F.gold < price) return false;
  if (!applyFert(F, i, k, now).ok) return false; F.wo = { ...woOf(F), ad: { d, n: ad.n + price } }; W.ad = F.wo.ad; r.bought++; return true;
};
export function workerTick(F, now) {
  const r = { n: 0, idx: [], keys: [], gems: 0, vips: {}, mats: {}, ps: 0, water: 0, fert: 0, boost: 0, speed: 0, bought: 0, bugs: 0, fee: 0, fruit: 0, planted: 0 }; if ((F.wk || 0) <= now) return r;
  const W = woOf(F);
  for (let i = 0; i < F.n; i++) {
    let s = plotState(F, i, now);
    if (s.s === 'empty') { if (W.h && W.c && F.lv >= CROPS[W.c].lv && plant(F, i, W.c, now).ok) r.planted++; continue; }
    if (s.s === 'dead') continue;
    if (W.s) for (let g = 0; g < 20 && (s.bug || s.bugLate); g++) { const k = killBug(F, i, now); if (!k.ok) break; r.bugs++; r.keys.push(...k.keys); s = plotState(F, i, now); }
    if (s.s === 'ripe' && !s.soil && W.h) { const c = s.c, h = harvest(F, i, now, Math.random, Object.keys(r.vips).length > 0); if (h.ok) { r.ps += h.ps || 0;
        { const price = CROPS[c].price || 0, cut = Math.floor(WORKER_CUT * h.n * price), pay = Math.min(F.gold, cut), rem = cut - pay; F.gold -= pay; r.fee += pay;
          if (rem > 0 && price > 0) { const u = Math.min(F.inv[c] || 0, h.n, Math.round(rem / price)); if (u > 0) { F.inv[c] = (F.inv[c] || 0) - u; if (F.inv[c] <= 0) delete F.inv[c]; if (u * price > rem) F.gold += u * price - rem; r.fee += rem; r.fruit += u; } } }   /* 17/12/2026: làm tròn GẦN NHẤT (trước làm tròn lên) để cây rẻ như cà rốt không bị bán quá 20%: ví 0 xu, 3 cà rốt/ô bị bán mất 1 (33%) rồi gieo lại tốn 1, kho gần như không tăng */   // 17/12/2026 (chủ web): ví không đủ xu trả hoa hồng thì nhân công BÁN đúng số quả vừa thu (theo giá thu mua) để trả phần còn thiếu
        r.n += h.n; r.gems += h.gem || 0; for (const [k, q] of Object.entries(h.vips || {})) r.vips[k] = (r.vips[k] || 0) + q; for (const [k, q] of Object.entries(h.mats || {})) r.mats[k] = (r.mats[k] || 0) + q;   /* 17/12/2026: nhân công thu hoạch cũng NHẶT nguyên liệu và vật phẩm đặc biệt rơi ra như người thường, và được báo lại; như thu nhanh, mỗi lượt tối đa 1 vật phẩm đặc biệt */ r.idx.push(i); const nc = W.c || c; if (F.lv >= CROPS[nc].lv && plant(F, i, nc, now).ok) r.planted++; /* 17/12/2026 (chủ web): đã chọn cây nào thì CHỈ gieo cây đó; hết giống cây đã chọn thì để ô trống chờ, KHÔNG tự gieo cây khác (trước đây hết cà rốt là gieo lại cây vừa thu, ví dụ nho) */ } continue; }
    if (s.s === 'grow' && !s.soil) {
      if (W.w) for (let g = 0; g < WATER_MAX && ((F.p['p' + i] || {}).w || 0) < WATER_MAX; g++) { if (!water(F, i, now).ok) break; r.water++; }   // nước: tự tưới miễn phí (tắt được)
      { const pp = F.p['p' + i] || {};
        if (W.f && !pp.f && workerFert(F, W, 'fert', i, now, r)) r.fert++;
        if (!(pp.b || pp.sp || pp.sq)) {   // chọn MỘT loại tăng tốc, ưu tiên loại mạnh nhất đang bật
          if (W.b && workerFert(F, W, 'boost', i, now, r)) r.boost++;
          else if (W.sq && workerFert(F, W, 'speed2', i, now, r)) r.speed++;
          else if (W.sp && workerFert(F, W, 'speed', i, now, r)) r.speed++;
        } }
    }
  }
  return r;
}
/* chợ người chơi: mỗi người có MK_SLOTS_BASE ô bán (F.ml = { '0': {c,q,p,t}, ... }), mở thêm ô tốn xu (F.mslot = số ô mua thêm). Hàng giữ sẵn trong ô, người mua trả xu và nhận hàng ngay, tiền về người bán qua F.sale (kèm s = số ô) */
export const MK_SLOTS_BASE = 3, MK_SLOT_COSTS = [1000, 3000, 8000, 20000, 50000];   // mở ô thứ 4, 5, 6, 7, 8
export const MK_SLOTS_MAX = MK_SLOTS_BASE + MK_SLOT_COSTS.length;
export const slotsOf = F => Math.min(MK_SLOTS_MAX, MK_SLOTS_BASE + Math.max(0, Math.floor(+(F && F.mslot) || 0)));
export const slotCost = F => { const n = slotsOf(F) - MK_SLOTS_BASE; return n < MK_SLOT_COSTS.length ? MK_SLOT_COSTS[n] : 0; };
/* đọc các mặt hàng đang bán của một người (cả dạng cũ F.mk / rank.mk một món) -> [[ô, {c,q,p}]] */
/* 18/12/2026 (chủ web): TIN RAO TRÊN CHỢ QUÁ 24 GIỜ KHÔNG AI MUA THÌ TỰ XOÁ (hàng/xu hoàn về chủ tin khi chủ vào game). Người xem chợ không thấy và không mua được tin quá hạn (rank.ml/wl có lt = giờ đăng). */
export const LIST_TTL = HOUR;   // 16/12/2026 (chủ web): đơn RAO BÁN chỉ sống 1 GIỜ rồi tự gỡ khỏi chợ, hàng trả về kho (trước là 24 giờ)
/* 18/12/2026 (chủ web): BỎ HẠN tin rao trên chợ: rao bán và rao mua treo tới khi chủ gỡ hoặc có người mua/bán hết. NGOẠI LỆ giữ 1 giờ (LIST_TTL): rao bán TƯỢNG và CHÓ, vì đây là đồ bị trộm đem bán, hết giờ thì trả về chủ cũ/chùa. */
export const DAY_TTL = 7 * 24 * HOUR;   /* 19/12/2026 (chủ web: "đơn ở trên chợ 1 tuần hãy xoá 1 lần"): tin rao bán và rao mua sống 7 NGÀY (trước 1 ngày) rồi tự gỡ, hàng/xu trả về chủ tin; chó/tượng vẫn 1 giờ */   // 18/12/2026 (chủ web): tin rao bán và rao mua TỰ HẾT HẠN ĐÚNG 1 NGÀY (24 giờ) rồi gỡ khỏi chợ (hàng/xu giữ sẵn trả về chủ tin); NGOẠI LỆ: rao bán CHÓ và TƯỢNG (đồ trộm) vẫn 1 giờ (LIST_TTL)
export const WANT_TTL = DAY_TTL;
export const listTtl = m => (m && (m.c === 'dog' || m.c === 'statue') ? LIST_TTL : DAY_TTL);
export const listExpired = (v, now = Date.now(), ttl = listTtl(v)) => { const t = +(v && (v.lt || 0)) || 0; return t > 0 && now - t > ttl; };
/* 17/12/2026 (chủ web) CHÙA: tượng TRỘM nằm trong Kho kẻ trộm quá PAGODA_H giờ mà không được chưng/rao bán, hoặc rao bán hết hạn không ai mua, thì VỀ CHÙA (đánh dấu c:1 trong Kho CHỦ GỐC). Chủ lấy về bằng 🛺 xe rùa (collectChua). Tượng nhà mình đang chưng ở vườn người khác thì qua đó đẩy về bằng xe rùa (pushStatueHome). Hỏi vị trí tượng ở gian ⛩️ Chùa (tab Chợ). */
export const PAGODA_H = 8, DOG_PAGODA_D = 7;   // 17/12/2026 (chủ web): CHÓ trộm quá 7 ngày không nuôi/rao bán cũng về chùa
export const CHUA_ASK_FEE = 500;   // 17/12/2026 (chủ web): mỗi lần xin xăm hỏi chùa vị trí tượng tốn tiền
export function chuaAsk(F) { if (F.gold < CHUA_ASK_FEE) return no(`Hỏi chùa tốn ${CHUA_ASK_FEE} xu, bạn chưa đủ.`); F.gold -= CHUA_ASK_FEE; return ok(`🙏 Đã dâng ${CHUA_ASK_FEE} xu xin xăm hỏi chùa.`); }
export const cartCount = F => (F && F.inv && F.inv[ITEM_PFX + 'cart']) || 0;
export function collectChua(F, key) {
  const d = F.tg && F.tg[key]; if (!d || !d.c) return no('Tượng này không ở chùa.');
  if (cartCount(F) < 1) return no('Cần 🛺 xe rùa (mua ở Cửa hàng, từ cấp 10) để đẩy tượng từ chùa về.');
  F.inv[ITEM_PFX + 'cart']--; if (F.inv[ITEM_PFX + 'cart'] <= 0) delete F.inv[ITEM_PFX + 'cart']; delete d.c; delete d.x; delete d.st;
  return ok(`🛺 Đã dùng 1 xe rùa đẩy Tượng Thần Nông nhà ${d.o} (cấp ${d.l}) từ chùa về Kho của bạn.`);
}
export function collectChuaDog(F, key) {
  const d = F.dk && F.dk[key]; if (!d || !d.c) return no('Chó này không ở chùa.'); if (cartCount(F) < 1) return no('Cần 🛺 xe rùa (mua ở Cửa hàng, từ cấp 10) để đẩy chó từ chùa về.');
  F.inv[ITEM_PFX + 'cart']--; if (F.inv[ITEM_PFX + 'cart'] <= 0) delete F.inv[ITEM_PFX + 'cart']; delete d.c; delete d.x; delete d.st; return ok(`🛺 Đã dùng 1 xe rùa đẩy chó nhà ${d.o} từ chùa về Kho chó của bạn.`);
}
export const dogLeftMs = (d, now) => Math.max(0, (+d.st || +d.t || now) + DOG_PAGODA_D * 24 * HOUR - now);
export const statueLeftMs = (d, now) => Math.max(0, (+d.st || +d.t || now) + PAGODA_H * HOUR - now);
export function pushStatueHome(V, M, myId, where, now) {
  if (!V || V.id === myId) return no('Đây là vườn nhà bạn.'); if (V.dogAlways) return no('Vườn người máy không có tượng của bạn.');
  const d = where === 'ts' ? V.ts : (V.tx || {})[where]; if (!d || d.oid !== myId) return no('Không có tượng nhà bạn ở đây.');
  if (cartCount(M) < 1) return no('Cần 🛺 xe rùa (mua ở Cửa hàng, từ cấp 10) để đẩy tượng về.');
  M.tg = M.tg || {}; if (Object.keys(M.tg).length >= TG_MAX) return no(`Kho tượng của bạn đã đầy (${TG_MAX} tượng).`);
  if (where === 'ts') { V.ts = null; const k0 = Object.keys(V.tx || {})[0]; if (k0) { V.ts = V.tx[k0]; delete V.tx[k0]; } } else delete V.tx[where];
  stripSm(V); V.tsl = now; M.inv[ITEM_PFX + 'cart']--; if (M.inv[ITEM_PFX + 'cart'] <= 0) delete M.inv[ITEM_PFX + 'cart'];
  const nk = stKey(now); M.tg[nk] = { l: d.l, o: d.o, oid: d.oid, t: d.t || now };
  V.log = V.log || {}; const lk = 'l' + now.toString(36) + String(myId).slice(-3) + 'p', entry = { k: 'stapush', by: myId, bn: M.name, c: 'statue', n: 0, t: now, live: 0, sl: d.l }; V.log[lk] = entry;
  return ok(`🛺 Bạn dùng xe rùa đẩy Tượng Thần Nông nhà bạn (cấp ${d.l}) từ vườn ${V.name} về Kho.`, { log: { key: lk, entry } });
}
export function expireMarket(F, now) {
  const wait = (o, k) => Object.values(o || {}).some(x => x && (x.s == null || String(x.s) === String(k)));   /* ô còn đơn chưa chốt (có người vừa mua / vừa bán cho) thì chưa gỡ, nếu gỡ là nhân đôi hàng hoặc tiền. 17/12/2026: trước đây quên kiểm đơn F.fill của tin rao mua */
  let l = 0, w = 0; const ret = [];   // ret: tượng TRỘM hết hạn bán (1 giờ) ⇒ TRẢ VỀ CHỦ CŨ (17/12/2026, chủ web), không ở lại Kho kẻ trộm
  for (const [k, m] of Object.entries(F.ml || {})) if (m && +m.t > 0 && now - m.t > listTtl(m) && !wait(F.sale, k)) {
    const dd = m.c === 'dog' && F.dk ? F.dk[m.dk] : null;
    if (dd && dd.x && dd.oid && dd.oid !== F.id) { ret.push({ kind: 'dog', key: m.dk, oid: dd.oid, d: { o: dd.o, oid: dd.oid, t: dd.t || now, lv: dd.lv || 0, gl: dd.gl || 0, ul: dd.ul || 0, ...(dd.ty ? { ty: dd.ty } : {}), c: 1 } }); delete F.dk[m.dk]; delete F.ml[k]; l++; continue; }
    const d = m.c === 'statue' && F.tg ? F.tg[m.tg] : null;
    if (d && d.x && d.oid && d.oid !== F.id) { ret.push({ key: m.tg, oid: d.oid, d: { l: d.l, o: d.o, oid: d.oid, t: d.t || now, c: 1 } }); delete F.tg[m.tg]; delete F.ml[k]; l++; continue; }
    if (delist(F, k).ok) l++; }
  for (const [k, v] of Object.entries(F.wl || {})) if (v && +v.t > 0 && now - v.t > WANT_TTL && !wait(F.fill, k)) { if (wantCancel(F, k).ok) w++; }
  for (const [k, d] of Object.entries(F.tg || {})) if (d && d.x && !d.s && !d.c && d.oid && d.oid !== F.id && now - (+d.st || +d.t || now) > PAGODA_H * HOUR) { ret.push({ key: k, oid: d.oid, d: { l: d.l, o: d.o, oid: d.oid, t: d.t || now, c: 1 } }); delete F.tg[k]; l++; }   // 8 giờ tượng trộm nằm Kho (không thấy ánh sáng) ⇒ về chùa
  for (const [k, d] of Object.entries(F.dk || {})) if (d && d.x && !d.l && !d.c && d.oid && d.oid !== F.id && now - (+d.st || +d.t || now) > DOG_PAGODA_D * 24 * HOUR) { ret.push({ kind: 'dog', key: k, oid: d.oid, d: { o: d.o, oid: d.oid, t: d.t || now, lv: d.lv || 0, gl: d.gl || 0, ul: d.ul || 0, ...(d.ty ? { ty: d.ty } : {}), c: 1 } }); delete F.dk[k]; l++; }   // chó trộm quá 7 ngày không nuôi/rao bán ⇒ về chùa
  return { l, w, ret };
}
export const listingsOf = X => { if (!X) return []; const m = X.ml && typeof X.ml === 'object' ? Object.entries(X.ml).filter(([, v]) => v && v.q > 0 && !listExpired(v)) : []; return m.length || X.ml ? m : (X.mk && X.mk.q > 0 ? [['0', X.mk]] : []); };
/* ---- xin ăn ở Chợ: quỳ xin tối đa 50 xu một lần (rank/<id>/beg = {a, t}); ai đi chợ thấy thì cho, người cho trả đúng số xu xin, bảng tự xoá sau 10 phút ---- */
/* 19/12/2026 (chủ web, chốt lại): XIN ĂN. Người xin ghi SỐ XU muốn xin (1–BEG_ASK, người cho trả đúng số đó) + LỜI NHẮN (b.m); người cho cũng gửi kèm lời nhắn (quà .x). Trong lúc quỳ, HỆ THỐNG CỘNG THẲNG VÀO VÍ người xin BEG_PER_S xu mỗi giây (tối đa BEG_MS = 10 phút = BEG_MAX xu), tính lúc lời xin kết thúc: có người cho (gỡ ngay), tự đứng dậy, hoặc hết 10 phút (cộng ở lần thao tác kế tiếp, F.bgk = lúc bắt đầu quỳ). */
export const BEG_MS = 10 * MIN, BEG_DAILY = 5, BEG_MAX = 50, BEG_SEC_PER_XU = BEG_MS / 1000 / BEG_MAX, BEG_PER_S = 1 / BEG_SEC_PER_XU,   /* 19/12/2026 (chủ web): quỳ đủ 10 phút được 50 xu = 1 xu mỗi 12 giây */ BEG_ASK = 50, BEG_OLD_MAX = BEG_ASK, BEG_MSG = 80;
export const begMsg = x => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, BEG_MSG) : '');
export const begActive = (b, now) => !!b && now - (+b.t || 0) >= 0 && now - (+b.t || 0) < BEG_MS && (+b.v === 2 || (+b.a >= 1 && +b.a <= BEG_ASK));
export const begAmt = (b, now) => (+b.v === 2 ? Math.max(1, Math.min(BEG_ASK, Math.floor((now - (+b.t || 0)) / 1000))) : Math.min(BEG_ASK, Math.max(1, Math.floor(+b.a) || 1)));   /* số xu người cho phải trả (v2 = bản thử 19/12 trưa) */
export const begKneel = (t0, end) => Math.max(0, Math.min(BEG_MAX, Math.floor((end - t0) / 1000 / BEG_SEC_PER_XU)));   /* xu hệ thống cộng cho người quỳ */
/* lời xin kết thúc: cộng xu quỳ vào ví, trả về số xu (0 nếu không có lời xin đang tính) */
export function begEnd(F, now, credit = true) { const t0 = +F.bgk || 0; if (!t0) return 0; const x = begKneel(t0, Math.min(now, t0 + BEG_MS)); delete F.bgk; if (x > 0 && credit) { F.gold += x; F.bgx = (F.bgx || 0) + x; } return x; }   /* credit = false: chỉ tính số xu (người khác cho thì gửi qua quà để người xin thấy thông báo) */
export const begOver = (F, now) => !!F.bgk && now - (+F.bgk || 0) >= BEG_MS;
export function begStart(F, a, m, now) {
  a = Math.floor(+a); if (!(a >= 1)) return no('Nhập số xu muốn xin.'); if (a > BEG_ASK) return no(`Xin ăn mỗi lần tối đa ${BEG_ASK} xu thôi, đừng tham!`);
  if (F.bgk && now - F.bgk < BEG_MS) return no('Bạn đang quỳ xin rồi.');
  const d = dayOf(now); if (!F.bg || F.bg.d !== d) F.bg = { d, n: 0 }; if (F.bg.n >= BEG_DAILY) return no(`Hôm nay bạn đã quỳ xin ${BEG_DAILY} lần rồi, mai xin tiếp nhé.`);
  const bm = begMsg(m); F.bg.n++; F.bgt = (F.bgt || 0) + 1; F.bgk = now; return ok(`🙏 Bạn quỳ gối xin ăn ${a} xu. Trong lúc quỳ, làng thương cho thêm 1 xu mỗi ${BEG_SEC_PER_XU} giây (đủ ${BEG_MS / 60000} phút được ${BEG_MAX} xu), tính riêng với xu người khác cho!`, { a, t: now, ...(bm ? { bm } : {}) });
}
export const begRec = r => ({ a: r.a, t: r.t, ...(r.bm ? { m: r.bm } : {}) });   /* bản ghi rank/<id>/beg */
export function begGive(M, b, toId, myId, now) {
  if (toId === myId) return no('Không tự cho mình được.'); if (!begActive(b, now)) return no('Người này đã đứng dậy hoặc hết hạn xin rồi.');
  const a = begAmt(b, now); if (M.gold < a) return no(`Bạn không đủ ${a} xu để cho.`); { const w = moveOut(M, a, now); if (w) return no(w); } spend(M, a);
  return ok(`🤝 Bạn đã cho ${a} xu.`, { a, c: 'gold' });
}
/* ---- rao mua ở Chợ: người cần đồ đăng tin (F.wl = { '0': {c,q,p,t}, ... }, tối đa WANT_SLOTS), tiền giữ sẵn (q·p trừ lúc đăng). Ai có hàng bấm bán: nhận xu ngay, hàng về người rao qua F.fill ---- */
export const WANT_SLOTS = 3, WANT_MAX_Q = 999;
export const wantsOf = X => (X && X.wl && typeof X.wl === 'object' ? Object.entries(X.wl).filter(([, v]) => v && v.q > 0 && THING[v.c] && !listExpired(v, Date.now(), WANT_TTL)) : []);
export function wantPost(F, c, q, p, now, x) {
  if (THING[c] && THING[c].old) return no(`${THING[c].n} là cây đã bỏ, chỉ bán được cho thị trấn.`); 
  q = Math.floor(+q); p = Math.floor(+p); if (!sellable(c)) return no('Chọn món cần mua.');
  if (!(q >= 1) || !(p >= 1)) return no(x ? 'Nhập số lượng và số cái đưa đổi (ít nhất 1).' : 'Nhập số lượng và giá (ít nhất 1).'); if (q > WANT_MAX_Q) return no(`Mỗi tin rao mua tối đa ${WANT_MAX_Q} cái.`);
  { const w = moveWhy(F, tiltOf(x ? { c, x, xq: p } : { c, p }, q)[0], now, true); if (w) return no(`Giá này cao hơn ${FAIR} lần thị giá ${fmN(thiGia(c))} xu. ` + w); }
  F.wl = F.wl || {}; let slot = -1; for (let k = 0; k < WANT_SLOTS; k++) if (!F.wl[k]) { slot = k; break; }
  if (slot < 0) return no(`Bạn đang rao mua đủ ${WANT_SLOTS} tin rồi. Gỡ bớt một tin trước nhé.`);
  if (x) {   // đổi ngang: giữ sẵn q·p món x trong kho
    if (!sellable(x) || x === c) return no('Chọn món đưa đổi (khác món cần mua).'); if (p > MK_MAX_X) return no(`Đưa đổi tối đa ${MK_MAX_X} cái mỗi món.`);
    const need = q * p, have = F.inv[x] || 0; if (have < need) return no(`Rao đổi cần giữ sẵn ${need} ${THING[x].n}, bạn chỉ có ${have}.`);
    F.inv[x] = have - need; if (F.inv[x] <= 0) delete F.inv[x]; F.wl[slot] = { c, q, p: 0, x, xq: p, t: now };
    return ok(`📢 Đã rao mua ${q} ${THING[c].n}, trả ${p} ${THING[x].n}/cái (giữ sẵn ${need} ${THING[x].n}).`);
  }
  if (p > MK_MAX_PRICE) return no(`Giá mỗi cái tối đa ${MK_MAX_PRICE} xu.`); if (p > maxUnitPrice(c)) return no(`Giá ${THING[c].n} tối đa ${fmN(maxUnitPrice(c))} xu/cái (gấp ${MATS[c] ? MATS_MAX_X : MK_PRICE_MULT} lần giá thị trấn).`);
  const cost = q * p; if (F.gold < cost) return no(`Rao mua ${q} ${THING[c].n} giá ${p} xu/cái cần giữ sẵn ${fmN(cost)} xu, bạn chưa đủ.`);
  F.gold -= cost; F.wl[slot] = { c, q, p, t: now }; return ok(`📢 Đã rao mua ${q} ${THING[c].n}, giá ${p} xu/cái (giữ sẵn ${fmN(cost)} xu).`);
}
export function wantCancel(F, slot) {
  const w = F.wl && F.wl[slot]; if (!w) return no('Tin này không còn.'); if (Object.values(F.fill || {}).some(x => x && (x.s == null || String(x.s) === String(slot)))) return no('Có người vừa bán cho tin này, đơn đang chờ chốt. Đợi vài giây rồi gỡ nhé.');
  const pay = payOf(w), qn = Math.max(0, w.q), xu = qn * pay.p; F.gold += xu; clampGold(F); for (const i of pay.items) F.inv[i.k] = (F.inv[i.k] || 0) + qn * i.q; delete F.wl[slot];   // 18/12/2026: trả lại cả xu lẫn các món đã giữ sẵn
  const back = [...(xu ? [`${fmN(xu)} xu`] : []), ...pay.items.map(i => `${fmN(qn * i.q)} ${THING[i.k].n}`)].join(' + ');
  return ok(`Đã gỡ tin rao mua, nhận lại ${back || '0 xu'}.`);
}
export function wantFill(M, w, pending, q, buyerId, myId) {
  { const j = jailNo(M, Date.now()); if (j) return no(j); }
  q = Math.floor(+q); if (!w || !THING[w.c]) return no('Tin rao mua này không còn.');  if (buyerId === myId) return no('Không tự bán cho tin của mình.');
  const avail = (w.q || 0) - (pending || 0); if (!(q >= 1)) return no('Nhập số lượng muốn bán.'); if (q > avail) return no(`Người ta chỉ còn cần ${Math.max(0, avail)} cái.`);
  const have = M.inv[w.c] || 0; if (q > have) return no(`Bạn chỉ có ${have} ${THING[w.c].n}.`);
  { const t = moveOut(M, tiltOf(w, q)[1], Date.now(), true); if (t) return no('Giá này rẻ hơn thị giá quá nhiều. ' + t); }
  M.inv[w.c] = have - q; if (M.inv[w.c] <= 0) delete M.inv[w.c]; const pay = payOf(w), g = q * pay.p, o = {};
  M.gold += g; clampGold(M); pay.items.forEach((i, n) => { const get = q * i.q; M.inv[i.k] = (M.inv[i.k] || 0) + get; o[n ? 'yc' : 'xc'] = i.k; o[n ? 'yn' : 'xn'] = get; });
  const got = [...(g ? [`${fmN(g)} xu`] : []), ...pay.items.map(i => `${fmN(q * i.q)} ${THING[i.k].n}`)].join(' + ');
  return ok(pay.items.length && !g ? `Đã đổi ${q} ${THING[w.c].n} lấy ${got}.` : `Đã bán ${q} ${THING[w.c].n}, nhận ${got}.`, { q, g, c: w.c, ...o });
}
/* LỊCH SỬ MUA BÁN (F.tl, giữ 60 mục mới nhất): k = 'buy' bạn mua của người khác, 'sold' người khác mua của bạn, 'wsell' bạn bán cho tin rao mua của ai đó, 'wbuy' ai đó bán cho tin rao mua của bạn. Khoá cố định theo gốc giao dịch nên nạp lại hai lần không bị ghi đôi */
export const TL_MAX = 60, SOLD_MAX = 150;   // 17/12/2026: lịch sử BÁN ở Chợ giữ riêng tới 150 dòng (không bị mua/quà đẩy mất); các loại khác 60
export function tlAdd(F, key, e) {
  F.tl = F.tl && typeof F.tl === 'object' ? F.tl : {}; F.tl[key] = e;
  const ks = Object.keys(F.tl).sort((a, b) => ((F.tl[a] || {}).t || 0) - ((F.tl[b] || {}).t || 0));
  const sold = ks.filter(k => (F.tl[k] || {}).k === 'sold'), rest = ks.filter(k => (F.tl[k] || {}).k !== 'sold');
  while (sold.length > SOLD_MAX) delete F.tl[sold.shift()]; while (rest.length > TL_MAX) delete F.tl[rest.shift()];
}
const keyTime = k => { const t = parseInt(String(k).slice(0, -6), 36); return t > 1e12 && t < 4e12 ? t : 0; };   // khoá đơn cũ = giờ (base36) + 6 ký tự ngẫu nhiên
export function settleFills(F) {
  const out = []; F.wl = F.wl || {};
  for (const [fk, x] of Object.entries(F.fill || {})) { const q = Math.min(1e6, Math.max(0, Math.floor(+(x && x.q) || 0))); if (!q || !THING[x.c]) continue;
    F.inv[x.c] = (F.inv[x.c] || 0) + q; const w = F.wl[x.s]; tlAdd(F, 'f' + fk, { t: +x.t || keyTime(fk) || Date.now(), k: 'wbuy', n: String(x.bn || '?').slice(0, 24), c: x.c, q, g: w && w.p ? q * w.p : 0, ...(w ? (() => { const o = {}; payOf(w).items.forEach((i, n) => { o[n ? 'yc' : 'xc'] = i.k; o[n ? 'yn' : 'xn'] = q * i.q; }); return o; })() : {}) }); if (w && w.c === x.c) { w.q -= q; if (w.q <= 0) delete F.wl[x.s]; } out.push(`${q} ${THING[x.c].n} từ ${x.bn || '?'}`); }
  F.fill = {}; return out;
}
export function buySlot(F) {
  const c = slotCost(F); if (!c) return no(`Đã mở tối đa ${MK_SLOTS_MAX} ô bán.`); if (!spend(F, c)) return no(`Mở ô bán tiếp theo tốn ${fmN(c)} xu, bạn chưa đủ.`);
  F.mslot = (F.mslot || 0) + 1; return ok(`🏪 Đã mở thêm ô bán! Bạn có ${slotsOf(F)} ô.`);
}
/* bán: giá bằng xu (p) hoặc ĐỔI NGANG lấy món khác (x = món muốn nhận, xq = số cái mỗi 1 cái bán; khi đó p = 0) */
export const MK_MAX_X = 999;
export const barterOf = m => (m && m.x && THING[m.x] && +m.xq >= 1 ? { x: m.x, xq: Math.floor(+m.xq) } : null);
/* 18/12/2026 (chủ web): TIN RAO CÓ TỐI ĐA 3 Ô TRẢ/NHẬN CÙNG LÚC: xu (p, mỗi 1 cái, có thể 0) + món thứ nhất (x, xq) + món thứ hai (y, yq). Ví dụ 1 thảo mộc = 50 xu + 1 ớt bột; hoặc 1 ớt bột = 1 bột mì + 1 mật ong. Tin cũ (chỉ xu, hoặc chỉ một món) vẫn chạy như trước. */
export const payOf = m => { const items = []; if (m) for (const [kk, qq] of [['x', 'xq'], ['y', 'yq']]) { const k = m[kk], n = Math.floor(+m[qq]); if (k && THING[k] && n >= 1 && k !== m.c && !items.some(i => i.k === k)) items.push({ k, q: Math.min(MK_MAX_X, n) }); } return { p: Math.max(0, Math.floor(+(m && m.p)) || 0), items }; };
export const hasPay = m => { const o = payOf(m); return o.p >= 1 || o.items.length > 0 || !!(m && m.fr); };   // m.fr = 1: tin TẶNG MIỄN PHÍ (đăng chủ ý bỏ trống cả 3 ô)
export const isFree = m => !!(m && m.fr) && !hasPayReal(m);
const hasPayReal = m => { const o = payOf(m); return o.p >= 1 || o.items.length > 0; };
export const payRow = m => { const o = payOf(m); return { ...(m && m.fr ? { fr: 1 } : {}), ...(o.items[0] ? { x: o.items[0].k, xq: o.items[0].q } : {}), ...(o.items[1] ? { y: o.items[1].k, yq: o.items[1].q } : {}) }; };
export const xo = r => ({ ...(r.xc ? { xc: r.xc, xn: r.xn } : {}), ...(r.yc ? { yc: r.yc, yn: r.yn } : {}) });
export const xText = e => [['xc', 'xn'], ['yc', 'yn']].filter(([a]) => e && e[a] && THING[e[a]]).map(([a, b]) => `${fmN(Math.floor(+e[b]) || 0)} ${THING[e[a]].e} ${THING[e[a]].n}`).join(' + ');
export const heldText = w => { const o = payOf(w); return [...(o.p ? [`${fmN(w.q * o.p)} xu`] : []), ...o.items.map(i => `${fmN(w.q * i.q)} ${THING[i.k].n}`)].join(' + ') || '0 xu'; };
export const itemsText = (o, q = 1) => (o.items || []).map(i => `${i.q * q} ${THING[i.k].e} ${THING[i.k].n}`).join(' + ');
export const priceText = m => { const o = payOf(m), A = THING[m && m.c] || { e: '', n: 'món này' }; if (!o.items.length && o.p < 1 && m && m.fr) return '🎁 TẶNG MIỄN PHÍ'; if (!o.items.length) return `${fmN(o.p)} xu mỗi cái`; const parts = [...(o.p >= 1 ? [`${fmN(o.p)} xu`] : []), ...o.items.map(i => `${i.q} ${THING[i.k].e} ${THING[i.k].n}`)]; return `1 ${A.e} ${A.n} = ${parts.join(' + ')}${o.p >= 1 ? '' : ' (đổi)'}`; };   // 17/12/2026: viết lại cho dễ hiểu: 1 Nấm = 2 Mật ong
/* 16/12/2026 CHỐNG BÁN GIẢ (chủ web duyệt 1+2+3): (1) trần giá mỗi cái = MK_PRICE_MULT × giá bán thị trấn (tối thiểu MK_PRICE_MIN; chó/tượng có trần riêng); (2) tài khoản dưới cấp MK_NEWBIE_LV chỉ mua tối đa MK_NEWBIE_BUY xu mỗi đơn; (3) người bán chỉ nhận xu nếu người mua có đủ "lịch sử kiếm tiền" (earn + MK_NEWBIE_BUY ≥ giá đơn) (kiểm ở farm.html saleVerdict). Gốc rễ (không có đăng nhập thật) chưa giải quyết được: kẻ ghi trực tiếp vào dữ liệu vẫn qua mặt được, đây chỉ là lớp chặn. */
export const SALE_NOPROOF_MAX = 300;   // đơn bán trên mức này mà KHÔNG tìm thấy dấu thanh toán trong nhật ký người mua thì HUỶ (trước đây nhật ký người mua bị cắt/trống là cho qua ⇒ lỗ hổng bản ghi giả)
export const MK_PRICE_MULT = 20, MK_PRICE_MIN = 100, MK_NEWBIE_LV = 3, MK_NEWBIE_BUY = 200;
export const MATS_MAX_X = 100;   // 18/12/2026 (chủ web): giá rao tối đa của nguyên liệu rơi = 100 lần giá gốc (mật ong 33 → 3.300 xu/cái)
export const maxUnitPrice = c => c === 'dog' ? 8000 : c === 'statue' ? 20000 : MATS[c] ? MATS[c].price * MATS_MAX_X : Math.min(MK_MAX_PRICE, Math.max(MK_PRICE_MIN, ((THING[c] || {}).price || 0) * MK_PRICE_MULT));
/* 18/12/2026: đăng bán / rao mua với tối đa 3 ô: xu + món 1 + món 2 (pay = { p, x, xq, y, yq }) */
function payChecks(c, pay, free) {
  const p = Math.floor(+pay.p) || 0, items = [];
  for (const [kk, qq] of [['x', 'xq'], ['y', 'yq']]) { const k = pay[kk]; if (!k) continue; const n = Math.floor(+pay[qq]); if (!sellable(k) || k === c) return { e: 'Món trả/nhận phải khác món đang rao.' }; if (items.some(i => i.k === k)) return { e: 'Hai món trả/nhận phải khác nhau.' }; if (!(n >= 1)) return { e: `Nhập số ${THING[k].n} (ít nhất 1).` }; if (n > MK_MAX_X) return { e: `Mỗi món tối đa ${MK_MAX_X} cái.` }; items.push({ k, q: n }); }
  if (p < 0) return { e: 'Số xu không hợp lệ.' }; if (p < 1 && !items.length) { if (!free) return { e: 'Nhập số xu hoặc chọn ít nhất một món. Muốn tặng miễn phí thì bấm nút 🎁 Tặng miễn phí.' }; return { p: 0, items, ent: { p: 0, fr: 1 } }; }
  if (p > MK_MAX_PRICE) return { e: `Giá mỗi cái tối đa ${MK_MAX_PRICE} xu.` }; if (p > maxUnitPrice(c)) return { e: `Giá ${THING[c].n} tối đa ${fmN(maxUnitPrice(c))} xu/cái (gấp ${MATS[c] ? MATS_MAX_X : MK_PRICE_MULT} lần giá thị trấn).` };
  return { p, items, ent: { p, ...(items[0] ? { x: items[0].k, xq: items[0].q } : {}), ...(items[1] ? { y: items[1].k, yq: items[1].q } : {}) } };
}
export function listItem2(F, c, q, pay, now, free) {
  if (THING[c] && THING[c].old) return no(`${THING[c].n} là cây đã bỏ, chỉ bán được cho thị trấn.`); 
  q = Math.floor(+q); if (!sellable(c)) return no('Chọn món để bán.'); if (!(q >= 1)) return no('Nhập số lượng muốn bán.');
  const v = payChecks(c, pay || {}, !!free); if (v.e) return no(v.e); const ent = { c, q, ...v.ent, t: now };
  { const w = moveWhy(F, tiltOf(ent, q)[1], now, !ent.fr); if (w) return no(`Giá quá rẻ so với thị giá ${fmN(thiGia(c))} xu. ` + w); }
  F.ml = F.ml || {}; let slot = -1; for (let k = 0; k < slotsOf(F); k++) if (!F.ml[k]) { slot = k; break; }
  if (slot < 0) return no(`Các ô bán đã đầy (${slotsOf(F)} ô). Gỡ bớt một món hoặc mở thêm ô bán.`);
  const have = F.inv[c] || 0; if (q > have) return no(`Bạn chỉ có ${have} ${THING[c].n}.`);
  F.inv[c] = have - q; if (F.inv[c] <= 0) delete F.inv[c]; F.ml[slot] = ent;
  return ok(v.ent.fr ? `🎁 Đã đăng TẶNG MIỄN PHÍ ${q} ${THING[c].n} (ô ${slot + 1}). Ai bấm nhận thì lấy, bạn không nhận lại gì.` : `Đã đăng bán ${q} ${THING[c].n}, ${priceText({ c, ...v.ent })} (ô ${slot + 1}).`);
}
export function wantPost2(F, c, q, pay, now) {
  if (THING[c] && THING[c].old) return no(`${THING[c].n} là cây đã bỏ, chỉ bán được cho thị trấn.`); 
  q = Math.floor(+q); if (!sellable(c)) return no('Chọn món cần mua.'); if (!(q >= 1)) return no('Nhập số lượng cần mua.'); if (q > WANT_MAX_Q) return no(`Mỗi tin rao mua tối đa ${WANT_MAX_Q} cái.`);
  const v = payChecks(c, pay || {}); if (v.e) return no(v.e); const ent = { c, q, ...v.ent, t: now };
  { const w = moveWhy(F, tiltOf(ent, q)[0], now, true); if (w) return no(`Giá này cao hơn ${FAIR} lần thị giá ${fmN(thiGia(c))} xu. ` + w); }
  F.wl = F.wl || {}; let slot = -1; for (let k = 0; k < WANT_SLOTS; k++) if (!F.wl[k]) { slot = k; break; }
  if (slot < 0) return no(`Bạn đang rao mua đủ ${WANT_SLOTS} tin rồi. Gỡ bớt một tin trước nhé.`);
  const cost = q * v.p; if (F.gold < cost) return no(`Rao mua cần giữ sẵn ${fmN(cost)} xu, bạn chưa đủ.`);
  for (const i of v.items) { const need = q * i.q, have = F.inv[i.k] || 0; if (have < need) return no(`Rao mua cần giữ sẵn ${fmN(need)} ${THING[i.k].n}, bạn chỉ có ${have}.`); }
  F.gold -= cost; for (const i of v.items) { F.inv[i.k] -= q * i.q; if (F.inv[i.k] <= 0) delete F.inv[i.k]; } F.wl[slot] = ent;
  return ok(`📢 Đã rao mua ${q} ${THING[c].n}, trả ${[...(v.p ? [`${fmN(v.p)} xu`] : []), ...v.items.map(i => `${i.q} ${THING[i.k].n}`)].join(' + ')} mỗi cái (giữ sẵn ${[...(cost ? [`${fmN(cost)} xu`] : []), ...v.items.map(i => `${fmN(q * i.q)} ${THING[i.k].n}`)].join(' + ')}).`);
}
export function listItem(F, c, q, p, now, x) {
  if (THING[c] && THING[c].old) return no(`${THING[c].n} là cây đã bỏ, chỉ bán được cho thị trấn.`); 
  q = Math.floor(+q); p = Math.floor(+p); if (!sellable(c)) return no('Chọn món để bán.'); if (THING[c].nt) return no(`${THING[c].n} không rao bán hay đổi được, phải tự nhặt.`);
  if (!(q >= 1) || !(p >= 1)) return no(x ? 'Nhập số lượng và số cái muốn đổi (ít nhất 1).' : 'Nhập số lượng và giá (ít nhất 1).');
  let ent;
  if (x) { if (!sellable(x) || x === c) return no('Chọn món muốn đổi lấy (khác món đang bán).'); if (p > MK_MAX_X) return no(`Đổi tối đa ${MK_MAX_X} cái mỗi lần.`); ent = { c, q, p: 0, x, xq: p, t: now }; }
  else { if (p > MK_MAX_PRICE) return no(`Giá mỗi cái tối đa ${MK_MAX_PRICE} xu.`); if (p > maxUnitPrice(c)) return no(`Giá ${THING[c].n} tối đa ${fmN(maxUnitPrice(c))} xu/cái (gấp ${MATS[c] ? MATS_MAX_X : MK_PRICE_MULT} lần giá thị trấn).`); ent = { c, q, p, t: now }; }
  { const w = moveWhy(F, tiltOf(ent, q)[1], now, !ent.fr); if (w) return no(`Giá quá rẻ so với thị giá ${fmN(thiGia(c))} xu. ` + w); }
  F.ml = F.ml || {}; let slot = -1; for (let k = 0; k < slotsOf(F); k++) if (!F.ml[k]) { slot = k; break; }
  if (slot < 0) return no(`Các ô bán đã đầy (${slotsOf(F)} ô). Gỡ bớt một món hoặc mở thêm ô bán.`);
  const have = F.inv[c] || 0; if (q > have) return no(`Bạn chỉ có ${have} ${THING[c].n}.`);
  F.inv[c] = have - q; if (F.inv[c] <= 0) delete F.inv[c]; F.ml[slot] = ent;
  return ok(`Đã đăng bán ${q} ${THING[c].n}, ${x ? `đổi lấy ${p} ${THING[x].n}/cái` : `giá ${p} xu/cái`} (ô ${slot + 1}).`);
}
/* 16/12/2026 SỬA LỖI NHÂN ĐÔI HÀNG (vu báo): đăng bán số lượng lớn giá 1, tài khoản khác mua, người bán gỡ hàng NGAY trước khi nhận đơn ⇒ hàng về kho đủ số lượng mà người mua cũng đã nhận hàng. Giờ gỡ hàng phải trừ phần đã có người mua (đơn chờ F.sale của ô đó), chưa nhận đơn thì gỡ không được. */
export const pendingOf = (F, slot, c) => Object.values(F.sale || {}).reduce((a, x) => a + ((x && (x.s != null ? String(x.s) === String(slot) : x.c === c)) ? (+(x && x.q) || 0) : 0), 0);
export function delist(F, slot) { const m = F.ml && F.ml[slot]; if (!m) return no('Ô này không có hàng.'); if (m.c !== 'dog' && m.c !== 'statue' && pendingOf(F, slot, m.c) > 0) return no('Có người vừa mua hàng này, đơn đang chờ xử lý. Đợi vài giây cho nhận tiền xong rồi hãy gỡ nhé.'); if (m.c === 'dog') { if (F.dk && F.dk[m.dk]) F.dk[m.dk].l = 0; delete F.ml[slot]; return ok('Đã gỡ chó khỏi chợ, chó về kho chó.'); } if (m.c === 'statue') { if (F.tg && F.tg[m.tg]) F.tg[m.tg].s = 0; delete F.ml[slot]; return ok('Đã gỡ tượng khỏi chợ, tượng về Kho.'); } F.inv[m.c] = (F.inv[m.c] || 0) + m.q; delete F.ml[slot]; return ok('Đã gỡ hàng khỏi chợ, hàng về kho.'); }
const fmN = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export function marketBuy(M, mk, pending, q, sellerId, myId, now = Date.now()) {   /* now: giờ server truyền vào (trước dùng Date.now() làm test giờ cố định hỏng sau 1 ngày) */
  { const j = jailNo(M, now); if (j) return no(j); }
  q = Math.floor(+q); if (!mk || !THING[mk.c]) return no('Hàng này không còn.'); if (+mk.t > 0 && now - mk.t > listTtl(mk)) return no(`Tin rao này đã quá ${listTtl(mk) >= DAY_TTL ? Math.round(DAY_TTL / (24 * HOUR)) + ' ngày' : '1 giờ'} nên hết hạn, không mua được nữa.`); if (sellerId === myId) return no('Không tự mua hàng của mình.');
  if (!hasPay(mk)) return no('Tin rao này không có giá hợp lệ, không mua được (bạn chưa mất gì).');   // chặn mua miễn phí / NaN do tin rao lỗi
  const avail = (mk.q || 0) - (pending || 0); if (!(q >= 1)) return no('Nhập số lượng muốn mua.'); if (q > avail) return no(`Chỉ còn ${Math.max(0, avail)} cái.`);
  if (+mk.p > 0 && +mk.p > maxUnitPrice(mk.c)) return no(`Tin rao này có giá quá cao so với giá trị món (tối đa ${fmN(maxUnitPrice(mk.c))} xu/cái), không mua được.`);
  if ((M.lv || 1) < MK_NEWBIE_LV && !payOf(mk).items.length && q * (+mk.p || 0) > MK_NEWBIE_BUY) return no(`Tài khoản dưới cấp ${MK_NEWBIE_LV} chỉ mua tối đa ${MK_NEWBIE_BUY} xu mỗi đơn.`);
  if (mk.c === 'statue' || mk.c === 'dog') { const w = tradeWhy(M); if (w) return no(w); }
  { const v = tiltOf(mk, q)[0], w = v > 0 && moveWhy(M, v, now, !mk.fr); if (w) return no(`Giá này cao hơn ${FAIR} lần thị giá. ` + w); }
  if (mk.c === 'statue') {   // tượng: mua về cất vào Kho (ghi rõ tượng nhà ai, cấp mấy)
    M.tg = M.tg || {}; if (Object.keys(M.tg).length >= TG_MAX) return no(`Kho tượng đã đầy (${TG_MAX} tượng), chưng hoặc rao bán bớt đã.`);
    const cost = Math.max(1, Math.floor(+mk.p) || 0); if (M.gold < cost) return no(`Cần ${cost} xu.`); M.gold -= cost;
    const nk = 's' + (Date.now() % 1e9).toString(36) + Math.random().toString(36).slice(2, 5); M.tg[nk] = { l: Math.max(1, Math.min(STATUE_MAX, +mk.sl || 1)), o: String(mk.so || '?').slice(0, 24), oid: String(mk.sv || ''), t: Date.now() };
    return ok(`Đã mua ${THING.statue.e} Tượng Thần Nông nhà ${mk.so || '?'} (cấp ${mk.sl || 1}, giảm ${Math.round(statueCut(+mk.sl || 1) * 100)}% thời gian trồng) với ${cost} xu. Vào Kho để chưng vào vườn!`, { cost, c: 'statue', q: 1, srcTg: mk.tg });
  }
  if (mk.c === 'dog') {   // chó trộm được: mua về cất vào kho chó của mình (ghi rõ chó nhà ai)
    M.dk = M.dk || {}; if (Object.keys(M.dk).length >= DK_MAX) return no(`Kho chó đã đầy (${DK_MAX} con), nuôi hoặc rao bán bớt đã.`);
    const cost = Math.max(1, Math.floor(+mk.p) || 0); if (M.gold < cost) return no(`Cần ${cost} xu.`); M.gold -= cost;
    const nk = 'd' + (Date.now() % 1e9).toString(36) + Math.random().toString(36).slice(2, 5); M.dk[nk] = { o: String(mk.o || '?').slice(0, 24), oid: String(mk.vo || ''), t: Date.now(), lv: +mk.lv || 0, gl: +mk.gl || 0, ul: +mk.ul || 0, ...(DOGTY[mk.ty] ? { ty: mk.ty } : {}) };
    return ok(`Đã mua chó nhà ${mk.o || '?'} với ${cost} xu, chó vào kho chó của bạn. Vào tab Kho, bấm 🏠 Nuôi để đón chó về nhà!`, { cost, c: 'dog', q: 1, dogKey: nk, srcKey: mk.dk });
  }
  const pay = payOf(mk), xu = q * pay.p;   // 18/12/2026: trả đủ cả xu lẫn tối đa 2 món
  if (M.gold < xu) return no(`Cần ${fmN(xu)} xu.`);
  for (const i of pay.items) { const need = q * i.q, have = M.inv[i.k] || 0; if (have < need) return no(`Cần ${fmN(need)} ${THING[i.k].n} để mua, bạn chỉ có ${have}.`); }
  if (xu) M.gold -= xu; const o = {};
  pay.items.forEach((i, n) => { const need = q * i.q; M.inv[i.k] -= need; if (M.inv[i.k] <= 0) delete M.inv[i.k]; o[n ? 'yc' : 'xc'] = i.k; o[n ? 'yn' : 'xn'] = need; });
  M.inv[mk.c] = (M.inv[mk.c] || 0) + q; moveOut(M, tiltOf(mk, q)[0], Date.now(), !mk.fr);
  const what = [...(xu ? [`${fmN(xu)} xu`] : []), ...pay.items.map(i => `${fmN(q * i.q)} ${THING[i.k].n}`)].join(' + ');
  return ok(!pay.items.length && !xu ? `🎁 Bạn nhận miễn phí ${q} ${THING[mk.c].n}.` : pay.items.length && !xu ? `Đã đổi ${what} lấy ${q} ${THING[mk.c].n}.` : `Đã mua ${q} ${THING[mk.c].n} với ${what}.`, { cost: xu, c: mk.c, q, ...o });
}
export function settleSales(F) {
  let g = 0, q = 0, xi = 0; const per = {}; F.ml = F.ml || {}; const agg = {};   // agg: gộp theo người mua + món để báo buổi sáng
  for (const [sk, x] of Object.entries(F.sale || {})) {
    const gg = Math.max(0, +(x && x.g) || 0), qq = Math.max(0, +(x && x.q) || 0); g += gg; q += qq;
    if (x && THING[x.c]) { const ak = String(x.bn || '?') + '|' + x.c + '|' + (x.xc || '') + '|' + (x.yc || ''); const o = agg[ak] || (agg[ak] = { n: String(x.bn || '?').slice(0, 24), c: x.c, q: 0, g: 0, xc: x.xc || '', xn: 0, yc: x.yc || '', yn: 0 }); o.q += qq; o.g += gg; o.xn += Math.floor(+x.xn) || 0; o.yn += Math.floor(+x.yn) || 0; }
    if (x && THING[x.c]) tlAdd(F, 's' + sk, { t: +x.t || keyTime(sk) || Date.now(), k: 'sold', n: String(x.bn || '?').slice(0, 24), c: x.c, q: qq, g: gg, ...(x.xc && THING[x.xc] ? { xc: x.xc, xn: Math.floor(+x.xn) || 0 } : {}), ...(x.yc && THING[x.yc] ? { yc: x.yc, yn: Math.floor(+x.yn) || 0 } : {}) });
    for (const [kc, kn] of [['xc', 'xn'], ['yc', 'yn']]) if (x && x[kc] && THING[x[kc]]) { const xn = Math.min(1e6, Math.max(0, Math.floor(+x[kn]) || 0)); if (xn) { F.inv[x[kc]] = (F.inv[x[kc]] || 0) + xn; xi += xn; } }
    const ks = Object.keys(F.ml), k = x && x.s != null ? (F.ml[x.s] && F.ml[x.s].c === x.c ? String(x.s) : undefined) : (ks.find(i => F.ml[i] && F.ml[i].c === (x && x.c)) ?? (ks.length === 1 ? ks[0] : undefined));   // đơn cũ không ghi ô thì khớp theo loại hàng; đơn có ghi ô mà ô đã trống (chó, tượng đã giao đi) thì thôi, KHÔNG trừ sang tin khác
    if (k != null) per[k] = (per[k] || 0) + qq;
  }
  F._sd = Object.values(agg).sort((a, b) => b.g - a.g);   // chi tiết lần bán vừa nhận (không lưu)
  F.sale = {}; F._sx = 0; if (!g && !q && !xi) return 0; F.gold += g; clampGold(F);
  for (const [k, n] of Object.entries(per)) { F.ml[k].q -= n; if (F.ml[k].q <= 0) { if (F.ml[k].c === 'dog' && F.dk) delete F.dk[F.ml[k].dk]; if (F.ml[k].c === 'statue' && F.tg) delete F.tg[F.ml[k].tg]; delete F.ml[k]; } }
  F._sx = xi; return g;
}
/* tặng quà: c = 'gold' hoặc mã món trong kho */
export function sendGift(F, c, q, now = Date.now()) {
  { const j = jailNo(F, Date.now()); if (j) return no(j); }
  q = Math.floor(+q); if (!(q >= 1)) return no('Nhập số lượng.');
  if (c === 'gold') { if (F.gold < q) return no('Không đủ xu để tặng.'); const w = moveOut(F, q, now); if (w) return no(w); spend(F, q); return ok(`Đã gửi ${q} xu.`, { c, q }); }
  if (!THING[c]) return no('Chọn món để tặng.'); if (THING[c].noMk) return no(THING[c].tet ? `${THING[c].n} là cây của sự kiện, không tặng được.` : `${THING[c].n} là quà riêng, không tặng lại được.`); if (c === 'statue') return no('🗿 Tượng không tặng được, chỉ rao bán ở Chợ hoặc trả lại cho người bị trộm.'); if (THING[c].vip) return no('Vật phẩm đặc biệt không tặng được, muốn nhượng lại thì rao bán ở Chợ.'); if (THING[c].nt) return no(`${THING[c].n} không tặng được, phải tự nhặt.`); if (THING[c].old) return no(`${THING[c].n} là cây đã bỏ, chỉ bán được cho thị trấn.`); const have = F.inv[c] || 0; if (q > have) return no(`Bạn chỉ có ${have} ${THING[c].n}.`); { const w = moveOut(F, q * thiGia(c), now); if (w) return no(w); }
  F.inv[c] = have - q; if (F.inv[c] <= 0) delete F.inv[c]; return ok(`Đã gửi ${q} ${THING[c].n}.`, { c, q });
}
export function takeGifts(F) {
  const out = []; for (const [gk, g] of Object.entries(F.gift || {})) { const q = Math.min(1e7, Math.max(0, Math.floor(+(g && g.q) || 0))); if (!q) continue;
    if (g && (g.c === 'gold' || THING[g.c])) tlAdd(F, 'r' + gk, { t: +g.t || keyTime(gk) || Date.now(), k: g.b ? 'begr' : /^Hoàn/.test(String(g.bn || '')) ? 'refr' : 'giftr', n: String(g.bn || '?').slice(0, 24), c: g.c, q, ...(g.x ? { x: String(g.x).slice(0, BEG_MSG) } : {}), ...(g.c === 'gold' ? { g: q } : {}) });   // 16/12/2026: ghi lịch sử mọi quà/xin ăn nhận được
    if (g.c === 'gold') { F.gold += q; if (g.b) F.bgx = (F.bgx || 0) + q; out.push(`${q} xu từ ${g.bn || '?'}${g.x ? ` 💬 “${String(g.x).slice(0, BEG_MSG)}”` : ''}`); } else if (THING[g.c]) { F.inv[g.c] = (F.inv[g.c] || 0) + q; out.push(`${q} ${THING[g.c].n} từ ${g.bn || '?'}`); } }
  F.gift = {}; clampGold(F); return out;
}

/* ---- lời thoại vui khi kẻ xấu gặp hạn ---- */
const pick = (a, now) => a[Math.floor(now / 1000) % a.length];
const fill = (t, o) => t.replace(/\{(\w)\}/g, (_, k) => o[k]);
const DOG = {
  steal: ['🐕 Đang nẫng {c} thì chó nhà {v} táp mông! Chạy té khói, rớt ví mất {f} xu.', '🐕 Chó nhà {v} phi tới ngoạm ống quần, bạn bỏ cả dép chạy, xu rơi lả tả ({f} xu).'],
  pen: ['🐕 Đang rình {c} thì chó nhà {v} sủa vang, bạn ngã ngửa, rớt {f} xu.', '🐕 Chó nhà {v} cắn mông bạn đang ôm {c}, ví rớt mất {f} xu.'],
  bug: ['🐕 Đang thả sâu thì chó nhà {v} táp tay, sâu bò ngược lên áo, rớt {f} xu.'],
  poo: ['🐕 Đang nhổ cây thì chó nhà {v} rượt, té sấp mặt, rớt {f} xu.'],
  stasteal: ['🐕 Đang định khiêng tượng nhà {v} thì chó nhà nó sủa vang, cắn ống quần, bạn bỏ chạy rớt {f} xu.', '🐕 Chó nhà {v} lao ra cắn mông kẻ ôm tượng, ví rơi mất {f} xu.'],
  dogsteal: ['🐕 Đang định bắt chó nhà {v} thì nó quay lại gầm gừ, cắn bạn một phát, rớt {f} xu.', '🐕 Bắt chó không thành, chó nhà {v} cắn lại ống quần, bạn chạy té khói, rớt {f} xu.'],
  dump: ['🐕 Đang ngồi xổm ỉa bậy thì chó nhà {v} cắn mông! Quần tụt, ví rớt mất {f} xu.', '🐕 Ỉa dở thì chó nhà {v} lao tới, bạn chạy nửa quần, rớt {f} xu.'],
  fright: ['🐕 Định hù thú nhà {v} thì chó hù lại, bạn nhảy dựng, rớt {f} xu.'],
  note: ['🐕 Dán giấy chưa xong thì chó nhà {v} giật mất, cắn luôn tay, rớt {f} xu.'],
};
const SLIP = ['vấp cục phân gà, ngã dập mặt', 'giẫm phải vỏ chuối, trượt một đường dài', 'bị ong đốt, nhảy cẫng làm rơi ví', 'bị ngỗng đuổi, chạy tụt cả giày', 'ngã nhào xuống mương'];
/* 18/12/2026 (chủ web): đi trộm gặp nạn (té, chó cắn, đạp bẫy, vỏ chuối, bù nhìn) thì xu RỚT TỈ LỆ THUẬN với số xu kẻ trộm đang mang: MISHAP_PCT (10%) ví, nhưng không ít hơn mức cố định cũ; nhân hệ số nâng cấp (chó săn ×1,5/×2/×3, bẫy lớn ×2); trần MISHAP_MAX mỗi lần. Xu gửi ngân hàng không bị rớt. */
export const MISHAP_PCT = 0.10, MISHAP_MAX = 1000;
/* 17/12/2026 (chủ web): đi trộm gặp nạn (chó cắn, bẫy, vỏ chuối, bù nhìn, té) trừ 10% số xu đang mang; từ CẤP 10 trở đi KHÔNG CÓ SỐ TRẦN, dưới cấp 10 trừ tối đa MISHAP_MAX = 1.000 xu. */
export const MISHAP_NOCAP_LV = 10;
export const mishapFine = (gold, flat, mult = 1, lv = 1) => { gold = Math.max(0, +gold || 0); const f = Math.max(Math.floor(flat * mult), Math.round(gold * MISHAP_PCT * mult)); return Math.min(gold, (+lv || 1) >= MISHAP_NOCAP_LV ? f : Math.min(f, MISHAP_MAX)); };
/* gặp hạn nhẹ sau khi đã làm xong: 12% ngã, rớt 10% ví (ít nhất 3 xu) */
function slipFx(M, rnd, now) {
  if (rnd() >= 0.12) return null;
  const f = mishapFine(M.gold, 3, 1, M.lv); if (f <= 0) return null;
  M.gold -= f; return { f, m: ` 🤕 Nhưng lúc chạy về bạn ${pick(SLIP, now)}, rớt ${f} xu.` };
}
/* phòng thủ: bẫy kẹp -> chó -> bù nhìn. Trả kết quả nếu kẻ xấu bị chặn, không thì null. Sửa M (phạt xu) và V.trap. w: loại việc đang làm (steal|pen|bug|poo|dump|fright|note) */
function defend(V, M, now, rnd, c, w) {
  const cn = (THING[c] || {}).n || '', o = { v: V.name, c: cn.toLowerCase() };
  let trapHit = (V.trap || 0) > 0 && rnd() < Math.max(guardRate(V, 'trap'), upLv(V, 'trapx') ? 0.8 : 0); if (trapHit && useGear(M, 'probe') && rnd() < (upLv(V, 'trapx') ? 0.6 : 1)) trapHit = false;   // que dò bẫy: tránh được, bẫy vẫn còn
  if (trapHit) { V.trap--; const fine = mishapFine(M.gold, 50 + 10 * M.lv, upLv(V, 'trapx') ? 2 : 1, M.lv); M.gold -= fine; return { ok: true, trapped: true, kind: 'trap', w, take: 0, c, fine, m: `🪤 Bạn đạp trúng bẫy kẹp của ${V.name}, kẹp đúng chỗ hiểm! Mất ${fine} xu, bị lộ mặt.` }; }
  const mainOn = V.dogAlways || active(V, 'dog', now), xOn = dxOn(V, now);   // chó phụ (chó của người khác nuôi cùng): cộng thêm % cắn
  if (mainOn || xOn) { const dl = mainOn ? upLv(V, 'dog') : 0, DG = !mainOn ? { bite: 0, fine: 1 } : dl ? { ...UPS.dog.lv[dl - 1], bite: Math.max(UPS.dog.lv[dl - 1].bite, guardRate(V, 'dog')) } : { bite: V.dogAlways ? 0.5 : guardRate(V, 'dog'), fine: 1 }; let bite = rnd() < Math.min(0.95, DG.bite + (xOn ? dxBonus(V, mainOn) : 0)); if (bite) { const tierNeed = Math.max(mainOn ? dogTier(V) : 0, xOn && V.dx ? (+V.dx.ul > 0 ? 5 + Math.min(3, +V.dx.ul) : Math.max(0, +V.dx.gl || 0)) : 0), bk = boneFor(M, tierNeed); if (tierNeed <= 5 && gxn(M, 'muzzle') > 0 && (!bk || (GEAR[bk].tier || 1) >= 5) && useGear(M, 'muzzle')) bite = false; else if (bk && useGear(M, bk)) bite = false; }   // rọ mõm (quà sáng) chỉ cho chó giữ nhà cấp ≤ 5; có thịt nướng rẻ hơn thì dùng thịt trước   // thịt nướng theo cấp chó
    if (bite) { const fine = mishapFine(M.gold, 20 + 10 * M.lv, DG.fine, M.lv); M.gold -= fine; return { ok: true, bitten: true, kind: 'dog', w, take: 0, c, fine, m: fill(pick(DOG[w] || DOG.steal, now), { ...o, f: fine }) }; } }
  { const gv = gpOn(V, now); if (gv && gv.bn > now && rnd() < 0.6) { const fine = mishapFine(M.gold, 30, 1, M.lv); M.gold -= fine; return { ok: true, fled: true, kind: 'scare', w, take: 0, c, fine, m: `🍌 Bạn dẫm phải vỏ chuối nhà ${V.name}, ngã sấp mặt, rơi ${fine} xu!` }; } }
  if (active(V, 'scare', now) && rnd() < guardRate(V, 'scare') && !useGear(M, 'mask')) { const fine = mishapFine(M.gold, 3 + M.lv, 1, M.lv); M.gold -= fine; return { ok: true, fled: true, kind: 'scare', w, take: 0, c, fine, m: `🧑‍🌾 Bù nhìn nhà ${V.name} làm bạn hết hồn, chạy té quần, rơi ${fine} xu.` }; }
  return null;
}
function logIt(V, M, myId, now, out, base, extra, rnd = Math.random) {
  const kind = out.kind || base, key = 'l' + now.toString(36) + myId.slice(-3) + kind[0], live = now - (V.seen || 0) < 40 * 1000;
  const sl = out.ok && !out.bitten && !out.fled && !out.trapped ? slipFx(M, rnd, now) : null; if (sl) out.m += sl.m;
  const hide = upLv(V, 'cam') > 0 && useGear(M, 'scarf'), used = M._g || []; M._g = [];
  const cf = upLv(V, 'cam') && !hide ? Math.min(M.gold, 40 + 5 * M.lv) : 0; if (cf > 0) { M.gold -= cf; out.m += ` 🎥 Camera an ninh quay rõ mặt bạn, phạt ${cf} xu.`; }
  if (hide) out.m += ' 🧣 Khăn bịt mặt che mặt bạn khỏi camera!';
  { const nm = used.filter(k => k !== 'scarf').map(k => GEAR[k].e + ' ' + GEAR[k].n); if (nm.length) out.m += ' 🎒 Đã dùng: ' + nm.join(', ') + '.'; }
  const entry = { k: kind, by: myId, bn: hide ? 'Người lạ' : M.name, c: out.c || '', n: out.take || 0, t: now, live: live ? 1 : 0, ...(out.fine ? { f: out.fine } : {}), ...(out.w ? { w: out.w } : {}), ...(sl ? { sl: sl.f } : {}), ...(cf > 0 ? { cf } : {}), ...(used.length ? { gx: used.join(',') } : {}), ...(hide ? { hid: 1 } : {}), ...(out.bitten || out.fled || out.trapped ? {} : (extra || {})) };
  out.log = { key, entry }; V.log[key] = entry; return out;
}
/* Chạy một lần trộm. Sửa M (người trộm) và V (vườn bị trộm) tại chỗ.
   Trả { ok, bitten, fled, trapped, take, c, log:{key, entry}, m }. rnd: hàm 0..1 (để test). */
/* trộm chó: dùng 🥅 Lưới bắt chó (giá gấp đôi giá chó). Chỉ chó chưa nâng cấp cao (cấp 0-1, không có Chó săn). Nhà kẻ trộm đã có chó thì bán luôn con mới trộm lấy giá gốc (tránh 2 con cắn nhau), chưa có thì giữ làm chó nhà mình. */
export const DOGSTEAL_MAX_LV = 1;
export const dogStealable = V => { const st = dogState(V, Date.now()); return !!V && !V.dogAlways && (st.s === 'fed' || st.s === 'hungry'); };
/* 17/12/2026 (chủ web): CHÓ LÙA và CHÓ CÀY cũng là chó THẬT bị trộm được (ty = 'herd' | 'sprout'), cần RỌ RIÊNG của loại đó (Rọ chó lùa / Rọ chó cày, cấp I/II/III), vào Kho chó kẻ trộm (nuôi: có hiệu lực ngay nếu vườn chưa có con loại đó, rao bán ở Chợ, quá 7 ngày không nuôi/rao thì về chùa). Chủ mất con chó và cấp nâng cấp của nó. */
export const DOGTY = { herd: 'Chó lùa', sprout: 'Chó cày' };
/* 17/12/2026 (chủ web: icon chó hợp hơn): chó giữ nhà 🐕, Chó lùa 🐕‍🦺 (chó chăn mặc áo, đang làm việc), Chó cày 🦮 (chó kéo/dẫn có dây kéo) */
export const DOGICON = { guard: '🐕', herd: '🐕‍🦺', sprout: '🦮' };
export const dogIconOf = d => DOGICON[(d && d.ty) || 'guard'] || '🐕';
export const dogTyName = d => (d && DOGTY[d.ty]) || 'Chó nhà';
export const dogTierOf = (V, ty = 'guard') => (ty === 'guard' ? dogTier(V) : 5 + Math.min(3, upLv(V, ty)));
export function canStealDog(V, M, myId, now, ty = 'guard') {
  if (V.id === myId) return 'Không trộm chó nhà mình.'; if (V.dogAlways) return 'Chó của người máy không trộm được.';
  if ((M.lv || 1) < TROLL_LV) return `Cần cấp ${TROLL_LV} mới trộm chó được.`;
  const g = guardWhy(V, M, now); if (g) return g;
  if (ty === 'guard') { const st = dogState(V, now); if (st.s !== 'fed' && st.s !== 'hungry') return 'Nhà này không có chó để trộm.'; }
  else { if (!DOGTY[ty] || upLv(V, ty) < 1) return `Nhà này không có ${(DOGTY[ty] || 'chó này').toLowerCase()}.`; }
  if (Object.keys(M.dk || {}).length >= DK_MAX) return `Kho chó của bạn đã đầy (${DK_MAX} con), nuôi hoặc rao bán bớt đã.`;
  if (ty !== 'guard') { const lv2 = upLv(V, ty); if (!tyToolFor(M, ty, lv2)) { const G = GEAR[tyToolKey(ty, lv2)]; return `${DOGTY[ty]} cấp ${lv2}, cần ${G.e} ${G.n} (${fmN(G.price)} xu, mua ở Cửa hàng, mục Đồ nghề) hoặc rọ cao hơn của đúng loại này.`; } }
  else { const tier = dogTier(V); if (!dogToolFor(M, tier)) { const nk = dogToolKey(tier), G = GEAR[nk]; return `Chó nhà này là chó cấp ${tier}, cần ${G.e} ${G.n} (${fmN(G.price)} xu, mua ở Cửa hàng, mục Đồ nghề) hoặc lưới cao hơn.`; } }
  if ((M.dp && M.dp.d === dayOf(now) ? M.dp.n : 0) >= DAILY_PRANKS) return `Hôm nay đã quậy đủ ${DAILY_PRANKS} lần rồi.`;
  const ck = 'q_dogsteal_' + V.id; if ((M.cd[ck] || 0) > now) return `Vừa ra tay với vườn này, đợi ${Math.ceil((M.cd[ck] - now) / MIN)} phút nữa.`;
  return '';
}
export function stealDog(V, M, myId, rnd, now, ty = 'guard') {
  const why = canStealDog(V, M, myId, now, ty); if (why) return no(why);
  const d = dayOf(now); if (!M.dp || M.dp.d !== d) M.dp = { d, n: 0 };
  M.dp.n++; M.cd['q_dogsteal_' + V.id] = now + PRANK_CD; gearStart(V, M, now);
  const out = defend(V, M, now, rnd, 'con chó', 'dogsteal'); if (out) { return logIt(V, M, myId, now, out, 'dogsteal', undefined, rnd); }
  if (ty !== 'guard') {   // CHÓ LÙA / CHÓ CÀY
    const lvl = upLv(V, ty), tk2 = tyToolFor(M, ty, lvl); useGear(M, tk2); M._g = (M._g || []).filter(k => k !== tk2); V.up = V.up || {}; V.up[ty] = 0; addXp(M, 2); M.pk = (M.pk || 0) + 1;
    M.dk = M.dk || {}; const dk2 = 'd' + now.toString(36) + Math.floor(rnd() * 46656).toString(36), tag2 = String(V.name).slice(0, 24);
    M.dk[dk2] = { o: tag2, oid: V.id, t: now, lv: lvl, ty, gl: 0, ul: 0, x: 1, st: now };
    const m2 = `${DOGICON[ty]} Bạn trộm được ${DOGTY[ty]} cấp ${lvl} của ${tag2}! Chó được cất vào kho chó: vào Kho để ${ty === 'herd' ? 'nuôi (chuồng nhà bạn đẻ nhanh hơn)' : 'nuôi (cây gieo nhà bạn chín nhanh hơn)'} nếu vườn chưa có, hoặc rao bán ở Chợ. Chủ vườn mất con chó và cấp nâng cấp.`;
    return logIt(V, M, myId, now, { ok: true, take: 0, m: m2, c: 'dog' }, 'dogsteal', { dk: dk2, ty, on: tag2 }, rnd);
  }
  const tier = dogTier(V), tk = dogToolFor(M, tier), gl = glv(V, 'dog'), ul = upLv(V, 'dog'); useGear(M, tk); M._g = (M._g || []).filter(k => k !== tk); const dg0 = V.dog; V.dog = 0; V.dgl = now; V.dgr = 'st';
  V.up = V.up || {}; V.up.g_dog = 0; V.up.dog = 0;   // chó mang theo cấp của nó: chủ mất luôn các nâng cấp chó (mua lại được ở chợ)
  addXp(M, 2); M.pk = (M.pk || 0) + 1;
  // chó KHÔNG tự bán: cất vào kho chó của kẻ trộm (ghi rõ nhà cũ), muốn thì nuôi (nếu chưa có chó) hoặc rao bán ở chợ
  M.dk = M.dk || {}; const dk = 'd' + now.toString(36) + Math.floor(rnd() * 46656).toString(36); const tag = String(V.dn || V.name).slice(0, 24), ov = V.dv || ''; V.dn = ''; V.dv = '';
  M.dk[dk] = { o: tag, oid: ov || V.id, t: now, lv: tier, gl, ul, ...((ov || V.id) === myId ? {} : { x: 1, st: now }) };   // x/st: chó TRỘM, quá DOG_PAGODA_D ngày không nuôi/rao bán thì về chùa   // chó nhà người khác đang nuôi: giữ nguyên CHỦ GỐC
  const had = dogState(M, now).s === 'fed' || dogState(M, now).s === 'hungry';
  const m = `🐕 Bạn trộm được chó nhà ${tag}!${had ? ' Nhà bạn đã có chó rồi, để tránh 2 con cắn nhau, con mới trộm được cất vào kho chó.' : ' Con chó được cất vào kho chó.'} Vào Kho để ${had ? 'rao bán ở Chợ' : 'nuôi hoặc rao bán ở Chợ'} (chó ghi rõ là chó nhà ${tag}).`;
  return logIt(V, M, myId, now, { ok: true, take: 0, m, c: 'dog' }, 'dogsteal', { dg: dg0, dk, gl, ul, on: tag, ov }, rnd);
}
/* ---- CHÓ PHỤ (18/12/2026, chủ web): nhà đã có chó thì có thể nuôi thêm TỐI ĐA 1 chó nữa (trộm/mua về), cộng thêm tỉ lệ cắn bằng 1/4 tỉ lệ cắn của chó nhà CÙNG CẤP (chó cấp cao cộng nhiều hơn, luôn thấp hơn chó nhà cùng cấp). F.dx = { t: no đến, dn, dv: chủ gốc, gl, ul, lv }. Chủ gốc dắt về không cần dụng cụ và không bị bẫy hay chó cắn. ---- */
export const DX_FRAC = 0.25;
export const dxState = (F, now) => { const x = F && F.dx; if (!x || !(+x.t > 0)) return { s: 'none' }; if (x.t > now) return { s: 'fed', left: x.t - now }; if (now - x.t < DOG_STARVE) return { s: 'hungry', left: DOG_STARVE - (now - x.t) }; return { s: 'dead' }; };
export const dxOn = (F, now) => dxState(F, now).s === 'fed';
export const dxAlive = (F, now) => { const s = dxState(F, now).s; return s === 'fed' || s === 'hungry'; };
export const dxRate = x => { const ul = Math.min(3, Math.floor(+(x && x.ul) || 0)); return ul > 0 ? UPS.dog.lv[ul - 1].bite : GUARD.dog.rate[Math.max(0, Math.min(GUARD_MAX, Math.floor(+(x && x.gl) || 0)))]; };
export const dxBonus = (V, mainOn) => { const r = dxRate(V && V.dx); return mainOn ? r * DX_FRAC : r; };
export function feedDx(F, now) {
  const st = dxState(F, now); if (st.s === 'none' || st.s === 'dead') return no('Bạn chưa có chó phụ để cho ăn.');
  if (+F.dx.fd === dayOf(now)) return no('Hôm nay đã cho chó phụ ăn rồi, mỗi ngày chỉ cho ăn 1 lần, mai cho tiếp nhé.');
  if (st.s === 'fed' && st.left > DOG_CAP - DOG_FEED) return no('Chó phụ đang no căng bụng rồi, lát nữa hãy cho ăn.');
  if (F.gold < DOG_FOOD) return no(`Thức ăn cho chó ${DOG_FOOD} xu, bạn chưa đủ.`);
  F.gold -= DOG_FOOD; F.dx.t = Math.max(F.dx.t, now) + DOG_FEED; F.dx.fd = dayOf(now); return ok(st.s === 'hungry' ? '🍖 Chó phụ đói ngấu nghiến bữa ăn!' : '🍖 Chó phụ ăn no, vẫy đuôi rối rít!');
}
export function dxTick(F, now) { if (dxState(F, now).s === 'dead') { F.dx = null; delete F.dx; return true; } return false; }   // chó phụ chết đói thì mất, không bị cấm mua chó
/* kho chó: nuôi (khi chưa có chó) hoặc rao bán */
export function adoptDog(F, key, now) {
  const d = F.dk && F.dk[key]; if (!d) return no('Con chó này không còn trong kho.'); if (d.l) return no('Chó đang rao bán ở chợ, gỡ xuống rồi hãy nuôi.'); if (d.c) return no('⛩️ Chó này đang ở Chùa, cần 🛺 xe rùa đẩy về trước (tab Chợ, gian Chùa).');
  if (d.ty && DOGTY[d.ty]) {   // CHÓ LÙA / CHÓ CÀY: nuôi = cấp nâng cấp có hiệu lực ngay, mỗi vườn một con loại đó
    if (upLv(F, d.ty) > 0) return no(`Vườn bạn đã có ${DOGTY[d.ty]} rồi (mỗi vườn một con), hãy rao bán con này ở Chợ.`);
    F.up = F.up || {}; F.up[d.ty] = Math.max(1, Math.min(3, +d.lv || 1)); delete F.dk[key]; return ok(`${DOGICON[d.ty]} Bạn đã nuôi ${DOGTY[d.ty]} cấp ${F.up[d.ty]}, có hiệu lực ngay.`);
  }
  const st = dogState(F, now);
  if (st.s === 'fed' || st.s === 'hungry') {   // 18/12/2026: đã có chó nhà thì con này làm CHÓ PHỤ (tối đa 1): cộng thêm % cắn
    if (dxAlive(F, now)) return no('Nhà bạn đã có 2 chó (một chó nhà và một chó phụ) rồi. Rao bán con này ở Chợ nhé.');
    const own2 = !!d.oid && d.oid === F.id; F.dx = { t: now + DOG_FEED, dn: own2 ? '' : String(d.o || '').slice(0, 24), dv: own2 ? '' : String(d.oid || ''), gl: Math.min(GUARD_MAX, Math.floor(+d.gl || 0)), ul: Math.min(3, Math.floor(+d.ul || 0)), lv: Math.floor(+d.lv || 0) }; delete F.dk[key];
    return ok(`🐕 Đã nuôi chó phụ nhà ${d.o}: cộng thêm +${Math.round(dxBonus(F, true) * 1000) / 10}% tỉ lệ cắn kẻ trộm.${own2 ? '' : ' Chủ cũ ghé vườn là có thể dắt nó về, không cần dụng cụ gì.'} Nhớ cho nó ăn mỗi ngày nhé.`);
  }
  F.up = F.up || {}; if ((+d.gl || 0) > glv(F, 'dog')) F.up.g_dog = Math.min(GUARD_MAX, Math.floor(+d.gl)); if ((+d.ul || 0) > upLv(F, 'dog')) F.up.dog = Math.min(3, Math.floor(+d.ul));
  const own = !!d.oid && d.oid === F.id; F.dn = own ? '' : String(d.o || '').slice(0, 24); F.dv = own ? '' : String(d.oid || ''); delete F.dk[key]; F.dog = now + DOG_FEED; return ok(`🐕 Đã nuôi chó nhà ${d.o}${(d.lv || 0) >= 2 ? ` (cấp ${d.lv})` : ''}!${own ? '' : ' Đây không phải chó của bạn: chủ cũ ghé vườn là có thể dắt nó về, không cần dụng cụ gì.'} Nhớ cho nó ăn mỗi ngày nhé.`);
}
/* 18/12/2026 (chủ web): chó trộm về / mua ở chợ về vẫn nuôi trong vườn được (F.dv = mã chủ gốc, F.dn = tên nhà gốc) nhưng KHÔNG phải chó của mình: CHỦ GỐC ghé vườn là dắt về được, không cần dụng cụ, chó mừng vẫy đuôi theo chủ cũ về nhà (mang theo cấp nâng cấp). Nhà chủ gốc đã có chó khác thì chưa dắt về được. */
export const dogClaimable = (V, myId) => !!V && !V.dogAlways && ((!!V.dv && V.dv === myId && (dogState(V, Date.now()).s === 'fed' || dogState(V, Date.now()).s === 'hungry')) || (!!(V.dx && V.dx.dv) && V.dx.dv === myId && dxAlive(V, Date.now())));
const claimSlot = (V, myId, now) => (V.dv && V.dv === myId && (dogState(V, now).s === 'fed' || dogState(V, now).s === 'hungry') ? 'main' : V.dx && V.dx.dv === myId && dxAlive(V, now) ? 'dx' : '');
export function canClaimDog(V, M, myId, now) {
  if (!V || V.id === myId) return 'Đây là vườn của bạn.'; if (V.dogAlways) return 'Chó của người máy.';
  const sl = claimSlot(V, myId, now); if (!sl) return (V.dv === myId || (V.dx && V.dx.dv === myId)) ? 'Vườn này không có chó để dắt.' : 'Đây không phải chó nhà bạn.';
  const ms = dogState(M, now), mainFree = !(ms.s === 'fed' || ms.s === 'hungry'); if (!mainFree && dxAlive(M, now)) return 'Nhà bạn đã có đủ 2 chó rồi, hãy rao bán bớt rồi hãy dắt chó nhà về.';
  return '';
}
export function claimDog(V, M, myId, now) {
  const why = canClaimDog(V, M, myId, now); if (why) return no(why);
  const sl = claimSlot(V, myId, now), ms = dogState(M, now), mainFree = !(ms.s === 'fed' || ms.s === 'hungry');
  const t0 = sl === 'main' ? V.dog : V.dx.t, gl = sl === 'main' ? Math.max(+(V.up && V.up.g_dog) || 0, 0) : Math.floor(+V.dx.gl || 0), ul = sl === 'main' ? Math.max(+(V.up && V.up.dog) || 0, 0) : Math.floor(+V.dx.ul || 0);
  if (mainFree) { M.dog = t0; M.dn = ''; M.dv = ''; M.up = M.up || {}; M.up.g_dog = Math.max(+M.up.g_dog || 0, gl); M.up.dog = Math.max(+M.up.dog || 0, ul); }
  else M.dx = { t: t0, dn: '', dv: '', gl: Math.min(GUARD_MAX, gl), ul: Math.min(3, ul), lv: 0 };   // nhà đã có 1 chó: chó nhà về làm chó phụ
  if (sl === 'main') { V.dog = 0; V.dn = ''; V.dv = ''; V.up = V.up || {}; V.up.g_dog = 0; V.up.dog = 0; } else { V.dx = null; delete V.dx; }
  const key = 'l' + now.toString(36) + String(myId).slice(-3) + 'b', entry = { k: 'dogback', by: myId, bn: String(M.name || '?').slice(0, 20), c: 'dog', n: 0, t: now };
  V.log = V.log || {}; V.log[key] = entry;
  return ok(`🐕💕 Chó nhà bạn mừng rỡ vẫy đuôi, nhận ra chủ cũ và ríu rít theo bạn về nhà! Bạn đã dắt nó về từ vườn ${V.name}. (Dắt chó nhà mình về không bị bẫy hay chó cắn.)`, { log: { key, entry }, gl, ul, slot: sl });
}
export function listDog(F, key, price, now) {
  const d = F.dk && F.dk[key]; if (!d) return no('Con chó này không còn trong kho.'); if (d.l) return no('Chó này đang rao bán rồi.'); if (d.c) return no('⛩️ Chó này đang ở Chùa, đẩy về Kho bằng xe rùa trước đã.');
  price = Math.floor(+price); if (!(price >= 1)) return no('Nhập giá bán (ít nhất 1 xu).'); if (price > maxUnitPrice('dog')) return no(`Giá chó tối đa ${fmN(maxUnitPrice('dog'))} xu.`); { const w = tradeWhy(F); if (w) return no(w); }
  F.ml = F.ml || {}; let slot = -1; for (let k = 0; k < slotsOf(F); k++) if (!F.ml[k]) { slot = k; break; }
  if (slot < 0) return no(`Các ô bán đã đầy (${slotsOf(F)} ô). Gỡ bớt một món hoặc mở thêm ô bán.`);
  F.ml[slot] = { c: 'dog', q: 1, p: price, dk: key, o: d.o, vo: d.oid || '', lv: d.lv || 0, gl: d.gl || 0, ul: d.ul || 0, ...(d.ty ? { ty: d.ty } : {}), t: now }; d.l = 1;
  return ok(`Đã rao bán ${dogTyName(d).toLowerCase()} ${d.o}${(d.lv || 0) >= 2 || d.ty ? ` (cấp ${d.lv})` : ''} giá ${fmN(price)} xu (ô ${slot + 1}).`);
}
/* ================= TƯỢNG THẦN NÔNG (chủ web 17/12/2026) =================
   Đạt cấp 10 nhận 1 tượng cấp 1 (cất trong Kho). CHƯNG vào vườn thì từ lúc đó cây GIEO MỚI chín nhanh hơn: cấp 1 giảm 25% thời gian, mỗi cấp nâng thêm 5% (cấp 6 giảm 50%). Cây đang trồng dở giữ nguyên hệ số lúc gieo.
   Tượng có thể bị TRỘM (khi chưng ở vườn) và RAO BÁN ở Chợ; tượng luôn ghi rõ là tượng nhà ai (chủ gốc) và cấp mấy. F.tg = Kho tượng { khoá: { l: cấp, o: tên nhà gốc, oid, t, s: 1 nếu đang rao } }, F.ts = tượng đang chưng { l, o, oid, t }. */
/* TỈ LỆ KHIÊNG ĐƯỢC tượng sau khi qua phòng thủ: người thường STATUE_STEAL_RATE; CHÍNH CHỦ (người có tên nhà gốc trên tượng) giành lại tượng nhà mình thì STATUE_OWNER_RATE cao hơn. */
export const STATUE_STEAL_RATE = 0.25,   // 17/12/2026 (chủ web): người thường khiêng tượng chỉ 25%; khiêng HỤT thì sang ngày sau mới khiêng lại tượng đó
   STATUE_OWNER_RATE = 0.85;
export const statueRate = (st, myId) => (st && st.oid && st.oid === myId ? STATUE_OWNER_RATE : STATUE_STEAL_RATE);
/* 19/12/2026 (chủ web: "xoá 2 cấp 5 và 6 của tượng"): tượng TỐI ĐA CẤP 4 (giảm 25%); lúc đổi chưa ai có tượng cấp 5–6 (cao nhất oze cấp 4). Bảng STATUE_CUT/STATUE_UP giữ nguyên phần tử 5–6 nhưng không dùng tới. */
export const STATUE_LV = 10, STATUE_MAX = 4, STATUE_CUT = [0, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35]   /* 17/12/2026 (chủ web): tượng giảm 10-15-20% (cấp 1-3), mỗi cấp thêm 5%, cấp 6 = 35% (trước 25–50%) */, STATUE_UP = [0, 0, 20000, 60000, 150000, 400000, 1000000]   /* 17/12/2026 (chủ web: tăng tiền nâng cấp tượng, rồi tăng nữa): ×5 so với 4k/12k/30k/80k/200k */, TG_MAX = 6;
export const statueCut = l => STATUE_CUT[Math.max(0, Math.min(STATUE_MAX, Math.floor(+l) || 0))] || 0;
/* 17/12/2026: người ĐÃ NHẬN tượng của mình (F.tgv, cấp lúc nhận F.tgl) thì tượng chỉ có tác dụng với cây từ cấp F.tgl trở lên (cây nhỏ hơn không có tác dụng). Người dưới cấp nhận tượng (chưa nhận, mua tượng ở Chợ) thì tác dụng với MỌI cây mình trồng. */
export const statueMinLv = F => (F && F.tgv ? Math.max(1, F.tgl || STATUE_LV) : 1);
/* cây 5 phút (cà rốt) không bao giờ được tượng giảm */
export const STATUE_SKIP = 'carrot';
export const statueApplies = (F, c) => !c || !CROPS[c] || (c !== STATUE_SKIP && CROPS[c].lv >= statueMinLv(F));
/* 17/12/2026 (chủ web): CHƯNG NHIỀU TƯỢNG (tối đa STATUE_SLOTS): F.ts = tượng thứ nhất, F.tx = { khoá: tượng } các tượng thêm. Tượng CỦA MÌNH (oid là mình) giảm theo cấp (25–50%); tượng KHÔNG phải của mình (mua ở Chợ) chỉ giảm STATUE_FOREIGN_CUT = 5%. Cộng dồn, tối đa STATUE_CAP = 60%. */
export const STATUE_SLOTS = 3, STATUE_FOREIGN_CUT = 0.01, STATUE_CAP = 0.6;   /* 19/12/2026 (chủ web): tượng của người khác mỗi cái chỉ giảm 1% (trước 5%) */
export const placedStatues = F => { const o = []; if (F && F.ts && F.ts.l >= 1) o.push(['ts', F.ts]); for (const [k, d] of Object.entries((F && F.tx) || {})) if (d && d.l >= 1) o.push([k, d]); return o; };
export const statueIsOwn = (F, d) => !!d && (!d.oid || d.oid === (F && F.id));
export const statueCutOf = (F, d) => (statueIsOwn(F, d) ? statueCut(d.l) : STATUE_FOREIGN_CUT);
export const statueTotalCut = F => Math.min(STATUE_CAP, placedStatues(F).reduce((a, [, d]) => a + statueCutOf(F, d), 0));
export const statueMul = (F, c) => (F && placedStatues(F).length && statueApplies(F, c) ? 1 - statueTotalCut(F) : 1);
export const statueUpCost = l => (l >= STATUE_MAX ? 0 : STATUE_UP[l + 1]);
const stKey = (now, rnd = Math.random) => 's' + now.toString(36) + Math.floor(rnd() * 46656).toString(36);
export function giveStatue(F, now) {   // một lần khi đạt cấp 10
  if (F.tgv || (F.lv || 1) < STATUE_LV) return null; F.tgv = 1; F.tgl = STATUE_LV; F.tg = F.tg || {}; const k = stKey(now);
  F.tg[k] = { l: 1, o: String(F.name || '?').slice(0, 24), oid: F.id || '', t: now }; return { key: k };
}
/* 17/12/2026 (chủ web): TƯỢNG TRỘM ĐƯỢC (d.x = 1) KHÔNG chưng được ở vườn kẻ trộm, không nâng cấp được, chỉ có thể RAO BÁN ở Chợ hoặc TRẢ LẠI cho người bị trộm. Chính chủ giành lại tượng nhà mình thì không bị đánh dấu. Người MUA tượng ở Chợ nhận tượng "sạch" (chưng được). */
export const isStolenStatue = d => !!(d && d.x);
export function placeStatue(F, key, now) {
  const d = F.tg && F.tg[key]; if (!d) return no('Tượng này không còn trong Kho.'); if (d.s) return no('Tượng đang rao bán ở Chợ, gỡ xuống rồi hãy chưng.');
  if (d.c) return no('⛩️ Tượng này đang ở Chùa, cần 🛺 xe rùa đẩy về trước (tab Chợ, gian Chùa).');
  if (d.x) return no(`🚫 Tượng nhà ${d.o} là tượng TRỘM, không chưng được ở vườn bạn. Chỉ có thể rao bán ở Chợ hoặc trả lại cho người bị trộm.`);
  F.tx = F.tx || {}; if (placedStatues(F).length >= STATUE_SLOTS) return no(`Vườn đã chưng đủ ${STATUE_SLOTS} tượng, gỡ bớt một tượng về Kho trước nhé.`);
  const nd = { l: d.l, o: d.o, oid: d.oid || '', t: d.t || now }; if (!F.ts) F.ts = nd; else F.tx[key] = nd; delete F.tg[key];
  return ok(`🗿 Đã chưng Tượng Thần Nông nhà ${d.o} (cấp ${d.l}) ở vườn (${placedStatues(F).length}/${STATUE_SLOTS} tượng): ${statueIsOwn(F, nd) ? 'tượng nhà bạn' : 'tượng người khác'} giảm ${Math.round(statueCutOf(F, nd) * 100)}%, tổng giảm ${Math.round(statueTotalCut(F) * 100)}% cho cây gieo từ giờ.`);
}
/* 17/12/2026: gỡ/mất tượng khỏi vườn thì cây ĐANG TRỒNG cũng mất hệ số giảm thời gian (thời gian chín về như cũ) */
export function stripSm(F) { for (const p of Object.values(F.p || {})) if (p && p.sm != null) delete p.sm; }
export function takeStatue(F, now, where = 'ts') {
  const d = where === 'ts' ? F.ts : (F.tx || {})[where]; if (!d) return no('Vườn chưa chưng tượng này.'); F.tg = F.tg || {}; if (Object.keys(F.tg).length >= TG_MAX) return no(`Kho tượng đã đầy (${TG_MAX} tượng).`);
  const k = stKey(now); F.tg[k] = { l: d.l, o: d.o, oid: d.oid || '', t: d.t || now }; if (where === 'ts') { F.ts = null; const k0 = Object.keys(F.tx || {})[0]; if (k0) { F.ts = F.tx[k0]; delete F.tx[k0]; } } else delete F.tx[where]; stripSm(F); return ok('Đã gỡ tượng khỏi vườn, tượng về Kho. Thời gian chín của cây đang trồng về như cũ (không còn giảm).');
}
export function upgradeStatue(F, where) {   // where = 'ts' / 'tx:<khoá>' (đang chưng) hoặc khoá trong Kho
  const d = where === 'ts' ? F.ts : where.startsWith('tx:') ? (F.tx || {})[where.slice(3)] : F.tg && F.tg[where]; if (!d) return no('Không có tượng này.'); if (d.s) return no('Tượng đang rao bán, gỡ xuống rồi hãy nâng cấp.'); if (d.c) return no('⛩️ Tượng đang ở Chùa, đẩy về Kho bằng xe rùa trước đã.'); if (d.x) return no('Tượng trộm không nâng cấp được (chỉ rao bán hoặc trả lại).');
  if (d.l >= STATUE_MAX) return no('Tượng đã đạt cấp tối đa.'); const cost = statueUpCost(d.l); if (F.gold < cost) return no(`Cần ${fmN(cost)} xu để nâng tượng lên cấp ${d.l + 1}.`);
  F.gold -= cost; d.l++; return ok(`🗿 Tượng lên cấp ${d.l}: giảm ${Math.round(statueCut(d.l) * 100)}% thời gian trồng (−${fmN(cost)} xu).`, { cost });
}
export function listStatue(F, key, price, now) {
  const d = F.tg && F.tg[key]; if (!d) return no('Tượng này không còn trong Kho.'); if (d.s) return no('Tượng này đang rao bán rồi.'); if (d.c) return no('⛩️ Tượng này đang ở Chùa, đẩy về Kho bằng xe rùa trước đã.');
  price = Math.floor(+price); if (!(price >= 1)) return no('Nhập giá bán (ít nhất 1 xu).'); if (price > maxUnitPrice('statue')) return no(`Giá tượng tối đa ${fmN(maxUnitPrice('statue'))} xu.`); { const w = tradeWhy(F); if (w) return no(w); }
  F.ml = F.ml || {}; let slot = -1; for (let k = 0; k < slotsOf(F); k++) if (!F.ml[k]) { slot = k; break; }
  if (slot < 0) return no(`Các ô bán đã đầy (${slotsOf(F)} ô). Gỡ bớt một món hoặc mở thêm ô bán.`);
  F.ml[slot] = { c: 'statue', q: 1, p: price, tg: key, so: d.o, sv: d.oid || '', sl: d.l, t: now }; d.s = 1;
  return ok(`Đã rao bán Tượng Thần Nông nhà ${d.o} (cấp ${d.l}) giá ${fmN(price)} xu (ô ${slot + 1}).`);
}
/* TRỘM TƯỢNG: chỉ trộm được tượng đang chưng ở vườn người khác. Cùng luật phòng thủ với trộm chó (bẫy, chó, bù nhìn, rào…), cùng giới hạn lượt quậy mỗi ngày và hồi chiêu. Trộm được thì tượng (giữ nguyên cấp, ghi tượng nhà ai) vào Kho của kẻ trộm. */
export function canStealStatue(V, M, myId, now) {
  if (V.id === myId) return 'Không trộm tượng nhà mình.'; if (V.dogAlways) return 'Người máy không có tượng.';
  if ((M.lv || 1) < TROLL_LV) return `Cần cấp ${TROLL_LV} mới trộm tượng được.`;
  const g = guardWhy(V, M, now); if (g) return g;
  if (!placedStatues(V).length) return 'Vườn này không chưng tượng nào.';
  if (cartCount(M) < 1) return 'Trộm tượng cần 🛺 xe rùa để chở đi (mua ở Cửa hàng, từ cấp 10).';
  if (M.sst === dayOf(now)) return 'Hôm nay bạn đã trộm 1 tượng rồi, mỗi ngày chỉ được trộm 1 tượng, sang ngày mai nhé.';
  if (Object.keys(M.tg || {}).length >= TG_MAX) return `Kho tượng của bạn đã đầy (${TG_MAX} tượng), chưng hoặc rao bán bớt đã.`;
  if ((M.cd['h_stasteal_' + V.id] || 0) > now) return `Hôm nay bạn đã khiêng hụt tượng nhà ${V.name} rồi, sang ngày mai mới khiêng lại được.`;
  if ((M.dp && M.dp.d === dayOf(now) ? M.dp.n : 0) >= DAILY_PRANKS) return `Hôm nay đã quậy đủ ${DAILY_PRANKS} lần rồi.`;
  const ck = 'q_stasteal_' + V.id; if ((M.cd[ck] || 0) > now) return `Vừa ra tay với vườn này, đợi ${Math.ceil((M.cd[ck] - now) / MIN)} phút nữa.`;
  return '';
}
/* TRẢ TƯỢNG: kẻ trộm đặt tượng (tượng NHÀ của chủ vườn đó, ghi oid) trở lại vườn người đã bị trộm, nếu vườn đó đang chưa chưng tượng nào. Chủ vườn thấy nhật ký "đã trả lại". */
export const returnableStatues = (V, M) => Object.entries(M.tg || {}).filter(([, d]) => d && !d.s && V && V.id && d.oid === V.id);
export function canReturnStatue(V, M, myId, key) {
  if (!V || V.id === myId) return 'Không trả tượng cho chính mình.'; if (V.dogAlways) return 'Người máy không nhận tượng.';
  const d = M.tg && M.tg[key]; if (!d) return 'Tượng này không còn trong Kho của bạn.'; if (d.s) return 'Tượng đang rao bán ở Chợ, gỡ xuống rồi hãy trả.';
  if (d.oid !== V.id) return `Đây không phải tượng nhà ${V.name}, chỉ trả được tượng của đúng nhà đó.`;
  if (placedStatues(V).length >= STATUE_SLOTS) return `Vườn ${V.name} đang chưng đủ ${STATUE_SLOTS} tượng rồi, chưa trả thêm được.`; return '';
}
export function returnStatue(V, M, myId, key, now) {
  const why = canReturnStatue(V, M, myId, key); if (why) return no(why); const d = M.tg[key];
  { const nd = { l: d.l, o: d.o, oid: d.oid || V.id, t: d.t || now }; V.tx = V.tx || {}; if (!V.ts) V.ts = nd; else V.tx[stKey(now)] = nd; } delete M.tg[key]; V.log = V.log || {};
  const lk = 'l' + now.toString(36) + String(myId).slice(-3) + 'r'; const entry = { k: 'staret', by: myId, bn: M.name, c: 'statue', n: 0, t: now, live: 0, sl: d.l }; V.log[lk] = entry; V.tsl = 0;
  return ok(`🗿↩️ Bạn đã trả Tượng Thần Nông (cấp ${d.l}) về vườn ${V.name}, tượng được chưng lại ở đó.`, { log: { key: lk, entry } });
}
export function stealStatue(V, M, myId, rnd, now) {
  const why = canStealStatue(V, M, myId, now); if (why) return no(why);
  const d = dayOf(now); if (!M.dp || M.dp.d !== d) M.dp = { d, n: 0 };
  M.dp.n++; M.cd['q_stasteal_' + V.id] = now + PRANK_CD; gearStart(V, M, now);
  const out = defend(V, M, now, rnd, 'statue', 'stasteal'); if (out) return logIt(V, M, myId, now, out, 'stasteal', undefined, rnd);
  const pl = placedStatues(V), mine = pl.find(([, d]) => d.oid && d.oid === myId), [wk, st] = mine || pl[Math.min(pl.length - 1, Math.floor(rnd() * pl.length))], own = !!(st.oid && st.oid === myId);   // có tượng nhà mình thì nhắm tượng đó, không thì bốc ngẫu nhiên một tượng đang chưng
  if (rnd() >= statueRate(st, myId)) { M.cd['h_stasteal_' + V.id] = (dayOf(now) + 1) * 24 * HOUR - 7 * HOUR; return ok(`🗿 Tượng nhà ${st.o} nặng quá, bạn khiêng không nổi! Hụt rồi nên phải sang ngày mai mới khiêng lại được (tỉ lệ khiêng được ${Math.round(statueRate(st, myId) * 100)}%).`, { heavy: true }); }   // hụt: tốn lượt quậy và hồi chiêu nhưng chủ vườn không bị mất tượng, không có nhật ký
  if (wk === 'ts') { V.ts = null; const k0 = Object.keys(V.tx || {})[0]; if (k0) { V.ts = V.tx[k0]; delete V.tx[k0]; } } else delete V.tx[wk]; stripSm(V); V.tsl = now; M.sst = dayOf(now); M.inv[ITEM_PFX + 'cart']--; if (M.inv[ITEM_PFX + 'cart'] <= 0) delete M.inv[ITEM_PFX + 'cart']; addXp(M, 3); M.pk = (M.pk || 0) + 1; M.tg = M.tg || {}; const k = stKey(now, rnd);
  M.tg[k] = { l: st.l, o: st.o, oid: st.oid || '', t: st.t || now, ...(own ? {} : { x: 1, st: now }) };   // st = giờ bị trộm (8 giờ không được rao/chưng thì về chùa); tượng cướp bị đánh dấu (không chưng được); chính chủ giành lại thì không
  const m = own ? `🗿 Bạn GIÀNH LẠI được Tượng Thần Nông nhà mình (cấp ${st.l}) từ vườn ${V.name}! Tượng về Kho của bạn.` : `🗿 Bạn khiêng được Tượng Thần Nông nhà ${st.o} (cấp ${st.l}) của ${V.name}! Tượng được cất vào Kho (vẫn ghi là tượng nhà ${st.o}) nhưng là tượng TRỘM: không chưng được ở vườn bạn, chỉ rao bán ở Chợ hoặc trả lại người bị trộm.`;
  return logIt(V, M, myId, now, { ok: true, take: 0, m, c: 'statue' }, 'stasteal', { sl: st.l, sk: k }, rnd);
}
/* chủ bắt kịp trong 3 giây: chó về nhà (hạn no ≥ 2 giờ) nếu nhà chưa có chó khác */
export function restoreDog(V, e, now) { const st = dogState(V, now); if ((st.s === 'fed' || st.s === 'hungry') || !((+e.dg) > 0)) return false; V.dog = Math.max(+e.dg, now + 2 * HOUR); V.dgl = 0; V.dgr = ''; V.dn = e.on || V.dn || ''; V.dv = e.ov || ''; V.up = V.up || {}; V.up.g_dog = Math.max(+V.up.g_dog || 0, +e.gl || 0); V.up.dog = Math.max(+V.up.dog || 0, +e.ul || 0); return true; }
export function steal(V, M, i, myId, rnd, now) {
  const why = canSteal(V, M, i, myId, now); if (why) return no(why);
  const d = dayOf(now); if (M.ds.d !== d) M.ds = { d, n: 0 };
  M.ds.n++; if (isNpcId(V.id)) { if (!M.dq || M.dq.d !== d) M.dq = { d, c: 0, a: 0 }; M.dq.c = (+M.dq.c || 0) + 1; M.cd.npc_c = now + NPC_GAP; } M.cd[V.id] = now + (isNpcId(V.id) ? NPC_COOLDOWN : COOLDOWN); gearStart(V, M, now);
  const p = V.p['p' + i], C = CROPS[p.c];
  let out = defend(V, M, now, rnd, p.c, 'steal');
  if (out && (out.bitten || out.trapped)) M.cd[V.id] = now + (isNpcId(V.id) ? NPC_COOLDOWN : BITE_COOLDOWN);
  if (!out) {
    const by = baseYield(V, i, now), take = isNpcId(V.id) ? 1 : Math.min(takeOne(by, rnd), capStealPlot(by) - stolenOn(V, i));   // người máy: đúng 1 trái mỗi lần
    V.st['p' + i] = { ...(V.st['p' + i] || {}), [myId]: take }; M.inv[p.c] = (M.inv[p.c] || 0) + take; M.tt = (M.tt || 0) + take; addXp(M, 1);
    out = { ok: true, take, c: p.c, m: `🤫 Bạn nẫng ${take} ${C.n} của ${V.name}!` };
  }
  return logIt(V, M, myId, now, out, 'steal', undefined, rnd);
}
/* nẫng trứng/sữa trong chuồng */
export function canStealPen(V, M, kind, myId, now) {
  const D = PENS[kind]; if (!D) return 'Không có chuồng này.';
  const g = guardWhy(V, M, now); if (g) return g;
  const v = penView(V, kind, now); if (!v || v.n <= 0) return `Vườn này chưa nuôi ${D.a.toLowerCase()}.`;
  if (v.held < 3) return `Chuồng chưa có đủ ${PRODUCTS[D.prod].n.toLowerCase()} để nẫng.`;
  if (stealQuota(M, now) >= DAILY_STEALS) return `Hôm nay đã trộm đủ ${DAILY_STEALS} lần.`;
  if (isNpcId(V.id) && npcQuota(M, now, 'a') >= NPC_DAILY_STEALS) return `Hôm nay đã nẫng gia súc/gia cầm của người máy đủ ${NPC_DAILY_STEALS} lần, hãy trộm người chơi thật.`;
  if (isNpcId(V.id) && (M.cd.npc_a || 0) > now) return `Vừa nẫng gia súc/gia cầm của người máy (mỗi lần chỉ 1 loại), đợi ${Math.ceil((M.cd.npc_a - now) / MIN)} phút nữa mới nẫng tiếp được.`;
  const ck = 'a_' + kind + '_' + V.id; if ((M.cd[ck] || 0) > now) return `Vừa nẫng chuồng này, đợi ${Math.ceil((M.cd[ck] - now) / MIN)} phút nữa.`;
  if (((V.ps && V.ps[kind]) || {})[myId]) return 'Bạn đã nẫng chuồng này rồi.';
  if (v.stolen >= capSteal(v.held)) return 'Chuồng này đã bị nẫng hết phần được phép.';
  return '';
}
export function stealPen(V, M, kind, myId, rnd, now) {
  const why = canStealPen(V, M, kind, myId, now); if (why) return no(why);
  const D = PENS[kind], PR = PRODUCTS[D.prod], d = dayOf(now); if (M.ds.d !== d) M.ds = { d, n: 0 };
  M.ds.n++; if (isNpcId(V.id)) { if (!M.dq || M.dq.d !== d) M.dq = { d, c: 0, a: 0 }; M.dq.a = (+M.dq.a || 0) + 1; M.cd.npc_a = now + NPC_GAP; } M.cd['a_' + kind + '_' + V.id] = now + (isNpcId(V.id) ? NPC_COOLDOWN : COOLDOWN); gearStart(V, M, now);
  let out = defend(V, M, now, rnd, D.prod, 'pen');
  if (out && (out.bitten || out.trapped)) M.cd['a_' + kind + '_' + V.id] = now + (isNpcId(V.id) ? NPC_COOLDOWN : BITE_COOLDOWN);
  if (!out) {
    const v = penView(V, kind, now), take = isNpcId(V.id) ? 1 : Math.max(1, Math.min(Math.floor(v.held * 0.3), capSteal(v.held) - v.stolen));   // người máy: đúng 1 món gia súc/gia cầm mỗi lần
    V.ps = V.ps || {}; V.ps[kind] = { ...(V.ps[kind] || {}), [myId]: take }; M.inv[D.prod] = (M.inv[D.prod] || 0) + take; M.tt = (M.tt || 0) + take; addXp(M, 1);
    out = { ok: true, take, c: D.prod, kind: D.prod, m: `🤫 Bạn nẫng ${take} ${PR.n} ${PR.e} của ${V.name}!`, pen: kind };
    return logIt(V, M, myId, now, out, D.prod, { p: kind }, rnd);
  }
  return logIt(V, M, myId, now, out, 'steal', undefined, rnd);
}
/* troll: thả sâu / nhổ cây / dọa thú / dán giấy. tgt: số ô (bug, poo), 'hen'|'cow' (fright), số thứ tự giấy (note) */
export const TROLL_LV = 3;
const pillsToday = (M, now) => (M.pu && M.pu.d === dayOf(now) ? M.pu.n : 0);
/* 'cap' = hết lượt ỉa trong ngày, 'cd' = đang hồi chiêu, '' = ỉa tự do (không cần thuốc). Thuốc sổ trúng thưởng (gp.dx) vẫn nới lượt ngày và bỏ hồi chiêu như cũ. */
export function dumpNeedsPill(M, now) {
  const pill = (gpOn(M, now) || {}).dx || 0, used = M.dd && M.dd.d === dayOf(now) ? M.dd.n : 0;
  if (used >= DUMP_DAILY + pill) return 'cap'; if ((M.cd.x_dump || 0) > now && !pill) return 'cd'; return '';
}
export function canPrank(V, M, kind, tgt, myId, now, z = 0) {
  const Pk = PRANKS[kind]; if (!Pk) return 'Chiêu này không có.';
  const freePoo = kind === 'poo' && ((gpOn(M, now) || {}).fp > 0), cost = kind === 'poo' ? (freePoo ? 0 : pooCost(z)) : Pk.cost;
  if ((M.lv || 1) < TROLL_LV) return `Cần cấp ${TROLL_LV} mới chơi được chiêu troll ${Pk.n}.`;
  const g = guardWhy(V, M, now); if (g) return g;
  if (M.gold < cost) return `Cần ${cost} xu để chơi chiêu ${Pk.n}.`;
  if ((M.dp && M.dp.d === dayOf(now) ? M.dp.n : 0) >= DAILY_PRANKS) return `Hôm nay đã quậy đủ ${DAILY_PRANKS} lần rồi.`;
  if (kind === 'dump') {
    const pill = (gpOn(M, now) || {}).dx || 0;
    const need = dumpNeedsPill(M, now);   // hết lượt ỉa trong ngày hoặc đang hồi chiêu → phải uống 1 viên thuốc tiêu chảy
    if (need) {
      if (!(M.ck > 0)) { const m = Math.ceil(((M.cd.x_dump || 0) - now) / MIN); return need === 'cap' ? `Hôm nay đã ỉa đủ ${DUMP_DAILY + pill} lần rồi. Mua 💊 thuốc tiêu chảy ở Cửa hàng, uống để ỉa thêm (tối đa ${PILL_DAILY} viên mỗi ngày).` : `Chưa buồn ỉa, đợi ${m >= 60 ? Math.floor(m / 60) + ' giờ ' + (m % 60) + ' phút' : m + ' phút'} nữa (hoặc mua 💊 thuốc tiêu chảy ở Cửa hàng, uống là ỉa được ngay).`; }
      if (pillsToday(M, now) >= PILL_DAILY) return `Hôm nay đã uống đủ ${PILL_DAILY} viên thuốc tiêu chảy rồi, mai tính tiếp.`;
    }
  }
  const ck = 'q_' + kind + '_' + V.id; if ((M.cd[ck] || 0) > now) return `Vừa chơi chiêu này với vườn này, đợi ${Math.ceil((M.cd[ck] - now) / MIN)} phút nữa.`;
  if (kind === 'dump' && typeof tgt === 'string') {
    const D = PENS[tgt]; if (!D) return 'Chọn chuồng.'; const v = penView(V, tgt, now); if (!v || v.n <= 0) return `Chuồng ${D.a.toLowerCase()} nhà này không còn con nào sống.`;
  } else if (kind === 'bug' || kind === 'poo' || kind === 'dump') {
    const p = V.p['p' + tgt]; if (!p) return 'Ô này trống, chọn ô có cây.';
    const s = plotState(V, tgt, now); if (s.s === 'dead') return 'Cây ở ô này chết rồi.';
    if (kind === 'bug') { if (s.s !== 'grow') return 'Chỉ thả sâu vào cây đang lớn.'; if (bugEntries(V, tgt, p).some(([, e]) => e.by === myId)) return 'Bạn đã thả sâu vào ô này rồi, mỗi người chỉ một con thôi.'; }
    else if (kind === 'poo' && pooEntries(V, tgt, p).some(([, e]) => e.by === myId)) return 'Bạn đã nhổ cây ở ô này rồi, mỗi người chỉ một lần thôi.';
  } else if (kind === 'fright') {
    const D = PENS[tgt]; if (!D) return 'Chọn gà hoặc bò.';
    const v = penView(V, tgt, now); if (!v || v.n <= 0) return `Vườn này chưa nuôi ${D.a.toLowerCase()}.`;
    if (v.scared > 0) return `${D.a} đang hoảng sẵn rồi.`;
  } else if (kind === 'note') {
    const tx = typeof tgt === 'number' ? STICKERS[tgt] || '' : cleanNote(tgt);
    if (!tx) return 'Hãy viết gì đó lên tờ giấy đã nhé.'; if (hasLink(tx)) return 'Không được dán đường link lên bảng vườn người ta.'; if (activeNotes(V, now).length >= NOTE_CAP) return `Bảng vườn đã dán kín ${NOTE_CAP} tờ giấy rồi.`;
  }
  return '';
}
export function prank(V, M, kind, tgt, myId, rnd, now, z = 0) {
  z = kind === 'poo' ? pooZ(z) : 0;
  const why = canPrank(V, M, kind, tgt, myId, now, z); if (why) return no(why);
  const Pk = PRANKS[kind], d = dayOf(now); let pilled = false; if (!M.dp || M.dp.d !== d) M.dp = { d, n: 0 };
  M.dp.n++; M.cd['q_' + kind + '_' + V.id] = now + PRANK_CD; gearStart(V, M, now);
  if (kind === 'dump') {
    M.dpc = (M.dpc || 0) + 1; const need = dumpNeedsPill(M, now);
    if (need && M.ck > 0) { M.ck--; M.pu = { d, n: pillsToday(M, now) + 1 }; pilled = true; }   // UỐNG thuốc: ỉa liền, KHÔNG hồi chiêu, KHÔNG tính vào 3 lần ỉa tự nhiên và không làm chậm lần ỉa tự nhiên kế
    else { if (!M.dd || M.dd.d !== d) M.dd = { d, n: 0 }; M.dd.n++; M.cd.x_dump = now + DUMP_CD; }   // ỉa tự nhiên: 3 lần/ngày, cách nhau 3 giờ
  }
  let out = defend(V, M, now, rnd, '', kind);
  if (out) return logIt(V, M, myId, now, out, kind, undefined, rnd);
  if (kind === 'poo' && (gpOn(M, now) || {}).fp > 0) { M.gp.fp--; } else M.gold -= kind === 'poo' ? pooCost(z) : Pk.cost;
  addXp(M, 1); M.pk = (M.pk || 0) + 1;
  let extra, m;
  if (kind === 'bug') { extra = { i: tgt }; m = `🐛 Bạn thả sâu vào ô ${tgt + 1} của ${V.name}!`; }
  else if (kind === 'poo') { extra = { i: tgt, z }; m = `🪴 Bạn nhổ cây (${POO_SZ[z].n.toLowerCase()}) ở ô ${tgt + 1} của ${V.name}!${z >= 3 ? ' Bật tung cả gốc!' : ''}`; }
  else if (kind === 'dump' && typeof tgt === 'string') { extra = { p: tgt }; m = `🚽 Bạn ỉa bậy vào ${PENS[tgt].n.toLowerCase()} nhà ${V.name}, một con ${PENS[tgt].a.toLowerCase()} lăn đùng ra chết! 🪦`; }
  else if (kind === 'dump') { extra = { i: tgt }; m = `🚽 Bạn ỉa bậy lên ô ${tgt + 1} của ${V.name}, cây chết queo! 💀`; }
  else if (kind === 'fright') { extra = { p: tgt }; m = `👻 ${PENS[tgt].a} nhà ${V.name} sợ phát khiếp, nghỉ ${SCARE_MS / MIN} phút!`; }
  else { const tx = typeof tgt === 'number' ? STICKERS[tgt] : cleanNote(tgt); extra = { x: tx }; m = `📝 Đã dán "${tx}" lên bảng vườn ${V.name}.`; }
  if (pilled) m += ' 💊 (đã uống 1 viên thuốc tiêu chảy)';
  return logIt(V, M, myId, now, { ok: true, take: 0, m }, kind, extra, rnd);
}
/* chủ vườn bắt quả tang: phạt kẻ trộm/phá. Trả số xu phạt (ghi vào pen của kẻ đó). */
export const CATCH_FINE = 60, CATCH_REWARD = CATCH_FINE >> 1;   // kẻ bị bắt quả tang bị phạt 60 xu, người bắt nhận một nửa
/* 18/12/2026 (chủ web: "tiền phạt tỉ lệ thuận tiền thưởng truy nã"): kẻ đang bị TRUY NÃ mà bị bắt quả tang bị phạt = tiền phạt cơ bản + WANTED_FINE_RATIO × tiền treo thưởng (treo càng nhiều phạt càng nặng), tối đa WANTED_FINE_MAX (khớp trần 1.000 của luật Firebase `pen`). Người bắt vẫn nhận thưởng cơ bản + toàn bộ tiền truy nã. */
export const WANTED_FINE_RATIO = 1, WANTED_FINE_MAX = 1000;
export const CATCH_FINE_PCT = 0.10;   // 18/12/2026 (chủ web): tiền phạt khi bị bắt quả tang tỉ lệ thuận với tiền kẻ trộm đang mang theo (xu trong ví vườn): 10%, tối thiểu CATCH_FINE
export const baseFine = gold => Math.max(CATCH_FINE, Math.round(Math.max(0, +gold || 0) * CATCH_FINE_PCT));
export const wantedFine = (fine, bounty) => (bounty > 0 ? Math.min(WANTED_FINE_MAX, Math.max(fine, Math.round(fine + bounty * WANTED_FINE_RATIO))) : Math.min(WANTED_FINE_MAX, fine));   // fine: phạt cơ bản (đã tính 10% ví); trần WANTED_FINE_MAX = trần luật Firebase pen
export const CATCH_WINDOW = 3000;   // chủ vườn chỉ có 3 giây kể từ lúc thấy cảnh báo để bắt quả tang
/* arrived: giờ máy chủ vườn nhận được cảnh báo (tránh lệch đồng hồ giữa hai máy); không truyền thì tính theo giờ ghi trong nhật ký */
export function catchThief(V, key, now, arrived) {
  const e = V.log[key]; if (!e || !isCatchable(e.k) || e.caught) return no('Không bắt được nữa.');
  if ((arrived != null ? now - arrived : now - e.t) > CATCH_WINDOW) return no('Quá muộn, kẻ xấu đã chạy mất.');
  e.caught = 1; e.done = 1; const fine = CATCH_FINE; V.gold += Math.floor(fine / 2); V.earn = (V.earn || 0) + Math.floor(fine / 2); addXp(V, 3);
  if (e.k === 'dogsteal') return ok(`Bắt quả tang ${e.bn}! Họ bị phạt ${fine} xu, bạn nhận ${Math.floor(fine / 2)}.`, { fine, by: e.by, dogsteal: true, dk: e.dk || '' });   // việc giành lại chó do máy chủ vườn xử lý (cần xem chó còn trong kho kẻ trộm không)
  return ok(`Bắt quả tang ${e.bn}! Họ bị phạt ${fine} xu, bạn nhận ${Math.floor(fine / 2)}.`, { fine, by: e.by });
}
export function takePen(F) { let t = 0; for (const [k, v] of Object.entries(F.pen)) t += +v || 0; const f = Math.min(F.gold, t); F.gold -= f; F.pen = {}; return f; }
/* giữ 30 mục mới nhất, trả danh sách khoá đã xoá (để xoá trên máy chủ) */
/* giữ 30 mục mới nhất nhưng KHÔNG xoá mục còn hiệu lực (giấy dán 3 giờ, nhổ cây/ỉa bậy/thả sâu 24 giờ, dọa thú); tổng tối đa 200. Trả danh sách khoá đã xoá. */
export function pruneLog(F, keep = 30, now = Date.now()) {
  const win = { note: NOTE_MS, poo: 24 * HOUR, dump: 24 * HOUR, bug: 24 * HOUR, fright: SCARE_MS };
  const still = e => e.k === 'dump' && !e.done && !e.caught && (e.p ? F.an && F.an[e.p] && F.an[e.p].n > 0 : F.p && F.p['p' + e.i] && (e.t || 0) >= F.p['p' + e.i].at);   /* cây/con vật còn đang chết vì mục này: xoá đi là nó sống lại */
  const prot = e => still(e) || (!!win[e.k] && now - (e.t || 0) < win[e.k] && !e.caught && !(e.k === 'note' && e.done));
  const ks = Object.keys(F.log).sort((a, b) => (F.log[a].t || 0) - (F.log[b].t || 0)), gone = [];
  for (let n = ks.length, i = 0; i < ks.length && n > keep; i++) if (!prot(F.log[ks[i]])) { delete F.log[ks[i]]; gone.push(ks[i]); n--; }
  const rest = ks.filter(k => F.log[k]); while (rest.length > 200) { const k = rest.shift(); delete F.log[k]; gone.push(k); }
  return gone;
}
export function pruneCd(F, now) { for (const k of Object.keys(F.cd)) if ((F.cd[k] || 0) <= now) delete F.cd[k]; }

/* ---- người máy: vườn tính từ giờ, không lưu trên Firebase ---- */
/* ---- LÔ ĐỀ (xổ số kiểu miền Bắc, 16/12/2026): mỗi ngày sổ MỘT lần lúc 18:15 giờ Việt Nam, đóng cược lúc 18:00. 27 giải như thật: đặc biệt (1, 5 số), nhất (1, 5 số), nhì (2, 5 số), ba (6, 5 số), tư (4, 4 số), năm (6, 4 số), sáu (3, 3 số), bảy (4, 2 số).
   LÔ = hai số cuối của cả 27 giải (số nào về bao nhiêu lần thì ăn bấy nhiêu lần); ĐỀ = hai số cuối GIẢI ĐẶC BIỆT. Tỉ lệ ăn như ngoài đời: lô 1 điểm = 23 xu, trúng 1 lần ăn 80 xu; đề cược bao nhiêu trúng ăn 70 lần. Chỉ dùng xu trong game. KẾT QUẢ LÀ KẾT QUẢ XỔ SỐ MIỀN BẮC THẬT (chủ web chốt 16/12/2026): file data/xsmb/<YYYY-MM-DD>.json do tools/xsmb_fetch.mjs lấy mỗi ngày bằng GitHub Actions; vé kỳ ngày nào thì dò theo kết quả thật của ngày đó. ---- */
export const LOTTO_CLOSE_MIN = 18 * 60, LOTTO_DRAW_MIN = 18 * 60 + 15;
export const LOTTO_LO_PRICE = 23, LOTTO_LO_WIN = 80, LOTTO_DE_WIN = 70, LOTTO_LO_MAX = 100, LOTTO_DE_MIN = 10, LOTTO_DE_MAX = 1000, LOTTO_CAP = 3000, LOTTO_MAX_TICKETS = 30, LOTTO_REFUND_MS = 2 * 24 * HOUR;
export const lottoDayStart = d => d * 24 * HOUR - 7 * HOUR;
export const lottoCloseAt = d => lottoDayStart(d) + LOTTO_CLOSE_MIN * MIN;
export const lottoDrawAt = d => lottoDayStart(d) + LOTTO_DRAW_MIN * MIN;
export const lottoTargetDay = now => (now < lottoCloseAt(dayOf(now)) ? dayOf(now) : dayOf(now) + 1);   // cược sau 18:00 thì tính cho kỳ sổ ngày mai
export const lottoLastDrawDay = now => (now >= lottoDrawAt(dayOf(now)) ? dayOf(now) : dayOf(now) - 1);   // kỳ sổ gần nhất đã có kết quả
export const LOTTO_PRIZES = [['db', 'Giải đặc biệt', 1, 5], ['g1', 'Giải nhất', 1, 5], ['g2', 'Giải nhì', 2, 5], ['g3', 'Giải ba', 6, 5], ['g4', 'Giải tư', 4, 4], ['g5', 'Giải năm', 6, 4], ['g6', 'Giải sáu', 3, 3], ['g7', 'Giải bảy', 4, 2]];
const arrOf = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : []);
export const lottoGroup = (res, k) => arrOf(res && res.r && res.r[k]).map(String);   // Firebase đổi mảng thành đối tượng nên luôn đọc qua hàm này
export function lottoDraw(d, rnd = Math.random, t = 0) {
  const r = {}; for (const [k, , n, dg] of LOTTO_PRIZES) r[k] = Array.from({ length: n }, () => String(Math.floor(rnd() * 10 ** dg)).padStart(dg, '0'));
  return { d, r, t };
}
export const lottoValid = res => !!res && LOTTO_PRIZES.every(([k, , n, dg]) => { const g = lottoGroup(res, k); return g.length === n && g.every(s => new RegExp('^\\d{' + dg + '}$').test(s)); });
export const lottoLo = res => LOTTO_PRIZES.flatMap(([k]) => lottoGroup(res, k)).map(s => s.slice(-2));   // 27 số lô
export const lottoDe = res => (lottoGroup(res, 'db')[0] || '').slice(-2);
export const lottoDateKey = d => new Date(lottoDayStart(d) + 7 * HOUR).toISOString().slice(0, 10);   // YYYY-MM-DD theo giờ Việt Nam
export function lottoFromXsmb(d, j) {   // file XSMB thật → dạng kết quả của game; null nếu sai ngày hoặc thiếu giải
  if (!j || j.date !== lottoDateKey(d)) return null; const r = {}; for (const [k] of LOTTO_PRIZES) r[k] = arrOf(j[k]).map(String);
  const res = { d, r, t: 0, src: 'xsmb' }; return lottoValid(res) ? res : null;
}
export const lottoCost = (k, a) => (k === 'lo' ? a * LOTTO_LO_PRICE : a);
export const lottoPlaced = (F, d) => Object.values((F.lt && F.lt.b) || {}).filter(x => x && x.d === d).reduce((s, x) => s + (+x.s || 0), 0);
export function lottoBet(F, k, num, amt, now) {
  if (k !== 'lo' && k !== 'de') return no('Chọn lô hoặc đề.');
  num = String(num == null ? '' : num).trim(); if (!/^\d{1,2}$/.test(num)) return no('Nhập số từ 00 đến 99.'); num = num.padStart(2, '0');
  amt = Math.floor(+amt); if (!(amt >= 1)) return no(k === 'lo' ? 'Nhập số điểm lô (ít nhất 1).' : `Nhập số xu đánh đề (từ ${LOTTO_DE_MIN}).`);
  if (k === 'lo' && amt > LOTTO_LO_MAX) return no(`Mỗi lần đánh tối đa ${LOTTO_LO_MAX} điểm lô.`);
  if (k === 'de' && (amt < LOTTO_DE_MIN || amt > LOTTO_DE_MAX)) return no(`Đánh đề từ ${LOTTO_DE_MIN} đến ${LOTTO_DE_MAX} xu mỗi lần.`);
  F.lt = F.lt && typeof F.lt === 'object' ? F.lt : {}; F.lt.b = F.lt.b && typeof F.lt.b === 'object' ? F.lt.b : {};
  if (Object.keys(F.lt.b).length >= LOTTO_MAX_TICKETS) return no(`Đang giữ tối đa ${LOTTO_MAX_TICKETS} vé chưa sổ.`);
  const d = lottoTargetDay(now), cost = lottoCost(k, amt), placed = lottoPlaced(F, d);
  if (placed + cost > LOTTO_CAP) return no(`Mỗi kỳ sổ chỉ được cược tối đa ${fmtN(LOTTO_CAP)} xu (bạn đã cược ${fmtN(placed)} xu).`);
  if (!spend(F, cost)) return no(`Cần ${fmtN(cost)} xu để mua vé này.`);
  const id = now.toString(36) + Math.random().toString(36).slice(2, 5); F.lt.b[id] = { d, k, n: num, a: amt, s: cost, t: now };
  return ok(`🎰 Đã mua vé ${k === 'lo' ? `LÔ ${num} × ${amt} điểm` : `ĐỀ ${num} × ${fmtN(amt)} xu`} (${fmtN(cost)} xu) cho kỳ sổ ${lottoDateText(d)}.`, { id, d, cost });
}
export const lottoDateText = d => { const t = new Date(lottoDayStart(d) + 7 * HOUR + 12 * HOUR); return String(t.getUTCDate()).padStart(2, '0') + '/' + String(t.getUTCMonth() + 1).padStart(2, '0'); };
/* trả tiền cho các vé đã đến kỳ sổ: results = { [ngày]: kết quả } (chỉ ngày đã có). Trả danh sách vé đã xử lý. Vé mà đã quá 2 ngày vẫn không có kết quả hợp lệ thì hoàn tiền cược. */
export function lottoSettle(F, results, now) {
  const out = []; if (!F.lt || !F.lt.b) return out; F.lt.h = F.lt.h && typeof F.lt.h === 'object' ? F.lt.h : {};
  for (const [id, x] of Object.entries(F.lt.b)) {
    if (!x || now < lottoDrawAt(x.d)) continue; const res = results && results[x.d];
    let win = 0, hits = 0, refund = false;
    if (lottoValid(res)) {
      if (x.k === 'lo') { hits = lottoLo(res).filter(s => s === x.n).length; win = hits * x.a * LOTTO_LO_WIN; } else { hits = lottoDe(res) === x.n ? 1 : 0; win = hits * x.a * LOTTO_DE_WIN; }
    } else if (now - lottoDrawAt(x.d) > LOTTO_REFUND_MS) { refund = true; win = +x.s || 0; } else continue;
    F.gold += win; clampGold(F); delete F.lt.b[id];   // tiền trúng KHÔNG tính vào F.earn (earn mở khoá chuồng, không cho đánh bạc để mở)
    const sd = win > 0 && !refund ? giveRareSeed(F) : '';   // trúng lô đề được thêm 1 hạt giống cây mới (loại mình trồng được)
    const row = { d: x.d, k: x.k, n: x.n, a: x.a, s: x.s, w: win, h: hits, ...(sd ? { sd } : {}), ...(refund ? { r: 1 } : {}), t: now }; F.lt.h[id] = row; out.push(row);
  }
  const ks = Object.keys(F.lt.h).sort((a, b) => (F.lt.h[a].d - F.lt.h[b].d) || ((F.lt.h[a].t || 0) - (F.lt.h[b].t || 0))); while (ks.length > 30) delete F.lt.h[ks.shift()];
  return out;
}
/* ---- JUMBO CUỐI NĂM (kiểu 年末ジャンボ宝くじ của Nhật, 16/12/2026): bán vé từ 01/12 đến hết 31/12 (giờ Việt Nam), SỔ theo KẾT QUẢ XỔ SỐ MIỀN BẮC THẬT ngày 01/01 năm sau (quay 18:15, chủ web chốt 16/12/2026). Vé = Tổ (組, 01–50) + số 5 chữ số. Một vé chỉ lấy GIẢI CAO NHẤT trúng được:
   Giải nhất: đúng tổ và số · Liền kề (前後賞): cùng tổ, số liền trước hoặc liền sau · Khác tổ (組違い賞): đúng số nhưng khác tổ · Giải nhì: 4 vé (tổ + số) · Giải ba/tư/năm/sáu: trùng 4/3/2/1 số cuối (mọi tổ). Chỉ dùng xu trong game; hoàn vốn khoảng 40%. Cách lấy số từ XSMB (xem jbFromXsmb): giải nhất = giải đặc biệt; nhì = 2 số giải nhì + 2 số đầu giải ba; ba/tư/năm/sáu = 4 số của giải tư đầu, 3 số của giải sáu đầu, 2 số của giải bảy đầu, 1 số cuối giải nhất; tổ của một số = (hai chữ số đầu mod 50) + 1. ---- */
export const JB_PRICE = 100, JB_MAX = 300, JB_KUMI = 50;
export const JB_PRIZES = { g1: 2000000, near: 700000, g2: 300000, kumi: 10000, g3: 100000, g4: 10000, g5: 1000, g6: 100 };
export const JB_NAMES = { g1: '🥇 Giải nhất', near: '🥈 Giải liền kề (trước/sau giải nhất)', g2: '🏅 Giải nhì', kumi: '🎌 Giải khác tổ', g3: 'Giải ba (4 số cuối)', g4: 'Giải tư (3 số cuối)', g5: 'Giải năm (2 số cuối)', g6: 'Giải sáu (1 số cuối)' };
export const JB_REFUND_MS = 3 * 24 * HOUR;
const jbVN = now => new Date(now + 7 * HOUR);
export const jbOpenAt = Y => Date.UTC(Y, 11, 1) - 7 * HOUR;
export const jbCloseAt = Y => Date.UTC(Y + 1, 0, 1) - 7 * HOUR;
export const jbDrawAt = Y => Date.UTC(Y + 1, 0, 1, 11, 15);   // 18:15 giờ Việt Nam ngày 01/01 (giờ quay số XSMB) = 11:15 UTC; kết quả thật thường lên game sau 18:30 đến 20:00
export function jbYear(now) { const v = jbVN(now), y = v.getUTCFullYear(), m = v.getUTCMonth(); return m === 11 ? y : m === 0 ? y - 1 : y; }   // năm của đợt đang bán / đang chờ sổ / vừa sổ (tháng 2–11 trả về năm nay: sắp mở bán)
export const jbPhase = (Y, now) => (now < jbOpenAt(Y) ? 'soon' : now < jbCloseAt(Y) ? 'sale' : now < jbDrawAt(Y) ? 'wait' : 'done');
const p2 = n => String(n).padStart(2, '0'), p5 = n => String(n).padStart(5, '0');
export const jbTickets = F => String((F.jb && F.jb.s) || '').split(',').filter(Boolean);
export function jbBuy(F, mode, now, rnd = Math.random) {
  const Y = jbYear(now), ph = jbPhase(Y, now); if (ph === 'soon') return no(`Jumbo cuối năm ${Y} mở bán từ 01/12.`); if (ph !== 'sale') return no('Đã đóng bán vé, chờ kết quả xổ số miền Bắc ngày 01/01.');
  const cnt = mode === 'one' ? 1 : mode === 'bara' || mode === 'renban' ? 10 : 0; if (!cnt) return no('Chọn cách mua vé.');
  if (F.jb && F.jb.s && F.jb.y !== Y) return no('Bạn còn vé năm trước chưa trả thưởng, đợi game trả xong rồi mua tiếp.');
  const have = F.jb && F.jb.y === Y ? jbTickets(F) : []; if (have.length + cnt > JB_MAX) return no(`Mỗi người mua tối đa ${JB_MAX} vé (bạn đã có ${have.length}).`);
  const cost = cnt * JB_PRICE; if (!spend(F, cost)) return no(`Cần ${fmtN(cost)} xu để mua ${cnt} vé.`);
  const add = []; if (mode === 'renban') { const g = 1 + Math.floor(rnd() * JB_KUMI), n0 = Math.floor(rnd() * (100000 - cnt)); for (let i = 0; i < cnt; i++) add.push(`${p2(g)}-${p5(n0 + i)}`); }
  else for (let i = 0; i < cnt; i++) add.push(`${p2(1 + Math.floor(rnd() * JB_KUMI))}-${p5(Math.floor(rnd() * 100000))}`);
  F.jb = { y: Y, s: have.concat(add).join(',') };
  return ok(`🎍 Đã mua ${cnt} vé Jumbo cuối năm ${Y} (${fmtN(cost)} xu)${mode === 'renban' ? ' — 10 vé liền số cùng tổ ' + add[0].slice(0, 2) : ''}. Sổ theo kết quả xổ số miền Bắc ngày 01/01/${Y + 1}!`, { added: add, cost });
}
const jbG = s => { const m = /^(\d{2})-(\d{5})$/.exec(String(s)); return m ? [+m[1], m[2]] : null; };
export const jbKumi = n => String((+String(n).slice(0, 2) % JB_KUMI) + 1).padStart(2, '0');   // tổ của một số: hai chữ số đầu chia 50 lấy dư, cộng 1 (01–50)
export function jbFromXsmb(Y, j) {   // file XSMB thật của ngày 01/01 năm Y+1 → kết quả Jumbo; null nếu sai ngày hoặc thiếu giải
  if (!j || j.date !== `${Y + 1}-01-01`) return null; const A = k => arrOf(j[k]).map(String), db = A('db'), g1 = A('g1'), g2 = A('g2'), g3 = A('g3'), g4 = A('g4'), g6 = A('g6'), g7 = A('g7');
  if (db.length !== 1 || g1.length !== 1 || g2.length !== 2 || g3.length < 2 || !g4.length || !g6.length || !g7.length) return null;
  const tk = n => `${jbKumi(n)}-${n}`, res = { y: Y, g1: tk(db[0]), g2: [g2[0], g2[1], g3[0], g3[1]].map(tk), s4: g4[0], s3: g6[0], s2: g7[0], s1: g1[0].slice(-1), t: 0, src: 'xsmb' };
  return jbValid(res) ? res : null;
}
export function jbDraw(Y, rnd = Math.random, t = 0) {
  const tk = () => `${p2(1 + Math.floor(rnd() * JB_KUMI))}-${p5(Math.floor(rnd() * 100000))}`, dg = n => String(Math.floor(rnd() * 10 ** n)).padStart(n, '0');
  return { y: Y, g1: tk(), g2: [tk(), tk(), tk(), tk()], s4: dg(4), s3: dg(3), s2: dg(2), s1: dg(1), t };
}
export const jbValid = res => !!res && !!jbG(res.g1) && arrOf(res.g2).length === 4 && arrOf(res.g2).every(x => jbG(x)) && /^\d{4}$/.test(res.s4) && /^\d{3}$/.test(res.s3) && /^\d{2}$/.test(res.s2) && /^\d$/.test(res.s1);
export function jbEval(res, tk) {   // -> { k, w } giải CAO NHẤT (theo số tiền) trong các giải mà vé trúng
  const g = jbG(tk); if (!g) return { k: null, w: 0 }; const [k1, n1] = jbG(res.g1), [kk, nn] = g, ni = +nn, near = [(+n1 + 1) % 100000, (+n1 + 99999) % 100000], hit = [];
  if (kk === k1 && nn === n1) hit.push('g1'); if (kk === k1 && near.includes(ni)) hit.push('near'); if (arrOf(res.g2).some(x => x === tk)) hit.push('g2');
  if (nn === n1 && kk !== k1) hit.push('kumi'); if (nn.slice(-4) === res.s4) hit.push('g3'); if (nn.slice(-3) === res.s3) hit.push('g4'); if (nn.slice(-2) === res.s2) hit.push('g5'); if (nn.slice(-1) === res.s1) hit.push('g6');
  let k = null; for (const x of hit) if (!k || JB_PRIZES[x] > JB_PRIZES[k]) k = x;
  return { k, w: k ? JB_PRIZES[k] : 0 };
}
/* đến ngày sổ thì trả thưởng toàn bộ vé của năm F.jb.y. Trả { y, n, win, by:{giải: số vé} } hoặc null (chưa tới ngày / chưa có kết quả). Quá 3 ngày vẫn không có kết quả hợp lệ thì hoàn tiền vé. */
export function jbSettle(F, res, now) {
  if (!F.jb || !F.jb.s) return null; const Y = F.jb.y; if (!(now >= jbDrawAt(Y))) return null; const tks = jbTickets(F);
  let win = 0, refund = false; const by = {};
  if (jbValid(res)) { for (const tk of tks) { const e = jbEval(res, tk); if (e.k) { by[e.k] = (by[e.k] || 0) + 1; win += e.w; } } }
  else if (now - jbDrawAt(Y) > JB_REFUND_MS) { refund = true; win = tks.length * JB_PRICE; } else return null;
  F.gold += win; clampGold(F); F.jh = { y: Y, n: tks.length, w: win, by, ...(refund ? { r: 1 } : {}), t: now }; F.jb = null;   // tiền trúng không tính vào earn
  return { y: Y, n: tks.length, win, by, refund };
}
/* Người máy theo cấp TOP 1, 2, 3 (xếp theo kinh nghiệm): Bác Ba = top 1, Cô Tư = top 2, Chú Năm = top 3. Chưa đủ 3 người thì giữ cấp gốc. Cây trồng nâng theo cấp nhưng chặn ở NPC_MAX_CROP (bí ngô) để không thành mỏ vàng khi người chơi nẫng hàng của người máy */
export const NPC_MAX_CROP = 'pumpkin';
export const npcTopLvs = rank => Object.values(rank || {}).filter(r => r && r.n && (r.lv | 0) > 0).sort((a, b) => ((b.xp || 0) - (a.xp || 0)) || ((b.lv | 0) - (a.lv | 0))).slice(0, 3).map(r => r.lv | 0);
export function npcScaled(npc, idx, tops) {
  const lv = (tops && tops[idx]) || npc.lv; if (lv === npc.lv && !(tops && tops[idx])) return npc;
  const cap = CROPS[NPC_MAX_CROP].lv, pool = Object.keys(CROPS).filter(k => !CROPS[k].tet && CROPS[k].lv <= Math.min(lv, cap)).sort((a, b) => CROPS[b].lv - CROPS[a].lv);
  const crops = pool.length >= 3 ? [pool[0], pool[1], pool[2]] : npc.crops, pens = { hen: 4 + (lv >= 8 ? 2 : 0) };
  if (lv >= 8) pens.duck = 3; if (lv >= 10) pens.pig = 3; if (lv >= 12) pens.cow = 3;
  return { ...npc, lv, crops, pens };
}
export const npcCycle = now => Math.floor(now / (2 * HOUR));
export function npcFarm(npc, now, localSt) {
  const F = newFarm(npc.name.replace(' (người máy)', ''), now); F.id = npc.id; F.xp = xpFor(npc.lv); F.lv = npc.lv; F.n = 8; F.gold = 500; F.dogAlways = true; F.trap = 3;   /* 18/12/2026: vườn bot nào cũng có chó và bẫy kẹp */ F.seen = 0;
  /* 18/12/2026 (chủ web): VƯỜN BOT TRỒNG CÂY MỚI, MỖI Ô MỘT LOẠI KHÁC NHAU, LUÔN Ở TRẠNG THÁI ĐÃ CHÍN để người chơi sang trộm lấy giống. 16 cây mới chia cho 3 bot (mỗi bot 8 ô khác loại; bot thứ 3 lặp lại 8 loại đầu). Mỗi 2 giờ ô được "mọc" lại (đổi khoá nên lượt trộm làm mới), luôn đã quá giờ chín. */
  const NEWC = NEW_SEED_CROPS.filter(k => CROPS[k]), bi = Math.max(0, NPCS.findIndex(n => n.id === npc.id));
  for (let i = 0; i < 8; i++) {
    const c = NEWC[(bi * 8 + i) % NEWC.length], C = CROPS[c], per = 2 * HOUR;
    const at = Math.floor(now / per) * per - Math.ceil(C.grow * 1.25); F.p['p' + i] = { c, at, w: 0, k: 1 };
    const k = npc.id + '_' + i + '_' + at; if (localSt && localSt[k]) F.st['p' + i] = { [localSt[k].by]: localSt[k].n };
  }
  const cyc = npcCycle(now);
  for (const [kind, n] of Object.entries(npc.pens || {})) {
    const D = PENS[kind]; F.an[kind] = { n, cap: D.capMax, held: Math.min(n * D.store, n + 3 + hash(cyc, n * 7 + kind.length) % 4), at: now, fed: now + HOUR };
    const k = npc.id + '_' + kind + '_' + cyc; if (localSt && localSt[k]) F.ps[kind] = { [localSt[k].by]: localSt[k].n };
  }
  return F;
}
/* ---- bảng xếp hạng ---- */
export const GOLD_CAP = 99999999;
export const clampGold = F => { if (F.gold > GOLD_CAP) F.gold = GOLD_CAP; };
export const rankRow = F => ({ av: F.av || '', ti: F.ti || 0, sk: F.sk || 0, ...(F.wl && Object.keys(F.wl).length ? { wl: Object.fromEntries(Object.entries(F.wl).filter(([, v]) => v && v.q > 0).map(([k, v]) => [k, { c: v.c, q: v.q, p: v.p, lt: v.t || 0, ...payRow(v) }])) } : {}), ...(F.ml && Object.keys(F.ml).length ? { ml: Object.fromEntries(Object.entries(F.ml).filter(([, v]) => v && v.q > 0).map(([k, v]) => [k, { c: v.c, q: v.q, p: v.p, lt: v.t || 0, ...payRow(v), ...(v.c === 'dog' ? { o: v.o || '', vo: v.vo || '', lv: v.lv || 0, gl: v.gl || 0, ul: v.ul || 0, ...(v.ty ? { ty: v.ty } : {}) } : {}), ...(v.c === 'statue' ? { so: v.so || '', sv: v.sv || '', sl: v.sl || 1 } : {}) }])) } : {}), n: F.name, dat: Math.max(0, Math.floor(+F.n) || START_PLOTS),   /* 20/12/2026 (chủ web): bảng Địa chủ xếp theo số ô đất (kể cả ô đấu giá) */ w: Math.min(GOLD_CAP, Math.max(0, Math.floor(F.gold) || 0)),   /* 16/12/2026: xếp hạng giàu CHỈ tính xu đang có, không cộng giá trị đồ chưa bán */ lv: F.lv, vf: F.vf && F.vf.s && Object.values(F.vf.s).some(n => n > 0) ? F.vf.s : null, vv: F.vf && F.vf.rv && Object.values(F.vf.s || {}).some(n => n > 0) ? F.vf.rv : null, vr: F.vf && F.vf.r && Object.keys(F.vf.r).length ? F.vf.r : null, xp: F.xp || 0, bgt: F.bgt || 0, bgx: F.bgx || 0, t: F.tt || 0, pk: F.pk || 0, dpc: F.dpc || 0, vn: Math.max(0, Math.floor(+(F.ob && F.ob.vn)) || 0), dh: Math.max(0, Math.floor(+(F.ob && F.ob.d)) || 0), rw: (F.rs && F.rs.w) || 0, rl: (F.rs && F.rs.l) || 0, rgw: (F.rs && F.rs.gw) || 0, rgl: (F.rs && F.rs.gl) || 0, tp: Math.floor(+tetMine(F).p) || 0, ty: tetMine(F).p ? TET_ID : '', th: (F.th && F.th.e) ? { e: String(F.th.e).slice(0, 4), n: String(F.th.n || '').slice(0, 30) } : null, s: F.seen || 0 });

/* ---- THẦN KHỈ 🐒 (19/12/2026 tối, chủ web): mỗi giờ hiện ra MỘT lần, ở một chỗ ngẫu nhiên (Home, Chùa, Chợ chung, Ngân hàng, Sàn đấu giá), mỗi lần KHI_MS = 15 phút, giờ hiện trong giờ cũng ngẫu nhiên (phút 0–44). Ai tìm thấy ông và dâng đủ hàng ông muốn (trứng gà, trứng vịt, sữa, một loại trái cây) thì được ƯỚC một điều và nhận quà hậu hĩnh. Mỗi lần chỉ KHI_SLOTS = 3 người đến sớm nhất (máy chủ giữ danh sách ở farm/khi, khoá #khi), mỗi người một lần mỗi lần hiện (F.kh = mã lần hiện). Tin làng báo khi ông giáng trần nhưng KHÔNG nói ông ở đâu. ---- */
export const KHI_MS = 20 * MIN,   /* 19/12/2026 khuya (chủ web): Thần Khỉ thường ngồi 20 phút; phút hiện 0–39 để không lấn sang giờ sau */ KHI_SLOTS = 3, KHI_LV = 12;
export const KHI_KING_MUA_X = 4;
export const KHI_DAY_MAX = 3;   /* 21/12/2026 (chủ web "gặp thần khỉ không tính, gặp vua khỉ đi, vua khỉ 1 lần, thần khỉ 3 lần"): 3 lần/ngày CHỈ tính Thần Khỉ thường; Vua tính riêng 1 lần/ngày (F.khv, khiKingWait) và không cộng vào F.khd */   /* 20/12/2026 (chủ web "vị thần khỉ 1 tk ngày gặp được 3 lần thôi"): mỗi tài khoản mỗi ngày (giờ VN) dâng quà tối đa 3 lần, tính cả Vua. F.khd = {d: ngày, n: số lần} */
export const khiToday = (F, now) => (F.khd && +F.khd.d === dayOf(now) ? Math.max(0, Math.floor(+F.khd.n) || 0) : 0);
/* 21/12/2026 (chủ web "3 lần 3 điều ước khác nhau, không được 3 lần chọn giống chung một điều ước"): Thần Khỉ THƯỜNG trong một ngày mỗi lần phải chọn điều ước CHƯA chọn hôm nay (F.khd.w). Vua tính riêng, không bị luật này. */
export const khiWished = (F, now) => (F.khd && +F.khd.d === dayOf(now) && Array.isArray(F.khd.w) ? F.khd.w.filter(k => KHI_WISH[k]) : []);
/* 20/12/2026 (chủ web chọn "thử thách khi dâng" để chặn tool): tìm thấy ông thì máy chủ ra câu đố bấm đúng con khỉ trong 6 hình xáo trộn; dâng quà phải gửi kèm đáp án. Sai thì chờ KHI_CH_WRONG rồi làm câu mới. */
export const KHI_CH = [['🙈', 'đang bịt mắt'], ['🙉', 'đang bịt tai'], ['🙊', 'đang bịt miệng'], ['🐒', 'đang ngồi chơi (không bịt gì)'], ['🦍', 'to con nhất, lông đen (khỉ đột)'], ['🦧', 'lông màu cam (đười ươi)']], KHI_CH_OTHER = ['🐶', '🐱', '🐻', '🐼', '🦊', '🐰'], KHI_CH_Q = ['Bấm vào con khỉ {d}', 'Con khỉ nào {d}? Bấm vào nó', 'Thần Khỉ hỏi: con {d} là con nào?'], KHI_CH_WRONG = 15000, KHI_CH_TTL = 10 * MIN;
/* 20/12/2026 tối (chủ web "câu hỏi của Khỉ nên đổi mới, dùng mãi một câu"): 8 kiểu câu đố xoay ngẫu nhiên (khỉ, không phải khỉ, trái cây, con vật, tiếng kêu, màu tim, biết bay, tính nhẩm chuối); mỗi câu đúng 1 đáp án trong 6 ô */
export const KHI_CH_FRUIT = [['🍌', 'quả chuối'], ['🍎', 'quả táo'], ['🍇', 'chùm nho'], ['🍉', 'quả dưa hấu'], ['🍓', 'quả dâu'], ['🍍', 'quả dứa'], ['🥥', 'quả dừa'], ['🍑', 'quả đào'], ['🥝', 'quả kiwi'], ['🍋', 'quả chanh'], ['🍐', 'quả lê'], ['🥭', 'quả xoài'], ['🌽', 'bắp ngô']];
export const KHI_ANI = [['🐶', 'con chó', 'gâu gâu'], ['🐱', 'con mèo', 'meo meo'], ['🐮', 'con bò', 'ò ò'], ['🐷', 'con heo', 'ụt ịt'], ['🐔', 'con gà', 'ò ó o'], ['🦆', 'con vịt', 'cạp cạp'], ['🐸', 'con ếch', 'ộp ộp'], ['🐐', 'con dê', 'be be'], ['🐰', 'con thỏ'], ['🐟', 'con cá'], ['🐘', 'con voi'], ['🐯', 'con hổ'], ['🐍', 'con rắn'], ['🐢', 'con rùa']];
export const KHI_FLY = [['🐦', 'con chim'], ['🦋', 'con bướm'], ['🐝', 'con ong'], ['🦉', 'con cú'], ['🦅', 'con đại bàng'], ['🦜', 'con vẹt']];
export const KHI_HEART = [['❤️', 'màu đỏ'], ['🧡', 'màu cam'], ['💛', 'màu vàng'], ['💚', 'màu xanh lá'], ['💙', 'màu xanh dương'], ['💜', 'màu tím'], ['🖤', 'màu đen'], ['🤍', 'màu trắng']];
export const KHI_CH_KINDS = [1, 2, 3, 5, 6];   /* 20/12/2026 tối (chủ web "câu đơn giản thôi, chỉ để chống tool, không làm khó người chơi"): chỉ giữ kiểu dễ nhìn là biết: con không phải khỉ, trái cây, con vật, màu tim, biết bay. Bỏ tính nhẩm, tiếng kêu, phân biệt các con khỉ */
export function khiChal(rnd) {
  const sh = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, pick = a => a[Math.floor(rnd() * a.length)];
  const one = (pool, q) => { const ms = sh(pool), tg = ms[0], ic = sh(ms.slice(0, 6).map(x => x[0])); return { a: ic.indexOf(tg[0]), q: q(tg), ic }; };
  const kind = KHI_CH_KINDS[Math.floor(rnd() * KHI_CH_KINDS.length)];
  if (kind === 1) { const odd = pick(KHI_CH_OTHER), ic = sh([odd, ...sh(KHI_CH).slice(0, 5).map(x => x[0])]); return { a: ic.indexOf(odd), q: pick(['Con nào KHÔNG phải là khỉ? Bấm vào nó', 'Có một con lạ trà trộn vào bầy khỉ, bấm vào con đó']), ic }; }
  if (kind === 2) return one(KHI_CH_FRUIT, t => pick(['Thần Khỉ đói bụng, bấm vào {d}', 'Ông muốn ăn {d}, bấm vào nó', 'Đưa cho ông {d} nào']).replace('{d}', t[1]));
  if (kind === 3) return one(KHI_ANI, t => pick(['Bấm vào {d}', 'Con nào là {d}?', 'Thần Khỉ tìm bạn: bấm vào {d}']).replace('{d}', t[1]));
  if (kind === 4) return one(KHI_ANI.filter(x => x[2]), t => pick(['Con nào kêu "{d}"?', 'Nghe tiếng "{d}" là con nào? Bấm vào nó']).replace('{d}', t[2]));
  if (kind === 5) return one(KHI_HEART, t => pick(['Bấm vào trái tim {d}', 'Thần Khỉ thích tim {d}, bấm vào nó']).replace('{d}', t[1]));
  if (kind === 6) { const fly = pick(KHI_FLY), ic = sh([fly[0], ...sh(KHI_ANI.filter(x => !['🐔', '🦆'].includes(x[0]))).slice(0, 5).map(x => x[0])]); return { a: ic.indexOf(fly[0]), q: pick(['Con nào biết bay? Bấm vào nó', 'Bấm vào con vật có cánh bay được']), ic }; }
  if (kind === 7) { const x = 2 + Math.floor(rnd() * 6), y = 1 + Math.floor(rnd() * (x - 1)), add = rnd() < 0.5, ans = add ? x + y : x - y, opts = [ans]; for (const d of sh([-3, -2, -1, 1, 2, 3, 4])) { const v = ans + d; if (v >= 0 && !opts.includes(v) && opts.length < 6) opts.push(v); } const ic = sh(opts.map(String)); return { a: ic.indexOf(String(ans)), q: add ? `Thần Khỉ có ${x} quả chuối 🍌, được cho thêm ${y} quả. Ông có tất cả mấy quả?` : `Thần Khỉ có ${x} quả chuối 🍌, ăn mất ${y} quả. Còn lại mấy quả?`, ic }; }
  const ms = sh(KHI_CH), tg = ms[0], ic = sh([tg[0], ...ms.slice(1, 4).map(x => x[0]), ...sh(KHI_CH_OTHER).slice(0, 2)]); return { a: ic.indexOf(tg[0]), q: pick(KHI_CH_Q).replace('{d}', tg[1]), ic };
}
export const KHI_LOOK_MS = 10000, KHI_GIVE_GAP = 3000;   /* 20/12/2026 (chủ web "fix để iupa dùng tool tìm được thần khỉ"): chỗ ông nấp chỉ máy chủ biết; mỗi lần xem một chỗ phải chờ KHI_LOOK_MS (chung cho tài khoản, máy và IP), tìm thấy rồi phải đợi KHI_GIVE_GAP mới dâng */
export const KHI_LOCS = { home: '🏠 Home', chua: '⛩️ Chùa', cho: '🏪 Chợ chung', bank: '🏦 Ngân hàng', dg: '🔨 Sàn đấu giá', fac: '🏭 Xưởng' };   /* 20/12/2026 (chủ web): thêm chỗ nấp tab Xưởng */
/* 19/12/2026 khuya (chủ web "mỗi lần phải đổi, nghĩ món khác tương đương để xoay vòng"): 8 giỏ hàng trứng/sữa/trái cây trị giá tương đương (~2.100–3.600 xu); giỏ thứ (giờ × 3) mod 8 nên hai lần hiện liền nhau KHÔNG BAO GIỜ trùng giỏ (3 và 8 nguyên tố cùng nhau), 8 giờ mới lặp. Giỏ đầu còn đổi loại trái cây theo giờ. */
const KHI_FRUIT = [['strawberry', 60], ['pumpkin', 30], ['grape', 20], ['orange', 15]];
export const KHI_BASKETS = [null, { egg: 80, milk: 20, grape: 15 }, { duckegg: 60, milk: 10, orange: 12 }, { egg: 60, duckegg: 40, strawberry: 100, pumpkin: 40 }, { milk: 30, grape: 10, orange: 6 }, { egg: 100, duckegg: 30, blueberry: 3 }, { egg: 50, milk: 25, pumpkin: 40 }, { duckegg: 50, grape: 12, strawberry: 80 }];
export const KHI_F50_H = 499404, KHI_F50_Q = 50, KHI_F50_LV = 20;   /* 21/12/2026 20:30 JST (chủ web "tăng trái cây cần cho khỉ, tăng phần thưởng tương ứng, 50 quả, loại quả tuỳ chọn rải đều từ trái cấp 1 đến 20"): từ giờ này (chỉ số giờ UTC) giỏ Thần Khỉ bỏ phần trái cây cũ, thay bằng KHI_F50_Q quả của MỘT loại cây cấp 1–KHI_F50_LV chọn ngẫu nhiên đều (9 loại); quà xu tính theo giá trị hàng dâng nên tự tăng theo */
export const khiF50List = () => Object.keys(CROPS).filter(k => !CROPS[k].tet && (CROPS[k].lv || 1) <= KHI_F50_LV).sort((a, b) => CROPS[a].lv - CROPS[b].lv || (a < b ? -1 : 1));
export const khiBasket = (h, king) => { if (h >= KHI_F50_H && !king) {   /* chủ web "Vua thần khỉ không đổi": Vua giữ giỏ cũ */ const b = khiBasket0(h), L = khiF50List(), o = {}; for (const [k, q] of Object.entries(b)) if (!CROPS[k]) o[k] = q; o[L[khiHash(h, 4) % L.length]] = KHI_F50_Q; return o; } return khiBasket0(h); };
const khiBasket0 = h => { const i = (h * 3) % KHI_BASKETS.length, f = KHI_FRUIT[khiHash(h, 3) % KHI_FRUIT.length]; return i === 0 ? { egg: 40, duckegg: 25, milk: 15, [f[0]]: f[1] } : { ...KHI_BASKETS[i] }; };
/* 20/12/2026 (chủ web: iupa tìm thấy trước cả tin làng): lịch Thần Khỉ trộn MÃ BÍ MẬT của máy chủ (sv/khiseed, người chơi không đọc được) nên không ai tính trước được từ mã công khai. Máy chủ gọi setKhiSeed trước khi tính; trình duyệt KHÔNG tự tính lịch mà đọc lần hiện máy chủ công bố ở farm/khiev lúc ông hiện. */
let KHI_SEED = 0; export const setKhiSeed = s => { KHI_SEED = (Math.floor(+s) || 0) >>> 0; };
const khiHash = (h, s) => { let x = ((Math.imul(h, 2654435761) + Math.imul(s, 40503) + 0x9e3779b9) ^ KHI_SEED) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; x = Math.imul(x, 3266489917) >>> 0; x ^= x >>> 16; return x >>> 0; };
/* 19/12/2026 khuya (chủ web): VUA THẦN KHỈ 👑 mỗi 6 tiếng một lần, vào một giờ ngẫu nhiên trong khối 6 tiếng thay Thần Khỉ thường: hàng muốn và quà đều gấp KHI_KING_X = 4 (xu theo giá trị hàng dâng nên tự gấp 4; phân, phù sa, thẻ x2 gấp 4; bùa/ngọc quay 4 lần). Vẫn 3 người, mỗi điều ước một người. */
export const KHI_KING_X = 5, KHI_KING_GIFT = 8,   /* 20/12/2026 (chủ web "đồ yêu cầu tăng lên 5 lần"): Vua đòi hàng ×4 → ×5 */ KHI_KING_EVERY = 6, KHI_KING_GAP_D = 1;   /* 21/12/2026 08:09 (chủ web "người chơi được dâng vua khỉ mỗi ngày một lần nha"): 3 ngày → MỖI NGÀY một lần */   /* 21/12/2026 08:06 (chủ web "vua thần khỉ 1 ngày 3 lần như cũ đi, mỗi 6 tiếng 1 lần, nhưng mỗi người chỉ được 1 lần trong 3 ngày. 6 tiếng buổi khuya không xuất hiện"): lại 6 tiếng một Vua (giờ ngẫu nhiên trong khối), BỎ khối khuya 0–5h VN nên 3 Vua/ngày; mỗi tài khoản dâng quà Vua xong thì KHI_KING_GAP_D ngày sau mới dâng Vua tiếp (F.khv = ngày VN lần dâng Vua). Trước đó (08:03) có lúc đổi 1 Vua/ngày */   /* 20/12/2026 (chủ web "quà xuống 8 lần thôi"): quà Vua ×10 → ×8 */   /* 19/12/2026 khuya (chủ web "đồ gấp 4 thưởng gấp 10"): Vua đòi hàng ×4 nhưng QUÀ ×10 so với Thần Khỉ thường (xu = 10 × mức thường tính trên giỏ thường) */
export const KHI_KING_NIGHT_H = 499391;   /* 21/12/2026: từ giờ này (chỉ số giờ UTC) khối khuya 0–5h VN không có Vua; trước đó giữ như cũ (Vua 04:26 VN 21/12 ngồi hết) */
export const KHI_KING_2CA_H = 499414, KHI_KING_CA0 = 7, KHI_KING_CA_LEN = 12;   /* 21/12/2026 20:15 JST (chủ web "Vua khỉ ngày 2 lần, ca sáng và ca tối, người chỉ dâng 1 lần", "ca khuya tính từ 19h Nhật", "mỗi ca 12 tiếng"): từ giờ này (chỉ số giờ UTC = 7h Nhật 22/12; trước đó giữ lịch cũ) chia ngày thành 2 ca 12 tiếng theo giờ Nhật: CA SÁNG 7h–19h, CA TỐI 19h–7h sáng hôm sau. Mỗi ca đúng MỘT Vua, giờ ngẫu nhiên trong 10 tiếng đầu của ca để Vua ngồi 2 tiếng không lấn sang ca sau */
export const khiKing = h => { const v = h + 7; if (h >= KHI_KING_2CA_H) { const o = h + 9 - KHI_KING_CA0, k = Math.floor(o / KHI_KING_CA_LEN); return o - k * KHI_KING_CA_LEN === khiHash(k, 9) % (KHI_KING_CA_LEN - KHI_KING_MS / HOUR); } if (h >= KHI_KING_NIGHT_H && v % 24 < KHI_KING_EVERY) return false; return v % KHI_KING_EVERY === khiHash(Math.floor(v / KHI_KING_EVERY), 9) % KHI_KING_EVERY; };
export const khiKingDay = now => Math.floor((now + (9 - KHI_KING_CA0) * HOUR) / (24 * HOUR));   /* 21/12/2026 20:15 JST: "ngày" của Vua tính từ 7h sáng giờ Nhật (đầu ca sáng) tới 7h sáng hôm sau, để ca tối qua nửa đêm vẫn cùng ngày với ca sáng trước đó: mỗi người dâng 1 trong 2 Vua của ngày đó */
export const khiKingWait = (F, now) => { const k = Math.floor(+F.khv); return k > 0 && khiKingDay(now) - k < KHI_KING_GAP_D ? k + KHI_KING_GAP_D : 0; };   /* 21/12/2026: >0 = ngày VN (dayOf) được dâng Vua lại; 0 = được dâng */
export const khiDayName = d => { const t = new Date(d * 24 * HOUR); return t.getUTCDate() + '/' + (t.getUTCMonth() + 1); };   /* 19/12/2026 khuya (chủ web "Vua cũng giờ random"): mỗi khối 6 tiếng (0–5h, 6–11h, 12–17h, 18–23h giờ VN) có đúng MỘT giờ ngẫu nhiên là Vua */
export const KHI_KING_MS = 2 * HOUR;   /* 19/12/2026 khuya (chủ web "Vua ngồi 2 tiếng"): Vua ngồi KHI_KING_MS; trong lúc Vua ngồi, Thần Khỉ thường của các giờ trùng KHÔNG hiện */
export const khiAt = h => {
  const at = h * HOUR + (khiHash(h, 1) % (60 - KHI_MS / MIN)) * MIN, L = Object.keys(KHI_LOCS), kg = khiKing(h), b = khiBasket(h, kg);
  return { id: 'k' + h, h, at, end: at + (kg ? KHI_KING_MS : KHI_MS), loc: L[khiHash(h, 2) % L.length], want: kg ? Object.fromEntries(Object.entries(b).map(([k, q]) => [k, q * KHI_KING_X])) : b, king: kg, x: kg ? KHI_KING_X : 1 };
};
export function khiEvent(now) {
  const h = Math.floor(now / HOUR), live = e => ({ ...e, open: now >= e.at && now < e.end, left: Math.max(0, e.end - now) });
  for (let d = Math.ceil(KHI_KING_MS / HOUR); d >= 1; d--) { const e = khiAt(h - d); if (e.king && now < e.end) return live(e); }
  return live(khiAt(h));
}
export const khiValue = want => Object.entries(want).reduce((a, [k, q]) => a + q * ((THING[k] || {}).price || 0), 0);
/* điều ước: quà nền = KHI_XU × giá trị hàng dâng + 3–5 ⚡ phân siêu tốc; mỗi điều ước cộng thêm phần riêng */
export const KHI_XU = 2.5;
export const KHI_WISH = {
  giau: { e: '💰', n: 'Ước giàu sang', d: 'thêm xu: tổng cộng gấp 5 lần giá trị hàng dâng' },
  mua: { e: '🌾', n: 'Ước được mùa', d: '25 ⚡ phân siêu tốc (thay cho 3–5) và 10 🟤 phù sa' },
  hen: { e: '🍀', n: 'Ước may mắn', d: 'chắc chắn 1 thẻ ngẫu nhiên (🎴 x1,2 trái cây 30 phút, 🃏 x1,2 kinh nghiệm 30 phút hoặc 🎟️ x2 đơn hàng), 15% 📿 bùa giữ đất, 3% 💠 ngọc Thần Nông' }
};
/* 19/12/2026 khuya (chủ web): MỖI ĐIỀU ƯỚC CHỈ MỘT NGƯỜI mỗi lần ông hiện: người 1 chọn 1 trong 3, người 2 chọn 1 trong 2 còn lại, người 3 nhận điều ước cuối. taken = danh sách điều ước đã có người chọn (số người đã dâng = taken.length) */
export function khiGive(F, now, wish, taken, rnd = Math.random) {
  taken = Array.isArray(taken) ? taken : [];
  const ev = khiEvent(now); if (!ev.open) return no('Thần Khỉ đã bay đi rồi, đợi lần sau nhé.');
  if (!KHI_WISH[wish]) return no('Chọn một điều ước nhé.'); if ((F.lv || 1) < KHI_LV) return no(`Cần cấp ${KHI_LV} mới dâng quà cho Thần Khỉ được.`);
  { const j = jailNo(F, now); if (j) return no(j); }
  if (F.kh === ev.id) return no('Bạn đã dâng quà cho Thần Khỉ lần này rồi, đợi lần sau nhé.');
  if (!ev.king && khiToday(F, now) >= KHI_DAY_MAX) return no(`Hôm nay bạn đã gặp Thần Khỉ đủ ${KHI_DAY_MAX} lần rồi, mai gặp tiếp nhé (Vua Thần Khỉ tính riêng).`);
  if (ev.king) { const kw = khiKingWait(F, now); if (kw) return no(`Hôm nay bạn đã dâng quà Vua Thần Khỉ rồi, mỗi người mỗi ngày chỉ dâng Vua được một lần. Từ 7 giờ sáng (giờ Nhật) ngày ${khiDayName(kw)} mới gặp lại Vua nhé.`); }
  if (taken.length >= KHI_SLOTS) return no(`Thần Khỉ đã nhận quà của ${KHI_SLOTS} người đến sớm nhất rồi, đợi lần sau nhanh chân hơn nhé.`);
  if (!ev.king && khiWished(F, now).includes(wish)) return no(`Hôm nay bạn đã ước ${KHI_WISH[wish].e} ${KHI_WISH[wish].n} rồi. Mỗi ngày 3 lần gặp Thần Khỉ phải chọn 3 điều ước khác nhau, chọn điều ước khác nhé.`);
  if (taken.includes(wish)) return no(`Điều ước ${KHI_WISH[wish].e} ${KHI_WISH[wish].n} đã có người chọn rồi, chọn điều ước còn lại nhé.`);
  const lack = Object.entries(ev.want).filter(([k, q]) => (F.inv[k] || 0) < q).map(([k, q]) => `${q - (F.inv[k] || 0)} ${THING[k].e} ${THING[k].n}`);
  if (lack.length) return no('Còn thiếu: ' + lack.join(', ') + '.');
  for (const [k, q] of Object.entries(ev.want)) { F.inv[k] -= q; if (F.inv[k] <= 0) delete F.inv[k]; }
  const V = khiValue(ev.want), got = []; F.fz = F.fz || {}; F.kh = ev.id; if (ev.king) F.khv = khiKingDay(now); else F.khd = { d: dayOf(now), n: khiToday(F, now) + 1, w: [...khiWished(F, now), wish] };
  const G = ev.king ? KHI_KING_GIFT : 1; let xu = Math.round(V / (ev.x || 1) * (wish === 'giau' ? 5 : KHI_XU) * G); F.gold += xu; F.earn = (F.earn || 0) + xu; got.push(`${xu.toLocaleString('vi-VN')} xu`);
  const X = G, b0 = F.fz.boost || 0, bw = wish === 'mua' ? 25 * (X > 1 ? KHI_KING_MUA_X : 1) : (3 + Math.floor(rnd() * 3)) * X;   /* 20/12/2026 (chủ web "được mùa của vua thần khỉ nhiều phân quá giảm bớt"): Vua ước được mùa 250 → 100 bao phân (×4 thay ×10) */ F.fz.boost = Math.min(FERT_MAX, b0 + bw); got.push(`${bw} ⚡ phân siêu tốc${F.fz.boost - b0 < bw ? ` (kho phân đầy, vào được ${F.fz.boost - b0})` : ''}`);
  if (wish === 'mua') { F.inv[SOIL_KEY] = (F.inv[SOIL_KEY] || 0) + 10 * X; got.push(`${10 * X} 🟤 phù sa`); }
  if (wish === 'hen') { const cn = [0, 0, 0], ck = [X2S_KEY, X2XS_KEY, X2O_KEY]; for (let i = 0; i < X; i++) cn[Math.min(2, Math.floor(rnd() * 3))]++; ck.forEach((k, i) => { if (cn[i]) F.inv[k] = (F.inv[k] || 0) + cn[i]; }); got.push([cn[0] ? `${cn[0]} 🎴 thẻ x1,2 trái cây 30 phút` : '', cn[1] ? `${cn[1]} 🃏 thẻ x1,2 kinh nghiệm 30 phút` : '', cn[2] ? `${cn[2]} 🎟️ thẻ x2 đơn hàng` : ''].filter(Boolean).join(', '));   /* 20/12/2026 (chủ web "cho cái gì thì random"): mỗi thẻ ngẫu nhiên 1 trong 3 loại */ let bu = 0, ge = 0; for (let i = 0; i < X; i++) { if (rnd() < 0.15) bu++; if (rnd() < 0.03) ge++; } if (bu) { F.inv[ITEM_PFX + 'bua'] = (F.inv[ITEM_PFX + 'bua'] || 0) + bu; got.push(`${bu} 📿 bùa giữ đất`); } if (ge) { F.inv.gem = (F.inv.gem || 0) + ge; got.push(`${ge} 💠 ngọc Thần Nông`); } }
  const W = KHI_WISH[wish];
  return ok(`${ev.king ? '👑 Vua Thần Khỉ' : '🐒 Thần Khỉ'} nhận quà, gật gù rồi ban điều ước ${W.e} ${W.n}! Bạn nhận được: ${got.join(', ')}.`, { got, wish, ev });
}
/* ---- BẦU CUA CÁ CỌP 🎲 (21/12/2026, chủ web: gian Cờ bạc trong Chợ; "người chủ phòng mở phòng, người chơi khác vào đặt, mỗi ván đặt bao nhiêu do chủ phòng quyết định; chủ phòng không đủ tiền thì không cho bắt đầu", chọn mức "gấp 3"): một người mở SÒNG làm cái và đặt mức cược mỗi ván; người khác vào sòng chọn MỘT con (bầu, cua, tôm, cá, gà, cọp) là sẵn sàng, cược đúng mức đó bằng xu Nông Trại. Chủ sòng bấm Lắc: máy chủ lắc 3 xúc xắc; con của người chơi ra k viên (k ≥ 1) thì người đó ăn k lần mức cược của chủ sòng, không ra viên nào thì mất mức cược cho chủ sòng. Chủ sòng phải có ít nhất mức cược × số người sẵn sàng × BC_X (= 3, ván xấu nhất cả sòng cùng một con ra 3 viên) thì mới lắc được. Lắc và trả tiền làm một lần trên máy chủ nên không ai quỵt được. Dữ liệu công khai farm/bc/<mã chủ sòng> = { h, hn, bet, t, k: số ván, p: { mã: { n, s: con 0–5, r: 1 sẵn sàng } }, l: { d: '035', t, r: { mã: lời/lỗ } } }. Sòng không ai đụng tới BC_IDLE thì tự đóng. ---- */
export const BC_SYM = [['🎃', 'Bầu'], ['🦀', 'Cua'], ['🦐', 'Tôm'], ['🐟', 'Cá'], ['🐓', 'Gà'], ['🐯', 'Cọp']];
export const BC_MIN = 100, BC_MAX = 100000000, BC_MAXP = 10, BC_X = 3, BC_IDLE = 30 * 60000, BC_ROOMS = 30;
export const bcRoll = rnd => [0, 1, 2].map(() => Math.min(5, Math.floor(rnd() * 6)));
export const bcLive = (s, now) => !!(s && s.h && now - (+s.t || 0) < BC_IDLE);
/* 21/12/2026 (chủ web "được đặt nhiều con, tối đa 3 ô 1 lần", rồi "1 con có thể đặt 3 lần", chọn "tổng tối đa 3 lần/ván", "bấm lần 4 là bỏ đặt"): mỗi ván một người đặt TỔNG tối đa BC_PICK lần, mỗi lần = 1 mức cược, chia tuỳ ý (Cọp ×3, Cọp ×2 + Cá, 3 con khác nhau...). p.s = chuỗi số con, mỗi chữ một lần đặt ('555', '50'). Mỗi lần đặt tính riêng như luật một con (đặt Cọp ×3, ra 3 Cọp thì ăn 3 × 3 = 9 mức cược). Người chơi phải có mức cược × số lần đặt. Chủ sòng (chủ chọn "tính theo số lần đặt thật") phải có mức cược × tổng số tiền ăn NHIỀU NHẤT có thể của từng người (bcMaxWin: thử hết 216 cách ra của 3 xúc xắc) */
export const BC_PICK = 3;
export const bcPicks = v => { const a = Array.isArray(v) ? v.map(Number) : typeof v === 'number' ? [v] : String(v == null ? '' : v).split('').map(Number); return a.filter(x => Number.isInteger(x) && x >= 0 && x <= 5).slice(0, BC_PICK).sort((x, y) => x - y); };
export const bcReady = s => Object.entries((s && s.p) || {}).filter(([, p]) => p && p.r && bcPicks(p.s).length).map(([id, p]) => [id, bcPicks(p.s)]);
export const bcNet1 = (bet, s, dice) => { const k = dice.filter(d => d === s).length; return k ? bet * k : -bet; };
export const bcNet = (bet, ss, dice) => bcPicks(ss).reduce((t, s) => t + bcNet1(bet, s, dice), 0);   /* ss: một con hoặc danh sách lần đặt (có thể trùng con) */
const BC_ALL = []; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) BC_ALL.push([a, b, c]);
export const bcMaxWin = ss => bcPicks(ss).length ? Math.max(0, ...BC_ALL.map(d => bcNet(1, ss, d))) : 0;   /* số lần mức cược chủ sòng phải trả nhiều nhất cho một người */
/* 21/12/2026 22:50 (chủ web "số lần được đặt dựa vào tài khoản của chủ phòng... tính số lần theo số tiền tối đa mà chủ ván có thể chung"): tiền chung cần = mức cược × số tiền chủ sòng phải chung NHIỀU NHẤT cho CẢ SÒNG (thử hết 216 cách ra, đã trừ tiền người thua). Đặt rải nhiều con thì cần ít, cả sòng dồn một con thì cần nhiều */
export const bcRisk = list => list.length ? Math.max(0, ...BC_ALL.map(d => list.reduce((t, ss) => t + bcNet(1, ss, d), 0))) : 0;
export const bcNeedP = (bet, list) => Math.max(0, Math.floor(+bet || 0)) * bcRisk(list);   /* list: danh sách lần đặt của từng người */
export const BC_WAIT = 3000;   /* 21/12/2026 (chủ web "mỗi khi có người đặt thêm thì chủ phòng mở kết quả sẽ đếm ngược 3s, có người đặt 3s đếm lại từ đầu"): farm/bc/<chủ>.lb = lúc đặt/bỏ gần nhất */
export const bcNeed = (bet, n) => Math.max(0, Math.floor(+bet || 0)) * n * BC_X;   /* mức tối thiểu khi mở sòng (1 người đặt 1 lần) */
export const bcPickTxt = ss => { const c = {}; for (const i of bcPicks(ss)) c[i] = (c[i] || 0) + 1; return Object.entries(c).map(([i, n]) => BC_SYM[i][0] + ' ' + BC_SYM[i][1] + (n > 1 ? ' ×' + n : '')).join(', '); };
export const bcDice = d => String(d || '').split('').map(x => (BC_SYM[+x] || ['?'])[0]).join(' ');
/* ---- XÌ DÁCH 🃏 (21/12/2026, chủ web "làm thêm sòng xì dách"; chủ chọn: bài đặc biệt ăn gấp 2, cả con lẫn cái đủ 16 mới được dằn, cùng quắc thì hoà, đến lượt 30 giây không bấm thì tự dằn). Chủ sòng làm cái, đặt mức cược; người chơi vào sòng bấm sẵn sàng; chủ sòng chia bài (máy chủ xáo bộ 52 lá, chia mỗi người 2 lá, bài của ai người đó xem, nằm ở sv/xd chỉ máy chủ đọc). Điểm: 2–10 theo số, J Q K = 10, A = 11 hoặc 10 khi có 2 lá, 10 hoặc 1 khi có 3 lá, 1 khi có 4–5 lá (tự chọn cách có lợi nhất). Bài đặc biệt: XÌ BÀN (2 lá A) > XÌ DÁCH (A + 10/J/Q/K) > NGŨ LINH (5 lá không quá 21). Chia xong ai có Xì bàn/Xì dách là lật ngay. Lần lượt từng người Rút/Dằn (tối đa 5 lá), cuối cùng tới cái. Dưới 16 điểm mà dằn là NON, quá 21 là QUẮC; non và quắc đều là bài hỏng. So từng người với cái: hai bên cùng hỏng thì hoà; một bên hỏng thì bên kia thắng; cùng ngũ linh thì ít điểm hơn thắng; ngũ linh thắng bài thường; bài thường thì nhiều điểm hơn thắng, bằng điểm hoà. Thắng bằng bài đặc biệt (xì bàn, xì dách, ngũ linh) ăn gấp 2, thắng thường ăn bằng mức cược (áp cho cả cái lẫn con). Vì thua tối đa gấp 2: con phải có ≥ 2 × mức cược mới vào, cái phải có ≥ 2 × mức cược × số người mới chia; lúc chia máy chủ giữ trước phần đó của cả hai bên, xong ván trả lại kèm tiền ăn thua, không ai quỵt được. ---- */
export const XD_MIN = 100, XD_MAX = 100000000, XD_MAXP = 8, XD_X = 2, XD_AGE = 16, XD_TURN = 30000, XD_IDLE = 30 * 60000, XD_ROOMS = 30;
export const XD_RANK = 'A23456789TJQK', XD_SUIT = ['♠', '♥', '♦', '♣'];
export const xdDeck = rnd => { const d = []; for (const r of XD_RANK) for (const s of XD_SUIT) d.push(r + s); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
export const xdCards = h => (Array.isArray(h) ? h : String(h || '').split(',')).filter(Boolean);
export const xdCardTxt = c => (c[0] === 'T' ? '10' : c[0]) + c.slice(1);
export function xdScore(h) {
  const cs = xdCards(h), n = cs.length, ten = r => 'TJQK'.includes(r);
  if (n === 2 && cs[0][0] === 'A' && cs[1][0] === 'A') return { pts: 21, n, k: 'xb' };
  if (n === 2 && cs.some(c => c[0] === 'A') && cs.some(c => ten(c[0]))) return { pts: 21, n, k: 'xd' };
  let base = 0, aces = 0; for (const c of cs) { if (c[0] === 'A') aces++; else base += ten(c[0]) ? 10 : +c[0]; }
  const opt = n <= 2 ? [11, 10] : n === 3 ? [10, 1] : [1];
  let best = null; const go = (i, s) => { if (i === aces) { if (best === null || (s <= 21 && (best > 21 || s > best)) || (s > 21 && best > 21 && s < best)) best = s; return; } for (const v of opt) go(i + 1, s + v); }; go(0, base);
  const pts = best;
  return { pts, n, k: pts > 21 ? 'qu' : n >= 5 ? 'nl' : 'ok' };
}
export const XD_KIND = { xb: 'Xì bàn', xd: 'Xì dách', nl: 'Ngũ linh', qu: 'Quắc', non: 'Non', ok: '' };
export const xdFinal = (h, age = XD_AGE) => { const s = xdScore(h); if (s.k === 'ok' && s.pts < age) s.k = 'non'; return s; };
/* kết quả của CON so với CÁI: +2/+1 con ăn, 0 hoà, −1/−2 con mất (gấp 2 khi bên thắng có bài đặc biệt) */
export function xdVs(p, d) {
  const sp = { xb: 3, xd: 2 }; if (sp[p.k] || sp[d.k]) { const a = sp[p.k] || 0, b = sp[d.k] || 0; return a > b ? 2 : a < b ? -2 : 0; }
  const bad = k => k === 'qu' || k === 'non', pb = bad(p.k), db = bad(d.k);
  if (pb && db) return 0; if (pb) return d.k === 'nl' ? -2 : -1; if (db) return p.k === 'nl' ? 2 : 1;
  if (p.k === 'nl' && d.k === 'nl') return p.pts < d.pts ? 2 : p.pts > d.pts ? -2 : 0; if (p.k === 'nl') return 2; if (d.k === 'nl') return -2;
  return p.pts > d.pts ? 1 : p.pts < d.pts ? -1 : 0;
}
export const xdLive = (s, now) => !!(s && s.h && (s.g || now - (+s.t || 0) < XD_IDLE));
export const xdReady = s => Object.entries((s && s.p) || {}).filter(([, p]) => p && p.r).map(([id]) => id);
export const xdNeed = (bet, n) => Math.max(0, Math.floor(+bet || 0)) * n * XD_X;

/* ---- TẾT ĐINH MÙI 2027 🧧 (22/12/2026, chủ web "nghĩ ra event gì cho Tết", chọn: Ông Táo + Táo quân báo cáo, Cây Tết + Mâm ngũ quả, Xông đất + giao thừa + Thần Tài;
   "nay làm xong thì mở event luôn"; cá chép "1 con free + mua thêm", "giá tăng dần, không giới hạn"; mâm "điểm xếp hạng + quà cuối dịp" (danh hiệu, hạt hiếm, ô đất cấp 5/4/3);
   xông đất "cả hai cùng nhận quà"; Thần Tài "50% trong 3h"). Lịch: mùng 1 = 6/2/2027 (giao thừa tối 5/2, tháng Chạp thiếu), 23 tháng Chạp = 30/1/2027, mùng 10 = 15/2/2027. Mọi mốc theo giờ VN (UTC+7). */
/* 22/12/2026 (chủ web "event có thể bật tắt nha, để năm sau dùng lại"): lịch không cố định trong code nữa. Cấu hình chung farm/ev/tet = { on: 1|0, m1: 'YYYY-MM-DD' (mùng 1 Tết), t23: 'YYYY-MM-DD' (23 tháng Chạp) }
   do chủ web bật/tắt ở trang 🧧 Tết (adm 'tet'). Server đọc mỗi thao tác, trình duyệt nghe đường dẫn này; setTet() tính lại mọi mốc. Chưa có cấu hình hoặc on = 0 thì event tắt hẳn.
   Dữ liệu người chơi F.tet ghi kèm năm (y): sang năm khác tự làm lại từ đầu (điểm, lộc xuân, cá chép, xông đất). */
export const TET_TT_X = 2;   /* 22/12/2026 (chủ web "ngày vía Thần Tài là 1-1, cả ngày đó bán nông sản x2 giá"): cả ngày Thần Tài, bán nông sản cho thị trấn x2 */
export let TET_TITLE = '', TET_ID = '', TET_ON = 0, TET_Y = 0, TET_NAME = '', TET_M1 = '', TET_T23 = '', TET_END = 0, TET_TAO0 = 0, TET_TAO1 = 0, TET_GT = 0, TET_XD1 = 0, TET_TT0 = 0, TET_TT1 = 0;
const tetDay = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) - 7 * HOUR : NaN; };   // 0h giờ VN của ngày đó
export const canChi = y => ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'][((y % 10) + 10) % 10] + ' ' + ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'][((y % 12) + 12) % 12];
/* 22/12/2026 (chủ web "sửa ngày cho đúng với hôm nay", "event diễn ra trong 2 tuần nay"): lịch tự đặt được, không buộc theo Tết âm: m1 = ngày xông đất, t23 = ngày thả cá, tt = ngày Thần Tài, end = ngày cuối, name = tên event.
   Bỏ trống end/tt/name thì theo kiểu Tết âm như cũ (kết thúc mùng 10, tên can chi). Dữ liệu người chơi ghi theo mã event (ngày m1) nên đợt sau tự làm lại từ đầu. */
const tetPlan = c => { const m1 = tetDay(c && c.m1), t23 = tetDay(c && c.t23), end = c && c.end ? tetDay(c.end) : m1 + 9 * 24 * HOUR, tt = c && c.tt ? tetDay(c.tt) : end, xd = c && c.xd ? tetDay(c.xd) : m1; return { m1, t23, end, tt, xd }; };   // xd = ngày xông đất cuối (22/12/2026: chủ web "xông đất từ 1-1 đến 3-1")
export function tetCheck(c) {
  const { m1, t23, end, tt, xd } = tetPlan(c); if (![m1, t23, end, tt, xd].every(x => x > 0)) return 'Ngày chưa đúng dạng năm-tháng-ngày.';
  if (t23 >= m1 || m1 - t23 > 10 * 24 * HOUR) return 'Ngày thả cá phải trước ngày xông đất từ 1 đến 10 ngày.';
  if (xd < m1 || xd > end) return 'Ngày xông đất cuối phải từ ngày xông đất đầu tới ngày kết thúc.';
  if (m1 > end || tt > end || tt < t23 || end - t23 > 60 * 24 * HOUR) return 'Ngày xông đất và Thần Tài phải trước ngày kết thúc (event không quá 60 ngày).'; return '';
}
/* 22/12/2026 (chủ web "mở hết event cho a thử trước, a duyệt cái nào thì bật cho mọi người"): khi bật thật (on = 1) chỉ các phần có trong c.p mới mở cho cả làng; chạy thử thì chủ web thấy hết.
   c.p = chuỗi các mã cách nhau dấu phẩy; không có c.p = mở hết. */
export const TET_PARTS = { mam: '🍊 Cây Tết + Mâm ngũ quả + Xếp hạng', ca: '🐟 Thả cá chép', xong: '🚪 Xông đất', tt: '💰 Vía Thần Tài' };
export let TET_P = {};
export const tetPart = (k, F) => tetTest(F) || (TET_ON === 1 && !!TET_P[k]);
export function setTet(c) {
  const ok = c && typeof c === 'object' && !tetCheck(c), P = ok ? tetPlan(c) : { m1: 0, t23: 0, end: 0, tt: 0 }, m1 = P.m1, t23 = P.t23, name = ok ? String(c.name || '').replace(/[<>&"'`]/g, '').trim().slice(0, 30) : '';
  TET_ON = ok && (+c.on === 1 || +c.on === 2) ? +c.on : 0; TET_P = Object.fromEntries((typeof (c && c.p) === 'string' ? c.p.split(',') : Object.keys(TET_PARTS)).filter(k => Object.hasOwn(TET_PARTS, k)).map(k => [k, 1])); TET_M1 = ok ? c.m1 : ''; TET_T23 = ok ? c.t23 : ''; TET_Y = ok ? +c.m1.slice(0, 4) : 0; TET_NAME = ok ? (name ? name.replace(/^Hội /, '') : canChi(TET_Y)) : ''; TET_TITLE = ok ? (name || `Tết ${canChi(TET_Y)} ${TET_Y}`) : ''; TET_ID = TET_M1;
  TET_GT = m1; TET_XD1 = m1 ? P.xd + 24 * HOUR : 0; TET_END = m1 ? P.end + 24 * HOUR : 0; TET_TAO0 = t23; TET_TAO1 = t23 ? t23 + 24 * HOUR : 0; TET_TT0 = m1 ? P.tt : 0; TET_TT1 = TET_TT0 ? TET_TT0 + 24 * HOUR : 0;
}
export const tetDateTxt = ms => { const d = new Date(ms + 7 * HOUR); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`; };
/* 22/12/2026 (chủ web "cho a xem rảnh test luôn"): chế độ CHẠY THỬ on = 2: chỉ vườn có F.tth (server đặt cho chủ web) thấy event, và mở hết các mốc ngay (khỏi chờ tới ngày). Người khác như đang tắt.
   Dữ liệu chạy thử ghi F.tet.t = 1 nên khi bật thật tự làm lại từ đầu. */
export const tetTest = F => TET_ON === 2 && !!(F && F.tth);
export const tetLive = F => TET_ON === 1 || tetTest(F);
export const tetOpen = (now, F) => tetTest(F) || (TET_ON === 1 && !!TET_P.mam && now < TET_END);
export const taoOpen = (now, F) => tetTest(F) || (TET_ON === 1 && !!TET_P.ca && now >= TET_TAO0 && now < TET_TAO1);
export const taoSeen = (now, F) => tetTest(F) || (TET_ON === 1 && !!TET_P.ca && now >= TET_TAO0 && now < TET_END);   // báo cáo Táo quân xem được từ 23 tháng Chạp tới hết dịp
export const xongOpen = (now, F) => tetTest(F) || (TET_ON === 1 && !!TET_P.xong && now >= TET_GT && now < TET_XD1);
export const thanTai = (now, F) => now != null && (tetTest(F) || (TET_ON === 1 && !!TET_P.tt && now >= TET_TT0 && now < TET_TT1));
const tetSame = (F, test) => !!(F && F.tet && F.tet.y === TET_ID && TET_ID && !!F.tet.t === test);
export const tetMine = F => (tetSame(F, tetTest(F)) ? F.tet : {});   // dữ liệu Tết của năm đang chạy
export const sellMul = (c, now, F) => (thanTai(now, F) && CROPS[c] ? TET_TT_X : 1);
export const TET_CROPS = Object.keys(CROPS).filter(k => CROPS[k].tet);
export const TET_START_SEEDS = 5, TET_MAM_SKIP = 500, TET_FISH0 = 1000, TET_XONG_MAX = 3, TET_XONG_LV = 5;
const tetOf = (F, test = tetTest(F)) => { if (!tetSame(F, test)) F.tet = { y: TET_ID, ...(test ? { t: 1 } : {}) }; return F.tet; };
/* hộp lộc (cá chép, xông đất) */
export const CA_THE_TU = 4;   /* 22/12/2026 (chủ web "giảm thẻ xuống, lần 5 trở lên mới ra thẻ"): thả cá từ con thứ 5 (n = 4) mới ra thẻ */
export function tetLoc(F, rnd = Math.random, noThe = false) {
  const r = rnd();
  if (r < 0.35) { const k = TET_CROPS[Math.floor(rnd() * TET_CROPS.length) % TET_CROPS.length]; F.inv[k] = (F.inv[k] || 0) + 3; return `3 ${CROPS[k].e} ${CROPS[k].n}`; }
  if (r < 0.55) { const k = giveRareSeed(F, rnd); return `1 hạt hiếm ${CROPS[k].e} ${CROPS[k].n} ✨`; }
  if (r < 0.75) { F.inv[SOIL_KEY] = (F.inv[SOIL_KEY] || 0) + 2; return '2 🟤 Phù sa'; }
  if (r < 0.97 || noThe) { const g = 1000 + 100 * (F.lv || 1); F.gold += g; clampGold(F); return `${g} xu`; }
  F.inv[X2_KEY] = (F.inv[X2_KEY] || 0) + 1; return `1 ${THING[X2_KEY].e} ${THING[X2_KEY].n}`;
}
/* MÂM NGŨ QUẢ: mỗi mâm đòi 5 loại khác nhau (2 cây Tết + 3 cây thường đủ cấp; thiếu cây thường thì bù cây Tết); dâng đủ thì cộng điểm, mâm mới hiện ngay */
export const tetPts = m => Math.max(1, Math.round(Object.entries(m || {}).reduce((a, [k, q]) => a + (CROPS[k] ? q * CROPS[k].price * (CROPS[k].tet ? 2 : 1) : 0), 0) / 10));
export function tetNewMam(F, rnd = Math.random) {
  /* 22/12/2026 (chủ web "3 cây hoa mai, hoa đào và cây quất thì bắt buộc có số lượng random, còn mấy cây khác là random"): mâm nào cũng đủ 3 cây sự kiện + 2 cây thường bất kỳ đủ cấp; số lượng mỗi loại ngẫu nhiên từ 1 đến 3 lần sản lượng một ô */
  const nor = Object.keys(CROPS).filter(k => !CROPS[k].tet && !CROPS[k].side && CROPS[k].lv <= (F.lv || 1));
  for (let j = nor.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)); [nor[j], nor[k]] = [nor[k], nor[j]]; }
  const m = {}; for (const k of [...TET_CROPS, ...nor.slice(0, 2)]) m[k] = CROPS[k].y + Math.floor(rnd() * (CROPS[k].y * 2 + 1)); tetOf(F).m = m; return m;
}
export function tetJoin(F, now, rnd = Math.random) {
  if (!tetOpen(now, F)) return no('Dịp Tết đã kết thúc.'); const T = tetOf(F); if (T.s) return no('Bạn đã nhận lộc xuân rồi.');
  T.s = 1; for (const k of TET_CROPS) F.inv[k] = (F.inv[k] || 0) + TET_START_SEEDS; if (!T.m) tetNewMam(F, rnd);
  return ok(`🧧 Nhận lộc xuân: ${TET_CROPS.map(k => TET_START_SEEDS + ' ' + CROPS[k].e + ' ' + CROPS[k].n).join(', ')}. Đem trồng để có thêm cây Tết dâng mâm ngũ quả nhé!`);
}
export function tetOffer(F, now, rnd = Math.random) {
  if (!tetOpen(now, F)) return no('Dịp Tết đã kết thúc, không dâng mâm được nữa.'); const T = tetOf(F); if (!T.m) tetNewMam(F, rnd);
  const miss = Object.entries(T.m).filter(([k, q]) => (F.inv[k] || 0) < q); if (miss.length) return no('Còn thiếu: ' + miss.map(([k, q]) => `${q - (F.inv[k] || 0)} ${CROPS[k].e} ${CROPS[k].n}`).join(', ') + '.');
  for (const [k, q] of Object.entries(T.m)) { F.inv[k] -= q; if (F.inv[k] <= 0) delete F.inv[k]; }
  const pts = tetPts(T.m); T.p = (Math.floor(+T.p) || 0) + pts; T.n = (Math.floor(+T.n) || 0) + 1; tetNewMam(F, rnd);
  return ok(`🍊 Dâng mâm ngũ quả thứ ${T.n}: +${fm0(pts)} điểm Tết (tổng ${fm0(T.p)}). Mâm mới đã bày, gom tiếp nhé!`, { pts });
}
export function tetSkip(F, now, rnd = Math.random) {
  if (!tetOpen(now, F)) return no('Dịp Tết đã kết thúc.'); if (F.gold < TET_MAM_SKIP) return no(`Đổi mâm tốn ${TET_MAM_SKIP} xu, bạn chưa đủ.`);
  F.gold -= TET_MAM_SKIP; tetNewMam(F, rnd); return ok(`Đổi mâm khác: −${TET_MAM_SKIP} xu.`);
}
/* ÔNG TÁO CHẦU TRỜI: con cá chép đầu tiên miễn phí, con sau giá gấp đôi con trước (1.000, 2.000, 4.000…), không giới hạn; mỗi con = 1 hộp lộc */
/* 22/12/2026 (chủ web "giảm giá 10 lượt thả cá, max 100k thôi, lần 10 trở đi vẫn 100k, quà cũng giảm theo"): bảng giá cố định, con đầu miễn phí */
export const TET_FISH_GIA = [0, 1000, 2000, 3000, 5000, 8000, 12000, 20000, 30000, 50000], TET_FISH_TOP = TET_FISH_GIA.length - 1;
export const tetFishCost = n => TET_FISH_GIA[Math.max(0, Math.min(TET_FISH_TOP, Math.floor(+n) || 0))];
/* 22/12/2026 (chủ web "tốn xu càng cao quà càng cao đi, random"): con cá trả xu (từ con thứ 2) mở HỘP THEO GIÁ; con đầu miễn phí vẫn hộp thường (tetLoc).
   n = số thứ tự tính từ 0, cost = giá con đó. Trung bình phần quy ra xu (xu + trái) khoảng một nửa giá cá nên không đẻ ra tiền; phần còn lại là hạt hiếm, phù sa, thẻ, nâng đất. */
export const caJackpot = n => Math.max(0.005, 0.04 * tetFishCost(n) / 100000);   // theo giá: con 50.000 là 2%   // tỉ lệ nâng 1 ô đất thêm 1 cấp
export function tetLocCa(F, n, cost, rnd = Math.random, ep = false) {
  if (n <= 0 || cost <= 0) return tetLoc(F, rnd, true);
  if (ep) { F.gold += cost * 5; clampGold(F); return `💥 NỔ HŨ: ${fm0(cost * 5)} xu (gấp 5 giá cá)`; }
  const r = rnd(), dat = caJackpot(n);
  if (r < dat) {   // trúng lớn: nâng ô thấp cấp nhất thêm 1 cấp; đã kịch cấp hết thì đổi ra xu
    F.dl = F.dl || {}; let j = -1; for (let i = 0; i < F.n; i++) if (soilLv(F, i) < SOIL_MAX && (j < 0 || soilLv(F, i) < soilLv(F, j))) j = i;
    if (j >= 0) { F.dl[j] = soilLv(F, j) + 1; return `🌟 TRÚNG LỚN: ô đất số ${j + 1} được nâng lên cấp ${F.dl[j]}!`; }
    F.gold += cost * 3; clampGold(F); return `🌟 TRÚNG LỚN: ${fm0(cost * 3)} xu`;
  }
  if (r < dat + 0.03) { F.gold += cost * 5; clampGold(F); return `💥 NỔ HŨ: ${fm0(cost * 5)} xu (gấp 5 giá cá)`; }
  const p = (r - dat - 0.03) / (1 - dat - 0.03);   // phần còn lại chia theo tỉ lệ
  if (p < 0.35) { const k = TET_CROPS[Math.floor(rnd() * TET_CROPS.length) % TET_CROPS.length], q = Math.max(3, Math.round(cost * 0.45 / CROPS[k].price)); F.inv[k] = (F.inv[k] || 0) + q; return `${fm0(q)} ${CROPS[k].e} ${CROPS[k].n}`; }
  if (p < 0.55) { const q = Math.max(1, Math.min(50, Math.round(cost / 2000))), got = {}; for (let i = 0; i < q; i++) { const k = giveRareSeed(F, rnd); got[k] = (got[k] || 0) + 1; } return `${q} hạt hiếm (${Object.entries(got).map(([k, v]) => v + ' ' + CROPS[k].e + ' ' + CROPS[k].n).join(', ')}) ✨`; }
  if (p < 0.72) { const q = Math.max(1, Math.min(200, Math.round(cost / 1000)));   /* 22/12/2026 (chủ web "phù sa ít lại đi") */ F.inv[SOIL_KEY] = (F.inv[SOIL_KEY] || 0) + q; return `${q} 🟤 Phù sa`; }
  if (p < 0.97 || n < CA_THE_TU) { const g = Math.round(cost * (0.3 + rnd() * 1.2)); F.gold += g; clampGold(F); return `${fm0(g)} xu`; }
  const q = Math.max(1, Math.min(30, Math.round(cost / 10000))); F.inv[X2_KEY] = (F.inv[X2_KEY] || 0) + q; return `${q} ${THING[X2_KEY].e} ${THING[X2_KEY].n}`;
}
/* 22/12/2026 (chủ web "bùa đập ô đất thả cá cho đi" … "bùa 6 8% bùa 3 15%", +10% 5%; chọn "con 50k, cá rẻ ít hơn"): ngoài hộp lộc, mỗi con cá có thể KÈM bùa may mắn (mỗi loại tối đa 1 lá).
   Con đắt nhất (50.000): +3% 70%, +6% 36%, +10% 12%. Con rẻ hơn giảm theo đúng tỉ lệ giá; con miễn phí tính như con 1.000.
   Bùa này không bán lại cho cửa hàng được (tránh đổi cá rẻ ra xu). */
export const CA_BUA_TL = { may1: 0.85, may2: 0.45, may3: 0.15 };   /* 27/12 chủ web "tăng tỉ lệ rớt đồ của thả cá" */   // 22/12/2026 (chủ web "bùa 10 tỉ lệ thấp lại phân nửa")   // 22/12/2026 (chủ web "tăng tỉ lệ lên tí đi")
export const caBuaHeSo = n => Math.max(TET_FISH_GIA[1], tetFishCost(n)) / TET_FISH_GIA[TET_FISH_TOP];
export function caBua(F, n, rnd = Math.random, chac10 = false) {
  const h = caBuaHeSo(n), got = [];   /* 22/12/2026 (chủ web "tăng tỉ lệ rớt bùa lên gấp 2 lần"): gấp đôi là quá 100% nên mỗi loại quay riêng, một con cá có thể ra hơn 1 lá */
  for (const [k, w] of Object.entries(CA_BUA_TL)) if (rnd() < w * h || (chac10 && k === 'may3')) { F.inv[ITEM_PFX + k] = (F.inv[ITEM_PFX + k] || 0) + 1; got.push(`1 ${ITEMS[k].e} ${ITEMS[k].n}`); }
  return got.join(', ');
}
/* 26/12/2026 (chủ web "thêm quà cho event thả cá: các loại phân, trái cây các kiểu cho sinh động"): con nào cũng kèm thêm phân và trái cây, ngoài hộp lộc và bùa.
   Trái cây thêm trị giá khoảng 15% giá cá (con miễn phí 60 xu); phân: con miễn phí 2 bao, con trả xu 1 bao mỗi 2.500 xu (tối đa 20). Phân không bán lại được. */
export const CA_TRAI = ['strawberry', 'bellpepper', 'grape', 'orange', 'blueberry'], CA_PHAN = ['fert', 'speed', 'speed2', 'boost'], CA_SO = 40;
export function caKem(F, n, cost, rnd = Math.random) {
  const got = [], tra = n > 0 && cost > 0, boc = (ds, k) => { const a = ds.slice(), o = []; while (o.length < k && a.length) o.push(a.splice(Math.floor(rnd() * a.length) % a.length, 1)[0]); return o; };
  const val = tra ? Math.max(60, cost * 0.15) : 60, trai = boc(CA_TRAI.filter(k => CROPS[k].price <= val * 0.65), 3);   // quả đắt chỉ rơi ở cá đắt, cá rẻ khỏi lời quá tay
  for (const k of trai) { const q = Math.max(1, Math.round(val / trai.length / CROPS[k].price)); F.inv[k] = (F.inv[k] || 0) + q; got.push(`${fm0(q)} ${CROPS[k].e} ${CROPS[k].n}`); }
  const bao = tra ? Math.max(1, Math.min(20, Math.round(cost / 2500))) : 2, loai = CA_PHAN.filter(k => (F.lv || 1) >= FERT[k].lv), chon = boc(loai, Math.min(3, bao)); F.fz = F.fz || {};
  let day = 0;
  chon.forEach((k, i) => { const q = Math.floor(bao / chon.length) + (i < bao % chon.length ? 1 : 0), them = Math.max(0, Math.min(q, FERT_MAX - (F.fz[k] || 0))); day += q - them; if (them) { F.fz[k] = (F.fz[k] || 0) + them; got.push(`${them} ${FERT[k].e} ${FERT[k].n}`); } });
  return got.join(', ') + (day ? ` (kho phân đầy, bỏ ${day} bao)` : '');
}
export function tetFish(F, now, rnd = Math.random) {
  if (!taoOpen(now, F)) return no(`Chỉ thả cá chép trong ngày thả cá${TET_TAO0 ? ` (${tetDateTxt(TET_TAO0)}, giờ VN)` : ''}.`); const T = tetOf(F), n = Math.floor(+T.c) || 0, cost = tetFishCost(n);
  if (F.gold < cost) return no(`Con cá chép thứ ${n + 1} giá ${fm0(cost)} xu, bạn chưa đủ.`);
  F.gold -= cost; T.c = n + 1;
  /* 22/12/2026 (chủ web "bảo đảm 1 người chơi từ thả lần 1 tới lần 5 có nổ hũ 1 lần"): chưa nổ lần nào thì trong con 2–5 chắc chắn có 1 con nổ, rơi ngẫu nhiên đều (con 1 miễn phí nên không tính được gấp 5) */
  const ep = !T.h && n >= 1 && n <= 4 && rnd() < 1 / (5 - n), got = tetLocCa(F, n, cost, rnd, ep);
  /* 22/12/2026 (chủ web "3 lần đầu thả cá 50k phải có 1 lần được bùa 10%"): 3 con giá cao nhất đầu tiên chắc chắn có ít nhất 1 lá +10%, rơi ngẫu nhiên đều. T.k = số con 50k đã thả, T.u = đã ra +10% */
  const top = n >= TET_FISH_TOP, k50 = Math.floor(+T.k) || 0, bua = caBua(F, n, rnd, top && !T.u && k50 < 3 && rnd() < 1 / (3 - k50));
  if (top) { T.k = k50 + 1; if (bua.includes(ITEMS.may3.n)) T.u = 1; }
  if (got.startsWith('💥')) T.h = 1;
  const kem = caKem(F, n, cost, rnd);
  F.caLs = [{ t: now, n: T.c, c: cost, q: `${got}${bua ? `, ${bua}` : ''}, ${kem}` }, ...(Array.isArray(F.caLs) ? F.caLs : [])].slice(0, CA_SO);   // sổ quà thả cá, người chơi xem lại được
  /* 22/12/2026 (chủ web "trúng phần thưởng lớn sẽ đăng lên tin làng"): trúng lớn, nổ hũ từ 100.000 xu, bùa +10%. Đang chạy thử thì không đăng (người khác chưa thấy event). */
  const to = []; if (got.startsWith('🌟') || (got.startsWith('💥') && cost * 5 >= 100000)) to.push(got.replace(/^\S+ /, '')); if (bua.includes(ITEMS.may3.n)) to.push(`${ITEMS.may3.e} ${ITEMS.may3.n}`);
  const tin = TET_ON === 1 && to.length ? { news: [`🐟 ${F.name} thả cá chép trúng ${to.join(' và ')}!`] } : {};
  return ok(`🐟 Thả con cá chép thứ ${T.c}${cost ? ` (${fm0(cost)} xu)` : ' (miễn phí)'}. Ông Táo ban lộc: ${got}.${bua ? ` Kèm theo ${bua}!` : ''} Quà thêm: ${kem}. Con tiếp theo giá ${fm0(tetFishCost(T.c))} xu.`, tin);
}
/* XÔNG ĐẤT mùng 1: người đầu tiên ghé vườn (từ cấp TET_XONG_LV, cả hai bên) → cả hai cùng nhận 1 hộp lộc; mỗi người xông tối đa TET_XONG_MAX vườn */
export function tetXong(M, V, mid, now, rnd = Math.random) {
  if (!xongOpen(now, M)) return no(`Chỉ xông đất trong ngày xông đất${TET_GT ? ` (${tetDateTxt(TET_GT)}, giờ VN)` : ''}.`); if (tetTest(M)) {   /* 22/12/2026 (chủ web "đảm bảo chỉ mình a thấy"): xông thử KHÔNG đụng tới vườn kia (không quà, không nhật ký) */
    const T = tetOf(M); if ((Math.floor(+T.x) || 0) >= TET_XONG_MAX) return no(`Bạn đã xông đất đủ ${TET_XONG_MAX} vườn.`); T.x = (Math.floor(+T.x) || 0) + 1;
    return ok(`🧪 Xông thử vườn ${V.name || ''}: bạn được lộc ${tetLoc(M, rnd)}. Vườn kia không bị gì (khi bật thật thì cả hai cùng được).`);
  }
  const A = tetOf(M), B = tetOf(V);
  if ((M.lv || 1) < TET_XONG_LV || (V.lv || 1) < TET_XONG_LV) return no(`Xông đất cần cả hai vườn từ cấp ${TET_XONG_LV}.`);
  if (B.g) return no(`Vườn ${V.name || ''} đã có ${B.g.n || 'người'} xông đất rồi.`); if ((Math.floor(+A.x) || 0) >= TET_XONG_MAX) return no(`Bạn đã xông đất đủ ${TET_XONG_MAX} vườn.`);
  A.x = (Math.floor(+A.x) || 0) + 1; B.g = { i: mid, n: String(M.name || '?').slice(0, 24), t: now }; const a = tetLoc(M, rnd), b = tetLoc(V, rnd);
  return ok(`🚪🧧 Bạn là người xông đất vườn ${V.name || ''}! Bạn được lộc: ${a}. Chủ vườn cũng được lộc: ${b}.`, { vm: `🚪🧧 ${M.name || 'Một người'} xông đất vườn bạn đầu năm! Bạn được lộc: ${b}.` });
}
/* TÁO QUÂN BÁO CÁO: tổng kết năm của một vườn từ số liệu game đang có */
export function tetReport(F) {
  const L = F.log || {}, me = Object.values(L).filter(e => e && e.k), stolen = me.filter(e => /steal/.test(e.k)).length, rs = F.rs || {};
  const by = {}; for (const e of me) if (e.bn) by[e.bn] = (by[e.bn] || 0) + 1; const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
  const T = tetMine(F), rows = [['⭐', 'Cấp', `${F.lv || 1}`], ['🪙', 'Tổng xu đã kiếm', fm0(F.earn || 0)], ['🟫', 'Số ô đất', `${F.n || 0}`], ['🤫', 'Nông sản đã nẫng của người khác', fm0(F.tt || 0)], ['😈', 'Số lần quậy phá vườn người khác', fm0(F.pk || 0)], ['✊', 'Oẳn tù tì thắng / thua', `${fm0(rs.w || 0)} / ${fm0(rs.l || 0)}`], ['🍊', 'Mâm ngũ quả đã dâng', fm0(T.n || 0)]];
  const verdict = (F.tt || 0) > 500 ? 'Năm qua tay chân hơi nhanh, Ngọc Hoàng dặn năm mới bớt "ghé" vườn hàng xóm.' : (F.pk || 0) > 50 ? 'Năm qua quậy phá cũng nhiều, năm mới hiền lại cho làng nhờ.' : (F.earn || 0) > 1e6 ? 'Làm ăn phát đạt, năm mới tiếp tục phát tài phát lộc.' : 'Chăm chỉ hiền lành, năm mới mùa màng bội thu.';
  return { rows, verdict, top: top ? { n: top[0], k: top[1] } : null, stolen };
}
const fm0 = n => Math.floor(+n || 0).toLocaleString('vi-VN');
/* QUÀ TOP MÂM NGŨ QUẢ (22/12/2026, chủ web: "top 1 6 ô đất 5, 3 ô 4, 3 ô 3, top2 3 ô 5, 2 ô 4, 2 ô 3, top3 1 ô5, 1 ô4, 1 ô3"). Ô thấp cấp nhất được nâng trước; ô đã bằng hoặc cao hơn cấp quà thì không đụng.
   Phát bằng tay sau khi chủ web duyệt danh sách, không tự phát. */
export const TET_PRIZES = [   // 22/12/2026 (chủ web đồng ý đề xuất của Funkyydota): rồi chủ sửa "top 1 3 ô 5, top 2 là 2, top 3 là 1"; hạng 4–6: 1 ô cấp 4, hạng 7–10: 1 ô cấp 3 + 100.000 xu; danh hiệu và hạt hiếm giữ theo bậc
  { soil: [[5, 3]], seeds: 5, th: ['🏮', 'Phúc Lộc'] },
  { soil: [[5, 2]], seeds: 3, th: ['🧧', 'Lộc Xuân'] },
  { soil: [[5, 1]], seeds: 2, th: ['🧧', 'Lộc Xuân'] },
  ...Array.from({ length: 3 }, () => ({ soil: [[4, 1]], seeds: 2, th: ['🧧', 'Lộc Xuân'] })),
  ...Array.from({ length: 4 }, () => ({ soil: [[3, 1]], seeds: 1, xu: 100000, th: ['🌸', 'Xuân Như Ý'] })),
];
export function tetPrize(F, pos, rnd = Math.random) {
  const P = TET_PRIZES[pos - 1]; if (!P) return no('Chỉ top 10 có quà.');
  F.dl = F.dl || {}; const used = new Set(), up = [];
  for (const [lv, q] of P.soil) {
    const ds = Array.from({ length: F.n }, (_, i) => i).filter(i => !used.has(i) && soilLv(F, i) < lv).sort((a, b) => soilLv(F, a) - soilLv(F, b) || a - b).slice(0, q);
    for (const i of ds) { F.dl[i] = lv; used.add(i); } if (ds.length) up.push(`${ds.length} ô đất cấp ${lv}`);
  }
  for (let i = 0; i < P.seeds; i++) giveRareSeed(F, rnd);
  if (P.xu) { F.gold += P.xu; clampGold(F); }
  F.th = { e: P.th[0], n: `${P.th[1]} ${TET_NAME}` };
  return ok(`🏆 Quà Tết hạng ${pos}: danh hiệu ${P.th[0]} ${F.th.n}${up.length ? ', ' + up.join(', ') : ''}, ${P.seeds} hạt hiếm${P.xu ? `, ${P.xu.toLocaleString('vi-VN')} xu` : ''}.`, { up });
}

/* 22/12/2026 (chủ web "bắn pháo hoa 0h 1/1/2027 theo giờ VN", "người onl khi đang pháo hoa nhận được tiền quà trái cây"): 30 phút đầu năm, mỗi tài khoản nhận 1 lần: xu + trái cây */
export const PHAO_AT = Date.UTC(2026, 11, 31, 17), PHAO_MS = 30 * MIN, PHAO_XU = 20000, PHAO_KINDS = 3, PHAO_QTY = 50, PHAO_LV = 3;
export function phaoQua(F, now, rnd = Math.random) {
  if (now < PHAO_AT || now >= PHAO_AT + PHAO_MS) return no('Quà pháo hoa chỉ nhận trong 30 phút đầu năm mới.');
  if (F.pq === 2027) return no('Bạn đã nhận quà pháo hoa rồi.'); if ((F.lv || 1) < PHAO_LV) return no(`Quà pháo hoa dành cho vườn từ cấp ${PHAO_LV}.`);
  const pool = Object.keys(CROPS).filter(k => !CROPS[k].tet && !CROPS[k].side && CROPS[k].lv <= (F.lv || 1)), got = [];
  for (let i = 0; i < PHAO_KINDS && pool.length; i++) { const k = pool.splice(Math.floor(rnd() * pool.length) % pool.length, 1)[0]; F.inv[k] = (F.inv[k] || 0) + PHAO_QTY; got.push(`${PHAO_QTY} ${CROPS[k].e} ${CROPS[k].n}`); }
  F.pq = 2027; F.gold += PHAO_XU; clampGold(F);
  return ok(`🎆 Quà đón năm mới 2027: ${PHAO_XU.toLocaleString('vi-VN')} xu, ${got.join(', ')}. Chúc mừng năm mới! 🎉`);
}
/* đang chạy thử: không đem cây Tết ra chợ, rao mua, tặng, trồng giúp (người khác sẽ thấy) */
export const tetKin = args => TET_ON === 2 && (args || []).some(x => typeof x === 'string' && CROPS[x] && CROPS[x].tet);

/* 22/12/2026 (chủ web "thông báo dễ đọc hơn, mỗi món xuống hàng 1 cái chứ để 1 nùi khó đọc"): tách câu thông báo thành từng dòng: mỗi câu một dòng, danh sách đồ mỗi món một dòng. Chỉ đổi cách hiện, giữ nguyên thẻ HTML. */
export function toastLines(m) {
  const ITEM = '(?:\\d[\\d.]*\\s*(?:hạt |trái )?)?\\p{Extended_Pictographic}', list = new RegExp(`,\\s+(?=${ITEM}|\\d[\\d.]* (?:xu|hạt)\\b)`, 'gu'), head = new RegExp(`(:|Nhặt thêm|Nhặt được|NHẶT ĐƯỢC)\\s+(?=(?:${ITEM}|\\d[\\d.]* xu)[^.!?]*,\\s+(?:\\d|\\p{Extended_Pictographic}))`, 'gu');
  return String(m == null ? '' : m).split(/(<[^>]*>)/).map((x, i) => (i % 2 ? x : x.replace(/(hạt hiếm) \(([^()]*)\)/g, '$1: $2').replace(/(hạt hiếm): (?=\d)/g, '$1:\n').replace(head, '$1\n').replace(list, '\n').replace(/([.!?…])\s+(?=\S)(?!\p{Extended_Pictographic}\uFE0F?\s*$)/gu, '$1\n').replace(/\n/g, '<br>'))).join('');
}

/* ---- SÒNG BẦU CUA CỦA BÁC BA (22/12/2026, chủ web "mở quầy bầu cua của bác ba, ai chơi giờ nào cũng được, bác ba làm cái, có đếm ngược, thêm mấy câu chăm chọc khi thua") ----
   Mỗi ván BN_MS, BN_LOCK cuối ván úp bát không đặt nữa. Tiền trừ NGAY lúc đặt. Xúc xắc do máy chủ sinh từ hạt giống bí mật + số ván (không ai biết trước, không chỉnh được theo người).
   Ăn thua như sòng người chơi: ra 1 viên ăn bằng, 2 ăn gấp 2, 3 ăn gấp 3; nhà cái lợi khoảng 8% nên chơi lâu thì mất xu (không đẻ ra tiền). */
export const BN_MS = 40000, BN_LOCK = 3000, BN_MIN = 100, BN_MAX = 100000, BN_PICK = 3;
export const bnRound = now => Math.floor(now / BN_MS);
export const bnLeft = now => BN_MS - (now % BN_MS);
export const BN_CHOC = ['Bác Ba rung đùi: "Tiền này bác mua rượu dừa nhé, cảm ơn cháu!"', 'Bác Ba cười ha hả: "Đặt vậy mà cũng đòi giàu? Về trồng cà rốt đi!"', 'Bác Ba nhét xu vào túi, huýt sáo: "Nữa không? Túi bác còn rộng lắm."', 'Bác Ba gật gù: "Cháu chơi hay đấy, hay cho bác."', 'Bác Ba vỗ vai: "Thua keo này ta bày keo khác... để bác ăn tiếp."', 'Bác Ba nháy mắt: "Con đó hồi nãy còn hỏi thăm cháu, mà nó không ra."', 'Bác Ba thở dài giả bộ: "Tội quá, thôi bác ăn giùm cho."', 'Bác Ba gõ bát cốc cốc: "Xúc xắc nhà bác nó thương bác hơn."', 'Bác Ba: "Ví cháu nhẹ đi rồi, đi đứng cho thoải mái."', 'Bác Ba: "Đừng buồn, nhờ cháu mà tối nay bác có mồi nhậu."', 'Bác Ba: "Tổ tiên mách con nào mà sai bét vậy cháu?"', 'Bác Ba cười rung râu: "Bác nhắm mắt lắc cũng thắng cháu!"'];
export const BN_KHEN = ['Bác Ba xị mặt: "Ăn may thôi, ván sau biết tay bác!"', 'Bác Ba đếm xu tiếc rẻ: "Cầm đi, rồi nhớ quay lại trả bác."', 'Bác Ba lẩm bẩm: "Chắc nãy bác lắc hơi nhẹ tay..."'];
/* 22/12/2026 (chủ web "ai thua sòng bác ba từ 50k đến 100k thì đăng tin bác ba chọc quê vào chat"): thua một ván từ BN_BEU_TU xu (kể cả hơn 100k) thì Bác Ba nhắn vào khung chat chung */
export const BN_BEU_TU = 50000;
export const BN_BEU = ['Cả làng ơi, {n} vừa cúng cho bác {x} xu! Cảm ơn cháu nha 🤣', '{n} thua bác {x} xu rồi nè bà con, ai cho nó mượn cái quần không?', 'Tối nay bác khao rượu dừa, {n} trả tiền: {x} xu 🍶', '{n} đặt mạnh tay lắm, mất {x} xu mà mặt vẫn tỉnh bơ 😏', 'Loa loa! {n} vừa rơi {x} xu vào túi Bác Ba, nhặt không kịp!', '{n} ơi, {x} xu đó bác giữ giùm, giữ luôn nha 😂', 'Bác Ba xin vinh danh nhà tài trợ {n} với {x} xu 👏', '{n} thua {x} xu, từ mai bác thấy chắc đi trồng cà rốt lại 🥕'];
/* 22/12/2026 (chủ web "người chơi thắng lớn cũng vào khung chat"): ăn lời từ BN_BEU_TU xu một ván thì Bác Ba than trong chat */
export const BN_THAN = ['Trời ơi {n} hốt của bác {x} xu, bác phải bán con bò rồi 😭', 'Cả làng ra xem: {n} vừa ăn bác {x} xu, chắc đi cúng ông Địa về!', '{n} ăn {x} xu rồi tính chạy hả? Ngồi lại chơi ván nữa cho bác gỡ 😤', 'Bác Ba xin chia buồn với ví của bác: {n} lấy mất {x} xu 💸', '{n} hên quá trời, {x} xu! Bữa nay khao cả làng đi cháu 🎉', 'Bác lắc kiểu gì mà {n} hốt {x} xu vậy nè, chắc phải đổi cái bát 🥲'];
export const bnBeu = (name, mat, rnd = Math.random, ds = BN_BEU) => ds[Math.floor(rnd() * ds.length) % ds.length].replace('{n}', String(name || 'Người lạ').slice(0, 20)).replace('{x}', Math.floor(mat).toLocaleString('vi-VN'));
export function bnBet(F, sym, bet, now) {
  sym = Math.floor(+sym); bet = Math.floor(+bet); const r = bnRound(now);
  if (!(sym >= 0 && sym < 6)) return no('Con này không có trên bàn.');
  if (F.bn && F.bn.r !== r) return no('Ván trước chưa mở xong, đợi một chút nhé.');
  if (bnLeft(now) <= BN_LOCK) return no('🔒 Bác Ba úp bát rồi, đợi ván sau nhé.');
  const u = F.bn ? F.bn.u : bet;
  if (!(u >= BN_MIN && u <= BN_MAX)) return no(`Mức cược từ ${BN_MIN.toLocaleString('vi-VN')} đến ${BN_MAX.toLocaleString('vi-VN')} xu.`);
  if (F.bn && F.bn.s.length >= BN_PICK) return no(`Mỗi ván đặt tối đa ${BN_PICK} lần. Muốn đổi thì bấm Bỏ cược.`);
  if (F.gold < u) return no(`Đặt 1 lần tốn ${u.toLocaleString('vi-VN')} xu, bạn chưa đủ.`);
  F.gold -= u; F.bn = { r, u, s: (F.bn ? F.bn.s : '') + sym };
  return ok(`Đặt ${u.toLocaleString('vi-VN')} xu vào ${BC_SYM[sym][0]} ${BC_SYM[sym][1]}.`);
}
export function bnClear(F, now) {
  if (!F.bn) return no('Bạn chưa đặt gì.');
  if (F.bn.r !== bnRound(now) || bnLeft(now) <= BN_LOCK) return no('🔒 Bác Ba úp bát rồi, không rút được nữa.');
  const t = F.bn.u * F.bn.s.length; F.gold += t; delete F.bn; clampGold(F); return ok(`Đã rút cược, trả lại ${t.toLocaleString('vi-VN')} xu.`);
}
/* mở bát cho ván đã đặt: dice = chuỗi 3 chữ số 0–5 của đúng ván đó */
export function bnSettle(F, dice, now, rnd = Math.random) {
  const b = F.bn; if (!b || b.r >= bnRound(now)) return null;
  const d = String(dice).split('').map(Number); let ve = 0; for (const s of String(b.s).split('').map(Number)) { const k = d.filter(x => x === s).length; if (k) ve += b.u * (1 + k); }
  const net = ve - b.u * b.s.length; F.gold += ve; clampGold(F); delete F.bn;
  const cau = net < 0 ? BN_CHOC[Math.floor(rnd() * BN_CHOC.length) % BN_CHOC.length] : net > 0 ? BN_KHEN[Math.floor(rnd() * BN_KHEN.length) % BN_KHEN.length] : 'Bác Ba nhún vai: "Huề, coi như chơi cho vui."';
  F.bnl = { r: b.r, d: String(dice), net, s: b.s, u: b.u, c: cau };
  return `🎲 Mở bát: ${bcDice(dice)}. ${net < 0 ? `Bạn thua ${(-net).toLocaleString('vi-VN')} xu.` : net > 0 ? `Bạn ăn ${net.toLocaleString('vi-VN')} xu!` : 'Huề vốn.'} ${cau}`;
}
