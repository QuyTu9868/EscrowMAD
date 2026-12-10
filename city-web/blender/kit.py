# Bộ công cụ dựng model bằng Blender (chạy bằng lệnh Python, không mở giao diện)
# Toạ độ viết theo kiểu trong game: x sang phải, y lên trên, z hướng ra đường; 1 đơn vị = 1 ô
import math  # Hàm toán: sin, cos, pi
import bpy  # Thư viện điều khiển Blender
import bmesh  # Công cụ sửa lưới đỉnh trực tiếp
from mathutils import Matrix  # Ma trận để xoay và dời khối

PARTS = []  # Danh sách các khối thân nhà (sẽ gộp lại và nướng bóng)
GLASS = []  # Danh sách các khối kính (giữ riêng để ban đêm sáng đèn)
MATS = {}  # Bộ nhớ vật liệu theo màu, màu nào tạo rồi thì dùng lại
GROUP = ['body']  # Tên bộ phận đang vẽ (người có tay chân tách riêng để vung khi đi)


def reset():  # Xoá sạch cảnh Blender để vẽ model mới
    bpy.ops.wm.read_factory_settings(use_empty=True)  # Mở cảnh trống hoàn toàn
    PARTS.clear(); GLASS.clear(); MATS.clear()  # Xoá danh sách cũ


def lin(h):  # Đổi mã màu kiểu web (#rrggbb) sang màu tuyến tính Blender dùng
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]  # Tách 3 kênh đỏ, xanh lá, xanh dương ra số 0..1
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]  # Công thức chuẩn sRGB sang tuyến tính, thêm độ đục 1


def mat(color, rough=0.8, glass=False):  # Lấy (hoặc tạo) vật liệu theo màu
    key = color + ('g' if glass else '')  # Khoá tra cứu: màu và loại kính
    if key in MATS: return MATS[key]  # Có rồi thì dùng lại
    m = bpy.data.materials.new(('glass' if glass else 'm') + color)  # Tạo vật liệu mới, kính đặt tên bắt đầu bằng "glass"
    m.use_nodes = True  # Dùng hệ nút vật liệu
    p = m.node_tree.nodes['Principled BSDF']  # Nút vật liệu chính
    p.inputs['Base Color'].default_value = lin(color)  # Đặt màu nền
    p.inputs['Roughness'].default_value = 0.15 if glass else rough  # Kính bóng, tường nhám
    MATS[key] = m  # Ghi nhớ
    return m  # Trả vật liệu


def place(o, color, glass=False, rough=0.8):  # Gắn vật liệu và cho vào đúng danh sách
    o.data.materials.append(mat(color, rough, glass))  # Gắn vật liệu màu
    o.vertex_groups.new(name=GROUP[0]).add(list(range(len(o.data.vertices))), 1.0, 'REPLACE')  # Đánh dấu khối thuộc bộ phận nào
    (GLASS if glass else PARTS).append(o)  # Kính vào danh sách kính, còn lại vào thân
    return o  # Trả khối


def box(w, h, d, color, x=0, y=0, z=0, bev=0.012, glass=False, rough=0.8, seg=2):  # Khối hộp rộng w cao h sâu d, đáy đặt ở độ cao y, tâm (x, z)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -z, y + h / 2))  # Tạo hộp 1x1x1 (trục Blender: y ngược với z game, z là chiều cao)
    o = bpy.context.object  # Khối vừa tạo
    o.scale = (w, d, h)  # Kéo giãn đúng kích thước
    bpy.ops.object.transform_apply(scale=True)  # Chốt kích thước vào lưới đỉnh
    if bev > 0: bevel(o, bev, seg)  # Vát tròn cạnh nếu cần
    return place(o, color, glass, rough)  # Gắn màu và lưu


def bevel(o, amount, seg=2):  # Vát tròn các cạnh của 1 khối
    m = o.modifiers.new('bev', 'BEVEL')  # Thêm bộ vát cạnh
    m.width = amount; m.segments = seg; m.limit_method = 'ANGLE'  # Độ rộng vát, số nấc bo, chỉ vát cạnh gấp khúc
    m.harden_normals = False  # Giữ bóng sáng mềm ở cạnh
    apply(o)  # Chốt lại


def apply(o):  # Chốt tất cả bộ biến đổi của khối vào lưới đỉnh
    bpy.context.view_layer.objects.active = o  # Chọn khối làm khối đang sửa
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)  # Áp từng bộ biến đổi


