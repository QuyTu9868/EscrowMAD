// Luật của thành phố: dữ liệu, đặt và bán công trình, làm đường, cao tốc, sản xuất vàng, nâng cấp, mua đất. File này không vẽ gì
import { BUILDINGS, ROAD_COST, BRIDGE_COST, PLOT_BASE_PRICE, START_MONEY, GROW_EVERY, SELL_REFUND, UPGRADE, LEVELS, MISSIONS, DISASTER, THIEF, DAILY, UPKEEP, SERVICES, HOME_NEEDS, HAPPY } from './data/buildings.js'; // Lấy số liệu từ file dữ liệu

export const MAP_SIZE = 500; // Bản đồ danh nghĩa 500x500 ô (chỉ lưu ô có đồ)
export const CAP_SIZE = 100; // Vùng chơi được tối đa 100x100 ô
export const CAP_START = 200; // Vùng 100x100 bắt đầu từ ô số 200, tức nằm giữa bản đồ 500x500
export const PLOT = 20; // Mỗi mảnh đất là 20x20 ô
export const PLOTS_PER_SIDE = CAP_SIZE / PLOT; // Mỗi cạnh có 5 mảnh, tổng 25 mảnh
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 4 hướng: Bắc (lên), Đông (phải), Nam (xuống), Tây (trái)
export const HWY_Z0 = 260, HWY_Z1 = 262; // Cao tốc 6 làn rộng 3 ô, nằm ngay dưới mép dưới mảnh đất đầu (hàng ô 260, 261, 262), chạy ngang hết bản đồ

export const key = (x, z) => x + ',' + z; // Đổi toạ độ ô thành chuỗi "x,z" để làm khoá tra cứu
export const parseKey = (k) => k.split(',').map(Number); // Đổi chuỗi "x,z" ngược lại thành 2 số
export const isHighway = (x, z) => z >= HWY_Z0 && z <= HWY_Z1; // Ô có nằm trên cao tốc không
export const riverX = (z) => 227.5 + 4 * Math.sin(z / 9) + 2 * Math.sin(z / 23 + 1); // Tâm dòng sông (toạ độ ô theo chiều ngang) ở hàng z: sông chảy dọc từ Bắc xuống Nam, uốn lượn qua cột mảnh đất bên trái mảnh đầu
export const RIVER_HALF = 2; // Ô có tâm cách tâm sông dưới 2 ô là ô nước (sông rộng khoảng 4 ô)
export const isWater = (x, z) => !isHighway(x, z) && Math.abs(x + 0.5 - riverX(z + 0.5)) < RIVER_HALF; // Ô có nằm trên sông không (cao tốc bắc cầu qua sông nên không tính)
const roadCost = (x, z) => isWater(x, z) ? BRIDGE_COST : ROAD_COST; // Giá làm 1 ô: trên sông là cầu, đắt hơn
const DEFS = new Map(BUILDINGS.map((d) => [d.id, d])); // Bảng tra loại công trình theo id
export const getDef = (id) => DEFS.get(id); // Hàm lấy thông tin 1 loại công trình theo id

export function newCityData(name) { // Tạo dữ liệu cho 1 thành phố mới tinh
  return { name, money: START_MONEY, level: 1, plots: ['2,2'], roads: [], buildings: [], missionIndex: 0, disastersOn: true, stats: { firesOut: 0, bestCollect: 0, maxLv: 1, thieves: 0 }, daily: null }; // Có sẵn mảnh đất giữa (2,2), chưa có đường và nhà, đang ở nhiệm vụ đầu, bật thảm hoạ
} // Hết hàm tạo dữ liệu mới

export function createCity(data) { // Dựng thành phố đang chơi từ dữ liệu đã lưu
  const city = { name: data.name, money: data.money, level: data.level, plots: new Set(data.plots), roads: new Set(), connected: new Set(), buildings: new Map(), tiles: new Map(), nextId: 1, population: 0, energyMade: 0, energyUsed: 0, timers: { grow: 0, disaster: randomGap(data), thief: thiefGap() }, thief: null, daily: data.daily || null, missionIndex: data.missionIndex || 0, disastersOn: data.disastersOn !== false, stats: { firesOut: 0, bestCollect: 0, maxLv: 1, thieves: 0, ...data.stats }, fires: new Map(), storm: 0, refunded: 0 }; // Gom mọi thông tin thành phố vào 1 object (save cũ thiếu trường mới thì dùng giá trị mặc định)
  for (const [x, z] of data.roads) if (!isHighway(x, z)) city.roads.add(key(x, z)); // Nạp lại từng ô đường (ô đường cũ nằm trên cao tốc thì bỏ)
  for (const s of data.buildings) { // Nạp lại từng công trình
    const def = getDef(s.type); // Loại công trình
    if (!def) continue; // Loại lạ thì bỏ qua
    if (!fits(city, def, s.x, s.z)) { city.money += s.spent || def.cost; city.refunded++; continue; } // Kích cỡ mới bị chồng lên thứ khác hoặc đè cao tốc: trả lại đủ tiền và bỏ đi
    insertBuilding(city, s.type, s.x, s.z, { people: s.people || 0, lv: s.lv || 1, stored: s.stored || 0, spent: s.spent || def.cost }); // Thêm vào, save cũ chưa có Lv thì coi là Lv1
  } // Hết nạp công trình
  computeConnected(city); // Tính đường nào nối với cao tốc
  refreshFacing(city); // Quay mặt tiền nhà về phía đường
  recount(city); // Tính lại dân, điện
  return city; // Trả về thành phố đã dựng
} // Hết hàm dựng thành phố

