// Hiệu ứng pixel art từ thư viện pixelfx (github.com/patch-gg/pixelfx, MIT), gắn vào game 3D
import * as THREE from 'three'; // Thư viện vẽ 3D
import { createFrame, clearFrame, createFx, composite } from 'pixelfx'; // Các hàm lõi của pixelfx: tạo khung pixel, xoá khung, tạo hiệu ứng, đổi ra ảnh
import * as campfire from 'pixelfx/fx/fire/campfire'; // Lửa cháy (dùng cho nhà cháy)
import * as poof from 'pixelfx/fx/spawn/poof'; // Làn khói "bụp" (khi xây xong)
import * as smokeBomb from 'pixelfx/fx/explosions/smoke-bomb'; // Khói bụi (khi phá công trình)
import * as dirtExplosion from 'pixelfx/fx/explosions/dirt-explosion'; // Nổ đất đá (khi nhà cháy sập)
import * as splash from 'pixelfx/fx/water/splash'; // Nước bắn (khi dập lửa)
import * as lightningStrike from 'pixelfx/fx/lightning/lightning-strike'; // Sét đánh (trong bão)
import * as quake from 'pixelfx/fx/nature/quake'; // Đất nứt (động đất)
import * as coinCollect from 'pixelfx/fx/ui/coin-collect'; // Đồng xu bay lên (thu tiền)
import * as rain from 'pixelfx/fx/weather/rain'; // Mưa phủ màn hình
import * as levelUp from 'pixelfx/fx/ui/level-up'; // Chữ lên cấp
import * as questComplete from 'pixelfx/fx/ui/quest-complete'; // Hoàn thành nhiệm vụ
import * as confetti from 'pixelfx/fx/ui/confetti'; // Pháo giấy (mua đất)

const WORLD_FX = { fire: [campfire, 1 / 70], poof: [poof, 1 / 60], smoke: [smokeBomb, 1 / 90], burnDown: [dirtExplosion, 1 / 80], splash: [splash, 1 / 70], lightning: [lightningStrike, 1 / 45], quake: [quake, 1 / 70], coins: [coinCollect, 1 / 70] }; // Hiệu ứng trong thế giới 3D: [mẫu, cỡ 1 pixel bằng bao nhiêu đơn vị 3D]
const SCREEN_FX = { levelUp: [levelUp, { text: 'LEN CAP!' }], questComplete: [questComplete, { text: 'XONG NHIEM VU!' }], confetti: [confetti, {}] }; // Hiệu ứng phủ màn hình: [mẫu, tuỳ chọn]. Font pixel không có dấu nên chữ viết không dấu
const SCREEN_H = 180; // Màn hình hiệu ứng cao 180 pixel rồi phóng to lên (kiểu pixel art)

