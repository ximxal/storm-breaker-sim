// ส่วนวาดภาพ 3 มิติ
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import * as F from './field.js';
import { REACH } from './sim.js';
const { D, RED, BLUE, YEL } = F, PI = Math.PI;
export class View {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    this.cam = new T.PerspectiveCamera(50, 1, .05, 60); this.mode = 'orbit'; this.yaw = 0; this.pit = 0; this.zoom = 1; this.orb = [-.9, .75, 6.2]; this.p = new T.Vector3(-4, 4, 4); this.l = new T.Vector3();
    const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep) } return t }; this.tex = tex;
    const M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .6, ...o });
    this.m = { al: M('#2b2d33', { roughness: .42, metalness: .5 }), plate: M('#3d4048', { roughness: .7 }), dark: M('#191a1f'), cap: M('#9a9da3', { metalness: .4 }), tan: M('#c9a56a'), red: M(RED), blue: M(BLUE), yel: M(YEL, { roughness: .8 }), rub: M('#17181b', { roughness: .9 }), silver: M('#c9ccd1', { metalness: .6, roughness: .35 }), glass: M('#b9c7d1', { transparent: true, opacity: .22, roughness: .1, depthWrite: false }), white: M('#f3f4f5') };
    this.geo = { ball: new T.SphereGeometry(D.ball, 18, 12), cube: new T.BoxGeometry(.12, .12, .12), box: new T.BoxGeometry(1, 1, 1), hex: (() => { const g = new T.CylinderGeometry(1 / Math.sqrt(3), 1 / Math.sqrt(3), 1, 6).toNonIndexed(); g.computeVertexNormals(); return g })(), pin: new T.LatheGeometry([[0, -.145], [.034, -.145], [.05, -.085], [.048, -.045], [.027, .04], [.024, .07], [.03, .115], [.024, .138], [0, .145]].map(p => new T.Vector2(...p)), 20), band: new T.CylinderGeometry(.0275, .029, .007, 18), cone: new T.LatheGeometry([[.05, -.065], [.03, .085], [.025, .085], [.044, -.065]].map(p => new T.Vector2(...p)), 24), cbase: this.coneBase() };
  }
  coneBase() { const s = new T.Shape(), a = .06, q = .014; s.moveTo(-a + q, -a); s.lineTo(a - q, -a); s.quadraticCurveTo(a, -a, a, -a + q); s.lineTo(a, a - q); s.quadraticCurveTo(a, a, a - q, a); s.lineTo(-a + q, a); s.quadraticCurveTo(-a, a, -a, a - q); s.lineTo(-a, -a + q); s.quadraticCurveTo(-a, -a, -a + q, -a); const h = new T.Path(); h.absarc(0, 0, .04, 0, 7); s.holes.push(h); const g = new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }); g.rotateX(-PI / 2); g.translate(0, -.085, 0); return g }
  bx(g, m, x0, x1, y0, y1, z0, z1) { const b = new T.Mesh(this.geo.box, m); b.scale.set(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.castShadow = b.receiveShadow = true; g.add(b); return b }
  // เสาหกเหลี่ยม: w = ระยะระหว่างด้านขนาน ด้านเรียบหันตามแกน X (turn = หันตามแกน Z)
  hx(g, m, x, z, y0, y1, w = .04, turn = false) { const b = new T.Mesh(this.geo.hex, m); b.scale.set(w, y1 - y0, w); b.position.set(x, (y0 + y1) / 2, z); if (turn) b.rotation.y = PI / 2; b.castShadow = b.receiveShadow = true; g.add(b); return b }
  load(sim) {
    if (this.sc) this.sc.traverse(o => { if (o.isInstancedMesh) o.dispose() });
    this.sim = sim; const S = this.sc = new T.Scene(); S.background = new T.Color('#dfe2e5'); S.fog = new T.Fog('#dfe2e5', 10, 22);
    S.add(new T.HemisphereLight('#ffffff', '#8b8f98', 1.5)); const L = new T.DirectionalLight('#fff6e6', 2.6); L.position.set(-2.6, 5.5, 3.2); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -3.4, right: 3.4, top: 3, bottom: -3, near: 1, far: 12 }); L.shadow.bias = -.0004; L.shadow.normalBias = .01; S.add(L);
    const hall = new T.Mesh(new T.CircleGeometry(20, 48), new T.MeshStandardMaterial({ color: '#d3d6da', roughness: 1 })); hall.rotation.x = -PI / 2; hall.position.y = -.012; hall.receiveShadow = true; S.add(hall);
    this.ft = this.ft || this.tex(F.floorCanvas()); const fl = new T.Mesh(new T.PlaneGeometry(D.hx * 2, D.hz * 2), new T.MeshStandardMaterial({ map: this.ft, roughness: .75 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; S.add(fl);
    const st = new T.Group(); S.add(st); this.arena(st); this.merge(st);
    this.items = new Map(); for (const i of sim.items) this.addItem(i);
    this.balls = new T.InstancedMesh(this.geo.ball, this.m.yel, 160); this.balls.castShadow = this.balls.receiveShadow = true; this.balls.frustumCulled = false; S.add(this.balls);
    this.forts = {}; for (const s of [-1, 1]) S.add(this.forts[s] = this.fortMesh(s)); S.add(this.x = this.xMesh()); this.gateM = sim.gates.map(g => this.gateMesh(g));
    this.robots = sim.robots.map(r => this.robotMesh(r));
    const ring = new T.Mesh(new T.TorusGeometry(.085, .006, 8, 40), new T.MeshBasicMaterial({ color: YEL, toneMapped: false })); ring.rotation.x = PI / 2; this.ring = ring; S.add(ring);
    this.tr = new T.InstancedMesh(new T.SphereGeometry(.011, 8, 6), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), 40); this.tr.frustumCulled = false; S.add(this.tr);
    const me = this.arrow = new T.Mesh(new T.ConeGeometry(.05, .09, 4), new T.MeshBasicMaterial({ color: YEL, toneMapped: false })); me.rotation.x = PI; S.add(me);
  }
  // รวมกล่องนิ่งเป็น InstancedMesh ต่อวัสดุ ลดจำนวนครั้งที่ต้องวาด
  merge(g) { const by = new Map(); for (const o of [...g.children]) if (o.geometry === this.geo.box || o.geometry === this.geo.hex) { const k = o.geometry.uuid + o.material.uuid; if (!by.has(k)) by.set(k, []); by.get(k).push(o); g.remove(o) } for (const a of by.values()) { const m = a[0].material, I = new T.InstancedMesh(a[0].geometry, m, a.length); a.forEach((o, i) => { o.updateMatrix(); I.setMatrixAt(i, o.matrix) }); I.castShadow = m !== this.m.glass; I.receiveShadow = true; I.frustumCulled = false; g.add(I) } }
  mesh(g, w, h, x, y, z, ry) { this.gt = this.gt || F.meshCanvas(); const t = this.tex(this.gt, [w / .05, h / .05]), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, transparent: true, side: 2, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m) }
  panel(g, w, h, x, y, z, ry, s) { this.wt = this.wt || { '-1': this.tex(F.wallCanvas(RED)), 1: this.tex(F.wallCanvas(BLUE)) }; this.wm = this.wm || {}; const mt = this.wm[s] = this.wm[s] || new T.MeshStandardMaterial({ map: this.wt[s], roughness: .7 }); for (const k of [0, PI]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), mt); m.position.set(x, y, z); m.rotation.y = ry + k; m.receiveShadow = true; g.add(m) } }
  arena(g) {
    const { al, plate, dark, cap, tan, glass } = this.m, b = (m, ...a) => this.bx(g, m, ...a), post = (x, z, h, y = 0, turn) => { this.hx(g, al, x, z, y, h, .04, turn); this.hx(g, cap, x, z, h, h + .006, .042, turn) };
    for (const s of [-1, 1]) {
      const X = s * 2.32; for (const z of [-1.5, -.5, .5, 1.5]) post(X, z, D.frame, 0, true);                 // กำแพงหลัง + ตาข่าย
      for (const [z0, z1] of [[-1.48, -.52], [-.48, .48], [.52, 1.48]]) { b(al, X - .02, X + .02, 0, .035, z0, z1); b(al, X - .02, X + .02, .385, .42, z0, z1); b(al, X - .02, X + .02, .93, D.frame, z0, z1); this.panel(g, z1 - z0, .35, X, .21, (z0 + z1) / 2, PI / 2, s); this.mesh(g, z1 - z0, .51, X, .675, (z0 + z1) / 2, PI / 2) }
      const Z = s * 1.52; for (const a of [-1, 1]) {
        for (const [x0, x1] of [[.02, .29], [.33, 1.30], [1.34, 2.30]]) { b(al, a * x0, a * x1, 0, .035, Z - .02, Z + .02); b(al, a * x0, a * x1, .365, .40, Z - .02, Z + .02); this.panel(g, x1 - x0, .33, a * (x0 + x1) / 2, .2, Z, 0, a) }
        for (const x of [.31, 1.32]) post(a * x, Z, D.frame); b(al, a * .33, a * 1.30, .93, D.frame, Z - .02, Z + .02); this.mesh(g, .97, .53, a * D.resX, .665, Z, 0);
        // ชั้นทรัพยากรของตนเอง
        const x0 = D.resX - .52, x1 = D.resX + .52; b(plate, a * x0, a * (D.resX - .155), D.resY - .012, D.resY, s * 1.17, s * 1.5); b(plate, a * (D.resX + .155), a * x1, D.resY - .012, D.resY, s * 1.17, s * 1.5); b(al, a * x0, a * x1, D.resY - .04, D.resY + .002, s * 1.164, s * 1.2); for (const x of [x0 + .018, x1 - .018]) b(al, a * x - .018, a * x + .018, D.resY - .04, D.resY + .001, s * 1.2, s * 1.5);
        for (const x of [D.resX - .17, D.resX + .17]) { post(a * x, s * 1.182, D.frame, D.resY - .04); b(al, a * x - .012, a * x + .012, .935, D.frame, s * 1.2, s * 1.5); b(glass, a * x - .003, a * x + .003, D.resY, .94, s * 1.2, s * 1.5); post(a * x, s * 1.85, .80, .76); b(al, a * x - .015, a * x + .015, .765, .795, s * 1.54, s * 1.85) }
        b(al, a * (D.resX - .15), a * (D.resX + .15), .935, D.frame, s * 1.17, s * 1.194); b(glass, a * (D.resX - .15), a * (D.resX + .15), D.resY, .94, s * 1.18, s * 1.186);
        post(a * D.postX, s * D.postZ, D.postY);
        b(al, a * 2.085, a * 2.12, 0, .04, s * .52, s * .64); this.hx(g, al, a * 2.1025, s * .51, 0, D.pinY + .004, .032); { const q = this.hx(g, al, a * (D.rodX + 2.3) / 2, s * D.rodZ, D.rodY - .0175 - (2.3 - D.rodX) / 2, D.rodY - .0175 + (2.3 - D.rodX) / 2, .035); q.rotation.set(0, PI / 2, PI / 2) }
        b(al, a * .11, a * .29, .02, .05, s * 1.29, s * 1.315); b(al, a * .11, a * .29, .22, .25, s * 1.29, s * 1.315);
      }
      post(0, Z, .40); b(dark, -.3, .3, .05, .22, s * 1.298, s * 1.306);
      // พื้นที่กลยุทธ์
      const [z0, z1] = D.tableZ, t = D.tableX; b(al, -t, t, 0, D.slotFloor, s * z0, s * z1); b(al, -t, t, .20, .252, s * z0, s * z1); b(plate, -t + .006, t - .006, .252, D.tableY, s * (z0 + .005), s * (z1 - .005));
      for (const [p, q] of [[.32, .40], [.54, .62], [.76, .84], [.98, 1.06], [1.20, 1.28]]) b(dark, -t + .003, t - .003, D.slotFloor, .20, s * p, s * q);
      for (const z of D.slotZ) for (const e of [-1, 1]) for (const q of [-.073, .073]) b(tan, e * t - .001, e * t + .001, D.slotFloor, .2, s * z + q - .002, s * z + q + .002);
      // ชั้นวางหมุด
      b(plate, s * 2.12, s * 2.3, D.pinY - .012, D.pinY, -.49, .49); b(al, s * D.pinX, s * 2.125, D.pinY - .036, D.pinY + .002, -.4975, .4975);
      // หอทรัพยากรส่วนกลาง
      for (const a of [-1, 1]) { this.hx(g, al, a * .10, s * .30, 0, D.towerTop); b(al, a * .245, a * .28, D.towerTop - .04, D.towerTop, s * .285, s * .32); b(cap, a * .243, a * .282, D.towerTop, D.towerTop + .005, s * .283, s * .322) }
      b(al, -.245, .245, D.towerTop - .036, D.towerTop - .001, s * .285, s * .32); b(al, s * .245, s * .28, D.towerTop - .036, D.towerTop - .001, -.285, .285); b(al, s * .085, s * .12, D.towerTop - .036, D.towerTop - .001, -.28, .28);
      const y = D.towerLv[(s + 1) / 2]; b(plate, -.115, .115, y - .008, y, -.28, .28); for (const a of [-1, 1]) b(al, a * .085, a * .12, y - .04, y - .003, -.28, .28);
    }
    b(dark, -.09, .09, .642, .650, -.285, .285);
  }
  xMesh() {
    const g = new T.Group(), k = 1 / 1000; g.position.y = .80;
    for (const m of [-1, 1]) {
      const pts = [[12, 0], [12, 46], [118, 146], [223, 146], [223, 118], [105, 0], [223, -118], [223, -146], [118, -146], [12, -46]].map(([a, b]) => new T.Vector2(m * a * k, b * k)), sh = new T.Shape(pts), body = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .086, bevelEnabled: false }), this.m.dark); body.position.z = -.043; body.castShadow = true; g.add(body);
      const c = new T.Vector2(m * .1, 0), f = new T.Mesh(new T.ShapeGeometry(new T.Shape([[24, 0], [24, 40], [122, 134], [198, 134], [88, 0], [198, -134], [122, -134], [24, -40]].map(([a, b]) => new T.Vector2(m * a * k, b * k)))), new T.MeshStandardMaterial({ color: m < 0 ? RED : BLUE, side: 2, roughness: .5, emissive: m < 0 ? RED : BLUE, emissiveIntensity: .25 })); f.position.z = .0445; g.add(f);
      const e = new T.Mesh(this.geo.box, this.m.tan); e.scale.set(.004, .09, .088); e.position.set(m * .012, 0, 0); g.add(e);
    }
    const p = new T.Mesh(new T.CylinderGeometry(.012, .02, .15, 12), this.m.blue); p.position.y = -.08; g.add(p); return g;
  }
  fortMesh(s) {
    const g = new T.Group(), { al, plate, dark, cap, rub, silver } = this.m, b = (m, ...a) => this.bx(g, m, ...a);
    for (const i of [-1, 1]) for (const j of [-1, 1]) { this.hx(g, al, i * .30, j * .30, .06, D.fortRim); this.hx(g, cap, i * .30, j * .30, D.fortRim, D.fortRim + .006, .042); const w = new T.Mesh(new T.CylinderGeometry(.024, .024, .02, 14), rub); w.rotation.x = PI / 2; w.position.set(i * .3, .026, j * .3); g.add(w); b(silver, i * .3 - .012, i * .3 + .012, .04, .062, j * .3 - .014, j * .3 + .014) }
    for (const y of [D.fortLow, D.fortTop]) for (const i of [-1, 1]) { b(al, i * .285, i * .32, y - .04, y, -.28, .28); b(al, -.28, .28, y - .04, y, i * .285, i * .32) }
    b(plate, -.285, .285, D.fortLow - .012, D.fortLow - .004, -.285, .285);
    const mt = this.tex(this.gt, [11, 11]), gm = new T.Mesh(new T.PlaneGeometry(.57, .57), new T.MeshStandardMaterial({ map: mt, transparent: true, side: 2, color: '#8b8f98' })); gm.rotation.x = -PI / 2; gm.position.y = D.fortTop; g.add(gm);
    const sh = new T.Shape([[-.28, 0], [.28, 0], [.28, .239], [.17, .239], [.11, .10], [-.11, .10], [-.17, .239], [-.28, .239]].map(p => new T.Vector2(...p))), ge = new T.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: false }), col = new T.MeshStandardMaterial({ color: '#24262c', roughness: .5 });
    for (let i = 0; i < 4; i++) { const m = new T.Mesh(ge, col), h = new T.Group(); m.position.set(0, D.fortTop, .305); m.castShadow = true; h.add(m); const st = new T.Mesh(this.geo.box, s < 0 ? this.m.red : this.m.blue); st.scale.set(.2, .016, .004); st.position.set(0, D.fortTop + .05, .313); h.add(st); h.rotation.y = i * PI / 2; g.add(h) }
    return g;
  }
  gateMesh(g) { const m = new T.Group(); this.bx(m, this.m.plate, -.15, .15, D.resY - .006, D.resY + .001, -.15, .15); const c = this.bx(m, g.s < 0 ? this.m.red : this.m.blue, -.05, .05, D.resY + .03, D.resY + .05, g.t * .30, g.t * .31); m.position.set(g.s * D.resX, 0, g.t * 1.335); this.sc.add(m); return m }
  addItem(i) {
    let g; const s = i.own < 0 ? RED : BLUE;
    if (i.kind === 'letter' || i.kind === 'bonus') { this.lt = this.lt || {}; const key = i.kind + (i.ch || i.val) + i.own; const mk = c => new T.MeshStandardMaterial({ map: this.tex(c), roughness: .75 }); const m = this.lt[key] = this.lt[key] || (i.ch ? (() => { const a = mk(F.letterCanvas(i.ch, s)); return [a, a, a, this.m.yel, a, a] })() : (() => { const a = mk(F.bonusSide(i.val)), t = mk(F.bonusTop(i.val)); return [a, a, t, this.m.yel, a, a] })()); g = new T.Mesh(this.geo.cube, m) }
    else if (i.kind === 'pin') { g = new T.Group(); g.add(new T.Mesh(this.geo.pin, i.own < 0 ? this.m.red : this.m.blue)); for (const y of [.045, .06]) { const b = new T.Mesh(this.geo.band, this.m.dark); b.position.y = y; g.add(b) } }
    else if (i.kind === 'cone') { g = new T.Group(); const c = new T.Mesh(this.geo.cone, this.m.cm = this.m.cm || Object.assign(this.m.yel.clone(), { side: 2 })); g.add(c, new T.Mesh(this.geo.cbase, this.m.yel)) }
    else { g = new T.Group(); this.flag(g, i.own, i.n); g.position.set(i.own * (D.rodX + .03), D.rodY - .02, i.t * D.rodZ) }
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); this.sc.add(g); this.items.set(i.id, g); return g;
  }
  flag(g, s, n) { const c = document.createElement('canvas'); c.width = 128; c.height = 220; const x = c.getContext('2d'); x.fillStyle = s < 0 ? RED : BLUE; x.fillRect(0, 0, 128, 220); x.fillStyle = '#fff'; x.font = '700 54px "Chakra Petch",sans-serif'; x.textAlign = 'center'; x.fillText('T' + (n + 1), 64, 130); const mt = new T.MeshStandardMaterial({ map: this.tex(c) }); for (const k of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(.18, .30), mt); m.rotation.y = k * PI / 2; m.position.y = -.19; g.add(m) } const l = new T.Mesh(new T.TorusGeometry(.03, .0025, 6, 16), this.m.white); g.add(l) }
  robotMesh(r) {
    const g = new T.Group(), { al, silver, rub, dark, yel, glass, white } = this.m, col = r.s < 0 ? this.m.red : this.m.blue, b = (p, m, ...a) => this.bx(p, m, ...a);
    b(g, silver, -.25, .09, .075, .10, -.185, -.155); b(g, silver, -.25, .09, .075, .10, .155, .185); b(g, col, -.24, .08, .10, .112, -.18, .18); b(g, dark, -.22, -.09, .112, .17, -.07, .07); b(g, white, -.247, -.241, .14, .23, -.11, .11); this.plate(g, r);
    const wheels = []; for (const x of [-.19, .03]) for (const z of [-.207, .207]) { const w = new T.Group(), t = new T.Mesh(new T.CylinderGeometry(.044, .044, .042, 18), dark); t.rotation.x = PI / 2; w.add(t); for (let i = 0; i < 9; i++) { const q = new T.Mesh(new T.CylinderGeometry(.008, .008, .052, 6), rub), a = i / 9 * PI * 2; q.position.set(Math.cos(a) * .046, Math.sin(a) * .046, 0); q.rotation.set(PI / 2, 0, 0); q.rotateX((x * z > 0 ? 1 : -1) * .7); w.add(q) } w.position.set(x, .054, z); g.add(w); wheels.push(w) }
    for (const z of [-.135, .135]) { b(g, al, .035, .06, .10, .60, z - .012, z + .012); b(g, silver, -.235, -.215, .10, .46, z - .01, z + .01); b(g, al, -.22, .04, .44, .46, z - .01, z + .01) }
    const ext = new T.Group(); for (const z of [-.108, .108]) b(ext, silver, .062, .08, -.52, 0, z - .009, z + .009); b(ext, silver, .062, .08, -.012, 0, -.108, .108); g.add(ext);
    b(g, glass, -.21, .03, .30, .44, -.125, .125); const amm = new T.InstancedMesh(this.geo.ball, yel, 10); amm.castShadow = true; g.add(amm);
    const roll = new T.Mesh(new T.CylinderGeometry(.026, .026, .40, 12), yel); roll.rotation.x = PI / 2; roll.position.set(.115, .075, 0); roll.castShadow = true; g.add(roll); for (const z of [-.212, .212]) b(g, al, .05, .14, .06, .09, z - .006, z + .006);
    const car = new T.Group(); b(car, al, .07, .095, -.035, .035, -.105, .105); const fing = [-1, 1].map(s => { const f = new T.Group(); b(f, col, .09, .19, -.018, .018, -.005, .005); b(f, rub, .125, .19, -.022, .022, -s * .005, -s * .010); car.add(f); return f }); g.add(car);
    const tur = new T.Group(); tur.position.set(-.10, .50, 0); b(tur, dark, -.055, .055, -.035, -.01, -.075, .075); const bar = new T.Group(); for (const z of [-.05, .05]) b(bar, col, -.05, .10, -.035, .045, z - .004, z + .004); for (const x of [0, .07]) { const w = new T.Mesh(new T.CylinderGeometry(.03, .03, .08, 16), rub); w.rotation.x = PI / 2; w.position.set(x, .052, 0); bar.add(w) } bar.position.y = .035; tur.add(bar); g.add(tur);
    const fl = new T.Group(); this.flag(fl, r.s, r.n); fl.scale.setScalar(.55); fl.position.set(-.245, .47, 0); fl.rotation.y = 0; g.add(fl);
    g.traverse(o => { if (o.isMesh && o.material !== glass) o.castShadow = true }); this.sc.add(g); return { r, g, wheels, ext, car, fing, tur, bar, amm, roll, fl };
  }
  plate(g, r) { const c = document.createElement('canvas'); c.width = 220; c.height = 90; const x = c.getContext('2d'); x.fillStyle = '#f3f4f5'; x.fillRect(0, 0, 220, 90); x.fillStyle = '#121318'; x.font = '700 60px "Chakra Petch",sans-serif'; x.textAlign = 'center'; x.fillText('TEAM ' + (r.n + 1), 110, 66, 200); const m = new T.Mesh(new T.PlaneGeometry(.22, .09), new T.MeshStandardMaterial({ map: this.tex(c) })); m.rotation.y = -PI / 2; m.position.set(-.248, .185, 0); g.add(m) }
  size() { const w = innerWidth, h = innerHeight; if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.r.setPixelRatio(Math.min(devicePixelRatio, w < 800 ? 1.5 : 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix() }
  draw(dt, off = [0, 0]) {
    this.size(); const S = this.sim, me = S.me, M = new T.Matrix4(), O = new T.Object3D();
    for (const i of S.items) { const g = this.items.get(i.id) || this.addItem(i); g.visible = i.st !== 'gone'; if (i.kind === 'flag') continue; if (i.st === 'free') { g.position.copy(i.b.position); g.quaternion.copy(i.b.quaternion) } else { g.position.set(i.p.x, i.p.y, i.p.z); g.rotation.set(0, i.yaw, 0) } }
    let n = 0; for (const b of S.balls) { if (b.st === 'rob' || b.st === 'gone' || n > 159) continue; O.position.set(b.p.x, b.p.y, b.p.z); if (b.b && (b.st === 'live' || b.st === 'in')) O.quaternion.copy(b.b.quaternion); O.updateMatrix(); this.balls.setMatrixAt(n++, O.matrix) } this.balls.count = n; this.balls.instanceMatrix.needsUpdate = true;
    for (const s of [-1, 1]) { const f = S.fort[s]; this.forts[s].position.set(f.x, 0, f.z); this.forts[s].rotation.y = f.yaw } this.x.rotation.y = S.xYaw; S.gates.forEach((g, i) => { const m = this.gateM[i]; m.position.z += ((g.open ? g.t * 1.62 : g.t * 1.335) - m.position.z) * .2 });
    for (const R of this.robots) {
      const r = R.r; R.g.position.set(r.b.position.x, 0, r.b.position.z); R.g.rotation.y = r.h; const v = r.b.velocity, c = Math.cos(r.h), q = Math.sin(r.h), vf = v.x * c - v.z * q, vl = v.x * q + v.z * c, w = r.b.angularVelocity.y;
      R.wheels.forEach((o, i) => { const d = i % 2 ? 1 : -1, e = i < 2 ? -1 : 1; o.rotation.z -= (vf + d * e * vl * .9 + d * w * .2) * dt / .054 }); R.car.position.y = r.lift; R.ext.position.y = Math.max(.6, r.lift + .08); const op = r.held ? (r.held.kind === 'pin' ? .055 : r.held.kind === 'cone' ? .055 : .066) : .085; R.fing.forEach((f, i) => { const t = (i ? 1 : -1) * op; f.position.z += (t - f.position.z) * .25 });
      R.tur.rotation.y = r.turret; R.bar.rotation.z = r.lock ? r.sol.pitch : r.pitch * PI / 180; if (r.intake) R.roll.rotation.y += dt * 14; R.fl.visible = r.flag; R.amm.count = r.ammo; for (let i = 0; i < r.ammo; i++) { M.setPosition(-.155 + (i % 3) * .068, .337 + Math.floor(i / 9) * .06, -.075 + Math.floor(i % 9 / 3) * .075); R.amm.setMatrixAt(i, M) } R.amm.instanceMatrix.needsUpdate = true;
    }
    // ตัวช่วยของผู้เล่น: วงเป้าหมาย เส้นวิถีลูก และลูกศรชี้หุ่น
    const nr = me.near, live = S.running && me.human; this.ring.visible = !!(nr && live); if (nr) { const p = nr.do === 'pick' ? nr.it.p : nr.do === 'flag' ? { x: me.s * D.rodX, y: D.rodY, z: nr.t * D.rodZ } : nr.k; this.ring.position.set(p.x, p.y, p.z) }
    this.arrow.visible = !this.demo && this.mode !== 'chase'; this.arrow.position.set(me.x, Math.max(.78, me.lift + .3) + Math.sin(S.t * 4) * .015, me.z);
    let k = 0; if (live && S.phase !== 'auto' && me.ammo && !this.demo) { const m = S.muzzle(me), v = me.lock ? me.sol.v : me.power, p = me.lock ? me.sol.pitch : me.pitch * PI / 180; for (; k < 40; k++) { const t = .03 + k * .035, y = m.y + v * Math.sin(p) * t - 4.905 * t * t; if (y < .03) break; O.position.set(m.x + v * Math.cos(p) * t * Math.cos(m.a), y, m.z - v * Math.cos(p) * t * Math.sin(m.a)); O.quaternion.identity(); O.updateMatrix(); this.tr.setMatrixAt(k, O.matrix) } } this.tr.count = k; this.tr.instanceMatrix.needsUpdate = true;
    this.camera(dt, me, off); this.r.render(this.sc, this.cam);
  }
  camera(dt, me, off) {
    const P = new T.Vector3(), L = new T.Vector3(), z = this.zoom, asp = Math.max(1, 1.25 / this.cam.aspect); let ease = 1 - Math.exp(-dt * 9);
    if (this.mode === 'chase') { const a = me.h + this.yaw, d = 1.55 * z * Math.min(asp, 1.5), h = Math.max(.35, 1.42 + this.pit) * z; P.set(me.x - Math.cos(a) * d, h, me.z + Math.sin(a) * d); L.set(me.x + Math.cos(a) * .55, .30, me.z - Math.sin(a) * .55) }
    else if (this.mode === 'driver') { P.set(me.s * 3.7 * z * asp, 2.0 * z * asp + this.pit, this.yaw * 2); L.set(me.s * .35, .1, 0) }
    else if (this.mode === 'top') { P.set(0, 4.1 * z * Math.max(1, 1.75 / this.cam.aspect), .001 - me.s * 0); L.set(0, 0, 0) }
    else { const [a, e, d] = this.orb, r = d * z * asp; P.set(Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r); L.set(0, .2, 0); ease = 1 }
    if (this.snap) { ease = 1; this.snap = 0 } this.p.lerp(P, ease); this.l.lerp(L, ease); this.cam.position.copy(this.p); this.cam.up.set(0, 1, 0); this.cam.lookAt(this.l); const fd = this.p.length(); this.sc.fog.near = fd + 5; this.sc.fog.far = fd + 17; this.cam.setViewOffset(this.w, this.h, off[0], off[1], this.w, this.h);
  }
}
