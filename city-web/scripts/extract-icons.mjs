// Trích các emoji cần dùng từ bộ Fluent Emoji Flat (Microsoft, MIT) ra 1 file nhỏ, để game không phải chứa cả bộ 3000 hình
// Chạy lại khi muốn thêm hoặc đổi emoji: node scripts/extract-icons.mjs
import { readFileSync, writeFileSync } from 'node:fs'; // Đọc và ghi file
const set = JSON.parse(readFileSync(new URL('../node_modules/@iconify-json/fluent-emoji-flat/icons.json', import.meta.url))); // Đọc cả bộ emoji
const PICK = { gold: 'coin', pop: 'busts-in-silhouette', energy: 'high-voltage', level: 'glowing-star', daily: 'spiral-calendar', menu: 'gear', look: 'magnifying-glass-tilted-left', sell: 'money-bag', upgrade: 'up-arrow', close: 'cross-mark', lock: 'locked', sound: 'speaker-high-volume', save: 'floppy-disk', newgame: 'new-button', disaster: 'fire', full: 'mobile-phone-with-arrow', help: 'red-question-mark', thief: 'ninja', train: 'locomotive', season: 'maple-leaf', night: 'crescent-moon', storm: 'cloud-with-lightning-and-rain', play: 'play-button', build: 'hammer-and-wrench', fps: 'bar-chart', snow: 'snowflake', happy: 'smiling-face-with-smiling-eyes' }; // Tên trong game -> tên emoji trong bộ
const out = {}; // Kết quả
for (const [name, id] of Object.entries(PICK)) { const ic = set.icons[id]; if (!ic) throw new Error('Không có emoji ' + id); out[name] = ic.body; } // Lấy phần hình của từng emoji, thiếu thì báo lỗi
const head = '// File tự sinh bởi scripts/extract-icons.mjs, đừng sửa tay. Emoji từ Fluent Emoji Flat (Microsoft, giấy phép MIT)\n'; // Dòng đầu file
writeFileSync(new URL('../src/data/emoji.js', import.meta.url), head + 'export const EMOJI = ' + JSON.stringify(out, null, 1) + '; // Tên -> nội dung hình SVG (khung 32x32)\n'); // Ghi file nhỏ cho game dùng
console.log('Đã trích', Object.keys(out).length, 'emoji'); // Báo xong
