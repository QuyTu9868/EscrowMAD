// Dựng mọi model 3D bằng code: ghép các khối hộp, nón, trụ màu trơn (style low-poly phẳng)
import * as THREE from 'three'; // Thư viện vẽ 3D
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; // Bộ đọc file model .glb vẽ bằng Blender (có sẵn trong Three.js)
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

const blend = new Map(); // Model vẽ bằng Blender đã tải: tên -> { geo: lưới, map: ảnh màu đã nướng bóng }
const texMats = new Map(); // Kho chất liệu có ảnh màu, theo chất liệu gốc và ảnh
function texMat(base, map) { // Chất liệu giống chất liệu gốc (đèn đêm, tuyết) nhưng lấy màu từ ảnh nướng của Blender
  const k = base.uuid + map.uuid; // Khoá tra kho
  if (!texMats.has(k)) { const m = new THREE.MeshLambertMaterial({ map }); m.onBeforeCompile = base.onBeforeCompile; const key = base.customProgramCacheKey(); m.customProgramCacheKey = () => key + '-tex'; texMats.set(k, m); } // Chưa có thì tạo: dùng chung phần sửa chương trình vẽ của chất liệu gốc
  return texMats.get(k); // Trả về chất liệu
} // Hết chất liệu ảnh
export function addBlend(name, scene) { // Nhận 1 model Blender đã tải, đổi thành lưới dùng được trong game
  let mesh = null; scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; }); // Lấy khối lưới đầu tiên trong file
  if (!mesh) return; // File rỗng thì bỏ qua
  const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), c = geo.attributes.color, n = geo.attributes.position.count, glow = new Float32Array(n); // Sao chép lưới về đúng vị trí, đọc lớp màu đánh dấu
  if (c) for (let i = 0; i < n; i++) glow[i] = c.getX(i) < 0.5 ? 1 : 0; // Màu đánh dấu đen = kính hoặc đèn (sáng ban đêm), trắng = thân
  geo.deleteAttribute('color'); geo.setAttribute('glow', new THREE.BufferAttribute(glow, 1)); // Bỏ lớp màu đánh dấu, thay bằng cờ sáng ban đêm
  blend.set(name, { geo, map: mesh.material.map }); // Lưu vào kho
} // Hết nhận model

export const blendModel = (name) => blend.get(name); // Lấy model Blender theo tên (lưới và ảnh màu), chưa có thì trả về undefined

function bake(name, build, material = bakedMaterial) { // Gộp các khối thành 1 model, có lưu lại để dùng chung; có bản Blender thì dùng bản Blender
  if (!geoCache.has(name)) { const parts = build(); if (globalThis.__dumpParts) globalThis.__dumpParts(name, parts); geoCache.set(name, blend.get(fileName(name)) || { geo: mergeGeometries(parts) }); } // Chưa có trong kho thì dựng (lúc xuất cho Blender thì ghi lại các khối)
  const c = geoCache.get(name); // Lấy từ kho
  return new THREE.Mesh(c.geo, c.map ? texMat(material, c.map) : material); // Tạo vật thể mới dùng khối trong kho
} // Hết hàm gộp

const GLASS = '#cfe8ff', DOOR = '#6b4226', PAD = '#d6ccc2'; // Màu kính, cửa gỗ, nền gạch dùng chung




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

// ----- Mẫu riêng cho từng công trình nhà ở và kinh doanh (vẽ đúng cỡ ô thật, không phóng to) -----
function roof(w, h, d, color, x, y, z, rx = 1, rz = 0) { // Mái dốc: hộp bị bóp đỉnh vào giữa; rx, rz là độ dài nóc so với chiều ngang, chiều sâu (1,0 = mái 2 dốc; 0,1 = mái chữ A; 0.4,0 = mái 4 mái; 0,0 = mái chóp)
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position; // Hộp gốc và danh sách đỉnh
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * rx); p.setZ(i, p.getZ(i) * rz); } // Kéo các đỉnh trên cùng vào giữa để thành mặt dốc
  g.computeVertexNormals(); // Tính lại hướng các mặt để tuyết mùa đông phủ đúng lên mái dốc
  return paint(g.translate(x, y + h / 2, z), color); // Đặt mái vào chỗ và tô màu
} // Hết mái dốc
const win = (w, h, x, y, z) => box(w, h, 0.014, GLASS, x, y, z); // Cửa sổ kính ở mặt trước (sáng đèn ban đêm)
const swin = (w, h, x, y, z) => box(0.014, h, w, GLASS, x, y, z); // Cửa sổ kính ở mặt hông
const bush = (x, z, r, color = '#2f9e44') => paint(new THREE.SphereGeometry(r, 6, 4).translate(x, r * 0.8, z), color); // Bụi cây tròn
const tilt = (w, h, d, color, x, y, z, ax) => paint(new THREE.BoxGeometry(w, h, d).rotateX(ax).translate(x, y, z), color); // Tấm nghiêng (mái hiên, tấm pin), toạ độ là tâm tấm
const CAR_SCALE = 0.7; // Xe nhỏ lại 30% cho cân với nhà và người
function car(x, z, color, rot = 0) { // Xe hơi nhỏ đậu tại (x, z); rot = góc xoay (Math.PI / 2 là đầu xe quay ra đường)
  const parts = [box(0.3, 0.07, 0.15, color, 0, 0.03, 0), box(0.16, 0.06, 0.13, '#a5d8ff', -0.02, 0.1, 0), box(0.17, 0.014, 0.136, color, -0.02, 0.16, 0)]; // Thân xe, kính xe, nóc xe
  for (const [a, b] of [[-0.1, -0.07], [0.1, -0.07], [-0.1, 0.07], [0.1, 0.07]]) parts.push(paint(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 8).rotateX(Math.PI / 2).translate(a, 0.035, b), '#222222')); // 4 bánh xe
  return parts.map((g) => g.scale(CAR_SCALE, CAR_SCALE, CAR_SCALE).rotateY(rot).translate(x, 0, z)); // Thu nhỏ, xoay rồi đặt xe vào chỗ
} // Hết xe hơi
function palm(x, z, s = 1) { // Cây cọ: thân mảnh và 6 tàu lá xoè
  const parts = [cyl(0.025 * s, 0.04 * s, 0.6 * s, 5, '#8d6e4a', x, 0, z)]; // Thân cây
  for (let i = 0; i < 6; i++) parts.push(paint(new THREE.BoxGeometry(0.34 * s, 0.015, 0.08 * s).translate(0.16 * s, 0, 0).rotateZ(-0.4).rotateY(i * Math.PI / 3).translate(x, 0.6 * s, z), '#40916c')); // Tàu lá chĩa ra 6 hướng, rủ xuống
  return parts; // Trả về các khối
} // Hết cây cọ
const umbrella = (x, z, color) => [cyl(0.012, 0.012, 0.3, 4, '#495057', x, 0, z), cone(0.17, 0.08, 8, color, x, 0.28, z), cyl(0.07, 0.07, 0.11, 8, '#f8f9fa', x, 0, z)]; // Bàn tròn có ô dù

function houseBlue(d) { // Nhà phố hiện đại 2 tầng: tầng trên màu xanh đua ra, ban công kính, garage bên phải, xe đỏ đậu trước
  return [box(0.92, 0.01, 0.92, '#74c69d', 0, 0, 0), // Bãi cỏ
    box(0.5, 0.3, 0.5, '#f1f3f5', -0.17, 0, -0.15), box(0.6, 0.27, 0.58, d.wall, -0.12, 0.3, -0.13), box(0.64, 0.035, 0.62, d.roof, -0.12, 0.57, -0.13), // Tầng trệt trắng, tầng 2 xanh đua ra, mái bằng
    box(0.32, 0.028, 0.14, '#dee2e6', -0.2, 0.3, 0.23), box(0.32, 0.08, 0.012, '#a5d8ff', -0.2, 0.33, 0.295), win(0.2, 0.2, -0.2, 0.33, 0.165), // Ban công: sàn, lan can kính, cửa kính ra ban công
    win(0.12, 0.12, 0.06, 0.38, 0.165), box(0.1, 0.2, 0.014, DOOR, -0.3, 0, 0.105), win(0.14, 0.12, -0.12, 0.1, 0.105), swin(0.16, 0.12, -0.425, 0.38, -0.1), // Cửa sổ tầng 2, cửa chính, cửa sổ tầng trệt, cửa sổ hông
    box(0.28, 0.27, 0.46, '#e9ecef', 0.3, 0, -0.12), box(0.3, 0.03, 0.48, d.roof, 0.3, 0.27, -0.12), box(0.22, 0.18, 0.014, '#868e96', 0.3, 0, 0.115), // Garage: thân, mái, cửa cuốn
    box(0.26, 0.008, 0.33, '#adb5bd', 0.3, 0, 0.29), // Lối xe vào (xe đỏ thêm ở LOT_CARS)
    box(0.08, 0.008, 0.33, PAD, -0.3, 0, 0.29), bush(-0.08, 0.32, 0.06), bush(-0.42, 0.38, 0.05, '#e64980')]; // Lối đi bộ, bụi cây, bụi hoa
} // Hết nhà xanh

