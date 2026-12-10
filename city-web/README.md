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
- **Màn hình chính**: vào game thấy tên game, các điểm nổi bật bằng hình và nút Chơi (hoặc Tiếp tục), nền là bản đồ thật bay vòng chậm trên cao.
- **Cài đặt** (Menu, Cài đặt): FPS 60 hoặc 30, Đồ hoạ Cao/Trung/Thấp (độ nét), Khử răng cưa Bật/Tắt (đổi thì game tự tải lại), Âm thanh, Hiện số FPS.
- **Số gọn**: vàng, dân, điện, giá từ 1.000 trở lên ghi K (nghìn), từ 1.000.000 ghi M (triệu). Chạm ô trên thanh trên để xem số đầy đủ.
- **Cao tốc 6 làn**: chạy ngang bản đồ ngay mép dưới mảnh đất đầu, có sẵn, không xoá được. Mọi đường phải nối ra cao tốc mới được tính. Đường chưa nối có màu đỏ sẫm.
- **Sông và cầu**: một con sông uốn lượn chảy dọc qua cột mảnh đất bên trái mảnh đầu. Không xây nhà trên sông; làm đường qua ô sông sẽ thành cầu (40 vàng/ô).
- **Cảnh quanh thành phố**: mảnh đất chưa mua là rừng (mua đất thì rừng biến mất), quanh vùng chơi là rừng và hồ, rìa bản đồ là núi cao có tuyết, cao tốc chui vào hầm xuyên núi. Thu nhỏ hết cỡ để ngắm toàn cảnh.
- **Cảnh sống động** (chỉ trang trí): nước gợn sóng, cây lắc theo gió, mây trôi có bóng, đàn chim (tối thì về tổ), đèn đường và đèn cao tốc sáng ban đêm, thuyền trên sông và hồ, tàu hoả chạy ra từ hầm xuyên núi, hươu trong rừng (mua đất thì hươu chạy đi), thác nước, khói nhà máy, đài phun nước ở công viên, khách ở quán cà phê, trẻ con chơi ở công viên, trực thăng và khinh khí cầu.
- **Mùa và thời tiết**: 4 mùa, mỗi mùa 40 phút thật (xuân có cây ra hoa hồng, thu lá cam đỏ, đông cây trụi lá và có tuyết phủ mái nhà). Thời tiết đổi vài phút 1 lần: trời quang, mưa, sương mù, tuyết.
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
- **Kẻ trộm (minigame)**: từ cấp 2, cứ 4 tới 8 phút có 1 tên trộm đồ đen (có dấu "!" đỏ trên đầu) chạy trên đường. Chạm trúng trong 25 giây được thưởng 100 + 60 x cấp. Để thoát thì mất 5% vàng (tối đa 500). Nút "Thảm hoạ, trộm" trong Menu tắt cả hai.
- **Nhiệm vụ hằng ngày**: nút "Hằng ngày" (màu cam khi còn việc). Mỗi ngày 3 nhiệm vụ mới, thưởng theo cấp, xong tự nhận.
- **Thành phố 2**: Menu > "Mở Thành phố 2" khi đạt cấp 5, giá 10000 vàng. Mỗi thành phố có đất, nhà, vàng, cấp riêng. Thành phố không mở vẫn sinh vàng.
- **Ngày đêm**: 10 phút 1 vòng. Ban đêm cửa sổ và đèn xe sáng vàng.
- **Hướng dẫn**: tự chạy ở ván đầu tiên. Xem lại: Menu > "Xem lại hướng dẫn".
- **Âm thanh**: Menu > "Âm thanh: Bật/Tắt". Cần thả file vào `public/sounds/` (xem mục Âm thanh bên dưới).
- Game tự lưu 15 giây 1 lần và khi rời trang. Save cũ được chuyển sang luật mới: công trình không còn vừa chỗ (vì cỡ mới) được hoàn đủ vàng.

