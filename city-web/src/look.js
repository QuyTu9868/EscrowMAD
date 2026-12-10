// Các "nút vặn" dùng chung cho chương trình vẽ (shader): thời gian, gió, tuyết phủ, màu lá theo mùa, độ tối. Vòng lặp game đổi số ở đây, mọi chất liệu đọc theo
import * as THREE from 'three'; // Thư viện vẽ 3D

export const U = { // Các giá trị dùng chung (uniform: số gửi vào card đồ hoạ, đổi 1 chỗ thì mọi vật thể cùng đổi)
  time: { value: 0 }, // Thời gian chạy game (giây), dùng cho sóng nước, cây lắc, thác chảy
  wind: { value: 1 }, // Sức gió: 1 bình thường, lớn hơn khi mưa bão
  snow: { value: 0 }, // Độ phủ tuyết 0..1 trên mặt hướng lên trời (mái nhà, ngọn cây, đất)
  night: { value: 0 }, // Độ tối 0 ban ngày, 1 nửa đêm
  leaf: { value: new THREE.Color('#d9822b') }, // Màu lá theo mùa (cam mùa thu, hồng mùa xuân, nâu mùa đông)
  leaf2: { value: new THREE.Color('#c0392b') }, // Màu lá thứ 2 để các cây khác nhau một chút
  leafAmt: { value: 0 }, // Mức đổi màu lá 0..1
  leafCut: { value: 0.3 }, // Chỉ những cây có số ngẫu nhiên lớn hơn mức này mới đổi màu (mùa xuân chỉ vài cây ra hoa)
}; // Hết danh sách

const SNOW_VERT = '#include <defaultnormal_vertex>\nvUp = normalize((vec4(transformedNormal, 0.0) * viewMatrix).xyz).y;'; // Tính mặt này hướng lên trời bao nhiêu (1 là nằm ngang, 0 là thẳng đứng)
const SNOW_FRAG = '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.96, 1.0), uSnow * smoothstep(0.55, 0.85, vUp));'; // Mặt hướng lên thì pha trắng theo độ phủ tuyết

export function addSnow(sh) { // Thêm tuyết phủ vào 1 chương trình vẽ (gọi trong onBeforeCompile)
  sh.uniforms.uSnow = U.snow; // Gắn độ phủ tuyết
  sh.vertexShader = 'varying float vUp;\n' + sh.vertexShader.replace('#include <defaultnormal_vertex>', SNOW_VERT); // Truyền độ hướng lên từ đỉnh sang điểm ảnh
  sh.fragmentShader = 'uniform float uSnow;\nvarying float vUp;\n' + sh.fragmentShader.replace('#include <color_fragment>', SNOW_FRAG); // Pha màu tuyết
} // Hết thêm tuyết

export function snowyMaterial(mat, key) { // Gắn tuyết phủ cho 1 chất liệu thường (mặt đất, cỏ)
  mat.onBeforeCompile = addSnow; // Sửa chương trình vẽ trước khi dịch
  mat.customProgramCacheKey = () => 'snow-' + key; // Tên riêng để Three.js không nhầm với chất liệu khác
  return mat; // Trả về chất liệu
} // Hết gắn tuyết

