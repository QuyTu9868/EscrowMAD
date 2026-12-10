// Biểu tượng pixel art tự vẽ: mỗi biểu tượng là lưới 12x12, mỗi chữ cái là 1 màu, dấu chấm là trong suốt. Đổi ra hình SVG để hiện trên nút
const PALETTE = { k: '#2b2b2b', y: '#ffd23f', o: '#d99a1e', O: '#f77f00', w: '#ffffff', s: '#f1c27d', b: '#3a86ff', l: '#a9def9', g: '#8d99ae', d: '#495057', r: '#e63946', G: '#52b788', D: '#2d6a4f', B: '#8d5524' }; // Bảng màu: k viền đen, y vàng, o vàng đậm, O cam, w trắng, s da, b xanh dương, l xanh nhạt, g xám, d xám đậm, r đỏ, G xanh lá, D xanh lá đậm, B nâu

const ICONS = { // Các biểu tượng, mỗi cái 12 dòng 12 ký tự
  gold: ['...kkkkkk...', '..kyyyyyyk..', '.kyywyyyyok.', 'kyywyooyyyok', 'kyyyyoyyyyok', 'kyyyyoyyyyok', 'kyyyyoyyyyok', 'kyyyyoyyyyok', 'kyyyyooyyyok', '.kyyyyyyyok.', '..kooooook..', '...kkkkkk...'], // Đồng vàng
  pop: ['....kkkk....', '...kssssk...', '...kssssk...', '....kkkk....', '..kkbbbbkk..', '.kbbbbbbbbk.', '.kbkbbbbkbk.', '.kbkbbbbkbk.', '.kkkddddkkk.', '...kddddk...', '...kdkkdk...', '...kk..kk...'], // Người dân
  energy: ['......kkkk..', '.....kyyyk..', '....kyyyk...', '...kyyyk....', '..kyyyykkk..', '.kyyyyyyyk..', '..kkkyyyk...', '....kyyk....', '...kyyk.....', '..kyyk......', '..kyk.......', '..kk........'], // Tia điện
  level: ['.....kk.....', '....kyyk....', '....kyyk....', 'kkkkyyyykkkk', 'kyyyyyyyyyyk', '.kyyyyyyyyk.', '..kyyyyyyk..', '..kyyyyyyk..', '.kyyykkyyyk.', '.kyyk..kyyk.', 'kyyk....kyyk', 'kkk......kkk'], // Ngôi sao cấp
  daily: ['..kk....kk..', 'kkkkkkkkkkkk', 'krrrrrrrrrrk', 'krrrrrrrrrrk', 'kkkkkkkkkkkk', 'kwwwwwwwwwwk', 'kwwwwwwwwGwk', 'kwwwwwwwGGwk', 'kwGwwwwGGwwk', 'kwGGwwGGwwwk', 'kwwGGGGwwwwk', 'kkkkkkkkkkkk'], // Lịch có dấu tích
  menu: ['............', 'kkkkkkkkkkkk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk', '............', 'kkkkkkkkkkkk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk', '............', 'kkkkkkkkkkkk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk'], // 3 vạch menu
  look: ['..kkkk......', '.kllllk.....', 'kllwlllk....', 'klwllllk....', 'kllllllk....', 'kllllllk....', '.kllllk.....', '..kkkkBk....', '......kBk...', '.......kBk..', '........kBk.', '.........kk.'], // Kính lúp
  road: ['kgdddwwdddgk', 'kgdddwwdddgk', 'kgdddwwdddgk', 'kgddddddddgk', 'kgddddddddgk', 'kgdddwwdddgk', 'kgdddwwdddgk', 'kgdddwwdddgk', 'kgddddddddgk', 'kgddddddddgk', 'kgdddwwdddgk', 'kgdddwwdddgk'], // Mặt đường có vạch giữa
  sell: ['....kkkk....', '.....kk.....', '....kBBk....', '...kBBBBk...', '..kBBBBBBk..', '.kBBkyykBBk.', '.kBkyoyykBk.', '.kBkyoyykBk.', '.kBBkyykBBk.', '.kBBBBBBBBk.', '..kBBBBBBk..', '...kkkkkk...'], // Túi tiền (bán)
  land: ['..kkkkkk....', '..krrrrrk...', '..krrrrrrk..', '..krrrrrk...', '..kkkkkk....', '..k.........', '..k.........', '..k.........', '..k.........', 'GGkGGGGGGGGG', 'GDDGGDGGDGGG', 'DDDDDDDDDDDD'], // Cờ cắm trên đất (mua đất)
  home: ['.....kk.....', '....krrk....', '...krrrrk...', '..krrrrrrk..', '.krrrrrrrrk.', 'kkkkkkkkkkkk', '.kwwwwwwwwk.', '.kwllwwBBwk.', '.kwllwwBBwk.', '.kwwwwwBBwk.', '.kwwwwwBBwk.', '.kkkkkkkkkk.'], // Ngôi nhà (tab Nhà ở)
  biz: ['kkkkkkkkkkkk', 'krwrwrwrwrwk', 'krwrwrwrwrwk', 'kkkkkkkkkkkk', '.kwwwwwwwwk.', '.kllllwBBwk.', '.kllllwBBwk.', '.kllllwBBwk.', '.kwwwwwBBwk.', '.kwwwwwBBwk.', '.kwwwwwBBwk.', 'kkkkkkkkkkkk'], // Cửa hàng mái sọc (tab Kinh doanh)
  public: ['....kkkk....', '..kkGGGGkk..', '.kGGGGGGGGk.', 'kGGGDGGGGGGk', 'kGGGGGGDGGGk', 'kGDGGGGGGGGk', '.kGGGGGGDGk.', '..kkGBBGkk..', '....kBBk....', '....kBBk....', '...kBBBBk...', '..kkkkkkkk..'], // Cây xanh (tab Công cộng)
  upgrade: ['.....kk.....', '....kGGk....', '...kGGGGk...', '..kGGGGGGk..', '.kGGGGGGGGk.', 'kkkkGGGGkkkk', '...kGGGGk...', '...kGGGGk...', '...kGGGGk...', '...kGGGGk...', '...kGGGGk...', '...kkkkkk...'], // Mũi tên xanh đi lên (nâng cấp)
  close: ['kk........kk', 'krk......krk', '.krk....krk.', '..krk..krk..', '...krkkrk...', '....krrk....', '....krrk....', '...krkkrk...', '..krk..krk..', '.krk....krk.', 'krk......krk', 'kk........kk'], // Dấu X đỏ (đóng)
  lock: ['....kkkk....', '...kggggk...', '..kgk..kgk..', '..kgk..kgk..', '..kgk..kgk..', 'kkkkkkkkkkkk', 'kyyyyyyyyyyk', 'kyyyykkyyyyk', 'kyyyykkyyyyk', 'kyyyyykyyyyk', 'kyyyyyyyyyyk', 'kkkkkkkkkkkk'], // Ổ khoá (chưa mở)
  sound: ['......k.....', '.....kk.....', '....kwk..k..', 'kkkkwwk...k.', 'kwwwwwk.k..k', 'kwwwwwk..k.k', 'kwwwwwk..k.k', 'kwwwwwk.k..k', 'kkkkwwk...k.', '....kwk..k..', '.....kk.....', '......k.....'], // Loa
  save: ['kkkkkkkkkkk.', 'kbkwwwwwkbbk', 'kbkwwwkwkbbk', 'kbkwwwkwkbbk', 'kbkkkkkkkbbk', 'kbbbbbbbbbbk', 'kbkkkkkkkkbk', 'kbkwwwwwwkbk', 'kbkwwwwwwkbk', 'kbkwwwwwwkbk', 'kbkwwwwwwkbk', 'kkkkkkkkkkkk'], // Đĩa mềm (lưu)
  newgame: ['....kkkk....', '....kGGk....', '....kGGk....', '....kGGk....', 'kkkkkGGkkkkk', 'kGGGGGGGGGGk', 'kGGGGGGGGGGk', 'kkkkkGGkkkkk', '....kGGk....', '....kGGk....', '....kGGk....', '....kkkk....'], // Dấu cộng (ván mới)
  city: ['......kkkkk.', '......kwlwk.', '......kwwwk.', '.kkkk.kwlwk.', '.kwlk.kwwwk.', '.kwwk.kwlwk.', '.kwlkkkwwwk.', '.kwwkwkwlwk.', '.kwlkwkwwwk.', '.kwwkwkwlwk.', 'kkkkkkkkkkkk', 'DDDDDDDDDDDD'], // Toà nhà (thành phố 2)
  disaster: ['.....k......', '....kOk.....', '....kOrk....', '...kOrrk....', '..kOrrrOk...', '..kOrryrOk..', '.kOrryyrOk..', '.krOyyyyrk..', '.kryyyyyrk..', '.kryywyyrk..', '..krryyrk...', '...kkkkk....'], // Ngọn lửa (thảm hoạ)
  full: ['kkkkk..kkkkk', 'kwwwk..kwwwk', 'kwkk....kkwk', 'kwk......kwk', 'kk........kk', '............', '............', 'kk........kk', 'kwk......kwk', 'kwkk....kkwk', 'kwwwk..kwwwk', 'kkkkk..kkkkk'], // 4 góc (toàn màn hình)
  help: ['...kkkkkk...', '..kbbbbbbk..', '.kbbkkkkbbk.', '.kbk....kbk.', '.kkk...kbbk.', '......kbbk..', '.....kbbk...', '.....kbbk...', '.....kkkk...', '.....kkkk...', '.....kbbk...', '.....kkkk...'], // Dấu hỏi (hướng dẫn)
}; // Hết danh sách biểu tượng
ICONS.power = ICONS.energy; // Tab Điện dùng chung hình tia điện
ICONS.bulldoze = ICONS.sell; // Công cụ Bán dùng túi tiền

