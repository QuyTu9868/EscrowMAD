// Dựng mọi model 3D bằng code: ghép các khối hộp, nón, trụ màu trơn (style low-poly phẳng)
import * as THREE from 'three'; // Thư viện vẽ 3D
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; // Hàm gộp nhiều khối thành 1 (có sẵn trong Three.js) để điện thoại vẽ nhanh hơn

import { U, addSnow } from './look.js'; // Các giá trị dùng chung (độ tối, tuyết) và hàm thêm tuyết phủ

function makeBaked(snow) { // Tạo chất liệu dùng chung, màu lấy từ từng đỉnh của khối; snow = có phủ tuyết mùa đông không
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); // Chất liệu mặt phẳng low-poly
  m.onBeforeCompile = (sh) => { // Sửa chương trình vẽ của chất liệu: ban đêm cửa kính và đèn sáng vàng
    sh.uniforms.uNight = U.night; // Gắn độ tối vào chương trình vẽ
    if (snow) addSnow(sh); // Công trình thì có tuyết phủ mái
    sh.vertexShader = 'attribute float glow;\nvarying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;'); // Mỗi đỉnh mang cờ "có sáng ban đêm không"
    sh.fragmentShader = 'uniform float uNight;\nvarying float vGlow;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.82, 0.42), vGlow * uNight);\n#include <dithering_fragment>'); // Chỗ có cờ thì pha màu đèn vàng theo độ tối
  }; // Hết sửa chương trình vẽ
  m.customProgramCacheKey = () => 'baked-' + snow; // Tên riêng cho 2 bản (có tuyết, không tuyết) để Three.js không nhầm
  return m; // Trả về chất liệu
} // Hết tạo chất liệu
const bakedMaterial = makeBaked(true); // Chất liệu cho công trình (có tuyết phủ mái)
export const plainBaked = makeBaked(false); // Chất liệu cho đường, xe, đèn (không phủ tuyết để đường luôn nhìn rõ)
export const poolMaterial = new THREE.MeshBasicMaterial({ color: '#ffcf70', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }); // Vầng sáng đèn đường hắt xuống đất, chỉ hiện ban đêm
export const setNight = (v) => { U.night.value = v; poolMaterial.opacity = v * 0.55; }; // Đặt độ tối (gọi từ vòng lặp game), vầng sáng đèn đường sáng dần khi tối
const GLOWING = new Set(['#cfe8ff', '#fff3b0', '#bde0fe', '#fff3bf']); // Các màu sẽ sáng ban đêm: kính cửa sổ, đèn pha xe, kính xe, đèn sân vận động
const geoCache = new Map(); // Kho lưu khối đã gộp, cùng loại thì dùng lại không dựng lại
const matCache = new Map(); // Kho lưu chất liệu theo màu (dùng cho người, vì người cần cử động tay chân)

function paint(geo, color) { // Tô 1 màu cho cả khối bằng cách gán màu cho từng đỉnh
  const c = new THREE.Color(color), n = geo.attributes.position.count, arr = new Float32Array(n * 3); // Đổi mã màu, đếm số đỉnh, tạo mảng chứa màu
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; } // Gán màu cho từng đỉnh
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3)); // Gắn mảng màu vào khối
  geo.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n).fill(GLOWING.has(String(color).toLowerCase()) ? 1 : 0), 1)); // Cờ sáng ban đêm: 1 với kính và đèn, 0 với phần còn lại
  return geo; // Trả về khối đã tô
} // Hết hàm tô màu

const box = (w, h, d, color, x, y, z) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), color); // Khối hộp rộng w, cao h, sâu d, đáy đặt ở độ cao y
const cyl = (rt, rb, h, seg, color, x, y, z) => paint(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y + h / 2, z), color); // Khối trụ, đáy đặt ở độ cao y
const wheel = (x, z) => paint(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 8).rotateX(Math.PI / 2).translate(x, 0.055, z), '#222222'); // Bánh xe: trụ dẹt nằm ngang, màu đen

function bake(name, build, material = bakedMaterial) { // Gộp các khối thành 1 model, có lưu lại để dùng chung
  if (!geoCache.has(name)) geoCache.set(name, mergeGeometries(build())); // Chưa có trong kho thì dựng và gộp
  return new THREE.Mesh(geoCache.get(name), material); // Tạo vật thể mới dùng khối trong kho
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

const cone = (r, h, seg, color, x, y, z) => paint(new THREE.ConeGeometry(r, h, seg).translate(x, y + h / 2, z), color); // Khối nón, đáy đặt ở độ cao y
const treeParts = (x, z, s = 1) => [cyl(0.05 * s, 0.06 * s, 0.22 * s, 6, '#7f5539', x, 0, z), cone(0.26 * s, 0.4 * s, 7, '#40916c', x, 0.18 * s, z), cone(0.19 * s, 0.32 * s, 7, '#52b788', x, 0.4 * s, z)]; // 1 cây: thân nâu và 2 tầng tán lá nón

function tree() { return [...treeParts(-0.15, -0.1), ...treeParts(0.2, 0.18, 0.7)]; } // Ô cây xanh: 1 cây to, 1 cây nhỏ

function park(d) { // Công viên 2x2: cỏ, lối đi chữ thập, đài phun nước, cây, ghế
  const parts = [box(1.9, 0.03, 1.9, d.wall, 0, 0, 0), box(1.9, 0.04, 0.22, PAD, 0, 0, 0), box(0.22, 0.04, 1.9, PAD, 0, 0, 0)]; // Nền cỏ và 2 lối đi bắt chéo
  parts.push(cyl(0.3, 0.32, 0.12, 12, '#adb5bd', 0, 0, 0), cyl(0.24, 0.24, 0.13, 12, '#48cae4', 0, 0.01, 0), cyl(0.04, 0.05, 0.25, 6, '#adb5bd', 0, 0.12, 0)); // Đài phun nước: bệ đá, mặt nước xanh, trụ giữa
  for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.6, 0.6]]) parts.push(...treeParts(x, z, 0.9)); // 4 cây ở 4 góc
  parts.push(box(0.3, 0.06, 0.1, '#8d5524', 0.5, 0.08, 0.2), box(0.3, 0.12, 0.03, '#8d5524', 0.5, 0.08, 0.25)); // Ghế đá: mặt ghế và lưng ghế
  return parts; // Trả về các khối
} // Hết công viên

