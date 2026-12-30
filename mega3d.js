// โมเดลหุ่นแบบ 3: เกราะขาวส้ม ลูกกลิ้งเกลียวเต็มหน้ากว้างสองชั้น ตู้ M A K E สี่ช่อง ลำยิงหกเลน และหัวดูดกรวยคู่ด้านหลัง
// พิกัดหุ่น: x = หน้า, y = สูง, z = ขวา หน่วยเมตร ทุกชิ้นอยู่ในกรอบชนของ mega.js
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { rodX, rodY, rodZ, timingBelt } from './parts.js';
import { MG, PG, LG, cupL } from './mega.js';
const PI = Math.PI, { F, W, ax } = MG, S0 = .2405, S1 = .2445, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let mats = null; const M3 = () => mats = mats || (() => { const M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .5, ...o }); return { shell: M('#eceef1'), core: M('#2a2e36'), deep: M('#15171b'), acc: M('#ff6a13'), lime: M('#c4ee2b'), alu: M('#a4abb5'), sil: M('#dfe2e6'), belt: M('#1b1d20'), green: M('#2fb344'), lipo: M('#b9c0c8'), scr: M('#2d8fd6'), tube: M('#bfe3ff', { transparent: true, opacity: .30, roughness: .08, depthWrite: false }), lamp: [['#4a4f59', 0], ['#3dff7a', 1.1], ['#ffb020', 1.0]].map(([c, e]) => M(c, { emissive: c, emissiveIntensity: e })) } })();
const put = (g, q, m) => { const o = new T.Mesh(q, m); o.castShadow = o.receiveShadow = true; g.add(o); return o };
const box = (g, m, x0, x1, y0, y1, z0, z1) => put(g, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m);
const poly = P => new T.Shape(P.map(p => new T.Vector2(...p))), cut = (s, P) => s.holes.push(new T.Path(P.map(p => new T.Vector2(...p)))), rect = (x0, x1, y0, y1, c = .007) => [[x0 + c, y0], [x0, y0 + c], [x0, y1 - c], [x0 + c, y1], [x1 - c, y1], [x1, y1 - c], [x1, y0 + c], [x1 - c, y0]];
const slab = (s, z0, z1, b = 0) => new T.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, z0 + b);
const ring = (r0, r1, z0, z1, x, y, n = 24) => { const s = new T.Shape(), h = new T.Path(); s.absarc(0, 0, r1, 0, 2 * PI); h.absarc(0, 0, r0, 0, 2 * PI, true); s.holes.push(h); return new T.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: n }).translate(x, y, z0) };
// ตัวอักษรจุด 5×7 บนแผ่น (dir = 1 อ่านจากด้านหลังหุ่น, -1 อ่านจากด้านหน้า)
const DOT = { M: '1000111011101011000110001', A: '0111010001111111000110001', K: '1000110010111001001010001', E: '1111110000111101000011111' };
const letter = (g, m, ch, x0, x1, y, z, k, dir) => { for (let r = 0; r < 5; r++) for (let c = 0, a = -1; c <= 5; c++) { const on = c < 5 && DOT[ch][r * 5 + c] === '1'; if (on && a < 0) a = c; if (!on && a >= 0) { const p = [(a - 2.5) * k * dir + z, (c - 2.5) * k * dir + z].sort((u, v) => u - v); box(g, m, x0, x1, y + (1.5 - r) * k * 1.25, y + (2.5 - r) * k * 1.25, ...p); a = -1 } } };
// ลูกกลิ้งเกลียว: ครีบยางหกแฉกบิดตามความยาว
function auger(R, z0, z1, twist, r0 = .0125, n = 6) {
  const P = [], C = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, w = .0032; for (const [r, t] of [[r0, -PI / n * .62], [R, -w / R], [R, w / R], [r0, PI / n * .62]]) C.push([r, a + t]) }
  const L = Math.max(3, Math.round((z1 - z0) / .017)), at = (k, j) => { const [r, a] = C[j % C.length], b = a + twist * k / L; return [r * Math.cos(b), r * Math.sin(b), z0 + (z1 - z0) * k / L] };
  for (let k = 0; k < L; k++) for (let j = 0; j < C.length; j++) { const a = at(k, j), b = at(k, j + 1), c = at(k + 1, j + 1), d = at(k + 1, j); P.push(...a, ...b, ...c, ...a, ...c, ...d) }
  for (const [k, e] of [[0, 1], [L, 0]]) for (let j = 0; j < C.length; j++) { const o = [0, 0, k ? z1 : z0], a = at(k, j), b = at(k, j + 1); P.push(...o, ...(e ? b : a), ...(e ? a : b)) }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.computeVertexNormals(); return G;
}
/* ---------- ชิ้นที่อยู่กับที่ ---------- */
function frame(m) {
  const g = new T.Group();
  // แผ่นข้าง: ช่องมองเห็นบล็อกสองชั้น รางบอล และถังบอล
  for (const e of [-1, 1]) {
    const s = poly([[-.1275, .046], [.013, .046], [.013, .0535], [.079, .0535], [.079, .482], [.060, .545], [-.112, .545], [-.1275, .529]]), Z = (a, b) => e > 0 ? [a, b] : [-b, -a];
    for (const [y0, y1] of [[.192, .288], [.3145, .4105]]) cut(s, rect(-.104, -.003, y0, y1, .012)); cut(s, rect(.022, .066, .192, .410, .010)); cut(s, [[-.104, .072], [-.104, .164], [-.030, .164], [.004, .072]]); cut(s, [[-.014, .164], [.060, .164], [.060, .072], [.020, .072]]); cut(s, [[-.108, .440], [-.094, .530], [-.020, .530], [-.034, .440]]); cut(s, [[-.018, .440], [-.007, .512], [.004, .496], [.020, .440]]);
    put(g, slab(s, ...Z(S0, S1), .0006), m.shell);
    // ลายเกราะส้มและสายพานขับด้านนอก
    const a = (P, c, d = .0019) => put(g, slab(poly(P), ...Z(S1 - .0004, S1 + d)), c); a([[-.1275, .100], [-.1275, .500], [-.1180, .520], [-.1100, .520], [-.1100, .100], [-.1180, .080]], m.acc); a([[-.100, .0500], [.008, .0500], [.024, .0660], [-.084, .0660]], m.acc); a([[-.104, .2950], [-.003, .2950], [.006, .3075], [-.095, .3075]], m.core); a([[-.090, .4170], [.012, .4170], [.019, .4330], [-.083, .4330]], m.acc);
    for (const [y, r] of [[.5195, .0130], [.4260, .0095], [.1780, .0095]]) { put(g, ring(.0035, r, ...Z(S1, W - .0004), y > .5 ? .035 : .044, y), m.core); put(g, ring(.0005, .0035, ...Z(S0, W - .0002), y > .5 ? .035 : .044, y, 6), m.sil) }
    const run = (p, q, R0, R1) => { const [x0, y0] = p, [x1, y1] = q, L = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / L, ny = -(x1 - x0) / L; for (const k of [-1, 1]) put(g, slab(poly([[x0 + nx * k * R0, y0 + ny * k * R0], [x1 + nx * k * R1, y1 + ny * k * R1], [x1 + nx * k * (R1 + .0014), y1 + ny * k * (R1 + .0014)], [x0 + nx * k * (R0 + .0014), y0 + ny * k * (R0 + .0014)]]), ...Z(S1 + .0006, W - .0008)), m.belt) }; run([.035, .5195], [.044, .4260], .0130, .0095); run([.044, .4260], [.044, .1780], .0095, .0095);
    // ขาหลัง: ครอบล้อสองแผ่น
    const l = poly([[-.1275, .046], [-.1275, .075], [-.236, .075], [-.2485, .062], [-.2485, .030], [-.240, .018], [-.170, .018], [-.150, .046]]); cut(l, rect(-.224, -.186, .024, .050, .008)); put(g, slab(l, ...Z(.2464, .2484)), m.shell); put(g, slab(l, ...Z(.2166, .2186)), m.core); for (const [a, b] of [[-.236, LG.f - LG.t - .0015], [LG.f + LG.t + .0015, -.1275]]) box(g, m.acc, a, b, .0560, .0735, ...Z(.2186, .2464)); put(g, rodZ(.0030, ...Z(.2180, .2470), -.205, .026, 8), m.sil); put(g, rodZ(.0030, ...Z(.2140, .2480), .045, .026, 8), m.sil);
  }
  // พื้นล่าง: แผ่นบาง สันกระดูก และสายพานพาบล็อกเข้าตู้
  const three = (c, x0, x1, y0, y1, w) => { for (const [a, b] of [[-w, -.0814], [-.0774, .0774], [.0814, w]]) box(g, c, x0, x1, y0, y1, a, b) }; box(g, m.core, -.1275, .0590, .0530, .0560, -S0, S0); three(m.core, .0590, .0715, .0530, .0560, S0); three(m.core, .0715, .0785, .0530, .0560, .2348); box(g, m.deep, -.1275, .0590, .0462, .0530, -.2130, .2130); three(m.deep, .0590, .0785, .0462, .0530, .2130); for (const z of MG.ch) for (const d of [-.030, .030]) box(g, m.green, -.1120, .0760, .0560, .0570, z + d - .0065, z + d + .0065); three(m.acc, .0770, .0790, .0470, .0562, .2120);
  // ผนังหลัง: สี่ช่องพร้อมตัวอักษรประจำช่อง
  const R0 = -.1272, R1 = -.1146; box(g, m.shell, R0, R1, .0560, .1880, -S0, S0); box(g, m.shell, R0, R1, .4150, .5440, -S0, S0); box(g, m.core, R0 + .002, R1, .2940, .3080, -S0, S0); for (const z of [-.2340, -.1200, 0, .1200, .2340]) box(g, z ? m.core : m.core, R0 + .001, R1, .1880, .4150, z - .0075 + (z < -.2 ? .001 : 0), z + .0075 - (z > .2 ? .001 : 0));
  MG.ch.forEach((z, i) => { box(g, m.deep, R0 - .0002, R0 + .002, .0800, .1680, z - .048, z + .048); letter(g, i % 2 ? m.lime : m.acc, 'MAKE'[i], R0 - .0003, R0 + .001, .1240, z, .0118, 1) });
  // พื้นถังบอล และผนังหน้าสองคาดที่เว้นปากดูดไว้สองระดับ มีร่องให้แขนลูกกลิ้งท่อนกลาง
  box(g, m.core, R1, .0070, .4227, .4242, -S0, S0); for (const [y0, y1] of [[.1830, .2490], [.3310, .4230]]) for (const [a, b] of [[-.2350, -.0812], [-.0762, .0762], [.0812, .2350]]) box(g, m.shell, .0784, .0790, y0, y1, a, b);
  MG.ch.forEach((z, i) => letter(g, i % 2 ? m.lime : m.acc, 'MAKE'[i], .0789, .0793, .3770, z, .0125, -1)); box(g, m.acc, .0789, .0793, .1830, .1900, -.2350, .2350); box(g, m.acc, .0789, .0793, .2430, .2490, -.2350, .2350);
  // หกเลน: แผ่นกั้นคู่บาง ๆ และสายพานดึงลูกขึ้น
  for (let k = -3; k <= 3; k++) { const z = k * .078; if (Math.abs(k) === 3) box(g, m.alu, .0090, .0782, .1830, .4220, Math.sign(z) * .2340 - .0008, Math.sign(z) * .2340 + .0008); else for (const d of [-.0027, .0027]) box(g, m.alu, .0090, .0782, .1830, .4220, z + d - .0006, z + d + .0006) }
  for (const z of MG.lane) { box(g, m.belt, .0076, .0083, .1830, .4220, z - .0240, z + .0240); for (let y = .190; y < .420; y += .0115) box(g, m.lime, .0080, .0085, y, y + .0018, z - .0235, z + .0235) }
  // ขอบปากถัง
  box(g, m.acc, .0690, .0775, .5385, .5445, -S0, S0); for (const e of [-1, 1]) box(g, m.core, -.0900, .0690, .5385, .5445, e < 0 ? -S0 : .2345, e < 0 ? -.2345 : S0);
  // เสาหลัง: คานราง แบต กล่องควบคุม
  for (const e of [-1, 1]) { const Z = e > 0 ? [.1500, .1680] : [-.1680, -.1500]; box(g, m.shell, -.1270, -.0905, .5450, .6890, ...Z); box(g, m.acc, -.1274, -.1262, .5600, .6750, ...(e > 0 ? [.1540, .1640] : [-.1640, -.1540])) } box(g, m.shell, -.1180, -.0905, .6720, .6890, -.1500, .1500); box(g, m.core, -.1270, -.0905, .5445, .5560, -.1500, .1500); for (const y of [.6150, .6620]) put(g, rodZ(.0035, -.1500, .1500, -.1228, y, 12), m.sil);
  box(g, m.lipo, -.1160, -.0925, .5580, .6260, -.1420, -.0300); box(g, m.acc, -.1162, -.0923, .5760, .6080, -.1200, -.0520); box(g, m.deep, -.1160, -.0925, .5580, .6620, .0300, .1420); box(g, m.scr, -.0926, -.0920, .5980, .6480, .0480, .1240); for (const z of [.050, .066, .082]) box(g, m.lime, -.0926, -.0918, .5700, .5760, z, z + .008); for (const z of [-.010, .010]) put(g, rodX(.0075, -.1160, -.0930, .580, z, 16), m.core);
  return g;
}
const comb = m => { const g = new T.Group(); for (let k = -2; k <= 2; k++) box(g, m.acc, .0095, .0780, .0660, .1800, k * .078 - .0014, k * .078 + .0014); for (const z of MG.lane) { box(g, m.belt, .0068, .0075, .0640, .1810, z - .0240, z + .0240); for (let y = .070; y < .178; y += .0115) box(g, m.lime, .0072, .00755, y, y + .0018, z - .0235, z + .0235) } return g };
const rollG = (m, z0, z1, tw, R = .0325) => { const g = new T.Group(); put(g, auger(R, z0 + .001, z1 - .001, tw), m.acc); for (const z of [z0 + .0004, z1 - .0034]) put(g, ring(.004, .0165, z, z + .003, 0, 0), m.deep); return g };
const arm = (m, e) => { const g = new T.Group(), Z = e > 0 ? [.2370, .2482] : [-.2482, -.2370], s = poly([[.0795, -.0135], [.0795, .0135], [.110, .0135], [.150, .0085], [ax + .012, .0135], [ax + .0185, .006], [ax + .0185, -.006], [ax + .012, -.0135], [.120, -.0135]]); cut(s, [[.092, -.0065], [.092, .0070], [.140, .0030], [.150, -.0065]]); put(g, slab(s, ...Z, .0008), m.shell); put(g, rodZ(.0070, e > 0 ? .2362 : -.2484, e > 0 ? .2484 : -.2362, ax, 0, 18), m.acc); return g };
const fork = m => { const g = new T.Group(), s = poly([[.0600, -.0120], [.0600, .0120], [.0900, .0120], [ax + .006, .0060], [ax + .010, 0], [ax + .006, -.0060], [.0900, -.0120]]); for (const e of [-1, 1]) put(g, slab(s, e * .0787 - .0007, e * .0787 + .0007), m.sil); return g };
const flyG = m => { const g = new T.Group(); put(g, rodZ(.0045, -.2400, .2400, 0, 0, 6), m.sil); put(g, rodZ(.0165, -.2330, .2330, 0, 0, 24), m.deep); for (const z of MG.lane) { put(g, ring(.0160, .0232, z - .0240, z - .0060, 0, 0, 16), m.lime); put(g, ring(.0160, .0232, z + .0060, z + .0240, 0, 0, 16), m.lime); box(g, m.acc, .0150, .0178, -.0030, .0030, z - .0050, z + .0050); box(g, m.acc, -.0178, -.0150, -.0030, .0030, z - .0050, z + .0050) } return g };
const wheelG = m => { const g = new T.Group(), r = MG.wr; put(g, ring(r * .74, r, -.0110, .0110, 0, 0, 20), m.deep); put(g, ring(.0032, .0085, -.0105, .0105, 0, 0, 12), m.acc); for (let i = 0; i < 5; i++) { const q = new T.BoxGeometry(r * .78 - .007, .0042, .0150).translate((r * .78 + .007) / 2, 0, 0).rotateZ(i / 5 * 2 * PI); put(g, q, m.acc) } return g };
// ตาข่ายกันลูกล้นเหนือปากถัง: พับลงเมื่ออยู่ใต้คานหอกลาง (วาดสูง 1 หน่วย ยืดด้วย scale)
const netG = m => { const g = new T.Group(), t = .0006, [x0, x1, z] = [-.0885, .0755, .2360]; for (let i = 0; i <= 16; i++) { const c = -z + 2 * z * i / 16; box(g, m.belt, x1 - t, x1 + t, 0, 1, c - t, c + t); box(g, m.belt, x0 - t, x0 + t, 0, 1, c - t, c + t) } for (let i = 1; i < 6; i++) { const c = x0 + (x1 - x0) * i / 6; for (const e of [-1, 1]) box(g, m.belt, c - t, c + t, 0, 1, e * z - t, e * z + t) } for (const y of [.25, .5, .75]) { for (const x of [x0, x1]) box(g, m.belt, x - t, x + t, y - .005, y + .005, -z, z); for (const e of [-1, 1]) box(g, m.belt, x0, x1, y - .005, y + .005, e * z - t, e * z + t) } return g };
const rimG = m => { const g = new T.Group(); for (const [a, b] of [[-.0900, -.0868], [.0738, .0770]]) box(g, m.lime, a, b, -.0045, -.0005, -.2378, .2378); for (const e of [-1, 1]) box(g, m.lime, -.0868, .0738, -.0045, -.0005, e * .2362 - .0016, e * .2362 + .0016); return g };
/* ---------- หัวดูดกรวยคู่ ---------- */
const carG = m => { const g = new T.Group(); box(g, m.core, -.1500, -.1278, .6060, .6860, -.0950, .0950); box(g, m.acc, -.1512, -.1498, .6420, .6500, -.0940, .0940); for (const e of [-1, 1]) { put(g, rodZ(.0150, e * MG.cd - .0130, e * MG.cd + .0130, -.1420, .6700, 20), m.alu); box(g, m.shell, -.1530, -.1280, .6060, .6180, e * MG.cd - .0170, e * MG.cd + .0170) } return g };
const cupG = m => { const g = new T.Group(), L = (P, c, n = 28) => put(g, new T.LatheGeometry(P.map(p => new T.Vector2(...p)), n), c); L([[.0315, -.0120], [.0345, -.0110], [.0350, -.0010], [.0300, .0080], [.0232, .0125], [.0232, .0060], [.0290, .0020], [.0315, -.0120]], m.lime); L([[.0228, .0125], [.0262, .0125], [.0262, .0230], [.0228, .0230], [.0228, .0125]], m.acc); L([[.0228, .0870], [.0250, .0870], [.0250, .0960], [.0228, .0960], [.0228, .0870]], m.acc); box(g, m.core, .0245, .0340, .0060, .0260, -.0130, .0130); return g };
/* ---------- ชุดเสริม: รางช้อนหมุด 8 ช่อง แบบงารถโฟล์คลิฟต์ (ความสูงของชิ้นที่ยกได้ นับจากหัวหมุดที่นั่งอยู่ในราง) ---------- */
const TOP = PG.mast[3], LOW = -PG.low, PX = [.002, .118, .236];
const pinMast = m => {
  const g = new T.Group(); for (const e of [-1, 1]) {
    const Z = (a, b) => e > 0 ? [a, b] : [-b, -a]; box(g, m.shell, -.1272, -.1112, .6890, TOP - .004, ...Z(.1160, .1320)); box(g, m.acc, -.1275, -.1271, .7100, TOP - .030, ...Z(.1205, .1275)); box(g, m.sil, -.1112, -.1068, .7000, TOP - .012, ...Z(.1195, .1285)); box(g, m.sil, -.1112, -.1068, .7060, TOP - .004, ...Z(.0080, .0150));   // เสาอะลูมิเนียมและรางสไลด์ของลิฟต์แต่ละข้าง
    box(g, m.core, -.1274, -.1060, .6895, .7060, ...Z(.1080, .1335)); for (const y of [.6935, .7015]) put(g, rodZ(.0022, ...Z(.1320, .1338), -.1190, y, 8), m.sil);
    // ลิฟต์แยกซ้าย/ขวา: สายพานกับมอเตอร์ข้างละตัว
    for (const x of [-.1262, -.1150]) box(g, m.belt, x, x + .0014, .7420, TOP - .034, ...Z(.0835, .0925)); put(g, rodZ(.0068, ...Z(.0820, .0940), -.1199, .7420, 16), m.sil); put(g, rodZ(.0068, ...Z(.0820, .0940), -.1199, TOP - .034, 16), m.sil); put(g, rodZ(.0125, ...Z(.0300, .0800), -.1140, .7420, 24), m.core); put(g, rodZ(.0100, ...Z(.0100, .0300), -.1140, .7420, 24), m.alu); box(g, m.acc, -.1272, -.1015, .7280, .7560, ...Z(.0800, .0818));
  }
  for (const [y0, y1] of [[.7060, .7200], [1.0600, 1.0740], [TOP - .022, TOP - .004]]) box(g, m.shell, -.1270, -.1120, y0, y1, -.1160, .1160); return g;
};
const flat = (m, g, L, y, h, c) => { const p = new T.ExtrudeGeometry(poly(L), { depth: h, bevelEnabled: false, curveSegments: 8 }).rotateX(-PI / 2).applyMatrix4(new T.Matrix4().set(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); p.translate(0, y, 0); put(g, p, c) };   // แผ่นราบจากรูป [ซ้าย-ขวา, หน้า-หลัง]
const half = e => (a, b) => e > 0 ? [a, b] : [-b, -a];
const pinCar = e => m => {   // แคร่ยกครึ่งราง: แผ่นหลัง แขนรางยื่นหน้า และคานแขวนคานกันล้ม
  const g = new T.Group(), Z = half(e); box(g, m.core, -.1066, -.0975, .0320, .1160, ...Z(.0070, .1320)); box(g, m.acc, -.0977, -.0970, .0400, .0480, ...Z(.0120, .1260)); for (const y of [.0400, .0940]) { box(g, m.deep, -.1100, -.1040, y, y + .0160, ...Z(.1150, .1325)); box(g, m.deep, -.1100, -.1040, y, y + .0160, ...Z(.0060, .0170)) }
  put(g, slab(poly([[-.0975, .0360], [-.0975, .1120], [-.0600, .1010], [.2360, .1000], [.2450, .0950], [.2450, .0850], [-.0300, .0820]]), ...Z(.1160, .1200), .0006), m.shell); box(g, m.sil, -.0700, .2440, .0840, .0920, ...Z(.1080, .1160)); box(g, m.acc, -.0400, .2350, .0935, .0965, ...Z(.1199, .1206)); box(g, m.core, .1890, .1990, .0840, .0940, ...Z(.0300, .2100)); box(g, m.belt, -.0700, .2350, .0870, .0882, ...Z(.1000, .1075)); put(g, rodZ(.0050, ...Z(.0990, .1085), .2350, .0876, 14), m.sil); put(g, rodZ(.0080, ...Z(.0550, .0980), -.0700, .0876, 18), m.core);
  for (const l of [.060, .180]) put(g, ring(.0022, .0060, .0800, .0980, 0, 0, 14).rotateX(-PI / 2).translate(.1940, 0, e * l), m.acc); return g;
};
const pinGate = e => m => {   // คานกันล้มหน้า: ลดลงมากั้นหน้าหัวหมุดตอนเดินทาง ยกขึ้นตอนตักและตอนตั้ง
  const g = new T.Group(); for (const l of [.060, .180]) { const [a, b] = half(e)(l - .036, l + .036); box(g, m.lime, .1905, .1975, 0, .0130, a, b); put(g, new T.CylinderGeometry(.0021, .0021, .128, 10).translate(.1940, .076, e * l), m.sil); put(g, new T.CylinderGeometry(.0042, .0042, .006, 12).translate(.1940, .142, e * l), m.acc) } return g;
};
// ขอบงาข้างช่อง c: ตรงตามร่อง แล้วเว้าเป็นเบ้ากลมตรงที่หมุดนั่ง
const lipE = (c, s, f0, f1, fc) => { const o = []; for (let k = 0; k <= 36; k++) { const f = f0 + (f1 - f0) * k / 36, d = PG.rs * PG.rs - (f - fc) ** 2; o.push([c + s * Math.max(PG.half, d > 0 ? Math.sqrt(d) : 0), f]) } return o };
const forks = (m, g, e, f0, f1, fc) => {
  const M = e > 0 ? L => L : L => L.map(([a, f]) => [-a, f]).reverse(), Z = half(e), y0 = LOW + PG.th; flat(m, g, M([[.0020, f0], ...lipE(.06, -1, f0, f1, fc), [.0020, f1]]), LOW, PG.th, m.sil); flat(m, g, M([...lipE(.06, 1, f0, f1, fc), ...lipE(.18, -1, f0, f1, fc).reverse()]), LOW, PG.th, m.sil); flat(m, g, M([...lipE(.18, 1, f0, f1, fc), [.2360, f1], [.2360, f0]]), LOW, PG.th, m.sil);
  for (const [a, b] of [[.0020, .0060], [.1180, .1220], [.2320, .2360]]) { const s = poly([[f0, y0], [f1, y0], [f1, .0300], [f0, .0300]]), w = f1 - f0; for (const [u, v] of [[-.226, -.158], [-.146, -.078], [-.066, .002]]) cut(s, [[f0 + w * .16, u], [f0 + w * .16, v], [f1 - w * .16, v], [f1 - w * .16, u]]); put(g, slab(s, ...Z(a, b), .0005), m.shell); box(g, m.acc, f1 - .0016, f1 - .0002, y0 + .006, .020, ...Z(a + .0008, b - .0008)) }
  for (const c of [.06, .18]) put(g, ring(.0300, .0345, .0250, .0300, 0, 0, 28).rotateX(-PI / 2).translate(fc, 0, e * c), m.lime);   // วงแหวนบอกตำแหน่งหัวหมุด
};
const pinFront = e => m => {   // รางแถวหน้า + ชุดเลื่อนเข้าออก + เซอร์โวยกแถวใน
  const g = new T.Group(), Z = half(e); forks(m, g, e, .1840, MG.W - .0002, PG.row[1]); box(g, m.shell, .1840, .2483, .0300, .0330, ...Z(.0020, .2360)); box(g, m.core, .2020, .2400, .0330, .0830, ...Z(.1020, .1150)); box(g, m.sil, .0600, .2020, .0700, .0790, ...Z(.1020, .1070)); box(g, m.core, .0600, .0730, .0420, .1100, ...Z(.0300, .1070)); box(g, m.deep, .0420, .0600, .0600, .0900, ...Z(.0400, .0720)); put(g, rodZ(.0070, ...Z(.0720, .0780), .0510, .0750, 16), m.acc); return g;
};
const pinRear = e => m => { const g = new T.Group(), Z = half(e); forks(m, g, e, PG.back, .1810, PG.row[0]); box(g, m.shell, PG.back, .1810, .0300, .0330, ...Z(.0020, .2360)); box(g, m.alu, .0740, .0830, .0300, .0720, ...Z(.0350, .0950)); box(g, m.acc, .0732, .0740, .0360, .0660, ...Z(.0600, .0700)); return g };
/* ---------- ขายกหุ่นข้ามโต๊ะ: รางเหล็กของลิฟต์ลูกกลิ้ง (ขาหน้า) ขาหลังเฟืองสะพาน และล้ออิสระใต้ท้อง ---------- */
const railG = m => { const g = new T.Group(), [f0, f1, l0, l1, y0, y1] = LG.bar; for (const e of [-1, 1]) { const Z = e > 0 ? [l0, l1] : [-l1, -l0]; box(g, m.sil, f0, f1, y0, y1, ...Z); box(g, m.acc, f0 - .0004, f1 + .0002, y1 - .010, y1, ...Z) } return g };
const slideG = m => { const g = new T.Group(); for (const e of [-1, 1]) box(g, m.sil, .0620, .0776, 0, 1, e < 0 ? -.0809 : .0795, e < 0 ? -.0795 : .0809); return g };   // รางยืดของแผ่นยึดท่อนกลาง (วาดสูง 1 หน่วย ยืดด้วย scale)
const legG = m => {   // เสาอะลูมิเนียมร่องตัวที เฟืองสะพานด้านหน้า ล้อยางเล็กที่ปลาย
  const g = new T.Group(), { f, t, l, w, top } = LG; for (const e of [-1, 1]) { const c = e * l; box(g, m.alu, f - t + .0012, f + t - .0032, .0165, top - .004, c - w + .0012, c + w - .0012); for (const i of [-1, 1]) for (const j of [-1, 1]) box(g, m.sil, f - .001 + i * (t - .0045) - .0030, f - .001 + i * (t - .0045) + .0030, .0160, top - .004, c + j * (w - .0030) - .0030, c + j * (w - .0030) + .0030);
    box(g, m.core, f + t - .0030, f + t - .0016, .0200, top - .006, c - .0050, c + .0050); for (let y = .0225; y < top - .010; y += .0063) box(g, m.sil, f + t - .0017, f + t, y, y + .0031, c - .0048, c + .0048);
    box(g, m.acc, f - t, f + t, top - .0042, top, c - w, c + w); for (const j of [-1, 1]) box(g, m.acc, f - .0045, f + .0045, .0095, .0190, c + j * (w - .0012) - .0011, c + j * (w - .0012) + .0011); put(g, rodZ(.0094, c - w + .0026, c + w - .0026, f, .0124, 20), m.deep); put(g, rodZ(.0022, c - w, c + w, f, .0124, 10), m.sil) } return g;
};
const legBase = m => {   // ปลอกนำขาหลัง มอเตอร์เฟืองหนอนข้างละตัว และล้ออิสระ
  const g = new T.Group(), { f, t, l, w, idle: [x, z, r] } = LG, a = f - t - .0008, b = f + t + .0008, u = l - w - .0008, v = l + w + .0008; for (const e of [-1, 1]) {
    const Z = (p, q) => e > 0 ? [p, q] : [-q, -p]; for (const [y0, y1] of [[.0790, .0910], [.1290, .1410]]) { box(g, m.shell, a - .0024, a, y0, y1, ...Z(u - .0022, v + .0022)); box(g, m.shell, a, -.1272, y0, y1, ...Z(u - .0022, u)); box(g, m.shell, a, -.1272, y0, y1, ...Z(v, v + .0022)); put(g, rodZ(.0016, ...Z(v + .0020, v + .0032), -.1360, (y0 + y1) / 2, 8), m.sil) }
    put(g, rodZ(.0075, ...Z(l - .0070, l + .0070), b + .0070, .1100, 14), m.alu); put(g, rodZ(.0018, ...Z(u, v), b + .0070, .1100, 8), m.sil); put(g, rodY(.0115, .1500, .2020, -.1398, e * .2305, 22), m.core); put(g, rodY(.0085, .2020, .2160, -.1398, e * .2305, 18), m.deep); put(g, rodY(.0050, .1190, .1500, -.1398, e * .2305, 14), m.sil); box(g, m.acc, -.1290, -.1272, .1460, .2060, ...Z(.2185, .2425));
    for (const q of [-1, 1]) box(g, m.core, x - .0060, x + .0060, r - .0060, .0462, e * z + q * .0095 - .0010, e * z + q * .0095 + .0010); put(g, rodZ(r, e * z - .0078, e * z + .0078, x, r, 24), m.deep); put(g, rodZ(r * .55, e * z - .0082, e * z + .0082, x, r, 20), m.acc); put(g, rodZ(.0022, e * z - .0112, e * z + .0112, x, r, 10), m.sil);
  } return g;
};
/* ---------- ประกอบ ---------- */
export function megaMesh(v, r) {
  const m = M3(), root = new T.Group(), add = (k, f, p = root) => { const o = v.fused('mg' + k, () => f(m)); p.add(o); return o };
  add('F', frame); v.plate(root, r); const door = add('D', comb), fly = add('W', flyG); fly.position.set(MG.wheel[0], MG.wheel[1], 0);
  const wheels = MG.foot.map(([x, z]) => { const o = add('w', wheelG); o.position.set(x, MG.wr, z); return o });
  const A = MG.seg.map(([p, q], i) => { const g = new T.Group(), s = add('a' + i, () => rollG(m, p, q, (i === 2 ? -1 : 1) * 1.1), g); s.position.x = ax; if (i === 1) add('f', fork, g); else add('r' + i, () => arm(m, i - 1), g); root.add(g); g.s = s; return g });
  const B = new T.Group(); B.s = add('b', () => { const g = rollG(m, -.2325, 0, 1.7), h = rollG(m, 0, .2325, -1.7); g.add(h); return g }, B); B.s.position.x = ax; add('r0', () => arm(m, -1), B); add('r2', () => arm(m, 1), B); root.add(B);
  const rail = add('l0', railG), leg = add('l1', legG), base = add('l2', legBase), slide = add('l3', slideG); const net = add('n', netG), rim = add('m', rimG), car = add('c', carG); net.position.y = .5445;
  const cup = [0, 1].map(() => { const g = new T.Group(), t = new T.Mesh(v.geo.mgT = v.geo.mgT || new T.CylinderGeometry(.0225, .0225, .074, 28, 1, true).translate(0, .050, 0), m.tube); add('u', cupG, g); g.add(t); root.add(g); const p = add('t', () => { const g = new T.Group(); for (const [x, w] of [[-.1546, .0100], [-.1572, .0080]]) box(g, m.sil, x - .0007, x + .0007, 0, 1, -w, w); return g }); return { g, p } });
  const pin = { mast: add('q0', pinMast), half: [-1, 1].map(e => ({ car: add('q1' + e, pinCar(e)), gate: add('q2' + e, pinGate(e)), front: add('q3' + e, pinFront(e)), rear: add('q4' + e, pinRear(e)) })) };
  const lamp = new T.Mesh(v.geo.mgL = v.geo.mgL || new T.BoxGeometry(.012, .0012, .200), m.lamp[0]); lamp.position.set(-.1040, .6894, 0); root.add(lamp);
  v.sc.add(root); if (r.show || (r === v.sim.me && v.skin && Object.values(v.skin).some(v => v && v !== 'org'))) v.coat.wear(root, [v.fm], v.cg && v.cg.wheel); return { r, g: root, mega: 1, wheels, door, fly, A, B, net, rim, car, cup, lamp, pin, rail, leg, base, slide, k: 1 };
}
export function megaPose(v, R, dt) {
  const r = R.r, M = r.mega, u = r.b.velocity, c = Math.cos(r.h), n = Math.sin(r.h), vf = u.x * c - u.z * n, vl = u.x * n + u.z * c, w = r.b.angularVelocity.y; R.g.position.set(r.b.position.x, r.show ? 0 : r.y || 0, r.b.position.z); R.g.rotation.y = r.h;
  R.wheels.forEach((o, i) => { const d = i % 2 ? 1 : -1, e = i < 2 ? 1 : -1; o.rotation.z -= (vf + d * e * vl * .9 + d * w * .2) * dt / MG.wr });
  R.rail.position.y = Math.min(0, Math.min(...M.a) - .0445); R.leg.visible = R.base.visible = !!M.pin; R.leg.position.y = -(M.leg || 0); { const y = M.a[1] - .012, h = .1825 - y; R.slide.visible = M.a[1] < .030; R.slide.position.y = y; R.slide.scale.y = Math.max(.001, h) } R.A.forEach((g, i) => { g.position.y = M.a[i] }); R.B.position.y = M.b; R.door.position.y = .1190 * M.door; const s = M.spin || M.flow > 0 || (M.rel && M.rel.s === 'go') ? 1 : 0; if (s) { for (const g of [...R.A, R.B]) g.s.rotation.z += dt * 21 * (M.rel && M.rel.s === 'go' ? -1 : 1) } if (r.ammo || M.fire > 0) R.fly.rotation.z -= dt * (M.fire > 0 ? 60 : 18);
  { const t = !r.show && Math.abs(r.x) < .62 && Math.abs(r.z) < .60 ? 0 : 1; R.k += clamp(t - R.k, -dt / .12, dt / .25); const h = Math.max(.0005, .1180 * R.k); R.net.scale.y = h; R.rim.position.y = .5450 + h }
  R.car.position.z = M.c; M.cup.forEach((q, i) => { const { g, p } = R.cup[i], z = cupL(M, q), y = q.y + .024; g.position.set(MG.cf + (q.it ? M.df : 0), q.y, z); p.position.set(0, y, z); p.scale.y = Math.max(.0005, .614 - y); p.visible = y < .612 });
  { const P = M.pin, Q = R.pin, on = !!P; Q.mast.visible = on; Q.half.forEach((q, d) => { for (const k in q) q[k].visible = on; if (on) { const y = P.Y[d], t = P.gate * P.gate * (3 - 2 * P.gate); q.car.position.y = y; q.gate.position.y = y - .040 + .086 * t; q.front.position.set(P.e, y, 0); q.rear.position.set(P.e, y + P.g, 0) } }) }
  const full = M.st.reduce((a, s) => a + s.length, 0) >= 8, on = M.rel && M.rel.L.every(q => q.it.mk === 'port'); R.lamp.material = M3().lamp[on ? 1 : full ? 2 : 0];
}
