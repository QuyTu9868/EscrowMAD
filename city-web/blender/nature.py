# Vẽ thử thiên nhiên bằng Blender: cây, núi đá, bờ sông
# Chạy: <python có cài bpy> blender/nature.py
import os, sys, math, random  # Đường dẫn, toán, số ngẫu nhiên
sys.path.insert(0, os.path.dirname(__file__))  # Cho phép nạp kit.py cùng thư mục
import bpy  # Điều khiển Blender
from kit import reset, cyl, ball, smooth, place, bevel, bake_and_export, lin, PARTS  # Công cụ dựng khối

OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'models')  # Thư mục xuất model
ONLY = sys.argv[1:]  # Chỉ xuất các model được nêu tên (không nêu thì xuất hết)


def cone(r, h, color, x=0, y=0, z=0, n=7, r2=0.0, tilt=0.0):  # Khối nón (tầng lá thông), r2 = bán kính đỉnh
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r2, depth=h, location=(x, -z, y + h / 2))  # Tạo nón đứng
    o = bpy.context.object  # Nón vừa tạo
    o.rotation_euler = (tilt, 0, random.uniform(0, 6.3)); bpy.ops.object.transform_apply(rotation=True)  # Nghiêng nhẹ và xoay ngẫu nhiên cho tự nhiên
    return place(o, color, rough=0.9)  # Gắn màu


def lumpy(r, color, x, y, z, amount=0.25, sub=2, sy=1.0, seed=0):  # Khối tròn sần sùi (tán lá, hòn đá): cầu bị đẩy méo ngẫu nhiên
    o = ball(r, color, x, y, z, sub=sub, sy=sy)  # Cầu gốc
    rnd = random.Random(seed)  # Bộ số ngẫu nhiên riêng để lần nào chạy cũng giống nhau
    c = o.matrix_world.translation  # Tâm khối (sau khi tạo)
    for v in o.data.vertices:  # Mỗi đỉnh của cầu
        v.co *= 1 + rnd.uniform(-amount, amount)  # Đẩy ra hoặc kéo vào 1 chút cho méo
    return o  # Trả khối


def pine(s=1.0):  # Cây thông 4 tầng lá rủ, thân nâu
    cyl(0.05 * s, 0.4 * s, '#6b4a2f', 0, 0, 0, n=6, bev=0)  # Thân cây
    for i, (r, h, y) in enumerate(((0.48, 0.55, 0.22), (0.38, 0.5, 0.52), (0.28, 0.45, 0.8), (0.17, 0.38, 1.05))):  # 4 tầng lá từ dưới lên
        cone(r * s, h * s, ('#2f6b3a', '#357a40', '#3b8746', '#43944e')[i], 0, y * s, 0, n=8, r2=0.03 * s, tilt=random.uniform(-0.06, 0.06))  # Tầng lá xanh đậm dần lên sáng


def broad(s=1.0):  # Cây tán tròn: thân có 2 nhánh, tán là chùm 5 khối lá sần
    cyl(0.06 * s, 0.6 * s, '#6b4a2f', 0, 0, 0, n=6, bev=0)  # Thân chính
    for k, (x, y, z, r) in enumerate(((0, 0.85, 0, 0.36), (0.22, 0.72, 0.08, 0.26), (-0.2, 0.75, -0.06, 0.27), (0.05, 0.72, -0.22, 0.25), (-0.06, 1.05, 0.08, 0.24))):  # Vị trí và cỡ các chùm lá
        smooth(lumpy(r * s, ('#4f9a3f', '#5aa846', '#48903a', '#56a043', '#63b34d')[k], x * s, y * s - r * s, z * s, amount=0.12, sub=2, seed=k))  # Chùm lá tròn sần


def birch(s=1.0):  # Cây bạch dương: thân trắng mảnh có đốm đen, tán thon cao
    cyl(0.035 * s, 0.9 * s, '#f1f3f5', 0, 0, 0, n=6, bev=0)  # Thân trắng
    for y in (0.15, 0.3, 0.48, 0.62): cyl(0.037 * s, 0.025 * s, '#343a40', 0, y * s, 0, n=6, bev=0)  # Các vệt đen trên thân
    smooth(lumpy(0.22 * s, '#8cc152', 0, 0.62 * s, 0, amount=0.1, sub=2, sy=1.8, seed=7))  # Tán lá thon dài màu xanh non