function fire(d) { // Trạm cứu hoả 2x2: nhà đỏ, 2 cửa xe, tháp canh
  const parts = [box(1.6, 0.7, 1.3, d.wall, 0, 0, -0.15), box(1.66, 0.06, 1.36, d.roof, 0, 0.7, -0.15), box(1.62, 0.08, 1.32, d.roof, 0, 0.45, -0.15)]; // Thân đỏ, mái trắng, sọc trắng ngang
  parts.push(box(0.5, 0.42, 0.03, '#dee2e6', -0.35, 0, 0.51), box(0.5, 0.42, 0.03, '#dee2e6', 0.35, 0, 0.51)); // 2 cửa cuốn cho xe cứu hoả
  parts.push(box(0.4, 1.3, 0.4, d.wall, 0.55, 0, -0.5), box(0.46, 0.06, 0.46, d.roof, 0.55, 1.3, -0.5), box(0.1, 0.1, 0.03, '#ffd60a', 0.55, 1.05, -0.29)); // Tháp canh, mái tháp, đèn vàng
  parts.push(box(1.9, 0.02, 0.4, PAD, 0, 0, 0.72)); // Sân trước cho xe ra vào
  return parts; // Trả về các khối
} // Hết trạm cứu hoả

function solar(d) { // Điện mặt trời 2x2: 6 tấm pin nghiêng
  const parts = [box(1.9, 0.03, 1.9, d.wall, 0, 0, 0)]; // Nền
  for (const x of [-0.6, 0, 0.6]) for (const z of [-0.45, 0.45]) { // 3 cột, 2 hàng tấm pin
    parts.push(box(0.05, 0.2, 0.05, '#6c757d', x, 0, z)); // Chân đỡ tấm pin
    parts.push(paint(new THREE.BoxGeometry(0.5, 0.03, 0.6).rotateX(-0.45).translate(x, 0.28, z), d.roof)); // Tấm pin xanh đậm nghiêng về phía nắng
  } // Hết tấm pin
  return parts; // Trả về các khối
} // Hết điện mặt trời

function school(d) { // Trường học 2x2: nhà chữ L, cột cờ, sân chơi
  const parts = [box(1.7, 0.6, 0.6, d.wall, 0, 0, -0.55), box(0.6, 0.6, 1.1, d.wall, -0.55, 0, 0.1), box(1.76, 0.06, 0.66, d.roof, 0, 0.6, -0.55), box(0.66, 0.06, 1.16, d.roof, -0.55, 0.6, 0.1)]; // 2 dãy nhà hình chữ L và mái
  for (const x of [-0.1, 0.25, 0.6]) parts.push(box(0.18, 0.18, 0.03, GLASS, x, 0.25, -0.24)); // Cửa sổ lớp học
  parts.push(box(0.22, 0.32, 0.03, DOOR, -0.55, 0, 0.66)); // Cửa chính
  parts.push(box(0.9, 0.02, 0.8, '#e76f51', 0.4, 0, 0.45), box(0.6, 0.025, 0.04, '#ffffff', 0.4, 0, 0.45)); // Sân thể thao màu cam và vạch trắng
  parts.push(cyl(0.015, 0.015, 0.9, 5, '#adb5bd', 0.85, 0, -0.1), box(0.2, 0.12, 0.01, '#d62828', 0.95, 0.75, -0.1), box(0.04, 0.04, 0.012, '#ffd60a', 0.95, 0.79, -0.1)); // Cột cờ, lá cờ đỏ, ngôi sao vàng
  return parts; // Trả về các khối
} // Hết trường học

function villa(d) { // Biệt thự 2x2: nhà 2 tầng, mái chóp, hồ bơi, vườn
  const roof = paint(new THREE.ConeGeometry(0.95, 0.45, 4).rotateY(Math.PI / 4).translate(-0.15, 1.0, -0.25), d.roof); // Mái chóp lớn
  const parts = [box(1.9, 0.02, 1.9, '#74c69d', 0, 0, 0), box(1.2, 0.78, 1.0, d.wall, -0.15, 0, -0.25), roof]; // Vườn cỏ, thân nhà 2 tầng, mái
  for (const x of [-0.5, -0.15, 0.2]) parts.push(box(0.18, 0.2, 0.03, GLASS, x, 0.45, 0.26)); // Cửa sổ tầng 2
  parts.push(box(0.6, 0.3, 0.03, GLASS, -0.35, 0.05, 0.26), box(0.2, 0.36, 0.03, DOOR, 0.2, 0, 0.26)); // Cửa kính lớn tầng 1 và cửa chính
  parts.push(box(0.6, 0.06, 0.5, '#f1f1f1', 0.55, 0, 0.55), box(0.5, 0.065, 0.4, '#4cc9f0', 0.55, 0, 0.55)); // Thành hồ bơi trắng và mặt nước xanh
  parts.push(...treeParts(-0.7, 0.65, 0.8), ...treeParts(0.75, -0.7, 0.8)); // 2 cây trong vườn
  return parts; // Trả về các khối
} // Hết biệt thự

