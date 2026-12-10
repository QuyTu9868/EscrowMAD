// Dựng mọi model 3D bằng code: ghép các khối hộp, nón, trụ màu trơn (style low-poly phẳng)
import * as THREE from 'three'; // Thư viện vẽ 3D
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; // Hàm gộp nhiều khối thành 1 (có sẵn trong Three.js) để điện thoại vẽ nhanh hơn

const bakedMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); // 1 chất liệu dùng chung, màu lấy từ từng đỉnh của khối
const geoCache = new Map(); // Kho lưu khối đã gộp, cùng loại thì dùng lại không dựng lại
const matCache = new Map(); // Kho lưu chất liệu theo màu (dùng cho người, vì người cần cử động tay chân)

function paint(geo, color) { // Tô 1 màu cho cả khối bằng cách gán màu cho từng đỉnh
  const c = new THREE.Color(color), n = geo.attributes.position.count, arr = new Float32Array(n * 3); // Đổi mã màu, đếm số đỉnh, tạo mảng chứa màu
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; } // Gán màu cho từng đỉnh
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3)); // Gắn mảng màu vào khối
  return geo; // Trả về khối đã tô
} // Hết hàm tô màu

const box = (w, h, d, color, x, y, z) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), color); // Khối hộp rộng w, cao h, sâu d, đáy đặt ở độ cao y
const cyl = (rt, rb, h, seg, color, x, y, z) => paint(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y + h / 2, z), color); // Khối trụ, đáy đặt ở độ cao y
const wheel = (x, z) => paint(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 8).rotateX(Math.PI / 2).translate(x, 0.055, z), '#222222'); // Bánh xe: trụ dẹt nằm ngang, màu đen

function bake(name, build) { // Gộp các khối thành 1 model, có lưu lại để dùng chung
  if (!geoCache.has(name)) geoCache.set(name, mergeGeometries(build())); // Chưa có trong kho thì dựng và gộp
  return new THREE.Mesh(geoCache.get(name), bakedMaterial); // Tạo vật thể mới dùng khối trong kho
} // Hết hàm gộp

const GLASS = '#cfe8ff', DOOR = '#6b4226', PAD = '#d6ccc2'; // Màu kính, cửa gỗ, nền gạch dùng chung

function house(d) { // Nhà 1x1 mái chóp, mặt tiền hướng +z
  const roof = paint(new THREE.ConeGeometry(0.6, 0.36, 4).rotateY(Math.PI / 4).translate(0, 0.68, 0), d.roof); // Mái chóp 4 cạnh xoay 45 độ cho thẳng tường
  return [box(0.72, 0.5, 0.72, d.wall, 0, 0, 0), roof, // Thân nhà và mái
    box(0.16, 0.28, 0.03, DOOR, 0, 0, 0.36), // Cửa ra vào ở mặt tiền
    box(0.14, 0.14, 0.03, GLASS, -0.2, 0.2, 0.36), box(0.14, 0.14, 0.03, GLASS, 0.2, 0.2, 0.36), // 2 cửa sổ mặt tiền
    box(0.03, 0.14, 0.14, GLASS, 0.36, 0.2, 0), box(0.03, 0.14, 0.14, GLASS, -0.36, 0.2, 0), // 2 cửa sổ hai bên hông
    box(0.08, 0.22, 0.08, d.roof, 0.18, 0.55, -0.14), // Ống khói
    box(0.2, 0.02, 0.14, PAD, 0, 0, 0.43)]; // Lối đi nhỏ trước cửa
} // Hết nhà