function houseOrange(d) { // Nhà cấp 4 mái ngói cam: hiên có cột trắng, cửa chớp xanh, mái che xe bên hông, hòm thư
  const p = [box(0.92, 0.01, 0.92, '#74c69d', 0, 0, 0), box(0.58, 0.32, 0.44, d.wall, -0.14, 0, -0.16), roof(0.68, 0.22, 0.56, d.roof, -0.14, 0.32, -0.16), // Cỏ, thân nhà, mái ngói 2 dốc
    box(0.6, 0.02, 0.16, PAD, -0.14, 0, 0.14), box(0.62, 0.025, 0.2, d.roof, -0.14, 0.3, 0.15), // Nền hiên và mái hiên
    box(0.1, 0.21, 0.014, DOOR, -0.14, 0, 0.065), win(0.1, 0.1, -0.34, 0.1, 0.065), win(0.1, 0.1, 0.06, 0.1, 0.065)]; // Cửa chính và 2 cửa sổ
  for (const x of [-0.41, -0.27, -0.01, 0.13]) p.push(box(0.035, 0.1, 0.014, '#2b8a3e', x, 0.1, 0.067)); // Cánh cửa chớp xanh 2 bên mỗi cửa sổ
  for (const x of [-0.41, 0.13]) p.push(box(0.03, 0.3, 0.03, '#f8f9fa', x, 0, 0.21)); // 2 cột hiên trắng
  for (const [x, z] of [[0.22, -0.3], [0.42, -0.3], [0.22, 0.3], [0.42, 0.3]]) p.push(box(0.025, 0.26, 0.025, '#868e96', x, 0, z)); // 4 cột mái che xe
  p.push(box(0.27, 0.02, 0.68, '#dee2e6', 0.32, 0.26, 0), box(0.24, 0.008, 0.9, '#adb5bd', 0.32, 0, 0)); // Mái che xe, sân xe (xe xanh thêm ở LOT_CARS)
  p.push(box(0.03, 0.1, 0.03, '#495057', 0.05, 0, 0.42), box(0.07, 0.05, 0.05, '#e03131', 0.05, 0.1, 0.42), bush(-0.4, 0.38, 0.05, '#f783ac'), bush(-0.27, 0.4, 0.045), bush(-0.4, -0.42, 0.06)); // Hòm thư đỏ, bụi hoa, bụi cây
  return p; // Trả về các khối
} // Hết nhà cam

function houseWood(d) { // Nhà gỗ kiểu nhà núi: mái chữ A dốc, vách gỗ ghép, ống khói đá, sàn gỗ có lan can, đống củi
  const p = [box(0.92, 0.01, 0.92, '#74c69d', 0, 0, 0), box(0.56, 0.06, 0.58, '#868e96', 0, 0, -0.1), box(0.5, 0.3, 0.52, d.wall, 0, 0.06, -0.1), roof(0.66, 0.46, 0.64, d.roof, 0, 0.36, -0.1, 0, 1)]; // Cỏ, chân đá, thân gỗ, mái chữ A
  for (let y = 0.12; y < 0.36; y += 0.07) p.push(box(0.51, 0.012, 0.53, '#8d5a2b', 0, y, -0.1)); // Các đường ghép gỗ ngang
  p.push(roof(0.26, 0.2, 0.014, GLASS, 0, 0.38, 0.225, 0, 1), box(0.12, 0.22, 0.014, d.roof, 0.11, 0.06, 0.165), win(0.12, 0.1, -0.12, 0.16, 0.165)); // Cửa kính tam giác trên đầu hồi, cửa gỗ, cửa sổ
  p.push(box(0.1, 0.78, 0.1, '#868e96', -0.2, 0, -0.32), box(0.12, 0.04, 0.12, '#495057', -0.2, 0.78, -0.32)); // Ống khói đá và miệng ống
  p.push(box(0.62, 0.05, 0.2, '#a47148', 0, 0, 0.27), box(0.62, 0.02, 0.02, d.roof, 0, 0.17, 0.36), box(0.02, 0.17, 0.2, d.roof, -0.3, 0, 0.27), box(0.02, 0.17, 0.2, d.roof, 0.3, 0, 0.27)); // Sàn gỗ trước nhà và lan can 3 phía
  for (const x of [-0.2, -0.1, 0.0]) p.push(box(0.015, 0.12, 0.015, d.roof, x, 0.05, 0.36)); // Các cọc lan can
  for (const [y, z] of [[0, 0.06], [0, 0.11], [0.05, 0.085]]) p.push(paint(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 6).rotateZ(Math.PI / 2).translate(0.37, y + 0.025, z), '#8d5a2b')); // Đống củi xếp bên hông
  p.push(...treeParts(-0.36, 0.32, 0.65), ...treeParts(0.34, -0.38, 0.8)); // 2 cây thông
  return p; // Trả về các khối
} // Hết nhà gỗ

function houseRed(d) { // Nhà 2 tầng kiểu Âu: mái 4 mái ngói đỏ, ban công trên hiên, garage đôi, xe trắng, hàng rào gỗ trắng
  const p = [box(1.9, 0.01, 1.9, '#74c69d', 0, 0, 0), box(1.0, 0.84, 0.8, d.wall, -0.38, 0, -0.42), roof(1.14, 0.42, 0.94, d.roof, -0.38, 0.84, -0.42, 0.45, 0), // Cỏ, thân 2 tầng, mái 4 mái
    box(0.1, 0.36, 0.1, '#8d5524', -0.7, 0.95, -0.6), // Ống khói gạch
    box(0.66, 0.5, 0.76, '#e6ccb2', 0.47, 0, -0.4), roof(0.76, 0.3, 0.86, d.roof, 0.47, 0.5, -0.4, 0, 1), box(0.52, 0.36, 0.014, '#dee2e6', 0.47, 0, -0.015)]; // Garage: thân, mái 2 dốc, cửa cuốn đôi
  for (let y = 0.06; y < 0.36; y += 0.07) p.push(box(0.52, 0.008, 0.02, '#adb5bd', 0.47, y, -0.01)); // Đường kẻ ngang trên cửa garage
  p.push(box(0.56, 0.016, 0.92, '#adb5bd', 0.47, 0, 0.5)); // Sân xe (cao hơn mặt cỏ 1 chút để nướng bóng không bị đen) (xe trắng thêm ở LOT_CARS)
  p.push(box(0.52, 0.03, 0.3, '#f8f9fa', -0.5, 0.42, 0.13), box(0.52, 0.1, 0.015, '#f8f9fa', -0.5, 0.45, 0.28), box(0.035, 0.42, 0.035, '#f8f9fa', -0.74, 0, 0.26), box(0.035, 0.42, 0.035, '#f8f9fa', -0.26, 0, 0.26)); // Ban công trên hiên: sàn, lan can, 2 cột
  p.push(box(0.14, 0.28, 0.014, DOOR, -0.5, 0, -0.015), win(0.22, 0.24, -0.5, 0.47, -0.015), win(0.16, 0.16, -0.06, 0.14, -0.015), win(0.16, 0.16, -0.06, 0.55, -0.015), win(0.12, 0.16, -0.8, 0.14, -0.015)); // Cửa chính, cửa ra ban công, các cửa sổ mặt tiền
  p.push(swin(0.2, 0.16, -0.885, 0.14, -0.45), swin(0.2, 0.16, -0.885, 0.55, -0.45)); // Cửa sổ hông
  p.push(box(0.16, 0.016, 0.9, PAD, -0.5, 0, 0.5), bush(-0.3, 0.1, 0.07, '#f783ac'), bush(-0.78, 0.36, 0.08), ...treeParts(-0.75, 0.62, 0.9)); // Lối đi, bụi hoa, bụi cây, cây
  for (const [a, b] of [[-0.93, -0.6], [-0.4, 0.17]]) { p.push(box(b - a, 0.02, 0.02, '#f8f9fa', (a + b) / 2, 0.08, 0.9)); for (let x = a; x <= b + 0.01; x += 0.1) p.push(box(0.022, 0.12, 0.022, '#f8f9fa', x, 0, 0.9)); } // Hàng rào gỗ trắng 2 đoạn, chừa lối vào
  return p; // Trả về các khối
} // Hết nhà đỏ

