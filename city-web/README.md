# Thành phố nhỏ (bản web Three.js)

Game xây thành phố 3D low-poly chạy trên trình duyệt điện thoại, màn hình ngang.

## Chạy trên PC (Windows, PowerShell)
1. Cài Node.js bản LTS từ nodejs.org (nếu chưa có). Kiểm tra: `node -v` và `npm -v`.
2. Lấy code về: `git clone` repo này, rồi `git checkout claude/gracious-dijkstra-p4iabs`.
3. Mở PowerShell trong thư mục `city-web`, chạy: `npm install` (tải Three.js và Vite).
4. Chạy: `npm run dev`
5. Trên PC mở `http://localhost:5173`. Trên PC: kéo chuột để di chuyển, lăn chuột để zoom.
6. Trên điện thoại (cùng wifi với PC): mở địa chỉ ở dòng `Network:` mà lệnh trên in ra, ví dụ `http://192.168.1.5:5173`. Nếu không vào được: Windows Firewall có thể đang chặn, cho phép Node.js ở mạng Private.
7. Tạo bản đóng gói để đưa lên web: `npm run build` (kết quả nằm trong thư mục `dist`).

## Cách chơi
- **Cao tốc 6 làn**: chạy ngang bản đồ ngay mép dưới mảnh đất đầu, có sẵn, không xoá được. Mọi đường phải nối ra cao tốc mới được tính. Đường chưa nối có màu đỏ sẫm.
- **Đường**: chạm ô đầu, rồi chạm ô cuối. Đường đi ngang trước rồi đi dọc, tự nối với nhau.
- **Nhà và cửa hàng**: phải sát đường đã nối cao tốc thì mới có dân và sinh vàng. Chưa nối thì trên nóc hiện dấu "!" đỏ.
- **Cấp công trình**: nhà cấp càng cao càng to (1x1, 2x2, 3x3, tới 4x4), càng đắt và sinh càng nhiều vàng. Nhà máy và các nhà máy điện giữ cỡ cũ.
- **Vàng**: không tự cộng vào túi. Mỗi công trình có kho riêng, sinh vàng theo giờ và đầy sau 1 khoảng thời gian cố định (mỗi loại một khác, 15 phút tới 3 giờ). Đầy thì ngừng sinh. Kho có từ 20% trở lên thì hiện đồng xu xoay. Dùng công cụ **Xem** chạm vào để nhận.
- **Offline**: tắt game vẫn tính giờ. Mở lại sẽ thấy các kho đã đầy dần, chạm để nhận.
- **Nâng cấp**: chạm công trình bằng Xem, bấm "Nâng Lv". Lv1 tới Lv5, chỉ tăng sản lượng (vàng hoặc điện), không đổi cỡ. Giá nâng = giá mua x 0,75 x Lv hiện tại.
- **Bán**: công cụ Bán (hoặc nút Bán trong bảng thông tin). Được lại 50% tổng vàng đã bỏ ra (giá mua + nâng cấp) cộng vàng đang chờ. Bán nhà nhỏ để lấy chỗ xây nhà to.
- **Dân, điện**: tự tính. Thiếu điện thì sản lượng vàng chỉ còn 50 tới 100%.
- **Cấp thành phố**: đủ dân thì lên cấp và mở công trình mới (cấp 2: 20 dân, cấp 3: 60, cấp 4: 150, cấp 5: 300, cấp 6: 500, cấp 7: 800).
- **Thưởng dân**: công viên, trường, đồn công an, tháp nước, chùa, bệnh viện, sân vận động làm nhà gần đó chứa thêm dân. Nhà máy thì ồn, nhà trong vòng 3 ô bớt 2 dân.
- **Mua đất**: chạm mảnh xám sát đất của bạn. Mảnh sau đắt hơn mảnh trước. Tối đa 100x100.
- **Nhiệm vụ**: ô vàng góc trái, 38 nhiệm vụ. Làm xong được thưởng vàng.
- **Người và xe**: chỉ để trang trí. Gần đám cháy người chạy tán loạn giơ tay, xe dừng lại. Bão thì ít người ra đường, xe chạy chậm. Động đất thì ai cũng đứng khựng. Lên cấp, xong nhiệm vụ, nhận vàng thì người nhảy mừng.
- **Thảm hoạ** (từ cấp 2, 3 tới 6 phút 1 lần, nút "Thảm hoạ: Bật/Tắt"):
  - Cháy nhà: chạm vào nhà đang cháy để dập (30 vàng). Không dập trong 20 giây thì sập (mất cả vàng đang chờ), lửa có thể lan. Có Trạm cứu hoả trong vòng 10 ô thì tự dập sau 4 giây.
  - Bão: 25 giây, điện còn 50%, sản lượng vàng còn 70%.
  - Động đất: phá 2 tới 5 ô đường, có thể làm khu phố mất nối cao tốc.
