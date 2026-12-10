// File dữ liệu: công trình, nhiệm vụ, thảm hoạ và số liệu cân bằng game. Muốn thêm kiểu nhà mới chỉ cần thêm 1 dòng vào BUILDINGS

export const START_MONEY = 1000; // Vàng lúc bắt đầu ván mới
export const ROAD_COST = 10; // Giá 1 ô đường
export const BRIDGE_COST = 40; // Giá 1 ô cầu (làm đường qua ô sông)
export const PLOT_BASE_PRICE = 5000; // Giá mảnh đất 20x20 đầu tiên mua thêm. Mảnh sau đắt hơn theo bình phương: mảnh 2 giá 5000, mảnh 3 giá 20000, mảnh 4 giá 45000...
export const GROW_EVERY = 3; // Cứ 3 giây mỗi nhà đã nối cao tốc thì thêm 1 dân (tới khi đầy)
export const SELL_REFUND = 0.5; // Bán công trình được lại 50% tổng số vàng đã bỏ ra (giá mua + nâng cấp)
export const LEVELS = [0, 30, 100, 300, 700, 1400, 2800, 5000, 8000, 12000, 17000, 24000]; // Số dân cần để thành phố lên cấp: cấp 2 cần 30, cấp 3 cần 100, ..., cấp 7 cần 2800, cấp 12 (cao nhất) cần 24000
export const CATEGORIES = [['home', 'Nhà ở'], ['biz', 'Kinh doanh'], ['power', 'Điện'], ['public', 'Công cộng']]; // Các nhóm công trình trên thanh công cụ: [mã, tên hiện ra]

export const UPKEEP = { // Phí duy trì: trừ thẳng vào túi vàng theo thời gian (kể cả lúc tắt game, tối đa offlineHours giờ)
  rate: { power: 0.06, public: 0.06 }, // Mỗi giờ tốn 6% giá xây với công trình điện và công cộng (nhà ở, kinh doanh không tốn vì đã tự sinh vàng)
  road: 0.5, // Mỗi ô đường tốn nửa vàng mỗi giờ
  offlineHours: 2, // Lúc vắng chỉ tính phí tối đa 2 giờ (đỡ bị trừ sạch sau 1 đêm)
}; // Hết số liệu phí duy trì. Hết vàng thì nhà máy điện và dịch vụ ngừng chạy, không có nợ

export const SERVICES = { fire: 'Trạm cứu hoả', police: 'Đồn công an', school: 'Trường học', health: 'Bệnh viện' }; // Các dịch vụ dân cần và tên hiện ra khi thiếu
export const HOME_NEEDS = { 1: ['fire', 'police'], 2: ['fire', 'police', 'school'], 3: ['fire', 'police', 'school', 'health'], 4: ['fire', 'police', 'school', 'health'] }; // Nhà cỡ 1x1 tới 4x4 cần những dịch vụ nào ở gần (dịch vụ chưa mở khoá thì chưa đòi)
export const HAPPY = { minShare: 0.5 }; // Nhà thiếu hết dịch vụ chỉ giữ được 50% dân; đủ dịch vụ mới nâng cấp được

export const UPGRADE = { // Nâng cấp: chỉ tăng sản lượng (vàng hoặc điện), không đổi kích cỡ
  maxLv: 5, // Cao nhất Lv5
  mult: [1, 1.6, 2.4, 3.4, 4.6], // Sản lượng nhân theo Lv1..Lv5
  costRate: 0.75, // Giá nâng từ Lv n lên n+1 = giá mua x 0,75 x n
}; // Hết số liệu nâng cấp

