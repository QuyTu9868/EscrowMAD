# Vẽ thử thiên nhiên bằng Blender: cây, núi đá, bờ sông
# Chạy: <python có cài bpy> blender/nature.py
import os, sys, math, random  # Đường dẫn, toán, số ngẫu nhiên
sys.path.insert(0, os.path.dirname(__file__))  # Cho phép nạp kit.py cùng thư mục
import bpy  # Điều khiển Blender
from kit import reset, cyl, ball, smooth, place, bevel, bake_and_export, lin, PARTS  # Công cụ dựng khối

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'models')  # Thư mục xuất model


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


def paint_faces(o):  # Tô màu từng mặt núi theo độ cao và độ dốc (kiểu low-poly: mỗi mặt 1 màu)
    col = o.data.color_attributes.new('col', 'BYTE_COLOR', 'CORNER')  # Lớp màu gắn vào từng góc của mặt
    rnd = random.Random(9)  # Ngẫu nhiên cố định để màu đá loang nhẹ
    for f in o.data.polygons:  # Mỗi mặt tam giác của núi
        h, up = f.center.z, f.normal.z  # Độ cao tâm mặt và độ hướng lên trời (1 = phẳng, 0 = vách đứng)
        if h > 17 + rnd.uniform(-2, 2) and up > 0.45: c = '#f8f9fa'  # Cao và không quá dốc: tuyết đọng
        elif up < 0.72 or h > 10 + rnd.uniform(-2, 2): c = rnd.choice(('#8a8178', '#968d83', '#7d756d'))  # Dốc hoặc cao: đá xám loang
        else: c = rnd.choice(('#5e8a43', '#6a9a4a', '#668f45'))  # Thấp và thoải: cỏ
        v = lin(c)  # Đổi sang màu tuyến tính
        for li in f.loop_indices: col.data[li].color = v  # Gán màu cho mọi góc của mặt
    m = bpy.data.materials.new('faces'); m.use_nodes = True; nt = m.node_tree  # Vật liệu mới
    a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'col'  # Nút đọc lớp màu vừa tô
    nt.links.new(a.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])  # Màu ra vật liệu
    o.data.materials.append(m); PARTS.append(o)  # Gắn vào khối và đưa vào danh sách thân


def mountain():  # Ngọn núi đá: khối cầu chia nhỏ, bị đẩy nhấp nhô bằng nhiễu, mặt gãy khúc low-poly
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=48, y_subdivisions=48, size=34)  # Lưới vuông 34 x 34 đơn vị
    o = bpy.context.object  # Lưới vừa tạo
    for v in o.data.vertices:  # Mỗi đỉnh của lưới
        x, y = v.co.x, v.co.y  # Vị trí ngang
        d = math.hypot(x / 15, y / 13)  # Khoảng cách tới tâm (hơi dẹt)
        ridge = 1 - abs(math.sin(x * 0.35 + math.cos(y * 0.3) * 2))  # Các sống núi nhọn
        v.co.z = max(0, 1 - d) ** 1.4 * (22 + 6 * ridge) + max(0, 1 - d) * 3 * math.sin(x * 0.9) * math.cos(y * 0.8)  # Độ cao: cao ở giữa, thấp dần ra mép, có gờ đá
    tex = bpy.data.textures.new('rock', 'VORONOI'); tex.noise_scale = 3.0  # Nhiễu dạng ô đá để mặt núi lởm chởm
    m = o.modifiers.new('rock', 'DISPLACE'); m.texture = tex; m.strength = 0.9  # Đẩy mặt núi theo nhiễu đá
    o.modifiers.new('dec', 'DECIMATE').ratio = 0.5  # Gộp bớt mặt cho nhẹ và gãy khúc kiểu low-poly
    bpy.context.view_layer.objects.active = o  # Chọn núi
    for mm in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=mm.name)  # Chốt
    o.vertex_groups.new(name='body').add(list(range(len(o.data.vertices))), 1.0, 'REPLACE')  # Đánh dấu thuộc thân
    paint_faces(o)  # Cỏ chân núi, đá xám ở vách dốc, tuyết trên đỉnh
    random.seed(3)  # Cố định ngẫu nhiên
    for _ in range(40):  # Rừng thông nhỏ ở chân núi
        a, r = random.uniform(0, 6.3), random.uniform(10, 15)  # Góc và bán kính quanh núi
        x, zz = math.cos(a) * r, math.sin(a) * r * 0.85  # Vị trí cây
        h = max(0, 1 - math.hypot(x / 15, zz / 13)) ** 1.4 * 22  # Độ cao mặt núi tại đó (ước lượng)
        if h < 5: cone(0.6, 1.6, '#2f6b3a', x, h - 0.2, -zz, n=6)  # Chỉ mọc ở chỗ thấp


def riverbank():  # 1 đoạn bờ sông dài 6: dải đất bờ, đá cuội, lau sậy, lá sen nổi
    random.seed(5)  # Cố định ngẫu nhiên
    for side in (-1, 1):  # 2 bờ
        for i in range(9):  # Đá cuội dọc bờ
            x = -3 + i * 0.75 + random.uniform(-0.2, 0.2)  # Dọc theo sông
            lumpy(random.uniform(0.12, 0.24), random.choice(('#9c948a', '#868e96', '#adb5bd')), x, -0.03, side * random.uniform(1.55, 1.95), amount=0.12, sub=1, sy=0.7, seed=i + side * 50)  # Hòn đá góc cạnh mặt phẳng (kiểu low-poly) nằm ở mép nước
        for i in range(14):  # Lau sậy mọc thành khóm
            x = -3 + random.uniform(0, 6); z = side * random.uniform(1.75, 2.25)  # Vị trí khóm (trên bãi cát sát nước)
            cone(0.018, random.uniform(0.35, 0.55), '#7d9b45', x, 0, z, n=4, tilt=random.uniform(-0.25, 0.25))  # Cọng lau
            cyl(0.02, 0.09, '#8a5a2b', x, 0.4, z, n=5, bev=0) if random.random() < 0.4 else None  # Bông lau nâu trên đỉnh
    for i in range(7):  # Lá sen nổi trên mặt nước
        x, z = random.uniform(-2.5, 2.5), random.choice((-1, 1)) * random.uniform(0.9, 1.4)  # Vị trí lá (gần bờ, nước lặng)
        cyl(random.uniform(0.1, 0.18), 0.01, '#3f8f3a', x, 0.014, z, n=10, bev=0)  # Lá sen tròn dẹt
        if random.random() < 0.4: smooth(ball(0.035, '#f783ac', x + 0.03, 0.024, z, sub=1))  # Hoa sen hồng


def export(name, build, tex=256, samples=48):  # Dựng, nướng bóng và xuất 1 model
    reset(); random.seed(1)  # Cảnh trống, cố định ngẫu nhiên
    build()  # Vẽ các khối
    bake_and_export(os.path.join(OUT, name + '.glb'), tex=tex, samples=samples)  # Nướng và xuất
    print('xong', name)  # Báo xong


if __name__ == '__main__':  # Khi chạy trực tiếp
    os.makedirs(OUT, exist_ok=True)  # Tạo thư mục xuất
    for n, f in (('tree_pine', pine), ('tree_broad', broad), ('tree_birch', birch), ('tree_bush', bush)): export(n, f, tex=512)  # 4 loại cây
    export('mountain', mountain, tex=1024, samples=32)  # Ngọn núi
    export('riverbank', riverbank, tex=512, samples=32)  # Đoạn bờ sông