def bush(s=1.0):  # Bụi cây thấp 3 khối
    for k, (x, z, r) in enumerate(((0, 0, 0.22), (0.17, 0.08, 0.16), (-0.15, -0.06, 0.15))):  # 3 khối lá
        smooth(lumpy(r * s, ('#3f8f3a', '#4c9c42', '#368233')[k], x * s, 0, z * s, amount=0.12, sub=2, sy=0.75, seed=20 + k))  # Bụi tròn dẹt


def rock(i):  # 1 hòn đá góc cạnh mặt phẳng (3 kiểu khác nhau)
    lumpy((0.2, 0.15, 0.24)[i], ('#9c948a', '#868e96', '#adb5bd')[i], 0, -0.03, 0, amount=0.14, sub=1, sy=(0.7, 0.9, 0.55)[i], seed=40 + i)  # Hòn đá dẹt sần


def reeds():  # 1 khóm lau sậy 5 cọng, vài cọng có bông nâu
    random.seed(11)  # Cố định ngẫu nhiên
    for k in range(5):  # 5 cọng
        x, z = random.uniform(-0.08, 0.08), random.uniform(-0.08, 0.08)  # Vị trí cọng trong khóm
        h = random.uniform(0.35, 0.55)  # Chiều cao cọng
        cone(0.018, h, '#7d9b45', x, 0, z, n=4, tilt=random.uniform(-0.2, 0.2))  # Cọng lau
        if k % 2 == 0: cyl(0.02, 0.09, '#8a5a2b', x, h - 0.12, z, n=5, bev=0)  # Bông lau nâu


def lily():  # Lá sen nổi có hoa hồng
    cyl(0.15, 0.01, '#3f8f3a', 0, 0, 0, n=10, bev=0)  # Lá sen tròn dẹt
    smooth(ball(0.035, '#f783ac', 0.03, 0.01, 0, sub=1))  # Hoa sen


def puff():  # Cục khói tròn mềm (game tô màu xám hoặc trắng và làm trong suốt)
    smooth(lumpy(1.0, '#ffffff', 0, -1.0, 0, amount=0.12, sub=2, seed=60))  # Cầu sần nhẹ, tâm ở gốc


def cloud(i):  # Đám mây bồng bềnh: 5-7 cục tròn mềm nối nhau theo chiều ngang, đáy phẳng
    rnd = random.Random(70 + i); n = 5 + i  # Ngẫu nhiên riêng mỗi mẫu, số cục
    for k in range(n):  # Mỗi cục mây
        r = rnd.uniform(1.6, 3.0) * (1.25 if 0 < k < n - 1 else 0.85)  # Cục giữa to, 2 đầu nhỏ
        smooth(lumpy(r, '#ffffff', (k - (n - 1) / 2) * 1.9 + rnd.uniform(-0.4, 0.4), -r * 0.45, rnd.uniform(-1.2, 1.2), amount=0.08, sub=2, sy=0.75, seed=80 + k + i * 10))  # Cục tròn hơi dẹt


def export(name, build, tex=256, samples=48):  # Dựng, nướng bóng và xuất 1 model
    if ONLY and name not in ONLY: return  # Không nằm trong danh sách cần xuất thì bỏ qua
    reset(); random.seed(1)  # Cảnh trống, cố định ngẫu nhiên
    build()  # Vẽ các khối
    bake_and_export(os.path.join(OUT, name + '.glb'), tex=tex, samples=samples)  # Nướng và xuất
    print('xong', name)  # Báo xong


if __name__ == '__main__':  # Khi chạy trực tiếp
    os.makedirs(OUT, exist_ok=True)  # Tạo thư mục xuất
    for n, f in (('tree_pine', pine), ('tree_broad', broad), ('tree_birch', birch), ('tree_bush', bush)): export(n, f, tex=512)  # 4 loại cây rừng
    for i in range(3): export('rock%d' % i, lambda i=i: rock(i))  # 3 kiểu đá bờ sông
    export('reeds', reeds); export('lily', lily)  # Khóm lau sậy, lá sen
    export('puff', puff, tex=64, samples=8)  # Cục khói (chỉ dùng hình dáng)
    for i in range(3): export('cloud%d' % i, lambda i=i: cloud(i), tex=64, samples=8)  # 3 mẫu mây (chỉ dùng hình dáng)
