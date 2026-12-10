// Người đi bộ trên vỉa hè và xe chạy trên đường
import { DIRS, key, parseKey, HWY_Z0, HWY_Z1, MAP_SIZE } from './state.js';
import { THIEF } from './data/buildings.js'; // Tốc độ chạy của trộm // Hướng, hàm khoá ô, vị trí cao tốc
import { tileToWorld } from './world.js'; // Đổi ô ra vị trí 3D
import { AMBIENT } from './data/ambient.js'; // Số liệu xe nhà dân
import { TUNNEL_X } from './scenery.js'; // Vị trí 2 cửa hầm cao tốc
import { makePerson, makeCar, makeThief, PERSON_KINDS, CAR_KINDS, highwayLanes, carSpots, makeHomeCar } from './models.js'; // Model người và xe, tâm các làn cao tốc

const MAX_PEOPLE = 40, MAX_CARS = 20, HWY_CARS = 40, HWY_SPAN = TUNNEL_X; // Giới hạn số người và xe để điện thoại chạy mượt, số xe trên cao tốc, xe cao tốc chạy giữa 2 cửa hầm (vào hầm bên này thì ra hầm bên kia)
// Người và xe chỉ để trang trí, không ảnh hưởng luật chơi, nhưng phản ứng theo sự kiện: cháy thì người chạy tán loạn và xe dừng, bão thì ít người ra đường và xe chạy chậm, động đất thì mọi người đứng khựng, vui thì người nhảy lên