export function treeMaterial(leafy, map = null) { // Chất liệu cây: lắc theo gió, phủ tuyết, cây tán tròn đổi màu lá theo mùa (cây thông thì không); map = ảnh màu nướng từ Blender
  const mat = new THREE.MeshLambertMaterial(map ? { map } : { vertexColors: true, flatShading: true }); // Có ảnh Blender thì lấy màu từ ảnh, không thì màu theo đỉnh kiểu cũ
  mat.onBeforeCompile = (sh) => { // Sửa chương trình vẽ
    addSnow(sh); sh.uniforms.uTime = U.time; sh.uniforms.uWind = U.wind; // Tuyết, thời gian, gió
    Object.assign(sh.uniforms, { uLeaf: U.leaf, uLeaf2: U.leaf2, uLeafAmt: U.leafAmt, uLeafCut: U.leafCut }); // Màu lá theo mùa
    sh.vertexShader = 'uniform float uTime;\nuniform float uWind;\nvarying float vRnd;\n' + sh.vertexShader.replace('#include <begin_vertex>', [ // Thêm phần lắc cây
      '#include <begin_vertex>', // Giữ dòng gốc: lấy toạ độ đỉnh
      'vec4 ip = instanceMatrix[3];', // Vị trí cây này trên bản đồ (mỗi cây lắc lệch nhịp nhau)
      'float hh = max(position.y - 0.25, 0.0);', // Càng lên ngọn càng lắc nhiều, gốc đứng yên
      'transformed.x += sin(uTime * 1.6 + ip.x * 0.37 + ip.z * 0.21) * 0.05 * uWind * hh;', // Lắc qua lại theo trục x
      'transformed.z += cos(uTime * 1.3 + ip.x * 0.19 - ip.z * 0.33) * 0.035 * uWind * hh;', // Lắc nhẹ theo trục z
      'vRnd = fract(sin(dot(ip.xz, vec2(12.9898, 78.233))) * 43758.5453);', // Số ngẫu nhiên cố định cho mỗi cây
    ].join('\n')); // Ghép các dòng
    sh.fragmentShader = 'uniform vec3 uLeaf;\nuniform vec3 uLeaf2;\nuniform float uLeafAmt;\nuniform float uLeafCut;\nvarying float vRnd;\n' + sh.fragmentShader.replace('#include <color_fragment>', [ // Thêm phần đổi màu lá
      '#include <color_fragment>', // Giữ dòng gốc: lấy màu đỉnh
      leafy ? 'float leafy = step(diffuseColor.r * 1.25, diffuseColor.g) * step(uLeafCut, vRnd);' : 'float leafy = 0.0;', // Chỉ đổi phần lá xanh của cây được chọn (thân nâu giữ nguyên)
      'vec3 lc = mix(uLeaf, uLeaf2, fract(vRnd * 7.0)) * (0.85 + 0.3 * vRnd);', // Mỗi cây 1 sắc lá hơi khác
      'diffuseColor.rgb = mix(diffuseColor.rgb, lc, uLeafAmt * leafy);', // Pha màu lá theo mùa (tuyết phủ lên sau, nhờ addSnow ở trên)
    ].join('\n')); // Ghép các dòng
  }; // Hết sửa chương trình vẽ
  mat.customProgramCacheKey = () => 'tree-' + leafy; // Tên riêng cho 2 loại cây
  return mat; // Trả về chất liệu
} // Hết chất liệu cây

export function waterMaterial() { // Mặt nước có vệt sáng lăn tăn trôi theo dòng
  const mat = new THREE.MeshPhongMaterial({ color: '#3d9ad1', specular: '#bfe6ff', shininess: 70, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); // Nước xanh bóng, kéo về phía camera để không nhấp nháy với đất
  mat.onBeforeCompile = (sh) => { // Sửa chương trình vẽ
    sh.uniforms.uTime = U.time; sh.uniforms.uNight = U.night; // Thời gian và độ tối
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;'); // Truyền vị trí thật của điểm trên mặt nước
    sh.fragmentShader = 'uniform float uTime;\nuniform float uNight;\nvarying vec3 vWP;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', [ // Thêm vệt sáng
      'float w1 = sin(vWP.x * 1.7 + vWP.z * 0.6 - uTime * 1.2);', // Lớp sóng 1
      'float w2 = sin(vWP.x * -0.8 + vWP.z * 2.1 - uTime * 2.0);', // Lớp sóng 2 trôi nhanh hơn theo dòng chảy (về phía Nam)
      'float sp = smoothstep(1.5, 1.95, w1 + w2);', // Chỗ 2 sóng cùng dâng thì loé sáng
      'gl_FragColor.rgb += sp * 0.22 * (1.0 - 0.7 * uNight);', // Cộng vệt sáng (ban đêm mờ hơn)
      '#include <dithering_fragment>', // Giữ dòng gốc
    ].join('\n')); // Ghép các dòng
  }; // Hết sửa chương trình vẽ
  mat.customProgramCacheKey = () => 'water'; // Tên riêng
  return mat; // Trả về chất liệu
} // Hết mặt nước

export function fallMaterial() { // Thác nước: các vệt trắng chảy xuống liên tục
  return new THREE.ShaderMaterial({ // Chương trình vẽ tự viết, đơn giản
    uniforms: { uTime: U.time }, transparent: true, depthWrite: false, // Dùng thời gian chung, cho phép trong suốt
    vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', // Truyền toạ độ trên tấm thác
    fragmentShader: [ // Tô màu từng điểm của thác
      'uniform float uTime;\nvarying vec2 vUv;', // Nhận thời gian và toạ độ
      'void main() {', // Bắt đầu
      '  float s = sin(vUv.x * 40.0 + sin(vUv.x * 9.0) * 3.0) * 0.5 + 0.5;', // Các sọc dọc
      '  float f = fract(vUv.y * 3.0 + uTime * 1.6 + s * 0.4);', // Sọc trôi xuống theo thời gian
      '  vec3 c = mix(vec3(0.55, 0.8, 0.95), vec3(1.0), smoothstep(0.55, 0.95, f) * 0.8 + 0.2 * s);', // Pha xanh nhạt với trắng bọt
      '  gl_FragColor = vec4(c, 0.92);', // Gần như đục
      '}', // Hết
    ].join('\n'), // Ghép các dòng
  }); // Hết chất liệu thác
} // Hết thác
