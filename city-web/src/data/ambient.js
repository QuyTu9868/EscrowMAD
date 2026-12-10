// File dữ liệu: số liệu cho cảnh sống động (thời tiết, mùa, thú, chim, thuyền, tàu, máy bay). Muốn chỉnh nhiều hay ít chỉ cần đổi số ở đây
import { DAY_LENGTH } from './buildings.js'; // Độ dài 1 ngày trong game (giây)

export const SEASON_LENGTH = DAY_LENGTH * 4; // Mỗi mùa dài 4 ngày trong game (40 phút thật). Mùa tính theo đồng hồ thật nên mở lại game vẫn đúng mùa
export const SEASONS = [ // 4 mùa: tên, màu lá, tỉ lệ thời tiết (trời quang, mưa, sương mù, tuyết)
  { name: 'Mùa xuân', leaf: '#f4a6c8', leaf2: '#ffd1e3', leafAmt: 0.9, leafCut: 0.62, weather: { clear: 5, rain: 3, fog: 2, snow: 0 } }, // Xuân: vài cây nở hoa hồng, hay mưa phùn và sương
  { name: 'Mùa hè', leaf: '#4f9a3f', leaf2: '#4f9a3f', leafAmt: 0, leafCut: 1, weather: { clear: 7, rain: 2, fog: 1, snow: 0 } }, // Hè: lá xanh, chủ yếu trời quang, thỉnh thoảng mưa rào
  { name: 'Mùa thu', leaf: '#e08a2c', leaf2: '#c0392b', leafAmt: 0.95, leafCut: 0.12, weather: { clear: 4, rain: 3, fog: 3, snow: 0 } }, // Thu: lá cam đỏ, nhiều sương mù
  { name: 'Mùa đông', leaf: '#9c8a6a', leaf2: '#b5a588', leafAmt: 0.75, leafCut: 0, weather: { clear: 4, rain: 0, fog: 1, snow: 5 } }, // Đông: cây trụi lá nâu, hay có tuyết rơi
]; // Hết danh sách mùa
export const WEATHER = { minGap: 150, maxGap: 300, fade: 8, snowBuild: 40, snowMelt: 90 }; // Thời tiết đổi sau 150..300 giây, chuyển dần trong 8 giây, tuyết phủ kín sau 40 giây rơi, tan hết sau 90 giây
export const WEATHER_TEXT = { clear: 'Trời quang', rain: 'Trời đổ mưa', fog: 'Sương mù kéo tới', snow: 'Tuyết bắt đầu rơi' }; // Câu báo khi thời tiết đổi

export const AMBIENT = { // Số lượng và tốc độ các thứ chuyển động
  clouds: 16, cloudSpeed: 1.5, // Số đám mây, tốc độ trôi
  flocks: 3, birdsPerFlock: 7, // Số đàn chim, số chim mỗi đàn
  deer: 14, // Số con hươu trong rừng
  homeTrips: 6, tripGap: 3, tripAway: [20, 45], tripSpeed: 0.5, // Xe nhà dân: tối đa 6 xe cùng đi, 3 giây xét cho 1 xe đi, đi vắng 20-45 giây, tốc độ lùi ra và chạy vào (ô/giây)
  riverBoats: 3, lakeBoats: 3, // Thuyền trên sông và trên hồ
  trainGap: [45, 90], trainSpeed: 7, trainCars: 4, // Tàu chạy cách nhau 45..90 giây, tốc độ, số toa khách
  balloons: 2, // Số khinh khí cầu
  smokeMax: 240, dropMax: 400, flakeMax: 700, // Giới hạn số cục khói, giọt nước phun, bông tuyết (giữ máy mát)
  fountains: 10, cafes: 8, parksWithKids: 6, // Tối đa số công viên có đài phun nước chạy, quán có khách ngồi, công viên có trẻ con chơi
}; // Hết số liệu
