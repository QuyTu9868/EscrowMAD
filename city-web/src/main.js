// File chính: tạo cảnh 3D, nối các phần (luật, vẽ, camera, người xe, giao diện, save) và chạy vòng lặp game
import * as THREE from 'three'; // Thư viện vẽ 3D
import { createCity, toData, tick, newCityData, isOwned, footprintStart, checkPlace, placeBuilding, placeRoadLine, removeAt, buildingAt, refreshFacing, hasRoad, getDef, checkBuyPlot, buyPlot, plotPrice, extinguish, startDisaster, CAP_START, PLOT, key } from './state.js'; // Luật thành phố
import { createWorld, worldToTile, tileToWorld } from './world.js'; // Phần vẽ thế giới
import { createCameraControls } from './camera.js'; // Camera cảm ứng
import { createAgents } from './agents.js'; // Người và xe
import { createUI } from './ui.js'; // Giao diện
import { loadSave, newSave, writeSave } from './save.js'; // Lưu và tải
import { createEffects } from './effects.js'; // Hiệu ứng pixel art (pixelfx)
import { BUILDINGS, DISASTER } from './data/buildings.js'; // Danh sách công trình và số liệu thảm hoạ

const scene = new THREE.Scene(); // Sân khấu chứa mọi thứ
scene.background = new THREE.Color('#9fd3e8'); // Màu trời xanh nhạt
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 1, 800); // Camera góc nhìn 40 độ, thấy từ 1 tới 800 đơn vị
const renderer = new THREE.WebGLRenderer({ antialias: true }); // Máy vẽ dùng card đồ hoạ, làm mịn cạnh
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Nét tối đa gấp 2 để đỡ nóng máy
renderer.setSize(window.innerWidth, window.innerHeight); // To bằng màn hình
document.body.prepend(renderer.domElement); // Gắn khung vẽ vào đầu trang (giao diện nằm đè lên trên)
const sun = new THREE.DirectionalLight('#ffffff', 2.0); sun.position.set(12, 20, 6); scene.add(sun); // Đèn mặt trời chiếu chéo
const sky = new THREE.HemisphereLight('#ffffff', '#6b8f5a', 1.3); scene.add(sky); // Ánh sáng nền để mặt khuất không bị đen

const loaded = loadSave(); // Đọc save cũ (null nếu chưa có)
const save = loaded || newSave(); // Chưa có save thì tạo mới
let city = createCity(save.cities[save.currentCity]); // Dựng thành phố đang chơi
const world = createWorld(scene); world.rebuildAll(city); // Vẽ thế giới
const agents = createAgents(scene); // Tạo người và xe
const effects = createEffects(scene); // Tạo bộ hiệu ứng
const fireFx = new Map(); // Ngọn lửa đang cháy trên từng công trình (theo id)
function stopFire(b) { const f = fireFx.get(b.id); if (f) { f.stop(); fireFx.delete(b.id); } } // Tắt hiệu ứng lửa của 1 công trình
const groundOf = (b) => { const p = world.topOf(b); p.y = 0.05; return p; }; // Vị trí mặt đất ngay giữa công trình
const controls = createCameraControls(camera, renderer.domElement, () => world.ownedBounds(city), onTap); // Tạo camera, báo hàm onTap khi chạm ô
const startCenter = () => tileToWorld(CAP_START + 2 * PLOT + PLOT / 2, CAP_START + 2 * PLOT + PLOT / 2); // Tâm mảnh đất ban đầu
controls.reset(startCenter().x - 0.5, startCenter().z - 0.5); // Đưa camera về giữa mảnh đất ban đầu

let tool = 'look', roadStart = null; // Công cụ đang chọn, điểm đầu khi làm đường
const ui = createUI({ onTool: selectTool, onSave: () => ui.say(saveNow() ? 'Đã lưu' : 'Không lưu được: trình duyệt chặn bộ nhớ'), onNew: () => ui.confirm('Xoá thành phố hiện tại và chơi lại từ đầu?', newGame), onDisasterToggle: () => { city.disastersOn = !city.disastersOn; ui.updateHud(city); ui.say('Thảm hoạ ngẫu nhiên: ' + (city.disastersOn ? 'Bật' : 'Tắt')); } }); // Tạo giao diện và nối các nút
ui.renderToolbar(city, tool); ui.updateHud(city); // Vẽ thanh công cụ và tài nguyên lần đầu
if (!loaded) ui.say('Mẹo: chọn Đường để làm đường trước, rồi đặt Nhà xanh sát đường để có dân', 6000); // Lần đầu chơi thì gợi ý cách bắt đầu

