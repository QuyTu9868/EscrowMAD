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
import * as coinSpin from 'pixelfx/fx/pickups/coin-spin'; // Đồng xu xoay (dấu báo có vàng chờ nhận)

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

  const [cw, ch] = coinSpin.meta.size, coinCanvas = document.createElement('canvas'); coinCanvas.width = cw; coinCanvas.height = ch; // Khung vẽ dùng chung cho mọi đồng xu báo hiệu
  const coinCtx = coinCanvas.getContext('2d'), coinImg = coinCtx.createImageData(cw, ch), coinFrame = createFrame(cw, ch), coinFx = createFx(coinSpin, { x: coinSpin.meta.origin[0], y: coinSpin.meta.origin[1] }); // Bút vẽ, ảnh tạm, khung pixel và 1 đồng xu xoay lặp mãi
  const pixelTex = (c) => { const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t; }; // Biến khung vẽ thành ảnh dán pixel sắc nét
  const coinTex = pixelTex(coinCanvas); // Ảnh đồng xu dùng chung, chỉ cập nhật 1 lần mỗi khung hình
  const warnCanvas = document.createElement('canvas'); warnCanvas.width = warnCanvas.height = 16; // Khung vẽ nhỏ 16x16 cho dấu chấm than
  const wctx = warnCanvas.getContext('2d'); wctx.fillStyle = '#e03131'; wctx.fillRect(3, 1, 10, 14); wctx.fillRect(1, 3, 14, 10); wctx.fillStyle = '#ffffff'; wctx.fillRect(7, 3, 2, 7); wctx.fillRect(7, 11, 2, 2); // Vẽ ô đỏ bo góc kiểu pixel và dấu "!" trắng
  const badgeMats = { coin: new THREE.SpriteMaterial({ map: coinTex, transparent: true, depthWrite: false }), warn: new THREE.SpriteMaterial({ map: pixelTex(warnCanvas), transparent: true, depthWrite: false }) }; // 2 chất liệu dấu báo dùng chung
  const badges = new Map(); // Dấu báo đang hiện, theo id công trình

  function setBadge(id, kind, pos) { // Hiện (hoặc đổi, hoặc ẩn nếu kind rỗng) dấu báo trên nóc 1 công trình
    let s = badges.get(id); // Dấu đang có
    if (!kind) { if (s) { scene.remove(s); badges.delete(id); } return; } // Không cần dấu thì bỏ
    if (!s) { s = new THREE.Sprite(badgeMats[kind]); s.center.set(0.5, 0); s.renderOrder = 6; scene.add(s); badges.set(id, s); } // Chưa có thì tạo
    s.material = badgeMats[kind]; s.userData.kind = kind; // Đổi loại dấu
    const sz = kind === 'coin' ? 1.6 : 0.45; s.scale.set(sz, sz * (kind === 'coin' ? ch / cw : 1), 1); s.position.set(pos.x, pos.y + 0.15, pos.z); // Cỡ và vị trí ngay trên nóc
  } // Hết hàm dấu báo
  function clearBadges() { for (const id of [...badges.keys()]) setBadge(id, null); } // Bỏ hết dấu báo (khi vẽ lại toàn bộ)

  function updateBadges(dt) { // Cho đồng xu xoay
    if (![...badges.values()].some((s) => s.userData.kind === 'coin')) return; // Không có đồng xu nào thì khỏi vẽ
    coinFx.update(dt); clearFrame(coinFrame); coinFx.draw(coinFrame); composite(coinFrame, coinImg.data, null); coinCtx.putImageData(coinImg, 0, 0); coinTex.needsUpdate = true; // Vẽ khung mới cho ảnh đồng xu dùng chung
  } // Hết cho xu xoay

  return { spawn, screen, setRain, update(dt) { update(dt); updateBadges(dt); }, setBadge, clearBadges, get count() { return live.length; } }; // Các hàm cho file khác dùng
} // Hết bộ quản lý hiệu ứng
