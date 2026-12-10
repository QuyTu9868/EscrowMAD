// Cảnh quanh thành phố, vẽ hết bằng Three.js: địa hình có núi trập trùng ở rìa, sông và hồ, rừng cây trên đất chưa mua, đường hầm cao tốc xuyên núi
import * as THREE from 'three'; // Thư viện vẽ 3D
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; // Hàm gộp nhiều khối thành 1 cho điện thoại vẽ nhanh
import { MAP_SIZE, CAP_START, CAP_SIZE, PLOT, HWY_Z0, HWY_Z1, riverX, RIVER_HALF, key } from './state.js'; // Hằng số bản đồ, đường đi của sông

const HALF = MAP_SIZE / 2; // Nửa bản đồ (250): ô số 250 nằm ở tâm thế giới 3D
const CAP_HALF = CAP_SIZE / 2; // Nửa vùng chơi 100x100 (50 đơn vị quanh tâm)
const HWY_MID = (HWY_Z0 + HWY_Z1 + 1) / 2 - HALF; // Đường giữa cao tốc theo trục z trong thế giới 3D
export const TUNNEL_X = 97.5; // Cửa hầm cao tốc ở 2 bên, cách tâm 97,5 đơn vị (xe chạy vào hầm thì vòng lại)
const LAKES = [ // Các hồ nước (toạ độ 3D, bán kính theo x và z)
  { x: riverX(320) - HALF, z: 70, rx: 22, rz: 12 }, // Hồ lớn phía Nam, nơi sông đổ vào
  { x: 72, z: -74, rx: 13, rz: 9 }, // Hồ nhỏ trong rừng phía Đông Bắc
  { x: -68, z: 32, rx: 9, rz: 7 }, // Ao nhỏ trong rừng phía Tây
]; // Hết danh sách hồ
const RIVER_TOP = 90, RIVER_END = 314; // Sông bắt đầu từ hàng ô 90 (trong khe núi phía Bắc) và chảy tới hàng ô 314 (đổ vào hồ Nam)

function rng(seed) { // Bộ sinh số ngẫu nhiên có hạt giống: lần nào mở game cũng ra cùng 1 cảnh
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // Thuật toán mulberry32: trả số 0..1
} // Hết bộ sinh số

const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }; // Số ngẫu nhiên cố định cho mỗi điểm lưới (0..1)
function noise(x, z) { // Nhiễu mượt (value noise): đồi núi lên xuống tự nhiên thay vì lởm chởm
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j; // Ô lưới chứa điểm và vị trí lẻ trong ô
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); // Làm mềm để chỗ nối giữa các ô không bị gãy
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); // Giá trị 4 góc ô
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; // Pha trộn 4 góc
} // Hết nhiễu
function fbm(x, z) { let s = 0, a = 0.5; for (let o = 0; o < 4; o++) { s += a * noise(x, z); x *= 2.03; z *= 2.03; a *= 0.5; } return s / 0.9375; } // Cộng 4 lớp nhiễu to nhỏ: dáng núi lớn có thêm gờ nhỏ
const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); }; // Chuyển mượt từ 0 lên 1 khi t đi từ a tới b

const riverWorldX = (z) => riverX(z + HALF) - HALF; // Tâm sông trong thế giới 3D ở vị trí z
const inLake = (x, z, grow = 1) => LAKES.some((l) => ((x - l.x) / (l.rx * grow)) ** 2 + ((z - l.z) / (l.rz * grow)) ** 2 < 1); // Điểm có nằm trong hồ không (grow > 1 để chừa bờ)
const nearRiver = (x, z, d) => z > RIVER_TOP - HALF && z < RIVER_END - HALF && Math.abs(x - riverWorldX(z)) < d; // Điểm có cách sông dưới d đơn vị không

export function heightAt(x, z) { // Độ cao mặt đất tại điểm (x, z) trong thế giới 3D
  const d = Math.max(Math.abs(x), Math.abs(z)); // Khoảng cách tới tâm theo hình vuông (vùng chơi cũng hình vuông)
  const ring = smooth(80, 112, d); // 0 ở vùng rừng phẳng, tăng dần thành núi ở rìa
  if (ring <= 0) return 0; // Vùng phẳng thì cao 0
  const n = fbm(x / 40, z / 40), r = 1 - Math.abs(2 * fbm(x / 22 + 5, z / 22 + 9) - 1); // Dáng núi lớn và các sống núi nhọn
  let h = ring * (6 + 40 * n + 26 * r * r); // Cộng lại thành độ cao núi
  if (z < 0) h *= smooth(3, 16, Math.abs(x - riverWorldX(z))); // Khe núi phía Bắc cho sông chảy ra
  if (Math.abs(x) <= TUNNEL_X) h *= smooth(3.5, 10, Math.abs(z - HWY_MID)); // Thung lũng cho cao tốc đi tới cửa hầm
  return h; // Trả về độ cao
} // Hết độ cao

