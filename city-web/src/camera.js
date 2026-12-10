// Điều khiển camera: 1 ngón kéo để di chuyển, 2 ngón chụm để zoom, chuột kéo và lăn chuột trên PC, chạm nhẹ để chọn ô
import * as THREE from 'three'; // Thư viện vẽ 3D

const PITCH = THREE.MathUtils.degToRad(52); // Góc nghiêng camera 52 độ so với mặt đất: nhìn chéo xuống, thấy được mặt tiền
const YAW = THREE.MathUtils.degToRad(45); // Xoay camera 45 độ để nhìn chéo kiểu isometric
const MIN_D = 6, MAX_D = 150; // Giới hạn zoom: gần nhất 6, xa nhất 150 đơn vị (đủ xa để ngắm núi rừng quanh thành phố)
const TAP_MOVE = 10, TAP_TIME = 600; // Chạm được tính là "chạm nhẹ" nếu di dưới 10 điểm ảnh và nhấc tay trong 0,6 giây

export function createCameraControls(camera, dom, getBounds, onTap) { // Tạo bộ điều khiển camera
  const target = new THREE.Vector3(); // Điểm trên mặt đất mà camera đang nhìn vào
  let distance = 24; // Khoảng cách camera tới điểm nhìn (zoom)
  const pointers = new Map(); // Các ngón tay (hoặc chuột) đang chạm, theo mã từng ngón
  let down = null, multi = false, pinchStart = 0, distStart = 0; // Thông tin lần chạm đầu, đã dùng 2 ngón chưa, khoảng cách 2 ngón lúc bắt đầu
  const raycaster = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2(); // Tia dò, mặt đất phẳng, toạ độ màn hình chuẩn hoá

  function groundAt(cx, cy) { // Tìm điểm trên mặt đất nằm dưới vị trí (cx, cy) trên màn hình
    const r = dom.getBoundingClientRect(); // Vị trí và kích thước khung vẽ
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); // Đổi ra hệ -1..1 mà Three.js dùng
    raycaster.setFromCamera(ndc, camera); // Bắn tia từ camera qua điểm đó
    return raycaster.ray.intersectPlane(ground, new THREE.Vector3()); // Chỗ tia chạm mặt đất (null nếu không chạm)
  } // Hết hàm dò mặt đất

  function apply() { // Đặt lại vị trí camera theo điểm nhìn và khoảng cách
    const b = getBounds(); // Khung đất đã mua
    target.x = THREE.MathUtils.clamp(target.x, b.minX, b.maxX); target.z = THREE.MathUtils.clamp(target.z, b.minZ, b.maxZ); // Không cho điểm nhìn ra khỏi đất của mình
    distance = THREE.MathUtils.clamp(distance, MIN_D, MAX_D); // Giữ zoom trong giới hạn
    const flat = distance * Math.cos(PITCH); // Khoảng cách theo phương ngang
    camera.position.set(target.x + flat * Math.sin(YAW), distance * Math.sin(PITCH), target.z + flat * Math.cos(YAW)); // Đặt camera chếch phía trên
    camera.lookAt(target); camera.updateMatrixWorld(); // Quay camera nhìn vào điểm nhìn và cập nhật ngay
  } // Hết hàm đặt camera

  function pan(ax, ay, bx, by) { // Kéo bản đồ: điểm đất dưới ngón tay đi theo ngón tay
    const a = groundAt(ax, ay), b = groundAt(bx, by); // Điểm đất ở vị trí cũ và mới của ngón
    if (!a || !b) return; // Chỉ vào trời thì bỏ qua
    target.x += a.x - b.x; target.z += a.z - b.z; apply(); // Dời điểm nhìn ngược hướng kéo
  } // Hết hàm kéo

  const spread = () => { const [p, q] = [...pointers.values()]; return Math.hypot(p.x - q.x, p.y - q.y); }; // Khoảng cách giữa 2 ngón
  const mid = () => { const [p, q] = [...pointers.values()]; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; }; // Điểm giữa 2 ngón

  dom.addEventListener('pointerdown', (e) => { // Khi 1 ngón (hoặc chuột) chạm xuống
    dom.setPointerCapture(e.pointerId); // Giữ theo dõi ngón này kể cả khi trượt ra ngoài
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); // Ghi nhớ vị trí ngón
    if (pointers.size === 1) down = { x: e.clientX, y: e.clientY, time: performance.now(), moved: false }; // Ngón đầu tiên: có thể là chạm nhẹ
    else { multi = true; if (pointers.size === 2) { pinchStart = spread(); distStart = distance; } } // Ngón thứ 2: bắt đầu chụm zoom
  }); // Hết xử lý chạm xuống

  dom.addEventListener('pointermove', (e) => { // Khi ngón di chuyển
    const p = pointers.get(e.pointerId); if (!p) return; // Ngón không đang chạm (chuột di không bấm) thì bỏ qua
    if (pointers.size === 1) { // Đang dùng 1 ngón
      if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > TAP_MOVE) down.moved = true; // Di đủ xa thì coi là kéo, không phải chạm
      if (down.moved) { pan(p.x, p.y, e.clientX, e.clientY); p.x = e.clientX; p.y = e.clientY; } // Đang kéo thì dời bản đồ và cập nhật vị trí ngón
    } else if (pointers.size === 2) { // Đang dùng 2 ngón
      const m0 = mid(); p.x = e.clientX; p.y = e.clientY; const m1 = mid(); // Điểm giữa trước và sau khi ngón di
      distance = distStart * pinchStart / Math.max(spread(), 1); apply(); // Chụm lại thì ra xa, mở ra thì lại gần
      pan(m0.x, m0.y, m1.x, m1.y); // Đồng thời kéo theo điểm giữa 2 ngón
    } // Hết phân loại
  }); // Hết xử lý di chuyển

  function release(e, allowTap) { // Khi nhấc ngón lên
    if (!pointers.has(e.pointerId)) return; // Ngón lạ thì bỏ qua
    const isTap = allowTap && pointers.size === 1 && !multi && down && !down.moved && performance.now() - down.time < TAP_TIME; // Đủ điều kiện chạm nhẹ không
    pointers.delete(e.pointerId); // Quên ngón này
    if (pointers.size === 1) { down = { moved: true }; const p = [...pointers.values()][0]; down.x = p.x; down.y = p.y; } // Còn 1 ngón sau khi chụm: tiếp tục kéo, không tính chạm
    if (pointers.size === 0) multi = false; // Nhấc hết tay thì xoá trạng thái 2 ngón
    if (isTap) onTap(e.clientX, e.clientY); // Báo ra ngoài là vừa chạm 1 ô
  } // Hết hàm nhấc ngón
  dom.addEventListener('pointerup', (e) => release(e, true)); // Nhấc tay bình thường
  dom.addEventListener('pointercancel', (e) => release(e, false)); // Hệ thống huỷ chạm (ví dụ có cuộc gọi) thì không tính chạm

  dom.addEventListener('wheel', (e) => { // Lăn chuột trên PC
    e.preventDefault(); // Không cho trang cuộn
    distance *= e.deltaY > 0 ? 1.12 : 1 / 1.12; apply(); // Lăn xuống thì ra xa, lăn lên thì lại gần
  }, { passive: false }); // Cho phép chặn cuộn trang

  function reset(x, z) { target.set(x, 0, z); distance = 24; apply(); } // Đưa camera về 1 điểm với zoom mặc định
  return { groundAt, apply, reset, get distance() { return distance; }, target }; // Các hàm cho file khác dùng
} // Hết tạo bộ điều khiển