function selectTool(id, locked) { // Khi bấm 1 nút công cụ
  if (locked) { ui.say(getDef(id).name + ' mở khoá ở cấp ' + getDef(id).unlockLevel); return; } // Nút chưa mở thì chỉ báo
  tool = id; roadStart = null; world.hideMarker(); ui.renderToolbar(city, tool); // Đổi công cụ, huỷ điểm đầu đường đang chọn dở
  const hints = { look: 'Chạm 1 ô để xem', road: 'Chạm ô đầu, rồi chạm ô cuối để làm đường', bulldoze: 'Chạm công trình hoặc đường để xoá', land: 'Chạm mảnh đất xám sát đất của bạn để mua (giá ' + plotPrice(city) + ')' }; // Lời hướng dẫn cho từng công cụ
  ui.say(hints[id] || 'Chạm ô để đặt ' + getDef(id).name); // Hiện hướng dẫn
} // Hết chọn công cụ

function onRoadsChanged(keys) { // Sau khi đường thay đổi
  world.refreshRoads(city, keys); // Vẽ lại đường cho tự nối
  for (const b of refreshFacing(city)) world.setRotation(b); // Quay lại mặt tiền nhà cho hướng ra đường
} // Hết xử lý đường đổi

function onTap(cx, cy) { // Khi người chơi chạm nhẹ 1 điểm trên màn hình
  const p = controls.groundAt(cx, cy); if (!p) return; // Tìm điểm trên mặt đất, chạm trời thì bỏ qua
  const { x, z } = worldToTile(p); // Đổi ra toạ độ ô
  console.log('Chạm ô', x, z); // In toạ độ ô ra console để kiểm tra
  tapTile(x, z); // Xử lý theo công cụ đang chọn
} // Hết xử lý chạm

function tapTile(x, z) { // Làm việc của công cụ hiện tại tại ô (x, z)
  const hit = buildingAt(city, x, z); // Công trình ở ô vừa chạm (nếu có)
  if (hit && city.fires.has(hit.id) && tool !== 'bulldoze') { // Chạm vào nhà đang cháy thì dập lửa trước (trừ khi đang dùng công cụ Xoá)
    const err = extinguish(city, hit); // Thử dập lửa
    if (err) ui.say(err); else { stopFire(hit); effects.spawn('splash', groundOf(hit)); ui.say('Đã dập lửa ' + hit.def.name + ' (-' + DISASTER.extinguishCost + ' tiền)'); } // Báo kết quả, tắt ngọn lửa
    ui.updateHud(city); return; // Cập nhật số liệu, không làm gì thêm
  } // Hết phần dập lửa
  if (tool === 'look') { // Công cụ Xem
    world.showHighlight(x, z, 1, '#ffffff'); // Làm sáng ô vừa chạm
    const b = buildingAt(city, x, z); // Có công trình ở đây không
    if (b) ui.say(b.def.name + (b.def.residents ? ': ' + b.people + '/' + b.def.residents + ' dân' : '') + (hasRoad(city, b) ? '' : ', CHƯA có đường'), 3000); // Báo tên, số dân, có đường không
    else ui.say('Ô (' + x + ', ' + z + ')' + (city.roads.has(key(x, z)) ? ': đường' : isOwned(city, x, z) ? ': trống' : ': chưa mua đất')); // Báo toạ độ và trạng thái ô
  } else if (tool === 'road') { // Công cụ Đường
    if (!roadStart) { // Chưa có điểm đầu
      if (!isOwned(city, x, z)) { ui.say('Ô này chưa mua đất'); return; } // Không cho bắt đầu ở đất chưa mua
      roadStart = { x, z }; world.showMarker(x, z); world.showHighlight(x, z, 1, '#ffd60a'); ui.say('Giờ chạm ô cuối (chạm lại ô này để làm 1 ô)'); // Ghi điểm đầu và đánh dấu vàng
    } else { // Đã có điểm đầu
      const r = placeRoadLine(city, roadStart.x, roadStart.z, x, z); // Làm đường từ điểm đầu tới ô này
      roadStart = null; world.hideMarker(); world.showHighlight(x, z, 1, r.reason ? '#ff595e' : '#8ac926'); // Xoá điểm đầu, ô sáng xanh nếu ổn, đỏ nếu bị dừng
      if (r.added.length) onRoadsChanged(r.added); // Có ô mới thì vẽ lại
      ui.say((r.added.length ? 'Đã làm ' + r.added.length + ' ô đường' : 'Không làm thêm ô nào') + (r.reason ? '. ' + r.reason : '')); // Báo kết quả
    } // Hết phần làm đường
  } else if (tool === 'bulldoze') { // Công cụ Xoá
    const r = removeAt(city, x, z); world.showHighlight(x, z, 1, '#ff595e'); // Xoá và làm sáng đỏ ô đó
    if (r.road) onRoadsChanged([r.road]); // Xoá đường thì vẽ lại đường quanh đó
    if (r.building) { const p = groundOf(r.building); stopFire(r.building); world.removeBuilding(r.building); effects.spawn('smoke', p); ui.say('Đã xoá ' + r.building.def.name); } // Xoá nhà thì bỏ model, hiện khói bụi
    if (r.reason) ui.say(r.reason); // Ô trống thì báo
  } else if (tool === 'land') { // Công cụ Mua đất
    const px = Math.floor((x - CAP_START) / PLOT), pz = Math.floor((z - CAP_START) / PLOT); // Mảnh đất chứa ô vừa chạm
    const reason = checkBuyPlot(city, px, pz); if (reason) { ui.say(reason); return; } // Không mua được thì báo lý do
    world.showHighlight(CAP_START + px * PLOT, CAP_START + pz * PLOT, PLOT, '#ffd60a'); // Làm sáng cả mảnh đất
    ui.confirm('Mua mảnh đất 20x20 này với giá ' + plotPrice(city) + ' tiền?', () => { const err = buyPlot(city, px, pz); if (err) ui.say(err); else { world.rebuildPlots(city); effects.screen('confetti'); ui.say('Đã mua đất mới'); } }); // Hỏi lại rồi mới mua
  } else { // Còn lại là công cụ đặt công trình
    const def = getDef(tool), s = footprintStart(def, x, z), reason = checkPlace(city, def, s.x, s.z); // Loại công trình, góc đặt, kiểm tra luật
    world.showHighlight(s.x, s.z, def.size, reason ? '#ff595e' : '#8ac926'); // Làm sáng vùng sẽ chiếm: đỏ nếu không được, xanh nếu được
    if (reason) { ui.say(reason); return; } // Không được thì báo lý do
    const r = placeBuilding(city, tool, s.x, s.z); world.addBuilding(r.building); effects.spawn('poof', groundOf(r.building), { scale: def.size }); // Đặt và vẽ công trình, hiện làn khói xây xong
    ui.say('Đã đặt ' + def.name + (hasRoad(city, r.building) ? '' : '. Cần đường sát bên mới hoạt động')); // Báo kết quả, nhắc làm đường
  } // Hết phân loại công cụ
  ui.updateHud(city); // Cập nhật số liệu ngay
} // Hết xử lý ô

