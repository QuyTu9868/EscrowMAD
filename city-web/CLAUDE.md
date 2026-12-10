# CLAUDE.md - Thành phố nhỏ (bản web Three.js)

Game xây và quản lí thành phố chạy trên trình duyệt điện thoại, màn hình ngang, góc nhìn 3D nghiêng nhẹ.
Người làm: mới học code từ 4/2026, phần lớn code do Claude viết, người làm lo kế hoạch và quyết định thiết kế.
Thiết kế game chi tiết: xem `GAME_DESIGN.md`. Đọc lại file đó mỗi khi bắt đầu checkpoint mới.

## Quy tắc luôn áp dụng
1. KHÔNG dùng dấu gạch dài (em dash) ở bất kỳ đâu: code, comment, chữ trong game, tin nhắn. Chỉ dùng "-" hoặc bỏ.
2. Xử lý điều kiện tiên quyết trước: trước khi làm một chức năng, kiểm tra thứ nó cần đã có chưa (thư viện, dữ liệu, checkpoint trước). Thiếu thì làm phần đó trước hoặc hỏi.
3. Khi có lỗi: chẩn đoán nguyên nhân gốc, giải thích bằng lời đơn giản, CHỜ duyệt rồi mới sửa code.
4. Gặp thứ không làm được (mạng chặn, thiếu file, thiếu quyền, asset không tải được): báo NGAY, dừng lại hỏi, không tự lách.
5. Lựa chọn ảnh hưởng mạnh tới chất lượng (nền mã nguồn mở, style model, thư viện mới): trình phương án cho người làm chọn.
6. Thư viện hoặc API ngoài: xác minh còn hoạt động thật trước khi dùng.
7. Tên biến, hàm, file bằng tiếng Anh. Mỗi dòng code có comment tiếng Việt giải thích dòng đó làm gì.

## Chống over-engineering
- Ưu tiên giải pháp đơn giản nhất chạy được.
- Không thêm abstraction, framework, hay tính năng ngoài yêu cầu của checkpoint hiện tại.
- Muốn làm phức tạp hơn (thêm thư viện, đổi kiến trúc, thêm hệ thống mới) thì hỏi trước.
- Chỉ làm đúng checkpoint đang làm, không làm lấn sang checkpoint sau.
- Ngoại lệ hợp lý: danh sách loại nhà để trong 1 file dữ liệu (JSON hoặc JS object) vì game sẽ có vài chục tới vài trăm kiểu nhà.

## Danh sách checkpoint
Mỗi checkpoint xong phải: chạy được trên điện thoại, có checklist kiểm tra, người làm xác nhận rồi mới sang cái tiếp.

