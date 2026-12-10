# Vẽ thử vài model bằng Blender, xuất ra city-web/public/models/*.glb
# Chạy: <python có cài bpy> blender/models.py
import os, sys  # Đường dẫn file
sys.path.insert(0, os.path.dirname(__file__))  # Cho phép nạp kit.py nằm cùng thư mục
from kit import reset, box, window, cut, cyl, ball, hip, car, bake_and_export  # Các công cụ dựng khối

import json, math  # Đọc danh sách khối xe, toán
from convert import add_part, fname  # Dựng khối từ danh sách đã xuất (để xe đậu giống hệt xe chạy ngoài đường)

OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'models')  # Thư mục chứa file model xuất ra
PARTS_JSON = json.load(open(os.path.join(os.path.dirname(__file__), 'parts.json')))  # Danh sách khối của các model trong game
CAR_SPOT = {'house_blue': (0.31, 0.3, '#e63946'), 'house_orange': (0.32, 0.05, '#1c7ed6')}  # Chỗ đậu xe mỗi nhà: x, z, màu xe (phải khớp HOME_CARS trong models.js)


def lawn():  # Nền cỏ chung cho nhà 1x1 (chiếm gần hết ô)
    box(0.98, 0.02, 0.98, '#69b578', 0, 0, 0, bev=0.008)  # Bãi cỏ vát mép


def house_blue():  # Nhà phố hiện đại 2 tầng: tầng 2 xanh đua ra, ban công lõm, garage bên phải
    lawn()  # Nền cỏ
    box(0.3, 0.01, 0.5, '#ced4da', 0.3, 0.02, 0.23, bev=0.004)  # Sân bê tông lối xe vào garage
    for i in range(4): box(0.1, 0.008, 0.06, '#e9ecef', -0.2, 0.02, 0.27 + i * 0.06, bev=0.003)  # Các viên đá lát lối đi bộ
    g = box(0.56, 0.3, 0.5, '#f8f9fa', -0.18, 0.02, -0.2)  # Tầng trệt trắng
    window(g, 0.2, 0.15, -0.05, 0.1, 0.05)  # Cửa sổ lớn tầng trệt
    cut(g, 0.1, 0.21, 0.06, -0.3, 0.02, 0.05)  # Khoét ô cửa chính
    box(0.09, 0.2, 0.012, '#7f4f24', -0.3, 0.02, 0.03, bev=0.003)  # Cánh cửa gỗ lùi vào trong
    box(0.14, 0.012, 0.08, '#adb5bd', -0.3, 0.02, 0.08, bev=0.003)  # Bậc thềm
    gar = box(0.3, 0.28, 0.48, '#e9ecef', 0.31, 0.02, -0.21)  # Thân garage
    cut(gar, 0.24, 0.21, 0.08, 0.31, 0.02, 0.03)  # Khoét ô cửa garage
    for i in range(6): box(0.235, 0.032, 0.012, '#868e96' if i % 2 else '#a5a9ad', 0.31, 0.025 + i * 0.034, 0.0, bev=0.002)  # Cửa cuốn có rãnh ngang
    box(0.33, 0.025, 0.51, '#343a40', 0.31, 0.3, -0.21, bev=0.006)  # Mái bằng garage
    up = box(0.66, 0.3, 0.6, '#4dabf7', -0.12, 0.32, -0.15)  # Tầng 2 màu xanh đua ra phía trước
    cut(up, 0.26, 0.24, 0.2, -0.26, 0.35, 0.12)  # Khoét ban công lõm vào tầng 2
    box(0.24, 0.2, 0.01, '#cfe8ff', -0.26, 0.36, 0.03, bev=0, glass=True)  # Cửa kính lớn ra ban công
    box(0.26, 0.09, 0.008, '#a5d8ff', -0.26, 0.35, 0.145, bev=0, glass=True)  # Lan can kính
    box(0.012, 0.1, 0.012, '#495057', -0.39, 0.35, 0.145, bev=0); box(0.012, 0.1, 0.012, '#495057', -0.13, 0.35, 0.145, bev=0)  # 2 cột lan can
    window(up, 0.2, 0.14, 0.09, 0.42, 0.15)  # Cửa sổ tầng 2 bên phải
    window(up, 0.16, 0.12, -0.45, 0.42, -0.15, face='x')  # Cửa sổ hông trái
    box(0.72, 0.04, 0.66, '#212529', -0.12, 0.62, -0.15, bev=0.008)  # Mái bằng đua ra
    box(0.12, 0.06, 0.12, '#adb5bd', 0.05, 0.66, -0.3, bev=0.006)  # Cục máy lạnh trên mái
    for x in (-0.44, -0.08): ball(0.05, '#2f9e44', x, 0.02, 0.3, sy=0.8)  # Bụi cây trước nhà
    ball(0.04, '#e64980', -0.44, 0.02, 0.4, sy=0.8)  # Bụi hoa hồng
    cyl(0.012, 0.16, '#6b4226', 0.4, 0.02, -0.42); ball(0.07, '#40c057', 0.4, 0.13, -0.42)  # Cây nhỏ sau garage