function townhouse(d) { // Dãy 2 căn nhà ống 3 tầng kiểu Việt Nam: ban công chậu cây, cửa cuốn, mái hiên màu, bồn nước inox trên sân thượng, xe máy
  const p = [box(1.9, 0.012, 0.5, PAD, 0, 0, 0.7)]; // Vỉa hè lát gạch trước nhà
  [[-0.47, d.wall, '#e64980'], [0.47, '#c3fae8', '#0ca678']].forEach(([x, wall, accent], i) => { // 2 căn: vị trí, màu tường, màu điểm nhấn
    const H = 0.96; // Cao 3 tầng
    p.push(box(0.9, H, 1.36, wall, x, 0, -0.23), box(0.92, 0.06, 1.38, '#f8f9fa', x, H, -0.23)); // Thân nhà và tường chắn sân thượng
    p.push(box(0.6, 0.24, 0.014, '#adb5bd', x, 0, 0.455), box(0.88, 0.04, 0.16, accent, x, 0.26, 0.53), box(0.5, 0.07, 0.02, accent, x, 0.31, 0.46)); // Cửa cuốn tầng trệt, mái hiên, biển hiệu
    for (const f of [1, 2]) { // Tầng 2 và tầng 3
      const y = f * 0.32; // Độ cao sàn tầng
      p.push(box(0.86, 0.03, 0.2, '#f8f9fa', x, y, 0.54), box(0.86, 0.08, 0.014, '#495057', x, y + 0.03, 0.635), win(0.46, 0.22, x, y + 0.03, 0.455)); // Sàn ban công, lan can sắt, cửa kính lùa
      p.push(box(0.1, 0.05, 0.06, '#b08968', x - 0.33, y + 0.03, 0.6), bush(x - 0.33, 0.6, 0.05, i ? '#f783ac' : '#2f9e44'), box(0.1, 0.05, 0.06, '#b08968', x + 0.33, y + 0.03, 0.6)); // Chậu cây trên ban công
      p[p.length - 2].translate(0, y + 0.05, 0); // Nhấc bụi cây lên đúng chậu
    } // Hết các tầng
    p.push(box(0.16, 0.12, 0.08, '#dee2e6', x + (i ? -0.38 : 0.38), 0.7, -0.95)); // Cục nóng máy lạnh treo tường sau
  }); // Hết 2 căn
  p.push(box(0.3, 0.14, 0.14, '#868e96', -0.6, 1.02, -0.6), paint(new THREE.CylinderGeometry(0.08, 0.08, 0.32, 8).rotateZ(Math.PI / 2).translate(-0.6, 1.24, -0.6), '#dee2e6')); // Bồn nước inox nằm trên giá
  p.push(tilt(0.4, 0.02, 0.3, '#1d3557', -0.25, 1.15, -0.2, -0.5), box(0.02, 0.12, 0.02, '#868e96', -0.25, 1.02, -0.1)); // Máy nước nóng mặt trời nghiêng
  p.push(box(0.4, 0.26, 0.4, '#c3fae8', 0.55, 1.02, -0.55), roof(0.5, 0.16, 0.5, '#c92a2a', 0.55, 1.28, -0.55), box(0.12, 0.18, 0.014, DOOR, 0.55, 1.02, -0.345)); // Tum cầu thang mái ngói đỏ
  p.push(box(0.2, 0.05, 0.05, '#e03131', -0.2, 0.05, 0.75), paint(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8).rotateX(Math.PI / 2).translate(-0.28, 0.035, 0.75), '#222222'), paint(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8).rotateX(Math.PI / 2).translate(-0.12, 0.035, 0.75), '#222222')); // Xe máy đỏ dựng trước cửa
  return p; // Trả về các khối
} // Hết nhà phố

function villaNew(d) { // Biệt thự hiện đại: tầng trên ốp gỗ đua ra, tường kính lớn, garage có xe đen, hồ bơi, ghế tắm nắng, cây cọ
  const p = [box(1.9, 0.01, 1.9, '#74c69d', 0, 0, 0), box(1.1, 0.42, 0.7, d.wall, -0.35, 0, -0.5), box(1.0, 0.38, 0.86, '#a47148', -0.22, 0.42, -0.45), box(1.08, 0.05, 0.94, d.roof, -0.22, 0.8, -0.45)]; // Cỏ, tầng trệt trắng, tầng trên ốp gỗ, mái bằng
  for (let x = -0.68; x < 0.28; x += 0.08) p.push(box(0.02, 0.36, 0.012, '#7f5539', x, 0.43, -0.015)); // Nan gỗ dọc mặt tiền tầng trên
  p.push(win(0.5, 0.26, -0.3, 0.48, -0.006), win(0.8, 0.34, -0.38, 0.04, -0.144), box(0.16, 0.34, 0.014, '#343a40', 0.08, 0, -0.144)); // Kính lớn tầng trên, vách kính tầng trệt, cửa chính
  p.push(box(0.55, 0.4, 0.7, d.wall, 0.62, 0, -0.5), box(0.6, 0.04, 0.75, d.roof, 0.62, 0.4, -0.5), box(0.45, 0.3, 0.014, '#343a40', 0.62, 0, -0.144), box(0.5, 0.016, 0.95, '#ced4da', 0.62, 0, 0.47)); // Garage, cửa garage, sân xe (cao hơn mặt cỏ 1 chút để nướng bóng không bị đen) (xe đen thêm ở LOT_CARS)
  p.push(box(0.92, 0.05, 0.56, '#f1f3f5', -0.42, 0, 0.4), box(0.82, 0.055, 0.46, '#4cc9f0', -0.42, 0, 0.4), box(0.92, 0.012, 0.2, '#e9ecef', -0.42, 0, 0.78)); // Thành hồ bơi, mặt nước, sân quanh hồ
  for (const x of [-0.7, -0.45]) p.push(tilt(0.12, 0.02, 0.24, '#f8f9fa', x, 0.04, 0.78, -0.2)); // 2 ghế tắm nắng
  p.push(...umbrella(-0.18, 0.8, '#f8f9fa'), ...palm(-0.88, 0.85, 1.1), ...palm(-0.88, -0.05, 0.9), box(0.06, 0.1, 0.9, '#2b8a3e', 0.92, 0, 0.4)); // Bàn ô dù, 2 cây cọ, hàng rào cây xanh
  return p; // Trả về các khối
} // Hết biệt thự

function apartmentNew(d) { // Chung cư 6 tầng: ban công lan can 2 màu xen kẽ, sảnh có mái đón, vườn trên mái, bãi đỗ xe phía trước
  const F = 6, FH = 0.3, H = F * FH; // Số tầng, chiều cao 1 tầng, chiều cao toàn nhà
  const p = [box(2.9, 0.01, 2.9, PAD, 0, 0, 0), box(2.4, H, 1.3, d.wall, 0, 0, -0.6), box(2.44, 0.08, 1.34, d.roof, 0, H, -0.6)]; // Sân, thân nhà, tường chắn mái
  for (let f = 0; f < F; f++) for (const x of [-0.9, -0.3, 0.3, 0.9]) { // Mỗi tầng 4 căn
    const y = f * FH; // Độ cao sàn tầng
    if (f === 0) { if (x !== -0.3) p.push(win(0.5, 0.22, x, 0.02, 0.056)); continue; } // Tầng trệt: cửa kính cửa hàng, chừa chỗ sảnh
    p.push(win(0.3, 0.2, x, y + 0.03, 0.056), box(0.5, 0.025, 0.16, '#f8f9fa', x, y, 0.13), box(0.5, 0.07, 0.014, f % 2 ? '#e07a5f' : '#81b29a', x, y + 0.025, 0.205)); // Cửa ra ban công, sàn ban công, lan can màu
  } // Hết các tầng
  for (let f = 0; f < F; f++) for (const z of [-1.0, -0.6, -0.2]) p.push(swin(0.2, 0.16, 1.205, f * FH + 0.07, z), swin(0.2, 0.16, -1.205, f * FH + 0.07, z)); // Cửa sổ 2 bên hông
  p.push(box(0.4, 0.26, 0.014, '#495057', -0.3, 0, 0.056), box(0.6, 0.03, 0.34, d.roof, -0.3, 0.27, 0.22), box(0.03, 0.27, 0.03, '#868e96', -0.56, 0, 0.36), box(0.03, 0.27, 0.03, '#868e96', -0.04, 0, 0.36)); // Sảnh: cửa, mái đón, 2 cột
  p.push(box(0.4, 0.25, 0.4, '#adb5bd', 0.8, H, -0.95), box(1.0, 0.06, 0.6, '#69db7c', -0.5, H, -0.6), bush(-0.8, -0.6, 0.1), bush(-0.3, -0.5, 0.08, '#f783ac')); // Tum cầu thang, vườn trên mái, bụi cây trên mái
  for (const x of [0.2, 0.45]) p.push(tilt(0.22, 0.02, 0.3, '#1d3557', x, H + 0.1, -0.45, -0.4)); // Tấm pin mặt trời trên mái
  p.push(box(2.9, 0.012, 1.0, '#495057', 0, 0, 0.92)); // Bãi đỗ xe
  for (const x of [-1.3, -0.7, -0.3, 0.3, 0.7, 1.3]) p.push(box(0.025, 0.014, 0.4, '#f8f9fa', x, 0, 1.12)); // Vạch kẻ 3 ô đỗ (xe thật đặt riêng ở LOT_CARS)
  p.push(...treeParts(-1.35, 0.25, 0.9), ...treeParts(1.35, 0.25, 0.9)); // 2 cây 2 bên sảnh
  return p; // Trả về các khối
} // Hết chung cư