function office(d) { // Tháp văn phòng 2x2: toà nhà kính cao có sọc tầng
  const H = 2.6, parts = [box(1.9, 0.03, 1.9, PAD, 0, 0, 0), box(1.3, H, 1.3, d.wall, 0, 0, 0)]; // Sân và thân tháp kính
  for (let y = 0.3; y < H; y += 0.3) parts.push(box(1.33, 0.05, 1.33, '#f8f9fa', 0, y, 0)); // Các sọc trắng giữa các tầng
  parts.push(box(1.36, 0.1, 1.36, d.roof, 0, H, 0), box(0.4, 0.25, 0.4, '#adb5bd', 0.2, H + 0.1, 0.2), cyl(0.015, 0.015, 0.4, 4, '#495057', -0.35, H + 0.1, -0.35)); // Mái, phòng máy trên nóc, cột ăng ten
  parts.push(box(0.4, 0.3, 0.03, '#495057', 0, 0, 0.66)); // Sảnh ra vào
  return parts; // Trả về các khối
} // Hết tháp văn phòng

function cafe(d) { // Quán cà phê 1x1: nhà nhỏ, ô dù và bàn ngoài sân
  return [box(0.66, 0.42, 0.5, d.wall, 0, 0, -0.15), box(0.72, 0.06, 0.56, d.roof, 0, 0.42, -0.15), box(0.4, 0.24, 0.03, GLASS, -0.08, 0.08, 0.1), box(0.14, 0.3, 0.03, DOOR, 0.22, 0, 0.1), // Thân, mái, cửa kính, cửa
    box(0.5, 0.1, 0.04, d.roof, 0, 0.47, 0.11), box(0.7, 0.02, 0.32, PAD, 0, 0, 0.3), // Biển hiệu và sân
    cyl(0.015, 0.015, 0.3, 4, '#495057', 0.2, 0, 0.3), cone(0.18, 0.1, 8, '#e63946', 0.2, 0.3, 0.3), cyl(0.07, 0.07, 0.12, 8, '#f8f9fa', 0.2, 0, 0.3)]; // Cột dù, ô dù đỏ, bàn tròn
} // Hết quán cà phê

function wind(d) { // Tua bin gió: cột cao, 3 cánh quạt
  const parts = [cyl(0.2, 0.22, 0.06, 8, '#adb5bd', 0, 0, 0), cyl(0.035, 0.06, 1.6, 8, d.wall, 0, 0.06, 0), box(0.1, 0.1, 0.18, d.wall, 0, 1.62, 0)]; // Chân đế, cột, đầu tua bin
  for (let i = 0; i < 3; i++) parts.push(paint(new THREE.BoxGeometry(0.05, 0.6, 0.02).translate(0, 0.3, 0).rotateZ(i * Math.PI * 2 / 3).translate(0, 1.67, 0.1), d.roof)); // 3 cánh quạt cách nhau 120 độ
  return parts; // Trả về các khối
} // Hết tua bin gió

function police(d) { // Đồn công an 2x2: nhà xanh dương, sọc trắng, đèn xanh đỏ
  return [box(1.6, 0.65, 1.2, d.wall, 0, 0, -0.2), box(1.66, 0.06, 1.26, d.roof, 0, 0.65, -0.2), box(1.62, 0.07, 1.22, '#ffffff', 0, 0.3, -0.2), // Thân, mái, sọc trắng
    box(0.3, 0.38, 0.03, '#343a40', 0, 0, 0.41), box(0.9, 0.16, 0.05, d.roof, 0, 0.45, 0.41), // Cửa và biển hiệu
    box(0.1, 0.08, 0.1, '#e03131', -0.06, 0.71, 0.1), box(0.1, 0.08, 0.1, '#1c7ed6', 0.06, 0.71, 0.1), // Đèn đỏ xanh trên mái
    box(1.9, 0.02, 0.5, PAD, 0, 0, 0.66), box(0.36, 0.14, 0.2, '#f8f9fa', 0.5, 0.02, 0.66), box(0.24, 0.1, 0.18, '#1c3d8f', 0.5, 0.16, 0.66)]; // Sân và xe công an đậu trước cửa
} // Hết đồn công an

function water(d) { // Tháp nước: 4 chân, bồn tròn
  const parts = [cyl(0.32, 0.3, 0.35, 10, d.wall, 0, 0.9, 0), cone(0.34, 0.15, 10, d.roof, 0, 1.25, 0)]; // Bồn nước xanh và nắp nón
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) parts.push(box(0.05, 0.9, 0.05, '#868e96', x, 0, z)); // 4 chân đỡ
  return parts; // Trả về các khối
} // Hết tháp nước

function factory(d) { // Nhà máy 3x3: xưởng mái răng cưa, ống khói, bãi hàng
  const parts = [box(2.8, 0.03, 2.8, '#adb5bd', 0, 0, 0), box(2.2, 0.7, 1.6, d.wall, -0.2, 0, -0.3)]; // Sân bê tông và nhà xưởng
  for (let i = 0; i < 4; i++) parts.push(paint(new THREE.BoxGeometry(0.55, 0.3, 1.6).rotateZ(0.5).translate(-1.0 + i * 0.55, 0.78, -0.3), d.roof)); // Mái răng cưa 4 khúc
  parts.push(cyl(0.12, 0.15, 1.6, 8, '#868e96', 1.05, 0, -0.8), cyl(0.125, 0.13, 0.15, 8, '#e03131', 1.05, 1.4, -0.8)); // Ống khói và vạch đỏ
  parts.push(box(0.7, 0.5, 0.03, '#495057', -0.2, 0, 0.51), box(0.4, 0.3, 0.3, '#e8590c', 0.8, 0, 0.9), box(0.4, 0.3, 0.3, '#1971c2', 0.8, 0.3, 0.9)); // Cửa xưởng và 2 thùng hàng
  return parts; // Trả về các khối
} // Hết nhà máy

