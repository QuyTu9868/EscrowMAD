# Vẽ hiệu ứng hạt (lửa, khói, nổ, nước, sét, xu...) bằng Blender, xuất ra từng khung ảnh để ghép thành ảnh động
# Chạy: <python có bpy> blender/fx.py [tên hiệu ứng...]  (không nêu tên thì vẽ hết). Ghép ảnh: python3 blender/fx_pack.py
import math  # Hàm toán: sin, cos, pi
import os  # Tạo thư mục
import random  # Số ngẫu nhiên (cố định hạt giống để lần nào vẽ cũng giống nhau)
import sys  # Đọc tên hiệu ứng từ dòng lệnh
import json  # Ghi thông số hiệu ứng ra file
import bpy  # Thư viện điều khiển Blender

HERE = os.path.dirname(os.path.abspath(__file__))  # Thư mục blender/
OUT = os.path.join(HERE, 'fx_frames')  # Nơi lưu từng khung ảnh (tạm, không đưa lên git)


def lin(h):  # Đổi mã màu web (#rrggbb) sang màu tuyến tính của Blender
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]  # Tách 3 kênh màu ra số 0..1
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]  # Công thức chuẩn sRGB sang tuyến tính


def mix(a, b, t):  # Trộn 2 màu web theo tỉ lệ t (0 = a, 1 = b), trả màu tuyến tính
    A, B = lin(a), lin(b)  # Đổi cả 2 sang tuyến tính
    return [A[i] + (B[i] - A[i]) * t for i in range(3)]  # Nội suy từng kênh


def ramp(stops, t):  # Lấy màu trên dải nhiều màu: stops = [(vị trí, màu web), ...]
    t = max(0.0, min(1.0, t))  # Kẹp t trong 0..1
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):  # Từng đoạn giữa 2 mốc màu
        if t <= p1: return mix(c0, c1, (t - p0) / max(1e-6, p1 - p0))  # Nằm trong đoạn này thì trộn 2 mốc
    return lin(stops[-1][1])  # Quá mốc cuối thì lấy màu cuối


