// ส่วนวาดภาพ 3 มิติ
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import * as F from './field.js';
import { GATE, gateEase, GF, BF, ARM, HOP, DRUM, WHEEL, DROP, MOUTH, BLADE, BLADE2, BY, TWIN, HEAD, HOP2, MOD, FEET, RACK, CONE, TOP } from './sim.js';
import { PARTS, MESH, DATA, UNIT, MATS } from './cad.js';
import * as K from './parts.js';
import { Coat } from './paint.js';
import { Garage } from './garage.js';
import { megaMesh, megaPose } from './mega3d.js';
import { megaNew } from './mega.js';
const { D, RED, BLUE, YEL } = F, PI = Math.PI;
// โครงหุ่นจากไฟล์ Onshape: ถอดข้อมูลครั้งเดียว ใช้ร่วมกันทุกคัน
const KEEP2 = [2, 16, 61, 67, 77];   // หุ่นแบบ 2 ใช้จากไฟล์เดิมเฉพาะมอเตอร์ล้อ และเสามุมหน้าขวา (รางหัวดูดบล็อก) ที่เหลือปั้นใหม่ใน parts.js
// มอเตอร์ล้อของหุ่นแบบ 2 ย้ายตามล้อ (FEET) ที่บางลง ขาเสามุมหน้าขวาบีบเข้า 68 มม.
const SLIM = z => z >= .110 ? z - .0685 : z, SHOE = .72;
// กล่องที่ตัดออกจากชิ้นเดิมของหุ่นแบบ 2 [หน้า0, หน้า1, สูง0, สูง1, ขวา0, ขวา1]: ยอดเสาราง
const HOLES = [[.12, .175, .5200, .60, .155, .175]];
const MOTOR = 13;   // ลำดับก้อนมอเตอร์ encoder ในไฟล์ cad.js
const CAD = Uint8Array.from(atob(DATA), c => c.charCodeAt(0)).buffer;
// แท่งเอียงใต้ชั้นข้าง: จุดอ้างอิงบนขอบบนของแท่ง มุมเอียง ใต้คานข้าง และหน้าเสา
const BR = { y: .6786, z: 1.4428, a: .80, c: Math.cos(.80), n: Math.sin(.80), top: D.resY + .0125 - .05, post: 1.4875 };
export class View {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    this.cam = new T.PerspectiveCamera(50, 1, .05, 60); this.mode = 'orbit'; this.yaw = 0; this.pit = 0; this.zoom = 1; this.orb = [-.9, .75, 6.2]; this.p = new T.Vector3(-4, 4, 4); this.l = new T.Vector3();
    const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep) } return t }; this.tex = tex;
    const M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .6, ...o });
    this.m = { al: M('#2b2d33', { roughness: .42, metalness: .5 }), plate: M('#3d4048', { roughness: .7 }), dark: M('#191a1f'), cap: M('#9a9da3', { metalness: .4 }), tan: M('#c9a56a'), red: M(RED), blue: M(BLUE), yel: M(YEL, { roughness: .8 }), prof: M('#1d1f23', { roughness: .36, metalness: .55 }), ply: M('#e3c6b4', { roughness: .65 }), rub: M('#17181b', { roughness: .9 }), silver: M('#dfe2e6', { metalness: .35, roughness: .35 }), glass: M('#b9c7d1', { transparent: true, opacity: .22, roughness: .1, depthWrite: false }), white: M('#f3f4f5'), tray: M('#363940', { roughness: .5, metalness: .35 }), panel: M('#1d1f24', { roughness: .45, metalness: .15 }), ridge: M('#4a4d55', { roughness: .4, metalness: .5 }), wire: M('#5b5f67', { metalness: .6, roughness: .4 }), tire: M('#2b2d32', { roughness: .85 }), hub: M('#aeb2b9', { roughness: .5 }), clip: M('#1596d6', { roughness: .4 }), carbon: M('#3d4149', { roughness: .45, metalness: .3 }), cyan: M('#1a94cc', { roughness: .35, metalness: .5 }), pow: M('#c4161c'), belt: M('#3f9d4b', { roughness: .6 }), star: M('#e3e8e4', { roughness: .55 }) };
    this.coat = new Coat(this); this.m.kraft = M('#ffffff', { map: tex(F.kraftCanvas(0, '#b23a34')), roughness: .85 }); this.m.board = M('#ffffff', { map: tex(F.kraftCanvas(1, '#3f8a52')), roughness: .85 });
    this.geo = { ball: new T.SphereGeometry(D.ball, 28, 18), cube: new T.BoxGeometry(.12, .12, .12), box: new T.BoxGeometry(1, 1, 1), hex: (() => { const g = new T.CylinderGeometry(1 / Math.sqrt(3), 1 / Math.sqrt(3), 1, 6).toNonIndexed(); g.computeVertexNormals(); return g })(), pin: new T.LatheGeometry([[0, -.145], [.034, -.145], [.05, -.085], [.049, -.05], [.042, -.012], [.029, .035], [.0268, .062], [.0315, .098], [.0315, .124], [.026, .14], [0, .145]].map(p => new T.Vector2(...p)), 20), band: new T.CylinderGeometry(.0275, .029, .007, 18), cone: new T.LatheGeometry([[.05, -.065], [.03, .085], [.025, .085], [.044, -.065], [.044, -.085]].map(p => new T.Vector2(...p)), 24), cbase: this.coneBase() };
  }
  coneBase() { const s = new T.Shape(), a = .06, q = .014; s.moveTo(-a + q, -a); s.lineTo(a - q, -a); s.quadraticCurveTo(a, -a, a, -a + q); s.lineTo(a, a - q); s.quadraticCurveTo(a, a, a - q, a); s.lineTo(-a + q, a); s.quadraticCurveTo(-a, a, -a, a - q); s.lineTo(-a, -a + q); s.quadraticCurveTo(-a, -a, -a + q, -a); const h = new T.Path(); h.absarc(0, 0, .044, 0, 2 * PI, true); s.holes.push(h); const g = new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false, curveSegments: 24 }); g.rotateX(-PI / 2); g.translate(0, -.085, 0); return g }
  // แท่งสนาม (วัสดุ al ระหว่าง slim) บางลงหนึ่งในสามรอบแกนเดิม ยืดปลายไปชนเสาที่บางลง แท่งที่วางพื้นยังแตะพื้น
  bx(g, m, x0, x1, y0, y1, z0, z1) {
    if (this.slim && m === this.m.al) {
      const e = [[x0, x1], [y0, y1], [z0, z1]].map(p => p[0] < p[1] ? p : [p[1], p[0]]), L = e.map(p => p[1] - p[0]), k = L.indexOf(Math.max(...L)), o = [0, 1, 2].filter(i => i !== k);
      if (o.every(i => L[i] < .046) && o.some(i => L[i] > .024)) { for (const i of o) { const c = (e[i][0] + e[i][1]) / 2, h = L[i] / 3; e[i] = i === 1 && e[i][0] < .001 ? [0, h * 2] : [c - h, c + h] } e[k] = [e[k][0] - .0067, e[k][1] + .0067] }
      [[x0, x1], [y0, y1], [z0, z1]] = e;
    }
    const b = new T.Mesh(this.geo.box, m); b.scale.set(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.castShadow = b.receiveShadow = true; g.add(b); return b
  }
  // ชิ้นส่วนโครงสนามวัดจากรูปถ่ายของจริง: เสาแปดเหลี่ยม 40 มม. ร่องแปดด้าน, คานหนา 15 สูง 50 มม. ร่อง 5 มม. บนล่างและข้าง (ข้างอยู่ต่ำจากขอบบน 10 มม.), สกรูหัวฝัง 13 มม. ห่างปลายคาน 47 มม.
  parts() {
    if (this.geo.oct) return; const V = (x, y) => new T.Vector2(x, y), tone = (g, dark) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const c = [0, 1, 2].reduce((a, k) => [a[0] + p.getX(i + k) / 3, a[1] + p.getY(i + k) / 3, a[2] + p.getZ(i + k) / 3], [0, 0, 0]), v = dark(...c) ? .10 : 1; C.fill(v, i * 3, i * 3 + 9) } g.setAttribute('color', new T.BufferAttribute(C, 3)); return g };
    // เสา: ด้านเรียบแปดด้าน (ระยะด้านถึงด้าน = 1) เซาะร่องกลางทุกด้าน
    const oct = (q, r1) => { const P = []; for (let k = 0; k < 8; k++) { const A = k * PI / 4, c = Math.cos(A), n = Math.sin(A), at = (r, u) => P.push(V(c * r - n * u, n * r + c * u)), h = Math.tan(PI / 8) / 2; at(.5, -h); at(.5, -q); at(r1, -q); at(r1, q); at(.5, q) }
    return tone(new T.ExtrudeGeometry(new T.Shape(P), { depth: 1, bevelEnabled: false }).rotateX(-PI / 2).translate(0, -.5, 0), (x, y, z) => { if (Math.abs(y) > .499) return false; const a = Math.round(Math.atan2(z, x) / (PI / 4)) * PI / 4; return x * Math.cos(a) + z * Math.sin(a) < .49 }) }; this.geo.oct = oct(.0625, .385); this.geo.octs = oct(.0025 / .0267, .36);   // octs = เสาเรียว 27 มม. ร่องกว้าง 5 มม. เท่าร่องคาน แผ่นไม้เสียบได้พอดี
    this.geo.octc = (() => { const r = .5 / Math.cos(PI / 8), g = new T.CylinderGeometry(r * .97, r, 1, 8).rotateY(PI / 8).toNonIndexed(); g.computeVertexNormals(); return g })();
    // คาน: หน้าตัดตามจริง ขอบบนอยู่ที่ y = 0 ยาวตามแกน z หนึ่งหน่วย
    const R = [[.0025, 0], [.0075, 0], [.0075, -.010], [.0036, -.010], [.0036, -.015], [.0075, -.015], [.0075, -.050], [.0025, -.050], [.0025, -.045]], S = [...R, ...R.map(([x, y]) => [-x, y]).reverse(), [-.0025, -.005], [.0025, -.005]];
    this.geo.bar = tone(new T.ExtrudeGeometry(new T.Shape(S.map(p => V(...p))), { depth: 1, bevelEnabled: false }).translate(0, 0, -.5), (x, y, z) => Math.abs(z) < .499 && Math.abs(x) < .0074 && y < -.0001 && y > -.0499);
    // แท่งเอียง: คานขนาดเต็ม ปลายบนตัดราบแนบใต้คานข้าง ปลายล่างตัดดิ่งแนบหน้าเสา
    { const q = this.geo.brace = this.geo.bar.clone(), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) < 0 ? (BR.y + y * BR.c - BR.top) / BR.n : (BR.post - BR.z - y * BR.n) / BR.c) } q.computeBoundingSphere(); q.computeBoundingBox() }
    this.geo.scr = new T.LatheGeometry([[.0065, 0], [.0057, .0012], [.0028, .0010], [.0024, .0002]].map(p => V(...p)), 14); this.geo.scd = new T.CircleGeometry(.0028, 6).rotateX(-PI / 2).translate(0, .0004, 0);
    this.m.bar = new T.MeshStandardMaterial({ color: '#3a3d43', roughness: .38, metalness: .35, vertexColors: true }); this.m.lid = new T.MeshStandardMaterial({ color: '#34383d', roughness: .75, metalness: .1 });
  }
  put(g, ge, m, x, y, z, ry = 0) { const o = new T.Mesh(ge, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; g.add(o); return o }
  // เสาแปดเหลี่ยมจาก y0 ถึง y1 ปิดหัวด้วยฝาดำหนา 5 มม. (รวมอยู่ใน y1)
  pole(g, x, z, y0, y1, lid = true, w = .04) { this.parts(); const h = lid ? y1 - .005 : y1, b = this.put(g, w === .0267 ? this.geo.octs : this.geo.oct, this.m.bar, x, (y0 + h) / 2, z); b.scale.set(w, h - y0, w); if (lid) { const c = this.put(g, this.geo.octc, this.m.lid, x, h + .0025, z); c.scale.set(w + .0015, .005, w + .0015) } return b }
  screw(g, x, y, z, nx, nz) { this.parts(); for (const [ge, m] of [[this.geo.scr, this.m.silver], [this.geo.scd, this.m.dark]]) { const o = this.put(g, ge, m, x, y, z); o.castShadow = false; if (nx) o.rotation.z = -nx * PI / 2; else if (nz) o.rotation.x = nz * PI / 2 } }
  // คานยาวตามแกน ax จาก u0 ถึง u1 แกนกลางที่ c ขอบบนที่ y: sc = ระยะสกรูจากปลาย, face = หน้าที่เห็นสกรู (-1, 1, 0 = ทั้งสอง), cap = ปลายที่มีฝาปิด
  bar(g, ax, c, u0, u1, y, { sc = [.047, .047], face = 0, cap = 0, k = 1 } = {}) {
    this.parts(); if (u0 > u1) [u0, u1] = [u1, u0]; const X = ax === 'x', L = u1 - u0, at = (u, w) => X ? [u, w] : [w, u], [x, z] = at((u0 + u1) / 2, c), b = this.put(g, this.geo.bar, this.m.bar, x, y, z, X ? PI / 2 : 0); b.scale.set(1, k, L);
    const U = L < .13 ? [(u0 + u1) / 2] : [sc[0] != null && u0 + sc[0], sc[1] != null && u1 - sc[1]].filter(u => u !== false && u != null); for (const u of U) for (const e of [-1, 1]) if (!face || face === e) { const [p, q] = at(u, c + e * .0075); this.screw(g, p, y - .0306 * k, q, X ? 0 : e, X ? e : 0) }
    if (cap) { const e = cap > 0 ? u1 : u0, k = [e, e + cap * .003].sort((p, q) => p - q), r = [c - .0076, c + .0076]; X ? this.bx(g, this.m.lid, ...k, y - .0502, y + .0002, ...r) : this.bx(g, this.m.lid, ...r, y - .0502, y + .0002, ...k) } return b
  }
  // เสาหกเหลี่ยม: w = ระยะระหว่างด้านขนาน ด้านเรียบหันตามแกน X (turn = หันตามแกน Z)
  hx(g, m, x, z, y0, y1, w = .04, turn = false) { if (this.slim && w > .025) w *= 2 / 3; const b = new T.Mesh(this.geo.hex, m); b.scale.set(w, y1 - y0, w); b.position.set(x, (y0 + y1) / 2, z); if (turn) b.rotation.y = PI / 2; b.castShadow = b.receiveShadow = true; g.add(b); return b }
  load(sim) {
    // สนามนิ่งสร้างครั้งเดียว แมตช์ใหม่เปลี่ยนแค่ของบนสนามกับหุ่น
    this.sim = sim; this.party(0); if (this.sc) { for (const g of this.items.values()) this.sc.remove(g); for (const R of this.robots) { this.sc.remove(R.g); R.g.traverse(o => { if (o.userData.own) { o.material.map.dispose(); o.material.dispose() } }) } this.stock(); return }
    const S = this.sc = new T.Scene(); S.background = new T.Color('#dfe2e5'); S.fog = new T.Fog('#dfe2e5', 10, 22);
    S.add(new T.HemisphereLight('#ffffff', '#8b8f98', 2.1)); const L = new T.DirectionalLight('#fff6e6', 2.6); L.position.set(-2.6, 5.5, 3.2); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -3.4, right: 3.4, top: 3, bottom: -3, near: 1, far: 12 }); L.shadow.bias = -.0004; L.shadow.normalBias = .01; S.add(L);
    const hall = new T.Mesh(new T.CircleGeometry(20, 48), new T.MeshStandardMaterial({ color: '#d3d6da', roughness: 1 })); hall.rotation.x = -PI / 2; hall.position.y = -.012; hall.receiveShadow = true; S.add(hall);
    this.ft = this.ft || this.tex(F.floorCanvas()); const fl = new T.Mesh(new T.PlaneGeometry(D.hx * 2, D.hz * 2), new T.MeshStandardMaterial({ map: this.ft, roughness: .75 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; S.add(fl);
    const st = new T.Group(); S.add(st); this.slim = true; this.arena(st); this.slim = false; this.merge(st);
    this.m.bm = this.m.bm || new T.MeshStandardMaterial({ map: this.tex(F.ballCanvas()), roughness: .8 }); this.balls = new T.InstancedMesh(this.geo.ball, this.m.bm, 160); this.balls.castShadow = this.balls.receiveShadow = true; this.balls.frustumCulled = false; S.add(this.balls);
    this.forts = {}; for (const s of [-1, 1]) { this.slim = true; S.add(this.forts[s] = this.fortMesh(s)); this.slim = false } S.add(this.x = this.xMesh()); this.gateM = sim.gates.map(g => this.gateMesh(g));
    const me = this.arrow = new T.Mesh(new T.ConeGeometry(.05, .09, 4), new T.MeshBasicMaterial({ color: YEL, toneMapped: false })); me.rotation.x = PI; S.add(me); this.stock();
  }
  stock() { this.items = new Map(); for (const i of this.sim.items) this.addItem(i); this.robots = this.sim.robots.map(r => this.robotMesh(r)) }
  // ป้ายลำดับบนสนามสำหรับดูแผน auto: L = [[x, y, z, กว้าง x, สูง, กว้าง z, เลข, สถานะ 0 รอ 1 กำลังทำ 2 เสร็จ]]
  marks(L) {
    const g = this.mk = this.mk || new T.Group(); this.sc.add(g); const key = JSON.stringify(L); if (this.mkey === key) return; this.mkey = key; for (const o of [...g.children]) { g.remove(o); if (o.material.map) o.material.map.dispose(); o.material.dispose() }
    for (const [x, y, z, w, h, d, n, st] of L) {
      const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = st === 1 ? YEL : st ? '#6b6f78' : '#121318'; q.beginPath(); q.arc(64, 64, 58, 0, 7); q.fill(); q.lineWidth = 7; q.strokeStyle = '#fff'; q.stroke(); q.fillStyle = st === 1 ? '#121318' : '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `700 ${String(n).length > 1 ? 50 : 78}px "Chakra Petch",sans-serif`; q.fillText(n, 64, 69);
      const s = new T.Sprite(new T.SpriteMaterial({ map: this.tex(c), depthTest: false, toneMapped: false })); s.scale.setScalar(st === 1 ? .25 : .2); s.position.set(x, y + h / 2 + .17, z); s.renderOrder = 9; g.add(s);
      if (st < 2) { const b = new T.Mesh(this.geo.box, new T.MeshBasicMaterial({ color: YEL, transparent: true, opacity: st === 1 ? .42 : .16, depthWrite: false, toneMapped: false })); b.scale.set(w, h, d); b.position.set(x, y, z); g.add(b) }
    }
  }
  // กระดาษสีโปรยเหนือฝั่งผู้ชนะ (s = 0 เก็บออก)
  party(s) {
    if (this.pt) { this.sc.remove(this.pt.m); this.pt.m.dispose(); this.pt = null } if (!s) return; const n = 260, m = new T.InstancedMesh(this.geo.leaf = this.geo.leaf || new T.PlaneGeometry(.035, .055), this.m.leaf = this.m.leaf || new T.MeshStandardMaterial({ side: 2, roughness: .5 }), n), C = [s < 0 ? RED : BLUE, YEL, '#ffffff', s < 0 ? '#ff8a8e' : '#8cc8f5'].map(c => new T.Color(c)), R = Math.random;
    this.pt = { m, a: Array.from({ length: n }, (_, i) => { m.setColorAt(i, C[i % 4]); return [s * (.2 + R() * 2.1), 1.6 + R() * 3.6, R() * 3 - 1.5, R() * 7, .5 + R() * .5, 2 + R() * 5] }) }; m.frustumCulled = false; this.sc.add(m);
  }
  fall(dt) { const O = this.po = this.po || new T.Object3D(); this.pt.a.forEach((p, i) => { if (p[1] > .02) { p[1] -= p[4] * dt; p[3] += p[5] * dt; O.position.set(p[0] + Math.sin(p[3] * .6) * .07, Math.max(.012, p[1]), p[2]); if (p[1] > .02) O.rotation.set(p[3], p[3] * .7, 0); else O.rotation.set(PI / 2, 0, p[3]); O.updateMatrix(); this.pt.m.setMatrixAt(i, O.matrix) } }); this.pt.m.instanceMatrix.needsUpdate = true }
  // รวมกล่องนิ่งเป็น InstancedMesh ต่อวัสดุ ลดจำนวนครั้งที่ต้องวาด
  merge(g) { const by = new Map(); const one = ['box', 'hex', 'oct', 'octc', 'bar', 'scr', 'scd'].map(k => this.geo[k]).filter(Boolean); for (const o of [...g.children]) if (one.includes(o.geometry)) { const k = o.geometry.uuid + o.material.uuid; if (!by.has(k)) by.set(k, []); by.get(k).push(o); g.remove(o) } for (const a of by.values()) { const m = a[0].material, I = new T.InstancedMesh(a[0].geometry, m, a.length); a.forEach((o, i) => { o.updateMatrix(); I.setMatrixAt(i, o.matrix) }); I.castShadow = m !== this.m.glass && a[0].castShadow; I.receiveShadow = true; I.frustumCulled = false; g.add(I) } }
  mesh(g, w, h, x, y, z, ry) { w += .014; h += .02; this.gt = this.gt || F.meshCanvas(); const t = this.tex(this.gt, [w / .05, h / .05]), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, transparent: true, side: 2, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m) }
  panel(g, w, h, x, y, z, ry, s) { w += .014; h += .034; this.wt = this.wt || { '-1': this.tex(F.wallCanvas(RED)), 1: this.tex(F.wallCanvas(BLUE)) }; this.wm = this.wm || {}; const mt = this.wm[s] = this.wm[s] || new T.MeshStandardMaterial({ map: this.wt[s], roughness: .7 }); for (const k of [0, PI]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), mt); m.position.set(x, y, z); m.rotation.y = ry + k; m.receiveShadow = true; g.add(m) } }
  arena(g) {
    const { al, plate, dark, panel } = this.m, b = (m, ...a) => this.bx(g, m, ...a), pole = (...a) => this.pole(g, ...a), bar = (...a) => this.bar(g, ...a), W = D.wall, F = D.frame, top = F - .005;
    // กรอบดำบางรอบตะแกรงในช่องระหว่างเสา: ax = แกนที่กำแพงยาว
    const net = (ax, c, u0, u1, y0, y1) => { const o = ax === 'z' ? (m, u, v, p, q) => b(m, c - .004, c + .004, p, q, u, v) : (m, u, v, p, q) => b(m, u, v, p, q, c - .004, c + .004); if (u0 > u1) [u0, u1] = [u1, u0]; o(dark, u0, u0 + .008, y0, y1); o(dark, u1 - .008, u1, y0, y1); o(dark, u0, u1, y0, y0 + .008); o(dark, u0, u1, y1 - .008, y1); ax === 'z' ? this.mesh(g, u1 - u0, y1 - y0, c, (y0 + y1) / 2, (u0 + u1) / 2, PI / 2) : this.mesh(g, u1 - u0, y1 - y0, (u0 + u1) / 2, (y0 + y1) / 2, c, 0) };
    for (const s of [-1, 1]) {
      // กำแพงหลัง: เสาอยู่กลางแนวกำแพง ด้านในคานเสมอขอบสนาม 4600 มม. ผิวนอกเสาเสมอ 4655 มม. ตามคู่มือ
      const X = s * 2.3075, Z = s * 1.5075; for (const z of [-1.5075, -.5, .5, 1.5075]) pole(X, z, 0, F);
      for (const [z0, z1] of [[-1.4875, -.52], [-.48, .48], [.52, 1.4875]]) { for (const y of [.05, W, top]) bar('z', X, z0, z1, y); this.panel(g, z1 - z0, W - .10, X, W / 2, (z0 + z1) / 2, PI / 2, s); net('z', X, z0, z1, W, top - .05) }
      for (const a of [-1, 1]) {
        const xa = .31, xb = 1.32, R = D.resX, Y = D.resY + .0125, Zf = s * 1.184;   // Y = ขอบบนคานชั้น แผ่นชั้นสอดในร่องต่ำลงมา 12.5 มม.
        for (const x of [xa, xb]) pole(a * x, Z, 0, F);
        for (const [x0, x1] of [[xa + .02, xb - .02], [xb + .02, 2.2875]]) { for (const y of [.05, W]) bar('x', Z, a * x0, a * x1, y); this.panel(g, x1 - x0, W - .10, a * (x0 + x1) / 2, W / 2, Z, 0, a) }
        for (const [x0, x1] of [[xa + .02, R - .183], [R - .157, R + .157], [R + .183, xb - .02]]) bar('x', Z, a * x0, a * x1, top); for (const [x0, x1] of [[xa + .02, R - .183], [R + .183, xb - .02]]) { bar('x', Z, a * x0, a * x1, Y); }   // ช่องเหนือชั้นเปิดโล่ง ไม่มีตะแกรง
        bar('x', Z, a * (xa + .02), a * (xb - .02), Y - .10); net('x', Z, a * (xa + .02), a * (xb - .02), W, Y - .15);   // คานยาวห่างใต้คานชั้นเท่าความสูงหนึ่งแท่ง (50 มม.) ตะแกรงมีแค่ใต้คานนี้
        // ชั้นทรัพยากร: คานรอบแผ่นเจาะรู ข้อต่อแปดเหลี่ยมสั้นที่มุมหน้า
        this.seats(g, a, s, xa, R - .168, D.pinDX.slice(0, 2)); this.seats(g, a, s, R + .168, xb, D.pinDX.slice(2));
        for (const x of [xa, xb]) { pole(a * x, Zf, Y - .054, Y + .005); bar('z', a * x, Zf + s * .02, Z - s * .02, Y) }
        for (const [x0, x1] of [[xa + .02, R - .183], [R - .157, R + .157], [R + .183, xb - .02]]) bar('x', Zf, a * x0, a * x1, Y);
        // กล่องปล่อยบอลทรงเดิม: เสาเรียวสี่มุม คานบนขนาดเดียวกับแท่งอื่น แผ่นไม้สามด้านหนาเท่าร่อง (5 มม.) ขอบเสียบอยู่ในร่องคานและร่องเสา ด้านหลังเป็นแผ่นกั้นบอลสีดำที่แนวขีดหลังของแผ่นข้าง เว้นช่องล่างให้แผ่นเลื่อนลอด แผ่นปิดบนเสียบจากร่องคานหลังมาถึงแผ่นกั้น ต่ำกว่าขอบแผ่นกั้นเล็กน้อย
        const Zb = Z + s * .0066, yb = top - .0453, bt = .0024;
        for (const x of [R - .17, R + .17]) { pole(a * x, Zf, Y - .054, F, true, .0267); pole(a * x, Zb, Y - .054, F, true, .0267); bar('z', a * x, Zf + s * .013, Zb - s * .013, top); bar('z', a * x, Zf + s * .013, Zb - s * .013, Y); b(this.m.board, a * x - bt, a * x + bt, Y - .0047, yb, Zf + s * .0100, Zb - s * .0100); this.rail(g, a, s, x) }
        bar('x', Zf, a * (R - .157), a * (R + .157), top); b(this.m.board, a * (R - .160), a * (R + .160), Y - .0047, yb, Zf - bt, Zf + bt); this.m.sheet = this.m.sheet || new T.MeshStandardMaterial({ color: '#26282c' }); b(this.m.sheet, a * (R - .1674), a * (R + .1674), Y + .0002, top - .0502, s * (D.guardZ - .0025), s * (D.guardZ + .0025)); b(this.m.sheet, a * (R - .1624), a * (R + .1624), top - .0502, top - .0040, s * (D.guardZ - .0025), s * (D.guardZ + .0025)); b(this.m.sheet, a * (R - .1624), a * (R + .1624), D.resY + .0035, Y + .0002, s * (D.guardZ - .0025), s * (D.guardZ + .0025)); b(this.m.sheet, a * (R - .1662), a * (R + .1662), top - .0148, top - .0102, s * (D.guardZ + .0025), Z - s * .0075); b(this.m.sheet, a * (R - .1565), a * (R + .1565), top - .0148, top - .0102, Z - s * .0075, Z - s * .0038);
        // แท่งเอียงค้ำใต้คานข้างทั้งสองปลายชั้น และแท่งฐานยื่นเข้าสนามจากโคนเสาด้านนอก
        for (const x of [xa, xb]) { const q = this.put(g, this.geo.brace, this.m.bar, a * x, BR.y, s * BR.z); q.rotation.set(BR.a, s < 0 ? PI : 0, 0, 'YXZ'); for (const k of [-.042, .049]) for (const e of [-1, 1]) this.screw(g, a * x + e * .0075, BR.y - .0306 * BR.c - k * BR.n, s * (BR.z - .0306 * BR.n + k * BR.c), e, 0) }
        bar('z', a * xb, s * (D.footZ + .003), s * 1.4875, .05, { sc: [null, null], cap: -s }); for (const e of [-1, 1]) this.screw(g, a * xb + e * .0075, .0194, s * 1.455, e, 0);
        // ที่วางกรวย: เสากรวยกับเสาค้ำมุมชั้น ต่อกันด้วยคานติดพื้นเส้นเดียว เสา 40 มม. เท่าเสาสนาม
        const Xp = a * D.postX; pole(Xp, s * .5, 0, D.pinY + .0132); pole(Xp, s * D.postZ, 0, D.postY); bar('z', Xp, s * .52, s * (D.postZ - .02), .027, { k: .54, sc: [.03, .03] });
        for (const y of [.05, D.pinY + .0102]) bar('x', s * .5, a * 2.124, a * 2.2875, y, { sc: [.03, .03] });   // แท่งข้างจากเสามุมชั้นถึงเสากำแพง: เสมอขอบชั้นหนึ่งเส้น ติดพื้นหนึ่งเส้น
        { const q = this.hx(g, al, a * (D.rodX + 2.3) / 2, s * D.rodZ, D.rodY - .0175 - (2.3 - D.rodX) / 2, D.rodY - .0175 + (2.3 - D.rodX) / 2, .035); q.rotation.set(0, PI / 2, PI / 2) }
        // โครงกล่องโปร่งปลายโต๊ะกลาง
        for (const x of [.0875, .285]) pole(a * x, s * 1.30, 0, D.tableY); for (const y of [.05, D.tableY - .006]) { bar('x', s * 1.30, a * .1075, a * .265, y); bar('z', a * .285, s * 1.32, s * 1.50, y) }
      }
      b(panel, -.29, .29, 0, W, s * 1.505, s * 1.511);   // แผ่นดำเรียบช่วงกลาง ไม่มีลายและไม่มีเสากลาง
      // โต๊ะกลาง: คานข้างสองชั้น (ติดพื้นและใต้แผ่นบน) ผิวนอกเสมอขอบโต๊ะ
      const [z0, z1] = D.tableZ, t = D.tableX, tw = t - .0145; b(al, -tw, tw, 0, D.slotFloor, s * z0, s * z1); b(al, -tw, tw, .2025, D.tableF, s * z0, s * z1); for (const e of [-1, 1]) for (const y of [.0515, D.tableF]) { bar('z', e * (t - .0075), s * z0, s * z1, y, { face: e, sc: [.03, .03] }); this.screw(g, e * t, y - .0306, s * .80, e, 0) }
      const tp = this.fused('ttop', () => { const o = new T.Group(), h = D.hole, sh = new T.Shape([[-t + .002, z0 + .002], [t - .002, z0 + .002], [t - .002, z1 - .002], [-t + .002, z1 - .002]].map(p => new T.Vector2(...p))); for (const z of D.slotZ) sh.holes.push(new T.Path([[-h, z - h], [-h, z + h], [h, z + h], [h, z - h]].map(p => new T.Vector2(...p)))); const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: D.tableY - D.tableF, bevelEnabled: false }).rotateX(-PI / 2), this.m.tray); m.userData.edge = new T.Color('#5a4d38'); o.add(m); return o }); tp.position.y = D.tableF; if (s > 0) tp.rotation.y = PI; g.add(tp);
      for (const z of D.slotZ) b(plate, -t + .003, t - .003, D.slotFloor, D.slotFloor + .001, s * z - .07, s * z + .07);
      for (const [p, q] of [[.32, .40], [.54, .62], [.76, .84], [.98, 1.06], [1.20, 1.28]]) b(plate, -t + .003, t - .003, D.slotFloor, .2025, s * p, s * q);
      for (const z of D.slotZ) for (const e of [-1, 1]) for (const q of [-.073, .073]) b(dark, e * t - .003, e * t - .0015, D.slotFloor, .2, s * z + q - .002, s * z + q + .002);
      // ชั้นวางหมุด: แผ่นหนาเท่าร่อง (5 มม.) สอดในร่องข้างของคานขนาดเต็ม ขอบบนคานสูงกว่าผิวแผ่น 10 มม.
      b(plate, s * 2.1078, s * 2.3, D.pinY - .0046, D.pinY, -.480, .480); for (const e of [-1, 1]) b(plate, s * 2.124, s * 2.2875, D.pinY - .0046, D.pinY, e * .480, e * .4962); bar('z', s * D.postX, -.480, .480, D.pinY + .0102);
      // หอทรัพยากรส่วนกลาง
      { const p = this.fused('tshelf', () => { const o = new T.Group(), sh = new T.Shape([[-.0914, -.288], [.0914, -.288], [.0914, .288], [-.0914, .288]].map(p => new T.Vector2(...p))); for (const [x, zs] of [[-.057, [-.232, -.139, -.046, .046, .139, .232]], [0, [-.186, -.093, 0, .093, .186]], [.057, [-.232, -.139, -.046, .046, .139, .232]]]) for (const z of zs) { const c = new T.Path(); c.absarc(x, z, .022, 0, PI * 2, true); sh.holes.push(c) } o.add(new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .008, bevelEnabled: false, curveSegments: 20 }).rotateX(-PI / 2), this.m.tray)); return o }); p.position.y = D.towerLv[(s + 1) / 2] - .008; g.add(p) }
    }
    this.slim = false; this.tower(g); this.slim = true;
  }
  // หอกลางตามรูปสนามจริง: เสาแปดเหลี่ยม 4 ต้น คานชุดเดียวกับทั้งสนาม คานบนยื่นสองข้างจบด้วยข้อต่อแปดเหลี่ยม แผ่นบนฝังต่ำกว่าขอบคาน
  tower(g) {
    const Y = D.towerTop, y = Y - .003;
    for (const a of [-1, 1]) {
      this.bar(g, 'z', a * .26, -.28, .28, y); this.bar(g, 'z', a * .10, -.28, .28, y); for (const v of D.towerLv) this.bar(g, 'z', a * .10, -.28, .28, v - .0005);
      for (const s of [-1, 1]) { this.pole(g, a * .10, s * .30, 0, Y); this.pole(g, a * .26, s * .30, Y - .055, Y); this.bar(g, 'x', s * .30, a * .12, a * .24, y); if (a > 0) for (const v of [y, ...D.towerLv.map(v => v - .0005)]) this.bar(g, 'x', s * .30, -.08, .08, v) }
    }
    this.bx(g, this.m.tray, -.0945, .0945, Y - .028, Y - .020, -.2945, .2945);
  }
  // แผ่นชั้นวางหมุดเจาะรูทะลุ มองเห็นข้างล่าง มีขอบวงแหวน
  seats(g, a, s, x0, x1, dx) {
    const y = D.resY, c = (x0 + x1) / 2, w = (x1 - x0) / 2, h = .152, k = 'seat' + a + x0;
    if (!this.geo[k]) { const sh = new T.Shape([[-w, -h], [w, -h], [w, h], [-w, h]].map(p => new T.Vector2(...p))); for (const d of dx) { const o = new T.Path(); o.absarc(a * (D.resX + d - c), 0, D.seatR, 0, PI * 2, true); sh.holes.push(o) } this.geo[k] = new T.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: false, curveSegments: 32 }); this.geo[k].rotateX(-PI / 2); this.geo.rim = this.geo.rim || new T.RingGeometry(D.seatR - .0005, D.seatR + .002, 40).rotateX(-PI / 2) }
    const sg = new T.Group(), p = new T.Mesh(this.geo[k], this.m.plate); p.position.set(a * c, y - .012, 0); sg.add(p);
    for (const d of dx) { const r = new T.Mesh(this.geo.rim, this.m.cap); r.position.set(a * (D.resX + d), y + .0006, 0); sg.add(r) } const f = this.fused(k, () => sg); f.position.z = s * D.resZ; g.add(f);
  }
  // รางแผ่นเลื่อนยื่นออกนอกสนาม 228 มม. ตามรูปถ่ายชิ้นจริง: คานท่อนเดียวกัน สกรูใกล้เสา รูทะลุใกล้ปลาย และฝาดำปิดปลาย
  rail(g, a, s, x) {
    this.parts(); if (!this.geo.arm) {
      const o = new T.Group(), L = .228, side = new T.Shape([[0, -.050], [L, -.050], [L, -.015], [0, -.015]].map(p => new T.Vector2(...p))), h = new T.Path(); h.absarc(L - .049, -.0306, .0065, 0, PI * 2, true); side.holes.push(h);
      const add = (w, x0) => { const m = new T.Mesh(new T.ExtrudeGeometry(side, { depth: w, bevelEnabled: false, curveSegments: 20 }).rotateY(-PI / 2), this.m.prof); m.position.x = x0 + w; o.add(m) }; add(.003, -.0075); add(.003, .0045);
      const k = (m, ...q) => this.bx(o, m, ...q); k(this.m.prof, -.0036, .0036, -.015, -.010, 0, L); for (const e of [-1, 1]) k(this.m.prof, e * .0025, e * .0075, -.010, 0, 0, L); k(this.m.prof, -.0025, .0025, -.010, -.005, 0, L); k(this.m.prof, -.0045, .0045, -.018, -.015, 0, L); k(this.m.prof, -.0045, .0045, -.050, -.047, 0, L); k(this.m.lid, -.0076, .0076, -.0502, .0002, L, L + .003);
      this.geo.arm = this.fuse(o);
    }
    const y = D.resY + .0125, m = new T.Mesh(this.geo.arm, this.fm = this.fm || new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .12 })); m.position.set(a * x, y, s * 1.5275); if (s < 0) m.rotation.y = PI; m.castShadow = m.receiveShadow = true; g.add(m); for (const e of [-1, 1]) this.screw(g, a * x + e * .0075, y - .0306, s * 1.5745, e, 0);
  }
  // หดเส้นรอบรูปเข้าด้านในเท่ากันทุกด้าน
  inset(P, d) {
    const n = P.length, A = P.reduce((s, p, i) => { const q = P[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1] }, 0) > 0 ? 1 : -1, N = P.map((p, i) => { const q = P[(i + 1) % n], x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y); return [-y / l * A, x / l * A] });
    return P.map((p, i) => { const a = N[(i + n - 1) % n], c = N[i], k = d / (1 + a[0] * c[0] + a[1] * c[1]); return [p[0] + (a[0] + c[0]) * k, p[1] + (a[1] + c[1]) * k] });
  }
  // ป้าย X ตามรูปสนามจริง: แต่ละข้างเป็นกล่องแผ่นประกบหน้าหลังขอบไม้หลายชั้น หน้าสีฝังในกรอบ ร่องข้างใส่แผ่นเทาเงา ปลายยึดด้วยบล็อกฟ้าและน็อต
  xMesh() {
    const g = new T.Group(), k = 1 / 1000; g.position.y = D.xY; const { dark, ply, cyan, silver, prof } = this.m, grey = this.m.xg = this.m.xg || new T.MeshStandardMaterial({ color: '#6d757d', roughness: .25, metalness: .35 });
    g.add(this.fused('xsign', () => {
      const o = new T.Group(), slab = (P, z0, z1, m, hole) => { const V2 = Q => Q.map(p => new T.Vector2(p[0] * k, p[1] * k)), sh = new T.Shape(V2(P)); if (hole) sh.holes.push(new T.Path(V2(hole))); const q = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: (z1 - z0) * k, bevelEnabled: false }), m); q.position.z = z0 * k; o.add(q) };
      for (const m of [-1, 1]) {
        const P = this.xOut(m); slab(this.inset(P, 9), -30, 30, dark);
        for (const e of [-1, 1]) { const S = (P, a, b, mt, h) => e > 0 ? slab(P, a, b, mt, h) : slab(P, -b, -a, mt, h); S(P, 29, 32, ply); S(this.inset(P, .6), 32, 35, dark); S(P, 35, 38.5, ply, this.inset(P, 3.6)); S(this.inset(P, 3.6), 35, 37.6, dark, this.inset(P, 7)) }
        // แผ่นเทาในร่องขอบ: สองช่วงเฉียงด้านนอก สองช่วงเฉียงด้านใน และแผ่นปลาย
        for (const v of [-1, 1]) {
          for (const [x0, y0, x1, y1, n] of [[106, 16, 223, 117, -1], [13, 44, 118, 146, 1]]) { const L = Math.hypot(x1 - x0, y1 - y0), A = Math.atan2(y1 - y0, x1 - x0), q = this.bx(o, grey, -L * .30 * k, L * .30 * k, -.0012, .0012, -.0275, .0275); q.position.set(m * ((x0 + x1) / 2 + Math.sin(A) * n * 7.4) * k, v * ((y0 + y1) / 2 - Math.cos(A) * n * 7.4) * k, 0); q.rotation.z = m * v * A }
          this.bx(o, grey, Math.min(m * 126, m * 204) * k, Math.max(m * 126, m * 204) * k, v > 0 ? .1372 : -.1396, v > 0 ? .1396 : -.1372, -.0275, .0275);
          this.bx(o, cyan, Math.min(m * 206, m * 222.4) * k, Math.max(m * 206, m * 222.4) * k, v > 0 ? .1186 : -.1454, v > 0 ? .1454 : -.1186, -.0292, .0292);
          for (const e of [-1, 1]) { for (const y of [125, 139]) { this.cy(o, silver, m * .2155, v * y * k, e * .0415, .0040, .007, 'z', 10) } this.cy(o, silver, m * .020, v * .014, e * .0425, .0045, .009, 'z', 10) }
        }
        this.bx(o, dark, Math.min(0, m * .013), Math.max(0, m * .013), -.045, .045, -.028, .028);
      }
      // เสาฟ้ากลางตั้งบนจานหมุนกลม มีน็อตยึดสี่มุม
      const y0 = D.towerTop - .020 - D.xY; this.bx(o, cyan, -.0105, .0105, y0 + .012, -.030, -.014, .014); this.bx(o, cyan, -.018, .018, y0 + .012, y0 + .030, -.018, .018); this.cy(o, prof, 0, y0 + .005, 0, .030, .010, 'y', 28); this.cy(o, silver, 0, y0 + .011, 0, .024, .002, 'y', 28); for (let i = 0; i < 4; i++) { const A = i * PI / 2 + PI / 4, x = Math.cos(A) * .044, z = Math.sin(A) * .044, q = this.bx(o, silver, -.022, .022, y0 + .0105, y0 + .0125, -.005, .005); q.position.x = x * .6; q.position.z = z * .6; q.rotation.y = -A; this.cy(o, silver, x, y0 + .009, z, .0032, .018, 'y', 8) }
      return o;
    }));
    for (const m of [-1, 1]) { const c = m < 0 ? '#c8101f' : '#0b37b8', f = new T.Mesh(new T.ShapeGeometry(new T.Shape(this.inset(this.xOut(m), 6.9).map(p => new T.Vector2(p[0] * k, p[1] * k)))), new T.MeshStandardMaterial({ color: c, side: 2, roughness: .35, emissive: c, emissiveIntensity: .22 })); f.position.z = .0353; f.receiveShadow = true; g.add(f) }
    return g;
  }
  xOut(m) { return [[13, 0], [13, 44], [118, 146], [223, 146], [223, 117], [106, 16], [106, -16], [223, -117], [223, -146], [118, -146], [13, -44]].slice(1).map(([a, b]) => [m * a, b]) }
  fortMesh(s) {
    const g = new T.Group(), { plate, wire } = this.m, b = (m, ...a) => this.bx(g, m, ...a);
    const cast = g.userData.cast = [];
    for (const i of [-1, 1]) for (const j of [-1, 1]) { this.pole(g, i * .30, j * .30, .075, D.fortRim + .005); cast.push(this.caster(g, i * .30, j * .30, i * .9 + j * 2.1)) }
    for (const y of [D.fortLow, D.fortTop]) for (const i of [-1, 1]) for (const ax of ['x', 'z']) this.bar(g, ax, i * .30, -.28, .28, y, { k: .8 });
    b(plate, -.291, .291, D.fortLow - .012, D.fortLow - .0005, -.291, .291); g.add(this.fused('slots', () => this.slots()));
    // ตะแกรงก้นตะกร้าเป็นเส้นลวดจริง มองทะลุช่องได้ ส่วนลูกบอลยังถูกรับไว้ด้วยพื้นฟิสิกส์ใน sim.js
    for (let k = -5; k <= 5; k++) { const p = k * D.grid, r = .0016; b(wire, p - r, p + r, D.fortTop - .0035, D.fortTop - .0003, -.292, .292); b(wire, -.292, .292, D.fortTop - .0065, D.fortTop - .0033, p - r, p + r) }
    const sh = new T.Shape([[-.2865, -.0065], [.2865, -.0065], [.2865, .239], [.17, .239], [.11, .10], [-.11, .10], [-.17, .239], [-.2865, .239]].map(p => new T.Vector2(...p))), ge = new T.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: false }), col = [new T.MeshStandardMaterial({ color: '#24262c', roughness: .5 }), new T.MeshStandardMaterial({ color: '#8f7c58', roughness: .7 })];   // หน้าแผ่นดำ ขอบตัดสีไม้
    for (let i = 0; i < 4; i++) { const m = new T.Mesh(ge, col), h = new T.Group(); m.position.set(0, D.fortTop, .305); m.castShadow = true; h.add(m); for (const e of [-1, 1]) { this.bx(h, this.m.beam = this.m.beam || new T.MeshStandardMaterial({ color: '#2b2d33', roughness: .42, metalness: .5 }), e * .172, e * .2865, .608, .647, .296, .3165); for (const u of [.205, .245]) { const w = this.hx(h, this.m.silver, e * u, .3172, 0, .003, .014); w.position.y = .6275; w.rotation.x = PI / 2 } } h.rotation.y = i * PI / 2; h.updateMatrix(); g.add(h); for (const o of [...h.children].slice(1)) { o.updateMatrix(); o.applyMatrix4(h.matrix); g.add(o) } }
    this.merge(g); return g;
  }
  // หลอมชิ้นย่อยหลายชิ้นเป็นเมชเดียว (สีอยู่ในจุดยอด) ลดจำนวนครั้งที่ต้องวาด
  fuse(g) {
    const P = [], N = [], C = []; g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), parts = []; g.traverse(o => { if (o.isMesh) parts.push(o) });
    for (const o of parts) { const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld)), c = o.material.color, ed = o.userData.edge; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) { const k = ed && Math.abs(q.attributes.normal.getY(i)) < .5 ? ed : c; C.push(k.r, k.g, k.b) } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return G;
  }
  fused(key, make) { this.fz = this.fz || {}; this.fm = this.fm || new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .12 }); const m = new T.Mesh(this.fz[key] = this.fz[key] || this.fuse(make()), this.fm); m.castShadow = m.receiveShadow = true; return m }
  // ถาดล่างของตะกร้า: กรอบร่องวางลูกบาศก์ด้านละสองช่อง มุมในตัดเฉียงให้กรอบข้างเคียงชนกันพอดี ขอบไม้ และน็อตยึดมุม
  slots() {
    const g = new T.Group(), s = new T.Shape([[-.157, -.283], [.157, -.283], [.157, -.161], [.131, -.135], [-.131, -.135], [-.157, -.161]].map(p => new T.Vector2(...p))), h = .0615;
    for (const u of [-.075, .075]) s.holes.push(new T.Path([[u - h, -.215 - h], [u - h, -.215 + h], [u + h, -.215 + h], [u + h, -.215 - h]].map(p => new T.Vector2(...p))));
    const G = new T.ExtrudeGeometry(s, { depth: .007, bevelEnabled: false }).rotateX(-PI / 2);   // แกน +Z = ด้านนอก
    for (let i = 0; i < 4; i++) { const f = new T.Group(), m = new T.Mesh(G, this.m.tray); m.position.y = D.fortLow - .0005; m.userData.edge = this.m.tan.color; f.add(m); for (const [x, z] of [[-.147, .273], [.147, .273], [-.147, .166], [.147, .166], [0, .144]]) this.hx(f, this.m.silver, x, z, D.fortLow + .006, D.fortLow + .0085, .009); f.rotation.y = i * PI / 2; g.add(f) }
    return g;
  }
  // ล้อเลื่อนหมุนรอบตัว: แผ่นยึดกับน็อต คอหมุน ขาจับสองข้าง ล้อยางขอบมนกับดุม แกนล้อเยื้องหลังคอหมุนเหมือนของจริง
  caster(g, x, z, yaw) {
    const { silver, tire, hub, dark } = this.m, R = .027, off = -.014, G = this.geo, sw = new T.Group(), wh = new T.Group();
    if (!G.tire) {
      G.tire = new T.LatheGeometry([[.017, -.009], [.023, -.009], [.0258, -.0065], [R, -.002], [R, .002], [.0258, .0065], [.023, .009], [.017, .009]].map(p => new T.Vector2(...p)), 28).rotateX(PI / 2);
      G.hub = new T.CylinderGeometry(.0175, .0175, .015, 24).rotateX(PI / 2); G.boss = new T.CylinderGeometry(.006, .006, .021, 14).rotateX(PI / 2); G.neck = new T.CylinderGeometry(.013, .016, .009, 20); G.dot = new T.CylinderGeometry(.0028, .0028, .0156, 10).rotateX(PI / 2);
      const f = new T.Shape([[-.015, .061], [.015, .061], [.013, .050], [off + .007, .024], [off, .020], [off - .007, .024]].map(p => new T.Vector2(...p))); G.fork = new T.ExtrudeGeometry(f, { depth: .002, bevelEnabled: false });
    }
    this.bx(g, silver, x - .023, x + .023, .070, .075, z - .023, z + .023); for (const i of [-1, 1]) for (const j of [-1, 1]) this.hx(g, dark, x + i * .017, z + j * .017, .067, .070, .007);
    const add = (p, ge, m, ...q) => { const o = new T.Mesh(ge, m); o.position.set(...q); o.castShadow = o.receiveShadow = true; p.add(o); return o };
    const fork = new T.Group(), rim = new T.Group();
    add(fork, G.neck, silver, 0, .0655, 0); this.bx(fork, silver, -.015, .015, .059, .0615, -.0135, .0135); add(fork, G.fork, silver, 0, 0, .0115); add(fork, G.fork, silver, 0, 0, -.0135);
    add(rim, G.tire, tire, 0, 0, 0); add(rim, G.hub, hub, 0, 0, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; add(rim, G.dot, dark, Math.cos(a) * .0115, Math.sin(a) * .0115, 0) }
    const ax = this.hx(fork, dark, off, 0, 0, .031, .008); ax.position.y = R; ax.rotation.x = PI / 2;
    wh.position.set(off, R, 0); wh.add(this.fused('rim', () => rim)); sw.add(wh, this.fused('fork', () => fork));
    sw.position.set(x, 0, z); sw.rotation.y = yaw; g.add(sw); return { sw, wh, x, z };
  }
  // ล้อหันตามทิศที่ป้อมเคลื่อน (รวมตอนหมุนตัว) แล้วกลิ้งตามระยะจริง
  roll(f, cast, dt) {
    const v = f.b.velocity, w = f.b.angularVelocity.y, c = Math.cos(f.yaw), n = Math.sin(f.yaw), lx = v.x * c - v.z * n, lz = v.x * n + v.z * c;
    for (const k of cast) { const vx = lx + w * k.z, vz = lz - w * k.x, sp = Math.hypot(vx, vz); if (sp < .03) continue; const e = Math.atan2(-vz, vx) - k.sw.rotation.y; k.sw.rotation.y += Math.atan2(Math.sin(e), Math.cos(e)) * (1 - Math.exp(-dt * sp * 40)); k.wh.rotation.z -= sp * Math.max(0, Math.cos(e)) * dt / .027 }
  }
  // แผ่นเลื่อนตามรูปถ่าย: แผ่นดำเลื่อนระหว่างราง ปีกปลายนอกค้ำปลายราง ช่องมือจับยาว แผ่นกั้นบอลตั้งขวาง และฉากฟ้า 3×3 รูยึดกลางแผ่น (แกน +Z ของกลุ่ม = ออกนอกสนาม)
  gateMesh(g) {
    const { clip, silver, dark } = this.m, y = D.resY + .0015, zp = GATE.wall, o = new T.Group(), sheet = this.m.sheet;
    if (!this.geo.tray) {   // เส้นรอบแผ่น (x, z): ลำตัว ปีกสองข้างเสียบอยู่ในร่องข้างของราง แล้วคอดก่อนถึงขอบจับ
      const w = .1445, e = .166, z0 = -GATE.edge, z1 = zp + .0725, R = [[w, z0, .002], [w, zp + .023, .006], [e, zp + .023, .003], [e, zp + .0535, .004], [w, zp + .0535, .006], [w, z1, .010]], P = [...R, ...R.map(([x, z, r]) => [-x, z, r]).reverse()], s = new T.Shape();
      P.forEach(([x, z, r], i) => { const to = ([u, v]) => { const l = Math.hypot(u - x, v - z); return [x + (u - x) / l * r, -(z + (v - z) / l * r)] }, A = to(P[(i + 11) % 12]), B = to(P[(i + 1) % 12]); i ? s.lineTo(...A) : s.moveTo(...A); s.quadraticCurveTo(x, -z, ...B) }); s.closePath();
      const h = new T.Path(), hx = .045, r = .0125, hy = -(zp + .0405); h.absarc(hx, hy, r, -PI / 2, PI / 2, false); h.absarc(-hx, hy, r, PI / 2, PI * 1.5, false); h.closePath(); s.holes.push(h);
      this.geo.tray = new T.ExtrudeGeometry(s, { depth: .0035, bevelEnabled: false, curveSegments: 10 }).rotateX(-PI / 2);
    }
    const p = new T.Mesh(this.geo.tray, sheet); p.position.y = y - .0035; o.add(p); this.bx(o, sheet, -.144, .144, y, y + .090, zp - .0015, zp + .0015);
    this.bx(o, clip, -.012, .012, y, y + .002, zp + .0015, zp + .0275); this.bx(o, clip, -.012, .012, y, y + .026, zp + .0015, zp + .0035);
    this.parts(); for (const u of [-.008, 0, .008]) for (const v of [.0075, .0155, .0235]) { const pin = u === 0 && v !== .0155; for (const up of [0, 1]) { const d = new T.Mesh(pin ? this.geo.scr : this.geo.scd, pin ? silver : dark); d.scale.setScalar(pin ? .5 : .62); if (up) { d.rotation.x = PI / 2; d.position.set(u, y + v, zp + .0036) } else d.position.set(u, y + .0021, zp + v + .001); o.add(d) } }
    const m = new T.Group(); m.add(this.fused('gate', () => o)); m.rotation.y = g.t > 0 ? 0 : PI; m.position.set(g.s * D.resX, 0, g.t * D.resZ); this.sc.add(m); return m;
  }
  addItem(i) {
    let g; const s = i.own < 0 ? RED : BLUE;
    if (i.kind === 'letter' || i.kind === 'bonus') { this.lt = this.lt || {}; const key = i.kind + (i.ch || i.val) + i.own; const mk = c => new T.MeshStandardMaterial({ map: this.tex(c), roughness: .75 }); const m = this.lt[key] = this.lt[key] || (i.ch ? (() => { const a = mk(F.letterCanvas(i.ch, i.own < 0 ? '#c41f2a' : '#27479c')), p = this.lt.plus = this.lt.plus || mk(F.plusCanvas()); return [a, a, a, p, a, a] })() : (() => { const a = mk(F.bonusSide(i.val)), t = mk(F.bonusTop(i.val)); return [a, a, t, this.m.yel, a, a] })()); g = new T.Mesh(this.geo.cube, m) }
    else if (i.kind === 'pin') { g = new T.Group(); g.add(new T.Mesh(this.geo.pin, i.own < 0 ? this.m.red : this.m.blue)); for (const y of [.045, .06]) { const b = new T.Mesh(this.geo.band, this.m.dark); b.position.y = y; g.add(b) } }
    else if (i.kind === 'cone') { g = new T.Group(); const c = new T.Mesh(this.geo.cone, this.m.cm = this.m.cm || Object.assign(this.m.yel.clone(), { side: 2 })); g.add(c, new T.Mesh(this.geo.cbase, this.m.yel)) }
    else { g = new T.Group(); this.flag(g, i.own, i.n); g.position.set(i.own * (D.rodX + .03), D.rodY - .02, i.t * D.rodZ) }
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); this.sc.add(g); this.items.set(i.id, g); return g;
  }
  flag(g, s, n) { const c = document.createElement('canvas'); c.width = 128; c.height = 220; const x = c.getContext('2d'); x.fillStyle = s < 0 ? RED : BLUE; x.fillRect(0, 0, 128, 220); x.fillStyle = '#fff'; x.font = '700 54px "Chakra Petch",sans-serif'; x.textAlign = 'center'; x.fillText('T' + (n + 1), 64, 130); const mt = new T.MeshStandardMaterial({ map: this.tex(c) }); for (const k of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(.18, .30), mt); m.rotation.y = k * PI / 2; m.position.y = -.19; g.add(m) } const l = new T.Mesh(new T.TorusGeometry(.03, .0025, 6, 16), this.m.white); g.add(l) }
  // แผ่นคาร์บอนเจาะช่องสามเหลี่ยมไขว้ (truss): out = เส้นรอบรูป, cells = ช่อง [x0,y0,x1,y1], dots = รูน็อต, wins = ช่องสี่เหลี่ยม
  truss(out, cells, dots = [], wins = [], t = .003) {
    const P = a => a.map(p => new T.Vector2(...p)), sh = new T.Shape(P(out)), w = .005;
    for (const [x0, y0, x1, y1] of cells) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = (x1 - x0) / (y1 - y0), a = w * Math.sqrt(1 + k * k), c = w * Math.sqrt(1 + 1 / k / k); for (const q of [[[x0 + a, y0], [x1 - a, y0], [cx, cy - c]], [[x0 + a, y1], [cx, cy + c], [x1 - a, y1]], [[x0, y0 + c], [cx - a, cy], [x0, y1 - c]], [[x1, y0 + c], [x1, y1 - c], [cx + a, cy]]]) sh.holes.push(new T.Path(P(q))) }
    for (const [x0, y0, x1, y1] of wins) sh.holes.push(new T.Path(P([[x0, y0], [x0, y1], [x1, y1], [x1, y0]])));
    for (const [x, y, r = .003] of dots) { const o = new T.Path(); o.absarc(x, y, r, 0, PI * 2, true); sh.holes.push(o) }
    return new T.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -t / 2);
  }
  // ทรงกระบอก ax: z = นอนขวางตัวหุ่น, y = ตั้ง
  cy(g, m, x, y, z, r, h, ax = 'z', seg = 18) { const o = new T.Mesh(new T.CylinderGeometry(r, r, h, seg), m); if (ax === 'z') o.rotation.x = PI / 2; else if (ax === 'x') o.rotation.z = PI / 2; o.position.set(x, y, z); o.castShadow = true; g.add(o); return o }
  // เมชหนึ่งชิ้นจากไฟล์ Onshape: เฉลี่ยแสงเฉพาะผิวที่ต่อเนื่องกัน (มุมไม่เกิน 35°) คืนจุดและแนวตั้งฉากแบบไม่ใช้ดัชนี
  part(k) {
    this.cp = this.cp || []; if (this.cp[k]) return this.cp[k]; const [p, nv, c, i, n] = MESH[k], P = new Int16Array(CAD, p, nv * 3), M = new Uint8Array(CAD, c, nv), I = new Uint16Array(CAD, i, n), F = new Float32Array(n), at = Array.from({ length: nv }, () => []);
    for (let i = 0; i < n; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]; F[i] = u[1] * v[2] - u[2] * v[1]; F[i + 1] = u[2] * v[0] - u[0] * v[2]; F[i + 2] = u[0] * v[1] - u[1] * v[0]; for (let k = 0; k < 3; k++) at[I[i + k]].push(i) }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), mat = new Uint8Array(n), len = i => Math.hypot(F[i], F[i + 1], F[i + 2]) || 1;
    for (let i = 0; i < n; i++) { const q = I[i], f = i - i % 3, L = len(f); let x = 0, y = 0, z = 0; for (const j of at[q]) if (F[f] * F[j] + F[f + 1] * F[j + 1] + F[f + 2] * F[j + 2] > .82 * L * len(j)) { x += F[j]; y += F[j + 1]; z += F[j + 2] } const w = Math.hypot(x, y, z) || 1; for (let k = 0; k < 3; k++) pos[i * 3 + k] = P[q * 3 + k] * UNIT; nor[i * 3] = x / w; nor[i * 3 + 1] = y / w; nor[i * 3 + 2] = z / w; mat[i] = M[q] }
    return this.cp[k] = { pos, nor, mat, n };
  }
  // บากขอบแผ่นพื้นสองแผ่นล่างตรงปากช่องดูดบล็อก บล็อกที่วางบนพื้นหน้าช่องจะได้ไม่จมเข้าแผ่น
  // และเจาะแผ่นข้างขวาใต้ชุดยิงด้วยลายเดียวกับแผ่นซ้าย: ตัดกรอบ W ออกจากแผ่นขวา แล้วเอาเนื้อแผ่นซ้ายในกรอบเดียวกันมากลับด้านใส่แทน
  notch(L, pos, nor, col, tw) {
    const RT = PARTS.base.inst[7], LF = PARTS.base.inst[40], W = [-.1335, .0305, .2185, .3190];
    const cut = [PARTS.base.inst[3], PARTS.base.inst[75]], F0 = -.130, F1 = .014, Z = -.185, P = [], N = [], C = []; let o = 0;
    const half = (Q, ax, v, s) => { const R = []; Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], u = (a[ax] - v) * s, w = (b[ax] - v) * s; if (u >= 0) R.push(a); if (u * w < 0) { const t = u / (u - w); R.push(a.map((x, k) => x + (b[k] - x) * t)) } }); return R };
    const out = (Q, i) => { for (let k = 1; k + 1 < Q.length; k++) for (const q of [Q[0], Q[k], Q[k + 1]]) { P.push(...q); N.push(nor[i], nor[i + 1], nor[i + 2]); C.push(col[i], col[i + 1], col[i + 2]) } };
    for (const [m, q] of L) { const on = !tw && cut.includes(q); for (let i = 0; i < m.n; i += 3, o += 9) {
        if (q === RT || q === LF) {
          const Q = [0, 3, 6].map(k => [pos[o + k], pos[o + k + 1], pos[o + k + 2]]), M = half(half(Q, 0, W[0], 1), 0, W[1], -1);
          if (q === LF) { out(Q, o); const B = half(half(M, 1, W[2], 1), 1, W[3], -1).map(([x, y, z]) => [x, y, -z]).reverse(), a = P.length; if (B.length > 2) out(B, o); for (let k = a + 2; k < P.length; k += 3) N[k] = -N[k] }
          else { out(half(Q, 0, W[0], -1), o); out(half(Q, 0, W[1], 1), o); out(half(M, 1, W[2], -1), o); out(half(M, 1, W[3], 1), o) } continue
        }
        if (!on) { for (let k = 0; k < 9; k++) { P.push(pos[o + k]); N.push(nor[o + k]); C.push(col[o + k]) } continue } const Q = [0, 3, 6].map(k => [pos[o + k], pos[o + k + 1], pos[o + k + 2]]); out(half(Q, 0, F0, -1), o); out(half(Q, 0, F1, 1), o); out(half(half(half(Q, 0, F0, 1), 0, F1, -1), 2, Z, 1), o) } }
    if (tw) {
      const p0 = P.splice(0), n0 = N.splice(0), c0 = C.splice(0), peel = (p, b) => { const O = []; let R = p; for (const [ax, i, s] of [[0, 0, -1], [0, 1, 1], [1, 2, -1], [1, 3, 1], [2, 4, -1], [2, 5, 1]]) { const q = half(R, ax, b[i], s); if (q.length > 2) O.push(q); R = half(R, ax, b[i], -s); if (R.length < 3) break } return O };
      for (let i = 0; i < p0.length; i += 9) {
        const lo = [0, 1, 2].map(k => Math.min(p0[i + k], p0[i + 3 + k], p0[i + 6 + k])), hi = [0, 1, 2].map(k => Math.max(p0[i + k], p0[i + 3 + k], p0[i + 6 + k])), B = HOLES.filter(b => [0, 1, 2].every(k => hi[k] > b[2 * k] && lo[k] < b[2 * k + 1])); if (!B.length) { for (let k = 0; k < 9; k++) { P.push(p0[i + k]); N.push(n0[i + k]); C.push(c0[i + k]) } continue }
        let L = [[0, 3, 6].map(k => [p0[i + k], p0[i + k + 1], p0[i + k + 2]])]; for (const b of B) L = L.flatMap(p => peel(p, b)); for (const Q of L) for (let k = 1; k + 1 < Q.length; k++) for (const q of [Q[0], Q[k], Q[k + 1]]) { P.push(...q); N.push(n0[i], n0[i + 1], n0[i + 2]); C.push(c0[i], c0[i + 1], c0[i + 2]) }
      }
    }
    return [P, N, C].map(a => new Float32Array(a));
  }
  // กลุ่มชิ้นส่วนจากโมเดล Onshape ของทีม: คานทุกท่อนเป็นฟ้าเข้มสีเดียวกัน ชิ้นพิมพ์สีแดงคงเดิม ชิ้นสีฟ้าอ่อน (ฉาก ขายึด) เป็นดำ กล่องเกียร์ encoder เป็นฟ้า กระบอกมอเตอร์เป็นเทาออกขาว
  cad(key, tw = 0) {
    const src = key; if (tw) key += 'T';   // tw = หุ่นแบบ 2: เหลือแค่แผ่นพื้น มอเตอร์ล้อ และเสามุม
    this.cg = this.cg || {}; if (!this.cg[key]) {
      const can = new T.Color(.84, .85, .87).convertSRGBToLinear(), mats = MATS.map(([r, a, b]) => new T.Color(...(r < .1 && b > .95 ? [.224, .475, .859] : b > .9 && r > .5 && b > r + .05 ? [.150, .155, .167] : b > r + .05 && b < .75 ? [.60, .61, .62] : [r, a, b].map(v => v + (r < .27 ? .055 : 0)))).convertSRGBToLinear()), base = src === 'base', L = (key === 'jawW' ? [PARTS.jawA.inst[3]] : PARTS[src].inst.filter((q, i) => !(tw && base && !KEEP2.includes(i) || base && (i === 27 || i === 50) || key === 'jawA' && i === 3 || key === 'low' && i === 3))).map((q, i) => { if (tw && base && q[0] === MOTOR) { const a = q[4], z = q[12], w = FEET[(a > 0 ? 2 : 0) + (z > 0 ? 1 : 0)], e = Math.sign(z); q = q.map((v, k) => k === 4 ? v + w[0] - (a > 0 ? .113 : -.1132) : k === 12 ? v + w[1] - e * (.1895 - .0062) : v) } return [this.part(q[0]), key === 'car' && i === 7 ? q.map((v, k) => k === 8 ? v - K.NUT.low : v) : q] }), n = L.reduce((a, [m]) => a + m.n, 0); let o = 0, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
      for (const [m, q] of L) for (let i = 0; i < m.n; i++, o++) { const j = i * 3, k = o * 3, x = m.pos[j], y = m.pos[j + 1], z = m.pos[j + 2], u = m.nor[j], v = m.nor[j + 1], w = m.nor[j + 2], t = i - i % 3, c = q[0] === MOTOR && [0, 1, 2].every(e => m.pos[(t + e) * 3 + 1] > .0309) && [0, 1, 2].some(e => m.pos[(t + e) * 3 + 1] > .0315) ? can : mats[m.mat[i]];   // กระบอกมอเตอร์เป็นเทาออกขาว กล่องเกียร์และวงแหวนตรงกลางเป็นฟ้า
        for (let r = 0; r < 3; r++) { const a = q[1 + r * 4], b = q[2 + r * 4], d = q[3 + r * 4]; pos[k + r] = a * x + b * y + d * z + q[4 + r * 4]; nor[k + r] = a * u + b * v + d * w } col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b }
      if (key === 'jawW') for (const j of [0, 2]) { let a = 9, b = -9; for (let k = j; k < pos.length; k += 3) { a = Math.min(a, pos[k]); b = Math.max(b, pos[k]) } for (let k = j; k < pos.length; k += 3) pos[k] -= (a + b) / 2; this.jw = [...(this.jw || []), (a + b) / 2] }   // ล้อที่ก้ามหมุนรอบแกนตัวเอง
      if (base) [pos, nor, col] = this.notch(L, pos, nor, col, tw); if (base && tw) for (let k = 2; k < pos.length; k += 3) pos[k] = pos[k - 2] > .1355 && pos[k - 1] > .0549 && pos[k] > .1600 && pos[k] < .1710 ? (pos[k - 1] = Math.max(pos[k - 1], .0884), pos[k] - .045) : SLIM(pos[k]);   // รางหัวดูดบล็อกอยู่ที่เดิม
      if (base) for (let k = 0; k < pos.length; k += 3) if (pos[k] > -.012 && pos[k] < .030 && pos[k + 1] > .612 && pos[k + 1] < .622) pos[k + 1] = .611 + DROP;   // ขอบล่างของแผ่นข้างหอลิฟต์ส่วนที่ยื่นหน้า ยกพ้นเหนือคานแท่นกลาง 6 มม. ล้อจึงเข้าไปชนแท่งล่างได้
      if (base) for (let k = 1; k < pos.length; k += 3) if (pos[k] < DROP + .005) pos[k] = DROP + .005;   // ขอบล่างปากช่องบอลไม่จมพื้นหลังลดตัวหุ่น
      const G = this.cg[key] = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('color', new T.BufferAttribute(col, 3));
    }
    this.fuse0 = this.fuse0 || this.fused('none', () => { const o = new T.Group(); this.bx(o, this.m.dark, 0, .001, 0, .001, 0, .001); return o }).material; const m = new T.Mesh(this.cg[key], this.fuse0); m.castShadow = m.receiveShadow = true; if (key === 'jawW') m.position.set(this.jw[0], 0, this.jw[1]); else m.position.set(...PARTS[src].at); return m;
  }
  // วัสดุของชิ้นที่ปั้นใหม่
  get km() { const m = this.m, M = (c, o) => new T.MeshStandardMaterial({ color: c, ...o }); return this.kms = this.kms || { red: M('#ff2a0d'), thread: M('#b9bec6', { metalness: .55, roughness: .38 }), latex: M('#8d9196', { roughness: .75 }), green: M('#2fb344'), alu: M('#26282d'), print: M('#484a4f', { roughness: .72 }), lipo: M('#c6cace', { metalness: .35, roughness: .42 }), wrap: M('#1f2125'), xt: M('#f3b70a', { roughness: .5 }), copper: M('#b8682f'), silver: m.silver, dark: m.dark, cap: m.cap, belt: M('#17181a', { roughness: .85 }), pulley: M('#2b2d32', { roughness: .5 }), white: M('#e9eaec', { roughness: .45 }), steel: new T.MeshStandardMaterial({ color: new T.Color(.224, .475, .859).convertSRGBToLinear(), roughness: .5, metalness: .25 }), tire: M('#26272b') } }
  // ส่วนที่ไฟล์ Onshape ยังไม่มี: สายพานขวางใต้ตะกร้า ตัวดูดบล็อกสองข้างพร้อมสายพานยางเขียว และชุดยิง
  // วัสดุสายพานลายคาด: แถบอ่อนสั้น ๆ คั่นทุกช่วง เลื่อนลายด้วย offset จึงแยกวัสดุต่อหุ่นหนึ่งคัน
  extras() { const km = this.km, g = new T.Group(); g.add(K.crossBelt(km), K.shooter(km, [WHEEL[0] + DROP, WHEEL[1]]), K.battery(km), K.blockIntake(km)); return g }
  // หุ่นแบบ 2: โครงล่างกับช่องบล็อก (พิกัดหุ่น) และชุดบน = หอป้อน ตะกร้า ชุดยิง (พิกัดชุดบน หมุน 90° ทั้งชุด)
  twinBase() {
    const km = this.km, g = new T.Group(), X = (...a) => this.truss(...a), pack = K.battery(km); pack.position.set(-.0650, -.1475, .0242); pack.rotation.y = PI; g.add(pack, K.twinDeck(km, FEET), K.twinFrame(km, TWIN, X), K.twinPosts(km, TWIN.post), K.twinBay(km, TWIN, X)); return g;   // แบตนอนข้างซ้าย ระหว่างช่องบล็อกกับเสาก้าม
  }
  twinTop() { const km = this.km, g = new T.Group(), b = [0, 1].map(i => { const o = K.crossBelt(km, K.CROSS2); o.position.set(i * 2 * TWIN.half, -DROP, 0); return o }); g.add(...b, K.twinBin(km, TWIN, HOP2, (...a) => this.truss(...a)), K.twinGun(km, TWIN)); return g }
  // เพลาใบปัด: pos = ตำแหน่งใบตามแนวขวาง ทุกใบหันแฉกตรงกัน (ขนานกันทั้งแถว)
  // ใบพัดแข็งที่หยุดเพราะชนของ: หมุนกลับจนปลายใบแค่แตะผิว ไม่จมเข้าไป (tb = [มุม, ระยะผิว] สองจุดต่อแถว)
  rest(tb, R, rot, dt) { let j = -1, h = R - .0005; for (let i = 0; i < tb.length; i += 2) if (tb[i + 1] < h) { h = tb[i + 1]; j = i } if (j < 0) return 0; const S = PI / 3, a = Math.min(Math.acos(Math.min(1, Math.max(0, h / R))), S / 2), e = ((rot - tb[j]) % S + S) % S; return (Math.min(S - a, Math.max(a, e)) - e) * (1 - Math.exp(-dt * 16)) }
  sweeper(key, R, pos, z0, z1) { return this.fused(key, () => { const g = new T.Group(), P = K.paddle(R, .0125); g.add(new T.Mesh(K.rodZ(.0033, z0, z1, 0, 0, 6), this.m.silver)); pos.forEach(z => g.add(new T.Mesh(P.clone().translate(0, 0, z), this.km.red))); return g }) }
  // หุ่น: โครงและกลไกจากไฟล์ Onshape ของทีม แยกกลุ่มที่ขยับได้ — ที่ปัดบนเลื่อนขึ้นลง ที่ปัดล่างหมุนรอบบานพับ
  robotMesh(r) {
    if (r.mega) return megaMesh(this, r);
    // root = พิกัดสนาม, g = ตัวโครงที่นั่งต่ำลง DROP ส่วนล้อ ก้าม และที่ปัดบนอิงความสูงจริงใน root
    const root = new T.Group(), g = new T.Group(); g.position.y = -DROP; root.add(g); const { silver, dark, rub } = this.m, km = this.km, b = (p, m, ...a) => this.bx(p, m, ...a), cad = (k, p = g) => { const m = this.cad(k); p.add(m); return m };
    const tw = !!r.twin; { const m = this.cad('base', tw); g.add(m) } this.plate(g, r); const mod = new T.Group(), mg = tw ? mod : g, C2 = tw ? K.CROSS2 : undefined; if (tw) { mod.position.set(MOD[0], -DROP, MOD[1]); mod.rotation.y = PI / 2; const top = this.fused('twTop', () => this.twinTop()); top.position.y = DROP; mod.add(top); root.add(mod, this.fused('twBase', () => this.twinBase())) } else g.add(this.fused('extras', () => this.extras()));   // mod = ชุดบนของแบบ 2
    // ล้อหลังอยู่ในกรอบ 50 ซม.: ล้อ 62 มม. ให้ก้นบล็อกผ่านเหนือล้อได้พอดี
    const WR = tw ? .029 : .031, wheels = []; for (const [x, z] of tw ? FEET : [-.128, .120].flatMap(x => [[x, -.1895], [x, .1895]])) { const w = cad('wheel', root); w.scale.set(WR / .040, WR / .040, tw ? SHOE : 1); w.position.set(x, WR, z); wheels.push(w) }
    // ลูกกลิ้งยาง: ช่องหน้า 3 ชุด หอลิฟต์ 5 ชุด จานแดงครบสองข้าง มีเส้นยางขึงระหว่างจาน
    const roll = (k, R, x, y, h = .0980, z = 0) => { const o = this.fused(k, () => K.bandRoller(R, h, km)); o.position.set(x, y, z); o.rotation.z = PI / 4; mg.add(o); return o }, stars = []; if (tw) for (const [x, y] of K.LINK2) stars.push(roll('rollT', K.ROW.R, x, y, K.ROW.h, K.ROW.z)); else for (const [x, y] of K.LINK.slice(3)) stars.push(roll('rollL', .0335, x, y)); if (!tw) for (const [x, y] of K.LINK.slice(0, 3)) stars.push(roll('rollF', .028, x, y));
    const drum = tw ? new T.Group() : cad('drum'); if (!tw) { const o = this.fused('drumS', () => { const o = new T.Group(); this.cy(o, silver, 0, 0, -.035, .0025, .310, 'z', 6); return o }); drum.add(o) }
    const pair = (tw ? [] : [K.PAIR.up, K.PAIR.down]).map(([x, y]) => { const o = this.fused('pair', () => K.feedPulley(km)); o.position.set(x, y, K.PAIR.z); g.add(o); return o }), cross = (tw ? [0, 2 * TWIN.half] : [0]).flatMap(dx => (C2 || K.CROSS).z.map(z => { const C = C2 || K.CROSS, o = this.fused('cross' + +tw, () => K.crossPulley(km, C2)); o.position.set(C.x + dx, C.y, z); mg.add(o); return o }));
    // ล้อที่ปากช่องดูดบล็อก (ซ้าย): ล้อแฉกระหว่างแผ่นประคอง ล้อยางซี่ด้านบน หมุนสวนกันดึงบล็อกเข้าท้องหุ่น
    const nip = tw ? [] : [[MOUTH.star[0], MOUTH.star[1], 1], [MOUTH.nip[0], MOUTH.nip[1], 0]].map(([x, z, top]) => { const o = this.fused('nip' + top, () => { const o = new T.Group(), a = (q, m) => o.add(new T.Mesh(q, m)); a(K.starWheel((top ? MOUTH.star[2] : MOUTH.nip[2]) * .93, .026).translate(0, .121, 0), km.tire); a(K.rodY(.0036, .099, top ? .172 : .143, 0, 0, 6), silver); if (top) { a(K.spokeWheel(.0245, .015).translate(0, .1555, 0), km.tire); a(K.rodY(.0062, .1635, .167, 0, 0, 14), dark) } return o }); o.position.set(x, 0, z); g.add(o); return o });
    // ที่ปัดล่าง: วาดไว้ในท่าพับตั้ง จึงหมุนเพิ่มจาก 90° (เพลากับคานขวางลงร่องที่เว้นไว้บนแผ่นข้างพอดี)  |  ที่ปัดบน: ทั้งชุดเลื่อนตามราง
    const low = new T.Group(); low.position.set(ARM.low[0], ARM.low[1], 0); const LA = ARM.low, lowS = tw ? new T.Group() : this.sweeper('lowS', ARM.R[0], BLADE[0], -.170, .146); if (!tw) { const m = cad('low', low); m.position.set(0, 0, 0); m.scale.y = LA[2] / .1755; lowS.position.set(0, LA[2], 0); low.add(lowS); root.add(low) }
    const swp = (tw ? [] : [0, LA[2]]).map(y => { const o = this.fused('swp', () => K.sweepPulley(km)); o.position.set(0, y, K.SWEEP.z); low.add(o); return o }); if (!tw) low.add(this.fused('swb', () => { const o = new T.Group(); o.add(K.sweepBelt(km, LA[2])); return o }));   // รอกและสายพานของที่ปัดล่าง
    const up = new T.Group(), upS = tw ? new T.Group() : this.sweeper('upS', ARM.R[1], BLADE[1], -.230, .186); upS.position.set(ARM.up.f, 0, 0); root.add(up); let head = null;
    if (tw) { const Z = BLADE2[1], roll = [HEAD.f, HEAD.b].map(x => { const o = this.fused('twRoll', () => K.headRoll(km, HEAD, Z)); o.position.x = x; return o }), grip = K.headGrips(Z, HEAD); up.add(this.fused('twHead', () => K.twinHead(km, HEAD, Z)), ...roll, grip); head = { roll, grip, u: 0 } } else { const m = this.cad('up'); m.position.set(0, 0, 0); up.add(m, upS) }   // แบบ 2: หัวดูดบล็อกแทนที่ปัดบน
    // สายพานสีเรียบ: เขียวดูดบล็อก (เพลาหกต้นหมุน), ดำขวางตะกร้าพาบอลไปชุดยิง, ดำคล้องรอกคู่ของชุดฟีด และรอกเชื่อม intake ล่างกับบน
    mg.add(this.fused('belts' + +tw, () => { const o = new T.Group(); if (!tw) o.add(K.intakeBelts(km)); o.add(K.sideBelts(km, tw)); return o }), K.crossRibs(C2)); if (tw) { const o = K.crossRibs(C2); o.position.x = 2 * TWIN.half; mg.add(o) } const shafts = tw ? [] : K.RAIL.flatMap((q, i) => [q.z0, q.idle, q.z1].map(z => { const o = this.fused('ishaft', () => K.intakeShaft(km)); o.position.set(q.x, 0, z); o.userData.d = i ? 1 : -1; g.add(o); return o })), link = (tw ? [...K.LINK2, ...K.IDLE] : K.LINK).map(([x, y], i) => { const o = this.fused(tw ? 'linkT' + i : 'link' + i, () => K.linkPulley(km, i, tw)); o.position.set(x, y, 0); mg.add(o); return o }); let give = null; if (tw) { const [x, y] = K.IDLE[0]; give = new T.Group(); give.position.set(x, y, 0); mg.add(give); give.add(this.fused('lowLink', () => K.lowLink(km))); for (const o of [stars[0], link[0]]) { o.position.x -= x; o.position.y -= y; give.add(o) } }   // ลูกกลิ้งล่างของแบบ 2 อยู่บนแขนสปริง
    // ที่กันบล็อกข้างขวา: ตั้งขวางไว้ หมุนไปข้างหน้าลงนอน 90° ตอนปล่อยบล็อก
    const gate = tw ? new T.Group() : cad('gate'), claw = tw ? this.twinParts(root, mod) : null;
    // ก้ามคีบ: หัวเลื่อนขึ้นลงบนรางตั้งท่อนเดียว คานตามยาวยึดตายกับหัวเลื่อน มีแค่ขาหนีบสองข้างเลื่อนเข้าหากัน
    const car = new T.Group(); if (tw) car.add(this.fused('twBeam', () => K.twinBeam(km, TWIN.post))); else { cad('car', car).position.set(0, 0, 0); cad('beam', car).position.set(0, 0, 0) } const fing = ['jawA', 'jawB'].map((k, i) => { if (tw) { const f = this.fused('twF' + i, () => i ? K.twinFinger(km, -1) : K.twinSpit(km, CONE.t)); if (!i) { const B = K.SPITB, w = new T.Group(), m = f.grip = K.headGrips([-.0500, -.0315], { f: B.y, b: -B.y, R: B.R }); w.rotation.z = PI / 2; w.position.x = B.x; w.add(m); f.add(w); m.u = 0 } car.add(f); return f } const f = cad(k, car); f.position.set(0, 0, 0); return f }); const jawW = tw ? new T.Group() : cad('jawW', fing[0]); root.add(car); if (tw) car.add(...claw.pul, claw.pad);
    // รางล้อดูดตัวหน้าต่อปลายออกไปรับเพลา: ล้อสองข้างจะได้จับบล็อกพร้อมกันตั้งแต่หน้าบล็อกชนขอบท้องหุ่น
    if (!tw) { const [x, z] = MOUTH.nip, S = new T.Shape(), a = .017, b = -.151, e = z - .020; S.moveTo(-a, b); S.lineTo(-a, e + .008); S.quadraticCurveTo(-a, e, -a + .008, e); S.lineTo(a - .008, e); S.quadraticCurveTo(a, e, a, e + .008); S.lineTo(a, b); for (const [y, c] of [[.099, b], [.1402, -.1635]]) { const q = new T.Mesh(new T.ExtrudeGeometry(S, { depth: .003, bevelEnabled: false }).rotateX(PI / 2).scale(1, 1, (e - c) / (e - b)).translate(x, y + .003, e - e * (e - c) / (e - b)), dark); q.castShadow = true; g.add(q) } }
    // มอเตอร์หนีบ: รอกบนเพลามอเตอร์ ต่อสายพานลงรอกที่ปลายสกรู หมุนพร้อมกันตอนขาหนีบขยับ
    const [my, mz] = K.NUT.up, [sy, sz] = K.NUT.down, scr = this.fused('screw', () => K.screw(km)), mot = this.fused('motp', () => K.motorPulley(km)); scr.position.set(0, sy, sz); mot.position.set(0, my, mz); if (!tw) car.add(scr, mot, this.fused('nutb', () => { const o = new T.Group(); o.add(K.nutBelt(km), K.tBracket(km)); return o }));
    // ล้อเหวี่ยง (แกนตามยาวหุ่น) มุมยิงคงที่ 50°
    const [fy, fz, my2, mz2] = tw ? [K.GUN2.y + DROP, K.GUN2.z, K.GUN2.my + DROP, K.GUN2.mz] : [WHEEL[0] + DROP, WHEEL[1], WHEEL[0] + DROP + .049, WHEEL[1] + .001], fly = this.fused('fly' + +tw, () => { if (tw) return K.twinFly(km, TWIN); const o = new T.Group(); o.add(new T.Mesh(K.rodX(.0208, -.037, .037, 0, 0, 30), rub)); for (const [x0, x1] of [[-.0375, -.0360], [.0360, .0375]]) o.add(new T.Mesh(K.rodX(.0216, x0, x1, 0, 0, 30), dark)); this.cy(o, silver, 0, 0, 0, .004, .118, 'x', 8); o.add(K.gunPulley(km, .0166, 24)); return o }), gunM = this.fused('gunM' + +tw, () => K.gunPulley(km, .0098, 14, tw && TWIN)); gunM.position.set(0, my2, mz2); fly.position.set(0, fy, fz); mg.add(gunM, fly);
    this.sc.add(root); if (r.show || (r === this.sim.me && this.skin && Object.values(this.skin).some(v => v && v !== 'org'))) this.coat.wear(root, [this.fm], this.cg.wheel); return { r, g: root, claw, scr, mot, op: .077, wheels, nip, jawW, car, fing, gate, shafts, link, low, lowS, swp, up, upS, head, give, stars, drum, pair, cross, fly, gunM, cy: r.lift };
  }
  // ชิ้นที่ขยับได้เฉพาะหุ่นแบบ 2: เสาก้ามท่อนใน ที่ปัดข้างขวา (ลูกกลิ้งล่างแกว่งลง ลูกกลิ้งบนขึ้นลงตามเสาฟ้าแล้วยื่นออก) ลิฟต์หนีบบล็อกแถวหน้า ปลอกตะกร้า และเพลาใบแดงปากช่องบล็อก
  twinParts(root, mod) {
    const km = this.km, S = TWIN.side, F = [BLADE2[0][0], BLADE2[0].at(-1)], stage = TWIN.post.map(f => { const o = this.fused('twStage', () => K.twinStage(km)); o.position.x = f; root.add(o); return o }), lip = this.fused('twLip', () => K.twinLip(km, TWIN.lane)), collar = this.fused('twCol', () => K.twinCollar(km, HOP2)), net = this.fused('twNet', () => K.twinNet(km, HOP2));
    const hold = this.fused('twHold', () => K.twinHold(km, TWIN.seat[1])); hold.position.set(0, BY, TWIN.lane); root.add(hold); const jack = this.fused('twJack', () => K.twinJack(km, TWIN.seat[0])), lid = this.fused('twLid', () => K.twinLid(km, TWIN, HOP2)), cheek = [-1, 1].map(e => { const o = this.fused('twCheek' + e, () => K.twinCheek(km, e, TWIN.flare, TWIN.lip)); root.add(o); return o }); jack.position.set(0, TWIN.hi, TWIN.lane); root.add(jack); lid.position.set(0, HOP2.belt + DROP, TWIN.cut); mod.add(lid);
    const roll = () => { const o = new T.Group(), w = this.sweeper('sdS', S.R, BLADE2[0], F[0] - .008, F[1] + .008); o.rotation.y = PI / 2; o.add(w); return [o, w] }, arm = new T.Group(), rise = this.fused('twRise', () => K.twinRise(km, K.SPOST, F)), slide = new T.Group(), mid = [1, 2].map(k => this.fused('twMid' + k, () => K.twinSlide(km, F, k))), [a, w] = roll(), [b, u] = roll();
    arm.position.set(0, S.y, S.p); a.position.y = S.L; arm.add(this.fused('sdA', () => K.sideArm(km, S.L, F)), a); slide.add(this.fused('sdB', () => K.twinReach(km, F)), b); root.add(arm, rise, slide, ...mid); lip.position.set(TWIN.lip - .012, .0510, 0); root.add(lip); mod.add(collar, net); const rack = [0, 1, 2, 3].map(k => this.fused('twRack' + k, () => K.twinRack(km, k, RACK))); root.add(rack[0], rack[1], rack[2]); rack[3].position.set(0, .4407, -.1455); rack[2].add(rack[3]); const rod = this.fused('twRod', () => K.twinRod(km, RACK)); rack[3].add(rod);
    const top = { g: new T.Group(), s: [], f: [], w: [] }; top.g.add(this.fused('twTopBeam', () => K.twinTop(km, TWIN.post))); [1, -1].forEach((e, i) => { const c = this.fused('twTopC', () => K.twinTopCar(km)), f = this.fused('twTopF' + i, () => K.twinTopFing(km, e)), w = this.fused('twTopR' + i, () => K.twinTopRoll(km, !i)), t = new T.Group(); c.position.z = f.position.z = TOP.z; w.position.x = -e * K.TOPR.x; t.position.z = 0; f.add(w); top.g.add(c, f); top.s.push(c); top.f.push(f); top.w.push(w) }); root.add(top.g); const pul = K.SLIDEB.x.map(x => { const o = this.fused('twPul', () => K.twinPul(km)); o.position.set(x, K.SLIDEB.y, K.SLIDEB.z); return o }), pad = this.fused('twPad', () => K.twinPad(km)); return { pul, pad, rack, rod, top, stage, lip, collar, net, hold, jack, lid, cheek, ck: 0, side: { arm, rise, slide, mid, spin: [w, u] } };
  }
  // ป้ายชื่อทีม ติดกลางแผ่นหลังช่วงทึบใต้โครงสามเหลี่ยม บรรทัดบนเลขทีม บรรทัดล่างชื่อทีม หุ่นผู้เล่นใช้ค่าที่ตั้งในเมนู
  plate(g, r) {
    const c = document.createElement('canvas'); c.width = 560; c.height = 232; const x = c.getContext('2d'), t = this.tex(c), F = '"Chakra Petch","IBM Plex Sans Thai",sans-serif';
    const draw = ([no, name]) => {
      const put = (s, y, px) => { x.font = `700 ${px}px ${F}`; while (px > 24 && x.measureText(s).width > 408) x.font = `700 ${px -= 2}px ${F}`; x.fillText(s, 334, y) };
      x.fillStyle = '#c9ccd1'; x.fillRect(0, 0, 560, 232); x.fillStyle = '#15161a'; x.fillRect(8, 8, 544, 216); x.fillStyle = r.s < 0 ? RED : BLUE; x.fillRect(8, 8, 104, 216);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 46px ${F}`; x.save(); x.translate(61, 116); x.rotate(-PI / 2); x.fillText('MAKEX', 0, 2); x.restore(); put(no, 70, 76); put(name, 160, 92); t.needsUpdate = true;
    };
    const me = r === this.sim.me || r.show, k = r.n + (r.s === this.sim.me.s ? 1 : 3); draw(me && this.sim.cfg.tag || ['CH00' + k, 'TEAM' + k]); if (me) this.rename = draw;
    const [up, z, x0] = r.mega ? [.2330, 0, .0366] : r.twin ? [.0500, -.0235, -.0010] : [0, 0, 0]; this.bx(g, this.m.dark, -.1640 + x0, -.1605 + x0, .2105 + up, .2935 + up, z - .099, z + .099); const m = new T.Mesh(new T.PlaneGeometry(.192, .192 * 232 / 560), new T.MeshStandardMaterial({ map: t, roughness: .5 })); m.position.set(-.1645 + x0, .252 + up, z); m.rotation.y = -PI / 2; m.userData.own = 1; g.add(m);
  }
  size() { const w = innerWidth || 640, h = innerHeight || 360; if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.r.setPixelRatio(Math.min(devicePixelRatio, w < 800 ? 1.5 : 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix() }
  // ห้องแต่งสีหุ่น: ใช้หุ่นท่าจอดของผู้เล่นตัวเดียวบนแท่นหมุน
  dress(skin) { this.skin = skin; this.coat.set(skin) }
  room(on) {
    if (!on) { if (this.stage) { this.stage.shut(); this.stage.idle = 0; this.stage = null } return } const G = this.gar = this.gar || new Garage(this); this.stage = G; if (G.R) { G.turn.remove(G.R.g); G.R.g.traverse(o => { if (o.userData.own) { o.material.map.dispose(); o.material.dispose() } }) }
    const z = { x: 0, y: 0, z: 0 }, r = Object.assign(Object.create(this.sim.me), { show: 1, h: 0, x: 0, z: 0, b: { position: z, velocity: z, angularVelocity: z }, conv: 0, held: null, top: null, slx: 0, slg: 0, sq: 0, cb: 0, hd: { y: TOP.park, u: 0, op: TOP.wide, cb: 0 }, rel: 0, close: 0, intake: false, drag: null, sweep: 0, feed: 0, load: [], belt: 0, ammo: 0, spin: 0, gate: 0, tw: [1, 1], tb: [[], []], bay: this.sim.me.mega ? [] : this.sim.me.bay, mega: this.sim.me.mega && megaNew() }), keep = this.sc; this.sc = G.turn; G.R = this.robotMesh(r); this.sc = keep; G.shut();
  }
  drawRoom(dt, off) {
    const G = this.stage, s = G.shot(), [a, e, d] = this.orb, asp = Math.max(1, 1.1 / this.cam.aspect); if (!s && !G.idle) { G.turn.rotation.y += dt * .35; this.pose(G.R, dt) } G.step(dt); G.sc.fog.near = 1.9 * asp; G.sc.fog.far = 4.2 * asp;
    const w = s || (G.idle ? [1.42, .19, 0] : null), r = (w ? w[0] : d) * asp * this.zoom, y = w ? w[1] : .31, z = w ? .55 : a, k = w ? .30 : e, P = new T.Vector3(Math.sin(z) * Math.cos(k) * r, y + Math.sin(k) * r, Math.cos(z) * Math.cos(k) * r), L = new T.Vector3(0, y, 0), q = 1 - Math.exp(-dt * 10); if (this.snap || !isFinite(this.p.x + this.l.x)) { this.p.copy(P); this.l.copy(L); this.snap = 0 } this.p.lerp(P, q); this.l.lerp(L, q);
    this.cam.position.copy(this.p); this.cam.position.x += w ? w[2] : 0; this.cam.position.y += w ? w[2] * .7 : 0; this.cam.up.set(0, 1, 0); this.cam.lookAt(this.l); this.cam.setViewOffset(this.w, this.h, off[0], off[1], this.w, this.h); this.r.render(G.sc, this.cam);
  }
  draw(dt, off = [0, 0]) {
    this.size(); this.coat.u.uT.value += dt; if (this.stage) return this.drawRoom(dt, off); const S = this.sim, me = S.me, M = new T.Matrix4(), O = new T.Object3D();
    for (const i of S.items) { const g = this.items.get(i.id) || this.addItem(i); g.visible = i.st !== 'gone'; if (i.kind === 'flag') continue; if (i.st === 'free' || i.ph || (i.st === 'fixed' && i.kind === 'cone')) { g.position.copy(i.b.position); g.quaternion.copy(i.b.quaternion) } else { g.position.set(i.p.x, i.p.y, i.p.z); g.rotation.set(0, i.yaw, 0); if (i.st === 'bay') g.quaternion.copy(i.q); else if (i.st === 'held' && i.q0) { const t = g.quaternion.clone(); g.quaternion.copy(i.q0).slerp(t, i.k || 0) } } }
    let n = 0; for (const b of S.balls) { if (b.st === 'gone' || n > 159) continue; O.position.set(b.p.x, b.p.y - (b.st === 'in' ? b.sink || 0 : 0), b.p.z); if (b.b && (b.st === 'live' || b.st === 'in')) O.quaternion.copy(b.b.quaternion); else O.quaternion.copy(b.q); O.updateMatrix(); this.balls.setMatrixAt(n++, O.matrix) } this.balls.count = n; this.balls.instanceMatrix.needsUpdate = true;
    for (const s of [-1, 1]) { const f = S.fort[s]; this.forts[s].position.set(f.x, 0, f.z); this.forts[s].rotation.y = f.yaw; this.roll(f, this.forts[s].userData.cast, dt) } this.x.rotation.y = S.xYaw; S.gates.forEach((g, i) => { const m = this.gateM[i]; m.position.z = g.t * (D.resZ + GATE.travel * gateEase(g.slide)) });
    for (const R of this.robots) this.pose(R, dt);
    // ลูกศรชี้หุ่นของผู้เล่น
    this.arrow.visible = !this.demo && this.mode !== 'chase'; this.arrow.position.set(me.x, Math.max(.78, me.lift + .3) + Math.sin(S.t * 4) * .015, me.z);
    if (this.pt) this.fall(dt); if (this.mk && !this.show) this.marks([]); this.camera(dt, me, off); this.r.render(this.sc, this.cam);
  }
  // ขยับชิ้นส่วนของหุ่นหนึ่งคันตามสถานะในเกม
  pose(R, dt) {
    if (R.mega) return megaPose(this, R, dt);
    const r = R.r; R.g.position.set(r.b.position.x, 0, r.b.position.z); R.g.rotation.y = r.h; const v = r.b.velocity, c = Math.cos(r.h), q = Math.sin(r.h), vf = v.x * c - v.z * q, vl = v.x * q + v.z * c, w = r.b.angularVelocity.y;
    R.wheels.forEach((o, i) => { const d = i % 2 ? 1 : -1, e = i < 2 ? -1 : 1; o.rotation.z -= (vf + d * e * vl * .9 + d * w * .2) * dt / .040 }); const cy = r.lift; R.cy = cy; if (Math.abs(cy - R.cy) < .012) R.cy = cy; R.car.position.y = R.cy; R.low.rotation.z = r.la - PI / 2; R.up.position.y = r.ua;
    const gw = R.claw && r.held && r.held.kind === 'pin' ? this.waist(r.held.p.y - cy) : r.gw || .06, wide = r.rel ? gw + .006 : .077, sq = R.claw ? r.sq || 0 : 0, to = Math.max(sq, wide + (gw - wide) * r.close), op = R.op + Math.max(-dt * .16, Math.min(dt * (R.claw ? sq > R.op ? .9 : .34 : .16), to - R.op)), tw = (R.op - op) / K.LEAD * 2 * PI; R.op = op; R.scr.rotation.x += tw; R.mot.rotation.x += tw; R.fing.forEach((f, i) => { if (R.claw) { f.position.set(TWIN.gf + (r.slx || 0) + (i ? op + .003 : -op - .003), 0, TWIN.hinge) } else f.position.x = i ? GF + op - .229 : GF - op - .199 }); R.gate.rotation.z = -PI / 2 * r.gate;
    if (R.claw) {
      const q = R.claw, S = TWIN.side; { const u = r.slx || 0, d = u - (q.sx || 0); q.sx = u; for (const o of q.pul) o.rotation.z -= d / K.SLIDEB.R; q.pad.position.x = u } for (const o of q.stage) o.position.y = this.sim.rise(r, cy); q.collar.position.y = r.rim + DROP; q.net.position.y = TWIN.rim[0] - .004 + DROP; q.net.scale.y = Math.max(.004, r.rim - TWIN.rim[0]); q.hold.position.y = r.bh; q.jack.position.y = r.rh ?? TWIN.hi; { const u = Math.max(0, (r.pf ?? HOP2.belt) - HOP2.belt), on = r.bay.some(b => b.lv === 1 && b.X[0] > .075 && b.X[0] < .19 && Math.abs(b.X[2] - TWIN.lane) < .004); q.lid.position.y = HOP2.belt + DROP + u; q.lid.rotation.x = .11 - .08 * Math.min(1, u / .06); q.ck += Math.max(-dt * 7, Math.min(dt * 7, +on - q.ck)); for (const [i, e] of [-1, 1].entries()) q.cheek[i].position.z = TWIN.lane + e * (.0855 - .0252 * q.ck) } if (r.conv) q.lip.rotation.z += dt * 22 * r.conv;
      { const k = r.rk; q.rack[1].position.x = (k.f - RACK.park) / 2; q.rack[2].position.x = k.f; q.rack[3].rotation.x = PI / 2 * (1 - k.up); R.fing[1].rotation.y = -PI / 2 * k.sw; q.rod.visible = !!k.top; const H = r.hd, t = q.top, cb = r.cb ? -r.cb : H.cb; t.g.position.y = this.sim.topY(r, cy); for (const i of [0, 1]) { t.s[i].position.x = t.f[i].position.x = TWIN.gf + (H.u > 0 || r.top ? r.slx || 0 : 0) + (i ? 1 : -1) * (H.op + .003); t.f[i].rotation.y = (i ? -PI / 2 : PI / 2) * Math.max(1 - H.u, i && !r.top ? k.sw : 0); if (cb) t.w[i].rotation.z += (i ? -1 : 1) * cb * dt / K.TOPR.R } if (cb) { const m = R.fing[0].grip; m.go(m.u = (m.u + cb * dt + 9) % 9) } }
      const o = q.side, A = r.sd[0], [l, y] = this.sim.rollAt(A); o.arm.rotation.x = PI / 2 - A.la; o.rise.position.y = y; o.slide.position.set(0, y, l); o.mid.forEach((m, k) => m.position.set(0, y, (l - S.dock) * (k + 1) / 3)); if (r.intake && A.la < 1.2) for (const w of o.spin) w.rotation.z += dt * 18 * A.tw[0];
      const h = R.head, k = r.sweep > 0 ? r.tw[1] : r.conv || 0; if (k) { const d = dt * 24 * k; for (const w of h.roll) w.rotation.z -= d; h.grip.go(h.u = (h.u + d * HEAD.R) % 9) }   // หัวดูดบล็อก: ใต้สายพานวิ่งเข้าหาตัว ตอนพ่นวิ่งกลับ
    }
    if (r.conv) { const d = r.conv * dt * (r.push > 0 ? r.vb || 0 : MOUTH.U); for (const o of R.shafts) o.rotation.y += o.userData.d * d / .0188 }
    if (R.give && !r.show) { const W = TWIN, d = this.sim.solid(r, [-.101, .101, .119, .175, W.well[1] - W.side.give, W.well[1]]), a = .1773 * Math.min(1, d / W.side.give); R.give.rotation.z = Math.max(a, R.give.rotation.z - dt * 1.2) }   // โดนขาโต๊ะดัน: แขนลูกกลิ้งล่างยุบเข้า พ้นแล้วสปริงดีดกลับ
    if (r.conv && !r.held) R.jawW.rotation.y += r.conv * dt * (r.push > 0 ? r.vb || 0 : MOUTH.U) / .0225;   // ล้อที่ก้ามหมุนช่วยดึงบล็อกเข้า พร้อมล้อปากช่อง
    R.nip.forEach((o, i) => { if (r.conv) o.rotation.y += (i ? 1 : -1) * r.conv * dt * (r.push > 0 ? r.vb || 0 : MOUTH.U) / (i ? .0255 : MOUTH.star[2]) });
    if (r.intake || r.drag || r.sweep > 0) { for (const o of [R.lowS, ...R.swp]) o.rotation.z -= dt * 15 * r.tw[0]; R.upS.rotation.z -= dt * (r.sweep > 0 ? 24 : 15) * r.tw[1] } if (r.tw[0] < .05) { const q = this.rest(r.tb[0], ARM.R[0], r.la - PI / 2 + R.lowS.rotation.z, dt); for (const o of [R.lowS, ...R.swp]) o.rotation.z += q } if (r.tw[1] < .05) R.upS.rotation.z += this.rest(r.tb[1], ARM.R[1] * r.upR, R.upS.rotation.z, dt); R.upS.scale.set(r.upR, r.upR, 1); if (r.feed || r.load.some(o => o.at === 'lift')) for (const o of [...R.stars, R.drum, ...R.pair, ...R.link]) o.rotation.z -= dt * (R.claw ? -28 : 20); if (r.belt) for (const o of R.cross) o.rotation.x += dt * 26; if (r.ammo || r.spin > 0) R.fly.rotation.x -= dt * 40;
  }
  // พินที่ขาหนีบแบน ๆ แตะได้จริง: รัศมีกว้างสุดของพินในช่วงที่แผ่นยางทาบ (d = กลางพินสูงกว่าก้ามเท่าไร)
  waist(d) { const P = [[-.145, .034], [-.085, .05], [-.05, .049], [-.012, .042], [.035, .029], [.062, .0268], [.098, .0315], [.124, .0315], [.145, .02]], at = y => { for (let i = 1; i < P.length; i++) if (y <= P[i][0]) { const [a, u] = P[i - 1], [b, v] = P[i]; return u + (v - u) * Math.max(0, y - a) / (b - a) } return .02 }; let w = 0; for (let y = -.050; y <= .0501; y += .010) w = Math.max(w, at(y - d)); return w + .0012 }
  camera(dt, me, off) {
    const P = new T.Vector3(), L = new T.Vector3(), z = this.zoom, asp = Math.max(1, 1.25 / this.cam.aspect); let ease = 1 - Math.exp(-dt * 9);
    if (this.mode === 'chase') { this.side = (this.side || 0) + ((this.aim && !me.twin && !me.mega ? -1.3 : 0) - (this.side || 0)) * (1 - Math.exp(-dt * 6)); const a = me.h + this.yaw + this.side, d = 1.55 * z * Math.min(asp, 1.5), h = Math.max(.35, 1.42 + this.pit) * z; P.set(me.x - Math.cos(a) * d, h, me.z + Math.sin(a) * d); L.set(me.x + Math.cos(a) * .55, .30, me.z - Math.sin(a) * .55) }
    else if (this.mode === 'driver') { P.set(me.s * 3.7 * z * asp, 2.0 * z * asp + this.pit, this.yaw * 2); L.set(me.s * .35, .1, 0) }
    else if (this.mode === 'top') { P.set(0, 4.1 * z * Math.max(1, 1.75 / this.cam.aspect), .001 - me.s * 0); L.set(0, 0, 0) }
    else { const [a, e, d] = this.orb, r = d * z * asp, f = this.foc || [0, .2, 0]; P.set(f[0] + Math.sin(a) * Math.cos(e) * r, (this.foc ? f[1] : 0) + Math.sin(e) * r, f[2] + Math.cos(a) * Math.cos(e) * r); L.set(...f); ease = this.glide ? 1 - Math.exp(-dt * 3) : 1 }
    if (this.snap || !isFinite(this.p.x + this.l.x)) { this.p.copy(P); this.l.copy(L); this.snap = 0 } this.p.lerp(P, ease); this.l.lerp(L, ease); this.cam.position.copy(this.p); this.cam.up.set(0, 1, 0); this.cam.lookAt(this.l); const fd = this.p.length(); this.sc.fog.near = fd + 5; this.sc.fog.far = fd + 17; this.cam.setViewOffset(this.w, this.h, off[0], off[1], this.w, this.h);
  }
}
