// Hướng dẫn chơi lần đầu: từng bước chỉ người chơi làm gì, tự sang bước sau khi làm xong
import { hasRoad, capOf } from './state.js'; // Kiểm tra nhà đã nối cao tốc, sức chứa kho

const STEPS = [ // Các bước hướng dẫn. tool: nút cần nhấp nháy, done: điều kiện xong bước, mark: ô gợi ý trên bản đồ
  { text: 'Chào mừng! Mọi con đường phải nối ra cao tốc lớn ở phía dưới. Bấm nút Đường.', tool: 'road', done: (g) => g.tool === 'road' }, // Bước 1: chọn công cụ Đường
  { text: 'Chạm ô vàng sát cao tốc, rồi chạm 1 ô phía trên nó (cùng cột) để kéo đường lên.', mark: [245, 259], done: (g) => g.city.connected.size >= 3 }, // Bước 2: làm đường nối cao tốc
  { text: 'Tốt! Đường màu xám là đã nối cao tốc (màu đỏ là chưa nối). Giờ chọn Nhà xanh trên thanh công cụ.', tool: 'house_blue', done: (g) => g.tool === 'house_blue' }, // Bước 3: chọn Nhà xanh
  { text: 'Chạm 1 ô cỏ sát con đường vừa làm để đặt nhà.', done: (g) => [...g.city.buildings.values()].some((b) => b.def.residents && hasRoad(g.city, b)) }, // Bước 4: đặt nhà sát đường
  { text: 'Nhà cần điện để sinh đủ vàng. Mở tab Điện, đặt Nhà máy điện (3x3) ở chỗ trống sát đường. Thiếu vàng thì bấm Tiếp.', tool: 'power_plant', next: true, done: (g) => g.city.energyMade > 0 }, // Bước 5: đặt nhà máy điện
  { text: 'Dân đang chuyển vào. Mình tặng sẵn ít vàng trong nhà (có đồng xu xoay trên nóc). Chọn Xem rồi chạm vào nhà để nhận.', tool: 'look', gift: true, done: (g) => g.city.stats.bestCollect > 0 }, // Bước 6: nhận vàng
  { text: 'Bảng bên phải là thông tin nhà: sản lượng, kho, nút Nâng Lv (tăng vàng) và Bán (lấy lại 50%). Kho đầy thì ngừng sinh, nhớ ghé nhận. Tắt game vẫn tính giờ.', next: true, done: () => false }, // Bước 7: giải thích bảng thông tin
  { text: 'Xong! Làm nhiệm vụ ở ô vàng góc trái để lên cấp. Nút Hằng ngày có 3 nhiệm vụ mới mỗi ngày. Thấy kẻ trộm đồ đen chạy trên đường thì chạm để bắt!', next: true, done: () => false }, // Bước 8: kết thúc
]; // Hết các bước

export function createTutorial(ctx) { // Tạo bộ hướng dẫn; ctx cho biết thành phố, công cụ đang chọn và các hàm vẽ
  const box = document.getElementById('tutor'), text = document.getElementById('tutor-text'), nextBtn = document.getElementById('tutor-next'); // Các phần của bong bóng
  let step = -1, pulsing = null; // Bước hiện tại (-1 là không chạy), nút đang nhấp nháy

  function show() { // Hiện bước hiện tại
    if (pulsing) pulsing.classList.remove('pulse'); pulsing = null; // Tắt nhấp nháy cũ
    const s = STEPS[step]; if (!s) { box.hidden = true; ctx.onEnd(); return; } // Hết bước thì ẩn và báo kết thúc
    box.hidden = false; text.textContent = 'Hướng dẫn ' + (step + 1) + '/' + STEPS.length + ': ' + s.text; nextBtn.hidden = !s.next; // Ghi chữ, chỉ hiện nút Tiếp ở bước cho phép
    nextBtn.textContent = step === STEPS.length - 1 ? 'Đã hiểu' : 'Tiếp'; // Bước cuối thì nút ghi Đã hiểu
    if (s.mark) ctx.mark(s.mark[0], s.mark[1]); // Đánh dấu ô gợi ý
    if (s.gift) ctx.gift(); // Tặng vàng vào kho nhà để người chơi thử nhận
    if (s.tool) { ctx.openTab(s.tool); pulsing = document.querySelector('[data-tool="' + s.tool + '"]'); if (pulsing) pulsing.classList.add('pulse'); } // Mở đúng tab và cho nút cần bấm nhấp nháy
  } // Hết hiện bước

  function go(n) { step = n; show(); } // Nhảy tới bước n
  function check() { // Gọi thường xuyên: bước hiện tại xong chưa
    if (step < 0 || !STEPS[step]) return; // Không chạy thì thôi
    if (STEPS[step].done(ctx.get())) go(step + 1); // Xong thì sang bước sau
    else if (STEPS[step].tool && !document.querySelector('.pulse')) show(); // Thanh công cụ vừa vẽ lại làm mất nhấp nháy thì gắn lại
  } // Hết kiểm tra
  nextBtn.addEventListener('click', () => go(step + 1)); // Bấm Tiếp
  document.getElementById('tutor-skip').addEventListener('click', () => go(STEPS.length)); // Bấm Bỏ qua thì kết thúc luôn

  return { start: () => go(0), check, get running() { return step >= 0 && step < STEPS.length; } }; // Các hàm cho file khác dùng
} // Hết tạo hướng dẫn

export const giftGold = (city) => { for (const b of city.buildings.values()) if (b.def.residents && hasRoad(city, b)) { b.stored = Math.max(b.stored, Math.floor(capOf(b) / 2)); return; } }; // Đổ nửa kho cho nhà đầu tiên đã nối cao tốc
