// File dữ liệu: công trình, nhiệm vụ, thảm hoạ và số liệu cân bằng game. Muốn thêm kiểu nhà mới chỉ cần thêm 1 dòng vào BUILDINGS

export const START_MONEY = 600; // Tiền lúc bắt đầu ván mới
export const ROAD_COST = 10; // Giá 1 ô đường
export const PLOT_BASE_PRICE = 800; // Giá mảnh đất 20x20 đầu tiên mua thêm, mảnh sau đắt hơn theo số mảnh đã có
export const GROW_EVERY = 3; // Cứ 3 giây mỗi nhà có đường thì thêm 1 dân (tới khi đầy)
export const INCOME_EVERY = 5; // Cứ 5 giây thu tiền 1 lần
export const TAX_PER_PERSON = 1; // Mỗi người dân nộp 1 tiền mỗi lần thu
export const LEVELS = [0, 20, 60, 150, 300]; // Số dân cần để lên cấp: cấp 2 cần 20 dân, cấp 3 cần 60, cấp 4 cần 150, cấp 5 cần 300

export const BUILDINGS = [ // Danh sách công trình, thứ tự này cũng là thứ tự nút trên thanh công cụ
  { id: 'house_blue', name: 'Nhà xanh', kind: 'house', size: 1, cost: 50, unlockLevel: 1, residents: 4, energyUse: 1, wall: '#8ec5ff', roof: '#3d5a80' }, // Nhà nhỏ đầu tiên: 4 dân, dùng 1 điện
  { id: 'power_plant', name: 'Nhà máy điện', kind: 'power', size: 3, cost: 300, unlockLevel: 1, energyMake: 40, upkeep: 5, wall: '#adb5bd', roof: '#495057' }, // Nhà máy điện 3x3: tạo 40 điện, mỗi lần thu tiền tốn 5 phí
  { id: 'tree', name: 'Cây xanh', kind: 'tree', size: 1, cost: 15, unlockLevel: 1, wall: '#2d6a4f', roof: '#52b788' }, // Cây trang trí, rẻ
  { id: 'shop', name: 'Cửa hàng', kind: 'shop', size: 2, cost: 200, unlockLevel: 2, income: 12, energyUse: 4, wall: '#ffd166', roof: '#ef476f' }, // Cửa hàng 2x2: 12 tiền mỗi lần thu nếu cạnh đường
  { id: 'house_wood', name: 'Nhà gỗ', kind: 'house', size: 1, cost: 80, unlockLevel: 2, residents: 5, energyUse: 1, wall: '#c08552', roof: '#6f4518' }, // Nhà gỗ: 5 dân
  { id: 'park', name: 'Công viên', kind: 'park', size: 2, cost: 120, unlockLevel: 2, bonusRadius: 3, bonusResidents: 2, wall: '#95d5b2', roof: '#52b788' }, // Công viên: nhà trong vòng 3 ô chứa thêm 2 dân
  { id: 'fire_station', name: 'Trạm cứu hoả', kind: 'fire', size: 2, cost: 250, unlockLevel: 2, energyUse: 2, upkeep: 3, protectRadius: 10, wall: '#d62828', roof: '#f8f9fa' }, // Trạm cứu hoả: tự dập lửa trong vòng 10 ô
  { id: 'house_red', name: 'Nhà đỏ', kind: 'house', size: 1, cost: 120, unlockLevel: 3, residents: 6, energyUse: 1, wall: '#f4e1c1', roof: '#c8553d' }, // Nhà đỏ: 6 dân
  { id: 'solar', name: 'Điện mặt trời', kind: 'solar', size: 2, cost: 350, unlockLevel: 3, energyMake: 15, wall: '#dee2e6', roof: '#1d3557' }, // Điện mặt trời: 15 điện, không tốn phí
  { id: 'apartment', name: 'Chung cư', kind: 'apartment', size: 1, cost: 300, unlockLevel: 4, residents: 12, energyUse: 3, wall: '#e9e4de', roof: '#6c757d', floors: 4 }, // Chung cư 4 tầng: 12 dân
  { id: 'school', name: 'Trường học', kind: 'school', size: 2, cost: 400, unlockLevel: 4, energyUse: 3, upkeep: 4, bonusRadius: 6, bonusResidents: 2, wall: '#ffe066', roof: '#e76f51' }, // Trường học: nhà trong vòng 6 ô chứa thêm 2 dân
  { id: 'market', name: 'Siêu thị', kind: 'shop', size: 2, cost: 500, unlockLevel: 5, income: 30, energyUse: 8, wall: '#a8dadc', roof: '#1d3557' }, // Siêu thị: 30 tiền mỗi lần thu
  { id: 'villa', name: 'Biệt thự', kind: 'villa', size: 2, cost: 600, unlockLevel: 5, residents: 16, energyUse: 4, wall: '#f8f9fa', roof: '#264653' }, // Biệt thự 2x2: 16 dân
  { id: 'office', name: 'Tháp văn phòng', kind: 'office', size: 2, cost: 900, unlockLevel: 5, income: 50, energyUse: 12, wall: '#90e0ef', roof: '#0077b6' }, // Tháp văn phòng: 50 tiền mỗi lần thu
]; // Hết danh sách công trình

