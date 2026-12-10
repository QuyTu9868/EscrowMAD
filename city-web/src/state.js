// Luật của thành phố: dữ liệu, đặt và xoá công trình, làm đường, mua đất, kinh tế. File này không vẽ gì
import { BUILDINGS, ROAD_COST, PLOT_BASE_PRICE, START_MONEY, GROW_EVERY, INCOME_EVERY, TAX_PER_PERSON, LEVELS } from './data/buildings.js'; // Lấy số liệu từ file dữ liệu

export const MAP_SIZE = 500; // Bản đồ danh nghĩa 500x500 ô (chỉ lưu ô có đồ)
export const CAP_SIZE = 100; // Vùng chơi được tối đa 100x100 ô
export const CAP_START = 200; // Vùng 100x100 bắt đầu từ ô số 200, tức nằm giữa bản đồ 500x500
export const PLOT = 20; // Mỗi mảnh đất là 20x20 ô
export const PLOTS_PER_SIDE = CAP_SIZE / PLOT; // Mỗi cạnh có 5 mảnh, tổng 25 mảnh
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 4 hướng: Bắc (lên), Đông (phải), Nam (xuống), Tây (trái)

export const key = (x, z) => x + ',' + z; // Đổi toạ độ ô thành chuỗi "x,z" để làm khoá tra cứu
export const parseKey = (k) => k.split(',').map(Number); // Đổi chuỗi "x,z" ngược lại thành 2 số
const DEFS = new Map(BUILDINGS.map((d) => [d.id, d])); // Bảng tra loại công trình theo id
export const getDef = (id) => DEFS.get(id); // Hàm lấy thông tin 1 loại công trình theo id

export function newCityData(name) { // Tạo dữ liệu cho 1 thành phố mới tinh
  return { name, money: START_MONEY, level: 1, plots: ['2,2'], roads: [], buildings: [] }; // Có sẵn mảnh đất giữa (2,2), chưa có đường và nhà
} // Hết hàm tạo dữ liệu mới

export function createCity(data) { // Dựng thành phố đang chơi từ dữ liệu đã lưu
  const city = { name: data.name, money: data.money, level: data.level, plots: new Set(data.plots), roads: new Set(), buildings: new Map(), tiles: new Map(), nextId: 1, population: 0, energyMade: 0, energyUsed: 0, lastIncome: 0, timers: { grow: 0, income: 0 } }; // Gom mọi thông tin thành phố vào 1 object
  for (const [x, z] of data.roads) city.roads.add(key(x, z)); // Nạp lại từng ô đường
  for (const b of data.buildings) insertBuilding(city, b.type, b.x, b.z, b.people || 0); // Nạp lại từng công trình kèm số dân đang ở
  refreshFacing(city); // Quay mặt tiền nhà về phía đường
  recount(city); // Tính lại dân, điện
  return city; // Trả về thành phố đã dựng
} // Hết hàm dựng thành phố

export function toData(city) { // Đổi thành phố đang chơi thành dữ liệu gọn để lưu
  return { name: city.name, money: Math.floor(city.money), level: city.level, plots: [...city.plots], roads: [...city.roads].map(parseKey), buildings: [...city.buildings.values()].map((b) => ({ type: b.type, x: b.x, z: b.z, people: b.people })) }; // Chỉ lưu thứ cần thiết, ô trống không lưu
} // Hết hàm đổi ra dữ liệu

export const inCap = (x, z) => x >= CAP_START && z >= CAP_START && x < CAP_START + CAP_SIZE && z < CAP_START + CAP_SIZE; // Ô có nằm trong vùng 100x100 không
export const plotOf = (x, z) => key(Math.floor((x - CAP_START) / PLOT), Math.floor((z - CAP_START) / PLOT)); // Ô thuộc mảnh đất nào (toạ độ mảnh 0..4)
export const isOwned = (city, x, z) => inCap(x, z) && city.plots.has(plotOf(x, z)); // Ô đã được mua đất chưa

export function footprintStart(def, x, z) { // Tìm góc trên trái của công trình khi người chơi chạm vào ô giữa
  const off = Math.floor((def.size - 1) / 2); // Lùi lại nửa kích thước, nhà 3x3 thì lùi 1 ô
  return { x: x - off, z: z - off }; // Trả về toạ độ góc
} // Hết hàm tìm góc