def cut(o, w, h, d, x, y, z):  # Khoét 1 lỗ hộp vào khối o (làm cửa sổ, cửa ra vào lõm vào tường)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -z, y + h / 2))  # Tạo hộp làm dao khoét
    c = bpy.context.object  # Dao khoét
    c.scale = (w, d, h)  # Cỡ lỗ
    bpy.ops.object.transform_apply(scale=True)  # Chốt cỡ
    m = o.modifiers.new('cut', 'BOOLEAN')  # Phép trừ khối
    m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'  # Trừ dao khỏi tường, cách tính chính xác
    apply(o)  # Chốt lỗ vào tường
    bpy.data.objects.remove(c)  # Bỏ dao đi


def window(o, w, h, x, y, z, face='z', depth=0.03, frame='#f8f9fa', sill=True):  # Cửa sổ lõm: khoét tường, đặt kính phía trong, khung và bậu cửa
    if face == 'z':  # Cửa sổ ở mặt trước hoặc sau (vuông góc trục z)
        cut(o, w, h, depth * 2, x, y, z)  # Khoét lỗ xuyên vào tường 1 đoạn
        box(w, h, 0.01, '#cfe8ff', x, y, z - depth * 0.6, bev=0, glass=True)  # Tấm kính lùi vào trong
        box(0.012, h, 0.012, frame, x, y, z - depth * 0.5, bev=0)  # Song cửa dọc ở giữa
        if sill: box(w + 0.03, 0.014, 0.03, frame, x, y - 0.014, z + 0.005, bev=0.004)  # Bậu cửa nhô ra dưới chân cửa sổ
    else:  # Cửa sổ ở mặt hông (vuông góc trục x)
        cut(o, depth * 2, h, w, x, y, z)  # Khoét lỗ vào tường hông
        s = 1 if x > 0 else -1  # Hông phải hay hông trái
        box(0.01, h, w, '#cfe8ff', x - s * depth * 0.6, y, z, bev=0, glass=True)  # Kính lùi vào trong
        if sill: box(0.03, 0.014, w + 0.03, frame, x + s * 0.005, y - 0.014, z, bev=0.004)  # Bậu cửa


def smooth(o):  # Làm mặt cong trông tròn mịn thay vì gãy khúc
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o  # Chọn riêng khối này
    bpy.ops.object.shade_smooth()  # Bật bóng mịn
    return o  # Trả khối


def cyl(r, h, color, x=0, y=0, z=0, n=12, axis='y', bev=0.004):  # Khối trụ bán kính r cao h, mặc định dựng đứng
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=h, location=(x, -z, y + (h / 2 if axis == 'y' else 0)))  # Tạo trụ
    o = bpy.context.object  # Trụ vừa tạo
    if axis == 'x': o.rotation_euler = (0, math.pi / 2, 0)  # Nằm ngang dọc trục x
    if axis == 'z': o.rotation_euler = (math.pi / 2, 0, 0)  # Nằm ngang dọc trục z
    bpy.ops.object.transform_apply(rotation=True)  # Chốt góc xoay
    if bev > 0: bevel(o, bev, 1)  # Vát nhẹ mép
    return place(o, color)  # Gắn màu


def ball(r, color, x=0, y=0, z=0, sub=2, sy=1):  # Khối cầu (bụi cây, tán lá), sy = độ dẹt theo chiều cao
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=(x, -z, y + r * sy))  # Tạo cầu từ tam giác đều
    o = bpy.context.object  # Cầu vừa tạo
    o.scale = (1, 1, sy); bpy.ops.object.transform_apply(scale=True)  # Ép dẹt nếu cần
    return place(o, color, rough=0.95)  # Gắn màu, rất nhám như lá


