// File dữ liệu: công trình, nhiệm vụ, thảm hoạ và số liệu cân bằng game. Muốn thêm kiểu nhà mới chỉ cần thêm 1 dòng vào BUILDINGS

export const START_MONEY = 800; // Vàng lúc bắt đầu ván mới
export const ROAD_COST = 10; // Giá 1 ô đường
export const PLOT_BASE_PRICE = 1500; // Giá mảnh đất 20x20 đầu tiên mua thêm, mảnh sau đắt hơn theo số mảnh đã có
export const GROW_EVERY = 3; // Cứ 3 giây mỗi nhà đã nối cao tốc thì thêm 1 dân (tới khi đầy)
export const SELL_REFUND = 0.5; // Bán công trình được lại 50% tổng số vàng đã bỏ ra (giá mua + nâng cấp)
export const LEVELS = [0, 20, 60, 150, 300, 500, 800]; // Số dân cần để thành phố lên cấp: cấp 2 cần 20, cấp 3 cần 60, ..., cấp 7 cần 800
export const CATEGORIES = [['home', 'Nhà ở'], ['biz', 'Kinh doanh'], ['power', 'Điện'], ['public', 'Công cộng']]; // Các nhóm công trình trên thanh công cụ: [mã, tên hiện ra]

export const UPGRADE = { // Nâng cấp: chỉ tăng sản lượng (vàng hoặc điện), không đổi kích cỡ
  maxLv: 5, // Cao nhất Lv5
  mult: [1, 1.6, 2.4, 3.4, 4.6], // Sản lượng nhân theo Lv1..Lv5
  costRate: 0.75, // Giá nâng từ Lv n lên n+1 = giá mua x 0,75 x n
}; // Hết số liệu nâng cấp