class Fx:  # 1 hiệu ứng: cảnh Blender, camera, danh sách hạt và hàm cập nhật từng khung
    def __init__(self, name, w, h, ppu=64, pitch=35, frames=16, ground=0.12, samples=64, fps=10, loop=False):  # fps = số khung mỗi giây khi chiếu, loop = lặp vô tận; w, h = cỡ khung theo đơn vị ô; ppu = số pixel mỗi ô; pitch = góc camera nhìn xuống; ground = điểm gốc cách đáy khung (tỉ lệ)
        bpy.ops.wm.read_factory_settings(use_empty=True)  # Mở cảnh trống
        self.name, self.frames, self.w, self.h, self.ground, self.fps, self.loop = name, frames, w, h, ground, fps, loop  # Ghi nhớ thông số
        sc = bpy.context.scene  # Cảnh hiện tại
        sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples  # Dùng Cycles chạy CPU, số mẫu khử nhiễu
        sc.cycles.use_denoising = False  # Không khử nhiễu (máy này không có bộ khử nhiễu, ảnh nhỏ nên ít nhiễu)
        sc.cycles.transparent_max_bounces = 64  # Cho ánh sáng xuyên qua nhiều lớp hạt mờ chồng nhau (ít quá thì hiện vết đen)
        sc.render.film_transparent = True  # Nền trong suốt để dán lên game
        sc.render.resolution_x, sc.render.resolution_y = round(w * ppu), round(h * ppu)  # Cỡ ảnh mỗi khung
        sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'  # Lưu PNG có kênh trong suốt
        sc.view_settings.view_transform = 'Standard'  # Giữ màu đúng như chọn, không bị làm nhạt
        sc.render.filter_size = 1.2  # Viền mượt vừa phải
        world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True  # Tạo bầu trời
        world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.75, 0.8, 0.9, 1)  # Ánh sáng trời xanh nhạt
        world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.7  # Độ sáng trời
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)  # Mặt trời
        sun.data.energy = 3.2; sun.rotation_euler = (math.radians(40), math.radians(25), math.radians(-35))  # Độ sáng và hướng nắng chiếu chéo từ trên
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam  # Camera
        cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(w, h)  # Camera thẳng (không xa gần), khung rộng đúng w hoặc h
        a = math.radians(pitch)  # Góc nhìn xuống
        cy = h * (0.5 - ground)  # Độ cao tâm khung so với điểm gốc (điểm gốc ở gần đáy khung)
        cam.rotation_euler = (math.pi / 2 - a, 0, 0)  # Camera quay về phía +y của Blender, chúi xuống góc pitch
        cam.location = (0, -20 * math.cos(a), 20 * math.sin(a))  # Đặt camera xa ra sau, nhìn vào gốc toạ độ
        up = (0, math.sin(a), math.cos(a))  # Hướng "lên" của khung hình trong thế giới
        cam.location = tuple(cam.location[i] + up[i] * cy for i in range(3))  # Dời camera lên để gốc toạ độ nằm gần đáy khung
        self.parts = []  # Danh sách hạt
        self.update = None  # Hàm cập nhật hạt theo thời gian (gán sau)

    def mat(self, kind):  # Tạo vật liệu riêng cho 1 hạt; kind: 'glow' (tự phát sáng), 'soft' (khói, có bóng), 'shiny' (kim loại, nước)
        m = bpy.data.materials.new(kind); m.use_nodes = True  # Vật liệu mới dùng hệ nút
        nt = m.node_tree; p = nt.nodes['Principled BSDF']  # Nút vật liệu chính
        p.inputs['Roughness'].default_value = {'glow': 0.6, 'soft': 0.95, 'shiny': 0.25}[kind]  # Độ nhám
        if kind == 'shiny': p.inputs['Metallic'].default_value = 0.0  # Kim loại đặt riêng từng hạt
        return m  # Trả vật liệu

    def add(self, shape='ball', kind='soft', seg=2):  # Thêm 1 hạt: ball (cầu), cube (khối), coin (đồng xu), star (ngôi sao), paper (mẩu giấy)
        if shape == 'ball': bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=seg, radius=1)  # Hạt cầu
        elif shape == 'cube': bpy.ops.mesh.primitive_cube_add(size=1)  # Mảnh vỡ hình khối
        elif shape == 'coin': bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=1, depth=0.22)  # Đồng xu dẹt
        elif shape == 'paper': bpy.ops.mesh.primitive_plane_add(size=1)  # Mẩu giấy phẳng
        elif shape == 'drop':  # Giọt nhọn đầu (lưỡi lửa): cầu bị vuốt nhọn phía trên
            bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=1)  # Cầu tròn
            for v in bpy.context.object.data.vertices:  # Từng đỉnh
                if v.co.z > 0: k = (1 - v.co.z) ** 1.6; v.co.x *= k; v.co.y *= k; v.co.z *= 2.4  # Nửa trên: bóp hẹp dần và kéo cao thành mũi nhọn
        o = bpy.context.object  # Hạt vừa tạo
        if shape in ('ball', 'coin', 'drop'): bpy.ops.object.shade_smooth()  # Bề mặt tròn mịn
        if shape == 'cube':  # Khối: vát cạnh cho đỡ sắc
            b = o.modifiers.new('b', 'BEVEL'); b.width = 0.12; b.segments = 2  # Vát cạnh mảnh vỡ
        if shape == 'coin':  # Đồng xu: vát cạnh cho bóng
            b = o.modifiers.new('b', 'BEVEL'); b.width = 0.06; b.segments = 2  # Vát mép đồng xu
        m = self.mat(kind); o.data.materials.append(m)  # Gắn vật liệu riêng
        self.parts.append(o)  # Ghi vào danh sách
        return o  # Trả hạt

    def look(self, o, color, alpha=1.0, glow=0.0, metal=0.0):  # Đổi màu, độ đục, độ phát sáng của 1 hạt
        p = o.active_material.node_tree.nodes['Principled BSDF']  # Nút vật liệu chính
        p.inputs['Base Color'].default_value = list(color) + [1]  # Màu nền
        p.inputs['Alpha'].default_value = max(0.0, min(1.0, alpha))  # Độ đục (0 = trong suốt)
        p.inputs['Emission Color'].default_value = list(color) + [1]  # Màu phát sáng cùng màu nền
        p.inputs['Emission Strength'].default_value = glow  # Độ phát sáng (lửa, sét)
        p.inputs['Metallic'].default_value = metal  # Độ kim loại (đồng xu)
        o.hide_render = alpha <= 0.01  # Hạt gần như trong suốt thì bỏ khỏi khung cho nhanh

    def render(self):  # Vẽ toàn bộ các khung ra file PNG
        d = os.path.join(OUT, self.name); os.makedirs(d, exist_ok=True)  # Thư mục riêng của hiệu ứng
        sc = bpy.context.scene  # Cảnh
        for f in range(self.frames):  # Từng khung
            self.update(f / self.frames)  # Đặt hạt theo thời điểm t (0..1)
            sc.render.filepath = os.path.join(d, '%02d.png' % f)  # Tên file khung
            bpy.ops.render.render(write_still=True)  # Vẽ và lưu
        json.dump({'w': self.w, 'h': self.h, 'ground': self.ground, 'frames': self.frames, 'fps': self.fps, 'loop': self.loop}, open(os.path.join(d, 'meta.json'), 'w'))  # Ghi cỡ khung (đơn vị ô), điểm gốc, số khung, tốc độ chiếu, có lặp không
        print('xong', self.name, self.frames, 'khung')  # Báo đã xong

    def line(self, pts, radius, kind='glow', flat=1.0):  # Thêm 1 đường gấp khúc dạng ống (tia sét, vết nứt); pts = các điểm kiểu game (x, y, z); flat = ép dẹt theo chiều cao
        cu = bpy.data.curves.new('ln', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.bevel_resolution = 2  # Đường cong 3D có độ dày ống
        sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)  # 1 nét gấp khúc đủ số điểm
        for i, (x, y, z) in enumerate(pts): sp.points[i].co = (x, -z, y, 1)  # Đặt từng điểm (đổi sang trục Blender)
        o = bpy.data.objects.new('ln', cu); bpy.context.scene.collection.objects.link(o)  # Tạo vật thể từ đường cong
        o.scale = (1, 1, flat)  # Ép dẹt theo chiều cao nếu cần (vết nứt nằm trên mặt đất)
        o.data.materials.append(self.mat(kind)); self.parts.append(o)  # Gắn vật liệu riêng và ghi nhớ
        return o  # Trả đường

    def poly(self, pts, depth, kind='shiny'):  # Thêm 1 tấm đa giác có độ dày (ngôi sao), pts = các điểm (x, y) trên mặt phẳng quay về camera
        me = bpy.data.meshes.new('pg'); me.from_pydata([(x, 0, y) for x, y in pts], [], [list(range(len(pts)))])  # Tạo mặt phẳng đa giác đứng
        o = bpy.data.objects.new('pg', me); bpy.context.scene.collection.objects.link(o)  # Thành vật thể
        so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = depth; so.offset = 0  # Cho dày ra 2 phía
        bv = o.modifiers.new('b', 'BEVEL'); bv.width = depth * 0.35; bv.segments = 3  # Bo tròn cạnh
        o.data.materials.append(self.mat(kind)); self.parts.append(o)  # Gắn vật liệu và ghi nhớ
        return o  # Trả tấm