def frustum(w, d, h, rl, rd, x, y, z):  # Khối chóp cụt: đáy w x d, đỉnh là hình chữ nhật rl x rd, cao h
    mesh = bpy.data.meshes.new('roof')  # Lưới rỗng
    bm = bmesh.new()  # Bộ dựng lưới
    base = [bm.verts.new((x + sx * w / 2, -z + sz * d / 2, y)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]  # 4 góc đáy
    top = [bm.verts.new((x + sx * rl / 2, -z + sz * rd / 2, y + h)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]  # 4 góc đỉnh
    for a in range(4): bm.faces.new((base[a], base[(a + 1) % 4], top[(a + 1) % 4], top[a]))  # 4 mặt dốc
    bm.faces.new(top[::-1]); bm.faces.new(base)  # Mặt đỉnh và mặt đáy cho kín
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)  # Lật các mặt cho đều quay ra ngoài (mặt quay vào trong sẽ bị nướng thành đen)
    bm.to_mesh(mesh); bm.free()  # Ghi vào lưới
    o = bpy.data.objects.new('roof', mesh); bpy.context.collection.objects.link(o)  # Đưa vào cảnh
    return o  # Trả khối


def hip(w, d, h, color, x=0, y=0, z=0, over=0.04, rows=4, ridge_color='#c92a2a'):  # Mái ngói 4 mái có gờ ngói ngang và sống mái
    W, D = w + over * 2, d + over * 2  # Mái đua ra khỏi tường
    rl = max(0.01, W - D)  # Chiều dài sống mái (mái 4 mặt dốc đều nhau)
    o = frustum(W, D, h, rl, 0.012, x, y, z)  # Khối mái chính
    bevel(o, 0.006, 1); place(o, color, rough=0.6)  # Vát nhẹ, gắn màu ngói
    for i in range(1, rows):  # Các gờ ngói ngang chạy quanh mái
        t = i / rows  # Vị trí độ cao gờ (0 chân mái, 1 đỉnh)
        k = 1 - t  # Tỉ lệ thu hẹp tại độ cao đó
        ww, dd = rl + (W - rl) * k, 0.012 + (D - 0.012) * k  # Kích thước mái tại độ cao gờ
        s = frustum(ww + 0.012, dd + 0.012, h / rows * 0.35, rl + (W - rl) * (k - 0.35 / rows) + 0.012, 0.012 + (D - 0.012) * (k - 0.35 / rows) + 0.012, x, y + h * t - 0.004, z)  # Gờ mỏng ôm theo mặt dốc, nhô ra 1 chút
        place(s, color, rough=0.6)  # Cùng màu ngói (bóng đổ của gờ tạo hàng ngói)
    box(rl + 0.02, 0.016, 0.022, ridge_color, x, y + h - 0.006, z, bev=0.005)  # Sống mái màu đậm


def car(x, z, color, rot=0.0, scale=1.0):  # Xe hơi kiểu mới, nhỏ hơn bản cũ khoảng 30%, đầu xe hướng +x khi rot = 0
    start = len(PARTS); gstart = len(GLASS)  # Nhớ vị trí để xoay riêng các khối của xe
    L, W = 0.21 * scale, 0.105 * scale  # Dài và rộng thân xe
    box(L, 0.04 * scale, W, color, 0, 0.018 * scale, 0, bev=0.012 * scale, rough=0.35, seg=3)  # Thân dưới bóng loáng
    box(L * 0.55, 0.035 * scale, W * 0.86, '#2b2d42', -0.01 * scale, 0.056 * scale, 0, bev=0.012 * scale, glass=True, seg=2)  # Cabin kính
    box(L * 0.5, 0.008 * scale, W * 0.8, color, -0.012 * scale, 0.09 * scale, 0, bev=0.003 * scale, rough=0.35)  # Nóc xe
    for sx in (-1, 1):  # Bánh trước và sau
        for sz in (-1, 1):  # Bánh trái và phải
            cyl(0.02 * scale, 0.016 * scale, '#212529', sx * L * 0.3, 0.02 * scale, sz * W * 0.47, n=10, axis='z', bev=0.003 * scale)  # Bánh xe đen
    for sz in (-1, 1):  # 2 bên đầu và đuôi xe
        box(0.006 * scale, 0.012 * scale, 0.022 * scale, '#fff3b0', L / 2, 0.04 * scale, sz * W * 0.32, bev=0, glass=True)  # Đèn pha (sáng ban đêm)
        box(0.006 * scale, 0.012 * scale, 0.022 * scale, '#e03131', -L / 2, 0.04 * scale, sz * W * 0.32, bev=0)  # Đèn hậu đỏ
    for o in PARTS[start:] + GLASS[gstart:]:  # Xoay và dời cả chiếc xe tới chỗ đậu
        cx, cy = o.location.x, o.location.y  # Vị trí khối trong xe (trục Blender)
        o.matrix_world = Matrix.Translation((x, -z, 0)) @ Matrix.Rotation(rot, 4, 'Z') @ o.matrix_world  # Xoay quanh gốc xe rồi dời tới (x, z)


def join(objs, name):  # Gộp nhiều khối thành 1 khối
    bpy.ops.object.select_all(action='DESELECT')  # Bỏ chọn hết
    for o in objs: o.select_set(True)  # Chọn các khối cần gộp
    bpy.context.view_layer.objects.active = objs[0]  # Khối đầu tiên làm gốc
    bpy.ops.object.join()  # Gộp
    o = bpy.context.object; o.name = name  # Đặt tên khối gộp
    return o  # Trả khối gộp


def bake_and_export(path, tex=1024, samples=96, pivots=None):  # Nướng bóng khuất vào ảnh màu rồi xuất file .glb; pivots = khớp xoay của từng bộ phận tách riêng
    for o in GLASS: o.vertex_groups.new(name='glow').add(list(range(len(o.data.vertices))), 1.0, 'REPLACE')  # Đánh dấu các đỉnh kính và đèn (sáng ban đêm)
    body = join(PARTS + GLASS, 'body')  # Gộp thân và kính thành 1 khối (kính cũng được nướng bóng)
    glass = None  # Không còn khối kính riêng
    mark = body.data.color_attributes.new('mark', 'BYTE_COLOR', 'POINT')  # Lớp màu đánh dấu: trắng = thân, đen = kính hoặc đèn
    gi = body.vertex_groups['glow'].index if 'glow' in body.vertex_groups else -1  # Số thứ tự nhóm đánh dấu kính
    for v in body.data.vertices: mark.data[v.index].color = (0, 0, 0, 1) if any(g.group == gi for g in v.groups) else (1, 1, 1, 1)  # Tô màu đánh dấu cho từng đỉnh
    bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body  # Chỉ chọn thân
    uv = body.data.uv_layers.new(name='bake')  # Tạo lớp toạ độ ảnh mới để trải phẳng bề mặt
    body.data.uv_layers.active = uv  # Dùng lớp mới
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')  # Vào chế độ sửa, chọn hết mặt
    bpy.ops.uv.smart_project(angle_limit=math.radians(80), island_margin=0.01)  # Trải phẳng các mặt lên ảnh, không chồng nhau
    bpy.ops.object.mode_set(mode='OBJECT')  # Về chế độ thường
    for l in list(body.data.uv_layers):  # Xoá các lớp toạ độ ảnh cũ chồng chéo
        if l.name != 'bake': body.data.uv_layers.remove(l)  # Giữ lại lớp vừa trải
    img = bpy.data.images.new('bake', tex, tex)  # Ảnh trống để nướng màu vào
    for m in [m for m in body.data.materials if m]:  # Mỗi vật liệu của thân (bỏ ô trống)
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img  # Thêm nút ảnh đích
        m.node_tree.nodes.active = n  # Đặt làm đích nướng
    sc = bpy.context.scene  # Cảnh hiện tại
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples  # Dùng bộ dựng hình Cycles chạy bằng CPU
    w = bpy.data.worlds.new('w'); w.use_nodes = True; sc.world = w  # Bầu trời
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (1, 1, 1, 1)  # Trời trắng đều: chỉ còn bóng ở chỗ bị che khuất
    if glass: glass.hide_render = False  # Kính vẫn che ánh sáng khi nướng
    sc.render.bake.margin = 8  # Tràn màu ra mép mảnh để không lộ viền
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT', 'COLOR'})  # Nướng: màu gốc nhân độ sáng thực tế (có bóng khuất)
    base = bpy.data.materials.new('baked'); base.use_nodes = True  # Vật liệu mới chỉ dùng ảnh đã nướng
    nt = base.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img  # Nút ảnh
    nt.links.new(t.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])  # Nối ảnh vào màu nền
    nt.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.8  # Nhám
    body.data.materials.clear(); body.data.materials.append(base)  # Thay hết vật liệu cũ bằng 1 vật liệu ảnh
    for name, (px, py, pz) in (pivots or {}).items():  # Tách từng bộ phận (tay, chân) ra thành khối riêng
        bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body  # Chọn thân
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT')  # Vào chế độ sửa, bỏ chọn hết
        body.vertex_groups.active_index = body.vertex_groups[name].index; bpy.ops.object.vertex_group_select()  # Chọn các đỉnh thuộc bộ phận này
        bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')  # Tách ra khối mới
        part = [o for o in bpy.context.selected_objects if o != body][0]; part.name = name  # Khối vừa tách, đặt tên bộ phận
        bpy.ops.object.select_all(action='DESELECT'); part.select_set(True); bpy.context.view_layer.objects.active = part  # Chọn riêng bộ phận
        bpy.context.scene.cursor.location = (px, -pz, py)  # Đặt con trỏ tại khớp (vai hoặc hông)
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')  # Dời gốc xoay của bộ phận về khớp
    bpy.ops.object.select_all(action='SELECT')  # Chọn tất cả để xuất
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=88, export_vertex_color='NAME', export_vertex_color_name='mark')  # Xuất file .glb (ảnh nén JPEG cho nhẹ)