function pagoda(d) { // Chùa 2x2: nền bậc, 2 tầng mái cong đỏ
  const roofA = paint(new THREE.ConeGeometry(1.05, 0.35, 4).rotateY(Math.PI / 4).translate(0, 0.72, 0), d.roof), roofB = paint(new THREE.ConeGeometry(0.65, 0.4, 4).rotateY(Math.PI / 4).translate(0, 1.2, 0), d.roof); // Mái dưới to, mái trên nhỏ
  return [box(1.8, 0.12, 1.8, '#ced4da', 0, 0, 0), box(1.1, 0.42, 1.1, d.wall, 0, 0.12, 0), roofA, box(0.6, 0.3, 0.6, d.wall, 0, 0.85, 0), roofB, // Nền đá, thân dưới, mái dưới, thân trên, mái trên
    cyl(0.02, 0.02, 0.25, 4, '#fab005', 0, 1.4, 0), box(0.3, 0.3, 0.03, '#a61e4d', 0, 0.12, 0.56), // Chóp vàng và cửa gỗ đỏ
    cyl(0.06, 0.08, 0.28, 6, '#adb5bd', -0.7, 0.12, 0.7), cyl(0.06, 0.08, 0.28, 6, '#adb5bd', 0.7, 0.12, 0.7)]; // 2 cây đèn đá trước sân
} // Hết chùa

function hospital(d) { // Bệnh viện 3x3: toà trắng 3 tầng, chữ thập đỏ, sân đỗ xe cứu thương
  const parts = [box(2.8, 0.03, 2.8, PAD, 0, 0, 0), box(2.2, 1.1, 1.4, d.wall, 0, 0, -0.5), box(2.26, 0.07, 1.46, '#ced4da', 0, 1.1, -0.5)]; // Sân, thân bệnh viện, mái
  for (let f = 0; f < 3; f++) for (const x of [-0.8, -0.4, 0.4, 0.8]) parts.push(box(0.22, 0.18, 0.03, GLASS, x, 0.12 + f * 0.33, 0.21)); // Cửa sổ 3 tầng
  parts.push(box(0.5, 0.15, 0.04, d.roof, 0, 0.75, 0.22), box(0.15, 0.5, 0.04, d.roof, 0, 0.58, 0.22)); // Chữ thập đỏ lớn trên mặt tiền
  parts.push(box(0.4, 0.4, 0.03, GLASS, 0, 0, 0.21), box(0.8, 0.04, 0.5, '#e03131', 0, 0.45, 0.45)); // Cửa kính và mái hiên đỏ
  parts.push(box(0.45, 0.2, 0.24, '#ffffff', 0.85, 0.02, 0.95), box(0.45, 0.05, 0.25, '#e03131', 0.85, 0.12, 0.95)); // Xe cứu thương trắng sọc đỏ
  return parts; // Trả về các khối
} // Hết bệnh viện

function mall(d) { // Trung tâm thương mại 3x3: khối lớn, mặt kính, biển hiệu, bãi đỗ
  const parts = [box(2.8, 0.03, 2.8, '#868e96', 0, 0, 0), box(2.5, 1.0, 1.8, d.wall, 0, 0, -0.4), box(2.56, 0.08, 1.86, d.roof, 0, 1.0, -0.4)]; // Bãi đỗ xe, thân, mái
  parts.push(box(2.0, 0.6, 0.03, GLASS, 0, 0.1, 0.51), box(1.4, 0.2, 0.06, d.roof, 0, 0.75, 0.53), box(1.0, 0.08, 0.07, '#ffffff', 0, 0.8, 0.54)); // Mặt kính, biển hiệu, chữ trắng giả
  for (let i = 0; i < 5; i++) parts.push(box(0.03, 0.005, 0.4, '#f8f9fa', -1.0 + i * 0.5, 0.03, 1.05)); // Vạch kẻ ô đỗ xe
  parts.push(cyl(0.3, 0.3, 0.2, 10, GLASS, 0.6, 1.08, -0.6)); // Mái vòm kính trên nóc
  return parts; // Trả về các khối
} // Hết trung tâm thương mại

