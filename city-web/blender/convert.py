# Dựng lại các model của game trong Blender: vát cạnh từng khối, nướng bóng khuất, xuất .glb vào src/models
# Chạy: node blender/dump.mjs  rồi  <python có cài bpy> blender/convert.py [tên model ...]
import os, sys, json, math  # Đường dẫn, đọc JSON, toán
sys.path.insert(0, os.path.dirname(__file__))  # Cho phép nạp kit.py cùng thư mục
import bpy, bmesh  # Điều khiển Blender, sửa lưới
from kit import reset, place, bake_and_export, PARTS, GLASS  # Công cụ dùng chung

HERE = os.path.dirname(__file__)  # Thư mục chứa script
OUT = os.path.join(HERE, '..', 'src', 'models')  # Thư mục xuất model
HANDMADE = {'house_blue', 'house_blue-nocar', 'house_orange', 'house_orange-nocar'}  # Model vẽ tay riêng (models.py lo), không chuyển tự động
KEEP_FLAT = {'wake'}  # Model mỏng như tờ giấy, nướng bóng bị viền đen nên giữ bản phẳng của game
fname = lambda n: ''.join(c if c.isalnum() or c in '_-' else '_' for c in n)  # Tên file từ tên model (bỏ ký tự lạ như #)


def add_part(p, dx=0.0, dz=0.0, rot=0.0):  # Dựng 1 khối từ danh sách đỉnh; dx, dz, rot = dời và xoay thêm (dùng khi ghép xe vào nhà vẽ tay)
    pos = p['pos']; n = len(pos) // 3  # Toạ độ phẳng và số đỉnh
    c, s = math.cos(rot), math.sin(rot)  # Sin cos góc xoay
    verts = []  # Danh sách đỉnh theo trục Blender
    for i in range(n):  # Mỗi đỉnh
        x, y, z = pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]  # Toạ độ game (y là chiều cao)
        x, z = x * c + z * s + dx, -x * s + z * c + dz  # Xoay quanh trục đứng rồi dời (giống rotateY của Three.js)
        verts.append((x, -z, y))  # Đổi sang trục Blender: z game thành -y, y game thành z
    idx = p['idx'] or list(range(n))  # Thứ tự nối đỉnh (khối không có thì 3 đỉnh liên tiếp là 1 tam giác)
    faces = [tuple(idx[i:i + 3]) for i in range(0, len(idx), 3)]  # Các tam giác
    me = bpy.data.meshes.new('p'); me.from_pydata(verts, [], faces)  # Tạo lưới
    bm = bmesh.new(); bm.from_mesh(me)  # Mở lưới để sửa
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)  # Gộp các đỉnh trùng nhau (khối của Three.js tách đỉnh theo mặt) để vát cạnh được
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1), verts=bm.verts, edges=bm.edges)  # Gộp các tam giác cùng mặt phẳng thành 1 mặt (vát cạnh đẹp hơn)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)  # Cho mọi mặt quay ra ngoài
    bm.to_mesh(me); bm.free()  # Ghi lại
    o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o)  # Đưa vào cảnh
    dims = sorted(o.dimensions)  # Kích thước khối từ nhỏ tới lớn
    amt = min(0.014, dims[0] * 0.22, dims[1] * 0.12)  # Độ vát: tối đa 0,014, khối mỏng thì vát ít
    if amt > 0.0015 and len(me.polygons) <= 40:  # Chỉ vát khối dạng hộp, nón, trụ ít mặt (khối cầu nhiều mặt thì thôi)
        m = o.modifiers.new('bev', 'BEVEL'); m.width = amt; m.segments = 2; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(40)  # Vát các cạnh gấp khúc
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='bev')  # Chốt
    return place(o, p['color'], glass=bool(p['glow']), rough=0.5 if p['glow'] else 0.8)  # Gắn màu, kính và đèn vào nhóm sáng ban đêm


def tex_size(parts):  # Chọn cỡ ảnh nướng theo độ to của model
    xs = [v for p in parts for v in p['pos'][0::3]]; zs = [v for p in parts for v in p['pos'][2::3]]  # Mọi toạ độ x và z
    span = max(max(xs) - min(xs), max(zs) - min(zs))  # Bề ngang lớn nhất
    return 256 if span < 0.7 else 512 if span < 1.4 else 1024  # Đồ nhỏ 256, 1 ô 512, to hơn 1024 điểm ảnh


def convert(name, parts):  # Dựng, nướng và xuất 1 model
    reset()  # Cảnh trống
    for p in parts: add_part(p)  # Dựng từng khối
    bake_and_export(os.path.join(OUT, fname(name) + '.glb'), tex=tex_size(parts), samples=40)  # Nướng bóng và xuất
    print('xong', name, flush=True)  # Báo xong


if __name__ == '__main__':  # Khi chạy trực tiếp
    data = json.load(open(os.path.join(HERE, 'parts.json')))  # Đọc danh sách khối
    want = sys.argv[1:] or [n for n in data if n not in HANDMADE and n not in KEEP_FLAT]  # Chỉ chuyển các model được nêu tên, không nêu thì chuyển hết (trừ model vẽ tay)
    for n in want: convert(n, data[n])  # Chuyển từng model