def pos(o, x, y, z, s, sy=None):  # Đặt hạt theo toạ độ kiểu game (x phải, y lên, z ra phía camera) và cỡ s
    o.location = (x, -z, y)  # Đổi sang trục Blender
    o.scale = (s, s, s if sy is None else sy)  # Cỡ hạt (sy = cỡ theo chiều cao nếu khác)


# ---------------- Các hiệu ứng ----------------

def fire():  # Lửa cháy nhà, lặp vô tận: 3 lớp lưỡi lửa (đỏ sau, cam giữa, vàng trước), tàn lửa bay lên, khói xám trên đỉnh
    fx = Fx('fire', 1.8, 1.8, frames=16, ground=0.1, fps=12, loop=True)  # Khung 1.8 x 1.8 ô, 16 khung lặp
    R = random.Random(3)  # Hạt giống cố định
    LAYERS = [('#d9480f', 0.22, -0.2, 5, 1.0), ('#fd7e14', 0.17, 0.0, 5, 0.75), ('#ffd43b', 0.12, 0.2, 4, 0.5)]  # Mỗi lớp: màu, bề ngang lưỡi, độ gần camera, số lưỡi, chiều cao
    tongues = []  # Các lưỡi lửa
    for color, wd, z, n, hh in LAYERS:  # Từng lớp
        for i in range(n): tongues.append((fx.add('drop', 'glow'), color, wd * R.uniform(0.8, 1.2), (i - (n - 1) / 2) * wd * 1.2 + R.uniform(-0.05, 0.05), z, hh * R.uniform(0.8, 1.15), R.random()))  # Lưỡi lửa xếp hàng ngang, lệch nhẹ ngẫu nhiên
    embers = [(fx.add('ball', 'glow', 1), R.random(), R.uniform(-0.35, 0.35)) for _ in range(10)]  # 10 tàn lửa nhỏ
    smoke = [(fx.add('ball', 'soft'), R.random(), R.uniform(-0.2, 0.2), R.uniform(0.8, 1.2)) for _ in range(10)]  # 10 cục khói

    def update(t):  # Đặt hạt tại thời điểm t; mọi chuyển động tuần hoàn theo t nên khung cuối nối liền khung đầu
        for o, color, wd, x, z, hh, ph in tongues:  # Từng lưỡi lửa
            w = 2 * math.pi * (t * 2 + ph)  # Pha dao động (2 nhịp mỗi vòng lặp)
            pos(o, x, wd * 0.8, z, wd * (1 + 0.08 * math.sin(w * 1.5)), hh * 0.32 * (1 + 0.22 * math.sin(w)))  # Đáy tròn, chiều cao phập phồng
            o.rotation_euler = (0, 0.18 * math.sin(w + 1.3), 0)  # Ngọn lửa đung đưa qua lại
            fx.look(o, lin(color), 1.0, 2.2)  # Màu lớp, tự phát sáng
        for o, ph, x0 in embers:  # Tàn lửa
            u = (t + ph) % 1.0  # Tuổi tàn lửa
            pos(o, x0 + 0.1 * math.sin(6 * u + ph * 9), 0.4 + u * 1.1, 0.25, 0.025 * (1 - u) + 0.008)  # Bay lên ngoằn ngoèo, nhỏ dần
            fx.look(o, lin('#ffe066'), 1 - u, 6.0)  # Vàng rực, tắt dần
        for o, ph, x0, k in smoke:  # Từng cục khói
            u = (t + ph) % 1.0  # Tuổi cục khói
            r = (0.08 + u * 0.22) * k * math.sin(math.pi * min(1, u * 1.6)) ** 0.5  # Khói nở to dần, sinh ra từ nhỏ
            pos(o, x0 + u * 0.25, 0.8 + u * 0.75, -0.3, r)  # Bay lên phía sau ngọn lửa, hơi trôi theo gió
            fx.look(o, mix('#495057', '#ced4da', u), 0.9 * (1 - u ** 2))  # Xám đậm nhạt dần, tan ở cuối
    fx.update = update; fx.render()  # Vẽ ra file


def ease(t):  # Đường cong chậm dần: đi nhanh lúc đầu, chậm lại ở cuối
    t = max(0.0, min(1.0, t)); return 1 - (1 - t) ** 3  # Kẹp 0..1 rồi uốn


def pop(t):  # Đường cong nảy: phóng to vượt quá 1 chút rồi thu về đúng 1
    t = max(0.0, min(1.0, t)); c = 2.2; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2  # Công thức "ease out back"


def fade(t, a=0.7):  # Độ đục: giữ nguyên tới thời điểm a rồi mờ dần về 0
    return 1.0 if t < a else max(0.0, 1 - (t - a) / (1 - a))  # Trước a đục hẳn, sau a mờ dần


def toss(o, t, x0, z0, vx, vy, vz, g, s, spin=None):  # Ném 1 hạt theo đường parabol: vận tốc ban đầu (vx, vy, vz), trọng lực g; rơi xuống đất thì ẩn
    x, y, z = x0 + vx * t, vy * t - g * t * t / 2, z0 + vz * t  # Vị trí sau t giây
    pos(o, x, max(y, 0), z, s)  # Đặt hạt (không xuyên đất)
    if spin: o.rotation_euler = (spin[0] * t, spin[1] * t, spin[2] * t)  # Mảnh vỡ xoay tít
    return y > -0.02  # Còn ở trên mặt đất không


