// Giao diện trên màn hình: thanh tài nguyên, thanh công cụ, thông báo, hộp xác nhận
import { BUILDINGS, ROAD_COST } from './data/buildings.js'; // Danh sách công trình và giá đường
import { energyFactor, nextLevelPop, currentMission, missionProgress } from './state.js'; // Hệ số điện, số dân cần lên cấp, nhiệm vụ

const $ = (id) => document.getElementById(id); // Viết tắt để tìm phần tử theo id

export function createUI(handlers) { // Tạo giao diện, handlers là các hàm xử lý khi bấm nút
  const toolbar = $('toolbar'), toast = $('toast'), dialog = $('dialog'); // Lấy các vùng giao diện
  let toastTimer = 0, dialogYes = null; // Hẹn giờ ẩn thông báo, việc cần làm khi bấm Đồng ý

  function renderToolbar(city, active) { // Vẽ lại thanh công cụ
    const tools = [{ id: 'look', name: 'Xem', note: 'chạm ô' }, { id: 'road', name: 'Đường', note: ROAD_COST + ' / ô' }] // Nút xem và nút làm đường
      .concat(BUILDINGS.map((d) => ({ id: d.id, name: d.name, note: city.level >= d.unlockLevel ? d.cost + ' tiền' : 'Cấp ' + d.unlockLevel, locked: city.level < d.unlockLevel, color: d.wall }))) // Nút cho từng công trình, chưa mở thì ghi cấp cần
      .concat([{ id: 'bulldoze', name: 'Xoá', note: 'hoàn 50%' }, { id: 'land', name: 'Mua đất', note: '20x20' }]); // Nút xoá và mua đất
    toolbar.innerHTML = tools.map((t) => `<button data-tool="${t.id}" class="tool${t.id === active ? ' active' : ''}${t.locked ? ' locked' : ''}">${t.color ? `<i style="background:${t.color}"></i>` : ''}<b>${t.name}</b><small>${t.note}</small></button>`).join(''); // Tạo các nút từ danh sách
  } // Hết vẽ thanh công cụ
  toolbar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) handlers.onTool(b.dataset.tool, b.classList.contains('locked')); }); // Bấm nút nào thì báo nút đó

  function updateHud(city) { // Cập nhật thanh tài nguyên
    const next = nextLevelPop(city); // Số dân cần cho cấp sau
    $('hud-pop').textContent = 'Dân ' + city.population; // Số dân
    $('hud-money').textContent = 'Tiền ' + Math.floor(city.money) + ' (' + (city.lastIncome >= 0 ? '+' : '') + city.lastIncome + ')'; // Tiền và lần thu gần nhất
    const f = Math.round(energyFactor(city) * 100), e = $('hud-energy'); e.textContent = 'Điện ' + city.energyMade + '/' + city.energyUsed + (f < 100 ? ' (' + f + '% thu)' : ''); // Điện tạo ra / điện dùng, thiếu điện thì ghi % thu nhập
    e.classList.toggle('warn', city.energyUsed > city.energyMade); // Thiếu điện thì tô đỏ
    const m = currentMission(city), box = $('mission'); // Nhiệm vụ hiện tại và ô hiển thị
    box.textContent = m ? 'Nhiệm vụ ' + (city.missionIndex + 1) + ': ' + m.text + ' (' + Math.min(missionProgress(city, m), m.target) + '/' + m.target + ') thưởng ' + m.reward : 'Đã xong mọi nhiệm vụ!'; // Ghi nhiệm vụ, tiến độ, phần thưởng
    $('btn-disaster').textContent = 'Thảm hoạ: ' + (city.disastersOn ? 'Bật' : 'Tắt'); // Chữ trên nút bật tắt thảm hoạ
    $('hud-level').textContent = 'Cấp ' + city.level + (next ? ' (' + city.population + '/' + next + ')' : ' (tối đa)'); // Cấp và tiến độ
  } // Hết cập nhật thanh tài nguyên

  function say(text, ms = 2200) { // Hiện thông báo ngắn
    toast.textContent = text; toast.classList.add('show'); // Ghi chữ và hiện
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), ms); // Hẹn giờ ẩn
  } // Hết thông báo

  function confirm(text, onYes) { $('dialog-text').textContent = text; dialogYes = onYes; dialog.hidden = false; } // Hiện hộp hỏi Đồng ý / Huỷ
  $('dialog-yes').addEventListener('click', () => { dialog.hidden = true; if (dialogYes) dialogYes(); }); // Bấm Đồng ý thì làm việc đã hẹn
  $('dialog-no').addEventListener('click', () => { dialog.hidden = true; }); // Bấm Huỷ thì đóng hộp
  $('btn-save').addEventListener('click', handlers.onSave); // Nút Lưu
  $('btn-new').addEventListener('click', handlers.onNew); // Nút Ván mới
  $('btn-disaster').addEventListener('click', handlers.onDisasterToggle); // Nút bật tắt thảm hoạ
  $('btn-full').addEventListener('click', () => { // Nút Toàn màn hình
    const el = document.documentElement; // Cả trang
    Promise.resolve(el.requestFullscreen ? el.requestFullscreen() : null).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => say('Trình duyệt này không cho toàn màn hình')); // Xin toàn màn hình và khoá ngang, bị từ chối thì báo
  }); // Hết nút toàn màn hình

  return { renderToolbar, updateHud, say, confirm }; // Các hàm cho file khác dùng
} // Hết tạo giao diện