export function toData(city) { // Đổi thành phố đang chơi thành dữ liệu gọn để lưu
  return { name: city.name, money: Math.floor(city.money), level: city.level, plots: [...city.plots], roads: [...city.roads].map(parseKey), buildings: [...city.buildings.values()].map((b) => ({ type: b.type, x: b.x, z: b.z, people: b.people, lv: b.lv, stored: Math.floor(b.stored * 10) / 10, spent: b.spent })), missionIndex: city.missionIndex, disastersOn: city.disastersOn, stats: city.stats, daily: city.daily, savedAt: Date.now() }; // Chỉ lưu (kèm giờ lưu để tính offline riêng từng thành phố) thứ cần thiết, ô trống không lưu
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

function tileProblem(city, x, z) { // Lý do 1 ô không xây được (null nếu được)
  if (isHighway(x, z)) return 'Không xây trên cao tốc'; // Ô cao tốc
  if (!isOwned(city, x, z)) return 'Có ô chưa mua đất'; // Ô chưa mua
  if (isWater(x, z)) return 'Không xây nhà trên sông'; // Ô nước chỉ làm cầu được
  if (city.roads.has(key(x, z)) || city.tiles.has(key(x, z))) return 'Chỗ này đã có công trình'; // Ô đã có đường hoặc nhà
  return null; // Ô trống, xây được
} // Hết hàm xét ô

function fits(city, def, x0, z0) { // Công trình có vừa chỗ này không (không xét tiền và cấp)
  let ok = true; // Tạm cho là vừa
  forEachTile(def, x0, z0, (x, z) => { if (ok && tileProblem(city, x, z)) ok = false; }); // Có ô nào vướng thì không vừa
  return ok; // Trả kết quả
} // Hết hàm xét vừa

export function checkPlace(city, def, x0, z0) { // Kiểm tra đặt được công trình không, trả về lý do nếu không được
  if (city.level < def.unlockLevel) return 'Chưa mở khoá, cần cấp ' + def.unlockLevel; // Chưa đủ cấp
  let reason = null; // Chưa có lý do cấm
  forEachTile(def, x0, z0, (x, z) => { if (!reason) reason = tileProblem(city, x, z); }); // Xét từng ô, gặp ô vướng đầu tiên thì ghi lý do
  if (reason) return reason; // Có lý do cấm thì trả về luôn
  if (city.money < def.cost) return 'Không đủ vàng (cần ' + def.cost + ')'; // Thiếu vàng
  return null; // Không có gì cấm, đặt được
} // Hết hàm kiểm tra

function insertBuilding(city, type, x, z, extra) { // Thêm 1 công trình vào dữ liệu (không trừ vàng)
  const def = getDef(type); // Lấy thông tin loại công trình
  const b = { id: city.nextId++, type, def, x, z, rot: 0, people: 0, lv: 1, stored: 0, spent: def.cost, ...extra }; // Tạo bản ghi: Lv, vàng đang chờ nhận, tổng vàng đã bỏ ra
  city.buildings.set(b.id, b); // Cất vào danh sách công trình
  forEachTile(def, x, z, (tx, tz) => city.tiles.set(key(tx, tz), b.id)); // Đánh dấu các ô bị chiếm
  return b; // Trả về công trình vừa thêm
} // Hết hàm thêm

export function placeBuilding(city, type, x0, z0) { // Người chơi đặt công trình
  const def = getDef(type); // Lấy thông tin loại
  const reason = checkPlace(city, def, x0, z0); // Kiểm tra luật
  if (reason) return { reason }; // Không được thì trả lý do
  city.money -= def.cost; // Trừ vàng
  const b = insertBuilding(city, type, x0, z0, {}); // Thêm công trình, chưa có dân
  dailyAdd(city, 'buildCount', 1); // Tính cho nhiệm vụ hằng ngày
  b.rot = facingOf(city, b); // Quay mặt tiền về phía đường
  return { building: b }; // Trả về công trình mới
} // Hết hàm đặt

export function buildingAt(city, x, z) { // Tìm công trình ở 1 ô
  const id = city.tiles.get(key(x, z)); // Lấy id công trình đang chiếm ô
  return id ? city.buildings.get(id) : null; // Có thì trả về, không thì null
} // Hết hàm tìm

export const sellValue = (b) => Math.floor(b.spent * SELL_REFUND); // Bán được bao nhiêu vàng: nửa tổng đã bỏ ra

export function removeAt(city, x, z) { // Bán hoặc xoá thứ đang ở 1 ô
  const k = key(x, z); // Khoá của ô
  if (isHighway(x, z)) return { reason: 'Không xoá được cao tốc' }; // Cao tốc là cố định
  if (city.roads.has(k)) { city.roads.delete(k); city.money += Math.floor(roadCost(x, z) / 2); computeConnected(city); return { road: k }; } // Là đường thì xoá đường, hoàn nửa giá, tính lại kết nối
  const b = buildingAt(city, x, z); // Tìm công trình
  if (!b) return { reason: 'Ô này đang trống' }; // Không có gì để xoá
  const collected = collect(city, b); // Nhận nốt vàng đang chờ trước khi bán
  deleteBuilding(city, b); // Xoá khỏi danh sách
  const refund = sellValue(b); city.money += refund; // Cộng tiền bán
  return { building: b, refund, collected }; // Trả về công trình đã bán và số vàng nhận được
} // Hết hàm bán

function deleteBuilding(city, b) { // Xoá hẳn 1 công trình khỏi dữ liệu (dùng khi bán hoặc nhà cháy sập)
  forEachTile(b.def, b.x, b.z, (tx, tz) => city.tiles.delete(key(tx, tz))); // Bỏ đánh dấu các ô
  city.buildings.delete(b.id); city.fires.delete(b.id); // Xoá khỏi danh sách công trình và danh sách đang cháy
} // Hết hàm xoá hẳn

export function placeRoadLine(city, x1, z1, x2, z2) { // Làm đường từ ô đầu tới ô cuối: đi ngang trước rồi đi dọc
  const path = [[x1, z1]]; // Danh sách ô sẽ làm đường, bắt đầu từ ô đầu
  let x = x1, z = z1; // Vị trí đang xét
  while (x !== x2) { x += Math.sign(x2 - x1); path.push([x, z]); } // Đi ngang tới cột của ô cuối
  while (z !== z2) { z += Math.sign(z2 - z1); path.push([x, z]); } // Rồi đi dọc tới ô cuối
  const added = []; let reason = null; // Ô đã làm được và lý do dừng (nếu có)
  for (const [px, pz] of path) { // Xét từng ô trên đường đi
    const k = key(px, pz); // Khoá của ô
    if (city.roads.has(k) || isHighway(px, pz)) continue; // Đã có đường hoặc là cao tốc thì đi qua, không tốn vàng
    if (!isOwned(city, px, pz)) { reason = 'Đường đi vào đất chưa mua'; break; } // Gặp đất chưa mua thì dừng
    if (city.tiles.has(k)) { reason = 'Đường bị công trình chắn'; break; } // Gặp nhà thì dừng
    const cost = roadCost(px, pz); // Giá ô này: cầu hay đường thường
    if (city.money < cost) { reason = 'Hết vàng làm đường'; break; } // Hết vàng thì dừng
    city.money -= cost; city.roads.add(k); added.push(k); // Trừ vàng, thêm đường, ghi lại ô mới
  } // Hết duyệt ô
  computeConnected(city); // Tính lại đường nào nối cao tốc
  dailyAdd(city, 'roadCount', added.length); // Tính cho nhiệm vụ hằng ngày
  return { added, reason }; // Trả về các ô đã làm và lý do dừng
} // Hết hàm làm đường

export function computeConnected(city) { // Tìm mọi ô đường nối được ra cao tốc (lan dần từ các ô sát cao tốc)
  const seen = new Set(), queue = []; // Ô đã nối và hàng đợi ô cần lan tiếp
  for (const k of city.roads) { const [x, z] = parseKey(k); if (isHighway(x, z - 1) || isHighway(x, z + 1)) { seen.add(k); queue.push([x, z]); } } // Ô đường sát cao tốc là điểm xuất phát
  while (queue.length) { // Còn ô để lan
    const [x, z] = queue.pop(); // Lấy 1 ô ra
    for (const [dx, dz] of DIRS) { const k = key(x + dx, z + dz); if (city.roads.has(k) && !seen.has(k)) { seen.add(k); queue.push([x + dx, z + dz]); } } // Ô đường kề bên chưa xét thì cũng nối, cho vào hàng đợi
  } // Hết lan
  city.connected = seen; // Ghi lại kết quả
} // Hết hàm tính kết nối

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

const sideHasRoad = (city, b, dir) => sideTiles(b, dir).some(([x, z]) => city.roads.has(key(x, z)) || isHighway(x, z)); // Cạnh này có đường (hoặc cao tốc) không
const sideConnected = (city, b, dir) => sideTiles(b, dir).some(([x, z]) => city.connected.has(key(x, z)) || isHighway(x, z)); // Cạnh này có đường đã nối cao tốc không
export const hasRoad = (city, b) => [0, 1, 2, 3].some((d) => sideConnected(city, b, d)); // Công trình có được tính không: phải sát đường đã nối cao tốc (hoặc sát chính cao tốc)
export const needsRoad = (def) => !!(def.gold || def.residents); // Chỉ nhà ở và kinh doanh mới cần nối cao tốc để hoạt động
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

const lvMult = (b) => UPGRADE.mult[b.lv - 1]; // Hệ số sản lượng theo Lv của công trình
export const energyOf = (b) => Math.round((b.def.energyMake || 0) * lvMult(b)); // Điện 1 nhà máy điện tạo ra theo Lv

export function recount(city) { // Tính lại tổng dân, điện tạo ra, điện dùng
  let pop = 0, made = 0, used = 0; // Bắt đầu từ 0
  for (const b of city.buildings.values()) { // Duyệt mọi công trình
    pop += b.people; // Cộng dân
    if (!city.broke) made += energyOf(b); // Nhà máy điện thì cộng điện tạo ra (hết vàng trả phí thì nhà máy ngừng)
    if (b.def.energyUse && (!b.def.residents || b.people > 0)) used += b.def.energyUse; // Nhà có người ở và công trình khác thì dùng điện
  } // Hết duyệt
  city.population = pop; city.energyMade = Math.round(made * (city.storm > 0 ? DISASTER.stormEnergy : 1)); city.energyUsed = used; // Ghi kết quả (đang bão thì điện tạo ra giảm)
} // Hết hàm tính lại

export const energyFactor = (city) => city.energyUsed === 0 ? 1 : 0.5 + 0.5 * Math.min(1, city.energyMade / city.energyUsed); // Hệ số sản lượng: đủ điện = 100%, không có điện = 50%
export const maxPeople = (city, b) => Math.max(1, Math.round((b.def.residents + residentBonus(city, b)) * (HAPPY.minShare + (1 - HAPPY.minShare) * happiness(city, b)))); // Số dân tối đa 1 nhà (cộng thưởng công viên, trường; thiếu dịch vụ thì bớt tới một nửa)

export const upkeepOf = (d) => (d.kind === 'tree' ? 0 : Math.round(d.cost * (UPKEEP.rate[d.cat] || 0))); // Phí duy trì mỗi giờ của 1 loại công trình (cây xanh miễn phí)
export const totalUpkeep = (city) => [...city.buildings.values()].reduce((s, b) => s + upkeepOf(b.def), 0) + city.roads.size * UPKEEP.road; // Tổng phí mỗi giờ: công trình và đường
function payUpkeep(city, seconds) { city.money = Math.max(0, city.money - totalUpkeep(city) * seconds / 3600); } // Trừ phí trong 1 khoảng thời gian, không để vàng âm (không có nợ)

const serviceOpen = (city, svc) => BUILDINGS.some((d) => d.serves === svc && d.unlockLevel <= city.level); // Dịch vụ đã mở khoá chưa (chưa mở thì dân chưa đòi)
export const needsOf = (city, house) => (HOME_NEEDS[house.def.size] || []).filter((svc) => serviceOpen(city, svc)); // Các dịch vụ 1 nhà đang đòi
export const covered = (city, house, svc) => !city.broke && [...city.buildings.values()].some((s) => s.def.serves === svc && near(house, s, s.def.serveRadius)); // Có công trình dịch vụ đó ở gần và còn chạy (hết vàng thì dịch vụ ngừng)
export const missingOf = (city, house) => needsOf(city, house).filter((svc) => !covered(city, house, svc)); // Các dịch vụ đang thiếu của 1 nhà
export function happiness(city, house) { // Mức hài lòng 1 nhà: tỉ lệ dịch vụ đã có (0 tới 1)
  const sig = city.buildings.size + '|' + city.nextId + '|' + city.level + '|' + !!city.broke; // Dấu hiệu thành phố: đổi khi xây, phá, lên cấp, hết vàng
  if (city.happySig !== sig) { city.happySig = sig; city.happy = new Map(); } // Thành phố đổi thì xoá bộ nhớ tạm (đỡ phải tính lại mỗi khung hình)
  if (!city.happy.has(house.id)) { const n = needsOf(city, house); city.happy.set(house.id, n.length ? 1 - missingOf(city, house).length / n.length : 1); } // Chưa có thì tính rồi nhớ
  return city.happy.get(house.id); // Trả về mức đã nhớ
} // Hết hàm hài lòng 1 nhà
export function cityHappiness(city) { // Mức hài lòng cả thành phố: trung bình các nhà, nhà to tính nặng hơn
  let sum = 0, w = 0; for (const b of city.buildings.values()) if (b.def.residents) { sum += happiness(city, b) * b.def.residents; w += b.def.residents; } // Cộng có trọng số theo sức chứa
  return w ? sum / w : 1; // Chưa có nhà thì coi như hài lòng hết
} // Hết hài lòng thành phố
export const capOf = (b) => Math.floor((b.def.gold || 0) * lvMult(b) * b.def.fill / 60); // Sức chứa kho vàng: sản lượng tối đa mỗi giờ x số phút đầy / 60

export function rateOf(city, b) { // Số vàng mỗi giờ công trình đang sinh ra lúc này
  if (!b.def.gold || !hasRoad(city, b) || city.fires.has(b.id)) return 0; // Không sinh vàng, chưa nối cao tốc hoặc đang cháy thì 0
  let r = b.def.gold * lvMult(b); // Sản lượng theo Lv
  if (b.def.residents) r *= Math.min(1, b.people / maxPeople(city, b)); // Nhà ở: càng đông người ở càng nhiều vàng
  return r * energyFactor(city) * (city.storm > 0 ? DISASTER.stormIncome : 1); // Nhân hệ số điện và hệ số bão
} // Hết hàm sản lượng

export const totalRate = (city) => Math.round([...city.buildings.values()].reduce((s, b) => s + rateOf(city, b), 0)); // Tổng vàng mỗi giờ cả thành phố

function produce(city, seconds) { // Cho các công trình sinh vàng trong 1 khoảng thời gian, đầy kho thì dừng
  for (const b of city.buildings.values()) { const r = rateOf(city, b); if (r > 0) b.stored = Math.min(capOf(b), b.stored + r * seconds / 3600); } // Cộng vàng theo giây, không vượt sức chứa
} // Hết hàm sinh vàng

export function applyOffline(city, seconds) { // Tính phần sản xuất trong lúc tắt game, trả về số vàng đã sinh thêm
  if (!(seconds > 5)) return 0; // Vắng quá ngắn thì bỏ qua
  for (const b of city.buildings.values()) if (b.def.residents) b.people = hasRoad(city, b) ? maxPeople(city, b) : 0; // Nhà đã nối cao tốc thì dân đã chuyển vào đầy
  recount(city); // Tính lại dân và điện
  const m0 = city.money; payUpkeep(city, Math.min(seconds, UPKEEP.offlineHours * 3600)); city.offlinePaid = Math.round(m0 - city.money); // Trừ phí duy trì lúc vắng (tối đa vài giờ), nhớ số đã trừ để báo
  const before = [...city.buildings.values()].reduce((s, b) => s + b.stored, 0); // Tổng vàng chờ trước đó
  produce(city, seconds); // Sinh vàng cho thời gian vắng mặt (đầy kho thì dừng)
  return Math.floor([...city.buildings.values()].reduce((s, b) => s + b.stored, 0) - before); // Trả về phần sinh thêm
} // Hết hàm tính offline

export function collect(city, b) { // Người chơi chạm để nhận vàng đang chờ của 1 công trình
  const amount = Math.floor(b.stored); // Chỉ lấy phần nguyên
  if (amount <= 0) return 0; // Chưa có gì thì thôi
  b.stored -= amount; city.money += amount; // Chuyển vàng vào túi
  city.stats.bestCollect = Math.max(city.stats.bestCollect, amount); // Ghi lần nhận nhiều nhất (cho nhiệm vụ)
  dailyAdd(city, 'collectSum', amount); dailyAdd(city, 'collectTaps', 1); // Tính cho nhiệm vụ hằng ngày
  return amount; // Trả về số đã nhận
} // Hết hàm nhận vàng

export const canUpgrade = (b) => !!(b.def.gold || b.def.energyMake); // Chỉ công trình sinh vàng hoặc sinh điện mới nâng cấp được
export const upgradeCost = (b) => Math.round(b.def.cost * UPGRADE.costRate * b.lv); // Giá nâng lên Lv tiếp theo

export function upgrade(city, b) { // Nâng cấp 1 công trình, trả lý do nếu không được
  if (!canUpgrade(b)) return 'Công trình này không nâng cấp được'; // Loại công cộng, cây
  if (b.lv >= UPGRADE.maxLv) return 'Đã cấp tối đa'; // Hết cấp
  if (b.def.residents && missingOf(city, b).length) return 'Dân chưa hài lòng, thiếu: ' + missingOf(city, b).map((s) => SERVICES[s]).join(', '); // Nhà thiếu dịch vụ thì không nâng được
  const c = upgradeCost(b); // Giá nâng
  if (city.money < c) return 'Không đủ vàng (cần ' + c + ')'; // Thiếu vàng
  city.money -= c; b.spent += c; b.lv++; // Trừ vàng, cộng vào tổng đã bỏ ra, lên Lv
  city.stats.maxLv = Math.max(city.stats.maxLv, b.lv); // Ghi Lv cao nhất từng đạt (cho nhiệm vụ)
  dailyAdd(city, 'upgradeCount', 1); // Tính cho nhiệm vụ hằng ngày
  recount(city); // Điện có thể tăng
  return null; // Thành công
} // Hết hàm nâng cấp

export function tick(city, dt) { // Chạy thành phố theo thời gian, dt là số giây trôi qua
  const events = []; // Các sự kiện xảy ra (lên cấp, nhiệm vụ, thảm hoạ) để báo giao diện
  city.timers.grow += dt; // Cộng dồn thời gian
  if (city.timers.grow >= GROW_EVERY) { // Đến lúc dân chuyển vào hoặc chuyển đi
    city.timers.grow -= GROW_EVERY; // Đặt lại đồng hồ
    for (const b of city.buildings.values()) { // Duyệt công trình
      if (!b.def.residents) continue; // Chỉ nhà ở mới có dân
      const target = hasRoad(city, b) && !city.fires.has(b.id) ? maxPeople(city, b) : 0; // Nối cao tốc và không cháy thì dân muốn ở đầy, không thì bỏ đi
      if (b.people < target) b.people++; else if (b.people > target) b.people--; // Mỗi lần thay đổi 1 người
    } // Hết duyệt
  } // Hết phần dân
  payUpkeep(city, dt); // Trừ phí duy trì
  const broke = city.money <= 0 && totalUpkeep(city) > 0; // Hết vàng trả phí
  if (broke !== !!city.broke) { city.broke = broke; events.push({ type: broke ? 'broke' : 'unbroke' }); } // Đổi trạng thái thì báo giao diện
  recount(city); // Tính lại dân và điện
  produce(city, dt); // Các công trình sinh vàng vào kho riêng, chờ người chơi chạm nhận
  while (city.level < LEVELS.length && city.population >= LEVELS[city.level]) { city.level++; events.push({ type: 'levelUp', level: city.level }); } // Đủ dân thì lên cấp (cấp không bao giờ tụt)
  checkMission(city, events); // Kiểm tra nhiệm vụ
  checkDaily(city, events); // Kiểm tra nhiệm vụ hằng ngày
  thiefTick(city, dt, events); // Chạy minigame Bắt trộm
  disasters(city, dt, events); // Chạy thảm hoạ
  return events; // Trả về các sự kiện
} // Hết hàm chạy thành phố

export const nextLevelPop = (city) => LEVELS[city.level]; // Số dân cần cho cấp tiếp theo (undefined nếu đã tối đa)
export const plotPrice = (city) => PLOT_BASE_PRICE * city.plots.size * city.plots.size; // Giá mảnh đất kế tiếp: tăng theo bình phương số mảnh đã có

export function checkBuyPlot(city, px, pz) { // Kiểm tra mua được mảnh đất (px, pz) không
  if (px < 0 || pz < 0 || px >= PLOTS_PER_SIDE || pz >= PLOTS_PER_SIDE) return 'Ngoài giới hạn 100x100'; // Ra ngoài vùng tối đa
  if (city.plots.has(key(px, pz))) return 'Mảnh này đã là của bạn'; // Đã mua rồi
  if (!DIRS.some(([dx, dz]) => city.plots.has(key(px + dx, pz + dz)))) return 'Chỉ mua được mảnh sát đất đã có'; // Phải nằm sát đất đã có
  if (city.money < plotPrice(city)) return 'Không đủ vàng (cần ' + plotPrice(city) + ')'; // Thiếu vàng
  return null; // Mua được
} // Hết hàm kiểm tra mua

export function buyPlot(city, px, pz) { // Mua mảnh đất
  const reason = checkBuyPlot(city, px, pz); // Kiểm tra luật
  if (reason) return reason; // Không được thì trả lý do
  city.money -= plotPrice(city); city.plots.add(key(px, pz)); // Trừ vàng (theo giá trước khi thêm), thêm mảnh
  return null; // Thành công
} // Hết hàm mua

const center = (b) => [b.x + b.def.size / 2, b.z + b.def.size / 2]; // Tâm công trình (theo toạ độ ô)
const near = (a, b, r) => { const [ax, az] = center(a), [bx, bz] = center(b); return Math.max(Math.abs(ax - bx), Math.abs(az - bz)) <= r + (a.def.size + b.def.size) / 2 - 1; }; // 2 công trình cách nhau không quá r ô

export function residentBonus(city, house) { // Số dân thưởng thêm cho 1 nhà nhờ công viên, trường học ở gần
  const got = new Map(); // Mỗi loại công trình thưởng chỉ tính 1 lần
  for (const b of city.buildings.values()) if (b.def.bonusResidents && !got.has(b.type) && near(house, b, b.def.bonusRadius)) got.set(b.type, b.def.bonusResidents); // Có loại thưởng ở gần thì ghi lại
  let sum = 0; for (const v of got.values()) sum += v; // Cộng các khoản thưởng
  return sum; // Trả về tổng thưởng
} // Hết hàm thưởng dân

export const currentMission = (city) => MISSIONS[city.missionIndex]; // Nhiệm vụ đang làm (undefined nếu đã xong hết)

export function missionProgress(city, m) { // Đếm tiến độ của 1 nhiệm vụ
  if (m.type === 'roads') return city.connected.size; // Số ô đường đã nối cao tốc
  if (m.type === 'build') return [...city.buildings.values()].filter((b) => b.type === m.id && (!needsRoad(b.def) || hasRoad(city, b))).length; // Số công trình loại đó (nhà ở, kinh doanh phải nối cao tốc mới tính)
  if (m.type === 'pop') return city.population; // Số dân
  if (m.type === 'level') return city.level; // Cấp
  if (m.type === 'plots') return city.plots.size; // Số mảnh đất
  if (m.type === 'money') return Math.floor(city.money); // Số vàng
  if (m.type === 'firesOut') return city.stats.firesOut; // Số đám cháy đã dập
  if (m.type === 'collect') return city.stats.bestCollect; // Lần nhận vàng nhiều nhất
  if (m.type === 'upgrade') return city.stats.maxLv; // Lv cao nhất từng nâng
  if (m.type === 'thieves') return city.stats.thieves; // Số tên trộm đã bắt
  if (m.type === 'happy') return Math.round(cityHappiness(city) * 100); // Mức hài lòng cả thành phố (phần trăm)
  return 0; // Loại lạ thì coi như 0
} // Hết hàm tiến độ

function checkMission(city, events) { // Xong nhiệm vụ thì thưởng và chuyển sang cái tiếp
  const m = currentMission(city); // Nhiệm vụ hiện tại
  if (!m || missionProgress(city, m) < m.target) return; // Chưa xong thì thôi
  city.money += m.reward; city.missionIndex++; // Thưởng vàng, sang nhiệm vụ sau
  events.push({ type: 'mission', mission: m }); // Báo giao diện
} // Hết hàm kiểm tra nhiệm vụ

const lvAbove2 = (city) => Math.max(0, (city ? city.level : 1) - 2); // Số cấp vượt cấp 2 (thảm hoạ mạnh dần theo số này)
function randomGap(city) { return (DISASTER.minGap + Math.random() * (DISASTER.maxGap - DISASTER.minGap)) / (1 + DISASTER.perLevel * lvAbove2(city)); } // Thời gian ngẫu nhiên tới thảm hoạ sau (cấp càng cao càng gần)
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)]; // Chọn ngẫu nhiên 1 phần tử

