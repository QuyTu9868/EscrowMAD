# Vẽ người dân bằng Blender: đầu tròn, thân bo góc, tay chân tròn tách riêng để vung khi đi bộ
# Chạy: <python có cài bpy> blender/people.py
import os, sys  # Đường dẫn file
sys.path.insert(0, os.path.dirname(__file__))  # Cho phép nạp kit.py cùng thư mục
from kit import reset, box, cyl, ball, smooth, bake_and_export, PARTS, GLASS, GROUP  # Công cụ dựng khối
from mathutils import Matrix  # (nạp sau bpy) Ma trận phóng to thu nhỏ

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'models')  # Thư mục xuất model
SIZE = 1.3  # Cỡ người: cao khoảng 0,24 ô (to hơn tỉ lệ thật 1 chút để nhìn rõ trên điện thoại)
HIP, SHOULDER = 0.075, 0.122  # Độ cao khớp hông và khớp vai
PEOPLE = [  # 5 mẫu dân thường và 1 kẻ trộm (cùng thứ tự với game)
    dict(skin='#f1c27d', shirt='#3a86ff', pants='#3d5a80', hair='#1b1b1b', shoe='#343a40', style='short'),  # Nam áo xanh quần jean
    dict(skin='#e0ac69', shirt='#e63946', pants='#e0ac69', hair='#6f4e37', shoe='#7f4f24', style='long', dress=True),  # Nữ váy đỏ tóc nâu dài
    dict(skin='#f1c27d', shirt='#f8f9fa', pants='#7f5539', hair='#ced4da', shoe='#212529', style='bald', cane=True),  # Ông cụ tóc bạc chống gậy
    dict(skin='#c68642', shirt='#ffd60a', pants='#2a9d8f', hair='#1b1b1b', shoe='#e63946', style='short', kid=True, cap='#e63946'),  # Trẻ em đội mũ lưỡi trai
    dict(skin='#c68642', shirt='#52b788', pants='#212529', hair='#1b1b1b', shoe='#f8f9fa', style='pony', bag='#f08c00'),  # Nữ tóc buộc đeo túi
    dict(skin='#e0ac69', shirt='#212529', pants='#343a40', hair='#212529', shoe='#212529', style='short', thief=True),  # Kẻ trộm đồ đen
]  # Hết danh sách


def limb(name, r, length, color, x, top, end_color, end_r):  # 1 tay hoặc 1 chân: ống tròn từ khớp xuống, đầu mút là bàn tay hoặc giày
    GROUP[0] = name  # Các khối sau thuộc bộ phận này
    smooth(cyl(r, length, color, x, top - length, 0, n=10, bev=0.003))  # Ống tay hoặc ống chân
    if name.startswith('leg'): box(r * 2.2, 0.014, r * 3.2, end_color, x, 0, 0.005, bev=0.005)  # Giày (dài về phía trước)
    else: smooth(ball(end_r, end_color, x, top - length - end_r * 1.2, 0, sub=2))  # Bàn tay tròn
    GROUP[0] = 'body'  # Quay về thân