function hotel(d) { // Khách sạn 5 tầng: sảnh kính có mái đón và thảm đỏ, biển dọc đỏ gắn sao vàng, hồ bơi trên sân thượng, bãi đỗ 3 chỗ phía trước
  const F = 5, FH = 0.3, B = 0.3, H = B + F * FH; // Số tầng phòng, cao 1 tầng, cao khối sảnh, tổng chiều cao
  const p = [box(2.9, 0.01, 2.9, PAD, 0, 0, 0), box(2.6, B, 1.6, '#e9d8a6', 0, 0, -0.6), box(2.2, F * FH, 1.4, d.wall, 0, B, -0.65), box(2.3, 0.1, 1.5, d.roof, 0, H, -0.65)]; // Sân, khối sảnh màu kem, thân phòng, mái viền
  p.push(win(1.7, 0.22, 0, 0.03, 0.206), box(0.8, 0.03, 0.22, d.roof, 0, 0.27, 0.31), box(0.3, 0.006, 0.25, '#c92a2a', 0, 0, 0.33)); // Vách kính sảnh, mái đón, thảm đỏ trước cửa
  for (let f = 0; f < F; f++) { // Từng tầng phòng
    const y = B + f * FH; // Độ cao sàn tầng
    p.push(box(2.22, 0.02, 1.42, '#f8f9fa', 0, y, -0.65)); // Gờ trắng phân tầng
    for (const x of [-0.8, -0.4, 0, 0.4]) p.push(win(0.22, 0.16, x, y + 0.07, 0.056)); // 4 cửa sổ phòng mỗi tầng
    for (const z of [-1.1, -0.65, -0.2]) p.push(swin(0.2, 0.16, 1.105, y + 0.07, z), swin(0.2, 0.16, -1.105, y + 0.07, z)); // Cửa sổ 2 bên hông
  } // Hết các tầng
  p.push(box(0.24, 1.2, 0.06, '#c92a2a', 0.85, B + 0.15, 0.09)); // Biển hiệu dọc màu đỏ ở góc phải mặt tiền
  for (let i = 0; i < 5; i++) p.push(box(0.1, 0.1, 0.02, '#fcc419', 0.85, B + 0.3 + i * 0.2, 0.125)); // 5 ngôi sao vàng trên biển (khách sạn 5 sao)
  p.push(box(1.0, 0.06, 0.6, '#f1f3f5', -0.4, H + 0.1, -0.75), box(0.9, 0.065, 0.5, '#4cc9f0', -0.4, H + 0.1, -0.75)); // Hồ bơi trên sân thượng: thành hồ, mặt nước
  p.push(...umbrella(0.45, -0.75, '#f8f9fa').map((g) => g.translate(0, H + 0.1, 0)), box(0.35, 0.25, 0.35, '#adb5bd', 0.6, H + 0.1, -1.1)); // Ô dù trên sân thượng, tum máy lạnh
  p.push(box(2.9, 0.012, 0.9, '#495057', 0, 0, 0.97)); // Bãi đỗ xe
  for (const x of [-1.3, -0.7, -0.3, 0.3, 0.7, 1.3]) p.push(box(0.025, 0.014, 0.4, '#f8f9fa', x, 0, 1.12)); // Vạch kẻ 3 ô đỗ (xe thật đặt riêng ở LOT_CARS)
  p.push(...treeParts(-1.3, 0.3, 0.8), ...treeParts(1.3, 0.3, 0.8)); // 2 cây 2 bên sảnh
  return p; // Trả về các khối
} // Hết khách sạn

function towerNew(d) { // Cao ốc kính 2 khối giật cấp: khối đế có cửa hàng, dải kính từng tầng sáng đèn ban đêm, sân bay trực thăng trên nóc, quảng trường cờ
  const p = [box(3.9, 0.012, 3.9, PAD, 0, 0, 0), box(3.2, 0.6, 2.6, '#dee2e6', 0, 0, -0.55), box(3.26, 0.05, 2.66, '#adb5bd', 0, 0.6, -0.55), win(2.8, 0.4, 0, 0.06, 0.756), box(1.0, 0.04, 0.45, d.roof, 0, 0.42, 0.97)]; // Sân, khối đế, mái đế, mặt kính đế, mái đón sảnh
  const block = (w, y0, y1) => { p.push(box(w, y1 - y0, w, d.roof, 0, y0, -0.6)); for (let y = y0 + 0.06; y < y1 - 0.12; y += 0.24) p.push(box(w + 0.04, 0.15, w + 0.04, GLASS, 0, y, -0.6)); }; // 1 khối tháp: lõi màu đậm và các dải kính quanh 4 mặt
  block(1.7, 0.65, 3.0); block(1.25, 3.0, 4.3); // Khối dưới to, khối trên nhỏ hơn
  for (const [x, z] of [[-0.87, 0.27], [0.87, 0.27], [-0.87, -1.47], [0.87, -1.47]]) p.push(box(0.06, 2.35, 0.06, d.wall, x, 0.65, z)); // 4 cột viền góc khối dưới
  p.push(box(1.8, 0.04, 1.8, d.wall, 0, 3.0, -0.6), box(1.3, 0.12, 1.3, d.wall, 0, 4.3, -0.6), cyl(0.42, 0.42, 0.04, 12, '#343a40', 0, 4.42, -0.6)); // Sân thượng giật cấp, viền mái, sân trực thăng
  p.push(box(0.05, 0.012, 0.26, '#fab005', -0.08, 4.46, -0.6), box(0.05, 0.012, 0.26, '#fab005', 0.08, 4.46, -0.6), box(0.16, 0.012, 0.05, '#fab005', 0, 4.46, -0.6), cyl(0.015, 0.015, 0.6, 4, '#868e96', 0.5, 4.42, -1.1)); // Chữ H vàng và cột ăng ten
  [['#e03131', 0.75], ['#fab005', 0.95], ['#1c7ed6', 1.15]].forEach(([c, x]) => p.push(cyl(0.012, 0.012, 0.7, 4, '#ced4da', x, 0, 0.95), box(0.2, 0.12, 0.01, c, x + 0.1, 0.55, 0.95))); // 3 cột cờ cạnh sảnh
  p.push(...treeParts(-1.55, 0.6, 0.9), ...treeParts(1.55, 0.6, 0.9), cyl(0.2, 0.22, 0.08, 12, '#adb5bd', -1.0, 0, 0.95), cyl(0.16, 0.16, 0.09, 12, '#48cae4', -1.0, 0, 0.95)); // 2 cây và bồn nước nhỏ cạnh sảnh
  p.push(box(3.9, 0.012, 0.8, '#495057', 0, 0, 1.55)); // Bãi đỗ xe 4 chỗ dọc mặt tiền
  for (const x of [-1.8, -1.2, -0.8, -0.2, 0.2, 0.8, 1.2, 1.8]) p.push(box(0.025, 0.014, 0.4, '#f8f9fa', x, 0, 1.55)); // Vạch kẻ 4 ô đỗ (xe thật đặt riêng ở LOT_CARS)
  return p; // Trả về các khối
} // Hết cao ốc