- Game tự lưu 15 giây 1 lần và khi rời trang. Save cũ được chuyển sang luật mới: công trình không còn vừa chỗ (vì cỡ mới) được hoàn đủ vàng.

## Các file (muốn sửa gì thì mở file nào)
| File | Lo việc gì |
|---|---|
| `src/data/buildings.js` | **Số liệu cân bằng** (giá, dân, điện, cấp), **danh sách công trình**, **nhiệm vụ**, **thảm hoạ**. Thêm kiểu nhà mới hoặc nhiệm vụ mới: thêm 1 dòng ở đây. |
| `src/state.js` | Luật chơi: đặt, bán, làm đường, cao tốc và kết nối, kho vàng, nâng cấp, offline, mua đất, lên cấp, nhiệm vụ, thảm hoạ. |
| `src/models.js` | Hình dáng nhà, đường, 5 kiểu người, 6 kiểu xe (dựng bằng khối hộp, nón, trụ). Đổi màu, đổi dáng ở đây. |
| `src/world.js` | Vẽ mặt đất, lưới ô, mảnh đất, ô sáng. |
| `src/camera.js` | Camera: kéo 1 ngón, chụm 2 ngón, chuột. Góc nghiêng, giới hạn zoom ở đầu file. |
| `src/agents.js` | Người đi bộ, xe chạy trên đường, xe trên cao tốc, phản ứng khi cháy, bão, động đất. |
| `src/effects.js` | Hiệu ứng pixel art từ thư viện pixelfx. Muốn đổi hiệu ứng: đổi dòng `import` ở đầu file (danh sách 244 hiệu ứng: `node_modules/pixelfx/docs/CATALOG.md`). |
| `src/ui.js`, `src/style.css`, `index.html` | Giao diện: thanh tài nguyên, nút công cụ, thông báo. |
| `src/save.js` | Lưu và tải (localStorage), có lớp `cities` cho thành phố thứ hai sau này. |
| `src/main.js` | Nối mọi thứ lại và chạy vòng lặp game. |

