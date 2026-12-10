// Phần vẽ thế giới: mặt đất, lưới ô, mảnh đất đã mua, đường, công trình, ô sáng (highlight)
import * as THREE from 'three'; // Thư viện vẽ 3D
import { MAP_SIZE, CAP_SIZE, CAP_START, PLOT, PLOTS_PER_SIDE, DIRS, HWY_Z0, HWY_Z1, key, parseKey, isHighway, isWater } from './state.js'; // Hằng số bản đồ và hàm khoá ô
import { makeBuildingMesh, LOT_CARS, makeHomeCar, makeRoadMesh, makeHighway, lampGeo, poolGeo, plainBaked, poolMaterial } from './models.js'; // Hàm dựng model, mẫu đèn đường, vầng sáng đèn
import { snowyMaterial } from './look.js'; // Chất liệu có tuyết phủ mùa đông
import { createScenery } from './scenery.js'; // Cảnh núi, sông hồ, rừng quanh thành phố

const HALF = MAP_SIZE / 2; // Nửa bản đồ (250), dùng để đặt ô số 250 vào giữa thế giới 3D
export const tileToWorld = (x, z) => new THREE.Vector3(x - HALF + 0.5, 0, z - HALF + 0.5); // Đổi toạ độ ô ra vị trí 3D (tâm ô)
export const worldToTile = (p) => ({ x: Math.floor(p.x + HALF), z: Math.floor(p.z + HALF) }); // Đổi vị trí 3D ra toạ độ ô

function flatPlane(size, color, y) { // Tạo tấm phẳng nằm ngang
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), snowyMaterial(new THREE.MeshLambertMaterial({ color }), 'flat')); // Tấm vuông xoay nằm xuống, mùa đông có tuyết
  m.position.y = y; // Đặt độ cao
  return m; // Trả về tấm
} // Hết hàm tấm phẳng

function lineGeo(points) { // Tạo hình đường kẻ từ danh sách toạ độ
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); // Gắn toạ độ vào hình
} // Hết hàm đường kẻ