// gold: số vàng sinh ra mỗi giờ ở Lv1 (nhà ở thì theo tỉ lệ dân đang ở), fill: số phút để kho đầy (đầy thì ngừng sinh)
export const BUILDINGS = [ // Danh sách công trình, trong mỗi nhóm xếp từ nhỏ/rẻ tới to/đắt
  { id: 'house_blue', cat: 'home', name: 'Nhà xanh', kind: 'house', size: 1, cost: 50, unlockLevel: 1, residents: 4, energyUse: 1, gold: 120, fill: 20, wall: '#8ec5ff', roof: '#3d5a80' }, // Nhà nhỏ 1x1: 4 dân, 120 vàng/giờ, đầy sau 20 phút
  { id: 'house_orange', cat: 'home', name: 'Nhà cam', kind: 'house', size: 1, cost: 60, unlockLevel: 1, residents: 4, energyUse: 1, gold: 140, fill: 20, wall: '#ffd8a8', roof: '#e8590c' }, // Nhà cam 1x1
  { id: 'house_wood', cat: 'home', name: 'Nhà gỗ', kind: 'house', size: 1, cost: 90, unlockLevel: 2, residents: 5, energyUse: 1, gold: 180, fill: 30, wall: '#c08552', roof: '#6f4518' }, // Nhà gỗ 1x1: 5 dân
  { id: 'house_red', cat: 'home', name: 'Nhà đỏ', kind: 'house', size: 2, cost: 260, unlockLevel: 3, residents: 10, energyUse: 2, gold: 420, fill: 45, wall: '#f4e1c1', roof: '#c8553d' }, // Nhà đỏ 2x2: 10 dân
  { id: 'townhouse', cat: 'home', name: 'Nhà phố', kind: 'apartment', size: 2, cost: 320, unlockLevel: 3, residents: 12, energyUse: 2, gold: 500, fill: 45, wall: '#ffc9c9', roof: '#495057', floors: 3 }, // Nhà phố 2x2 3 tầng: 12 dân
  { id: 'villa', cat: 'home', name: 'Biệt thự', kind: 'villa', size: 2, cost: 600, unlockLevel: 4, residents: 16, energyUse: 4, gold: 800, fill: 60, wall: '#f8f9fa', roof: '#264653' }, // Biệt thự 2x2: 16 dân
  { id: 'apartment', cat: 'home', name: 'Chung cư', kind: 'apartment', size: 3, cost: 1200, unlockLevel: 5, residents: 36, energyUse: 6, gold: 1600, fill: 90, wall: '#e9e4de', roof: '#6c757d', floors: 6 }, // Chung cư 3x3 6 tầng: 36 dân
  { id: 'tower', cat: 'home', name: 'Cao ốc', kind: 'apartment', size: 4, cost: 2500, unlockLevel: 6, residents: 80, energyUse: 12, gold: 3500, fill: 120, wall: '#c5f6fa', roof: '#0b7285', floors: 12 }, // Cao ốc 4x4 12 tầng: 80 dân

  { id: 'cafe', cat: 'biz', name: 'Quán cà phê', kind: 'cafe', size: 1, cost: 120, unlockLevel: 2, energyUse: 1, gold: 300, fill: 15, wall: '#f5ebe0', roof: '#7f5539' }, // Quán cà phê 1x1: 300 vàng/giờ, đầy sau 15 phút
  { id: 'shop', cat: 'biz', name: 'Cửa hàng', kind: 'shop', size: 2, cost: 300, unlockLevel: 2, energyUse: 4, gold: 700, fill: 30, wall: '#ffd166', roof: '#ef476f' }, // Cửa hàng 2x2
  { id: 'restaurant', cat: 'biz', name: 'Nhà hàng', kind: 'shop', size: 2, cost: 450, unlockLevel: 3, energyUse: 5, gold: 1000, fill: 45, wall: '#fff3bf', roof: '#2b8a3e' }, // Nhà hàng 2x2
  { id: 'factory', cat: 'biz', name: 'Nhà máy', kind: 'factory', size: 3, cost: 800, unlockLevel: 3, energyUse: 10, gold: 1800, fill: 60, bonusRadius: 3, bonusResidents: -2, wall: '#ced4da', roof: '#868e96' }, // Nhà máy 3x3 (giữ cỡ): nhiều vàng nhưng ồn, nhà trong vòng 3 ô bớt 2 dân
  { id: 'market', cat: 'biz', name: 'Siêu thị', kind: 'shop', size: 3, cost: 1000, unlockLevel: 4, energyUse: 8, gold: 2000, fill: 90, wall: '#a8dadc', roof: '#1d3557' }, // Siêu thị 3x3
  { id: 'office', cat: 'biz', name: 'Tháp văn phòng', kind: 'office', size: 3, cost: 1800, unlockLevel: 5, energyUse: 12, gold: 3200, fill: 120, wall: '#90e0ef', roof: '#0077b6' }, // Tháp văn phòng 3x3
  { id: 'mall', cat: 'biz', name: 'Trung tâm thương mại', kind: 'mall', size: 4, cost: 3500, unlockLevel: 6, energyUse: 20, gold: 6000, fill: 180, wall: '#e5dbff', roof: '#5f3dc4' }, // Trung tâm thương mại 4x4: đầy sau 3 giờ

  { id: 'wind', cat: 'power', name: 'Tua bin gió', kind: 'wind', size: 1, cost: 150, unlockLevel: 2, energyMake: 8, wall: '#f8f9fa', roof: '#ced4da' }, // Tua bin gió 1x1 (giữ cỡ): 8 điện
  { id: 'solar', cat: 'power', name: 'Điện mặt trời', kind: 'solar', size: 2, cost: 350, unlockLevel: 3, energyMake: 15, wall: '#dee2e6', roof: '#1d3557' }, // Điện mặt trời 2x2 (giữ cỡ): 15 điện
  { id: 'power_plant', cat: 'power', name: 'Nhà máy điện', kind: 'power', size: 3, cost: 300, unlockLevel: 1, energyMake: 40, wall: '#adb5bd', roof: '#495057' }, // Nhà máy điện 3x3 (giữ cỡ): 40 điện
  { id: 'nuclear', cat: 'power', name: 'Điện hạt nhân', kind: 'nuclear', size: 3, cost: 3000, unlockLevel: 7, energyMake: 150, wall: '#e9ecef', roof: '#fab005' }, // Điện hạt nhân 3x3 (giữ cỡ): 150 điện

  { id: 'tree', cat: 'public', name: 'Cây xanh', kind: 'tree', size: 1, cost: 15, unlockLevel: 1, wall: '#2d6a4f', roof: '#52b788' }, // Cây trang trí, rẻ
  { id: 'water_tower', cat: 'public', name: 'Tháp nước', kind: 'water', size: 1, cost: 200, unlockLevel: 3, bonusRadius: 5, bonusResidents: 1, wall: '#74c0fc', roof: '#495057' }, // Tháp nước 1x1: nhà trong vòng 5 ô thêm 1 dân
  { id: 'park', cat: 'public', name: 'Công viên', kind: 'park', size: 2, cost: 150, unlockLevel: 2, bonusRadius: 3, bonusResidents: 2, wall: '#95d5b2', roof: '#52b788' }, // Công viên 2x2: nhà trong vòng 3 ô thêm 2 dân
  { id: 'fire_station', cat: 'public', name: 'Trạm cứu hoả', kind: 'fire', size: 2, cost: 300, unlockLevel: 2, energyUse: 2, protectRadius: 10, wall: '#d62828', roof: '#f8f9fa' }, // Trạm cứu hoả 2x2: tự dập lửa trong vòng 10 ô
  { id: 'police', cat: 'public', name: 'Đồn công an', kind: 'police', size: 2, cost: 350, unlockLevel: 3, energyUse: 2, bonusRadius: 6, bonusResidents: 1, wall: '#dbe4ff', roof: '#1c3d8f' }, // Đồn công an 2x2: nhà trong vòng 6 ô thêm 1 dân
  { id: 'school', cat: 'public', name: 'Trường học', kind: 'school', size: 3, cost: 700, unlockLevel: 4, energyUse: 3, bonusRadius: 7, bonusResidents: 3, wall: '#ffe066', roof: '#e76f51' }, // Trường học 3x3: nhà trong vòng 7 ô thêm 3 dân
  { id: 'pagoda', cat: 'public', name: 'Chùa', kind: 'pagoda', size: 3, cost: 600, unlockLevel: 4, bonusRadius: 7, bonusResidents: 2, wall: '#ffe8cc', roof: '#c92a2a' }, // Chùa 3x3: nhà trong vòng 7 ô thêm 2 dân
  { id: 'hospital', cat: 'public', name: 'Bệnh viện', kind: 'hospital', size: 4, cost: 1500, unlockLevel: 5, energyUse: 6, bonusRadius: 10, bonusResidents: 4, wall: '#f8f9fa', roof: '#e03131' }, // Bệnh viện 4x4: nhà trong vòng 10 ô thêm 4 dân
  { id: 'stadium', cat: 'public', name: 'Sân vận động', kind: 'stadium', size: 4, cost: 3000, unlockLevel: 7, energyUse: 10, bonusRadius: 15, bonusResidents: 6, wall: '#dee2e6', roof: '#1971c2' }, // Sân vận động 4x4: nhà trong vòng 15 ô thêm 6 dân
]; // Hết danh sách công trình