def house_orange():  # Nhà cấp 4 mái ngói cam: hiên cột trắng, cửa chớp, mái che xe bên hông
    lawn()  # Nền cỏ
    box(0.26, 0.01, 0.9, '#ced4da', 0.32, 0.02, 0.0, bev=0.004)  # Sân xe bê tông dọc hông nhà
    h = box(0.6, 0.3, 0.46, '#ffe8cc', -0.15, 0.02, -0.17)  # Thân nhà màu kem
    for x in (-0.35, 0.05): window(h, 0.11, 0.12, x, 0.11, 0.06)  # 2 cửa sổ mặt tiền
    for x in (-0.43, -0.27, -0.03, 0.13): box(0.04, 0.13, 0.012, '#2b8a3e', x, 0.105, 0.065, bev=0.002)  # Cánh cửa chớp xanh 2 bên
    cut(h, 0.1, 0.21, 0.06, -0.15, 0.02, 0.06)  # Khoét ô cửa chính
    box(0.09, 0.2, 0.012, '#7f4f24', -0.15, 0.02, 0.04, bev=0.003)  # Cửa gỗ
    window(h, 0.14, 0.12, -0.45, 0.11, -0.2, face='x')  # Cửa sổ hông trái
    box(0.64, 0.025, 0.2, '#e9ecef', -0.15, 0.02, 0.15, bev=0.005)  # Nền hiên lát gạch
    for x in (-0.43, 0.13): cyl(0.018, 0.27, '#f8f9fa', x, 0.045, 0.22, n=10)  # 2 cột hiên trắng
    box(0.68, 0.025, 0.22, '#e8590c', -0.15, 0.31, 0.15, bev=0.006)  # Mái hiên
    hip(0.62, 0.48, 0.2, '#f76707', -0.15, 0.32, -0.17, rows=5)  # Mái ngói 4 mái có gờ ngói
    box(0.06, 0.12, 0.06, '#c2b8ad', -0.3, 0.42, -0.25, bev=0.005)  # Ống khói
    for x in (0.21, 0.43):  # 2 hàng cột mái che xe
        for z in (-0.32, 0.18): cyl(0.012, 0.26, '#868e96', x, 0.02, z, n=8)  # 4 cột thép
    box(0.29, 0.02, 0.6, '#dee2e6', 0.32, 0.28, -0.07, bev=0.005)  # Tấm mái che xe
    cyl(0.012, 0.11, '#495057', 0.05, 0.02, 0.44, n=8); box(0.07, 0.05, 0.05, '#e03131', 0.05, 0.13, 0.44, bev=0.008)  # Hòm thư đỏ
    for x, c in ((-0.42, '#f783ac'), (-0.3, '#2f9e44'), (-0.0, '#2f9e44')): ball(0.045, c, x, 0.02, 0.38, sy=0.8)  # Bụi hoa và bụi cây trước sân


def parked(name):  # Thêm xe đậu trong sân nhà, đầu xe quay vào nhà (giống trong game)
    x, z, color = CAR_SPOT[name]  # Chỗ đậu và màu xe
    for p in PARTS_JSON['homecar' + color]: add_part(p, x, z, math.pi / 2)  # Dựng xe từ đúng các khối của xe nhà dân


def export(name, build, car=True):  # Dựng 1 nhà rồi nướng bóng và xuất file; car = có xe đậu không
    reset()  # Cảnh trống
    build()  # Vẽ các khối
    if car: parked(name)  # Thêm xe đậu
    bake_and_export(os.path.join(OUT, fname(name + ('' if car else '-nocar')) + '.glb'), tex=512, samples=48)  # Nướng và xuất
    print('xong', name, car)  # Báo đã xong


if __name__ == '__main__':  # Khi chạy trực tiếp file này
    for car in (True, False):  # Bản có xe và bản xe đi vắng
        export('house_blue', house_blue, car)  # Nhà xanh
        export('house_orange', house_orange, car)  # Nhà cam