def poof():  # Khói "bụp" trắng khi xây xong: vòng mây tròn toả ra sát đất, lấp lánh bay lên
    fx = Fx('poof', 1.9, 1.6, frames=14, ground=0.22, fps=11)  # Khung 1.9 x 1.6 ô
    R = random.Random(5)  # Hạt giống cố định
    puffs = [(fx.add('ball', 'soft'), i / 16 * 2 * math.pi + R.uniform(-0.15, 0.15), R.uniform(0.8, 1.2)) for i in range(16)]  # 16 cục mây xếp vòng tròn
    stars = [(fx.add('ball', 'glow', 1), R.uniform(0, 2 * math.pi), R.uniform(0.2, 0.5), R.uniform(0.7, 1.3)) for _ in range(9)]  # 9 đốm lấp lánh

    def update(t):  # Đặt hạt theo thời điểm t
        for o, a, k in puffs:  # Từng cục mây
            r = 0.15 + 0.6 * ease(t * 1.3)  # Vòng toả rộng dần
            s = 0.2 * k * math.sin(math.pi * min(1, t * 1.15)) ** 0.6 + 0.01  # Phồng to rồi xẹp
            pos(o, math.cos(a) * r, 0.06 + 0.25 * t, math.sin(a) * r * 0.8, s)  # Toả ra và hơi bay lên
            fx.look(o, lin('#f8f9fa'), fade(t, 0.6))  # Trắng, mờ dần ở cuối
        for o, a, r0, k in stars:  # Đốm lấp lánh
            pos(o, math.cos(a) * r0 * (1 + t), 0.15 + t * 0.9 * k, math.sin(a) * r0, 0.035 * math.sin(math.pi * t) + 0.005)  # Bay lên, to rồi nhỏ
            fx.look(o, lin('#ffe066'), 1.0, 5.0)  # Vàng rực
    fx.update = update; fx.render()  # Vẽ ra file


def smoke():  # Khói bụi khi phá công trình: bụi nâu xám cuộn lên toả rộng, vài mảnh gạch văng
    fx = Fx('smoke', 2.9, 2.0, frames=20, ground=0.12, fps=8)  # Khung 2.9 x 2 ô
    R = random.Random(7)  # Hạt giống cố định
    dust = [(fx.add('ball', 'soft'), R.uniform(0, 2 * math.pi), R.uniform(0, 0.5), R.uniform(0.7, 1.3), R.uniform(0, 0.25)) for _ in range(24)]  # 24 cục bụi: hướng, khoảng cách, độ to, độ trễ
    bits = [(fx.add('cube', 'soft'), R.uniform(-1, 1), R.uniform(-0.5, 0.5), R.uniform(1.5, 2.6), R.choice(['#8d7b68', '#6c757d', '#c9a227'])) for _ in range(10)]  # 10 mảnh gạch

    def update(t):  # Đặt hạt theo thời điểm t
        for o, a, d, k, lag in dust:  # Từng cục bụi
            u = max(0.0, (t - lag) / (1 - lag))  # Tuổi riêng (có cục ra muộn)
            r = d + 0.6 * ease(u)  # Toả ra xa dần
            pos(o, math.cos(a) * r * 1.2, 0.1 + 0.9 * ease(u) * k, math.sin(a) * r * 0.6, (0.12 + 0.3 * ease(u)) * k * (u > 0))  # Cuộn lên, nở to
            fx.look(o, mix('#8d7b68', '#ced4da', u), fade(u, 0.55) * 0.95)  # Nâu đậm chuyển xám nhạt, tan dần
        for o, vx, vz, vy, c in bits:  # Từng mảnh gạch
            ok = toss(o, t * 1.6, 0, 0, vx, vy, vz, 6.5, 0.11, (9, 7, 5))  # Văng lên rồi rơi
            fx.look(o, lin(c), 1.0 if ok else 0.0)  # Rơi xuống đất thì ẩn
    fx.update = update; fx.render()  # Vẽ ra file


def burn_down():  # Nhà cháy sập: quả cầu lửa loé lên, gạch đá văng tung toé, khói đen bốc cao
    fx = Fx('burnDown', 3.2, 3.0, frames=22, ground=0.08, fps=9)  # Khung 3.2 x 3 ô
    R = random.Random(9)  # Hạt giống cố định
    FIRE = [(0, '#fffbe6'), (0.3, '#ffd43b'), (0.6, '#fd7e14'), (1, '#c92a2a')]  # Dải màu quả cầu lửa
    balls = [(fx.add('ball', 'glow'), R.uniform(0, 2 * math.pi), R.uniform(0, 1), R.uniform(0.7, 1.3)) for _ in range(16)]  # 16 cục lửa của quả cầu
    bits = [(fx.add('cube', 'soft'), R.uniform(-1.6, 1.6), R.uniform(-0.6, 0.6), R.uniform(2.2, 3.8), R.choice(['#6c757d', '#8d7b68', '#343a40', '#a5513a']), R.uniform(0.1, 0.17)) for _ in range(18)]  # 18 mảnh gạch đá
    smoke = [(fx.add('ball', 'soft'), R.uniform(-0.5, 0.5), R.uniform(0.6, 1.0), R.uniform(0, 0.3)) for _ in range(16)]  # 16 cục khói đen

    def update(t):  # Đặt hạt theo thời điểm t
        for o, a, e, k in balls:  # Quả cầu lửa
            u = min(1.0, t / 0.4)  # Lửa chỉ sống 40% đầu
            r = 0.15 + 0.7 * ease(u) * (0.4 + e * 0.6)  # Nở ra
            pos(o, math.cos(a) * r, 0.35 + math.sin(a * 2) * 0.2 + u * 0.4, math.sin(a) * r * 0.5, (0.42 * k) * (1 - u * 0.5))  # Cục lửa quanh tâm vụ nổ
            fx.look(o, ramp(FIRE, u * 0.8 + e * 0.2 + 0.1), 1 - u, 1.6)  # Trắng vàng rồi đỏ, tắt dần
        for o, vx, vz, vy, c, s in bits:  # Mảnh gạch đá
            ok = toss(o, t * 1.3, 0, 0, vx, vy, vz, 6.0, s, (8, 6, 4))  # Văng ra rồi rơi
            fx.look(o, lin(c), 1.0 if ok else 0.0)  # Chạm đất thì ẩn
        for o, x0, k, lag in smoke:  # Khói đen
            u = max(0.0, (t - 0.1 - lag) / (0.9 - lag))  # Khói ra sau tiếng nổ 1 chút
            pos(o, x0 * (1 + u), 0.3 + 2.0 * ease(u) * k, -0.3, (0.15 + 0.35 * ease(u)) * k * (u > 0))  # Bốc cao, nở to
            fx.look(o, mix('#343a40', '#868e96', u), fade(u, 0.5) * 0.95)  # Đen chuyển xám, tan dần
    fx.update = update; fx.render()  # Vẽ ra file