function colorGeo(geo, color) { // Tô 1 màu cho cả khối (màu theo đỉnh)
  const c = new THREE.Color(color), n = geo.attributes.position.count, arr = new Float32Array(n * 3); // Đổi mã màu, đếm đỉnh, mảng màu
  for (let i = 0; i < n; i++) c.toArray(arr, i * 3); // Gán màu từng đỉnh
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3)); return geo; // Gắn màu vào khối
} // Hết tô màu
const toned = (geo) => { geo.deleteAttribute('uv'); return geo.index ? geo.toNonIndexed() : geo; }; // Bỏ toạ độ ảnh và tách đỉnh để gộp được với khối khác

function makeTerrain() { // Dựng mặt đất lớn 500x500: phẳng ở giữa, núi ở rìa
  const SEG = 200, geo = new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE, SEG, SEG).rotateX(-Math.PI / 2).toNonIndexed(); // Tấm lưới 200x200 ô (mỗi ô 2,5 đơn vị), tách đỉnh để mỗi mặt tam giác có màu riêng
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), rand = rng(7); // Toạ độ đỉnh, mảng màu, màu tạm, số ngẫu nhiên
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)) - 0.03); // Nâng từng đỉnh lên đúng độ cao (vùng phẳng thấp hơn mặt đất chơi 0,03)
  geo.computeVertexNormals(); // Tính hướng mặt để ánh sáng đổ đúng
  const nor = geo.attributes.normal; // Hướng của từng mặt
  for (let i = 0; i < pos.count; i += 3) { // Mỗi tam giác tô 1 màu
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, up = nor.getY(i); // Độ cao trung bình và độ dốc của mặt
    const snow = 30 + 8 * noise(pos.getX(i) / 9, pos.getZ(i) / 9); // Độ cao bắt đầu có tuyết (lượn sóng cho tự nhiên)
    if (y > snow && up > 0.55) c.set('#f1f4f7'); // Đỉnh cao, không quá dốc: tuyết trắng
    else if (up < 0.72 || y > snow) c.set('#857b68'); // Vách dốc: đá nâu xám
    else if (y > 16) c.set('#8e9a6a'); // Sườn cao: cỏ khô
    else if (y > 0.6) c.set('#5f8f48'); // Chân núi: cỏ xanh
    else c.set('#6c9a50'); // Vùng phẳng: nền rừng xanh
    c.offsetHSL(0, 0, (rand() - 0.5) * 0.04); // Đậm nhạt mỗi mặt 1 chút cho ra chất low-poly
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3); // Gán màu cho 3 đỉnh của tam giác
  } // Hết tô màu
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); // Gắn màu vào mặt đất
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); // Mặt đất phẳng từng mặt (low-poly)
} // Hết mặt đất

function ribbon(z0, z1, half, y) { // Dải dọc theo sông, rộng 2 x half, nằm ở độ cao y (dùng cho mặt nước và bờ cát)
  const pts = [], idx = []; // Danh sách đỉnh và tam giác
  for (let z = z0; z <= z1; z += 0.5) { const cx = riverWorldX(z); pts.push(cx - half, y, z, cx + half, y, z); } // Mỗi bước 0,5 thêm 2 đỉnh 2 bên bờ
  for (let i = 0; i < pts.length / 6 - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } // Nối thành dải tam giác
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; // Trả về dải
} // Hết dải sông
function lakeGeo(l, grow, y) { // Mặt hồ hình bầu dục có mép lượn sóng
  const g = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), p = g.attributes.position; // Hình tròn 48 cạnh nằm ngang
  for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), w = grow * (1 + 0.08 * Math.sin(a * 3 + l.x) + 0.05 * Math.sin(a * 7)); p.setXYZ(i, l.x + Math.cos(a) * l.rx * w, y, l.z + Math.sin(a) * l.rz * w); } // Kéo từng điểm mép ra hình bầu dục lượn sóng
  p.setXYZ(0, l.x, y, l.z); g.deleteAttribute('uv'); return g; // Tâm hồ
} // Hết mặt hồ