def person(s):  # Dựng 1 người theo mẫu s, mặt nhìn về +z
    limb('legL', 0.0115, HIP, s['pants'], -0.014, HIP, s['shoe'], 0)  # Chân trái
    limb('legR', 0.0115, HIP, s['pants'], 0.014, HIP, s['shoe'], 0)  # Chân phải
    box(0.054, SHOULDER - HIP + 0.008, 0.034, s['shirt'], 0, HIP - 0.004, 0, bev=0.012, seg=3)  # Thân áo bo tròn
    if s.get('dress'): smooth(cyl(0.036, 0.045, s['shirt'], 0, HIP - 0.03, 0, n=14, bev=0.006))  # Váy xoè
    box(0.05, 0.01, 0.032, s['pants'], 0, HIP - 0.006, 0, bev=0.004)  # Thắt lưng nối thân với chân
    limb('armL', 0.0085, 0.05, s['shirt'], -0.034, SHOULDER, s['skin'], 0.0095)  # Tay trái
    limb('armR', 0.0085, 0.05, s['shirt'], 0.034, SHOULDER, s['skin'], 0.0095)  # Tay phải
    smooth(cyl(0.009, 0.012, s['skin'], 0, SHOULDER, 0, n=8, bev=0))  # Cổ
    head = 0.155  # Độ cao tâm đầu
    smooth(ball(0.028, s['skin'], 0, head - 0.028, 0, sub=3))  # Đầu tròn
    for x in (-0.01, 0.01): smooth(ball(0.0045, '#212529', x, head - 0.002, 0.025, sub=1))  # 2 mắt đen
    smooth(ball(0.0045, '#f4978e', 0, head - 0.012, 0.026, sub=1, sy=0.6))  # Miệng hồng
    if s['style'] != 'bald': smooth(ball(0.0315, s['hair'], 0, head - 0.019, -0.004, sub=3, sy=0.85))  # Mái tóc phủ đầu (lệch ra sau, lộ mặt)
    else: smooth(ball(0.029, s['hair'], 0, head - 0.034, -0.006, sub=3, sy=0.7))  # Tóc bạc thưa quanh gáy
    if s['style'] == 'long': box(0.05, 0.06, 0.016, s['hair'], 0, head - 0.065, -0.022, bev=0.007)  # Tóc dài xoã sau lưng
    if s['style'] == 'pony': smooth(ball(0.012, s['hair'], 0, head - 0.03, -0.035, sub=2, sy=1.8))  # Đuôi tóc buộc
    if s.get('cap'): smooth(ball(0.031, s['cap'], 0, head - 0.012, 0, sub=3, sy=0.6)); box(0.04, 0.005, 0.03, s['cap'], 0, head + 0.004, 0.026, bev=0.002)  # Mũ lưỡi trai: chóp và lưỡi trai
    if s.get('bag'): box(0.03, 0.035, 0.012, s['bag'], 0.038, HIP + 0.01, 0, bev=0.004); box(0.004, 0.05, 0.004, s['bag'], 0.026, HIP + 0.04, 0.0, bev=0)  # Túi đeo vai và dây túi
    if s.get('cane'): smooth(cyl(0.0035, 0.08, '#7f4f24', 0.05, 0, 0.015, n=6, bev=0))  # Gậy chống (đứng yên cạnh tay phải)
    if s.get('thief'):  # Đồ nghề kẻ trộm
        box(0.062, 0.012, 0.058, '#111111', 0, head - 0.004, 0.002, bev=0.004)  # Băng che mắt đen
        for x in (-0.01, 0.01): smooth(ball(0.0045, '#ffffff', x, head - 0.003, 0.03, sub=1))  # Lỗ mắt trắng
        smooth(ball(0.035, '#c9a66b', 0, HIP + 0.01, -0.04, sub=2, sy=1.2))  # Bao tải sau lưng
        for y in (0.09, 0.106): box(0.056, 0.005, 0.036, '#f8f9fa', 0, y, 0, bev=0.002)  # Áo sọc trắng


def export(i):  # Dựng, nướng bóng và xuất mẫu người thứ i
    reset()  # Cảnh trống
    s = PEOPLE[i]  # Mẫu
    person(s)  # Vẽ các khối
    k = SIZE * (0.75 if s.get('kid') else 1)  # Trẻ em nhỏ hơn
    for o in PARTS + GLASS: o.matrix_world = Matrix.Scale(k, 4) @ o.matrix_world  # Thu nhỏ cả người quanh gốc chân
    piv = {n: (x * k, y * k, 0) for n, x, y in (('legL', -0.014, HIP), ('legR', 0.014, HIP), ('armL', -0.034, SHOULDER), ('armR', 0.034, SHOULDER))}  # Khớp hông và vai sau khi thu nhỏ
    bake_and_export(os.path.join(OUT, f'person{i}.glb'), tex=256, samples=64, pivots=piv)  # Nướng ảnh nhỏ 256 điểm ảnh và xuất
    print('xong person', i)  # Báo xong


if __name__ == '__main__':  # Khi chạy trực tiếp
    for i in range(len(PEOPLE)): export(i)  # Xuất cả 6 mẫu
