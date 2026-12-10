// Cảnh sống động: mây, chim, thuyền, tàu hoả, hươu, trực thăng, khinh khí cầu, khói nhà máy, đài phun nước, người ở quán và công viên, thời tiết và mùa
// Tất cả chỉ để trang trí, không ảnh hưởng luật chơi
import * as THREE from 'three'; // Thư viện vẽ 3D
import { U } from './look.js'; // Các giá trị dùng chung: thời gian, gió, tuyết, màu lá
import { AMBIENT, SEASONS, SEASON_LENGTH, WEATHER, WEATHER_TEXT } from './data/ambient.js'; // Số liệu cảnh sống động
import { makeDeer, makeBird, makeBoat, makeWake, BOAT_KINDS, makeTrainCar, makeHelicopter, makeBalloon, cloudGeo, makePerson, blendModel } from './models.js'; // Các model
import { heightAt, openGround, riverWorldX, LAKES, RAIL_Z, TUNNEL_X, WF_Z, FALL_FOOT } from './scenery.js'; // Địa hình, chỗ đất trống, sông hồ, đường ray, hầm, thác
import { MAP_SIZE, CAP_SIZE } from './state.js'; // Kích thước bản đồ

const HALF = MAP_SIZE / 2, CAP_HALF = CAP_SIZE / 2; // Nửa bản đồ, nửa vùng chơi
const UP = new THREE.Vector3(0, 1, 0), GRAY_CLOUD = new THREE.Color('#8d99a6'); // Trục đứng, màu mây xám khi trời xấu
const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); }; // Chuyển mượt 0..1
const rnd = (a, b) => a + Math.random() * (b - a); // Số ngẫu nhiên trong khoảng a..b
const BASE = { factory: 3, power: 3, nuclear: 3, park: 2, cafe: 1 }; // Model gốc của các loại này vẽ cho cỡ bao nhiêu ô (để tính vị trí ống khói, đài phun nước khi công trình to hơn)
const EMIT = { // Vị trí phát khói và hơi nước trên model gốc: [x, y, z, hơi trắng?]
  factory: [[1.05, 1.6, -0.8, false]], // Ống khói nhà máy: khói xám
  power: [[0.95, 1.1, 0.65, false], [0.7, 1.1, -0.6, true], [-0.35, 0.9, -0.75, true]], // Nhà máy điện: ống khói xám và 2 tháp làm mát hơi trắng
  nuclear: [[0.6, 1.6, -0.6, true], [-0.6, 1.3, -0.75, true]], // Điện hạt nhân: 2 tháp làm mát hơi trắng
}; // Hết danh sách

function localToWorld(b, lx, ly, lz) { // Đổi 1 điểm trên model gốc của công trình ra vị trí thật trong thế giới (có phóng to và xoay)
  const k = b.def.size / BASE[b.def.kind], c = Math.cos(b.rot), s = Math.sin(b.rot); // Hệ số phóng và góc xoay
  return new THREE.Vector3(b.x + b.def.size / 2 - HALF + (lx * c + lz * s) * k, ly * k, b.z + b.def.size / 2 - HALF + (-lx * s + lz * c) * k); // Phóng, xoay, rồi dời tới tâm công trình
} // Hết đổi vị trí