export function createEffects(scene) { // Tạo bộ quản lý hiệu ứng
  const live = []; // Các hiệu ứng trong thế giới đang chạy

  function spawn(name, pos, opts = {}) { // Tạo 1 hiệu ứng tại vị trí pos trong thế giới 3D
    const [mod, px] = WORLD_FX[name], [w, h] = mod.meta.size, [ox, oy] = mod.meta.origin; // Mẫu, cỡ pixel, kích thước khung, điểm gốc
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; // Khung vẽ nhỏ đúng cỡ hiệu ứng
    const ctx = canvas.getContext('2d'), img = ctx.createImageData(w, h), frame = createFrame(w, h); // Bút vẽ, ảnh tạm, khung pixel của pixelfx
    const fx = createFx(mod, { x: ox, y: oy, ...opts }); // Tạo hiệu ứng, đặt gốc của nó vào điểm gốc của khung
    const tex = new THREE.CanvasTexture(canvas); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace; // Biến khung vẽ thành ảnh dán, giữ pixel vuông sắc nét
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); // Tấm hình luôn quay mặt về camera
    sprite.center.set(ox / w, 1 - oy / h); sprite.scale.set(w * px * (opts.scale || 1), h * px * (opts.scale || 1), 1); // Đặt điểm gốc đúng chỗ, phóng to theo cỡ pixel
    sprite.position.copy(pos); sprite.renderOrder = 4; scene.add(sprite); // Đặt vào thế giới
    const e = { fx, frame, ctx, img, tex, sprite }; live.push(e); // Ghi vào danh sách đang chạy
    return { stop: () => fx.stop() }; // Trả về nút tắt (hiệu ứng lặp như lửa cần tắt bằng tay)
  } // Hết hàm tạo hiệu ứng

  const overlay = document.getElementById('fx-overlay'), octx = overlay.getContext('2d'); // Khung vẽ phủ màn hình (nằm trên cảnh 3D, dưới giao diện)
  let oframe = null, oimg = null; const screenLive = []; let rainFx = []; // Khung pixel phủ màn hình, các hiệu ứng màn hình, các mảng mưa
  function fitOverlay() { // Chỉnh khung phủ theo tỉ lệ màn hình
    overlay.height = SCREEN_H; overlay.width = Math.round(SCREEN_H * window.innerWidth / window.innerHeight); // Cao 180, rộng theo tỉ lệ (20:9 thì rộng 400)
    oframe = createFrame(overlay.width, overlay.height); oimg = octx.createImageData(overlay.width, overlay.height); // Tạo lại khung pixel và ảnh tạm
  } // Hết chỉnh khung
  fitOverlay(); window.addEventListener('resize', fitOverlay); // Chỉnh ngay và mỗi khi đổi cỡ màn hình

  function screen(name) { const [m, o] = SCREEN_FX[name]; screenLive.push(createFx(m, { ...o, x: overlay.width / 2, y: SCREEN_H / 2 + m.meta.origin[1] - m.meta.size[1] / 2 })); } // Hiện 1 hiệu ứng ở giữa màn hình

  function setRain(on) { // Bật tắt mưa phủ màn hình
    rainFx.forEach((f) => f.stop()); rainFx = []; // Tắt mưa cũ (mờ dần)
    if (on) for (let x = 160; x < overlay.width + 160; x += 320) rainFx.push(createFx(rain, { x, y: rain.meta.origin[1] })); // Mỗi mảng mưa rộng 320 pixel, xếp cạnh nhau cho kín màn hình
  } // Hết bật tắt mưa

  function update(dt) { // Gọi mỗi khung hình
    for (let i = live.length - 1; i >= 0; i--) { // Duyệt ngược để xoá an toàn
      const e = live[i]; e.fx.update(dt); // Cho hiệu ứng chạy thêm dt giây
      if (e.fx.done()) { scene.remove(e.sprite); e.tex.dispose(); e.sprite.material.dispose(); live.splice(i, 1); continue; } // Xong thì dọn khỏi cảnh và giải phóng bộ nhớ
      clearFrame(e.frame); e.fx.draw(e.frame); composite(e.frame, e.img.data, null); e.ctx.putImageData(e.img, 0, 0); e.tex.needsUpdate = true; // Vẽ khung mới (nền trong suốt) rồi báo ảnh dán cần cập nhật
    } // Hết duyệt hiệu ứng thế giới
    const all = [...rainFx, ...screenLive]; // Mọi hiệu ứng màn hình
    rainFx = rainFx.filter((f) => !f.done()); // Bỏ mảng mưa đã tắt xong
    for (let i = screenLive.length - 1; i >= 0; i--) if (screenLive[i].done()) screenLive.splice(i, 1); // Bỏ hiệu ứng màn hình đã xong
    overlay.style.display = all.length ? 'block' : 'none'; if (!all.length) return; // Không có gì thì ẩn khung phủ cho nhẹ máy
    clearFrame(oframe); for (const f of all) { f.update(dt); f.draw(oframe); } // Vẽ mọi hiệu ứng màn hình vào 1 khung
    composite(oframe, oimg.data, null); octx.putImageData(oimg, 0, 0); // Đổi ra ảnh trong suốt và vẽ lên khung phủ
  } // Hết cập nhật

  return { spawn, screen, setRain, update, get count() { return live.length; } }; // Các hàm cho file khác dùng
} // Hết bộ quản lý hiệu ứng