function cafeNew(d) { // Quán cà phê góc phố 2 tầng: mặt tiền gỗ sẫm, kính lớn, mái hiên sọc xanh trắng, hộp hoa cửa sổ, bàn ô dù ngoài sân
  const p = [box(0.92, 0.01, 0.92, PAD, 0, 0, 0), box(0.7, 0.62, 0.5, d.wall, 0, 0, -0.17), box(0.74, 0.04, 0.54, d.roof, 0, 0.62, -0.17), box(0.7, 0.3, 0.014, d.roof, 0, 0, 0.083)]; // Sân, thân nhà, mái, mặt tiền gỗ tầng trệt
  p.push(win(0.4, 0.2, -0.1, 0.06, 0.09), box(0.12, 0.24, 0.016, '#3a2618', 0.22, 0, 0.09), box(0.46, 0.07, 0.02, '#2b2d42', 0, 0.42, 0.09), box(0.3, 0.03, 0.022, '#ffd43b', 0, 0.44, 0.09)); // Kính, cửa, biển hiệu đen chữ vàng giả
  for (let i = 0; i < 7; i++) p.push(tilt(0.1, 0.016, 0.2, i % 2 ? '#f8f9fa' : '#2b8a3e', -0.3 + i * 0.1, 0.33, 0.17, 0.35)); // Mái hiên sọc xanh trắng nghiêng
  for (const x of [-0.2, 0.2]) p.push(win(0.14, 0.12, x, 0.47, 0.085)); // 2 cửa sổ tầng 2
  p.push(box(0.16, 0.03, 0.04, '#b08968', -0.2, 0.45, 0.11), bush(-0.2, 0.11, 0.03, '#f783ac'), box(0.16, 0.03, 0.04, '#b08968', 0.2, 0.45, 0.11), bush(0.2, 0.11, 0.03, '#e03131')); // Hộp hoa dưới cửa sổ
  p[p.length - 3].translate(0, 0.47, 0); p[p.length - 1].translate(0, 0.47, 0); // Nhấc 2 bụi hoa lên đúng hộp
  p.push(...umbrella(0.2, 0.3, '#e63946'), ...umbrella(-0.28, 0.34, '#2b8a3e'), box(0.06, 0.12, 0.02, '#212529', -0.4, 0, 0.18), bush(0.4, 0.12, 0.05)); // 2 bàn ô dù, bảng thực đơn, chậu cây
  return p; // Trả về các khối
} // Hết quán cà phê

function shopNew(d) { // Cửa hàng tiện lợi: mặt kính lớn, dải biển hiệu màu, mái hiên sọc, máy ATM, giá xe đạp, xe tải giao hàng
  const p = [box(1.9, 0.012, 1.9, PAD, 0, 0, 0), box(1.6, 0.66, 1.2, '#f8f9fa', 0, 0, -0.35), box(1.64, 0.14, 1.24, d.roof, 0, 0.6, -0.35), box(1.66, 0.03, 1.26, d.wall, 0, 0.74, -0.35)]; // Sân, thân trắng, dải biển hiệu màu quanh mái, viền mái
  p.push(win(1.1, 0.38, -0.2, 0.06, 0.256), box(0.26, 0.44, 0.016, '#495057', 0.58, 0, 0.256), box(0.7, 0.1, 0.02, d.wall, -0.2, 0.62, 0.27)); // Tủ kính, cửa, chữ giả trên biển
  for (let i = 0; i < 8; i++) p.push(tilt(0.2, 0.02, 0.24, i % 2 ? '#f8f9fa' : d.roof, -0.7 + i * 0.2, 0.5, 0.36, 0.3)); // Mái hiên sọc
  p.push(box(0.14, 0.26, 0.1, '#1c7ed6', 0.8, 0, 0.32), box(0.08, 0.06, 0.012, GLASS, 0.8, 0.16, 0.375)); // Máy ATM và màn hình
  for (let i = 0; i < 4; i++) p.push(paint(new THREE.TorusGeometry(0.05, 0.008, 4, 10).translate(-0.6 + i * 0.1, 0.05, 0.6), '#495057')); // Giá để xe đạp
  p.push(box(0.4, 0.22, 0.2, '#f8f9fa', 0.35, 0.04, 0.72), box(0.14, 0.14, 0.2, d.roof, 0.62, 0.04, 0.72), box(0.02, 0.07, 0.18, '#a5d8ff', 0.69, 0.1, 0.72), box(0.3, 0.06, 0.012, d.roof, 0.35, 0.14, 0.823)); // Xe tải giao hàng: thùng, đầu xe, kính, logo
  for (const x of [0.22, 0.56]) for (const z of [0.62, 0.82]) p.push(paint(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 8).rotateX(Math.PI / 2).translate(x, 0.04, z), '#222222')); // 4 bánh xe tải
  p.push(box(0.12, 0.012, 0.012, '#f8f9fa', -0.75, 0.12, 0.6), bush(-0.85, 0.85, 0.08), bush(0.85, -0.85, 0.08)); // Vạch, bụi cây góc sân
  return p; // Trả về các khối
} // Hết cửa hàng

function restaurantNew(d) { // Nhà hàng kiểu Á 2 tầng: mái ngói xanh cong 2 lớp, cột đỏ, đèn lồng đỏ, bàn ô dù ngoài sân
  const p = [box(1.9, 0.012, 1.9, PAD, 0, 0, 0), box(1.5, 0.48, 1.0, d.wall, 0, 0, -0.4), roof(1.84, 0.16, 1.34, d.roof, 0, 0.48, -0.4, 0.82, 0.74), box(1.1, 0.38, 0.7, d.wall, 0, 0.64, -0.45), roof(1.4, 0.3, 1.0, d.roof, 0, 1.02, -0.45, 0.45, 0)]; // Sân, tầng 1, mái tầng 1, tầng 2, mái chóp trên
  for (const x of [-0.7, -0.24, 0.24, 0.7]) p.push(box(0.05, 0.48, 0.05, '#c92a2a', x, 0, 0.12)); // 4 cột đỏ mặt tiền
  p.push(win(0.9, 0.26, 0, 0.08, 0.105), box(0.2, 0.32, 0.016, '#7f5539', 0, 0, 0.11), win(0.7, 0.2, 0, 0.72, -0.095), box(0.5, 0.1, 0.02, '#c92a2a', 0, 0.48, 0.25), box(0.36, 0.04, 0.022, '#ffd43b', 0, 0.51, 0.26)); // Kính, cửa, kính tầng 2, biển đỏ chữ vàng
  for (const x of [-0.47, 0.47]) p.push(cyl(0.004, 0.004, 0.08, 3, '#212529', x, 0.38, 0.2), cyl(0.045, 0.045, 0.08, 8, '#e03131', x, 0.31, 0.2)); // 2 đèn lồng đỏ treo dưới mái
  for (const [x, z, c] of [[-0.55, 0.55, '#f8f9fa'], [0.55, 0.55, '#ffd43b'], [-0.55, 0.85, '#ffd43b'], [0.55, 0.85, '#f8f9fa']]) p.push(...umbrella(x, z, c)); // 4 bàn ô dù ngoài sân
  p.push(bush(-0.85, 0.2, 0.07), bush(0.85, 0.2, 0.07), ...treeParts(0.82, -0.82, 0.8)); // Chậu cây và cây sau nhà
  return p; // Trả về các khối
} // Hết nhà hàng

function marketNew(d) { // Siêu thị: nhà hộp lớn, sảnh kính có mái đón, biển hiệu to, máy lạnh trên mái, bãi xe có xe đẩy hàng
  const p = [box(2.9, 0.012, 2.9, '#495057', 0, 0, 0), box(2.6, 0.8, 1.4, d.wall, 0, 0, -0.7), box(2.64, 0.06, 1.44, d.roof, 0, 0.8, -0.7)]; // Bãi xe nhựa đường, thân, mái
  p.push(win(0.9, 0.5, 0, 0, 0.006), box(1.1, 0.05, 0.4, d.roof, 0, 0.52, 0.2), box(1.6, 0.22, 0.04, d.roof, 0, 0.56, 0.01), box(1.2, 0.1, 0.045, '#ffd43b', 0, 0.62, 0.02)); // Sảnh kính, mái đón, biển hiệu, chữ vàng giả
  for (const x of [-1.0, -0.7, 0.7, 1.0]) p.push(win(0.22, 0.3, x, 0.1, 0.006)); // Cửa kính trưng bày 2 bên
  for (const [x, z] of [[-0.8, -0.9], [-0.4, -0.9], [0.6, -0.5]]) p.push(box(0.24, 0.14, 0.2, '#adb5bd', x, 0.86, z)); // Máy lạnh trên mái
  for (let i = 0; i < 7; i++) p.push(box(0.025, 0.014, 0.42, '#f8f9fa', -1.2 + i * 0.4, 0, 0.9)); // Vạch kẻ ô đỗ
  [['#e63946', -1.0], ['#adb5bd', -0.2], ['#2a9d8f', 0.6], ['#f8f9fa', 1.0]].forEach(([c, x]) => p.push(...car(x, 0.92, c, Math.PI / 2))); // 4 xe đang đậu
  p.push(box(0.3, 0.12, 0.12, '#ced4da', -0.65, 0, 0.35), box(0.3, 0.012, 0.13, '#e03131', -0.65, 0.12, 0.35), box(2.9, 0.08, 0.1, '#2b8a3e', 0, 0, 1.4)); // Chỗ để xe đẩy hàng và hàng cây xanh cuối bãi
  return p; // Trả về các khối
} // Hết siêu thị

