// Giao diện trên màn hình kiểu "Đồ chơi": hàng tài nguyên, thẻ nhiệm vụ, cột công cụ, ngăn xây dựng, thông báo, hộp hỏi, màn hình chính
import { BUILDINGS, ROAD_COST, CATEGORIES, UPGRADE, SERVICES } from './data/buildings.js'; // Danh sách công trình, giá đường, các nhóm, cấp tối đa, tên dịch vụ
import { energyFactor, nextLevelPop, currentMission, missionProgress, totalRate, rateOf, capOf, hasRoad, needsRoad, maxPeople, energyOf, canUpgrade, totalUpkeep, upkeepOf, cityHappiness, missingOf, needsOf, upgradeCost, sellValue, ensureDaily } from './state.js'; // Hệ số điện, cấp, nhiệm vụ, sản lượng, nâng cấp, bán
import { TITLE_FEATS, TASK_PIC } from './data/title.js'; // Điểm nổi bật màn hình chính, hình cho từng loại nhiệm vụ
import { icon } from './icons.js'; // Biểu tượng (ảnh 3D hoặc emoji)
import { makeThumbs, thumbOf } from './thumbs.js'; // Ảnh 3D thu nhỏ của công trình
import { short } from './format.js'; // Viết số gọn (K, M)

const $ = (id) => document.getElementById(id); // Viết tắt để tìm phần tử theo id
const taskPic = (t) => t.type === 'build' && thumbOf(t.id) ? `<img class="pic" src="${thumbOf(t.id)}" alt="">` : icon(TASK_PIC[t.type] || 'daily', 'ico pic'); // Hình của 1 nhiệm vụ: ảnh 3D nhà cần xây, hoặc biểu tượng theo loại