- [ ] CP0 - Chọn nền mã nguồn mở (hoặc tự viết), dựng project, mở được trên điện thoại qua LAN, màn ngang, cảnh 3D trống.
- [ ] CP1 - Lưới 20x20 + camera nghiêng nhẹ. Kéo 1 ngón để di chuyển, chụm 2 ngón để zoom. Chạm ô thì ô sáng lên.
- [ ] CP2 - Đặt và xoá đường 1x1, nhà 1x1. Đường tự nối với nhau.
- [ ] CP3 - 3 tài nguyên: dân, tiền, năng lượng. Thanh hiển thị trên màn hình. Nhà sinh dân, thu tiền theo thời gian.
- [ ] CP4 - Cửa hàng 2x2, nhà máy điện 3x3. Kiểm tra chỗ trống trước khi đặt. Năng lượng ảnh hưởng thu nhập.
- [ ] CP5 - Người dân đi bộ trên đường, 4-5 model khác nhau, dựng bằng code Three.js.
- [ ] CP6 - Xe chạy trên đường, model xe dựng bằng code.
- [ ] CP7 - Mua mảnh đất 20x20 để mở rộng, trần 100x100.
- [ ] CP8 - Lưu và tải game (localStorage), save có sẵn lớp `cities`.
- [ ] CP9 - Tiến trình: lên cấp thành phố, mở khoá kiến trúc mới.
- [ ] CP10 - Đưa lên web miễn phí (ví dụ GitHub Pages) để chơi trên điện thoại không cần PC.
- [ ] CP11 - Thêm công trình (tổng 14): cây, nhà gỗ, công viên, trạm cứu hoả, điện mặt trời, trường học, biệt thự, tháp văn phòng.
- [ ] CP12 - Hệ thống nhiệm vụ: chuỗi nhiệm vụ có thanh tiến độ và thưởng.
- [ ] CP13 - Thảm hoạ: cháy nhà (lan, dập tay, trạm cứu hoả), bão, động đất. Có nút Bật/Tắt.
- [ ] CP14 - Đóng gói APK Android bằng Capacitor trên PC, cài vào Poco X7 Pro.
- [ ] CP15 - 28 công trình chia 4 tab, cấp 6 và 7, 36 nhiệm vụ.
- [ ] CP16 - Hiệu ứng pixelfx: lửa, khói xây, khói phá, nước dập lửa, nổ khi sập, sét và mưa khi bão, đất nứt, đồng xu, lên cấp, xong nhiệm vụ, pháo giấy.
- [ ] CP17 - Cao tốc 6 làn và kết nối đường, công trình 1x1 tới 4x4 theo cấp, kho vàng chạm nhận, tính offline, nâng cấp Lv1-5, bán, người xe phản ứng sự kiện.
- [ ] CP18 - Cân bằng kinh tế theo mô phỏng người chơi.
- [ ] CP19 - Hướng dẫn chơi lần đầu.
- [ ] CP20 - Âm thanh (code xong, chờ file từ PC).
- [ ] CP21 - Ngày đêm, đèn cửa sổ ban đêm.
- [ ] CP22 - Nhiệm vụ hằng ngày.
- [ ] CP23 - Thành phố thứ hai.
- [ ] CP24 - Minigame Bắt trộm.
- [ ] CP25 - Biểu tượng giao diện: ảnh 3D từ model gốc cho tab/đường/đất/thành phố, emoji Fluent cho phần còn lại, ảnh 3D thu nhỏ cho nút công trình.
- [ ] CP26 - Cảnh thành phố bằng Three.js: núi ở rìa, rừng trên đất chưa mua, sông có cầu cắt qua vùng chơi, hồ, hầm cao tốc.
- [ ] CP27 - Cảnh sống động: nước gợn, cây lắc, mây, chim, đèn đường, thuyền, tàu hoả, hươu, thác nước, 4 mùa và thời tiết, khói, đài phun nước, người ở quán và công viên, trực thăng, khinh khí cầu.
- [ ] CP29 - Mẫu riêng cho từng nhà ở và công trình kinh doanh (ban công, garage, xe, hồ bơi...), giữ cỡ ô.
- [ ] CP28 - Màn hình chính, giao diện kiểu "Đồ chơi", số gọn K/M, bảng cài đặt (FPS, đồ hoạ, khử răng cưa, âm thanh).
- [ ] CP30 - Xe nhà dân lùi ra khỏi garage, chạy trên đường rồi về đậu lại.
- [ ] CP31 - Thay toàn bộ model bằng Blender (bevel, nướng bóng khuất), xe nhỏ 30%, rừng 4 loại cây, đá, lau sậy, lá sen, mây và khói mềm.
- [ ] CP32 - Bãi đậu xe chung cư 3 chỗ, cao ốc 4 chỗ (từng xe ra vào riêng). Hiệu ứng hạt vẽ bằng Blender thay pixelfx (lửa, khói, nổ, nước, sét, đất nứt, xu, mưa, lên cấp, xong nhiệm vụ, pháo giấy).
- [ ] CP33 - Khách sạn 3x3 (tab Kinh doanh, cấp 5, bãi đỗ 3 chỗ). Xe nhà ở to bằng xe ngoài đường.
- [ ] CP34 - Game khó hơn mức Vừa: phí duy trì, dân đòi dịch vụ (thanh Hài lòng), thảm hoạ mạnh dần theo cấp, nhà máy điện làm bớt dân, cấp 8-12 với 5 công trình mới, 50 nhiệm vụ.

## File tham chiếu
- `GAME_DESIGN.md`: các quyết định thiết kế đã chốt, số liệu, style. Mở lại khi phân vân.