def splash():  # Nước dập lửa: giọt nước bắn vòng cung, vành nước toả ra, hơi nước trắng
    fx = Fx('splash', 2.5, 1.4, frames=14, ground=0.15, fps=9)  # Khung 2.5 x 1.4 ô
    R = random.Random(11)  # Hạt giống cố định
    drops = [(fx.add('ball', 'shiny', 1), R.uniform(-1.1, 1.1), R.uniform(-0.4, 0.4), R.uniform(1.6, 2.6), R.uniform(0.06, 0.1)) for _ in range(26)]  # 26 giọt nước
    crown = [(fx.add('ball', 'shiny', 2), i / 12 * 2 * math.pi) for i in range(12)]  # 12 cục của vành nước
    mist = [(fx.add('ball', 'soft'), R.uniform(-0.5, 0.5), R.uniform(0.7, 1.2)) for _ in range(4)]  # 4 làn hơi nước

    def update(t):  # Đặt hạt theo thời điểm t
        for o, vx, vz, vy, s in drops:  # Từng giọt
            ok = toss(o, t * 0.95, 0, 0, vx, vy, vz, 5.5, s)  # Bắn lên rồi rơi
            fx.look(o, lin('#74c0fc'), 0.9 if ok else 0.0, 0.3)  # Xanh nước, hơi sáng
        for o, a in crown:  # Vành nước
            r = 0.2 + 0.5 * ease(t)  # Toả rộng
            pos(o, math.cos(a) * r, 0.04, math.sin(a) * r * 0.7, 0.1 * (1 - t) + 0.01, 0.06 * (1 - t) + 0.01)  # Dẹt sát đất, nhỏ dần
            fx.look(o, lin('#a5d8ff'), fade(t, 0.5), 0.2)  # Xanh nhạt, tan dần
        for o, x0, k in mist:  # Hơi nước
            pos(o, x0, 0.2 + 0.5 * t, -0.3, (0.08 + 0.14 * t) * k)  # Bốc lên, nở ra
            fx.look(o, lin('#f1f3f5'), 0.4 * math.sin(math.pi * t))  # Trắng, hiện rồi tan
    fx.update = update; fx.render()  # Vẽ ra file


def lightning():  # Sét đánh: tia sét gấp khúc trắng xanh có nhánh, chớp tắt nhiều lần, đốm sáng và tia lửa ở chỗ đánh
    fx = Fx('lightning', 5.3, 5.9, ppu=40, frames=12, ground=0.05, fps=10)  # Khung cao 5.9 ô
    R = random.Random(13)  # Hạt giống cố định
    pts, x = [], 0.0  # Các điểm của tia chính
    for i in range(15): y = 5.6 * (1 - i / 14); pts.append((x, y, 0)); x += R.uniform(-0.35, 0.35) * (0.4 if i > 11 else 1)  # Đi từ trên xuống, lệch trái phải ngẫu nhiên
    pts[-1] = (pts[-1][0], 0.0, 0); x_hit = pts[-1][0]  # Điểm cuối chạm đất
    branches = []  # Các nhánh phụ
    for start in (4, 8):  # 2 nhánh tách ra từ điểm thứ 4 và 8
        bx, by, _ = pts[start]; br = [(bx, by, 0)]  # Gốc nhánh
        for j in range(4): bx += R.choice([-1, 1]) * R.uniform(0.15, 0.4); by -= R.uniform(0.25, 0.45); br.append((bx, by, 0))  # Nhánh đi chéo xuống
        branches.append(br)  # Ghi nhánh
    core = [fx.line(pts, 0.05)] + [fx.line(b, 0.03) for b in branches]  # Lõi sét trắng
    halo = [fx.line(pts, 0.16)] + [fx.line(b, 0.1) for b in branches]  # Quầng sáng xanh bao quanh
    flash = fx.add('ball', 'glow')  # Đốm sáng ở chỗ đánh
    sparks = [(fx.add('ball', 'glow', 1), R.uniform(-1.5, 1.5), R.uniform(-0.4, 0.4), R.uniform(1.2, 2.4)) for _ in range(14)]  # 14 tia lửa bắn ra
    FLICK = [1, 1, 0.25, 1, 0.9, 0.5, 0.05, 0.85, 0.4, 0.15, 0.0, 0.0]  # Độ sáng từng khung: chớp tắt chớp tắt rồi tắt hẳn

    def update(t):  # Đặt hạt theo thời điểm t
        f = FLICK[min(len(FLICK) - 1, int(t * len(FLICK) + 1e-6))]  # Độ sáng khung hiện tại
        for o in core: fx.look(o, lin('#e7f5ff'), f, 4.0)  # Lõi trắng rực
        for o in halo: fx.look(o, lin('#4dabf7'), f * 0.7, 1.5)  # Quầng xanh mờ
        pos(flash, x_hit, 0.05, 0, 0.35 * f + 0.01, 0.12 * f + 0.01); fx.look(flash, lin('#a5d8ff'), f * 0.8, 2.0)  # Đốm sáng dẹt sát đất
        for o, vx, vz, vy in sparks:  # Tia lửa
            ok = toss(o, t * 0.9, x_hit, 0, vx, vy, vz, 6.0, 0.03)  # Bắn ra rồi rơi
            fx.look(o, lin('#ffe066'), (1 - t) if ok else 0.0, 6.0)  # Vàng, tắt dần
    fx.update = update; fx.render()  # Vẽ ra file