function forEachTile(def, x0, z0, fn) { // Chạy hàm fn cho từng ô mà công trình chiếm
  for (let dx = 0; dx < def.size; dx++) for (let dz = 0; dz < def.size; dz++) fn(x0 + dx, z0 + dz); // Duyệt hết các ô trong hình vuông size x size
} // Hết hàm duyệt ô

export function checkPlace(city, def, x0, z0) { // Kiểm tra đặt được công trình không, trả về lý do nếu không được
  if (city.level < def.unlockLevel) return 'Chưa mở khoá, cần cấp ' + def.unlockLevel; // Chưa đủ cấp
  let reason = null; // Chưa có lý do cấm
  forEachTile(def, x0, z0, (x, z) => { // Xét từng ô công trình sẽ chiếm
    if (reason) return; // Đã có lý do rồi thì thôi
    if (!isOwned(city, x, z)) reason = 'Có ô chưa mua đất'; // Ô chưa mua
    else if (city.roads.has(key(x, z)) || city.tiles.has(key(x, z))) reason = 'Chỗ này đã có công trình'; // Ô đã có đường hoặc nhà
  }); // Hết duyệt ô
  if (reason) return reason; // Có lý do cấm thì trả về luôn
  if (city.money < def.cost) return 'Không đủ tiền (cần ' + def.cost + ')'; // Thiếu tiền
  return null; // Không có gì cấm, đặt được
} // Hết hàm kiểm tra

function insertBuilding(city, type, x, z, people) { // Thêm 1 công trình vào dữ liệu (không trừ tiền)
  const def = getDef(type); // Lấy thông tin loại công trình
  if (!def) return null; // Loại lạ (ví dụ save cũ) thì bỏ qua
  const b = { id: city.nextId++, type, def, x, z, rot: 0, people }; // Tạo bản ghi công trình
  city.buildings.set(b.id, b); // Cất vào danh sách công trình
  forEachTile(def, x, z, (tx, tz) => city.tiles.set(key(tx, tz), b.id)); // Đánh dấu các ô bị chiếm
  return b; // Trả về công trình vừa thêm
} // Hết hàm thêm

export function placeBuilding(city, type, x0, z0) { // Người chơi đặt công trình
  const def = getDef(type); // Lấy thông tin loại
  const reason = checkPlace(city, def, x0, z0); // Kiểm tra luật
  if (reason) return { reason }; // Không được thì trả lý do
  city.money -= def.cost; // Trừ tiền
  const b = insertBuilding(city, type, x0, z0, 0); // Thêm công trình, chưa có dân
  b.rot = facingOf(city, b); // Quay mặt tiền về phía đường
  return { building: b }; // Trả về công trình mới
} // Hết hàm đặt

export function buildingAt(city, x, z) { // Tìm công trình ở 1 ô
  const id = city.tiles.get(key(x, z)); // Lấy id công trình đang chiếm ô
  return id ? city.buildings.get(id) : null; // Có thì trả về, không thì null
} // Hết hàm tìm

export function removeAt(city, x, z) { // Xoá thứ đang ở 1 ô, hoàn lại nửa tiền
  const k = key(x, z); // Khoá của ô
  if (city.roads.has(k)) { city.roads.delete(k); city.money += Math.floor(ROAD_COST / 2); return { road: k }; } // Là đường thì xoá đường
  const b = buildingAt(city, x, z); // Tìm công trình
  if (!b) return { reason: 'Ô này đang trống' }; // Không có gì để xoá
  forEachTile(b.def, b.x, b.z, (tx, tz) => city.tiles.delete(key(tx, tz))); // Bỏ đánh dấu các ô
  city.buildings.delete(b.id); // Xoá khỏi danh sách
  city.money += Math.floor(b.def.cost / 2); // Hoàn nửa tiền
  return { building: b }; // Trả về công trình đã xoá
} // Hết hàm xoá