export function createWorld(scene) { // Tạo phần vẽ thế giới
  const scenery = createScenery(scene); // Mặt đất có núi ở rìa, sông hồ, rừng cây, cửa hầm cao tốc
  const capCenter = CAP_START + CAP_SIZE / 2 - HALF; // Tâm vùng 100x100 trong thế giới 3D
  const cap = flatPlane(CAP_SIZE, '#74a055', -0.02); cap.position.x = cap.position.z = capCenter; scene.add(cap); // Nền rừng trên đất chưa mua (xanh sẫm)
  const plotLayer = new THREE.Group(), roadLayer = new THREE.Group(), buildingLayer = new THREE.Group(); // 3 lớp: đất, đường, công trình
  scene.add(plotLayer, roadLayer, buildingLayer); // Thêm vào sân khấu
  const highway = makeHighway(HWY_Z0 - HALF, HWY_Z1 + 1 - HALF); highway.position.x = CAP_START + CAP_SIZE / 2 - HALF; highway.position.y = 0.005; scene.add(highway); // Cao tốc 6 làn cố định, nằm ngay dưới mảnh đất đầu
  const roadMeshes = new Map(), buildingMeshes = new Map(); // Tra model theo ô đường và theo id công trình
  const ownedMat = snowyMaterial(new THREE.MeshLambertMaterial({ color: '#8cc56d' }), 'owned'); // Màu cỏ của đất đã mua (mùa đông có tuyết)
  const gridMat = new THREE.LineBasicMaterial({ color: '#76ad58' }); // Màu đường kẻ lưới ô
  const lockedMat = new THREE.LineBasicMaterial({ color: '#7f9468' }); // Màu viền mảnh đất chưa mua
  const plotGeo = new THREE.PlaneGeometry(PLOT, PLOT).rotateX(-Math.PI / 2); // Tấm cỏ cho 1 mảnh 20x20
  const h = PLOT / 2, grid = [], border = [-h, 0, -h, h, 0, -h, h, 0, -h, h, 0, h, h, 0, h, -h, 0, h, -h, 0, h, -h, 0, -h]; // Nửa cạnh mảnh, danh sách nét lưới, 4 cạnh viền
  for (let i = 0; i <= PLOT; i++) grid.push(-h + i, 0, -h, -h + i, 0, h, -h, 0, -h + i, h, 0, -h + i); // Mỗi vòng thêm 1 nét dọc và 1 nét ngang
  const gridGeo = lineGeo(grid), borderGeo = lineGeo(border); // Hình lưới và hình viền dùng chung

  function rebuildPlots(city) { // Vẽ lại các mảnh đất (sau khi mua thêm)
    plotLayer.clear(); // Xoá hình cũ
    scenery.setOwned(city.plots); // Mảnh đã mua thì rừng biến mất, mảnh chưa mua thì có rừng
    for (let px = 0; px < PLOTS_PER_SIDE; px++) for (let pz = 0; pz < PLOTS_PER_SIDE; pz++) { // Duyệt 25 mảnh
      const cx = CAP_START + px * PLOT + h - HALF, cz = CAP_START + pz * PLOT + h - HALF; // Tâm mảnh trong thế giới 3D
      if (city.plots.has(key(px, pz))) { // Mảnh đã mua
        const g = new THREE.Mesh(plotGeo, ownedMat); g.position.set(cx, 0, cz); plotLayer.add(g); // Tấm cỏ xanh
        const l = new THREE.LineSegments(gridGeo, gridMat); l.position.set(cx, 0.005, cz); plotLayer.add(l); // Lưới ô nằm trên cỏ
      } else { // Mảnh chưa mua
        const l = new THREE.LineSegments(borderGeo, lockedMat); l.position.set(cx, -0.015, cz); plotLayer.add(l); // Chỉ vẽ viền để biết ranh giới
      } // Hết phân loại
    } // Hết duyệt mảnh
  } // Hết vẽ đất

  function roadMask(city, x, z) { // Tính đường ở ô (x,z) nối với những hướng nào
    let m = 0; // Chưa nối hướng nào
    DIRS.forEach(([dx, dz], i) => { if (city.roads.has(key(x + dx, z + dz)) || isHighway(x + dx, z + dz)) m |= 1 << i; }); // Hàng xóm có đường (hoặc là cao tốc) thì bật bit hướng đó
    return m; // Trả về mã nối
  } // Hết tính nối

  function refreshRoads(city, keys) { // Vẽ lại các ô đường thay đổi và hàng xóm của chúng (để đường tự nối)
    const todo = new Set(); // Danh sách ô cần vẽ lại
    for (const k of keys) { const [x, z] = parseKey(k); todo.add(k); for (const [dx, dz] of DIRS) todo.add(key(x + dx, z + dz)); } // Thêm ô đó và 4 ô xung quanh
    for (const k of todo) { // Xét từng ô
      const old = roadMeshes.get(k); if (old) { roadLayer.remove(old); roadMeshes.delete(k); } // Xoá model cũ
      if (!city.roads.has(k)) continue; // Ô không còn đường thì thôi
      addRoad(city, k); // Dựng model mới đúng kiểu nối
    } // Hết duyệt
    for (const [k, m] of roadMeshes) if (m.userData.ok !== city.connected.has(k)) { roadLayer.remove(m); addRoad(city, k); } // Ô nào vừa nối hoặc vừa mất nối cao tốc thì vẽ lại màu
    refreshLamps(city); // Đặt lại đèn đường
  } // Hết vẽ đường
  const MAX_LAMPS = 3000; // Tối đa 3000 đèn đường (đủ cho 100x100 ô)
  const lamps = new THREE.InstancedMesh(lampGeo(), plainBaked, MAX_LAMPS), pools = new THREE.InstancedMesh(poolGeo(0.55), poolMaterial, MAX_LAMPS); // Khối đèn và khối vầng sáng (vẽ hàng nghìn bản trong 1 lần)
  lamps.count = pools.count = 0; pools.renderOrder = 2; scene.add(lamps, pools); // Ban đầu chưa có đèn, vầng sáng vẽ sau mặt đường
  const lampAt = (x, z) => (((x * 73856093) ^ (z * 19349663)) >>> 0) % 3 === 0; // Chọn cố định khoảng 1/3 số ô đường có đèn (cùng ô thì luôn cùng kết quả)
  function refreshLamps(city) { // Đặt lại đèn đường theo các ô đường hiện có
    const m = new THREE.Matrix4(); let n = 0; // Ma trận tạm, số đèn
    for (const k of city.roads) { // Duyệt từng ô đường
      const [x, z] = parseKey(k); if (!lampAt(x, z) || n >= MAX_LAMPS) continue; // Ô không có đèn thì bỏ qua
      const p = tileToWorld(x, z); lamps.setMatrixAt(n, m.makeTranslation(p.x + 0.44, 0.03, p.z - 0.44)); pools.setMatrixAt(n, m.makeTranslation(p.x + 0.28, 0.06, p.z - 0.44)); n++; // Cột đèn ở góc vỉa hè, vầng sáng ngay dưới bóng đèn
    } // Hết duyệt
    lamps.count = pools.count = n; lamps.instanceMatrix.needsUpdate = pools.instanceMatrix.needsUpdate = true; // Cập nhật số đèn
  } // Hết đặt đèn

  function addRoad(city, k) { // Dựng và đặt 1 ô đường
    const [x, z] = parseKey(k), ok = city.connected.has(k), m = makeRoadMesh(roadMask(city, x, z), ok, isWater(x, z)); // Đường chưa nối cao tốc có màu đỏ sẫm, ô trên sông thì thành cầu
    m.userData.ok = ok; m.position.copy(tileToWorld(x, z)); roadLayer.add(m); roadMeshes.set(k, m); // Nhớ trạng thái nối và đặt vào đúng ô
  } // Hết dựng 1 ô đường

  function addBuilding(b) { // Vẽ 1 công trình
    const m = makeBuildingMesh(b.def); // Dựng model theo loại
    m.position.set(b.x + b.def.size / 2 - HALF, 0, b.z + b.def.size / 2 - HALF); // Đặt vào tâm vùng nó chiếm
    m.rotation.y = b.rot; // Quay mặt tiền
    m.userData.lot = (LOT_CARS[b.type] || []).map(([x, z, c, k]) => { const car = makeHomeCar(c, k); car.position.set(x, 0.012, z); car.rotation.y = Math.PI / 2; m.add(car); return car; }); // Xe đậu ở bãi (chung cư, cao ốc) là model con riêng, đầu xe quay vào nhà
    buildingLayer.add(m); buildingMeshes.set(b.id, m); // Thêm vào sân khấu và nhớ lại
  } // Hết vẽ công trình

  function topOf(b) { // Vị trí nóc công trình (để đặt lửa, khói)
    const m = buildingMeshes.get(b.id), g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); // Lấy khung bao của model
    return new THREE.Vector3(m.position.x, g.boundingBox.max.y, m.position.z); // Tâm công trình, độ cao bằng nóc
  } // Hết hàm nóc
  function removeBuilding(b) { const m = buildingMeshes.get(b.id); if (m) { buildingLayer.remove(m); buildingMeshes.delete(b.id); } } // Xoá model công trình
  function setCarOut(b, out, spot = 0) { const m = buildingMeshes.get(b.id); if (m && m.userData.lot.length) m.userData.lot[spot].visible = !out; else if (m) { const n = makeBuildingMesh(b.def, out); m.geometry = n.geometry; m.material = n.material; } } // Đổi model nhà sang bản có hoặc không có xe đậu (xe nhà đang chạy ngoài đường); bãi nhiều chỗ thì chỉ ẩn hoặc hiện xe ở chỗ spot
  function setRotation(b) { const m = buildingMeshes.get(b.id); if (m) m.rotation.y = b.rot; } // Cập nhật hướng mặt tiền

  function rebuildAll(city) { // Vẽ lại toàn bộ (khi tải save hoặc chơi ván mới)
    roadLayer.clear(); buildingLayer.clear(); roadMeshes.clear(); buildingMeshes.clear(); // Xoá hết
    rebuildPlots(city); refreshRoads(city, city.roads); // Vẽ đất và đường
    for (const b of city.buildings.values()) addBuilding(b); // Vẽ công trình
  } // Hết vẽ lại toàn bộ

  function makeMark(color, opacity) { // Tạo tấm màu trong suốt nằm trên ô
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); // Tấm 1x1 trong suốt
    m.renderOrder = 5; m.visible = false; scene.add(m); // Vẽ sau cùng, ban đầu ẩn
    return m; // Trả về tấm
  } // Hết tạo tấm
  const highlight = makeMark('#ffffff', 0.5), marker = makeMark('#ffd60a', 0.7); // Ô sáng chính và dấu điểm đầu đường

  function place(m, x0, z0, size, color) { // Đặt tấm sáng phủ vùng size x size từ góc (x0,z0)
    m.scale.set(size, 1, size); m.position.set(x0 + size / 2 - HALF, 0.08, z0 + size / 2 - HALF); // Co giãn và đặt vị trí
    if (color) m.material.color.set(color); m.visible = true; // Đổi màu nếu có và hiện lên
  } // Hết đặt tấm
  const showHighlight = (x0, z0, size, color) => place(highlight, x0, z0, size, color); // Hiện ô sáng
  const showMarker = (x, z) => place(marker, x, z, 1); // Hiện dấu điểm đầu đường
  const hideMarker = () => { marker.visible = false; }; // Ẩn dấu điểm đầu

  function ownedBounds(city) { // Khung bao các mảnh đã mua (để camera không đi quá xa)
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; // Nhỏ nhất, lớn nhất theo x và z
    for (const k of city.plots) { const [px, pz] = parseKey(k); a = Math.min(a, px); b = Math.max(b, px); c = Math.min(c, pz); d = Math.max(d, pz); } // Tìm mảnh ở rìa
    return { minX: CAP_START + a * PLOT - HALF, maxX: CAP_START + (b + 1) * PLOT - HALF, minZ: CAP_START + c * PLOT - HALF, maxZ: CAP_START + (d + 1) * PLOT - HALF }; // Đổi ra toạ độ 3D
  } // Hết khung bao

  return { scenery, lamps, topOf, setCarOut, rebuildPlots, refreshRoads, addBuilding, removeBuilding, setRotation, rebuildAll, showHighlight, showMarker, hideMarker, ownedBounds }; // Các hàm cho file khác dùng
} // Hết tạo thế giới
