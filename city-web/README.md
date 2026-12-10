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
- **Đường**: chạm ô đầu, rồi chạm ô cuối. Đường đi ngang trước rồi đi dọc, tự nối với nhau.
- **Nhà**: phải nằm sát đường thì dân mới chuyển vào (3 giây thêm 1 người).
- **Tiền**: cứ 5 giây thu 1 lần. Mỗi người dân nộp 1 tiền, cửa hàng cạnh đường thu thêm.
- **Điện**: thiếu điện thì chỉ thu được 50 tới 100% tiền. Nhà máy điện tạo 40 điện, tốn 5 tiền mỗi lần thu.
- **Cấp**: đủ dân thì lên cấp và mở công trình mới (cấp 2: 20 dân, cấp 3: 60, cấp 4: 150, cấp 5: 300).
- **Mua đất**: chạm mảnh xám sát đất của bạn. Mảnh sau đắt hơn mảnh trước. Tối đa 100x100.
- **Xoá**: hoàn lại 50% tiền.
- Game tự lưu 15 giây 1 lần và khi rời trang. Có nút Lưu và Ván mới.

## Các file (muốn sửa gì thì mở file nào)
| File | Lo việc gì |
|---|---|
| `src/data/buildings.js` | **Số liệu cân bằng** (giá, dân, điện, cấp) và **danh sách công trình**. Thêm kiểu nhà mới: thêm 1 dòng ở đây. |
| `src/state.js` | Luật chơi: đặt, xoá, làm đường, mua đất, thu tiền, lên cấp. |
| `src/models.js` | Hình dáng nhà, đường, 5 kiểu người, 6 kiểu xe (dựng bằng khối hộp, nón, trụ). Đổi màu, đổi dáng ở đây. |
| `src/world.js` | Vẽ mặt đất, lưới ô, mảnh đất, ô sáng. |
| `src/camera.js` | Camera: kéo 1 ngón, chụm 2 ngón, chuột. Góc nghiêng, giới hạn zoom ở đầu file. |
| `src/agents.js` | Người đi bộ và xe chạy trên đường. |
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
- CP10: chưa làm GitHub Pages (sẽ làm công khai code). Tạm thời chơi qua link trang riêng tư trên claude.ai.

## Việc nên làm tiếp
- Khi thành phố rất lớn (hàng nghìn công trình), máy yếu có thể chậm. Cách sửa: gộp các công trình cùng loại bằng InstancedMesh.
- Cân bằng lại số liệu trong `src/data/buildings.js` sau khi chơi thử.