export function startDisaster(city, kind, events) { // Bắt đầu 1 thảm hoạ (kind: fire, storm, quake)
  if (kind === 'fire') { // Cháy nhà
    const list = [...city.buildings.values()].filter((b) => b.def.kind !== 'tree' && !city.fires.has(b.id)); // Công trình có thể cháy (trừ cây)
    if (!list.length) return; // Không có gì để cháy
    const weighted = list.flatMap((b) => (isProtected(city, b) ? [b] : Array(DISASTER.unprotectedWeight).fill(b))); // Nhà ngoài vùng cứu hoả được ghi nhiều lần cho dễ trúng
    const b = pickOne(weighted); city.fires.set(b.id, 0); events.push({ type: 'fire', building: b }); // Châm lửa 1 công trình ngẫu nhiên
  } else if (kind === 'storm') { // Bão
    city.storm = DISASTER.stormTime + DISASTER.stormPerLevel * lvAbove2(city); events.push({ type: 'storm', time: city.storm }); // Đặt thời gian bão (cấp cao bão dài hơn)
  } else if (kind === 'quake') { // Động đất
    const [lo, hi] = DISASTER.quakeRoads, n = lo + Math.floor(Math.random() * (hi - lo + 1) + DISASTER.quakePerLevel * lvAbove2(city)), broken = []; // Số ô đường sẽ bị phá (cấp cao phá nhiều hơn)
    for (let i = 0; i < n && city.roads.size; i++) { const k = pickOne([...city.roads]); city.roads.delete(k); broken.push(k); } // Phá ngẫu nhiên từng ô
    computeConnected(city); // Đường đứt có thể làm khu khác mất nối cao tốc
    events.push({ type: 'quake', roads: broken }); // Báo các ô bị phá
  } // Hết phân loại
} // Hết hàm bắt đầu thảm hoạ