def quake():  # Đất nứt khi động đất: vết nứt đen toả dài ra trên mặt đất, bụi bốc, đá nhỏ nảy lên
    fx = Fx('quake', 4.1, 1.5, frames=16, ground=0.45, pitch=52, fps=6)  # Nhìn chéo xuống giống camera game để vết nứt nằm đúng trên mặt đất
    R = random.Random(17)  # Hạt giống cố định
    cracks = []  # Các vết nứt: danh sách điểm đầy đủ
    for sx in (-1, 1):  # 2 vết chính toả sang trái và phải
        p, x, z = [], 0.0, 0.0  # Điểm bắt đầu ở giữa
        for i in range(10): p.append((x, 0.004, z)); x += sx * R.uniform(0.15, 0.22); z += R.uniform(-0.1, 0.1)  # Đi ngoằn ngoèo ra xa
        cracks.append(p)  # Ghi vết
        for k in (3, 6):  # 2 nhánh phụ trên mỗi vết
            bx, _, bz = p[k]; q = [(bx, 0.004, bz)]  # Gốc nhánh
            for j in range(4): bx += sx * R.uniform(0.08, 0.14); bz += R.choice([-1, 1]) * R.uniform(0.06, 0.12); q.append((bx, 0.004, bz))  # Nhánh chĩa chéo
            cracks.append(q)  # Ghi nhánh
    lines = []  # Đối tượng vết nứt cho từng mức dài (vẽ sẵn nhiều đoạn, hiện dần)
    for p in cracks:  # Từng vết
        for n in range(2, len(p) + 1): lines.append((fx.line(p[:n], 0.05, 'soft', 0.15), n / len(p), p is cracks[0] or p is cracks[2] or len(p) == 10))  # Mỗi đoạn dài thêm 1 điểm là 1 vật thể riêng
    dust = [(fx.add('ball', 'soft'), R.uniform(-1.8, 1.8), R.uniform(-0.2, 0.2), R.uniform(0.7, 1.3)) for _ in range(14)]  # 14 cục bụi dọc vết nứt
    rocks = [(fx.add('cube', 'soft'), R.uniform(-1.6, 1.6), R.uniform(-0.2, 0.2), R.random()) for _ in range(10)]  # 10 hòn đá nhỏ

    def update(t):  # Đặt hạt theo thời điểm t
        grow = ease(t * 2.2)  # Độ dài vết nứt (dài ra nhanh trong nửa đầu)
        for o, need, main in lines:  # Từng đoạn
            show = need <= grow + 1e-6 and need > grow - 0.15  # Chỉ hiện đoạn dài nhất đã mọc tới (tránh chồng nhiều đoạn)
            if need >= 1 and grow >= 1: show = True  # Đã mọc hết thì giữ đoạn đầy đủ
            fx.look(o, lin('#2b1d14'), fade(t, 0.75) if show else 0.0)  # Nứt màu đất đen, mờ dần cuối
        for o, x0, z0, k in dust:  # Bụi
            u = max(0.0, t * 1.4 - abs(x0) / 2.2)  # Bụi bốc theo vết nứt lan ra
            pos(o, x0, 0.05 + 0.35 * ease(u) * k, z0, (0.06 + 0.16 * ease(u)) * k * (u > 0))  # Bốc lên, nở to
            fx.look(o, lin('#a68a64'), fade(min(1, u), 0.4) * 0.9)  # Nâu đất, tan dần
        for o, x0, z0, ph in rocks:  # Đá nảy
            h = abs(math.sin(2 * math.pi * (t * 3 + ph))) * 0.18 * (1 - t)  # Nảy lên nảy xuống, yếu dần
            pos(o, x0, h + 0.02, z0, 0.08); o.rotation_euler = (t * 9 + ph, t * 7, 0)  # Đặt và xoay
            fx.look(o, lin('#6c757d'), fade(t, 0.8))  # Đá xám
    fx.update = update; fx.render()  # Vẽ ra file


def coins():  # Đồng xu vàng bay lên khi thu tiền, xoay tít, lấp lánh rồi tan
    fx = Fx('coins', 2.5, 1.7, frames=16, ground=0.15, fps=10)  # Khung 2.5 x 1.7 ô
    R = random.Random(19)  # Hạt giống cố định
    cs = [(fx.add('coin', 'shiny'), R.uniform(-0.7, 0.7), R.uniform(-0.2, 0.2), R.uniform(2.6, 3.4), R.uniform(0, 6)) for _ in range(8)]  # 8 đồng xu
    sp = [(fx.add('ball', 'glow', 1), R.uniform(-0.8, 0.8), R.uniform(0.2, 1.3), R.random()) for _ in range(12)]  # 12 đốm lấp lánh

    def update(t):  # Đặt hạt theo thời điểm t
        for o, vx, vz, vy, ph in cs:  # Từng đồng xu
            toss(o, t * 0.9, 0, 0, vx, vy, vz, 4.0, 0.15)  # Bay vòng cung lên cao
            o.rotation_euler = (math.pi / 2, 0, ph + t * 14)  # Dựng đứng và xoay quanh trục dọc
            fx.look(o, lin('#fcc419'), fade(t, 0.65), 0.35, 1.0)  # Vàng kim loại, hơi sáng, tan cuối
        for o, x0, y0, ph in sp:  # Đốm lấp lánh
            k = max(0.0, math.sin(math.pi * (t * 2 + ph)))  # Nhấp nháy
            pos(o, x0, y0 + t * 0.3, 0.2, 0.03 * k + 0.002)  # Đốm nhỏ
            fx.look(o, lin('#fff3bf'), k * (1 - t), 6.0)  # Vàng trắng rực
    fx.update = update; fx.render()  # Vẽ ra file


