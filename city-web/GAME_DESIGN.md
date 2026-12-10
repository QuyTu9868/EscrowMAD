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
- Tài nguyên: dân, vàng, điện. Dân và điện tự tính. Vàng nằm trong kho riêng từng công trình, người chơi chạm để nhận (không có chế độ idle tự cộng). Kho đầy sau thời gian cố định, mỗi loại một khác (quyết 12/2026).
- Offline vẫn tính giờ sản xuất, tới khi kho đầy (quyết 12/2026).
- Bản đồ: danh nghĩa 500x500 lưu thưa (chỉ lưu ô có đồ), mở khoá đầu 20x20, trần 100x100, mua từng mảnh 20x20.
- Kích thước công trình: công trình cấp càng cao càng to, càng đắt, càng nhiều vàng, tối đa 4x4. Nhà máy và nhà máy điện giữ cỡ. Nâng cấp Lv1-5 chỉ tăng sản lượng. Bán được 50% vàng đã bỏ ra (quyết 12/2026).
- Cao tốc 6 làn chạy ngang bản đồ ở mép dưới mảnh đất đầu, cố định. Mọi đường phải nối ra cao tốc mới được tính (quyết 12/2026).
- Cảnh bản đồ (quyết 12/2026): vẽ hết bằng Three.js. Mảnh đất chưa mua là rừng, mua đất thì rừng tự biến mất. Rìa bản đồ là dãy núi cao có tuyết, cao tốc vào hầm xuyên núi. Sông cắt ngang vùng chơi (cột mảnh đất bên trái mảnh đầu), chảy từ khe núi phía Bắc xuống hồ lớn phía Nam; ô sông không xây nhà, làm đường qua thành cầu giá 40 vàng/ô. Camera thu nhỏ xa hơn (tới 150) để ngắm toàn cảnh, có sương mù xa.
- Cảnh sống động (quyết 12/2026): chỉ trang trí, không đổi luật. Gồm nước gợn, cây lắc, mây, chim, đèn đường, thuyền, tàu hoả (đường ray phía Bắc, hầm 2 đầu), hươu, thác nước, mùa và thời tiết, khói nhà máy, đài phun nước, người ở quán và công viên, trực thăng và khinh khí cầu (không làm sân bay vì sẽ đổi luật). Mùa tính theo đồng hồ thật, mỗi mùa 40 phút.
- Người và xe chỉ trang trí, phản ứng theo sự kiện (cháy, bão, động đất, ăn mừng).
- Người dân đi loanh quanh: 4-5 model.
- Save chừa sẵn lớp `cities` để sau thêm thành phố thứ hai.
- Số loại nhà: chơi tới đâu thêm tới đó. Hiện có 34 công trình chia 4 nhóm (Nhà ở, Kinh doanh, Điện, Công cộng), 7 cấp (xem `src/data/buildings.js`).
- Nhiệm vụ: chuỗi 50 nhiệm vụ nối tiếp, có thưởng vàng (quyết 12/2026).
- Hiệu ứng: CP16 dùng thư viện pixelfx (pixel art); từ CP32 thay bằng hiệu ứng vẽ bằng Blender cho hợp với model (xem dòng Blender bên dưới).
- Thảm hoạ (quyết 12/2026, người làm yêu cầu): cháy nhà, bão, động đất. Từ cấp 2, 3 tới 6 phút 1 lần, có nút Bật/Tắt. Trạm cứu hoả tự dập lửa trong bán kính 10 ô.
- Đóng gói app Android: dùng Capacitor, build trên PC (cách B, quyết 12/2026).
- Minigame: Bắt trộm (quyết 12/2026). Trộm chạy trên đường, chạm để bắt.
- Thành phố 2: mở ở cấp 5, giá 10000 vàng, dữ liệu riêng (quyết 12/2026).
- Âm thanh: dùng file miễn phí (Kenney CC0), thả vào public/sounds (quyết 12/2026). Môi trường Claude bị chặn tải, người làm tự tải trên PC.
- Web công khai: repo riêng cho game + GitHub Actions, người làm làm trên PC (quyết 12/2026).
- Ngày đêm 10 phút 1 vòng, nhiệm vụ hằng ngày 3 cái, hướng dẫn chơi lần đầu 8 bước (Claude tự quyết theo yêu cầu "làm hết").
- Giao diện: biểu tượng vật thể thành phố (tab, đường, đất, thành phố 2) là ảnh 3D chụp từ model gốc bằng three.js, biểu tượng khác dùng Fluent Emoji Flat (Microsoft, MIT), nút công trình là ảnh 3D thu nhỏ, chỉ giữ số (tên hiện khi chạm) (quyết 12/2026, đổi từ pixel tự vẽ vì nhìn chưa đẹp).
- Giao diện kiểu "Đồ chơi" (quyết 12/2026, người làm chọn mẫu 1 trong 3): viền đen dày, bóng đổ đặc, màu tươi, font Baloo 2 (OFL). Số từ 1.000 ghi K, từ 1.000.000 ghi M, cho vàng, dân, điện. Có màn hình chính (nền bản đồ thật bay vòng, ít chữ, nhiều hình) và bảng Cài đặt: FPS 60/30, Đồ hoạ Cao/Trung/Thấp (độ nét 3/2/1 lần), Khử răng cưa, Âm thanh, Hiện FPS.
- Model công trình (quyết 12/2026, người làm yêu cầu): mỗi nhà ở và công trình kinh doanh có mẫu riêng giống ngoài đời (ban công, garage, xe hơi, hồ bơi, nhà ống Việt Nam có bồn nước inox...), chỉ giữ cỡ ô, kiểu dáng và màu khác hết. Vẫn style low-poly dựng bằng khối.
- Độ khó mức Vừa (quyết 12/2026, người làm chọn cả 4 cách): (1) phí duy trì mỗi giờ cho công trình điện, công cộng và đường, trừ cả lúc vắng tối đa 2 giờ, hết vàng thì điện và dịch vụ ngừng, không có nợ; (2) nhà ở đòi dịch vụ theo cỡ nhà (1x1: cứu hoả, công an; 2x2 thêm trường; 3x3 trở lên thêm bệnh viện), chỉ đòi dịch vụ đã mở khoá, thiếu thì sức chứa còn 50-100% và không nâng cấp được, thanh Hài lòng % trên màn hình; (3) thảm hoạ dày hơn 12% mỗi cấp trên cấp 2, cháy dễ lan hơn, động đất phá nhiều đường hơn, bão lâu hơn, nhà ngoài vùng cứu hoả dễ cháy hơn; nhà máy điện làm bớt dân nhà gần; (4) 12 cấp, lên chậm dần, 5 công trình mới ở cấp 8-12.
- Cân bằng: chỉnh theo mô phỏng; nhà cấp cao lời hơn trên mỗi ô, giá đất tăng theo bình phương số mảnh.