function nuclear(d) { // Nhà máy điện hạt nhân 3x3: mái vòm, 2 tháp làm mát to
  return [box(2.8, 0.04, 2.8, '#ced4da', 0, 0, 0), cyl(0.55, 0.55, 0.6, 14, d.wall, -0.6, 0, 0.6), paint(new THREE.SphereGeometry(0.55, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(-0.6, 0.6, 0.6), d.wall), // Nền, thân lò, mái vòm
    box(0.3, 0.3, 0.03, d.roof, -0.6, 0.2, 1.16), // Biển cảnh báo vàng
    cyl(0.45, 0.65, 1.6, 12, '#f1f3f5', 0.6, 0, -0.6), cyl(0.4, 0.55, 1.3, 12, '#e9ecef', -0.6, 0, -0.75), // 2 tháp làm mát
    box(0.9, 0.5, 0.6, '#adb5bd', 0.6, 0, 0.7)]; // Nhà điều khiển
} // Hết điện hạt nhân

function stadium(d) { // Sân vận động 3x3: khán đài quanh sân cỏ
  const parts = [box(2.8, 0.03, 2.8, '#ced4da', 0, 0, 0), box(1.9, 0.05, 1.3, '#2b9348', 0, 0, 0), box(0.03, 0.055, 1.3, '#ffffff', 0, 0, 0)]; // Nền, sân cỏ, vạch giữa sân
  parts.push(box(2.6, 0.45, 0.4, d.roof, 0, 0, -1.15), box(2.6, 0.3, 0.4, d.wall, 0, 0, 1.15), box(0.4, 0.38, 1.9, d.wall, -1.15, 0, 0), box(0.4, 0.38, 1.9, d.wall, 1.15, 0, 0)); // 4 khán đài (khán đài chính cao hơn)
  for (const [x, z] of [[-1.25, -1.25], [1.25, -1.25], [-1.25, 1.25], [1.25, 1.25]]) parts.push(cyl(0.03, 0.03, 1.2, 4, '#868e96', x, 0, z), box(0.2, 0.12, 0.05, '#fff3bf', x, 1.2, z)); // 4 cột đèn ở 4 góc
  return parts; // Trả về các khối
} // Hết sân vận động

const BUILDERS = { house, apartment, shop, power, tree, park, fire, solar, school, villa, office, cafe, wind, police, water, factory, pagoda, hospital, mall, nuclear, stadium }; // Bảng chọn hàm dựng theo loại công trình
const BASE_SIZE = { house: 1, apartment: 1, shop: 2, power: 3, tree: 1, park: 2, fire: 2, solar: 2, school: 2, villa: 2, office: 2, cafe: 1, wind: 1, police: 2, water: 1, factory: 3, pagoda: 2, hospital: 3, mall: 3, nuclear: 3, stadium: 3 }; // Mỗi hàm dựng vốn vẽ cho cỡ bao nhiêu ô
export const makeBuildingMesh = (def) => bake(def.id, () => { // Tạo model cho 1 công trình theo dữ liệu, phóng to theo cỡ ô thật
  const k = def.size / BASE_SIZE[def.kind], v = def.kind === 'apartment' ? Math.min(k, 1.5) : k; // Hệ số phóng ngang, và phóng đứng (nhà cao tầng đã cao theo số tầng nên chỉ phóng đứng tối đa 1,5)
  return BUILDERS[def.kind](def).map((g) => g.scale(k, v, k)); // Dựng các khối rồi phóng từng khối
}); // Hết tạo model công trình

export function makeRoadMesh(mask, ok = true, bridge = false) { // Tạo ô đường; mask cho biết nối về hướng nào (1 Bắc, 2 Đông, 4 Nam, 8 Tây), ok = đã nối cao tốc, bridge = ô cầu bắc qua sông
  return bake('road' + mask + (ok ? '' : 'x') + (bridge ? 'b' : ''), () => { // Mỗi kiểu nối chỉ dựng 1 lần
    const A = ok ? '#55595f' : '#8a4b4b', L = '#f1f1f1', parts = [box(1, 0.025, 1, '#c9c9c9', 0, 0, 0), box(0.7, 0.04, 0.7, A, 0, 0, 0)]; // Vỉa hè xám nhạt và mặt nhựa ở giữa
    if (mask & 1) parts.push(box(0.7, 0.04, 0.15, A, 0, 0, -0.425), box(0.04, 0.045, 0.16, L, 0, 0, -0.33)); // Nối lên Bắc: kéo mặt nhựa tới mép và vạch kẻ
    if (mask & 2) parts.push(box(0.15, 0.04, 0.7, A, 0.425, 0, 0), box(0.16, 0.045, 0.04, L, 0.33, 0, 0)); // Nối sang Đông
    if (mask & 4) parts.push(box(0.7, 0.04, 0.15, A, 0, 0, 0.425), box(0.04, 0.045, 0.16, L, 0, 0, 0.33)); // Nối xuống Nam
    if (mask & 8) parts.push(box(0.15, 0.04, 0.7, A, -0.425, 0, 0), box(0.16, 0.045, 0.04, L, -0.33, 0, 0)); // Nối sang Tây
    if (mask === 5) parts.push(box(0.04, 0.045, 0.16, L, 0, 0, 0)); // Đường thẳng dọc thì thêm vạch giữa
    if (mask === 10) parts.push(box(0.16, 0.045, 0.04, L, 0, 0, 0)); // Đường thẳng ngang thì thêm vạch giữa
    if (bridge) { // Ô cầu: thêm lan can ở các cạnh không nối đường và trụ cầu chìm xuống nước
      parts.push(box(1, 0.03, 1, '#9c8f80', 0, -0.03, 0)); // Mặt cầu bằng đá nằm dưới mặt đường
      if (!(mask & 1)) parts.push(box(1, 0.14, 0.05, '#e9ecef', 0, 0.02, -0.475)); // Lan can cạnh Bắc
      if (!(mask & 2)) parts.push(box(0.05, 0.14, 1, '#e9ecef', 0.475, 0.02, 0)); // Lan can cạnh Đông
      if (!(mask & 4)) parts.push(box(1, 0.14, 0.05, '#e9ecef', 0, 0.02, 0.475)); // Lan can cạnh Nam
      if (!(mask & 8)) parts.push(box(0.05, 0.14, 1, '#e9ecef', -0.475, 0.02, 0)); // Lan can cạnh Tây
      for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) parts.push(box(0.08, 0.2, 0.08, '#ced4da', x, 0, z)); // 4 cột nhỏ ở 4 góc lan can
    } // Hết phần cầu
    return parts; // Trả về các khối
  }, plainBaked); // Hết dựng đường (đường không phủ tuyết)
} // Hết hàm đường

