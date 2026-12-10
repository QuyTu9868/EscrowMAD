// Ảnh 3D thu nhỏ: chụp chính model trong game bằng three.js để làm biểu tượng (nút công trình, tab nhóm, công cụ Đường, Mua đất, Thành phố)
import * as THREE from 'three'; // Thư viện vẽ 3D
import { makeBuildingMesh, makeRoadMesh, makeCar } from './models.js'; // Các hàm dựng model của game
import { getDef } from './state.js'; // Lấy dữ liệu công trình theo id

const SIZE = 192; // Ảnh vuông 192x192 pixel (thẻ hiện khoảng 62 pixel, điện thoại màn nét gấp 3 vẫn sắc)
const cache = new Map(); // Ảnh đã chụp, theo tên
const lambert = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true }); // Chất liệu màu trơn giống trong game

function roadIcon() { // Biểu tượng công cụ Đường: 3 ô đường thẳng và 1 chiếc xe
  const g = new THREE.Group(); // Nhóm chứa các phần
  for (const z of [-1, 0, 1]) { const r = makeRoadMesh(5); r.position.z = z; g.add(r); } // 3 ô đường nối dọc
  const car = makeCar(0); car.rotation.y = -Math.PI / 2; car.position.set(0.17, 0.04, 0.2); g.add(car); // Xe đỏ chạy trên làn phải
  return g; // Trả về nhóm
} // Hết biểu tượng đường

function landIcon() { // Biểu tượng Mua đất: mảnh cỏ có lưới ô và cờ đỏ cắm giữa
  const g = new THREE.Group(); // Nhóm chứa các phần
  const grass = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 2.4), lambert('#8cc56d')); grass.position.y = -0.06; g.add(grass); // Mảnh cỏ
  const dirt = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 2.4), lambert('#9c6b3e')); dirt.position.y = -0.24; g.add(dirt); // Lớp đất nâu bên dưới cho nhìn ra khối
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), lambert('#dee2e6')); pole.position.set(0, 0.8, 0); g.add(pole); // Cột cờ
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.04), lambert('#e63946')); flag.position.set(0.37, 1.35, 0); flag.rotation.y = -0.5; g.add(flag); // Lá cờ đỏ
  return g; // Trả về nhóm
} // Hết biểu tượng mua đất

function cityIcon() { // Biểu tượng Thành phố: 3 toà nhà đứng cạnh nhau
  const g = new THREE.Group(); // Nhóm chứa các phần
  [['tower', -1.6], ['apartment', 1.4], ['house_red', 0]].forEach(([id, x]) => { const m = makeBuildingMesh(getDef(id)); m.position.x = x; m.position.z = id === 'house_red' ? 2 : 0; g.add(m); }); // Cao ốc, chung cư, nhà đỏ phía trước
  return g; // Trả về nhóm
} // Hết biểu tượng thành phố

const EXTRA = { // Biểu tượng 3D ngoài nút công trình: tên -> hàm dựng
  'icon:home': () => makeBuildingMesh(getDef('house_red')), // Tab Nhà ở
  'icon:biz': () => makeBuildingMesh(getDef('shop')), // Tab Kinh doanh
  'icon:power': () => makeBuildingMesh(getDef('power_plant')), // Tab Điện
  'icon:public': () => makeBuildingMesh(getDef('park')), // Tab Công cộng
  'icon:road': roadIcon, 'icon:bulldoze': null, // Công cụ Đường (Bán dùng emoji túi tiền)
  'icon:land': landIcon, 'icon:city': cityIcon, // Công cụ Mua đất và nút Thành phố 2
}; // Hết danh sách

export function makeThumbs(defs) { // Chụp ảnh cho mọi công trình và các biểu tượng 3D, 1 lần duy nhất
  if (cache.size) return; // Đã chụp rồi thì thôi
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); // Máy vẽ riêng, nền trong suốt, giữ hình để lấy ảnh
  renderer.setPixelRatio(1); renderer.setSize(SIZE, SIZE); renderer.outputColorSpace = THREE.SRGBColorSpace; // Đúng cỡ ảnh, màu giống trong game
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 200); // Sân khấu và camera riêng
  const sun = new THREE.DirectionalLight('#ffffff', 2.4); sun.position.set(4, 10, 8); scene.add(sun, new THREE.HemisphereLight('#ffffff', '#6b8f5a', 1.3)); // Nắng chiếu chéo phía trước và ánh sáng nền
  const rim = new THREE.DirectionalLight('#cfe8ff', 0.8); rim.position.set(-6, 4, -6); scene.add(rim); // Đèn ngược sáng nhẹ phía sau cho viền khối rõ hơn
  const yaw = Math.PI / 4, pitch = THREE.MathUtils.degToRad(32); // Nhìn chéo 45 độ, nghiêng 32 độ, thấy mặt tiền và mái
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); // Hướng từ vật tới camera
  const shoot = (name, obj) => { // Chụp 1 vật và lưu ảnh
    scene.add(obj); const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2; // Khung bao, tâm, bán kính
    cam.position.copy(c).addScaledVector(dir, r / Math.sin(THREE.MathUtils.degToRad(13.5))); cam.lookAt(c); // Lùi camera vừa đủ để vật lọt khung
    renderer.render(scene, cam); cache.set(name, renderer.domElement.toDataURL()); scene.remove(obj); // Chụp, lưu thành ảnh, bỏ vật ra
  }; // Hết hàm chụp
  for (const d of defs) shoot(d.id, makeBuildingMesh(d)); // Ảnh cho từng nút công trình
  for (const [name, build] of Object.entries(EXTRA)) if (build) shoot(name, build()); // Ảnh cho các biểu tượng 3D khác
  renderer.dispose(); renderer.forceContextLoss(); // Trả lại bộ nhớ card đồ hoạ (điện thoại chỉ cho mở ít khung vẽ 3D)
} // Hết hàm chụp

export const thumbOf = (id) => cache.get(id) || ''; // Lấy ảnh đã chụp (rỗng nếu chưa có)
