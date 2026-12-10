// Người đi bộ trên vỉa hè và xe chạy trên đường
import { DIRS, key, parseKey } from './state.js'; // Hướng và hàm khoá ô
import { tileToWorld } from './world.js'; // Đổi ô ra vị trí 3D
import { makePerson, makeCar, PERSON_KINDS, CAR_KINDS } from './models.js'; // Model người và xe

const MAX_PEOPLE = 40, MAX_CARS = 20; // Giới hạn số người và xe để điện thoại chạy mượt

export function createAgents(scene) { // Tạo bộ quản lý người và xe
  const people = [], cars = []; // Danh sách người, danh sách xe
  let spawnTimer = 0; // Đồng hồ thêm dần từng người, từng xe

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

  function step(city, a, dt, isCar) { // Di chuyển 1 người hoặc xe trong dt giây
    if (!city.roads.has(key(a.tx, a.tz))) { const [x, z] = randomRoad(city); a.fx = a.tx = x; a.fz = a.tz = z; a.t = 1; } // Đường dưới chân bị xoá thì chuyển sang chỗ khác
    a.t += a.speed * dt; // Đi thêm 1 đoạn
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
      const u = a.mesh.userData, moving = dx || dz ? 1 : 0, s = Math.sin((a.phase += dt * 9)) * 0.6 * moving; // Góc vung theo nhịp bước
      u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s; u.armR.rotation.x = s; // Chân và tay vung ngược nhau
    } // Hết vung tay chân
  } // Hết hàm di chuyển

  function update(city, dt) { // Gọi mỗi khung hình
    const roads = city.roads.size; // Số ô đường
    const wantPeople = roads ? Math.min(MAX_PEOPLE, Math.floor(city.population / 3)) : 0; // Cứ 3 dân thì có 1 người đi dạo
    const wantCars = roads >= 4 ? Math.min(MAX_CARS, Math.floor(roads / 6) + Math.floor(city.population / 25)) : 0; // Xe theo số ô đường và số dân
    while (people.length > wantPeople) remove(people); // Thừa người thì bỏ bớt
    while (cars.length > wantCars) remove(cars); // Thừa xe thì bỏ bớt
    spawnTimer += dt; // Cộng thời gian
    if (spawnTimer > 0.4) { spawnTimer = 0; if (people.length < wantPeople) spawn(city, people, false); if (cars.length < wantCars) spawn(city, cars, true); } // Mỗi 0,4 giây thêm tối đa 1 người, 1 xe
    for (const a of people) step(city, a, dt, false); // Cho từng người đi
    for (const a of cars) step(city, a, dt, true); // Cho từng xe chạy
  } // Hết cập nhật

  function reset() { while (people.length) remove(people); while (cars.length) remove(cars); } // Xoá hết (khi chơi ván mới)
  return { update, reset, people, cars }; // Các hàm cho file khác dùng
} // Hết bộ quản lý