## Các file (muốn sửa gì thì mở file nào)
| File | Lo việc gì |
|---|---|
| `src/data/buildings.js` | **Số liệu cân bằng** (giá, dân, điện, cấp), **danh sách công trình**, **nhiệm vụ**, **thảm hoạ**. Thêm kiểu nhà mới hoặc nhiệm vụ mới: thêm 1 dòng ở đây. |
| `src/state.js` | Luật chơi: đặt, bán, làm đường, cao tốc và kết nối, kho vàng, nâng cấp, offline, mua đất, lên cấp, nhiệm vụ, thảm hoạ. |
| `src/models.js` | Hình dáng nhà, đường, 5 kiểu người, 6 kiểu xe (dựng bằng khối hộp, nón, trụ). Đổi màu, đổi dáng ở đây. |
| `src/world.js` | Vẽ lưới ô, mảnh đất, đường, cầu, công trình, ô sáng. |
| `src/scenery.js` | Cảnh vẽ bằng Three.js: địa hình núi ở rìa (tạo bằng nhiễu), sông, hồ, rừng cây (vẽ hàng nghìn cây trong 1 lần bằng InstancedMesh), cửa hầm cao tốc. |
| `src/life.js` | Cảnh sống động: mây, chim, thuyền, tàu, hươu, trực thăng, khinh khí cầu, khói, đài phun nước, người ở quán và công viên, thời tiết, mùa. |
| `src/look.js` | Các "nút vặn" dùng chung cho chương trình vẽ: thời gian, gió, tuyết phủ, màu lá, sóng nước, thác. |
| `src/data/ambient.js` | Số liệu cảnh sống động: độ dài mùa, tỉ lệ thời tiết, số hươu, chim, thuyền, tàu. Muốn nhiều hay ít thì đổi ở đây. |
| `src/camera.js` | Camera: kéo 1 ngón, chụm 2 ngón, chuột. Góc nghiêng, giới hạn zoom ở đầu file. |
| `src/agents.js` | Người đi bộ, xe chạy trên đường, xe trên cao tốc, phản ứng khi cháy, bão, động đất. |
| `src/effects.js` | Chiếu hiệu ứng hạt vẽ bằng Blender (ảnh lưới nhiều khung trong `src/fx/`). Muốn sửa hiệu ứng: sửa `blender/fx.py`, chạy lại rồi ghép ảnh (xem CP32 bên dưới). |
| `src/ui.js`, `src/style.css`, `index.html` | Giao diện kiểu "Đồ chơi" (viền đậm, bóng đặc, font Baloo 2): huy hiệu cấp, ô tài nguyên, thẻ nhiệm vụ, cột công cụ tròn, ngăn xây dựng có tab và thẻ, bảng cài đặt, màn hình chính. |
| `src/data/title.js` | Các hình điểm nổi bật trên màn hình chính, hình cho từng loại nhiệm vụ. |
| `src/format.js` | Viết số gọn (K, M). |
| `src/settings.js` | Cài đặt người chơi (FPS, đồ hoạ, khử răng cưa, hiện FPS), lưu riêng trong trình duyệt. |
| `src/save.js` | Lưu và tải (localStorage), có lớp `cities` cho thành phố thứ hai sau này. |
| `src/main.js` | Nối mọi thứ lại và chạy vòng lặp game, ngày đêm, thành phố 2. |
| `src/tutorial.js` | Các bước hướng dẫn chơi lần đầu. |
| `src/icons.js` | Chọn hình cho biểu tượng: tab, đường, đất, thành phố 2 dùng ảnh 3D chụp từ model trong game; còn lại dùng emoji Fluent. |
| `src/data/emoji.js` | Hình emoji Fluent (SVG) cho vàng, dân, điện, menu... Tạo lại bằng `node scripts/extract-icons.mjs`. |
| `scripts/extract-icons.mjs` | Lấy emoji từ gói `@iconify-json/fluent-emoji-flat` ghi ra `src/data/emoji.js`. Muốn đổi emoji: sửa bảng PICK rồi chạy lại. |
| `src/thumbs.js` | Chụp ảnh 3D thu nhỏ bằng three.js: mọi công trình và các biểu tượng 3D (tab, đường, đất, thành phố). |
| `src/sound.js`, `public/sounds/` | Âm thanh. Danh sách tên file cần có: `public/sounds/README.txt`. |
| `deploy/github-pages.yml` | File tự động đăng game lên GitHub Pages (chép sang repo game riêng). |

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
- CP29: vẽ lại riêng từng nhà ở và công trình kinh doanh (13 mẫu mới + quán cà phê): ban công, garage, xe đậu, hồ bơi, mái nhiều kiểu, giữ nguyên cỡ ô.
- CP30: xe nhà dân (Nhà xanh, Nhà cam, Nhà đỏ, Biệt thự) thỉnh thoảng lùi khỏi garage ra đường, chạy đi 20-45 giây rồi về đậu lại. Lúc xe đi, chỗ đậu trống.
- CP33: thêm Khách sạn 3x3 (cấp 5, bãi đỗ 3 chỗ), xe nhà ở to bằng xe ngoài đường.
- CP34: game khó hơn. Công trình điện và công cộng, đường tốn phí duy trì mỗi giờ (hết vàng thì điện và dịch vụ ngừng). Nhà ở cần trạm cứu hoả, công an, trường, bệnh viện ở gần, thiếu thì dân bỏ đi bớt và không nâng cấp được. Thảm hoạ dày và mạnh hơn theo cấp. Thêm cấp 8-12 với Căn hộ cao cấp, Ngân hàng, Nhà máy điện khí, Đại học, Tháp biểu tượng, nhiệm vụ lên 50.
- CP32: bãi đậu xe chung cư 3 chỗ, cao ốc 4 chỗ (từng xe lùi ra đường, chạy đi rồi về). Hiệu ứng hạt vẽ bằng Blender thay pixelfx. Cách vẽ lại hiệu ứng: `<python có bpy> blender/fx.py [tên]` (ra các khung ảnh trong `blender/fx_frames/`), rồi `python3 blender/fx_pack.py` (cần Pillow) để ghép thành ảnh WebP lưới trong `src/fx/` kèm `fx.json`.
- CP31: toàn bộ model vẽ lại bằng Blender (cạnh vát, bóng khuất nướng sẵn vào ảnh màu), xe nhỏ lại 30%, rừng 4 loại cây, đá, lau sậy, lá sen dọc sông và hồ, mây và khói tròn mềm. Cách làm lại model:
  1. Cài Blender dạng thư viện Python: `pip install bpy==5.3.1` (cần Python 3.13).
  2. `node blender/dump.mjs`: xuất danh sách khối của mọi model dựng bằng code ra `blender/parts.json`.
  3. `python blender/convert.py [tên ...]`: Blender dựng lại từng model, vát cạnh, nướng bóng, xuất `src/models/<tên>.glb`.
  4. `python blender/models.py` (nhà xanh, nhà cam vẽ tay), `blender/people.py` (người), `blender/nature.py` (cây, đá, lau, sen, mây, khói).
  Khi đóng gói, file `.glb` được nhét thẳng vào file code (trang claude.ai không nhận file .glb riêng). Thiếu file nào thì game tự dùng model cũ dựng bằng code.
