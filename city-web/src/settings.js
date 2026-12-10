// Cài đặt của người chơi (FPS, đồ hoạ, khử răng cưa, hiện số FPS), lưu riêng trong trình duyệt, dùng chung mọi thành phố
const KEY = 'thanh-pho-nho-settings'; // Tên ngăn lưu cài đặt
export const QUALITY = { low: 1, mid: 2, high: 3 }; // Đồ hoạ: số điểm ảnh vẽ thật cho mỗi điểm ảnh CSS (thấp 1, trung tối đa 2, cao tối đa 3 = nét bằng màn hình điện thoại)
const DEFAULTS = { fps: 60, quality: 'mid', aa: true, showFps: false }; // Mặc định: 60 FPS, đồ hoạ trung, bật khử răng cưa, không hiện số FPS

export function loadSettings() { // Đọc cài đặt, thiếu hoặc lỗi thì dùng mặc định
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } // Ghép cài đặt đã lưu đè lên mặc định
  catch { return { ...DEFAULTS }; } // Trình duyệt chặn bộ nhớ thì dùng mặc định
} // Hết đọc cài đặt
export function saveSettings(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* bị chặn thì thôi */ } } // Ghi cài đặt
export const pixelRatioOf = (s) => Math.min(window.devicePixelRatio || 1, QUALITY[s.quality] || 2); // Độ nét thật sẽ dùng: không vượt quá độ nét của màn hình