function apartment(d) { // Chung cư nhiều tầng, mái bằng
  const H = d.floors * 0.3, parts = [box(0.8, H, 0.8, d.wall, 0, 0, 0), box(0.86, 0.06, 0.86, d.roof, 0, H, 0)]; // Thân cao theo số tầng và mái bằng
  for (let f = 0; f < d.floors; f++) { // Mỗi tầng
    for (const x of [-0.24, 0, 0.24]) if (f > 0 || x !== 0) parts.push(box(0.14, 0.13, 0.03, GLASS, x, 0.1 + f * 0.3, 0.4)); // 3 cửa sổ mặt tiền, tầng trệt chừa giữa làm cửa
    for (const z of [-0.18, 0.18]) parts.push(box(0.03, 0.13, 0.14, GLASS, 0.4, 0.1 + f * 0.3, z), box(0.03, 0.13, 0.14, GLASS, -0.4, 0.1 + f * 0.3, z)); // 2 cửa sổ mỗi bên hông
  } // Hết các tầng
  parts.push(box(0.18, 0.24, 0.03, '#495057', 0, 0, 0.4), box(0.2, 0.12, 0.2, '#adb5bd', 0.2, H + 0.06, -0.2)); // Cửa chính và máy lạnh trên mái
  return parts; // Trả về các khối
} // Hết chung cư

function shop(d) { // Cửa hàng 2x2: thân rộng, mái hiên sọc, biển hiệu
  const parts = [box(1.7, 0.7, 1.4, d.wall, 0, 0, -0.15), box(1.3, 0.38, 0.03, GLASS, -0.1, 0.08, 0.56), box(0.24, 0.42, 0.035, '#495057', 0.62, 0, 0.56)]; // Thân, tủ kính, cửa
  parts.push(box(1.74, 0.05, 0.3, d.roof, 0, 0.55, 0.7)); // Mái hiên màu chính
  for (const x of [-0.65, -0.22, 0.22, 0.65]) parts.push(box(0.18, 0.055, 0.3, '#ffffff', x, 0.55, 0.7)); // Các sọc trắng trên mái hiên
  parts.push(box(1.0, 0.22, 0.05, d.roof, 0, 0.62, 0.55), box(0.8, 0.1, 0.06, '#ffffff', 0, 0.68, 0.55)); // Biển hiệu và dòng chữ trắng giả
  parts.push(box(1.9, 0.02, 0.35, PAD, 0, 0, 0.8), box(0.3, 0.12, 0.25, '#adb5bd', -0.4, 0.7, -0.45)); // Sân gạch trước cửa và máy lạnh trên mái
  return parts; // Trả về các khối
} // Hết cửa hàng

function power(d) { // Nhà máy điện 3x3: nhà xưởng, 2 tháp làm mát, ống khói sọc
  return [box(2.8, 0.04, 2.8, '#ced4da', 0, 0, 0), // Nền bê tông
    box(1.5, 0.7, 1.0, d.wall, -0.45, 0, 0.7), box(1.56, 0.06, 1.06, d.roof, -0.45, 0.7, 0.7), // Nhà xưởng và mái
    box(0.3, 0.4, 0.03, '#343a40', -0.6, 0, 1.21), box(0.24, 0.24, 0.03, '#ffd60a', 0.0, 0.35, 1.21), // Cửa xưởng và biển báo điện màu vàng
    cyl(0.32, 0.48, 1.1, 10, '#e9ecef', 0.7, 0, -0.6), cyl(0.26, 0.4, 0.9, 10, '#dee2e6', -0.35, 0, -0.75), // 2 tháp làm mát
    cyl(0.08, 0.1, 0.5, 6, '#e63946', 0.95, 0, 0.65), cyl(0.075, 0.08, 0.3, 6, '#ffffff', 0.95, 0.5, 0.65), cyl(0.07, 0.075, 0.3, 6, '#e63946', 0.95, 0.8, 0.65)]; // Ống khói sọc đỏ trắng
} // Hết nhà máy

const BUILDERS = { house, apartment, shop, power }; // Bảng chọn hàm dựng theo loại công trình
export const makeBuildingMesh = (def) => bake(def.id, () => BUILDERS[def.kind](def)); // Tạo model cho 1 công trình theo dữ liệu