## Hoãn lại (chưa làm ở bản 1)
- Map mới sau khi max cấp 12 (người làm chốt hướng 12/2026, CHƯA làm, đợi người làm chơi tới max): mở map có địa hình mới, bắt đầu lại từ cấp 1 với bộ nhà riêng hợp địa hình, map cũ vẫn giữ và chuyển qua lại được. Thay Thành phố 2 kiểu cũ (đang mở ở cấp 5, cùng địa hình) bằng map mới này; save đã có Thành phố 2 thì giữ nguyên. Địa hình chưa chọn (đã đưa: sa mạc, đảo biển, núi tuyết).
- Model vẽ bằng Blender (quyết 12/2026, người làm chọn): Blender điều khiển bằng script Python, cạnh vát tròn, cửa khoét lõm, bóng khuất nướng sẵn vào ảnh màu. Chấp nhận game nặng hơn. Người dân cỡ B: cao khoảng 0,24 ô (to hơn tỉ lệ thật 1 chút cho dễ nhìn). Hướng tới: ô giữ nguyên, xe nhỏ lại khoảng 30%, nhà 1x1 to ra chiếm gần hết ô.
- Toàn bộ model chuyển sang Blender (quyết 12/2026, người làm duyệt "Thay hết bằng blender"): dây chuyền dump.mjs -> convert.py giữ đúng kiểu dáng CP29 nhưng vát cạnh và nướng bóng; nhà xanh, nhà cam, người, cây vẽ tay riêng. Model nhét vào file code khi đóng gói. Đường, cao tốc, mặt đất, núi, nước vẫn dựng bằng code (mặt phẳng không cần Blender). Hiệu ứng hạt cũng chuyển sang Blender (người làm chọn "Hiệu ứng hạt chuyển hết sang blender"): mỗi hiệu ứng vẽ thành nhiều khung, ghép thành 1 ảnh WebP lưới, game chiếu lần lượt; chữ Lên cấp, Xong nhiệm vụ viết bằng font Baloo 2 có dấu.
- Bãi đậu xe: Chung cư 3x3 có 3 chỗ, Cao ốc 4x4 có 4 chỗ (người làm chốt 12/2026). Xe bãi là model riêng, to bằng xe ngoài đường, từng chiếc lùi ra đường chạy đi rồi về. Khách sạn 3x3 (thêm 12/2026): tab Kinh doanh, mở ở cấp 5, giá 4500, 3800 vàng/giờ, bãi đỗ 3 chỗ, 5 tầng có hồ bơi sân thượng. Xe nhà ở (nhà xanh, nhà cam, nhà đỏ, biệt thự) to bằng xe ngoài đường (người làm chốt 12/2026), cũng là model riêng như xe bãi đỗ.
