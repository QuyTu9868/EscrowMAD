// Hiệu ứng hạt vẽ bằng Blender (lửa, khói, nổ, nước, sét, đất nứt, xu, mưa, lên cấp, pháo giấy), mỗi hiệu ứng là 1 tấm ảnh lưới nhiều khung chiếu lần lượt
import * as THREE from 'three'; // Thư viện vẽ 3D
import META from './fx/fx.json'; // Thông số từng hiệu ứng: cỡ khung (đơn vị ô), điểm gốc, số khung, tốc độ chiếu, lặp hay không, số cột và hàng của lưới

const URLS = import.meta.glob('./fx/*.webp', { eager: true, query: '?url', import: 'default' }); // Đường dẫn ảnh lưới của mọi hiệu ứng (khi đóng gói được nhét thẳng vào code)
const urlOf = (name) => URLS['./fx/' + name + '.webp']; // Lấy đường dẫn ảnh theo tên hiệu ứng
const SCREEN_TEXT = { levelUp: ['LÊN CẤP!', '#ffd43b'], questComplete: ['XONG NHIỆM VỤ!', '#8ce99a'] }; // Chữ hiện dưới hình khi lên cấp, xong nhiệm vụ (font Baloo 2 có dấu tiếng Việt)

export function createEffects(scene) { // Tạo bộ quản lý hiệu ứng
  const loader = new THREE.TextureLoader(); // Bộ tải ảnh dán 3D
  const texCache = {}; // Ảnh dán gốc theo tên, tải 1 lần dùng chung
  const baseTex = (name) => texCache[name] || (texCache[name] = (() => { const t = loader.load(urlOf(name)); t.colorSpace = THREE.SRGBColorSpace; return t; })()); // Tải (hoặc lấy lại) ảnh lưới của 1 hiệu ứng
  const images = {}; // Ảnh thường cho khung vẽ phủ màn hình
  const imageOf = (name) => images[name] || (images[name] = Object.assign(new Image(), { src: urlOf(name) })); // Tải (hoặc lấy lại) ảnh lưới dạng ảnh thường
  ['fire', 'poof', 'smoke', 'coins', 'splash'].forEach(baseTex); ['levelUp', 'questComplete', 'confetti', 'rain'].forEach(imageOf); // Tải trước các hiệu ứng hay dùng để lần đầu hiện không bị trễ

  function setFrame(tex, m, f) { // Cho ảnh dán hiện đúng khung f trong lưới
    tex.repeat.set(1 / m.cols, 1 / m.rows); // Mỗi lần chỉ hiện 1 ô của lưới
    tex.offset.set((f % m.cols) / m.cols, 1 - (Math.floor(f / m.cols) + 1) / m.rows); // Dời tới ô của khung f (hàng đầu ở trên cùng ảnh)
  } // Hết chọn khung

  const live = []; // Hiệu ứng trong thế giới đang chạy
  function spawn(name, pos, opts = {}) { // Tạo 1 hiệu ứng tại vị trí pos trong thế giới 3D
    const m = META[name], k = opts.scale || 1, tex = baseTex(name).clone(); // Thông số, độ phóng to, bản sao ảnh dán (dùng chung ảnh gốc nhưng chọn khung riêng)
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); // Tấm hình luôn quay mặt về camera
    sprite.center.set(0.5, m.ground); sprite.scale.set(m.w * k, m.h * k, 1); sprite.position.copy(pos); sprite.renderOrder = 4; scene.add(sprite); // Điểm gốc ở gần đáy, đúng cỡ, đặt vào thế giới
    setFrame(tex, m, 0); // Bắt đầu từ khung đầu
    const e = { m, tex, sprite, age: 0, stopAt: -1 }; live.push(e); // Ghi vào danh sách đang chạy (stopAt = lúc bị tắt, -1 là chưa tắt)
    return { stop: () => { if (e.stopAt < 0) e.stopAt = e.age; } }; // Nút tắt (lửa lặp mãi cần tắt bằng tay, tắt thì mờ dần)
  } // Hết tạo hiệu ứng

  function updateWorld(dt) { // Chạy các hiệu ứng trong thế giới
    for (let i = live.length - 1; i >= 0; i--) { // Duyệt ngược để xoá an toàn
      const e = live[i], m = e.m; e.age += dt; // Tăng tuổi hiệu ứng
      const f = Math.floor(e.age * m.fps), out = e.stopAt >= 0 ? (e.age - e.stopAt) / 0.6 : 0; // Khung hiện tại, độ tắt dần (mất 0,6 giây)
      if ((!m.loop && f >= m.frames) || out >= 1) { scene.remove(e.sprite); e.tex.dispose(); e.sprite.material.dispose(); live.splice(i, 1); continue; } // Chiếu hết hoặc đã tắt hẳn thì dọn
      setFrame(e.tex, m, m.loop ? f % m.frames : f); e.sprite.material.opacity = 1 - out; // Chọn khung, mờ dần khi đang tắt
    } // Hết duyệt
  } // Hết chạy hiệu ứng thế giới

  const overlay = document.getElementById('fx-overlay'), octx = overlay.getContext('2d'); // Khung vẽ phủ màn hình (nằm trên cảnh 3D, dưới giao diện)
  function fitOverlay() { const r = Math.min(2, window.devicePixelRatio || 1); overlay.width = Math.round(window.innerWidth * r); overlay.height = Math.round(window.innerHeight * r); } // Khung phủ đúng độ nét màn hình (tối đa 2 lần cho nhẹ)
  fitOverlay(); window.addEventListener('resize', fitOverlay); // Chỉnh ngay và mỗi khi đổi cỡ màn hình
  const screenLive = []; let rainOn = false, rainA = 0, rainT = 0; // Hiệu ứng màn hình đang chạy; mưa bật không, độ đậm mưa, đồng hồ mưa

  function screen(name) { screenLive.push({ name, age: 0 }); } // Hiện 1 hiệu ứng phủ màn hình
  function setRain(on) { rainOn = on; } // Bật tắt mưa phủ màn hình (hiện và tắt từ từ)

  function drawFrame(name, f, x, y, w, h) { // Vẽ khung f của hiệu ứng name vào ô (x, y, w, h) trên khung phủ
    const m = META[name], img = imageOf(name); if (!img.complete || !img.naturalWidth) return; // Ảnh chưa tải xong thì bỏ qua
    const fw = img.naturalWidth / m.cols, fh = img.naturalHeight / m.rows; // Cỡ 1 khung trong ảnh lưới
    octx.drawImage(img, (f % m.cols) * fw, Math.floor(f / m.cols) * fh, fw, fh, x, y, w, h); // Cắt đúng khung và vẽ ra
  } // Hết vẽ khung

  function updateScreen(dt) { // Chạy các hiệu ứng phủ màn hình
    rainA = Math.max(0, Math.min(1, rainA + (rainOn ? dt : -dt) / 1.5)); rainT += dt; // Mưa đậm dần hoặc nhạt dần trong 1,5 giây
    for (let i = screenLive.length - 1; i >= 0; i--) { const s = screenLive[i]; s.age += dt; if (s.age * META[s.name].fps >= META[s.name].frames) screenLive.splice(i, 1); } // Bỏ hiệu ứng đã chiếu hết
    const show = rainA > 0 || screenLive.length > 0; overlay.style.display = show ? 'block' : 'none'; if (!show) return; // Không có gì thì ẩn khung phủ cho nhẹ máy
    const W = overlay.width, H = overlay.height; octx.clearRect(0, 0, W, H); // Xoá khung cũ
    if (rainA > 0) { // Vẽ mưa: lát kín màn hình bằng ô mưa vuông
      const m = META.rain, f = Math.floor(rainT * m.fps) % m.frames, T = Math.round(H / 2.2); // Khung mưa hiện tại, cỡ 1 ô lát
      octx.globalAlpha = rainA; for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) drawFrame('rain', f, x, y, T, T); octx.globalAlpha = 1; // Lát từng ô theo độ đậm mưa
    } // Hết mưa
    for (const s of screenLive) { // Từng hiệu ứng màn hình
      const m = META[s.name], f = Math.min(m.frames - 1, Math.floor(s.age * m.fps)), t = s.age * m.fps / m.frames; // Khung hiện tại, tiến độ 0..1
      if (s.name === 'confetti') { drawFrame('confetti', f, 0, 0, W, H); continue; } // Pháo giấy phủ cả màn hình
      const h = H * 0.42, w = h * m.w / m.h, x = (W - w) / 2, y = H * 0.38 - h / 2; // Hình ở giữa, hơi lệch lên
      drawFrame(s.name, f, x, y, w, h); // Vẽ hình (sao vàng hoặc huy hiệu xanh)
      const [text, color] = SCREEN_TEXT[s.name], size = Math.round(H * 0.09); // Chữ và màu chữ, cỡ chữ theo màn hình
      octx.globalAlpha = t < 0.8 ? Math.min(1, t * 6) : (1 - t) / 0.2; // Chữ hiện nhanh, mờ dần ở cuối
      octx.font = '800 ' + size + "px 'Baloo 2', sans-serif"; octx.textAlign = 'center'; octx.textBaseline = 'middle'; octx.lineJoin = 'round'; // Chữ tròn đậm, căn giữa
      octx.lineWidth = size * 0.22; octx.strokeStyle = '#2b2d42'; octx.strokeText(text, W / 2, y + h + size * 0.2); octx.fillStyle = color; octx.fillText(text, W / 2, y + h + size * 0.2); // Viền đậm rồi tô màu (kiểu "Đồ chơi")
      octx.globalAlpha = 1; // Trả độ đục về bình thường
    } // Hết hiệu ứng màn hình
  } // Hết chạy hiệu ứng màn hình

  const badgeTex = { coin: baseTex('coinSpin'), warn: baseTex('warn') }; // Ảnh dấu báo dùng chung: đồng xu xoay và dấu "!"
  setFrame(badgeTex.warn, META.warn, 0); setFrame(badgeTex.coin, META.coinSpin, 0); // Dấu "!" chỉ có 1 khung, xu bắt đầu ở khung đầu
  const badgeMats = { coin: new THREE.SpriteMaterial({ map: badgeTex.coin, transparent: true, depthWrite: false }), warn: new THREE.SpriteMaterial({ map: badgeTex.warn, transparent: true, depthWrite: false }) }; // 2 chất liệu dấu báo dùng chung
  const BADGE_SIZE = { coin: 1.3, warn: 1.0 }; // Độ phóng to so với khung gốc 0,5 ô
  const badges = new Map(); let coinT = 0; // Dấu báo đang hiện theo id công trình, đồng hồ xu xoay

  function setBadge(id, kind, pos) { // Hiện (hoặc đổi, hoặc ẩn nếu kind rỗng) dấu báo trên nóc 1 công trình
    let s = badges.get(id); // Dấu đang có
    if (!kind) { if (s) { scene.remove(s); badges.delete(id); } return; } // Không cần dấu thì bỏ
    if (!s) { s = new THREE.Sprite(badgeMats[kind]); s.renderOrder = 6; scene.add(s); badges.set(id, s); } // Chưa có thì tạo
    const m = META[kind === 'coin' ? 'coinSpin' : 'warn'], k = BADGE_SIZE[kind]; // Thông số khung và độ phóng
    s.material = badgeMats[kind]; s.userData.kind = kind; s.center.set(0.5, m.ground); // Đổi loại dấu, điểm gốc ở đáy
    s.scale.set(m.w * k, m.h * k, 1); s.position.set(pos.x, pos.y + 0.1, pos.z); // Cỡ và vị trí ngay trên nóc
  } // Hết hàm dấu báo
  function clearBadges() { for (const id of [...badges.keys()]) setBadge(id, null); } // Bỏ hết dấu báo (khi vẽ lại toàn bộ)
  function updateBadges(dt) { coinT += dt; setFrame(badgeTex.coin, META.coinSpin, Math.floor(coinT * META.coinSpin.fps) % META.coinSpin.frames); } // Cho đồng xu dùng chung xoay

  return { spawn, screen, setRain, update(dt) { updateWorld(dt); updateScreen(dt); updateBadges(dt); }, setBadge, clearBadges, get count() { return live.length; } }; // Các hàm cho file khác dùng
} // Hết bộ quản lý hiệu ứng
