// Xuất danh sách khối của mọi model dựng bằng code ra file JSON, để Blender dựng lại cho đẹp
// Chạy: node blender/dump.mjs   (kết quả: blender/parts.json)
import { writeFileSync } from 'node:fs'; // Ghi file
import * as THREE from 'three'; // Thư viện 3D (để đổi màu)

const out = {}; // Kết quả: tên model -> danh sách khối
globalThis.__dumpParts = (name, parts) => { // Hàm bake trong models.js gọi vào đây mỗi khi dựng 1 model
  out[name] = parts.map((g) => { // Mỗi khối
    const p = g.attributes.position, c = g.attributes.color, gl = g.attributes.glow; // Toạ độ đỉnh, màu, cờ sáng
    const color = '#' + new THREE.Color().setRGB(c.getX(0), c.getY(0), c.getZ(0)).getHexString(); // Màu của khối (lấy ở đỉnh đầu, đổi về mã web)
    return { color, glow: gl ? gl.getX(0) : 0, pos: Array.from(p.array, (v) => +v.toFixed(5)), idx: g.index ? Array.from(g.index.array) : null }; // Màu, cờ sáng, toạ độ, thứ tự nối đỉnh
  }); // Hết khối
}; // Hết hàm ghi

const M = await import('../src/models.js'); // Nạp file dựng model của game
const { BUILDINGS } = await import('../src/data/buildings.js'); // Danh sách công trình
for (const def of BUILDINGS) { M.makeBuildingMesh(def); if (M.HOME_CARS[def.id]) M.makeBuildingMesh(def, true); } // Mọi công trình, nhà có xe thì thêm bản không có xe
for (const [, , color] of Object.values(M.HOME_CARS)) M.makeHomeCar(color); // Xe riêng của nhà dân
for (let i = 0; i < M.CAR_KINDS; i++) M.makeCar(i); // Các mẫu xe chạy đường
for (let i = 0; i < M.BOAT_KINDS; i++) M.makeBoat(i); // Thuyền
M.makeWake(); M.makeTrainCar(true); M.makeTrainCar(false); M.makeHelicopter(); M.makeBalloon(['#e63946']); // Vệt nước, đầu máy, toa tàu, trực thăng, giỏ khinh khí cầu
M.makeDeer(true); M.makeDeer(false); M.makeBird(); // Hươu đực, hươu cái, chim
writeFileSync(new URL('./parts.json', import.meta.url), JSON.stringify(out)); // Ghi file
console.log(Object.keys(out).length, 'model:', Object.keys(out).join(' ')); // Báo số model đã xuất