function makeWater() { // Sông, hồ và bờ cát
  const zTop = RIVER_TOP - HALF, zEnd = RIVER_END - HALF; // Đầu và cuối sông trong thế giới 3D
  const sand = mergeGeometries([ribbon(zTop, zEnd, RIVER_HALF + 0.4, 0.008), ...LAKES.map((l) => lakeGeo(l, 1.12, 0.008))]); // Bờ cát rộng hơn mặt nước 1 chút
  const water = mergeGeometries([ribbon(zTop, zEnd, RIVER_HALF - 0.4, 0.012), ...LAKES.map((l) => lakeGeo(l, 1, 0.012))]); // Mặt nước
  const g = new THREE.Group(); // Nhóm chứa nước
  g.add(new THREE.Mesh(sand, new THREE.MeshLambertMaterial({ color: '#d8c79b', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }))); // Bờ cát vàng nhạt (kéo nhẹ về phía camera để không nhấp nháy với mặt đất khi nhìn xa)
  g.add(new THREE.Mesh(water, new THREE.MeshPhongMaterial({ color: '#3d9ad1', specular: '#bfe6ff', shininess: 70, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }))); // Mặt nước xanh, có ánh nắng phản chiếu, kéo về phía camera nhiều hơn bờ cát để không nhấp nháy
  return g; // Trả về nhóm nước
} // Hết nước

function box(w, h, d, color, x, y, z) { return colorGeo(toned(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z)), color); } // Khối hộp, đáy ở độ cao y

function makeTunnels() { // 2 cửa hầm bê tông nơi cao tốc chui vào núi, và lan can cầu cao tốc qua sông
  const parts = [], W = HWY_Z1 - HWY_Z0 + 1; // Các khối, bề rộng cao tốc
  for (const s of [-1, 1]) { // Cửa hầm bên Tây và bên Đông
    const x = s * (TUNNEL_X + 0.5); // Vị trí cửa hầm (mặt trước nhô ra thung lũng 1 chút)
    parts.push(box(1.4, 3.2, W + 2.4, '#a8a49c', x, 0, HWY_MID)); // Khối bê tông bao quanh cửa
    parts.push(box(1.5, 2.2, W + 0.2, '#1c1d21', x, 0, HWY_MID)); // Lòng hầm tối đen
    parts.push(box(1.4, 0.35, W + 2.8, '#8d8a83', x, 3.2, HWY_MID)); // Gờ mái trên cửa hầm
    for (const e of [-1, 1]) parts.push(box(1.5, 0.25, 0.25, '#ffd166', x, 2.3, HWY_MID + e * (W / 2 - 0.3))); // 2 đèn vàng trên cửa
  } // Hết cửa hầm
  const zc = HWY_Z0 + 1.5, cx = riverX(zc) - HALF, span = RIVER_HALF + 1.5; // Chỗ cao tốc vượt sông
  for (const z of [HWY_Z0 - HALF, HWY_Z1 + 1 - HALF]) { // Lan can 2 mép cầu cao tốc
    parts.push(box(span * 2, 0.18, 0.08, '#e9ecef', cx, 0.03, z)); // Thanh lan can
    for (let x = -span; x <= span; x += 0.75) parts.push(box(0.1, 0.28, 0.1, '#ced4da', cx + x, 0, z)); // Cột lan can
  } // Hết lan can cầu
  return new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); // Gộp thành 1 vật thể
} // Hết hầm

function treeGeo(kind) { // Dựng 1 mẫu cây (gốc ở y = 0, cao khoảng 1,6)
  const trunk = colorGeo(toned(new THREE.CylinderGeometry(0.06, 0.09, 0.5, 5).translate(0, 0.05, 0)), '#6b4a2f'); // Thân cây nâu, chôn 1 phần xuống đất
  if (kind === 0) return mergeGeometries([trunk, // Cây thông 2 tầng lá
    colorGeo(toned(new THREE.ConeGeometry(0.46, 0.8, 6).translate(0, 0.65, 0)), '#2f6b3a'), // Tầng lá dưới to
    colorGeo(toned(new THREE.ConeGeometry(0.32, 0.65, 6).translate(0, 1.1, 0)), '#3a7d44')]); // Tầng lá trên nhỏ
  return mergeGeometries([trunk, colorGeo(toned(new THREE.IcosahedronGeometry(0.45, 0).translate(0, 0.75, 0)), '#4f9a3f')]); // Cây tán tròn: khối 20 mặt màu xanh lá
} // Hết mẫu cây

