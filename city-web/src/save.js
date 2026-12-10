// Lưu và tải game bằng localStorage (bộ nhớ nhỏ của trình duyệt trên chính máy đang chơi)
import { newCityData } from './state.js'; // Hàm tạo dữ liệu thành phố mới

const SAVE_KEY = 'thanh-pho-nho-save'; // Tên ngăn lưu trong trình duyệt

export function newSave() { // Tạo bản save mới
  return { version: 1, currentCity: 'city1', cities: { city1: newCityData('Thành phố 1') } }; // Có lớp cities để sau này thêm thành phố thứ hai
} // Hết tạo save mới

export function loadSave() { // Đọc save cũ, lỗi hoặc không có thì trả null
  try { // Thử đọc, vì có trình duyệt chặn bộ nhớ
    const s = JSON.parse(localStorage.getItem(SAVE_KEY)); // Đọc chuỗi và đổi về object
    return s && s.cities && s.cities[s.currentCity] ? s : null; // Đúng cấu trúc thì dùng, sai thì bỏ
  } catch { return null; } // Lỗi thì coi như chưa có save
} // Hết đọc save

export function writeSave(save) { // Ghi save, trả về true nếu thành công
  try { save.savedAt = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(save)); return true; } // Ghi thời điểm lưu rồi ghi vào trình duyệt
  catch { return false; } // Bị chặn hoặc đầy bộ nhớ thì báo thất bại
} // Hết ghi save
