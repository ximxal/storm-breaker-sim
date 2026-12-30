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
const { F, ax, R } = MG, isB = i => i.kind === 'letter' || i.kind === 'bonus', RB = D.ball;
export const megaNew = () => ({ a: [.4, .4, .4], b: .4985, spin: 0, door: 0, st: [[], [], [], []], rel: null, c: 0, df: 0, cup: [0, 1].map(k => ({ k, y: MG.carry + MG.tip, it: null, s: 'idle', j: null })), ins: null, man: 0, mh: null, flow: 0, fire: 0, back: 0, mode: '' });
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
  mi.on = hard | G.PROP | G.BALL; return mi;
}
const mk = (g, f0, f1, h0, h1, l0, l1) => ({ g, c: [(f0 + f1) / 2, (h0 + h1) / 2, (l0 + l1) / 2], h: [(f1 - f0) / 2, (h1 - h0) / 2, (l1 - l0) / 2], A: I3 });
export function megaShell(r) {
  const M = r.mega, W = MG.W, o = [mk(0, MG.rear, F, .046, MG.roof, -W, W), mk(0, MG.rear, -.090, MG.roof, .690, -.168, .168)]; for (const e of [-1, 1]) { o.push(mk(0, MG.back, MG.rear, .004, .075, e < 0 ? -W : .2165, e < 0 ? -.2165 : W), mk(0, .017, .073, .001, .053, e < 0 ? -W : .214, e < 0 ? -.214 : W)) }
  MG.seg.forEach(([p, q], i) => o.push(mk(0, ax - .018, ax + .018, M.a[i] - .018, M.a[i] + .018, p, q))); o.push(mk(0, ax - .018, ax + .018, M.b - .018, M.b + .018, -W, W)); for (const [y] of [[M.a[0]], [M.b]]) for (const e of [-1, 1]) o.push(mk(0, F, ax + .02, y - .014, y + .014, e < 0 ? -W : MG.arm[0], e < 0 ? -MG.arm[0] : W));
  for (const u of M.cup) if (u.s !== 'grab' && !(M.ins && M.ins.u === u)) o.push(mk(0, MG.cf - .03, MG.rear, u.y + .004, u.y + .03, cupL(M, u) - .03, cupL(M, u) + .03)); return o;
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
function plan(S, r, M, any) {
  const K = S.slots(r.s).filter(k => own1(S, r, k)).map(k => { const [f, l] = S.loc(r, k.x, k.z); return { ...k, f, l } }).filter(k => Math.abs(k.l) < MG.lim + .004).sort((a, b) => a.l - b.l), T = M.st.map(s => s[0]);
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
      T.sort((a, b) => a.c - b.c); A = M.rel = { s: 'stage', fl: 1, t: 0, L: T.map((q, i) => ({ it: q.it, k: { l: T.length < 2 ? 0 : i ? .064 : -.064 } })) };
    } else return;
  }
  A.t += DT; const L = A.L;
  if (A.s === 'stage') {
    // ยังเลือกคู่ใหม่ได้ตราบใดที่ยังไม่ยิงออก: ขับเลยไปช่องอื่นตู้จะเตรียมคู่ใหม่ให้เอง
    if (!A.fl) { const P = tb && tb.gap < .75 ? L.map(q => { const [f, l] = S.loc(r, q.k.x, q.k.z); q.k.f = f; q.k.l = l; return Math.abs(l) < MG.lim + .012 }) : [false]; if (P.includes(false) || rows || L.some(q => !own1(S, r, q.k)) || inBays(r).some(i => i.mk === 'down' && !i.dump)) { A.s = 'undo' } } else if (!r.pass && A.t > .05 && !L.some(q => q.it.mk === 'port')) A.s = 'undo';
    if (A.s === 'stage') {
      const [a, b] = L, home = i => MG.ch[M.st.findIndex(s => s.includes(i))], pop = q => { const c = M.st.findIndex(s => s[0] === q.it); if (c < 0) return false; M.st[c].shift(); q.it.mk = 'port'; q.it.mc = null; q.c = c; A.o = A.o || []; A.o.push(q); return true }, T = q => clamp(q.k.l, -MG.lim, MG.lim);
      if (!A.o) {   // ก้อนแรกที่ลงมาต้องหลบพ้นใต้ช่องของก้อนที่สองก่อน: เลือกลำดับที่อ้อมน้อยสุด
        if (!b) pop(a); else { const g = [[a, b, -1], [b, a, 1]].map(([u, w, d]) => { const h = d < 0 ? Math.min(T(u), home(w.it) - .1212) : Math.max(T(u), home(w.it) + .1212); return { u, h, c: Math.abs(h - T(u)) } }).filter(o => Math.abs(o.h) <= MG.lim + .0005).sort((p, q) => p.c - q.c)[0]; if (!g) { A.L = [a]; return } pop(g.u); g.u.hold = g.c > 1e-4 ? g.h : null }
      }
      const u = A.o[0], w = L.find(q => q !== u); if (w && w.it.mk !== 'port') { const pw = home(w.it); if (u.it.X[1] < MG.Y[0] + .002 && (u.it.X[2] - pw) * (w === b ? -1 : 1) > .1204) pop(w) }
      for (const q of A.o) { const i = q.it, both = L.length < 2 || L.every(e => e.it.mk === 'port' && e.it.X[1] < MG.Y[0] + .002), t = q.hold != null && !both ? q.hold : T(q); if (i.X[1] > MG.Y[0] + .001) step(r, i, [MG.fm, MG.Y[0], i.X[2]], 1.9); else step(r, i, [MG.fm, MG.Y[0], t], 1.9) }
      const set = L.every(q => q.it.mk === 'port' && q.it.X[1] < MG.Y[0] + .0015 && Math.abs(q.it.X[2] - T(q)) < .002), lowBall = r.load.some(o => o.at === 'lane' && o.L[1] < .215);
      if (set && M.door > .97 && !lowBall) {
        if (A.fl) { A.s = 'floor'; for (const q of L) q.it.mk = 'out' }
        else if (tb && tb.gap < .024 && Math.abs(tb.e) < .07 && Math.abs(r.b.velocity.z) < .16 && L.every(q => Math.abs(q.k.l) < MG.lim + .003)) { A.s = 'go'; A.v = 0; A.u = 0; for (const q of L) { const i = q.it; i.mk = 'go'; q.a = [...i.X]; q.Q = relQ(r, snapQ(yawQ(r.h).mult(i.R))); const o = S.items.find(j => j !== i && j.st === 'free' && isB(j) && Math.abs(j.p.z - q.k.z) < .1 && j.p.y < .2 && Math.abs(j.p.x) < .17); q.x = r.s * (o ? clamp(.1212 - o.p.x * -r.s, .0455, .061) : .0455) } A.back = Math.max(...L.map(q => q.x * r.s)) + .0615 }
      }
    }
  }
  if (A.s === 'undo') { const o = A.o || [], q = o[o.length - 1]; if (!q) { M.rel = null; return } o.pop(); q.it.mk = 'back'; q.it.mc = M.st[q.c].length < 2 ? q.c : pick(r, M, q.it); A.s = 'undo2'; A.w = q.it; return }
  if (A.s === 'undo2') {   // ก้อนที่ยังค้างบนทางผ่านต้องขยับเปิดทางให้ก้อนที่กำลังกลับขึ้นช่อง ไม่งั้นสองก้อนรอกันเองจนค้าง
    if (A.w.mk === 'stack' || !r.bay.includes(A.w)) { A.w.nc = null; A.w.alt = 0; A.s = 'undo'; return }
    const h = MG.ch[A.w.mc]; for (const q of A.o) if (q.it.mk === 'port') { const X = q.it.X, d = X[2] < A.w.X[2] ? -1 : 1, t = d < 0 ? Math.min(X[2], h - .1214) : Math.max(X[2], h + .1214); if (Math.abs(t) <= MG.lim + .001 && X[1] < MG.Y[0] + .002) step(r, q.it, [MG.fm, MG.Y[0], t], 1.9) } return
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
  if (live && (nf || drop)) { mode = 'fort'; b = T.fort[1]; a.fill(drop && !(ff < .54 && ff > 0) ? .046 : r.bay.some(i => i.fb && i.mk !== 'draw') ? .046 : T.fort[0]) }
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
  if (M.man && live && !r.tow) { if (M.man > 0) { a.fill(T.travel[0] + .068); b = .5585 } else { a.fill(T.ball); b = T.travel[1] } }   // ผู้เล่นกด R/F ค้าง: ยกขึ้นสุด / ลงพื้น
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
/* ---------- ช่วยผู้เล่นเข้าแนว ---------- */
// คืนความเร็วในพิกัดสนามหลังช่วยเลื่อนข้างเข้าแนวหอ ตะกร้า โต๊ะ และเสากรวย กับหยุดนิ่งชั่วครู่ตอนวางของ
export function megaGuide(S, r, tx, tz, live) {
  const v = guide(S, r, tx, tz, live); if (!live) return v;
  // มุมไหนของตัวหุ่นใกล้ขอบโต๊ะ ไม่ว่าหันทางไหน เบรกก่อนชนให้แตะพอดี
  const s = Math.sign(r.x) || r.s, c = Math.cos(r.h), n = Math.sin(r.h); if (v[0] * s < 0 && Math.abs(r.x) < .75) { let g = 9; for (const [f, w] of [[F, MG.W], [MG.back, MG.W]]) for (const e of [-1, 1]) { const x = (r.x + f * c + e * w * n) * s, z = r.z - f * n + e * w * c; if (Math.abs(z) < 1.32) g = Math.min(g, x - EDGE) } if (g < .14) v[0] = -s * Math.min(Math.abs(v[0]), Math.max(.07, g * 8)) }
  return v;
}
// ชิ้นไหนของหุ่นเริ่มเบียดเข้าของแข็งเกินไม่กี่มม. (เช่น หมุนตอนลูกกลิ้งยังอยู่ในตะกร้า): ตัดเฉพาะแรงที่ทำให้เบียดลึกขึ้น ถอยหรือหมุนกลับได้ปกติ
export function megaHold(S, r, tx, tz, tw) {
  const T = r.tow; if (T || (Math.abs(tw) < .05 && hyp(tx, tz) < .05)) return [tx, tz, tw]; const deep = () => { let m = 0; for (const { c, h } of megaShell(r)) { const e = S.solid(r, [c[0] - h[0], c[0] + h[0], c[1] - h[1], c[1] + h[1], c[2] - h[2], c[2] + h[2]]); if (e > .003) m += e } return m };
  const a = deep(); if (a < .005) return [tx, tz, tw]; const { h, x, z } = r;
  const at = (dx, dz, dh) => { const p = r.b.position, X = p.x, Z = p.z, H = r.h; r.x = x + dx; r.z = z + dz; r.h = h + dh; const v = deep(); r.x = x; r.z = z; r.h = H; return v };
  if (Math.abs(tw) > .05 && at(0, 0, Math.sign(tw) * .012) > a + 1e-4) { tw = 0; r.b.angularVelocity.y *= .3 } const v = hyp(tx, tz); if (v > .05 && at(tx / v * .004, tz / v * .004, 0) > a + 1e-4) tx = tz = 0; return [tx, tz, tw];
}
function guide(S, r, tx, tz, live) {
  const M = r.mega, c = Math.cos(r.h), n = Math.sin(r.h); let f = tx * c - tz * n, l = tx * n + tz * c; if (!live) return [tx, tz]; const ret = () => [f * c + l * n, -f * n + l * c];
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
export function megaTick(S, r, live) {
  const M = r.mega, b = r.b, I = r.mi; r.sweep = live ? Math.max(0, r.sweep - DT) : 0; M.fire = Math.max(0, M.fire - DT); if (!r.human || S.phase === 'auto') r.suck = r.suck3 !== false;
  if (r.bay.some(i => i.st !== 'bay')) r.bay = r.bay.filter(i => i.st === 'bay'); for (const s of M.st) for (let k = s.length; k--;) if (!r.bay.includes(s[k])) s.splice(k, 1);
  rollers(S, r, M, live); grabFront(S, r, M, live); release(S, r, M, live); if (live) sideways(S, r, M); blocks(S, r, M, live); cups(S, r, M, live); const d = M.want ? 1 : 0; M.door += clamp(d - M.door, -DT / .09, DT / .09); if (M.rel && M.rel.s !== 'undo' && M.rel.L.every(q => q.it.mk === 'port')) M.want = true;
  if (live) { pullM(S, r, M); megaCatch(S, r); lanes(S, r, M); burst(S, r) } hopper(S, r); r.ammo = r.load.length; r.ready = null;
  for (const i of r.bay) S.bayPose(r, i); M.spin = live && (r.sweep > 0 || r.suck || M.mode === 'tower') ? 1 : 0;
  I.a.forEach((k, i) => b.shapeOffsets[k].y = M.a[i]); b.shapeOffsets[I.b].y = M.b; b.shapeOffsets[I.g].z = M.c; I.c.forEach((k, i) => { const u = M.cup[i]; b.shapeOffsets[k].set(MG.cf, u.y - MG.tip, cupL(M, u)); b.shapes[k].collisionFilterMask = u.it && !(M.ins && M.ins.u === u) ? I.on : 0 }); b.aabbNeedsUpdate = true;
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
