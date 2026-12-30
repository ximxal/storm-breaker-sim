// หุ่นแบบ 3 — กลไกทั้งหมดของหุ่นตัวนี้อยู่ไฟล์เดียว (sim.js เรียกใช้เมื่อ r.mega)
// พิกัดหุ่น [หน้า, สูง, ขวา] หน่วยเมตร ทั้งคันรวมทุกชิ้นที่ยื่นสุดอยู่ในกรอบ 497 x 497 มม. ตลอดเวลา ไม่มีชิ้นไหนกางออกเพิ่ม
//   หน้า  .079…f.2485  ลูกกลิ้งยางเต็มหน้ากว้างสองชั้นบนรางตั้งข้างตัว: ชั้นล่าง A แบ่งสามท่อนลอยขึ้นลงแยกกัน (บล็อกกับกรวยสูงไม่เท่ากันก็แตะครบสามชิ้น) ชั้นบน B ยาวตลอด
//   กลาง -.1145….079   รางบอลหกเลน (หลังแผงหน้า) กับตู้บล็อกสี่ช่อง M A K E ช่องละสองก้อน ชั้นล่างสุดเป็นทางผ่าน
//   บน    ถังบอลเตี้ยกับลูกกลิ้งยิงเต็มหน้ากว้าง ทุกอย่างหน้าคานหอกลางสูงไม่เกิน 545 มม. จึงมุดชิดหอได้จนลูกกลิ้งถึงแถวไกลสุด
//   หลัง  -.2485…-.1275 หัวดูดกรวยสองหัวบนเสาเลื่อน เสียบลงเสาทีละใบต่อกัน
import * as C from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js';
import { D, CARDS, CARD_Z } from './field.js';
const DT = 1 / 120, PI = Math.PI, hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), WORD = 'MAKE';
const V = (x, y, z) => new C.Vec3(x, y, z), XAX = V(1, 0, 0), YAX = V(0, 1, 0), I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const HB = .0599, HC = { cone: .085 };   // ครึ่งความกว้างบล็อก/ฐานกรวย, ครึ่งความสูงกรวย
// พ่นบล็อก: VF, VFA = ความเร็วและอัตราเร่งตอนพ่นข้ามโต๊ะไปฝั่งตรงข้าม (บล็อกลอดช่องแล้วไถลต่อจนแรงเสียดทานหยุด), VP = แบบ 3 พ่นออกพื้นหน้าหุ่น
export const VF = 3.4, VFA = 46, VP = 1.8;
export const MG = {
  F: .079, W: .2485, back: -.2485, rear: -.1275,            // ผิวแผงหน้า ครึ่งความกว้าง ปลายหลังสุด ผิวหลังตัวถัง
  R: .045, ax: .2035, seg: [[-.2325, -.080], [-.0775, .0775], [.080, .2325]], gap: .0905,   // ลูกกลิ้ง: รัศมีใบยาง แกน ช่วงสามท่อน ระยะห่างน้อยสุดของชั้น A กับ B
  arm: [.2365, .2485], VL: 1.8, touch: .033,                 // แขนข้าง ความเร็วยก แกนลูกกลิ้งอยู่เหนือหลังของเท่านี้จึงแตะ
  lane: [-.195, -.117, -.039, .039, .117, .195], lf: .0435, belt: 2.6, top: .4595, low: .215,   // หกเลนของรางบอล ความเร็วสายพาน ความสูงปลายราง
  ch: [-.18, -.06, .06, .18], fm: -.0533, Y: [.1175, .2400, .3625], lim: .1815, f0: .1397,       // ช่อง M A K E, แนวกลางตู้, ชั้นทางผ่าน/ชั้น 1/ชั้น 2, บล็อกแนบแผงหน้า
  hop: [-.1245, .0785, .4245, .2385], cap: 44, full: 22, roof: .545,    // ถังบอล [หลัง, หน้า, พื้น, ครึ่งกว้าง], full = เต็มถังตอนฝาตาข่ายถูกคานหอกดไว้ เกินนี้พักในราง
  mz: .4815, mf: .080, wheel: [.035, .5195, .024],           // ปากลำ (สูง, หน้า) และลูกกลิ้งยิง (หน้า, สูง, รัศมี)
  cf: -.188, cd: .0675, cx: .0870, carry: .503, tip: .085,   // หัวดูดกรวย: แนวกลาง ครึ่งระยะสองหัว ระยะเลื่อนข้าง ความสูงกลางกรวยตอนถือ
  foot: [[.045, -.230], [.045, .230], [-.205, -.2325], [-.205, .2325]], wr: .026,
  max: { tower: [.150, .350], fort: [.080, .318], travel: [.400, .4985], table: .468, block: .153, ball: .100 }
};
/* ขายกหุ่นข้ามโต๊ะกลาง (ติดตอนปรับแต่งหุ่น): ขาหลังเป็นเสาอะลูมิเนียม 19×20 มม. สองข้าง มอเตอร์ตัวเดียวขับเฟืองสะพาน, ขาหน้า = ลิฟต์ลูกกลิ้งชั้นล่างที่มีอยู่แล้ว ต่อรางเหล็กให้ยืดเลยพื้นตัวหุ่นลงไปได้
   ลำดับ: ลูกกลิ้งกดหลังโต๊ะ + ขาหลังยันพื้น ยกทั้งคัน → กลิ้งเข้าโต๊ะจนล้อหน้าเหยียบโต๊ะ → ลูกกลิ้งข้ามไปลงพื้นอีกฝั่ง → พับขาหลัง กลิ้งต่อบนล้อ → ขาหลังลงพื้นฝั่งโน้น → ลดตัวลง   ทุกจังหวะมีที่รับน้ำหนักคร่อมจุดศูนย์ถ่วง */