// gold: số vàng sinh ra mỗi giờ ở Lv1 (nhà ở thì theo tỉ lệ dân đang ở), fill: số phút để kho đầy (đầy thì ngừng sinh)
export const BUILDINGS = [ // Danh sách công trình, trong mỗi nhóm xếp từ nhỏ/rẻ tới to/đắt
  { id: 'house_blue', cat: 'home', name: 'Nhà xanh', kind: 'house', size: 1, cost: 150, unlockLevel: 1, residents: 4, energyUse: 1, gold: 100, fill: 30, wall: '#8ec5ff', roof: '#3d5a80' }, // Nhà xanh 1x1, giá 150, mở ở cấp 1, 4 dân, 100 vàng/giờ, đầy kho sau 30 phút
  { id: 'house_orange', cat: 'home', name: 'Nhà cam', kind: 'house', size: 1, cost: 180, unlockLevel: 1, residents: 4, energyUse: 1, gold: 120, fill: 30, wall: '#ffd8a8', roof: '#e8590c' }, // Nhà cam 1x1, giá 180, mở ở cấp 1, 4 dân, 120 vàng/giờ, đầy kho sau 30 phút
  { id: 'house_wood', cat: 'home', name: 'Nhà gỗ', kind: 'house', size: 1, cost: 300, unlockLevel: 2, residents: 5, energyUse: 1, gold: 180, fill: 45, wall: '#c08552', roof: '#6f4518' }, // Nhà gỗ 1x1, giá 300, mở ở cấp 2, 5 dân, 180 vàng/giờ, đầy kho sau 45 phút
  { id: 'house_red', cat: 'home', name: 'Nhà đỏ', kind: 'house', size: 2, cost: 900, unlockLevel: 3, residents: 14, energyUse: 2, gold: 650, fill: 45, wall: '#f4e1c1', roof: '#c8553d' }, // Nhà đỏ 2x2, giá 900, mở ở cấp 3, 14 dân, 650 vàng/giờ, đầy kho sau 45 phút
  { id: 'townhouse', cat: 'home', name: 'Nhà phố', kind: 'apartment', size: 2, cost: 1100, unlockLevel: 3, residents: 16, energyUse: 2, gold: 780, fill: 45, wall: '#ffc9c9', roof: '#495057', floors: 3 }, // Nhà phố 2x2, giá 1100, mở ở cấp 3, 16 dân, 780 vàng/giờ, đầy kho sau 45 phút
  { id: 'villa', cat: 'home', name: 'Biệt thự', kind: 'villa', size: 2, cost: 2000, unlockLevel: 4, residents: 20, energyUse: 4, gold: 1400, fill: 60, wall: '#f8f9fa', roof: '#264653' }, // Biệt thự 2x2, giá 2000, mở ở cấp 4, 20 dân, 1400 vàng/giờ, đầy kho sau 60 phút
  { id: 'apartment', cat: 'home', name: 'Chung cư', kind: 'apartment', size: 3, cost: 5000, unlockLevel: 5, residents: 50, energyUse: 6, gold: 3800, fill: 90, wall: '#e9e4de', roof: '#6c757d', floors: 6 }, // Chung cư 3x3, giá 5000, mở ở cấp 5, 50 dân, 3800 vàng/giờ, đầy kho sau 90 phút
  { id: 'tower', cat: 'home', name: 'Cao ốc', kind: 'apartment', size: 4, cost: 12000, unlockLevel: 6, residents: 110, energyUse: 12, gold: 10000, fill: 120, wall: '#c5f6fa', roof: '#0b7285', floors: 12 }, // Cao ốc 4x4, giá 12000, mở ở cấp 6, 110 dân, 10000 vàng/giờ, đầy kho sau 120 phút
  { id: 'condo', cat: 'home', name: 'Căn hộ cao cấp', kind: 'condo', size: 4, cost: 30000, unlockLevel: 8, residents: 240, energyUse: 24, gold: 21000, fill: 150, wall: '#f1f3f5', roof: '#343a40' }, // Căn hộ cao cấp 4x4, giá 30000, mở ở cấp 8, 240 dân

  { id: 'cafe', cat: 'biz', name: 'Quán cà phê', kind: 'cafe', size: 1, cost: 400, unlockLevel: 2, energyUse: 1, gold: 300, fill: 20, wall: '#f5ebe0', roof: '#7f5539' }, // Quán cà phê 1x1, giá 400, mở ở cấp 2, 300 vàng/giờ, đầy kho sau 20 phút
  { id: 'shop', cat: 'biz', name: 'Cửa hàng', kind: 'shop', size: 2, cost: 1000, unlockLevel: 2, energyUse: 4, gold: 750, fill: 30, wall: '#ffd166', roof: '#ef476f' }, // Cửa hàng 2x2, giá 1000, mở ở cấp 2, 750 vàng/giờ, đầy kho sau 30 phút
  { id: 'restaurant', cat: 'biz', name: 'Nhà hàng', kind: 'shop', size: 2, cost: 1400, unlockLevel: 3, energyUse: 5, gold: 1100, fill: 45, wall: '#fff3bf', roof: '#2b8a3e' }, // Nhà hàng 2x2, giá 1400, mở ở cấp 3, 1100 vàng/giờ, đầy kho sau 45 phút
  { id: 'factory', cat: 'biz', name: 'Nhà máy', kind: 'factory', size: 3, cost: 2500, unlockLevel: 3, energyUse: 10, gold: 2000, fill: 60, bonusRadius: 3, bonusResidents: -2, wall: '#ced4da', roof: '#868e96' }, // Nhà máy 3x3, giá 2500, mở ở cấp 3, 2000 vàng/giờ, đầy kho sau 60 phút, nhà trong 3 ô bớt 2 dân
  { id: 'market', cat: 'biz', name: 'Siêu thị', kind: 'shop', size: 3, cost: 3500, unlockLevel: 4, energyUse: 8, gold: 2900, fill: 90, wall: '#a8dadc', roof: '#1d3557' }, // Siêu thị 3x3, giá 3500, mở ở cấp 4, 2900 vàng/giờ, đầy kho sau 90 phút
  { id: 'hotel', cat: 'biz', name: 'Khách sạn', kind: 'hotel', size: 3, cost: 4500, unlockLevel: 5, energyUse: 9, gold: 3800, fill: 90, wall: '#f8f0e3', roof: '#9c6644' }, // Khách sạn 3x3, giá 4500, mở ở cấp 5, 3800 vàng/giờ, đầy kho sau 90 phút, bãi đỗ 3 chỗ
  { id: 'office', cat: 'biz', name: 'Tháp văn phòng', kind: 'office', size: 3, cost: 6000, unlockLevel: 5, energyUse: 12, gold: 5200, fill: 120, wall: '#90e0ef', roof: '#0077b6' }, // Tháp văn phòng 3x3, giá 6000, mở ở cấp 5, 5200 vàng/giờ, đầy kho sau 120 phút
  { id: 'mall', cat: 'biz', name: 'Trung tâm thương mại', kind: 'mall', size: 4, cost: 14000, unlockLevel: 6, energyUse: 20, gold: 13000, fill: 180, wall: '#e5dbff', roof: '#5f3dc4' }, // Trung tâm thương mại 4x4, giá 14000, mở ở cấp 6, 13000 vàng/giờ, đầy kho sau 180 phút
  { id: 'bank', cat: 'biz', name: 'Ngân hàng', kind: 'bank', size: 3, cost: 26000, unlockLevel: 9, energyUse: 15, gold: 21000, fill: 120, wall: '#f8f1e4', roof: '#2b3a55' }, // Ngân hàng 3x3, giá 26000, mở ở cấp 9
  { id: 'landmark', cat: 'biz', name: 'Tháp biểu tượng', kind: 'landmark', size: 4, cost: 90000, unlockLevel: 12, energyUse: 40, gold: 70000, fill: 240, wall: '#dee2e6', roof: '#1864ab' }, // Tháp biểu tượng 4x4, giá 90000, mở ở cấp 12 (cấp cuối)

  { id: 'wind', cat: 'power', name: 'Tua bin gió', kind: 'wind', size: 1, cost: 400, unlockLevel: 2, energyMake: 8, wall: '#f8f9fa', roof: '#ced4da' }, // Tua bin gió 1x1, giá 400, mở ở cấp 2, tạo 8 điện
  { id: 'solar', cat: 'power', name: 'Điện mặt trời', kind: 'solar', size: 2, cost: 900, unlockLevel: 3, energyMake: 15, wall: '#dee2e6', roof: '#1d3557' }, // Điện mặt trời 2x2, giá 900, mở ở cấp 3, tạo 15 điện
  { id: 'power_plant', cat: 'power', name: 'Nhà máy điện', kind: 'power', size: 3, cost: 800, unlockLevel: 1, energyMake: 40, bonusRadius: 3, bonusResidents: -2, wall: '#adb5bd', roof: '#495057' }, // Nhà máy điện 3x3, giá 800, mở ở cấp 1, tạo 40 điện
  { id: 'nuclear', cat: 'power', name: 'Điện hạt nhân', kind: 'nuclear', size: 3, cost: 8000, unlockLevel: 7, energyMake: 150, bonusRadius: 4, bonusResidents: -3, wall: '#e9ecef', roof: '#fab005' }, // Điện hạt nhân 3x3, giá 8000, mở ở cấp 7, tạo 150 điện
  { id: 'gas_plant', cat: 'power', name: 'Nhà máy điện khí', kind: 'gas', size: 4, cost: 22000, unlockLevel: 10, energyMake: 320, bonusRadius: 4, bonusResidents: -3, wall: '#e9ecef', roof: '#2f9e44' }, // Nhà máy điện khí 4x4, giá 22000, mở ở cấp 10, 320 điện, làm bớt dân xung quanh

  { id: 'tree', cat: 'public', name: 'Cây xanh', kind: 'tree', size: 1, cost: 15, unlockLevel: 1, wall: '#2d6a4f', roof: '#52b788' }, // Cây xanh 1x1, giá 15, mở ở cấp 1
  { id: 'water_tower', cat: 'public', name: 'Tháp nước', kind: 'water', size: 1, cost: 500, unlockLevel: 3, bonusRadius: 5, bonusResidents: 1, wall: '#74c0fc', roof: '#495057' }, // Tháp nước 1x1, giá 500, mở ở cấp 3, nhà trong 5 ô thêm 1 dân
  { id: 'park', cat: 'public', name: 'Công viên', kind: 'park', size: 2, cost: 400, unlockLevel: 2, bonusRadius: 3, bonusResidents: 2, wall: '#95d5b2', roof: '#52b788' }, // Công viên 2x2, giá 400, mở ở cấp 2, nhà trong 3 ô thêm 2 dân
  { id: 'fire_station', cat: 'public', name: 'Trạm cứu hoả', kind: 'fire', size: 2, cost: 800, unlockLevel: 2, energyUse: 2, protectRadius: 10, serves: 'fire', serveRadius: 10, wall: '#d62828', roof: '#f8f9fa' }, // Trạm cứu hoả 2x2, giá 800, mở ở cấp 2, tự dập lửa trong 10 ô
  { id: 'police', cat: 'public', name: 'Đồn công an', kind: 'police', size: 2, cost: 900, unlockLevel: 3, energyUse: 2, bonusRadius: 6, bonusResidents: 1, serves: 'police', serveRadius: 8, wall: '#dbe4ff', roof: '#1c3d8f' }, // Đồn công an 2x2, giá 900, mở ở cấp 3, nhà trong 6 ô thêm 1 dân
  { id: 'school', cat: 'public', name: 'Trường học', kind: 'school', size: 3, cost: 2000, unlockLevel: 4, energyUse: 3, bonusRadius: 7, bonusResidents: 3, serves: 'school', serveRadius: 9, wall: '#ffe066', roof: '#e76f51' }, // Trường học 3x3, giá 2000, mở ở cấp 4, nhà trong 7 ô thêm 3 dân
  { id: 'pagoda', cat: 'public', name: 'Chùa', kind: 'pagoda', size: 3, cost: 1600, unlockLevel: 4, bonusRadius: 7, bonusResidents: 2, wall: '#ffe8cc', roof: '#c92a2a' }, // Chùa 3x3, giá 1600, mở ở cấp 4, nhà trong 7 ô thêm 2 dân
  { id: 'hospital', cat: 'public', name: 'Bệnh viện', kind: 'hospital', size: 4, cost: 4000, unlockLevel: 5, energyUse: 6, bonusRadius: 10, bonusResidents: 4, serves: 'health', serveRadius: 12, wall: '#f8f9fa', roof: '#e03131' }, // Bệnh viện 4x4, giá 4000, mở ở cấp 5, nhà trong 10 ô thêm 4 dân
  { id: 'university', cat: 'public', name: 'Đại học', kind: 'university', size: 4, cost: 30000, unlockLevel: 11, energyUse: 16, bonusRadius: 16, bonusResidents: 8, serves: 'school', serveRadius: 16, wall: '#c2703d', roof: '#495057' }, // Đại học 4x4, giá 30000, mở ở cấp 11, phục vụ học hành vùng rộng
  { id: 'stadium', cat: 'public', name: 'Sân vận động', kind: 'stadium', size: 4, cost: 8000, unlockLevel: 7, energyUse: 10, bonusRadius: 15, bonusResidents: 6, wall: '#dee2e6', roof: '#1971c2' }, // Sân vận động 4x4, giá 8000, mở ở cấp 7, nhà trong 15 ô thêm 6 dân
]; // Hết danh sách công trình

