// File cấu hình cho Vite (công cụ chạy và đóng gói web)
import { defineConfig } from 'vite'; // Lấy hàm defineConfig để Vite hiểu file cấu hình

export default defineConfig({ // Xuất cấu hình cho Vite dùng
  base: './', // Đường dẫn tương đối, để bản build mở được ở bất kỳ địa chỉ nào (link trang, GitHub Pages)
  build: { assetsInlineLimit: (file) => (file.endsWith('.glb') || file.endsWith('.webp') ? true : undefined) }, // Model .glb và ảnh hiệu ứng .webp nhét thẳng vào file code (trang claude.ai không nhận file .glb riêng)
  server: { host: true, port: 5173 }, // Cho máy khác trong cùng wifi (điện thoại) truy cập, cổng 5173
}); // Kết thúc cấu hình