const PEOPLE = [ // 5 mẫu người dân
  { skin: '#f1c27d', shirt: '#3a86ff', pants: '#3d5a80', hair: '#1b1b1b', style: 'short' }, // Mẫu 1: nam, áo sơ mi xanh, quần jean, tóc đen ngắn
  { skin: '#e0ac69', shirt: '#e63946', pants: '#e0ac69', hair: '#6f4e37', style: 'long', dress: true }, // Mẫu 2: nữ, váy đỏ, tóc nâu dài
  { skin: '#f1c27d', shirt: '#f8f9fa', pants: '#7f5539', hair: '#ced4da', style: 'short' }, // Mẫu 3: ông cụ, áo trắng, quần nâu, tóc bạc
  { skin: '#c68642', shirt: '#ffd60a', pants: '#2a9d8f', hair: '#1b1b1b', style: 'short', scale: 0.75 }, // Mẫu 4: trẻ em, áo vàng, nhỏ hơn
  { skin: '#c68642', shirt: '#52b788', pants: '#212529', hair: '#1b1b1b', style: 'pony' }, // Mẫu 5: nữ, áo xanh lá, quần đen, tóc buộc
]; // Hết danh sách người
export const PERSON_KINDS = PEOPLE.length; // Số mẫu người (chỉ tính dân thường)
const THIEF = PEOPLE.length; PEOPLE.push({ skin: '#e0ac69', shirt: '#212529', pants: '#343a40', hair: '#212529', style: 'short', thief: true }); // Mẫu kẻ trộm: đồ đen, đeo mặt nạ, vác bao tải (không nằm trong nhóm dân ngẫu nhiên)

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
  if (s.thief) { add(0.09, 0.022, 0.088, '#111111', 0, 0.292, 0.002); add(0.016, 0.012, 0.004, '#ffffff', -0.018, 0.292, 0.046); add(0.016, 0.012, 0.004, '#ffffff', 0.018, 0.292, 0.046); add(0.12, 0.13, 0.1, '#c9a66b', 0, 0.22, -0.09); add(0.11, 0.012, 0.012, '#f8f9fa', 0, 0.2, 0.034); add(0.11, 0.012, 0.012, '#f8f9fa', 0, 0.16, 0.034); } // Trộm: băng che mắt đen có lỗ mắt trắng, bao tải sau lưng, áo sọc trắng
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


export function makeHighway(z0, z1) { // Cao tốc 6 làn chạy ngang hết bản đồ, chiếm các hàng ô z0..z1 (toạ độ 3D), có dải phân cách giữa
  return bake('highway', () => { // Chỉ dựng 1 lần
    const W = z1 - z0, L = 500, mid = (z0 + z1) / 2, parts = [box(L, 0.03, W, '#b0b0b0', 0, 0, mid), box(L, 0.045, W - 0.1, '#43474d', 0, 0, mid)]; // Lề xám nhạt và mặt nhựa sẫm dài 500 ô
    parts.push(box(L, 0.16, 0.1, '#e9ecef', 0, 0, mid), box(L, 0.05, 0.04, '#ffd60a', 0, 0.16, mid)); // Dải phân cách bê tông ở giữa, viền vàng trên nóc
    for (const e of [z0 + 0.08, z1 - 0.08]) parts.push(box(L, 0.05, 0.03, '#f8f9fa', 0, 0, e)); // Vạch trắng liền 2 mép đường
    const lane = (W / 2 - 0.15) / 3; // Bề rộng 1 làn (mỗi chiều 3 làn)
    for (const side of [-1, 1]) for (const i of [1, 2]) { // 2 vạch đứt chia 3 làn ở mỗi chiều
      const z = mid + side * (0.1 + lane * i); // Vị trí vạch
      for (let x = -150; x < 150; x += 1.5) parts.push(box(0.6, 0.05, 0.03, '#f8f9fa', x, 0, z)); // Vạch đứt khúc dài 0,6 cách 1,5 (chỉ vẽ đoạn giữa cho nhẹ máy)
    } // Hết vạch làn
    return parts; // Trả về các khối
  }, plainBaked); // Hết dựng cao tốc (không phủ tuyết)
} // Hết hàm cao tốc
export const highwayLanes = (z0, z1) => { const W = z1 - z0, mid = (z0 + z1) / 2, lane = (W / 2 - 0.15) / 3; return [0, 1, 2].map((i) => mid + 0.1 + lane * (i + 0.5)).concat([0, 1, 2].map((i) => mid - 0.1 - lane * (i + 0.5))); }; // Tâm 6 làn: 3 làn đầu phía Nam (xe chạy sang Đông), 3 làn sau phía Bắc (xe chạy sang Tây)
export const makeThief = () => makePerson(THIEF); // Tạo kẻ trộm cho minigame Bắt trộm

// ===== Model trang trí cho cảnh sống động (đèn, thú, chim, thuyền, tàu, trực thăng, khinh khí cầu, mây) =====
const LAMP = '#fff3b0'; // Màu bóng đèn (nằm trong nhóm sáng ban đêm)
export const lampGeo = () => mergeGeometries([cyl(0.022, 0.03, 0.62, 5, '#495057', 0, 0, 0), box(0.2, 0.03, 0.04, '#495057', -0.08, 0.6, 0), box(0.09, 0.05, 0.07, LAMP, -0.16, 0.56, 0)]); // Đèn đường nhỏ: cột, cần ngang, bóng đèn (đèn chìa về phía -x)
export const hwyLampGeo = () => mergeGeometries([cyl(0.04, 0.05, 1.3, 6, '#6c757d', 0, 0, 0), box(1.1, 0.04, 0.06, '#6c757d', 0, 1.28, 0), box(0.16, 0.06, 0.12, LAMP, -0.5, 1.22, 0), box(0.16, 0.06, 0.12, LAMP, 0.5, 1.22, 0)]); // Đèn cao tốc: cột cao giữa dải phân cách, 2 cần chìa sang 2 chiều đường
export const poolGeo = (r) => new THREE.CircleGeometry(r, 16).rotateX(-Math.PI / 2); // Vầng sáng tròn nằm trên mặt đất

