// File dữ liệu: các loại công trình và số liệu cân bằng game. Muốn thêm kiểu nhà mới chỉ cần thêm 1 dòng vào BUILDINGS

export const START_MONEY = 600; // Tiền lúc bắt đầu ván mới
export const ROAD_COST = 10; // Giá 1 ô đường
export const PLOT_BASE_PRICE = 800; // Giá mảnh đất 20x20 đầu tiên mua thêm, mảnh sau đắt hơn theo số mảnh đã có
export const GROW_EVERY = 3; // Cứ 3 giây mỗi nhà có đường thì thêm 1 dân (tới khi đầy)
export const INCOME_EVERY = 5; // Cứ 5 giây thu tiền 1 lần
export const TAX_PER_PERSON = 1; // Mỗi người dân nộp 1 tiền mỗi lần thu
export const LEVELS = [0, 20, 60, 150, 300]; // Số dân cần để lên cấp: cấp 2 cần 20 dân, cấp 3 cần 60, cấp 4 cần 150, cấp 5 cần 300

export const BUILDINGS = [ // Danh sách công trình, thứ tự này cũng là thứ tự nút trên thanh công cụ
  { id: 'house_blue', name: 'Nhà xanh', kind: 'house', size: 1, cost: 50, unlockLevel: 1, residents: 4, energyUse: 1, wall: '#8ec5ff', roof: '#3d5a80' }, // Nhà nhỏ đầu tiên: 4 dân, dùng 1 điện
  { id: 'power_plant', name: 'Nhà máy điện', kind: 'power', size: 3, cost: 300, unlockLevel: 1, energyMake: 40, upkeep: 5, wall: '#adb5bd', roof: '#495057' }, // Nhà máy điện 3x3: tạo 40 điện, mỗi lần thu tiền tốn 5 phí vận hành
  { id: 'shop', name: 'Cửa hàng', kind: 'shop', size: 2, cost: 200, unlockLevel: 2, income: 12, energyUse: 4, wall: '#ffd166', roof: '#ef476f' }, // Cửa hàng 2x2: mỗi lần thu được 12 tiền nếu cạnh đường
  { id: 'house_red', name: 'Nhà đỏ', kind: 'house', size: 1, cost: 120, unlockLevel: 3, residents: 6, energyUse: 1, wall: '#f4e1c1', roof: '#c8553d' }, // Nhà kiểu 2 mở ở cấp 3: 6 dân
  { id: 'apartment', name: 'Chung cư', kind: 'apartment', size: 1, cost: 300, unlockLevel: 4, residents: 12, energyUse: 3, wall: '#e9e4de', roof: '#6c757d', floors: 4 }, // Chung cư 4 tầng mở ở cấp 4: 12 dân
  { id: 'market', name: 'Siêu thị', kind: 'shop', size: 2, cost: 500, unlockLevel: 5, income: 30, energyUse: 8, wall: '#a8dadc', roof: '#1d3557' }, // Siêu thị mở ở cấp 5: 30 tiền mỗi lần thu
]; // Hết danh sách công trình