function makeForest() { // Rừng cây: trên mảnh đất chưa mua và vùng quanh thành phố tới chân núi
  const rand = rng(42), list = [[], []]; // Số ngẫu nhiên cố định, danh sách cây theo 2 mẫu
  const keep = (x, z) => !nearRiver(x, z, RIVER_HALF + 0.9) && !inLake(x, z, 1.2) && Math.abs(z - HWY_MID) > 2.4 && !(Math.abs(x) > TUNNEL_X - 3 && Math.abs(z - HWY_MID) < 6); // Không mọc trên sông, hồ, cao tốc, trước cửa hầm
  const add = (x, z, plot, y) => { const kind = rand() < (plot ? 0.45 : 0.62) ? 0 : 1, s = 0.85 + rand() * 0.75; list[kind].push({ x, z, y, s, r: rand() * 6.3, plot, tint: 0.85 + rand() * 0.3 }); }; // Thêm 1 cây: chọn mẫu, cỡ, góc xoay, độ đậm, ghi mảnh đất chứa nó
  for (let x = -CAP_HALF + 0.8; x < CAP_HALF; x += 1.6) for (let z = -CAP_HALF + 0.8; z < CAP_HALF; z += 1.6) { // Lưới 1,6 trong vùng chơi
    const px = x + (rand() - 0.5) * 1.2, pz = z + (rand() - 0.5) * 1.2; // Lệch ngẫu nhiên cho tự nhiên
    if (rand() > 0.72 || !keep(px, pz) || fbm(px / 9 + 30, pz / 9) < 0.3) continue; // Bỏ bớt cho thưa, chừa trảng cỏ
    const plot = key(Math.floor((px + HALF - CAP_START) / PLOT), Math.floor((pz + HALF - CAP_START) / PLOT)); // Cây thuộc mảnh đất nào
    add(px, pz, plot, 0); // Thêm cây (gắn với mảnh đất để mua đất thì cây biến mất)
  } // Hết rừng trong vùng chơi
  for (let x = -175; x < 175; x += 2.2) for (let z = -175; z < 175; z += 2.2) { // Lưới 2,2 ngoài vùng chơi
    const px = x + (rand() - 0.5) * 1.8, pz = z + (rand() - 0.5) * 1.8; // Lệch ngẫu nhiên
    if (Math.max(Math.abs(px), Math.abs(pz)) < CAP_HALF + 0.5 || rand() > 0.6 || !keep(px, pz)) continue; // Trong vùng chơi đã làm ở trên, bỏ bớt cho thưa
    const y = heightAt(px, pz); if (y > 12 || fbm(px / 14, pz / 14 + 50) < 0.28) continue; // Quá cao (trên đường giới hạn cây) hoặc trảng cỏ thì không mọc
    add(px, pz, null, y - 0.03); // Thêm cây ở đúng độ cao sườn núi
  } // Hết rừng ngoài
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); // Chất liệu và biến tạm
  const meshes = list.map((trees, kind) => { // Mỗi mẫu cây là 1 InstancedMesh (vẽ hàng nghìn bản sao trong 1 lần)
    const im = new THREE.InstancedMesh(treeGeo(kind), mat, trees.length); // Tạo khối bản sao
    trees.forEach((t, i) => { t.m = new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.y, t.z), q.setFromAxisAngle(up, t.r), new THREE.Vector3(t.s, t.s * (0.9 + t.tint * 0.2), t.s)); im.setMatrixAt(i, t.m); im.setColorAt(i, c.setScalar(t.tint)); }); // Đặt vị trí, góc, cỡ và độ đậm từng cây
    return im; // Trả về khối cây
  }); // Hết tạo khối
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0); // Ma trận thu nhỏ về 0 để ẩn cây
  function setOwned(plots) { // Ẩn cây trên các mảnh đất đã mua, hiện lại cây trên mảnh chưa mua
    meshes.forEach((im, kind) => { list[kind].forEach((t, i) => { if (t.plot) im.setMatrixAt(i, plots.has(t.plot) ? hidden : t.m); }); im.instanceMatrix.needsUpdate = true; }); // Cập nhật từng cây có gắn mảnh đất
  } // Hết ẩn hiện
  return { meshes, setOwned, count: list[0].length + list[1].length }; // Khối cây, hàm ẩn hiện, tổng số cây
} // Hết rừng

export function createScenery(scene) { // Thêm toàn bộ cảnh quanh thành phố vào sân khấu
  scene.add(makeTerrain(), makeWater(), makeTunnels()); // Mặt đất núi, sông hồ, cửa hầm
  const forest = makeForest(); scene.add(...forest.meshes); // Rừng cây
  return { setOwned: forest.setOwned, trees: forest.count }; // Hàm ẩn cây khi mua đất, số cây (để kiểm tra)
} // Hết cảnh