export const isProtected = (city, b) => [...city.buildings.values()].some((s) => s.def.protectRadius && s.id !== b.id && near(b, s, s.def.protectRadius)); // Có trạm cứu hoả ở gần không

export function extinguish(city, b) { // Người chơi tự dập lửa
  if (city.money < DISASTER.extinguishCost) return 'Không đủ vàng dập lửa (cần ' + DISASTER.extinguishCost + ')'; // Thiếu vàng
  city.money -= DISASTER.extinguishCost; city.fires.delete(b.id); city.stats.firesOut++; // Trừ vàng, tắt lửa, đếm thành tích
  return null; // Thành công
} // Hết hàm dập lửa

function disasters(city, dt, events) { // Chạy thảm hoạ mỗi khung hình
  if (city.storm > 0) { city.storm -= dt; if (city.storm <= 0) events.push({ type: 'stormEnd' }); } // Đếm ngược bão, hết thì báo
  for (const [id, t] of city.fires) { // Duyệt các nhà đang cháy
    const b = city.buildings.get(id), time = t + dt; city.fires.set(id, time); // Cộng thời gian cháy
    if (isProtected(city, b) && time >= DISASTER.fireStationTime) { city.fires.delete(id); city.stats.firesOut++; events.push({ type: 'fireOut', building: b }); continue; } // Trạm cứu hoả dập xong
    if (time < DISASTER.fireBurnTime) continue; // Chưa cháy hết thì thôi
    deleteBuilding(city, b); events.push({ type: 'burned', building: b }); // Cháy sập, mất công trình (và vàng đang chờ)
    if (Math.random() < DISASTER.fireSpreadChance + DISASTER.spreadPerLevel * lvAbove2(city)) { // Lửa có thể lan (cấp cao lan dễ hơn)
      const next = [...city.buildings.values()].filter((o) => o.def.kind !== 'tree' && !city.fires.has(o.id) && near(b, o, 1)); // Nhà sát bên chưa cháy
      if (next.length) { const o = pickOne(next); city.fires.set(o.id, 0); events.push({ type: 'fire', building: o, spread: true }); } // Châm lửa nhà đó
    } // Hết phần lan lửa
  } // Hết duyệt đám cháy
  if (!city.disastersOn || city.level < DISASTER.minLevel || city.buildings.size < 4) return; // Tắt thảm hoạ, chưa đủ cấp hoặc thành phố quá nhỏ thì không có thảm hoạ
  city.timers.disaster -= dt; // Đếm ngược tới thảm hoạ sau
  if (city.timers.disaster > 0) return; // Chưa tới giờ
  city.timers.disaster = randomGap(city); // Hẹn lần sau
  startDisaster(city, pickOne(['fire', 'fire', 'storm', 'quake']), events); // Chọn ngẫu nhiên (cháy hay gặp hơn)
} // Hết hàm thảm hoạ