export function placeRoadLine(city, x1, z1, x2, z2) { // Làm đường từ ô đầu tới ô cuối: đi ngang trước rồi đi dọc
  const path = [[x1, z1]]; // Danh sách ô sẽ làm đường, bắt đầu từ ô đầu
  let x = x1, z = z1; // Vị trí đang xét
  while (x !== x2) { x += Math.sign(x2 - x1); path.push([x, z]); } // Đi ngang tới cột của ô cuối
  while (z !== z2) { z += Math.sign(z2 - z1); path.push([x, z]); } // Rồi đi dọc tới ô cuối
  const added = []; let reason = null; // Ô đã làm được và lý do dừng (nếu có)
  for (const [px, pz] of path) { // Xét từng ô trên đường đi
    const k = key(px, pz); // Khoá của ô
    if (city.roads.has(k)) continue; // Đã có đường thì bỏ qua, không tốn tiền
    if (!isOwned(city, px, pz)) { reason = 'Đường đi vào đất chưa mua'; break; } // Gặp đất chưa mua thì dừng
    if (city.tiles.has(k)) { reason = 'Đường bị công trình chắn'; break; } // Gặp nhà thì dừng
    if (city.money < ROAD_COST) { reason = 'Hết tiền làm đường'; break; } // Hết tiền thì dừng
    city.money -= ROAD_COST; city.roads.add(k); added.push(k); // Trừ tiền, thêm đường, ghi lại ô mới
  } // Hết duyệt ô
  return { added, reason }; // Trả về các ô đã làm và lý do dừng
} // Hết hàm làm đường

function sideTiles(b, dir) { // Các ô nằm sát 1 cạnh của công trình theo hướng dir
  const s = b.def.size, out = []; // Kích thước và danh sách kết quả
  for (let i = 0; i < s; i++) { // Mỗi cạnh có s ô
    if (dir === 0) out.push([b.x + i, b.z - 1]); // Cạnh Bắc
    if (dir === 1) out.push([b.x + s, b.z + i]); // Cạnh Đông
    if (dir === 2) out.push([b.x + i, b.z + s]); // Cạnh Nam
    if (dir === 3) out.push([b.x - 1, b.z + i]); // Cạnh Tây
  } // Hết duyệt
  return out; // Trả về danh sách ô
} // Hết hàm cạnh

const sideHasRoad = (city, b, dir) => sideTiles(b, dir).some(([x, z]) => city.roads.has(key(x, z))); // Cạnh này có đường không
export const hasRoad = (city, b) => [0, 1, 2, 3].some((d) => sideHasRoad(city, b, d)); // Công trình có nằm cạnh đường không
const DIR_ANGLE = [Math.PI, Math.PI / 2, 0, -Math.PI / 2]; // Góc quay để mặt tiền nhìn về Bắc, Đông, Nam, Tây

function facingOf(city, b) { // Chọn hướng mặt tiền: ưu tiên phía có đường
  for (const d of [2, 1, 3, 0]) if (sideHasRoad(city, b, d)) return DIR_ANGLE[d]; // Thử Nam, Đông, Tây, Bắc (Nam và Đông quay về phía camera)
  return 0; // Không có đường thì nhìn về Nam
} // Hết hàm chọn hướng

export function refreshFacing(city) { // Sau khi đường thay đổi, quay lại mặt tiền các nhà
  const changed = []; // Danh sách nhà bị đổi hướng
  for (const b of city.buildings.values()) { const r = facingOf(city, b); if (r !== b.rot) { b.rot = r; changed.push(b); } } // Nhà nào đổi hướng thì ghi lại
  return changed; // Trả về để phần vẽ cập nhật
} // Hết hàm quay nhà

export function recount(city) { // Tính lại tổng dân, điện tạo ra, điện dùng
  let pop = 0, made = 0, used = 0; // Bắt đầu từ 0
  for (const b of city.buildings.values()) { // Duyệt mọi công trình
    pop += b.people; // Cộng dân
    if (b.def.energyMake) made += b.def.energyMake; // Nhà máy thì cộng điện tạo ra
    if (b.def.energyUse && (b.def.kind !== 'house' && b.def.kind !== 'apartment' || b.people > 0)) used += b.def.energyUse; // Nhà có người ở và cửa hàng thì dùng điện
  } // Hết duyệt
  city.population = pop; city.energyMade = made; city.energyUsed = used; // Ghi kết quả
} // Hết hàm tính lại