export function createAgents(scene, world) { // Tạo bộ quản lý người và xe; world dùng để ẩn hiện xe đậu trong sân nhà
  const people = [], cars = []; // Danh sách người, danh sách xe
  let spawnTimer = 0, freeze = 0, cheer = 0, clock = 0; // Đồng hồ thêm dần người xe, thời gian còn đứng khựng (động đất), thời gian còn nhảy mừng, đồng hồ chung
  const H = MAP_SIZE / 2, lanes = highwayLanes(HWY_Z0 - H, HWY_Z1 + 1 - H), hwy = []; // Tâm 6 làn cao tốc (toạ độ 3D) và danh sách xe cao tốc
  for (let i = 0; i < HWY_CARS; i++) { // Tạo sẵn xe cao tốc, chia đều 6 làn
    const lane = i % 6, east = lane < 3, mesh = makeCar(Math.floor(Math.random() * CAR_KINDS)); // Làn, chiều chạy (3 làn phía Nam chạy sang Đông), mẫu xe ngẫu nhiên
    mesh.position.set(-HWY_SPAN + Math.random() * HWY_SPAN * 2, 0.05, lanes[lane]); mesh.rotation.y = east ? 0 : Math.PI; scene.add(mesh); // Đặt ngẫu nhiên dọc làn, quay đầu theo chiều chạy
    hwy.push({ mesh, speed: (east ? 1 : -1) * (2.5 + (lane % 3) * 0.8 + Math.random() * 0.4) }); // Làn trong chạy nhanh hơn làn ngoài
  } // Hết tạo xe cao tốc
  let thief = null; // Kẻ trộm đang chạy (nếu có)
  function react(kind) { if (kind === 'quake') freeze = 2.5; else if (kind === 'cheer') cheer = 2; } // Nhận sự kiện từ game: động đất thì khựng 2,5 giây, vui thì nhảy 2 giây

  const neighbors = (city, x, z) => DIRS.map(([dx, dz]) => [x + dx, z + dz]).filter(([a, b]) => city.roads.has(key(a, b))); // Các ô đường sát bên
  function randomRoad(city) { const all = [...city.roads]; return parseKey(all[Math.floor(Math.random() * all.length)]); } // Chọn ngẫu nhiên 1 ô đường

  function spawn(city, list, isCar) { // Thêm 1 người hoặc 1 xe ở ô đường ngẫu nhiên
    const [x, z] = randomRoad(city); // Chọn chỗ xuất hiện
    const mesh = isCar ? makeCar(Math.floor(Math.random() * CAR_KINDS)) : makePerson(Math.floor(Math.random() * PERSON_KINDS)); // Chọn mẫu ngẫu nhiên
    scene.add(mesh); // Thêm vào sân khấu
    const a = { mesh, fx: x, fz: z, tx: x, tz: z, t: 1, speed: isCar ? 1.6 : 0.45 + Math.random() * 0.2, lane: isCar ? 0.17 : (Math.random() < 0.5 ? -0.41 : 0.41), phase: Math.random() * 6 }; // Vị trí đi từ đâu tới đâu, tốc độ, làn (xe đi bên phải, người đi vỉa hè 1 trong 2 bên)
    list.push(a); // Cất vào danh sách
  } // Hết hàm thêm

  function remove(list) { const a = list.pop(); scene.remove(a.mesh); } // Bỏ bớt 1 người hoặc xe

  function nearFire(city, x, z, r) { // Ô (x,z) có nằm gần nhà đang cháy trong vòng r ô không
    for (const id of city.fires.keys()) { const b = city.buildings.get(id); if (b && Math.abs(b.x + b.def.size / 2 - x) <= r + b.def.size / 2 && Math.abs(b.z + b.def.size / 2 - z) <= r + b.def.size / 2) return true; } // So khoảng cách tới tâm từng nhà cháy
    return false; // Không gần đám cháy nào
  } // Hết hàm gần lửa

  function step(city, a, dt, isCar) { // Di chuyển 1 người hoặc xe trong dt giây
    if (!city.roads.has(key(a.tx, a.tz))) { const [x, z] = randomRoad(city); a.fx = a.tx = x; a.fz = a.tz = z; a.t = 1; } // Đường dưới chân bị xoá thì chuyển sang chỗ khác
    const fire = city.fires.size > 0 && nearFire(city, a.tx, a.tz, isCar ? 2 : 5); // Có đám cháy gần không
    let mult = freeze > 0 ? 0 : 1; // Động đất thì đứng khựng
    if (isCar) { if (fire) mult = 0; if (city.storm > 0) mult *= 0.5; } else if (fire) mult *= 3; // Xe dừng gần lửa và chạy chậm khi bão, người gần lửa chạy gấp 3
    a.t += a.speed * dt * mult; // Đi thêm 1 đoạn
    if (a.t >= 1) { // Đã tới ô đích
      const opts = neighbors(city, a.tx, a.tz), fwd = opts.filter(([x, z]) => x !== a.fx || z !== a.fz); // Các ô đi tiếp được, ưu tiên không quay đầu
      const pick = fwd.length ? fwd : opts; // Hết đường thì quay đầu
      a.fx = a.tx; a.fz = a.tz; a.t = 0; // Ô đích thành ô xuất phát
      if (pick.length) [a.tx, a.tz] = pick[Math.floor(Math.random() * pick.length)]; else a.t = 1; // Chọn ô kế tiếp, ô lẻ loi thì đứng yên
    } // Hết phần chọn đường
    const dx = a.tx - a.fx, dz = a.tz - a.fz, p = tileToWorld(a.fx, a.fz); // Hướng đi và vị trí ô xuất phát
    p.x += dx * a.t - dz * a.lane; p.z += dz * a.t + dx * a.lane; // Đi dọc theo hướng và lệch sang làn của mình
    p.y = isCar ? 0.04 : 0.025; a.mesh.position.copy(p); // Đặt lên mặt đường hoặc vỉa hè
    if (dx || dz) a.mesh.rotation.y = isCar ? Math.atan2(-dz, dx) : Math.atan2(dx, dz); // Quay mặt theo hướng đi (xe có đầu ở +x, người có mặt ở +z)
    if (!isCar) { // Người thì vung tay chân
      const u = a.mesh.userData, moving = (dx || dz) && mult > 0 ? 1 : 0, s = Math.sin((a.phase += dt * 9 * Math.max(mult, 0.0001))) * 0.6 * moving; // Góc vung theo nhịp bước (đứng khựng thì không vung)
      u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s; u.armR.rotation.x = s; // Chân và tay vung ngược nhau
      if (fire) { u.armL.rotation.x = u.armR.rotation.x = Math.PI; } // Gần lửa thì giơ 2 tay lên hoảng hốt
      if (cheer > 0) { a.mesh.position.y += Math.abs(Math.sin(clock * 10 + a.phase)) * 0.12; u.armL.rotation.x = u.armR.rotation.x = Math.PI * 0.9; } // Ăn mừng thì nhảy lên và giơ tay
    } // Hết vung tay chân
  } // Hết hàm di chuyển

  // ----- Xe nhà dân: lùi ra đường, chạy đi, một lúc sau chạy về đậu vào sân -----
  const trips = []; let tripTimer = 0; // Các chuyến đang diễn ra, đồng hồ xét chuyến mới
  function homeSpot(b, lz, s0 = 0) { // Vị trí thật của 1 điểm trên đường xe nhà (cùng cột với chỗ đậu số s0, lz là toạ độ sâu trên model)
    const [lx] = carSpots(b.type)[s0], c = Math.cos(b.rot), s = Math.sin(b.rot), h = MAP_SIZE / 2, cx = b.x + b.def.size / 2 - h, cz = b.z + b.def.size / 2 - h; // Cột đậu xe, góc xoay, tâm nhà
    return { x: cx + lx * c + lz * s, z: cz - lx * s + lz * c }; // Xoay theo hướng nhà rồi dời tới tâm nhà
  } // Hết vị trí
  const frontTile = (b, s0 = 0) => { const p = homeSpot(b, b.def.size / 2 + 0.5, s0); return [Math.floor(p.x + MAP_SIZE / 2), Math.floor(p.z + MAP_SIZE / 2)]; }; // Ô ngay trước chỗ đậu (phải là đường thì xe mới ra được)
  function placeTripCar(t) { // Đặt xe theo tiến độ đi giữa chỗ đậu và mép đường
    const [, z0] = carSpots(t.b.type)[t.s], z1 = t.b.def.size / 2 + 0.5, p = homeSpot(t.b, z0 + (z1 - z0) * t.u, t.s); // Toạ độ sâu chỗ đậu, mép đường, vị trí hiện tại
    t.mesh.position.set(p.x, 0.02, p.z); t.mesh.rotation.y = t.b.rot + Math.PI / 2; // Đặt xe, đầu xe luôn quay vào nhà (ra thì lùi, về thì tiến)
  } // Hết đặt xe
  function endTrip(t, i) { scene.remove(t.mesh); if (t.road) scene.remove(t.road.mesh); trips.splice(i, 1); } // Kết thúc 1 chuyến, bỏ model xe
  function updateTrips(city, dt) { // Chạy các chuyến xe nhà dân
    const go = freeze > 0 || city.storm > 0 ? 0 : 1; // Động đất hoặc bão thì xe đứng yên
    for (let i = trips.length - 1; i >= 0; i--) { // Duyệt từ cuối để xoá được
      const t = trips[i], alive = city.buildings.get(t.b.id) === t.b; // Nhà còn không (bị bán, cháy sập thì thôi)
      if (!alive) { endTrip(t, i); continue; } // Nhà mất thì bỏ chuyến
      if (t.phase === 'out') { t.u = Math.min(1, t.u + dt * AMBIENT.tripSpeed * go); placeTripCar(t); if (t.u >= 1) { const [x, z] = frontTile(t.b, t.s); scene.remove(t.mesh); t.road = { mesh: makeHomeCar(...carSpots(t.b.type)[t.s].slice(2)), fx: x, fz: z, tx: x, tz: z, t: 1, speed: 1.6, lane: 0.17 }; scene.add(t.road.mesh); t.phase = 'away'; t.wait = AMBIENT.tripAway[0] + Math.random() * (AMBIENT.tripAway[1] - AMBIENT.tripAway[0]); } } // Lùi ra tới đường thì nhập dòng xe, đi vắng 1 lúc
      else if (t.phase === 'away') { step(city, t.road, dt, true); if ((t.wait -= dt) <= 0) { const [x, z] = frontTile(t.b, t.s); if (city.roads.has(key(x, z))) { scene.remove(t.road.mesh); t.road = null; scene.add(t.mesh); t.u = 1; t.phase = 'in'; placeTripCar(t); } else t.wait = 5; } } // Chạy trên đường; hết giờ thì xuất hiện ở trước nhà để về (đường trước nhà mất thì đợi thêm)
      else { t.u = Math.max(0, t.u - dt * AMBIENT.tripSpeed * go); placeTripCar(t); if (t.u <= 0) { world.setCarOut(t.b, false, t.s); endTrip(t, i); } } // Chạy vào sân, tới chỗ đậu thì hiện lại xe đậu trong model nhà
    } // Hết duyệt chuyến
    if ((tripTimer += dt) < AMBIENT.tripGap || go === 0) return; tripTimer = 0; // Mỗi vài giây mới xét 1 chuyến mới
    const spots = []; for (const b of city.buildings.values()) (carSpots(b.type) || []).forEach((_, s) => { if (!trips.some((t) => t.b === b && t.s === s) && city.roads.has(key(...frontTile(b, s)))) spots.push([b, s]); }); // Các chỗ đậu còn xe ở nhà và trước chỗ đó là đường
    if (!spots.length || trips.length >= Math.min(AMBIENT.homeTrips, Math.ceil(spots.length / 2))) return; // Không còn xe nào ở nhà hoặc đã đủ chuyến
    const [b, s] = spots[Math.floor(Math.random() * spots.length)], t = { b, s, mesh: makeHomeCar(...carSpots(b.type)[s].slice(2)), u: 0, phase: 'out', road: null }; // Chọn ngẫu nhiên 1 chỗ đậu, tạo xe giống xe đang đậu ở đó
    world.setCarOut(b, true, s); scene.add(t.mesh); placeTripCar(t); trips.push(t); // Ẩn xe đậu trong model, hiện xe chạy được đúng chỗ đó
  } // Hết chuyến xe nhà dân

  function update(city, dt) { // Gọi mỗi khung hình
    freeze = Math.max(0, freeze - dt); cheer = Math.max(0, cheer - dt); clock += dt; // Đếm ngược các phản ứng
    const roads = city.roads.size; // Số ô đường
    const wantPeople = roads ? Math.floor(Math.min(MAX_PEOPLE, Math.floor(city.population / 3)) * (city.storm > 0 ? 0.3 : 1)) : 0; // Cứ 3 dân thì có 1 người đi dạo, bão thì chỉ còn 30% ra đường
    const wantCars = roads >= 4 ? Math.min(MAX_CARS, Math.floor(roads / 6) + Math.floor(city.population / 25)) : 0; // Xe theo số ô đường và số dân
    while (people.length > wantPeople) remove(people); // Thừa người thì bỏ bớt
    while (cars.length > wantCars) remove(cars); // Thừa xe thì bỏ bớt
    spawnTimer += dt; // Cộng thời gian
    if (spawnTimer > 0.4) { spawnTimer = 0; if (people.length < wantPeople) spawn(city, people, false); if (cars.length < wantCars) spawn(city, cars, true); } // Mỗi 0,4 giây thêm tối đa 1 người, 1 xe
    for (const a of people) step(city, a, dt, false); // Cho từng người đi
    if (city.thief && !thief && city.connected.size) { // Luật vừa cho trộm xuất hiện mà chưa có model
      const all = [...city.connected], [x, z] = parseKey(all[Math.floor(Math.random() * all.length)]); // Chọn 1 ô đường đã nối cao tốc
      const mesh = makeThief(); mesh.scale.multiplyScalar(1.4); scene.add(mesh); // Trộm to hơn dân thường cho dễ chạm
      thief = { mesh, fx: x, fz: z, tx: x, tz: z, t: 1, speed: THIEF.speed, lane: 0, phase: 0 }; // Chạy giữa đường
    } // Hết tạo trộm
    if (!city.thief && thief) { scene.remove(thief.mesh); thief = null; } // Trộm bị bắt hoặc đã thoát thì bỏ model
    if (thief) { const f = freeze; freeze = 0; step(city, thief, dt, false); freeze = f; } // Trộm không sợ động đất, cứ chạy
    for (const a of cars) step(city, a, dt, true); // Cho từng xe chạy
    updateTrips(city, dt); // Xe nhà dân ra vào sân
    const hm = freeze > 0 ? 0 : city.storm > 0 ? 0.5 : 1; // Xe cao tốc dừng khi động đất, chậm lại khi bão
    for (const c of hwy) { c.mesh.position.x += c.speed * dt * hm; if (c.mesh.position.x > HWY_SPAN) c.mesh.position.x -= HWY_SPAN * 2; if (c.mesh.position.x < -HWY_SPAN) c.mesh.position.x += HWY_SPAN * 2; } // Chạy thẳng, ra khỏi đoạn thì vòng lại đầu kia
  } // Hết cập nhật

  function reset() { while (people.length) remove(people); while (cars.length) remove(cars); while (trips.length) endTrip(trips[trips.length - 1], trips.length - 1); if (thief) { scene.remove(thief.mesh); thief = null; } } // Xoá hết (khi chơi ván mới)
  const thiefAt = () => thief && thief.mesh.position; // Vị trí trộm trong thế giới 3D (null nếu không có)
  return { update, reset, react, thiefAt, people, cars, hwy, trips }; // Các hàm cho file khác dùng
} // Hết bộ quản lý
