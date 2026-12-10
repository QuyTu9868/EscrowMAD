// Dữ liệu màn hình chính và hình minh hoạ nhiệm vụ
export const TITLE_FEATS = [ // Các điểm nổi bật hiện trên màn hình chính: [hình, chữ ngắn, là ảnh 3D công trình?]
  ['tower', 'Xây 3D', true], // Công trình 3D từ 1x1 tới 4x4
  ['storm', 'Thảm hoạ', false], // Cháy, bão, động đất
  ['thief', 'Bắt trộm', false], // Minigame bắt trộm
  ['season', '4 mùa', false], // Xuân hạ thu đông và thời tiết
  ['night', 'Ngày đêm', false], // Đèn thành phố ban đêm
  ['train', 'Tàu hoả', false], // Tàu, thuyền, trực thăng, khinh khí cầu
  ['daily', 'Hằng ngày', false], // Nhiệm vụ mới mỗi ngày
  ['city', 'Thành phố 2', false], // Mở thành phố thứ hai
]; // Hết danh sách
export const TASK_PIC = { roads: 'road', roadCount: 'road', collect: 'gold', collectSum: 'gold', collectTaps: 'gold', money: 'gold', level: 'level', plots: 'land', pop: 'pop', thieves: 'thief', upgrade: 'upgrade', upgradeCount: 'upgrade', buildCount: 'build', happy: 'happy' }; // Loại nhiệm vụ -> biểu tượng (nhiệm vụ xây 1 loại nhà thì dùng ảnh 3D nhà đó)