export const LG = {
  f: -.166, t: .0095, l: .2322, w: .0100, top: .40, idle: [-.100, .190, .018],   // ขาหลัง: แนวหน้า-หลัง ครึ่งหนา แนวข้าง ครึ่งกว้าง ปลายบน; ล้ออิสระใต้ท้อง [หน้า-หลัง, ข้าง, รัศมี]
  bar: [.0725, .0790, .2355, .2403, .031, .470], H: .260, x0: -.1915, ht: .3025, hg: .0435, b: .4985,     // รางเหล็กของลิฟต์ลูกกลิ้ง; H = ยกสูง (หลังโต๊ะ 259 มม.), ht/hg = แกนลูกกลิ้งตอนกดโต๊ะ/กดพื้น
  z: [.580, .900], com: -.030,
  path: [[1.8, 'y', .260], [.7, 'x', -.120], [.12, 'a', .315], [1.0, 'x', .0455], [1.2, 'a', .0435], [.9, 'e', 0], [1.2, 'x', .292], [.9, 'e', .260], [.5, 'x', .368], [1.8, 'y', 0]]
};
export const crossEnd = LG.path.reduce((a, p) => a + p[0], 0);
export function crossAt(T) {   // ท่าของหุ่นที่เวลา T: x = ระยะเลยกลางโต๊ะตามทิศที่ข้าม, y = ตัวหุ่นสูงขึ้น, a = แกนลูกกลิ้งล่างเหนือพื้นสนาม, e = ขาหลังยืด
  const q = { x: LG.x0, y: 0, a: LG.ht, e: 0, i: 0 }; for (const [i, [d, k, v]] of LG.path.entries()) { const u = Math.min(1, T / d), s = u * u * (3 - 2 * u); q.i = i; q[k] += (v - q[k]) * s; if (k === 'y') q.e = q.y; if (T <= d) break; T -= d } return q;
}
const { F, ax, R } = MG, isB = i => i.kind === 'letter' || i.kind === 'bonus', RB = D.ball;
export const megaNew = () => ({ a: [.4, .4, .4], b: .4985, spin: 0, door: 0, st: [[], [], [], []], rel: null, c: 0, df: 0, cup: [0, 1].map(k => ({ k, y: MG.carry + MG.tip, it: null, s: 'idle', j: null })), ins: null, pin: null, man: 0, mh: null, flow: 0, fire: 0, back: 0, mode: '', X: null, leg: 0 });
const yawQ = a => { const q = new C.Quaternion(); q.setFromAxisAngle(YAX, a); return q };
// ท่าเหลี่ยมตรงที่ใกล้ที่สุดของลูกบาศก์
function snapQ(q) {
  const ax3 = v => { const m = [v.x, v.y, v.z]; let i = 0; for (let k = 1; k < 3; k++) if (Math.abs(m[k]) > Math.abs(m[i])) i = k; return i }, a = q.vmult(XAX), i = ax3(a), X = [0, 0, 0]; X[i] = Math.sign([a.x, a.y, a.z][i]);
  const b = q.vmult(YAX), B = [b.x, b.y, b.z]; B[i] = 0; let j = (i + 1) % 3; for (let k = 0; k < 3; k++) if (k !== i && Math.abs(B[k]) > Math.abs(B[j])) j = k; const Y = [0, 0, 0]; Y[j] = Math.sign(B[j]) || 1; const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
  const m = [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]], t = m[0] + m[4] + m[8], o = new C.Quaternion(); if (t > 0) { const s = Math.sqrt(t + 1) * 2; o.set((m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4) } else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; o.set(s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s) } else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; o.set((m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s) } else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; o.set((m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s) }
  o.normalize(); return o;
}
const turnTo = (it, T, k) => { const o = new C.Quaternion(); it.R.slerp(T, 1 - Math.exp(-DT * k), o); it.R.copy(o); it.R.normalize() };
/* ---------- รูปทรง ---------- */
// กล่องชนของ cannon: ลำดับคงที่ ชิ้นที่ขยับได้อยู่ใน r.mi
export function megaBody(S, b, G) {
  const all = G.WALL | G.STR | G.PROP | G.BALL | G.ROB | G.FORT, hard = G.WALL | G.STR | G.FORT | G.ROB, W = MG.W, add = (f0, f1, h0, h1, l0, l1, k) => { b.addShape(S.shape(new C.Box(V((f1 - f0) / 2, (h1 - h0) / 2, (l1 - l0) / 2)), G.ROB, k), V((f0 + f1) / 2, (h0 + h1) / 2, (l0 + l1) / 2)); return b.shapes.length - 1 };
  add(MG.rear, F, .046, MG.roof, -W, W, all); add(MG.rear, -.090, MG.roof, .690, -.168, .168, all); for (const e of [-1, 1]) add(MG.back, MG.rear, .004, .075, e < 0 ? -W : .2165, e < 0 ? -.2165 : W, all);
  for (const e of [-1, 1]) add(.017, .073, .001, .053, e < 0 ? -W : .214, e < 0 ? -.214 : W, hard); add(F, W, .10, .30, -W, W, G.WALL | G.ROB); add(MG.back, MG.rear, .08, .30, -W, W, G.WALL | G.ROB);   // ช่องหน้ากับช่องหลังโล่ง แต่หุ่นคันอื่นกับกำแพงเข้ามาไม่ได้
  const mi = { a: MG.seg.map(([p, q]) => add(F, W, .384, .416, p < -.2 ? -W : p, q > .2 ? W : q, hard | G.PROP)), b: add(F, W, .4825, .5145, -W, W, hard | G.PROP), g: add(MG.back + .02, MG.rear, .60, .688, -.105, .105, hard), c: [-1, 1].map(e => add(MG.cf - .058, MG.cf + .058, .42, .588, e * MG.cd - .058, e * MG.cd + .058, 0)) };
  mi.m = add(PG.mast[0], PG.mast[1], .690, PG.mast[3], -PG.mast[2], PG.mast[2], 0); mi.p = [0, 1].map(d => add(PG.back, W, PG.up - PG.low, PG.up + .09, d ? .002 : -PG.w, d ? PG.w : -.002, 0)); mi.e = [-1, 1].map(e => add(LG.f - LG.t, LG.f + LG.t, .003, LG.top, e * LG.l - LG.w, e * LG.l + LG.w, 0)); mi.hard = hard;   // เสาและรางช้อนหมุดซ้าย/ขวา: ยังไม่ชนอะไรจนกว่าจะติดตั้ง
  mi.on = hard | G.PROP | G.BALL; return mi;
}
const mk = (g, f0, f1, h0, h1, l0, l1) => ({ g, c: [(f0 + f1) / 2, (h0 + h1) / 2, (l0 + l1) / 2], h: [(f1 - f0) / 2, (h1 - h0) / 2, (l1 - l0) / 2], A: I3 });
export function megaShell(r) {
  const M = r.mega, W = MG.W, o = [mk(0, MG.rear, F, .046, MG.roof, -W, W), mk(0, MG.rear, -.090, MG.roof, .690, -.168, .168)]; for (const e of [-1, 1]) { o.push(mk(0, MG.back, MG.rear, .004, .075, e < 0 ? -W : .2165, e < 0 ? -.2165 : W), mk(0, .017, .073, .001, .053, e < 0 ? -W : .214, e < 0 ? -.214 : W)) }
  MG.seg.forEach(([p, q], i) => o.push(mk(0, ax - .018, ax + .018, M.a[i] - .018, M.a[i] + .018, p, q))); o.push(mk(0, ax - .018, ax + .018, M.b - .018, M.b + .018, -W, W)); for (const [y] of [[M.a[0]], [M.b]]) for (const e of [-1, 1]) o.push(mk(0, F, ax + .02, y - .014, y + .014, e < 0 ? -W : MG.arm[0], e < 0 ? -MG.arm[0] : W));
  for (const u of M.cup) if (u.s !== 'grab' && !(M.ins && M.ins.u === u)) o.push(mk(0, MG.cf - .03, MG.rear, u.y + .004, u.y + .03, cupL(M, u) - .03, cupL(M, u) + .03)); if (M.pin) { const P = M.pin; o.push(mk(0, PG.mast[0], PG.mast[1], .690, PG.mast[3], -PG.mast[2], PG.mast[2]), ...[0, 1].map(d => mk(0, PG.back + P.e, MG.W + P.e, P.Y[d] - PG.low, P.Y[d] + .09, d ? .002 : -PG.w, d ? PG.w : -.002))); for (const e of [-1, 1]) o.push(mk(0, LG.f - LG.t, LG.f + LG.t, .003 - M.leg, LG.top - M.leg, e * LG.l - LG.w, e * LG.l + LG.w)) } if (r.y) for (const q of o) q.c[1] += r.y; return o;
}
export const megaShellB = r => megaShell(r).map((s, i) => i > 5 ? { ...s, g: 2 } : s);
export const cupL = (M, u) => M.c + (u.k ? 1 : -1) * MG.cd;
/* ---------- ลูกบอล ---------- */
const near = (r, o, N, P, d, hop = 1) => r.load.some(e => { if (e === o || e.at === 'burst' || (!hop && e.at === 'hop')) return false; const a = hyp(N[0] - e.L[0], N[1] - e.L[1], N[2] - e.L[2]); return a < d && a < hyp(P[0] - e.L[0], P[1] - e.L[1], P[2] - e.L[2]) - 1e-7 });
function pullM(S, r, M) {
  if (!r.intake || r.load.length >= MG.cap) { M.flow = 0; return } const u = r.b.velocity, c = Math.cos(r.h), n = Math.sin(r.h); let got = 0;
  for (const o of S.balls) {
    if (o.st !== 'dock' && (o.st !== 'live' || (o.by && o.t < .5))) continue; const p = o.p; if (Math.abs(p.x - r.x) > .42 || Math.abs(p.z - r.z) > .42 || p.y > .46) continue; const [f, l] = S.loc(r, p.x, p.z); if (f < .075 || f > .292 || Math.abs(l) > .241) continue;
    const i = l < -.079 ? 0 : l > .079 ? 2 : 1, H = [M.a[i], M.b], q = H.map(h => p.y < h + .03 && (hyp(f - ax, p.y - h) < R + RB + .006 || (f < ax + .012 && h - p.y < .115))), k = q.indexOf(true); if (k < 0 || (p.y < .2 && M.want)) continue; o.pl = S.t;
    // รางบอลที่ใกล้ที่สุดซึ่งปากรางยังว่าง: ลูกกลิ้งบีบลูกแนบแผงหน้าแล้วสายพานในรางดึงขึ้นต่อทันที
    const P = [f, p.y, l]; if (r.load.length < MG.cap && !near(r, o, P, [9, 9, 9], 2 * RB - .006)) {
      const ln = MG.lane.reduce((a, b) => Math.abs(b - l) < Math.abs(a - l) ? b : a), y = clamp(p.y, .035, .30), low = y < .06, W = low ? [[.118, y], [.1185, .088], [MG.lf, .105]] : y < .2 ? [[.118, y], [MG.lf, Math.max(y, .09)]] : [[.100, .284], [MG.lf, .290]];
      if (o.b && o.st === 'live') o.q.copy(o.b.quaternion); S.dead(o, 'rob'); o.rob = r; o.at = 'lane'; o.L = P; o.i = 0; o.W = [...W, [MG.lf, MG.top]].map(w => [...w, ln]); r.load.push(o); got = 1; continue;
    }
    if (o.st === 'live') { const v = o.b.velocity, e = 1 - Math.exp(-DT * 26), g = f > .122 ? 1.1 : 0; o.b.wakeUp(); v.x += (u.x - g * c - v.x) * e; v.z += (u.z + g * n - v.z) * e }
  }
  if (got) { r.ammo = r.load.length; S.say('suck', { r }) } M.flow = got ? .25 : Math.max(0, M.flow - DT);
}
const netted = r => Math.abs(r.x) < .62 && Math.abs(r.z) < .60;   // ใต้คานหอกลาง ฝาตาข่ายถูกกดลง
function lanes(S, r, M) {
  const A = r.load.filter(o => o.at === 'lane'); if (!A.length) return; for (const o of A) { let s = 0, [x, y, z] = o.L; for (let i = o.i; i < o.W.length; i++) { const w = o.W[i]; s += hyp(w[0] - x, w[1] - y, w[2] - z);[x, y, z] = w } o.left = s } A.sort((a, b) => a.left - b.left); const pack = r.load.filter(o => o.at === 'hop').length >= (netted(r) ? MG.full : MG.cap + 6);
  for (const o of A) {
    let k = MG.belt * DT; while (k > 1e-9 && o.i < o.W.length) { const P = o.L, T = o.W[o.i], d = T.map((v, i) => v - P[i]), n = hyp(...d); if (n < 1e-9) { o.i++; continue } const m = Math.min(1, k / n), N = P.map((v, i) => v + d[i] * m); if (near(r, o, N, P, 2 * RB - .002, pack)) break; S.roll(r, o, N[0] - P[0], N[2] - P[2], P[1] - N[1]); o.L = N; k -= n * m; if (m >= 1) o.i++ }
    if (o.i >= o.W.length) { o.at = 'hop'; o.V = [-1.4, 0, (Math.random() - .5) * .3] }
  }
}
// ถังบอล: กองลูกจริงในกล่องเตี้ย ใต้คานหอฝาตาข่ายกดไว้ไม่ให้สูงเกินคาน
function hopper(S, r) {
  const u = r.b.velocity, X = clamp((u.x - r.pv[0]) / DT, -14, 14), Z = clamp((u.z - r.pv[1]) / DT, -14, 14); r.pv = [u.x, u.z]; const H = r.load.filter(o => o.at === 'hop'); if (!H.length) return;
  const c = Math.cos(r.h), n = Math.sin(r.h), af = X * c - Z * n, al = X * n + Z * c, [f0, f1, y0, w] = MG.hop, K = r.load.filter(o => o.at === 'lane' && o.L[1] > .38), top = netted(r) ? MG.roof - RB + .0015 : 9, [wf, wy, wr] = MG.wheel;
  for (const o of H) { const P = o.L, v = o.V, a = [...P]; v[0] -= af * DT; v[1] -= 9.81 * DT; v[2] -= al * DT; if (P[0] > -.02 && P[1] < .485) v[0] += clamp(-1.4 - v[0], -30 * DT, 0); for (let i = 0; i < 3; i++) P[i] += v[i] * DT; if (P[1] < y0 + RB + .001) { const k = 1 - 3 * DT; v[0] *= k; v[2] *= k; S.roll(r, o, P[0] - a[0], P[2] - a[2]) } }
  for (let it = 0; it < 8; it++) {
    for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) { const a = H[i], b = H[j], d = [b.L[0] - a.L[0], b.L[1] - a.L[1], b.L[2] - a.L[2]], L = hyp(...d) || 1e-6; if (L >= 2 * RB) continue; const m = (2 * RB - L) / 2, q = ((b.V[0] - a.V[0]) * d[0] + (b.V[1] - a.V[1]) * d[1] + (b.V[2] - a.V[2]) * d[2]) / L; for (let k = 0; k < 3; k++) { const e = d[k] / L; a.L[k] -= e * m; b.L[k] += e * m; if (q < 0) { a.V[k] += e * q * .5; b.V[k] -= e * q * .5 } } }
    for (const o of H) {
      const P = o.L, v = o.V; for (const e of K) { const d = P.map((x, i) => x - e.L[i]), L = hyp(...d) || 1e-6; if (L < 2 * RB) for (let k = 0; k < 3; k++) P[k] += d[k] / L * (2 * RB - L) }
      { const a = P[0] - wf, b = P[1] - wy, L = hyp(a, b) || 1e-6, m = wr + RB - .003 - L; if (m > 0) { P[0] += a / L * m; P[1] += b / L * m; const q = (v[0] * a + v[1] * b) / L; if (q < 0) { v[0] -= q * a / L; v[1] -= q * b / L } } }
      if (P[1] < y0 + RB) { P[1] = y0 + RB; if (v[1] < 0) v[1] = 0 } if (P[1] > top) { P[1] = top; if (v[1] > 0) v[1] = 0 }
      for (const [k, a, b] of [[0, P[1] > .535 ? -.0868 + RB : f0 + RB, f1 - RB], [2, -w + RB, w - RB]]) { if (P[k] < a) { P[k] = a; if (v[k] < 0) v[k] *= -.2 } else if (P[k] > b) { P[k] = b; if (v[k] > 0) v[k] *= -.2 } }
    }
  }
}
export function megaCatch(S, r) {   // ปากถังด้านบนเปิดรับลูกจากกล่องบนชั้น
  for (const o of S.balls) {
    if (o.st !== 'live' || o.p.y < .50 || o.p.y > .66 || o.b.velocity.y > .3 || (o.by && o.t < .5) || r.load.length >= MG.cap + 10) continue; const [f, l] = S.loc(r, o.p.x, o.p.z); if (f < -.080 || f > .070 || Math.abs(l) > .228) continue;
    const v = o.b.velocity, u = r.b.velocity, c = Math.cos(r.h), n = Math.sin(r.h), x = v.x - u.x, z = v.z - u.z, y = o.p.y; o.q.copy(o.b.quaternion); S.dead(o, 'rob'); o.rob = r; o.at = 'hop'; o.L = [f, y, l]; o.V = [x * c - z * n, v.y, x * n + z * c]; r.load.push(o); r.ammo = r.load.length; S.say('suck', { r });
  }
}
// เทหมดตัว: ลูกกลิ้งยิงเต็มหน้ากว้าง ออกทีละหกลูกเรียงหน้ากระดาน หกเลนหุบเข้าหากันที่ระยะเป้า
export function megaSalvo(S, r, own, v0, d) {
  const A = r.load.filter(o => o.at !== 'burst').sort((a, b) => (a.at === 'lane') - (b.at === 'lane') || b.L[0] - a.L[0]); if (!A.length) return false; const rows = Math.ceil(A.length / 6), step = rows > 1 ? Math.min(.055, .34 / (rows - 1)) : .055, k = r.aim === 'fort' ? .42 : r.aim === 'x' ? 1 : .96;
  for (let i = 0; i < rows; i++) { const Q = A.slice(i * 6, i * 6 + 6).sort((a, b) => a.L[2] - b.L[2]), g = (6 - Q.length) >> 1; Q.forEach((o, j) => { o.ln = j + g; o.at = 'burst'; o.L0 = [...o.L]; o.bt = S.t + .10 + i * step; o.bo = [0, 0]; const l = MG.lane[o.ln]; o.bs = [Math.atan(l * k / d), 1 + (i % 2 ? .030 : -.015) * (r.aim === 'fort' ? 1 : 0)]; o.pq = null }) }
  r.bv = v0; r.ready = null; r.trig = 0; r.cool = .10 + rows * step; r.mega.fire = .10 + rows * step + .1; S.say('spit', { r }); return true;
}
function burst(S, r) {
  if (!r.load.some(o => o.at === 'burst')) return; if (S.own(r)) r.aiming = .12; r.spin = .5; const [wf, wy, wr] = MG.wheel, by = wy - wr - RB;
  for (const o of r.load.filter(o => o.at === 'burst')) { const l = MG.lane[o.ln], k = clamp(1 - (o.bt - S.t) / .10, 0, 1), P = [o.L0, o.L0[0] > MG.lf - .02 && o.L0[1] < MG.top - .01 ? [MG.lf, by, l] : [wf - .03, by, l], [wf + .022, by + .006, l], [MG.mf, MG.mz, l]], q = k < .6 ? [0, k / .6] : k < .85 ? [1, (k - .6) / .25] : [2, (k - .85) / .15], N = P[q[0]].map((v, i) => v + (P[q[0] + 1][i] - v) * q[1]); S.roll(r, o, N[0] - o.L[0], N[2] - o.L[2]); o.L = N; if (S.t >= o.bt - 1e-6) S.launch(r, o) }
}
export const megaMuzzle = (S, r, o) => { const [x, z] = S.pt(r, MG.mf, (o && MG.lane[o.ln]) || 0); return { x, y: MG.mz, z, a: r.h } };
// ใส่ลูกบอลลงถังโดยตรง (ใช้ทดสอบ)
export function megaGive(S, r, k) { for (let i = 0; i < k; i++) { const o = S.ball('rob', r.x, .5, r.z); o.rob = r; o.at = 'hop'; o.L = [-.085 + (i % 2) * .05, .47 + Math.floor(i / 12) * .045, -.19 + (i % 12 >> 1) * .072]; o.V = [0, 0, 0]; r.load.push(o) } r.ammo = r.load.length }
/* ---------- บล็อก ---------- */
const inBays = r => r.bay.filter(i => !i.cup);
// ขยับบล็อก (หรือกรวยที่ลูกกลิ้งหน้าจับอยู่) ไปหาเป้าโดยไม่ชนชิ้นอื่นในตัวหุ่น: คืน true เมื่อถึง
function step(r, it, T, v) {
  const X = it.X, d = T.map((t, i) => t - X[i]), n = hyp(...d); if (n < 1e-5) return true; const k = Math.min(1, v * DT / n), N = X.map((x, i) => x + d[i] * k), h = it.kind === 'cone' ? .0855 : HB;
  for (const o of r.bay) { if (o === it || o.cup) continue; const H = [2 * HB, h + (o.kind === 'cone' ? .0855 : HB), 2 * HB], a = H.map((q, i) => q - Math.abs(N[i] - o.X[i])), b = H.map((q, i) => q - Math.abs(X[i] - o.X[i])); if (Math.min(...a) > 1e-6 && Math.min(...a) > Math.min(...b) + 1e-7) { it.wt = (it.wt || 0) + DT; return false } }
  it.V = N.map((x, i) => (x - X[i]) / DT); it.X = N; it.wt = 0; return k >= 1;
}
const room = M => M.st.map(s => 2 - s.length);
const total = r => r.bay.filter(i => isB(i) && !i.dump).length;
// ช่องประจำของก้อนนี้: ตัวอักษรเข้าช่องตัวเอง โบนัสหรือช่องเต็มเข้าช่องใกล้สุดที่ว่าง
function pick(r, M, it) {
  const q = room(M).map((n, c) => n - r.bay.filter(o => o !== it && o.mc === c && (o.mk === 'in' || o.mk === 'deck')).length), l = it.X[2]; if (it.kind === 'letter') { const h = WORD.indexOf(it.ch); if (q[h] > 0 && !it.alt) return h } let b = -1, bq = 9; q.forEach((n, c) => { const e = Math.abs(MG.ch[c] - l) + (it.kind === 'letter' ? 0 : .02 * (2 - n)) + (it.nc === c ? .5 : 0); if (n > 0 && e < bq) { bq = e; b = c } }); return b;
}
const drops = (S, r, it) => S.solid(r, [it.X[0] - .0598, it.X[0] + .0598, .058, it.X[1] - .055, it.X[2] - .0598, it.X[2] + .0598]) <= 0;
export function megaFree(S, r, it, cd = 1.6) {   // วางของลงสนามตรงที่อยู่
  const [x, z] = S.pt(r, it.X[0], it.X[2]); r.bay.splice(r.bay.indexOf(it), 1); for (const s of r.mega.st) { const i = s.indexOf(it); if (i >= 0) s.splice(i, 1) } S.free(it, x, it.X[1], z, 0); const Q = yawQ(r.h).mult(it.R); Q.normalize(); it.b.quaternion.copy(Q); it.rob = null; it.mk = null; it.cup = it.dump = it.alt = 0; it.cd = S.t + cd; it.p.set(x, it.X[1], z);
}
const relQ = (r, q) => { const o = yawQ(-r.h).mult(q); o.normalize(); return o };
function hold(S, r, it) { const [f, l] = S.loc(r, it.p.x, it.p.z), q = it.st === 'fort' || !it.b.world ? yawQ(it.yaw) : it.b.quaternion.clone(); S.take(it); it.fort = null; it.st = 'bay'; it.rob = r; it.X = [f, it.p.y, l]; it.V = [0, 0, 0]; it.W = [0, 0, 0]; it.R = relQ(r, q); it.wt = 0; it.alt = 0; it.nc = null; it.res = null; r.bay.push(it); S.bayPose(r, it); S.say('grab', { r }) }
const FORTY = D.fortLow + .06;
function grabFront(S, r, M, live) {
  if (!live || r.pass || r.tow) return; const Q = inBays(r).filter(i => i.mk === 'draw' || i.mk === 'down' || i.mk === 'out'); if (Q.length > 3 || M.rel && M.rel.s === 'go') return;
  for (const i of S.items) {
    if (!(isB(i) ? i.own === 0 || i.own === r.s : i.kind === 'cone' && r.sweep > 0) || (i.st !== 'free' && !(i.st === 'fort' && r.sweep > 0)) || i.cd > S.t || Math.abs(i.p.x - r.x) > .42 || Math.abs(i.p.z - r.z) > .42) continue;
    const [f, l] = S.loc(r, i.p.x, i.p.z), up = i.p.y > .15, h = i.p.y + (i.kind === 'cone' ? .085 : .06) + MG.touch; if (f < .11 || f > .292 || Math.abs(l) > .262 || (up ? !(r.sweep > 0) : !r.suck) || i.p.y > .46 || S.inSlot(i) >= 0 || (isB(i) && (S.inEx(i, r.s, 1) || S.inEx(i, r.s, -1)))) continue;
    const fort = i.st === 'fort' || Math.abs(i.p.y - FORTY) < .02 && up, H = fort ? [M.b] : MG.seg.map(([p, q], k) => l + .055 > p && l - .055 < q ? M.a[k] : 9), y = Math.min(...H); if (i.kind === 'cone' && (!up || S.lying(i))) continue; if (Math.abs(y - h) > .016 && !(fort && Math.abs(M.b - MG.max.fort[1]) < .012)) continue;
    const full = isB(i) && total(r) >= 8; if (full && !up) continue; if (inBays(r).filter(o => ['draw', 'down', 'out'].includes(o.mk)).length > 3) break;
    hold(S, r, i); i.mk = 'draw'; i.up = up; i.fb = fort; i.dump = i.kind === 'cone' || full ? 1 : 0; i.sy = i.X[1] + (up ? i.kind === 'cone' ? .0085 : fort ? .0015 : .0085 : .0008);
  }
}
// จัดแนวขวางของของที่จับอยู่หน้าแผงไม่ให้ซ้อนกันและอยู่ในช่องทางเข้า
function spread(L) { L.sort((a, b) => a.X[2] - b.X[2]); const n = L.length, p = .1225, w = MG.lim; for (const i of L) i.ml = clamp(i.X[2], -w, w); for (let k = 0; k < 6; k++) { for (let i = 1; i < n; i++) { const e = p - (L[i].ml - L[i - 1].ml); if (e > 0) { L[i].ml += e / 2; L[i - 1].ml -= e / 2 } } if (n) { L[0].ml = Math.max(L[0].ml, -w); L[n - 1].ml = Math.min(L[n - 1].ml, w) } } }
function blocks(S, r, M, live) {
  const B = inBays(r), front = B.filter(i => i.mk === 'draw' || i.mk === 'down'), deck = () => r.bay.filter(i => i.mk === 'in' || i.mk === 'deck' || i.mk === 'port' || i.mk === 'back'); for (const i of B) i.V = [0, 0, 0]; if (!B.length && !M.rel) return void (M.want = false);
  if (front.length > 1) spread(front); else if (front[0]) front[0].ml = clamp(front[0].X[2], -MG.lim, MG.lim);
  for (const i of B) if (i.mk !== 'go') turnTo(i, i.kind === 'cone' ? yawQ(0) : snapQ(i.R), 22);
  // ก้อนในช่องเลื่อนขึ้นลงตามลำดับชั้น ก้อนบนขยับก่อน
  M.st.forEach((s, c) => { for (let k = s.length - 1; k >= 0; k--) step(r, s[k], [MG.fm, MG.Y[1 + k], MG.ch[c]], 1.7) });
  // ก้อนที่พักบนทางผ่าน: เลื่อนเข้าใต้ช่องแล้วดันขึ้น
  for (const i of deck()) {
    if (i.mk === 'in') { const lo = i.X[1] > MG.Y[0] + .002 && i.X[0] > .082; if (M.door > .97 || i.X[0] < F - .061) { if (lo) step(r, i, [.080, i.X[1], i.ml], 2.2); else if (i.X[1] > MG.Y[0] + .001) step(r, i, [i.X[0], MG.Y[0], i.ml], 1.8); else if (step(r, i, [MG.fm, MG.Y[0], i.ml], 2.4)) i.mk = 'deck' } }
    if (i.mk === 'deck' || i.mk === 'back') { if (step(r, i, [MG.fm, MG.Y[0], MG.ch[i.mc]], 1.8)) { M.st[i.mc].unshift(i); i.mk = 'stack'; i.wt = 0 } else if (i.wt > .5) { i.alt = 1; i.wt = 0; i.nc = i.mc; i.mc = pick(r, M, i) } }
  }
  const relOn = !!M.rel, lowBall = r.load.some(o => o.at === 'lane' && o.L[1] < .215 && o.L[0] < .1185); let need = relOn && ['stage', 'go', 'floor'].includes(M.rel.s) && M.rel.L.some(q => q.it.mk === 'port' || q.it.mk === 'go' || q.it.mk === 'out');
  for (const i of front) {
    if (i.mk === 'draw') { const y = i.up ? i.sy : i.X[0] < MG.f0 + .004 && !i.dump ? MG.Y[0] : i.sy; if (!i.up && i.X[0] < MG.f0 + .004) { if (step(r, i, [MG.f0, MG.Y[0], i.ml], 1.8)) i.mk = 'down' } else if (i.up && i.X[1] < i.sy - .001 && i.X[0] > MG.f0 + .003) step(r, i, [i.X[0] - .002, i.sy, i.X[2]], .9); else if (step(r, i, [MG.f0, y, i.ml], 2.0)) i.vy = 0; if (i.up && Math.abs(i.X[0] - MG.f0) < .002 && drops(S, r, i)) { i.mk = 'down'; i.vy = 0 } }
    if (i.mk === 'down') {   // พ้นขอบโต๊ะ/ชั้นตะกร้าแล้ว: สายพานหน้าแผงพาลงมาถึงระดับปากตู้
      const lowA = Math.min(...M.a) < .13, y = i.dump ? i.kind === 'cone' ? .0862 : .0612 : lowA ? .150 : MG.Y[0]; i.vy = Math.min(2.4, (i.vy || 0) + 16 * DT); if (Math.abs(i.X[1] - y) > .001 && !(i.X[1] < y && !i.dump && i.X[1] >= MG.Y[0] - .001)) { step(r, i, [MG.f0, y, i.ml], i.X[1] > y ? i.vy : 1.6); continue }
      if (i.dump) { megaFree(S, r, i, 1.4); continue } need = true; if (relOn || lowBall || M.door < .97) continue; const c = pick(r, M, i); if (c < 0) { i.dump = 1; continue }
      const a = Math.min(i.X[2], MG.ch[c]) - .061, b = Math.max(i.X[2], MG.ch[c]) + .061; if (deck().some(o => { const t = MG.ch[o.mc] ?? o.X[2]; return Math.min(o.X[2], t) - .061 < b - .001 && Math.max(o.X[2], t) + .061 > a + .001 })) continue; i.mc = c; i.mk = 'in';
    }
  }
  if (deck().some(i => i.mk === 'in')) need = true; M.want = need;
}
/* ---------- ปล่อยบล็อกลงช่อง MAKE ทีละสอง ---------- */
const EDGE = D.tableX;
// หุ่นหันหน้าเข้าโต๊ะฝั่งตัวเองไหม: คืนระยะจากแผงหน้าถึงขอบโต๊ะ และมุมเบี้ยว
export function atTable(r) { const x = r.x * r.s, z = Math.abs(r.z), e = wrap(r.h - (r.s < 0 ? 0 : PI)); if (x < .12 || x > .85 || z > 1.16 || z < .44 || Math.abs(e) > .30) return null; return { gap: x - F * Math.cos(e) - EDGE, e } }
const own1 = (S, r, k) => !S.items.some(j => j.st === 'free' && (isB(j) || j.kind === 'cone') && Math.abs(j.p.z - k.z) < .1 && j.p.y < .2 && j.p.x * r.s > .02 && j.p.x * r.s < .20);
// พ่นข้ามฝั่ง (ผู้เล่นกด U ค้าง): ใช้ช่องไหนก็ได้ ขอแค่ไม่มีของยื่นมาชนแผงหน้าหุ่น ก้อนที่จอดกลางช่องถูกดันออกไปด้วยกัน
const farOn = (S, r) => !!r.far && r.human && S.phase !== 'auto', own2 = (S, r, k) => !S.items.some(j => j.st === 'free' && (isB(j) || j.kind === 'cone') && Math.abs(j.p.z - k.z) < .1 && j.p.y < .2 && j.p.x * r.s > .062 && j.p.x * r.s < .20);
function plan(S, r, M, any) {
  const far = farOn(S, r), E = S.slots(r.s), all = far ? [-1, 1].flatMap(t => D.slotZ.map((z, i) => ({ x: r.s * .061, y: D.slotFloor + .061, z: t * z, ch: WORD[i], i, t, full: !E.some(e => e.i === i && e.t === t) }))) : E;
  const K = all.filter(k => (far ? own2 : own1)(S, r, k)).map(k => { const [f, l] = S.loc(r, k.x, k.z); return { ...k, f, l } }).filter(k => Math.abs(k.l) < MG.lim + .004).sort((a, b) => a.l - b.l), T = M.st.map(s => s[0]);
  const fit = (it, k) => it && it.kind === 'letter' && (any || it.ch === k.ch), one = (k, no) => { let b = null; M.st.forEach((s, c) => { if (s[0] && s[0] !== no && fit(s[0], k) && (!b || (s[0].ch === k.ch && s[0].ch !== b.ch) || (any && b.ch !== k.ch && Math.abs(MG.ch[c] - k.l) < Math.abs(b.X[2] - k.l)))) b = s[0] }); return b };
  let best = null, bq = 9; for (let i = 0; i + 1 < K.length; i++) { const a = K[i], b = K[i + 1]; if (b.l - a.l > .26) continue; const p = one(a), q = one(b, p); if (!p || !q) continue; const e = Math.abs(a.l + b.l); if (e < bq) { bq = e; best = [{ it: p, k: a }, { it: q, k: b }] } } if (best) return best;
  for (const k of K) { const p = one(k), e = Math.abs(k.l); if (p && e < bq) { bq = e; best = [{ it: p, k }] } } return best;
}
const same = (a, b) => a && b && a.length === b.length && a.every((q, i) => q.k.i === b[i].k.i && q.k.t === b[i].k.t);
function release(S, r, M, live) {
  let A = M.rel; const tb = live ? atTable(r) : null, busy = inBays(r).some(i => ['draw', 'down', 'in', 'deck', 'back'].includes(i.mk)), rows = r.sweep > 0;
  if (!A) {
    if (!live || busy || rows || r.tow || M.wait > S.t) return; const L = tb && tb.gap < .60 ? plan(S, r, M, r.pass) : null; if (L) A = M.rel = { s: 'stage', L, t: 0 };
    else if (r.pass && !(tb && tb.gap < .10 && Math.abs(r.x) < .3)) {   // กด H ตรงที่ไม่ใช่โต๊ะ: วางลงพื้นหน้าหุ่นทีละสองก้อน (ในโซนแลกโบนัสทีละก้อน)
      const [x, z] = S.pt(r, MG.f0), ex = [-1, 1].some(t => Math.abs(x - r.s * D.exch.x) < .30 && Math.abs(z - t * D.exch.z) < .26), T = M.st.map((s, c) => ({ it: s[0], c })).filter(q => q.it).sort((a, b) => (b.it.kind === 'bonus') * 1 - (a.it.kind === 'bonus') * 1 || (ex ? (b.it.val || 0) - (a.it.val || 0) : 0) || Math.abs(MG.ch[a.c]) - Math.abs(MG.ch[b.c])).slice(0, ex ? 1 : 2); if (!T.length || S.solid(r, [F + .002, F + .1215, .004, .175, -.13, .13]) > 0) return;
      T.sort((a, b) => a.c - b.c); A = M.rel = { s: 'stage', fl: 1, ex, t: 0, L: T.map((q, i) => ({ it: q.it, k: { l: T.length < 2 ? 0 : i ? .064 : -.064 } })) };
    } else return;
  }
  A.t += DT; const L = A.L, far = farOn(S, r);
  if (A.s === 'stage') {
    // ยังเลือกคู่ใหม่ได้ตราบใดที่ยังไม่ยิงออก: ขับเลยไปช่องอื่นตู้จะเตรียมคู่ใหม่ให้เอง
    if (!A.fl) { const P = tb && tb.gap < .75 ? L.map(q => { const [f, l] = S.loc(r, q.k.x, q.k.z); q.k.f = f; q.k.l = l; return Math.abs(l) < MG.lim + .012 }) : [false]; if (P.includes(false) || rows || L.some(q => far ? !own2(S, r, q.k) : q.k.full || !own1(S, r, q.k)) || inBays(r).some(i => i.mk === 'down' && !i.dump)) { A.s = 'undo' } } else if (!r.pass && A.t > .05 && !L.some(q => q.it.mk === 'port')) A.s = 'undo';
    if (A.s === 'stage') {
      const [a, b] = L, home = i => MG.ch[M.st.findIndex(s => s.includes(i))], pop = q => { const c = M.st.findIndex(s => s[0] === q.it); if (c < 0) return false; M.st[c].shift(); q.it.mk = 'port'; q.it.mc = null; q.c = c; A.o = A.o || []; A.o.push(q); return true }, T = q => clamp(q.k.l, -MG.lim, MG.lim);
      if (!A.o) {   // ก้อนแรกที่ลงมาต้องหลบพ้นใต้ช่องของก้อนที่สองก่อน: เลือกลำดับที่อ้อมน้อยสุด
        if (!b) pop(a); else { const g = [[a, b, -1], [b, a, 1]].map(([u, w, d]) => { const h = d < 0 ? Math.min(T(u), home(w.it) - .1212) : Math.max(T(u), home(w.it) + .1212); return { u, h, c: Math.abs(h - T(u)) } }).filter(o => Math.abs(o.h) <= MG.lim + .0005).sort((p, q) => p.c - q.c)[0]; if (!g) { A.L = [a]; return } pop(g.u); g.u.hold = g.c > 1e-4 ? g.h : null }
      }
      const u = A.o[0], w = L.find(q => q !== u); if (w && w.it.mk !== 'port') { const pw = home(w.it); if (u.it.X[1] < MG.Y[0] + .002 && (u.it.X[2] - pw) * (w === b ? -1 : 1) > .1204) pop(w) }
      for (const q of A.o) { const i = q.it, both = L.length < 2 || L.every(e => e.it.mk === 'port' && e.it.X[1] < MG.Y[0] + .002), t = q.hold != null && !both ? q.hold : T(q); if (i.X[1] > MG.Y[0] + .001) step(r, i, [MG.fm, MG.Y[0], i.X[2]], 1.9); else step(r, i, [MG.fm, MG.Y[0], t], 1.9) }
      const set = L.every(q => q.it.mk === 'port' && q.it.X[1] < MG.Y[0] + .0015 && Math.abs(q.it.X[2] - T(q)) < .002), lowBall = r.load.some(o => o.at === 'lane' && o.L[1] < .215);
      if (set && M.door > .97 && !lowBall) {
        if (A.fl) { A.s = 'floor'; A.v = 0; A.vf = !r.human || S.phase === 'auto' || r.pone || (A.ex && !far) ? 0 : far ? VF : VP; A.far = far; for (const q of L) q.it.mk = 'out' }
        else if (tb && tb.gap < .024 && Math.abs(tb.e) < .07 && Math.abs(r.b.velocity.z) < .16 && L.every(q => Math.abs(q.k.l) < MG.lim + .003)) { A.s = 'go'; A.v = 0; A.u = 0; A.far = far; for (const q of L) { const i = q.it; i.mk = 'go'; q.a = [...i.X]; q.Q = relQ(r, snapQ(yawQ(r.h).mult(i.R))); const o = S.items.find(j => j !== i && j.st === 'free' && isB(j) && Math.abs(j.p.z - q.k.z) < .1 && j.p.y < .2 && Math.abs(j.p.x) < .17); q.x = r.s * (o ? clamp(.1212 - o.p.x * -r.s, .0455, .061) : .0455) } A.back = Math.max(...L.map(q => q.x * r.s)) + .0615 }
      }
    }
  }
  if (A.s === 'undo') { const o = A.o || [], q = o[o.length - 1]; if (!q) { M.rel = null; return } o.pop(); q.it.mk = 'back'; q.it.mc = M.st[q.c].length < 2 ? q.c : pick(r, M, q.it); A.s = 'undo2'; A.w = q.it; return }
  if (A.s === 'undo2') {   // ก้อนที่ยังค้างบนทางผ่านต้องขยับเปิดทางให้ก้อนที่กำลังกลับขึ้นช่อง ไม่งั้นสองก้อนรอกันเองจนค้าง
    if (A.w.mk === 'stack' || !r.bay.includes(A.w)) { A.w.nc = null; A.w.alt = 0; A.s = 'undo'; return }
    const h = MG.ch[A.w.mc]; for (const q of A.o) if (q.it.mk === 'port') { const X = q.it.X, d = X[2] < A.w.X[2] ? -1 : 1, t = d < 0 ? Math.min(X[2], h - .1214) : Math.max(X[2], h + .1214); if (Math.abs(t) <= MG.lim + .001 && X[1] < MG.Y[0] + .002) step(r, q.it, [MG.fm, MG.Y[0], t], 1.9) } return
  }
  // พ่นออกแรง ๆ: ลูกกลิ้งเร่งบล็อกจนพ้นแผงหน้าแล้วปล่อยไปตามแรงเฉื่อย (go + far = ลอดช่อง MAKE ข้ามโต๊ะ, floor = ออกพื้นหน้าหุ่น)
  if (A.s === 'go' && A.far || A.s === 'floor' && A.vf) {
    const go = A.s === 'go', vf = go ? VF : A.vf, X1 = F + .0608, D0 = X1 - MG.fm, c = Math.cos(r.h), n = Math.sin(r.h); A.v = Math.min(vf, A.v + VFA * DT); const lead = Math.max(...L.map(q => q.it.X[0])), nx = lead + A.v * DT; if (go && L.some(q => !own2(S, r, q.k)) && lead < MG.fm + .02) { A.s = 'undo'; for (const q of L) q.it.mk = 'port'; return }
    for (const q of L) { const i = q.it, X = i.X, y = go ? D.slotFloor + .064 : MG.Y[0]; i.V = [A.v, 0, 0]; X[0] = Math.max(X[0], nx); X[1] += (Math.min(MG.Y[0], y) - X[1]) * .3; if (go) X[2] += clamp(S.loc(r, q.k.x, q.k.z)[1] - X[2], -.4 * DT, .4 * DT); if (q.Q) turnTo(i, q.Q, 40) }
    if (nx >= X1) { const u = r.b.velocity; for (const q of L) { const i = q.it; if (q.Q) i.R = q.Q; megaFree(S, r, i, 1.6); i.b.velocity.set(u.x + c * A.v, 0, u.z - n * A.v); if (A.far) S.cross(r, i, c, -n) } S.say('spit', { r, n: L.length }); M.rel = null; M.wait = S.t + (go ? .16 : .25) } return;
  }
  if (A.s === 'go') {   // ดันออกพร้อมกัน เร่งแล้วเบรกจนหยุดพอดีในช่อง จึงไม่กระแทกไม่กระเด็น
    const G = L.map(q => { const [f, l] = S.loc(r, q.x, q.k.z); return [f, l] }), D0 = Math.max(...G.map((g, i) => g[0] - L[i].a[0])), left = Math.max(...G.map((g, i) => g[0] - L[i].it.X[0])); A.v = Math.min(1.7, A.v + 16 * DT, Math.sqrt(2 * 13 * Math.max(0, left)) + .03); const k = Math.min(1, A.v * DT / Math.max(1e-6, left));
    L.forEach((q, i) => { const X = q.it.X, g = G[i], y = D.slotFloor + .0608; q.it.V = [(g[0] - X[0]) * k / DT, 0, 0]; X[0] += (g[0] - X[0]) * k; X[2] += clamp(g[1] - X[2], -.4 * DT, .4 * DT); const u = clamp((X[0] - q.a[0]) / D0, 0, 1); X[1] = MG.Y[0] + (y - MG.Y[0]) * clamp((u - .55) / .4, 0, 1); q.Q = relQ(r, snapQ(yawQ(r.h).mult(q.it.R))); turnTo(q.it, q.Q, 40) });
    if (k >= 1 || left < .0006) { for (const q of L) { const i = q.it; i.R = q.Q; megaFree(S, r, i, 2); i.b.position.set(q.x, i.X[1], q.k.z); i.p.copy(i.b.position); i.yaw = 0; i.seat = .2 } S.say('spit', { r, n: L.length }); r.dual = (r.dual || 0) + (L.length > 1); M.rel = null; M.wait = S.t + .12; M.back = .12 }
    return;
  }
  if (A.s === 'floor') { let ok = true; for (const q of L) { const i = q.it, X = i.X; if (Math.abs(X[0] - MG.f0 - .0006) > .001) { step(r, i, [MG.f0 + .0006, X[1], X[2]], 1.6); ok = false } else if (!step(r, i, [X[0], .0612, X[2]], .9)) ok = false } if (ok) { for (const q of L) megaFree(S, r, q.it, 2.2); S.say('spit', { r, n: L.length }); M.rel = null; M.wait = S.t + .25 } }
}
/* ---------- ลูกกลิ้ง: เลือกความสูงเองตามสิ่งที่อยู่ตรงหน้า ---------- */
function rollers(S, r, M, live) {
  const T = MG.max, c = Math.cos(r.h), s = Math.sign(r.x) || r.s, face = -c * s; let a = [0, 0, 0], b, mode = 'floor';
  const own = S.fort[r.s], [ff, fl] = S.loc(r, own.x, own.z), fe = Math.abs(wrap((own.yaw - r.h) * 4) / 4), nf = !r.tow && ff > 0 && ff < 1.0 && Math.abs(fl) < .22 && fe < .28 && S.items.some(i => i.st === 'fort' && i.own === r.s && (() => { const [f, l] = S.loc(r, i.p.x, i.p.z); return f < ff - .12 && Math.abs(l) < .25 })());
  const drop = r.bay.some(i => i.fb && (i.mk === 'draw' || i.mk === 'down' || i.mk === 'in')), hi = Math.max(0, ...r.bay.filter(i => !i.cup && (i.mk === 'draw' || i.mk === 'down' || i.mk === 'out' || i.mk === 'port' && M.rel && M.rel.fl || i.mk === 'in' && i.X[0] > .06)).map(i => i.fb ? 0 : i.X[1] + (i.kind === 'cone' ? .0855 : .0601)));
  const at = (L, f) => L.some(o => { if (Math.abs(o.p.x - r.x) > .62 || Math.abs(o.p.z - r.z) > .62) return false; const [u, l] = S.loc(r, o.p.x, o.p.z); return u > .10 && u < .60 && Math.abs(l) < .26 && f(o) }), pick = live && r.suck && !(r.sweep > 0) && !r.tow, blk = pick && total(r) < 8 && at(S.items, i => isB(i) && i.st === 'free' && i.p.y < .10 && !(i.cd > S.t) && (i.own === 0 || i.own === r.s)), bal = pick && !blk && !M.want && at(S.balls, o => o.st === 'live' && o.p.y < .06), under = (blk || bal) && Math.abs(r.x) > .30 && S.solid(r, [.158, .254, .10, .20, -.2485, .2485]) <= 0;   // under = มีของบนพื้นตรงหน้าและลูกกลิ้งลงต่ำได้โดยไม่ติดโต๊ะ
  const P = M.pin, ea = P ? Math.abs(wrap(endH(r) - r.h)) : 9, end = ea < .9 && Math.abs(r.z) < .74 && (underEnd(r) || endGap(r) < .34 + .2 * Math.min(.6, ea)), shelf = live && P && (megaLoad(r) || P.aim && Math.abs(r.x - P.aim.x) < .35) && !drop && Math.abs(Math.sin(r.h) + Math.sign(r.z)) < .06 && Math.abs(r.z) > .84 && r.x * r.s < 1.62;
  if (end) { mode = 'pins'; a.fill(.150); b = .2455 } else if (shelf) { mode = 'travel'; a.fill(T.travel[0]); b = T.travel[1] }
  else if (live && (nf || drop)) { mode = 'fort'; b = T.fort[1]; a.fill(drop && !(ff < .54 && ff > 0) ? .046 : r.bay.some(i => i.fb && i.mk !== 'draw') ? .046 : T.fort[0]) }
  else if (live && face > .93 && Math.abs(r.x) < .95 && Math.abs(r.z) < .30) {
    mode = 'tower'; a.fill(T.tower[0]); b = T.tower[1]; const dip = (h, y, p, q) => { let m = 0; for (const o of S.balls) if ((o.st === 'dock' || o.st === 'live') && Math.abs(o.p.y - y) < .03 && Math.abs(o.p.x) < .12) { const [f, l] = S.loc(r, o.p.x, o.p.z); if (l > p - .04 && l < q + .04 && Math.abs(f - ax) < .044) m = 1 } return m ? h : h - .020 };   // ใต้ลูกกลิ้งไม่มีลูกแล้ว: ย่อตัวลงเกี่ยวแถวไกล
    if (Math.abs(r.x) < .36) { a = MG.seg.map(([p, q]) => dip(T.tower[0], .08, p, q)); b = dip(T.tower[1], .279, -.23, .23) }
  } else if (!under && (live && Math.abs(r.x) < .80 && Math.abs(r.z) < 1.40 && face > .55 || hyp(Math.max(0, Math.abs(r.x) - .1075), Math.max(0, Math.abs(r.z) - 1.28)) < .37)) {
    mode = 'table'; a.fill(T.table); if (r.sweep > 0 || r.bay.some(i => i.mk === 'draw' && i.up)) { const I = S.items.filter(i => i.st === 'free' && (isB(i) || i.kind === 'cone') && i.p.y > .29 && i.p.y < .37).map(i => [...S.loc(r, i.p.x, i.p.z), i.kind === 'cone' ? .085 : .06, i.p.y]).filter(q => q[0] < .62 && q[0] > 0); for (const i of r.bay) if (i.mk === 'draw' && i.up) I.push([i.X[0], i.X[2], i.kind === 'cone' ? .085 : .06, i.X[1]]); a = MG.seg.map(([p, q]) => { const L = I.filter(i => i[1] + .058 > p && i[1] - .058 < q); return L.length ? Math.max(...L.map(i => i[3] + i[2])) + MG.touch : .405 }) }
    b = .5585;
  } else if (live && (r.suck || r.sweep > 0) && !r.tow) {
    a.fill(bal ? T.ball : T.block); b = T.travel[1];
  } else { mode = 'travel'; a.fill(T.travel[0]); b = T.travel[1] }
  if (r.tow) { a = [...M.a]; b = M.b; mode = 'tow' }
  if (hi > 0 && mode !== 'table') { a = a.map(v => Math.max(v, hi + MG.touch)); b = Math.max(b, hi + MG.touch + MG.gap) }
  if (M.man && live && !r.tow && mode !== 'pins') { if (M.man > 0) { a.fill(T.travel[0] + .068); b = .5585 } else { a.fill(T.ball); b = T.travel[1] } }   // ผู้เล่นกด R/F ค้าง: ยกขึ้นสุด / ลงพื้น
  if (M.fire > 0 && !(hi > 0)) { a = a.map(v => Math.min(v, .408)); b = Math.min(b, T.travel[1]) }   // ลูกที่ยิงลอยข้ามลูกกลิ้งบนพ้นเสมอ
  // ของที่อยู่ใต้ลูกกลิ้ง (บล็อก กรวย): ลดลงได้แค่แตะหลังของ ไม่กดทับจนดันหุ่นเบียดโต๊ะ
  if (live && !r.tow) for (const i of S.items) { if (i.st !== 'free' || !(M.man < 0 || (i.p.y > .2 && mode !== 'table')) || Math.abs(i.p.x - r.x) > .42 || Math.abs(i.p.z - r.z) > .42) continue; const [f, l] = S.loc(r, i.p.x, i.p.z), h = i.kind === 'cone' ? .085 : .06, y = i.p.y + h + MG.touch; if (Math.abs(f - ax) < h + R) MG.seg.forEach(([p, q], k) => { if (l + .066 > p && l - .066 < q && M.a[k] > i.p.y) a[k] = Math.max(a[k], Math.min(y, Math.max(M.a[k], a[k]))) }) }
  M.mode = mode; b = Math.max(b, Math.max(...a, ...M.a) + MG.gap); const v = MG.VL * DT, box = (p, q, y) => S.solid(r, [ax - R + .008, MG.W, y - R + .010, y + R - .010, p, q]) + S.solid(r, [F, ax, y - .014, y + .014, -MG.arm[1], -MG.arm[0]]) + S.solid(r, [F, ax, y - .014, y + .014, ...MG.arm]);
  { const y = M.b + clamp(b - M.b, -v, v); if (y !== M.b && box(-.2325, .2325, y) <= box(-.2325, .2325, M.b) + 1e-5) M.b = y } a.forEach((t, i) => { const y = Math.min(M.a[i] + clamp(t - M.a[i], -v, v), M.b - MG.gap); if (y !== M.a[i] && box(...MG.seg[i], y) <= box(...MG.seg[i], M.a[i]) + 1e-5) M.a[i] = y });
}
/* ---------- หัวดูดกรวยคู่ด้านหลัง ---------- */
function posts(S, r) { let b = null; for (const t of [-1, 1]) { const x = r.s * D.postX, z = t * D.postZ, [f, l] = S.loc(r, x, z), n = S.cones(r.s, t), d = hyp(f - MG.cf, l); if (d < .75 && n < 2 && (!b || d < b.d)) b = { x, z, t, f, l, n, d } } return b }
export const megaPost = posts;
const upright = i => { const q = yawQ(0), a = i.R.vmult(YAX); const v = i.R.vmult(XAX), y = a.y > .3 ? Math.atan2(-v.z, v.x) : 0; q.setFromAxisAngle(YAX, Math.round(y / (PI / 2)) * PI / 2); return q };
function cups(S, r, M, live) {
  const P = live ? posts(S, r) : null, Y0 = MG.carry + MG.tip, has = M.cup.filter(u => u.it), vy = 2.6 * DT, vc = 1.5 * DT; let want = null;
  const lift = (u, y, v = vy) => { const e = clamp(y - u.y, -v, v); u.y += e; return Math.abs(y - u.y) < 1e-4 }, side = c => { const e = clamp(clamp(c, -MG.cx, MG.cx) - M.c, -vc, vc); M.c += e; return Math.abs(clamp(c, -MG.cx, MG.cx) - M.c) < .0008 };
  // กรวยอยู่เหนือเสาแล้ว: เสียบใบแรก เลื่อนหัว เสียบใบที่สองต่อทันที
  const e4 = wrap(r.h * 4) / 4, sp = hyp(r.b.velocity.x, r.b.velocity.z); if (!M.ins && P && has.length && Math.abs(P.f - MG.cf) < .016 && Math.abs(P.l) < .150 && Math.abs(e4) < .16 && sp < .22 && has.every(u => u.s === 'hold') && !(M.nog > S.t)) {
    const ok = has.filter(u => Math.abs(P.l - (u.k ? 1 : -1) * MG.cd) <= MG.cx + .001), out = u => { const o = M.cup[1 - u.k]; if (!o.it) return 0; const [, z] = S.pt(r, MG.cf, P.l + (o.k ? 1 : -1) * 2 * MG.cd); return -Math.abs(z) }; ok.sort((a, b) => out(a) - out(b)); if (ok.length) M.ins = { P, u: ok[0], s: 'side', t: 0 };
  }
  if (M.ins) {
    const I = M.ins, u = I.u, [pf, pl] = S.loc(r, I.P.x, I.P.z), y = .127 + S.cones(r.s, I.P.t) * .172; I.t += DT; M.df = clamp(pf - MG.cf, -.018, .018);
    if (I.s === 'side') { if (Math.abs(pf - MG.cf) > .03 || S.cones(r.s, I.P.t) > 1) { M.ins = null; return } if (side(pl - (u.k ? 1 : -1) * MG.cd)) I.s = 'down' }
    else if (I.s === 'down') { side(pl - (u.k ? 1 : -1) * MG.cd); if (lift(u, y + MG.tip)) { const i = u.it, [x, z] = [I.P.x, I.P.z]; r.bay.splice(r.bay.indexOf(i), 1); u.it = null; u.s = 'up'; i.cup = 0; i.mk = null; i.rob = null; i.st = 'fixed'; i.post = r.s * 10 + I.P.t; i.p.set(x, y, z); i.yaw = r.h + yawOf(i.R); S.stay(i); S.say('thud', { v: 1, r }); S.say('spit', { r }); I.s = 'up'; r.coned = (r.coned || 0) + 1 } }
    else if (I.s === 'up') { if (lift(u, Y0)) { u.s = 'idle'; const o = M.cup[1 - u.k]; if (o.it && S.cones(r.s, I.P.t) < 2 && Math.abs(pl - (o.k ? 1 : -1) * MG.cd) <= MG.cx + .001) { I.u = o; I.s = 'side' } else { M.ins = null; M.nog = S.t + .3 } } }
  } else {
    M.df += clamp(0 - M.df, -.2 * DT, .2 * DT);
    if (M.put) {   // วางกรวยลงพื้น
      let ok = true; for (const u of has) if (lift(u, .0862 + MG.tip)) { const i = u.it; megaFree(S, r, i, 1.6); u.it = null; u.s = 'up'; M.nog = S.t + 1.6 } else ok = false; if (ok) M.put = 0;
    } else {
      // ดูดกรวยที่อยู่ในช่องหลัง: หัวที่ว่างเลื่อนไปอยู่เหนือปลายกรวยแล้วจุ่มลงไปดูด
      const free = M.cup.filter(u => !u.it), can = live && r.suck && !(M.nog > S.t) && free.length; if (can) for (const i of S.items) {
        if (i.kind !== 'cone' || i.st !== 'free' || i.cd > S.t || i.p.y > .14 || M.cup.some(u => u.j === i) || hyp(i.p.x - r.x, i.p.z - r.z) > .36) continue; const [f, l] = S.loc(r, i.p.x, i.p.z); if (f > -.120 || f < -.282 || Math.abs(l) > .165) continue; const u = free.filter(u => !u.j && u.s === 'idle').sort((a, b) => Math.abs(cupL(M, a) - l) - Math.abs(cupL(M, b) - l))[0]; if (!u) break; const o = M.cup[1 - u.k]; if (o.j && Math.abs(clamp(l, -.155, .155) - (u.k ? 1 : -1) * 2 * MG.cd - cupL(M, o)) > .035) continue; if (Math.abs(clamp(l, -.155, .155) - (u.k ? 1 : -1) * MG.cd) > MG.cx + .02) { const w = M.cup[1 - u.k]; if (!w.it && !w.j && w.s === 'idle') { w.j = i; w.s = 'grab' } continue } u.j = i; u.s = 'grab';
      }
      for (const u of M.cup) if (u.s === 'grab') {
        const i = u.j, [f, l] = i.st === 'free' ? S.loc(r, i.p.x, i.p.z) : [9, 9]; if (!can || f > -.110 || f < -.30 || Math.abs(l) > .18 || i.st !== 'free') { u.j = null; u.s = 'up'; continue } if (want == null) want = clamp(l, -.155, .155) - (u.k ? 1 : -1) * MG.cd; const lie = S.lying(i), y = lie ? .11 : i.p.y + MG.tip; if (Math.abs(cupL(M, u) - l) < .03 || Math.abs(M.c) > MG.cx - .002) if (lift(u, y, vy)) { hold(S, r, i); i.cup = 1; i.mk = 'cup'; u.it = i; u.j = null; u.s = 'lift' }
      }
      const post = M.cup.some(u => u.it && u.y < Y0 - .03) && [-1, 1].some(s => [-1, 1].some(t => { const [f, l] = S.loc(r, s * D.postX, t * D.postZ); return Math.abs(f - MG.cf) < .13 && Math.abs(l) < .26 }));   // กรวยยังยกไม่พ้นปลายเสา: ห้ามเลื่อนข้าง ไม่งั้นกรวยงัดเสาแล้วดันหุ่นไปเอง
      if (post) { } else if (want != null) side(want); else if (!has.length || !P) side(has.length === 1 ? 0 : 0); else if (P) side(clamp(P.l, -.02, .02) - (has[0].k ? 1 : -1) * MG.cd * (has.length > 1 ? 0 : 1));
    }
  }
  for (const u of M.cup) { if (u.s === 'up' && !(M.ins && M.ins.u === u)) { if (lift(u, Y0)) u.s = 'idle' } if (u.s === 'lift' && lift(u, Y0, 2.2 * DT)) u.s = 'hold'; if (!u.it) continue; const i = u.it, q = 1 - Math.exp(-DT * 20), g = M.ins && M.ins.u === u ? 1 : q, T = [MG.cf + M.df, u.y - MG.tip, cupL(M, u)]; i.X[0] += (T[0] - i.X[0]) * q; i.X[2] += (T[2] - i.X[2]) * (g === 1 ? 1 : q); i.X[1] += (T[1] - i.X[1]) * (u.s === 'lift' ? 1 - Math.exp(-DT * 26) : 1); if (i.X[1] < .0862) i.X[1] = .0862; i.V = [0, 0, 0]; turnTo(i, upright(i), 14) }
}
const yawOf = q => { const v = q.vmult(XAX); return Math.atan2(-v.z, v.x) };
export function megaPut(S, r) { const M = r.mega; if (M.ins || !M.cup.some(u => u.it && u.s === 'hold')) return false; const P = posts(S, r); if (P && P.d < .14) { S.say('info', { txt: 'ถอยให้เสาอยู่กลางช่องหลัง หัวดูดจะเสียบกรวยให้เอง' }); return false } M.put = 1; return true }
/* ---------- ชุดเสริม: รางช้อนหมุด 8 ช่อง แบบงารถโฟล์คลิฟต์ (ติดได้หลังช่วงปรับแต่งหุ่น) ---------- */
// ไม่ดูดและไม่คีบ: งาเป็นช่องยาวเปิดหน้า สอดเข้าใต้ท้องหมุดซึ่งผายออก (รัศมีฐาน 34 ท้อง 50 มม.) แล้วยก หมุดนั่งในช่องด้วยน้ำหนักตัวเอง วางลงพื้นแล้วงาลดต่ออีก drop จึงหลุดจากท้องหมุดและถอยออกได้
// 4 ช่อง ลึก 2 แถว ครึ่งซ้าย/ขวามีลิฟต์แยกกัน: ครึ่งที่ไม่ได้ใช้ยกค้างพ้นกล่องลูกบอล แถวในยกตัวเองได้อีก lift จึงไม่ครูดชั้นตอนตักแถวหน้า
export const PG = {
  row: [.1315, .233], col: [-.18, -.06, .06, .18], hp: .290, seat: .044, rs: .0457, th: .0045, half: .043,   // แถวใน/แถวหน้า ช่องห่างเท่าคู่หมุดบนชั้น; ร่องงากว้าง 86 มม. มีเบ้ากลมรัศมี rs รับท้องหมุดที่สูงจากฐาน 44 มม. รับน้ำหนักหน้า-หลังได้ ±15 มม. (เบรกได้ราว 2 ม./วิ²)
  e: [-.085, 0], step: .082, drop: .024, lift: .045, up: 1.345, low: .2505, back: .0835, w: .236,    // e = เลื่อนเก็บตอนเดินทาง, step = ขับสอดเข้าไปอีกเท่านี้ตอนตักแถวใน, low = ใต้งาอยู่ต่ำกว่าหัวหมุดเท่านี้
  vy: 1.1, ve: .6, acc: 2.0, run: .8, jolt: .55, cage: 1.5, mast: [-.1275, -.0905, .134, 1.50], out: .176, lim: .215   // out = ถอยออกหลังตั้งหมุด, lim = เยื้องกลางแท่นได้เท่านี้
};
export function megaFit(r) {
  const M = r.mega; if (!M || M.pin) return false; M.pin = { Y: [PG.up, PG.up], y: PG.up, vy: [0, 0], e: PG.e[0], g: 0, gate: 0, h: [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ k, r: k >> 2, c: k & 3, d: (k & 3) >> 1, it: null, o: [0, 0], y: PG.up })), job: null, aim: null, spot: null, full: false, wait: 0, scan: 0, jolt: 0, v: [0, 0], ok: new Map(), n: 0 };
  for (const k of [r.mi.m, ...r.mi.p, ...r.mi.e]) r.b.shapes[k].collisionFilterMask = r.mi.hard; return true;
}
const pf = (P, h) => PG.row[h.r] + P.e, pl = h => PG.col[h.c], held = P => P.h.filter(h => h.it);
export const megaLoad = r => !!(r.mega && r.mega.pin && r.mega.pin.h.some(h => h.it));
export const megaPinInfo = (S, r) => { const P = r.mega && r.mega.pin; if (!P) return null; const f = S.fort[r.s]; return { n: held(P).length, job: P.job && P.job.k, st: P.job && P.job.s, aim: !!P.aim, two: P.aim && P.aim.L.length > 1, spot: P.spot != null, left: S.items.filter(i => onShelf(r, i)).length, end: atEnd(r), shelf: Math.abs(r.z) > .70 && r.x * r.s > .25 && r.x * r.s < 1.55, block: f.x * r.s > 1.12 && Math.abs(f.z) < .62 } };
export const megaPinN = r => r.mega && r.mega.pin ? held(r.mega.pin).length : 0;
const onShelf = (r, i) => i.kind === 'pin' && i.own === r.s && i.st === 'free' && i.p.y > .86 && i.p.y < .94 && Math.abs(Math.abs(i.p.z) - D.resZ) < .03 && i.b.quaternion.vmult(YAX).y > .985;
// ท่าสุดทางตอนสอดงาไม่ทับโครงสนาม (หุ่นหันตรงกำแพงเสมอ คิดเป็นกล่องตรงแกน) รวมครึ่งรางที่ลดลงมา
const SHELL = [[-.1275, .080, .046, .664, .2485], [-.2485, -.1275, .004, .075, .2485], [.017, .073, .001, .053, .2485], [.080, .2485, .355, .545, .2485], [-.1275, -.0905, .690, PG.mast[3], PG.mast[2]]];
function stand(S, P, x, z, t, d) {
  const k = Math.round(x * 500) + ',' + Math.round(z * 500) + ',' + d; if (P.ok.has(k)) return P.ok.get(k); const hit = (f0, f1, h0, h1, l0, l1) => { const z0 = z + t * f0, z1 = z + t * f1, a = Math.min(z0, z1) + .002, b = Math.max(z0, z1) - .002, u = Math.min(-t * l0, -t * l1) + x + .002, w = Math.max(-t * l0, -t * l1) + x - .002; return S.statics.some(q => w > q[0] && u < q[1] && b > q[4] && a < q[5] && h1 > q[2] && h0 < q[3]) };
  const ok = !SHELL.some(([f0, f1, h0, h1, w]) => hit(f0, f1, h0, h1, -w, w)) && !hit(-.05, MG.W, D.resY + .012, 1.10, d ? .002 : -PG.w, d ? PG.w : -.002); P.ok.set(k, ok); return ok;
}
// หมุดบนชั้นที่ตักได้ต่อไป: ทีละคู่ แถวในก่อนแถวหน้า คู่ฝั่งกลางสนามใช้ครึ่งรางด้านใน คู่ฝั่งท้ายสนามใช้ครึ่งด้านนอก จึงเก็บครบ 8 ได้ไม่ว่าเริ่มจากคู่ไหน
export function pinAim(S, r, far = false) {
  const M = r.mega, P = M.pin; if (!P) return null; const I = S.items.filter(i => onShelf(r, i) && !(i.cd > S.t) && (far ? S.open(i, r) : 1)); if (!I.length) return null;
  const got = (d, w) => P.h.some(h => h.d === d && h.r === w && h.it), G = []; for (const d of [0, 1]) if (!got(d, 1)) { const w = got(d, 0) ? 1 : 0; G.push({ d, w, L: P.h.filter(h => h.d === d && h.r === w) }) } if (!G.length) return null;
  const sets = []; for (const t of [-1, 1]) { const L = I.filter(i => i.p.z * t > 0).sort((a, b) => -t * (a.p.x - b.p.x)); for (let k = 0; k < L.length; k++) { const n = L[k + 1], two = n && Math.abs(Math.abs(L[k].p.x - n.p.x) - .12) < .006 && Math.abs(L[k].p.z - n.p.z) < .010; sets.push({ t, L: two ? [L[k], n] : [L[k]] }); if (two) k++ } }   // เรียงจากซ้ายไปขวาของหุ่นตอนหันหากำแพง
  let best = null, bd = 99; const pose = (q, g, H) => {
    const t = q.t, m = f => q.L.reduce((a, i, k) => a + f(i, k), 0) / q.L.length, x = m((i, k) => i.p.x + t * pl(H[k])), zf = m(i => i.p.z) - t * PG.row[g.w]; if (!stand(S, P, x, zf, t, g.d)) return;
    if (S.items.some(i => i.kind === 'pin' && i.st === 'free' && !q.L.includes(i) && i.p.y > .7 && i.p.z * t > 1.1 && Math.abs(t * (x - i.p.x) - (g.d ? .119 : -.119)) < .168)) return; const c = m(i => i.p.x) * r.s, inner = c < D.resX, side = x * r.s > c;
    let d = Math.abs(x - r.x) + (far ? Math.abs(zf - r.z) * .8 : 0) + (inner === side ? 0 : 1.5) + (q.L.length < 2 ? .6 : 0); if (P.aim && P.aim.L[0].it === q.L[0] && P.aim.d === g.d) d -= .05; if (d < bd) { bd = d; best = { x, z: zf - t * (g.w ? 0 : PG.step), zf, t, H: -t * PI / 2, d: g.d, w: g.w, L: q.L.map((it, k) => ({ it, h: H[k] })) } }
  };
  for (const q of sets) if (far || r.z * q.t > .55) for (const g of G) { if (q.L.length > 1) pose(q, g, g.L); else for (const h of g.L) pose(q, g, [h]) } return best;
}
// ที่ว่างบนแท่นวางหมุดที่ใกล้ที่สุดซึ่งรางทั้งแผงลงได้โดยไม่โดนหมุดที่ยืนอยู่ก่อน (คืนค่า z ของกลางหุ่น)
export function pinSpot(S, r, z0 = r.z) {
  if (!megaLoad(r)) return null; const J = S.items.filter(i => i.kind !== 'flag' && i.st === 'free' && i.p.x * r.s > 2.03 && Math.abs(i.p.z) < .62 && i.p.y > .36 && i.p.y < .8); let b = null;
  for (let k = 0; k <= 43; k++) { const z = -PG.lim + k * PG.lim * 2 / 43; if (J.every(i => Math.abs(i.p.z - z) > PG.w + (i.b.quaternion.vmult(YAX).y > .9 ? .052 : .15)) && (b == null || Math.abs(z - z0) < Math.abs(b - z0))) b = z } return b;
}
const endGap = r => D.pinX - F - r.x * r.s, endH = r => r.s < 0 ? PI : 0;
const atEnd = r => Math.abs(wrap(endH(r) - r.h)) < .25 && Math.abs(r.z) < .60 && endGap(r) < .75;
const underEnd = r => Math.abs(wrap(endH(r) - r.h)) < .6 && Math.abs(r.z) < .74 && r.x * r.s + MG.W > D.pinX - .012;
function pins(S, r, M, live) {
  const P = M.pin; if (!P) return; const v = r.b.velocity, H = held(P);
  // ตอนวิ่งหมุดถูกขังด้วยผนังราง คานกันล้มหน้า และแผ่นหลัง ชนที่ความเร็วเดินทางหมุดแค่โยกแล้วกลับลงเบ้า จะหล่นก็ต่อเมื่อโดนกระแทกตอนคานเปิดอยู่ หรือแรงเกิน cage
  P.jolt = P.jolt * Math.exp(-DT / .04) + Math.max(0, Math.min(hyp(v.x - P.v[0], v.z - P.v[1]), Math.max(hyp(...P.v), hyp(v.x, v.z))) - PG.acc * DT * 1.3); if (H.length && P.jolt > (P.gate < .2 ? PG.cage : PG.jolt)) { for (const h of H) pinDrop(S, r, h, P.v); P.job = null; P.wait = S.t + 1; if (r.human) S.say('info', { txt: 'ชนแรงเกินไป หมุดหล่นจากราง' }) } P.v = [v.x, v.z];
  if ((P.scan -= DT) <= 0) { P.scan = .05; const on = live && r.suck !== false && !r.tow && P.wait < S.t; P.aim = on && Math.abs(r.z) > .55 && r.x * r.s > .15 && r.x * r.s < 1.7 ? pinAim(S, r) : null; P.spot = live && H.length && atEnd(r) ? pinSpot(S, r) : null; P.full = P.spot == null && atEnd(r) && S.items.some(i => i.kind === 'pin' && i.st === 'free' && i.p.x * r.s > 2.05 && i.p.y > .4 && Math.abs(i.p.z - r.z) < .33) }
  let Y = [PG.up, PG.up], e = PG.e[0], g = 0; const J = P.job, sp = hyp(v.x, v.z), A = P.aim, turn = Math.abs(r.b.angularVelocity.y), still = (a, b) => Math.abs(a - b) < .002;
  if (J) {
    J.t += DT; if (J.s !== J.q) { J.q = J.s; J.t = 0 } const ok = live && hyp(r.x - J.x, r.z - J.z) < .02 && J.t < 4;
    if (J.k === 'pick') {
      const d = J.d; g = J.w ? PG.lift : 0;
      if (J.s === 'set') { if (!ok) J.s = 'up'; else if (still(P.e, e) && still(P.g, g)) J.s = 'down' }
      if (J.s === 'down') { Y[d] = J.y; if (!ok || J.L.some(q => q.it.st !== 'free')) J.s = 'up'; else if (P.Y[d] <= J.y + 1e-4) J.s = 'in' }
      if (J.s === 'in') {   // สอดงาเข้าใต้ท้องหมุด: รางเลื่อนออก แล้วหุ่นขับเข้าส่วนที่เหลือ
        Y[d] = J.y; e = PG.e[1]; const [u, w] = S.loc(r, J.x, J.zf); if (Math.abs(w) > .0034 || Math.abs(wrap(J.H - r.h)) > .04 || J.L.some(q => q.it.st !== 'free' || q.it.b.quaternion.vmult(YAX).y < .97)) { for (const { it } of J.L) if (it.st === 'free') { it.b.wakeUp(); it.b.velocity.x += v.x * .6; it.b.velocity.z += v.z * .6; it.cd = S.t + 1.5 } J.s = 'up' }
        else if (J.quit) { e = PG.e[0]; if (S.loc(r, J.x, J.z)[0] > -.004 && still(P.e, e)) { J.s = 'up'; P.wait = S.t + .4 } }
        else if (Math.abs(u) < .003 && still(P.e, e)) { for (const { it, h } of J.L) { const [f, l] = S.loc(r, it.p.x, it.p.z), q = it.b.quaternion.clone(); S.take(it); it.st = 'bay'; it.rob = r; it.res = null; it.R = relQ(r, q); it.V = [0, 0, 0]; it.W = [0, 0, 0]; h.it = it; h.o = [f - pf(P, h), l - pl(h)]; h.y = it.p.y + .145 } S.say('grab', { r }); J.s = 'up' }
      }
      if (J.s === 'up') { if (P.Y[d] < J.y + .08) e = P.e; else if (P.Y[d] < J.y + .10) e = PG.e[1]; if (P.Y[d] > 1.28) { P.job = null; P.scan = 0 } }
    } else {
      e = PG.e[1]; const y = D.pinY + PG.hp - PG.drop;
      if (J.s === 'set') { if (!ok) P.job = null; else if (still(P.e, e) && still(P.g, 0)) J.s = 'down' }
      if (J.s === 'down') { Y = [y, y]; if (P.Y[0] <= y + 1e-4 && P.Y[1] <= y + 1e-4 && (J.hold = (J.hold || 0) + DT) > .06) { for (const h of held(P)) { const i = h.it; let [x, z] = S.pt(r, pf(P, h) + h.o[0], pl(h) + h.o[1]); const X = r.s * (D.pinX - F + PG.row[h.r]); if (Math.abs(x - X) < .004) x = X; h.it = null; S.free(i, x, D.pinY + .1452, z, 0); const Q = yawQ(r.h).mult(i.R); Q.normalize(); i.b.quaternion.copy(Q); i.p.set(x, D.pinY + .1452, z); i.done = 1; i.cd = S.t + 2; P.n++ } S.say('thud', { v: 1, r }); J.s = 'out' } }
      if (J.s === 'out') { Y = [y, y]; if (S.loc(r, J.x1, r.z)[0] > -.004) { J.s = 'up'; P.wait = S.t + .5 } }
      if (J.s === 'up' && P.Y[0] > .95) P.job = null;
    }
  } else if (live && !r.tow) {
    const near = A && Math.abs(wrap(A.H - r.h)) < .3 && Math.abs(r.x - A.x) < .5 && Math.abs(r.z - A.z) < .5; if (P.spot != null && endGap(r) < .5) e = PG.e[1]; if (near && A.w) g = PG.lift;
    if (near && sp < .07 && turn < .12 && Math.abs(wrap(A.H - r.h)) < .03) {   // งาอยู่ตรงช่องหน้าหมุดแล้ว
      const L = A.L.map(({ it, h }) => ({ it, h })); if (Math.abs(S.loc(r, A.x, A.z)[0]) < .009 && L.every(o => Math.abs(S.loc(r, o.it.p.x, o.it.p.z)[1] - pl(o.h)) < .0026)) P.job = { k: 'pick', s: 'set', L, d: A.d, w: A.w, H: A.H, x: A.x, z: A.z, zf: A.zf, y: Math.min(...L.map(q => q.it.p.y)) + .145 - PG.drop, t: 0 };
    } else if (P.spot != null && sp < .06 && turn < .10) {
      const q = endGap(r), a = wrap(endH(r) - r.h); if (q < .0028 && q > -.003 && Math.abs(a) < .012 && Math.abs(r.z - P.spot) < .006 && M.b < .255) P.job = { k: 'put', s: 'set', x: r.x, z: r.z, x1: r.s * (D.pinX - F - PG.out), t: 0 };
    }
  }
  if (Math.min(...P.Y) < .97) e = PG.e[1];   // รางอยู่ต่ำกว่าหลังคาตัวหุ่น: ห้ามเลื่อนกลับเข้าหาตัว
  const go = (a, b, m) => a + clamp(b - a, -m, m); P.e = go(P.e, clamp(e, ...PG.e), PG.ve * DT); P.g = go(P.g, g, .5 * DT); P.gate = go(P.gate, P.job || P.e > PG.e[0] + .004 ? 1 : 0, 8 * DT);
  for (const k of [0, 1]) { const y = Y[k], q = P.vy[k] = clamp(clamp(y - P.Y[k], -PG.vy * DT, PG.vy * DT) / DT, P.vy[k] - 9 * DT, P.vy[k] + 9 * DT), d = y - P.Y[k], u = Math.min(Math.abs(q), Math.sqrt(2 * 8 * Math.abs(d)) + .02) * DT; P.Y[k] = Math.abs(d) <= u || Math.abs(d) < 1e-5 ? y : P.Y[k] + Math.sign(d) * u } P.y = Math.min(...P.Y);
  const c = 1 - Math.exp(-DT * 12); for (const h of P.h) { if (h.it && !P.job) { h.o[0] -= h.o[0] * c; h.o[1] -= h.o[1] * c } const y = P.Y[h.d] + (h.r ? 0 : P.g); h.y = h.it && P.Y[h.d] < PG.up - .012 ? Math.max(y, support(S, r, P, h)) : y } megaPins(S, r);
  const b = r.b; r.mi.p.forEach((k, d) => b.shapeOffsets[k].set((PG.back + MG.W) / 2 + P.e, P.Y[d] + (.09 - PG.low) / 2, (d ? 1 : -1) * (PG.w + .002) / 2));
}
// ความสูงหัวหมุดเมื่อฐานหมุดในรางแตะของข้างใต้แล้ว: หมุดยืนอยู่ตรงนั้น งาลดต่อได้
function support(S, r, P, h) {
  const [x, z] = S.pt(r, pf(P, h) + h.o[0], pl(h) + h.o[1]), R = .034; let y = 0; for (const a of S.statics) if (x + R > a[0] && x - R < a[1] && z + R > a[4] && z - R < a[5] && a[3] - a[2] > .012 && !(Math.abs(a[3] - D.pinY - .010) < .003)) y = Math.max(y, a[3]); return y + PG.hp;
}
function pinDrop(S, r, h, v) { const i = h.it, [x, z] = [i.p.x, i.p.z], y = i.p.y, Q = i.q ? i.q.clone() : yawQ(0); h.it = null; S.free(i, x, y, z, 0); i.b.quaternion.copy(Q); i.b.velocity.set(v[0], 0, v[1]); i.p.set(x, y, z); i.cd = S.t + 1.5 }
export function megaPins(S, r) { const P = r.mega.pin; if (P) for (const h of P.h) if (h.it) { const i = h.it; i.X = [pf(P, h) + h.o[0], h.y - PG.hp / 2, pl(h) + h.o[1]]; S.bayPose(r, i) } }
// ช่วยเข้าแนวตอนผู้เล่นกำลังขับเข้าหาชั้นหมุดหรือแท่นวาง: เบรกให้พอดี เลื่อนข้างให้ตรง และจอดนิ่งระหว่างรางขึ้นลง
function pinGuide(S, r, M, f, l) {
  const P = M.pin; if (!P) return null; const br = d => Math.sqrt(2 * 1.5 * Math.max(0, d)); if (P.job) {
    const J = P.job; if (J.s === 'in') { const [u, w] = S.loc(r, J.x, J.zf), [q] = S.loc(r, J.x, J.z), k = clamp(w * 6, -.05, .05); if (f < -.05) J.quit = 1; else if (f > .05) J.quit = 0; if (J.quit) return [f < -.05 ? clamp(q * 6, -.3, 0) - (q < -.002 ? .02 : 0) : 0, k]; return [f > .05 && P.e > -.04 ? clamp(u * 7, -.05, Math.min(.35, br(u) + .015)) : 0, k] }   // กดเดินหน้าค้าง = สอดต่อ ปล่อย = หยุดรอ ถอย = เลิกตัก
    if (J.s === 'out') { const [u] = S.loc(r, J.x1, r.z), w = S.loc(r, r.x, J.z)[1]; return [hyp(f, l) > .05 ? -Math.min(.4, br(-u) + .03) : 0, clamp(w * 6, -.05, .05)] }
    const [u, w] = S.loc(r, J.x, J.z), k = J.s === 'up' ? 0 : 1; return [clamp(u * 6, -.05, .05) * k, clamp(w * 6, -.05, .05) * k];
  }
  if (r.tow || hyp(f, l) < .05) return null; const turnTo = H => { if (r.hold != null) r.hold += clamp(wrap(H - r.hold), -DT, DT) }, A = P.aim;
  if (P.spot != null) {
    const g = endGap(r), w = (P.spot - r.z) * Math.cos(endH(r)); if (g > .55 || f < .05) return f < -.05 ? [f, underEnd(r) ? l * .2 : l] : null; turnTo(endH(r)); l = Math.sign(w) * Math.min(.45, Math.abs(w) * 7); f = Math.min(f, br(g - .001) + .02); if (g < .0012) f = clamp((g - .001) * 10, -.1, 0); if (Math.abs(w) > .012 || M.b > .262 || P.e < -.002) f = Math.min(f, clamp((g - .20) * 6, -.2, 1)); return [f, l];
  }
  if (P.full && f > .05) f = Math.min(f, Math.max(-.1, br(endGap(r) - .03) - (endGap(r) < .03 ? .1 : 0))); if (underEnd(r)) return [f, 0];   // ลูกกลิ้งหน้ายังอยู่ใต้แท่นและหมุดยืนอยู่ตรงหน้า: ออกได้ทางถอยหลังอย่างเดียว
  if (P.full) return [f, l]; if (A && Math.abs(wrap(A.H - r.h)) < .25 && Math.abs(r.z) > .60) {
    const [u, w] = S.loc(r, A.x, A.z);
    if (f > .08 && Math.abs(l) < f * .6 && Math.abs(w) < .26 && u > -.12 && u < .75) { turnTo(A.H); l = Math.abs(w) > .0015 ? Math.sign(w) * Math.min(.45, Math.abs(w) * 7 + .01) : 0; f = Math.min(f, br(u - .001) + .02); if (Math.abs(w) > .03) f = Math.min(f, Math.max(0, br(u - .10))); if (u < .002) f = clamp(u * 8, -.25, .02); return [f, l] }
    if (Math.abs(l) > .08 && Math.abs(f) < Math.abs(l) * .6 && Math.abs(u) < .16 && Math.abs(w) < .5 && (w * l > 0 || Math.abs(w) < .02)) { turnTo(A.H); l = Math.sign(w) * Math.min(Math.abs(l), br(Math.abs(w) - .001) + .02); if (Math.abs(w) < .002) l = 0; return [clamp(u * 5, -.3, .3), l] }
  }
  return null;
}
// คอมขับเอง: ตักหมุดบนชั้นให้ครบทีละคู่ แล้วไปตั้งบนแท่นทีเดียว
function* pinRun(S, r) {
  const s = r.s, P = r.mega.pin, t0 = S.t; let miss = 0, idle = 0; r.suck = true; const block = () => { const f = S.fort[s]; return f.x * s > 1.16 && Math.abs(f.z) < .75 }, push = (f, h) => S.drive(r, Math.cos(h) * f, -Math.sin(h) * f, 0);
  if (block() && !megaPinN(r) && !S.robots.some(o => o.tow && o.s === s)) { r.pull = S.t + 9; for (let k = 0; k < 2 && block(); k++) { yield* S.towTo(r, 1.0, 0); r.tow = null; yield } r.pull = 0 }   // ป้อมจอดขวางหน้าแท่นวาง: ลากออกก่อน
  while ((miss < 4 || megaPinN(r) < 8 && idle < 9) && S.t - t0 < 60 && !(S.phase === 'final' && S.left < 16)) {
    P.wait = 0; const A = pinAim(S, r, true); if (!A) { if (megaPinN(r) < 8 && idle < 9 && !(S.phase === 'final' && S.left < 28) && S.items.some(i => onShelf(r, i))) { idle += .25; miss = Math.min(miss, 2); yield* S.wait(.25); continue } break } for (const q of A.L) q.it.res = r; const n = megaPinN(r), near = Math.abs(wrap(A.H - r.h)) < .1 && Math.abs(r.z - A.z) < .14;
    if (near) yield* S.leg(r, A.x, A.z, A.H, .7, 2.5); else { if (Math.abs(r.z) > 1.0) yield* S.leg(r, n ? s * Math.max(.84, r.x * s) : r.x, Math.sign(r.z) * .90, r.h, .7, 1.6); const f = S.fort[s], fz = Math.abs(f.x - A.x) < .64 ? f.z * A.t : 0; if (fz > .44 && fz < 1 && !S.robots.some(o => o.tow && o.s === s)) { for (const q of A.L) q.it.res = null; r.pull = S.t + 9; yield* S.towTo(r, 1.0, 0); r.tow = null; r.pull = 0; idle += 1; yield; continue }   // ป้อมจอดชิดหน้าชั้น: ลากออก
      if (!(yield* S.go(r, A.x, A.t * clamp(fz + .36 + MG.W + .03, .92, Math.abs(A.z)), A.H, 7, .05))) { miss++; for (const q of A.L) { q.it.cd = S.t + 1.2; q.it.res = null } idle += .6; yield* S.wait(.3); continue } yield* S.leg(r, A.x, A.z, A.H, .6, 2) }
    for (let t = 0; t < 3 && megaPinN(r) === n; t += DT) { if (P.job) push(.4, r.h); else { const [dx, dz] = [A.x - r.x, A.z - r.z]; S.drive(r, clamp(dx * 5, -.2, .2), clamp(dz * 5, -.2, .2), clamp(wrap(A.H - r.h) * 6, -1, 1)) } yield } while (P.job) yield; if (megaPinN(r) === n) { miss++; for (const q of A.L) { q.it.cd = S.t + 4; q.it.res = null } }
  }
  for (const i of S.items) if (i.res === r && i.kind === 'pin') i.res = null; if (!megaPinN(r)) return miss < 4;
  if (Math.abs(r.z) > 1.0) yield* S.leg(r, r.x, Math.sign(r.z) * .92, r.h, .7, 1.2);
  // จุดตั้งต้นหน้าแท่นเลื่อนตามตะกร้า ตะกร้าไหลเข้ามาใกล้เกินก็ลากออกอีกรอบ (หมุดอยู่ในรางไปด้วยได้)
  const gx = () => { const f = S.fort[s]; return s * clamp(Math.abs(f.z) < .70 ? f.x * s + .36 + MG.W + .03 : 0, 1.66, 1.80) };
  for (let k = 0; k < 7 && megaPinN(r); k++) { if (block() && !S.robots.some(o => o.tow && o.s === s)) { r.pull = S.t + 9; yield* S.towTo(r, .98, 0); r.tow = null; r.pull = 0; yield } const z = pinSpot(S, r, clamp(r.z, -.1, .1)); if (z == null) return true; if (!(yield* S.go(r, gx(), z, endH(r), 7, .05))) { yield* S.wait(.4); continue } for (let t = 0; t < 4 && megaPinN(r); t += DT) { S.drive(r, s * .5, 0, 0); yield } while (P.job) { S.drive(r, -s * .4, 0, 0); yield } yield* S.leg(r, gx(), r.z, endH(r), .7, 1.4) }
  return true;
}
/* ---------- ช่วยผู้เล่นเข้าแนว ---------- */
// คืนความเร็วในพิกัดสนามหลังช่วยเลื่อนข้างเข้าแนวหอ ตะกร้า โต๊ะ และเสากรวย กับหยุดนิ่งชั่วครู่ตอนวางของ
const ROOM = [[-.1275, .079, .046, .54, -.2485, .2485], [-.2485, -.1275, .010, .075, -.2485, .2485], [.017, .073, .010, .046, -.2485, .2485], [-.1275, -.0905, .69, 1.10, -.134, .134]];
function ahead(S, r, ux, uz) {   // ระยะว่างข้างหน้าในทิศที่กำลังไป (สูงสุดเท่าระยะเบรก)
  const M = r.mega, B = [...ROOM, [F, MG.W, Math.min(...M.a) - .02, M.b + .02, -MG.W, MG.W]], x = r.x, z = r.z, hit = d => { r.x = x + ux * d; r.z = z + uz * d; const m = B.reduce((a, q) => a + S.solid(r, q), 0); r.x = x; r.z = z; return m }, base = hit(0); let o = .30; for (let d = .02; d <= .28; d += .04) if (hit(d) > base + .0015) { o = d - .02; break } return o;
}
export function megaGuide(S, r, tx, tz, live) {
  const v = guide(S, r, tx, tz, live); if (!live) return v;
  // มีหมุดห้อยอยู่: มองทางวิ่งข้างหน้า เจอของแข็งแล้วเบรกให้เหลือแค่แตะเบา ๆ หมุดจึงไม่หลุด
  if (megaLoad(r)) { const L = hyp(v[0], v[1]); if (L > .28) { const d = ahead(S, r, v[0] / L, v[1] / L), k = Math.max(.28, Math.sqrt(2 * 1.5 * Math.max(0, d - .02))) / L; if (k < 1) { v[0] *= k; v[1] *= k } } }
  // มุมไหนของตัวหุ่นใกล้ขอบโต๊ะ ไม่ว่าหันทางไหน เบรกก่อนชนให้แตะพอดี
  const s = Math.sign(r.x) || r.s, c = Math.cos(r.h), n = Math.sin(r.h); if (v[0] * s < 0 && Math.abs(r.x) < .75) { let g = 9; for (const [f, w] of [[F, MG.W], [MG.back, MG.W]]) for (const e of [-1, 1]) { const x = (r.x + f * c + e * w * n) * s, z = r.z - f * n + e * w * c; if (Math.abs(z) < 1.32) g = Math.min(g, x - EDGE) } if (g < .14) v[0] = -s * Math.min(Math.abs(v[0]), Math.max(.07, g * 8)) }
  return v;
}
// ชิ้นไหนของหุ่นเริ่มเบียดเข้าของแข็งเกินไม่กี่มม. (เช่น หมุนตอนลูกกลิ้งยังอยู่ในตะกร้า): ตัดเฉพาะแรงที่ทำให้เบียดลึกขึ้น ถอยหรือหมุนกลับได้ปกติ
export function megaHold(S, r, tx, tz, tw) {
  { const P = r.mega.pin, J = P && P.job; if (!J && P && underEnd(r)) tw = clamp(wrap(endH(r) - r.h) * 6, -.4, .4); if (J) tw = J.s === 'up' ? 0 : clamp(wrap((J.k === 'put' ? endH(r) : Math.round(r.h / (PI / 2)) * PI / 2) - r.h) * 6, -.3, .3) }
  const T = r.tow; if (T || (Math.abs(tw) < .05 && hyp(tx, tz) < .05)) return [tx, tz, tw]; const deep = () => { let m = 0; for (const { c, h } of megaShell(r)) { const e = S.solid(r, [c[0] - h[0], c[0] + h[0], c[1] - h[1], c[1] + h[1], c[2] - h[2], c[2] + h[2]]); if (e > .003) m += e } return m };
  const a = deep(); if (a < .005) return [tx, tz, tw]; const { h, x, z } = r;
  const at = (dx, dz, dh) => { const p = r.b.position, X = p.x, Z = p.z, H = r.h; r.x = x + dx; r.z = z + dz; r.h = h + dh; const v = deep(); r.x = x; r.z = z; r.h = H; return v };
  if (Math.abs(tw) > .05 && at(0, 0, Math.sign(tw) * .012) > a + 1e-4) { tw = 0; r.b.angularVelocity.y *= .3 } const v = hyp(tx, tz); if (v > .05 && at(tx / v * .004, tz / v * .004, 0) > a + 1e-4) tx = tz = 0; return [tx, tz, tw];
}
function guide(S, r, tx, tz, live) {
  const M = r.mega, c = Math.cos(r.h), n = Math.sin(r.h); let f = tx * c - tz * n, l = tx * n + tz * c; if (!live) return [tx, tz]; const ret = () => [f * c + l * n, -f * n + l * c]; { const g = pinGuide(S, r, M, f, l); if (g) { [f, l] = g; return ret() } }
  if (M.rel && M.rel.s === 'go' && M.rel.far) return [0, 0];
  if (M.rel && M.rel.s === 'go') { f = -clamp((M.rel.back - (Math.abs(r.x) - F)) * 14, 0, .3); l = 0; return ret() }
  if (M.back > 0) { M.back -= DT; const e = .1185 - (Math.abs(r.x) - F); if (e > 0 && f > -.1) { f = -Math.min(.25, e * 14); l *= .3; return ret() } }
  if (M.ins) { const [pf, pl] = S.loc(r, M.ins.P.x, M.ins.P.z), on = M.ins.s === 'down' || M.ins.s === 'up' || M.ins.u.y < .57; if (on || f < .25) { f = clamp((pf - MG.cf) * 6, -.12, .12); l = 0; return ret() } }
  if (M.rel && M.rel.s === 'floor') { f *= .1; l *= .1; return ret() }
  if (f > .05 && M.mode === 'table' && Math.min(...M.a) < .34) { const t = atTable(r); if (t && t.gap < .20 && t.gap > .10) { f = -.2; l *= .2; return ret() } }   // ลูกกลิ้งล่างยังต่ำและจ่อขอบโต๊ะอยู่: ถอยนิดเดียวให้มันยกพ้นก่อน
  if (M.brush && f > 0) { const t = atTable(r); if (t && t.gap < M.brush + .05) { f = clamp((t.gap - M.brush) * 8, -.25, .2); l *= .2; return ret() } }   // มีของค้างหน้าโต๊ะ: ไม่บีบมันไว้ รอให้ใบกวาดปัดออกข้างก่อนแล้วค่อยเข้าต่อ
  if (!(r.human && S.phase === 'auto') && r.sweep > 0 && !r.tow) {   // กดปัดค้าง: ลูกกลิ้งคาบของครบแล้วถอยให้พ้นขอบโต๊ะ/ชั้นตะกร้าเอง ของจึงลงเข้าตัวได้ทันที
    const U = r.bay.filter(i => i.up && (i.mk === 'draw' || i.mk === 'down')); if (U.length) { if (U.every(i => i.mk === 'draw' ? Math.abs(i.X[0] - MG.f0) < .004 : 1)) { f = U.some(i => i.mk === 'draw') ? -1 : U.some(i => i.X[1] > MG.Y[0] + .02) ? Math.min(f, 0) : f; if (f < 0) l *= .2 } else { f = Math.min(f, .1); l *= .2 } return ret() }
  }
  if (r.human && S.phase === 'auto' || r.tow || Math.abs(r.cmd.w) > .01) return ret();
  const s = Math.sign(r.x) || r.s, H = s < 0 ? 0 : PI, e = wrap(H - r.h), slide = (d, hold, fast) => { if (Math.abs(d) > .002) l += Math.sign(d) * Math.min(fast ? .8 : .45, Math.abs(d) * 8); if (hold != null && r.hold != null) r.hold += clamp(wrap(hold - r.hold), -DT, DT) }, Z = Math.cos(H);   // Z = ทิศขวาของหุ่นในแกน z
  if (f > .12 && Math.abs(l) < f * .5 && S.cfg.assist !== false) {
    if (Math.abs(e) < .22 && Math.abs(r.x) < .95) {
      if (Math.abs(r.z) < .17) { slide(clamp(-r.z * Z, -.2, .2) * (Math.abs(r.z) > .003 ? 1 : 0), H); const near = Math.abs(r.x) - .2065; if (Math.abs(r.z) > .034 && Math.abs(r.x) < .44) f = Math.min(f, .15); else if (near < .25) f = Math.min(f, Math.max(.12, near * 7)) }
      else if (Math.abs(r.z) > .46 && Math.abs(r.z) < 1.13 && Math.abs(r.x) < .72) { const a = Math.abs(r.z); let t = clamp(a, .566, 1.029); if (r.sweep > 0) { const e = Math.sign(r.z), I = S.items.filter(i => i.st === 'free' && (isB(i) || i.kind === 'cone') && i.p.y > .29 && Math.abs(i.p.x) < .13 && i.p.z * e > .3).map(i => i.p.z * e), n = m => I.filter(z => Math.abs(z - m) < .27).length; if (I.length) { t = [.69, .91].sort((p, q) => n(q) - n(p) || Math.abs(p - a) - Math.abs(q - a))[0]; if (Math.abs(t - a) > .04 && Math.abs(r.x) < .46) f = Math.min(f, .12) } } slide((t - a) * Math.sign(r.z) * Z, H, r.sweep > 0); const near = Math.abs(r.x) - F - EDGE; if (near < .14) f = Math.min(f, Math.max(.07, near * 8)) }
    } else { const q = S.fort[r.s], [u, v] = S.loc(r, q.x, q.z), k = wrap((q.yaw - r.h) * 4) / 4; if (u > .3 && u < .95 && Math.abs(v) < .16 && Math.abs(k) < .25 && M.mode === 'fort') { slide(v, r.h + k); if (Math.abs(v) > .034 && u < .58) f = Math.min(f, .12) } }
  } else if (f < -.08 && Math.abs(l) < -f * .6 && M.cup.some(u => u.it) && S.cfg.assist !== false) {   // ถอยเข้าเสากรวย: เบรกให้เสาหยุดตรงกลางหัวดูดพอดี
    const P = posts(S, r); if (P && P.f < MG.cf + .02 && P.f > -.95 && Math.abs(P.l) < .16) { const d = MG.cf - P.f; slide(P.l * (Math.abs(P.l) > .012 ? 1 : 0)); f = Math.max(f, -Math.min(1, Math.sqrt(2 * 3.2 * Math.max(0, d)) * .9 + (d > .004 ? .03 : 0))); if (d < .004) f = clamp(-d * 8, -.03, .1); const k = wrap((r.s < 0 ? 0 : PI) - r.h); if (Math.abs(k) < .3 && r.hold != null) r.hold += clamp(wrap(r.h + k - r.hold), -DT, DT) }
  }
  return ret();
}
// จะปล่อยบล็อกแต่มีของค้างบนพื้นระหว่างแผงหน้ากับโต๊ะ: ใบกวาดล่างปัดออกข้างที่ใกล้กว่า หุ่นจึงชิดโต๊ะได้
function sideways(S, r, M) {
  const way = d => { const z = Math.abs(r.z + Math.cos(r.h) * d * .33); return z > .40 && z < 1.13 };   // ข้างที่ปัดไปแล้วไม่ติดเสาหอหรือชั้นข้างสนาม
  M.bt = M.brush ? (M.bt || 0) + DT : 0; M.brush = 0; const t = atTable(r), c = Math.cos(r.h), n = Math.sin(r.h); const full = total(r) >= 8, all = full || !r.suck || (M.rel && !M.rel.fl && M.rel.s === 'stage'); if (!t || t.gap < .02 || t.gap > .30 || !M.st.some(s => s[0] && s[0].kind === 'letter') || r.cmd.vx * c - r.cmd.vz * n < .08) return; const L = [];
  for (const o of S.items) if (o.st === 'free' && ((all && isB(o)) || o.kind === 'cone') && o.p.y < .15 && Math.abs(o.p.x) > .13 && S.inSlot(o) < 0) L.push(o); for (const o of S.balls) if (o.st === 'live' && o.p.y < .12) L.push(o);
  const push = (o, d) => { const v = o.b.velocity, k = 40 * DT, a = v.x * n + v.z * c, u = clamp(d * .9 - a, -k, k); o.b.wakeUp(); v.x += n * u; v.z += c * u }, out = [], go = {};
  for (const o of L) { if (Math.abs(o.p.x - r.x) > .5 || Math.abs(o.p.z - r.z) > .7) continue; const [f, l] = S.loc(r, o.p.x, o.p.z); if (f < .07 || f > .36 || Math.abs(l) > .325) { o.sd = 0; if (f > .0 && f < .36 && Math.abs(l) < .60) out.push([o, l < 0 ? -1 : 1]); continue } const e = l < 0 ? -1 : 1, d = o.sd = o.sd || (way(e) || !way(-e) ? e : -e); if (Math.abs(l) < .295) { M.brush = Math.max(M.brush, (o.kind === 'cone' ? .190 : isB(o) ? .165 : .076)); go[d] = 1 } push(o, d) }
  for (const [o, d] of out) if (go[d] && Math.abs(o.p.z) > .42 && Math.abs(o.p.z) < 1.18) { push(o, d); if (o.kind === 'cone') M.brush = Math.max(M.brush, .200) }   // ชิ้นที่ปัดพ้นไปแล้วแต่จอดขวางชิ้นถัดไป: ดันต่อให้พ้นทาง
  if (M.brush && M.bt > .8) M.brush += .05; if (M.bt > 1.3) { M.bt = 1e-3; for (const o of L) if (o.sd) o.sd = -o.sd }   // ของเกยกันจนไม่ขยับ: ถอยเปิดที่ให้อีกนิด ยังไม่ไปอีกก็ปัดออกอีกข้าง
}
/* ---------- หนึ่งจังหวะของหุ่นแบบ 3 ---------- */
const place = (r, M) => { const b = r.b, I = r.mi; I.a.forEach((k, i) => b.shapeOffsets[k].y = M.a[i]); b.shapeOffsets[I.b].y = M.b; b.shapeOffsets[I.g].z = M.c; I.c.forEach((k, i) => { const u = M.cup[i]; b.shapeOffsets[k].set(MG.cf, u.y - MG.tip, cupL(M, u)); b.shapes[k].collisionFilterMask = u.it && !(M.ins && M.ins.u === u) ? I.on : 0 }); for (const k of I.e) b.shapeOffsets[k].y = (LG.top + .003) / 2 - M.leg; b.position.y = r.y || 0; b.aabbNeedsUpdate = true };
export function megaTick(S, r, live) {
  const M = r.mega; r.sweep = live ? Math.max(0, r.sweep - DT) : 0; M.fire = Math.max(0, M.fire - DT); if (!r.human || S.phase === 'auto') r.suck = r.suck3 !== false;
  if (r.bay.some(i => i.st !== 'bay')) r.bay = r.bay.filter(i => i.st === 'bay'); for (const s of M.st) for (let k = s.length; k--;) if (!r.bay.includes(s[k])) s.splice(k, 1);
  rollers(S, r, M, live); grabFront(S, r, M, live); release(S, r, M, live); if (live) sideways(S, r, M); blocks(S, r, M, live); cups(S, r, M, live); pins(S, r, M, live); const d = M.want ? 1 : 0; M.door += clamp(d - M.door, -DT / .09, DT / .09); if (M.rel && M.rel.s !== 'undo' && M.rel.L.every(q => q.it.mk === 'port')) M.want = true;
  if (live) { pullM(S, r, M); megaCatch(S, r); lanes(S, r, M); burst(S, r) } hopper(S, r); r.ammo = r.load.length; r.ready = null;
  for (const i of r.bay) S.bayPose(r, i); M.spin = live && (r.sweep > 0 || r.suck || M.mode === 'tower') ? 1 : 0;
  place(r, M);
  // แปลงค่าที่ส่วนอื่นของเกมใช้: กล้อง ลูกศร และลำดับความสำคัญของบอต
  r.lift = .1; r.want = .1; r.conv = 0; r.push = 0;
}
/* ---------- โปรแกรม auto ---------- */
export function megaProgram(S, r) {
  const s = r.s, t0 = r.t, F0 = s < 0 ? 0 : PI, P = [], add = (txt, ...q) => P.push({ txt, q }), X = s * D.exch.x, ball = S.baller(s) === r, solo = !S.robots.some(o => o !== r && o.s === s), T = CARDS[S.card - 1], out = s * .62;
  // สามอันที่ปัดในครึ่งสนาม t: เลือกชุดใน (.69) หรือชุดนอก (.91) ที่แต้มโบนัสรวมมากกว่า ครึ่งแรกตามที่ผู้เล่นตั้งซ้าย/ขวาไว้
  const val = (t, m) => CARD_Z.reduce((a, z, i) => a + (Math.abs(z - t * m) < .25 && T[i] !== 'c' ? T[i] : 0), 0), pick = t => { const at = t === t0 ? S.autoOf(r).at || 0 : 0; return at ? (at * -s * t > 0 ? .91 : .69) : val(t, .69) > val(t, .91) ? .69 : .91 };
  const tower = first => { add(first ? 'พุ่งไปหน้าหอกลาง' : 'ไปหน้าหอกลาง', first ? 'dash' : 'go', out, 0, F0); add('มุดชิดหอ ดูดสองรางพร้อมกัน', 'mball', s * .185, 0, F0) }, table = (t, first) => {
    const z = t * pick(t), W = -t * PI / 2; add(first ? 'พุ่งไปหน้าสามอันกลาง' : 'ไปหน้าสามอันกลาง', first ? 'dash' : 'go', out, z, F0); add('ปัดทีเดียว 3 อัน เก็บเข้าตู้', 'mswp', s * .1905, z, F0, 0, out);
    if (val(t, pick(t))) { add('พาโบนัสไปหน้าโซน', 'go', X, t * .80, W); add('เข้าโซนโบนัส', 'line', X, t * (D.exch.z - MG.f0), W, .6); add('วางโบนัสหนึ่งก้อน', 'mput'); add('ถอยพ้นโซน', 'line', X, t * .72, W, .9) }
  };
  // เล่นคนเดียว: ปัด-ดูด-ปัดอีกครึ่ง, มีเพื่อน: เพื่อนดูดหอ เราปัดทั้งสองครึ่ง หรือเราดูดหอแล้วปัดครึ่งตัวเอง (เพื่อนปัดอีกครึ่ง)
  if (ball && !solo) { tower(1); table(t0) } else { table(t0, 1); if (solo) tower(0); else { const z = val(t0, pick(t0)) ? .72 : pick(t0); add('ถอยอ้อมหลังเพื่อน', 'line', s * 1.06, t0 * z, val(t0, pick(t0)) ? -t0 * PI / 2 : F0, 1); add('อ้อมหลังเพื่อนไปอีกครึ่ง', 'go', s * 1.06, -t0 * pick(-t0), F0) } table(-t0) } return S.split(r, P);
}
export function* megaOp(S, r, op, x, z, h, b) {
  const M = r.mega; if (op === 'mball') { r.intake = true; for (let t = 0, q = 0; t < 2.6; t += DT) { const d = x - r.x, e = wrap(r.s < 0 ? -r.h : PI - r.h), k = Math.abs(r.z) > .006 && Math.abs(r.x) < .52 && Math.abs(r.x) > .30 ? .25 : 1; S.drive(r, clamp(d * 9, -1, 1) * k, clamp(-r.z * 14, -.4, .4), clamp(e * 6, -1, 1)); q = Math.abs(r.b.velocity.x) < .05 && !M.flow && Math.abs(d) < .03 ? q + DT : 0; if (q > .30) break; yield } yield* S.leg(r, r.s * .62, z, h, 1, 1.6) }
  if (op === 'mswp') { r.sweep = 3; yield* S.leg(r, x, z, h, 1, 1.4); for (let t = 0; t < .5 && !(r.bay.some(i => i.mk === 'draw') && r.bay.every(i => i.mk !== 'draw' || Math.abs(i.X[0] - MG.f0) < .004)); t += DT) { S.drive(r, 0, 0, 0); yield } for (let t = 0; t < .12; t += DT) yield; yield* S.leg(r, b, z, h, 1, 1.4); r.sweep = 0; for (let t = 0; t < 1.2 && r.bay.some(i => !i.cup && i.mk !== 'stack'); t += DT) yield }
  if (op === 'mput') { r.pass = true; r.pone = 1; for (let t = 0, n = r.bay.length; t < 1.6 && r.bay.length >= n; t += DT) { S.drive(r, 0, 0, 0); yield } r.pass = false; r.pone = 0; for (let t = 0; t < .1; t += DT) yield }
}
// คุมเองนอกช่วง auto (ผู้เล่นสลับไปขับหุ่นเพื่อน): ปล่อยบล็อกที่ตรงช่อง ยิงเมื่อมีลูกพอ เก็บบล็อกของเราบนพื้น แล้วเติมลูกจากหอกลาง
// ด้านของตะกร้าเราที่ยังมีบล็อกบนชั้น และมีที่ว่างให้หุ่นเข้าไปจอดหน้าได้
function shelf(S, r, no) {
  const f = S.fort[r.s], s = r.s; if (S.robots.some(o => o.tow && o.s === s)) return null; let best = null, bd = 9; const need = new Set(S.slots(s).map(k => k.ch));
  for (let k = 0; k < 4; k++) {
    if (no.get(k) > S.t) continue; const h = wrap(f.yaw + k * PI / 2), c = Math.cos(h), n = Math.sin(h), x = f.x - c * .74, z = f.z + n * .74; if (x * s < .42 || x * s > 1.98 || Math.abs(z) > 1.18) continue;
    const m = S.items.filter(i => i.st === 'fort' && i.own === s && need.has(i.ch) && (i.p.x - f.x) * -c + (i.p.z - f.z) * n > .10).length; if (!m) continue; const q = Object.create(r); q.x = x; q.z = z; q.h = h; if (S.clear(q)[0] < .01 || S.robots.some(o => o !== r && hyp(o.x - x, o.z - z) < .55)) continue;
    const d = hyp(x - r.x, z - r.z) + Math.abs(wrap(h - r.h)) * .2 - m * .35; if (d < bd) { bd = d; best = { k, x, z, h } }
  } return best;
}
// ท่าถอยทับกรวย: กรวยไปอยู่กลางหัวดูดหลัง [จุดเริ่ม x, z, จุดจบ x, z, ทิศ]
function overCone(S, r, c) {
  const s = r.s, q = Object.create(r), o = S.robots.find(o => o !== r && o.s === s); let best = null, bd = 99;
  for (let i = 0; i < 24; i++) {
    const h = wrap(i * PI / 12), C = Math.cos(h), n = Math.sin(h), x = c.p.x - C * MG.cf, z = c.p.z + n * MG.cf, X = x + C * .30, Z = z - n * .30; if ([[x, z], [X, Z]].some(([a, b]) => a * s < .42 || a * s > 1.95 || Math.abs(b) > 1.18 || (o && hyp(a - o.x, b - o.z) < .55))) continue;
    q.h = h; q.x = x; q.z = z; if (S.clear(q)[0] < .02) continue; q.x = X; q.z = Z; if (S.clear(q)[0] < .02) continue; const d = hyp(X - r.x, Z - r.z) + Math.abs(wrap(h - r.h)) * .2; if (d < bd) { bd = d; best = [X, Z, x, z, h] }
  } return best;
}
export function* megaBrain(S, r) {
  const s = r.s, M = r.mega, F0 = s < 0 ? 0 : PI, no = new Map(), can = k => !(no.get(k) > S.t), ban = (k, t) => no.set(k, S.t + t), near = L => L.sort((a, b) => hyp(a.p.x - r.x, a.p.z - r.z) - hyp(b.p.x - r.x, b.p.z - r.z)); r.lv = {}; r.fast = true; r.pull = 0;
  while (true) {
    yield; if (S.phase === 'manual' && S.left < 9) { r.tow = null; r.pull = 0; yield* S.go(r, r.home.x, r.home.z, r.home.h, 9, .06); while (S.phase === 'manual' && !r.human) yield; return }
    if (M.pin && (S.phase === 'final' ? S.left > 24 : S.phase === 'practice') && can('pin') && (megaPinN(r) || S.items.some(i => onShelf(r, i) && S.open(i, r)))) { r.pull = 0; const ok = yield* pinRun(S, r); ban('pin', megaPinN(r) ? 1.5 : ok ? 6 : 10); continue }
    const have = new Set(r.bay.filter(i => i.kind === 'letter').map(i => i.ch)), empty = S.slots(s), need = new Set(empty.map(k => k.ch)), K = empty.filter(k => have.has(k.ch) && can('k' + k.i * k.t + k.t)), n = total(r), late = S.phase === 'manual' && S.left < 22;
    const L = near(S.items.filter(i => i.kind === 'letter' && i.own === s && i.st === 'free' && i.p.y < .1 && S.inSlot(i) < 0 && !(i.cd > S.t) && need.has(i.ch) && i.p.x * s > .36 && i.p.x * s < 1.75 && Math.abs(i.p.z) < 1.2 && S.open(i, r)))[0], up = n < 7 && !late && S.items.some(i => i.st === 'fort' && i.own === s && need.has(i.ch));
    if (up && S.left > 58 && S.phase === 'manual') r.pull = S.t + 3; const face = up ? shelf(S, r, no) : null;   // r.pull = ขอให้เพื่อนยังไม่ลากป้อมหนี จนกว่าจะเอาบล็อกลงหมด
    if (K.length && (n > 6 || (!L && !face && !(up && S.left > 58)))) {
      r.pull = 0; const a = K[0], b = K.find(k => k !== a && k.t === a.t && Math.abs(k.z - a.z) < .25), z = Math.sign(a.z) * clamp(Math.abs(b ? (a.z + b.z) / 2 : a.z), .566, 1.029); if (yield* S.go(r, s * .55, z, F0)) { yield* S.leg(r, s * .1905, z, F0, .6, 1.6); for (let t = 0; t < 1.2 && total(r) === n; t += DT) { S.drive(r, 0, 0, 0); yield } if (total(r) === n) for (const k of b ? [a, b] : [a]) ban('k' + k.i * k.t + k.t, 7); yield* S.leg(r, s * .5, z, F0, .8, 1.2) } else yield* S.wait(.3); continue
    }
    const dock = S.balls.some(o => o.st === 'dock'), gate = !late && S.phase !== 'auto' && S.gates.find(g => g.s === s && !g.open && can('g' + g.t)), stray = r.ammo < 12 && near(S.strays(r).filter(o => can(o)))[0];
    if (r.ammo >= 12 || (r.ammo && !dock && !L && !face && !stray)) { r.aim = 'fort'; const o = S.stand(r); if (o && (yield* S.go(r, ...o, 6, .08))) for (let t = 0; t < 1.5 && r.ammo; t += DT) { S.drive(r, 0, 0, 0); S.shoot(r); yield } else yield* S.wait(.3); continue }
    if (face) {   // จอดหน้าชั้นตะกร้าของเรา ดันเข้าไปปัดสองก้อน แล้วถอยออก
      const f = S.fort[s]; ban(face.k, 6); if (yield* S.go(r, face.x, face.z, face.h, 5, .06)) {
        for (let t = 0, g = 0; t < 1.7 && g < .1 && total(r) < 8; t += DT) { const [u, v] = S.loc(r, f.x, f.z), e = wrap((f.yaw - r.h) * 4) / 4, c = Math.cos(r.h), q = Math.sin(r.h), a = clamp((u - .38) * 5, .12, .8), b = clamp(v * 7, -.4, .4); r.sweep = Math.max(r.sweep, .25); S.drive(r, a * c + b * q, -a * q + b * c, clamp(e * 6, -1, 1)); if (r.bay.some(i => i.mk === 'draw')) g += DT; yield }
        for (let t = 0; t < 1.6 && (t < .45 || r.bay.some(i => !i.cup && i.mk !== 'stack')); t += DT) { const v = S.loc(r, f.x, f.z)[0] < .62 ? .6 : 0; r.sweep = r.bay.some(i => i.mk === 'draw') ? Math.max(r.sweep, .1) : 0; S.drive(r, -Math.cos(r.h) * v, Math.sin(r.h) * v, 0); yield }
        if (total(r) > n) no.delete(face.k)
      } else ban(face.k, 1.5); continue
    }
    if (L && n < 8) { const o = S.hookPose(r, L, .15, .42); if (o && (yield* S.go(r, o[0], o[1], o[4], 5))) yield* S.straight(r, o[2], o[3], o[4], .6, 1.4); else { S.ban(L, s, 6); L.cd = S.t + 4; yield* S.wait(.2) } continue }
    if (up && can('tow') && !S.robots.some(o => o.tow && o.s === s)) { ban('tow', 9); r.pull = S.t + 7; yield* S.towTo(r, 1.15, 0); r.tow = null; no.delete(0); no.delete(1); no.delete(2); no.delete(3); continue }   // เหลือด้านที่ชิดกำแพง: ลากป้อมออกมากลางฝั่งก่อน
    r.pull = 0; if (dock && can('dock')) { if (yield* S.go(r, s * .60, 0, F0)) yield* megaOp(S, r, 'mball', s * .2045, 0, F0); else ban('dock', 2); continue }
    if (gate) { const x = s * D.resX, t = gate.t, h = -t * PI / 2; ban('g' + t, 7); if ((yield* S.go(r, x, t * .95, h, 5, .04)) && (yield* S.straight(r, x, t * 1.248, h, .5, 1.4), Math.abs(r.x - x) < .04 && r.z * t > 1.21)) { S.gate(s, t); yield* S.wait(1.4); yield* S.straight(r, x, t * .95, h, .8, 1) } continue }   // หันหน้าเข้ากำแพง ปากถังอยู่ใต้กล่องพอดี
    const cup = M.cup.filter(u => u.it).length, t = [-1, 1].filter(t => S.cones(s, t) < 2 && can('p' + t)).sort((a, b) => Math.abs(a * D.postZ - r.z) - Math.abs(b * D.postZ - r.z))[0], C = t && cup < 2 && !late ? near(S.items.filter(i => i.kind === 'cone' && i.st === 'free' && i.p.y < .14 && i.p.x * s > .1 && can(i) && S.open(i, r))).map(i => [i, overCone(S, r, i)]).find(a => a[1]) : null;
    if (C) { const [i, o] = C; ban(i, 8); if (yield* S.go(r, o[0], o[1], o[4], 5, .04)) { yield* S.straight(r, o[2], o[3], o[4], .5, 1.3); for (let t = 0; t < .9 && !(M.cup.some(u => u.it === i && u.s === 'hold')); t += DT) { S.drive(r, 0, 0, 0); yield } } continue }
    if (cup && t) { ban('p' + t, 4); if (yield* S.go(r, s * 1.55, t * D.postZ, F0, 6, .04)) { yield* S.straight(r, s * (D.postX + MG.cf), t * D.postZ, F0, .5, 1.8); for (let k = 0; k < 2.4 && M.cup.some(u => u.it) && S.cones(s, t) < 2; k += DT) { S.drive(r, 0, 0, 0); yield } yield* S.leg(r, s * 1.55, t * D.postZ, F0, .8, 1.2) } continue }
    if (stray) { ban(stray, 5); const o = S.hookPose(r, stray, .10, .42); if (o && (yield* S.go(r, o[0], o[1], o[4], 4))) yield* S.straight(r, o[2], o[3], o[4], .7, 1.2); continue }
    yield* S.wait(.3);
  }
}
export const megaInfo = r => ({ st: r.mega.st.map(s => s.map(i => i.kind === 'letter' ? i.ch : '×' + i.val)), n: r.mega.st.reduce((a, s) => a + s.length, 0), cones: r.mega.cup.filter(u => u.it).length });
/* ---------- ยกหุ่นข้ามโต๊ะกลาง ---------- */
const onTable = (S, z) => S.items.some(i => i.st === 'free' && i.p.y > .24 && i.p.y < .9 && Math.abs(i.p.x) < .20 && Math.abs(i.p.z - z) < MG.W + .066) || S.balls.some(o => o.st === 'live' && o.p.y > .24 && o.p.y < .5 && Math.abs(o.p.x) < .20 && Math.abs(o.p.z - z) < MG.W + .040);
export function crossLane(S, r) { const e = Math.sign(r.z) || 1, a = clamp(Math.abs(r.z), ...LG.z); for (let d = 0; d < .33; d += .005) for (const k of d ? [-1, 1] : [1]) { const z = a + k * d; if (z >= LG.z[0] - 1e-6 && z <= LG.z[1] + 1e-6 && !onTable(S, e * z)) return e * z } return null }
export const crossReady = r => { const d = Math.cos(r.h) > 0 ? 1 : -1, e = wrap((d > 0 ? 0 : PI) - r.h); return !!(r.mega && r.mega.pin) && !r.tow && Math.abs(e) < .7 && d * r.x < -.12 && Math.abs(r.x) < 1.05 && Math.abs(r.z) > .36 && Math.abs(r.z) < 1.2 };
export const crossInfo = r => { const X = r.mega && r.mega.X; return X ? { k: X.T / crossEnd, i: crossAt(X.T).i, bl: X.bl } : null };
// ของบนพื้นคาอยู่ระหว่างแผงหน้ากับโต๊ะ: ถอยเปิดที่ให้พอดีของ ใบกวาดล่างปัดออกข้าง แล้วค่อยเข้าชิด (คืนช่องว่างที่ต้องเปิด 0 = โล่งแล้ว)
function sweepAside(S, r, M) {
  const c = Math.cos(r.h), n = Math.sin(r.h); let need = 0; if (Math.abs(r.x) > .52) return 0;
  const go = (o, w) => { if (Math.abs(o.p.x) < EDGE + .01 || Math.abs(o.p.x - r.x) > .5 || Math.abs(o.p.z - r.z) > .6 || o.p.y > .2) return; const [f, l] = S.loc(r, o.p.x, o.p.z); if (f < .06 || f > .38 || Math.abs(l) > MG.W + w / 2 + .006) { o.sq = 0; return } if (!o.sq) { o.sq = Math.sign(l) || 1; o.st0 = S.t } else if (S.t - o.st0 > 1.6) { o.sq = -o.sq; o.st0 = S.t } need = Math.max(need, w + .012); const v = o.b.velocity, k = 40 * DT, g = clamp(o.sq * .9 - (v.x * n + v.z * c), -k, k); o.b.wakeUp(); v.x += n * g; v.z += c * g };
  for (const i of S.items) if (i.st === 'free') go(i, i.kind === 'cone' ? .172 : .150); for (const o of S.balls) if (o.st === 'live') go(o, .072); return need;
}
// ค้างปุ่มยกหุ่น: จัดแนวชิดโต๊ะให้ก่อน (ใช้การขับปกติ) พอเข้าที่แล้วค่อยเริ่มยก
function dock(S, r, M) {
  const say = t => { if (M.xs !== t) { M.xs = t; S.say('info', { txt: t }) } }; if (!M.pin) return say(S.phase === 'final' ? 'รอบนี้ไม่ได้ติดขายก — ต้องจอดในเขตเริ่มให้ทันก่อนช่วงปรับแต่งหุ่น' : 'ขายกติดให้ตอนช่วงปรับแต่งหุ่น — จอดในเขตเริ่มให้ทันก่อนหมดรอบนี้'); if (r.tow) return say('ปล่อยป้อมก่อน แล้วค่อยยกหุ่นข้าม'); if (!crossReady(r)) return say('หันหน้าเข้าโต๊ะกลางตรงช่อง MAKE ก่อน แล้วค้างปุ่มยกหุ่น');
  const d = Math.cos(r.h) > 0 ? 1 : -1, e = wrap((d > 0 ? 0 : PI) - r.h), z = crossLane(S, r); if (z == null) return say('ยังมีของบนโต๊ะช่องนี้ — ปัดลงมาก่อน แล้วค่อยยกหุ่นข้าม');
  const dz = z - r.z, ok = Math.abs(dz) < .015 && Math.abs(e) < .05, jam = ok ? sweepAside(S, r, M) : 0, x = -d * (jam ? Math.max(EDGE + F + jam, Math.min(.42, Math.abs(r.x))) : ok || Math.abs(r.x) < .375 ? -LG.x0 : .42), dx = x - r.x, u = r.b.velocity; M.wait = Math.max(M.wait || 0, S.t + .1); r.sweep = 0; r.aiming = 0; r.trig = 0; r.hold = null;
  S.drive(r, clamp(dx * 6, -.7, .7), clamp(dz * 6, -.6, .6), clamp(e * 7, -2.4, 2.4)); if ((M.xt = (M.xt || 0) + DT) > 6) say('ชิดโต๊ะไม่ได้ — มีของขวางหน้าโต๊ะ ลองเลื่อนไปช่องข้าง ๆ');
  if (!ok || jam || Math.abs(Math.abs(x) + LG.x0) > 1e-6 || Math.abs(dx) > .006 || Math.abs(dz) > .006 || Math.abs(e) > .02 || hyp(u.x, u.z) > .08 || M.rel || M.ins || M.pin.job || M.fire > 0 || r.bay.some(i => i.kind !== 'pin' && i.mk !== 'stack' && i.mk !== 'cup') || M.cup.some(q => q.s !== 'idle' && q.s !== 'hold') || Math.min(...M.a) < .30) return;
  M.X = { T: 0, k: 0, d, z, a0: [...M.a], b0: M.b, bl: 0 }; M.xs = ''; if (!S.r02) { S.r02 = 1; S.say('info', { txt: 'ยกหุ่นข้ามฝั่ง — แข่งจริงผิดกฎ R02 โดนตัดสิทธิ์แมตช์นั้น (ในเกมไม่ตัด)' }) }
}
// มีอะไรอยู่ใต้ชิ้นที่กำลังลดลงไหม: ของเล็กเขี่ยออก หุ่น ป้อม หรือโครงสนาม = หยุดรอ
function under(S, r, X, a, b) {
  const W = MG.W, L = []; if (b.a < a.a - 1e-7 && b.a < LG.ht - .003) L.push([ax - R, W, b.a - R, -W, W, 1]); if (b.y - b.e < a.y - a.e - 1e-7) for (const e of [-1, 1]) L.push([LG.f - LG.t, LG.f + LG.t, b.y - b.e + .003, e * LG.l - LG.w, e * LG.l + LG.w, 0]);
  if (b.y < a.y - 1e-7) { L.push([MG.rear, F, b.y + .046, -W, W, 0]); for (const e of [-1, 1]) L.push([MG.back, MG.rear, b.y + .004, ...(e < 0 ? [-W, -.2165] : [.2165, W]), 0], [.017, .073, b.y + .001, ...(e < 0 ? [-W, -.214] : [.214, W]), 0]) } if (!L.length) return 0;
  let bad = 0; const c = Math.cos(r.h), n = Math.sin(r.h), out = r.x * X.d > 0 ? 1 : -1, push = (o, f, l, v) => { const u = o.b.velocity, side = !v && Math.abs(l) > .13, df = side ? 0 : out, dl = side ? Math.sign(l) : 0, g = v ? .9 : .45; o.b.wakeUp(); u.x = (df * c + dl * n) * g; u.z = (-df * n + dl * c) * g };
  for (const [f0, f1, y, l0, l1, v] of L) {
    if (S.solid(r, [f0, f1, y, y + .03, l0, l1]) > .0005) bad = 2;
    for (const o of S.robots) if (o !== r && !o.off && hyp(o.x - r.x, o.z - r.z) < .9) { const [f, l] = S.loc(r, o.x, o.z); if (f > f0 - .27 && f < f1 + .27 && l > l0 - .27 && l < l1 + .27) bad = 2 }
    for (const [K, h, w] of [[S.items, 0, .063], [S.balls, .036, .036]]) for (const o of K) { if ((h ? o.st !== 'live' : o.st !== 'free') || Math.abs(o.p.x) < EDGE || Math.abs(o.p.x - r.x) > .5 || Math.abs(o.p.z - r.z) > .5) continue; const [f, l] = S.loc(r, o.p.x, o.p.z); if (f < f0 - w || f > f1 + w || l < l0 - w || l > l1 + w || o.p.y + (h || (o.kind === 'cone' ? .087 : .062)) < y || o.p.y > .6) continue; bad = bad || 1; push(o, f, l, v) }
  } return bad;
}
export function megaCross(S, r, live) {
  const M = r.mega, X = M.X, key = live && r.human && S.phase !== 'auto' && r.xk; if (!X) { r.y = 0; if (!key) { M.xw = 0; M.xs = ''; M.xt = 0 } else if (!M.xw) dock(S, r, M); if (!M.X) return false; return megaCross(S, r, live) }
  const b = r.b, c = Math.cos(r.h), n = Math.sin(r.h), f = r.xf ?? r.cmd.vx * c - r.cmd.vz * n, go = !live ? 0 : f < -.15 ? -1 : key || f > .15 ? 1 : 0, H = X.d > 0 ? 0 : PI, e = wrap(H - r.h); let T = X.T, q = crossAt(T);
  if (T <= 0 && (X.k < 1 || go < 0)) { X.k = clamp(X.k + go * DT / .30, 0, 1); if (X.k <= 0 && go < 0) { M.X = null; r.hold = r.h; return false } }
  else if (go) {   // ปุ่มค้าง = ไปต่อ ปล่อย = ค้างท่าเดิมนิ่ง ๆ (เฟืองหนอนล็อกตัวเอง) ถอย = ย้อนกลับทางเดิม
    const t = clamp(T + go * DT, 0, crossEnd), w = crossAt(t), lag = Math.abs(X.d * q.x - r.x) > .012; X.bl = lag ? 2 : under(S, r, X, q, w); if (!X.bl) { T = X.T = t; q = w }
  } else X.bl = 0;
  const s = X.k * X.k * (3 - 2 * X.k), P = M.pin; r.y = q.y; M.leg = q.e; M.a = X.a0.map(a => a + (q.a - a) * s - (T > 0 ? q.y : 0)); M.b = X.b0 + (LG.b - X.b0) * s; M.mode = 'cross';
  const go2 = (d, v) => clamp(d / DT, -v, v); b.velocity.set(go2(X.d * q.x - r.x, .6), 0, go2(X.z - r.z, .3)); b.angularVelocity.y = go2(e, .8) * .5; r.tv = [b.velocity.x, b.velocity.z]; r.al = 0; r.hold = null; r.near = null; r.sweep = 0; r.trig = 0; r.aiming = 0; r.spin -= DT; r.b.pair = null; M.rel = null; M.spin = go && q.a > .05 && q.i > 3 && q.i < 6 ? 1 : 0; M.fire = Math.max(0, M.fire - DT);
  cups(S, r, M, false); lanes(S, r, M); hopper(S, r); r.ammo = r.load.length; r.ready = null; P.v = [b.velocity.x, b.velocity.z]; P.jolt = 0; for (const i of r.bay) S.bayPose(r, i); megaPins(S, r); place(r, M); r.lift = r.want = .1; r.conv = r.push = 0;
  if (T >= crossEnd) { M.X = null; M.leg = 0; r.y = 0; place(r, M); M.xw = 1; r.hold = r.h; S.say('info', { txt: r.x * r.s > 0 ? 'กลับมาฝั่งเราแล้ว' : 'ข้ามมาฝั่งตรงข้ามแล้ว — จะกลับ หันหน้าเข้าโต๊ะแล้วค้างปุ่มเดิม' }) } return true;
}