def coin_spin():  # Đồng xu xoay lặp mãi (dấu báo có vàng chờ nhận trên nóc nhà)
    fx = Fx('coinSpin', 0.5, 0.5, ppu=160, frames=12, ground=0.08, pitch=12, fps=10, loop=True)  # Khung nhỏ 0.5 ô, nét cao
    c = fx.add('coin', 'shiny'); rim = fx.add('coin', 'shiny')  # Đồng xu và vành nổi ở giữa
    star = fx.poly([(math.cos(math.pi / 2 + i * math.pi / 5) * (1 if i % 2 == 0 else 0.45), math.sin(math.pi / 2 + i * math.pi / 5) * (1 if i % 2 == 0 else 0.45)) for i in range(10)], 0.6)  # Ngôi sao nổi trên mặt xu

    def update(t):  # Đặt theo thời điểm t
        a = 2 * math.pi * t  # Góc xoay (đúng 1 vòng mỗi lần lặp)
        pos(c, 0, 0.2, 0, 0.18); c.rotation_euler = (math.pi / 2, 0, a)  # Xu dựng đứng, xoay quanh trục dọc
        pos(rim, 0, 0.2, 0, 0.13); rim.scale[2] = 0.3; rim.rotation_euler = (math.pi / 2, 0, a)  # Mặt trong dày hơn tạo gờ
        pos(star, 0, 0.2, 0, 0.08); star.scale[1] = 0.12; star.rotation_euler = (0, 0, a)  # Ngôi sao nhỏ nổi giữa mặt xu
        fx.look(c, lin('#fab005'), 1, 0.25, 1.0); fx.look(rim, lin('#ffd43b'), 1, 0.3, 1.0); fx.look(star, lin('#fff3bf'), 1, 0.5, 1.0)  # Vàng kim loại 3 sắc
    fx.update = update; fx.render()  # Vẽ ra file


def warn():  # Dấu "!" đỏ (báo nhà chưa nối đường, báo trộm), 1 khung tĩnh
    fx = Fx('warn', 0.5, 0.5, ppu=128, frames=1, ground=0.05, pitch=10, fps=1, loop=True)  # Khung 0.5 ô
    b = fx.add('cube', 'shiny'); bar = fx.add('cube', 'soft'); dot = fx.add('cube', 'soft')  # Ô đỏ, vạch và chấm trắng

    def update(t):  # Đặt khối
        pos(b, 0, 0.02, 0, 0.4, 0.42); b.scale[1] = 0.14; fx.look(b, lin('#e03131'), 1, 0.15)  # Ô đỏ bo góc, mỏng
        pos(bar, 0, 0.15, 0.08, 0.07, 0.19); fx.look(bar, lin('#ffffff'), 1, 0.4)  # Vạch trắng của dấu chấm than
        pos(dot, 0, 0.07, 0.08, 0.07, 0.06); fx.look(dot, lin('#ffffff'), 1, 0.4)  # Chấm trắng
    fx.update = update; fx.render()  # Vẽ ra file


def rain():  # Mưa phủ màn hình: ô ảnh vuông lặp liền mạch, các vệt mưa rơi xuống đúng 1 ô mỗi vòng lặp
    fx = Fx('rain', 4, 4, ppu=64, frames=8, ground=0.5, pitch=0, fps=16, loop=True)  # Ô vuông 256 pixel, gốc ở giữa
    R = random.Random(23)  # Hạt giống cố định
    st = [(fx.add('ball', 'glow', 1), fx.add('ball', 'glow', 1), R.uniform(-1.9, 1.9), R.uniform(-2, 2), R.uniform(0.6, 1.0)) for _ in range(34)]  # 34 vệt, mỗi vệt có 1 bản sao để quấn vòng

    def update(t):  # Đặt vệt theo thời điểm t
        for a, b, x, y0, k in st:  # Từng vệt
            y = ((y0 - 4 * t + 2) % 4) - 2  # Rơi xuống, ra khỏi đáy thì quay lại đỉnh
            for o, yy in ((a, y), (b, y + 4)):  # Vệt chính và bản sao phía trên (để vệt nằm vắt qua mép không bị cụt)
                pos(o, x, yy, 0, 0.012, 0.22 * k)  # Vệt mảnh dài
                fx.look(o, lin('#d0ebff'), 0.55 * k, 1.2)  # Xanh trắng mờ
    fx.update = update; fx.render()  # Vẽ ra file


def level_up():  # Lên cấp: ngôi sao vàng to nảy ra, tia sáng xoay phía sau, đốm lấp lánh toả ra (chữ do game vẽ)
    fx = Fx('levelUp', 2.6, 2.0, ppu=100, frames=20, ground=0.5, pitch=0, fps=10)  # Khung 260 x 200 pixel
    R = random.Random(29)  # Hạt giống cố định
    star = fx.poly([(math.cos(math.pi / 2 + i * math.pi / 5) * (1 if i % 2 == 0 else 0.45), math.sin(math.pi / 2 + i * math.pi / 5) * (1 if i % 2 == 0 else 0.45)) for i in range(10)], 0.28)  # Ngôi sao 5 cánh dày
    rays = [fx.poly([(-0.06, 0), (0.06, 0), (0.0, 1)], 0.01, 'glow') for _ in range(12)]  # 12 tia sáng hình tam giác mảnh
    sp = [(fx.add('ball', 'glow', 1), R.uniform(0, 2 * math.pi), R.uniform(0.6, 1.2)) for _ in range(18)]  # 18 đốm toả ra

    def update(t):  # Đặt theo thời điểm t
        s = pop(t / 0.3) * 0.55; a = fade(t, 0.8)  # Sao nảy ra trong 30% đầu, mờ dần cuối
        pos(star, 0, 0, 0.3, s); star.rotation_euler = (0, 0.25 * math.sin(t * 9), 0); fx.look(star, lin('#fcc419'), a, 0.35, 0.8)  # Sao vàng lắc nhẹ
        for i, r in enumerate(rays):  # Tia sáng
            ang = i / 12 * 2 * math.pi + t * 1.2  # Góc tia (xoay chậm)
            pos(r, 0, 0, -0.2, 1.0 * ease(t / 0.4)); r.rotation_euler = (0, ang, 0)  # Tia dài ra rồi xoay
            fx.look(r, lin('#fff3bf'), 0.55 * a, 2.0)  # Vàng nhạt mờ
        for o, ang, k in sp:  # Đốm toả
            d = 0.4 + 0.6 * ease(t) * k  # Bay ra xa
            pos(o, math.cos(ang) * d, math.sin(ang) * d, 0.5, 0.03 * (1 - t) + 0.004)  # Nhỏ dần
            fx.look(o, lin('#ffe066'), 1 - t, 6.0)  # Vàng rực tắt dần
    fx.update = update; fx.render()  # Vẽ ra file


