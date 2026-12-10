# Ghép các khung ảnh hiệu ứng (blender/fx_frames/<tên>/00.png...) thành 1 tấm ảnh lưới WebP cho mỗi hiệu ứng, kèm file thông số src/fx/fx.json
# Chạy bằng python thường có Pillow: python3 blender/fx_pack.py
import glob  # Tìm file theo mẫu tên
import json  # Đọc ghi thông số
import math  # Căn bậc 2 để chia lưới
import os  # Đường dẫn thư mục
from PIL import Image  # Thư viện xử lý ảnh

HERE = os.path.dirname(os.path.abspath(__file__))  # Thư mục blender/
SRC = os.path.join(HERE, 'fx_frames')  # Nơi có các khung ảnh
DST = os.path.join(HERE, '..', 'src', 'fx')  # Nơi lưu ảnh lưới cho game
os.makedirs(DST, exist_ok=True)  # Tạo thư mục nếu chưa có
meta = {}  # Thông số mọi hiệu ứng
for d in sorted(glob.glob(os.path.join(SRC, '*'))):  # Từng hiệu ứng
    name = os.path.basename(d)  # Tên hiệu ứng
    frames = [Image.open(f).convert('RGBA') for f in sorted(glob.glob(os.path.join(d, '*.png')))]  # Đọc các khung theo thứ tự
    w, h = frames[0].size  # Cỡ 1 khung
    cols = math.ceil(math.sqrt(len(frames))); rows = math.ceil(len(frames) / cols)  # Chia lưới gần vuông
    sheet = Image.new('RGBA', (cols * w, rows * h), (0, 0, 0, 0))  # Tấm ảnh lưới trong suốt
    for i, f in enumerate(frames): sheet.paste(f, ((i % cols) * w, (i // cols) * h))  # Dán từng khung vào ô của nó
    sheet.save(os.path.join(DST, name + '.webp'), 'WEBP', quality=88, alpha_quality=90, method=6)  # Lưu WebP (nhẹ, giữ trong suốt)
    m = json.load(open(os.path.join(d, 'meta.json')))  # Thông số Blender ghi ra
    m.update(cols=cols, rows=rows)  # Thêm số cột, số hàng của lưới
    meta[name] = m  # Ghi lại
    print(name, len(frames), 'khung', sheet.size)  # Báo
json.dump(meta, open(os.path.join(DST, 'fx.json'), 'w'), indent=1)  # Ghi file thông số