export function createUI(handlers) { // Tạo giao diện, handlers là các hàm xử lý khi bấm nút
  makeThumbs(BUILDINGS); // Chụp trước ảnh 3D cho thẻ công trình và các biểu tượng 3D (cần có trước khi vẽ nút)
  const toast = $('toast'), dialog = $('dialog'); // Ô thông báo và hộp hỏi
  let toastTimer = 0, dialogYes = null, tab = 'home', drawerOpen = true; // Hẹn giờ ẩn thông báo, việc cần làm khi bấm Đồng ý, nhóm đang mở, ngăn xây đang mở
  let lastCity = null, lastActive = null; // Thành phố và công cụ lần vẽ trước

  function renderToolbar(city, active) { // Vẽ lại cột công cụ, tab nhóm và thẻ công trình
    lastCity = city; lastActive = active; // Nhớ lại để vẽ lại khi đổi tab
    const fixed = [['look', 'Xem', ''], ['road', 'Đường', ROAD_COST], ['bulldoze', 'Bán', ''], ['land', 'Mua đất', '']]; // 4 công cụ luôn có: id, tên, số nhỏ ở góc
    $('tools').innerHTML = fixed.map(([id, name, note]) => `<button data-tool="${id}" title="${name}" class="tool${id === active ? ' active' : ''}">${icon(id)}${note !== '' ? `<small>${note}</small>` : ''}</button>`).join('') // Nút tròn cho từng công cụ
      + `<button data-act="drawer" title="Xây dựng" class="build${drawerOpen ? ' open' : ''}">${icon(drawerOpen ? 'close' : 'build')}</button>`; // Nút mở hoặc đóng ngăn xây
    $('drawer').classList.toggle('closed', !drawerOpen); // Ẩn hiện ngăn xây
    $('tabs').innerHTML = CATEGORIES.map(([id, name]) => `<button data-tab="${id}" title="${name}" class="tab${id === tab ? ' on' : ''}">${icon(id)}<small>${BUILDINGS.filter((d) => d.cat === id && city.level >= d.unlockLevel).length}/${BUILDINGS.filter((d) => d.cat === id).length}</small></button>`).join(''); // Tab nhóm: ảnh nhóm và số đã mở / tổng
    $('cards').innerHTML = BUILDINGS.filter((d) => d.cat === tab).map((d) => { // Thẻ công trình của nhóm đang mở
      const locked = city.level < d.unlockLevel; // Chưa đủ cấp
      const price = locked ? icon('lock') + 'Cấp ' + d.unlockLevel : icon('gold') + short(d.cost); // Giá hoặc cấp cần để mở
      return `<button data-tool="${d.id}" title="${d.name}" class="tool card${d.id === active ? ' active' : ''}${locked ? ' locked' : ''}"><img class="thumb" src="${thumbOf(d.id)}" alt="">${d.size > 1 ? `<em>${d.size}x${d.size}</em>` : ''}<small>${price}</small></button>`; // Thẻ: ảnh 3D, cỡ, giá
    }).join(''); // Ghép các thẻ
  } // Hết vẽ công cụ
  $('tools').addEventListener('click', (e) => { // Bấm cột công cụ
    const b = e.target.closest('button'); if (!b) return; // Không trúng nút thì thôi
    if (b.dataset.act === 'drawer') { drawerOpen = !drawerOpen; renderToolbar(lastCity, lastActive); return; } // Nút Xây: mở hoặc đóng ngăn
    handlers.onTool(b.dataset.tool, false); // Công cụ thì báo ra ngoài
  }); // Hết bấm công cụ
  $('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.tab; renderToolbar(lastCity, lastActive); say(b.title); }); // Bấm tab thì đổi nhóm và báo tên nhóm
  $('cards').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) handlers.onTool(b.dataset.tool, b.classList.contains('locked')); }); // Bấm thẻ công trình thì báo ra ngoài

  const htmlCache = new Map(); // Nội dung lần trước của từng phần tử (giống thì khỏi vẽ lại cho nhẹ máy)
  function setHtml(id, html) { if (htmlCache.get(id) !== html) { htmlCache.set(id, html); $(id).innerHTML = html; } } // Chỉ đổi khi nội dung khác
  const HUD_TIPS = { 'hud-pop': (c) => 'Dân: ' + c.population + '. Đủ dân thì thành phố lên cấp', 'hud-money': (c) => 'Vàng: ' + Math.floor(c.money) + '. Mỗi giờ sinh thêm ' + totalRate(c) + ', trả phí duy trì ' + totalUpkeep(c) + (c.broke ? '. HẾT VÀNG: nhà máy điện và dịch vụ ngừng chạy!' : ''), 'hud-energy': (c) => 'Điện tạo ra ' + c.energyMade + ', đang dùng ' + c.energyUsed + '. Thiếu điện thì sản lượng vàng giảm', 'hud-happy': (c) => 'Dân hài lòng ' + Math.round(cityHappiness(c) * 100) + '%. Nhà thiếu trạm cứu hoả, công an, trường, bệnh viện ở gần thì dân bỏ đi bớt và không nâng cấp được', 'hud-level': (c) => 'Cấp ' + c.level + '. ' + (nextLevelPop(c) ? 'Cần ' + nextLevelPop(c) + ' dân để lên cấp (đang có ' + c.population + ')' : 'Đã đạt cấp tối đa') }; // Lời giải thích (kèm số đầy đủ) khi chạm vào ô
  for (const [id, tip] of Object.entries(HUD_TIPS)) $(id).addEventListener('click', () => lastCity && say(tip(lastCity), 3500)); // Chạm ô thì hiện giải thích
  function updateHud(city) { // Cập nhật hàng trên và thẻ nhiệm vụ
    lastCity = city; const next = nextLevelPop(city); // Nhớ thành phố, số dân cần cho cấp sau
    setHtml('lvl-num', String(city.level)); setHtml('city-name', city.name); $('lvl-bar').style.width = (next ? Math.min(100, city.population / next * 100) : 100) + '%'; // Số cấp, tên, thanh tiến độ lên cấp
    setHtml('hud-pop', icon('pop') + short(city.population)); // Số dân
    setHtml('hud-money', icon('gold') + short(city.money) + '<small>+' + short(totalRate(city)) + ' <span class="neg">-' + short(totalUpkeep(city)) + '</span>/h</small>'); // Vàng đang có, vàng sinh ra và phí phải trả mỗi giờ
    $('hud-money').classList.toggle('warn', !!city.broke); // Hết vàng trả phí thì tô đỏ
    const hp = Math.round(cityHappiness(city) * 100); setHtml('hud-happy', icon('happy') + hp + '%'); $('hud-happy').classList.toggle('warn', hp < 70); // Mức hài lòng, dưới 70% thì tô đỏ
    const f = Math.round(energyFactor(city) * 100); setHtml('hud-energy', icon('energy') + short(city.energyMade) + '/' + short(city.energyUsed) + (f < 100 ? '<small>' + f + '%</small>' : '')); // Điện tạo ra / điện dùng, thiếu thì ghi % sản lượng
    $('hud-energy').classList.toggle('warn', city.energyUsed > city.energyMade); // Thiếu điện thì tô đỏ
    const m = currentMission(city); // Nhiệm vụ hiện tại
    setHtml('mission', m ? taskPic(m) + '<div><b>' + m.text + '</b><i><em style="width:' + Math.min(100, missionProgress(city, m) / m.target * 100) + '%"></em></i></div><span class="reward">' + icon('gold') + short(m.reward) + '</span>' : icon('level', 'ico pic') + '<div><b>Đã xong mọi nhiệm vụ!</b></div>'); // Thẻ nhiệm vụ: hình, chữ, thanh tiến độ, thưởng
    setText('btn-disaster', 'Thảm hoạ, trộm: ' + (city.disastersOn ? 'Bật' : 'Tắt')); // Chữ trên nút bật tắt thảm hoạ và trộm
    const d = ensureDaily(city), left = d.tasks.filter((t) => !t.done).length; setHtml('btn-daily', icon('daily') + (left ? '<sup>' + left + '</sup>' : '')); // Nút hằng ngày: chấm đỏ số việc còn lại
    if (!$('daily').hidden) renderDaily(city); // Bảng đang mở thì làm mới
  } // Hết cập nhật hàng trên

  function say(text, ms = 2200) { // Hiện thông báo ngắn
    toast.textContent = text; toast.classList.add('show'); // Ghi chữ và hiện
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), ms); // Hẹn giờ ẩn
  } // Hết thông báo

  function confirm(text, onYes) { $('dialog-text').textContent = text; dialogYes = onYes; dialog.hidden = false; } // Hiện hộp hỏi Đồng ý / Huỷ
  $('dialog-yes').classList.add('btn-green'); // Nút Đồng ý màu xanh
  $('dialog-yes').addEventListener('click', () => { dialog.hidden = true; if (dialogYes) dialogYes(); }); // Bấm Đồng ý thì làm việc đã hẹn
  $('dialog-no').addEventListener('click', () => { dialog.hidden = true; }); // Bấm Huỷ thì đóng hộp
  function renderDaily(city) { // Vẽ bảng nhiệm vụ hằng ngày
    const d = ensureDaily(city); // Bộ nhiệm vụ hôm nay
    $('daily').innerHTML = '<h3>' + icon('daily') + 'Hôm nay</h3>' + d.tasks.map((t) => '<div class="task' + (t.done ? ' done' : '') + '">' + taskPic(t) + '<div>' + (t.done ? 'Xong: ' : '') + t.text + ' (' + short(Math.min(t.count, t.target)) + '/' + short(t.target) + ')<div class="bar"><i style="width:' + Math.min(100, t.count / t.target * 100) + '%"></i></div></div><span class="gift">' + icon('gold') + short(t.reward) + '</span></div>').join(''); // Mỗi nhiệm vụ 1 thẻ: hình, chữ, thanh tiến độ, thưởng
  } // Hết vẽ bảng hằng ngày
  const SETTING_ROWS = [['fps', 'FPS', [[60, '60'], [30, '30']]], ['quality', 'Đồ hoạ', [['high', 'Cao'], ['mid', 'Trung'], ['low', 'Thấp']]], ['aa', 'Khử răng cưa', [[true, 'Bật'], [false, 'Tắt']]], ['sound', 'Âm thanh', [[true, 'Bật'], [false, 'Tắt']]], ['showFps', 'Hiện số FPS', [[true, 'Bật'], [false, 'Tắt']]]]; // Các dòng cài đặt: khoá, tên, các lựa chọn [giá trị, chữ]
  let settingsNow = null; // Cài đặt đang dùng (main.js đưa vào)
  function renderSettings(cfg) { // Vẽ bảng cài đặt theo giá trị đang dùng
    settingsNow = cfg; // Nhớ lại để vẽ lại sau khi bấm
    $('settings').innerHTML = '<h3>' + icon('menu') + 'Cài đặt</h3>' + SETTING_ROWS.map(([k, name, opts]) => '<div class="row"><span>' + name + '</span><span class="seg">' + opts.map(([v, label], i) => '<button data-k="' + k + '" data-i="' + i + '" class="' + (cfg[k] === v ? 'on' : '') + '">' + label + '</button>').join('') + '</span></div>').join('') + '<p class="note">Đồ hoạ Cao nét nhất nhưng nóng máy hơn. Đổi Khử răng cưa thì game tự tải lại.</p>'; // Mỗi dòng: tên và nhóm nút, nút đang dùng tô vàng
  } // Hết vẽ cài đặt
  $('settings').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b) return; const row = SETTING_ROWS.find((r) => r[0] === b.dataset.k), v = row[2][+b.dataset.i][0]; if (settingsNow[row[0]] !== v) handlers.onSetting(row[0], v); }); // Bấm 1 lựa chọn khác cái đang dùng thì báo ra ngoài
  const closeAll = () => { $('menu').hidden = true; $('daily').hidden = true; $('settings').hidden = true; }; // Đóng menu, bảng hằng ngày, bảng cài đặt
  $('btn-menu').addEventListener('click', () => { const open = $('menu').hidden; closeAll(); $('menu').hidden = !open; }); // Bấm Menu: mở hoặc đóng
  $('btn-daily').addEventListener('click', () => { const open = $('daily').hidden; closeAll(); if (open) { renderDaily(lastCity); $('daily').hidden = false; } }); // Bấm Hằng ngày: mở hoặc đóng
  $('menu').addEventListener('click', (e) => { if (e.target.closest('button')) $('menu').hidden = true; }); // Bấm 1 nút trong menu thì đóng menu
  $('btn-settings').addEventListener('click', () => { setTimeout(() => { $('settings').hidden = false; }, 0); }); // Nút Cài đặt: mở bảng (đợi menu đóng xong)
  $('btn-city').addEventListener('click', handlers.onCity); // Nút thành phố 2
  $('btn-tutor').addEventListener('click', handlers.onTutor); // Nút xem lại hướng dẫn
  $('btn-save').addEventListener('click', handlers.onSave); // Nút Lưu
  $('btn-new').addEventListener('click', handlers.onNew); // Nút Ván mới
  $('btn-disaster').addEventListener('click', handlers.onDisasterToggle); // Nút bật tắt thảm hoạ
  const fullscreen = () => { // Xin toàn màn hình và khoá màn ngang
    const el = document.documentElement; // Cả trang
    return Promise.resolve(el.requestFullscreen ? el.requestFullscreen() : null).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')); // Trình duyệt không cho thì báo lỗi ra ngoài
  }; // Hết toàn màn hình
  $('btn-full').addEventListener('click', () => fullscreen().catch(() => say('Trình duyệt này không cho toàn màn hình'))); // Nút Toàn màn hình

  let infoB = null; // Công trình đang mở bảng thông tin
  function showInfo(city, b) { // Mở (hoặc làm mới) bảng thông tin 1 công trình; b rỗng thì đóng
    infoB = b; $('info').hidden = !b; if (!b) return; // Ghi nhớ, ẩn hiện bảng
    const d = b.def, lines = ['<b>' + d.name + '</b> ' + d.size + 'x' + d.size + (canUpgrade(b) ? ' · Lv' + b.lv + '/' + UPGRADE.maxLv : '')]; // Dòng đầu: tên, cỡ, Lv
    if (d.residents) lines.push(icon('pop') + ' ' + b.people + '/' + maxPeople(city, b)); // Nhà ở: số dân
    if (d.residents && needsOf(city, b).length) { const miss = missingOf(city, b); lines.push(icon('happy') + ' ' + (miss.length ? '<span class="warn">Thiếu: ' + miss.map((s) => SERVICES[s]).join(', ') + '</span>' : 'Đủ dịch vụ')); } // Nhà ở: dịch vụ còn thiếu
    if (upkeepOf(d)) lines.push('Phí duy trì: ' + short(upkeepOf(d)) + '/giờ'); // Công trình phải trả phí
    if (d.serves) lines.push('Phục vụ nhà trong ' + d.serveRadius + ' ô'); // Công trình dịch vụ: tầm phục vụ
    if (d.gold) { // Công trình sinh vàng
      const r = rateOf(city, b), cap = capOf(b), left = r > 0 ? Math.ceil((cap - b.stored) / r * 60) : 0; // Sản lượng, sức chứa, số phút nữa đầy
      lines.push(icon('gold') + ' ' + short(r) + '/giờ', 'Kho: ' + short(b.stored) + '/' + short(cap) + (b.stored >= cap ? ' (ĐẦY, chạm để nhận)' : r > 0 ? ' (đầy sau ' + left + ' phút)' : '')); // Sản lượng và kho
    } // Hết phần vàng
    if (d.energyMake) lines.push(icon('energy') + ' +' + short(energyOf(b))); // Nhà máy điện: điện tạo ra theo Lv
    if (d.bonusResidents) lines.push((d.bonusResidents > 0 ? 'Thêm ' : 'Bớt ') + Math.abs(d.bonusResidents) + ' dân cho nhà trong ' + d.bonusRadius + ' ô'); // Công trình thưởng (hoặc phạt) dân
    if (d.protectRadius) lines.push('Tự dập lửa trong ' + d.protectRadius + ' ô'); // Trạm cứu hoả
    if (needsRoad(d) && !hasRoad(city, b)) lines.push('<span class="warn">Chưa nối cao tốc! Làm đường từ đây ra cao tốc</span>'); // Cảnh báo chưa nối
    $('info-text').innerHTML = lines.join('<br>'); // Ghi các dòng vào bảng
    const up = $('info-upgrade'); up.hidden = !canUpgrade(b); up.className = 'btn-green'; $('info-sell').className = 'btn-red'; // Nút nâng cấp chỉ cho công trình sinh vàng, sinh điện; tô màu nút
    up.disabled = b.lv >= UPGRADE.maxLv || city.money < upgradeCost(b); setHtml('info-upgrade', icon('upgrade') + (b.lv >= UPGRADE.maxLv ? 'MAX' : 'Lv' + (b.lv + 1) + ' ' + icon('gold') + short(upgradeCost(b)))); // Nút nâng cấp: mũi tên, Lv kế tiếp, giá
    setHtml('info-sell', icon('sell') + '+' + short(sellValue(b))); // Nút bán: túi tiền và số vàng nhận lại
  } // Hết bảng thông tin
  $('info-upgrade').addEventListener('click', () => infoB && handlers.onUpgrade(infoB)); // Bấm nâng cấp
  $('info-sell').addEventListener('click', () => infoB && handlers.onSell(infoB)); // Bấm bán
  $('info-close').addEventListener('click', () => { infoB = null; $('info').hidden = true; }); // Bấm đóng

  function openTabFor(id) { const d = BUILDINGS.find((b) => b.id === id); if (d && (d.cat !== tab || !drawerOpen)) { tab = d.cat; drawerOpen = true; renderToolbar(lastCity, lastActive); } } // Mở ngăn xây và đúng tab chứa công trình id (dùng cho hướng dẫn)
  const setText = (id, text) => { const el = $(id); setHtml(id, (el.dataset.icon ? icon(el.dataset.icon) : '') + text); }; // Đổi chữ trên 1 nút (giữ biểu tượng của nút)
  for (const id of ['btn-settings', 'btn-full', 'btn-tutor', 'btn-save', 'btn-new']) setText(id, $(id).textContent); // Gắn biểu tượng cho các nút menu chữ cố định
  setHtml('btn-menu', icon('menu')); setHtml('info-close', icon('close')); // Nút Menu và nút đóng bảng chỉ có biểu tượng

  function showFps(on, value) { $('fps').hidden = !on; if (on && value !== undefined) $('fps').textContent = value + ' FPS'; } // Hiện hoặc ẩn số FPS
  function showTitle(again, onPlay) { // Hiện màn hình chính; again = đã có save (nút ghi Tiếp tục)
    document.body.classList.add('on-title'); // Ẩn giao diện chơi phía sau
    $('title-pic').src = thumbOf('icon:city'); // Hình 3 toà nhà cạnh tên game
    $('title-feats').innerHTML = TITLE_FEATS.map(([pic, name, is3d], i) => `<div class="feat" style="animation-delay:${-i * 0.3}s"><div class="disc">${is3d ? `<img src="${thumbOf(pic)}" alt="">` : icon(pic)}</div><span>${name}</span></div>`).join(''); // Các hình điểm nổi bật, nhấp nhô lệch nhịp nhau
    setHtml('btn-play', icon('play') + (again ? 'TIẾP TỤC' : 'CHƠI')); // Chữ nút Chơi
    $('btn-play').onclick = () => { // Bấm Chơi
      if (matchMedia('(pointer: coarse)').matches) fullscreen().catch(() => {}); // Điện thoại thì xin toàn màn hình cho rộng (không được thì thôi)
      $('title').classList.add('hide'); document.body.classList.remove('on-title'); setTimeout(() => { $('title').hidden = true; }, 600); // Mờ dần màn hình chính, hiện giao diện chơi
      onPlay(); // Báo ra ngoài để bắt đầu chơi
    }; // Hết bấm Chơi
  } // Hết màn hình chính
  return { renderSettings, renderToolbar, updateHud, say, confirm, showInfo, setText, closeAll, openTabFor, showFps, showTitle, get infoBuilding() { return infoB; } }; // Các hàm cho file khác dùng
} // Hết tạo giao diện
