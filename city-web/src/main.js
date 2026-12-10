// File code chính của game: dựng cảnh 3D trống cho CP0
import * as THREE from 'three'; // Nạp thư viện Three.js để vẽ 3D

const scene = new THREE.Scene(); // Tạo "sân khấu" chứa mọi thứ trong game
scene.background = new THREE.Color('#9fd3e8'); // Màu trời xanh nhạt, màu trơn đúng style phẳng

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 500); // Tạo camera: góc nhìn 40 độ, tỉ lệ theo màn hình, thấy từ 0.1 tới 500 đơn vị
camera.position.set(0, 18, 22); // Đặt camera ở trên cao và lùi về sau, để nhìn nghiêng xuống
camera.lookAt(0, 0, 0); // Cho camera nhìn vào giữa bãi đất

const renderer = new THREE.WebGLRenderer({ antialias: true }); // Tạo "máy vẽ" dùng card đồ hoạ, bật làm mịn cạnh
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Vẽ nét theo màn hình điện thoại nhưng tối đa gấp 2 để đỡ nóng máy
renderer.setSize(window.innerWidth, window.innerHeight); // Khung vẽ to bằng màn hình
document.body.appendChild(renderer.domElement); // Gắn khung vẽ vào trang web

const sun = new THREE.DirectionalLight('#ffffff', 2.2); // Đèn giống ánh mặt trời, chiếu song song
sun.position.set(10, 20, 8); // Đặt mặt trời chếch phía trên bên phải
scene.add(sun); // Thêm mặt trời vào sân khấu
scene.add(new THREE.HemisphereLight('#ffffff', '#6b8f5a', 1.2)); // Ánh sáng nền: trên trắng, dưới xanh cỏ, để mặt khuất không bị đen

const ground = new THREE.Mesh( // Tạo bãi đất (một tấm phẳng)
  new THREE.PlaneGeometry(20, 20), // Hình vuông 20x20 đơn vị, sau này mỗi đơn vị là 1 ô
  new THREE.MeshLambertMaterial({ color: '#8cc56d' }) // Chất liệu đơn giản màu xanh cỏ, không bóng, hợp style phẳng
); // Xong bãi đất
ground.rotation.x = -Math.PI / 2; // Xoay tấm phẳng nằm ngang xuống đất (mặc định nó đứng thẳng)
scene.add(ground); // Thêm bãi đất vào sân khấu

const marker = new THREE.Mesh( // Tạo một khối hộp nhỏ làm mốc để thấy rõ đây là 3D (sẽ bỏ ở CP1)
  new THREE.BoxGeometry(1, 1, 1), // Hộp 1x1x1, đúng cỡ 1 ô
  new THREE.MeshLambertMaterial({ color: '#f2b544' }) // Màu vàng cam trơn
); // Xong khối mốc
marker.position.y = 0.5; // Nhấc hộp lên nửa đơn vị để nó đứng trên mặt đất chứ không chìm
scene.add(marker); // Thêm khối mốc vào sân khấu

function onResize() { // Hàm chạy mỗi khi màn hình đổi cỡ hoặc xoay ngang/dọc
  camera.aspect = window.innerWidth / window.innerHeight; // Cập nhật tỉ lệ khung hình cho camera
  camera.updateProjectionMatrix(); // Báo camera tính lại cách nhìn theo tỉ lệ mới
  renderer.setSize(window.innerWidth, window.innerHeight); // Đổi cỡ khung vẽ cho khớp màn hình
} // Hết hàm đổi cỡ
window.addEventListener('resize', onResize); // Gọi hàm trên mỗi khi màn hình đổi cỡ

function loop() { // Hàm vẽ lại cảnh liên tục, khoảng 60 lần mỗi giây
  renderer.render(scene, camera); // Vẽ sân khấu nhìn từ camera lên màn hình
  requestAnimationFrame(loop); // Hẹn trình duyệt gọi lại hàm này ở khung hình tiếp theo
} // Hết vòng lặp vẽ
loop(); // Bắt đầu vòng lặp vẽ