const rigBake = (name, parts) => bake(name, () => parts.map(([w, h, d, color, x, y, z]) => box(w, h, d, color, x, y - h / 2, z)), plainBaked); // Gộp các khối (toạ độ là tâm khối) thành 1 vật thể để vẽ 1 lần
function pivot(g, x, y, z, mesh) { const p = new THREE.Group(); p.position.set(x, y, z); if (mesh) p.add(mesh); g.add(p); return p; } // Tạo khớp xoay (chân, cánh, cổ) gắn vào nhóm, kèm phần model đi theo khớp

export function makeDeer(buck) { // Con hươu, mặt nhìn về +z; buck = hươu đực có gạc
  const C = '#a0703f', g = new THREE.Group(); g.add(rigBake('deerBody', [[0.2, 0.18, 0.5, C, 0, 0.36, 0], [0.12, 0.08, 0.06, '#f8f9fa', 0, 0.42, -0.26]])); // Thân nâu và đuôi trắng (gộp 1 khối)
  const legs = [[-0.07, 0.17], [0.07, 0.17], [-0.07, -0.17], [0.07, -0.17]].map(([x, z]) => pivot(g, x, 0.3, z, rigBake('deerLeg', [[0.05, 0.3, 0.05, '#7f5539', 0, -0.15, 0]]))); // 4 chân có khớp ở hông
  const head = [[0.09, 0.22, 0.09, C, 0, 0.1, 0.02], [0.11, 0.11, 0.2, C, 0, 0.22, 0.1], [0.05, 0.05, 0.04, '#212529', 0, 0.22, 0.21], [0.04, 0.08, 0.02, C, -0.06, 0.3, 0.04], [0.04, 0.08, 0.02, C, 0.06, 0.3, 0.04]]; // Cổ, đầu, mũi đen, 2 tai
  if (buck) head.push([0.02, 0.16, 0.02, '#d9c7a6', -0.05, 0.36, 0.04], [0.02, 0.16, 0.02, '#d9c7a6', 0.05, 0.36, 0.04], [0.1, 0.02, 0.02, '#d9c7a6', -0.07, 0.4, 0.04], [0.1, 0.02, 0.02, '#d9c7a6', 0.07, 0.4, 0.04]); // Gạc hươu đực
  const neck = pivot(g, 0, 0.42, 0.22, rigBake(buck ? 'deerHeadB' : 'deerHead', head)); // Cổ và đầu gộp 1 khối, xoay quanh khớp cổ
  g.userData = { legs, neck }; g.scale.setScalar(1.2); return g; // Nhớ chân và cổ để làm động tác đi, cúi ăn cỏ
} // Hết hươu

export function makeBird() { // Con chim nhỏ, bay về hướng +x
  const g = new THREE.Group(); g.add(rigBake('birdBody', [[0.18, 0.06, 0.07, '#343a40', 0, 0, 0], [0.06, 0.05, 0.05, '#212529', 0.11, 0.02, 0], [0.04, 0.02, 0.02, '#f4a261', 0.15, 0.02, 0]])); // Thân, đầu, mỏ cam (gộp 1 khối)
  const wings = [-1, 1].map((s) => pivot(g, 0, 0.02, s * 0.03, rigBake(s < 0 ? 'wingL' : 'wingR', [[0.1, 0.015, 0.2, '#495057', 0, 0, s * 0.1]]))); // 2 cánh có khớp ở vai
  g.userData = { wings }; return g; // Nhớ cánh để vỗ
} // Hết chim

const BOATS = [ // 3 mẫu thuyền, mũi hướng +x
  () => [box(0.7, 0.12, 0.28, '#f8f9fa', 0, 0, 0), box(0.7, 0.03, 0.29, '#1d70b8', 0, 0.06, 0), box(0.12, 0.06, 0.2, '#f8f9fa', 0.38, 0.03, 0), box(0.26, 0.14, 0.22, '#bde0fe', -0.05, 0.12, 0), box(0.28, 0.02, 0.24, '#f8f9fa', -0.05, 0.26, 0)], // Ca nô trắng sọc xanh, cabin kính
  () => [box(0.6, 0.1, 0.24, '#8d5524', 0, 0, 0), box(0.62, 0.02, 0.26, '#6b4226', 0, 0.1, 0), cyl(0.012, 0.012, 0.75, 4, '#6b4226', 0.02, 0.1, 0), paint(new THREE.ConeGeometry(0.22, 0.6, 3).scale(1, 1, 0.12).translate(-0.12, 0.45, 0), '#f8f9fa')], // Thuyền buồm gỗ, buồm trắng
  () => [box(0.5, 0.08, 0.2, '#e76f51', 0, 0, 0), box(0.5, 0.02, 0.22, '#f4a261', 0, 0.08, 0), box(0.05, 0.03, 0.18, '#6b4226', 0, 0.07, 0)], // Thuyền chèo nhỏ màu cam
]; // Hết mẫu thuyền
export const BOAT_KINDS = BOATS.length; // Số mẫu thuyền
export const makeBoat = (i) => bake('boat' + i, BOATS[i], plainBaked); // Tạo thuyền mẫu i
export const makeWake = () => bake('wake', () => [box(0.6, 0.01, 0.05, '#f1faee', -0.6, 0.04, 0.12).rotateY(-0.22), box(0.6, 0.01, 0.05, '#f1faee', -0.6, 0.04, -0.12).rotateY(0.22), box(0.4, 0.01, 0.1, '#e9f5fb', -0.55, 0.04, 0)], plainBaked); // Vệt nước trắng chữ V sau đuôi thuyền