function officeNew(d) { // Khu văn phòng 2 tháp kính cao thấp nối nhau bằng cầu kính, vườn trên mái, sân có tượng
  const p = [box(2.9, 0.012, 2.9, PAD, 0, 0, 0)]; // Sân lát gạch
  const towerAt = (x, z, w, h, core) => { p.push(box(w, h, w, core, x, 0, z), box(w + 0.04, 0.05, w + 0.04, '#f8f9fa', x, h, z)); for (let y = 0.1; y < h - 0.1; y += 0.22) p.push(box(w + 0.03, 0.13, w + 0.03, GLASS, x, y, z)); }; // 1 tháp: lõi màu, viền mái trắng, dải kính từng tầng
  towerAt(-0.45, -0.5, 1.1, 3.0, d.roof); towerAt(0.7, -0.3, 0.9, 2.0, '#495057'); // Tháp cao xanh và tháp thấp xám
  p.push(box(0.4, 0.18, 0.3, GLASS, 0.15, 1.3, -0.4), box(0.9, 0.04, 0.9, '#69db7c', 0.7, 2.05, -0.3), bush(0.55, -0.4, 0.09), bush(0.85, -0.15, 0.07, '#f783ac')); // Cầu kính nối 2 tháp, vườn trên mái tháp thấp
  p.push(box(0.5, 0.04, 0.4, d.roof, -0.45, 0.35, 0.2), box(0.3, 0.3, 0.014, '#343a40', -0.45, 0, 0.056), cyl(0.012, 0.012, 0.5, 4, '#868e96', -0.2, 3.05, -0.7)); // Mái đón sảnh, cửa sảnh, ăng ten
  p.push(box(0.2, 0.08, 0.2, '#adb5bd', 0.6, 0, 0.8), paint(new THREE.TorusKnotGeometry(0.08, 0.025, 24, 4).translate(0.6, 0.22, 0.8), '#e03131')); // Bệ và tượng trang trí màu đỏ
  p.push(...treeParts(-1.25, 1.2, 1), ...treeParts(1.25, 1.2, 1), ...treeParts(-1.25, 0.4, 0.8), box(0.08, 0.06, 0.36, '#8d5524', -0.1, 0.04, 1.0)); // Cây và ghế dài trên sân
  return p; // Trả về các khối
} // Hết văn phòng

