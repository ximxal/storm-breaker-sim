// ชิ้นส่วนหุ่นที่ปั้นขึ้นใหม่ (แทนชิ้นที่ยังไม่เสร็จหรือเสียรูปจากการแปลงไฟล์ Onshape)
// พิกัดหุ่น: x = หน้า, y = สูง, z = ขวา หน่วยเมตร
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const PI = Math.PI, mesh = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o };
const hole = (s, x, y, r, n = 0) => { const p = new T.Path(); if (n) { for (let i = 0; i <= n; i++) p[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(-i / n * 2 * PI), y + r * Math.sin(-i / n * 2 * PI)) } else p.absarc(x, y, r, 0, 2 * PI, true); s.holes.push(p) };
// แผ่นหนา t วางตั้งฉากแกน z กึ่งกลางที่ 0
const slab = (s, t, seg = 6, bevel = 0) => new T.ExtrudeGeometry(s, { depth: t - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: seg }).translate(0, 0, -t / 2 + bevel);
export const rodZ = (r, z0, z1, x = 0, y = 0, seg = 10) => new T.CylinderGeometry(r, r, Math.abs(z1 - z0), seg).rotateX(PI / 2).translate(x, y, (z0 + z1) / 2);
export const rodY = (r, y0, y1, x = 0, z = 0, seg = 14, r2 = r) => new T.CylinderGeometry(r2, r, y1 - y0, seg).translate(x, (y0 + y1) / 2, z);
export const rodX = (r, x0, x1, y = 0, z = 0, seg = 16) => new T.CylinderGeometry(r, r, x1 - x0, seg).rotateZ(PI / 2).translate((x0 + x1) / 2, y, z);