export function makeTrainCar(loco) { // 1 toa tàu hoả, đầu hướng +x; loco = đầu máy
  return bake(loco ? 'loco' : 'wagon', () => { // Mỗi loại chỉ dựng 1 lần
    const parts = [box(1.5, 0.1, 0.42, '#343a40', 0, 0.08, 0)]; // Sàn toa và gầm
    for (const x of [-0.5, 0.5]) for (const z of [-0.16, 0.16]) parts.push(paint(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8).rotateX(Math.PI / 2).translate(x, 0.08, z), '#212529')); // 4 bánh sắt
    if (loco) parts.push(box(1.0, 0.42, 0.4, '#c1121f', -0.2, 0.18, 0), box(0.45, 0.3, 0.4, '#c1121f', 0.5, 0.18, 0), box(0.2, 0.16, 0.41, '#bde0fe', -0.45, 0.36, 0), box(0.04, 0.12, 0.3, '#bde0fe', 0.73, 0.32, 0), box(1.52, 0.05, 0.42, '#ffd60a', 0, 0.26, 0), box(0.04, 0.06, 0.08, LAMP, 0.74, 0.22, 0)); // Đầu máy đỏ: thân, mũi, cửa kính lái, kính trước, sọc vàng, đèn pha
    else { parts.push(box(1.44, 0.4, 0.4, '#2a9d8f', 0, 0.18, 0), box(1.48, 0.05, 0.42, '#264653', 0, 0.58, 0)); for (let x = -0.5; x <= 0.51; x += 0.25) for (const z of [0.201, -0.201]) parts.push(box(0.17, 0.13, 0.01, '#cfe8ff', x, 0.36, z)); } // Toa khách xanh, mái sẫm, dãy cửa sổ 2 bên (sáng ban đêm)
    return parts; // Trả về các khối
  }, plainBaked); // Không phủ tuyết
} // Hết toa tàu

export function makeHelicopter() { // Trực thăng, mũi hướng +x
  const g = new THREE.Group(); // Nhóm chứa
  g.add(bake('heli', () => [box(0.7, 0.32, 0.34, '#e63946', 0, 0.12, 0), box(0.24, 0.24, 0.3, '#bde0fe', 0.38, 0.16, 0), box(0.8, 0.08, 0.08, '#e63946', -0.7, 0.3, 0), box(0.08, 0.22, 0.04, '#f8f9fa', -1.08, 0.32, 0), box(0.8, 0.03, 0.03, '#495057', 0, 0, 0.16), box(0.8, 0.03, 0.03, '#495057', 0, 0, -0.16), box(0.03, 0.12, 0.03, '#495057', 0, 0.03, 0.16), box(0.03, 0.12, 0.03, '#495057', 0, 0.03, -0.16), cyl(0.03, 0.03, 0.1, 6, '#495057', 0, 0.44, 0)], plainBaked)); // Thân đỏ, kính buồng lái, đuôi, cánh đuôi, 2 càng đáp
  const rotor = bake('rotor', () => [box(1.8, 0.015, 0.07, '#212529', 0, 0, 0), box(0.07, 0.015, 1.8, '#212529', 0, 0, 0)], plainBaked); rotor.position.y = 0.54; g.add(rotor); // Cánh quạt chính hình chữ thập
  const tail = bake('tailrotor', () => [box(0.36, 0.04, 0.012, '#212529', 0, 0, 0)], plainBaked); tail.position.set(-1.08, 0.36, 0.04); g.add(tail); // Cánh quạt đuôi
  const blink = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: '#ff2d2d' })); blink.position.set(-1.1, 0.45, 0); g.add(blink); // Đèn đỏ nhấp nháy ở đuôi
  g.userData = { rotor, tail, blink }; return g; // Nhớ cánh quạt và đèn để làm chuyển động
} // Hết trực thăng

export function makeBalloon(colors) { // Khinh khí cầu có các múi màu xen kẽ
  const env = new THREE.SphereGeometry(1, 12, 10).scale(1, 1.2, 1); env.deleteAttribute('uv'); const geo = env.toNonIndexed(); // Quả cầu hơi dài theo chiều đứng
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(); // Mảng màu cho từng đỉnh
  for (let i = 0; i < p.count; i += 3) { const a = Math.atan2((p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3); c.set(colors[Math.floor((a + Math.PI) / (Math.PI * 2) * 12) % colors.length]); for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3); } // Tô màu từng tam giác theo múi (góc quanh trục đứng)
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(p.count), 1)); geo.translate(0, 1.9, 0); // Gắn màu, cờ không sáng, nâng quả cầu lên trên giỏ
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, plainBaked)); // Quả cầu
  g.add(bake('basket', () => [box(0.36, 0.28, 0.36, '#8d5524', 0, 0, 0), box(0.4, 0.04, 0.4, '#6b4226', 0, 0.28, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => box(0.015, 0.7, 0.015, '#495057', x * 0.17, 0.3, z * 0.17)), cyl(0.06, 0.08, 0.08, 6, '#ffb703', 0, 0.4, 0)], plainBaked)); // Giỏ mây, 4 dây, đầu đốt lửa vàng
  return g; // Trả về khinh khí cầu
} // Hết khinh khí cầu

export function cloudGeo(rand) { // Đám mây low-poly ghép từ vài khối 20 mặt
  const parts = []; const n = 4 + Math.floor(rand() * 3); // Số cục mây
  for (let i = 0; i < n; i++) { const r = 1.6 + rand() * 1.6, g = new THREE.IcosahedronGeometry(r, 0); g.translate((i - n / 2) * 2 + rand(), rand() * 0.8, (rand() - 0.5) * 2.5); g.scale(1, 0.6, 1); parts.push(g); } // Các cục tròn dẹt nối nhau theo chiều ngang
  return mergeGeometries(parts); // Gộp thành 1 đám mây
} // Hết mây
export { box as mbox, cyl as mcyl }; // Cho file cảnh dùng chung hàm dựng khối hộp và khối trụ có màu