export function makeRoadMesh(mask) { // Tạo ô đường; mask cho biết nối về hướng nào (1 Bắc, 2 Đông, 4 Nam, 8 Tây)
  return bake('road' + mask, () => { // Mỗi kiểu nối chỉ dựng 1 lần
    const A = '#55595f', L = '#f1f1f1', parts = [box(1, 0.025, 1, '#c9c9c9', 0, 0, 0), box(0.7, 0.04, 0.7, A, 0, 0, 0)]; // Vỉa hè xám nhạt và mặt nhựa ở giữa
    if (mask & 1) parts.push(box(0.7, 0.04, 0.15, A, 0, 0, -0.425), box(0.04, 0.045, 0.16, L, 0, 0, -0.33)); // Nối lên Bắc: kéo mặt nhựa tới mép và vạch kẻ
    if (mask & 2) parts.push(box(0.15, 0.04, 0.7, A, 0.425, 0, 0), box(0.16, 0.045, 0.04, L, 0.33, 0, 0)); // Nối sang Đông
    if (mask & 4) parts.push(box(0.7, 0.04, 0.15, A, 0, 0, 0.425), box(0.04, 0.045, 0.16, L, 0, 0, 0.33)); // Nối xuống Nam
    if (mask & 8) parts.push(box(0.15, 0.04, 0.7, A, -0.425, 0, 0), box(0.16, 0.045, 0.04, L, -0.33, 0, 0)); // Nối sang Tây
    if (mask === 5) parts.push(box(0.04, 0.045, 0.16, L, 0, 0, 0)); // Đường thẳng dọc thì thêm vạch giữa
    if (mask === 10) parts.push(box(0.16, 0.045, 0.04, L, 0, 0, 0)); // Đường thẳng ngang thì thêm vạch giữa
    return parts; // Trả về các khối
  }); // Hết dựng đường
} // Hết hàm đường

const PEOPLE = [ // 5 mẫu người dân
  { skin: '#f1c27d', shirt: '#3a86ff', pants: '#3d5a80', hair: '#1b1b1b', style: 'short' }, // Mẫu 1: nam, áo sơ mi xanh, quần jean, tóc đen ngắn
  { skin: '#e0ac69', shirt: '#e63946', pants: '#e0ac69', hair: '#6f4e37', style: 'long', dress: true }, // Mẫu 2: nữ, váy đỏ, tóc nâu dài
  { skin: '#f1c27d', shirt: '#f8f9fa', pants: '#7f5539', hair: '#ced4da', style: 'short' }, // Mẫu 3: ông cụ, áo trắng, quần nâu, tóc bạc
  { skin: '#c68642', shirt: '#ffd60a', pants: '#2a9d8f', hair: '#1b1b1b', style: 'short', scale: 0.75 }, // Mẫu 4: trẻ em, áo vàng, nhỏ hơn
  { skin: '#c68642', shirt: '#52b788', pants: '#212529', hair: '#1b1b1b', style: 'pony' }, // Mẫu 5: nữ, áo xanh lá, quần đen, tóc buộc
]; // Hết danh sách người
export const PERSON_KINDS = PEOPLE.length; // Số mẫu người

function mat(color) { // Lấy chất liệu theo màu, có lưu lại
  if (!matCache.has(color)) matCache.set(color, new THREE.MeshLambertMaterial({ color, flatShading: true })); // Chưa có thì tạo
  return matCache.get(color); // Trả về chất liệu
} // Hết hàm chất liệu

