// Ảnh thu nhỏ của từng công trình: chụp chính model 3D thành ảnh nhỏ để làm biểu tượng trên nút
import * as THREE from 'three'; // Thư viện vẽ 3D
import { makeBuildingMesh } from './models.js'; // Hàm dựng model công trình

const SIZE = 96; // Ảnh vuông 96x96 pixel
const cache = new Map(); // Ảnh đã chụp, theo id công trình

export function makeThumbs(defs) { // Chụp ảnh cho mọi công trình 1 lần duy nhất
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); // Máy vẽ riêng, nền trong suốt, giữ hình để lấy ảnh
  renderer.setPixelRatio(1); renderer.setSize(SIZE, SIZE); // Đúng cỡ ảnh nhỏ
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 200); // Sân khấu và camera riêng
  const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(5, 10, 7); scene.add(sun, new THREE.HemisphereLight('#ffffff', '#6b8f5a', 1.4)); // Ánh sáng giống trong game
  const yaw = Math.PI / 4, pitch = THREE.MathUtils.degToRad(30); // Nhìn chéo 45 độ, nghiêng 30 độ, thấy mặt tiền
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); // Hướng từ công trình tới camera
  for (const d of defs) { // Mỗi loại công trình
    if (cache.has(d.id)) continue; // Đã chụp thì bỏ qua
    const m = makeBuildingMesh(d); scene.add(m); // Dựng model và đặt vào sân khấu
    const box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2; // Khung bao, tâm, bán kính
    cam.position.copy(c).addScaledVector(dir, r / Math.sin(THREE.MathUtils.degToRad(14))); cam.lookAt(c); // Lùi camera vừa đủ để model lọt khung
    renderer.render(scene, cam); cache.set(d.id, renderer.domElement.toDataURL()); scene.remove(m); // Chụp, lưu thành ảnh, bỏ model ra
  } // Hết duyệt
  renderer.dispose(); renderer.forceContextLoss(); // Trả lại bộ nhớ card đồ hoạ (điện thoại chỉ cho mở ít khung vẽ 3D)
} // Hết hàm chụp

export const thumbOf = (id) => cache.get(id) || ''; // Lấy ảnh đã chụp (rỗng nếu chưa có)