export const MISSIONS = [ // Chuỗi nhiệm vụ, làm xong cái này mới hiện cái sau. type là thứ cần đếm, target là con số cần đạt
  { text: 'Làm 10 ô đường nối cao tốc', type: 'roads', target: 10, reward: 300 }, // Nhiệm vụ 1
  { text: 'Xây 3 Nhà xanh nối cao tốc', type: 'build', id: 'house_blue', target: 3, reward: 300 }, // Nhiệm vụ 2
  { text: 'Đạt 10 dân', type: 'pop', target: 10, reward: 450 }, // Nhiệm vụ 3
  { text: 'Chạm 1 nhà để nhận vàng', type: 'collect', target: 1, reward: 300 }, // Nhiệm vụ 4
  { text: 'Xây Nhà máy điện', type: 'build', id: 'power_plant', target: 1, reward: 600 }, // Nhiệm vụ 5
  { text: 'Nâng 1 công trình lên Lv2', type: 'upgrade', target: 2, reward: 450 }, // Nhiệm vụ 6
  { text: 'Lên cấp 2', type: 'level', target: 2, reward: 600 }, // Nhiệm vụ 7
  { text: 'Mở 1 Quán cà phê', type: 'build', id: 'cafe', target: 1, reward: 450 }, // Nhiệm vụ 8
  { text: 'Xây 1 Cửa hàng', type: 'build', id: 'shop', target: 1, reward: 600 }, // Nhiệm vụ 9
  { text: 'Xây Trạm cứu hoả', type: 'build', id: 'fire_station', target: 1, reward: 750 }, // Nhiệm vụ 10
  { text: 'Trồng 5 Cây xanh', type: 'build', id: 'tree', target: 5, reward: 300 }, // Nhiệm vụ 11
  { text: 'Xây 1 Công viên', type: 'build', id: 'park', target: 1, reward: 600 }, // Nhiệm vụ 12
  { text: 'Nhận 300 vàng trong 1 lần chạm', type: 'collect', target: 300, reward: 900 }, // Nhiệm vụ 13
  { text: 'Lên cấp 3', type: 'level', target: 3, reward: 1200 }, // Nhiệm vụ 14
  { text: 'Xây 1 Nhà đỏ (2x2)', type: 'build', id: 'house_red', target: 1, reward: 900 }, // Nhiệm vụ 15
  { text: 'Nâng 1 công trình lên Lv3', type: 'upgrade', target: 3, reward: 1200 }, // Nhiệm vụ 16
  { text: 'Mua thêm 1 mảnh đất', type: 'plots', target: 2, reward: 1800 }, // Nhiệm vụ 17
  { text: 'Dập 1 đám cháy', type: 'firesOut', target: 1, reward: 900 }, // Nhiệm vụ 18
  { text: 'Bắt 1 tên trộm', type: 'thieves', target: 1, reward: 900 }, // Nhiệm vụ 19 (minigame Bắt trộm)
  { text: 'Dựng 3 Tua bin gió', type: 'build', id: 'wind', target: 3, reward: 900 }, // Nhiệm vụ 20
  { text: 'Xây 1 Nhà máy', type: 'build', id: 'factory', target: 1, reward: 1800 }, // Nhiệm vụ 20
  { text: 'Làm 80 ô đường nối cao tốc', type: 'roads', target: 80, reward: 1500 }, // Nhiệm vụ 21
  { text: 'Lên cấp 4', type: 'level', target: 4, reward: 2400 }, // Nhiệm vụ 22
  { text: 'Xây Biệt thự', type: 'build', id: 'villa', target: 1, reward: 1800 }, // Nhiệm vụ 23
  { text: 'Xây Trường học', type: 'build', id: 'school', target: 1, reward: 2100 }, // Nhiệm vụ 24
  { text: 'Có 30000 vàng', type: 'money', target: 30000, reward: 2400 }, // Nhiệm vụ 25
  { text: 'Nâng 1 công trình lên Lv5', type: 'upgrade', target: 5, reward: 4500 }, // Nhiệm vụ 26
  { text: 'Lên cấp 5', type: 'level', target: 5, reward: 4500 }, // Nhiệm vụ 27
  { text: 'Xây Chung cư (3x3)', type: 'build', id: 'apartment', target: 1, reward: 3600 }, // Nhiệm vụ 28
  { text: 'Xây Bệnh viện (4x4)', type: 'build', id: 'hospital', target: 1, reward: 4500 }, // Nhiệm vụ 29
  { text: 'Dập 5 đám cháy', type: 'firesOut', target: 5, reward: 3000 }, // Nhiệm vụ 30
  { text: 'Nhận 2000 vàng trong 1 lần chạm', type: 'collect', target: 2000, reward: 6000 }, // Nhiệm vụ 31
  { text: 'Sở hữu 4 mảnh đất', type: 'plots', target: 4, reward: 7500 }, // Nhiệm vụ 32
  { text: 'Lên cấp 6', type: 'level', target: 6, reward: 9000 }, // Nhiệm vụ 33
  { text: 'Xây Cao ốc (4x4)', type: 'build', id: 'tower', target: 1, reward: 9000 }, // Nhiệm vụ 34
  { text: 'Xây Trung tâm thương mại', type: 'build', id: 'mall', target: 1, reward: 12000 }, // Nhiệm vụ 35
  { text: 'Lên cấp 7', type: 'level', target: 7, reward: 15000 }, // Nhiệm vụ 36
  { text: 'Xây Điện hạt nhân', type: 'build', id: 'nuclear', target: 1, reward: 15000 }, // Nhiệm vụ 37
  { text: 'Xây Sân vận động', type: 'build', id: 'stadium', target: 1, reward: 30000 }, // Nhiệm vụ 38
  { text: 'Dân hài lòng 80%', type: 'happy', target: 80, reward: 12000 }, // Nhiệm vụ 39
  { text: 'Lên cấp 8', type: 'level', target: 8, reward: 20000 }, // Nhiệm vụ 40
  { text: 'Xây Căn hộ cao cấp (4x4)', type: 'build', id: 'condo', target: 1, reward: 20000 }, // Nhiệm vụ 41
  { text: 'Lên cấp 9', type: 'level', target: 9, reward: 25000 }, // Nhiệm vụ 42
  { text: 'Xây Ngân hàng', type: 'build', id: 'bank', target: 1, reward: 22000 }, // Nhiệm vụ 43
  { text: 'Lên cấp 10', type: 'level', target: 10, reward: 30000 }, // Nhiệm vụ 44
  { text: 'Xây Nhà máy điện khí', type: 'build', id: 'gas_plant', target: 1, reward: 20000 }, // Nhiệm vụ 45
  { text: 'Lên cấp 11', type: 'level', target: 11, reward: 40000 }, // Nhiệm vụ 46
  { text: 'Xây Đại học', type: 'build', id: 'university', target: 1, reward: 30000 }, // Nhiệm vụ 47
  { text: 'Dân hài lòng 95%', type: 'happy', target: 95, reward: 40000 }, // Nhiệm vụ 48
  { text: 'Lên cấp 12', type: 'level', target: 12, reward: 60000 }, // Nhiệm vụ 49
  { text: 'Xây Tháp biểu tượng', type: 'build', id: 'landmark', target: 1, reward: 90000 }, // Nhiệm vụ 50 (cuối)
]; // Hết danh sách nhiệm vụ