- CP28: màn hình chính, giao diện mới kiểu "Đồ chơi", số gọn K/M, bảng cài đặt (FPS 60/30, đồ hoạ, khử răng cưa, âm thanh, hiện FPS).
- CP27: cảnh sống động (12 thứ chuyển động), 4 mùa và thời tiết.
- CP26: cảnh thành phố: núi trập trùng ở rìa, rừng trên đất chưa mua, sông có cầu cắt qua vùng chơi, hồ, hầm cao tốc, sương mù xa.
- CP17: cao tốc 6 làn, đường phải nối cao tốc, công trình 1x1 tới 4x4 theo cấp, kho vàng chạm để nhận, tính offline, nâng cấp Lv1-5, bán, người xe phản ứng theo sự kiện.
- CP18 (cân bằng): giá và sản lượng chỉnh theo mô phỏng người chơi. Chơi mỗi phút: cấp 7 sau khoảng 7,5 giờ. Ghé mỗi 30 phút: khoảng 10,5 giờ. Ghé mỗi 2 giờ: cấp 6 sau khoảng 28 giờ.
- CP19 hướng dẫn, CP21 ngày đêm, CP22 nhiệm vụ hằng ngày, CP23 thành phố 2, CP24 Bắt trộm: xong, chờ thử.
- CP20 âm thanh: code xong, CHƯA có file âm thanh (mạng ở môi trường Claude bị chặn kenney.nl). Lên PC thả file vào `public/sounds/`.
- CP25 biểu tượng: thanh trên, công cụ, tab, menu, bảng thông tin dùng ảnh 3D chụp từ model công trình (tab, đường, đất, thành phố 2) và emoji Fluent (vàng, dân, điện, menu...); nút công trình dùng ảnh 3D thu nhỏ. Chạm ô trên thanh trên để xem giải thích.
- CP14: chờ PC, xem mục "Đóng gói app Android" bên dưới.
- CP10: đã có file tự động đăng, chờ PC làm theo mục "Đưa game lên web". Tạm thời chơi qua link trang riêng tư trên claude.ai.