def quest_done():  # Xong nhiệm vụ: huy hiệu tròn xanh lá có dấu tích trắng nảy ra, đốm lấp lánh (chữ do game vẽ)
    fx = Fx('questComplete', 2.6, 2.0, ppu=100, frames=18, ground=0.5, pitch=0, fps=10)  # Khung 260 x 200 pixel
    R = random.Random(31)  # Hạt giống cố định
    disc = fx.add('coin', 'soft'); ring = fx.add('coin', 'soft')  # Huy hiệu và viền (nhám để khỏi lốm đốm chấm sáng)
    tick = [fx.add('cube', 'soft'), fx.add('cube', 'soft')]  # 2 nét của dấu tích
    sp = [(fx.add('ball', 'glow', 1), R.uniform(0, 2 * math.pi), R.uniform(0.6, 1.2)) for _ in range(16)]  # 16 đốm toả

    def update(t):  # Đặt theo thời điểm t
        s = pop(t / 0.3); a = fade(t, 0.8)  # Nảy ra, mờ dần cuối
        pos(ring, 0, 0, 0, 0.6 * s); ring.scale[2] = 0.25 * s; ring.rotation_euler = (math.pi / 2, 0, 0); fx.look(ring, lin('#2b8a3e'), a, 0.2)  # Viền xanh đậm
        pos(disc, 0, 0, 0.04, 0.5 * s); disc.scale[2] = 0.3 * s; disc.rotation_euler = (math.pi / 2, 0, 0); fx.look(disc, lin('#51cf66'), a, 0.3)  # Mặt xanh lá
        pos(tick[0], -0.12 * s, -0.04 * s, 0.15, 0.09 * s); tick[0].scale = (0.26 * s, 0.06, 0.09 * s); tick[0].rotation_euler = (0, 0.8, 0)  # Nét ngắn của dấu tích
        pos(tick[1], 0.08 * s, 0.04 * s, 0.15, 0.09 * s); tick[1].scale = (0.5 * s, 0.06, 0.09 * s); tick[1].rotation_euler = (0, -0.9, 0)  # Nét dài
        for o in tick: fx.look(o, lin('#ffffff'), a, 0.6)  # Trắng
        for o, ang, k in sp:  # Đốm toả
            d = 0.5 + 0.5 * ease(t) * k  # Bay ra xa
            pos(o, math.cos(ang) * d, math.sin(ang) * d, 0.5, 0.03 * (1 - t) + 0.004)  # Nhỏ dần
            fx.look(o, lin('#b2f2bb'), 1 - t, 5.0)  # Xanh nhạt rực
    fx.update = update; fx.render()  # Vẽ ra file


def confetti():  # Pháo giấy phủ màn hình (mua đất, xong nhiệm vụ ngày): mẩu giấy nhiều màu rơi lả tả, lật xoay
    fx = Fx('confetti', 4.0, 2.8, ppu=120, frames=24, ground=0.5, pitch=0, fps=10)  # Khung 480 x 336 pixel, phủ cả màn hình
    R = random.Random(37)  # Hạt giống cố định
    COLS = ['#e03131', '#fab005', '#40c057', '#228be6', '#be4bdb', '#fd7e14', '#f783ac']  # Màu giấy
    ps = [(fx.add('paper', 'soft'), R.uniform(-2, 2), R.uniform(1.5, 3.2), R.uniform(2.0, 3.2), R.choice(COLS), R.uniform(0, 6), R.uniform(4, 9)) for _ in range(80)]  # 80 mẩu: vị trí, độ cao xuất phát, tốc độ rơi, màu, pha, tốc độ lật

    def update(t):  # Đặt theo thời điểm t
        for o, x0, y0, v, c, ph, rs in ps:  # Từng mẩu giấy
            pos(o, x0 + 0.15 * math.sin(t * 6 + ph), y0 - v * t * 1.6, 0, 0.07); o.scale[1] = 0.11  # Rơi xuống, lắc qua lại
            o.rotation_euler = (math.pi / 2 + rs * t, ph + rs * t * 0.7, ph)  # Lật xoay
            fx.look(o, lin(c), fade(t, 0.8), 0.25)  # Màu tươi, mờ dần cuối
    fx.update = update; fx.render()  # Vẽ ra file


EFFECTS = {'fire': fire, 'poof': poof, 'smoke': smoke, 'burnDown': burn_down, 'splash': splash, 'lightning': lightning, 'quake': quake, 'coins': coins, 'coinSpin': coin_spin, 'warn': warn, 'rain': rain, 'levelUp': level_up, 'questComplete': quest_done, 'confetti': confetti}  # Bảng tên hiệu ứng và hàm vẽ

if __name__ == '__main__':  # Chạy trực tiếp
    want = [a for a in sys.argv[1:] if a in EFFECTS] or list(EFFECTS)  # Hiệu ứng cần vẽ
    for n in want: EFFECTS[n]()  # Vẽ lần lượt