## Trạng thái checkpoint (chờ người làm kiểm tra trên điện thoại)
- CP0: Vite + Three.js, màn ngang, có lời nhắc xoay máy. Chưa thử mở qua LAN từ PC.
- CP1: lưới 20x20, camera nghiêng, kéo 1 ngón, chụm 2 ngón, chuột, chạm ô thì sáng lên và in toạ độ ra console.
- CP2: đường 1x1 tự nối (thẳng, góc, ngã 3, ngã 4), nhà 1x1, xoá.
- CP3: dân, tiền, năng lượng trên thanh trên cùng. Nhà sinh dân, thu tiền theo thời gian.
- CP4: cửa hàng 2x2, nhà máy điện 3x3, kiểm tra chỗ trống, điện ảnh hưởng thu nhập.
- CP5: người đi bộ trên vỉa hè, 5 mẫu, vung tay chân.
- CP6: xe chạy đúng làn bên phải, 6 mẫu (có taxi, xe tải nhỏ, xe buýt).
- CP7: mua mảnh 20x20 sát đất đã có, trần 100x100.
- CP8: lưu và tải bằng localStorage, có lớp `cities`.
- CP9: 5 cấp, mở khoá cửa hàng, nhà đỏ, chung cư, siêu thị.
- CP11, CP15: 28 công trình chia 4 tab (Nhà ở, Kinh doanh, Điện, Công cộng), 7 cấp. CP12: 36 nhiệm vụ. CP13: 3 thảm hoạ có nút bật tắt.
- CP16: hiệu ứng pixelfx.
- CP17: cao tốc 6 làn, đường phải nối cao tốc, công trình 1x1 tới 4x4 theo cấp, kho vàng chạm để nhận, tính offline, nâng cấp Lv1-5, bán, người xe phản ứng theo sự kiện.
- CP14: chờ PC, xem mục "Đóng gói app Android" bên dưới.
- CP10: chưa làm GitHub Pages (sẽ làm công khai code). Tạm thời chơi qua link trang riêng tư trên claude.ai.

## Đóng gói app Android (APK) trên PC
Đã chạy thử các lệnh dưới đây trên máy cloud tới bước tạo project Android. Bước build APK cần Android SDK nên làm trên PC.

**Chuẩn bị (1 lần):**
1. Cài **Node.js bản 24 trở lên** (Capacitor 9 bắt buộc Node 24, Node 22 sẽ báo lỗi). Kiểm tra: `node -v`.
2. Cài **Android Studio** bản mới nhất từ developer.android.com/studio. Mở lần đầu để nó tự tải Android SDK. Android Studio có sẵn Java 21 (Capacitor 9 cần Java 21).
3. Trên điện thoại Poco: Cài đặt > Giới thiệu điện thoại > bấm 7 lần vào "Phiên bản MIUI/HyperOS" để bật chế độ nhà phát triển. Rồi vào Cài đặt bổ sung > Tuỳ chọn nhà phát triển > bật **Gỡ lỗi USB** và **Cài đặt qua USB**.

**Đóng gói (trong PowerShell, thư mục `city-web`):**
```
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Thành phố nhỏ" com.thanhphonho.game --web-dir dist
npm run build
npx cap add android
npx cap sync android
```
4. Khoá màn hình ngang: mở file `android/app/src/main/AndroidManifest.xml`, trong thẻ `<activity` thêm dòng `android:screenOrientation="sensorLandscape"`.
5. Cắm điện thoại vào PC bằng cáp, trên điện thoại bấm "Cho phép gỡ lỗi USB".
6. Chạy `npx cap run android` rồi chọn Poco X7 Pro trong danh sách: app được build và cài thẳng vào máy.
   Hoặc `npx cap open android` để mở Android Studio, chọn Build > Build App Bundle(s) / APK(s) > Build APK(s). File APK nằm ở `android/app/build/outputs/apk/debug/app-debug.apk`, chép sang điện thoại rồi bấm cài (cho phép cài từ nguồn không rõ).

**Mỗi lần sửa game:** `npm run build` rồi `npx cap sync android`, sau đó chạy lại bước 6.

Lưu ý: save của app và save trên trình duyệt là 2 nơi riêng, không dùng chung.

## Ghi nguồn
- Hiệu ứng: [pixelfx](https://github.com/patch-gg/pixelfx) của Patch và Hugo Duprez, giấy phép MIT.
- Thư viện 3D: [three.js](https://threejs.org), giấy phép MIT.

## Việc nên làm tiếp
- Khi thành phố rất lớn (hàng nghìn công trình), máy yếu có thể chậm. Cách sửa: gộp các công trình cùng loại bằng InstancedMesh.
- Cân bằng lại số liệu trong `src/data/buildings.js` sau khi chơi thử.
