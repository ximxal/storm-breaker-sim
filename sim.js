// ฟิสิกส์ กติกา คะแนน และบอต — ไม่มีส่วนแสดงผล จึงเร่งเวลาเพื่อทดสอบได้
import * as C from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js';
import { D, CARDS, CARD_Z } from './field.js';
export const DT = 1 / 120;
const G = { FLOOR: 1, WALL: 2, STR: 4, PROP: 8, BALL: 16, ROB: 32, GRIP: 64, FORT: 128, XS: 256 };
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V = (x, y, z) => new C.Vec3(x, y, z);
const hyp = Math.hypot, WORD = 'MAKE';
export const PHASES = { ready: 3, auto: 30, exchange: 4, pre1: 5, manual: 100, modify: 60, pre2: 5, final: 90, settle: 2.5 };
export const TASKS = { bonus: 'เก็บลูกบาศก์โบนัส → จุดแลก', letters: 'เก็บลูกบาศก์ MAKE → ช่อง', balls: 'เก็บลูกบอลจากหอกลาง' };   // ช่วงอัตโนมัติ: เก็บบล็อกและบอลเท่านั้น ห้ามยิง
export const REACH = .17, CAP = 10, LIFT_LO = .62, LIFT_HI = 1.15;
const BODY_F = .09, TURRET_Y = .60;

