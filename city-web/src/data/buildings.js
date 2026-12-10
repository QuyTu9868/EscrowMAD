// File dữ liệu: công trình, nhiệm vụ, thảm hoạ và số liệu cân bằng game. Muốn thêm kiểu nhà mới chỉ cần thêm 1 dòng vào BUILDINGS

export const START_MONEY = 600; // Tiền lúc bắt đầu ván mới
export const ROAD_COST = 10; // Giá 1 ô đường
export const PLOT_BASE_PRICE = 800; // Giá mảnh đất 20x20 đầu tiên mua thêm, mảnh sau đắt hơn theo số mảnh đã có
export const GROW_EVERY = 3; // Cứ 3 giây mỗi nhà có đường thì thêm 1 dân (tới khi đầy)
export const INCOME_EVERY = 5; // Cứ 5 giây thu tiền 1 lần
export const TAX_PER_PERSON = 1; // Mỗi người dân nộp 1 tiền mỗi lần thu
export const LEVELS = [0, 20, 60, 150, 300, 500, 800]; // Số dân cần để lên cấp: cấp 2 cần 20, cấp 3 cần 60, cấp 4 cần 150, cấp 5 cần 300, cấp 6 cần 500, cấp 7 cần 800
export const CATEGORIES = [['home', 'Nhà ở'], ['biz', 'Kinh doanh'], ['power', 'Điện'], ['public', 'Công cộng']]; // Các nhóm công trình trên thanh công cụ: [mã, tên hiện ra]