## Âm thanh (làm trên PC)
1. Vào kenney.nl, tải các gói miễn phí (giấy phép CC0, không cần ghi nguồn): Interface Sounds, Impact Sounds, RPG Audio, Music Jingles. Nhạc nền có thể lấy gói Music Loops hoặc bất kỳ nhạc CC0 nào.
2. Nghe thử, chọn file hợp, đổi tên theo danh sách trong `public/sounds/README.txt` (ví dụ tiếng đồng xu đổi thành `coin.ogg`), thả vào `public/sounds/`.
3. `npm run dev` để nghe thử. Thiếu file nào thì chỗ đó im lặng, không lỗi.

## Đưa game lên web (GitHub Pages, làm trên PC)
Repo EscrowMAD đã dùng Pages cho việc khác, nên tạo repo riêng cho game:
1. Trên github.com bấm New repository, tên ví dụ `thanh-pho-nho`, chọn **Public** (Pages miễn phí cần repo công khai), bấm Create.
2. Chép toàn bộ thư mục `city-web` (trừ `node_modules` và `dist`) vào repo mới, rồi chép `deploy/github-pages.yml` thành `.github/workflows/github-pages.yml`.
3. Đẩy lên nhánh `main`: `git init`, `git add .`, `git commit -m "Game"`, `git branch -M main`, `git remote add origin https://github.com/<tên bạn>/thanh-pho-nho.git`, `git push -u origin main`.
4. Trong repo mới: Settings > Pages > Source chọn **GitHub Actions**.
5. Vào tab Actions chờ dấu xanh (khoảng 1 phút). Link chơi: `https://<tên bạn>.github.io/thanh-pho-nho/`. Mỗi lần đẩy code mới lên main, trang tự cập nhật.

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
- Hiệu ứng CP16 tới CP31 từng dùng [pixelfx](https://github.com/patch-gg/pixelfx) của Patch và Hugo Duprez (MIT); từ CP32 hiệu ứng tự vẽ bằng Blender.
- Thư viện 3D: [three.js](https://threejs.org), giấy phép MIT.
- Biểu tượng: [Fluent Emoji Flat](https://github.com/microsoft/fluentui-emoji) của Microsoft, giấy phép MIT.

## Việc nên làm tiếp
- Khi thành phố rất lớn (hàng nghìn công trình), máy yếu có thể chậm. Cách sửa: gộp các công trình cùng loại bằng InstancedMesh.
- Cân bằng lại số liệu trong `src/data/buildings.js` sau khi chơi thử.