function saveNow() { save.cities[save.currentCity] = toData(city); return writeSave(save); } // Lưu thành phố hiện tại vào save

function newGame() { // Chơi lại từ đầu
  save.cities[save.currentCity] = newCityData(city.name); city = createCity(save.cities[save.currentCity]); // Tạo thành phố mới
  for (const f of fireFx.values()) f.stop(); fireFx.clear(); // Tắt mọi ngọn lửa
  agents.reset(); world.rebuildAll(city); world.hideMarker(); roadStart = null; setStormLook(false); // Xoá người xe, vẽ lại, tắt bão
  controls.reset(startCenter().x - 0.5, startCenter().z - 0.5); ui.renderToolbar(city, tool); saveNow(); ui.say('Đã bắt đầu ván mới'); // Đưa camera về giữa, lưu ngay
} // Hết ván mới

window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); }); // Đổi cỡ màn hình thì vẽ lại cho khớp
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); }); // Rời khỏi trang (chuyển app) thì tự lưu

const SKY = new THREE.Color('#9fd3e8'), STORM_SKY = new THREE.Color('#5d6d7a'); // Màu trời thường và trời bão
function setStormLook(on) { scene.background = on ? STORM_SKY : SKY; sun.intensity = on ? 0.6 : 2.0; sky.intensity = on ? 0.6 : 1.3; effects.setRain(on); } // Đổi trời tối, giảm nắng và ánh sáng nền, bật mưa khi bão
let shake = 0; // Thời gian còn rung màn hình (động đất)