const svgCache = new Map(); // Lưu hình đã đổi để không đổi lại
export function icon(name, cls = 'ico') { // Trả về đoạn SVG của 1 biểu tượng để chèn vào nút
  if (!svgCache.has(name)) { // Chưa đổi lần nào
    const rows = ICONS[name] || ICONS.help, rects = []; // Lấy lưới (tên lạ thì dùng dấu hỏi)
    rows.forEach((row, y) => { // Duyệt từng dòng
      for (let x = 0; x < row.length;) { // Duyệt từng ô trong dòng
        const c = row[x]; let n = 1; while (row[x + n] === c) n++; // Gộp các ô cùng màu nằm liền nhau thành 1 hình chữ nhật cho nhẹ
        if (c !== '.') rects.push(`<rect x="${x}" y="${y}" width="${n}" height="1" fill="${PALETTE[c]}"/>`); // Ô không trong suốt thì vẽ
        x += n; // Nhảy qua đoạn vừa gộp
      } // Hết dòng
    }); // Hết lưới
    svgCache.set(name, `viewBox="0 0 12 12" shape-rendering="crispEdges">${rects.join('')}</svg>`); // Lưu phần thân SVG (pixel vuông sắc nét)
  } // Hết đổi
  return `<svg class="${cls}" ${svgCache.get(name)}`; // Ghép thẻ mở SVG kèm lớp trang trí
} // Hết hàm biểu tượng
