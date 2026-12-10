// Giao diện trên màn hình: thanh tài nguyên, thanh công cụ, thông báo, hộp xác nhận
import { BUILDINGS, ROAD_COST, CATEGORIES } from './data/buildings.js'; // Danh sách công trình, giá đường, các nhóm
import { energyFactor, nextLevelPop, currentMission, missionProgress, totalRate, rateOf, capOf, hasRoad, needsRoad, maxPeople, energyOf, canUpgrade, upgradeCost, sellValue, ensureDaily } from './state.js'; // Hệ số điện, cấp, nhiệm vụ, sản lượng, nâng cấp, bán
import { UPGRADE } from './data/buildings.js'; // Cấp tối đa khi nâng cấp

const $ = (id) => document.getElementById(id); // Viết tắt để tìm phần tử theo id

export function createUI(handlers) { // Tạo giao diện, handlers là các hàm xử lý khi bấm nút
  const toolbar = $('toolbar'), toast = $('toast'), dialog = $('dialog'); // Lấy các vùng giao diện
  let toastTimer = 0, dialogYes = null, tab = 'home'; // Hẹn giờ ẩn thông báo, việc cần làm khi bấm Đồng ý, nhóm công trình đang mở

  function renderToolbar(city, active) { // Vẽ lại thanh công cụ: công cụ chung, các tab nhóm, rồi công trình của nhóm đang mở
    const fixed = [{ id: 'look', name: 'Xem', note: 'chạm ô' }, { id: 'road', name: 'Đường', note: ROAD_COST + ' / ô' }, { id: 'bulldoze', name: 'Bán', note: 'hoàn 50%' }, { id: 'land', name: 'Mua đất', note: '20x20' }]; // 4 công cụ luôn hiện
    const tabs = CATEGORIES.map(([id, name]) => `<button data-tab="${id}" class="tab${id === tab ? ' on' : ''}">${name}<small>${BUILDINGS.filter((d) => d.cat === id && city.level >= d.unlockLevel).length}/${BUILDINGS.filter((d) => d.cat === id).length}</small></button>`).join(''); // Nút tab, kèm số công trình đã mở / tổng
    const items = BUILDINGS.filter((d) => d.cat === tab).map((d) => ({ id: d.id, name: d.name, note: city.level >= d.unlockLevel ? d.size + 'x' + d.size + ' · ' + d.cost : 'Cấp ' + d.unlockLevel, locked: city.level < d.unlockLevel, color: d.wall })); // Công trình của nhóm đang mở
    const btn = (t) => `<button data-tool="${t.id}" class="tool${t.id === active ? ' active' : ''}${t.locked ? ' locked' : ''}">${t.color ? `<i style="background:${t.color}"></i>` : ''}<b>${t.name}</b><small>${t.note}</small></button>`; // Tạo 1 nút công cụ
    toolbar.innerHTML = fixed.map(btn).join('') + '<span class="sep"></span>' + tabs + '<span class="sep"></span>' + items.map(btn).join(''); // Ghép tất cả thành thanh công cụ
    lastCity = city; lastActive = active; // Nhớ lại để vẽ lại khi đổi tab
  } // Hết vẽ thanh công cụ
  let lastCity = null, lastActive = null; // Thành phố và công cụ lần vẽ trước
  toolbar.addEventListener('click', (e) => { // Bấm vào thanh công cụ
    const b = e.target.closest('button'); if (!b) return; // Không trúng nút thì thôi
    if (b.dataset.tab) { tab = b.dataset.tab; renderToolbar(lastCity, lastActive); return; } // Bấm tab thì đổi nhóm
    handlers.onTool(b.dataset.tool, b.classList.contains('locked')); // Bấm công cụ thì báo ra ngoài
  }); // Hết xử lý bấm

  function updateHud(city) { // Cập nhật thanh tài nguyên
    const next = nextLevelPop(city); // Số dân cần cho cấp sau
    $('hud-pop').textContent = 'Dân ' + city.population; // Số dân
    $('hud-money').textContent = 'Vàng ' + Math.floor(city.money) + ' (+' + totalRate(city) + '/giờ)'; // Vàng đang có và tổng vàng sinh ra mỗi giờ
    const f = Math.round(energyFactor(city) * 100), e = $('hud-energy'); e.textContent = 'Điện ' + city.energyMade + '/' + city.energyUsed + (f < 100 ? ' (' + f + '% sản lượng)' : ''); // Điện tạo ra / điện dùng, thiếu điện thì ghi % thu nhập
    e.classList.toggle('warn', city.energyUsed > city.energyMade); // Thiếu điện thì tô đỏ
    const m = currentMission(city), box = $('mission'); // Nhiệm vụ hiện tại và ô hiển thị
    box.textContent = m ? 'Nhiệm vụ ' + (city.missionIndex + 1) + ': ' + m.text + ' (' + Math.min(missionProgress(city, m), m.target) + '/' + m.target + ') thưởng ' + m.reward : 'Đã xong mọi nhiệm vụ!'; // Ghi nhiệm vụ, tiến độ, phần thưởng
    $('btn-disaster').textContent = 'Thảm hoạ, trộm: ' + (city.disastersOn ? 'Bật' : 'Tắt'); // Chữ trên nút bật tắt thảm hoạ và trộm
    const d = ensureDaily(city), left = d.tasks.filter((t) => !t.done).length; $('btn-daily').textContent = 'Hằng ngày ' + (d.tasks.length - left) + '/' + d.tasks.length; $('btn-daily').classList.toggle('has', left > 0); // Nút hằng ngày: số đã xong, đổi màu nếu còn việc
    if (!$('daily').hidden) renderDaily(city); // Bảng đang mở thì làm mới
    $('hud-level').textContent = 'Cấp ' + city.level + (next ? ' (' + city.population + '/' + next + ')' : ' (tối đa)'); // Cấp và tiến độ
  } // Hết cập nhật thanh tài nguyên

  function say(text, ms = 2200) { // Hiện thông báo ngắn
    toast.textContent = text; toast.classList.add('show'); // Ghi chữ và hiện
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), ms); // Hẹn giờ ẩn
  } // Hết thông báo

  function confirm(text, onYes) { $('dialog-text').textContent = text; dialogYes = onYes; dialog.hidden = false; } // Hiện hộp hỏi Đồng ý / Huỷ
  $('dialog-yes').addEventListener('click', () => { dialog.hidden = true; if (dialogYes) dialogYes(); }); // Bấm Đồng ý thì làm việc đã hẹn
  $('dialog-no').addEventListener('click', () => { dialog.hidden = true; }); // Bấm Huỷ thì đóng hộp
  function renderDaily(city) { // Vẽ bảng nhiệm vụ hằng ngày
    const d = ensureDaily(city); // Bộ nhiệm vụ hôm nay
    $('daily').innerHTML = '<b>Nhiệm vụ hôm nay</b> <small>(đổi mới mỗi ngày)</small>' + d.tasks.map((t) => '<div class="task' + (t.done ? ' done' : '') + '">' + (t.done ? 'Xong: ' : '') + t.text + ' (' + Math.min(t.count, t.target) + '/' + t.target + ') thưởng ' + t.reward + '<div class="bar"><i style="width:' + Math.min(100, t.count / t.target * 100) + '%"></i></div></div>').join(''); // Mỗi nhiệm vụ 1 dòng kèm thanh tiến độ
  } // Hết vẽ bảng hằng ngày
  const closeAll = () => { $('menu').hidden = true; $('daily').hidden = true; }; // Đóng menu và bảng hằng ngày
  $('btn-menu').addEventListener('click', () => { const open = $('menu').hidden; closeAll(); $('menu').hidden = !open; }); // Bấm Menu: mở hoặc đóng
  $('btn-daily').addEventListener('click', () => { const open = $('daily').hidden; closeAll(); if (open) { renderDaily(lastCity); $('daily').hidden = false; } }); // Bấm Hằng ngày: mở hoặc đóng
  $('menu').addEventListener('click', (e) => { if (e.target.tagName === 'BUTTON') $('menu').hidden = true; }); // Bấm 1 nút trong menu thì đóng menu
  $('btn-sound').addEventListener('click', handlers.onSound); // Nút bật tắt tiếng
  $('btn-city').addEventListener('click', handlers.onCity); // Nút thành phố 2
  $('btn-tutor').addEventListener('click', handlers.onTutor); // Nút xem lại hướng dẫn
  $('btn-save').addEventListener('click', handlers.onSave); // Nút Lưu
  $('btn-new').addEventListener('click', handlers.onNew); // Nút Ván mới
  $('btn-disaster').addEventListener('click', handlers.onDisasterToggle); // Nút bật tắt thảm hoạ
  $('btn-full').addEventListener('click', () => { // Nút Toàn màn hình
    const el = document.documentElement; // Cả trang
    Promise.resolve(el.requestFullscreen ? el.requestFullscreen() : null).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => say('Trình duyệt này không cho toàn màn hình')); // Xin toàn màn hình và khoá ngang, bị từ chối thì báo
  }); // Hết nút toàn màn hình

  let infoB = null; // Công trình đang mở bảng thông tin
  function showInfo(city, b) { // Mở (hoặc làm mới) bảng thông tin 1 công trình; b rỗng thì đóng
    infoB = b; $('info').hidden = !b; if (!b) return; // Ghi nhớ, ẩn hiện bảng
    const d = b.def, lines = ['<b>' + d.name + '</b> ' + d.size + 'x' + d.size + (canUpgrade(b) ? ' · Lv' + b.lv + '/' + UPGRADE.maxLv : '')]; // Dòng đầu: tên, cỡ, Lv
    if (d.residents) lines.push('Dân: ' + b.people + '/' + maxPeople(city, b)); // Nhà ở: số dân
    if (d.gold) { // Công trình sinh vàng
      const r = rateOf(city, b), cap = capOf(b), left = r > 0 ? Math.ceil((cap - b.stored) / r * 60) : 0; // Sản lượng, sức chứa, số phút nữa đầy
      lines.push('Sản lượng: ' + Math.round(r) + ' vàng/giờ', 'Kho: ' + Math.floor(b.stored) + '/' + cap + (b.stored >= cap ? ' (ĐẦY, chạm để nhận)' : r > 0 ? ' (đầy sau ' + left + ' phút)' : '')); // Sản lượng và kho
    } // Hết phần vàng
    if (d.energyMake) lines.push('Điện tạo ra: ' + energyOf(b)); // Nhà máy điện: điện tạo ra theo Lv
    if (d.bonusResidents) lines.push((d.bonusResidents > 0 ? 'Thêm ' : 'Bớt ') + Math.abs(d.bonusResidents) + ' dân cho nhà trong ' + d.bonusRadius + ' ô'); // Công trình thưởng (hoặc phạt) dân
    if (d.protectRadius) lines.push('Tự dập lửa trong ' + d.protectRadius + ' ô'); // Trạm cứu hoả
    if (needsRoad(d) && !hasRoad(city, b)) lines.push('<span class="warn">Chưa nối cao tốc! Làm đường từ đây ra cao tốc</span>'); // Cảnh báo chưa nối
    $('info-text').innerHTML = lines.join('<br>'); // Ghi các dòng vào bảng
    const up = $('info-upgrade'); up.hidden = !canUpgrade(b); // Chỉ công trình sinh vàng, sinh điện mới có nút nâng cấp
    up.disabled = b.lv >= UPGRADE.maxLv || city.money < upgradeCost(b); up.textContent = b.lv >= UPGRADE.maxLv ? 'Lv tối đa' : 'Nâng Lv' + (b.lv + 1) + ' (' + upgradeCost(b) + ')'; // Chữ và trạng thái nút nâng cấp
    $('info-sell').textContent = 'Bán (+' + sellValue(b) + ')'; // Nút bán kèm số vàng nhận lại
  } // Hết bảng thông tin
  $('info-upgrade').addEventListener('click', () => infoB && handlers.onUpgrade(infoB)); // Bấm nâng cấp
  $('info-sell').addEventListener('click', () => infoB && handlers.onSell(infoB)); // Bấm bán
  $('info-close').addEventListener('click', () => { infoB = null; $('info').hidden = true; }); // Bấm đóng

  function openTabFor(id) { const d = BUILDINGS.find((b) => b.id === id); if (d && d.cat !== tab) { tab = d.cat; renderToolbar(lastCity, lastActive); } } // Mở tab chứa công trình id (dùng cho hướng dẫn)
  const setText = (id, text) => { $(id).textContent = text; }; // Đổi chữ trên 1 nút
  return { renderToolbar, updateHud, say, confirm, showInfo, setText, closeAll, openTabFor, get infoBuilding() { return infoB; } }; // Các hàm cho file khác dùng
} // Hết tạo giao diện
