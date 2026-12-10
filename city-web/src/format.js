// Viết số gọn cho dễ đọc: từ 1.000 trở lên ghi K (nghìn), từ 1.000.000 trở lên ghi M (triệu)
export function short(n) { // Ví dụ 950 -> "950", 98869 -> "98.8K", 2500000 -> "2.5M"
  n = Math.floor(n); // Bỏ phần lẻ sau dấu phẩy
  const a = Math.abs(n); // Độ lớn (không tính dấu âm)
  if (a < 1000) return String(n); // Dưới 1 nghìn thì ghi nguyên số
  const [unit, mark] = a < 1e6 ? [1e3, 'K'] : [1e6, 'M']; // Chọn đơn vị: nghìn hay triệu
  const v = n / unit; // Đổi ra số nghìn hoặc số triệu
  const shown = Math.abs(v) < 100 ? Math.floor(v * 10) / 10 : Math.floor(v); // Dưới 100 thì giữ 1 số lẻ, làm tròn xuống để không ghi dư số vàng đang có
  return shown + mark; // Ghép số với chữ K hoặc M
} // Hết hàm viết gọn