function thiefGap() { return THIEF.minGap + Math.random() * (THIEF.maxGap - THIEF.minGap); } // Thời gian ngẫu nhiên tới tên trộm sau
export const thiefReward = (city) => THIEF.reward + THIEF.rewardPerLevel * city.level; // Thưởng khi bắt được trộm

export function startThief(city, events) { // Cho 1 tên trộm xuất hiện
  if (city.thief || city.connected.size < THIEF.minRoads) return; // Đang có trộm hoặc ít đường quá thì thôi
  city.thief = { time: THIEF.escapeTime }; events.push({ type: 'thief' }); // Bắt đầu đếm ngược và báo giao diện
} // Hết hàm xuất hiện trộm

function thiefTick(city, dt, events) { // Chạy minigame Bắt trộm mỗi khung hình
  if (city.thief) { // Đang có trộm
    city.thief.time -= dt; if (city.thief.time > 0) return; // Còn thời gian thì chờ
    const lost = Math.min(THIEF.stealMax, Math.floor(city.money * THIEF.stealRate)); city.money -= lost; city.thief = null; // Trộm thoát, lấy đi 1 ít vàng
    events.push({ type: 'thiefEscaped', lost }); return; // Báo giao diện
  } // Hết phần đang có trộm
  if (!city.disastersOn || city.level < THIEF.minLevel) return; // Tắt sự kiện (dùng chung nút Thảm hoạ) hoặc chưa đủ cấp thì không có trộm
  city.timers.thief -= dt; if (city.timers.thief > 0) return; // Chưa tới giờ
  city.timers.thief = thiefGap(); startThief(city, events); // Hẹn lần sau và cho trộm xuất hiện
} // Hết hàm chạy trộm

