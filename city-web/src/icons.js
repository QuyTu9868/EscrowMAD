// Biểu tượng trên giao diện: thứ gì là công trình thì dùng ảnh 3D chụp từ model trong game (thumbs.js), còn lại dùng emoji Fluent Emoji Flat (Microsoft, MIT)
import { EMOJI } from './data/emoji.js'; // Các emoji đã trích sẵn (khung 32x32)
import { thumbOf } from './thumbs.js'; // Ảnh 3D đã chụp

export function icon(name, cls = 'ico') { // Trả về đoạn HTML của 1 biểu tượng để chèn vào nút
  if (name === 'bulldoze') name = 'sell'; // Công cụ Bán dùng chung hình túi tiền
  const pic = thumbOf('icon:' + name); // Có ảnh 3D cho tên này không (tab, đường, mua đất, thành phố)
  if (pic) return `<img class="${cls} ico3d" src="${pic}" alt="">`; // Có thì dùng ảnh 3D
  const body = EMOJI[name] || EMOJI.help; // Không thì dùng emoji (tên lạ thì dấu hỏi)
  return `<svg class="${cls}" viewBox="0 0 32 32">${body}</svg>`; // Gói emoji vào thẻ SVG
} // Hết hàm biểu tượng