export const MISSIONS = [ // Chuỗi nhiệm vụ, làm xong cái này mới hiện cái sau. type là thứ cần đếm, target là con số cần đạt
  { text: 'Làm 10 ô đường nối cao tốc', type: 'roads', target: 10, reward: 100 }, // Nhiệm vụ 1
  { text: 'Xây 3 Nhà xanh nối cao tốc', type: 'build', id: 'house_blue', target: 3, reward: 100 }, // Nhiệm vụ 2
  { text: 'Đạt 10 dân', type: 'pop', target: 10, reward: 150 }, // Nhiệm vụ 3
  { text: 'Chạm 1 nhà để nhận vàng', type: 'collect', target: 1, reward: 100 }, // Nhiệm vụ 4
  { text: 'Xây Nhà máy điện', type: 'build', id: 'power_plant', target: 1, reward: 200 }, // Nhiệm vụ 5
  { text: 'Nâng 1 công trình lên Lv2', type: 'upgrade', target: 2, reward: 150 }, // Nhiệm vụ 6
  { text: 'Lên cấp 2', type: 'level', target: 2, reward: 200 }, // Nhiệm vụ 7
  { text: 'Mở 1 Quán cà phê', type: 'build', id: 'cafe', target: 1, reward: 150 }, // Nhiệm vụ 8
  { text: 'Xây 1 Cửa hàng', type: 'build', id: 'shop', target: 1, reward: 200 }, // Nhiệm vụ 9
  { text: 'Xây Trạm cứu hoả', type: 'build', id: 'fire_station', target: 1, reward: 250 }, // Nhiệm vụ 10
  { text: 'Trồng 5 Cây xanh', type: 'build', id: 'tree', target: 5, reward: 100 }, // Nhiệm vụ 11
  { text: 'Xây 1 Công viên', type: 'build', id: 'park', target: 1, reward: 200 }, // Nhiệm vụ 12
  { text: 'Nhận 300 vàng trong 1 lần chạm', type: 'collect', target: 300, reward: 300 }, // Nhiệm vụ 13
  { text: 'Lên cấp 3', type: 'level', target: 3, reward: 400 }, // Nhiệm vụ 14
  { text: 'Xây 1 Nhà đỏ (2x2)', type: 'build', id: 'house_red', target: 1, reward: 300 }, // Nhiệm vụ 15
  { text: 'Nâng 1 công trình lên Lv3', type: 'upgrade', target: 3, reward: 400 }, // Nhiệm vụ 16
  { text: 'Mua thêm 1 mảnh đất', type: 'plots', target: 2, reward: 600 }, // Nhiệm vụ 17
  { text: 'Dập 1 đám cháy', type: 'firesOut', target: 1, reward: 300 }, // Nhiệm vụ 18
  { text: 'Dựng 3 Tua bin gió', type: 'build', id: 'wind', target: 3, reward: 300 }, // Nhiệm vụ 19
  { text: 'Xây 1 Nhà máy', type: 'build', id: 'factory', target: 1, reward: 600 }, // Nhiệm vụ 20
  { text: 'Làm 80 ô đường nối cao tốc', type: 'roads', target: 80, reward: 500 }, // Nhiệm vụ 21
  { text: 'Lên cấp 4', type: 'level', target: 4, reward: 800 }, // Nhiệm vụ 22
  { text: 'Xây Biệt thự', type: 'build', id: 'villa', target: 1, reward: 600 }, // Nhiệm vụ 23
  { text: 'Xây Trường học', type: 'build', id: 'school', target: 1, reward: 700 }, // Nhiệm vụ 24
  { text: 'Có 5000 vàng', type: 'money', target: 5000, reward: 800 }, // Nhiệm vụ 25
  { text: 'Nâng 1 công trình lên Lv5', type: 'upgrade', target: 5, reward: 1500 }, // Nhiệm vụ 26
  { text: 'Lên cấp 5', type: 'level', target: 5, reward: 1500 }, // Nhiệm vụ 27
  { text: 'Xây Chung cư (3x3)', type: 'build', id: 'apartment', target: 1, reward: 1200 }, // Nhiệm vụ 28
  { text: 'Xây Bệnh viện (4x4)', type: 'build', id: 'hospital', target: 1, reward: 1500 }, // Nhiệm vụ 29
  { text: 'Dập 5 đám cháy', type: 'firesOut', target: 5, reward: 1000 }, // Nhiệm vụ 30
  { text: 'Nhận 2000 vàng trong 1 lần chạm', type: 'collect', target: 2000, reward: 2000 }, // Nhiệm vụ 31
  { text: 'Sở hữu 4 mảnh đất', type: 'plots', target: 4, reward: 2500 }, // Nhiệm vụ 32
  { text: 'Lên cấp 6', type: 'level', target: 6, reward: 3000 }, // Nhiệm vụ 33
  { text: 'Xây Cao ốc (4x4)', type: 'build', id: 'tower', target: 1, reward: 3000 }, // Nhiệm vụ 34
  { text: 'Xây Trung tâm thương mại', type: 'build', id: 'mall', target: 1, reward: 4000 }, // Nhiệm vụ 35
  { text: 'Lên cấp 7', type: 'level', target: 7, reward: 5000 }, // Nhiệm vụ 36
  { text: 'Xây Điện hạt nhân', type: 'build', id: 'nuclear', target: 1, reward: 5000 }, // Nhiệm vụ 37
  { text: 'Xây Sân vận động', type: 'build', id: 'stadium', target: 1, reward: 10000 }, // Nhiệm vụ 38 (cuối)
]; // Hết danh sách nhiệm vụ

export const DISASTER = { // Số liệu thảm hoạ
  minLevel: 2, // Chỉ có thảm hoạ từ cấp 2
  minGap: 180, maxGap: 360, // Giữa 2 thảm hoạ cách nhau 3 tới 6 phút (tính bằng giây, chỉ tính lúc đang mở game)
  fireBurnTime: 20, // Nhà cháy 20 giây không ai dập thì sập
  fireSpreadChance: 0.3, // Khi sập, 30% khả năng lửa lan sang nhà sát bên
  fireStationTime: 4, // Nhà trong vùng trạm cứu hoả được dập sau 4 giây
  extinguishCost: 30, // Tự chạm dập lửa tốn 30 vàng
  stormTime: 25, // Bão kéo dài 25 giây
  stormEnergy: 0.5, // Trong bão, điện tạo ra chỉ còn 50%
  stormIncome: 0.7, // Trong bão, vàng sinh ra chỉ còn 70%
  quakeRoads: [2, 5], // Động đất phá 2 tới 5 ô đường
}; // Hết số liệu thảm hoạ