function mallNew(d) { // Trung tâm thương mại: khối lớn có sọc màu, sảnh trụ kính mái vòm, màn hình quảng cáo lớn, nhà đỗ xe nhiều tầng có xe, cờ và cây
  const p = [box(3.9, 0.012, 3.9, PAD, 0, 0, 0), box(2.6, 1.1, 2.2, d.wall, -0.5, 0, -0.75), box(2.64, 0.08, 2.24, d.roof, -0.5, 1.1, -0.75), box(2.62, 0.1, 2.22, d.roof, -0.5, 0.5, -0.75)]; // Sân, thân, mái, sọc màu giữa thân
  p.push(cyl(0.55, 0.55, 1.2, 14, GLASS, -0.5, 0, 0.35), paint(new THREE.SphereGeometry(0.55, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(-0.5, 1.2, 0.35), '#a5d8ff'), box(0.8, 0.5, 0.03, '#bde0fe', 0.4, 0.55, 0.37)); // Sảnh trụ kính, mái vòm kính, màn hình quảng cáo (sáng ban đêm)
  for (const x of [-1.5, -1.1, 0.5]) p.push(win(0.3, 0.3, x, 0.12, 0.356)); // Cửa kính trưng bày
  for (let lv = 0; lv < 4; lv++) p.push(box(0.85, 0.04, 2.4, '#adb5bd', 1.45, lv * 0.32, -0.6)); // Nhà đỗ xe: 4 tầng sàn
  for (const x of [1.06, 1.84]) for (const z of [-1.75, -0.6, 0.55]) p.push(box(0.05, 0.96, 0.05, '#868e96', x, 0, z)); // Cột nhà đỗ xe
  [['#e63946', 0.04, -1.2], ['#457b9d', 0.36, -0.3], ['#ffb703', 0.68, 0.2], ['#f8f9fa', 0.36, -1.4], ['#2a9d8f', 0.68, -0.9]].forEach(([c, y, z]) => p.push(...car(1.45, z, c).map((g) => g.translate(0, y, 0)))); // Xe đậu trên các tầng
  for (const [x, c] of [[-1.6, '#e03131'], [-1.25, '#fab005'], [0.25, '#1c7ed6'], [0.6, '#2b8a3e']]) p.push(cyl(0.012, 0.012, 0.8, 4, '#ced4da', x, 0, 1.6), box(0.2, 0.12, 0.01, c, x + 0.1, 0.65, 1.6)); // 4 cột cờ
  p.push(...treeParts(-1.7, 0.6, 1), ...treeParts(1.0, 1.35, 1), ...treeParts(1.6, 1.35, 1), cyl(0.3, 0.32, 0.08, 12, '#adb5bd', -0.5, 0, 1.4), cyl(0.25, 0.25, 0.09, 12, '#48cae4', -0.5, 0, 1.4)); // Cây và bồn nước trước sảnh
  return p; // Trả về các khối
} // Hết trung tâm thương mại

export const LOT_CARS = { house_blue: [[0.31, 0.3, '#e63946', 1.6]], house_orange: [[0.32, 0.05, '#1c7ed6', 1.6]], house_red: [[0.47, 0.45, '#f8f9fa', 1.6]], villa: [[0.62, 0.3, '#212529', 1.6]], hotel: [[-1.0, 1.12, '#fab005', 1.6], [0, 1.12, '#f8f9fa', 1.6], [1.0, 1.12, '#e63946', 1.6]], apartment: [[-1.0, 1.12, '#e63946', 1.6], [0, 1.12, '#f8f9fa', 1.6], [1.0, 1.12, '#1c7ed6', 1.6]], tower: [[-1.5, 1.55, '#212529', 1.6], [-0.5, 1.55, '#e63946', 1.6], [0.5, 1.55, '#f8f9fa', 1.6], [1.5, 1.55, '#1c7ed6', 1.6]], condo: [[-1.5, 1.55, '#f8f9fa', 1.6], [-0.5, 1.55, '#212529', 1.6], [0.5, 1.55, '#fab005', 1.6], [1.5, 1.55, '#e63946', 1.6]] }; // Chỗ đậu xe riêng của nhà ở và bãi đỗ: mỗi chỗ (x, z trên model, màu xe, độ phóng to cho bằng xe ngoài đường); xe đậu là model riêng nên từng chiếc lùi ra đường, chạy đi rồi về
export const carSpots = (type) => LOT_CARS[type]; // Danh sách chỗ đậu xe riêng của 1 loại công trình (nhà 1 chỗ, chung cư và khách sạn 3, cao ốc 4), không có thì undefined
export const makeHomeCar = (color, k = 1) => { const m = bake('homecar' + color, () => car(0, 0, color, 0), plainBaked); m.scale.setScalar(k); return m; }; // Xe riêng của nhà dân khi đang chạy (đầu xe hướng +x), k = độ phóng to (xe bãi chung cư to hơn xe nhà)
function condo(d) { // Căn hộ cao cấp: 2 tháp mảnh ban công kính, khối đế nối 2 tháp, cầu kính trên cao, vườn và hồ bơi trên nóc, bãi đỗ 4 chỗ
  const p = [box(3.9, 0.012, 3.9, PAD, 0, 0, 0), box(3.4, 0.5, 2.4, '#ced4da', 0, 0, -0.65), box(3.46, 0.04, 2.46, '#868e96', 0, 0.5, -0.65), win(2.6, 0.32, 0, 0.06, 0.556), box(0.9, 0.035, 0.4, d.roof, 0, 0.38, 0.75)]; // Sân, khối đế, mái đế, kính sảnh, mái đón
  const tower = (x, h) => { // 1 tháp ở vị trí x, cao h
    p.push(box(1.2, h, 1.2, d.wall, x, 0.54, -0.75)); // Thân tháp màu sáng
    for (let y = 0.7; y < 0.54 + h - 0.2; y += 0.26) p.push(box(1.24, 0.13, 1.24, GLASS, x, y, -0.75), box(1.32, 0.025, 1.32, '#f8f9fa', x, y - 0.035, -0.75)); // Dải kính và sàn ban công trắng từng tầng
    p.push(box(1.28, 0.08, 1.28, d.roof, x, 0.54 + h, -0.75), box(0.9, 0.05, 0.9, '#69db7c', x, 0.62 + h, -0.75), ...treeParts(x - 0.25, -0.95, 0.45).map((g) => g.translate(0, 0.62 + h, 0))); // Viền mái, vườn trên nóc, 1 cây nhỏ
  }; // Hết 1 tháp
  tower(-0.95, 3.6); tower(0.95, 4.4); // Tháp trái thấp hơn tháp phải
  p.push(box(0.7, 0.24, 0.5, GLASS, 0, 2.6, -0.75), box(0.74, 0.03, 0.54, '#f8f9fa', 0, 2.84, -0.75)); // Cầu kính nối 2 tháp trên cao
  p.push(box(0.5, 0.05, 0.35, '#f1f3f5', 1.05, 5.08, -0.55), box(0.42, 0.055, 0.27, '#4cc9f0', 1.05, 5.08, -0.55)); // Hồ bơi nhỏ trên nóc tháp cao
  p.push(...treeParts(-1.6, 0.6, 0.8), ...treeParts(1.6, 0.6, 0.8), bush(-1.1, 0.7, 0.12), bush(1.1, 0.7, 0.12)); // Cây và bụi hoa trước sảnh
  p.push(box(3.9, 0.018, 0.8, '#495057', 0, 0, 1.55)); // Bãi đỗ 4 chỗ
  for (const x of [-1.8, -1.2, -0.8, -0.2, 0.2, 0.8, 1.2, 1.8]) p.push(box(0.025, 0.022, 0.4, '#f8f9fa', x, 0, 1.55)); // Vạch kẻ 4 ô đỗ (xe thật đặt riêng ở LOT_CARS)
  return p; // Trả về các khối
} // Hết căn hộ cao cấp

function bank(d) { // Ngân hàng kiểu cổ điển: bậc thềm, 6 cột trắng, mái tam giác bậc, biển vàng, mái vòm nhỏ, 2 cây cảnh
  const p = [box(2.9, 0.01, 2.9, PAD, 0, 0, 0), box(2.5, 0.06, 2.1, '#e9ecef', 0, 0, -0.25), box(2.3, 0.06, 1.95, '#e9ecef', 0, 0.06, -0.3), box(2.1, 0.06, 1.8, '#f1f3f5', 0, 0.12, -0.35)]; // Sân, 3 bậc thềm
  p.push(box(1.9, 0.9, 1.3, d.wall, 0, 0.18, -0.55), box(2.0, 0.12, 1.75, '#f8f9fa', 0, 1.08, -0.35)); // Thân nhà màu kem, dầm ngang trên cột
  for (const x of [-0.85, -0.51, -0.17, 0.17, 0.51, 0.85]) p.push(cyl(0.065, 0.075, 0.9, 10, '#f8f9fa', x, 0.18, 0.38)); // 6 cột tròn trước mặt tiền
  for (let i = 0; i < 4; i++) p.push(box(1.9 - i * 0.48, 0.09, 0.35 + 0.02 * i, d.wall, 0, 1.2 + i * 0.09, 0.32)); // Mái tam giác làm bằng các bậc nhỏ dần
  p.push(box(0.36, 0.5, 0.02, DOOR, 0, 0.18, 0.106), box(0.7, 0.1, 0.02, '#fab005', 0, 0.86, 0.106)); // Cửa gỗ lớn, biển vàng trên cửa
  for (const x of [-0.6, 0.6]) p.push(win(0.24, 0.36, x, 0.34, 0.106)); // 2 cửa sổ cao 2 bên cửa
  p.push(box(1.9, 0.08, 1.2, d.roof, 0, 1.2, -0.7), cyl(0.42, 0.45, 0.2, 14, '#e9ecef', 0, 1.28, -0.75), paint(new THREE.SphereGeometry(0.4, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.48, -0.75), d.roof)); // Mái phẳng sau, chân vòm, mái vòm xanh đậm
  p.push(cyl(0.02, 0.02, 0.2, 4, '#fab005', 0, 1.86, -0.75)); // Chóp vàng trên vòm
  p.push(...treeParts(-1.2, 0.95, 0.7), ...treeParts(1.2, 0.95, 0.7), cyl(0.12, 0.12, 0.08, 8, '#adb5bd', -0.75, 0, 1.05), cyl(0.12, 0.12, 0.08, 8, '#adb5bd', 0.75, 0, 1.05)); // 2 cây và 2 chậu đá trước bậc
  return p; // Trả về các khối
} // Hết ngân hàng

function gasPlant(d) { // Nhà máy điện khí 4x4: 2 nhà tua bin, 2 ống khói cao sọc, 2 bồn khí tròn, đường ống, trạm biến áp
  const p = [box(3.9, 0.04, 3.9, '#ced4da', 0, 0, 0)]; // Nền bê tông
  for (const x of [-0.95, 0.75]) p.push(box(1.5, 0.75, 1.3, d.wall, x, 0.04, -0.9), box(1.56, 0.08, 1.36, d.roof, x, 0.79, -0.9), box(0.4, 0.45, 0.02, '#495057', x, 0.04, -0.24)); // 2 nhà tua bin: thân, mái xanh, cửa cuốn
  for (const x of [-0.95, 0.75]) for (const dx of [-0.5, 0, 0.5]) p.push(box(0.22, 0.08, 0.02, GLASS, x + dx, 0.55, -0.24)); // Dải cửa sổ cao
  for (const [x, z] of [[-1.55, -1.55], [1.55, -1.55]]) { // 2 ống khói ở góc sau
    p.push(cyl(0.16, 0.2, 2.6, 10, '#e9ecef', x, 0.04, z)); // Thân ống khói trắng
    for (const y of [1.9, 2.4]) p.push(cyl(0.165, 0.17, 0.18, 10, '#e03131', x, y, z)); // 2 sọc đỏ trên ống khói
  } // Hết ống khói
  for (const x of [-1.1, 0.2]) p.push(paint(new THREE.SphereGeometry(0.42, 14, 10).translate(x, 0.5, 0.75), '#f1f3f5'), cyl(0.04, 0.04, 0.3, 4, '#868e96', x - 0.25, 0.04, 0.75), cyl(0.04, 0.04, 0.3, 4, '#868e96', x + 0.25, 0.04, 0.75)); // 2 bồn khí tròn trên chân
  p.push(box(1.7, 0.08, 0.08, '#fab005', -0.45, 0.6, 0.2), box(0.08, 0.08, 0.6, '#fab005', -1.1, 0.6, -0.1), box(0.08, 0.08, 0.6, '#fab005', 0.2, 0.6, -0.1)); // Đường ống khí màu vàng nối bồn vào nhà tua bin
  p.push(box(0.9, 0.04, 0.9, '#868e96', 1.35, 0.04, 0.95)); // Nền trạm biến áp
  for (const [x, z] of [[1.15, 0.75], [1.55, 0.75], [1.15, 1.15], [1.55, 1.15]]) p.push(box(0.16, 0.3, 0.16, '#495057', x, 0.08, z), cyl(0.02, 0.02, 0.2, 4, '#dee2e6', x, 0.38, z)); // 4 máy biến áp và sứ cách điện
  return p; // Trả về các khối
} // Hết nhà máy điện khí

function university(d) { // Đại học 4x4: toà chính gạch đỏ có tháp đồng hồ, 2 cánh nhà, sân cỏ có lối đi chữ thập, cột cờ, hàng cây
  const p = [box(3.9, 0.01, 3.9, '#8ce99a', 0, 0, 0), box(0.4, 0.012, 3.9, PAD, 0, 0, 0), box(3.9, 0.016, 0.4, PAD, 0, 0, 0.6)]; // Bãi cỏ và 2 lối đi lát gạch chữ thập
  p.push(box(2.0, 0.9, 0.9, d.wall, 0, 0, -1.3), box(2.1, 0.1, 1.0, d.roof, 0, 0.9, -1.3)); // Toà chính: thân gạch, mái
  for (const [x, z] of [[-1.45, -0.6], [1.45, -0.6]]) p.push(box(0.8, 0.7, 1.8, d.wall, x, 0, z), box(0.9, 0.08, 1.9, d.roof, x, 0.7, z)); // 2 cánh nhà 2 bên
  for (let y of [0.15, 0.5]) { for (const x of [-0.7, -0.35, 0.35, 0.7]) p.push(win(0.18, 0.22, x, y, -0.844)); for (const z of [-1.2, -0.75, -0.3, 0.15]) p.push(swin(0.2, 0.2, -1.044, y, z), swin(0.2, 0.2, 1.044, y, z)); } // Cửa sổ toà chính và 2 cánh
  for (const x of [-0.24, -0.08, 0.08, 0.24]) p.push(cyl(0.035, 0.035, 0.6, 8, '#f8f9fa', x, 0, -0.78)); // 4 cột trắng trước cửa chính
  p.push(box(0.65, 0.08, 0.2, '#f8f9fa', 0, 0.6, -0.78), box(0.2, 0.36, 0.02, DOOR, 0, 0, -0.845)); // Mái cổng trắng, cửa gỗ
  p.push(box(0.5, 1.0, 0.5, d.wall, 0, 1.0, -1.3), box(0.54, 0.06, 0.54, '#f8f9fa', 0, 2.0, -1.3), paint(new THREE.ConeGeometry(0.36, 0.55, 4).rotateY(Math.PI / 4).translate(0, 2.335, -1.3), d.roof)); // Tháp đồng hồ: thân, gờ, mái chóp
  p.push(paint(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 14).rotateX(Math.PI / 2).translate(0, 1.5, -1.04), '#f8f9fa'), box(0.02, 0.1, 0.01, '#212529', 0, 1.47, -1.025)); // Mặt đồng hồ trắng và kim
  p.push(cyl(0.015, 0.015, 1.0, 4, '#ced4da', 0.9, 0, 1.2), box(0.3, 0.18, 0.01, '#1c7ed6', 1.05, 0.78, 1.2)); // Cột cờ trường
  for (const x of [-1.6, -0.9, 0.9, 1.6]) p.push(...treeParts(x, 1.6, 0.75)); // Hàng cây trước
  for (const [x, z] of [[-0.9, 0.1], [0.9, 0.1], [-0.9, 1.1], [0.9, 1.1]]) p.push(...treeParts(x, z, 0.6)); // 4 cây nhỏ trong 4 góc sân cỏ
  return p; // Trả về các khối
} // Hết đại học