export const DISASTER = { // Số liệu thảm hoạ
  minLevel: 2, // Chỉ có thảm hoạ từ cấp 2
  minGap: 180, maxGap: 360, // Giữa 2 thảm hoạ cách nhau 3 tới 6 phút (tính bằng giây, chỉ tính lúc đang mở game)
  fireBurnTime: 20, // Nhà cháy 20 giây không ai dập thì sập
  fireSpreadChance: 0.3, // Khi sập, 30% khả năng lửa lan sang nhà sát bên
  fireStationTime: 4, // Nhà trong vùng trạm cứu hoả được dập sau 4 giây
  extinguishCost: 50, // Tự chạm dập lửa tốn 30 vàng
  stormTime: 25, // Bão kéo dài 25 giây
  stormEnergy: 0.5, // Trong bão, điện tạo ra chỉ còn 50%
  stormIncome: 0.7, // Trong bão, vàng sinh ra chỉ còn 70%
  quakeRoads: [2, 5], // Động đất phá 2 tới 5 ô đường
  perLevel: 0.12, // Mỗi cấp trên cấp 2, thảm hoạ đến dày hơn 12% (cấp 12 dày gấp 2,2 lần)
  spreadPerLevel: 0.04, // Mỗi cấp, khả năng lửa lan tăng thêm 4%
  quakePerLevel: 0.5, // Mỗi cấp, động đất phá thêm 0,5 ô đường
  stormPerLevel: 3, // Mỗi cấp, bão dài thêm 3 giây
  unprotectedWeight: 3, // Nhà ngoài vùng Trạm cứu hoả dễ bị chọn để cháy gấp 3 lần
}; // Hết số liệu thảm hoạ