function handleEvent(ev) { // Xử lý sự kiện từ luật chơi
  if (ev.type === 'levelUp') { // Lên cấp
    const unlocked = BUILDINGS.filter((d) => d.unlockLevel === ev.level).map((d) => d.name).join(', '); // Tên công trình vừa mở khoá
    effects.screen('levelUp'); ui.say('Lên cấp ' + ev.level + '!' + (unlocked ? ' Mở khoá: ' + unlocked : ''), 4000); ui.renderToolbar(city, tool); // Báo và vẽ lại nút
  } else if (ev.type === 'mission') { effects.screen('questComplete'); ui.say('Xong nhiệm vụ: ' + ev.mission.text + '. Thưởng ' + ev.mission.reward + ' tiền!', 3500); } // Xong nhiệm vụ: hiệu ứng và thông báo
  else if (ev.type === 'fire') { stopFire(ev.building); fireFx.set(ev.building.id, effects.spawn('fire', world.topOf(ev.building), { scale: Math.min(ev.building.def.size, 2) })); ui.say((ev.spread ? 'Lửa lan sang ' : 'CHÁY! ') + ev.building.def.name + '. Chạm vào để dập (' + DISASTER.extinguishCost + ' tiền)', 4500); } // Bắt đầu cháy
  else if (ev.type === 'fireOut') { stopFire(ev.building); effects.spawn('splash', groundOf(ev.building)); ui.say('Trạm cứu hoả đã dập lửa ' + ev.building.def.name); } // Trạm cứu hoả dập xong
  else if (ev.type === 'burned') { const p = groundOf(ev.building); stopFire(ev.building); world.removeBuilding(ev.building); effects.spawn('burnDown', p); ui.say(ev.building.def.name + ' đã cháy sập!', 3500); } // Nhà cháy sập
  else if (ev.type === 'storm') { setStormLook(true); ui.say('BÃO! Điện và thu nhập giảm trong ' + DISASTER.stormTime + ' giây', 4000); } // Bão tới
  else if (ev.type === 'stormEnd') { setStormLook(false); ui.say('Bão đã tan'); } // Bão tan
  else if (ev.type === 'quake') { shake = 1.5; onRoadsChanged(ev.roads); ev.roads.forEach((k) => { const [x, z] = k.split(',').map(Number); effects.spawn('quake', tileToWorld(x, z), { scale: 0.6 }); }); ui.say('ĐỘNG ĐẤT! ' + ev.roads.length + ' ô đường bị phá, hãy làm lại', 4000); } // Động đất: rung và vẽ lại đường
  else if (ev.type === 'income' && ev.gain > 0) { const earners = [...city.buildings.values()].filter((b) => b.def.income && hasRoad(city, b)); if (earners.length) effects.spawn('coins', world.topOf(earners[Math.floor(Math.random() * earners.length)]), { scale: 0.7 }); } // Thu tiền: đồng xu bay lên từ 1 cửa hàng ngẫu nhiên
} // Hết xử lý sự kiện

const clock = new THREE.Clock(); let hudTimer = 0, saveTimer = 0, time = 0; // Đồng hồ đo thời gian giữa các khung hình, hẹn giờ cập nhật số liệu và tự lưu, tổng thời gian
function loop() { // Vòng lặp game, chạy khoảng 60 lần mỗi giây
  const dt = Math.min(clock.getDelta(), 0.1); // Số giây từ khung trước (tối đa 0,1 để không nhảy cóc khi máy lag)
  time += dt; // Cộng tổng thời gian
  for (const ev of tick(city, dt)) handleEvent(ev); // Chạy kinh tế, nhiệm vụ, thảm hoạ rồi xử lý các sự kiện
  effects.update(dt); // Chạy các hiệu ứng pixel
  if (city.storm > 0 && Math.random() < dt / 3 && city.buildings.size) { const all = [...city.buildings.values()], b = all[Math.floor(Math.random() * all.length)], p = groundOf(b); p.x += Math.random() * 6 - 3; p.z += Math.random() * 6 - 3; effects.spawn('lightning', p); } // Trong bão, khoảng 3 giây có 1 tia sét đánh xuống gần 1 công trình
  if (shake > 0) { shake -= dt; controls.apply(); if (shake > 0) camera.position.add(new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.6)); } // Động đất: rung camera, hết rung thì đặt camera về chỗ cũ
  agents.update(city, dt); // Cho người đi, xe chạy
  if ((hudTimer += dt) > 0.25) { hudTimer = 0; ui.updateHud(city); } // 4 lần mỗi giây cập nhật số liệu
  if ((saveTimer += dt) > 15) { saveTimer = 0; saveNow(); } // 15 giây tự lưu 1 lần
  renderer.render(scene, camera); // Vẽ cảnh
  requestAnimationFrame(loop); // Hẹn khung hình tiếp theo
} // Hết vòng lặp
loop(); // Bắt đầu chạy

window.game = { effects, fireFx, get city() { return city; }, tapTile, selectTool, controls, agents, saveNow, disaster: (k) => { const ev = []; startDisaster(city, k, ev); ev.forEach(handleEvent); } }; // Mở cửa cho công cụ test tự động điều khiển game