export function makePerson(i) { // Tạo 1 người dân theo mẫu i, mặt nhìn về +z
  const s = PEOPLE[i], g = new THREE.Group(); // Lấy mẫu, tạo nhóm chứa các bộ phận
  const add = (w, h, d, color, x, y, z, parent = g) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(x, y, z); parent.add(m); return m; }; // Thêm 1 khối hộp (toạ độ là tâm khối)
  const limb = (w, h, color, x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); add(w, h, w, color, 0, -h / 2, 0, p); g.add(p); return p; }; // Tay hoặc chân: có khớp ở đầu trên để vung được
  const legL = limb(0.045, 0.13, s.pants, -0.03, 0.13), legR = limb(0.045, 0.13, s.pants, 0.03, 0.13); // 2 chân, khớp ở hông
  add(0.11, 0.11, 0.065, s.shirt, 0, 0.185, 0); // Thân áo
  if (s.dress) add(0.13, 0.08, 0.085, s.shirt, 0, 0.11, 0); // Váy (chỉ mẫu nữ mặc váy)
  const armL = limb(0.035, 0.11, s.shirt, -0.075, 0.235), armR = limb(0.035, 0.11, s.shirt, 0.075, 0.235); // 2 tay, khớp ở vai
  add(0.08, 0.08, 0.08, s.skin, 0, 0.285, 0); // Đầu
  add(0.014, 0.014, 0.006, '#222222', -0.018, 0.29, 0.042); add(0.014, 0.014, 0.006, '#222222', 0.018, 0.29, 0.042); // 2 mắt ở mặt trước
  add(0.088, 0.025, 0.088, s.hair, 0, 0.33, 0); // Tóc trên đỉnh đầu
  if (s.style === 'long') { add(0.088, 0.12, 0.018, s.hair, 0, 0.27, -0.045); add(0.012, 0.08, 0.07, s.hair, -0.046, 0.29, -0.005); add(0.012, 0.08, 0.07, s.hair, 0.046, 0.29, -0.005); } // Tóc dài: sau gáy và hai bên
  else add(0.088, 0.05, 0.015, s.hair, 0, 0.305, -0.044); // Tóc ngắn: phủ sau gáy
  if (s.style === 'pony') add(0.03, 0.08, 0.03, s.hair, 0, 0.27, -0.065); // Tóc buộc đuôi ngựa
  g.scale.setScalar((s.scale || 1) * 1.3); // Phóng to chút cho dễ nhìn trên điện thoại, trẻ em nhỏ hơn
  g.userData = { legL, legR, armL, armR }; // Nhớ tay chân để làm động tác đi bộ
  return g; // Trả về người
} // Hết hàm người

const CARS = [{ body: '#e63946' }, { body: '#457b9d' }, { body: '#f1faee' }, { body: '#ffb703', taxi: true }, { body: '#2a9d8f', van: true }, { body: '#fb8500', bus: true }]; // 6 mẫu xe: đỏ, xanh, trắng, taxi, xe tải nhỏ, xe buýt
export const CAR_KINDS = CARS.length; // Số mẫu xe

export function makeCar(i) { // Tạo 1 xe theo mẫu i, đầu xe hướng về +x
  return bake('car' + i, () => { // Mỗi mẫu chỉ dựng 1 lần
    const c = CARS[i], L = c.bus ? 0.85 : 0.5, tall = c.van || c.bus; // Lấy mẫu, chiều dài (buýt dài hơn), xe cao hay không
    const cabL = c.bus ? L - 0.08 : c.van ? 0.34 : 0.28, cabX = c.bus ? 0 : c.van ? -0.06 : -0.03, cabH = tall ? 0.16 : 0.12; // Kích thước và vị trí cabin
    const parts = [box(L, 0.14, 0.26, c.body, 0, 0.05, 0), box(cabL, cabH, 0.24, '#bde0fe', cabX, 0.19, 0), box(cabL + 0.02, 0.03, 0.26, c.body, cabX, 0.19 + cabH, 0)]; // Thân xe, kính cabin, nóc xe
    const wx = L / 2 - 0.1; // Khoảng cách bánh xe tới giữa xe
    parts.push(wheel(wx, 0.13), wheel(wx, -0.13), wheel(-wx, 0.13), wheel(-wx, -0.13)); // 4 bánh
    parts.push(box(0.02, 0.04, 0.05, '#fff3b0', L / 2, 0.11, 0.08), box(0.02, 0.04, 0.05, '#fff3b0', L / 2, 0.11, -0.08)); // 2 đèn pha phía trước
    if (c.taxi) parts.push(box(0.1, 0.04, 0.06, '#212529', cabX, 0.34, 0)); // Biển TAXI trên nóc
    return parts; // Trả về các khối
  }); // Hết dựng xe
} // Hết hàm xe