export class Sim {
  constructor(cfg) {
    this.cfg = Object.assign({ side: -1, card: 1, mode: 'match', opp: 'normal', ally: true, prog: ['bonus', 'balls', 'letters'], assist: true, lock: false }, cfg);
    this.t = 0; this.ev = []; this.pen = { '-1': [], '1': [] }; this.stat = { '-1': { shot: 0, hit: 0 }, '1': { shot: 0, hit: 0 } };
    this.items = []; this.balls = []; this.robots = []; this.statics = []; this.gates = []; this.xHits = 0;
    const w = this.w = new C.World({ gravity: V(0, -9.81, 0), allowSleep: true }); w.solver.iterations = 8;
    this.mS = new C.Material('s'); this.mP = new C.Material('p'); this.mB = new C.Material('b'); this.mR = new C.Material('r'); this.mF = new C.Material('f');
    const cm = (a, b, f, r) => w.addContactMaterial(new C.ContactMaterial(a, b, { friction: f, restitution: r }));
    cm(this.mS, this.mP, .5, .05); cm(this.mP, this.mP, .4, .05); cm(this.mB, this.mS, .4, .45); cm(this.mB, this.mB, .2, .3); cm(this.mB, this.mP, .3, .2); cm(this.mB, this.mR, .3, .15); cm(this.mB, this.mF, .35, .4); cm(this.mR, this.mS, 0, 0); cm(this.mR, this.mR, .02, 0); cm(this.mR, this.mP, .15, 0);
    this.build(); this.props(); this.forts(); this.xsign();
    const s = this.cfg.side;
    for (const a of [-1, 1]) for (const n of [0, 1]) if (a === s ? (n === 0 || this.cfg.ally) : this.cfg.opp !== 'off') this.addRobot(a, n);
    this.me = this.robots.find(r => r.s === s && r.n === 0); this.me.human = true;
    this.setPhase(this.cfg.mode === 'practice' ? 'practice' : 'ready');
    this.scores = this.score();
  }
  say(type, d) { this.ev.push({ type, ...d }) }
  /* ---------- สนาม ---------- */
  shape(sh, g, m) { sh.collisionFilterGroup = g; sh.collisionFilterMask = m; return sh }
  bx(x0, x1, y0, y1, z0, z1, g = G.STR) {
    [x0, x1] = [Math.min(x0, x1), Math.max(x0, x1)];[z0, z1] = [Math.min(z0, z1), Math.max(z0, z1)];
    const b = new C.Body({ mass: 0, material: this.mS }); b.addShape(this.shape(new C.Box(V((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)), g, -1)); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); this.w.addBody(b);
    if (g === G.STR || g === G.WALL) this.statics.push([x0, x1, y0, y1, z0, z1]);
  }
  build() {
    const b = this.bx.bind(this); b(-5, 5, -.5, 0, -4, 4, G.FLOOR);
    for (const s of [-1, 1]) {
      b(s * D.ix, s * (D.ix + .1), 0, D.frame, -1.6, 1.6, G.WALL);
      b(-2.4, 2.4, 0, D.wall, s * D.iz, s * (D.iz + .1), G.WALL);
      b(-.3, .3, 0, .35, s * 1.285, s * 1.32);
      for (const a of [-1, 1]) {
        b(a * .301, a * (D.resX - .165), D.resY - .04, D.resY, s * D.resFront, s * D.iz); b(a * (D.resX + .165), a * 1.324, D.resY - .04, D.resY, s * D.resFront, s * D.iz);                    // ชั้นทรัพยากร
        for (const q of [-1, 1]) b(a * D.resX + q * .165 - .008, a * D.resX + q * .165 + .008, D.resY, D.frame, s * D.resFront, s * D.iz);
        b(a * D.resX - .17, a * D.resX + .17, D.resY, D.frame, s * D.resFront, s * (D.resFront + .016)); b(a * .284, a * 1.344, D.wall, D.frame, s * D.iz, s * (D.iz + .1), G.WALL);
        b(a * (D.postX - .02), a * (D.postX + .02), 0, D.postY, s * (D.postZ - .02), s * (D.postZ + .02));
        b(a * 2.085, a * 2.115, 0, .045, s * .5, s * .68);
        b(a * 2.20, a * D.ix, D.rodY - .035, D.rodY, s * D.rodZ - .02, s * D.rodZ + .02);
        b(a * D.pinX, a * (D.pinX + .03), 0, D.pinY, s * .4975, s * .52);
      }
      // พื้นที่กลยุทธ์: พื้นช่อง แผ่นบน และเสาคั่น 80 มม.
      const [z0, z1] = D.tableZ; b(-D.tableX, D.tableX, 0, D.slotFloor, s * z0, s * z1); b(-D.tableX, D.tableX, .20, D.tableY, s * z0, s * z1);
      for (const [p, q] of [[.32, .40], [.54, .62], [.76, .84], [.98, 1.06], [1.20, 1.28]]) b(-D.tableX, D.tableX, D.slotFloor, .20, s * p, s * q);
      b(s * D.pinX, s * D.ix, D.pinY - .04, D.pinY, -D.pinHalf, D.pinHalf);
      b(-D.towerX, D.towerX, D.towerLv[(s + 1) / 2] - .04, D.towerLv[(s + 1) / 2], -D.towerZ, D.towerZ);
      for (const a of [-1, 1]) { b(a * .08, a * .12, 0, D.towerTop, s * .28, s * .32); b(a * .24, a * .28, D.towerTop - .04, D.towerTop, -.32, .32); }
      b(-.28, .28, D.towerTop - .04, D.towerTop, s * .28, s * .32);
    }
    b(-.12, .12, D.towerTop - .02, D.towerTop, -.3, .3);
  }
  item(kind, own, x, y, z, o = {}) {
    const it = { id: this.items.length, kind, own, st: 'free', p: V(x, y, z), yaw: 0, hh: kind === 'pin' ? .145 : kind === 'cone' ? .085 : kind === 'flag' ? .02 : .06, ...o };
    if (kind !== 'flag') {
      const b = it.b = new C.Body({ mass: kind === 'pin' ? .2 : .15, material: this.mP, allowSleep: true, sleepSpeedLimit: .12, sleepTimeLimit: .4, linearDamping: .15, angularDamping: .3 });
      const a = (sh, dy = 0) => b.addShape(this.shape(sh, G.PROP, ~G.GRIP), V(0, dy, 0));
      if (kind === 'letter' || kind === 'bonus') a(new C.Box(V(.06, .06, .06)));
      if (kind === 'cone') { a(new C.Box(V(.06, .01, .06)), -.075); a(new C.Cylinder(.03, .05, .15, 8), .01) }
      if (kind === 'pin') { a(new C.Cylinder(.05, .035, .14, 8), -.075); a(new C.Cylinder(.026, .05, .15, 8), .07) }
      b.position.set(x, y, z);
    }
    this.items.push(it); return it;
  }
  free(it, x, y, z, yaw = 0) { it.st = 'free'; const b = it.b; b.position.set(x, y, z); b.quaternion.setFromEuler(0, yaw, 0); b.velocity.setZero(); b.angularVelocity.setZero(); if (!b.world) this.w.addBody(b); b.wakeUp(); it.fort = it.rob = null }
  take(it) { if (it.b && it.b.world) this.w.removeBody(it.b) }
  props() {
    this.card = this.cfg.card || 1 + Math.floor(Math.random() * 6);
    CARDS[this.card - 1].forEach((c, i) => { const it = c === 'c' ? this.item('cone', 0, 0, D.tableY + .086, CARD_Z[i]) : this.item('bonus', 0, 0, D.tableY + .061, CARD_Z[i], { val: c }); this.w.addBody(it.b); it.b.sleep() });
    for (const a of [-1, 1]) for (const t of [-1, 1]) {
      for (const dx of D.pinDX) { const it = this.item('pin', a, a * D.resX + dx, D.resY + .146, t * D.resZ); this.w.addBody(it.b); it.b.sleep() }
      const g = { s: a, t, open: false, balls: [] }; this.gates.push(g); this.fill(g, 10);
    }
    for (const y of D.towerLv) for (const [x, zs] of [[-.057, [-.232, -.139, -.046, .046, .139, .232]], [0, [-.093, 0, .093]], [.057, [-.232, -.139, -.046, .046, .139, .232]]]) for (const z of zs) this.ball('dock', x, y + D.ball, z);
  }
  fill(g, n) { for (let k = 0; k < n; k++) { const i = g.balls.length, L = Math.floor(i / 11), j = i % 11, row = j < 4 ? 0 : j < 7 ? 1 : 2, col = row === 0 ? j - 1.5 : row === 1 ? j - 5 : j - 8.5; const b = this.ball('gate', g.s * D.resX + col * .073, D.resY + .036 + L * .06, g.t * (1.255 + row * .066)); g.balls.push(b); if (g.open) this.live(b, b.p.x, b.p.y, b.p.z) } }
  ball(st, x, y, z) { const b = { st, p: V(x, y, z), t: 0 }; this.balls.push(b); return b }
  live(b, x, y, z, vx = 0, vy = 0, vz = 0, by = 0) {
    if (!b.b) { b.b = new C.Body({ mass: .03, material: this.mB, sleepSpeedLimit: .06, sleepTimeLimit: .5, angularDamping: .35 }); b.b.addShape(this.shape(new C.Sphere(D.ball), G.BALL, -1)); b.b.shapes[0].material = this.mB }
    b.b.position.set(x, y, z); b.b.velocity.set(vx, vy, vz); b.b.angularVelocity.setZero(); b.b.linearDamping = .01; b.b.angularDamping = .35; b.b.sleepSpeedLimit = .06; b.in = 0; b.vy = vy; b.seen = false; b.b.shapes[0].collisionFilterMask = by ? ~(G.ROB | G.GRIP) : ~G.GRIP; if (!b.b.world) this.w.addBody(b.b); b.b.wakeUp(); b.st = 'live'; b.by = by; b.t = 0; b.out = 0; b.p = b.b.position;
  }
  dead(b, st) { if (b.b && b.b.world) this.w.removeBody(b.b); b.p = V(b.p.x, b.p.y, b.p.z); b.st = st }
  forts() {
    this.fort = {};
    for (const s of [-1, 1]) {
      const b = new C.Body({ mass: 9, material: this.mR, allowSleep: false, linearDamping: .97, angularDamping: .97, linearFactor: V(1, 0, 1), angularFactor: V(0, 1, 0) });
      const a = (hx, hy, hz, x, y, z) => { const h = this.shape(new C.Box(V(hx, hy, hz)), G.FORT, ~(G.FLOOR | G.XS)); h.material = this.mF; b.addShape(h, V(x, y, z)) };
      for (const i of [-1, 1]) for (const j of [-1, 1]) a(.02, .3, .02, i * .3, .346, j * .3);
      a(.32, .02, .32, 0, .151, 0); a(.32, .02, .32, 0, .387, 0);
      for (const i of [-1, 1]) { a(.012, .05, .28, i * .306, .457, 0); a(.28, .05, .012, 0, .457, i * .306); for (const j of [-1, 1]) { a(.012, .07, .07, i * .306, .576, j * .21); a(.07, .07, .012, j * .21, .576, i * .306) } }
      b.position.set(s * D.fortX, 0, 0); this.w.addBody(b);
      const f = this.fort[s] = { s, b, yaw: 0 };
      // มุมมองบนของฝั่งแดง: E ด้าน z−, A ด้าน z+, M ด้านหลัง (ชิดชั้นหมุด), K ด้านหน้า; ฝั่งน้ำเงินหมุน 180°
      for (const [ch, pos] of Object.entries({ E: [[-.075, -.215], [.075, -.215]], A: [[-.075, .215], [.075, .215]], M: [[-.215, -.075], [-.215, .075]], K: [[.215, -.075], [.215, .075]] }))
        for (const [x, z] of pos) { const k = s < 0 ? 1 : -1; this.item('letter', s, 0, 0, 0, { ch, st: 'fort', fort: f, l: [x * k, D.fortLow + .06, z * k] }) }
    }
    this.syncFort();
  }
  syncFort() {
    for (const s of [-1, 1]) { const f = this.fort[s], q = f.b.quaternion; f.yaw = 2 * Math.atan2(q.y, q.w); f.x = f.b.position.x; f.z = f.b.position.z; const u = f.b.velocity, w = f.b.angularVelocity; if (hyp(u.x, u.z) < .03 && Math.abs(w.y) < .08) { u.setZero(); w.setZero() } }   // ล้อฝืด: แรงลูกบอลดันป้อมไม่ไหว
    const T = (f, l, p) => { const c = Math.cos(f.yaw), n = Math.sin(f.yaw); p.set(f.x + l[0] * c + l[2] * n, l[1], f.z - l[0] * n + l[2] * c) };
    for (const i of this.items) if (i.st === 'fort') { T(i.fort, i.l, i.p); i.yaw = i.fort.yaw }
  }
  // ลูกบอลในตะกร้าป้อมยังเป็นวัตถุฟิสิกส์: กลิ้ง ชน กองซ้อน และไถลเมื่อป้อมถูกลาก
  inFort(b, f, r) { const c = Math.cos(f.yaw), n = Math.sin(f.yaw), dx = b.p.x - f.x, dz = b.p.z - f.z; return Math.abs(dx * c - dz * n) < r && Math.abs(dx * n + dz * c) < r }
  // ตาข่ายและลูกบอลนิ่มซับแรง: กระแทกแรงเสียพลังงานมาก กลิ้งบนตาข่ายแล้วค่อย ๆ หยุดเทียบกับป้อม
  net(b) {
    const v = b.b.velocity, f = b.p.y > D.fortTop && b.p.y < D.fortRim + .05 && (b.st === 'in' ? b.fort : [this.fort[-1], this.fort[1]].find(f => this.inFort(b, f, .3)));
    if (b.st === 'in' && b.b.sleepState === 2 && (hyp(f.b.velocity.x, f.b.velocity.z) > .02 || Math.abs(f.b.angularVelocity.y) > .05)) b.b.wakeUp();
    if (f) { const u = f.b.velocity, hit = v.y - b.vy > 1, k = hit ? .35 : b.st === 'in' && b.p.y < D.fortTop + D.ball + .012 ? 1 - 2.2 * DT : 1; if (k < 1) { v.x = u.x + (v.x - u.x) * k; v.z = u.z + (v.z - u.z) * k } if (hit) { v.y *= .45; b.b.angularVelocity.scale(.4, b.b.angularVelocity) } }
    b.vy = v.y;
  }
  enter(b, f) { b.st = 'in'; b.fort = f; b.b.linearDamping = .3; b.b.angularDamping = .6; b.b.sleepSpeedLimit = .12; b.b.shapes[0].collisionFilterMask = ~(G.ROB | G.GRIP); this.stat[-f.s].hit++; if (!b.seen) this.say('score', { s: -f.s, txt: 'ยิงเข้าป้อม +10' }); b.seen = true }
  leave(b) { b.st = 'live'; b.in = 0; b.t = 1; b.out = 0; b.b.linearDamping = .01; b.b.angularDamping = .35; b.b.sleepSpeedLimit = .06; b.b.wakeUp(); b.b.shapes[0].collisionFilterMask = ~G.GRIP; this.stat[-b.fort.s].hit--; b.fort = null }
  xsign() {
    const b = this.xb = new C.Body({ mass: .55, material: this.mR, allowSleep: false, linearFactor: V(0, 0, 0), angularFactor: V(0, 1, 0), angularDamping: .9 });
    for (const m of [-1, 1]) for (const v of [-1, 1]) { const q = new C.Quaternion(); q.setFromEuler(0, 0, m * v * .82); b.addShape(this.shape(new C.Box(V(.115, .045, .043)), G.XS, G.BALL), V(m * .125, v * .075, 0), q) }
    b.position.set(0, .80, 0); this.w.addBody(b); b.invMass = 0; b.invInertia.y = 1 / .0042;   // หมุนรอบแกนตั้งอย่างเดียว
  }
  get xYaw() { const q = this.xb.quaternion; return 2 * Math.atan2(q.y, q.w) }
  // ด้านมีสีอยู่ที่ +Z ของป้าย: คืน −1 เมื่อหันหาแดง, +1 หาน้ำเงิน, 0 เมื่อยังหันสัน
  xFace() { const n = Math.sin(this.xYaw); return Math.abs(n) > .5 ? Math.sign(n) : 0 }
  /* ---------- หุ่นยนต์ ---------- */
  addRobot(s, n) {
    const b = new C.Body({ mass: 10, material: this.mR, allowSleep: false, linearFactor: V(1, 0, 1), angularFactor: V(0, 1, 0) });
    const m = G.WALL | G.STR | G.PROP | G.BALL | G.ROB | G.FORT;
    b.addShape(this.shape(new C.Box(V(.17, .15, .23)), G.ROB, m), V(-.08, .17, 0)); b.addShape(this.shape(new C.Box(V(.17, .14, .18)), G.ROB, m), V(-.08, .44, 0));
    b.addShape(this.shape(new C.Box(V(.05, .02, .03)), G.GRIP, G.WALL | G.STR | G.FORT), V(.14, .12, 0)); b.addShape(this.shape(new C.Box(V(.03, .25, .11)), G.ROB, m), V(.06, .35, 0));
    const h = s < 0 ? 0 : PI, t = n ? 1 : -1; b.position.set(s * D.startX, 0, t * D.startZ); b.quaternion.setFromEuler(0, h, 0); this.w.addBody(b);
    const lvl = s === this.cfg.side ? 'hard' : this.cfg.opp, k = { easy: [.4, .06], normal: [.65, .035], hard: [1, .012] }[lvl] || [1, .012];
    const r = { s, n, t, b, h, x: b.position.x, z: b.position.z, lift: .12, want: .12, max: this.cfg.mode === 'practice' ? LIFT_HI : LIFT_LO, mod: this.cfg.mode === 'practice', ammo: 0, held: null, turret: 0, aim: 'fort', pitch: 58, power: 5.2, cool: 0, suck: 0, intake: true, cmd: { vx: 0, vz: 0, w: 0 }, human: false, tow: null, flag: true, k: k[0], err: k[1], manualLift: 0, home: { x: s * D.startX, z: t * D.startZ, h } };
    this.robots.push(r); return r;
  }
  loc(r, x, z) { const dx = x - r.x, dz = z - r.z, c = Math.cos(r.h), n = Math.sin(r.h); return [dx * c - dz * n, dx * n + dz * c] }
  pt(r, f, l = 0) { const c = Math.cos(r.h), n = Math.sin(r.h); return [r.x + f * c + l * n, r.z - f * n + l * c] }
  get running() { return ['auto', 'manual', 'final', 'practice'].includes(this.phase) }
  inSlot(it) { const p = it.p; if (it.kind !== 'letter' || it.st === 'held' || Math.abs(p.x) > D.tableX + .058 || p.y < D.slotFloor + .035 || p.y > .2) return -1; const a = Math.abs(p.z), i = D.slotZ.findIndex(z => Math.abs(z - a) < .1); return i < 0 ? -1 : i + (p.z > 0 ? 4 : 0) }
  usable(r, it) { return (it.own === 0 || it.own === r.s) && it.kind !== 'flag' && !['held', 'gone', 'anim'].includes(it.st) }
  // สิ่งที่ก้ามจะทำได้ตรงหน้า: จับ หรือ วาง
  find(r, far = false) {
    const f1 = far ? .7 : .335, lt = far ? .2 : .105; let best = null, bs = 9;
    const test = (o, x, z, y) => { const [f, l] = this.loc(r, x, z); if (f < .07 || f > f1 || Math.abs(l) > lt || y > r.max + .03) return; const q = Math.abs(f - REACH) + 2 * Math.abs(l); if (q < bs) { bs = q; best = o } };
    if (r.held) { for (const k of this.sockets(r, r.held)) test({ do: 'place', k, y: k.hover }, k.x, k.z, k.hover) }
    else for (const it of this.items) { if (!this.usable(r, it) || this.inSlot(it) >= 0 || it.st === 'fixed' || (it.kind === 'pin' && it.done)) continue; test({ do: 'pick', it, y: Math.max(it.p.y, it.hh) }, it.p.x, it.p.z, it.p.y) }
    if (!r.held && r.flag && (this.phase === 'final' || this.phase === 'practice') && r.mod) for (const t of [-1, 1]) if (!this.rodUsed(r.s, t)) test({ do: 'flag', t, y: .92 }, r.s * D.rodX, t * D.rodZ, .92);
    return best;
  }
  rodUsed(s, t) { return this.items.some(i => i.kind === 'flag' && i.own === s && i.t === t) }
  cones(s, t) { return this.items.filter(i => i.kind === 'cone' && i.st !== 'gone' && i.post === s * 10 + t).length }
  sockets(r, it) {
    const s = r.s, o = [], [hx, hz] = this.pt(r, REACH);
    if (it.kind === 'letter') for (const t of [-1, 1]) D.slotZ.forEach((z, i) => { if (!this.items.some(j => j !== it && j.own === s && this.inSlot(j) === i + (t > 0 ? 4 : 0))) o.push({ x: s * .061, y: D.slotFloor + .061, z: t * z, hover: .1135, yaw: 0, ch: WORD[i], i, t }) });
    // รูปที่ 4.4-20: เสา 40 มม. ลอดรูกรวย 50 มม. ฐานกรวยใบแรกจึงลงไปวางบนคานโคนเสา ใบถัดไปสวมซ้อนห่าง 95 มม. ต้องยกให้พ้นยอดเสา 405 มม. ก่อนปล่อย
    if (it.kind === 'cone') for (const t of [-1, 1]) { const n = this.cones(s, t); o.push({ x: s * D.postX, z: t * D.postZ, y: .127 + n * .095, hover: .524, fix: s * 10 + t, t }) }
    if (it.kind === 'pin') { const near = clamp(hz, -.43, .43); for (let k = 0; k < 9; k++) { const z = near + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .06; if (Math.abs(z) < .44 && !this.items.some(j => j !== it && j.kind === 'pin' && j.st === 'free' && Math.abs(j.p.x - s * 2.19) < .12 && Math.abs(j.p.z - z) < .108)) { o.push({ x: s * 2.19, z, y: D.pinY + .147, hover: .56, pin: 1 }); break } } }
    if (it.kind === 'bonus' && (this.phase === 'auto' || this.phase === 'practice')) for (const t of [-1, 1]) if (!this.items.some(j => j !== it && this.inEx(j, s, t))) o.push({ x: clamp(hx, s * D.exch.x - .1, s * D.exch.x + .1), z: t * clamp(Math.abs(hz), D.exch.z - .08, D.exch.z + .08), y: .061, hover: .08, t });
    return o;
  }
  inEx(it, s, t) { return it.kind === 'bonus' && it.st === 'free' && Math.abs(it.p.x - s * D.exch.x) < D.exch.w / 2 + .055 && Math.abs(it.p.z - t * D.exch.z) < D.exch.d / 2 + .055 && it.p.y < .12 }
  grip(r) {
    if (!this.running || r.anim) return false;
    if (r.tow) { r.tow = null; return true }
    const c = this.find(r);
    if (c && Math.abs(c.y - r.lift) > .07) { r.want = c.y; r.pend = 1.2; return false }   // ยกเสาให้ถึงก่อน
    r.pend = 0;
    if (c && c.do === 'pick') { const it = c.it; this.take(it); it.st = 'held'; it.rob = r; it.fort = null; it.post = 0; it.done = 0; r.held = it; it.from = [it.p.x, it.p.y, it.p.z, 0]; this.say('grab', { r }); return true }
    if (c && c.do === 'flag') { const it = this.item('flag', r.s, r.s * D.rodX, D.rodY, c.t * D.rodZ, { t: c.t, st: 'fixed', n: r.n }); r.flag = false; this.say('score', { s: r.s, txt: 'แขวนธง +50' }); return true }
    if (c) { const it = r.held, k = c.k; r.held = null; it.st = 'anim'; it.rob = null; it.a = { t: 0, from: [it.p.x, it.p.y, it.p.z], yaw0: it.yaw, k }; r.lockZ = .35; return true }
    if (r.held) {
      const it = r.held, p = it.p, q = it.hh, w = .055;
      if (this.statics.some(a => p.x + w > a[0] && p.x - w < a[1] && p.y + q > a[2] + .004 && p.y - q < a[3] - .004 && p.z + w > a[4] && p.z - w < a[5])) { if (r.human) this.say('info', { txt: 'วางไม่ได้ ติดโครงสร้าง — ถอยหรือยกเสาก่อน' }); return false }
      r.held = null; this.free(it, p.x, p.y, p.z, r.h); it.b.velocity.set(r.b.velocity.x, 0, r.b.velocity.z); return true;
    }
    return false;
  }
  towGrab(r) {
    if (r.tow) { r.tow = null; return true } if (r.held || !this.running) return false;
    const f = this.fort[r.s], [x, z] = this.pt(r, .2), c = Math.cos(f.yaw), n = Math.sin(f.yaw), dx = x - f.x, dz = z - f.z;
    if (Math.abs(dx * c - dz * n) < .36 && Math.abs(dx * n + dz * c) < .36) { r.tow = { l: this.loc(r, f.x, f.z), dh: wrap(f.yaw - r.h) }; return true }
    if (r.human) this.say('info', { txt: 'เข้าใกล้ป้อมของฝั่งตัวเองก่อนลาก' }); return false;
  }
  gate(s, t, by) {
    const g = this.gates.find(g => g.s === s && g.t === t); if (!g || g.open || !['manual', 'final', 'practice'].includes(this.phase)) return false; g.open = true;
    for (const b of g.balls) if (b.st === 'gate') this.live(b, b.p.x + (Math.random() - .5) * .01, b.p.y, b.p.z, (Math.random() - .5) * .5, 0, -t * Math.random() * .5);
    this.say('gate', { s }); return true;
  }
  target(r) { // จุดเล็ง
    if (r.aim === 'fort') { const f = this.fort[-r.s]; return [f.x, .47, f.z, 60] }
    const y = this.xYaw, e = wrap((r.s < 0 ? -PI / 2 : PI / 2) - y); let best = null, bq = -9;                    // เลือกปีกที่หมุนป้ายเข้าหาฝั่งเรา
    for (const m of [-1, 1]) { let x = m * .155 * Math.cos(y), z = -m * .155 * Math.sin(y); const dx = x - r.x, dz = z - r.z, L = hyp(dx, dz); const nx = Math.sin(y), nz = Math.cos(y), d = (dx * nx + dz * nz) / L, tq = z * nx * d - x * nz * d, q = tq * Math.sign(e || 1); x -= Math.sign(d) * nx * .07; z -= Math.sign(d) * nz * .07; if (q > bq) { bq = q; best = [x, .80, z, 30] } }
    return best;
  }
  solve(r) {
    const [x, y, z, p0] = this.target(r), dx = x - r.x + .10 * Math.cos(r.h), dz = z - r.z - .10 * Math.sin(r.h), d = Math.max(.2, hyp(dx, dz) - .12), dh = y - TURRET_Y; let p = p0 * PI / 180;
    if (r.aim === 'fort' && d < 1.9) p = 66 * PI / 180; while (d * Math.tan(p) - dh < .12 * d && p < 1.4) p += .05;
    return { yaw: wrap(Math.atan2(-dz, dx) - r.h), pitch: p, v: Math.sqrt(9.81 * d * d / (2 * Math.cos(p) ** 2 * (d * Math.tan(p) - dh))), d };
  }
  muzzle(r) { const a = r.h + r.turret, x = r.x - .10 * Math.cos(r.h), z = r.z + .10 * Math.sin(r.h); return { x: x + .12 * Math.cos(a), y: TURRET_Y, z: z - .12 * Math.sin(a), a } }
  shoot(r) {
    if (!this.running || this.phase === 'auto' || r.cool > 0 || !r.ammo) return false; if (r.lock && Math.abs(wrap(r.sol.yaw - r.turret)) > .03) return false;
    const b = this.balls.find(b => b.st === 'rob' && b.rob === r); if (!b) return false; r.ammo--; r.cool = .24; this.stat[r.s].shot++;
    const m = this.muzzle(r), g = () => (Math.random() + Math.random() - 1), v = (r.lock ? r.sol.v : r.power) * (1 + g() * r.err), p = r.lock ? r.sol.pitch : r.pitch * PI / 180, a = m.a + g() * r.err * 1.6, c = v * Math.cos(p);
    this.live(b, m.x, m.y, m.z, c * Math.cos(a), v * Math.sin(p), -c * Math.sin(a), r.s); b.rob = null; this.say('shot', { r }); return true;
  }
  drive(r, vx, vz, w) { r.cmd.vx = vx; r.cmd.vz = vz; r.cmd.w = w }
  penalty(s, txt) { const p = this.pen[s], v = p.length ? 120 : 20; p.push({ v, txt }); this.say('pen', { s, txt: `${txt} −${v}` }) }
  robotTick(r) {
    const b = r.b, q = b.quaternion; r.h = 2 * Math.atan2(q.y, q.w); r.x = b.position.x; r.z = b.position.z; r.cool -= DT; const live = this.running && !r.off;
    if (!live) { this.drive(r, 0, 0, 0) } else if (!r.human || this.phase === 'auto') this.think(r);
    r.auto = !r.human || this.phase === 'auto' || this.cfg.assist; r.lock = !r.human || this.cfg.lock;   // auto: เสายก, lock: ล็อกเป้ายิง
    const cap = r.tow ? .55 : 1.25, L = hyp(r.cmd.vx, r.cmd.vz) || 1, k = Math.min(1, cap / L), a = 8 * DT, dvx = r.cmd.vx * k - b.velocity.x, dvz = r.cmd.vz * k - b.velocity.z, dl = hyp(dvx, dvz) || 1, m = Math.min(1, a / dl);
    b.velocity.x += dvx * m; b.velocity.z += dvz * m; b.angularVelocity.y += clamp(clamp(r.cmd.w, -3.2, 3.2) * (r.tow ? .4 : 1) - b.angularVelocity.y, -.3, .3);
    // เสายก: เลือกความสูงให้เองตามสิ่งที่อยู่ตรงหน้า
    r.near = live ? this.find(r) : null; r.manualLift -= DT;
    if (live && r.auto && r.manualLift <= 0) { const c = r.near || this.find(r, true); r.want = c ? c.y : r.held ? Math.max(.2, r.held.hh + .03) : .12; if (!c && !r.held && r.intake && this.balls.some(o => { if (o.st !== 'dock' || o.p.y < .2) return false; const [f, l] = this.loc(r, o.p.x, o.p.z); return f > 0 && f < .5 && Math.abs(l) < .25 }) && !this.balls.some(o => { if (o.st !== 'dock' || o.p.y > .2) return false; const [f, l] = this.loc(r, o.p.x, o.p.z); return f > 0 && f < .33 && Math.abs(l) < .25 })) r.want = .30 }
    if (r.pend > 0) { r.pend -= DT; if (r.near && Math.abs(r.near.y - r.lift) < .05) this.grip(r) }
    r.lockZ = (r.lockZ || 0) - DT; if (r.lockZ <= 0) r.lift += clamp(clamp(r.want, r.held ? r.held.hh : .07, r.max) - r.lift, -1.1 * DT, 1.1 * DT);
    const top = Math.max(.6, r.lift + .08); b.shapeOffsets[2].y = r.lift; b.shapeOffsets[3].y = top - .25; b.aabbNeedsUpdate = true;
    // ป้อมปืน
    r.sol = this.solve(r); const ty = r.lock ? r.sol.yaw : 0; r.turret = wrap(r.turret + clamp(wrap(ty - r.turret), -6 * DT, 6 * DT));
    // ลูกกลิ้งเก็บบอล
    r.suck -= DT; if (live && r.intake && r.ammo < CAP && r.suck <= 0) for (const o of this.balls) { if (!(o.st === 'dock' || (o.st === 'live' && (o.t > .5 || !o.by)))) continue; const p = o.p; if (Math.abs(p.x - r.x) > .45 || Math.abs(p.z - r.z) > .45) continue; const [f, l] = this.loc(r, p.x, p.z); if (f > .05 && f < .33 && Math.abs(l) < .25 && (p.y < .125 || (Math.abs(p.y - r.lift) < .06 && !r.held))) { this.dead(o, 'rob'); o.rob = r; r.ammo++; r.suck = .11; this.say('suck', { r }); break } }
    if (r.held) { const it = r.held, [x, z] = this.pt(r, REACH); it.g = Math.min(1, (it.from[3] += DT * 6)); const e = it.g; it.p.set(it.from[0] + (x - it.from[0]) * e, it.from[1] + (r.lift - it.from[1]) * e, it.from[2] + (z - it.from[2]) * e); it.yaw = r.h }
    if (r.tow) { const f = this.fort[r.s], [x, z] = this.pt(r, ...r.tow.l), e = wrap(r.h + r.tow.dh - f.yaw); if (!live || hyp(x - f.x, z - f.z) > .15) r.tow = null; else { f.b.velocity.x = b.velocity.x + (x - f.x) * 14; f.b.velocity.z = b.velocity.z + (z - f.z) * 14; f.b.angularVelocity.y = e * 14 } }
    // R24 ห้ามสัมผัสเครื่องหมาย X
    r.xcd = (r.xcd || 0) - DT; if (live && r.lift > .6 && r.xcd <= 0) { const [x, z] = this.pt(r, r.held ? .23 : .19); if (hyp(x, z) < .235 && r.lift < 1.0) { r.xcd = 4; this.penalty(r.s, 'R24 แตะเครื่องหมาย X'); this.xb.quaternion.set(0, 0, 0, 1); this.xb.angularVelocity.setZero() } }
  }
  /* ---------- วงรอบหลัก ---------- */
  tick() {
    this.t += DT; if (this.phase !== 'practice' && this.phase !== 'done') { this.left -= DT; if (this.left <= 0) this.next() }
    for (const r of this.robots) this.robotTick(r);
    this.w.step(DT); this.syncFort();
    for (const it of this.items) {
      if (it.st === 'free') { it.p.copy(it.b.position); if (Math.abs(it.p.x) > 2.45 || Math.abs(it.p.z) > 1.62 || it.p.y < -.2) { this.take(it); it.st = 'gone' } }
      else if (it.st === 'anim') { const a = it.a, k = a.k; a.t += DT / (k.fix ? .48 : .32); const e = Math.min(1, a.t), xz = Math.min(1, e * (k.fix ? 3 : 1.6)), yy = k.fix ? Math.max(0, (e - .35) / .65) ** 2 : k.pin ? Math.max(0, (e - .35) / .65) : e; it.p.set(a.from[0] + (k.x - a.from[0]) * xz, a.from[1] + (k.y - a.from[1]) * yy, a.from[2] + (k.z - a.from[2]) * xz); it.yaw = a.yaw0 + wrap(Math.round(a.yaw0 / (PI / 2)) * PI / 2 - a.yaw0) * xz; if (e >= 1) { if (k.fix) { it.st = 'fixed'; it.post = k.fix } else { this.free(it, k.x, k.y, k.z, it.yaw); if (k.pin) it.done = 1 } } }
    }
    for (const b of this.balls) if (b.st === 'in' || b.st === 'live') this.net(b);
    for (const b of this.balls) if (b.st === 'in') { if (b.p.y < D.fortTop || !this.inFort(b, b.fort, .335)) this.leave(b) } else if (b.st === 'live') {
      b.t += DT; const p = b.p; if (b.by && b.t > .3) b.b.shapes[0].collisionFilterMask = ~G.GRIP; b.b.linearDamping = p.y < .05 ? .45 : .01;
      if (Math.abs(p.x) > 2.42 || Math.abs(p.z) > 1.62) { b.out += DT; if (b.out > 1.5) this.dead(b, 'gone'); continue }
      if (p.y > D.fortTop && p.y < D.fortRim - .02 && b.b.velocity.y < 2) for (const s of [-1, 1]) if (this.inFort(b, this.fort[s], .275)) { b.in = (b.in || 0) + DT; if (b.in > .22 || p.y < D.fortTop + .06) this.enter(b, this.fort[s]) }
    }
    this.sc = (this.sc || 0) - DT; if (this.sc <= 0) { this.sc = .2; this.scores = this.score() }
  }
  setPhase(p) { this.phase = p; this.left = PHASES[p] || 0; for (const r of this.robots) { r.gen = null; r.tow = null; r.pend = 0 } this.say('phase', { p }) }
  next() {
    const p = this.phase, order = ['ready', 'auto', 'exchange', 'pre1', 'manual', 'modify', 'pre2', 'final', 'settle', 'done'];
    if (p === 'auto') this.exchange();
    if (p === 'manual') for (const r of this.robots) { r.ok = Math.abs(r.x - r.home.x) < .48 && Math.abs(r.z - r.home.z) < .48; if (!r.ok && r.human) this.say('info', { txt: 'หุ่นไม่ได้อยู่ในพื้นที่เริ่มต้น (R34) — ปรับแต่งไม่ได้' }) }
    if (p === 'modify') this.modify();
    const n = order[order.indexOf(p) + 1]; this.setPhase(n); if (n === 'done') this.scores = this.score();
  }
  exchange() {
    this.exch = []; for (const s of [-1, 1]) for (const t of [-1, 1]) { const c = this.items.filter(i => this.inEx(i, s, t)); if (c.length === 1) { const it = c[0]; this.take(it); it.st = 'gone'; const g = this.gates.find(g => g.s === s && g.t === t); this.fill(g, it.val); this.exch.push({ s, val: it.val }); this.say('score', { s, txt: `แลกโบนัส +${it.val} ลูก` }) } }
  }
  modify() { for (const r of this.robots) if (r.ok) { r.mod = true; r.max = LIFT_HI; if (r.held) this.grip(r); if (!r.held) { r.b.position.set(r.home.x, 0, r.home.z); r.b.quaternion.setFromEuler(0, r.home.h, 0); r.b.velocity.setZero(); r.b.angularVelocity.setZero() } } }
  skip() { if (['modify', 'exchange', 'pre1', 'pre2', 'ready'].includes(this.phase)) this.left = 0 }
  score() {
    const o = {}, xf = this.xFace();
    for (const s of [-1, 1]) {
      const m = { ball: 0, letter: 0, make: 0, pin: 0, cone: 0, x: 0, flag: 0, pen: 0 }, slot = {};
      m.ball = this.balls.filter(b => b.st === 'in' && b.fort.s === -s).length * 10;
      for (const i of this.items) if (i.own === s || i.kind === 'cone') {
        const k = this.inSlot(i); if (k >= 0) { m.letter += 30; slot[k] = i.ch }
        if (i.kind === 'pin' && i.st === 'free') { const p = i.p, up = i.b.quaternion.vmult(V(0, 1, 0)).y > .96, on = p.x * s > D.pinX - .04 && Math.abs(p.z) < D.pinHalf + .05 && p.y > D.pinY; if (on) m.pin += up ? 30 : 20; else if (p.y < .3 && p.x * s > .05) m.pin += 10 }
        if (i.kind === 'cone' && i.st === 'fixed' && Math.sign(i.p.x) === s) m.cone += 30;
        if (i.kind === 'flag') m.flag += 50;
      }
      for (const t of [0, 4]) if ([0, 1, 2, 3].every(i => slot[t + i] === WORD[i])) m.make += 50;
      if (xf === s) m.x = 30; m.pen = -this.pen[s].reduce((a, p) => a + p.v, 0); m.total = Object.values(m).reduce((a, b) => a + b, 0); o[s] = m;
    }
    return o;
  }
  /* ---------- บอต: หาเส้นทาง A* และลำดับงาน ---------- */
  path(r, gx, gz) {
    const S = .08, N = 28, M = 38, s = r.s, X = i => s * (.1 + (i + .5) * S), Z = j => -1.5 + (j + .5) * 3 / M, I = x => clamp(Math.floor((x * s - .1) / S), 0, N - 1), J = z => clamp(Math.floor((z + 1.5) / (3 / M)), 0, M - 1);
    const f = this.fort[s], mate = this.robots.find(o => o !== r && o.s === s), cost = new Float32Array(N * M);
    for (let i = 0; i < N; i++)for (let j = 0; j < M; j++) { const ax = X(i) * s, z = Z(j), az = Math.abs(z); let c = 1; if (ax > 2.04 || az > 1.24 || ax < .375 || (ax > 1.82 && az < .72)) c = 25; const cs = Math.cos(f.yaw), sn = Math.sin(f.yaw), dx = X(i) - f.x, dz = z - f.z, lx = Math.abs(dx * cs - dz * sn), lz = Math.abs(dx * sn + dz * cs); if (lx < .59 && lz < .59) c = Math.max(c, r.tow ? 1 : 30); if (mate && hyp(X(i) - mate.x, z - mate.z) < .52) c += 12; cost[i * M + j] = c }
    const st = I(r.x) * M + J(r.z), en = I(gx) * M + J(gz), g = new Float32Array(N * M).fill(1e9), from = new Int16Array(N * M).fill(-1), open = [st]; g[st] = 0; const H = k => hyp(Math.floor(k / M) - Math.floor(en / M), k % M - en % M), F = new Float32Array(N * M);
    while (open.length) { let bi = 0; for (let k = 1; k < open.length; k++) if (F[open[k]] < F[open[bi]]) bi = k; const c = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (c === en) break; const ci = Math.floor(c / M), cj = c % M; for (let a = -1; a < 2; a++)for (let b = -1; b < 2; b++) { const i = ci + a, j = cj + b; if ((!a && !b) || i < 0 || j < 0 || i >= N || j >= M) continue; const k = i * M + j, ng = g[c] + (a && b ? 1.414 : 1) * cost[k]; if (ng < g[k] - 1e-4) { g[k] = ng; F[k] = ng + H(k); from[k] = c; if (!open.includes(k)) open.push(k) } } }
    const out = []; for (let k = en; k >= 0 && k !== st; k = from[k]) out.push([X(Math.floor(k / M)), Z(k % M)]); return out.reverse();
  }
  think(r) {
    if (r.human && this.phase !== 'auto') return; if (!r.gen) r.gen = this.brain(r); this.drive(r, 0, 0, 0); if (r.gen.next().done) r.gen = this.phase === 'auto' ? (function* () { while (1) yield })() : null;
  }
  *wait(t) { for (let a = 0; a < t; a += DT) yield }
  *go(r, x, z, h, max = 7, tol = .05) {
    let P = null, pt = 0;
    for (let t = 0; t < max; t += DT) {
      const d = hyp(x - r.x, z - r.z), e = wrap(h - r.h); if (d < tol && Math.abs(e) < .05) return true;
      if ((pt -= DT) <= 0) { P = d > .3 ? this.path(r, x, z) : null; pt = .35 } let tx = x, tz = z; if (P && P.length > 4) [tx, tz] = P[3];
      const L = hyp(tx - r.x, tz - r.z) || 1, v = Math.min(1.2, d * 4 + .04) * r.k; this.drive(r, (tx - r.x) / L * v, (tz - r.z) / L * v, clamp(e * 5, -3, 3)); yield;
    } return false;
  }
  *straight(r, x, z, h, v = .5, max = 2.2) { let still = 0; for (let t = 0; t < max; t += DT) { const d = hyp(x - r.x, z - r.z), e = wrap(h - r.h); if (d < .012) return true; if (t > .3 && hyp(r.b.velocity.x, r.b.velocity.z) < .02) { if ((still += DT) > .25) return d < .08 } else still = 0; const s = Math.min(v, d * 5 + .02); this.drive(r, (x - r.x) / d * s, (z - r.z) / d * s, clamp(e * 6, -3, 3)); yield } return false }
  *dock(r, x, z, h, off = .3) { const c = Math.cos(h), n = -Math.sin(h); if (!(yield* this.go(r, x - c * off, z - n * off, h))) return false; return yield* this.straight(r, x, z, h) }
  *back(r, d = .28) { yield* this.straight(r, r.x - Math.cos(r.h) * d, r.z + Math.sin(r.h) * d, r.h, .8, 1) }
  *act(r, max = 1.6) { const had = r.held, fl = r.flag; for (let t = 0; t < max; t += DT) { if (r.near) this.grip(r); if (r.held !== had || r.flag !== fl) { yield* this.wait(.35); return true } yield } return false }
  poseFor(r, it) {
    const s = r.s, p = it.p, tc = s < 0 ? 0 : PI;
    if (it.st === 'fort') { const f = it.fort, c = Math.cos(f.yaw), n = Math.sin(f.yaw), [lx, , lz] = it.l, u = Math.abs(lx) > Math.abs(lz) ? [Math.sign(lx), 0] : [0, Math.sign(lz)], q = .425, ax = u[0] * q + (u[0] ? 0 : lx), az = u[1] * q + (u[1] ? 0 : lz), x = f.x + ax * c + az * n, z = f.z - ax * n + az * c, wx = u[0] * c + u[1] * n, wz = -u[0] * n + u[1] * c; if (Math.abs(x) > 1.84 || Math.abs(x) < .36 || Math.abs(z) > 1.24) return null; return [x, z, Math.atan2(wz, -wx)] }
    if (p.y > .7) return [p.x, Math.sign(p.z) * 1.07, -Math.sign(p.z) * PI / 2];
    if (Math.abs(p.x) < .15 && p.y > .2) return [s * .2, clamp(p.z, -1.045, 1.045), tc];
    const a = Math.atan2(-(p.z - r.z), p.x - r.x); return [p.x - .17 * Math.cos(a), p.z + .17 * Math.sin(a), a];
  }
  *fetch(r, it) { const o = this.poseFor(r, it); if (!o) return false; it.res = r; const ok = yield* this.dock(r, ...o); let g = false; if (ok && !r.held && this.usable(r, it)) g = yield* this.act(r); it.res = null; if (hyp(r.x - o[0], r.z - o[1]) < .2) yield* this.back(r); return g && !!r.held }
  *put(r, x, z, h) { if (!(yield* this.dock(r, x, z, h))) { yield* this.drop(r); return false } const g = yield* this.act(r); yield* this.back(r); if (!g) yield* this.drop(r); return g }
  *drop(r) { for (let i = 0; i < 4 && r.held; i++) { if (!r.near) this.grip(r); if (r.held) yield* this.back(r, .2) } }
  open(it, r) { return this.usable(r, it) && (!it.res || it.res === r) }
  *towOut(r) { const s = r.s, f = this.fort[s], h = s < 0 ? PI : 0; if (Math.abs(f.x) < 1.35) return true; if (!(yield* this.dock(r, f.x - s * .425, f.z, wrap(h + Math.round(f.yaw / (PI / 2)) * 0), .2))) return false; if (!this.towGrab(r)) return false; yield* this.straight(r, s * .69, 0, h, .5, 3); r.tow = null; yield; return true }
  *tBonus(r) {
    const c = this.items.filter(i => i.kind === 'bonus' && this.open(i, r) && Math.abs(i.p.x) < .15).sort((a, b) => (b.val + (b.p.z * r.t > 0 ? 20 : 0)) - (a.val + (a.p.z * r.t > 0 ? 20 : 0)))[0]; if (!c) return false; if (!(yield* this.fetch(r, c))) return false;
    const mate = this.robots.find(o => o !== r && o.s === r.s), t = [r.t, -r.t].find(t => !this.items.some(j => this.inEx(j, r.s, t)) && !(t !== r.t && mate && mate.held && mate.held.kind === 'bonus')); if (!t) { yield* this.drop(r); return false } return yield* this.put(r, r.s * D.exch.x, t * 1.11, -t * PI / 2);
  }
  *tBalls(r, n) {
    for (let k = 0; k < 4 && r.ammo < n; k++) {
      const d = this.balls.filter(b => b.st === 'dock'), fl = this.balls.filter(b => b.st === 'live' && b.p.y < .06 && b.b.velocity.length() < 1.2 && b.p.x * r.s > .3 && b.p.x * r.s < 2.2 && Math.abs(b.p.z) < 1.42 && !(Math.abs(b.p.x) > 1.95 && Math.abs(b.p.z) < .72) && hyp(b.p.x - this.fort[r.s].x, b.p.z - this.fort[r.s].z) > .5);
      if (d.length < 4 && fl.length < 3 && this.phase !== 'auto' && this.gate(r.s, r.t)) { yield* this.wait(1.3); continue }
      if (fl.length > 2 || (!d.length && fl.length)) { const b = fl.sort((a, c) => hyp(a.p.x - r.x, a.p.z - r.z) - hyp(c.p.x - r.x, c.p.z - r.z))[0], a = Math.atan2(-(b.p.z - r.z), b.p.x - r.x); yield* this.go(r, b.p.x - .16 * Math.cos(a), b.p.z + .16 * Math.sin(a), a, 2.5, .07); yield* this.wait(.1) }
      else if (d.length) { const mt = this.robots.find(o => o !== r && o.s === r.s), z = d.filter(b => b.p.z * r.t > -.05).length ? r.t * .236 : -r.t * .236; if (mt && Math.abs(mt.x) < .6 && Math.abs(mt.z - z) < .4) { yield* this.go(r, r.s * .8, r.t * .7, r.s < 0 ? 0 : PI, 1.5, .1); continue } if (!(yield* this.dock(r, r.s * .213, z, r.s < 0 ? 0 : PI, .25))) continue; const n0 = r.ammo; yield* this.wait(1.0); if (r.ammo < CAP) yield* this.wait(1.1); yield* this.back(r, .25); if (r.ammo === n0) k++ }
      else if (this.phase !== 'auto' && this.gate(r.s, r.t)) yield* this.wait(1.2); else return r.ammo > 0;
    } return r.ammo > 0;
  }
  *tShoot(r) { if (r.ammo < 4) yield* this.tBalls(r, 7); if (!r.ammo) return false; r.aim = 'fort'; yield* this.go(r, r.s * .72, r.t * .78, r.s < 0 ? 0 : PI, 4, .12); for (let t = 0; t < 6 && r.ammo; t += DT) { this.shoot(r); yield } return true }
  *tX(r) { if (this.xFace() === r.s) return true; if (r.ammo < 3) yield* this.tBalls(r, 4); r.aim = 'x'; yield* this.go(r, r.s * .85, r.t * .95, r.s < 0 ? 0 : PI, 4, .12); let c = 0; for (let t = 0; t < 7 && r.ammo && this.xFace() !== r.s; t += DT) { if ((c -= DT) <= 0 && this.shoot(r)) c = .75; yield } yield* this.wait(.4); r.aim = 'fort'; return this.xFace() === r.s }
  *tLetters(r, t = r.t) {
    const s = r.s, busy = i => this.items.some(j => j.own === s && this.inSlot(j) === i + (t > 0 ? 4 : 0));
    for (const i of [3, 2, 1, 0]) { if (busy(i)) continue; const pick = () => this.items.filter(j => j.kind === 'letter' && j.ch === WORD[i] && this.open(j, r) && this.inSlot(j) < 0).map(j => [j, this.poseFor(r, j)]).filter(a => a[1]).sort((a, b) => hyp(a[1][0] - r.x, a[1][1] - r.z) - hyp(b[1][0] - r.x, b[1][1] - r.z))[0]; let c = pick(); if (!c) { yield* this.towOut(r); c = pick() } if (!c || !(yield* this.fetch(r, c[0]))) { yield* this.wait(.2); continue } yield* this.put(r, s * .3, t * Math.min(1.045, D.slotZ[i]), s < 0 ? 0 : PI) }
    return true;
  }
  *tCones(r) { const s = r.s, c = this.items.filter(i => i.kind === 'cone' && i.st === 'free' && this.open(i, r) && i.p.x * s > -.2).sort((a, b) => hyp(a.p.x - r.x, a.p.z - r.z) - hyp(b.p.x - r.x, b.p.z - r.z))[0]; if (!c || !(yield* this.fetch(r, c))) return false; return yield* this.put(r, s * (D.postX - .17), r.t * D.postZ, s < 0 ? PI : 0) }
  *tPins(r) { const s = r.s; if (r.max < .95) return false; const c = this.items.filter(i => i.kind === 'pin' && i.own === s && i.p.y > .7 && this.open(i, r)).sort((a, b) => hyp(a.p.x - r.x, a.p.z - r.z) - hyp(b.p.x - r.x, b.p.z - r.z))[0]; if (!c) return false; if (Math.abs(this.fort[s].x) > 1.35) yield* this.towOut(r); if (!(yield* this.fetch(r, c))) return false; return yield* this.put(r, s * 1.995, r.t * .24, s < 0 ? PI : 0) }
  *tFlag(r) { if (!r.flag || !r.mod) return false; const s = r.s; if (Math.abs(this.fort[s].x) > 1.35) yield* this.towOut(r); const t = this.rodUsed(s, r.t) ? -r.t : r.t; if (!(yield* this.dock(r, s * 1.995, t * D.rodZ, s < 0 ? PI : 0))) return false; const g = yield* this.act(r); yield* this.back(r); return g }
  *brain(r) {
    const T = { bonus: () => this.tBonus(r), x: () => this.tX(r), shoot: () => this.tShoot(r), balls: () => this.tBalls(r, CAP), cones: () => this.tCones(r), letters: () => this.tLetters(r), pins: () => this.tPins(r), flag: () => this.tFlag(r) };
    if (this.phase === 'auto') { yield* this.wait(.3); const p = r.human ? this.cfg.prog : r.n ? ['bonus', 'balls', 'letters'] : ['bonus', 'letters', 'balls']; for (const k of p) if (TASKS[k]) yield* T[k](); yield* this.straight(r, r.x - r.s * -.1, r.z, r.h, .4, .5); return }
    const plan = this.phase === 'final' ? (r.n ? ['flag', 'pins', 'pins', 'x', 'cones', 'shoot'] : ['flag', 'x', 'pins', 'letters', 'shoot', 'x']) : r.n ? ['shoot', 'cones', 'shoot', 'x', 'cones', 'letters'] : ['letters', 'x', 'shoot', 'letters', 'cones'];
    if (r.held) yield* this.drop(r);
    for (let i = 0; ; i++) {
      const g = T[plan[i % plan.length]](), wasHome = this.phase === 'manual';
      while (true) { if (wasHome && this.phase === 'manual' && this.left < 9) { r.tow = null; if (r.held) yield* this.drop(r); yield* this.go(r, r.home.x, r.home.z, r.home.h, 9, .06); while (this.phase === 'manual' && !r.human) yield; return } if (g.next().done) break; yield } yield;
    }
  }
}