export const MISSIONS = [ // Chuỗi nhiệm vụ, làm xong cái này mới hiện cái sau. type là thứ cần đếm, target là con số cần đạt
  { text: 'Làm 10 ô đường', type: 'roads', target: 10, reward: 100 }, // Nhiệm vụ 1
  { text: 'Xây 3 Nhà xanh sát đường', type: 'build', id: 'house_blue', target: 3, reward: 100 }, // Nhiệm vụ 2
  { text: 'Đạt 10 dân', type: 'pop', target: 10, reward: 150 }, // Nhiệm vụ 3
  { text: 'Xây Nhà máy điện', type: 'build', id: 'power_plant', target: 1, reward: 200 }, // Nhiệm vụ 4
  { text: 'Lên cấp 2', type: 'level', target: 2, reward: 200 }, // Nhiệm vụ 5
  { text: 'Xây 1 Cửa hàng', type: 'build', id: 'shop', target: 1, reward: 150 }, // Nhiệm vụ 6
  { text: 'Xây Trạm cứu hoả', type: 'build', id: 'fire_station', target: 1, reward: 200 }, // Nhiệm vụ 7
  { text: 'Trồng 5 Cây xanh', type: 'build', id: 'tree', target: 5, reward: 100 }, // Nhiệm vụ 8
  { text: 'Xây 1 Công viên', type: 'build', id: 'park', target: 1, reward: 150 }, // Nhiệm vụ 9
  { text: 'Mua thêm 1 mảnh đất', type: 'plots', target: 2, reward: 400 }, // Nhiệm vụ 10
  { text: 'Đạt 60 dân', type: 'pop', target: 60, reward: 400 }, // Nhiệm vụ 11
  { text: 'Dập 1 đám cháy', type: 'firesOut', target: 1, reward: 300 }, // Nhiệm vụ 12
  { text: 'Xây Điện mặt trời', type: 'build', id: 'solar', target: 1, reward: 300 }, // Nhiệm vụ 13
  { text: 'Có 3000 tiền', type: 'money', target: 3000, reward: 500 }, // Nhiệm vụ 14
  { text: 'Đạt 150 dân', type: 'pop', target: 150, reward: 800 }, // Nhiệm vụ 15
  { text: 'Lên cấp 5', type: 'level', target: 5, reward: 1500 }, // Nhiệm vụ 16 (cuối)
]; // Hết danh sách nhiệm vụ

export const DISASTER = { // Số liệu thảm hoạ
  minLevel: 2, // Chỉ có thảm hoạ từ cấp 2
  minGap: 180, maxGap: 360, // Giữa 2 thảm hoạ cách nhau 3 tới 6 phút (tính bằng giây)
  fireBurnTime: 20, // Nhà cháy 20 giây không ai dập thì sập
  fireSpreadChance: 0.3, // Khi sập, 30% khả năng lửa lan sang nhà sát bên
  fireStationTime: 4, // Nhà trong vùng trạm cứu hoả được dập sau 4 giây
  extinguishCost: 30, // Tự chạm dập lửa tốn 30 tiền
  stormTime: 25, // Bão kéo dài 25 giây
  stormEnergy: 0.5, // Trong bão, điện tạo ra chỉ còn 50%
  stormIncome: 0.7, // Trong bão, thu nhập chỉ còn 70%
  quakeRoads: [2, 5], // Động đất phá 2 tới 5 ô đường
}; // Hết số liệu thảm hoạ