export function catchThief(city) { // Người chơi chạm trúng trộm, trả về số vàng thưởng
  if (!city.thief) return 0; // Không có trộm thì thôi
  const gold = thiefReward(city); city.money += gold; city.thief = null; city.stats.thieves++; dailyAdd(city, 'thieves', 1); // Thưởng, xoá trộm, đếm thành tích
  return gold; // Trả về thưởng
} // Hết hàm bắt trộm

export const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }; // Ngày hôm nay theo lịch máy, dạng "2026-12-10"

function makeDaily(city, day) { // Tạo 3 nhiệm vụ hằng ngày cho 1 ngày
  let seed = [...day].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7); // Số mầm lấy từ ngày, cùng ngày thì ra cùng nhiệm vụ
  const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 8) / 16777216; }; // Bộ sinh số ngẫu nhiên đơn giản theo mầm
  const pool = DAILY.pool.filter((t) => city.level >= (t.minLevel || 1)), tasks = []; // Các kiểu ra được ở cấp hiện tại
  while (tasks.length < DAILY.count && pool.length) { // Chọn đủ 3 kiểu khác nhau
    const t = pool.splice(Math.floor(rnd() * pool.length), 1)[0], n = t.n + t.perLevel * (city.level - 1); // Lấy ngẫu nhiên 1 kiểu, tính số cần đạt theo cấp
    tasks.push({ type: t.type, text: t.text.replace('{n}', n), target: n, reward: Math.round(t.gold * (1 + DAILY.rewardPerLevel * (city.level - 1))), count: 0, done: false }); // Ghi nhiệm vụ
  } // Hết chọn
  return { day, tasks }; // Trả về bộ nhiệm vụ của ngày
} // Hết hàm tạo nhiệm vụ ngày

export function ensureDaily(city) { // Sang ngày mới thì đổi bộ nhiệm vụ hằng ngày
  const day = todayKey(); if (!city.daily || city.daily.day !== day) city.daily = makeDaily(city, day); // Chưa có hoặc đã cũ thì tạo mới
  return city.daily; // Trả về bộ hiện tại
} // Hết hàm đảm bảo nhiệm vụ ngày

function dailyAdd(city, type, n) { // Cộng tiến độ cho nhiệm vụ hằng ngày cùng kiểu
  if (!n) return; const d = ensureDaily(city); // Không có gì để cộng thì thôi
  for (const t of d.tasks) if (t.type === type && !t.done) t.count += n; // Cộng vào nhiệm vụ chưa xong
} // Hết hàm cộng tiến độ

function checkDaily(city, events) { // Nhiệm vụ hằng ngày nào đủ thì tự thưởng
  for (const t of ensureDaily(city).tasks) if (!t.done && t.count >= t.target) { t.done = true; city.money += t.reward; events.push({ type: 'daily', task: t }); } // Đủ thì đánh dấu xong, cộng thưởng, báo giao diện
} // Hết hàm kiểm tra nhiệm vụ ngày