export const energyFactor = (city) => city.energyUsed === 0 ? 1 : 0.5 + 0.5 * Math.min(1, city.energyMade / city.energyUsed); // Hệ số thu nhập: đủ điện = 100%, không có điện = 50%

export function tick(city, dt) { // Chạy kinh tế theo thời gian, dt là số giây trôi qua
  const events = []; // Các sự kiện xảy ra (thu tiền, lên cấp) để báo giao diện
  city.timers.grow += dt; city.timers.income += dt; // Cộng dồn thời gian
  if (city.timers.grow >= GROW_EVERY) { // Đến lúc dân chuyển vào hoặc chuyển đi
    city.timers.grow -= GROW_EVERY; // Đặt lại đồng hồ
    for (const b of city.buildings.values()) { // Duyệt công trình
      if (!b.def.residents) continue; // Chỉ nhà ở mới có dân
      const target = hasRoad(city, b) ? b.def.residents : 0; // Có đường thì dân muốn ở đầy, không có đường thì bỏ đi
      if (b.people < target) b.people++; else if (b.people > target) b.people--; // Mỗi lần thay đổi 1 người
    } // Hết duyệt
  } // Hết phần dân
  recount(city); // Tính lại dân và điện
  if (city.timers.income >= INCOME_EVERY) { // Đến lúc thu tiền
    city.timers.income -= INCOME_EVERY; // Đặt lại đồng hồ
    let gross = city.population * TAX_PER_PERSON, upkeep = 0; // Thuế từ dân, phí vận hành
    for (const b of city.buildings.values()) { // Duyệt công trình
      if (b.def.income && hasRoad(city, b)) gross += b.def.income; // Cửa hàng cạnh đường thì có thu
      if (b.def.upkeep) upkeep += b.def.upkeep; // Nhà máy thì tốn phí
    } // Hết duyệt
    const gain = Math.round(gross * energyFactor(city)) - upkeep; // Thu nhập nhân hệ số điện rồi trừ phí
    city.money += gain; city.lastIncome = gain; // Cộng tiền, nhớ lại lần thu gần nhất
    events.push({ type: 'income', gain }); // Báo sự kiện thu tiền
  } // Hết phần thu tiền
  while (city.level < LEVELS.length && city.population >= LEVELS[city.level]) { city.level++; events.push({ type: 'levelUp', level: city.level }); } // Đủ dân thì lên cấp (cấp không bao giờ tụt)
  return events; // Trả về các sự kiện
} // Hết hàm chạy kinh tế

export const nextLevelPop = (city) => LEVELS[city.level]; // Số dân cần cho cấp tiếp theo (undefined nếu đã tối đa)
export const plotPrice = (city) => PLOT_BASE_PRICE * city.plots.size; // Giá mảnh đất kế tiếp: càng nhiều mảnh càng đắt

export function checkBuyPlot(city, px, pz) { // Kiểm tra mua được mảnh đất (px, pz) không
  if (px < 0 || pz < 0 || px >= PLOTS_PER_SIDE || pz >= PLOTS_PER_SIDE) return 'Ngoài giới hạn 100x100'; // Ra ngoài vùng tối đa
  if (city.plots.has(key(px, pz))) return 'Mảnh này đã là của bạn'; // Đã mua rồi
  if (!DIRS.some(([dx, dz]) => city.plots.has(key(px + dx, pz + dz)))) return 'Chỉ mua được mảnh sát đất đã có'; // Phải nằm sát đất đã có
  if (city.money < plotPrice(city)) return 'Không đủ tiền (cần ' + plotPrice(city) + ')'; // Thiếu tiền
  return null; // Mua được
} // Hết hàm kiểm tra mua

export function buyPlot(city, px, pz) { // Mua mảnh đất
  const reason = checkBuyPlot(city, px, pz); // Kiểm tra luật
  if (reason) return reason; // Không được thì trả lý do
  city.money -= plotPrice(city); city.plots.add(key(px, pz)); // Trừ tiền (theo giá trước khi thêm), thêm mảnh
  return null; // Thành công
} // Hết hàm mua
