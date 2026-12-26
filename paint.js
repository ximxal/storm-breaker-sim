// สีหุ่น: รายการสี ระดับความหายาก การสุ่ม และวัสดุที่ระบายสีเฉพาะส่วน
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
export const SLOTS = [['plate', 'ตัวหุ่น'], ['frame', 'โครง'], ['print', 'ใบปัด'], ['wheel', 'ล้อ']];
// ระดับ: [ชื่อ, โอกาสออก, สีประจำระดับ]
export const RANK = [['ธรรมดา', .60, '#aab0ba'], ['หายาก', .27, '#2f9bff'], ['พิเศษ', .10, '#b45cff'], ['ตำนาน', .03, '#ffb300']], COST = 3, PRIZE = { normal: 2, hard: 3, max: 5 }, WALLET = 9999999;
// สี: [รหัส, ชื่อ, ระดับ (-1 = มีให้ตั้งแต่แรก), สีหลัก, สีรอง, โลหะ, ด้าน, ลูกเล่น 0 เรียบ 1 เปลี่ยนสีตามมุมมอง 2 รุ้ง 3 ลาวา 4 นีออน 5 กาแล็กซี]
export const PAINTS = [
  ['org', 'สีเดิม', -1, '#3a3d44', '#c9371f', .2, .5, 0], ['blk', 'ดำ', -1, '#1b1c20', '#1b1c20', .2, .45, 0], ['wht', 'ขาว', -1, '#eceef0', '#eceef0', .05, .5, 0], ['gry', 'เทา', -1, '#8c9098', '#8c9098', .1, .5, 0],
  ['red', 'แดงสด', 0, '#d8202a', '#d8202a', .05, .42, 0], ['org2', 'ส้ม', 0, '#f0701a', '#f0701a', .05, .42, 0], ['yel', 'เหลือง', 0, '#f5c400', '#f5c400', .05, .42, 0], ['grn', 'เขียวใบไม้', 0, '#3fa535', '#3fa535', .05, .42, 0], ['mnt', 'มินต์', 0, '#5fd6b0', '#5fd6b0', .05, .42, 0],
  ['sky', 'ฟ้า', 0, '#3fb4ea', '#3fb4ea', .05, .42, 0], ['blu', 'น้ำเงิน', 0, '#1d4fd0', '#1d4fd0', .05, .42, 0], ['pur', 'ม่วง', 0, '#7a3cc8', '#7a3cc8', .05, .42, 0], ['pnk', 'ชมพู', 0, '#f06aa6', '#f06aa6', .05, .42, 0], ['crm', 'ครีม', 0, '#e2cfa4', '#e2cfa4', .05, .5, 0],
  ['slv', 'เงินแวววาว', 1, '#d9dde3', '#d9dde3', .95, .2, 0], ['gld', 'ทอง', 1, '#f2b63a', '#f2b63a', .95, .22, 0], ['cop', 'ทองแดง', 1, '#d9774a', '#d9774a', .95, .24, 0], ['mrd', 'แดงโลหะ', 1, '#c1121f', '#c1121f', .85, .22, 0],
  ['mbl', 'น้ำเงินโลหะ', 1, '#1746c9', '#1746c9', .85, .22, 0], ['mgr', 'เขียวโลหะ', 1, '#0f9d58', '#0f9d58', .85, .22, 0], ['mpu', 'ม่วงโลหะ', 1, '#7a22c9', '#7a22c9', .85, .22, 0], ['mbk', 'ดำมุก', 1, '#2a2d36', '#2a2d36', .95, .16, 0],
  ['sun', 'อาทิตย์ตก', 2, '#ff7a18', '#e0218a', .7, .24, 1], ['aur', 'ออโรรา', 2, '#19d28a', '#7a35ff', .7, .24, 1], ['oce', 'มหาสมุทร', 2, '#18c8f0', '#1b2bd6', .7, .24, 1], ['ros', 'กุหลาบทอง', 2, '#f48fb1', '#f2b23a', .8, .22, 1], ['ice', 'ไฟน้ำแข็ง', 2, '#49c6ff', '#ff3b30', .7, .24, 1],
  ['rnb', 'รุ้ง', 3, '#ff3b6b', '#3bd1ff', .45, .28, 2], ['lav', 'ลาวา', 3, '#1c0d0b', '#ff5a12', .2, .6, 3], ['neo', 'นีออน', 3, '#0b1020', '#19f0ff', .5, .3, 4], ['gal', 'กาแล็กซี', 3, '#160a3a', '#b04dff', .6, .28, 5]
].map(([id, n, q, a, b, m, r, f]) => ({ id, n, q, a, b, m, r, f }));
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
const HEAD = `varying float vS; varying vec3 vO;`, FX = `
#include <normal_fragment_maps>
vec3 glow = vec3(0.); { int s = int(vS + .5); if (s > 0 && uF[s].w > .5) {
  vec3 a = uC[s], b = uD[s]; int e = int(uF[s].z + .5); float fr = 1. - abs(dot(normalize(vViewPosition), normal)); roughnessFactor = uF[s].y; metalnessFactor = uF[s].x * .68;
  if (e == 1) a = mix(a, b, smoothstep(.12, .72, fr + .10 * sin(vO.y * 9. + vO.x * 7.)));
  if (e == 2) { vec3 h = abs(fract(vec3(0., .667, .333) + vO.y * 1.5 + vO.x * 1.1 + uT * .11 + fr * .25) * 6. - 3.) - 1.; a = clamp(h, 0., 1.); a = a * a * .92 + .02; glow = a * .10; }
  if (e == 3) { vec3 p = vO * 26.; float n = sin(p.x + sin(p.y * .9 + uT * .7) * 1.4) + sin(p.y * 1.1 + sin(p.z + uT * .5) * 1.5) + sin(p.z * 1.2 - uT * .3 + p.x * .5), v = 1. - smoothstep(.0, .55, abs(n)); glow = mix(b, vec3(1., .72, .15), v * v) * v * 1.5; a = mix(a, b * .4, v); }
  if (e == 4) { float k = pow(.5 + .5 * sin(vO.y * 24. + vO.x * 10. - uT * 3.2), 14.); glow = b * (k * 1.6 + pow(fr, 3.) * .5); }
  if (e == 5) { float n = .5 + .5 * sin(vO.x * 11. + sin(vO.y * 13. + uT * .3) * 1.7) * sin(vO.y * 9. - uT * .2 + vO.z * 8.); a = mix(a, b, n * n * .8); vec3 q = floor(vO * 190.); float h = fract(sin(dot(q, vec3(12.99, 78.23, 37.72))) * 43758.5); glow = b * n * n * .18 + vec3(.95, .92, 1.) * step(.988, h) * (.55 + .45 * sin(uT * 4. + h * 900.)) * 1.5; }
  diffuseColor.rgb = a;
} }`;
export class Coat {
  constructor(view) {
    this.u = { uC: { value: [0, 1, 2, 3, 4].map(() => new T.Color()) }, uD: { value: [0, 1, 2, 3, 4].map(() => new T.Color()) }, uF: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4()) }, uT: { value: 0 } }; this.mat = this.make(this.u); this.view = view;
  }
  make(u) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .12 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aS; ${HEAD}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS; vO = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD} uniform vec3 uC[5]; uniform vec3 uD[5]; uniform vec4 uF[5]; uniform float uT;`).replace('#include <normal_fragment_maps>', FX).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;') };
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
  orb(id, R) { const u = { uC: { value: [0, 1, 2, 3, 4].map(() => new T.Color()) }, uD: { value: [0, 1, 2, 3, 4].map(() => new T.Color()) }, uF: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4()) }, uT: this.u.uT }, m = this.make(u), g = new T.IcosahedronGeometry(R, 5), n = g.attributes.position.count; this.put(u, 1, id); m.envMap = this.env(); m.envMapIntensity = 1; g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aS', new T.BufferAttribute(new Float32Array(n).fill(1), 1)); return new T.Mesh(g, m) }
}
// ตัวอย่างสีบนปุ่มในเมนู (CSS)
export const swatch = p => p.id === 'org' ? 'conic-gradient(#2f7ad8 0 33%, #e0341c 0 66%, #3a3d44 0)' : p.f === 2 ? 'conic-gradient(#ff3b6b,#ffd23b,#3bff8a,#3bd1ff,#a03bff,#ff3b6b)' : p.f === 3 ? `radial-gradient(circle at 35% 30%,#ffc23a 0 8%,${p.b} 22%,${p.a} 60%)` : p.f === 4 ? `linear-gradient(135deg,${p.a} 35%,${p.b} 47% 53%,${p.a} 65%)` : p.f ? `linear-gradient(135deg,${p.a},${p.b})` : p.m > .5 ? `linear-gradient(135deg,color-mix(in srgb,${p.a},#000 30%),${p.a} 38%,color-mix(in srgb,${p.a},#fff 70%) 50%,${p.a} 62%,color-mix(in srgb,${p.a},#000 35%))` : p.a;
// โค้ดรับเหรียญ: เก็บเป็นค่าแฮช ไม่เก็บตัวโค้ดตรง ๆ ใช้ได้เครื่องละหนึ่งครั้งต่อโค้ด (เว็บนี้ไม่มีเซิร์ฟเวอร์ จึงนับข้ามเครื่องไม่ได้)
const CODES = { '690ee127584c14a3068cc0e3a00ea9b0f093109ca7d74ae3f5433f9911bd86c8': 10, 'a1efca93b18cfcc5420252a1e791c253dbaab73d009b3e200783a0c989a88b1e': 1000000 };
export async function redeem(txt, used) {
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sb3d:' + txt.trim().toLowerCase())))].map(b => b.toString(16).padStart(2, '0')).join(''), n = CODES[h];
  return !n ? { no: 'wrong' } : used.includes(h.slice(0, 12)) ? { no: 'used' } : { n, id: h.slice(0, 12) };
}