function landmark(d) { // Tháp biểu tượng 4x4: tháp kính thon dần nhiều khúc, đài quan sát hình đĩa, chóp ăng ten, quảng trường có đài phun nước và cờ
  const p = [box(3.9, 0.012, 3.9, PAD, 0, 0, 0), cyl(1.3, 1.4, 0.5, 8, '#dee2e6', 0, 0, -0.4), cyl(1.36, 1.36, 0.04, 8, d.roof, 0, 0.5, -0.4)]; // Sân, chân đế bát giác, viền
  const steps = [[1.0, 0.54, 1.6], [0.8, 2.14, 1.4], [0.6, 3.54, 1.2], [0.42, 4.74, 0.9]]; // Các khúc tháp: bán kính, chân, cao
  for (const [r, y, h] of steps) { // Từng khúc tháp
    p.push(cyl(r * 0.92, r, h, 8, d.roof, 0, y, -0.4)); // Lõi tháp màu xanh đậm
    for (let yy = y + 0.08; yy < y + h - 0.12; yy += 0.22) p.push(cyl(r * 0.95, r * 0.98, 0.13, 8, GLASS, 0, yy, -0.4)); // Dải kính quanh tháp
    p.push(cyl(r + 0.05, r + 0.05, 0.05, 8, '#f8f9fa', 0, y + h - 0.05, -0.4)); // Gờ trắng cuối khúc
  } // Hết các khúc
  p.push(cyl(0.75, 0.5, 0.25, 16, '#f8f9fa', 0, 5.64, -0.4), cyl(0.72, 0.72, 0.12, 16, GLASS, 0, 5.7, -0.4), cyl(0.3, 0.3, 0.3, 10, d.roof, 0, 5.89, -0.4)); // Đài quan sát hình đĩa có kính
  p.push(cyl(0.03, 0.08, 1.2, 6, '#ced4da', 0, 6.19, -0.4), cyl(0.04, 0.04, 0.06, 6, '#e03131', 0, 7.39, -0.4)); // Chóp ăng ten và đèn đỏ đỉnh
  p.push(cyl(0.45, 0.5, 0.1, 14, '#adb5bd', 0, 0, 1.4), cyl(0.38, 0.38, 0.11, 14, '#48cae4', 0, 0, 1.4), cyl(0.04, 0.06, 0.3, 6, '#adb5bd', 0, 0.1, 1.4)); // Đài phun nước trước tháp
  [['#e03131', -1.6], ['#fab005', -1.35], ['#1c7ed6', 1.35], ['#2f9e44', 1.6]].forEach(([c, x]) => p.push(cyl(0.012, 0.012, 0.8, 4, '#ced4da', x, 0, 1.5), box(0.2, 0.12, 0.01, c, x + 0.1, 0.65, 1.5))); // 4 cột cờ 2 bên
  for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 0.6], [1.6, 0.6]]) p.push(...treeParts(x, z, 0.8)); // 4 cây ở góc
  return p; // Trả về các khối
} // Hết tháp biểu tượng

const DESIGNS = { condo, bank, gas_plant: gasPlant, university, landmark, hotel, house_blue: houseBlue, house_orange: houseOrange, house_wood: houseWood, house_red: houseRed, townhouse, villa: villaNew, apartment: apartmentNew, tower: towerNew, shop: shopNew, restaurant: restaurantNew, market: marketNew, office: officeNew, mall: mallNew }; // Công trình có mẫu riêng (vẽ đúng cỡ ô thật)

const BUILDERS = { power, tree, park, fire, solar, school, cafe: cafeNew, wind, police, water, factory, pagoda, hospital, nuclear, stadium }; // Bảng chọn hàm dựng theo loại công trình
const BASE_SIZE = { power: 3, tree: 1, park: 2, fire: 2, solar: 2, school: 2, cafe: 1, wind: 1, police: 2, water: 1, factory: 3, pagoda: 2, hospital: 3, nuclear: 3, stadium: 3 }; // Mỗi hàm dựng vốn vẽ cho cỡ bao nhiêu ô
export const makeBuildingMesh = (def) => bake(def.id, () => { // Tạo model cho 1 công trình theo dữ liệu, phóng to theo cỡ ô thật (xe đậu là model riêng, xem LOT_CARS)
  if (DESIGNS[def.id]) return DESIGNS[def.id](def); // Công trình có mẫu riêng thì dựng luôn (đã đúng cỡ)
  const k = def.size / BASE_SIZE[def.kind]; // Hệ số phóng theo cỡ ô thật
  return BUILDERS[def.kind](def).map((g) => g.scale(k, k, k)); // Dựng các khối rồi phóng từng khối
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

const personGlb = []; // Model người vẽ bằng Blender đã tải xong, theo thứ tự mẫu
const fileName = (name) => name.replace(/[^\w-]/g, '_'); // Tên file model từ tên trong game (bỏ ký tự lạ như dấu #)
export async function loadModels() { // Tải mọi model vẽ bằng Blender (khi đóng gói thì đã nằm sẵn trong file code)
  const files = import.meta.glob('./models/*.glb', { eager: true, query: '?url', import: 'default' }); // Danh sách file model và đường dẫn của chúng
  const L = new GLTFLoader(); // Bộ đọc file .glb
  await Promise.all(Object.entries(files).map(async ([path, url]) => { // Tải song song từng file
    const name = path.slice(9, -4); // Tên model: bỏ "./models/" ở đầu và ".glb" ở cuối
    try { const g = await L.loadAsync(url); if (/^person\d$/.test(name)) personGlb[+name.slice(6)] = g.scene; else addBlend(name, g.scene); } catch { /* File lỗi thì bỏ qua, game dùng model cũ dựng bằng code */ } // Người thì giữ nguyên các bộ phận, còn lại đổi thành lưới
  })); // Hết tải
} // Hết tải model

export function makePerson(i) { // Tạo 1 người dân theo mẫu i, mặt nhìn về +z
  if (personGlb[i]) { const g = personGlb[i].clone(), f = (n) => g.getObjectByName(n); g.userData = { legL: f('legL'), legR: f('legR'), armL: f('armL'), armR: f('armR') }; return g; } // Có model Blender thì sao chép (dùng chung lưới và màu, không tốn thêm bộ nhớ), nhớ tay chân để vung
  const s = PEOPLE[i], g = new THREE.Group(); // Chưa tải xong thì dựng người kiểu cũ bằng khối hộp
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
    return parts.map((g) => g.scale(CAR_SCALE, CAR_SCALE, CAR_SCALE)); // Thu nhỏ xe 30%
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
  const b = blend.get('cloud' + Math.floor(rand() * 3)); if (b) return b.geo; // Có mây vẽ bằng Blender (cục tròn mềm) thì dùng
  const parts = []; const n = 4 + Math.floor(rand() * 3); // Số cục mây
  for (let i = 0; i < n; i++) { const r = 1.6 + rand() * 1.6, g = new THREE.IcosahedronGeometry(r, 0); g.translate((i - n / 2) * 2 + rand(), rand() * 0.8, (rand() - 0.5) * 2.5); g.scale(1, 0.6, 1); parts.push(g); } // Các cục tròn dẹt nối nhau theo chiều ngang
  return mergeGeometries(parts); // Gộp thành 1 đám mây
} // Hết mây
export { box as mbox, cyl as mcyl }; // Cho file cảnh dùng chung hàm dựng khối hộp và khối trụ có màu