// ใบปัด TPU หกแฉกแบบในคลิป: ดุมกลมรูหกเหลี่ยม แฉกเรียวปลายมน ลบมุม หนาตามแกนเพลา w แบ่งเป็นท่อนตามยาว seg ท่อนให้งอโค้งได้
export function paddle(R, w = .012, n = 6, seg = 9) {
  const hub = Math.max(.0088, R * .19), a0 = .0034, a1 = .0025, u0 = Math.sqrt(hub * hub - a0 * a0) - .0006, s = new T.Shape(); for (let i = 0; i < n * 4; i++) { const a = i / n / 4 * 2 * PI; s[i ? 'lineTo' : 'moveTo'](hub * Math.cos(a), hub * Math.sin(a)) }
  hole(s, 0, 0, .0036, 6); const H = slab(s, w, 5, .0007), g = H.index ? H.toNonIndexed() : H, P = [...g.attributes.position.array], b = .0008;
  // หน้าตัดแปดเหลี่ยม (ลบมุม) ไล่ไปตามใบ ท่อนท้ายสอบเป็นปลายมน
  const st = []; for (let k = 0; k <= seg; k++) st.push([u0 + (R - a1 - u0) * k / seg, a0 + (a1 - a0) * k / seg]); st.push([R - a1 * .35, a1 * .80], [R, a1 * .42]);
  const ring = (u, v) => { const z = w / 2, c = Math.min(b, v * .4); return [[-v, -z + c], [-v + c, -z], [v - c, -z], [v, -z + c], [v, z - c], [v - c, z], [-v + c, z], [-v, z - c]].map(([y, q]) => [u, y, q]) }, L = st.map(q => ring(...q)), tri = [];
  for (let k = 0; k + 1 < L.length; k++) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; tri.push(L[k][i], L[k + 1][j], L[k + 1][i], L[k][i], L[k][j], L[k + 1][j]) } const E = L[L.length - 1]; for (let i = 1; i < 7; i++) tri.push(E[0], E[i], E[i + 1]);
  for (let i = 0; i < n; i++) { const c = Math.cos(i / n * 2 * PI), q = Math.sin(i / n * 2 * PI); for (const [x, y, z] of tri) P.push(x * c - y * q, x * q + y * c, z) }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.computeVertexNormals(); return G;
}
// จานแดงมีร่องตัว T สี่ร่องไว้เกี่ยวเส้นยาง (ขนาดตามไฟล์ Onshape)
export function slotDisc(R, t = .003) {
  const s = new T.Shape(), r1 = R * .737, r2 = r1 + .0050, n = .0050, k = .0105, u = Math.sqrt(R * R - n * n), a = Math.asin(n / R);
  for (let i = 0; i < 4; i++) { const b = i * PI / 2, c = Math.cos(b), q = Math.sin(b), P = (x, y) => [x * c - y * q, x * q + y * c]; [[u, -n], [r2, -n], [r2, -k], [r1, -k], [r1, k], [r2, k], [r2, n], [u, n]].forEach((p, j) => s[i || j ? 'lineTo' : 'moveTo'](...P(...p))); for (let j = 1; j < 7; j++) { const e = b + a + (PI / 2 - 2 * a) * j / 7; s.lineTo(R * Math.cos(e), R * Math.sin(e)) } }
  hole(s, 0, 0, .0036, 6); for (let i = 0; i < 4; i++) hole(s, .0085 * Math.cos(i * PI / 2 + PI / 4), .0085 * Math.sin(i * PI / 2 + PI / 4), .0019); return slab(s, t);
}
// ท่อกลมวงปิดตามจุด P (รัศมี r)
function loop(P, r, m = 6) {
  const V = P.map(p => new T.Vector3(...p)), k = V.length, pos = [], ix = [], n = new T.Vector3(1, 0, 0), t = new T.Vector3(), b = new T.Vector3();
  V.forEach((v, i) => { t.subVectors(V[(i + 1) % k], v).normalize().add(b.subVectors(v, V[(i + k - 1) % k]).normalize()).normalize(); n.addScaledVector(t, -n.dot(t)).normalize(); b.crossVectors(t, n); for (let j = 0; j < m; j++) { const a = j / m * 2 * PI, c = r * Math.cos(a), s = r * Math.sin(a); pos.push(v.x + n.x * c + b.x * s, v.y + n.y * c + b.y * s, v.z + n.z * c + b.z * s) } });
  for (let i = 0; i < k; i++) for (let j = 0; j < m; j++) { const a = i * m + j, c = i * m + (j + 1) % m, d = ((i + 1) % k) * m + j, e = ((i + 1) % k) * m + (j + 1) % m; ix.push(a, c, d, c, e, d) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// ลูกกลิ้งยาง: จานแดงสองข้าง เพลา และหนังยางสี่วง แต่ละวงคล้องเขี้ยวจานหนึ่งซี่: สองเส้นลอดร่องที่ขนาบเขี้ยว แล้วพาดข้ามหน้านอกของเขี้ยวเป็นวงเดียวกัน
export function bandRoller(R, half, M) {
  const g = new T.Group(), y = R * .737 + .0014, x = .0093, r = .00095, P = []; for (const e of [-1, 1]) g.add(mesh(slotDisc(R).translate(0, 0, e * half), M.red)); g.add(mesh(rodZ(.0032, -half - .006, half + .006, 0, 0, 6), M.silver));
  const A = [x, y], B = [y, x], L = Math.hypot(y - x, y - x), at = (d, z) => [A[0] + (B[0] - A[0]) * d / L, A[1] + (B[1] - A[1]) * d / L, z], end = half + .0016 + r;
  for (const e of [1, -1]) { const q = [at(0, e * (half - .004)), at(0, e * (end - .0011)), at(.0004, e * (end - .0003)), at(.0013, e * end)], w = [at(L - .0013, e * end), at(L - .0004, e * (end - .0003)), at(L, e * (end - .0011)), at(L, e * (half - .004))]; P.push(...(e > 0 ? [...q, ...w] : [...w.reverse(), ...q.reverse()])) }
  for (let i = 0; i < 4; i++) g.add(mesh(loop(P, r).rotateZ(i * PI / 2), M.latex)); return g;
}
// มู่เล่ย์ฟันสายพาน แกนตามยาวหุ่น (+X): ฟันสี่เหลี่ยมคางหมู ขอบกันสายพานหลุดสองข้าง ดุมและรูลดน้ำหนัก
export function timingPulley(R, w, n) {
  const s = new T.Shape(), d = .0019, P = (r, a) => [r * Math.cos(a), r * Math.sin(a)], q = 2 * PI / n; for (let i = 0; i < n; i++) { const a = i * q; s[i ? 'lineTo' : 'moveTo'](...P(R, a - q * .27)); s.lineTo(...P(R, a + q * .27)); s.lineTo(...P(R - d, a + q * .36)); s.lineTo(...P(R - d, a + q * .64)) } s.closePath();
  const f = new T.Shape(); f.absarc(0, 0, R + .0026, 0, 2 * PI, false, 40); const cut = o => { for (let i = 0; i < 6; i++) hole(o, R * .60 * Math.cos(i * PI / 3), R * .60 * Math.sin(i * PI / 3), R * .17, 12); hole(o, 0, 0, .0032, 6); return o }; cut(s); cut(f);
  const hub = new T.CylinderGeometry(R * .34, R * .34, w + .006, 18).rotateX(PI / 2); return [slab(s, w, 1, .0002), slab(f, .0011, 24, .0002).translate(0, 0, w / 2), slab(f, .0011, 24, .0002).translate(0, 0, -w / 2), hub].map(g => g.rotateY(PI / 2));
}
// สายพานฟันวงปิดคล้องมู่เล่ย์สองตัวที่ขวาง z0, z1: ฟันด้านในขบร่องมู่เล่ย์ ด้านนอกมีสันขวาง
export function timingBelt(R, w, z0, z1, n, t = .0036, e = .0010) {
  const q = 2 * PI / n, L = z1 - z0, m = Math.round(L / (R * q)), O = [], I = [], add = (c, a, k) => { const u = [Math.cos(a), Math.sin(a)]; O.push([c + u[0] * (R + t + (k ? e : 0)), u[1] * (R + t + (k ? e : 0))]); I.push([c + u[0] * (R - (k ? .0016 : 0)), u[1] * (R - (k ? .0016 : 0))]) };
  const arc = (c, a0) => { const h = Math.round(n / 2); for (let i = 0; i < h; i++) for (const [t, k] of [[.27, 0], [.36, 1], [.64, 1], [.73, 0]]) add(c, a0 + (i + t) * PI / h, k) }, run = (c0, c1, a) => { for (let i = 0; i < m; i++) for (const [t, k] of [[.27, 0], [.36, 1], [.64, 1], [.73, 0]]) add(c0 + (c1 - c0) * (i + t) / m, a, k) };
  arc(z1, -PI / 2); run(z1, z0, PI / 2); arc(z0, PI / 2); run(z0, z1, -PI / 2); const s = new T.Shape(); O.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); s.closePath(); const h = new T.Path(); I.forEach((p, i) => h[i ? 'lineTo' : 'moveTo'](...p)); h.closePath(); s.holes.push(h);
  return slab(s, w, 1, 0).rotateY(-PI / 2);
}
// สายพานลำเลียงบอลขวางหุ่น: มู่เล่ย์ดำสองตัว (หมุนได้) กับสายพานดำ
export const CROSS = { x: -.002, y: .362, z: [-.176, .1005], R: .0172, n: 22 }, CROSS2 = { x: -.002, y: .3685, z: [-.0170, .0930], R: .0105, n: 14 };
export function crossPulley(M, C = CROSS) { const g = new T.Group(); timingPulley(C.R, .0245, C.n).forEach(q => g.add(mesh(q, M.pulley))); g.add(mesh(rodX(.0032, -.022, .024, 0, 0, 6), M.silver)); return g }
export const crossBelt = (M, C = CROSS) => mesh(timingBelt(C.R, .0225, ...C.z, C.n, .0036, 0).translate(C.x, C.y, 0), M.belt);
// สันบนสายพานขวาง (สีเดียวกับสายพาน)
export const RIBS = 128;
const RO = new T.Object3D();
export function crossRibs(C = CROSS) {
  const m = new T.InstancedMesh(new T.BoxGeometry(.0225, .0018, .0030), new T.MeshStandardMaterial({ color: '#2c2e33', roughness: .8 }), RIBS); m.frustumCulled = false; m.receiveShadow = true;
  const [z0, z1] = C.z, R = C.R + .0039, A = z1 - z0, B = PI * R, L = 2 * (A + B);
  for (let i = 0; i < RIBS; i++) {
    let u = i * L / RIBS, z, y, a; if (u < A) { z = z0 + u; y = R; a = 0 } else if ((u -= A) < B) { a = u / R; z = z1 + R * Math.sin(a); y = R * Math.cos(a) } else if ((u -= B) < A) { z = z1 - u; y = -R; a = PI } else { a = PI + (u - A) / R; z = z0 + R * Math.sin(a); y = R * Math.cos(a) }
    RO.position.set(C.x, C.y + y, z); RO.rotation.set(a, 0, 0); RO.updateMatrix(); m.setMatrixAt(i, RO.matrix);
  } return m;
}
// รอกคู่ของชุดฟีด: ตัวบนอยู่บนเพลาลูกกลิ้งลิฟต์ชุดที่สี่ ตัวล่างอยู่บนเพลาลูกกลิ้งแดงในตะกร้า คล้องสายพานดำเส้นเดียวกัน
export const PAIR = { up: [-.079, .527], down: [.019, .482], z: -.1395 };
const groove = (g, R, core, w, m, y = 0, up = false) => {
  const disc = (r, t, b) => { const s = new T.Shape(); s.absarc(0, 0, r, 0, 2 * PI); hole(s, 0, 0, .0036, 6); for (let i = 0; i < 5; i++) hole(s, R * .52 * Math.cos(i * PI * .4), R * .52 * Math.sin(i * PI * .4), R * .15, 12); return slab(s, t, 26, b) }, put = (q, z) => { q.translate(0, 0, z); if (up) q.rotateX(-PI / 2).translate(0, y, 0); g.add(mesh(q, m)) };
  put(disc(core, w * .55, 0), 0); for (const e of [-1, 1]) put(disc(R, w * .3, .0006), e * w * .39);
};
// พูลเลย์ฟันดำมีขอบสองข้าง แกนตามแนวขวางหุ่น (z) ใช้คู่กับสายพานไทม์มิ่งดำแบบเดียวกับชุดหนีบ
const zPulley = (g, R, w, n, M) => timingPulley(R, w, n).forEach(q => g.add(mesh(q.rotateY(PI / 2), M.pulley)));
export function feedPulley(M) { const g = new T.Group(); zPulley(g, .0150, .0076, 20, M); return g }
// สายพานไทม์มิ่งดำคล้องพูลเลย์สองตัวในระนาบข้างหุ่น (หน้า, สูง) ที่แนวขวาง z
const sideBelt = ([ax, ay], [bx, by], z, R, w, n) => timingBelt(R, w, 0, Math.hypot(bx - ax, by - ay), n, .0018, 0).rotateY(PI / 2).rotateZ(Math.atan2(by - ay, bx - ax)).translate(ax, ay, z);
// รอกเชื่อมลูกกลิ้งทุกลูกให้หมุนไปด้วยกันจากมอเตอร์ตัวเดียว: สายพานเส้นสั้นคล้องทีละคู่ สลับร่องใน/นอก (0/1) จึงไม่มีเส้นไหนพาดทับรอกตัวอื่น
// ข้างซ้าย: intake ล่างสามลูก แล้วต่อขึ้นหอลูกกลิ้งหลัง, ข้างขวา: หอลูกกลิ้งหลังห้าลูก — LINK = [หน้า, สูง] ของเพลา, LINKS = [เพลา, เพลา, ข้าง, ร่อง]
const LANE = { '-1': [-.1120, -.1184], '1': [.1140, .1212] };
export const LINK = [[.125, .085], [.125, .150], [.125, .215], ...[0, 1, 2, 3, 4].map(i => [-.0785, .289 + i * .0795])];
const LINKS = [[0, 1, -1, 0], [1, 2, -1, 1], [2, 3, -1, 0], [3, 4, 1, 0], [4, 5, 1, 1], [5, 6, 1, 0], [6, 7, 1, 1]];
// หอลำเลียงของหุ่นแบบ 2 (พิกัดชุดบน [ไปทางซ้าย, สูง]): ลูกกลิ้งหนังยางขนาดเดียวกับช่องหน้าของแบบ 1 (จาน 56 มม. ยาว 196 มม.) ลูกล่างลอดช่องระหว่างชั้นหอกลาง สามลูกบนอยู่เหนือชั้นบน ลูกบอลไถลขึ้นแผ่นเรียบด้านใน
// ROW = [ครึ่งความยาว, กลางลูกกลิ้ง, รัศมี], IDLE = เพลาพักสองต้นชิดผนังช่องบล็อก พาสายพานหลบที่ปัดที่พับอยู่, CHAIN2 = [เพลา, เพลา, ระนาบสายพาน]
export const LINK2 = [.147, .400, .457, .514].map(y => [-.1201, y + .018]), ROW = { h: .0980, z: .0050, R: .028 }, IDLE = [[-.0535, .2300], [-.0535, .4020]], LANE2 = [-.1082, -.1164], CHAIN2 = [[0, 4, 0], [4, 5, 1], [5, 1, 0], [1, 2, 1], [2, 3, 0]];
export function linkPulley(M, i, tw) {
  const g = new T.Group(); if (tw) { const o = new T.Group(); for (const [a, b, k] of CHAIN2) if (a === i || b === i) { const q = new T.Group(); zPulley(q, .0100, .0040, 14, M); q.position.z = LANE2[k]; g.add(q) } g.add(mesh(rodZ(.0032, -.1200, -.1000, 0, 0, 6), M.silver)); return g }
  const K = LINKS, L = LANE, [a0, a1] = [-.1220, -.100]; for (const [a, b, s, k] of K) if (a === i || b === i) { const o = new T.Group(); zPulley(o, .0100, .0046, 14, M); o.position.z = L[s][k]; g.add(o) }
  for (const s of [-1, 1]) if (K.some(q => (q[0] === i || q[1] === i) && q[2] === s)) g.add(mesh(s < 0 ? rodZ(.0032, a0, a1, 0, 0, 6) : rodZ(.0032, .100, .1255, 0, 0, 6), M.silver)); return g;
}
export const sideBelts = (M, tw) => {
  const g = new T.Group(), a = (...q) => g.add(mesh(sideBelt(...q), M.belt)); if (!tw) { a(PAIR.down, PAIR.up, PAIR.z, .0150, .0070, 20); for (const [i, j, s, k] of LINKS) a(LINK[i], LINK[j], LANE[s][k], .0100, .0040, 14); return g }
  const P = [...LINK2, ...IDLE]; for (const [i, j, k] of CHAIN2.slice(1)) a(P[i], P[j], LANE2[k], .0100, .0040, 14); return g;
}
// แขนสปริงของลูกกลิ้งล่าง (พิกัดรอบเพลาพักตัวล่าง): แขนสองข้างกับสายพานเส้นล่าง แกว่งรอบเพลาพักยุบเข้าได้ ระยะสายพานจึงไม่เปลี่ยน
export function lowLink(M) {
  const g = new T.Group(), [ax, ay] = IDLE[0], x = LINK2[0][0] - ax, y = LINK2[0][1] - ay, L = Math.hypot(x, y), R = .0078, s = new T.Shape(); s.absarc(0, 0, R, PI / 2, 1.5 * PI); s.absarc(L, 0, R, -PI / 2, PI / 2); s.closePath(); hole(s, L * .36, 0, .0036, 14); hole(s, L * .64, 0, .0036, 14);
  g.add(mesh(sideBelt([0, 0], [x, y], LANE2[0], .0100, .0040, 14), M.belt)); for (const z of [-.1214, .1146]) g.add(mesh(slab(s, .0018, 20).rotateZ(Math.atan2(y, x)).translate(0, 0, z), M.steel));
  for (const [u, v] of [[0, 0], [x, y]]) g.add(mesh(rodZ(.0032, -.1232, -.1190, u, v, 8), M.silver), mesh(rodZ(.0032, u ? .1000 : .1110, .1166, u, v, 8), M.silver), mesh(rodZ(.0052, .1155, .1168, u, v, 6), M.silver)); return g;
};
// ชุดหนีบ: มอเตอร์ → สายพานไทม์มิ่ง → สกรูเกลียวซ้าย-ขวา (พิกัดหัวเลื่อน) หมุนแล้วขาหนีบสองข้างวิ่งเข้าหากัน LEAD = ระยะเดินต่อรอบ
// low = มอเตอร์เลื่อนลงจากตำแหน่งในไฟล์ Onshape เพื่อให้สายพานสั้นลง
export const LEAD = .012, NUT = { f: .0335, R: .0100, low: .030, up: [.09265, -.2227], down: [.0401, -.2200], mid: .152 };
export function screw(M) {
  const g = new T.Group(), pos = [], ix = [], S = 12, Q = 4, helix = (x0, x1, d, a0) => { const N = Math.round((x1 - x0) / LEAD * S), o = pos.length / 3; for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N, a = a0 + d * 2 * PI * (x - NUT.mid) / LEAD; for (let j = 0; j < Q; j++) { const b = j / Q * 2 * PI, R = .0036 + .0010 * Math.cos(b); pos.push(x + .0011 * Math.sin(b), R * Math.cos(a), R * Math.sin(a)) } if (i < N) for (let j = 0; j < Q; j++) { const u = o + i * Q + j, v = o + i * Q + (j + 1) % Q; ix.push(u, v, u + Q, v, v + Q, u + Q) } } };
  for (const a of [0, PI]) { helix(.0425, NUT.mid - .002, 1, a); helix(NUT.mid + .002, .2435, -1, a) }
  const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); h.setIndex(ix); h.computeVertexNormals(); h.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  const m = M.thread; m.side = T.DoubleSide; g.add(mesh(h.toNonIndexed(), m), mesh(rodX(.0032, .0187, .2687, 0, 0, 12), M.silver)); nutPulley(g, M); return g;
}
export function nutPulley(g, M) { const f = NUT.f, w = .0088; for (const q of timingPulley(NUT.R, w, 14)) g.add(mesh(q.translate(f, 0, 0), M.pulley)); for (const e of [-1, 1]) { g.add(mesh(rodX(NUT.R + .0018, f + e * (w / 2 + .0006) - .0005, f + e * (w / 2 + .0006) + .0005, 0, 0, 22), M.pulley)); for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; g.add(mesh(rodX(.0016, f + e * (w / 2 + .0012) - .0003, f + e * (w / 2 + .0012) + .0003, .0072 * Math.cos(a), .0072 * Math.sin(a), 8), M.silver)) } } g.add(mesh(rodX(.0042, f - .0075, f + .0075, 0, 0, 10), M.silver)); return g }
export const motorPulley = M => { const g = nutPulley(new T.Group(), M); g.add(mesh(rodX(.0025, .0265, .0450, 0, 0, 10), M.silver)); return g };
// แผ่นตัว T ยึดเหล็กตั้งที่หัวก้ามเข้ากับมอเตอร์หนีบ: 2 รูแนวตั้งขันกับเหล็ก 2 รูแนวนอนขันเสารองลอดกลางวงสายพานไปยึดหน้ามอเตอร์
export function tBracket(M) {
  const g = new T.Group(), l = -.2212, s = new T.Shape(), P = [[-.0055, .0735], [.0055, .0735], [.0055, .0972], [.0100, .0972], [.0100, .1086], [-.0100, .1086], [-.0100, .0972], [-.0055, .0972]]; P.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath();
  const H = [[-.004, .103], [.004, .103], [0, .087], [0, .079]]; H.forEach(([x, y]) => hole(s, x, y, .0021)); g.position.y = -NUT.low; g.add(mesh(slab(s, .0026, 6, .0003).rotateY(-PI / 2).translate(.0203, 0, l), M.steel));
  H.forEach(([x, y], i) => { const z = l + x, up = i < 2; g.add(mesh(rodX(.0032, up ? .0170 : .0132, up ? .0190 : .0152, y, z, 6), M.silver), mesh(rodX(.0020, up ? .0170 : .0132, up ? .0460 : .0238, y, z, 10), M.silver), mesh(up ? rodX(.0026, .0216, .0460, y, z, 6) : rodX(.0032, .0216, .0236, y, z, 6), M.silver)) }); return g;
}
export const nutBelt = M => { const [y1, z1] = NUT.up, [y0, z0] = NUT.down, L = Math.hypot(y1 - y0, z1 - z0); return mesh(timingBelt(NUT.R, .0076, 0, L, 14, .0018, 0).rotateX(-Math.atan2(y1 - y0, z1 - z0)).translate(NUT.f, y0, z0), M.belt) };
// ล้อร่องสำหรับสายพานกลม (แกนตั้ง)
export const pulley = (R = .020, h = .008) => new T.LatheGeometry([[0, -h / 2], [R - .0015, -h / 2], [R, -h / 2 + .0008], [R, -.0026], [R - .0026, -.0008], [R - .0026, .0008], [R, .0026], [R, h / 2 - .0008], [R - .0015, h / 2], [R * .62, h / 2], [R * .58, h / 2 - .0012], [.0065, h / 2 - .0012], [.006, h / 2 + .0015], [0, h / 2 + .0015]].map(p => new T.Vector2(...p)), 28);
// สายพานยางกลมคล้องล้อสองลูกที่อยู่แนว z เดียวกัน
export function roundBelt(x, y, z0, z1, R, r = .0026) {
  const P = [], n = 12; for (let i = 0; i <= n; i++) { const a = PI * i / n; P.push([x + R * Math.cos(a), z1 + R * Math.sin(a)]) } for (let i = 0; i <= n; i++) { const a = PI + PI * i / n; P.push([x + R * Math.cos(a), z0 + R * Math.sin(a)]) }
  const k = P.length, m = 7, pos = [], ix = []; P.forEach(([px, pz], i) => { const [ax, az] = P[(i + 1) % k], [bx, bz] = P[(i + k - 1) % k], L = Math.hypot(ax - bx, az - bz), nx = (az - bz) / L, nz = -(ax - bx) / L; for (let j = 0; j < m; j++) { const a = j / m * 2 * PI; pos.push(px + nx * r * Math.cos(a), y + r * Math.sin(a), pz + nz * r * Math.cos(a)) } });
  for (let i = 0; i < k; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = ((i + 1) % k) * m + j, d = ((i + 1) % k) * m + (j + 1) % m; ix.push(a, b, c, b, d, c) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// ล้อยางซี่ (compliant wheel) แกนตั้ง
export function spokeWheel(R, h) { const s = new T.Shape(); s.absarc(0, 0, R, 0, 2 * PI); for (let i = 0; i < 6; i++) { const a = i * PI / 3, p = new T.Path(), r0 = R * .36, r1 = R * .78, d = .40; p.moveTo(r0 * Math.cos(a - d * .75), r0 * Math.sin(a - d * .75)); p.lineTo(r1 * Math.cos(a - d), r1 * Math.sin(a - d)); p.lineTo(r1 * 1.04 * Math.cos(a), r1 * 1.04 * Math.sin(a)); p.lineTo(r1 * Math.cos(a + d), r1 * Math.sin(a + d)); p.lineTo(r0 * Math.cos(a + d * .75), r0 * Math.sin(a + d * .75)); p.closePath(); s.holes.push(p) } hole(s, 0, 0, .0036, 6); return slab(s, h, 10, .0012).rotateX(-PI / 2) }
// ล้อยางแฉกหนา (star wheel) แกนตั้ง
export function starWheel(R, h, n = 8) { const s = new T.Shape(), r = R * .52; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, w = .0031, c = Math.cos(a), q = Math.sin(a), P = (u, v) => [u * c - v * q, u * q + v * c]; s[i ? 'lineTo' : 'moveTo'](...P(r, -w)); s.lineTo(...P(R, -w)); s.lineTo(...P(R, w)); s.lineTo(...P(r, w)) } s.closePath(); hole(s, 0, 0, .0036, 6); return slab(s, h, 6, .0008).rotateX(-PI / 2) }

// ตัวดูดบล็อก: รางหน้าและรางหลังของช่องท้องหุ่น สายพานยางกลมเขียวสองชั้นต่อข้าง คล้องล้อร่องหัวท้าย หนีบบล็อกทั้งสองด้าน
export const RAIL = [{ x: -.138, z0: -.195, z1: .185, idle: -.020, posts: [-.092, .092] }, { x: .022, z0: -.112, z1: .185, idle: .040, posts: [-.060, .110] }];
export function blockIntake(M) { const g = new T.Group(); for (const q of RAIL) for (const z of q.posts) g.add(mesh(rodY(.0045, .105, .137, q.x, z, 10), M.alu)); return g }
// เพลาหนึ่งต้น: ล้อร่องสองชั้นกับเพลาหกเหลี่ยม หมุนทั้งต้น
export function intakeShaft(M) { const g = new T.Group(); for (const y of [.121, .147]) groove(g, .020, .0162, .0086, M.pulley, y, true); g.add(mesh(rodY(.0036, .098, .1545, 0, 0, 6), M.silver), mesh(rodY(.0055, .1525, .1560, 0, 0, 6), M.silver)); return g }
export const intakeBelts = M => { const g = new T.Group(); for (const q of RAIL) for (const y of [.121, .147]) g.add(mesh(roundBelt(q.x, y, q.z0, q.z1, .0188), M.green)); return g };

// ชุดยิงแบบในคลิป: กล่องพิมพ์สามมิติหน้าเอียงเปิดโล่ง มอเตอร์สองตัวหันหลังชนกันอยู่บนกล่อง สายพานลงไปหมุนลูกกลิ้งล้อเหวี่ยง
// tw = ชุดยิงคู่ {gun, half}: สองลำเรียงหน้าหลัง ใช้แผ่นกลางร่วมกัน
export function shooter(M, [wy, wz], tw) {
  const g = new T.Group(), add = (geo, m) => g.add(mesh(geo, m)), my = wy + .049, mz = wz + .001, W = .0385, GN = tw ? tw.gun : 0, HF = tw ? tw.half : 0, L0 = tw ? GN - HF : CROSS.x, L1 = tw ? GN + HF : CROSS.x, xa = GN - HF - W, xb = GN + HF + W;
  // แผ่นข้าง (ระนาบ y-z): หลังแนบผนังหุ่น หน้าเอียงเข้าด้านบน มุมล่างโค้ง เจาะลดน้ำหนักเป็นโครงกากบาท คานกว้างเท่ากันทุกเส้น มุมรูมน
  const tri = (s, P, d, r) => {
    const L = [0, 1, 2].map(i => Math.hypot(P[(i + 1) % 3][0] - P[(i + 2) % 3][0], P[(i + 1) % 3][1] - P[(i + 2) % 3][1])), S = L[0] + L[1] + L[2], I = [0, 1].map(k => (L[0] * P[0][k] + L[1] * P[1][k] + L[2] * P[2][k]) / S), A = Math.abs((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1])) / S, k = (A - d) / A, Q = P.map(p => [I[0] + (p[0] - I[0]) * k, I[1] + (p[1] - I[1]) * k]), h = new T.Path();
    const to = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * r / l, p[1] + (q[1] - p[1]) * r / l] }; Q.forEach((p, i) => { const u = to(p, Q[(i + 2) % 3]), v = to(p, Q[(i + 1) % 3]); h[i ? 'lineTo' : 'moveTo'](...u); h.quadraticCurveTo(...p, ...v) }); h.closePath(); s.holes.push(h);
  };
  const side = () => {
    const s = new T.Shape(); s.moveTo(.1085, .352); s.lineTo(.152, .352); s.absarc(.152, .388, .036, -PI / 2, 0, false); s.lineTo(.188, .418); s.lineTo(.158, .487); s.lineTo(.1085, .487); s.closePath();
    const A = [.1110, .3545], B = [.1110, .4270], C = [.1855, .4210], D = [.1775, .3625], O = [.1465, .3910]; for (const t of [[A, B, O], [B, C, O], [C, D, O], [D, A, O], [[.1520, .4250], [.1855, .4210], [.1585, .4840]]]) tri(s, t, .0028, .0042); hole(s, wz, wy, .0065); return slab(s, .0055, 10, .0006).rotateY(-PI / 2) };   // (x,y) ของแผ่น → (z,y) ของหุ่น
  if (tw) { const p = side(); p.translate(GN, 0, 0); add(p, M.print); add(rodX(.0040, L0 - .012, L1 + .012, my, mz, 8), M.silver); for (const x of [L0, L1]) add(rodX(.0085, x - .0065, x + .0065, my, mz, 14), M.print) }
  const base = add; for (const e of [-1, 1]) {
    const add = (q, m) => base(q.translate(GN + e * HF, 0, 0), m), x = e * (W + .0025), p = side(); p.translate(x, 0, 0); add(p, M.print);
    // ขอบหน้าเป็นแผ่นเรียบพับต่อเนื่องตามแนวเอียง
    const f = new T.Shape(); [[.1900, .3840], [.1900, .4186], [.1592, .4890], [.1546, .4870], [.1850, .4175], [.1850, .3840]].forEach((q, i) => f[i ? 'lineTo' : 'moveTo'](...q)); f.closePath(); add(slab(f, .0110, 1, .0006).rotateY(-PI / 2).translate(x + e * .002, 0, 0), M.print);
    // มอเตอร์: กระบอกเงินหมุนได้ เห็นขดลวดทองแดงด้านใน ปลายนอกเป็นพูลเลย์มีขอบ
    add(rodX(.0118, e > 0 ? .0085 : -.0125, e > 0 ? .0125 : -.0085, my, mz, 22), M.copper); add(rodX(.0142, e > 0 ? .0125 : -.0300, e > 0 ? .0300 : -.0125, my, mz, 26), M.silver); add(rodX(.0125, e > 0 ? .0300 : -.0318, e > 0 ? .0318 : -.0300, my, mz, 22), M.cap); add(rodX(.0060, e > 0 ? .0318 : -.0400, e > 0 ? .0400 : -.0318, my, mz, 12), M.silver);
    const s0 = e > 0 ? 1 : -1, X = (a, b) => s0 > 0 ? [a, b] : [-b, -a]; add(rodX(.0040, ...X(.0395, .0575), my, mz, 8), M.silver);
    // สายพานไทม์มิ่ง: แถบคล้องล้อเล็กบน-ล้อใหญ่ล่าง
    { const r0 = .0180, r1 = .0112, d = my - wy, a = Math.asin((r0 - r1) / d), s = new T.Shape(), N = 12; for (let i = 0; i <= N; i++) { const t = PI - a + (PI + 2 * a) * i / N; s[i ? 'lineTo' : 'moveTo'](r0 * Math.cos(t), r0 * Math.sin(t)) } for (let i = 0; i <= N; i++) { const t = a + (PI - 2 * a) * i / N; s.lineTo(r1 * Math.cos(t), d + r1 * Math.sin(t)) } s.closePath(); const h = new T.Path(), q0 = r0 - .0014, q1 = r1 - .0014, pts = []; for (let i = 0; i <= N; i++) { const t = PI - a + (PI + 2 * a) * i / N; pts.push([q0 * Math.cos(t), q0 * Math.sin(t)]) } for (let i = 0; i <= N; i++) { const t = a + (PI - 2 * a) * i / N; pts.push([q1 * Math.cos(t), d + q1 * Math.sin(t)]) } h.setFromPoints(pts.reverse().map(p => new T.Vector2(...p))); h.closePath(); s.holes.push(h); add(slab(s, .0070, 6).rotateY(PI / 2).translate(e * .0507, wy, wz), M.belt) }
    // แหวนรัดมอเตอร์ตรงกลางสองวง ยึดกับคานบน
    add(rodX(.0176, ...X(.0012, .0082), my, mz, 26), M.print); add(new T.BoxGeometry(.0070, .026, .012).translate(e * .0047, my - .016, mz + .010), M.print); add(rodX(.0028, ...X(.0082, .0096), my + .0150, mz, 8), M.silver);
  }
  // แผ่นยึดผนัง: กว้างเต็มกล่อง เจาะช่องให้ลูกบอลออกจากตะกร้า ขันนอตเข้ากับแผ่นข้างหุ่น
  // ขอบล่างเว้าเป็นช่องให้ปลายสายพานป้อนบอลลอดผ่าน ไม่ทับกัน
  const NO = [L0 - .0160, L1 + .0160];
  { const Fa = GN - HF - .0580, F = GN + HF + .0580, Y0 = .3400, Y1 = .5230, c = .010, O0 = GN - HF - .035, O1 = GN + HF + .035, s = new T.Shape(); [[Fa + c, Y0], [NO[0], Y0], [NO[0], .3585], [O0, .3585], [O0, .4740], [O1, .4740], [O1, .3585], [NO[1], .3585], [NO[1], Y0], [F - c, Y0], [F, Y0 + c], [F, Y1 - c], [F - c, Y1], [Fa + c, Y1], [Fa, Y1 - c], [Fa, Y0 + c]].forEach((p, k) => s[k ? 'lineTo' : 'moveTo'](...p)); s.closePath(); add(slab(s, .0035, 1, .0004).translate(0, 0, .1098), M.print);
    for (const e of [-1, 1]) { for (const y of [.352, .378, .404, .510]) add(rodZ(.0030, .1114, .1134, GN + e * (HF + .0510), y, 6), M.silver); const t = new T.Shape(); t.moveTo(.1112, .4860); t.lineTo(.1300, .4860); t.lineTo(.1112, .5080); t.closePath(); add(slab(t, .0050, 1).rotateY(-PI / 2).translate(GN + e * (HF + .0390), 0, 0), M.print) } }
  // คานบนหลังล้อ
  for (const [y0, y1, z0, z1] of [[.4790, .4860, .1085, .1330]]) add(new T.BoxGeometry(xb - xa + .002, y1 - y0, z1 - z0).translate(GN, (y0 + y1) / 2, (z0 + z1) / 2), M.print);
  // ใต้ล้อมีแผ่นโค้งแผ่นเดียว ร่วมศูนย์กับล้อเหวี่ยง จากผนังหุ่นถึงขอบหน้า ยึดตายกับแผ่นข้าง ปลายด้านในเว้าหลบสายพานป้อนบอล
  for (const [A0, A, x0, x1] of [[-.070, .725, xa, xb], [-.225, -.070, xa, NO[0]], ...(tw ? [[-.225, -.070, L0 + .0160, L1 - .0160]] : []), [-.225, -.070, NO[1], xb]]) { const s = new T.Shape(), N = 40, p = (r, a) => [-(wz + Math.sin(a) * r), wy - Math.cos(a) * r]; for (let i = 0; i <= N; i++) s[i ? 'lineTo' : 'moveTo'](...p(.0835, A0 + (A - A0) * i / N)); for (let i = N; i >= 0; i--) s.lineTo(...p(.0862, A0 + (A - A0) * i / N)); s.closePath(); add(new T.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }).rotateY(PI / 2).translate(x0, 0, 0), M.print) }
  return g;
}
// พูลเลย์ชุดยิงที่หมุนตามล้อเหวี่ยง: ตัวเล็กบนแกนมอเตอร์ ตัวใหญ่บนเพลาล้อ (วางรอบแกน x ที่จุดกำเนิด)
export const gunPulley = (M, R, n, tw) => { const g = new T.Group(); for (const e of tw ? [1] : [-1, 1]) for (const q of timingPulley(R, .0076, n)) g.add(mesh(q.translate(tw ? tw.gun + e * (tw.half + .0507) : e * .0507, 0, 0), M.pulley)); return g };
/* ---------- หุ่นแบบ 2: ข้างขวาที่ปัดกับหอลูกกลิ้งยาง หน้าชุดยิงคู่กับหัวดูดบล็อก ข้างซ้ายก้ามบนสองเสา ---------- */
// W = TWIN, H = HEAD จาก sim.js ความสูงจริงทุกค่า พิกัดหุ่น [หน้า, สูง, ขวา] ยกเว้นที่บอกว่า "พิกัดชุดบน" [ไปทางซ้าย, สูง, ไปทางหน้า]
const boxes = (g, L) => { for (const [x0, x1, y0, y1, z0, z1, m] of L) g.add(mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m)); return g };
// ช่องสามเหลี่ยมมุมมนบนแผ่น s (d = ระยะจากขอบถึงช่อง, r = รัศมีมุม)
const tri = (s, P, d, r) => {
  const L = [0, 1, 2].map(i => Math.hypot(P[(i + 1) % 3][0] - P[(i + 2) % 3][0], P[(i + 1) % 3][1] - P[(i + 2) % 3][1])), S = L[0] + L[1] + L[2], I = [0, 1].map(k => (L[0] * P[0][k] + L[1] * P[1][k] + L[2] * P[2][k]) / S), A = Math.abs((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1])) / S, k = (A - d) / A, Q = P.map(p => [I[0] + (p[0] - I[0]) * k, I[1] + (p[1] - I[1]) * k]), h = new T.Path();
  const to = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * r / l, p[1] + (q[1] - p[1]) * r / l] }; Q.forEach((p, i) => { const u = to(p, Q[(i + 2) % 3]), v = to(p, Q[(i + 1) % 3]); h[i ? 'lineTo' : 'moveTo'](...u); h.quadraticCurveTo(...p, ...v) }); h.closePath(); s.holes.push(h);
};
// แผ่นโครงถักสองแนว: across = ขวางหน้าหุ่น (รูปวาดในระนาบ [ขวา, สูง]), along = ตามยาวหุ่น (ระนาบ [หน้า, สูง])
const across = (truss, x, t, o, c, d) => truss(o, c, d, [], t).rotateY(-PI / 2).translate(x, 0, 0), along = (truss, z, t, o, c, d) => truss(o, c, d, [], t).translate(0, 0, z), rect = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
// แบ่งช่องถักเท่า ๆ กันในกรอบ a..b, c..d เป็น n x m ช่อง
const grid = (a, b, c, d, n, m, e = .006) => { const O = [], w = (b - a - e * (n + 1)) / n, h = (d - c - e * (m + 1)) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = a + e + i * (w + e), y = c + e + j * (h + e); O.push([x, y, x + w, y + h]) } return O };
// โครงล่าง: แผ่นหลัง หอลำเลียงข้างขวา เสาที่ปัดสองต้น และฉากรับรางหัวดูดบล็อก
export const SPOST = [-.1455, .1455];   // เสาฟ้าสองต้นของที่ปัดข้างขวา คร่อมหัวท้ายช่องดูดบอล ใบปัดกางออกระหว่างเสาโดยไม่ชนเสา
// แผ่นพื้นสองชั้น บากมุมสี่มุมให้ล้อ และเว้นกลางข้างขวาให้ทางลูกบอล
export function twinDeck(M, W) {
  const g = new T.Group(), q = .1070, w0 = -.0870, w1 = .1000, P = [[-.1600, w0], [-q, w0], [-q, -.1190], [q, -.1190], [q, w0], [.1600, w0], [.1600, w1], [.1083, w1], [.1083, .0632], [-.1083, .0632], [-.1083, w1], [-.1600, w1]], s = new T.Shape(P.map(([f, l]) => new T.Vector2(f, -l)));
  for (const [f, l] of [[-.055, -.010], [.040, .010], [-.010, -.070]]) hole(s, f, -l, .016); for (const y of [.0084, .0354]) g.add(mesh(slab(s, .0030, 12).rotateX(-PI / 2).translate(0, y, 0), M.print)); return g;
}
export function twinFrame(M, W, truss) {
  const g = new T.Group(), P = (q, m = M.print) => g.add(mesh(q, m)), S = W.side, Y = LINK2.map(p => p[1] - .018), X = .1401, w = W.wall[1][0], z0 = w + .0005, E = .1368, V = .1556, J = IDLE.map(([x, y]) => [.020 - x, y - .018]);
  P(across(truss, -.1590, .003, rect(-.1200, .0600, .064, .3375), grid(-.1200, .0600, .064, .240, 3, 2)));
  for (const f of [-.1000, .0900]) for (const l of [-.1180, .0480]) boxes(g, [[f, f + .0100, .0370, .0590, l, l + .0090, M.print]]);
  // หอลำเลียงกลางข้างขวา: แผ่นหัวท้ายรับเพลาลูกกลิ้งด้านนอก ยื่นออกเฉพาะช่วงลูกกลิ้ง ช่วงขอบชั้นของหอกลางหุบเข้าและบากช่องให้ที่ปัดพับ
  const cell = [[.0670, .0760, .1240, .1160], [.0860, .1240, .1060, .1900], [.0860, .4000, .1220, .4170], [.0670, .4230, .1220, .5300]], o = [[z0, .0105], [E, .0105], [E, .1060], [.1180, .1130], [.1180, .1880], [E, .1950], [E, .2330], [.0835, .2330], [.0835, .3720], [E, .3720], [V, .3765], [V, .5260], [.1440, .5420], [z0, .5420]];
  for (const e of [-1, 1]) P(across(truss, e * .1064, .0028, o, cell, [...Y.slice(1).map(y => [X, y, .0036]), ...J.slice(0, e < 0 ? 2 : 1).map(q => [...q, .0036])]));
  for (const y of Y.slice(1)) { P(rodX(.0062, .1078, .1088, y, X, 16), M.silver); P(rodX(.0032, .1000, .1078, y, X, 8), M.silver) }
  // แผ่นไถลเรียบด้านใน: รับลูกจากพื้นด้วยปลายโค้ง แล้วตั้งตรงขึ้นไปถึงขอบตะกร้า ลูกกลิ้งด้านนอกกดลูกไถลขึ้นไปตามแผ่น
  const a0 = .1050, a1 = -.1050, l0 = z0 + .0036, l1 = l0 + .0015, cy = .078, r = .0747, cx = l1 + r; boxes(g, [[a1, a0, cy, .4420, l0, l1, M.white], [a1, .0915, .4420, .4665, l0, l1, M.white]]);
  { const s = new T.Shape(), N = 14, q = (R, i) => { const a = PI + 1.53 * i / N; return [cx + R * Math.cos(a), cy + R * Math.sin(a)] }; for (let i = 0; i <= N; i++) s[i ? 'lineTo' : 'moveTo'](...q(r, i)); for (let i = N; i >= 0; i--) s.lineTo(...q(r + .0015, i)); s.closePath(); P(slab(s, a0 - a1, 1).rotateY(-PI / 2), M.white) }
  P(rodX(.0016, a1, .0915, .4665, l1 - .0008, 10), M.silver);
  // ฝาโค้งพาลูกเลี้ยวเข้าตะกร้า
  for (const f of [-.0990, -.0594, -.0198, .0198, .0594, .0990]) { const s = new T.Shape(), R = .0732, N = 14, b0 = .90, b1 = 1.62, q = (R, i) => { const a = b0 + (b1 - b0) * i / N; return [l0 + R * Math.cos(a), .4665 + R * Math.sin(a)] }; for (let i = 0; i <= N; i++) s[i ? 'lineTo' : 'moveTo'](...q(R, i)); for (let i = N; i >= 0; i--) s.lineTo(...q(R - .0018, i)); s.closePath(); P(slab(s, .0100, 1).rotateY(-PI / 2).translate(f, 0, 0)) }
  boxes(g, [[a1, a0, .5240, .5268, .1092, .1120, M.print]]);
  // มอเตอร์ตัวเดียวบนเพลาพักตัวบนด้านท้าย หมุนลูกกลิ้งทั้งห้าผ่านสายพาน
  { const [l, y] = J[1]; P(rodX(.0088, -.1310, -.1262, y, l, 18), M.white); P(rodX(.0092, -.1540, -.1310, y, l, 20), M.alu); boxes(g, [[-.1290, -.1262, y - .0110, y + .0110, .0610, l + .0100, M.print], [-.1290, -.1078, y - .0130, y - .0110, .0610, .0630, M.print]]) }
  // เสาฟ้าสองต้นของที่ปัด ฉากหัวเสา ฉากเท้า ตลับลูกปืนจุดหมุนแขนล่าง และมอเตอร์ที่ปลายหน้า
  const T1 = .4060, la = .1285, lb = .1365, d = .0047;
  for (const f of SPOST) { const e = Math.sign(f), x = (a, b) => [Math.min(e * a, e * b), Math.max(e * a, e * b)], F = Math.abs(f); boxes(g, [[f - d, f + d, .0640, T1, la, lb, M.steel], [f - d, f + d, .0640, .0700, .0950, lb, M.print], [f - d, f + d, .0370, .0700, .0950, .1000, M.print], [...x(.1305, F - d), S.y - .0100, S.y + .0100, S.p - .0110, lb, M.print]]); for (let y = .096; y < .40; y += .028) g.add(mesh(rodZ(.0024, lb - .0002, lb + .0005, f, y, 10), M.dark)) }
  boxes(g, [[.1078, SPOST[1] - d, .3780, .3980, la, lb, M.print], [-.1605, -.1575, .3375, .3980, .0400, .0600, M.print], [-.1605, -.1575, .3780, .3980, .0600, lb, M.print], [-.1605, SPOST[0] - d, .3780, .3980, la, lb, M.print]]);
  g.add(mesh(rodX(.0088, .1405, .1530, S.y, S.p, 18), M.white), mesh(rodX(.0092, .1530, .1600, S.y, S.p, 18), M.alu)); for (const e of [-1, 1]) g.add(mesh(rodX(.0030, Math.min(e * .1300, e * .1405), Math.max(e * .1300, e * .1405), S.y, S.p, 8), M.silver));
  // หัวรางของหัวดูดบล็อกยึดกลับเข้าหอ
  boxes(g, [[.1078, .1600, .4870, .4960, .0815, .0905, M.steel], [.1360, .1600, .4870, .4960, .0905, .1255, M.steel]]); for (const [f, l] of [[.1420, .1205], [.1540, .1205], [.1480, .0860]]) g.add(mesh(rodY(.0030, .4960, .4975, f, l, 6), M.silver)); return g;
}
// เสาก้ามสองต้นข้างซ้ายหน้าหลัง เจาะรูตลอดแนว คานผูกหัวกับกลางเสา และฉากยึดเข้าโครง
export function twinPosts(M, P) {
  const g = new T.Group(); P.forEach((f, i) => { boxes(g, [[f - .0080, f + .0080, .0860, .5330, -0.1285, -0.1205, M.steel], [f - .0125, f + .0125, .0815, .0930, -0.1285, -0.0880, M.print]]); for (let y = .106; y < .53; y += .032) g.add(mesh(rodZ(.0026, -0.1289, -0.1281, f, y, 10), M.dark)) });
  const [a, b] = P; boxes(g, [[a + .008, b - .008, .3450, .3550, -0.1280, -0.1210, M.steel], [a + .008, b - .008, .5230, .5320, -0.1280, -0.1210, M.steel], [a - .005, a + .005, .4900, .5000, -0.1210, -0.1160, M.print], [.0600, .0700, .5230, .5320, -0.1210, -0.1160, M.print], [-.0600, -.0500, .5230, .5320, -0.1210, -0.1160, M.print]]);
  for (const f of P) g.add(mesh(rodZ(.0085, -0.1270, -0.1220, f, .5330, 18), M.pulley), mesh(rodZ(.0025, -0.1288, -0.1200, f, .5330, 6), M.silver)); return g;
}
export const twinStage = M => { const g = boxes(new T.Group(), [[-.0055, .0055, -.4900, 0, -0.1271, -0.1219, M.alu], [-.0070, .0070, -.0040, 0, -0.1280, -0.1210, M.print]]); return g };   // เสาก้ามท่อนใน (จุดกำเนิด = ยอดเสา)
// ก้ามแบบสองเสา: คานเจาะรูพาดหน้าเสา ตัวเลื่อนหนีบเสาละตัว สกรูขับและมอเตอร์ (จุดกำเนิด = ระดับกลางขาหนีบ)
export function twinBeam(M, [a, b]) {
  const g = boxes(new T.Group(), [[a - .010, b + .0190, -.0040, .0190, -0.1340, -0.1292, M.steel], [.0160, .0520, .0190, .0400, -0.1350, -0.1292, M.alu]]); { const { x: [p, q], y, R, z } = SLIDEB; boxes(g, [[p, q, y + R - .0010, y + R, z - .0024, z + .0024, M.green], [p, q, y - R, y - R + .0010, z - .0024, z + .0024, M.green], [p - .0085, p - .0020, y - .0040, -.0040, z + .0030, z + .0046, M.print], [q - .0030, q + .0030, y - .0040, -.0040, z + .0030, z + .0046, M.print]]); g.add(mesh(rodZ(.0070, z + .0046, z + .0150, p, y, 18), M.alu)) }
  for (let x = a + .024; x < b - .012; x += .024) g.add(mesh(rodZ(.0032, -0.1343, -0.1335, x, .0075, 10), M.dark));
  for (const f of [a, b]) { boxes(g, [[f - .0160, f + .0160, .0190, .0500, -0.1360, -0.1292, M.print], [f - .0160, f + .0160, -.0100, -.0040, -0.1360, -0.1292, M.print]]); for (const s of [-1, 1]) for (const y of [-.004, .044]) g.add(mesh(rodZ(.0062, -0.1290, -0.1205, f + s * .0142, y, 14), M.white), mesh(rodZ(.0020, -0.1368, -0.1195, f + s * .0142, y, 6), M.silver)) }
  g.add(mesh(rodX(.0080, .0120, .0460, .0490, -0.1290, 16), M.white), mesh(rodX(.0083, .0440, .0560, .0490, -0.1290, 16), M.alu), mesh(rodX(.0024, a + .016, b - .016, .0265, -0.1325, 8), M.silver)); return g;
}
// สายพานเลื่อนก้ามใต้คาน: มู่เล่ย์หัวท้าย และแผ่นจับสายพานที่พาขาหนีบทั้งคู่ไปด้วยกัน (จุดกำเนิดแผ่นจับ = ก้ามอยู่กลาง)
export const SLIDEB = { x: [-.1040, .0980], y: -.0165, R: .0040, z: -.1330 };
export const twinPul = M => { const R = SLIDEB.R - .0010, g = new T.Group(); g.add(mesh(rodZ(R, -.0026, .0026, 0, 0, 14), M.pulley), mesh(rodZ(R + .0012, -.0034, -.0026, 0, 0, 14), M.white), mesh(rodZ(.0012, -.0040, .0044, 0, 0, 8), M.silver)); g.add(mesh(new T.BoxGeometry(.0052, .0010, .0004).translate(0, 0, -.0036), M.dark)); return g };
export const twinPad = M => boxes(new T.Group(), [[-.0220, .0120, -.0137, -.0095, -.1366, -.1296, M.print], [-.0220, .0120, -.0118, -.0095, -.1296, -.1286, M.print]]);
// ขาหนีบหนึ่งข้าง เลื่อนไปตามคาน (จุดกำเนิด = แนวคาน ยื่นออก -z) e = ด้านที่หันเข้าหาของ
export function twinFinger(M, e) {
  const X = (a, b) => [Math.min(e * a, e * b), Math.max(e * a, e * b)], g = boxes(new T.Group(), [[-.0100, .0100, .0195, .0245, -.0030, .0058, M.print], [-.0100, .0100, -.0095, -.0045, -.0030, .0058, M.print], [-.0100, .0100, -.0095, .0245, -.0060, -.0024, M.print], [-.0030, .0030, .0380, .0500, -.0615, -.0024, M.steel], [-.0030, .0030, -.0500, -.0380, -.0615, -.0024, M.steel], [-.0030, .0030, -.0380, .0380, -.0615, -.0525, M.steel], [-.0030, .0030, -.0380, .0380, -.0140, -.0024, M.steel], [-.0012, .0012, -.0380, .0380, -.0525, -.0140, M.print], [...X(-.0030, -.0022), -.0440, .0440, -.0600, -.0200, M.print]]);
  for (let i = -2; i < 3; i++) g.add(mesh(rodZ(.0040, -.0585, -.0215, e * .0008, i * .0170, 14), M.silver), mesh(rodZ(.0018, -.0612, -.0188, e * .0008, i * .0170, 8), M.pulley)); return g;
}
// ขาหนีบหลังของแบบ 2 = ชุดพ่นกรวย: สายพานเขียวแนวตั้งบนมู่เล่ย์บนล่าง มอเตอร์อยู่โคนขา (จุดกำเนิดเดียวกับ twinFinger หน้าสัมผัสกรวย x = .003 หนาไปทางท้ายหุ่น t)
export const SPITB = { x: -.0065, y: .0385, R: .0095, z: [-.0590, -.0225] };
export function twinSpit(M, t) {
  const { x, y, R, z: [z0, z1] } = SPITB, b = .003 - t, g = boxes(new T.Group(), [[-.0120, .0100, .0195, .0245, -.0030, .0058, M.print], [-.0120, .0100, -.0095, -.0045, -.0030, .0058, M.print], [-.0140, .0030, -.0300, .0245, -.0062, -.0024, M.print], [-.0140, -.0100, -.0300, .0245, -.0200, -.0062, M.steel], [b, b + .0024, -.0300, .0300, z0, z1, M.steel]]);
  const s = new T.Shape(), r = .0088; s.absarc(0, y, r, 0, PI, false); s.absarc(0, -y, r, PI, 2 * PI, false); s.closePath(); for (const v of [-y, y]) hole(s, 0, v, .0028); { const h = new T.Path(), w = .0042; h.absarc(0, -.021, w, PI, 2 * PI, false); h.absarc(0, .021, w, 0, PI, false); h.closePath(); s.holes.push(h) }
  for (const z of [z0 - .0014, z1 + .0014]) g.add(mesh(slab(s, .0020, 10, .0003).translate(x, 0, z), M.steel));
  const q = new T.Shape(), i = new T.Path(), k = R - .0018; q.absarc(0, y, R, 0, PI, false); q.absarc(0, -y, R, PI, 2 * PI, false); q.closePath(); i.absarc(0, y, k, 0, PI, false); i.absarc(0, -y, k, PI, 2 * PI, false); i.closePath(); q.holes.push(i); g.add(mesh(slab(q, z1 - z0 - .0012, 12, 0).translate(x, 0, (z0 + z1) / 2), M.green));
  for (const v of [-y, y]) g.add(mesh(rodZ(k - .0004, z0 + .001, z1 - .001, x, v, 18), M.pulley), mesh(rodZ(.0026, z0 - .0025, z1 + .0030, x, v, 8), M.silver)); for (const v of [-.013, .013]) g.add(mesh(rodZ(k - .0004, z0 + .001, z1 - .001, x, v, 14), M.pulley));
  g.add(mesh(rodZ(.0080, -.0185, -.0035, x, y, 20), M.tire), mesh(rodZ(.0082, -.0070, -.0050, x, y, 20), M.silver)); return g;
}
// ชั้นบนของก้ามแบบ 2: คานบางเกาะเสาก้ามคู่เดิม ประคองกรวยใบบน (จุดกำเนิด = ระดับกลางคาน)
export function twinTop(M, [a, b]) {
  const g = boxes(new T.Group(), [[a - .0140, b + .0140, -.0100, .0100, -.1310, -.1292, M.steel], [a - .0140, b + .0140, .0082, .0100, -.1322, -.1310, M.alu], [a - .0140, b + .0140, -.0100, -.0082, -.1322, -.1310, M.alu]]); for (let x = a + .024; x < b - .012; x += .024) g.add(mesh(rodZ(.0030, -.1313, -.1306, x, 0, 10), M.dark));
  for (const f of [a, b]) for (const s of [-1, 1]) g.add(mesh(rodZ(.0060, -.1290, -.1205, f + s * .0142, 0, 14), M.white), mesh(rodZ(.0019, -.1318, -.1195, f + s * .0142, 0, 6), M.silver)); return g;
}
// ตัวเลื่อนกับบานพับของนิ้วประคอง (จุดกำเนิด = แกนบานพับ)
export const twinTopCar = M => { const g = boxes(new T.Group(), [[-.0085, .0085, -.0080, .0080, .0070, .0113, M.print], [-.0040, .0040, -.0095, -.0072, -.0030, .0113, M.print], [-.0040, .0040, .0072, .0095, -.0030, .0113, M.print]]); g.add(mesh(rodY(.0018, -.0100, .0100, 0, 0, 10), M.silver)); return g };
// นิ้วประคองหนึ่งข้าง ถือลูกกลิ้งนอน พับแนบคานได้ (จุดกำเนิด = แกนบานพับ ยื่นออก -z) e = ด้านที่หันเข้าหากรวย
export const TOPR = { x: .0045, R: .0070, z: [-.0520, -.0110] };
export function twinTopFing(M, e) {
  const { x, z: [z0, z1] } = TOPR, X = (a, b) => [Math.min(e * a, e * b), Math.max(e * a, e * b)], g = boxes(new T.Group(), [[...X(-.0100, .0005), .0076, .0095, -.0550, -.0085, M.steel], [...X(-.0100, .0005), -.0095, -.0076, -.0550, -.0085, M.steel], [...X(-.0100, .0005), -.0095, .0095, -.0550, -.0532, M.steel], [...X(-.0100, .0005), -.0095, .0095, -.0104, -.0085, M.steel], [-.0030, .0030, -.0070, .0070, -.0090, .0020, M.print]]);
  g.add(mesh(rodZ(.0022, z0 - .0036, z1 + .0030, -e * x, 0, 8), M.silver)); return g;
}
// ลูกกลิ้งของนิ้วประคอง (จุดกำเนิด = แกนหมุน) drive = ข้างที่มีมอเตอร์ในตัว หุ้มยางเขียวเป็นสัน
export function twinTopRoll(M, drive) {
  const { R, z: [z0, z1] } = TOPR, g = new T.Group(); g.add(mesh(rodZ(R - .0008, z0, z1, 0, 0, 20), drive ? M.green : M.white)); for (const z of [z0 + .0008, z1 - .0008]) g.add(mesh(rodZ(R - .0002, z - .0008, z + .0008, 0, 0, 20), M.pulley));
  if (drive) for (let i = 0; i < 8; i++) g.add(mesh(new T.BoxGeometry(.0020, .0016, z1 - z0 - .0040).translate(0, R - .0008, (z0 + z1) / 2).rotateZ(i * PI / 4), M.green)); return g;
}
// แกนสปริงม้วนในถาด ยืดขึ้นสอดในกรวยใบบน (จุดกำเนิดเดียวกับแผ่นถาด)
export const twinRod = (M, { u, y }) => { const g = new T.Group(), c = -(u - .1455), h = y - .4407; g.add(mesh(rodY(.0045, h + .0100, .2490, 0, c, 16), M.silver), mesh(rodY(.0045, .2490, .2520, 0, c, 16, .0025), M.red)); return g };
// แขนดูดลูกข้างหุ่น ชั้นล่าง: แผ่นข้างสองแผ่นที่หัวท้ายแกนใบพัด (จุดหมุน = จุดกำเนิด แขนยาว L ชี้ขึ้น แกนใบพัดวางตามยาวหุ่น)
export function sideArm(M, L, [f0, f1]) {
  const s = new T.Shape(), r = .0070; s.absarc(0, 0, r, PI, 2 * PI, false); s.absarc(0, L, r, 0, PI, false); s.closePath(); for (const y of [0, L]) { const h = new T.Path(); h.absarc(0, y, .0030, 0, 2 * PI, true); s.holes.push(h) } { const h = new T.Path(), w = .0030; h.absarc(0, L * .26, w, PI, 2 * PI, false); h.absarc(0, L * .74, w, 0, PI, false); h.closePath(); s.holes.push(h) }
  const g = new T.Group(), q = slab(s, .0040, 10, .0004).rotateY(PI / 2); for (const x of [f0 - .0085, f1 + .0085]) g.add(mesh(q.clone().translate(x, 0, 0), M.steel)); for (const [u, v] of [[f0 - .0150, f0 - .0065], [f1 + .0065, f1 + .0150]]) g.add(mesh(rodX(.0040, u, v, 0, 0, 12), M.alu)); for (const y of [0, L]) for (const x of [f0 - .0111, f1 + .0111]) g.add(mesh(rodX(.0048, x - .0008, x + .0008, y, 0, 12), M.print)); return g;
}
// ลูกกลิ้งปัดบน: ตัวเลื่อนบนเสาฟ้าสองต้น (ขึ้นลง) ถือรางเลื่อนตัวนอก
export function twinRise(M, [f0, f1], [a, b]) {
  const g = new T.Group(); for (const [x0, x1, r0, r1, f] of [[f0 - .0075, a - .0098, a - .0110, a - .0098, f0], [b + .0098, f1 + .0075, b + .0098, b + .0110, f1]]) { boxes(g, [[x0, x1, -.0200, .0200, .1370, .1395, M.red], [x0, x1, -.0200, .0200, .1255, .1280, M.red], [r0, r1, -.0110, .0110, .0890, .1480, M.steel]]); for (const y of [-.013, .013]) g.add(mesh(rodZ(.0020, .1390, .1402, f, y, 6), M.silver)) } return g;
}
// รางเลื่อนตัวกลางสองชั้น k = 1, 2 (ยืดซ้อนกันแบบรางลิ้นชัก)
export function twinSlide(M, [a, b], k) { const d = .0098 - k * .0011, h = .0110 - k * .0018; return boxes(new T.Group(), [[a - d - .0011, a - d, -h, h, .0890, .1480, M.alu], [b + d, b + d + .0011, -h, h, .0890, .1480, M.alu]]) }
// ปลายแขนเลื่อนของลูกกลิ้งปัดบน (จุดกำเนิด = แกนใบพัด)
export function twinReach(M, [f0, f1]) {
  const g = new T.Group(); for (const [x0, x1] of [[f0 - .0076, f0 - .0064], [f1 + .0064, f1 + .0076]]) { boxes(g, [[x0, x1, -.0056, .0056, -.0230, .0350, M.steel]]); g.add(mesh(rodX(.0046, x0 - .0004, x1 + .0004, 0, 0, 12), M.print)) } g.add(mesh(rodX(.0030, f0 - .0065, f1 + .0065, 0, -.0200, 8), M.alu)); return g;
}
// ลิฟต์หนีบบล็อกแถวหน้า: แผ่นยางเขียวประกบสองข้างบล็อก ตัวเลื่อนลอดร่องผนังไปเกาะรางนอกช่อง เลื่อนขึ้นลง (จุดกำเนิด = กลางบล็อก กลางช่อง) f = กลางแถวหน้า
export function twinHold(M, f) {
  const g = new T.Group(); for (const e of [-1, 1]) { const q = (x0, x1, y, a, b, m) => boxes(g, [[f + x0, f + x1, -y, y, Math.min(e * a, e * b), Math.max(e * a, e * b), m]]); q(-.0560, .0560, .0100, .0616, .0630, M.steel); q(-.0540, .0540, .0260, .0602, .0618, M.green); if (e > 0) q(-.0066, .0066, .0150, .0630, .0680, M.print); else { q(-.0060, .0060, .0120, .0630, .0700, M.print); q(-.0110, .0110, .0150, .0700, .0775, M.print) } } return g;
}
// ลิฟต์หลัง: แผ่นประกบสองข้างของก้อนแถวหลัง ตัวเลื่อนลอดร่องผนังไปเกาะรางตั้งนอกช่อง (จุดกำเนิด = กลางบล็อก กลางช่อง)
export function twinJack(M, f) {
  const g = new T.Group(); for (const e of [-1, 1]) { const q = (x0, x1, y, a, b, m) => boxes(g, [[f + x0, f + x1, -y, y, Math.min(e * a, e * b), Math.max(e * a, e * b), m]]); q(-.0520, .0520, .0100, .0616, .0630, M.steel); q(-.0500, .0500, .0180, .0602, .0618, M.green); q(-.0066, .0066, .0150, .0630, .0680, M.print); q(-.0110, .0110, .0150, .0680, .0745, M.print) } return g;
}
// แก้มสายพานปากช่อง (e = ข้าง): สายพานเขียวสองเส้นบนแผ่นฟ้า ปกติแนบผนังบาน หุบเข้ามาหนีบก้อนกลางที่ปากช่อง (จุดกำเนิด = ผิวสายพาน)
export function twinCheek(M, e, F, lip) {
  const g = new T.Group(), q = (x0, x1, y0, y1, a, b, m) => boxes(g, [[x0, x1, y0, y1, Math.min(e * a, e * b), Math.max(e * a, e * b), m]]); for (const y of [.214, .274]) q(F + .0060, lip - .0040, y, y + .0120, 0, .0016, M.green);
  q(F + .0090, lip - .0070, .2180, .2820, .0016, .0032, M.steel); for (const y of [.2300, .2660]) g.add(mesh(rodZ(.0028, Math.min(e * .0032, e * .0300), Math.max(e * .0032, e * .0300), (F + lip) / 2, y, 10), M.silver)); return g;
}
// ช่องเก็บบล็อกช่องเดียวหน้าหุ่น ลึกสองแถว สองชั้น: พื้นสายพานเขียวสองเส้น สายพานข้างพาชั้นบนไปแถวหลัง ผนังมีร่องตั้งให้ลิฟต์หนีบเลื่อน ปากบานรับบล็อกเยื้อง และจมูกสองข้างที่ยันหน้าโต๊ะ
export function twinBay(M, { lane: c, seat, wall, flare: F, back, lip, nose }, truss) {
  const [L, R] = wall, f = seat[1], g = boxes(new T.Group(), [[back, lip, .0590, .0615, -.1190, R[0] + .002, M.print], [back - .003, back, .0615, .3320, L[0] - .002, R[0] + .002, M.print]]), h = .060;
  for (const e of [-1, 1]) { boxes(g, [[back + .010, lip - .008, .0616, .0632, c + e * .030 - .0140, c + e * .030 + .0140, M.green]]); g.add(mesh(rodZ(.0080, c + e * .030 - .0145, c + e * .030 + .0145, back + .012, .0552, 16), M.green)) }
  for (const [e, [w0, w1]] of [[-1, L], [1, R]]) {
    const q = (x0, x1, y0, y1, z0, z1, m) => boxes(g, [[x0, x1, y0, y1, Math.min(z0, z1), Math.max(z0, z1), m]]), D = Math.abs(w1 - w0), t = Math.atan2(h, D), n = e < 0 ? .0020 : .0030, W = (a, b, k) => g.add(mesh(along(truss, w0 + e * .0008, .003, rect(a, b, .100, .334), grid(a, b, .100, .334, k, 3)), M.print));
    q(back, lip, .0635, .1000, w0, w0 + e * .002, M.print); g.add(mesh(new T.BoxGeometry(lip - F, .0025, Math.hypot(h, D)).rotateX(-e * t).translate((F + lip) / 2, .130, (w0 + w1) / 2 + e * .0013), M.print));
    W(back, seat[0] - .0075, 2); W(seat[0] + .0075, f - .0075, 3); W(f + .0075, F, 1); if (e < 0) { for (const x of [-.0085, .0085]) g.add(mesh(rodY(.0024, .0990, .3340, f + x, c + e * .0738, 8), M.silver)); q(f - .0130, f + .0130, .0950, .0990, w0 + e * .001, c + e * .0775, M.print); q(f - .0130, f + .0130, .3300, .3340, w0 + e * .001, c + e * .0775, M.print) }
    for (const x of [-.0085, .0085]) g.add(mesh(rodY(.0022, .1960, e < 0 ? .3680 : .3340, seat[0] + x, c + e * .0713, 8), M.silver)); for (const y of [.214, .274]) q(back + .0060, f - .0640, y, y + .0120, c + e * .0604, c + e * .0620, M.green); for (const x of [back + .0085, f - .0690]) g.add(mesh(rodY(.0022, .2080, .2920, x, c + e * .0632, 10), M.silver));
    q(F - .003, F, .1580, .3340, w0, w1, M.print); g.add(mesh(along(truss, w1 + e * n / 2, n, rect(F, lip, .158, .334), grid(F, lip, .158, .334, 1, 2)), M.print));
    if (e > 0) { q(F, lip, .3260, .3340, w1, w1 + .0042, M.steel); q(F, lip, .1580, .1660, w1 + .003, w1 + .012, M.steel); q(lip, nose, .1000, .2500, w1 + .004, w1 + .008, M.print); q(lip - .020, nose, .2380, .2500, w1 + .003, w1 + .014, M.steel); q(lip - .020, nose, .1000, .1120, w1 + .003, w1 + .014, M.steel); g.add(mesh(rodY(.0080, .1120, .2380, nose - .0085, w1 + .0115, 16), M.tire)) }
    else { q(lip - .022, nose, .1000, .2500, w1 - .0045, w1 - .0020, M.print); q(lip - .022, nose - .012, .2380, .2500, w1 - .0068, w1 - .0045, M.steel); q(lip - .022, nose - .012, .1000, .1120, w1 - .0068, w1 - .0045, M.steel); g.add(mesh(rodY(.0052, .1040, .2460, nose - .0056, w1 - .0050, 14), M.tire)) }
  } return g;
}
// เพลาใบแดงปากช่อง ตักขอบล่างของบล็อกขึ้นสายพาน
export function twinLip(M, lane) { const g = new T.Group(); g.add(mesh(rodZ(.0033, lane - .0560, lane + .0600, 0, 0, 6), M.silver)); for (const d of [-.045, -.015, .015, .045]) g.add(mesh(paddle(.0190, .0120).translate(0, 0, lane + d), M.red)); return g }
// หัวดูดบล็อก: แผ่นข้างสองแผ่น แขนซ้ายเกาะเสาก้ามต้นหน้า แขนขวาเกาะรางตั้งมุมหน้าขวา มอเตอร์อยู่ในวงสายพาน (จุดกำเนิด = ระดับแกนมู่เล่ย์)
export function twinHead(M, { f, b, L: [l0, l1] }, Z) {
  const g = new T.Group(), r = .0165, side = x0 => { const s = new T.Shape(); s.moveTo(f, r); s.absarc(f, 0, r, PI / 2, -PI / 2, true); s.lineTo(b, -r); s.absarc(b, 0, r, -PI / 2, -PI + .62, true); s.lineTo(x0, -.0090); s.lineTo(x0, .0150); s.lineTo(b - .006, .0150); s.closePath(); for (const x of [f, b]) hole(s, x, 0, .0040); tri(s, [[b + .012, -.0135], [f - .012, -.0135], [(b + f) / 2, .0100]], .0030, .0025); return s };
  g.add(mesh(slab(side(.1270), .0036, 10, .0003).translate(0, 0, l0 + .0020), M.steel), mesh(slab(side(.1760), .0036, 10, .0003).translate(0, 0, l1 - .0020), M.steel));
  boxes(g, [[.1760, .1865, -.0090, .0150, l1 - .0002, .1055, M.steel], [.1290, .1350, -.0090, .0250, .1100, .1305, M.red], [.1615, .1865, -.0090, .0250, .1050, .1305, M.red], [.1350, .1615, -.0090, .0250, .1100, .1147, M.red], [.1350, .1615, -.0090, .0250, .1265, .1305, M.red], [.1325, .1380, -.0090, .0250, -.1280, l0, M.red], [.1130, .1330, .0165, .0250, -.1200, l0 + .0040, M.red]]);
  for (const y of [-.004, .020]) g.add(mesh(rodZ(.0050, -.1280, -.1210, .1365, y, 14), M.white));
  g.add(mesh(rodZ(.0040, l0 + .004, l1 - .004, (b + f) / 2, .0080, 10), M.alu), mesh(rodZ(.0098, l0 + .0040, l0 + .0500, (b + f) / 2 - .012, -.0030, 20), M.alu), mesh(rodZ(.0085, l0 + .0500, l0 + .0560, (b + f) / 2 - .012, -.0030, 20), M.white)); for (const z of Z) g.add(mesh(sideBelt([b, 0], [f, 0], z, .0232, .0150, 24), M.green)); return g;
}
// เพลาหนึ่งต้นของหัวดูด: มู่เล่ย์ทุกแนวสายพานบนเพลาเดียวกัน
export function headRoll(M, { L: [l0, l1] }, Z) { const g = new T.Group(); for (const z of Z) for (const q of timingPulley(.0230, .0156, 24)) g.add(mesh(q.rotateY(PI / 2).translate(0, 0, z), M.pulley)); g.add(mesh(rodZ(.0060, l0 + .005, l1 - .005, 0, 0, 12), M.pulley), mesh(rodZ(.0032, l0 - .0015, l1 + .0015, 0, 0, 6), M.silver)); return g }
// สันยางบนสายพานหัวดูด วิ่งตามสายพานจริง: go(u) = เลื่อนไป u เมตร
export function headGrips(Z, { f, b, R }) {
  const n = 16, m = new T.InstancedMesh(new T.BoxGeometry(.0042, .0026, .0150), new T.MeshStandardMaterial({ color: '#7fe08d', roughness: .8 }), n * Z.length), r = R - .0010, A = f - b, B = PI * r, C = 2 * (A + B); m.frustumCulled = false; m.receiveShadow = true;
  m.go = u => { for (let i = 0; i < n; i++) { let s = ((i * C / n + u) % C + C) % C, x, y, a; if (s < A) { x = f - s; y = -r; a = 0 } else if ((s -= A) < B) { a = s / r; x = b - r * Math.sin(a); y = -r * Math.cos(a) } else if ((s -= B) < A) { x = b + s; y = r; a = PI } else { a = PI + (s - A) / r; x = f - r * Math.sin(a); y = -r * Math.cos(a) } Z.forEach((z, k) => { RO.position.set(x, y, z); RO.rotation.set(0, 0, -a); RO.updateMatrix(); m.setMatrixAt(k * n + i, RO.matrix) }) } m.instanceMatrix.needsUpdate = true }; m.go(0); return m;
}
// ตะกร้าใหญ่ (พิกัดชุดบน): สันกลางระหว่างสายพานสองเส้น พื้นลาดลงหาสายพาน ผนังหลังกับซ้ายเป็นแผ่นถัก ผนังหน้าเว้นช่องชุดยิง
export function twinBin(M, { k, cut, rim: [r0] }, { x1: A1, z0: B0 }, truss) {
  const y1 = r0, b0 = B0 - .0020, b1 = .1080, c0 = cut + .0010, P = q => g.add(mesh(q, M.print)), g = boxes(new T.Group(), [[.0120, .0620, .3615, .3648, c0, .1050, M.print], [-.0360, -.0140, .3615, .3645, c0, .1050, M.print], [.0915, .0945, .3385, .3725, B0, .1050, M.print], [.0140, .0170, .3385, .3615, c0, .1050, M.print], [.0570, .0600, .3385, .3615, c0, .1050, M.print], [-.0165, -.0135, .3385, .3615, c0, .1050, M.print]]), a = Math.atan(k), x0 = .0945, L = (A1 - x0) / Math.cos(a);
  P(new T.BoxGeometry(L, .003, b1 - c0 - .003).rotateZ(a).translate((x0 + A1) / 2, .3700 + (A1 - x0) / 2 * k, (c0 + b1) / 2)); const ys = .3700 + (A1 - x0) * k;
  P(across(truss, A1 + .0010, .002, rect(b0, b1, ys - .012, y1), grid(b0, b1, ys + .004, y1, 5, 1))); P(along(truss, b0 + .0010, .002, rect(-.0390, A1 + .002, .3385, y1), grid(-.0390, A1 + .002, .3385, y1, 4, 3)));
  boxes(g, [[.1336, A1 + .002, .3900, y1, .1050, .1080, M.print]]); P(across(truss, -.0375, .003, rect(b0, .1050, .3385, .4650), grid(b0, .1050, .3820, .4650, 6, 1))); boxes(g, [[-.0390, -.0360, .4650, y1, b0, -.1170, M.print]]);
  return boxes(g, [[-.0390, A1 + .002, .5320, y1, .1050, b1, M.print], [-.0390, -.0360, .5400, y1, b0, .1050, M.steel]]);
}
// ฝาพื้นตะกร้าท่อนหลัง (จุดกำเนิด = ขอบหน้าของผิวฝา): แผ่นเรียบเอียงมาข้างหน้า ปีกลาดข้างซ้าย และชายหน้ากันลูกตกลงช่องบล็อก บล็อกที่ลิฟต์หลังดันขึ้นมาหนุนฝานี้ขึ้นไปทั้งแผ่น
export function twinLid(M, { k, cut }, { x1: A1, z0: B0, belt }) {
  const L = cut - B0 - .0012, g = boxes(new T.Group(), [[-.0345, .0900, -.0016, 0, -L, -.0006, M.white], [-.0345, .0900, -.0016, .0006, -.0040, -.0006, M.steel]]), a = Math.atan(k), w = (A1 - .0008 - .0900) / Math.cos(a);
  g.add(mesh(new T.BoxGeometry(w, .0016, L - .0006).rotateZ(a).translate((.0900 + A1 - .0008) / 2, (A1 - .0908) / 2 * k - .0006, -(L + .0006) / 2), M.white));
  for (const x of [-.0330, .0870]) boxes(g, [[x, x + .0025, -.0060, -.0016, -L, -.0040, M.steel]]); return g;
}
// ปลอกตะกร้าที่ยืดขึ้นได้ (พิกัดชุดบน จุดกำเนิด = ขอบบน): แผ่นซ้ายกับหลังสวมนอกผนังเดิม ขอบเหล็กรอบปาก
export function twinCollar(M, { x1: A1, z0: B0 }) {
  const g = new T.Group(), H = .1150, x0 = A1 + .0024, x1 = A1 + .0044, z0 = B0 - .0040, z1 = B0 - .0023, U = -.0390, V = .1080;
  for (const [a, b, c, d, X] of [[x0, x1, z0, V, 0], [U, x1, z0, z1, 1]]) { boxes(g, [[a, b, -.0110, 0, c, d, M.steel]]); for (const y of [-.044, -.080, -H]) boxes(g, [[a, b, y, y + .005, c, d, M.print]]); for (let i = 0; i < 6; i++) { const s = X ? a + (b - a - .006) * i / 5 : c + (d - c - .006) * i / 5; boxes(g, [X ? [s, s + .006, -H, 0, c, d, M.print] : [a, b, -H, 0, s, s + .006, M.print]]) } }
  return boxes(g, [[U, U + .0025, -.0100, 0, z0, V, M.steel], [U, x1, -.0100, 0, V - .0025, V, M.steel]]);
}
// ลูกกรงฝั่งหอลำเลียงกับฝั่งชุดยิง ยืดตามปลอก (พิกัดชุดบน สูงหนึ่งหน่วย)
export const twinNet = (M, { x1: A1, z0: B0 }) => { const g = new T.Group(); for (const y of [.33, .66]) boxes(g, [[-.0385, -.0370, y - .03, y + .03, B0, .1070, M.print], [-.0385, A1 + .003, y - .03, y + .03, .1060, .1075, M.print]]); for (let i = 0; i < 6; i++) { const z = B0 + (.1020 - B0) * i / 5, x = -.0380 + (A1 + .0360) * i / 5; boxes(g, [[-.0385, -.0370, 0, 1, z, z + .005, M.print], [x, x + .005, 0, 1, .1060, .1075, M.print]]) } return g };
// ชุดยิงคู่หน้าหุ่น (พิกัดชุดบน): ล้อเหวี่ยงโตขึ้น รางโค้งสั้น ปากลำเงย 50° ใต้รางยกพ้นบล็อกที่ลอดเข้าช่อง
export const GUN2 = { y: .4635, z: .1080, R: .0335, my: .5130, mz: .1280, G: .1010 };
export function twinGun(M, { gun, half }) {
  const g = new T.Group(), add = (q, m) => g.add(mesh(q, m)), { y: wy, z: wz, my, mz, G } = GUN2, W = .0385, L = [gun - half, gun + half], xa = L[0] - W, xb = L[1] + W;
  const side = () => { const s = new T.Shape(); [[.1090, .3600], [.1330, .3600], [.1715, .3800], [.1715, .4400], [.1480, .5290], [.1090, .5290], [.1090, .4820], [.0980, .4820], [.0980, .4450], [.1090, .4450]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); s.closePath(); const A = [.1110, .3625], B = [.1320, .3625], C = [.1690, .3820], D = [.1690, .4390], E = [.1470, .5260], O = [.1400, .4300]; for (const t of [[A, B, O], [B, C, O], [C, D, O], [A, O, [.1110, .4420]], [O, D, E], [[.1260, .4870], O, E]]) tri(s, t, .0024, .0032); hole(s, wz, wy, .0058); return slab(s, .0055, 8, .0006).rotateY(-PI / 2) };
  for (const x of [xa - .0025, gun, xb + .0025]) add(side().translate(x, 0, 0), M.print);
  for (const e of [-1, 1]) {
    const x = e < 0 ? xa - .0045 : xb + .0045, f = new T.Shape(); [[.1735, .3790], [.1735, .4405], [.1497, .5300], [.1450, .5288], [.1685, .4395], [.1685, .3790]].forEach((q, i) => f[i ? 'lineTo' : 'moveTo'](...q)); f.closePath(); add(slab(f, .0100, 1, .0006).rotateY(-PI / 2).translate(x, 0, 0), M.print);
    const c = gun + e * half, X = (a, b) => e > 0 ? [c + a, c + b] : [c - b, c - a];
    add(rodX(.0116, ...X(.0085, .0125), my, mz, 22), M.copper); add(rodX(.0138, ...X(.0125, .0300), my, mz, 26), M.silver); add(rodX(.0122, ...X(.0300, .0318), my, mz, 22), M.cap); add(rodX(.0040, ...X(.0318, e < 0 ? .0385 : .0560), my, mz, 10), M.silver); add(rodX(.0152, ...X(.0012, .0082), my, mz, 26), M.print); boxes(g, [[...X(.0012, .0082), my - .0060, my + .0060, .1090, mz, M.print]]);
    if (e > 0) { const r0 = .0180, r1 = .0112, d = Math.hypot(my - wy, mz - wz), a = Math.asin((r0 - r1) / d), N = 12, loop = k => { const P = []; for (let i = 0; i <= N; i++) { const t = PI - a + (PI + 2 * a) * i / N; P.push(new T.Vector2((r0 - k) * Math.cos(t), (r0 - k) * Math.sin(t))) } for (let i = 0; i <= N; i++) { const t = a + (PI - 2 * a) * i / N; P.push(new T.Vector2((r1 - k) * Math.cos(t), d + (r1 - k) * Math.sin(t))) } return P }, s = new T.Shape(loop(0)); s.holes.push(new T.Path(loop(.0014).reverse())); add(slab(s, .0070, 6).rotateY(PI / 2).rotateX(Math.atan2(mz - wz, my - wy)).translate(c + e * .0507, wy, wz), M.belt) }
  }
  add(rodX(.0036, xa, xb, my, mz, 8), M.silver); boxes(g, [[xa, xb, .5235, .5290, .1090, .1180, M.print], [xa, xb, .5230, .5290, .1450, .1490, M.print]]);
  { const s = new T.Shape(), N = 30, p = (r, a) => [-(wz + Math.sin(a) * r), wy - Math.cos(a) * r], A0 = .012, A1 = .665; for (let i = 0; i <= N; i++) s[i ? 'lineTo' : 'moveTo'](...p(G, A0 + (A1 - A0) * i / N)); for (let i = N; i >= 0; i--) s.lineTo(...p(G + .0024, A0 + (A1 - A0) * i / N)); s.closePath(); add(new T.ExtrudeGeometry(s, { depth: xb - xa, bevelEnabled: false }).rotateY(PI / 2).translate(xa, 0, 0), M.print) }
  { const s = new T.Shape(rect(xa - .0055, gun + .0965, .3595, .5300).map(p => new T.Vector2(...p))); s.holes.push(new T.Path(rect(xa - .0015, xb + .0065, .3625, .5030).reverse().map(p => new T.Vector2(...p)))); add(slab(s, .0035, 1, .0004).translate(0, 0, .1072), M.print) } return g;
}
// ล้อเหวี่ยงสองลำบนเพลาเดียวกัน (รอบแกนล้อ)
export function twinFly(M, { gun, half }) { const g = new T.Group(), R = GUN2.R; for (const e of [-1, 1]) { const c = gun + e * half, a = e > 0 ? c - .0350 : c - .0370, b = e > 0 ? c + .0370 : c + .0350; g.add(mesh(rodX(R - .0008, a, b, 0, 0, 32), M.belt)); for (let i = 0; i < 5; i++) { const x = a + .004 + (b - a - .008) * i / 4; g.add(mesh(rodX(R, x - .0052, x + .0052, 0, 0, 32), M.tire)) } for (const x of [a, b]) for (let i = 0; i < 6; i++) g.add(mesh(rodX(.0032, x - .0004, x + .0004, R * .62 * Math.cos(i * PI / 3), R * .62 * Math.sin(i * PI / 3), 10), M.silver)) } g.add(mesh(rodX(.0040, gun - .0830, gun + .0965, 0, 0, 8), M.silver), gunPulley(M, .0166, 24, { gun, half })); return g }
// ที่ปัดล่าง: พูลเลย์ที่จุดหมุนแขน (แกนเดียวกับรอกลูกกลิ้งหน้าตัวกลาง) ต่อสายพานดำไปหมุนเพลาใบปัด วิ่งด้านในแขนซ้าย คร่อมคานขวาง — พิกัดกลุ่มแขน จุดหมุนอยู่ที่ 0
export const SWEEP = { z: -.1267, R: .0145, n: 20 };
export const sweepPulley = M => { const g = new T.Group(); zPulley(g, SWEEP.R, .0050, SWEEP.n, M); return g };
export const sweepBelt = (M, L) => mesh(sideBelt([0, 0], [0, L], SWEEP.z, SWEEP.R, .0044, SWEEP.n), M.belt);
// กล่องใส่แบตแบบในคลิป: ถาดดำเปิดหน้าขันกับแผ่นข้างขวาใต้ชุดยิง แบต LiPo สีเงินนอนตามยาว รัดสองสาย หัวต่อ XT60 เหลืองสายแดง-ดำ
export const PACK = { f0: -.150, f1: -.012, y: .2170, l: .1082 };
export function battery(M) {
  const g = new T.Group(), add = (q, m) => g.add(mesh(q, m)), { f0, f1, y, l } = PACK, L = f1 - f0, c = (f0 + f1) / 2, box = (x0, x1, y0, y1, z0, z1, m) => add(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m);
  // ถาด: แผ่นหลังเหลือแค่ขอบล่างกับขาสองข้าง ไม่บังรูสามเหลี่ยมของแผ่นข้าง พื้น ขอบหน้าเตี้ย และผนังหัวท้าย
  box(f0, f1, y - .003, y + .010, l, l + .003, M.print); for (const [u, v] of [[f0, f0 + .012], [-.0835, -.0735]]) box(u, v, y + .010, y + .0465, l, l + .003, M.print); box(f0, f1, y - .003, y, l + .003, l + .037, M.print); box(f0, f1, y, y + .009, l + .0345, l + .037, M.print); box(f0, f0 + .003, y, y + .026, l + .003, l + .0345, M.print); box(f1 - .003, f1, y, y + .012, l + .003, l + .0345, M.print);
  for (const x of [f0 + .006, -.0785]) add(rodZ(.0028, l + .003, l + .0048, x, y + .0418, 6), M.silver);
  // แบต: ก้อนเงินหุ้มหัวท้ายดำ
  const b0 = f0 + .0045, b1 = f1 - .0045, z0 = l + .0045, z1 = l + .0330, s = new T.Shape(), R = .004, w = z1 - z0, h = .0350; s.moveTo(R, 0); s.lineTo(w - R, 0); s.absarc(w - R, R, R, -PI / 2, 0); s.lineTo(w, h - R); s.absarc(w - R, h - R, R, 0, PI / 2); s.lineTo(R, h); s.absarc(R, h - R, R, PI / 2, PI); s.lineTo(0, R); s.absarc(R, R, R, PI, 1.5 * PI);
  const core = (u, v, m, k = 1) => add(new T.ExtrudeGeometry(s, { depth: v - u, bevelEnabled: false, curveSegments: 5 }).translate(-w / 2, -h / 2, 0).scale(k, k, 1).rotateY(-PI / 2).translate(v, y + .0004 + h / 2, (z0 + z1) / 2), m); core(b0 + .010, b1 - .010, M.lipo); core(b0, b0 + .010, M.wrap, .985); core(b1 - .010, b1, M.wrap, .985);
  // สายรัดสองเส้น
  for (const x of [f0 + .030, f1 - .030]) { box(x - .006, x + .006, y + h + .0006, y + h + .0020, l + .003, z1 + .0012, M.belt); box(x - .006, x + .006, y + .002, y + h + .0020, z1 + .0002, z1 + .0016, M.belt) }
  // สายไฟและหัวต่อ
  const wire = (P, m, r = .0019) => add(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p))), 14, r, 6), m), yc = y + .021, zc = l + .019;
  for (const [d, m] of [[-.0032, M.red], [.0032, M.belt]]) { wire([[b1 - .001, yc + d, zc], [b1 + .008, yc + d + .002, zc + .001], [b1 + .0150, yc + d, zc]], m); wire([[b1 + .0330, yc + d, zc], [b1 + .046, yc + d + .004, zc + .001], [b1 + .050, yc + d + .020, zc - .004], [b1 + .046, yc + d + .031, zc - .012], [b1 + .044, yc + d + .034, l - .002]], m) }
  box(b1 + .0140, b1 + .0235, yc - .0078, yc + .0078, zc - .0040, zc + .0040, M.xt); box(b1 + .0240, b1 + .0340, yc - .0070, yc + .0070, zc - .0034, zc + .0034, M.xt); return g;
}
// ถาดพักกรวยข้างซ้ายหน้าก้าม: k = 0 รางยึดตัวหุ่น, 1 รางท่อนกลาง (จุดกำเนิดเดียวกับราง), 2 ตัวเลื่อน (จุดกำเนิด = กลางถาด), 3 แผ่นถาดบานพับ (จุดกำเนิด = แกนบานพับ ยื่นออกทาง -z)
export function twinRack(M, k, { fold: [[a, b]], half: w, peg, u, y }) {
  const g = new T.Group(), y0 = .4270, y1 = .4385, H = .1455, q = (...p) => boxes(g, p);
  if (k === 0) { q([a, b, y0, y0 + .0022, -.1400, -.1372, M.alu], [a, b, y1 - .0022, y1, -.1400, -.1372, M.alu], [a, b, y0 + .0022, y1 - .0022, -.1384, -.1372, M.alu], [.1430, .1660, y0 - .0030, y1 + .0030, -.1372, -.1168, M.print], [.1430, .1660, y1 + .0030, y1 + .0230, -.1240, -.1168, M.print], [b - .0030, b, y0, y1, -.1428, -.1400, M.print]); for (const x of [.1475, .1615]) g.add(mesh(rodZ(.0020, -.1382, -.1366, x, (y0 + y1) / 2, 8), M.silver)) }
  else if (k === 1) q([a, b - .0032, y0 + .0026, y1 - .0026, -.1424, -.1386, M.steel]);
  else if (k === 2) { q([-w, w, y0, y1, -.1452, -.1426, M.print]); for (const x of [-w + .004, w - .004]) g.add(mesh(rodX(.0022, x - .004, x + .004, y1 + .0022, -H, 10), M.silver)) }
  else {
    const L = .2085 - H, t = .0040, h = y - (y1 + .0022), c = -(u - H), s = new T.Shape(); s.moveTo(-w, -.0015); s.lineTo(-w, -L + .008); s.quadraticCurveTo(-w, -L, -w + .008, -L); s.lineTo(w - .008, -L); s.quadraticCurveTo(w, -L, w, -L + .008); s.lineTo(w, -.0015); s.closePath();
    for (const [x, z] of [[-.0165, -.0160], [.0165, -.0160], [0, -.0190]]) hole(s, x, z, .0062); g.add(mesh(slab(s, t, 10, .0004).rotateX(PI / 2).translate(0, h - t / 2, 0), M.steel));
    g.add(mesh(new T.CylinderGeometry(.0085, .0120, peg, 22).translate(0, h + peg / 2, c), M.red)); for (const e of [-1, 1]) q([e * (w - .0045) - .0020, e * (w - .0045) + .0020, h, h + .0008, -L + .010, -.006, M.tire]);
  } return g;
}