export const BUILDINGS = [ // Danh sách công trình, thứ tự này cũng là thứ tự nút trên thanh công cụ
  { id: 'house_blue', cat: 'home', name: 'Nhà xanh', kind: 'house', size: 1, cost: 50, unlockLevel: 1, residents: 4, energyUse: 1, wall: '#8ec5ff', roof: '#3d5a80' }, // Nhà nhỏ đầu tiên: 4 dân, dùng 1 điện
  { id: 'power_plant', cat: 'power', name: 'Nhà máy điện', kind: 'power', size: 3, cost: 300, unlockLevel: 1, energyMake: 40, upkeep: 5, wall: '#adb5bd', roof: '#495057' }, // Nhà máy điện 3x3: tạo 40 điện, mỗi lần thu tiền tốn 5 phí
  { id: 'tree', cat: 'public', name: 'Cây xanh', kind: 'tree', size: 1, cost: 15, unlockLevel: 1, wall: '#2d6a4f', roof: '#52b788' }, // Cây trang trí, rẻ
  { id: 'shop', cat: 'biz', name: 'Cửa hàng', kind: 'shop', size: 2, cost: 200, unlockLevel: 2, income: 12, energyUse: 4, wall: '#ffd166', roof: '#ef476f' }, // Cửa hàng 2x2: 12 tiền mỗi lần thu nếu cạnh đường
  { id: 'house_wood', cat: 'home', name: 'Nhà gỗ', kind: 'house', size: 1, cost: 80, unlockLevel: 2, residents: 5, energyUse: 1, wall: '#c08552', roof: '#6f4518' }, // Nhà gỗ: 5 dân
  { id: 'park', cat: 'public', name: 'Công viên', kind: 'park', size: 2, cost: 120, unlockLevel: 2, bonusRadius: 3, bonusResidents: 2, wall: '#95d5b2', roof: '#52b788' }, // Công viên: nhà trong vòng 3 ô chứa thêm 2 dân
  { id: 'fire_station', cat: 'public', name: 'Trạm cứu hoả', kind: 'fire', size: 2, cost: 250, unlockLevel: 2, energyUse: 2, upkeep: 3, protectRadius: 10, wall: '#d62828', roof: '#f8f9fa' }, // Trạm cứu hoả: tự dập lửa trong vòng 10 ô
  { id: 'house_red', cat: 'home', name: 'Nhà đỏ', kind: 'house', size: 1, cost: 120, unlockLevel: 3, residents: 6, energyUse: 1, wall: '#f4e1c1', roof: '#c8553d' }, // Nhà đỏ: 6 dân
  { id: 'solar', cat: 'power', name: 'Điện mặt trời', kind: 'solar', size: 2, cost: 350, unlockLevel: 3, energyMake: 15, wall: '#dee2e6', roof: '#1d3557' }, // Điện mặt trời: 15 điện, không tốn phí
  { id: 'apartment', cat: 'home', name: 'Chung cư', kind: 'apartment', size: 1, cost: 300, unlockLevel: 4, residents: 12, energyUse: 3, wall: '#e9e4de', roof: '#6c757d', floors: 4 }, // Chung cư 4 tầng: 12 dân
  { id: 'school', cat: 'public', name: 'Trường học', kind: 'school', size: 2, cost: 400, unlockLevel: 4, energyUse: 3, upkeep: 4, bonusRadius: 6, bonusResidents: 2, wall: '#ffe066', roof: '#e76f51' }, // Trường học: nhà trong vòng 6 ô chứa thêm 2 dân
  { id: 'market', cat: 'biz', name: 'Siêu thị', kind: 'shop', size: 2, cost: 500, unlockLevel: 5, income: 30, energyUse: 8, wall: '#a8dadc', roof: '#1d3557' }, // Siêu thị: 30 tiền mỗi lần thu
  { id: 'villa', cat: 'home', name: 'Biệt thự', kind: 'villa', size: 2, cost: 600, unlockLevel: 5, residents: 16, energyUse: 4, wall: '#f8f9fa', roof: '#264653' }, // Biệt thự 2x2: 16 dân
  { id: 'office', cat: 'biz', name: 'Tháp văn phòng', kind: 'office', size: 2, cost: 900, unlockLevel: 5, income: 50, energyUse: 12, wall: '#90e0ef', roof: '#0077b6' }, // Tháp văn phòng: 50 tiền mỗi lần thu
  { id: 'house_orange', cat: 'home', name: 'Nhà cam', kind: 'house', size: 1, cost: 60, unlockLevel: 1, residents: 4, energyUse: 1, wall: '#ffd8a8', roof: '#e8590c' }, // Nhà cam: như nhà xanh, khác màu cho phố thêm vui
  { id: 'cafe', cat: 'biz', name: 'Quán cà phê', kind: 'cafe', size: 1, cost: 90, unlockLevel: 2, income: 5, energyUse: 1, wall: '#f5ebe0', roof: '#7f5539' }, // Quán cà phê 1x1: 5 tiền mỗi lần thu
  { id: 'wind', cat: 'power', name: 'Tua bin gió', kind: 'wind', size: 1, cost: 150, unlockLevel: 2, energyMake: 8, wall: '#f8f9fa', roof: '#ced4da' }, // Tua bin gió 1x1: 8 điện, không tốn phí
  { id: 'townhouse', cat: 'home', name: 'Nhà phố', kind: 'apartment', size: 1, cost: 180, unlockLevel: 3, residents: 8, energyUse: 2, wall: '#ffc9c9', roof: '#495057', floors: 2 }, // Nhà phố 2 tầng: 8 dân
  { id: 'restaurant', cat: 'biz', name: 'Nhà hàng', kind: 'shop', size: 2, cost: 300, unlockLevel: 3, income: 18, energyUse: 5, wall: '#fff3bf', roof: '#2b8a3e' }, // Nhà hàng 2x2: 18 tiền mỗi lần thu
  { id: 'police', cat: 'public', name: 'Đồn công an', kind: 'police', size: 2, cost: 300, unlockLevel: 3, energyUse: 2, upkeep: 4, bonusRadius: 6, bonusResidents: 1, wall: '#dbe4ff', roof: '#1c3d8f' }, // Đồn công an: khu yên ổn, nhà trong vòng 6 ô chứa thêm 1 dân
  { id: 'water_tower', cat: 'public', name: 'Tháp nước', kind: 'water', size: 1, cost: 200, unlockLevel: 3, upkeep: 2, bonusRadius: 5, bonusResidents: 1, wall: '#74c0fc', roof: '#495057' }, // Tháp nước: nhà trong vòng 5 ô chứa thêm 1 dân
  { id: 'factory', cat: 'biz', name: 'Nhà máy', kind: 'factory', size: 3, cost: 700, unlockLevel: 3, income: 40, energyUse: 10, bonusRadius: 3, bonusResidents: -2, wall: '#ced4da', roof: '#868e96' }, // Nhà máy 3x3: thu 40 tiền nhưng ồn, nhà trong vòng 3 ô bớt 2 dân
  { id: 'pagoda', cat: 'public', name: 'Chùa', kind: 'pagoda', size: 2, cost: 450, unlockLevel: 4, bonusRadius: 6, bonusResidents: 2, wall: '#ffe8cc', roof: '#c92a2a' }, // Chùa 2x2: nhà trong vòng 6 ô chứa thêm 2 dân
  { id: 'hospital', cat: 'public', name: 'Bệnh viện', kind: 'hospital', size: 3, cost: 900, unlockLevel: 4, energyUse: 6, upkeep: 8, bonusRadius: 9, bonusResidents: 3, wall: '#f8f9fa', roof: '#e03131' }, // Bệnh viện 3x3: nhà trong vòng 9 ô chứa thêm 3 dân
  { id: 'tower', cat: 'home', name: 'Cao ốc', kind: 'apartment', size: 1, cost: 700, unlockLevel: 6, residents: 24, energyUse: 6, wall: '#c5f6fa', roof: '#0b7285', floors: 8 }, // Cao ốc 8 tầng mở ở cấp 6: 24 dân
  { id: 'mall', cat: 'biz', name: 'Trung tâm thương mại', kind: 'mall', size: 3, cost: 1500, unlockLevel: 6, income: 80, energyUse: 20, wall: '#e5dbff', roof: '#5f3dc4' }, // Trung tâm thương mại 3x3: 80 tiền mỗi lần thu
  { id: 'nuclear', cat: 'power', name: 'Điện hạt nhân', kind: 'nuclear', size: 3, cost: 2500, unlockLevel: 7, energyMake: 150, upkeep: 20, wall: '#e9ecef', roof: '#fab005' }, // Nhà máy điện hạt nhân mở ở cấp 7: 150 điện
  { id: 'stadium', cat: 'public', name: 'Sân vận động', kind: 'stadium', size: 3, cost: 2000, unlockLevel: 7, energyUse: 10, upkeep: 15, bonusRadius: 14, bonusResidents: 4, wall: '#dee2e6', roof: '#1971c2' }, // Sân vận động 3x3: nhà trong vòng 14 ô chứa thêm 4 dân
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
  { text: 'Lên cấp 5', type: 'level', target: 5, reward: 1500 }, // Nhiệm vụ 16
  { text: 'Mở 2 Quán cà phê', type: 'build', id: 'cafe', target: 2, reward: 200 }, // Nhiệm vụ 17
  { text: 'Dựng 3 Tua bin gió', type: 'build', id: 'wind', target: 3, reward: 300 }, // Nhiệm vụ 18
  { text: 'Xây 1 Đồn công an', type: 'build', id: 'police', target: 1, reward: 300 }, // Nhiệm vụ 19
  { text: 'Xây Tháp nước', type: 'build', id: 'water_tower', target: 1, reward: 250 }, // Nhiệm vụ 20
  { text: 'Làm 80 ô đường', type: 'roads', target: 80, reward: 500 }, // Nhiệm vụ 21
  { text: 'Thu 100 tiền trong 1 lần', type: 'income', target: 100, reward: 600 }, // Nhiệm vụ 22
  { text: 'Xây 1 Nhà máy', type: 'build', id: 'factory', target: 1, reward: 500 }, // Nhiệm vụ 23
  { text: 'Có 40 công trình', type: 'buildings', target: 40, reward: 600 }, // Nhiệm vụ 24
  { text: 'Xây Chùa', type: 'build', id: 'pagoda', target: 1, reward: 500 }, // Nhiệm vụ 25
  { text: 'Xây Bệnh viện', type: 'build', id: 'hospital', target: 1, reward: 800 }, // Nhiệm vụ 26
  { text: 'Sở hữu 4 mảnh đất', type: 'plots', target: 4, reward: 1500 }, // Nhiệm vụ 27
  { text: 'Dập 5 đám cháy', type: 'firesOut', target: 5, reward: 800 }, // Nhiệm vụ 28
  { text: 'Đạt 300 dân', type: 'pop', target: 300, reward: 1500 }, // Nhiệm vụ 29
  { text: 'Lên cấp 6', type: 'level', target: 6, reward: 2000 }, // Nhiệm vụ 30
  { text: 'Xây 2 Cao ốc', type: 'build', id: 'tower', target: 2, reward: 1200 }, // Nhiệm vụ 31
  { text: 'Xây Trung tâm thương mại', type: 'build', id: 'mall', target: 1, reward: 1500 }, // Nhiệm vụ 32
  { text: 'Thu 300 tiền trong 1 lần', type: 'income', target: 300, reward: 2000 }, // Nhiệm vụ 33
  { text: 'Lên cấp 7', type: 'level', target: 7, reward: 3000 }, // Nhiệm vụ 34
  { text: 'Xây Điện hạt nhân', type: 'build', id: 'nuclear', target: 1, reward: 2500 }, // Nhiệm vụ 35
  { text: 'Xây Sân vận động', type: 'build', id: 'stadium', target: 1, reward: 5000 }, // Nhiệm vụ 36 (cuối)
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
