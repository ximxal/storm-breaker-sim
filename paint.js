// สกินหุ่น: รายการสีและลาย ระดับความหายาก การสุ่ม และวัสดุที่ระบายสีเฉพาะส่วน
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
export const SLOTS = [['plate', 'ตัวหุ่น'], ['frame', 'โครง'], ['print', 'ใบปัด'], ['wheel', 'ล้อ']];
// ระดับ: [ชื่อ, โอกาสออก, สีประจำระดับ]
export const RANK = [['ธรรมดา', .60, '#aab0ba'], ['หายาก', .27, '#2f9bff'], ['พิเศษ', .10, '#b45cff'], ['ตำนาน', .03, '#ffb300']], COST = 3, PRIZE = { normal: 2, hard: 3, max: 5 }, WALLET = 9999999;
// สี: [รหัส, ชื่อ, ระดับ (-1 = มีให้ตั้งแต่แรก), สีหลัก, สีรอง, โลหะ, ด้าน, ลูกเล่น]
// ลูกเล่น: 0 เรียบ 1 เปลี่ยนสีตามมุมมอง 2 รุ้ง 3 ลาวา 4 นีออน 5 กาแล็กซี 6 ริ้ว 7 พราง 8 หมากรุก 9 จุด 10 หกเหลี่ยม 11 เสือ 12 ไล่สี 13 กลิตเตอร์ 14 หินอ่อน 15 คริสตัล 16 แผนที่ 17 เกล็ด 18 ไฟ 19 สายฟ้า 20 วงจร 21 น้ำ 22 โฮโลแกรม 23 กลิตช์ 24 แสงเหนือ 25 โลหะเหลว
// รหัสเดิมห้ามเปลี่ยน: ผู้เล่นเก็บรหัสไว้ในเครื่องตัวเอง
export const PAINTS = [
  ['org', 'สีเดิม', -1, '#3a3d44', '#c9371f', .2, .5, 0], ['blk', 'ดำ', -1, '#1b1c20', '#1b1c20', .2, .45, 0], ['wht', 'ขาว', -1, '#eceef0', '#eceef0', .05, .5, 0], ['gry', 'เทา', -1, '#8c9098', '#8c9098', .1, .5, 0],
  ['red', 'แดงสด', 0, '#d8202a', '#d8202a', .05, .42, 0], ['org2', 'ส้ม', 0, '#f0701a', '#f0701a', .05, .42, 0], ['yel', 'เหลือง', 0, '#f5c400', '#f5c400', .05, .42, 0], ['grn', 'เขียวใบไม้', 0, '#3fa535', '#3fa535', .05, .42, 0], ['mnt', 'มินต์', 0, '#5fd6b0', '#5fd6b0', .05, .42, 0],
  ['sky', 'ฟ้า', 0, '#3fb4ea', '#3fb4ea', .05, .42, 0], ['blu', 'น้ำเงิน', 0, '#1d4fd0', '#1d4fd0', .05, .42, 0], ['pur', 'ม่วง', 0, '#7a3cc8', '#7a3cc8', .05, .42, 0], ['pnk', 'ชมพู', 0, '#f06aa6', '#f06aa6', .05, .42, 0], ['crm', 'ครีม', 0, '#e2cfa4', '#e2cfa4', .05, .5, 0],
  ['slv', 'เงินแวววาว', 1, '#d9dde3', '#d9dde3', .95, .2, 0], ['gld', 'ทอง', 1, '#f2b63a', '#f2b63a', .95, .22, 0], ['cop', 'ทองแดง', 1, '#d9774a', '#d9774a', .95, .24, 0], ['mrd', 'แดงโลหะ', 1, '#c1121f', '#c1121f', .85, .22, 0],
  ['mbl', 'น้ำเงินโลหะ', 1, '#1746c9', '#1746c9', .85, .22, 0], ['mgr', 'เขียวโลหะ', 1, '#0f9d58', '#0f9d58', .85, .22, 0], ['mpu', 'ม่วงโลหะ', 1, '#7a22c9', '#7a22c9', .85, .22, 0], ['mbk', 'ดำมุก', 1, '#2a2d36', '#2a2d36', .95, .16, 0],
  ['sun', 'อาทิตย์ตก', 2, '#ff7a18', '#e0218a', .7, .24, 1], ['aur', 'ออโรรา', 2, '#19d28a', '#7a35ff', .7, .24, 1], ['oce', 'มหาสมุทร', 2, '#18c8f0', '#1b2bd6', .7, .24, 1], ['ros', 'กุหลาบทอง', 2, '#f48fb1', '#f2b23a', .8, .22, 1], ['ice', 'ไฟน้ำแข็ง', 2, '#49c6ff', '#ff3b30', .7, .24, 1],
  ['rnb', 'รุ้ง', 3, '#ff3b6b', '#3bd1ff', .45, .28, 2], ['lav', 'ลาวา', 3, '#1c0d0b', '#ff5a12', .2, .6, 3], ['neo', 'นีออน', 3, '#0b1020', '#19f0ff', .5, .3, 4], ['gal', 'กาแล็กซี', 3, '#160a3a', '#b04dff', .6, .28, 5],
  // ธรรมดา: สีพื้น ไล่สีตามความสูง ลายริ้ว
  ['mar', 'เลือดหมู', 0, '#7a1220', '#7a1220', .05, .45, 0], ['pch', 'พีช', 0, '#ffab84', '#ffab84', .05, .45, 0], ['lim', 'มะนาว', 0, '#c3e02c', '#c3e02c', .05, .42, 0], ['olv', 'เขียวทหาร', 0, '#55602f', '#55602f', .05, .6, 0], ['trq', 'เทอร์ควอยซ์', 0, '#0fa7a0', '#0fa7a0', .05, .42, 0],
  ['nvy', 'กรมท่า', 0, '#14244f', '#14244f', .05, .45, 0], ['lvd', 'ลาเวนเดอร์', 0, '#b7a0ea', '#b7a0ea', .05, .45, 0], ['bby', 'ชมพูอ่อน', 0, '#f8c0d2', '#f8c0d2', .05, .45, 0], ['cho', 'ช็อกโกแลต', 0, '#5a3320', '#5a3320', .05, .5, 0], ['cld', 'ฟ้าอ่อน', 0, '#a6d6f5', '#a6d6f5', .05, .45, 0],
  ['fso', 'ส้มโซดา', 0, '#f2551a', '#ffd84a', .05, .42, 12], ['ffu', 'บานเย็น', 0, '#7a3cff', '#ff3d7f', .05, .42, 12], ['fse', 'ทะเลใส', 0, '#0b4fc4', '#4fe3d0', .05, .42, 12], ['fsp', 'ใบไม้ผลิ', 0, '#1f8f3a', '#d7f04a', .05, .42, 12], ['fas', 'ถ่านคุ', 0, '#1b1c20', '#e2321c', .05, .5, 12], ['fmo', 'ฟ้าเช้า', 0, '#3f8cff', '#ffc3d8', .05, .42, 12], ['ffo', 'หมอก', 0, '#34373e', '#eceef0', .05, .5, 12],
  ['srd', 'ริ้วแดงขาว', 0, '#d8202a', '#f2f3f4', .05, .42, 6], ['sbl', 'ริ้วน้ำเงินขาว', 0, '#1d4fd0', '#f2f3f4', .05, .42, 6], ['syl', 'ริ้วเหลืองดำ', 0, '#f5c400', '#17181c', .05, .42, 6], ['sgr', 'ริ้วเขียวขาว', 0, '#2f9a45', '#f2f3f4', .05, .42, 6], ['spk', 'ริ้วชมพูขาว', 0, '#f06aa6', '#fdf3f7', .05, .42, 6], ['sor', 'ริ้วส้มดำ', 0, '#f0701a', '#17181c', .05, .42, 6], ['sgy', 'ริ้วเทาดำ', 0, '#8c9098', '#26282e', .05, .5, 6],
  // หายาก: ลายพราง หมากรุก จุด รังผึ้ง เสือ แผนที่ และโลหะ
  ['cfo', 'พรางป่า', 1, '#6b7a3c', '#33431f', .05, .65, 7], ['cde', 'พรางทะเลทราย', 1, '#d2b482', '#94703f', .05, .65, 7], ['csn', 'พรางหิมะ', 1, '#eef1f4', '#a9b4c0', .05, .6, 7], ['cci', 'พรางเมือง', 1, '#8a9099', '#454a53', .05, .6, 7], ['cpk', 'พรางชมพู', 1, '#ff9cc4', '#d43d84', .05, .55, 7],
  ['kbw', 'ตาหมากรุก', 1, '#f2f3f4', '#17181c', .1, .35, 8], ['krd', 'ตาหมากแดง', 1, '#d8202a', '#1b1c20', .1, .35, 8], ['kbl', 'ตาหมากฟ้า', 1, '#3fb4ea', '#f2f3f4', .1, .35, 8],
  ['drd', 'จุดขาวพื้นแดง', 1, '#d8202a', '#ffffff', .05, .4, 9], ['dmt', 'จุดขาวพื้นมินต์', 1, '#46c79f', '#ffffff', .05, .4, 9], ['dyl', 'จุดดำพื้นเหลือง', 1, '#f5c400', '#17181c', .05, .4, 9],
  ['hho', 'รังผึ้ง', 1, '#f6b21a', '#3a2206', .2, .35, 10], ['hbl', 'เกราะหกเหลี่ยมฟ้า', 1, '#16305e', '#53c4ff', .4, .35, 10], ['hrd', 'เกราะหกเหลี่ยมแดง', 1, '#2a1014', '#ff4038', .4, .35, 10],
  ['tig', 'เสือโคร่ง', 1, '#f08a1c', '#17110c', .05, .55, 11], ['zeb', 'ม้าลาย', 1, '#f4f4f2', '#141518', .05, .5, 11], ['tpk', 'เสือชมพู', 1, '#ff7fb8', '#5b1240', .05, .5, 11],
  ['mmt', 'แผนที่ภูเขา', 1, '#2f5d3a', '#e6dfb4', .05, .6, 16], ['mse', 'แผนที่ทะเล', 1, '#0f3f78', '#8fdcff', .05, .5, 16],
  ['rgd', 'โรสโกลด์', 1, '#e9a294', '#e9a294', .95, .2, 0], ['tit', 'ไทเทเนียม', 1, '#8b8378', '#8b8378', .95, .34, 0], ['msk', 'ฟ้าโลหะ', 1, '#35b6e6', '#35b6e6', .85, .22, 0],
  // พิเศษ: สีเหลือบ กลิตเตอร์ หินอ่อน คริสตัล เกล็ดมังกร
  ['chm', 'กิ้งก่า', 2, '#35d657', '#ff9a00', .7, .24, 1], ['btf', 'ปีกผีเสื้อ', 2, '#2f6bff', '#ff4fd8', .7, .24, 1], ['ber', 'เบอร์รี', 2, '#a01860', '#3b4dff', .7, .24, 1], ['pea', 'ขนนกยูง', 2, '#00a08a', '#3a2fd8', .75, .22, 1],
  ['gpk', 'กลิตเตอร์ชมพู', 2, '#f0559a', '#ffd6ea', .5, .35, 13], ['ggd', 'กลิตเตอร์ทอง', 2, '#d99a1c', '#fff0b0', .6, .32, 13], ['gsv', 'กลิตเตอร์เงิน', 2, '#aeb6c2', '#ffffff', .6, .32, 13], ['gsk', 'กลิตเตอร์ฟ้า', 2, '#1f7fe0', '#c8f0ff', .5, .35, 13], ['gbk', 'กลิตเตอร์ราตรี', 2, '#14151c', '#c9b6ff', .5, .35, 13],
  ['mwh', 'หินอ่อนขาว', 2, '#f1f0ee', '#6d737d', .1, .16, 14], ['mbg', 'หินอ่อนดำทอง', 2, '#141418', '#f0b840', .25, .16, 14], ['jad', 'หยก', 2, '#2f9c6a', '#c9f5d6', .1, .18, 14],
  ['xam', 'อเมทิสต์', 2, '#4a1a9c', '#d79bff', .55, .12, 15], ['xic', 'คริสตัลน้ำแข็ง', 2, '#3a9ad9', '#e6fbff', .5, .12, 15], ['xrb', 'ทับทิม', 2, '#8a0a24', '#ff5a74', .55, .12, 15],
  ['drg', 'เกล็ดมังกรแดง', 2, '#8f1116', '#ff8a2a', .6, .28, 17], ['dgr', 'เกล็ดมังกรเขียว', 2, '#0d5c3c', '#9cf06a', .6, .28, 17],
  // ตำนาน: ขยับได้
  ['fir', 'ไฟนรก', 3, '#1a0705', '#ff4a0a', .15, .6, 18], ['spf', 'ไฟวิญญาณ', 3, '#04121c', '#12b8ff', .15, .6, 18], ['thu', 'สายฟ้า', 3, '#0a0d24', '#8fb4ff', .4, .35, 19], ['cir', 'แผงวงจร', 3, '#06231a', '#2dff9a', .3, .4, 20], ['dep', 'ใต้ทะเลลึก', 3, '#03224a', '#35d6ff', .35, .25, 21],
  ['hol', 'โฮโลแกรม', 3, '#c9ccd6', '#ffffff', .9, .18, 22], ['glt', 'กลิตช์', 3, '#0d0e14', '#12f0ff', .3, .4, 23], ['nrt', 'ม่านแสงเหนือ', 3, '#050a20', '#8a3bff', .35, .35, 24], ['liq', 'ทองคำเหลว', 3, '#8a4a06', '#ffd45a', 1, .16, 25], ['tox', 'กัมมันตรังสี', 3, '#0a1408', '#58ff1a', .2, .55, 3]
].map(([id, n, q, a, b, m, r, f]) => ({ id, n, q, a, b, m, r, f })).sort((x, y) => x.q - y.q);
export const paintOf = id => PAINTS.find(p => p.id === id) || PAINTS[0];
// สุ่มระดับก่อนตามโอกาส แล้วหยิบสีที่ยังไม่มีในระดับนั้น ไม่ออกซ้ำของเดิม ระดับที่เก็บครบแล้วเลื่อนไประดับอื่น
export function roll(own, rnd = Math.random) {
  const left = RANK.map((_, q) => PAINTS.filter(p => p.q === q && !own.includes(p.id))), sum = left.reduce((a, l, q) => a + (l.length ? RANK[q][1] : 0), 0); if (!sum) return null;
  let k = rnd() * sum; for (let q = 0; q < 4; q++) if (left[q].length) { if ((k -= RANK[q][1]) <= 0 || !left.slice(q + 1).some(l => l.length)) return left[q][Math.min(left[q].length - 1, rnd() * left[q].length | 0)] } return null;
}
const lin = (r, g, b) => new T.Color(r, g, b).convertSRGBToLinear(), REF = [[lin(.228, .228, .231), 1], [lin(.224, .475, .859), 2], [lin(.115, .615, .985), 2], [lin(.279, .530, .914), 2], [lin(1, .157, 0), 3], [lin(1, 0, 0), 3], [new T.Color('#ff2a0d'), 3], [new T.Color('#2fb344'), 4]];
// บอกว่าแต่ละจุดของเมชเป็นส่วนไหนของหุ่น (0 = ไม่ระบาย) โดยดูจากสีเดิมในโมเดล คำนวณครั้งเดียวต่อเมช
function split(g, wheel) {
  if (g.attributes.aS) return g.userData.any; const c = g.attributes.color, n = c.count, s = new Float32Array(n); let any = false;
  for (let i = 0; i < n; i++) { const r = c.getX(i), gg = c.getY(i), b = c.getZ(i); for (const [q, k] of REF) if (Math.abs(q.r - r) < .012 && Math.abs(q.g - gg) < .025 && Math.abs(q.b - b) < .012) { s[i] = k === 1 && wheel ? 4 : k; any = true; break } }
  g.setAttribute('aS', new T.BufferAttribute(s, 1)); return g.userData.any = any;
}
const HEAD = `varying float vS; varying vec3 vO; varying vec3 vN; varying float vH;`, LIB = `
uniform vec3 uC[5]; uniform vec3 uD[5]; uniform vec4 uF[5]; uniform vec3 uY; uniform float uT;
float h1(vec3 p) { p = fract(p * .3183099 + .1) * 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); vec2 o = vec2(0., 1.); return mix(mix(mix(h1(i), h1(i + o.yxx), f.x), mix(h1(i + o.xyx), h1(i + o.yyx), f.x), f.y), mix(mix(h1(i + o.xxy), h1(i + o.yxy), f.x), mix(h1(i + o.xyy), h1(i + o.yyy), f.x), f.y), f.z); }
float fb(vec3 p) { return vn(p) * .55 + vn(p * 2.1 + 7.) * .3 + vn(p * 4.3 + 3.) * .15; }
float st(float v, float e) { float w = fwidth(v) * .8 + 1e-5; return smoothstep(e - w, e + w, v); }
vec3 rb(float t) { return clamp(abs(fract(vec3(0., .667, .333) + t) * 6. - 3.) - 1., 0., 1.); }
vec3 vor(vec2 x) { vec2 n = floor(x), f = fract(x); float a = 8., b = 8., id = 0.; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 g = vec2(float(i), float(j)); float h = h1(vec3(n + g, 1.)); vec2 r = g + vec2(h, h1(vec3(n + g, 7.))) - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = h; } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b) - sqrt(a), id); }`, FX = `
#include <normal_fragment_maps>
vec3 glow = vec3(0.); { int s = int(vS + .5); if (s > 0 && uF[s].w > .5) {
  vec3 a = uC[s], b = uD[s]; int e = int(uF[s].z + .5); float fr = 1. - abs(dot(normalize(vViewPosition), normal)); roughnessFactor = uF[s].y; metalnessFactor = uF[s].x * .68;
  if (e == 1) a = mix(a, b, smoothstep(.12, .72, fr + .10 * sin(vO.y * 9. + vO.x * 7.)));
  if (e == 2) { vec3 h = abs(fract(vec3(0., .667, .333) + vO.y * 1.5 + vO.x * 1.1 + uT * .11 + fr * .25) * 6. - 3.) - 1.; a = clamp(h, 0., 1.); a = a * a * .92 + .02; glow = a * .10; }
  if (e == 3) { vec3 p = vO * 26.; float n = sin(p.x + sin(p.y * .9 + uT * .7) * 1.4) + sin(p.y * 1.1 + sin(p.z + uT * .5) * 1.5) + sin(p.z * 1.2 - uT * .3 + p.x * .5), v = 1. - smoothstep(.0, .55, abs(n)); glow = mix(b, vec3(1., .72, .15), v * v) * v * 1.5; a = mix(a, b * .4, v); }
  if (e == 4) { float k = pow(.5 + .5 * sin(vO.y * 24. + vO.x * 10. - uT * 3.2), 14.); glow = b * (k * 1.6 + pow(fr, 3.) * .5); }
  if (e == 5) { float n = .5 + .5 * sin(vO.x * 11. + sin(vO.y * 13. + uT * .3) * 1.7) * sin(vO.y * 9. - uT * .2 + vO.z * 8.); a = mix(a, b, n * n * .8); vec3 q = floor(vO * 190.); float h = fract(sin(dot(q, vec3(12.99, 78.23, 37.72))) * 43758.5); glow = b * n * n * .18 + vec3(.95, .92, 1.) * step(.988, h) * (.55 + .45 * sin(uT * 4. + h * 900.)) * 1.5; }
  if (e > 5) {
    vec3 n3 = abs(vN), V = normalize(vViewPosition); vec2 p = n3.x > n3.y && n3.x > n3.z ? vO.zy : n3.y > n3.z ? vO.xz : vO.xy; float hy = uY.z > .5 ? vO.y : vH;
    if (e == 6) a = mix(a, b, st(abs(fract((vO.x + vO.y + vO.z * .9) * 13.) - .5), .25));
    else if (e == 7) { float n = fb(vO * 15.), k = fb(vO * 15. + 31.); a = mix(mix(a, b, st(n, .53)), b * .32, st(k, .59)); }
    else if (e == 8) { vec2 q = (p * 28. + .27) * 3.14159; a = mix(a, b, st(sin(q.x) * sin(q.y), 0.)); }
    else if (e == 9) { vec2 q = p * 25. + .21; q.x += .5 * mod(floor(q.y), 2.); a = mix(b, a, st(length(fract(q) - .5), .26)); }
    else if (e == 10) { vec2 q = p * 25. + 40., r = vec2(1., 1.7320508), u = mod(q, r) - r * .5, w = mod(q - r * .5, r) - r * .5, g = dot(u, u) < dot(w, w) ? u : w; a = mix(a, b, st(max(abs(g.x), dot(abs(g), r * .5)), .43)); }
    else if (e == 11) { float n = fb(vO * vec3(7., 5., 7.)), w = fb(vO * 6. + 9.); a = mix(a, b, st(sin((vO.y + vO.x * .35 + vO.z * .3) * 80. + n * 13.), 1.05 - w * 1.7)); }
    else if (e == 12) a = mix(a, b, s == 4 ? smoothstep(.012, .036, length(vO.xy)) : smoothstep(uY.x, uY.y, hy));
    else if (e == 13) { vec3 q = floor(vO * 300.); float h = h1(q), k = h1(q + 5.); a *= .7 + .6 * h; glow = mix(b, vec3(1.), .35) * step(.55, k) * pow(.5 + .5 * sin(h * 628. + dot(V, vec3(23., 31., 17.)) + uT * .8), 22.) * 1.3; }
    else if (e == 14) { float n = fb(vO * 8.), v = abs(sin((vO.x + vO.y * 1.3 + vO.z) * 13. + n * 10.)); a = mix(a * (.88 + .24 * n), b, (1. - smoothstep(0., .2, v)) * smoothstep(.25, .65, fb(vO * 13. + 4.))); }
    else if (e == 15) { vec3 w = vor(p * 19.); a = mix(a, b, w.z * w.z) * (.65 + .6 * fract(w.z * 7.)); a = mix(a, b, (1. - smoothstep(0., .06, w.y)) * .7); normal = normalize(normal + (vec3(w.z, fract(w.z * 13.), fract(w.z * 29.)) - .5) * .5); glow = a * .06; }
    else if (e == 16) { float n = fb(vO * 6.) * 11.; a = mix(a * (.7 + .06 * floor(n + .5)), b, st(abs(fract(n) - .5), .43)); }
    else if (e == 17) { vec2 q = p * vec2(26., 30.) + .5; float y = floor(q.y), f = fract(q.y), d = length(vec2(fract(q.x + .5 * mod(y, 2.)) - .5, f)); if (d > .62) d = length(vec2(fract(q.x + .5 * mod(y + 1., 2.)) - .5, 1. - f)); d /= .62; a = mix(mix(b, a, smoothstep(.1, .9, d)), a * .12, smoothstep(.84, .98, d)); }
    else if (e == 18) { vec3 q = vec3(vO.x * 24., vO.y * 15. - uT * 1.3, vO.z * 24.); q.xz += (vn(q * .6 + 5.) - .5) * 2.6; float n = fb(q), k = smoothstep(.42, .68, n); a = mix(a, b * .4, k); glow = b * k * .85 + mix(b, vec3(1., .85, .45), .6) * pow(smoothstep(.56, .8, n), 2.) * 1.4; }
    else if (e == 19) { float L = 0.; for (int i = 0; i < 2; i++) { float f = float(i), t = floor(uT * 2. + f * .5), g = 1. - fract(uT * 2. + f * .5) * .75; vec2 q = p * vec2(8., 6.) + f * 3.7 + 20.; float d = abs(fract(q.x) - .5 - (vn(vec3(q.y * 2., t, f * 9.)) - .5) * .6 - (vn(vec3(q.y * 8., t, f * 5.)) - .5) * .16); L += .02 / (d + .012) * step(.45, h1(vec3(t, floor(q.x), f + 2.))) * g; } glow = b * min(L, 1.7) + b * .04; }
    else if (e == 20) { vec2 q = p * 24. + 30.5, i = floor(q), f = fract(q) - .5; if (h1(vec3(i, 3.)) < .5) f.x = -f.x; float d = min(abs(max(abs(f.x - .5), abs(f.y - .5)) - .5), abs(max(abs(f.x + .5), abs(f.y + .5)) - .5)), l = 1. - st(d, .07), c = step(.9, h1(vec3(i, 8.))) * (1. - st(max(abs(f.x), abs(f.y)), .34)); a = mix(a, b * .35, l); a = mix(a, vec3(.015), c); glow = b * l * (1. - c) * (.12 + 1.4 * pow(.5 + .5 * sin((q.x + q.y) * .8 - uT * 3.), 9.)); }
    else if (e == 21) { vec2 q = p * 15.; float t = uT * .55; for (int i = 0; i < 3; i++) q += vec2(sin(q.y * 1.2 + t + float(i)), cos(q.x * 1.1 - t * 1.2 + float(i) * 2.)) * .55; float k = pow(1. - min(abs(sin(q.x * .9 + q.y * .3)), abs(sin(q.y * 1.1 - q.x * .25))), 7.); a = mix(a, b * .5, .5 * vn(vec3(q * .35, 2.))); glow = b * k * .75; }
    else if (e == 22) { float t = dot(V.xy, vec2(1.1, .9)) + (vO.x + vO.z) * 2.4 + vO.y * 1.8 + h1(vec3(floor(p * 34. + .3), 1.)) * .22; a = mix(a, rb(t), .68); glow = rb(t) * .10; }
    else if (e == 23) { float t = floor(uT * 2.5), y = floor(vO.y * 42.), h = h1(vec3(y, t, 1.)), x = p.x * 7. + step(.7, h) * (h - .85) * 6., k = step(.62, h1(vec3(floor(x), y, floor(uT * .8)))); vec3 c = h1(vec3(y, floor(x), 4.)) > .45 ? b : vec3(1., .02, .22); a = mix(a, c, k); glow = c * k * .45; }
    else if (e == 24) { float n = fb(vec3(vO.x * 5. + uT * .16, vO.y * 1.6, vO.z * 5. - uT * .12)), k = pow(.5 + .5 * sin(n * 24. + uT * .5), 3.); vec3 c = mix(vec3(.03, 1., .42), b, smoothstep(.3, .7, fb(vO * 4. + uT * .1))); a = mix(a, c * .3, k); glow = c * k * .8 + vec3(.9) * step(.994, h1(floor(vO * 200.))) * (1. - k); }
    else if (e == 25) { vec3 q = vO * 13.; q += 1.5 * sin(q.yzx + uT * vec3(.5, .4, -.45)); q += .8 * sin(q.zxy * 1.7 + uT * .3); float k = .5 + .5 * sin(q.x + q.y + q.z); a = mix(a, b, k); normal = normalize(normal + .32 * vec3(cos(q.x), cos(q.y), cos(q.z))); glow = b * k * k * .06; }
  }
  diffuseColor.rgb = a;
} }`;
export class Coat {
  constructor(view) {
    this.u = { uC: { value: [0, 1, 2, 3, 4].map(() => new T.Color()) }, uD: { value: [0, 1, 2, 3, 4].map(() => new T.Color()) }, uF: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4()) }, uY: { value: new T.Vector3(.06, .62, 0) }, uT: { value: 0 } }; this.mat = this.make(this.u); this.view = view;
  }
  make(u) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .12 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aS; ${HEAD}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS; vO = position; vN = normal; vH = (modelMatrix * vec4(position, 1.)).y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}\n${LIB}`).replace('#include <normal_fragment_maps>', FX).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;') };
    return m;
  }
  // แสงสะท้อนสำหรับสีโลหะ: ห้องขาวมีแผงไฟ สร้างครั้งเดียว
  env() {
    if (this.tex) return this.tex; const S = new T.Scene(), box = (c, i, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); S.add(m) };
    box('#5a5f69', .7, 20, 10, 20, 0, 3, 0); box('#ffffff', 2.2, 5, .1, 2.4, 0, 7.6, 0); box('#ffffff', 3, .1, 4, 3, -9.5, 3, 2); box('#fff2dd', 3.4, 3, 4, .1, 4, 3, 9.5); box('#dbe8ff', 3, .1, 3, 4, 9.5, 3, -3); box('#17181c', 1, 19, .1, 19, 0, -1.9, 0);
    const g = new T.PMREMGenerator(this.view.r); this.tex = g.fromScene(S, .03).texture; g.dispose(); return this.tex;
  }
  put(u, i, id) { const p = paintOf(id); u.uC.value[i].set(p.a); u.uD.value[i].set(p.b); u.uF.value[i].set(p.m, p.r, p.f, id && id !== 'org' ? 1 : 0) }
  set(skin) { SLOTS.forEach(([k], i) => this.put(this.u, i + 1, (skin || {})[k])) }
  // เปลี่ยนเมชของหุ่นให้ใช้วัสดุที่ระบายสีได้ ล้อแยกเป็นส่วนของตัวเอง
  wear(root, base, wheelGeo) { this.mat.envMap = this.env(); this.mat.envMapIntensity = 1.15; root.traverse(o => { if (o.isMesh && base.includes(o.material) && split(o.geometry, o.geometry === wheelGeo)) o.material = this.mat }) }
  // ลูกโชว์สีหนึ่งสี (ของรางวัลในกล่องสุ่ม)
  orb(id, R) { const u = { uC: { value: [0, 1, 2, 3, 4].map(() => new T.Color()) }, uD: { value: [0, 1, 2, 3, 4].map(() => new T.Color()) }, uF: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4()) }, uY: { value: new T.Vector3(-.08, .08, 1) }, uT: this.u.uT }, m = this.make(u), g = new T.IcosahedronGeometry(R, 5), n = g.attributes.position.count; this.put(u, 1, id); m.envMap = this.env(); m.envMapIntensity = 1; g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aS', new T.BufferAttribute(new Float32Array(n).fill(1), 1)); return new T.Mesh(g, m) }
}
// ตัวอย่างสกินบนปุ่มในเมนู (CSS)
const tone = (c, d, k) => `color-mix(in srgb,${c},${d} ${k}%)`, blob = (c, x, y, w, h) => `radial-gradient(${w}% ${h}% at ${x}% ${y}%,${c} 98%,#0000)`, SW = {
  1: (a, b) => `linear-gradient(135deg,${a},${b})`, 2: () => 'conic-gradient(#ff3b6b,#ffd23b,#3bff8a,#3bd1ff,#a03bff,#ff3b6b)', 3: (a, b) => `radial-gradient(circle at 35% 30%,#ffc23a 0 8%,${b} 22%,${a} 60%)`, 4: (a, b) => `linear-gradient(135deg,${a} 35%,${b} 47% 53%,${a} 65%)`, 5: (a, b) => `linear-gradient(135deg,${a},${b})`,
  6: (a, b) => `repeating-linear-gradient(135deg,${a} 0 7px,${b} 7px 14px)`, 7: (a, b) => `${blob(tone(b, '#000', 55), 72, 30, 20, 14)},${blob(tone(b, '#000', 55), 18, 78, 16, 18)},${blob(b, 28, 24, 30, 20)},${blob(b, 74, 72, 28, 24)},${a}`, 8: (a, b) => `repeating-conic-gradient(${a} 0 25%,${b} 0 50%) 0 0/50% 50%`, 9: (a, b) => `radial-gradient(circle,${b} 0 30%,#0000 34%) 0 0/50% 50%,${a}`,
  10: (a, b) => `linear-gradient(60deg,#0000 45%,${b} 46% 54%,#0000 55%) 0 0/50% 50%,linear-gradient(-60deg,#0000 45%,${b} 46% 54%,#0000 55%) 0 0/50% 50%,${a}`, 11: (a, b) => `repeating-linear-gradient(20deg,#0000 0 6px,${b} 7px 10px,#0000 11px 14px),${a}`, 12: (a, b) => `linear-gradient(${b},${a})`,
  13: (a, b) => `radial-gradient(circle at 30% 30%,${b} 0 7%,#0000 9%),radial-gradient(circle at 70% 44%,${b} 0 9%,#0000 11%),radial-gradient(circle at 42% 74%,${b} 0 7%,#0000 9%),radial-gradient(circle at 82% 82%,${b} 0 5%,#0000 7%),${a}`, 14: (a, b) => `linear-gradient(118deg,#0000 30%,${b} 32%,#0000 37%),linear-gradient(140deg,#0000 60%,${b} 62%,#0000 65%),${a}`,
  15: (a, b) => `conic-gradient(from 20deg at 45% 48%,${a} 0 60deg,${b} 0 110deg,${tone(a, b, 50)} 0 190deg,${tone(a, '#000', 35)} 0 250deg,${b} 0 290deg,${a} 0)`, 16: (a, b) => `repeating-radial-gradient(circle at 34% 40%,${a} 0 6px,${b} 6px 7.5px)`, 17: (a, b) => `radial-gradient(circle at 50% 0,${b} 0 20%,${a} 58%,#0008 62%,#0000 66%) 0 0/50% 50%,${a}`,
  18: (a, b) => `radial-gradient(60% 90% at 50% 100%,#ffe27a 0 18%,${b} 48%,#0000 90%),${a}`, 19: (a, b) => `linear-gradient(105deg,#0000 44%,${b} 47% 52%,#0000 55%),linear-gradient(75deg,#0000 58%,#fff 60% 62%,#0000 64%),${a}`, 20: (a, b) => `linear-gradient(${b},${b}) 30% 0/2px 60% no-repeat,linear-gradient(${b},${b}) 30% 60%/45% 2px no-repeat,linear-gradient(${b},${b}) 75% 100%/2px 42% no-repeat,${a}`, 21: (a, b) => `repeating-radial-gradient(ellipse at 20% 110%,${a} 0 8px,${b} 10px,${a} 12px)`,
  22: () => 'linear-gradient(125deg,#ffb3d9,#fff3b0 22%,#b5ffd9 44%,#b0dcff 66%,#dcb8ff 88%)', 23: (a, b) => `linear-gradient(${b},${b}) 10% 26%/55% 5px no-repeat,linear-gradient(#ff1450,#ff1450) 80% 50%/48% 4px no-repeat,linear-gradient(${b},${b}) 60% 76%/38% 6px no-repeat,${a}`, 24: (a, b) => `linear-gradient(100deg,${a} 8%,#1fe07a 30%,${a} 46%,${b} 68%,${a} 92%)`, 25: (a, b) => `radial-gradient(circle at 32% 28%,#fff6c8 0 6%,${b} 26%,${a} 62%,${b} 92%)`
};
export const swatch = p => p.id === 'org' ? 'conic-gradient(#2f7ad8 0 33%, #e0341c 0 66%, #3a3d44 0)' : SW[p.f] ? SW[p.f](p.a, p.b) : p.m > .5 ? `linear-gradient(135deg,color-mix(in srgb,${p.a},#000 30%),${p.a} 38%,color-mix(in srgb,${p.a},#fff 70%) 50%,${p.a} 62%,color-mix(in srgb,${p.a},#000 35%))` : p.a;
// โค้ดรับเหรียญ: เก็บเป็นค่าแฮช ไม่เก็บตัวโค้ดตรง ๆ ใช้ได้เครื่องละหนึ่งครั้งต่อโค้ด (เว็บนี้ไม่มีเซิร์ฟเวอร์ จึงนับข้ามเครื่องไม่ได้)
const CODES = { '690ee127584c14a3068cc0e3a00ea9b0f093109ca7d74ae3f5433f9911bd86c8': 10, 'a1efca93b18cfcc5420252a1e791c253dbaab73d009b3e200783a0c989a88b1e': 1000000 };
export async function redeem(txt, used) {
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sb3d:' + txt.trim().toLowerCase())))].map(b => b.toString(16).padStart(2, '0')).join(''), n = CODES[h];
  return !n ? { no: 'wrong' } : used.includes(h.slice(0, 12)) ? { no: 'used' } : { n, id: h.slice(0, 12) };
}
