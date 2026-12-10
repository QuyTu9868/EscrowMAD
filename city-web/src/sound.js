// Âm thanh: phát file trong thư mục public/sounds. File nào chưa có thì game im lặng ở chỗ đó, không báo lỗi
const BASE = './sounds/'; // Thư mục chứa file âm thanh (Vite chép nguyên thư mục public/ vào bản build)
export const SOUND_FILES = { // Tên âm thanh trong game -> tên file cần đặt trong public/sounds/
  click: 'click.ogg', // Bấm nút công cụ
  build: 'build.ogg', // Đặt công trình
  road: 'road.ogg', // Làm đường
  sell: 'sell.ogg', // Bán hoặc xoá
  coin: 'coin.ogg', // Nhận vàng
  upgrade: 'upgrade.ogg', // Nâng cấp
  levelUp: 'levelup.ogg', // Lên cấp thành phố
  mission: 'mission.ogg', // Xong nhiệm vụ
  error: 'error.ogg', // Không làm được (thiếu vàng, sai chỗ)
  fire: 'fire.ogg', // Bắt đầu cháy
  splash: 'splash.ogg', // Dập lửa
  thunder: 'thunder.ogg', // Sét trong bão
  quake: 'quake.ogg', // Động đất
  thief: 'thief.ogg', // Trộm xuất hiện
  catch: 'catch.ogg', // Bắt được trộm
  train: 'train.ogg', // Còi tàu hoả khi tàu ra khỏi hầm
}; // Hết danh sách
const MUSIC_FILE = 'music.ogg'; // Nhạc nền phát lặp lại
const MUTE_KEY = 'thanh-pho-nho-mute'; // Ngăn lưu lựa chọn tắt tiếng

export function createSound() { // Tạo bộ phát âm thanh
  let ctx = null, muted = localStorage.getItem(MUTE_KEY) === '1'; // Bộ xử lý âm thanh của trình duyệt (chỉ tạo sau lần chạm đầu), trạng thái tắt tiếng
  const buffers = new Map(), missing = new Set(); // Âm thanh đã tải xong, file không tìm thấy
  const music = new Audio(); music.loop = true; music.volume = 0.35; // Nhạc nền lặp lại, nhỏ hơn tiếng hiệu ứng (chưa gắn file, đợi lần chạm đầu)
  music.addEventListener('error', () => missing.add(MUSIC_FILE)); // Không có file nhạc thì ghi nhớ để khỏi thử phát

  async function load(name) { // Tải 1 file âm thanh (chỉ tải 1 lần)
    const file = SOUND_FILES[name]; if (!file || missing.has(file) || buffers.has(name)) return; // Đã có, không có hoặc tên lạ thì thôi
    buffers.set(name, null); // Đánh dấu đang tải để không tải trùng
    try { // Thử tải
      const res = await fetch(BASE + file); if (!res.ok) throw new Error('missing'); // Không có file thì nhảy xuống phần lỗi
      buffers.set(name, await ctx.decodeAudioData(await res.arrayBuffer())); // Giải mã thành âm thanh phát được
    } catch { missing.add(file); buffers.delete(name); } // Lỗi thì coi như chưa có file, im lặng
  } // Hết tải

  function unlock() { // Trình duyệt điện thoại chỉ cho phát tiếng sau khi người chơi chạm lần đầu
    if (ctx) return; // Đã mở rồi
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; // Trình duyệt quá cũ thì bỏ
    ctx = new AC(); Object.keys(SOUND_FILES).forEach(load); music.src = BASE + MUSIC_FILE; // Tạo bộ xử lý, tải trước mọi âm thanh và gắn file nhạc nền
    if (!muted && !missing.has(MUSIC_FILE)) music.play().catch(() => {}); // Bật nhạc nền
  } // Hết mở khoá
  window.addEventListener('pointerdown', unlock); // Mỗi lần chạm đều thử mở (lần đầu mới có tác dụng)

  function play(name, volume = 1) { // Phát 1 âm thanh hiệu ứng
    if (muted || !ctx) return; // Đang tắt tiếng hoặc chưa chạm lần nào thì thôi
    const buf = buffers.get(name); if (!buf) return; // Chưa tải xong hoặc không có file thì im lặng
    const src = ctx.createBufferSource(), gain = ctx.createGain(); gain.gain.value = volume; // Nguồn phát và nút chỉnh âm lượng
    src.buffer = buf; src.connect(gain).connect(ctx.destination); src.start(); // Nối vào loa và phát
  } // Hết phát

  function toggle() { // Bật hoặc tắt tiếng
    muted = !muted; localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); // Đổi trạng thái và nhớ lại
    if (muted) music.pause(); else if (ctx && !missing.has(MUSIC_FILE)) music.play().catch(() => {}); // Dừng hoặc tiếp tục nhạc nền
    return muted; // Trả trạng thái mới
  } // Hết bật tắt

  return { play, toggle, get muted() { return muted; } }; // Các hàm cho file khác dùng
} // Hết bộ phát âm thanh