export const THIEF = { // Minigame Bắt trộm: thỉnh thoảng có trộm chạy trên đường, chạm trúng thì được thưởng, để thoát thì mất ít vàng
  minLevel: 2, // Từ cấp 2 mới có trộm
  minRoads: 6, // Cần ít nhất 6 ô đường nối cao tốc
  minGap: 240, maxGap: 480, // 4 tới 8 phút có 1 tên (chỉ tính lúc đang mở game)
  escapeTime: 25, // Có 25 giây để bắt, quá thì trộm thoát
  speed: 1.3, // Tốc độ chạy (ô mỗi giây), nhanh gấp 3 người thường
  reward: 100, rewardPerLevel: 60, // Thưởng = 100 + 60 x cấp thành phố
  stealRate: 0.05, stealMax: 500, // Trộm thoát thì lấy 5% số vàng, tối đa 500
}; // Hết số liệu trộm

export const DAILY = { // Nhiệm vụ hằng ngày: mỗi ngày (theo lịch máy) 3 nhiệm vụ mới, làm xong tự nhận thưởng
  count: 3, // Số nhiệm vụ mỗi ngày
  pool: [ // Các kiểu nhiệm vụ có thể ra. n = số cần đạt ở cấp 1, tăng theo cấp; gold = thưởng ở cấp 1, tăng theo cấp
    { type: 'collectSum', text: 'Nhận tổng {n} vàng', n: 300, perLevel: 400, gold: 150 }, // Nhận vàng từ công trình
    { type: 'buildCount', text: 'Xây {n} công trình', n: 3, perLevel: 1, gold: 120 }, // Đặt công trình mới
    { type: 'upgradeCount', text: 'Nâng cấp {n} lần', n: 2, perLevel: 1, gold: 150 }, // Bấm Nâng Lv
    { type: 'roadCount', text: 'Làm {n} ô đường', n: 10, perLevel: 5, gold: 80 }, // Làm đường
    { type: 'collectTaps', text: 'Chạm nhận vàng {n} lần', n: 10, perLevel: 5, gold: 100 }, // Số lần chạm nhận
    { type: 'thieves', text: 'Bắt {n} tên trộm', n: 1, perLevel: 0, gold: 250, minLevel: 2 }, // Minigame Bắt trộm
  ], // Hết danh sách kiểu
  rewardPerLevel: 0.6, // Thưởng nhân thêm 60% mỗi cấp thành phố
}; // Hết số liệu nhiệm vụ hằng ngày

export const SECOND_CITY = { level: 5, cost: 10000 }; // Mở thành phố thứ hai: thành phố đang chơi phải đạt cấp 5 và trả 10000 vàng
export const DAY_LENGTH = 600; // 1 ngày đêm trong game dài 600 giây (10 phút)