export function createLife(scene, opts) { // Tạo bộ cảnh sống động; opts: effects (mưa), sound (tiếng), isOwned(x, z) ô đã mua chưa
  const { effects, sound } = opts; // Lấy các bộ phận cần dùng
  let time = 0; // Đồng hồ riêng

  // ----- Mây trôi và bóng mây -----
  const soft = !!blendModel('cloud0'); // Có mây và khói vẽ bằng Blender thì tô mịn (không gãy khúc)
  const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: !soft, transparent: true, opacity: 0.9 }); // Mây trắng hơi trong
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.12, depthWrite: false }); // Bóng mây mờ trên mặt đất
  const rand = (() => { let s = 99; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(); // Số ngẫu nhiên cố định cho dáng mây
  const clouds = []; for (let i = 0; i < AMBIENT.clouds; i++) { // Tạo từng đám mây
    const m = new THREE.Mesh(cloudGeo(rand), cloudMat), sh = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), shadowMat); // Đám mây và bóng
    const sc = rnd(0.9, 1.6); m.scale.setScalar(sc); sh.scale.set(6 * sc, 1, 3.5 * sc); sh.renderOrder = 1; // Cỡ mây và bóng
    m.position.set(rnd(-220, 220), rnd(58, 70), rnd(-180, 180)); scene.add(m, sh); clouds.push({ m, sh }); // Vị trí ngẫu nhiên trên trời, đủ cao để không che thành phố khi zoom vừa
  } // Hết mây

  // ----- Đàn chim -----
  const flocks = []; for (let f = 0; f < AMBIENT.flocks; f++) { // Tạo từng đàn
    const birds = []; for (let i = 0; i < AMBIENT.birdsPerFlock; i++) { const b = makeBird(); b.scale.setScalar(1.6); scene.add(b); birds.push({ b, off: new THREE.Vector3(rnd(-2.5, 2.5), rnd(-0.8, 0.8), rnd(-2.5, 2.5)), ph: rnd(0, 6) }); } // Chim trong đàn, mỗi con lệch vị trí một chút
    flocks.push({ birds, r1: rnd(30, 70), r2: rnd(25, 60), w: rnd(0.03, 0.06) * (f % 2 ? 1 : -1), p: rnd(0, 6), y: rnd(9, 15), cx: rnd(-20, 20), cz: rnd(-20, 20) }); // Đường bay vòng lớn riêng của đàn
  } // Hết đàn chim

  // ----- Thuyền trên sông và hồ -----
  const boats = []; // Danh sách thuyền
  const addBoat = (b) => { b.mesh = makeBoat(b.kind); b.wake = makeWake(); b.mesh.add(b.wake); b.mesh.scale.setScalar(1.3); scene.add(b.mesh); boats.push(b); }; // Thêm 1 thuyền có vệt nước
  for (let i = 0; i < AMBIENT.riverBoats; i++) addBoat({ river: true, z: rnd(WF_Z + 6, 55), dir: i % 2 ? -1 : 1, speed: rnd(1.2, 2), kind: i % BOAT_KINDS, ph: rnd(0, 6) }); // Thuyền trên sông, xuôi và ngược dòng
  for (let i = 0; i < AMBIENT.lakeBoats; i++) { const lake = LAKES[i % 2]; addBoat({ lake, a: rnd(0, 6.28), w: rnd(0.04, 0.08) * (i % 2 ? 1 : -1), r: rnd(0.4, 0.6), kind: (i + 1) % BOAT_KINDS, ph: rnd(0, 6) }); } // Thuyền chạy vòng trên hồ

  // ----- Tàu hoả -----
  const train = { cars: [], x: 0, dir: 1, running: false, wait: rnd(8, 20), horn: false }; // Đoàn tàu và trạng thái
  for (let i = 0; i <= AMBIENT.trainCars; i++) { const c = makeTrainCar(i === 0); c.visible = false; c.scale.setScalar(1.15); scene.add(c); train.cars.push(c); } // Đầu máy và các toa, ban đầu ẩn trong hầm
  const CAR_GAP = 1.8; // Khoảng cách giữa tâm 2 toa
  function startTrain() { train.dir = Math.random() < 0.5 ? 1 : -1; train.x = -train.dir * (TUNNEL_X + 1); train.running = true; train.horn = false; } // Cho tàu chạy ra từ 1 trong 2 hầm

  // ----- Hươu trong rừng -----
  const deer = []; // Danh sách hươu
  const freeSpot = (cx, cz, r, tries = 12) => { for (let i = 0; i < tries; i++) { const x = cx + rnd(-r, r), z = cz + rnd(-r, r); if (openGround(x, z) && heightAt(x, z) < 0.5 && Math.max(Math.abs(x), Math.abs(z)) < 78 && !opts.isOwned(Math.floor(x + HALF), Math.floor(z + HALF))) return [x, z]; } return null; }; // Tìm 1 chỗ đất rừng trống, chưa mua, không quá xa
  const forestSpot = () => freeSpot(0, 0, 78, 60) || [rnd(55, 75) * (Math.random() < 0.5 ? -1 : 1), rnd(-40, 40)]; // Chỗ bất kỳ trong rừng (không tìm được thì ra vùng rừng ngoài)
  for (let i = 0; i < AMBIENT.deer; i++) { const [x, z] = forestSpot(), mesh = makeDeer(i % 3 === 0); scene.add(mesh); deer.push({ mesh, x, z, tx: x, tz: z, mode: 'graze', timer: rnd(1, 6), speed: 0, ph: rnd(0, 6) }); } // Thả hươu, cứ 3 con có 1 con đực có gạc

  // ----- Trực thăng và khinh khí cầu -----
  const heli = makeHelicopter(); heli.scale.setScalar(1.3); scene.add(heli); let heliA = rnd(0, 6); // Trực thăng bay vòng quanh thành phố
  const BALLOON_COLORS = [['#e63946', '#f1faee', '#ffb703'], ['#3a86ff', '#ffbe0b', '#8338ec']]; // Màu múi của từng khinh khí cầu
  const balloons = []; for (let i = 0; i < AMBIENT.balloons; i++) { const g = makeBalloon(BALLOON_COLORS[i % 2]); scene.add(g); balloons.push({ g, a: i * Math.PI, ph: rnd(0, 6) }); } // Khinh khí cầu trôi chậm

  // ----- Khói, hơi nước, giọt nước phun (dùng khối bản sao cho nhẹ máy) -----
  const puffGeo = blendModel('puff')?.geo || new THREE.IcosahedronGeometry(1, 0); // Cục khói tròn mềm vẽ bằng Blender (không có thì dùng khối 20 mặt)
  const grayMat = new THREE.MeshLambertMaterial({ color: '#8d8f93', transparent: true, opacity: 0.55, depthWrite: false, flatShading: !soft }), whiteMat = new THREE.MeshLambertMaterial({ color: '#f8f9fa', transparent: true, opacity: 0.6, depthWrite: false, flatShading: !soft }); // Khói xám và hơi trắng
  const half = AMBIENT.smokeMax / 2, grayIM = new THREE.InstancedMesh(puffGeo, grayMat, half), whiteIM = new THREE.InstancedMesh(puffGeo, whiteMat, half); // 2 khối bản sao
  const dropIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.06, 0.04), new THREE.MeshBasicMaterial({ color: '#9bd8f2' }), AMBIENT.dropMax); // Giọt nước phun
  const flakeIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), AMBIENT.flakeMax); // Bông tuyết
  for (const im of [grayIM, whiteIM, dropIM, flakeIM]) { im.count = 0; im.frustumCulled = false; scene.add(im); } // Ban đầu chưa có hạt nào; luôn vẽ (hạt bay khắp nơi)
  const puffs = [], drops = [], flakes = []; // Danh sách hạt đang bay
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(); // Biến tạm dùng lại để đỡ tốn bộ nhớ
  function puff(p, white, size = 1) { if (puffs.length < AMBIENT.smokeMax) puffs.push({ x: p.x + rnd(-0.05, 0.05), y: p.y, z: p.z + rnd(-0.05, 0.05), vy: rnd(0.5, 0.8), age: 0, life: rnd(3, 4.5), size: size * rnd(0.12, 0.2), white, r: rnd(0, 6) }); } // Thả 1 cục khói
  function drop(p, spread, up) { if (drops.length < AMBIENT.dropMax) drops.push({ x: p.x, y: p.y, z: p.z, vx: rnd(-spread, spread), vy: up * rnd(0.8, 1.1), vz: rnd(-spread, spread), floor: p.floor }); } // Thả 1 giọt nước

  // ----- Đời sống trong thành phố: ống khói, đài phun nước, khách ở quán, trẻ con ở công viên -----
  let sig = '', lastCity = null, emitters = [], fountains = [], extras = []; // Dấu hiệu để biết thành phố có thay đổi, danh sách chỗ phát khói, đài phun nước, người trang trí
  function rebuildCity(city) { // Tìm lại các chỗ phát khói, đài phun nước, quán và công viên khi thành phố thay đổi
    for (const e of extras) scene.remove(e.mesh); extras = []; emitters = []; fountains = []; // Dọn người trang trí cũ
    let cafes = 0, kids = 0; // Đếm để không vượt giới hạn
    for (const b of city.buildings.values()) { // Duyệt công trình
      const kind = b.def.kind; // Loại model
      for (const [x, y, z, white] of EMIT[kind] || []) emitters.push({ p: localToWorld(b, x, y, z), white, k: b.def.size / BASE[kind], t: rnd(0, 1) }); // Ống khói và tháp làm mát
      if (kind === 'park' && fountains.length < AMBIENT.fountains) { const p = localToWorld(b, 0, 0.37, 0); p.floor = 0.14 * b.def.size / 2; fountains.push({ p, k: b.def.size / 2, t: 0 }); } // Đài phun nước
      if (kind === 'park' && kids < AMBIENT.parksWithKids) { kids++; for (let i = 0; i < 2; i++) { const mesh = makePerson(3); scene.add(mesh); extras.push({ mesh, b, kid: true, a: i * Math.PI, r: 0.62 * b.def.size / 2, ph: rnd(0, 6) }); } } // 2 trẻ con chạy vòng quanh đài phun nước
      if (kind === 'cafe' && cafes < AMBIENT.cafes) { cafes++; for (const [lx, face] of [[0.04, Math.PI / 2], [0.36, -Math.PI / 2]]) { const mesh = makePerson(Math.floor(Math.random() * 3)); mesh.position.copy(localToWorld(b, lx, 0.02, 0.3)); mesh.rotation.y = b.rot + face; mesh.scale.multiplyScalar(0.8); scene.add(mesh); extras.push({ mesh, b, ph: rnd(0, 6) }); } } // 2 khách đứng 2 bên bàn ngoài sân quán, quay mặt vào nhau
    } // Hết duyệt
  } // Hết tìm lại

  // ----- Thời tiết và mùa -----
  const W = { kind: 'clear', amount: 0, timer: rnd(WEATHER.minGap / 2, WEATHER.minGap), season: -1, seasonOverride: null, rain: false, gray: 0 }; // Trạng thái thời tiết
  const seasonNow = () => W.seasonOverride ?? Math.floor(Date.now() / 1000 / SEASON_LENGTH) % 4; // Mùa hiện tại theo đồng hồ thật (cố định khi test)
  function pickWeather(season) { // Chọn thời tiết mới theo tỉ lệ của mùa
    const w = SEASONS[season].weather, total = Object.values(w).reduce((a, b) => a + b, 0); let r = Math.random() * total; // Tổng trọng số và số ngẫu nhiên
    for (const [k, v] of Object.entries(w)) { if ((r -= v) < 0) return k; } return 'clear'; // Rơi vào ô nào thì chọn kiểu đó
  } // Hết chọn
  function setWeather(kind) { if (kind !== W.kind) { W.kind = kind; W.amount = 0; } W.timer = rnd(WEATHER.minGap, WEATHER.maxGap); } // Đổi thời tiết (bắt đầu nhẹ rồi dày dần)
  const leafTarget = { c1: new THREE.Color(), c2: new THREE.Color() }; // Màu lá đích của mùa

  function update(dt, city, camTarget, camDist) { // Gọi mỗi khung hình; trả về danh sách câu cần báo cho người chơi
    time += dt; U.time.value = time; const msgs = [], night = U.night.value, storm = city.storm > 0; // Thời gian chung, câu báo, độ tối, có bão không

    // Mùa
    const season = seasonNow(); if (season !== W.season) { if (W.season >= 0) msgs.push(SEASONS[season].name + ' đã đến'); W.season = season; if (season !== 3 && W.kind === 'snow') setWeather('clear'); if (season === 3 && W.kind === 'rain') setWeather('clear'); } // Sang mùa mới thì báo, bỏ kiểu thời tiết không hợp mùa
    const sd = SEASONS[season], f = Math.min(1, dt / 6); leafTarget.c1.set(sd.leaf); leafTarget.c2.set(sd.leaf2); // Số liệu mùa, tốc độ đổi màu lá (khoảng 6 giây)
    U.leaf.value.lerp(leafTarget.c1, f); U.leaf2.value.lerp(leafTarget.c2, f); U.leafAmt.value += (sd.leafAmt - U.leafAmt.value) * f; U.leafCut.value += (sd.leafCut - U.leafCut.value) * f; // Màu lá chuyển dần sang mùa mới

    // Thời tiết
    if ((W.timer -= dt) <= 0) { const k = pickWeather(season); if (k !== W.kind) msgs.push(WEATHER_TEXT[k]); setWeather(k); } // Hết giờ thì đổi thời tiết
    W.amount = Math.min(1, W.amount + dt / WEATHER.fade); // Thời tiết dày dần
    const a = (k) => (W.kind === k ? W.amount : 0), rainA = a('rain'), fogA = Math.max(a('fog'), rainA * 0.3, a('snow') * 0.35), snowA = a('snow'); // Mức mưa, sương, tuyết
    const wantRain = storm || rainA > 0.4; if (wantRain !== W.rain) { W.rain = wantRain; effects.setRain(wantRain); } // Bật tắt mưa phủ màn hình
    if (scene.fog) { scene.fog.near = 200 - 192 * fogA; scene.fog.far = 480 - 410 * fogA; } // Sương mù dày thì nhìn gần hơn
    W.gray = Math.max(rainA * 0.55, a('fog') * 0.35, snowA * 0.3); U.wind.value = 1 + 1.3 * rainA + (storm ? 2.5 : 0); // Độ xám của trời (main.js dùng), sức gió
    if (snowA > 0) U.snow.value = Math.min(1, U.snow.value + dt / WEATHER.snowBuild * snowA); else if (season !== 3) U.snow.value = Math.max(0, U.snow.value - dt / WEATHER.snowMelt); // Tuyết rơi thì phủ dần, hết mùa đông thì tan dần

    // Bông tuyết rơi quanh chỗ camera đang nhìn
    const wantFlakes = Math.floor(AMBIENT.flakeMax * snowA), box = 18 + camDist * 0.6, fs = 0.05 + camDist * 0.0025; // Số bông tuyết, vùng rơi rộng theo độ zoom, cỡ bông
    while (flakes.length < wantFlakes) flakes.push({ x: rnd(-1, 1), y: rnd(0, 1), z: rnd(-1, 1), v: rnd(0.8, 1.4), ph: rnd(0, 6) }); flakes.length = Math.min(flakes.length, wantFlakes); // Thêm hoặc bớt bông tuyết
    flakes.forEach((fl, i) => { fl.y -= dt * fl.v * 0.08; if (fl.y < 0) { fl.y = 1; fl.x = rnd(-1, 1); fl.z = rnd(-1, 1); } flakeIM.setMatrixAt(i, M.compose(V.set(camTarget.x + fl.x * box + Math.sin(time + fl.ph) * 0.6, fl.y * box * 0.9, camTarget.z + fl.z * box), Q.identity(), S.setScalar(fs))); }); // Rơi xuống, lắc nhẹ, chạm đất thì bay lại từ trên
    flakeIM.count = flakes.length; flakeIM.instanceMatrix.needsUpdate = true; // Cập nhật bông tuyết

    // Mây
    const camH = camDist * Math.sin(THREE.MathUtils.degToRad(52)); // Độ cao camera
    cloudMat.opacity = 0.85 - 0.55 * smooth(50, 110, camH); cloudMat.color.setRGB(1, 1, 1).lerp(GRAY_CLOUD, Math.max(W.gray, storm ? 0.8 : 0)); shadowMat.opacity = 0.12 * (1 - night) * (1 - W.gray); // Zoom xa thì mây mờ để không che thành phố; trời xấu thì mây xám
    for (const c of clouds) { c.m.position.x += dt * AMBIENT.cloudSpeed * (storm ? 3 : 1); if (c.m.position.x > 230) c.m.position.x -= 460; c.sh.position.set(c.m.position.x - 4, 0.09, c.m.position.z + 3); } // Mây trôi sang Đông, bóng đổ chéo theo hướng nắng

    // Chim
    const birdsOut = night < 0.6 && !storm; // Ban đêm và lúc bão chim về tổ
    for (const fk of flocks) { // Từng đàn
      const t = time * fk.w + fk.p, cx = fk.cx + Math.cos(t) * fk.r1, cz = fk.cz + Math.sin(t * 1.3) * fk.r2, vx = -Math.sin(t) * fk.r1 * fk.w, vz = Math.cos(t * 1.3) * fk.r2 * 1.3 * fk.w, yaw = Math.atan2(-vz, vx); // Tâm đàn bay theo đường cong, hướng bay theo vận tốc (chim nhìn về +x)
      for (const bd of fk.birds) { bd.b.visible = birdsOut; if (!birdsOut) continue; bd.b.position.set(cx + bd.off.x, fk.y + bd.off.y + Math.sin(time * 2 + bd.ph) * 0.2, cz + bd.off.z); bd.b.rotation.y = yaw; const flap = Math.sin(time * 12 + bd.ph) * 0.7; bd.b.userData.wings[0].rotation.x = flap; bd.b.userData.wings[1].rotation.x = -flap; } // Đặt từng con, vỗ cánh
    } // Hết chim

    // Thuyền
    for (const bt of boats) { // Từng thuyền
      let x, z, dx, dz; // Vị trí và hướng đi
      if (bt.river) { bt.z += bt.dir * bt.speed * dt; if (bt.z > 58) bt.dir = -1; if (bt.z < WF_Z + 5) bt.dir = 1; z = bt.z; x = riverWorldX(z) + bt.dir * 0.5; dz = bt.dir; dx = (riverWorldX(z + 0.5) - riverWorldX(z - 0.5)) * bt.dir; } // Thuyền sông: đi dọc sông, tới đầu thì quay lại, đi bên phải dòng
      else { bt.a += bt.w * dt; const l = bt.lake; x = l.x + Math.cos(bt.a) * l.rx * bt.r; z = l.z + Math.sin(bt.a) * l.rz * bt.r; dx = -Math.sin(bt.a) * l.rx * bt.w; dz = Math.cos(bt.a) * l.rz * bt.w; } // Thuyền hồ: chạy vòng bầu dục
      bt.mesh.position.set(x, -0.02 + Math.sin(time * 2 + bt.ph) * 0.015, z); bt.mesh.rotation.set(Math.sin(time * 1.7 + bt.ph) * 0.05, Math.atan2(-dz, dx), 0, 'YXZ'); bt.wake.scale.set(1, 1, 1 + Math.sin(time * 6 + bt.ph) * 0.15); // Nhấp nhô, chòng chành, vệt nước rung
    } // Hết thuyền

    // Tàu hoả
    if (!train.running && (train.wait -= dt) <= 0) startTrain(); // Tới giờ thì tàu chạy
    if (train.running) { // Đang chạy
      train.x += train.dir * AMBIENT.trainSpeed * dt; // Đầu tàu tiến lên
      train.cars.forEach((c, i) => { const x = train.x - train.dir * i * CAR_GAP * 1.15; c.position.set(x, 0.14, RAIL_Z); c.rotation.y = train.dir > 0 ? 0 : Math.PI; c.visible = Math.abs(x) < TUNNEL_X + 0.3; }); // Đặt từng toa, toa còn trong hầm thì ẩn
      if (!train.horn && Math.abs(train.x) < TUNNEL_X) { train.horn = true; sound.play('train', 0.5); } // Đầu tàu vừa ra khỏi hầm thì kéo còi
      const tail = train.x - train.dir * train.cars.length * CAR_GAP * 1.15; if (train.dir * tail > TUNNEL_X + 1) { train.running = false; train.wait = rnd(...AMBIENT.trainGap); train.cars.forEach((c) => { c.visible = false; }); } // Toa cuối đã vào hầm bên kia thì nghỉ chờ chuyến sau
    } // Hết tàu

    // Hươu
    for (const d of deer) { // Từng con
      const owned = opts.isOwned(Math.floor(d.x + HALF), Math.floor(d.z + HALF)); // Đứng trên đất người chơi đã mua chưa
      if (owned && d.mode !== 'flee') { const s = forestSpot(); d.tx = s[0]; d.tz = s[1]; d.mode = 'flee'; d.speed = 3.2; } // Đất bị mua (rừng đã chặt) thì chạy vào rừng khác
      if (d.mode === 'graze' && (d.timer -= dt) <= 0) { const s = freeSpot(d.x, d.z, 6); if (s) { d.tx = s[0]; d.tz = s[1]; d.mode = 'walk'; d.speed = rnd(0.5, 0.8); } else d.timer = 2; } // Ăn cỏ xong thì đi dạo chỗ gần
      if (d.mode !== 'graze') { // Đang di chuyển
        const dx = d.tx - d.x, dz = d.tz - d.z, dist = Math.hypot(dx, dz); // Hướng và khoảng cách tới đích
        if (dist < 0.1) { d.mode = 'graze'; d.timer = rnd(3, 8); d.speed = 0; } else { const st = Math.min(dist, d.speed * dt); d.x += dx / dist * st; d.z += dz / dist * st; d.mesh.rotation.y = Math.atan2(dx, dz); } // Tới nơi thì ăn cỏ, chưa tới thì đi tiếp và quay mặt theo hướng đi
      } // Hết di chuyển
      d.mesh.position.set(d.x, heightAt(d.x, d.z) - 0.02, d.z); const u = d.mesh.userData, sw = d.speed > 0 ? Math.sin(time * (4 + d.speed * 4) + d.ph) * 0.6 : 0; // Đặt trên mặt đất, góc vung chân
      u.legs[0].rotation.x = u.legs[3].rotation.x = sw; u.legs[1].rotation.x = u.legs[2].rotation.x = -sw; u.neck.rotation.x = d.mode === 'graze' ? 1.1 + Math.sin(time * 3 + d.ph) * 0.08 : 0; // Chân chéo vung cùng nhịp, ăn cỏ thì cúi đầu
    } // Hết hươu

    // Trực thăng và khinh khí cầu
    heliA += dt * 0.09; const hx = Math.cos(heliA) * 38, hz = Math.sin(heliA) * 30; heli.position.set(hx, 13 + Math.sin(heliA * 3) * 0.8, hz); heli.rotation.set(0, Math.atan2(-Math.cos(heliA) * 30, -Math.sin(heliA) * 38), -0.12); // Bay vòng bầu dục quanh thành phố, nghiêng vào trong
    heli.userData.rotor.rotation.y += dt * 28; heli.userData.tail.rotation.z += dt * 35; heli.userData.blink.visible = (time % 1.2) < 0.15; // Cánh quạt quay, đèn đỏ nháy
    for (const bl of balloons) { bl.a += dt * 0.015; bl.g.position.set(Math.cos(bl.a) * 75, 22 + Math.sin(time * 0.4 + bl.ph) * 1.2, Math.sin(bl.a) * 58); bl.g.rotation.y += dt * 0.05; } // Khinh khí cầu trôi rất chậm, bồng bềnh lên xuống

    // Thành phố: khói, đài phun nước, khách quán, trẻ con
    const s2 = city.nextId + '|' + city.buildings.size + '|' + city.roads.size; if (city !== lastCity || s2 !== sig) { lastCity = city; sig = s2; rebuildCity(city); } // Thành phố đổi thì tìm lại
    for (const e of emitters) { e.t -= dt; if (e.t <= 0) { e.t = e.white ? 0.5 : 0.35; puff(e.p, e.white, e.k * (e.white ? 1.15 : 1)); } } // Mỗi ống khói thả khói đều đặn
    for (const fo of fountains) { fo.t -= dt; while (fo.t <= 0) { fo.t += 0.04; drop(fo.p, 0.25 * fo.k, 1.3 * Math.sqrt(fo.k)); } } // Đài phun nước phun giọt liên tục
    const foot = FALL_FOOT(); for (let i = 0; i < 2; i++) if (Math.random() < dt * 6) puff(V.set(foot.x + rnd(-1.4, 1.4), 0.1, foot.z + rnd(0, 0.6)), true, 1.8); // Bọt và hơi nước trắng bốc lên ở chân thác
    for (const ex of extras) { // Người trang trí
      if (ex.kid) { ex.a += dt * 1.6; const p = localToWorld(ex.b, Math.cos(ex.a) * ex.r / (ex.b.def.size / 2), 0.03, Math.sin(ex.a) * ex.r / (ex.b.def.size / 2)); ex.mesh.position.copy(p); ex.mesh.rotation.y = ex.b.rot - ex.a; const s = Math.sin(time * 10 + ex.ph) * 0.7, u = ex.mesh.userData; u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s; u.armR.rotation.x = s; } // Trẻ con chạy vòng, vung tay chân
      else { const u = ex.mesh.userData; u.armR.rotation.x = -0.5 - Math.max(0, Math.sin(time * 2 + ex.ph)) * 0.6; u.armL.rotation.x = 0; } // Khách ở quán: thỉnh thoảng giơ tay lên như đang nói chuyện, uống cà phê
    } // Hết người trang trí

    // Cập nhật các hạt khói và giọt nước
    let ng = 0, nw = 0; // Số khói xám, hơi trắng đang vẽ
    for (let i = puffs.length - 1; i >= 0; i--) { // Duyệt ngược để xoá an toàn
      const p = puffs[i]; p.age += dt; if (p.age > p.life) { puffs.splice(i, 1); continue; } // Hết đời thì bỏ
      const k = p.age / p.life; p.y += p.vy * dt; p.x += dt * 0.25 * U.wind.value; // Bay lên, gió thổi lệch sang Đông
      const sz = p.size * (1 + k * 2.4) * (k > 0.8 ? (1 - k) / 0.2 : 1); M.compose(V.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.r + k), S.setScalar(sz)); // To dần rồi tan
      if (p.white) { if (nw < half) whiteIM.setMatrixAt(nw++, M); } else if (ng < half) grayIM.setMatrixAt(ng++, M); // Ghi vào khối bản sao tương ứng
    } // Hết khói
    grayIM.count = ng; whiteIM.count = nw; grayIM.instanceMatrix.needsUpdate = whiteIM.instanceMatrix.needsUpdate = true; // Cập nhật số khói
    let nd = 0; for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.vy -= 4 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < d.floor) { drops.splice(i, 1); continue; } dropIM.setMatrixAt(nd++, M.makeTranslation(d.x, d.y, d.z)); } // Giọt nước bay lên rồi rơi xuống bể
    dropIM.count = nd; dropIM.instanceMatrix.needsUpdate = true; // Cập nhật số giọt
    return msgs; // Trả về câu cần báo
  } // Hết cập nhật

  function reset() { lastCity = null; } // Khi đổi thành phố hoặc chơi ván mới thì tìm lại công trình
  return { update, reset, setWeather: (k) => { setWeather(k); W.amount = 1; }, setSnow: (v) => { U.snow.value = v; }, setLeaves: () => { const sd = SEASONS[seasonNow()]; U.leaf.value.set(sd.leaf); U.leaf2.value.set(sd.leaf2); U.leafAmt.value = sd.leafAmt; U.leafCut.value = sd.leafCut; }, setSeason: (i) => { W.seasonOverride = i; }, trainNow: () => { train.wait = 0; train.running = false; }, get weather() { return W; }, get gray() { return W.gray; }, deer, boats, train, flocks, heli, balloons, clouds, counts: () => ({ puffs: puffs.length, drops: drops.length, flakes: flakes.length, extras: extras.length, emitters: emitters.length, fountains: fountains.length }) }; // Các hàm cho file khác dùng và cho test
} // Hết cảnh sống động
