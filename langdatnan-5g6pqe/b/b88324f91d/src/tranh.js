/* Bộ tranh đất nặn (chủ chốt 22/12/2026): hai tấm lớn, toạ độ do tranh/dong.py ghi vào tranh1.js; tấm thứ ba chứa các bộ ngày lễ, do tranh/le.py ghi vào tranh3.js. */
import { HINH, DAY } from './tranh1.js'; import { HINH3, DAY3 } from './tranh3.js'; Object.assign(HINH, HINH3); Object.assign(DAY, DAY3);
export { KHO, KHO2, HINH, DAY, CNHA } from './tranh1.js'; export { KHO3, CHOBO } from './tranh3.js';
export const DUONGTRANH = 'assets/k1/';
/* tia nắng, độ đậm màu, độ sáng, độ tương phản, phần màu lấy từ tranh cỏ */
export const MAUBO = { tia: .03, sac: 1.10, sang: 1.12, cong: .34, co: .6 };
