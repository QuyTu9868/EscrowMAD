# GAME_DESIGN.md - Thành phố nhỏ

## Tổng quan
- Game xây và quản lí thành phố, chơi trên trình duyệt điện thoại.
- Máy test: Poco X7 Pro, 1220x2712, tỉ lệ 20:9, màn hình NGANG.
- Làm hoàn toàn miễn phí: không dùng dịch vụ hay asset trả phí.
- Mục tiêu dài hạn: chơi được vài tháng, có tiến trình thăng tiến, vài chục tới vài trăm kiểu nhà.

## Góc nhìn và đồ họa
- 3D, camera nghiêng nhẹ (không nhìn thẳng từ trên xuống) để thấy mặt người và mặt tiền nhà.
- Style phẳng (flat): màu trơn, không gradient, ít chi tiết, kiểu low-poly.
- Model người, xe, nhà dựng bằng code Three.js (hình khối cơ bản ghép lại), không cần file model ngoài.
- Nhân vật mẫu đầu tiên: nam, áo sơ mi xanh, quần jean, tóc đen ngắn.

## Đã chốt
- Tài nguyên bản 1: 3 loại - dân, tiền, năng lượng.
- Bản đồ: danh nghĩa 500x500 lưu thưa (chỉ lưu ô có đồ), mở khoá đầu 20x20, trần 100x100, mua từng mảnh 20x20.
- Kích thước công trình: đường 1x1, nhà 1x1, cửa hàng 2x2, nhà máy điện 3x3.
- Người dân đi loanh quanh: 4-5 model.
- Save chừa sẵn lớp `cities` để sau thêm thành phố thứ hai.
- Số loại nhà: chơi tới đâu thêm tới đó. Hiện có 28 công trình chia 4 nhóm (Nhà ở, Kinh doanh, Điện, Công cộng), 7 cấp (xem `src/data/buildings.js`).
- Nhiệm vụ: chuỗi 36 nhiệm vụ nối tiếp, có thưởng tiền (quyết 12/2026).
- Hiệu ứng: dùng thư viện pixelfx (github.com/patch-gg/pixelfx, MIT) theo yêu cầu người làm (12/2026). Hiệu ứng pixel art đặt trong cảnh 3D low-poly. Chữ trên bảng hiệu ứng viết không dấu vì font pixel không có dấu.
- Thảm hoạ (quyết 12/2026, người làm yêu cầu): cháy nhà, bão, động đất. Từ cấp 2, 3 tới 6 phút 1 lần, có nút Bật/Tắt. Trạm cứu hoả tự dập lửa trong bán kính 10 ô.
- Đóng gói app Android: dùng Capacitor, build trên PC (cách B, quyết 12/2026).

## Hoãn lại (chưa làm ở bản 1)
- Minigame: thêm dần về sau.
