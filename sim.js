// ฟิสิกส์ กติกา คะแนน และบอต — ไม่มีส่วนแสดงผล จึงเร่งเวลาเพื่อทดสอบได้
import * as C from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js';
import { D, CARDS, CARD_Z } from './field.js';
import { VF, VFA, MG, megaNew, megaBody, megaShell, megaShellB, megaCatch, megaSalvo, megaMuzzle, megaGive, megaPut, megaGuide, megaHold, megaFit, megaLoad, megaPins, PG, megaTick, megaProgram, megaOp, megaBrain, megaCross } from './mega.js';
export const DT = 1 / 120;
const G = { FLOOR: 1, WALL: 2, STR: 4, PROP: 8, BALL: 16, ROB: 32, GRIP: 64, FORT: 128, XS: 256, CONE: 512, SEAT: 1024 };
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V = (x, y, z) => new C.Vec3(x, y, z);
const hyp = Math.hypot, WORD = 'MAKE';
export const PHASES = { ready: 3, auto: 30, exchange: 4, pre1: 5, manual: 100, modify: 60, pre2: 5, final: 90, settle: 2.5 };
// ช่วงอัตโนมัติแบ่งงานตัวละอย่าง: ตัวหนึ่งพุ่งไปปัดคู่ที่เลือก (ปกติคืออันที่ 2 กับ 3) แล้วกดบล็อกโบนัสไปวาง อีกตัวดูดบอลจากหอกลางจนจบ (ห้ามยิง) — block = เวลาปัดเป็นวินาที, at = คู่ที่ปัด -1 ซ้าย 0 กลาง 1 ขวา
// แผน auto ของหุ่นผู้เล่น: half = เริ่มครึ่งซ้าย (-1) หรือขวา (1) มองจากฝั่งเรา, seq = งานที่เลือกเอง ['mid'] หรือ ['ball'] (null = แนะนำตามการ์ด)
export const TASKS = { mid: 'ปัดบล็อก', ball: 'ดูดบอล' }, AUTO = { half: -1, seq: null, at: 0, block: .5 }, MID = .80, HOOK = .475;   // MID = กึ่งกลางระหว่างอันที่ 2 กับ 3
// กลไกตามโมเดล Onshape ของทีม (พิกัดหุ่น: +X หน้า, −Z ซ้าย) — ก้ามคีบอยู่มุมหน้าซ้าย หนีบของที่อยู่ข้างซ้าย: GF = แนวก้ามตามยาว, REACH = ระยะออกข้างจากกลางหุ่น
// ช่องดูดบล็อกทะลุท้องหุ่นซ้าย-ขวาที่แนว BF วางได้เต็มตัว 3 ก้อน (ก้อนที่ BAY = 4 คาขอบ ต้องให้สายพานดึงไว้) สูง BY, SIDE = ระยะกลางหุ่นถึงกลางโต๊ะเมื่อเอาข้างซ้ายเทียบ
// UP = ก้ามสูงพ้นชั้นหอกลาง (ค่าเริ่มของผู้เล่น), CLEAR = ก้ามต้องสูงกว่านี้จึงไม่ขวางปากช่องดูดบล็อก
// DROP = ตัวหุ่นทั้งโครงนั่งต่ำลงจากไฟล์ Onshape (ล้อเล็กลง) ให้ก้นบล็อกในช่องดูดสูงกว่าพื้นช่อง MAKE แค่ 1 ซม. พ่นเข้าได้ตรง ๆ
// ช่วง z ที่หุ่นหันหน้าเข้าโต๊ะกลางแล้วชิดได้สุด (g = +1 หันไป +x): ด้านในติดเสาหอกลาง ด้านนอกติดขาปลายโต๊ะ
export const TABZ = (z, g, tw) => g * (z * g < 0 ? clamp(z * g, tw ? -1.151 : -.99, tw ? -.458 : -.505) : clamp(z * g, tw ? .449 : .60, tw ? 1.123 : 1.06));
const STIFF = 11;   // ความหนืดล้อตะกร้าตอนไม่มีใครลาก (ต่อวินาที)
export const SPEED = { run: 1, tow: .65, turn: 3.4, spin: .85, acc: 8 };   // spin = หมุนตัวตอนลากตะกร้าอยู่
// ความเร็วสูงสุดของหุ่นทุกตัวในสนาม ผู้เล่น เพื่อน และคู่แข่งทุกระดับใช้ชุดเดียวกัน (ม./วิ, เรเดียน/วิ, ม./วิ²)
// คู่แข่งสองระดับบน: run = วิ่ง, tow = ลากป้อม (ม./วิ), acc = อัตราเร่ง, err = ความคลาดของลูกยิง, lead = ยิงดักป้อมที่กำลังเลื่อน, plan = เล่นตามแผนแบ่งหน้าที่ตัวยิง/ตัวลาก, x = เริ่มแย่งป้าย X คืนตอนเหลือกี่วินาที — โหมดยากมากเร็วกว่านี้ตั้งแต่ช่วงอัตโนมัติ
export const HOME = 50;   // แต้มต่อหุ่นหนึ่งตัวที่อยู่ในเขตเริ่มต้นตอนหมดช่วงบังคับเอง
export const LATE = 24;   // โหมดยากมาก: ตัวลากป้อมเก็บลูกไว้ยิงรวดเดียวตอนเหลือกี่วินาที
export const FEET = [[-.1375, -.104], [-.1375, .1185], [.1375, -.104], [.1375, .1185]];   // กลางล้อของหุ่นแบบ 2 [หน้า, ขวา]: ล้อสี่มุมเสมอกัน ช่องดูดบอลอยู่ระหว่างล้อขวาสองล้อ
const mid = r => r.mega ? [0, 0] : [.084, -.034], frame = r => r.mega ? [-.2485, .2485, .03, .34, -.2485, .2485] : [-.17, .345, .03, .34, -.285, .215];   // กลางกรอบ และกรอบทั้งคัน (พิกัดหุ่น)
const wheels = L => L.flatMap(([f, l]) => [[f, l], [f - .04, l - .015], [f - .04, l + .015], [f + .04, l - .015], [f + .04, l + .015]]), WHEELS = wheels([-.128, .120].flatMap(f => [-.1895, .1895].map(l => [f, l]))), WHEELS2 = wheels(FEET), WHEELS3 = wheels(MG.foot);   // กลางล้อและมุมทั้งสี่ของล้อมองจากด้านบน
const segD = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1); return hyp(x - a - u * t, z - b - v * t) };   // ระยะจากจุดถึงเส้น
export const SHAKE = [.10, .035, .04, .02];   // ความคลาดของคู่แข่งโหมดยาก: พื้นฐาน, ต่อเมตรที่ไกลกว่า 1.2 ม., ตอนตัวเองวิ่ง 1 ม./วิ, ตอนตะกร้าหนี 1 ม./วิ (ม.)
const gunUp = r => r.mega ? MG.mz - TURRET_Y : 0, farOf = r => r.mega ? FAR_M : FAR;   // หุ่นแบบ 3 ปากลำสูงกว่า
export const SALVO = { t: .40, go: .10, gap: .080, max: .05, at: [[-.12, .02], [.12, .02], [0, -.10], [0, .10], [-.12, -.08], [.12, -.08], [-.10, .10], [.10, .10], [0, 0]] };   // เทหมดตัว: เวลาปล่อยลูกแรกถึงลูกสุดท้ายไม่เกิน (วิ) เวลาลูกวิ่งจากถังถึงปากลำ (วิ) ระยะห่างลูกในอากาศ (ม.) at = จุดตกห่างกลางตะกร้า [ข้าง, ลึก] ไล่กระจายให้ลูกไม่ลงซ้อนกัน
export const FOE = { easy: { err: .05 }, normal: { err: .028 }, hard: { err: .010 }, max: { err: .001, fine: true, gun: [2.6, 5.5] }, ally: { err: .002, fine: true } };   // fine = ขยับตั้งระยะละเอียด และเลือกจังหวะยิงตามฝีมือหลบของป้อมที่เล็ง gun = ปรับแรงยิงตามระยะเองได้ในช่วงความเร็วนี้ (ม./วิ)
export const UP = .40, CLEAR = .19, DROP = .018, GF = .152, REACH = .29, BF = -.058, BAY = 4, BAY2 = 8, BY = .141 - DROP, SIDE = .392, PARK = .28;   // PARK = ความสูงที่จอดก้ามเหนือช่องดูดบล็อก
// ช่องดูดบล็อกมองจากบน (พิกัดหุ่น หน้า, ขวา): star/nip = ล้อยางปากช่องกับล้อใน [หน้า, ขวา, รัศมี, ทิศผิว], belt = ผิวสายพานเขียว [หน้า, ต้น, ปลาย, ด้านที่หันเข้าช่อง]
// lip = หลังขาก้ามตัวหลังกับมอเตอร์ตอนกางสุด [ผิวหลัง, นอก, ใน] ขวางหน้าบล็อกเฉพาะตอนก้ามอยู่ต่ำ, edge = ขอบแผ่นพื้นท้องหุ่น [ขอบซ้าย, สูง, ขอบขวา] ไม่มีแผ่นลาด, Y = ความสูงของล้อปากช่อง/สายพานล่าง, สายพานบน, ล้อยางบน, U = ความเร็วผิวล้อ/สายพาน
export const MOUTH = { a: .06, star: [BF - .086, -.2575, .026, 1], nip: [BF + .082, -.1868, .0255, -1], belt: [[-.1166, -.195, .185, 1], [.0006, -.112, .185, -1]], R: .0214, lip: [.0135, -.282, -.214], jaw: [.010, -.2595, .0225], gate: .207, edge: [-.190, BY - .06, .190], Y: [.103, .129, .1375], U: .674, K: [7675, 102, .88, 8200, 33.3, 1.4, 4000, 60, .9, .0064, .275] };
// ที่ปัดล่าง: จุดหมุนและความยาวแขน หมุนพับขึ้นแนบหน้าหุ่น — ที่ปัดบน: อยู่แนวหน้า f คงที่ เลื่อนขึ้นลงบนรางตั้งอย่างเดียว (ค่าเป็นความสูงแกน)
export const ARM = { low: [.1255, .147 - DROP, .1695], up: { f: .275, tower: .366, fort: .330, top: .490 }, R: [.036, .055], floor: -.2322, shelf: .1032, fold: Math.PI / 2 };
// ตะกร้าบน (ด้านใน): พื้นลาดลงหลังไปหาร่องสายพานขวาง สายพานพาลูกไปทางขวาเข้าชุดยิง มีลูกกลิ้งแดงกวาดเหนือร่อง
export const HOP = { x0: -.037, x1: .158, z0: -.177, z1: .105, belt: .3835 - DROP, lip: .391 - DROP, xl: .018, k: .312, rim: .551 - DROP };
export const DRUM = [.019, .482 - DROP, .020], WHEEL = [.449 - DROP, .131], dn = a => a.map(([x, y, ...z]) => [x, Math.max(.0355, y - DROP), ...z]);   // ลูกกลิ้งแดงในตะกร้า (หน้า, สูง, รัศมี), เพลาล้อเหวี่ยงชุดยิง (สูง, ขวา)
// ทางลำเลียงลูกบอล (หน้า, สูง): ช่องหน้า → ถาดแดงเหนือช่องบล็อก → ลิฟต์หลังหุ่น → ข้ามผนังลิฟต์ → หล่นลงตะกร้า
const LIFT = dn([[.045, .2475], [-.092, .2475], [-.108, .252], [-.118, .264], [-.1235, .283], [-.1235, .607], ...[160, 135, 110, 90].map(a => [-.0785 + .047 * Math.cos(a * Math.PI / 180), .607 + .047 * Math.sin(a * Math.PI / 180)]), [-.030, .656], [0, .650]]);
const LIFT2 = [[-.0806, .4665], ...[150, 120, 90].map(a => [-.0441 + .0365 * Math.cos(a * Math.PI / 180), .4665 + .0365 * Math.sin(a * Math.PI / 180)]), [-.018, .503], [.002, .498]], RAMP2 = [[-.1203, .0383], [-.1005, .0436], [-.0859, .0582], [-.0806, .078]];   // หุ่นแบบ 2: หอลำเลียงเตี้ยพอลอดคานบนของหอกลาง ส่งลูกเข้าตะกร้าทางช่องที่ผนังหลัง, RAMP2 = ลูกจากพื้นไถลขึ้นแผ่นโค้ง
const RAMP = dn([[.122, .036], [.103, .041], [.091, .049], [.0845, .064], [.083, .090]]), LOWER = [...dn([[.083, .150], [.083, .212], [.072, .234]]), ...LIFT], UPPER = [...dn([[.120, .277], [.083, .262]]), ...LIFT];
const FEED = dn([[-.002, .4180, .070], [0, .4155, .086]]), FIRE = dn([[.112, .404], [.131, .398], [.149, .400], [.1620, .4075], [.1705, .4159], [.2005, .4517]]);
const FIRE2 = [...[0, 15, 30, 42, 50].map(a => [.108 + .066 * Math.sin(a * Math.PI / 180), .4635 - .066 * Math.cos(a * Math.PI / 180)]), [.1692, .4337]];   // หุ่นแบบ 2: รางโค้งสั้นลงและไม่แอ่นลง ใต้รางจึงมีที่ให้บล็อกจากโต๊ะลอดเข้าช่องหน้า
export const CAP = 10, CONES = 2, HALF = { letter: .06, bonus: .06, pin: .038, cone: .049 };   // กรวยต่อเสา, ครึ่งความกว้างตรงที่ก้ามหนีบ
// จุดตัวอย่างบนผิวกรวย (จากกึ่งกลาง): ฐาน ±60 มม. สองระดับ แล้ววงรอบตัวสามระดับ
const CONE_PTS = [...[-.085, -.065].flatMap(y => [[-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1]].map(([x, z]) => new C.Vec3(x * .06, y, z * .06))), ...[[-.05, .047], [.015, .039], [.085, .0305]].flatMap(([y, q]) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => new C.Vec3(q * Math.cos(i * Math.PI / 4), y, q * Math.sin(i * Math.PI / 4))))];
const CLAW = [[-.111, -.045, -.051, .076, -.283, -.209], [.045, .061, -.051, .051, -.283, -.209], [-.139, .117, -.014, .105, -.236, -.193]];   // รูปทรงจริงของหัวก้ามตอนหนีบ: ขาหนีบหน้า/หลังกับโครงด้านใน ตรงกลางโล่งให้เสาลอด (เทียบ GF และความสูงลิฟต์)
export const LOW = .055;   // ก้ามเปล่าลดต่ำสุด: ปลายนิ้วเกือบถึงพื้น ยอดนิ้วต่ำกว่าชั้นล่างของตะกร้า (131 มม.) จึงสอดเข้าใต้ตะกร้าได้
export const LIFT_V = .40, LIFT_MAX = .522 - DROP, GRIP = { pin: .032, cone: .022 };   // ลิฟต์ก้ามท่อนเดียว: หัวเลื่อนขึ้นได้สุดปลายราง 533 มม. (ยืดท่อนสองไม่ได้), GRIP = หนีบใต้กึ่งกลางของเท่าไร
export const GATE = { t: .5, travel: .196, edge: .137, wall: .1705 };   // แผ่นเลื่อน: เวลาดึงสุด (วิ) ระยะเลื่อน ขอบในกับแผ่นตั้งตอนปิดวัดจากกึ่งกลางช่อง (ม.) ปิด = ปีกชนหลังเสาด้านนอก เปิด = ปีกชนฝาปลายราง
// หุ่นแบบที่สอง (r.twin): ยิงทีละสองลูกออกทางหน้า ดูดบล็อกทางหน้าใต้ที่ยิง (จากพื้น โต๊ะ หรือชั้นตะกร้า) ดูดลูกบอลทางขวาข้างเดียวแล้วส่งขึ้นตรง ๆ ก้ามวิ่งบนสองเสาข้างซ้าย
// gun/half = กึ่งกลางชุดยิงกับระยะรางสองข้าง (พิกัดชุดบน), lane = แนวกลางช่องบล็อก (ช่องเดียว), seat = แนวหน้าของบล็อกตอนเข้าที่ [แถวหลัง, แถวหน้า], hi = ความสูงกลางบล็อกชั้นบน (สองแถว แถวละสองชั้น รวมสี่ก้อน), out = แนวหน้าของบล็อกตอนหลุดจากสายพาน, lip = ขอบหน้าแผ่นพื้นช่อง, nose = ปลายแผ่นประคองสองข้างที่ยันหน้าโต๊ะ, k = ความชันพื้นตะกร้า, wall = ผนังช่อง [ซ้าย, ขวา] แต่ละข้าง [ปกติ, ช่วงปากช่องด้านบนที่บานออก], flare = เริ่มบานตรงไหน, back = ผนังหลังช่อง, U = ความเร็วสายพาน
// rim = ขอบตะกร้า [หดลงลอดคานหอกลาง, ยืดขึ้นตอนลูกใกล้เต็ม], post = แนวหน้าของเสาก้ามสองต้น, gf = แนวหน้าของก้าม (กลางตัว), pl = แนวขวางของเสาก้าม, hinge/fing = บานพับและความยาวขาหนีบ, reach = ระยะจากกลางหุ่นถึงกลางก้าม, body = ขอบตัวหุ่นซ้ายขวาช่วงที่ต้องลอดข้างขาชั้นปลายโต๊ะ, well = หอลูกบอลกลางข้างขวา [ครึ่งความยาวตามตัวหุ่น, ขอบนอกของลูกกลิ้ง, ลูกกลิ้งคู่ล่างสูงจาก, ถึง, ลูกกลิ้งคู่บนสูงจาก, ถึง] ลูกกลิ้งยื่นพ้นตัวหุ่นเฉพาะช่วงที่ไม่ชนขอบชั้นของหอกลาง, col = แนวที่ลูกขึ้นหอสามแถว (พิกัดชุดบน)
// side = ที่ปัดข้างขวา: p, y = จุดหมุนแขนล่าง, L = ความยาวแขน, R = รัศมีใบ, dock/floor = ความสูงแกนตอนอยู่ที่หอกับบนพื้น, up/hop/out = ที่ปัดบนบนสองเสา: ความสูงตอนกดลง ยกขึ้นอีกเท่าไรตอนเลื่อนเข้าออก และระยะกาง, f = ช่วงใบพัดตามยาวหุ่น, gap = ช่วงกลางลูกที่ลอดระหว่างล้อได้, stat = ขอบตัวหุ่นข้างขวาตอนเก็บแขน, wide = ปลายก้ามข้างซ้ายตอนกาง, give = แขนสปริงของลูกกลิ้งล่างยุบเข้าได้เท่าไรตอนโดนขาโต๊ะดัน
export const TWIN = { gun: .037, half: .039, lane: -.005, gf: -.005, hi: BY + .123, up: [BY + .2435, .120], lid: .0015, cut: -.0285, seat: [-.0935, .028, .1495], out: .215, lip: .158, nose: .214, k: .62, wall: [[-.070, -.0945], [.060, .0845]], flare: .111, back: -.155, U: .8, max: .92, pre: .56, s0: .488, rim: [.545, .665], cap: 20, top: .543, post: [-.133, .123], pl: -.1245, hinge: -.136, fing: .0615, reach: .212, col: [-.065, .005, .075], body: [-.1285, .1375], well: [.1080, .1681, .118, .1985, .3715, .543], side: { p: .112, y: .118, L: .1489, R: .028, dock: .102, floor: .086, up: .302, hop: .039, out: .2600, f: [-.1275, .1275], gap: [-.0705, .0705], stat: .1685, wide: .1975, give: .0125 } };
// หัวดูดบล็อกหน้าหุ่นแบบ 2: สายพานสองเส้นคร่อมรอกหน้า f กับรอกหลัง b เลื่อนขึ้นลงอย่างเดียว ท้องสายพานแตะหลังบล็อกแล้วลากเข้าตัว L = ช่วงขวางของหัว
const TIP = .88, GRAB = [90, 1.2, 2];   // TIP = กรวยเอียงถึงแค่นี้ถือว่าล้มเข้าหาหุ่นแล้ว กดลงหาบล็อกข้าง ๆ ต่อได้, GRAB = ใบยางเกี่ยวกรวย (ผู้เล่น): แข็ง N/ม., ฝืด, แรงสูงสุดต่อจุด N
const SPAN = [-.225, .181];   // ช่วงกว้างใบของที่ปัดบนหุ่นแบบ 1
export const HEAD = { f: .304, b: .222, R: .026, L: [-.0945, .0845], up: { tower: .338, fort: .311, top: .452 }, shot: .395 };   // shot = หัวต้องอยู่ต่ำกว่านี้ลูกที่ยิงจึงลอยพ้น
// ชุดบนของหุ่นแบบ 2 (หอลำเลียง ตะกร้า ที่ยิง) คือชุดของแบบ 1 หมุนทวนเข็ม 90°: หอไปอยู่ขวา ที่ยิงไปอยู่หน้า ลูกในตัวหุ่น (o.L) คิดในพิกัดชุดบน [ไปทางซ้ายของหุ่น, สูง, ไปทางหน้าหุ่น] MOD = จุดศูนย์ชุดบนในพิกัดหุ่น [หน้า, ขวา]
export const MOD = [-.005, .020], HOP2 = { ...HOP, x1: .136, z0: -.1515 };
// กติกา T01/R22: ภาพฉายจากด้านบนไม่เกิน 500 x 500 มม. ตลอดการแข่ง และสูงไม่เกิน 700 มม. ก่อนช่วงปรับแต่งหุ่น (pre = ลิฟต์สูงสุดช่วงนั้น)
// หุ่นแบบ 2 กางก้ามข้างซ้าย ที่ปัดข้างขวา และหัวดูดข้างหน้าออกสุดพร้อมกันได้โดยไม่เกิน ไม่ต้องพับชิ้นไหนหลบ
// ถาดพักกรวยข้างซ้ายหน้าก้าม (หุ่นแบบ 2): park = จุดพัก, u = กลางกรวยห่างกลางหุ่น, y = หลังถาด, peg = เดือยกลางถาดที่เสียบรูกรวย, fold = ช่วงที่ถาดเปล่าพับแนบตัว [หน้า, สูง, ซ้าย]
export const RACK = { park: .182, u: .195, y: .445, peg: .010, up: .016, V: 1.1, half: .030, fold: [[.095, .212], [.425, .512], [-.1475, -.137]] };
export const TWALK = [-.145, .145];   // เลียบหอกลางถอยหลัง/เดินหน้าได้ไกลจากกลางหอเท่าไรก่อนลูกกลิ้งหรือปลายที่ปัดชนเสาหอ (วัดตามทิศหน้าหุ่น)
const TDOCK = .2595;   // ระยะกลางหุ่นแบบ 2 จากกลางหอตอนเอาข้างหุ่นชิดชั้นลูกบอล
export const SIZE = .4995, REAR = .168;
const armR = r => r.twin ? TWIN.reach : REACH, armF = r => r.twin ? TWIN.gf + (r.slx || 0) : GF;   // ระยะก้ามจากกลางหุ่น
const laneF = (r, o) => r.twin ? TWIN.gun + (o && o.ln != null ? o.ln ? TWIN.half : -TWIN.half : 0) : 0;   // แนวตามยาวของลูกบอลในชุดยิง
const TURRET_Y = .4517 - DROP, GUN = { f: 0, l: .2005 };   // หัวยิงยึดตายข้างขวาของหุ่น ยิงออกทางขวา: ตำแหน่งปากลำเทียบกลางหุ่น
const gunD = r => r.mega ? MG.mf : r.twin ? FIRE2.at(-1)[0] + MOD[0] : GUN.l, gunA = r => r.twin || r.mega ? 0 : -Math.PI / 2, gunS = r => laneF(r) - (r.twin ? MOD[1] : 0);   // ระยะปากลำจากกลางหุ่น ทิศยิงเทียบหน้าหุ่น (แบบ 2 ยิงออกหน้า) และลำกล้องเยื้องไปทางซ้ายของแนวยิงเท่าไร
// ชุดยิงมุมตายตัว 50° รอบล้อเหวี่ยงคงที่ ปรับระยะไม่ได้ ต้องขับไปยืนให้ได้ระยะ: p = มุม, v = ความเร็วออกปากลำ (ม./วิ)
// พ่นกรวยของหุ่นแบบ 2: สายพานที่ขาหนีบหลังกดกรวยพุ่งลงเสา V = ความเร็วผิวสายพาน, A = อัตราเร่ง, ok = รูเยื้องเสาได้ไม่เกินเท่านี้ (ปากรูบานกับยางสายพานให้ตัว), h = ระดับกรวยในก้ามที่สายพานดูดขึ้นมาไว้, t = ความหนาชุดสายพาน
export const CONE = { V: 2.6, A: 60, ok: .025, near: .11, h: .022, up: .35, t: .020 };
// ชั้นบนของก้ามหุ่นแบบ 2: ตัวหนีบเล็กบนรางเดียวกับก้าม รับกรวยใบแรกที่สายพานดูดขึ้นมา ก้ามล่างจึงว่างคีบใบที่สองมาซ้อนใต้ แล้วพ่นลงเสาพร้อมกันสองใบ
// step = กรวยซ้อนกันห่างใบละเท่านี้, h = กลางกรวยใบบนสูงกว่าก้ามตอนรอใบที่สอง (สูงสุด hi), grip = หนีบต่ำกว่ากลางกรวย, park = ที่จอดยอดเสาตอนพับ (ก้ามขึ้นมาใกล้กว่า up ก็ดันขึ้นไปด้วย), pre = ก้ามยกได้แค่นี้ก่อนช่วงปรับแต่ง ชุดนี้จึงไม่เกิน 700 มม.
// ก้ามแบบ 2 เลื่อนตามคานไปข้างหน้าได้: max = ระยะสุด, V/back = ความเร็วไป/กลับ, tray = เลื่อนเกินนี้ถาดที่พับอยู่ต้องกางหลบกรวยใบบน, top = ก้ามยกได้แค่นี้ตอนเลื่อนออกอยู่ (รางถาดอยู่เหนือขึ้นไป)
export const SLIDE = { max: .070, V: .60, back: .30, tray: .030, top: .368 };
export const TOP = { step: .172, h: .198, lo: .140, hi: .252, grip: .044, half: .010, V: 1.1, A: 14, park: .526, up: .062, VY: 1.3, pre: .525, max: .78, gw: .0475, wide: .077, sq: .0635, z: -.1425 };
const VB2 = 2.4, VBA = 42;   // หุ่นแบบ 2 ยิงบล็อกออกแรงกว่า: ความเร็วและอัตราเร่งของสายพานหัวดูดตอนพ่น
const VB = 1.3, KICK = 1.25, FORCE = [.14, .13], NEAR = .018;   // ความเร็วผิวสายพานเขียวตอนพ่นบล็อก (ม./วิ): แรงพอให้บล็อกไถลไปเกือบกึ่งกลางโต๊ะ, KICK = ก้อนที่โดนชนกระเด็นเร็วกว่าก้อนที่ชน
export const SHOT = { p: 50 * Math.PI / 180, v: 4.7, min: 2.2, max: 6.6 };
const SK = 9.81 / (2 * (SHOT.v * Math.cos(SHOT.p)) ** 2), ST = Math.tan(SHOT.p), RANGE = (y, far = 1) => { const q = ST * ST - 4 * SK * (y - TURRET_Y); return q > 0 ? (ST + far * Math.sqrt(q)) / 2 / SK : 0 };   // ระยะราบที่วิถีผ่านความสูง y (ขาลง = far 1)
const speedFor = (d, y) => { const q = d * ST - (y - TURRET_Y); return q > .03 ? Math.sqrt(9.81 / 2 / q) * d / Math.cos(SHOT.p) : 99 };   // ความเร็วลูกที่มุม 50° แล้วผ่านจุดห่าง d สูง y พอดี
const KNOCK = [.85, .75];
const SHOVE = { in: -.005, y: .14, v: .7, max: 2.2 };   // ยิงบล็อกในช่อง MAKE: จุดเล็งห่างปากช่อง (ม.) ความสูงจุดเล็ง (ม.) ความเร็วที่บล็อกได้จากลูกหนึ่งลูก และสูงสุด (ม./วิ)
const AIR = .75;   // เวลาตั้งแต่สั่งยิงจนลูกตกถึงปากป้อม (วิ) และสัดส่วนความเร็วป้อมที่ใช้ทาย
const FAR = (RANGE(.50) + RANGE(.555)) / 2 - .04;   // ระยะพอดีเข้ากลางตะกร้าป้อม: ข้ามขอบใกล้และไม่เลยขอบไกล
const FAR_M = (RANGE(.50 - MG.mz + TURRET_Y) + RANGE(.555 - MG.mz + TURRET_Y)) / 2 - .04;
export const gateEase = k => k * k * (3 - 2 * k);

// กล่องของป้อม (พิกัดป้อม): ครึ่งขนาด แล้วตำแหน่งกลาง
const FORT = (() => {
  const o = [], a = (...q) => o.push(q); for (const i of [-1, 1]) for (const j of [-1, 1]) a(.0134, .3, .0134, i * .3, .346, j * .3); a(.32, .02, .32, 0, .151, 0); a(.32, .02, .32, 0, .387, 0);
  for (const i of [-1, 1]) { a(.012, .05, .28, i * .306, .457, 0); a(.28, .05, .012, 0, .457, i * .306); for (const j of [-1, 1]) { a(.012, .07, .07, i * .306, .576, j * .21); a(.07, .07, .012, j * .21, .576, i * .306) } } return o;
})();
// โครงป้อมชิ้นจริงที่ใบพัดหน้าไปโดนได้: เสาสี่มุม คานขอบสองชั้น แผ่นข้างชั้นบน
const FORT_BEAMS = (() => { const o = FORT.filter(q => q[0] !== .32); for (const i of [-1, 1]) for (const y of [.151, .387]) o.push([.0175, .02, .285, i * .3025, y, 0], [.285, .02, .0175, 0, y, i * .3025]); return o })();
export const BLADE = [[-.158, -.093, -.056, -.019, .019, .056, .093, .1335], [-.2225, -.174, -.132, -.090, -.048, -.006, .036, .078, .120, .1785]], BLADE2 = [[-.1195, -.0905, -.0650, -.0390, -.0130, .0130, .0390, .0650, .0905, .1195], [-.0765, -.0405, -.005, .0305, .0665]];   // หุ่นแบบ 2: ที่ปัดข้างขวา (ตามยาวหุ่น), สายพานหัวดูดบล็อก   // ตำแหน่งใบพัดบนเพลาล่าง, บน
// จุดบนกล่อง o ที่ใกล้แกน (X, Y) ที่สุดในระนาบใบพัดที่ l: คืนเวกเตอร์จากแกนไปผิว
const nearSlice = (o, X, Y, l) => {
  const d = [X - o.c[0], Y - o.c[1], l - o.c[2]], L = [];
  if (o.up) { let a = -9, b = 9; for (const i of [0, 2]) { const A = o.A[i], e = A[0] * d[0] + A[2] * d[2], g = A[0]; if (Math.abs(g) < 1e-6) { if (Math.abs(e) > o.h[i]) return null; continue } const p = (-o.h[i] - e) / g, q = (o.h[i] - e) / g; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)) } return a > b ? null : [clamp(0, a, b), clamp(0, -o.h[1] - d[1], o.h[1] - d[1])] }
  for (let i = 0; i < 3; i++) { const A = o.A[i]; L.push([A[0] * d[0] + A[1] * d[1] + A[2] * d[2], A[0], A[1], o.h[i]]) }
  const ok = (u, v) => L.every(q => Math.abs(q[0] + q[1] * u + q[2] * v) <= q[3] + 1e-6); if (ok(0, 0)) return [0, 0]; let best = null, bd = 9; const go = (u, v) => { const e = hyp(u, v); if (e < bd && ok(u, v)) { bd = e; best = [u, v] } };
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const [e, g, k, h] = L[i], m = g * g + k * k, w = s * h - e; if (m > 1e-9) go(g * w / m, k * w / m); for (let j = i + 1; j < 3; j++) for (const t of [-1, 1]) { const [e2, g2, k2, h2] = L[j], D2 = g * k2 - k * g2, w2 = t * h2 - e2; if (Math.abs(D2) > 1e-9) go((w * k2 - k * w2) / D2, (g * w2 - w * g2) / D2) } }
  return best;
};
const XAX = V(1, 0, 0), YAX = V(0, 1, 0), ZAX = V(0, 0, 1), UPV = [0, 1, 0], OUTV = [0, 0, -1], ZERO = [0, 0, 0];
// กล่องหมุน {c กลาง, h ครึ่งขนาด, A แกนสามทิศ}: P จมเข้า Q ลึกเท่าไร (คืนค่า) และต้องดัน P ไปทางไหนถึงออกสั้นสุด (HN)
const CONE_BOX = [[.059, .0095, -.075], [.040, .026, -.038], [.034, .026, .014], [.027, .022, .062]], CONE_FINE = [[.059, .0095, -.075], ...Array.from({ length: 7 }, (_, i) => [.045 - .0024 * i, .0107, -.0543 + .0214 * i])];
// กรวยบนเสา: [ระดับจากกลางกรวยตามแกน, ระยะที่เลื่อนจากเสาได้] ที่ฐานและที่ยอด, เนื้อกรวยที่ยุบได้, ความหน่วงของหุ่นตอนดันกรวยติดเสา
const POST = [.0212, .0150, .010];   // เสาเสียบกรวย: รัศมีถึงมุมแปดเหลี่ยม รัศมีหัวเสาที่ลบมุม และความสูงช่วงลบมุม
const SEAT = [[-.075, .020], [.083, .004]], PAD = .002, SOFT = 45;
const HN = [0, 0, 0], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const yawAx = y => { const c = Math.cos(y), n = Math.sin(y); return [[c, 0, -n], [0, 1, 0], [n, 0, c]] }, quatAx = ({ x, y, z, w }) => [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]];
function sink(P, Q) {
  const dx = P.c[0] - Q.c[0], dy = P.c[1] - Q.c[1], dz = P.c[2] - Q.c[2], p = P.h, q = Q.h, A = P.A, B = Q.A; let best = 9, nx = 0, ny = 0, nz = 0;
  const ax = (x, y, z, bias) => { const s = dx * x + dy * y + dz * z; let r = -Math.abs(s); for (let i = 0; i < 3; i++) { const a = A[i], b = B[i]; r += Math.abs(a[0] * x + a[1] * y + a[2] * z) * p[i] + Math.abs(b[0] * x + b[1] * y + b[2] * z) * q[i] } if (r <= 0) return false; if (r + bias < best) { best = r + bias; const g = s < 0 ? -1 : 1; nx = x * g; ny = y * g; nz = z * g } return true };
  for (const a of B) if (!ax(a[0], a[1], a[2], 0)) return 0; for (const a of A) if (!ax(a[0], a[1], a[2], .0002)) return 0;
  for (const a of A) for (const b of B) { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0], L = Math.sqrt(x * x + y * y + z * z); if (L > .08 && !ax(x / L, y / L, z / L, .001)) return 0 }
  HN[0] = nx; HN[1] = ny; HN[2] = nz; return best;
}
// ความเร็วของจุด p บนบล็อก, หมุนควอเทอร์เนียนด้วยความเร็วเชิงมุม
const at = (o, p) => { const x = p[0] - o.X[0], y = p[1] - o.X[1], z = p[2] - o.X[2], [a, b, c] = o.W; return [o.V[0] + b * z - c * y, o.V[1] + c * x - a * z, o.V[2] + a * y - b * x] };
const spin = (q, [a, b, c], h) => { const { x, y, z, w } = q, k = h / 2; q.x += k * (a * w + b * z - c * y); q.y += k * (b * w + c * x - a * z); q.z += k * (c * w + a * y - b * x); q.w -= k * (a * x + b * y + c * z); q.normalize() };
// หน้าตัดแนวราบของลูกบาศก์ (มุม 8 จุด) ที่ความสูง Y: รูปหลายเหลี่ยมนูน [หน้า, ขวา] เรียงรอบ
const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
const slice = (P, Y) => { const o = []; for (const [i, j] of EDGE) { const a = P[i], b = P[j], d = a[1] - Y, e = b[1] - Y; if (d < 0 !== e < 0) { const k = d / (d - e); o.push([a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k]) } } if (o.length < 3) return o; let x = 0, y = 0; for (const p of o) { x += p[0] / o.length; y += p[1] / o.length } return o.sort((a, b) => Math.atan2(a[1] - y, a[0] - x) - Math.atan2(b[1] - y, b[0] - x)) };
// วงกลมแตะรูปหลายเหลี่ยม: [ลึก, ทิศดันบล็อกออก, จุดสัมผัส]
const near = (Q, f, l, R) => { let best = 9, bx, by, inside = true, ox, oy; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], ex = b[0] - a[0], ey = b[1] - a[1], L = ex * ex + ey * ey; if (L < 1e-10) continue; if (ex * (l - a[1]) - ey * (f - a[0]) < 0) inside = false; const k = clamp(((f - a[0]) * ex + (l - a[1]) * ey) / L, 0, 1), x = a[0] + ex * k, y = a[1] + ey * k, d = hyp(f - x, l - y); if (d < best) { best = d; bx = x; by = y; ox = ey / Math.sqrt(L); oy = -ex / Math.sqrt(L) } } if (best === 9 || (!inside && best >= R)) return null; if (inside) return [R + best, -ox, -oy, bx, by]; return best > 1e-7 ? [R - best, (bx - f) / best, (by - l) / best, bx, by] : [R, -ox, -oy, bx, by] };
/* ---------- คู่แข่งเรียนรู้จากการเล่นของผู้เล่น ----------
   จำเป็นมุมมองของผู้เล่น (a = ห่างเส้นกลาง, b = เยื้องขวา) สลับฝั่งแล้วยังใช้ต่อได้
   spots [a, b, ยิงกี่ลูก, เข้ากี่ลูก] | man, tow, fire = เล่นกี่วิ ลากตะกร้ากี่วิ ยิงกี่ลูก แยกตามเวลาที่เหลือช่องละ 10 วิ | wait / waits = เล็งนานเท่าไรก่อนยิง | mem = ทางที่ผู้เล่นลากตะกร้า | k = จำนวนแมตช์แบบถ่วงน้ำหนัก */
const FADE = .75, LEARN = { easy: .4, normal: .7, hard: 1, max: 1 }, r2 = v => Math.round(v * 100) / 100, nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
export const newMind = () => ({ v: 1, n: 0, k: 0, spots: [], man: Array(10).fill(0), tow: Array(10).fill(0), fire: Array(10).fill(0), wait: 0, waits: 0, mem: [] });
// อ่านความจำจากแมตช์ก่อน ๆ ของเก่าจางลงแมตช์ละนิด ผู้เล่นเปลี่ยนวิธีเล่นแล้วคู่แข่งจะตามทัน
export function recall(m) {
  const o = newMind(); if (!m || m.v !== 1 || !nums([m.n, m.k, m.wait, m.waits], 4) || !nums(m.man, 10) || !nums(m.tow, 10) || !nums(m.fire, 10) || !Array.isArray(m.spots) || !Array.isArray(m.mem)) return o;
  o.n = m.n; o.k = m.k * FADE; o.wait = m.wait * FADE; o.waits = m.waits * FADE; o.man = m.man.map(v => v * FADE); o.tow = m.tow.map(v => v * FADE); o.fire = m.fire.map(v => v * FADE); o.spots = m.spots.filter(p => nums(p, 4)).map(p => [p[0], p[1], p[2] * FADE, p[3] * FADE]).filter(p => p[2] > .4); o.mem = m.mem.filter(p => nums(p, 8)); return o;
}
// ช่วงที่ผู้เล่นมักปล่อยตะกร้านิ่ง: [เหลือกี่วิ, สัดส่วนที่ลาก, สัดส่วนที่ลากเฉลี่ย]
export function calm(m) { const T = m.tow.reduce((a, b) => a + b, 0) / Math.max(1, m.man.reduce((a, b) => a + b, 0)); let b = -1, q = 9; for (let i = 2; i < 9; i++) if (m.man[i] > 4) { const v = m.tow[i] / m.man[i] + (i - 2) * .02; if (v < q) { q = v; b = i } } return [b * 10 + 9, b < 0 ? 1 : m.tow[b] / m.man[b], T] }
export class Sim {
  constructor(cfg) {
    this.cfg = Object.assign({ side: -1, card: 1, mode: 'match', opp: 'normal', ally: true, assist: true, lock: false, learn: true, mind: null, bot: 0 }, cfg);
    this.cfg.auto = { ...AUTO, ...this.cfg.auto }; this.duty = { '-1': {}, '1': {} }; this.t = 0; this.ev = []; this.pen = { '-1': [], '1': [] }; this.stat = { '-1': { shot: 0, hit: 0 }, '1': { shot: 0, hit: 0 } };
    this.items = []; this.balls = []; this.robots = []; this.statics = []; this.gates = []; this.xHits = 0;
    const w = this.w = new C.World({ gravity: V(0, -9.81, 0), allowSleep: true }); w.solver.iterations = 8; const bp = w.broadphase = new C.SAPBroadphase(w), need = bp.needBroadphaseCollision; bp.needBroadphaseCollision = (a, b) => a.pair !== b && b.pair !== a && need.call(bp, a, b);   // หุ่นกับป้อมที่กำลังลากเป็นก้อนเดียวกัน ไม่ผลักกันเองจนไถล
    this.mS = new C.Material('s'); this.mP = new C.Material('p'); this.mB = new C.Material('b'); this.mR = new C.Material('r'); this.mF = new C.Material('f'); this.mT = new C.Material('t'); this.mL = new C.Material('l');
    const cm = (a, b, f, r) => w.addContactMaterial(new C.ContactMaterial(a, b, { friction: f, restitution: r }));
    cm(this.mS, this.mP, .5, .05); cm(this.mP, this.mP, .4, .05); cm(this.mB, this.mS, .4, .45); cm(this.mB, this.mB, .2, .3); cm(this.mB, this.mP, .3, .2); cm(this.mB, this.mR, .3, .15); cm(this.mB, this.mF, .35, .4); cm(this.mR, this.mS, 0, 0); cm(this.mR, this.mR, .02, 0); cm(this.mR, this.mP, .15, 0); cm(this.mT, this.mP, .0008, .02); cm(this.mL, this.mS, 0, 0); cm(this.mL, this.mP, .3, .05); cm(this.mL, this.mB, .3, .2); cm(this.mL, this.mR, .1, 0); cm(this.mL, this.mT, .0008, .02); cm(this.mT, this.mB, .4, .45); cm(this.mT, this.mR, 0, 0);   // พื้นช่อง MAKE เป็นแผ่นลื่น บล็อกไถลต่อได้ (cannon คิดแรงเสียดทานเป็นแรงดลต่อก้าว ค่าจึงเล็กกว่าจริง ~480 เท่า)
    this.build(); this.props(); this.forts(); this.xsign();
    const s = this.cfg.side;
    for (const a of [-1, 1]) for (const n of [0, 1]) if (a === s ? (n === 0 || this.cfg.ally) : this.cfg.opp !== 'off') this.addRobot(a, n);
    this.me = this.robots.find(r => r.s === s && r.n === 0); this.me.human = true;
    this.mind = this.cfg.learn && this.cfg.mode === 'match' && this.cfg.opp !== 'off' ? recall(this.cfg.mind) : null; this.know = 0;
    if (this.mind) { const f = this.fort[s]; f.mem = this.mind.mem.map(m => [m[0], m[1] * -s, m[2], m[3] * -s, m[4], m[5], m[6], m[7] * -s]); f.own = [...f.mem]; if (f.mem.filter(m => m[5]).length > 40) f.seen = 14 }
    this.setPhase(this.cfg.mode === 'practice' ? 'practice' : 'ready');
    this.scores = this.score();
  }
  say(type, d) { this.ev.push({ type, ...d }) }
  // ดูผู้เล่นทุก .1 วิ: ลากตะกร้าตอนไหน เล็งอยู่นานเท่าไรแล้ว (know = คู่แข่งรู้ทางแค่ไหน 0–1)
  watch() {
    const M = this.mind; if (!M || this.phase !== 'manual' || (this.wt = (this.wt || 0) - DT) > 0) return; this.wt = .1; let r = null; for (const o of this.robots) if (o.human) r = o; else o.lined = 0; if (!r) return;
    const i = clamp(Math.floor(this.left / 10), 0, 9), q = r.sol; M.man[i] += .1; if (r.tow) M.tow[i] += .1; r.lined = r.ammo && q && q.ok && !q.block && Math.abs(q.yaw) < .10 ? (r.lined || 0) + .1 : 0; this.know = (LEARN[this.cfg.opp] || 0) * Math.min(1, M.spots.reduce((a, p) => a + p[2], 0) / 18);
  }
  // ผู้เล่นยิงหนึ่งลูก: จำจุดที่ยืนยิง และนับว่าลูกนั้นเข้าไหม
  shotBy(r, b) {
    const M = this.mind; if (!M || !r.human || this.phase !== 'manual' || r.aim !== 'fort') return; if (this.t - (r.lastShot ?? -9) > .9) { M.wait += Math.min(3, r.lined || 0); M.waits++ } r.lastShot = this.t; r.lined = 0; M.fire[clamp(Math.floor(this.left / 10), 0, 9)]++;
    const a = r.x * r.s, c = r.z * -r.s; let p = null, d = .3; for (const o of M.spots) { const e = hyp(o[0] - a, o[1] - c); if (e < d) { d = e; p = o } } if (p) { p[0] += (a - p[0]) / (p[2] + 1); p[1] += (c - p[1]) / (p[2] + 1); p[2]++ } else M.spots.push(p = [a, c, 1, 0]); b.spot = p;
  }
  // ตะกร้าฝั่ง s ไปอยู่ที่ (x, z) แล้วตรงระยะยิงจากจุดที่ผู้เล่นชอบยืนแค่ไหน (0–1) รวมจุดที่ผู้เล่นยืนอยู่ตอนนี้ด้วย
  dread(s, x, z) {
    const M = this.mind, L = FAR + gunD(this.robots.find(r => r.human) || {}), near = (a, b) => Math.max(0, 1 - Math.abs(hyp(a - x, b - z) - L) / .34); let q = 0, w = .001; for (const p of M.spots) { q += p[2] * near(-s * p[0], s * p[1]); w += p[2] }
    const r = this.robots.find(r => r.human); return q / w * .5 + (r && r.ammo ? near(r.x, r.z) * .5 : 0);
  }
  // ความจำหลังจบแมตช์นี้ เอาไปใช้แมตช์หน้า (null = เล่นน้อยเกินไป ไม่นับ)
  learn() {
    const M = this.mind, s = this.cfg.side; if (!M || M.man.reduce((a, b) => a + b, 0) - this.cfgMan() < 20) return null; const A = this.fort[s].own || [], st = Math.max(1, A.length / 360), mem = []; for (let i = 0; i < A.length; i += st) { const m = A[Math.floor(i)]; mem.push([m[0], m[1] * -s, m[2], m[3] * -s, m[4], m[5], m[6], m[7] * -s].map(r2)) }
    return { v: 1, n: M.n + 1, k: r2(M.k + 1), spots: [...M.spots].sort((a, b) => b[2] - a[2]).slice(0, 12).map(p => p.map(r2)), man: M.man.map(r2), tow: M.tow.map(r2), fire: M.fire.map(r2), wait: r2(M.wait), waits: r2(M.waits), mem };
  }
  cfgMan() { return recall(this.cfg.mind).man.reduce((a, b) => a + b, 0) }
  /* ---------- สนาม ---------- */
  shape(sh, g, m) { sh.collisionFilterGroup = g; sh.collisionFilterMask = m; return sh }
  bx(x0, x1, y0, y1, z0, z1, g = G.STR) {
    [x0, x1] = [Math.min(x0, x1), Math.max(x0, x1)];[z0, z1] = [Math.min(z0, z1), Math.max(z0, z1)];
    const b = new C.Body({ mass: 0, material: this.mS }); b.addShape(this.shape(new C.Box(V((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)), g, -1)); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); this.w.addBody(b);
    if (g === G.STR || g === G.WALL) this.statics.push([x0, x1, y0, y1, z0, z1]);
  }
  build() {
    const b = this.bx.bind(this); b(-14, 14, -.5, 0, -14, 14, G.FLOOR);
    for (const s of [-1, 1]) {
      b(s * D.ix, s * (D.ix + .1), 0, D.frame, -1.6, 1.6, G.WALL);
      b(-2.4, 2.4, 0, D.wall, s * D.iz, s * (D.iz + .1), G.WALL);
      for (const a of [-1, 1]) {
        this.shelf(a, s, .301, D.resX - .165, D.pinDX.slice(0, 2)); this.shelf(a, s, D.resX + .165, 1.324, D.pinDX.slice(2));                    // ชั้นทรัพยากร
        for (const q of [-1, 1]) b(a * D.resX + q * .165 - .008, a * D.resX + q * .165 + .008, D.resY, D.frame, s * D.resFront, s * D.iz);
        b(a * D.resX - .17, a * D.resX + .17, D.resY, D.frame, s * D.resFront, s * (D.resFront + .016)); b(a * D.resX - .16, a * D.resX + .16, D.resY + .006, D.frame, s * (D.guardZ - .0025), s * (D.guardZ + .0025)); b(a * D.resX - .16, a * D.resX + .16, D.frame - .020, D.frame - .0152, s * D.guardZ, s * D.iz); b(a * .284, a * 1.344, D.wall, D.frame, s * D.iz, s * (D.iz + .1), G.WALL);
        for (const [y0, y1] of [[0, .037], [.222, D.tableY]]) { b(a * .06, a * .30, y0, y1, s * 1.282, s * 1.318); b(a * .27, a * .30, y0, y1, s * 1.318, s * D.iz) } b(a * .265, a * .305, 0, D.tableY, s * 1.28, s * 1.32);   // โครงกล่องโปร่งปลายโต๊ะกลาง
        b(a * 1.3125, a * 1.3275, 0, .05, s * D.footZ, s * D.iz);   // แท่งฐานยื่นจากโคนเสา
        { const f = new C.Body({ mass: 0, material: this.mS }), q = new C.Quaternion(); q.setFromEuler(0, PI / 8, 0); f.addShape(this.shape(new C.Cylinder(POST[0], POST[0], D.postY - POST[2], 8), G.STR, -1), V(0, -POST[2] / 2, 0), q); f.addShape(this.shape(new C.Cylinder(POST[1], POST[0], POST[2], 8), G.STR, -1), V(0, (D.postY - POST[2]) / 2, 0), q); f.position.set(a * D.postX, D.postY / 2, s * D.postZ); this.w.addBody(f); this.statics.push([a * D.postX - .02, a * D.postX + .02, 0, D.postY, s * D.postZ - .02, s * D.postZ + .02]) }   // เสาเสียบกรวยแปดเหลี่ยม 40 มม. เท่าเสาสนาม ขอบหัวเสาลบมุมให้รูกรวยไถลเข้าศูนย์
        b(a * 2.085, a * 2.115, 0, .045, s * .5, s * .68);
        { const f = new C.Body({ mass: 0, material: this.mS }); f.addShape(this.shape(new C.Box(V(.050, .006, .050)), G.SEAT, G.CONE)); f.position.set(a * D.postX, .039, s * D.postZ); this.w.addBody(f) }   // บ่ารองฐานกรวยรอบโคนเสา: กรวยที่สวมอยู่นั่งเต็มฐาน โดนชนแล้วโยกกลับมาตั้งตรง
        b(a * 2.20, a * D.ix, D.rodY - .035, D.rodY, s * D.rodZ - .02, s * D.rodZ + .02);
        b(a * (D.postX - .02), a * (D.postX + .02), 0, D.pinY + .0132, s * .48, s * .52);
        for (const y of [.05, D.pinY + .0102]) b(a * 2.124, a * D.ix, y - .05, y, s * .4925, s * .5075);   // แท่งข้างชั้นหมุดจากเสามุมถึงเสากำแพง
        for (const x of [.31, 1.32]) { const q = new C.Body({ mass: 0, material: this.mS }); q.addShape(this.shape(new C.Box(V(.0075, .025, .0863)), G.STR, -1)); q.position.set(a * x, .6586, s * 1.4274); q.quaternion.setFromEuler(s * .80, 0, 0); this.w.addBody(q) }   // แท่งเอียงใต้ชั้นข้าง
      }
      // พื้นที่กลยุทธ์: พื้นช่อง แผ่นบน และเสาคั่น 80 มม.
      const [z0, z1] = D.tableZ; b(-D.tableX, D.tableX, 0, D.slotFloor, s * z0, s * z1); this.w.bodies[this.w.bodies.length - 1].material = this.mT; this.tableTop(s, z0, z1);
      for (const [p, q] of [[.32, .40], [.54, .62], [.76, .84], [.98, 1.06], [1.20, 1.28]]) b(-D.tableX, D.tableX, D.slotFloor, .20, s * p, s * q);
      b(s * D.pinX, s * D.ix, D.pinY - .04, D.pinY, -D.pinHalf, D.pinHalf); b(s * 2.0965, s * 2.1115, D.pinY - .0398, D.pinY + .0102, -D.pinHalf, D.pinHalf);
      b(-D.towerX, D.towerX, D.towerLv[(s + 1) / 2] - .0525, D.towerLv[(s + 1) / 2], -D.towerZ, D.towerZ);
      for (const a of [-1, 1]) { b(a * .0866, a * .1134, 0, D.towerTop, s * .2866, s * .3134); b(a * .24, a * .28, D.towerTop - .055, D.towerTop, -.32, .32); }
      b(-.28, .28, D.towerTop - .055, D.towerTop, s * .28, s * .32);
    }
    b(-.09, .09, D.towerTop - .028, D.towerTop - .020, -.3, .3); for (const a of [-1, 1]) b(a * .089, a * .111, D.towerTop - .055, D.towerTop, -.3, .3);
  }
  // แผ่นบนโต๊ะกลางเจาะช่องสี่เหลี่ยมลึก 7 มม. รับฐานกรวยและลูกบาศก์ (ขอบช่องเป็นกล่องเล็กรวมเป็นวัตถุเดียว)
  tableTop(s, z0, z1) {
    const b = new C.Body({ mass: 0, material: this.mS }), X = D.tableX, F = D.tableF, h = D.hole, add = (x0, x1, y0, y1, u, v) => b.addShape(this.shape(new C.Box(V((x1 - x0) / 2, (y1 - y0) / 2, (v - u) / 2)), G.STR, -1), V((x0 + x1) / 2, (y0 + y1) / 2, s * (u + v) / 2));
    add(-X, X, .20, F, z0, z1); add(-X, -h, F, D.tableY, z0, z1); add(h, X, F, D.tableY, z0, z1); let p = z0; for (const z of [...D.slotZ].reverse()) { add(-h, h, F, D.tableY, p, z - h); p = z + h } add(-h, h, F, D.tableY, p, z1);
    this.w.addBody(b); const Z = [s * z0, s * z1].sort((i, j) => i - j); this.statics.push([-X, X, .20, D.tableY, ...Z]);
  }
  // ชั้นวางหมุดมีรูรองฐาน: พื้นรับ (มองไม่เห็น) แทนขอบรูที่ค้ำท้องหมุด ขอบรอบรูกันหมุดไถลและล้ม (รวมเป็นวัตถุเดียวเพื่อความเร็ว)
  shelf(a, s, x0, x1, dx) {
    const b = new C.Body({ mass: 0, material: this.mS }), y = D.resY, f = y - D.seatD, R = D.seatR + .0015, z0 = D.resFront, z1 = D.iz;
    const add = (p, q, y0, y1, u, v) => b.addShape(this.shape(new C.Box(V((q - p) / 2, (y1 - y0) / 2, (v - u) / 2)), G.STR, -1), V(a * (p + q) / 2, (y0 + y1) / 2, s * (u + v) / 2));
    add(x0, x1, y - .04, f, z0, z1); add(x0, x1, f, y, z0, D.resZ - R); add(x0, x1, f, y, D.resZ + R, z1);
    let p = x0; for (const d of dx) { add(p, D.resX + d - R, f, y, D.resZ - R, D.resZ + R); p = D.resX + d + R } add(p, x1, f, y, D.resZ - R, D.resZ + R);
    this.w.addBody(b); const X = [a * x0, a * x1].sort((i, j) => i - j), Z = [s * z0, s * z1].sort((i, j) => i - j); this.statics.push([...X, y - .04, y, ...Z]);
  }
  item(kind, own, x, y, z, o = {}) {
    const it = { id: this.items.length, kind, own, st: 'free', p: V(x, y, z), yaw: 0, hh: kind === 'pin' ? .145 : kind === 'cone' ? .085 : kind === 'flag' ? .02 : .06, ...o };
    if (kind !== 'flag') {
      const b = it.b = new C.Body({ mass: kind === 'pin' ? .2 : .15, material: this.mP, allowSleep: true, sleepSpeedLimit: .12, sleepTimeLimit: .4, linearDamping: .15, angularDamping: .3 });
      const a = (sh, dy = 0) => b.addShape(this.shape(sh, G.PROP, ~G.GRIP), V(0, dy, 0));
      if (kind === 'letter' || kind === 'bonus') a(new C.Box(V(.06, .06, .06)));
      if (kind === 'cone') {   // กรวยกลวงจริง: ฐานสี่เหลี่ยมเจาะรู ผนังแปดแผ่นเอียงตามทรงกรวย เสาลอดได้ตลอด
        for (const q of [-1, 1]) { b.addShape(this.shape(new C.Box(V(.06, .01, .009)), G.PROP | G.CONE, ~G.GRIP), V(0, -.075, q * .051)); b.addShape(this.shape(new C.Box(V(.009, .01, .042)), G.PROP | G.CONE, ~G.GRIP), V(q * .051, -.075, 0)) }
        for (let i = 0; i < 8; i++) { const h = i * PI / 4, q = new C.Quaternion(), t = new C.Quaternion(); q.setFromEuler(0, -h, 0); t.setFromEuler(0, 0, .127); b.addShape(this.shape(new C.Box(V(.0028, .0755, .0165)), G.PROP | G.CONE, ~G.GRIP), V(.0368 * Math.cos(h), .01, .0368 * Math.sin(h)), q.mult(t)) }
        b.mass = .15; b.updateMassProperties();
      }
      if (kind === 'pin') { a(new C.Cylinder(.05, .035, .14, 8), -.075); a(new C.Cylinder(.026, .05, .15, 8), .07) }
      b.position.set(x, y, z);
    }
    this.items.push(it); return it;
  }
  free(it, x, y, z, yaw = 0) { it.st = 'free'; const b = it.b; b.position.set(x, y, z); b.quaternion.setFromEuler(0, yaw, 0); b.velocity.setZero(); b.angularVelocity.setZero(); if (!b.world) this.w.addBody(b); b.wakeUp(); it.fort = it.rob = null }
  take(it) { if (it.b && it.b.world) this.w.removeBody(it.b) }
  props() {
    this.card = this.cfg.card || 1 + Math.floor(Math.random() * 6);
    CARDS[this.card - 1].forEach((c, i) => { const it = c === 'c' ? this.item('cone', 0, 0, D.tableF + .086, CARD_Z[i]) : this.item('bonus', 0, 0, D.tableF + .061, CARD_Z[i], { val: c }); this.w.addBody(it.b); it.b.sleep() });
    for (const a of [-1, 1]) for (const t of [-1, 1]) {
      for (const dx of D.pinDX) { const it = this.item('pin', a, a * (D.resX + dx), D.resY - D.seatD + .146, t * D.resZ); this.w.addBody(it.b); it.b.sleep() }
      const g = { s: a, t, open: false, slide: 0, balls: [] }; this.gates.push(g); this.fill(g, 10);
    }
    for (const y of D.towerLv) for (const [x, zs] of [[-.057, [-.232, -.139, -.046, .046, .139, .232]], [0, [-.093, 0, .093]], [.057, [-.232, -.139, -.046, .046, .139, .232]]]) for (const z of zs) this.ball('dock', x, y + D.ball - .0078, z);
  }
  fill(g, n) { for (let k = 0; k < n; k++) { const i = g.balls.length, L = Math.floor(i / 11), j = i % 11, row = j < 4 ? 0 : j < 7 ? 1 : 2, col = row === 0 ? j - 1.5 : row === 1 ? j - 5 : j - 8.5; const b = this.ball('gate', g.s * D.resX + col * .073, D.resY + .036 + L * .06, g.t * (1.231 + row * .061)); g.balls.push(b); if (g.open) this.live(b, b.p.x, b.p.y, b.p.z) } }
  ball(st, x, y, z) { const b = { st, p: V(x, y, z), t: 0, q: new C.Quaternion() }; b.q.setFromEuler(Math.random() * 6.3, Math.random() * 6.3, 0); this.balls.push(b); return b }
  live(b, x, y, z, vx = 0, vy = 0, vz = 0, by = 0) {
    if (!b.b) { b.b = new C.Body({ mass: .03, material: this.mB, sleepSpeedLimit: .06, sleepTimeLimit: .5, angularDamping: .35 }); b.b.addShape(this.shape(new C.Sphere(D.ball), G.BALL, -1)); b.b.shapes[0].material = this.mB }
    b.b.position.set(x, y, z); b.b.velocity.set(vx, vy, vz); b.b.angularVelocity.setZero(); b.b.linearDamping = .01; b.b.angularDamping = .35; b.b.sleepSpeedLimit = .06; b.in = 0; b.vy = vy; b.seen = false; b.b.shapes[0].collisionFilterMask = by ? ~(G.ROB | G.GRIP) : ~G.GRIP; if (!b.b.world) this.w.addBody(b.b); b.b.wakeUp(); b.b.quaternion.copy(b.q); b.st = 'live'; b.by = by; b.clr = 0; b.gun = null; b.hg = 0; b.t = 0; b.out = 0; b.p = b.b.position;
  }
  dead(b, st) { if (b.b && b.b.world) this.w.removeBody(b.b); b.p = V(b.p.x, b.p.y, b.p.z); b.st = st }
  forts() {
    this.fort = {};
    for (const s of [-1, 1]) {
      const b = new C.Body({ mass: 9, material: this.mR, allowSleep: true, sleepSpeedLimit: .02, sleepTimeLimit: .8, linearDamping: .97, angularDamping: .97, linearFactor: V(1, 0, 1), angularFactor: V(0, 1, 0) });
      const a = (hx, hy, hz, x, y, z) => { const h = this.shape(new C.Box(V(hx, hy, hz)), G.FORT, ~(G.FLOOR | G.XS)); h.material = this.mF; b.addShape(h, V(x, y, z)) };
      for (const q of FORT) a(...q);
      b.position.set(s * D.fortX, 0, 0); this.w.addBody(b); b.invInertia.x = b.invInertia.z = 0; b.updateInertiaWorld(true);   // หมุนได้แกนตั้งแกนเดียว: ถ้าไม่ตัดแกนอื่นออก ตัวแก้แรงชนจะคิดว่าเอียงหนีได้แล้วปล่อยให้จมเข้าหากัน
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
    if (b.st === 'in') this.groove(b, b.fort);
    b.vy = v.y;
  }
  // ร่องตะแกรง: ลูกบอลจมลงช่องลวดได้ราว 9 มม. ช้ากว่า ~0.35 ม./วิ จะข้ามลวดไม่พ้นแล้วล็อกในช่อง เร็วกว่านั้นกลิ้งข้ามไป
  groove(b, f) {
    const c = Math.cos(f.yaw), n = Math.sin(f.yaw), dx = b.p.x - f.x, dz = b.p.z - f.z, lift = b.p.y - D.fortTop - D.ball, ax = 2 * PI * ((dx * c - dz * n) / D.grid - .5), az = 2 * PI * ((dx * n + dz * c) / D.grid - .5);
    b.sink = .009 * clamp(1 - lift / .01, 0, 1) * (2 + Math.cos(ax) + Math.cos(az)) / 4; if (b.b.sleepState === 2) return;
    // กองลูกบอลที่แทบนิ่งแล้วให้หลับ ไม่งั้นสั่นเบียดกันจนเกมหน่วงตอนตะกร้าเต็ม
    const v = b.b.velocity, u = f.b.velocity, w = b.b.angularVelocity; if (hyp(v.x - u.x, v.y, v.z - u.z) < .12) { w.scale(1 - 25 * DT, w); v.x = u.x + (v.x - u.x) * (1 - 5 * DT); v.z = u.z + (v.z - u.z) * (1 - 5 * DT); b.calm += lift > .006 || b.sink > .0075 ? DT : DT * .25; if (b.calm > .5 && hyp(u.x, u.z) < .02) { b.calm = 0; b.b.sleep(); return } } else b.calm = 0;
    if (lift > .006) return; const fx = -4.2 * DT * Math.sin(ax), fz = -4.2 * DT * Math.sin(az), k = hyp(v.x - u.x, v.z - u.z) < .36 ? 1 - 4 * DT : 1;
    v.x = u.x + (v.x - u.x) * k + fx * c + fz * n; v.z = u.z + (v.z - u.z) * k - fx * n + fz * c;
  }
  enter(b, f) { this.duty[f.s].hit = this.t; if (b.spot) { b.spot[3]++; b.spot = null } b.st = 'in'; b.fort = f; b.b.linearDamping = .3; b.b.angularDamping = .6; b.b.sleepSpeedLimit = 2; b.b.sleepTimeLimit = 2; b.calm = 0; b.b.shapes[0].collisionFilterMask = ~(G.ROB | G.GRIP); this.stat[-f.s].hit++; if (!b.seen) this.say('score', { s: -f.s, txt: 'ยิงเข้าป้อม +10' }); b.seen = true }
  leave(b) { b.st = 'live'; b.in = 0; b.t = 1; b.out = 0; b.b.linearDamping = .01; b.b.angularDamping = .35; b.b.sleepSpeedLimit = .06; b.b.sleepTimeLimit = .5; b.b.wakeUp(); b.b.shapes[0].collisionFilterMask = ~G.GRIP; this.stat[-b.fort.s].hit--; b.fort = null }
  xsign() {
    const b = this.xb = new C.Body({ mass: .55, material: this.mR, allowSleep: false, linearFactor: V(0, 0, 0), angularFactor: V(0, 1, 0), angularDamping: .9 });
    for (const m of [-1, 1]) for (const v of [-1, 1]) { const q = new C.Quaternion(); q.setFromEuler(0, 0, m * v * .82); b.addShape(this.shape(new C.Box(V(.115, .045, .043)), G.XS, G.BALL), V(m * .125, v * .075, 0), q) }
    b.position.set(0, D.xY, 0); this.w.addBody(b); b.invMass = 0; b.invInertia.y = 1 / .0042;   // หมุนรอบแกนตั้งอย่างเดียว
  }
  get xYaw() { const q = this.xb.quaternion; return 2 * Math.atan2(q.y, q.w) }
  // ด้านมีสีอยู่ที่ +Z ของป้าย: คืน −1 เมื่อหันหาแดง, +1 หาน้ำเงิน, 0 เมื่อยังหันสัน
  xFace() { const n = Math.sin(this.xYaw); return Math.abs(n) > .5 ? Math.sign(n) : 0 }
  /* ---------- หุ่นยนต์ ---------- */
  addRobot(s, n) {
    if (s === this.cfg.side && n === 0 && this.cfg.bot === 2) return this.addMega(s, n); const tw = s === this.cfg.side && n === 0 && !!this.cfg.bot, gf = tw ? TWIN.gf : GF, W = TWIN, b = new C.Body({ mass: 10, material: this.mR, allowSleep: false, linearFactor: V(1, 0, 1), angularFactor: V(0, 1, 0) });
    const m = G.WALL | G.STR | G.PROP | G.BALL | G.ROB | G.FORT;
    const hard = G.WALL | G.STR | G.FORT | G.ROB, box = (hx, hy, hz, x, y, z, k) => b.addShape(this.shape(new C.Box(V(hx, hy, hz)), G.ROB, k), V(x, y, z)), mb = (ha, hy, hb, a, y, q, k) => box(hb, hy, ha, q + MOD[0], y, MOD[1] - a, k);   // mb = กล่องในพิกัดชุดบน
    const [B0, B1] = W.body, [W1, WO, ...YW] = W.well; box(tw ? .1635 : .1615, .164, tw ? (B1 - B0) / 2 : .212, tw ? -.0035 : -.0015, .168, tw ? (B0 + B1) / 2 : 0, tw ? hard : m & ~G.BALL); if (tw) mb(.0488, .0815, .1080, -.0868, .4615, .005, m); else box(.063, .168, .123, -.100, .500, -.015, m);   // ตัวหุ่น, หอลิฟต์หลัง
    box(tw ? .092 : .1215, .063, tw ? .032 : .037, tw ? gf : gf - .0205, .12, tw ? -.1655 : -.246, hard); if (tw) box(.008, .224, .004, W.post[0], .309, W.pl, m); else box(.012, .25, .005, .066, .282, -.204, m);   // หัวก้ามและเสายกข้างซ้าย
    box(.05, .05, tw ? .1405 : .20, .2830, .182, tw ? -.0055 : -.02, G.WALL); box(.058, .058, .058, gf, .2, tw ? -TWIN.reach : -REACH, 0);   // กันชนหน้า (ใบพัดแข็ง: ปลายใบแตะกำแพงแล้วหุ่นหยุด), ของที่ก้ามถืออยู่ เปิดใช้ตอนถือ
    if (tw) mb(.087, .1035, .1283, .050, .4415, -.0233, m & ~G.PROP); else box(.0985, .10, .145, .0615, .432, -.035, m); if (tw) box(.01, .01, .01, 0, .2, 0, 0); else box(.021, .0225, .037, -.142, .1075, -.241, hard);   // ท่อนตะกร้า, แผ่นประคองปากดูดบล็อกที่ยื่นข้างซ้าย
    if (tw) { box(.0950, .026, .0915, .235, HEAD.up.tower, W.lane, G.STR | G.FORT | G.ROB); mb(.0965, .085, .033, TWIN.gun, .4445, .142, m) } else { box(.0950, .030, .205, ARM.up.f - .0400, ARM.up.tower, -.022, G.STR | G.FORT | G.ROB); box(.060, .070, .042, 0, .422, .149, m) }
    if (tw) { const w = W.wall[1][0] + .004, q = (f0, f1, y1, l0, l1) => box((f1 - f0) / 2, (y1 - .004) / 2, (l1 - l0) / 2, (f0 + f1) / 2, (y1 + .004) / 2, (l0 + l1) / 2, G.BALL); q(-.163, .160, .332, B0, w); q(-.163, -W1, .345, w, B1); q(W1, .160, .345, w, B1) } else { box(.1365, .164, .212, -.0265, .168, 0, G.BALL); for (const e of [-1, 1]) box(.025, .164, .0535, .135, .168, e * .1585, G.BALL) }   // แบบ 1 ลูกบอลเข้าปากช่องหน้ากลางหุ่น กว้าง 21 ซม. แบบ 2 เข้าข้างขวาหน้าล้อหลัง
    const SH = (W.side.f[1] - W.side.f[0]) / 2, SC = (W.side.f[0] + W.side.f[1]) / 2; if (tw) for (const e of [0, 1]) box(SH, .022, .022, SC, .212, e * TWIN.side.p, e ? G.STR | G.FORT | G.ROB : 0); else { box(.036, .030, .150, ARM.low[0], ARM.low[1] + ARM.low[2], -.012, G.STR | G.FORT | G.ROB); box(.075, .014, .1335, .23, .129, -.0145, G.STR | G.FORT | G.ROB) }   // ที่ปัดล่างและก้านแขน ขยับตามแขน (ที่ปัดบนและชุดยิงข้างขวาอยู่ด้านบน)
    box(tw ? .138 : .124, .032, tw ? .004 : .016, tw ? -.005 : gf - .009, .32, tw ? -.1320 : -.216, hard); box(.028, .068, tw ? .004 : .012, .065, .36, tw ? -.1320 : -.223, hard); if (tw) mb(.087, .060, .1283, .050, TWIN.rim[0] - .06, -.0233, m & ~G.PROP); else box(.0180, .067, .144, -.0220, .602, -.036, hard); for (const e of [-1, 1]) box(.004, .050, tw ? .030 : .036, gf + e * .081, .12, tw ? -.167 : -.246, G.PROP); if (tw) { mb(.0245, .018, .028, .1100, .507, .06, hard); mb(.0150, .029, .1283, .012, .50, -.0233, hard) } else { box(.0245, .018, .028, .1505, .507, .1335, hard); box(.0150, .029, .144, .012, .640, -.036, hard) }   // 20 = มุมขวาหน้าของตะกร้า, 18, 19 = ขาหนีบสองข้าง ชนและดันของได้จริง
      // รางเลื่อนก้าม หัวเลื่อน และแผ่นข้างส่วนบนที่อยู่หน้าหอลิฟต์
    const h = s < 0 ? 0 : PI, t = s === this.cfg.side ? (n ? 1 : -1) * (this.cfg.auto.half > 0 ? -1 : 1) * -s : n ? 1 : -1, hx = s * (D.startX + .0835), hz = t * D.startZ - s * .035; b.position.set(hx, 0, hz);   // วางให้ทั้งคันรวมที่ปัดหน้าอยู่กลางกรอบเริ่มต้น
    b.quaternion.setFromEuler(0, h, 0); this.w.addBody(b);
    b.invInertia.set(0, b.invInertia.y * .08, 0); b.updateInertiaWorld(true);   // ล้อเกาะพื้น: แรงชนบิดตัวหุ่นได้ยาก
    const lvl = s === this.cfg.side ? 'hard' : this.cfg.opp, k = { easy: [.4, .06], normal: [.65, .035], hard: [1, .012], max: [1, .002] }[lvl] || [1, .012];
    const r = { s, n, t, b, h, twin: tw, solo: 0, x: b.position.x, z: b.position.z, lift: PARK, want: this.cfg.mode === 'practice' ? UP : PARK, park: PARK, gate: 0, conv: 0, gw0: 0, ej: 0, max: tw ? this.cfg.mode === 'practice' ? TWIN.max : TWIN.pre : LIFT_MAX, sk: null, bh: BY, rim: tw ? TWIN.rim[0] : HOP.rim, pf: HOP.belt, rh: TWIN.hi, src: 0, lift3: 0, rimHi: 0, l4: 0, gt: 0, mod: this.cfg.mode === 'practice', ammo: 0, held: null, bay: [], push: 0, out: null, snap: 0, trig: 0, spin: 0, sweep: 0, aiming: 0, aim: 'fort', cool: 0, load: [], ready: null, la: ARM.fold, ua: tw ? HEAD.up.tower : ARM.up.tower, lowTo: ARM.fold, upTo: tw ? HEAD.up.tower : ARM.up.tower, upR: 1, tw: [1, 1], jm: [0, 0], al: 0, aw: 0, at: 0, tv: [0, 0], tb: (tw ? BLADE2 : BLADE).map((z, k) => Float32Array.from({ length: z.length * 4 }, (_, i) => i % 2 ? ARM.R[k] : 0)), scan: 0, pv: [0, 0], intake: true, cmd: { vx: 0, vz: 0, w: 0 }, human: false, tow: null, close: 0, rel: null, flag: true, k: k[0], err: k[1], manualLift: 0, let: 0, rk: tw ? { it: null, f: RACK.park, up: 0, sw: 0, q: null, s: 0, t: 0, hold: 0, top: null } : null, top: null, slx: 0, slg: 0, sln: 0, sq: 0, hd: tw ? { y: TOP.park, u: 0, op: TOP.wide, h: 0, v: 0, m: null, go: null, df: 0, du: 0, tq: null, cb: 0 } : null, home: { x: hx, z: hz, h } };
    // เปลือกสำหรับกรวยโดยเฉพาะ: ชิ้นที่กล่องชนหลักไม่มี (ลำดับตรงกับ shell) ปิดไว้จนกว่ามีกรวยเข้าใกล้
    const iy = b.invInertia.y; if (tw) { r.sd = [1].map(e => Object.assign(Object.create(r), { me: r, e, i: 1, h: h - e * PI / 2, la: ARM.fold, ub: 0, dn: 0, tw: [1, 1], jm: [0, 0], tb: [Float32Array.from({ length: BLADE2[0].length * 4 }, (_, i) => i % 2 ? TWIN.side.R : 0)] })); r.sg = b.shapes.length; for (const f of W.post) box(.008, .245, .004, f, .288, W.pl, 0); r.sx = b.shapes.length; box(SH, .022, .022, SC, W.side.up, W.side.p, hard); box(.008, .224, .004, W.post[1], .309, W.pl, m); for (const [w, e] of [[W.wall[0][1], -1], [W.wall[1][1], 1]]) box(.018, .075, .0075, W.nose - .018, .175, w + e * .0115, hard); for (const [u, v] of [[YW[0], YW[1]], [YW[2], YW[3]]]) { { const e = WO - (u < .2 ? W.side.give : 0); box(W1, (v - u) / 2, .055, 0, (u + v) / 2, e - .055, hard) } box(W1, (v - u) / 2 - .004, .015, 0, (u + v) / 2 + .004, WO - .015, G.BALL) } r.sy = b.shapes.length; for (const i of [.1325, .1325, -.1325, -.1325]) box(.0045, .008, .065, i, .3, 0, hard);   // sy = ก้านแขนหน้าหลังของที่ปัดล่างกับบน กันเสาหอลอดเข้าหลังใบปัด
     
      for (const [i, q] of this.shell({ ...r, la: 0 }).entries()) if (q.x || i < 5) { const o = new C.Quaternion(); if (q.rx) o.setFromAxisAngle(XAX, q.rx); b.addShape(this.shape(new C.Box(V(...q.h)), G.ROB, G.PROP), V(...q.c), o) } }   // ท้องหุ่นแบบ 2 กลวงด้านหน้า: ผนัง พื้น และแผ่นเอียงสองข้างเป็นชิ้นแยกให้บล็อกตกลงไปได้จริง
    r.cs = this.shell({ ...r, la: 0 }).map((q, i) => { if (i < 5 || q.x) return 0; const e = q.bl ? .014 : 9; b.addShape(this.shape(new C.Box(V(q.sl ? q.h[0] : Math.min(e, q.h[0]), Math.min(e, q.h[1]), q.sl ? Math.min(e, q.h[2]) : q.h[2])), G.ROB, 0), V(...q.c)); return b.shapes.length - 1 }); if (tw) { r.sr = b.shapes.length; { const F = RACK.fold.map(([p, q]) => [(q - p) / 2, (p + q) / 2]); box(F[0][0], F[1][0], F[2][0], F[0][1], F[1][1], F[2][1], hard) } box(.056, .0835, .056, RACK.park, RACK.y + .0865, -RACK.u, 0); box(.056, .0835, .056, RACK.park, RACK.y + .0865 + TOP.step, -RACK.u, 0); box(.056, .0835, .056, TWIN.gf, .6, -RACK.u, 0); box((TWIN.post[1] - TWIN.post[0]) / 2 + .014, TOP.half, .0082, (TWIN.post[0] + TWIN.post[1]) / 2, TOP.park, -.1373, hard); } b.invInertia.set(0, iy, 0); b.updateInertiaWorld(true); if (tw) b.boundingRadius = 1.1;   // ก้ามยกได้ถึง 92 ซม. รัศมีตรวจชนต้องคลุมถึง
    this.robots.push(r); return r;
  }
  // หุ่นแบบ 3: ตัวถัง กลไก และโปรแกรมอยู่ใน mega.js ใช้ช่องข้อมูลชุดเดียวกับหุ่นอื่นเท่าที่ส่วนกลางของเกมอ่าน
  addMega(s, n) {
    const b = new C.Body({ mass: 10, material: this.mR, allowSleep: false, linearFactor: V(1, 0, 1), angularFactor: V(0, 1, 0) }), mi = megaBody(this, b, G), h = s < 0 ? 0 : PI, t = (this.cfg.auto.half > 0 ? 1 : -1) * -s, x = s * D.startX, z = t * D.startZ, pr = this.cfg.mode === 'practice';
    b.position.set(x, 0, z); b.quaternion.setFromEuler(0, h, 0); this.w.addBody(b); b.invInertia.set(0, b.invInertia.y * .08, 0); b.updateInertiaWorld(true);
    const r = { s, n, t, b, h, mega: megaNew(), mi, twin: false, x, z, lift: .1, want: .1, park: .1, gate: 0, conv: 0, gw0: 0, ej: 0, max: MG.roof, sk: null, bh: BY, rim: MG.roof, pf: MG.hop[2], mod: pr, ammo: 0, held: null, bay: [], push: 0, out: null, snap: 0, trig: 0, spin: 0, sweep: 0, aiming: 0, aim: 'fort', cool: 0, load: [], ready: null, la: ARM.fold, ua: .4, lowTo: ARM.fold, upTo: .4, upR: 1, tw: [1, 1], jm: [0, 0], al: 0, aw: 0, at: 0, tv: [0, 0], tb: [[], []], scan: 0, pv: [0, 0], intake: true, suck: false, cmd: { vx: 0, vz: 0, w: 0 }, human: false, tow: null, close: 0, rel: null, flag: false, k: 1, err: .012, manualLift: 0, let: 0, rk: null, top: null, slx: 0, slg: 0, sln: 0, sq: 0, hd: null, home: { x, z, h } };
    if (pr) megaFit(r); this.robots.push(r); return r;
  }
  loc(r, x, z) { const dx = x - r.x, dz = z - r.z, c = Math.cos(r.h), n = Math.sin(r.h); return [dx * c - dz * n, dx * n + dz * c] }
  // กรอบก้าม: u = ออกข้างซ้าย, v = ตามยาวจากแนวก้าม
  gl(r, x, z) { const [f, l] = this.loc(r, x, z); return [-l, f - armF(r)] }
  gp(r, u, v = 0) { return this.pt(r, armF(r) + v, -u) }
  pt(r, f, l = 0) { const c = Math.cos(r.h), n = Math.sin(r.h); return [r.x + f * c + l * n, r.z - f * n + l * c] }
  // กรอบของชุดบน (หอ ตะกร้า ที่ยิง): แบบ 1 ตรงกับตัวหุ่น แบบ 2 หมุนไป 90° และเยื้องกลาง
  mod(r, x = r.x, z = r.z) { if (!r.twin) return { x, z, h: r.h }; const c = Math.cos(r.h), n = Math.sin(r.h); return { x: x + MOD[0] * c + MOD[1] * n, z: z - MOD[0] * n + MOD[1] * c, h: r.h + PI / 2 } }
  get running() { return ['auto', 'manual', 'final', 'practice'].includes(this.phase) }
  inSlot(it) { const p = it.p; if (it.kind !== 'letter' || it.st === 'held' || it.st === 'bay' || Math.abs(p.x) > D.tableX + .058 || p.y < D.slotFloor + .035 || p.y > .2) return -1; const a = Math.abs(p.z), i = D.slotZ.findIndex(z => Math.abs(z - a) < .1); return i < 0 ? -1 : i + (p.z > 0 ? 4 : 0) }
  usable(r, it) { return (it.own === 0 || it.own === r.s) && it.kind !== 'flag' && !['held', 'gone', 'anim', 'bay'].includes(it.st) }
  // สิ่งที่ก้ามจะทำได้ตรงหน้า: จับ หรือ วาง
  find(r, far = false) {
    const f1 = far ? .85 : .46, lt = far ? .2 : .115; let best = null, bs = 9;
    const test = (o, x, z, y) => { const [f, l] = this.gl(r, x, z); if (f < .2 || f > f1 || Math.abs(l) > lt || y > r.max + .03) return; o.eu = f - armR(r); o.ev = l; const q = Math.abs(f - armR(r)) + 2 * Math.abs(l); if (q < bs) { bs = q; best = o } };
    if (r.held) { for (const k of this.sockets(r, r.held)) test({ do: 'place', k, y: k.hover }, k.x, k.z, k.hover) }
    else for (const it of this.items) { if (!this.usable(r, it) || this.inSlot(it) >= 0 || it.st === 'fixed' || it.kind === 'letter' || (it.kind === 'pin' && it.done) || (Math.abs(it.p.x) < .15 && it.p.y > .2)) continue; test({ do: 'pick', it, y: Math.max(it.p.y, it.hh) - (GRIP[it.kind] || 0) }, it.p.x, it.p.z, it.p.y - (GRIP[it.kind] || 0)) }
    if (!r.held && r.flag && !r.twin && (this.phase === 'final' || this.phase === 'practice') && r.mod) for (const t of [-1, 1]) if (!this.rodUsed(r.s, t)) test({ do: 'flag', t, y: .92 }, r.s * D.rodX, t * D.rodZ, .92);
    if (!best && !far && !r.held) best = this.ejFind(r) || (r.sweep <= 0 && this.items.some(i => this.reach(r, i)) ? { do: 'sweep', y: .12 } : null);
    return best;
  }
  // ของที่ลูกกลิ้งปัดบนเอื้อมถึง: บล็อกบนชั้นล่างของป้อมเรา กรวยและลูกบาศก์บนโต๊ะกลาง
  reach(r, it) {
    if (!(it.st === 'fort' ? it.own === r.s : it.st === 'free' && it.kind !== 'pin' && (it.own === 0 || it.own === r.s)) || it.p.y < .19 || it.p.y > .46) return false;
    const [f, l] = this.loc(r, it.p.x, it.p.z); return f > .1 && f < (r.twin ? .372 : .34) && (r.twin ? Math.abs(l - TWIN.lane) < .14 : Math.abs(l) < .2);
  }
  // ช่อง MAKE ที่บล็อกปากทางออก (ขวา = ก้อนแรกที่ดูดเข้า, ซ้าย = ก้อนล่าสุด) ดันลงได้ตอนนี้
  ejFind(r) {
    if (r.twin || !r.bay.length || Math.abs(Math.sin(r.h)) < .97) return null; let best = null, bq = .06;
    for (const side of [1, -1]) { const it = side > 0 ? r.bay[0] : r.bay[r.bay.length - 1]; if (it.kind !== 'letter') continue; for (const k of this.slots(r.s)) { const [f, l] = this.loc(r, k.x, k.z), q = Math.abs(f - BF); if (q < bq && l * side > .2 && l * side < .4) { bq = q; best = { do: 'eject', side, it, k, y: .12 } } } }
    return best;
  }
  slots(s) { const o = []; for (const t of [-1, 1]) D.slotZ.forEach((z, i) => { if (!this.items.some(j => j.own === s && this.inSlot(j) === i + (t > 0 ? 4 : 0))) o.push({ x: s * .061, y: D.slotFloor + .061, z: t * z, ch: WORD[i], i, t }) }); return o }
  // พ่นบล็อกออกเมื่อไรก็ได้: สายพานเขียวหมุนส่งออกข้างที่หันเข้าหาโต๊ะ (ไม่มีโต๊ะ = ข้างขวา ตันก็ออกซ้าย) พ้นสายพานแล้วบล็อกไถลไปเองตามแรงส่ง
  // ผู้เล่นปล่อยปุ่มพ่น: สายพานหยุดทันที บล็อกที่ยังออกไม่พ้นค้างอยู่ตรงนั้น
  halt(r) { const it = r.out; r.push = r.gw0 = r.vb = 0; r.out = null; if (it && r.bay.includes(it)) { it.V = [0, 0, 0]; it.W = [0, 0, 0]; r.half = [it, r.ej] } }
  eject(r, side = 0) {
    if (r.twin || r.mega || !this.running || !r.bay.length || r.push > 0) return false; if (!side && r.half && r.half[0] === (r.half[1] > 0 ? r.bay[0] : r.bay[r.bay.length - 1])) side = r.half[1]; r.half = null;   // พ่นค้างไว้ครึ่งก้อน: ออกทางเดิมต่อ
    if (!side) { const T = q => { const [x, z] = this.pt(r, BF, q * .38); return Math.abs(x) < .17 && Math.abs(z) < 1.32 }, B = q => this.jam(r, q, q * .30, .058); side = T(1) ? 1 : T(-1) ? -1 : B(1) && !B(-1) ? -1 : 1 }
    r.ej = side; r.gw0 = side > 0 ? .16 : 0; r.push = 1.1; r.out = side > 0 ? r.bay[0] : r.bay[r.bay.length - 1]; r.vb = 0; this.say('eject', { r }); return true;
  }
  // บล็อกที่ยื่นพ้นตัวหุ่นไปถึง l จะชนโครงสนาม ป้อม กำแพง หรือหุ่นคันอื่นไหม
  // บล็อกของหุ่นแบบ 2 ที่ยื่นพ้นหน้าหุ่นไปถึงแนว f จะชนอะไรลึกเท่าไร
  jamF(r, f, l, w) { const e = f + w; if (e < .166) return 0; let n = this.solid(r, [.162, e, BY - .055, BY + .055, l - w, l + w]); const [x, z] = this.pt(r, e, l); for (const o of this.robots) if (o !== r) { const [u, q] = this.loc(o, x, z), d = Math.min(.17 - Math.abs(u), .225 - Math.abs(q)); if (d > 0) n += d } return n }
  jam(r, side, l, w, f0 = BF, y0 = BY) { const e = l + side * w, a = side * .213; if ((e - a) * side <= .004) return 0; let n = this.solid(r, [f0 - w, f0 + w, y0 - .055, y0 + .055, Math.min(a, e), Math.max(a, e)]); const [x, z] = this.pt(r, f0, e); for (const o of this.robots) if (o !== r) { const [f, q] = this.loc(o, x, z), d = Math.min(.17 - Math.abs(f), .225 - Math.abs(q)); if (d > 0) n += d } return n }
  // ก้อนที่กำลังพ่น: วิ่งตามผิวสายพาน ดันก้อนที่ขวางหน้าไปด้วย พอพ้นสายพานก็หลุดเป็นอิสระพร้อมความเร็ว
  spit(r) {
    const it = r.out, q = r.ej; r.vb = r.far ? Math.min(VF, r.vb + VFA * DT) : Math.min(it.kind === 'bonus' ? .45 : VB, r.vb + 14 * DT); let nl; const w = .058 * (Math.cos(it.sk || 0) + Math.abs(Math.sin(it.sk || 0))); nl = it.bl + q * r.vb * DT; if (this.jam(r, q, nl, w) > this.jam(r, q, it.bl, w) + 1e-5) { r.vb = .1; return }
    const c = Math.cos(r.h), n = Math.sin(r.h); const [px, pz] = this.pt(r, BF, nl), A = this.ejRow(px, pz, n * q, c * q, .121); if (A.length) { this.rowPush(A, n * q, c * q, r.vb * KICK); if (A[0][1] < .110 && !A[0][2]) { return } }
   
    const R = it.R, U = [XAX, YAX, ZAX].map(a => R.vmult(a)).sort((a, b) => Math.abs(b.y) - Math.abs(a.y))[0], s = Math.sign(U.y), w0 = [-U.z * s * 14, 0, U.x * s * 14]; spin(R, w0, DT); it.X[1] += (BY - it.X[1]) * .2; it.X[2] = it.bl = nl; this.bayPose(r, it); if (nl * q < .275) return; const [x, z] = this.pt(r, it.bf, nl); r.bay.splice(r.bay.indexOf(it), 1); this.free(it, x, BY, z, it.yaw); if (it.q) it.b.quaternion.copy(it.q); it.b.velocity.set(r.b.velocity.x + n * q * r.vb, 0, r.b.velocity.z + c * q * r.vb); it.cd = this.t + 1.6; if (r.far) this.cross(r, it, n * q, c * q); else it.ej = { x: n * q, z: c * q, v: Math.max(r.vb, .4), t: this.t, n: 0 }; r.out = null; r.push = r.pass ? 0 : .12;
  }
  // ของที่ขวางหน้าก้อนที่พ่น เรียงชิดกันเป็นแถวตามทิศ (dx, dz): [ของ, ระยะจากก้อนก่อนหน้า, เป็นกรวยล้มไหม]
  ejRow(x, z, dx, dz, gap, skip) {
    const N = new C.Vec3(dx, 0, dz), wide = o => o.kind === 'cone' || o.kind === 'pin' ? 0 : .06 * ([XAX, YAX, ZAX].reduce((a, k) => a + Math.abs(o.b.quaternion.vmult(k).dot(N)), 0) - 1);   // ก้อนที่เอียงกินที่ยาวกว่าก้อนที่วางราบ
    const L = this.items.filter(o => o !== skip && o.st === 'free' && Math.abs(o.p.y - BY) < .11).map(o => [o, (o.p.x - x) * dx + (o.p.z - z) * dz, (o.p.x - x) * dz - (o.p.z - z) * dx]).filter(e => e[1] >= .02).sort((a, b) => a[1] - b[1]), A = []; let at = 0, af = 0, w = skip ? wide(skip) : 0;
    for (const [o, l, f] of L) { const e = wide(o), d = l - at - e - w, light = o.kind === 'cone' && o.b.quaternion.vmult(YAX).y < .6; if (Math.abs(f - af) > .105 || d < .02 || d > (light ? .15 : A.length ? .135 : gap) || (A.length && this.inSlot(o) >= 0 && this.inSlot(A[0][0]) < 0)) continue; A.push([o, d, light]); at = l; af = f; w = e } return A;
  }
  // ดันทั้งแถวให้เคลื่อนไปตามทิศด้วยความเร็วอย่างน้อย v
  rowPush(A, dx, dz, v) { for (const [o] of A) { o.hit = this.t; const u = o.b.velocity, k = u.x * dx + u.z * dz; o.b.wakeUp(); if (k < v) { u.x += dx * (v - k); u.z += dz * (v - k) } } }
  // พ่นข้ามฝั่ง: ก้อนวิ่งด้วยแรงเฉื่อยล้วน ไม่ถูกหยุดกลางช่อง ก้อนที่จอดขวางในช่องหลุดจากแรงยึดแล้วรับแรงชนตามจริง
  cross(r, it, x, z) { it.ej = null; it.far = { x, z, s: r.s, t: this.t, me: r.human } }
  farTick(it) {
    const e = it.far, p = it.b.position; if (it.st !== 'free' || this.t - e.t > 2.5) { it.far = null; return }
    for (const [o] of this.ejRow(p.x, p.z, e.x, e.z, .20, it)) { o.hit = this.t; o.ej = null; o.seat = 0; o.b.wakeUp() }
    if (!e.on && p.x * e.s < -.17) { e.on = 1; if (e.me && !this.r23) { this.r23 = 1; this.say('info', { txt: 'บล็อกข้ามไปฝั่งตรงข้ามแล้ว — แข่งจริงผิดกฎ R23 หัก 20 ครั้งต่อไป 120 (ในเกมไม่หัก)' }) } }
  }
  // ก้อนที่เพิ่งพ่นออกไปยังมีแรงดันต่อ: ชนของที่ขวางแล้วไม่เสียความเร็ว ดันของไปด้วยกันจนหมดแรงส่ง (ไม่มีของขวาง = ไถลเท่าเดิม) ติดของแข็งแล้วหยุดดัน 
  ejPush(it) {
    const e = it.ej, a = this.t - e.t; if (a < 1 && it.kind === 'letter' && e.x * it.own < -.7 && this.inSlot(it) >= 0) {   // ลงช่องแล้ว: แรงพ่นส่งต่อจนเกือบกลางช่อง ก้อนที่อยู่ในช่องก่อน (ของฝั่งไหนก็ตาม) ถูกดันหลุดออกอีกด้าน
      const q = it.b.position, d = q.x * it.own - NEAR, A = this.ejRow(q.x, q.z, e.x, e.z, .135, it); if (A.length) this.rowPush(A, -it.own, 0, e.v * KICK); { const u = it.b.velocity, m = Math.min(Math.sqrt(24 * Math.max(0, d)), Math.max(0, d) * 24 + .05); if (e.v > 1 && u.x * -it.own > m) u.x = -it.own * m } if (d < .004) { if (!A.length) it.ej = null; return } this.rowPush([[it]], -it.own, 0, Math.min(e.v, Math.max(d * 12, A.length ? .35 : 0))); return
    }
    if (a > FORCE[0] + FORCE[1] || it.st !== 'free' || this.inSlot(it) >= 0 || e.n > 5) { it.ej = null; return }
    const p = it.b.position, A = this.ejRow(p.x, p.z, e.x, e.z, .135, it); if (!A.length) return; const o = A[0][0].b.velocity; if (e.on && o.x * e.x + o.z * e.z < .12) e.n++; e.on = 1;
    const v = e.v * clamp(1 - (a - FORCE[0]) / FORCE[1], 0, 1); this.rowPush([[it]], e.x, e.z, v); this.rowPush(A, e.x, e.z, v);
  }
  // ดูดบล็อก: บล็อกในช่องเป็นวัตถุแข็งเต็มตัว (ตำแหน่ง มุม ความเร็ว เทียบกับหุ่น) ทุกแรงมาจากการสัมผัส: พื้นสนาม ขอบแผ่นท้องหุ่น ล้อยาง สายพาน แผ่นประคอง ที่กัน และบล็อกก้อนอื่น
  // ไม่มีแผ่นลาด: ล้อจับด้านข้างสูงกว่าขอบท้องหุ่น จึงดึงหน้าบล็อกไปงัดกับขอบแล้วพลิกตัวขึ้นไปเอง เข้าเบี้ยวก็ครูดหรือค้างปากช่องได้
  bayTick(r, live) {
    if (r.twin) return this.twinTick(r, live);
    const B = r.bay, M = MOUTH, u = r.b.velocity, c = Math.cos(r.h), n = Math.sin(r.h), rf = u.x * c - u.z * n, rl = u.x * n + u.z * c, rw = r.b.angularVelocity.y, me = r.human && this.phase !== 'auto', pass = live && me && !!r.pass, on = pass || (live && (me ? r.suck : r.intake));   // pass = ผู้เล่นกด H: ล้อกับสายพานหมุนเหมือนกด K แต่ที่กั้นลดลง บล็อกจึงวิ่งผ่านท้องออกข้างขวา
    r.push -= DT; r.gw0 -= DT; if (r.push <= 0 && !pass) r.out = null;
    // ที่กันบล็อก: กางออกตอนพ่นขวา แล้วปิดกลับเมื่อไม่มีบล็อกคาแนวปิดเท่านั้น
    const opening = pass || (r.push > 0 && r.ej > 0); r.stuck = !opening && r.gate > 0 && this.gateHit(r); if (opening || !r.stuck) r.gate = clamp(r.gate + (opening ? 1 : -1) * DT / .15, 0, 1);
    if (pass && !r.out && r.gate >= 1) for (const i of B) if (i.X[2] > M.gate - .075 && i.X[1] > BY - .02 && (!r.out || i.X[2] > r.out.X[2])) { r.out = i; r.ej = 1; r.gw0 = 0; r.vb = clamp(i.V[2], .2, VB) }
    if (r.out && r.gw0 <= 0 && live) this.spit(r);
    if (live && r.intake && B.length < BAY && r.push <= 0) for (const it of this.items) {
      if (it.st !== 'free' || !(it.kind === 'letter' ? it.own === r.s : it.kind === 'bonus') || it.p.y > (it.kind === 'bonus' && Math.abs(it.p.x) < D.tableX + .02 ? .125 : .085) || it.cd > this.t) continue; const [f, l] = this.loc(r, it.p.x, it.p.z);
      if (Math.abs(f - BF) > .10 || l > -.2 || l < -.362 || this.inSlot(it) >= 0 || (it.kind === 'bonus' && [-1, 1].some(t => this.inEx(it, r.s, t)))) continue;
      if (f < BF - .02) { const D = sink({ c: [f, it.p.y, l], h: [.059, .059, .059], A: yawAx(it.yaw - r.h) }, { c: [-.146, .11, -.246], h: [.022, .026, .034], A: I3 }); if (D > .006) continue }   // ขอบบล็อกทับแผ่นประคองหรือก้าม เข้าช่องไม่ได้
      if (f > BF + .02 && r.lift < CLEAR) { const D = sink({ c: [f, it.p.y, l], h: [.059, .059, .059], A: yawAx(it.yaw - r.h) }, { c: [.055, r.lift + .03, -.25], h: [.041, .04, .03], A: I3 }); if (D > .006) continue }
      const q = it.b.quaternion; if ([XAX, YAX, ZAX].filter(a => Math.abs(q.vmult(a).y) < .3).length < 2) continue;   // ยังกลิ้งอยู่ ล้อจับไม่ได้
      const v = it.b.velocity, w = it.b.angularVelocity, Q = new C.Quaternion(); Q.setFromEuler(0, -r.h, 0); it.R = Q.mult(q); it.X = [f, it.p.y, l]; it.V = [(v.x - u.x) * c - (v.z - u.z) * n - rw * l, v.y, (v.x - u.x) * n + (v.z - u.z) * c + rw * f]; it.W = [w.x * c - w.z * n, w.y - rw, w.x * n + w.z * c];
      this.take(it); it.st = 'bay'; it.rob = r; B.push(it); this.bayPose(r, it); if (on) this.say('grab', { r }); break;
    }
    // ผู้เล่นกดปุ่มดูด = สายพานเดิน ปล่อย = หยุด (บอตเดินเมื่อมีบล็อกรออยู่) ถ้าที่กันยังปิดไม่ได้ สายพานถอยบล็อกที่คาอยู่กลับเข้ามาก่อน
    const want = on && (me || this.nearIn(r)); r.idle0 = me || !want || B.some(i => hyp(...i.V) > .03) || hyp(rf, rl) > .05 ? 0 : (r.idle0 || 0) + DT;
    r.conv = pass ? 1 : r.push > 0 ? (r.gw0 > 0 || !r.out ? 0 : r.ej) : want && r.idle0 < .8 ? (r.gate > .02 && B.length && B[0].bl > 0 ? -1 : 1) : 0;
    const ax = clamp((rf - (r.pf ?? rf)) / DT, -25, 25), al = clamp((rl - (r.pl ?? rl)) / DT, -25, 25); r.pf = rf; r.pl = rl; if (!B.length) { r.still = 0; return }
    r.still = r.conv || r.push > 0 || r.stuck || (me && B.some(i => i.X[2] >= M.edge[2])) || hyp(ax, al) > 1.5 || (hyp(rf, rl) > .01 && B.some(i => i.X[1] < BY - .012)) || B.some(i => hyp(...i.V) > .008 || hyp(...i.W) > .12) ? 0 : (r.still || 0) + DT; if (r.still > .4) { for (const it of B) this.bayPose(r, it); return }
    // ผู้เล่นปล่อยปุ่มดูดหรือพ่น: ล้อกับสายพานเบรกอยู่ บล็อกที่ยกพ้นพื้นแล้วถูกหนีบค้างตรงนั้น ไม่ไหลหล่นออกจากปากช่อง
    const grip = me && !r.conv ? i => i !== r.out && i.X[2] < M.edge[2] && (i.X[2] > -.2 || (i.X[1] > .078 && i.X[2] > -.255 && Math.abs(i.X[0] - BF) < .04)) : () => false;   // แค่เอียงพิงล้ออยู่นอกปากช่องไม่นับว่าถูกหนีบ: ต้องร่วงลงพื้น
    // บล็อกที่ยังวางอยู่บนพื้นหน้าปากช่องแค่แตะล้อ: ล้อปล่อยฟรี ดันได้แต่ไม่เกาะ หุ่นขับออกแล้วบล็อกอยู่กับพื้น
    const free = me && !r.conv;
    const N = 5, h = DT / N, S = r.conv * (r.push > 0 ? r.vb : M.U), a = M.a, I = .0024, KK = M.K, lipY = r.lift < CLEAR ? [-.005, .03, .065, .1].map(y => r.lift + y) : []; B.sort((i, j) => j.bl - i.bl);
    for (let k = 0; k < N; k++) {
      const F = B.map(() => [0, -9.8, 0, 0, 0, 0]), K = B.map(() => []), G = B.map(it => {
        if (it === r.out) { it.V = [0, 0, r.ej * r.vb]; it.W = [0, 0, 0] } const { x, y, z, w } = it.R, A = [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]], P = [];
        for (const i of [-a, a]) for (const j of [-a, a]) for (const m of [-a, a]) P.push([0, 1, 2].map(q => it.X[q] + i * A[0][q] + j * A[1][q] + m * A[2][q])); return { A, P } });
      B.forEach((it, i) => {
        const { P } = G[i], C = K[i], add = (pen, n, p, sv, kn, cap, mu) => C.push([pen, n, p, sv, kn, cap, mu]);
        for (const p of P) {
          if (p[1] < 0) add(-p[1], UPV, p, [-rf - rw * p[2], 0, -rl + rw * p[0]], 6000, 999, .35);   // พื้นสนาม (วิ่งสวนหุ่น)
          if (p[2] > M.edge[0] && p[2] < M.edge[2] && p[1] < M.edge[1]) { const e = M.edge[1] - p[1], d = p[2] - M.edge[0]; e < d || d > .03 ? add(e, UPV, p, ZERO, 6000, 999, .35) : add(d, OUTV, p, ZERO, 6000, 999, .2) }
          if (p[1] > .187 && p[2] > -.12) add(p[1] - .187, [0, -1, 0], p, ZERO, 4000, 20, .1);   // ใต้ถังบอล
          if (r.gate < .5 && it !== r.out && p[2] > M.gate && p[2] < M.gate + .05) add(p[2] - M.gate, OUTV, p, ZERO, 8000, 99, .2);
        }
        const drop = free && it.X[2] >= M.edge[2]; for (const e of [-.045, .045]) for (const z of [M.edge[0], M.edge[2]]) this.poke([clamp(it.X[0] + e, -.115, .002), M.edge[1], z], it, G[i], (d, n, p) => add(d, n, p, ZERO, 6000, 999, drop ? .02 : KK[10]));   // ขอบแผ่นท้องหุ่น: จุดหมุนที่บล็อกพลิกข้าม
        // หน้าตัดของบล็อกที่ระดับความสูงของล้อแต่ละชั้น แล้วแตะกับล้อ (วงกลม) หรือผิวสายพาน (เส้นตรง)
        const cut = Y => slice(P, Y), slack = free && !grip(it), disc = (Q, Y, f, l, R, spin, kn, cap, mu) => { const q = near(Q, f, l, R); if (q) add(q[0], [q[1], 0, q[2]], [q[3], Y, q[4]], [-q[2] * spin * S, 0, q[1] * spin * S], kn, cap, slack ? .02 : mu) };
        M.Y.forEach((Y, j) => { const Q = cut(Y); if (Q.length < 3) return; if (j !== 1) disc(Q, Y, M.star[0], M.star[1], j ? .0245 : M.star[2], 1, KK[0], KK[1], KK[2]); if (!j) disc(Q, Y, M.nip[0], M.nip[1], M.nip[2], -1, KK[3], KK[4], KK[5]); if (j > 1) return;
          for (const [w, z0, z1, e] of M.belt) { for (const z of [z0, z1]) disc(Q, Y, w - e * M.R, z, M.R, e, KK[6], KK[7], KK[8]); for (const [f, l] of Q) { const d = (w - f) * e; if (d > 0 && d < .05 && l > z0 && l < z1) add(d + Math.max(0, d - .006) * 2, [e, 0, 0], [f, Y, l], [0, 0, S], KK[6], KK[7], KK[8]) } }
          disc(Q, Y, -.178, -.200, .015, 0, 8000, 99, .2); disc(Q, Y, .055, -.200, .012, 0, 8000, 99, .2) });
        for (const Y of lipY) { const Q = cut(Y), [w, z0, z1] = M.lip, m = KK[9]; if (Q.length < 3) continue; if (Y === lipY[1] && !r.held) disc(Q, r.lift + .0165, w + M.jaw[0], M.jaw[1], M.jaw[2], -1, 300, 20, .9); disc(Q, Y, w + .002, z0, .002, 0, 4000, 99, m); disc(Q, Y, w + .002, z1, .002, 0, 4000, 99, m); for (const [f, l] of Q) if (f > w && f < w + .05 && l > z0 && l < z1) add(f - w, [-1, 0, 0], [f, Y, l], ZERO, 4000, 99, m) }
        for (const j of [i - 1, i + 1]) if (B[j] && Math.abs(B[j].X[2] - it.X[2]) < .21) { const o = B[j], A = G[j].A, L = q => { const d = [q[0] - o.X[0], q[1] - o.X[1], q[2] - o.X[2]]; return A.map(x => x[0] * d[0] + x[1] * d[1] + x[2] * d[2]) }, D = L(it.X), e = D.map(Math.abs), m = e.indexOf(Math.max(...e)), s = Math.sign(D[m]);   // ดันออกทางหน้าที่หันหาอีกก้อน
          for (const p of P) { const q = L(p), d = a - q[m] * s; if (d <= 0 || d > .06 || q.some((x, i) => i !== m && Math.abs(x) > a + .003)) continue; add(d, A[m].map(x => x * s), p, at(o, p), 6000, 99, .25); K[j].push([d, A[m].map(x => -x * s), p, at(it, p), 6000, 99, .25]) } }
      });
      B.forEach((it, i) => {
        if (it === r.out) return; if (grip(it)) { it.V = [0, 0, 0]; it.W = [0, 0, 0]; return } const f = F[i], C = K[i], m = Math.max(1, C.length); f[0] -= ax; f[2] -= al; if (free && it.X[2] >= M.edge[2]) f[2] += it.X[1] < .09 ? 8 : 4;   // จุดศูนย์ถ่วงพ้นขอบขวาของแผ่นท้อง: สายพานที่หยุดแล้วหนีบไม่อยู่ บล็อกเอียงไถลออกแล้วตก
        if (free && it.X[2] < -.2) f[2] -= 5 * clamp((Math.abs(rf) - .1) / .3, 0, 1);   // หุ่นเดินหน้า/ถอยโดยไม่ได้ดูด: ล้อหมุนฟรี บล็อกที่โดนดันอยู่ข้างเดียวไถลหลุดออกข้าง
       
        for (const [pen, n, p, sv, kn, cap, mu] of C) { const v = at(it, p), d = [v[0] - sv[0], v[1] - sv[1], v[2] - sv[2]], vn = d[0] * n[0] + d[1] * n[1] + d[2] * n[2], N = clamp(kn * pen - Math.min(1.3 * Math.sqrt(kn), 260 / m) * vn, 0, cap), T = d.map((x, q) => x - vn * n[q]), s = hyp(...T), g = s > 1e-6 ? Math.min(Math.min(140, 260 / m) * s, mu * N) / s : 0, e = [0, 1, 2].map(q => N * n[q] - g * T[q]), y = [p[0] - it.X[0], p[1] - it.X[1], p[2] - it.X[2]];
          f[0] += e[0]; f[1] += e[1]; f[2] += e[2]; f[3] += y[1] * e[2] - y[2] * e[1]; f[4] += y[2] * e[0] - y[0] * e[2]; f[5] += y[0] * e[1] - y[1] * e[0] }
        for (let q = 0; q < 3; q++) { it.V[q] = clamp(it.V[q] + f[q] * h, -3, 3); it.W[q] = clamp((it.W[q] + f[q + 3] / I * h) * (1 - 2 * h), -18, 18); it.X[q] += it.V[q] * h } spin(it.R, it.W, h);
      });
    }
    for (const it of [...B]) {
      this.bayPose(r, it); if (it === r.out) continue; const [f, , l] = it.X; if (l > -.366 && l < .272 && (l > -.2 || Math.abs(f - BF) < .125)) continue;
      B.splice(B.indexOf(it), 1); const { x, y, z } = it.p, q = it.q, vf = it.V[0] + rw * l, vl = it.V[2] - rw * f, e = [XAX, YAX, ZAX].reduce((m, a) => m + .06 * Math.abs(q.vmult(a).y), 0); this.free(it, x, Math.max(y, e) + .001, z, it.yaw);   // มุมล่างของก้อนที่เอียงต้องไม่จมพื้น ไม่งั้นถูกดีดขึ้น
      it.b.quaternion.copy(q); it.b.velocity.set(u.x + vf * c + vl * n, it.V[1], u.z - vf * n + vl * c); it.b.angularVelocity.set(it.W[0] * c + it.W[2] * n, it.W[1] + rw, -it.W[0] * n + it.W[2] * c); it.cd = this.t + .12;
    }
  }
  // ช่องดูดบล็อกหน้าหุ่นแบบที่สอง: ปากเดียว เก็บได้สี่ก้อน ลึกสองแถว แถวละสองชั้น หัวดูดลากบล็อกพ้นขอบโต๊ะหรือชั้นป้อมแล้วตกลงปากช่องเอง ล้อกับสายพานดึงเข้าท้องทันที (กดปัดอย่างเดียวก็ดูดให้) บล็อกบนพื้นดูดด้วยปุ่มดูด พ่นออกทางหน้า
  // it.X = ตำแหน่งในกรอบหุ่น, it.lv = อยู่ชั้นบน, it.mv = กำลังถูกลิฟต์หนีบแถวหน้ายกขึ้น (1) หรือลดลง (-1), it.fl = กำลังถูกล้อยกข้ามขอบพื้นช่องขึ้นมาจากพื้นสนาม (1) หรือกำลังตกลงมาจากขอบ (2 ลงชั้นล่าง, 3 ซ้อนบนแถวหน้า), it.tl = มุมก้มเงยตอนยก
  twinTick(r, live) {
    const B = r.bay, W = TWIN, me = r.human && this.phase !== 'auto', out = live && B.length > 0 && (me ? !!r.pass : !!r.spew), hoist = live && !out && !(r.sweep > 0) && (me ? !!r.suck : !!r.gulp); if (r.sweep > 0) r.gt = this.t + .9; const on = live && !out && (r.gt > this.t || (me ? !!r.suck : !!r.gulp));
    const u = r.b.velocity, c = Math.cos(r.h), n = Math.sin(r.h), Q = 1 - Math.exp(-DT * 18); let near = null; r.push = 0; r.out = null; r.stuck = false; r.gate = 0; r.vb = 0;
    if (live) for (const it of this.items) {
      if (it.st !== 'free' || it.kind === 'flag' || Math.abs(it.p.x - r.x) > .34 || Math.abs(it.p.z - r.z) > .34 || it.p.y > .37) continue; const [f, l] = this.loc(r, it.p.x, it.p.z); if (f < W.back || f > .262 || Math.abs(l - W.lane) > .135) continue;
      const cube = it.kind === 'letter' || it.kind === 'bonus', ok = cube && !(it.cd > this.t) && (it.kind === 'bonus' || it.own === r.s), v = it.b.velocity;
      if (!ok) { if (f < .20 && !(it.cd > this.t) && (on || out || f < .12)) { it.b.wakeUp(); v.x += (u.x + .4 * c - v.x) * Q; v.z += (u.z - .4 * n - v.z) * Q } continue }   // กรวย หมุด หรือบล็อกของอีกฝั่งที่ตกเข้าปากช่อง: ล้อดันกลับออกหน้าหุ่น
      if (on && this.inSlot(it) < 0 && !(it.kind === 'bonus' && [-1, 1].some(t => this.inEx(it, r.s, t)))) { const q = Math.abs(l - W.lane) + Math.max(0, f) * .4; if (!near || q < near[0]) near = [q, it, f, l] }
    }
    const [lo, hi] = this.room(r); if (near) {
      const [, it, f, l] = near, v = it.b.velocity, d = W.lane - l, top = hi && it.p.y > .20, low = it.p.y < (it.kind === 'bonus' && Math.abs(it.p.x) < D.tableX + .02 ? .125 : .085);
      if (Math.abs(d) < .105 && low) { if (lo && f > .15 && f < .258) { it.b.wakeUp(); const s = clamp(d * 9, -.45, .45), e = v.x * n + v.z * c - u.x * n - u.z * c; v.x += (s - e) * n * Q; v.z += (s - e) * c * Q; if (Math.abs(d) < .030 && [XAX, YAX, ZAX].filter(a => Math.abs(it.b.quaternion.vmult(a).y) < .3).length > 1) this.gulpIn(r, it, f, l, 1) } }
      else if (Math.abs(d) < .105 && (lo || top) && f < .215) {
        it.b.wakeUp(); it.in2 = (it.in2 || 0) + DT; const g = it.b.angularVelocity, vf = f > .13 ? -.5 : -.2, s = clamp(d * 9, -.6, .6); v.x += (u.x + vf * c + s * n - v.x) * Q; v.z += (u.z - vf * n + s * c - v.z) * Q; v.y -= 8 * DT; g.y *= 1 - 8 * DT;
        if (f < .18 && Math.abs(d) < .045 && ((lo && (it.p.y < .205 || it.in2 > .5)) || (top && it.p.y > .235))) this.gulpIn(r, it, f, l, 0);
      }
    }
    // จัดที่ใหม่ก่อนรับก้อนที่ 5 ขึ้นไป (plan) แล้วแยกก้อนตามชั้น: L ล่าง, H กลาง, U ซ้อนอยู่เหนือแถวหลังสองก้อนบนสุด
    const asc = (a, b) => a.X[0] - b.X[0], f1 = W.seat[1], ahead = on && !out && !(near && near[1].p.y < .125) && this.ahead2(r), P = this.plan(r, on && !out, near, ahead), many = B.filter(b => !(b.lv > 1)).length > 3;
    // มีก้อนคาปากช่องอยู่ระดับล่างแต่ชั้นล่างเต็ม: ยกก้อนหน้าขึ้นชั้นบนเปิดทางให้เลย
    const jam = live && !out && !many && near && !lo && near[1].p.y < .22 && near[2] < .20 && Math.abs(near[3] - W.lane) < .105; this.stack(r, live, out, P); this.hoist(r, many ? P.hoist > 0 : (hoist && !ahead) || jam, out, many ? P.hoist : 0); const L = B.filter(b => !b.lv).sort(asc), H = B.filter(b => b.lv === 1).sort(asc), held = H.some(b => b.mv), front = L.at(-1); let busy = false;
    // พ่น: ก้อนหน้าสุดชั้นล่างออกก่อน จอดหันหน้าเข้าโต๊ะก็เล็งช่อง MAKE ที่ว่างใกล้สุด เยื้องอยู่ให้หุ่นขยับข้างเข้าแนวก่อนค่อยพ่น
    const d0 = out && front && front.kind === 'letter' ? Math.abs(this.slotAt(r, W.lane)) : 9; r.wt = d0 < .045 && d0 > .011 ? (r.wt || 0) + DT : 0;
    // เลื่อนตามสายพานไปที่ to ด้วยอัตราเร่งของมอเตอร์
    const run = (it, to) => { const X = it.X, d = to - X[0]; it.vb = Math.min(W.U, Math.max(.35, it.vb || 0) + 6 * DT, Math.abs(d) * 16 + .02); if (Math.abs(d) > .001) busy = true; X[0] += clamp(d, -it.vb * DT, it.vb * DT); X[2] += clamp(W.lane - X[2], -.5 * DT, .5 * DT); this.even(it, 13) };
    // ที่ของก้อนที่ i ในชั้น: ชิดท้ายเรียงมาหน้า gap = เว้นที่แถวกลางไว้ให้ลิฟต์ (ก้อนที่สองไปอยู่ปากช่อง)
    const seat = (A, i, gap) => i ? Math.max(W.seat[Math.min(2, i + (gap ? 1 : 0))], A[i - 1].X[0] + .1215) : W.seat[0];
    for (const [i, it] of L.entries()) {
      const X = it.X; if (it.fl > 1) { busy = true; if (!this.tipIn(r, it)) continue; it.V = [0, 0, 0]; this.bayPose(r, it); continue }
      if (it.fl && !on && X[0] > .165) { this.spill2(r, it); continue } const to0 = seat(L, i, P.gapL);
      if (out && !it.fl) {
        if (it === front && !held && X[1] < BY + .012 && (!H.some(b => Math.abs(b.X[0] - f1) < .1) || r.bh > W.hi - .012) && (!r.spl || it === r.spl) && (!r.wt || r.wt > .9)) { busy = true; this.twinOut(r, it); if (it.st !== 'bay') continue }
        else if (it !== front || held) { const to = Math.min(held ? W.seat[1] - .1215 : 9, i + 1 < L.length ? L[i + 1].X[0] - .16 : 9); if (to > X[0] && to < 9) run(it, to) }
      } else if (live) run(it, Math.max(to0, !it.fl && X[1] > W.hi - .121 ? Math.max(-9, ...H.map(b => b.X[0])) + .1215 : -9));   // ยังตกไม่ถึงพื้นช่องและมีก้อนบนขวางอยู่: รอหน้าก้อนบนจนต่ำพอจึงลอดเข้าไป
      if (it.fl) { const m = k => k * k * (3 - 2 * k), t = .063 * m(clamp((.222 - X[0]) / .080, 0, 1)), a = Math.max(t, .063 * m(clamp((.242 - X[0]) / .018, 0, 1))), th = Math.asin((a - t) / .12); it.tl = -th; X[1] = Math.max(.0605, (a + t) / 2 + .06 * Math.cos(th)); if (X[0] < Math.max(.141, to0 + .001)) { it.fl = 0; it.tl = 0 } }
      else { const e = [XAX, YAX, ZAX].reduce((m, a) => m + .06 * Math.abs(it.R.vmult(a).y), 0); it.vy = (it.vy || 0) - 9.81 * DT; X[1] += it.vy * DT; if (X[1] < .063 + e) { X[1] = .063 + e; it.vy = 0 } if (it.vy) this.even(it, 13) }
      it.V = [0, 0, 0]; this.bayPose(r, it);
    }
    // ชั้นกลาง: สายพานข้างพาไปแถวหลังก่อน ตอนพ่น พอก้อนล่างก้อนสุดท้ายเริ่มออกก็พากลับมาแถวหน้าให้ลิฟต์ลดลง
    const lift = B.some(b => b.rv && b.X[1] < W.hi + .1205);   // ลิฟต์หลังยังคาอยู่ชั้นกลาง: แถวหลังรอก่อน
    for (const [i, it] of H.entries()) {
      const X = it.X; if (it.fl > 1) { busy = true; if (!this.tipIn(r, it)) continue } else { it.vy = 0; if (!it.mv) { X[1] += clamp(W.hi - X[1], -.5 * DT, .5 * DT); if (live) run(it, lift ? Math.max(X[0], W.seat[Math.min(2, i + 1)]) : i ? seat(H, i, P.gapH) : W.seat[+(out && H.length < 2 && L.every(b => b.X[0] > W.seat[1] + .04))]) } }
      it.V = [0, 0, 0]; this.bayPose(r, it);
    }
    for (const it of B) if (it.lv > 1) { it.X[0] += clamp(W.seat[0] - it.X[0], -.2 * DT, .2 * DT); this.even(it, 13); it.V = [0, 0, 0]; this.bayPose(r, it) }
    r.conv = out && busy ? -1 : on || busy ? 1 : 0; B.sort((a, b) => a.X[1] - b.X[1] > .06 ? 1 : b.X[1] - a.X[1] > .06 ? -1 : b.X[0] - a.X[0]);   // เรียงตามลำดับที่จะพ่นออก
  }
  // เตรียมที่ให้ก้อนถัดไปเมื่อสองชั้นล่างมีครบสี่ก้อนแล้ว — ก้อนจากพื้นเข้าได้เฉพาะชั้นล่าง ก้อนจากโต๊ะหรือชั้นตะกร้าเข้าทางหลังก้อนล่าง
  // คืน gapL/gapH = ก้อนที่สองของชั้นนั้นขยับไปปากช่อง เว้นแถวกลางให้ลิฟต์, hoist = 1 ยกก้อนล่างแถวกลางขึ้น -1 ลดก้อนบนลง
  ahead2(r) { return this.items.some(i => { if (!(i.kind === 'bonus' || (i.kind === 'letter' && i.own === r.s)) || i.cd > this.t || i.p.y > .46 || Math.abs(i.p.x - r.x) > .52 || Math.abs(i.p.z - r.z) > .52 || !this.sweepable(r, i)) return false; const [f, l] = this.loc(r, i.p.x, i.p.z); return f > .1 && f < .48 && Math.abs(l - TWIN.lane) < .10 }) }   // มีบล็อกบนโต๊ะหรือชั้นตะกร้ารออยู่ตรงหน้า
  plan(r, on, near, shelf) {
    const N = { gapL: 0, gapH: 0, hoist: 0 }, B = r.bay, W = TWIN, f = W.seat[1], L = B.filter(b => !b.lv), H = B.filter(b => b.lv === 1), U = B.length - L.length - H.length, m = L.length + H.length; r.lift3 = 0; if (m < 4 || B.some(b => b.fl)) { r.src = 0; return N }
    const mv = H.find(b => b.mv); if (mv) { N.gapL = L.length > 1 ? 1 : 0; return N }   // ลิฟต์กำลังวิ่ง: ก้อนที่ปากช่องอยู่กับที่ก่อน
    if (!on || B.length >= BAY2) { r.src = 0; return N }
    const ok = i => (i.kind === 'bonus' || (i.kind === 'letter' && i.own === r.s)) && !(i.cd > this.t), low = near && near[1].p.y < .10 ? 1 : 0, cand = low || this.items.some(i => { if (i.st !== 'free' || i.p.y > .10 || !ok(i) || Math.abs(i.p.x - r.x) > .5 || Math.abs(i.p.z - r.z) > .5 || this.inSlot(i) >= 0) return false; const [u, l] = this.loc(r, i.p.x, i.p.z); return u > .15 && u < .42 && Math.abs(l - W.lane) < .13 });
    const s = r.src = shelf ? 2 : cand ? 1 : 0; if (!s) return N; const l = L.length, h = H.length, at = (A, x) => A.find(b => Math.abs(b.X[0] - x) < .004), free = A => !A.some(b => Math.abs(b.X[0] - f) < .1205);
    if (s === 1 ? l < 3 : l > 2 && h < 3) return N; if (m > 5) { if (U < 2) r.lift3 = 1; return N }
    if (s === 1) { if (h > 1) N.gapH = 1; if (free(H) && at(L, f)) { N.hoist = 1; N.gapL = 0 } }
    else { if (l > 1) N.gapL = 1; if (free(L) && at(H, f)) N.hoist = -1 }
    return N;
  }
  // ลิฟต์หลัง: ดันก้อนกลางแถวหลังขึ้นไปซ้อนในเสา (ดันก้อนที่อยู่ก่อนและพื้นตะกร้าท่อนหลังขึ้นไปด้วย ตัวล็อกสปริงรับไว้ทีละชั้น) ขากลับลดลงมาทีละก้อนเมื่อแถวหลังชั้นกลางว่าง
  stack(r, live, out, P) {
    const W = TWIN, B = r.bay, H = B.filter(b => b.lv === 1), U = B.filter(b => b.lv > 1).sort((a, b) => a.X[1] - b.X[1]), [y3, p] = W.up, [s0] = W.seat, v = .45 * DT; let q = U.find(b => b.rv);
    if (live && !q && !B.some(b => b.fl || b.mv)) {
      const a = H.find(b => Math.abs(b.X[0] - s0) < .004), hop = r.load.filter(o => o.at === 'hop').length;
      if (r.lift3 && a && U.length < 2 && r.rh < W.hi + .002) { r.rimHi = hop ? this.t + .5 : 0; if (U.length) r.l4 = this.t + .3; if ((hop > (U.length ? 9 : 17) && r.rim < W.rim[1] - .01) || (U.length && r.load.some(o => o.at === 'lift' && o.L[0] > -.06 && o.L[2] < .006))); else { q = a; a.lv = 2; a.rv = 1; U.unshift(a) } }
      else if (U.length && r.rh > y3 - .002 && !H.some(b => b.X[0] < s0 + .1205) && (out || !H.length)) { q = U[0]; q.rv = -1 }
    }
    if (q && live) { const to = q.rv > 0 ? y3 : W.hi; q.X[1] += clamp(to - q.X[1], -v, v); if (Math.abs(q.X[1] - to) < 1e-6) { if (q.rv < 0) { q.lv = 1; U.shift() } q.rv = 0 } }
    r.rh = q && q.rv ? q.X[1] : r.rh + clamp((U.length && !r.lift3 ? y3 : W.hi) - r.rh, -.9 * DT, .9 * DT); for (const [i, b] of U.entries()) { b.vy = 0; if (b === q && q.rv) continue; const j = q && q.rv ? 1 : 0; b.X[1] = Math.max(y3 + (i - j) * p, j ? q.X[1] + i * p : 0) }
    const top = U.at(-1) || (q && q.lv === 1 ? q : null); r.pf = top ? Math.max(HOP.belt, top.X[1] + .06 + W.lid) : HOP.belt;
  }
  // รับบล็อกได้ทางไหนบ้าง: [เข้าชั้นล่าง, วางซ้อนบนก้อนล่างแถวหน้า]
  room(r) {
    const [b, f, g] = TWIN.seat, L = r.bay.filter(i => !i.lv), H = r.bay.filter(i => i.lv === 1), rest = r.bay.every(i => !i.fl && !i.mv && !i.rv), at = (i, ...S) => S.some(x => Math.abs(i.X[0] - x) < .014);
    if (L.length + H.length > 3) return [rest && L.length < 3 && L.every(i => i.X[0] < f + .002), rest && L.length > 2 && H.length < 3 && L.every(i => i.X[1] < BY + .012 && at(i, b, f, g)) && H.every(i => i.X[0] < (H.length > 1 ? f : b) + .02)];
    return [rest && L.length < 2 && L.every(i => i.X[0] < f + .002), rest && L.length > 1 && H.length < 2 && L.every(i => i.X[1] < BY + .012 && (i.X[0] < b + .014 || at(i, f, g))) && H.every(i => i.X[0] < b + .02)];
  }
  // ลิฟต์หนีบบล็อกแถวหน้า (สูง r.bh): ชั้นล่างเต็มสองก้อนแล้วกดดูดต่อ ยกก้อนหน้าขึ้นชั้นบนเปิดทางให้ก้อนถัดไป หนีบก้อนบนแถวหน้าค้างไว้ และลดลงมาเมื่อข้างใต้ว่าง — go = คำสั่งจัดที่ตอนมีสี่ก้อนขึ้นไป (1 ยก, -1 ลด)
  hoist(r, up, out, go = 0) {
    const W = TWIN, [b, f] = W.seat, L = r.bay.filter(i => !i.lv), H = r.bay.filter(i => i.lv === 1), many = L.length + H.length > 3, clear = A => !A.some(i => Math.abs(i.X[0] - f) < .1205), top = H.find(i => Math.abs(i.X[0] - f) < .1); let m = H.find(i => i.mv);
    if (!m && r.bay.every(i => !i.fl)) {
      const q = L.find(i => Math.abs(i.X[0] - f) < .004 && i.X[1] < BY + .012);
      if (up && q && !top && r.bh < BY + .002 && (many ? go > 0 && clear(H) : H.length < 2 && L.length > 1 && L.every(i => i === q || i.X[0] < b + .004))) { m = q; q.lv = q.mv = 1; q.vy = 0 }
      else if (top && !up && Math.abs(top.X[0] - f) < .004 && top.X[1] < W.hi + .002 && r.bh > W.hi - .002 && (many && !out ? go < 0 && clear(L) : L.every(i => i.X[0] < b + .004))) { m = top; m.mv = -1 }
    }
    const to = m ? m.mv > 0 ? W.hi : BY : top ? W.hi : BY, v = m ? .45 : .7; r.bh += clamp(to - r.bh, -v * DT, v * DT); if (!m) return;
    m.X[1] = r.bh; if (Math.abs(r.bh - to) < 1e-6) { if (m.mv < 0) { m.lv = 0; m.vy = 0 } m.mv = 0 }
  }
  // ขอบโต๊ะหรือขอบชั้นป้อมที่บล็อกวางอยู่ อยู่ห่างกลางหุ่นไปข้างหน้าเท่าไรตามแนว l และสูงเท่าไร (null = หุ่นไม่ได้จอดตรงหน้า)
  brink(r, F, l) {
    const [x, z] = this.pt(r, 0, l), c = Math.cos(r.h), n = Math.sin(r.h); if (!F) return Math.abs(c) < .985 || x * c > 0 ? null : [(Math.abs(x) - D.tableX) / Math.abs(c), D.tableY];
    const C = Math.cos(F.yaw), N = Math.sin(F.yaw), dx = x - F.x, dz = z - F.z, p = [dx * C - dz * N, dx * N + dz * C], d = [c * C + n * N, c * N - n * C], i = Math.abs(d[0]) > Math.abs(d[1]) ? 0 : 1; return Math.abs(d[i]) < .985 || p[i] * d[i] > 0 ? null : [(Math.abs(p[i]) - D.fort) / Math.abs(d[i]), D.fortLow];
  }
  // จอดชิดแล้วปัด: ใบพัดพาบล็อกข้ามขอบ บล็อกพลิกลงระหว่างขอบโต๊ะกับใต้ตะกร้าแล้วตกเข้าช่องที่ว่างทันที
  dropIn(r, it) {
    const W = TWIN, F = it.st === 'fort' ? it.fort : it.p.y < .26 && [-1, 1].map(s => this.fort[s]).find(f => this.inFort(it, f, .30)), [f, l] = this.loc(r, it.p.x, it.p.z); if (r.bay.length >= BAY2 || it.cd > this.t || !(it.kind === 'bonus' || it.own === r.s) || Math.abs(l - W.lane) > .085) return false;
    if (it.st === 'free' && Math.abs(it.p.y - (F ? D.fortLow : D.tableF) - .06) > .02) return false; const E = this.brink(r, F, W.lane); if (!E || E[0] > .246 || E[0] < .15 || f < E[0] - .01) return false;
    const [lo, top] = this.room(r); if (!top && !(lo && r.bay.every(b => b.X[0] < W.seat[0] + .02))) return true;   // ก้อนก่อนหน้ายังเลื่อนเข้าไม่สุดหรือลิฟต์ยังลดลงไม่ถึง: รอก่อนค่อยปัด
    if (it.st === 'fort') { const { x, y, z } = it.p; this.free(it, x, y + .001, z, it.yaw) } this.gulpIn(r, it, f, l, top ? 3 : 2); it.on = F || 0; it.y1 = it.p.y; it.f1 = f; it.th = it.wh = 0; it.sl = null; it.cn = null; it.vb = .15; return true;
  }
  // หนึ่งจังหวะของการตกลงช่อง: ไถลข้ามขอบ → พลิกรอบขอบ → รูดลงตามขอบ → หลุดเป็นอิสระตกถึงพื้นช่อง
  tipIn(r, it) {
    const X = it.X, E = this.brink(r, it.on, X[2]); if (!E || E[0] > .258 || !this.running) { this.spill2(r, it); return false } const [fe, ye] = E, L = TWIN.lane;
    const sd = it.fl > 2 ? .8 : .4; X[2] += clamp(L - X[2], -sd * DT, sd * DT); if (Math.abs(it.sk) > .004) spin(it.R, [0, -it.sk * 12, 0], DT); it.vb = Math.min(.8, it.vb + 7 * DT);
    if (it.sl == null) { if (X[0] <= fe + .0145) it.sl = Math.max(-.014, fe - X[0]) } if (it.sl == null) { X[0] = Math.max(fe + .014, X[0] - it.vb * DT); X[1] = Math.max(X[1], Math.min(ye + .061, it.y1 + (it.f1 - X[0]) * .45)); return true }
    if (it.fl > 2) return this.tipOn(r, it, fe, ye); if (it.th < .78) { it.wh += 105 * DT; it.th = Math.min(.78, it.th + it.wh * DT); it.sl += .08 * DT } else { it.vs = Math.min(1.6, Math.max(it.vs || 0, .35) + 11 * DT); it.sl += it.vs * DT }
    const c = Math.cos(it.th), n = Math.sin(it.th); X[0] = fe - .061 * n - it.sl * c; X[1] = ye + .061 * c - it.sl * n; it.tl = it.th;
    if (it.sl > .074) { const Q = new C.Quaternion(); Q.setFromAxisAngle(ZAX, it.tl); it.R = Q.mult(it.R); it.tl = 0; it.fl = 0; it.vy = -it.vs * n; it.vb = it.vs * c; it.vs = 0 } return true;
  }
  // ช่องมีก้อนล่างอยู่แล้ว: ก้อนใหม่ข้ามขอบมาซ้อนบนหลังก้อนล่าง จากโต๊ะมุมหน้าก้มลงแตะหลังก้อนล่างแล้วไถลเข้า จากชั้นป้อมที่ต่ำกว่าสายพานข้างพายกขึ้นเล็กน้อย
  tipOn(r, it, fe, ye) {
    const X = it.X, top = TWIN.hi - .06, v = Math.max(.45, it.vb), mouth = r.bay.some(b => !b.lv && b.X[0] > .1), last = r.bay.filter(b => b.lv === 1 && b !== it).length > 1, sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k) };
    if (ye < top && mouth) {   // มีก้อนล่างอยู่ที่ปากช่องด้วย: หัวดูดเชิดขอบหน้าของก้อนใหม่ขึ้นเกยหลังก้อนล่างก่อน แล้วท้ายก้อนค่อยยกตาม
      X[0] -= v * DT; const y0 = ye + .001, a = y0 + (top - y0) * sm((.262 - X[0] + .06) / .045), e = y0 + (top - y0) * sm((.190 - X[0]) / .035), th = Math.asin((a - e) / .12); X[1] = (a + e) / 2 + .06 * Math.cos(th); it.tl = -th; if (X[0] <= .1545) { X[1] = TWIN.hi; it.tl = 0; it.fl = 0; it.vb = v } return true;
    }
    if (ye < top) { const t0 = fe - .145; X[0] -= v * DT; const t = clamp((fe - X[0]) / t0, 0, 1); X[1] = ye + .061 + (TWIN.hi - ye - .061) * t; it.tl = -.10 * Math.sin(PI * t); if (t >= 1) { it.tl = 0; it.fl = 0; it.vb = v } return true }
    if (it.cn == null) {
      it.wh += 105 * DT; it.sl += (it.th < .3 ? .12 : v) * DT; it.th = Math.min(it.th + it.wh * DT, Math.asin(Math.min(1, (ye - top) / (it.sl + .06)))); const c = Math.cos(it.th), n = Math.sin(it.th); X[0] = fe - .061 * n - it.sl * c; X[1] = ye + .061 * c - it.sl * n; it.tl = it.th; if (it.sl >= .059) { it.cn = X[0] - .06 * c + .06 * n; it.c0 = it.cn; it.t0 = it.th } return true;
    }
    if (last) { it.cn = Math.max(.0895, it.cn - v * DT); if (it.cn < .0896) { it.wd = (it.wd || 0) + 90 * DT; it.th = Math.max(0, it.th - it.wd * DT) } else it.wd = 0 } else { it.cn -= v * DT; it.th = it.t0 * clamp((it.cn - .036) / (it.c0 - .036), 0, 1) }   // last = ที่ว่างเหลือแค่ปากช่อง: ไถลจนชนก้อนในแล้วท้ายตกลงราบ
    const c = Math.cos(it.th), n = Math.sin(it.th); X[0] = it.cn + .06 * c - .06 * n; X[1] = top + .06 * n + .06 * c; it.tl = it.th; if (it.th <= 0) { it.tl = 0; it.fl = 0; it.vb = v } return true;
  }
  // บล็อกถึงล้อปากช่องแล้ว: ย้ายจากวัตถุอิสระมาอยู่กับสายพานในช่อง
  gulpIn(r, it, f, l, fl) { const Q = new C.Quaternion(), q = it.b.quaternion.clone(), v = it.b.velocity.y; Q.setFromEuler(0, -r.h, 0); it.R = Q.mult(q); it.X = [f, it.p.y, l]; it.V = [0, 0, 0]; it.W = [0, 0, 0]; it.fl = fl; it.mv = 0; it.lv = fl > 2 || (!fl && it.X[1] > .2 && r.bay.filter(b => !b.lv).length > 1) ? 1 : 0; it.rv = 0; it.tl = 0; it.vy = fl ? 0 : Math.min(0, v); it.vb = .4; it.in2 = 0; this.take(it); it.st = 'bay'; it.rob = r; it.fort = null; it.ej = null; it.done = 0; r.bay.push(it); this.bayPose(r, it); this.say('grab', { r }) }
  // ปล่อยบล็อกที่ยังไม่พ้นปากช่องกลับลงพื้น
  spill2(r, it) { const [x, z] = this.pt(r, it.X[0], it.X[2]); r.bay.splice(r.bay.indexOf(it), 1); this.bayPose(r, it); const q = it.q.clone(); this.free(it, x, it.X[1], z, it.yaw); it.b.quaternion.copy(q); it.b.velocity.set(r.b.velocity.x, 0, r.b.velocity.z); it.cd = this.t + .12; it.tl = 0 }
  // ค่อย ๆ จัดบล็อกให้วางราบและขนานช่อง k = เร็วแค่ไหน
  even(it, k) { const U = [XAX, YAX, ZAX].map(a => it.R.vmult(a)).sort((a, b) => Math.abs(b.y) - Math.abs(a.y))[0], s = Math.sign(U.y); spin(it.R, [-U.z * s * k, -(it.sk || 0) * k, U.x * s * k], DT) }
  // แนวขวาง l ของหุ่นแบบ 2 เยื้องจากกึ่งกลางช่อง MAKE ที่ว่างใกล้สุดเท่าไร (บวก = ต้องขยับหุ่นไปทาง +z) — 9 = ไม่ได้หันหน้าชิดโต๊ะ
  slotAt(r, l) { const [x, z] = this.pt(r, .30, l); if (Math.abs(Math.cos(r.h)) < .97 || Math.abs(x) > .10) return 9; return (r.far ? [-1, 1].flatMap(t => D.slotZ.map(q => ({ z: t * q }))) : this.slots(r.s)).reduce((m, k) => Math.abs(k.z - z) < Math.abs(m) ? k.z - z : m, 9) }
  twinOut(r, it) {
    it.vb = r.far ? Math.min(VF, (it.vb || 0) + VFA * DT) : Math.min(it.kind === 'bonus' ? .45 : VB2, (it.vb || 0) + (it.kind === 'bonus' ? 14 : VBA) * DT); it.fl = it.tl = 0; it.vy = 0; const X = it.X, w = .058 * (Math.cos(it.sk || 0) + Math.abs(Math.sin(it.sk || 0))), nl = X[0] + it.vb * DT, l = X[2], c = Math.cos(r.h), n = Math.sin(r.h);
    if (this.jamF(r, nl, l, w) > this.jamF(r, X[0], l, w) + 1e-5) { it.vb = .1; return }
    const [px, pz] = this.pt(r, nl, l), A = this.ejRow(px, pz, c, -n, .121); if (A.length) { this.rowPush(A, c, -n, it.vb * KICK); if (A[0][1] < .110 && !A[0][2]) return }
    this.even(it, 13); X[0] = nl; X[1] += (BY - X[1]) * .2; const off = r.far ? this.slotAt(r, l) : 9; X[2] += clamp(TWIN.lane + (Math.abs(off) < .02 ? clamp((l - TWIN.lane) + off * c, -.004, .004) : 0) - l, -.3 * DT, .3 * DT); this.bayPose(r, it); if (nl < TWIN.out) return;   // ปากช่องผายออก: ช่องริมสุดที่ขาโต๊ะกันหุ่นไว้ ก้อนเบี่ยงเข้าหาช่องได้อีก 4 มม.
    const [x, z] = this.pt(r, nl, X[2]), q = it.q.clone(); r.bay.splice(r.bay.indexOf(it), 1); this.free(it, x, X[1], z, it.yaw); it.b.quaternion.copy(q); it.b.velocity.set(r.b.velocity.x + c * it.vb, 0, r.b.velocity.z - n * it.vb); it.cd = this.t + 1.2; if (r.far) this.cross(r, it, c, -n); else it.ej = { x: c, z: -n, v: Math.max(it.vb, .4), t: this.t, n: 0 }; this.say('eject', { r });
  }
  // จุด p จมอยู่ในบล็อกไหม: ดันบล็อกออกทางหน้าที่ใกล้ที่สุด
  poke(p, it, { A }, f) { const a = MOUTH.a, d = [p[0] - it.X[0], p[1] - it.X[1], p[2] - it.X[2]], q = A.map(x => x[0] * d[0] + x[1] * d[1] + x[2] * d[2]), e = q.map(x => a - Math.abs(x)), i = e.indexOf(Math.min(...e)); if (e[i] <= 0 || e[i] > .05) return; const s = -Math.sign(q[i] || 1); f(e[i], A[i].map(x => x * s), p) }
  // ท่าของบล็อกในช่อง → พิกัดสนาม พร้อมค่าที่ส่วนอื่นใช้: bf, bl = หน้า/ขวา, vl = ความเร็ว, sk = เบี้ยวจากแนวหุ่น
  bayPose(r, it) {
    const Q = new C.Quaternion(); Q.setFromEuler(0, r.h, 0); if (it.tl) { const t = new C.Quaternion(); t.setFromAxisAngle(ZAX, it.tl); it.q = Q.mult(t).mult(it.R) } else it.q = Q.mult(it.R); [it.bf, it.py, it.bl] = it.X; it.vf = it.V[0]; it.vl = it.V[2]; const [x, z] = this.pt(r, it.bf, it.bl); if (r.y) it.py += r.y; it.p.set(x, it.py, z);
    let a = it.R.vmult(XAX); if (Math.abs(a.y) > .6) a = it.R.vmult(ZAX); it.sk = wrap(Math.atan2(-a.z, a.x) * 4) / 4; it.yaw = r.h + it.sk;
  }
  // มีบล็อกคาบแนวปิดของที่กัน (ระนาบ l = gate) อยู่หรือไม่ ทั้งก้อนในช่องและก้อนที่เพิ่งพ่นออกไป
  gateHit(r) {
    const g = MOUTH.gate, hit = (f, l, k) => { const w = .06 * (Math.cos(k) + Math.abs(Math.sin(k))); return Math.abs(f - BF) < .15 && l + w > g + .0015 && l - w < g + .006 };
    return r.bay.some(b => hit(b.bf, b.bl, b.sk)) || this.items.some(i => i.st === 'free' && (i.kind === 'letter' || i.kind === 'bonus') && i.p.y > .03 && i.p.y < .24 && hyp(i.p.x - r.x, i.p.z - r.z) < .42 && hit(...this.loc(r, i.p.x, i.p.z), wrap((i.yaw - r.h) * 4) / 4));
  }
  inBay(it) { return it.st === 'bay' && it.rob && it.rob.twin ? !it.fl && !it.mv && TWIN.seat.some(f => Math.abs(it.bf - f) < .012) && !it.rv && (it.py < BY + .02 || it.lv > 0) : it.st === 'bay' && it.bl > MOUTH.edge[0] + .004 && it.py > BY - .012 && it.py < BY + .02 }
  /* ---------- เก็บและลำเลียงลูกบอล ---------- */
  armAt(r) { const [x, y, L] = ARM.low; return [x + L * Math.cos(r.la), y + L * Math.sin(r.la)] }
  // ที่ปัดข้างขวาของหุ่นแบบ 2 (K = กรอบที่หันออกข้างนั้น): แกนลูกกลิ้งล่างบนแขนที่แกว่งลง และแกนลูกกลิ้งบนที่เลื่อนออกจากสองเสาแล้วกดลง (k = กางออกแค่ไหน, d = กดลงแค่ไหน) [ระยะจากกลางหุ่น, สูง]
  sideAt(K, a = K.la) { const S = TWIN.side; return [S.p + S.L * Math.cos(a), S.y + S.L * Math.sin(a)] }
  rollAt(K, k = K.ub, d = K.dn) { const S = TWIN.side; return [S.p + (S.out - S.p) * k, S.up + S.hop * (1 - d)] }
  // ระยะที่ยื่นจากกลางหุ่นไป [หน้า, หลัง] และ [ซ้าย, ขวา] แต่ละคู่รวมกันต้องไม่เกิน 500 มม. แม้ทุกชิ้นกางสุดพร้อมกัน
  span(r) { const [a] = this.armAt(r); return r.twin ? [HEAD.f + HEAD.R, REAR] : [Math.max(ARM.up.f + ARM.R[1], a + ARM.R[0]), REAR] }
  width(r) { if (!r.twin) return [.282, .212]; const S = TWIN.side, K = r.sd[0]; return [S.wide, Math.max(S.stat, this.sideAt(K)[0] + S.R, this.rollAt(K)[0] + S.R)] }
  // ความสูงที่ปัดบนตอนสั่งปัด: ก้มลงหลังกรวย, แตะบนหลังลูกบาศก์, สอดในช่องป้อม
  // ใบพัดปัดบนแตะของชิ้นนี้ไหม: คืนทิศจากแกนใบพัดไปจุดสัมผัส [หน้า, บน] (คิดจากรูปทรงจริงของบล็อก/กรวยเทียบรัศมีใบ)
  touch(r, it) {
    const [f, l] = this.loc(r, it.p.x, it.p.z), F = ARM.up.f, tw = r.twin, [F0, F1] = tw ? [HEAD.b, HEAD.f] : [F, F], LL = tw ? HEAD.L[0] : -.229, LR = tw ? HEAD.L[1] : .185, R = (tw ? HEAD.R : ARM.R[1]) + .004; if (Math.abs(f - F) > .16 || l < -.27 || l > .23) return null;
    let P; if (it.kind === 'cone') { const u = it.st === 'free' ? it.b.quaternion.vmult(YAX).y : 1; P = u > .8 ? [[.06, -.085, -.065], [.036, -.065, .085]] : [[.075, -.05, .05]] } else { const w = it.yaw - r.h, e = .06 * (Math.abs(Math.cos(w)) + Math.abs(Math.sin(w))); P = [[e, -.06, .06]] }
    let best = null, bd = R; for (const [e, y0, y1] of P) { if (l + e < LL || l - e > LR) continue; const u = f - e > F1 ? f - e - F1 : f + e < F0 ? f + e - F0 : 0, v = clamp(r.ua, it.p.y + y0, it.p.y + y1) - r.ua, d = hyp(u, v); if (d < bd) { bd = d; best = d < 1e-4 ? [0, -1, 0] : [u / d, v / d, d] } } return best;
  }
  // ใบพัดหน้าเป็นใบแข็ง ไม่งอ: หาว่าใบแต่ละแฉกแถวไหนกดโดนอะไรอยู่ จากทิศไหน และผิวอยู่ห่างแกนเท่าไร (r.tb: [มุม, ระยะ] สองจุดต่อแถว)
  // ใบที่ถูกกดต้านมอเตอร์: กดเบา ๆ หมุนช้าลง กดแรงหรือดันกำแพงทั้งแถวหยุดหมุน (r.tw: อัตราหมุน 0-1)
  blades(r, only) {
    if (r.twin && only == null) { for (const K of r.sd) this.blades(K, 0); return this.blades(r, 1) } const c = Math.cos(r.h), n = Math.sin(r.h), [cx, cz] = this.pt(r, .22, 0), O = [], [ax, ay] = r.e ? this.sideAt(r) : this.armAt(r), B2 = r.twin ? BLADE2 : BLADE; let rg = true;
    const box = (x, y, z, h, X, Y, Z) => { const [f, l] = this.loc(r, x, z), T = a => [a[0] * c - a[2] * n, a[1], a[0] * n + a[2] * c]; O.push({ c: [f, y, l], h, A: [T(X), T(Y), T(Z)], up: Math.abs(Y[1]) > .999, rg }) }, yaw = (x, y, z, h, a) => { const C = Math.cos(a), N = Math.sin(a); box(x, y, z, h, [C, 0, -N], UPV, [N, 0, C]) };
    for (const a of this.statics) if (a[2] < .62 && a[3] > .04 && cx + .32 > a[0] && cx - .32 < a[1] && cz + .32 > a[4] && cz - .32 < a[5]) box((a[0] + a[1]) / 2, (a[2] + a[3]) / 2, (a[4] + a[5]) / 2, [(a[1] - a[0]) / 2, (a[3] - a[2]) / 2, (a[5] - a[4]) / 2], [1, 0, 0], UPV, [0, 0, 1]);
    for (const s of [-1, 1]) { const q = this.fort[s]; if (hyp(q.x - cx, q.z - cz) > .78) continue; const C = Math.cos(q.yaw), N = Math.sin(q.yaw); for (const [hx, hy, hz, u, y, v] of FORT_BEAMS) yaw(q.x + u * C + v * N, y, q.z - u * N + v * C, [hx, hy, hz], q.yaw) }
    for (const o of this.robots) if (o !== (r.me || r) && hyp(o.x - cx, o.z - cz) < .72) for (const i of [0, 1, 2, 3, 6]) { const h = o.b.shapes[i].halfExtents, p = o.b.shapeOffsets[i], [x, z] = this.pt(o, p.x, p.z); yaw(x, p.y, z, [h.x, h.y, h.z], o.h) }
    rg = false; const pts = []; for (const i of this.items) {
      if (i.st === 'gone' || i.st === 'bay' || i.st === 'held' || i.kind === 'flag' || Math.abs(i.p.x - cx) > .42 || Math.abs(i.p.z - cz) > .42) continue;
      if (i.kind === 'cone') { if (i.b) pts.push(...this.conePts(i).map(p => { const [f, l] = this.loc(r, p[0], p[2]); return [f, p[1], l] })); continue }
      if (i.b && i.st === 'free') { const q = i.b.quaternion, T = a => { const v = q.vmult(a); return [v.x, v.y, v.z] }, h = i.kind === 'pin' ? [.03, .145, .03] : [.06, .06, .06]; box(i.p.x, i.p.y, i.p.z, h, T(XAX), T(YAX), T(ZAX)) } else yaw(i.p.x, i.p.y, i.p.z, i.kind === 'pin' ? [.03, .145, .03] : [.06, .06, .06], i.yaw);
    }
    const S = []; for (const b of this.balls) if (b.st !== 'gone' && Math.abs(b.p.x - cx) < .34 && Math.abs(b.p.z - cz) < .34 && b.p.y < .5) { const [f, l] = this.loc(r, b.p.x, b.p.z); if (f > .06) S.push([f, b.p.y, l]) }
    for (const [k, X, Y, R, Z, e, cap] of [[0, ax, ay, r.e ? TWIN.side.R : ARM.R[0], r.e ? B2[0].map(v => -r.e * v) : B2[0], .010, 16], r.twin ? [1, HEAD.f, r.ua, HEAD.R, B2[1], .008, 25] : [1, ARM.up.f, r.ua, ARM.R[1] * r.upR, B2[1], .010, 25]]) {
      if (only != null && k !== only) continue;
      const go = k && r.sweep > 0;   // กำลังปัด: บล็อก กรวย บอลที่ขยับได้ไม่ทำให้ใบหยุด หยุดเฉพาะชนของแข็ง
      const T = r.tb[k], hub = Math.max(.0088, R * .19) + .002, Q = O.filter(o => { const w = o.up ? hyp(o.h[0], o.h[2]) : hyp(...o.h); return Math.abs(o.c[0] - X) < w + R && Math.abs(o.c[1] - Y) < (o.up ? o.h[1] : w) + R }), W = d => { const q = (R - d) / e; return Math.min(14, .5 * q ** 1.5 + .5 * q ** 4) }; let load = 0, jam = r.jm[k] > 0 ? 1 : 0;
      for (let j = 0; j < Z.length; j++) {
        const l = Z[j]; let a = 0, h = R, a2 = 0, h2 = R; const hit = (u, v) => { let d = hyp(u, v); if (d >= R) return; const t = d < 1e-4 ? -PI / 2 : Math.atan2(v, u); d = Math.max(d, hub); if (d < h) { if (h < R && Math.abs(wrap(t - a)) > .9) { a2 = a; h2 = h } else if (h2 < R && Math.abs(wrap(t - a2)) <= .9) h2 = R; a = t; h = d } else if (d < h2 && Math.abs(wrap(t - a)) > .9) { a2 = t; h2 = d } };
        for (const o of Q) { if (go && !o.rg) continue; const q = nearSlice(o, X, Y, l); if (!q) continue; hit(q[0], q[1]); const d = R - hyp(q[0], q[1]), fr = Math.abs(Math.atan2(q[1], q[0])) < .85; if (fr) jam = Math.max(jam, o.rg ? (d - .002) / (e * .5) : (d - e * .7) / (e * .8)); if (o.rg && !(r.sweep > 0)) jam = Math.max(jam, (d - e * .6) / (e * .8)) }
        if (!go) for (const [f, y, z] of S) { const w = D.ball * D.ball - (z - l) ** 2; if (w <= 0) continue; const u = f - X, v = y - Y, d = hyp(u, v) || 1e-6, m = Math.max(0, d - Math.sqrt(w)) / d; hit(u * m, v * m) }
        if (!go) for (const [f, y, z] of pts) if (Math.abs(z - l) < .013) hit(f - X, y - Y);
        T[j * 4] = a; T[j * 4 + 1] = h; T[j * 4 + 2] = a2; T[j * 4 + 3] = h2; if (!go) load += W(h) + W(h2);
      }
      const to = clamp(1 - load / cap, 0, 1) * (1 - clamp(jam, 0, 1)); r.tw[k] += (to - r.tw[k]) * (1 - Math.exp(-DT * (to < r.tw[k] ? 16 : 7))); if (r.tw[k] < .04 && to < .04) r.tw[k] = 0;
    }
  }
  // ระยะจากแกนที่ปัดล่าง (แขนเอียง a) ถึงผิวบล็อกบนพื้น และทิศจากแกนไปจุดสัมผัส
  roller(r, it, a = r.la) { const [f] = this.loc(r, it.p.x, it.p.z), w = it.yaw - r.h, e = .06 * (Math.abs(Math.cos(w)) + Math.abs(Math.sin(w))), x = ARM.low[0] + ARM.low[2] * Math.cos(a), y = ARM.low[1] + ARM.low[2] * Math.sin(a), u = clamp(x, f - e, f + e) - x, v = clamp(y, it.p.y - .06, it.p.y + .06) - y, d = hyp(u, v) || 1e-5; return [d, u / d, v / d] }
  hugAt(r, it) { let a = .7; while (a > ARM.floor && this.roller(r, it, a - .01)[0] > ARM.R[0] - .006) a -= .01; return a }
  sweepable(r, it) { return it.st === 'fort' ? it.own === r.s : it.st === 'free' && it.kind !== 'pin' && it.kind !== 'flag' && it.p.y > .19 && it.p.y < .5 }
  // แขนล่างลอยข้ามขอบชั้นหอกลาง พับขึ้นเมื่อมีของแข็งขวาง, ที่ปัดบนเลื่อนขึ้นพ้นของบนโต๊ะ และเลื่อนลงระดับช่องป้อมก่อนชน
  arms(r) {
    const UP = r.twin ? HEAD.up : ARM.up, UR = r.twin ? HEAD.R : ARM.R[1];
    if ((r.scan -= DT) <= 0) {
      const u = r.b.velocity, v0 = r.drag ? 0 : u.x * Math.cos(r.h) - u.z * Math.sin(r.h), vf = Math.max(0, v0), vb = vf;
      r.scan = .05; let low = ARM.floor, up = UP.tower, wall = false; const bot = (x, z) => this.robots.some(o => { if (o === r) return false; const [f, l] = this.loc(o, x, z); return f > -.18 && f < .18 && Math.abs(l) < .25 });
      if (this.running) for (const f of [.19, .25, .31, .345, .345 + vb * .11, .345 + vb * .22]) for (const l of [-.155, -.08, 0, .08, .155]) {
        const [x, z] = this.pt(r, f, l), hit = (y0, y1) => this.statics.some(a => x > a[0] - .006 && x < a[1] + .006 && y1 > a[2] && y0 < a[3] && z > a[4] - .006 && z < a[5] + .006), out = Math.abs(x) > D.ix - .01 || Math.abs(z) > D.iz - .01;
        if (out) { if (f < .32) { wall = true; low = ARM.fold } } else if (r.up > this.t || bot(x, z) || hit(.056, .115)) low = ARM.fold; else if (low !== ARM.fold && Math.abs(x) < D.towerX + .01 && Math.abs(z) < .285) low = ARM.shelf;
        for (const s of [-1, 1]) { const q = this.fort[s], p = { p: { x, z } }; if (this.inFort(p, q, .33) && !this.inFort(p, q, .27)) { const c = Math.cos(q.yaw), n = Math.sin(q.yaw), dx = x - q.x, dz = z - q.z; if (Math.abs(dx * c - dz * n) > .27 && Math.abs(dx * n + dz * c) > .27) low = ARM.fold; } }
      }
      // ลากบล็อก: ที่ปัดล่างลงมาทับขอบนอกของบล็อกที่ชิดหน้าหุ่น (บอตตอน auto หรือผู้เล่นกดปัดค้างตอนมีบล็อกบนพื้นข้างหน้า)
      const hug = !r.twin && !r.row && (r.drag || (r.human && r.sweep > 0 && !this.items.some(i => this.sweepable(r, i) && this.reach(r, i)))); let on = null, near = false, tip = 0;
      for (const i of this.items) if (i.st === 'free' && i.p.y < (i.kind === 'cone' && r.sweep > 0 ? .5 : .2) && Math.abs(i.p.x - r.x) < .5 && Math.abs(i.p.z - r.z) < .5) { const [f, l] = this.loc(r, i.p.x, i.p.z); if (f > .1 && f < .42 && Math.abs(l) < .22) { if (r.human && this.phase !== 'auto' && i.kind === 'cone' && (i.hk || i.b.quaternion.vmult(YAX).y < .93 || (r.la < .4 && f > .325))); else if (hug && f < .345 && i.p.y < .1 && (i.kind === 'bonus' || i.kind === 'letter') && (hug === true || hug === i)) on = i; else near = true } }
      if (r.human && this.phase !== 'auto') for (const i of this.items) if (i.kind === 'cone' && i.st === 'free' && i.p.y < .2 && hyp(i.p.x - r.x, i.p.z - r.z) < .85 && (i.hk || i.b.quaternion.vmult(YAX).y < .93)) { const [f, l] = this.loc(r, i.p.x, i.p.z); if (f > .16 && Math.abs(l) < .22) for (const p of i.hk ? this.conePts(i).slice(0, 16).filter((p, j, a) => this.loc(r, p[0], p[2])[0] < Math.min(...a.map(q => this.loc(r, q[0], q[2])[0])) + .04) : this.conePts(i)) if (i.hk || this.loc(r, p[0], p[2])[0] > .2) tip = Math.max(tip, p[1]) }
      if (on && low !== ARM.fold) low = this.hugAt(r, on); else if (near || (r.row && !r.twin)) low = ARM.fold; else if (tip && low !== ARM.fold) { low = Math.max(low, Math.asin(clamp((tip + ARM.R[0] - .014 - ARM.low[1]) / ARM.low[2], -1, 1))); r.scan = 0 }   // กรวยล้มอยู่ข้างหน้า: ใบพัดล่างเกาะขอบบนไว้ กดตามลงจนกรวยตั้ง
      const far = .42 + clamp(vf * .35, 0, .4); let fort = false;   // มองไกลขึ้นเมื่อวิ่งเร็ว ให้รางเลื่อนทัน
      for (const i of this.items) if (i.st === 'free' && i.p.y > .2 && i.p.y < .5) { const [f, l] = this.loc(r, i.p.x, i.p.z); if (f > .1 && f < far && l > -.31 && l < .27) up = UP.top }
      for (const f of [.24, .36, far]) for (const l of [-.225, 0, .18]) { const [x, z] = this.pt(r, f, l); for (const s of [-1, 1]) if (this.inFort({ p: { x, z } }, this.fort[s], .34)) fort = true } r.nf = fort; r.park = PARK; for (const f of [.10, .26, far]) { const [x, z] = this.pt(r, f, -.246); if (Math.abs(x) < .16 && Math.abs(z) < 1.32) r.park = Math.max(r.park, Math.abs(z) < .34 ? .40 : .37) } if (up === UP.top) r.park = .50;   // จอดก้ามให้พ้นชั้นหอกลาง โต๊ะ และของบนโต๊ะ
      if (fort) { r.park = PARK; up = UP.fort; low = ARM.fold }   // ใต้ถาดล่างของป้อมเตี้ยกว่าแขน ต้องพับแขนก่อนเข้าชิด
      // กดปัด: กดใบพัดลงจนปลายใบกินบล็อกข้างใต้/ข้างหน้าลึก 12 มม. (ไม่มีของ = ลงต่ำสุดที่โครงสนามยอม)
      if (r.hop > this.t && !fort) up = UP.top;   // กำลังเลื่อนไปบล็อกถัดไปในแถว: ยกหัวให้พ้นหลังบล็อก
      else if (r.sweep > 0) {
        up = (r.twin ? [.24, .33].some(f => { const [x, z] = this.pt(r, f, 0); return Math.abs(x) < D.towerX + .01 && Math.abs(z) < .285 }) : low === ARM.shelf) ? UP.tower : UP.fort; let hi = 0, blk = 0, tip1 = 0, nc = 9, nb = 9; const me = r.human && this.phase !== 'auto', [L0, L1] = r.twin ? HEAD.L : SPAN; if (!fort) for (const i of this.items) if (this.sweepable(r, i)) { const [f, l] = this.loc(r, i.p.x, i.p.z); if (f < .15 || f > far || l < -.28 || l > .24) continue; const cone = i.kind === 'cone', tall = cone && i.b.quaternion.vmult(YAX).y > .8, w = tall ? .012 : .055, y = (me && cone ? Math.max(...this.conePts(i).map(p => p[1])) : i.p.y + (cone ? (tall ? .085 : .05) : .06)) + UR - (r.twin ? .005 : .008); if (me && (l < L0 - w || l > L1 + w)) continue; if (me && cone && i.b.quaternion.vmult(YAX).y > TIP) { tip1 = Math.max(tip1, y); nc = Math.min(nc, Math.abs(l - (L0 + L1) / 2)); if (f < .40) r.scan = 0 } else if (cone) { hi = Math.max(hi, y); if (me && f < .40) r.scan = 0 } else { blk = Math.max(blk, y); nb = Math.min(nb, Math.abs(l - (L0 + L1) / 2)) } } if (nb < nc - (r.twin ? 0 : .04)) tip1 = 0;
        if (!r.twin) for (const b of r.bay) if (b.fl > 1 && b.X[0] > .16) blk = Math.max(blk, b.X[1] + .06 + UR - .008); up = Math.min(UP.top, Math.max(up, tip1 || blk || hi));   // ผู้เล่น: กรวยตั้งใต้แนวใบต้องเกี่ยวยอดล้มเข้าหาหุ่นก่อน แล้วค่อยกดลงถึงบล็อก (กดลงก่อนใบจะดันตัวกรวยออกไป)
      }
      if (r.twin) for (const b of r.bay) if (b.fl > 1) { const c = .06 * Math.cos(b.tl), n = .06 * Math.sin(b.tl); if (b.X[0] + c - n > HEAD.b - .022) { up = Math.min(UP.top, Math.max(up, b.X[1] + c + Math.abs(n) + UR - .005)); r.scan = 0 } }   // บล็อกที่กำลังพลิกลงช่องกระดกหน้าขึ้น: หัวดูดยกตาม
      // ช่องป้อมสูงแค่ 77 มม. ระหว่างคานกับหลังบล็อก: ใบพัดหุบเล็กน้อยให้ลอดคานได้
      if (wall && r.la > .3) low = ARM.fold; r.upRT = fort ? .75 : 1; if (this.running) { r.lowTo = low; r.upTo = up } else { r.lowTo = ARM.fold; r.upTo = UP.tower }
      if (r.twin) { r.lowTo = ARM.fold; r.upRT = 1; if (r.bay.some(b => b.lv === 1 && !b.fl && b.X[0] > .1)) r.upTo = Math.max(r.upTo, UP.tower); if (r.spin > 0) r.upTo = Math.min(r.upTo, HEAD.shot - .006) }   // จะยิง: หัวดูดบล็อกหลบลงใต้แนววิถี
    }
    // ขยับทีละก้าวเฉพาะเมื่อก้าวถัดไปไม่ชนสนาม และแขนล่างแกว่งผ่านหน้าที่ปัดบนได้เมื่อที่ปัดบนอยู่สูงพอ (ใบพัดสองชุดไม่ตีกัน)
    const cross = !r.twin && Math.max(r.la, r.lowTo) > .5 && Math.abs(r.lowTo - r.la) > .02, la = r.la + clamp(r.lowTo - r.la, -7 * DT, 9 * DT), ua = r.ua + clamp((cross ? Math.max(r.upTo, ARM.up.tower) : r.upTo) - r.ua, -.9 * DT, .9 * DT), L = a => { const x = ARM.low[0] + ARM.low[2] * Math.cos(a), y = ARM.low[1] + ARM.low[2] * Math.sin(a), c = Math.cos(a), n = Math.sin(a); return [[x - .032, x + .032, y - .033, y + .033, -.160, .136], ...[.05, .085, .12].map(t => [ARM.low[0] + t * c - .017, ARM.low[0] + t * c + .017, ARM.low[1] + t * n - .017, ARM.low[1] + t * n + .017, -.148, .119])] }, W = b => b.reduce((n, q) => n + this.solid(r, q), 0), U = y => r.twin ? [[.140, .326, y - .026, y + .026, HEAD.L[0] - .002, HEAD.L[1] + .004], [.126, .184, y - .010, y + .026, HEAD.L[1] + .004, .132], [.126, .140, y - .010, y + .026, -.150, HEAD.L[0]]] : [[ARM.up.f - .135, ARM.up.f + .05, y - .034, y + .034, -.226, .182]];
    if (!r.twin && la !== r.la && !(cross && r.ua < ARM.up.tower - .004) && W(L(la)) <= W(L(r.la)) + (la > r.la ? .012 : 1e-5)) r.la = la; if (ua !== r.ua && W(U(ua)) <= W(U(r.ua)) + 1e-5) r.ua = ua;
    r.upR += clamp((r.upRT || 1) - r.upR, -.8 * DT, .8 * DT); const o = r.b.shapeOffsets; o[8].y = r.ua; if (r.twin) return this.armsS(r); const [ax, ay] = this.armAt(r); o[13].x = ax; o[13].y = ay; o[14].x = ARM.low[0] + .105 * Math.cos(r.la); o[14].y = ARM.low[1] + .105 * Math.sin(r.la); r.b.shapeOrientations[14].setFromAxisAngle(ZAX, r.la);
  }
  // หุ่นแบบ 2: กางที่ปัดข้างขวาเมื่อมีลูกอยู่ทางนั้น ใกล้หอกลางกางรอไว้ตั้งแต่ยังไม่ชิด (ชิดแล้วแขนล่างแกว่งลงไม่ได้ ติดชั้นบน) ก้ามข้างซ้ายใช้งานพร้อมกันได้
  // ลูกที่กำลังขึ้นหอผ่านที่เก็บแขนไปหมดแล้วจึงเก็บแขน แต่ละชิ้นหยุดเองถ้าก้าวต่อไปชนสนาม
  armsS(r) {
    const S = TWIN.side, o = r.b.shapeOffsets, u = r.b.velocity, FL = [-.12, 0, .12];
    if ((r.sscan = (r.sscan || 0) - DT) <= 0) {
      r.sscan = .05; let best = null, bq = 9;
      if (this.running) for (const K of r.sd) {
        const v = Math.max(0, u.x * Math.cos(K.h) - u.z * Math.sin(K.h)); let tray = false, bad = false;
        for (const f of [.195, .235, .272, .302, .36, .40 + v * .5]) for (const q of FL) {
          const [x, z] = this.pt(K, f, -K.e * q); if (Math.abs(x) < D.towerX + .01 && Math.abs(z) < .30) { tray = true; continue } if (f > .305) continue;
          if (Math.abs(x) > D.ix || Math.abs(z) > D.iz || this.statics.some(a => x > a[0] - .006 && x < a[1] + .006 && a[3] > .058 && a[2] < .13 && z > a[4] - .006 && z < a[5] + .006) || [-1, 1].some(s => this.inFort({ p: { x, z } }, this.fort[s], .34)) || this.robots.some(o => { if (o === r) return false; const [a, b] = this.loc(o, x, z); return a > -.18 && a < .34 && Math.abs(b) < .29 })) bad = true;
        }
        if (bad || r.tow) continue; let q = 9;
        if (tray) q = -1 + Math.abs(wrap(K.h - (r.x < 0 ? 0 : PI))); else if (r.intake && !this.items.some(i => i.st === 'free' && i.kind !== 'flag' && i.p.y < .2 && this.nigh(K, i, .055, .373))) for (const b of this.balls) if (b.st === 'live' && b.p.y < .2 && this.nigh(K, b, .055, .526)) q = Math.min(q, this.loc(K, b.p.x, b.p.z)[0]);
        if (tray && q > -.5) continue; if (K === r.sk) q -= .12; if (q < 2 && q < bq) { bq = q; best = K; r.tray = tray }
      }
      if (!best && r.sk && r.load.some(b => b.at === 'lift' && b.L[1] < .39)) best = r.sk; r.sk = best; if (!best) r.tray = false;
    }
    const box = (K, x, y) => this.solid(K, [x - S.R, x + S.R, y - S.R, y + S.R, K.e > 0 ? -S.f[1] : S.f[0], K.e > 0 ? -S.f[0] : S.f[1]]);
    const go = (Q, k, to, v, hit, inn) => { const a = Q[k], d = clamp(to - a, -v * DT, v * DT); if (!d) return; const h0 = hit(a); if (hit(a + d) <= (inn ? Math.max(h0, .012) : h0 + 1e-5)) Q[k] = a + d };   // inn = ตอนหุบกลับ: ติดเสาก็หยุด ไม่ฝืนลากตัวหุ่นเข้าไป
    for (const K of r.sd) { K.h = r.h - K.e * PI / 2; if (K === r.sk) continue; go(K, 'la', ARM.fold, 9, a => box(K, ...this.sideAt(K, a)), 1); go(K, 'dn', 0, 9, d => box(K, ...this.rollAt(K, K.ub, d)), 1); if (K.dn < .15) go(K, 'ub', 0, 8, k => box(K, ...this.rollAt(K, k)), 1) }
    if (r.sk) { const K = r.sk, y = r.tray ? S.dock : S.floor; go(K, 'la', Math.asin((y - S.y) / S.L), 9, a => box(K, ...this.sideAt(K, a))); const up = r.tray ? 1 : 0; if (up || K.dn < .15) go(K, 'ub', up, 8, k => box(K, ...this.rollAt(K, k))); go(K, 'dn', up && K.ub > .97 ? 1 : 0, 9, d => box(K, ...this.rollAt(K, K.ub, d))) }
    for (const K of r.sd) { const [x, y] = this.sideAt(K), a = o[13 + K.i], b = o[K.i ? r.sx : 7]; a.z = K.e * x; a.y = y; [b.z, b.y] = this.rollAt(K); for (const i of [r.sy, r.sy + 2]) { const p = o[i], q = o[i + 1], w = .065; p.z = x - w * Math.cos(K.la); p.y = y - w * Math.sin(K.la); r.b.shapeOrientations[i].setFromAxisAngle(XAX, -K.la); q.z = b.z - w; q.y = b.y } }
  }
  // ของอยู่ข้างหุ่นด้าน K ห่างจากกลางหุ่น f0..f1 และอยู่ในช่วงแขนไหม
  nigh(K, o, f0, f1, w = .21) { const [f, l] = this.loc(K, o.p.x, o.p.z); return f > f0 && f < f1 && Math.abs(l) < w }
  // กล่องในพิกัดหุ่น [หน้า0, หน้า1, สูง0, สูง1, ขวา0, ขวา1] จมเข้าไปในของแข็งในสนาม (โครงสนาม กำแพง ป้อม) รวมกันลึกเท่าไร
  solid(r, [f0, f1, h0, h1, l0, l1]) {
    const [x, z] = this.pt(r, (f0 + f1) / 2, (l0 + l1) / 2), F = (f1 - f0) / 2, L = (l1 - l0) / 2, c = Math.cos(r.h), n = Math.sin(r.h), ex = Math.abs(c) * F + Math.abs(n) * L, ez = Math.abs(n) * F + Math.abs(c) * L;
    let sum = 0; const hit = (ox, oz, hx, hz, C, N, y0, y1) => { const dx = ox - x, dz = oz - z, cc = Math.abs(c * C + n * N), sn = Math.abs(c * N - n * C), d = Math.min(h1 - y0, y1 - h0, F + hx * cc + hz * sn - Math.abs(dx * c - dz * n), L + hx * sn + hz * cc - Math.abs(dx * n + dz * c), hx + F * cc + L * sn - Math.abs(dx * C - dz * N), hz + F * sn + L * cc - Math.abs(dx * N + dz * C)); if (d > 0) sum += d };
    for (const a of this.statics) if (h1 > a[2] && h0 < a[3] && x + ex > a[0] && x - ex < a[1] && z + ez > a[4] && z - ez < a[5]) hit((a[0] + a[1]) / 2, (a[4] + a[5]) / 2, (a[1] - a[0]) / 2, (a[5] - a[4]) / 2, 1, 0, a[2], a[3]);
    for (const s of [-1, 1]) { const f = this.fort[s]; if (hyp(f.x - x, f.z - z) > .46 + F + L) continue; const C = Math.cos(f.yaw), N = Math.sin(f.yaw); for (const [hx, hy, hz, u, y, v] of FORT) if (h1 > y - hy && h0 < y + hy) hit(f.x + u * C + v * N, f.z - u * N + v * C, hx, hz, C, N, y - hy, y + hy) } return sum;
  }
  // ใบพัดแตะลูกบอลแล้วลากเข้าหาหุ่น ลูกที่ถึงปากทางลาดถูกสายพานหนีบต่อ — ไม่มีการย้ายตำแหน่งทันที
  pull(r) {
    if (r.twin) return this.pullS(r); const c = Math.cos(r.h), n = Math.sin(r.h), u = r.b.velocity, A = this.armAt(r), low = r.la < .2, up = Math.abs(r.ua - ARM.up.tower) < .02 && r.la < .6 && r.sweep <= 0, U = [ARM.up.f, r.ua], KA = ARM.R[0] + D.ball + .003, KB = ARM.R[1] + D.ball + .003;
    for (const o of this.balls) {
      if (o.st !== 'dock' && (o.st !== 'live' || (o.by && o.t < .5))) continue; const p = o.p; if (Math.abs(p.x - r.x) > .46 || Math.abs(p.z - r.z) > .46) continue; const [f, l] = this.loc(r, p.x, p.z); if (f < .08 || f > .37 || l < -.24 || l > .20) continue;
      const a = low && p.y < .15 && l > -.17 && l < .155 && (hyp(f - A[0], p.y - A[1]) < KA || (o.st === 'live' && f < A[0])), b = !a && up && p.y > .2 && p.y < .40 && (hyp(f - U[0], p.y - U[1]) < KB || (o.st === 'live' && f < U[0])); if (!a && !b) continue; o.pl = this.t;
      // ลูกที่ยังลอยอยู่ระดับคานเหนือช่องดูดล่าง: ใบพัดกดลงพื้นหน้าหุ่นก่อน แล้วค่อยลอดใต้คานเข้าไป
      if (a && p.y > .054 && f < .215 && Math.abs(l) < .13 && (o.hg || 0) < .4) { if (o.st === 'dock') { this.live(o, p.x, p.y + .004, p.z); o.t = 1; o.hg = 0 } o.hg += DT; const v = o.b.velocity, k = clamp((.199 - f) * 8, -.5, .5); o.b.wakeUp(); v.x = u.x + k * c; v.z = u.z - k * n; v.y = Math.min(v.y, -.7); continue }
      if (f < .165 && Math.abs(l) < .080 && !r.load.some(e => hyp(e.L[0] - f, e.L[1] - p.y, e.L[2] - l) < .067)) { this.swallow(r, o, a ? LOWER : UPPER, f, l); continue }   // ปากทางยังมีลูกค้างอยู่ก็รอ ไม่จำกัดจำนวน
      if (o.st === 'dock') { this.live(o, p.x, p.y + .004, p.z); o.t = 1 } const v = o.b.velocity, q = 1 - Math.exp(-DT * 26), wide = Math.abs(l) > .066, go = wide && f < .205 ? .02 : .85, s = wide ? clamp(-l * 5, -.5, .5) : 0, tx = u.x - go * c + s * n, tz = u.z + go * n + s * c; o.b.wakeUp(); v.x += (tx - v.x) * q; v.z += (tz - v.z) * q; o.b.angularVelocity.set(-n * -14, 0, -c * -14);   // ลูกที่อยู่กว้างกว่าปากช่องไถลตามแผ่นหน้าเข้ากลางก่อน
    }
  }
  // หุ่นแบบ 2: ใบพัดข้างลากลูกเข้าช่องระหว่างล้อ ลูกที่อยู่กว้างกว่าช่องไถลตามล้อเข้ากลางก่อน แล้วลูกกลิ้งยางพาขึ้นหอตรง ๆ
  pullS(r) {
    const S = TWIN.side, u = r.b.velocity, C = Math.cos(r.h), N = Math.sin(r.h), KA = S.R + D.ball + .007;
    for (const K of r.sd) {
      if (K.la > .32) continue; const c = Math.cos(K.h), n = Math.sin(K.h), [ax, ay] = this.sideAt(K), [bx, by] = this.rollAt(K);
      const ld = [null, null], ls = [9, 9]; for (const o of this.balls) if (o.st === 'live' && Math.abs(o.p.x - r.x) < .42 && Math.abs(o.p.z - r.z) < .42 && o.p.y < .37) { const [f, l] = this.loc(K, o.p.x, o.p.z), i = o.p.y < .2 ? 0 : 1, g = -K.e * l, a = Math.abs(clamp(g, S.gap[0], S.gap[1]) - g) + Math.max(0, f - .145); if (f > .075 && f < .215 && a < ls[i]) { ls[i] = a; ld[i] = o } }
      for (const o of this.balls) {
        if (o.st !== 'dock' && (o.st !== 'live' || (o.by && o.t < .5))) continue; const p = o.p; if (Math.abs(p.x - r.x) > .42 || Math.abs(p.z - r.z) > .42) continue; const [f, l] = this.loc(K, p.x, p.z), g = -K.e * l; if (f < .075 || f > S.out + .095 || g < S.f[0] - .012 || g > S.f[1] + .012) continue;
        const a = p.y < .15 && (hyp(f - ax, p.y - ay) < KA || (o.st === 'live' && f < ax)), b = !a && K.ub > .9 && K.dn > .4 && p.y > .2 && p.y < .37 && (hyp(f - bx, p.y - by) < KA || (o.st === 'live' && f < bx)); if (!a && !b) continue; o.pl = this.t;
        const [G0, G1] = S.gap, m = clamp(g, G0 + .006, G1 - .006), ok = g > G0 && g < G1, busy = ok && f < .185 && r.load.some(e => hyp(e.L[0] - MOD[1] + f, e.L[1] - p.y, e.L[2] - g + MOD[0]) < .067); if (ok && f < .150 && !busy) { this.swallow(r, o, null, MOD[1] - f, g - MOD[0]); continue }
        if (o.st === 'dock') { this.live(o, p.x, p.y + .004, p.z); o.t = 1 } const v = o.b.velocity, q = 1 - Math.exp(-DT * 26), L0 = ld[p.y < .2 ? 0 : 1], yl = L0 && L0 !== o && !ok && hyp(L0.p.x - p.x, L0.p.z - p.z) < .078 && f < .190, go = yl ? -.12 : (!ok && f < .182) || (busy && f < .163) ? .02 : .85, s = ok ? 0 : yl ? clamp((m - g) * 12, -1, 1) * -.15 : clamp((m - g) * 12, -1, 1), Q = 1 - Math.exp(-DT * 70), A = (u.x - v.x) * c - (u.z - v.z) * n - go, B = (u.x - v.x) * C - (u.z - v.z) * N + s; o.b.wakeUp(); v.x += A * q * c + B * Q * C; v.z -= A * q * n + B * Q * N; o.b.angularVelocity.set(n * 14, 0, c * 14);
      }
    }
  }
  swallow(r, o, W, f, l) {
    if (o.b && o.st === 'live') o.q.copy(o.b.quaternion); const y = o.p.y; this.dead(o, 'rob'); o.rob = r; o.at = 'lift'; o.L = [f, y, l]; o.i = 0;
    o.W = r.twin ? [...(y < .06 ? RAMP2 : [[MOD[1] - .1085, y + .004], [LIFT2[0][0], y + .022]]), ...LIFT2].map(p => [...p, TWIN.col.reduce((a, b) => Math.abs(b - l) < Math.abs(a - l) ? b : a)]) : W === LOWER ? [...(y < .065 ? RAMP : [[.110, y], [.088, y + .008]]), ...W] : W; r.load.push(o); r.ammo = r.load.length; this.say('suck', { r });
  }
  // สายพานพาลูกบอลไปตามทางลำเลียงด้วยความเร็วคงที่ ลูกหลังรอลูกหน้า ถึงบนสุดแล้วกรงลูกกลิ้งเหวี่ยงลงตะกร้า
  // สายพานเขียวเดินเมื่อมีบล็อกอยู่หน้าปากช่อง หรือก้อนในท้องยังเลื่อนไม่เข้าที่
  nearIn(r) {
    if (r.twin) return r.bay.length < BAY2 && this.items.some(i => (i.kind === 'letter' ? i.own === r.s : i.kind === 'bonus') && i.st === 'free' && !(i.cd > this.t) && i.p.y < .125 && this.inSlot(i) < 0 && !this.inEx(i, r.s, 1) && !this.inEx(i, r.s, -1) && (() => { const [f, l] = this.loc(r, i.p.x, i.p.z); return f > .15 && f < .32 && Math.abs(l - TWIN.lane) < .105 })());
    let q = MOUTH.gate; for (const b of r.bay) { const w = .06 * (Math.cos(b.sk) + Math.abs(Math.sin(b.sk))); if (b.bl < q - w - .005 || Math.abs(b.vl) > .02) return true; q = b.bl - w } if (r.bay.length >= BAY) return false;
    const [x, z] = this.pt(r, BF, -.36); return this.items.some(i => (i.kind === 'bonus' || (i.kind === 'letter' && i.own === r.s)) && i.st === 'free' && i.p.y < .25 && hyp(i.p.x - x, i.p.z - z) < .24);
  }
  lift(r, live) {
    if (live) for (const o of r.load.filter(o => o.at === 'fire')) { let k = (o.vf += 55 * DT) * DT; this.roll(r, o, 0, k); const F = r.twin ? FIRE2 : FIRE; while (k > 0 && o.i < F.length) { const [l, y] = F[o.i], T = [laneF(r, o), y, l], d = T.map((v, i) => v - o.L[i]), n = hyp(...d); if (k >= n) { o.L = T; k -= n; o.i++ } else { o.L = o.L.map((v, i) => v + d[i] / n * k); k = 0 } } if (o.i >= F.length) this.launch(r, o) }   // สายพานส่งลูกเข้าใต้ล้อเหวี่ยง แล้ววิ่งตามรางโค้งออกปากลำ
    if (r.load.some(o => o.at === 'burst')) { if (this.own(r)) r.aiming = .12; r.spin = .5; const F = r.twin ? FIRE2 : FIRE, e = F.at(-1); for (const o of r.load.filter(o => o.at === 'burst')) { const k = clamp(1 - (o.bt - this.t) / SALVO.go, 0, 1), c = laneF(r, o), a = [c, F[0][1], F[0][0]], b = [c, e[1], e[0]], [p, q, t] = k < .6 ? [o.L0, a, k / .6] : [a, b, (k - .6) / .4], L = p.map((v, i) => v + (q[i] - v) * t); this.roll(r, o, 0, L[2] - o.L[2]); o.L = L; if (this.t >= o.bt - 1e-6) this.launch(r, o) } }
    if (r.twin) r.solo = r.load.filter(o => o.at === 'cham').length === 1 && !r.load.some(o => o.at === 'feed') ? r.solo + DT : 0;
    const A = r.load.filter(o => o.at === 'lift' || o.at === 'feed'); if (!A.length || !live) return;
    for (const o of A) { let s = 0, x = o.L[0], y = o.L[1]; for (let i = o.i, l = o.L[2]; i < o.W.length; i++) { const w = o.W[i], z = w.length > 2 ? w[2] : l; s += hyp(w[0] - x, w[1] - y, z - l); [x, y] = w; l = z } o.left = o.at === 'feed' ? -1 : s } A.sort((a, b) => a.left - b.left);
    for (const o of A) {
      const P = o.L, feed = o.at === 'feed', w = o.W[o.i], T = r.twin && !feed && w.length > 2 && w[2] < .04 && (r.pf > .47 || r.l4 > this.t) ? [w[0], w[1], .0075] : w, d3 = T.length > 2, tz = d3 ? T[2] : clamp(P[2], -.068, .068), dx = T[0] - P[0], dy = T[1] - P[1], dz = d3 ? tz - P[2] : 0, d = hyp(dx, dy, dz) || 1e-6, step = (feed ? .85 : .85) * DT, k = Math.min(1, step / d), N = [P[0] + dx * k, P[1] + dy * k, d3 ? P[2] + dz * k : P[2] + clamp(tz - P[2], -.4 * DT, .4 * DT)];
      if (!feed && r.load.some(e => { if (e === o || (e.at === 'lift' && e.left > o.left) || e.at === 'cham' || e.at === 'feed') return false; const D1 = hyp(N[0] - e.L[0], N[1] - e.L[1], N[2] - e.L[2]); return D1 < (e.at === 'hop' ? .060 : .069) && D1 < hyp(P[0] - e.L[0], P[1] - e.L[1], P[2] - e.L[2]) })) continue;
      this.roll(r, o, N[0] - P[0], d3 ? N[2] - P[2] : 0, feed ? 0 : Math.abs(N[1] - P[1]) * -1); o.L = N; if (d <= step) { if (++o.i >= o.W.length) { if (feed) { o.at = 'cham'; r.ready = o } else { o.at = 'hop'; o.V = [.62, -.10, (Math.random() - .75) * .5] } } }
    }
  }
  // หมุนลูกบอลตามระยะที่กลิ้งไป (พิกัดชุดบน)
  roll(r, o, df, dl, e = 0) { const h = this.mod(r).h, c = Math.cos(h), n = Math.sin(h), a = (df + e) / D.ball, b = dl / D.ball, w = hyp(a, b); if (w < 1e-6) return; const q = new C.Quaternion(); q.setFromAxisAngle(V((b * c - a * n) / w, 0, (-b * n - a * c) / w), w); o.q = q.mult(o.q) }
  // ลูกบอลในตะกร้า: แรงโน้มถ่วง แรงเหวี่ยงตอนหุ่นเร่ง พื้นลาด สายพานขวาง ลูกกลิ้งแดง ผนัง และชนกันเอง ลูกที่สายพานพาไปถึงข้างขวาถูกป้อนเข้าชุดยิง
  basket(r, live) {
    if (r.twin) this.collar(r); const u = r.b.velocity, ax = clamp((u.x - r.pv[0]) / DT, -14, 14), az = clamp((u.z - r.pv[1]) / DT, -14, 14); r.pv = [u.x, u.z]; const H = r.load.filter(o => o.at === 'hop'), K = r.load.filter(o => o.at === 'feed' || o.at === 'cham'), run = live && K.length < (r.twin ? 2 : 1), B = K.concat(r.load.filter(o => o.at === 'lift' && o.L[1] > (r.twin ? .48 : .57) && o.L[0] > -.075));   // B = ลูกที่กลไกจับอยู่ ดันลูกในตะกร้าได้แต่ไม่ถูกดันกลับ
    r.belt = live && K.some(o => o.at === 'feed'); r.feed = live && (r.belt || (run && H.length > 0) || r.load.some(o => o.at === 'lift')); if (!H.length) return;   // ชุดฟีด: ลูกกลิ้งลิฟต์กับลูกกลิ้งแดงในตะกร้าต่อกันด้วยรอกคู่ จึงหมุนและหยุดพร้อมกัน
    const M = this.mod(r), HP = r.twin ? HOP2 : HOP, c = Math.cos(M.h), n = Math.sin(M.h), af = ax * c - az * n, al = ax * n + az * c, R = D.ball, HK = r.twin ? TWIN.k : HOP.k, nn = hyp(1, HK); r.belt = r.belt || (run && H.some(o => o.L[0] < HOP.xl + (r.twin ? 2 * TWIN.half : 0)));
    const wd = r.twin ? 2 * TWIN.half : 0, rise = r.twin ? Math.max(0, r.pf - HOP.belt) : 0, cut = TWIN.cut, tilt = .11 - .08 * Math.min(1, rise / .06), lid = P => r.twin && P[2] < cut ? rise + (cut - P[2]) * tilt : 0, floor = P => P[0] > .0076 + wd ? [(HOP.lip + lid(P) + (P[0] - HOP.xl - wd) * HK - P[1]) / nn + R, -HK / nn, 1 / nn] : [HOP.belt + lid(P) + R - P[1], 0, 1];   // lid = พื้นตะกร้าท่อนหลังของแบบ 2 เป็นฝาเอียงมาข้างหน้า ยกขึ้นเมื่อมีบล็อกซ้อนอยู่ข้างใต้
    const step = o => { if (rise < .002) return; const P = o.L, q = P[2] - cut, y = P[1] - HOP.belt - rise - (P[0] > .0076 + wd ? HOP.lip - HOP.belt + (P[0] - HOP.xl - wd) * HK : 0); if (q < 0 || q >= R) return; if (y < 0) { P[2] = cut + R; if (o.V[2] < 0) o.V[2] *= -.2; return } const L = hyp(q, y) || 1e-6; if (L >= R) return; const m = R - L, w = (o.V[2] * q + o.V[1] * y) / L; P[2] += q / L * m; P[1] += y / L * m; if (w < 0) { o.V[2] -= q / L * w; o.V[1] -= y / L * w } };   // ขอบหน้าของฝาที่ยกอยู่
      // หุ่นยิงคู่: ร่องสายพานกว้างสองแถว
    r.jamT = run && !K.some(o => o.at === 'feed') ? (r.jamT || 0) + DT : 0; const back = r.jamT > .22 && (r.jamT - .22) % .34 < .13;   // ลูกขัดกันจนไม่มีลูกเข้าชุดยิง: สายพานถอยหลังสั้น ๆ ให้กองลูกคลายตัวแล้วเดินต่อ
    if (r.twin && run) this.pairUp(r, H, K);
    // ทรงกระบอกขวางตะกร้า: คืนเวกเตอร์หน่วยและระยะจมถ้าลูกชน
    const rod = (P, x, y, q) => { const a = P[0] - x, b = P[1] - y, L = hyp(a, b) || 1e-6; return L < R + q ? [a / L, b / L, R + q - L] : null };
    for (const o of H) {
      const P = o.L, v = o.V; v[0] -= af * DT; v[1] -= 9.81 * DT; v[2] -= al * DT; const p0 = P[0], p2 = P[2]; for (let i = 0; i < 3; i++) P[i] += v[i] * DT;
      const [pen, gx, gy] = floor(P); if (pen > 0) {
        P[0] += gx * pen; P[1] += gy * pen; const w = v[0] * gx + v[1] * gy; if (w < 0) { const k = w * (w < -.5 ? 1.35 : 1); v[0] -= gx * k; v[1] -= gy * k } const k = 1 - 1.4 * DT; v[0] *= k; v[2] *= k;
        if (r.twin && P[2] < cut) { if (v[2] < .45) v[2] += 9.81 * tilt * DT } else if (P[0] < .0076 + wd) v[2] += ((back ? -.5 : run ? .45 : 0) - v[2]) * (1 - Math.exp(-DT * 18)); this.roll(r, o, P[0] - p0, P[2] - p2);
      }
      const d = !r.twin && rod(P, ...DRUM); if (d) { P[0] += d[0] * d[2]; P[1] += d[1] * d[2]; const w = v[0] * d[0] + v[1] * d[1]; if (w < 0) { v[0] -= d[0] * w; v[1] -= d[1] * w } if (r.feed) { const q = 1 - Math.exp(-DT * 14), t = v[0] * d[1] - v[1] * d[0], e = ((back ? -1.1 : .5) - t) * q; v[0] += d[1] * e; v[1] -= d[0] * e } }   // ลูกกลิ้งหมุนดึงลูกลอดใต้เข้าร่อง
      const g = !r.twin && rod(P, -.002, .5415 - DROP, .012); if (g) { P[0] += g[0] * g[2] + 1e-4; P[1] += g[1] * g[2]; const w = v[0] * g[0] + v[1] * g[1]; if (w < 0) { v[0] -= g[0] * w * 1.2; v[1] -= g[1] * w * 1.2 } v[0] += .8 * DT }
    }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) { const a = H[i], b = H[j], d = [b.L[0] - a.L[0], b.L[1] - a.L[1], b.L[2] - a.L[2]], L = hyp(...d) || 1e-6; if (L >= 2 * R) continue; const m = (2 * R - L) / 2, w = ((b.V[0] - a.V[0]) * d[0] + (b.V[1] - a.V[1]) * d[1] + (b.V[2] - a.V[2]) * d[2]) / L; for (let k = 0; k < 3; k++) { const e = d[k] / L; a.L[k] -= e * m; b.L[k] += e * m; if (w < 0) { const J = e * w * (w < -.4 ? .62 : .5); a.V[k] += J; b.V[k] -= J } } }
      for (const o of H) {
        const P = o.L, v = o.V; for (const e of B) { const d = P.map((x, i) => x - e.L[i]), L = hyp(...d) || 1e-6; if (L < 2 * R) for (let k = 0; k < 3; k++) P[k] += d[k] / L * (2 * R - L) }
        // ผนังตะกร้าสูงแค่ขอบ: ลูกที่กองพ้นขอบแล้วกลิ้งข้ามได้ ยกเว้นด้านหลังที่มีหอลิฟต์กับแผ่นข้างส่วนบนกั้น
        for (const [k, a, b] of [[0, HP.x0, HP.x1], [2, HP.z0, HP.z1]]) for (const [w, g] of [[a, 1], [b, -1]]) {
          const q = (P[k] - w) * g; if (q >= R) continue; const tall = k ? !r.twin && P[0] < .027 + R * .5 : g > 0; if (tall || P[1] < r.rim) { P[k] = w + g * R; if (v[k] * g < 0) v[k] *= -.25; continue }
          const dy = P[1] - r.rim, L = hyp(q, dy) || 1e-6; if (L >= R || (o.sp && q < 0)) continue; const nx = g * q / L, ny = dy / L, m = R - L; P[k] += nx * m; P[1] += ny * m; const e = v[k] * nx + v[1] * ny; if (e < 0) { v[k] -= nx * e; v[1] -= ny * e }
        }
        step(o); const [pen] = floor(P); if (pen > 0) P[1] += pen * nn;
      }
    }
    // พ้นแนวขอบไปแล้ว = ล้นตกข้างหุ่นเป็นลูกอิสระ
    for (const o of H) { const [f, y, l] = o.L, d = [f - HP.x1, HP.z0 - l, l - HP.z1], k = d.indexOf(Math.max(...d)); if (d[k] < .002) continue; const V = o.V; if (k === 0) V[0] = Math.max(V[0], .45); else V[2] = (k === 1 ? -1 : 1) * Math.max(Math.abs(V[2]), .45); const [x, z] = this.pt(M, f, l); r.load.splice(r.load.indexOf(o), 1); r.ammo = r.load.length; o.at = null; this.live(o, x, y, z, u.x + V[0] * c + V[2] * n, V[1], u.z - V[0] * n + V[2] * c, r.s); o.rob = null; this.say('spill', { r }) }
    if (!run) return; if (r.twin) { for (const n of [0, 1]) { if (K.some(o => o.ln === n)) continue; const f = laneF(r, { ln: n }); let b = null; for (const o of H) if (o.at === 'hop' && Math.abs(o.L[0] - f) < (o.L[2] > .055 ? .045 : .016) && o.L[2] > .040 && o.L[1] < .435 - DROP && (!b || o.L[2] > b.L[2])) b = o; if (b) { b.at = 'feed'; b.ln = n; b.W = FEED.map(q => [f, q[1], q[2]]); b.i = 0 } } return }
    let b = null; for (const o of H) if (o.at === 'hop' && o.L[0] < .012 && o.L[2] > (r.jamT > 1 ? -.09 : r.jamT > .5 ? 0 : .040) && o.L[1] < .435 - DROP && (!b || o.L[2] > b.L[2])) b = o; if (b) { b.at = 'feed'; b.W = FEED; b.i = 0 }
  }
  // ปลอกตะกร้าของหุ่นแบบ 2: ยืดขึ้นเองเมื่อลูกใกล้เต็มหรือจอดรอลูกใต้กล่องบนชั้น หดลงเมื่อลูกน้อยเพื่อลอดคานหอกลาง ถ้ามีคานอยู่เหนือตะกร้าจะไม่ยืด
  collar(r) {
    const [a, b] = TWIN.rim, H = r.load.filter(o => o.at === 'hop').reduce((m, o) => Math.max(m, o.L[1]), 0), box = Math.abs(Math.abs(r.x) - D.resX) < .3 && Math.abs(r.z) > 1.02; if (box || H > .500 || r.rimHi > this.t || (r.pf > .5 && H > 0)) r.rimTo = b; else if (H < .465) r.rimTo = a;
    const d = clamp((r.rimTo ?? a) - r.rim, -.35 * DT, .6 * DT); if (d > 0 && this.solid(r, [HOP2.z0 + MOD[0], HOP2.z1 + MOD[0], r.rim, r.rim + d + .004, MOD[1] - HOP2.x1, MOD[1] - HOP2.x0]) > 0) return; r.rim += d; r.b.shapeOffsets[17].y = r.rim - .06;
  }
  // หุ่นยิงคู่: ลูกบนสายพานสองแถวแยกกันเข้ารางซ้ายขวา รางไหนว่างลูกถัดไปเบี่ยงไปรางนั้น จึงพร้อมยิงเป็นคู่เสมอ
  pairUp(r, H, K) {
    const n = [0, 1].map(i => K.filter(o => o.ln === i).length), W = 2 * TWIN.half; for (const o of H.filter(o => o.L[0] < .0076 + W && o.L[1] < HOP.belt + D.ball + .012).sort((a, b) => b.L[2] - a.L[2])) { const i = n[0] === n[1] ? +(o.L[0] > TWIN.gun) : n[0] < n[1] ? 0 : 1; n[i]++; o.V[0] += (clamp((laneF(r, { ln: i }) - o.L[0]) * 12, -.5, .5) - o.V[0]) * (1 - Math.exp(-DT * 20)) }
  }
  // ลูกบอลที่ร่วงจากกล่องบนชั้น (หรือจากที่ไหนก็ตาม) ตกผ่านปากตะกร้าก็อยู่ในตะกร้าจริง ๆ ต่อเนื่องจากความเร็วเดิม
  catchTop(r) {
    const M = this.mod(r), tw = r.twin;
    for (const o of this.balls) {
      if (o.st !== 'live' || o.p.y < .482 || o.p.y > .717 || o.b.velocity.y > .3 || (o.by && o.t < .5)) continue; const [f, l] = this.loc(M, o.p.x, o.p.z), top = o.p.y < r.rim + .061 && f > -.020 && f < (tw ? .212 : .155) && l > (tw ? -.146 : -.172) && l < .100, well = !top && (tw ? o.p.y > .50 && o.p.y < .60 : o.p.y > .622) && f > (tw ? -.118 : -.165) && f <= -.020 && Math.abs(l - (tw ? .005 : 0)) < .105; if (!top && !well) continue;   // ปากตะกร้า หรือปากหอลิฟต์ที่เปิดด้านบน
      const v = o.b.velocity, u = r.b.velocity, c = Math.cos(M.h), n = Math.sin(M.h), x = v.x - u.x, z = v.z - u.z, y = o.p.y; o.q.copy(o.b.quaternion); this.dead(o, 'rob'); o.rob = r; o.at = top ? 'hop' : 'lift'; o.L = [f, y, l]; o.V = [x * c - z * n, v.y, x * n + z * c]; if (well) { o.W = r.twin ? [[Math.max(f, -.060), .505], ...LIFT2.slice(-2)] : [[Math.max(f, -.060), .638], [-.030, .638], [0, .632]]; o.i = 0 } r.load.push(o); r.ammo = r.load.length; this.say('suck', { r });
    }
  }
  // หลังขยับหุ่นแล้ว: ตำแหน่งลูกบอลในตัวหุ่นตามพิกัดหุ่นจริง
  carry(r) { if (r.mega && r.mega.pin) { const q = r.b.quaternion; r.x = r.b.position.x; r.z = r.b.position.z; r.h = 2 * Math.atan2(q.y, q.w); megaPins(this, r) } const { x, z, h } = this.mod(r, r.b.position.x, r.b.position.z), c = Math.cos(h), n = Math.sin(h); for (const o of r.load) o.p.set(x + o.L[0] * c + o.L[2] * n, o.L[1] + (r.y || 0), z - o.L[0] * n + o.L[2] * c) }
  // ใส่ลูกบอลลงตะกร้าโดยตรง (ใช้ทดสอบ)
  give(r, k) { if (r.mega) return megaGive(this, r, k); for (let i = 0; i < k; i++) { const o = this.ball('rob', r.x, .5, r.z); o.rob = r; o.at = 'hop'; o.L = [.05 + (i % 2) * .06, .47 + i * .05, r.twin ? -.09 + (i * .067) % .15 : -.13 + (i * .067) % .2]; o.V = [0, 0, 0]; r.load.push(o) } r.ammo = r.load.length }
  // ลูกกลิ้งใบพัดบนหมุนปัดของเข้าหาหุ่นจนตกลงพื้น
  // ผู้เล่น: ใบพัดหมุนตลอด แตะบล็อกเมื่อไรก็ปัดเข้าหาหุ่นทันที, บอต: หมุนเฉพาะตอนสั่งปัด
  // ใบพัดล่างหน้าหุ่นและล้อปากดูดข้างซ้าย (ตอนกดดูด) แตะกรวยที่ล้มอยู่: ใบยางกดขอบฐานลงและดึงเข้าหาหุ่น ฐานจึงพลิกลงพื้น กรวยลุกขึ้นตั้งเอง
  // แรงจากใบยางแต่ละชุด S = [แกน s, สูง y, รัศมี, ด้าน 0 หน้า/1 ซ้าย, ช่วงตามแกน a0..a1, ความเร็วผิวใบ] ต่อจุดบนผิวกรวย: ดันออกแบบนิ่ม ๆ และลากไปตามทางหมุน
  brush(r, it, P, S, kn, mu, cap, seen) {
    const c = Math.cos(r.h), n = Math.sin(r.h), u = r.b.velocity, w = r.b.angularVelocity.y, b = it.b, o = b.position, v = b.velocity, g = b.angularVelocity, J = [];
    for (const [i, p] of P.entries()) {
      const [f, l] = this.loc(r, p[0], p[2]); for (const q of S) {
        const [s0, y0, R, side, a0, a1, spd] = q, s = side ? -l : f, a = side ? f : l, ds = s - s0, dy = p[1] - y0, d = hyp(ds, dy) || 1e-6; if (d >= R || a < a0 || a > a1) continue; if (seen) seen(i, p, q);
        const ns = ds / d, ny = dy / d, x = p[0] - o.x, y = p[1] - o.y, z = p[2] - o.z, px = v.x + g.y * z - g.z * y - u.x - w * (p[2] - r.z), py = v.y + g.z * x - g.x * z, pz = v.z + g.x * y - g.y * x - u.z + w * (p[0] - r.x), vf = px * c - pz * n, vl = px * n + pz * c, vs = (side ? -vl : vf) - ny * spd, vy = py + ns * spd, va = side ? vf : vl;
        if (q[7]) {   // ที่ปัดบน: ใบอ่อนงอพาดข้ามยอดกรวยแล้วตวัดเข้าหาหุ่น จึงลากเข้าหาหุ่นเสมอ ไม่ผลักออก
          const F = Math.min(kn * (R - d), cap), D = clamp(-4 * ((side ? -vl : vf) + spd), -mu * F, mu * F), Y = Math.min(ny, 0) * F * .4, L = clamp(-3 * va, -.5 * F, .5 * F); J.push([D * c + L * n, Y, -D * n + L * c, x, y, z]); continue;
        }
        const vn = vs * ns + vy * ny, F = clamp(kn * (R - d) - .5 * vn, 0, cap), ts = vs - vn * ns, ty = vy - vn * ny, t = hyp(ts, ty, va) || 1e-6, m = Math.min(mu * F, cap * t) / t, fs = F * ns - m * ts, fa = -m * va, ff = side ? fa : fs, fl = side ? -fs : fa; J.push([ff * c + fl * n, F * ny - m * ty, -ff * n + fl * c, x, y, z]);
      }
    }
    return J;
  }
  shove(it, J) { if (J.length) it.b.wakeUp(); for (const [X, Y, Z, x, y, z] of J) it.b.applyImpulse(V(X * DT, Y * DT, Z * DT), V(x, y, z)) }
  // กล่องแทนกรวย: ฐาน แล้วตัวกรวยสามช่วงเรียวขึ้น
  coneBox(it, fine) { const A = quatAx(it.b.quaternion), p = it.b.position; return (fine ? CONE_FINE : CONE_BOX).map(([x, y, d]) => ({ c: [p.x + A[1][0] * d, p.y + A[1][1] * d, p.z + A[1][2] * d], h: [x, y, x], A })) }
  // ก้ามว่างที่ความสูง y แตะกรวยใบไหน: d = กดทับลึกเท่าไรตรงส่วน j (0 = ฐาน … 3 = ปลาย), base = นิ้วก้ามเกี่ยวขอบฐานอยู่
  onCone(r, y) {
    let S = null, best = null; for (const it of this.items) if (it.kind === 'cone' && (it.st === 'free' || it.st === 'fixed') && it.p.y < .5 && hyp(it.p.x - r.x, it.p.z - r.z) < .52) {
      if (!S) { const L = r.lift; r.lift = y; S = this.shell(r).filter(q => q.g === 1); r.lift = L } const c = Math.cos(r.h), n = Math.sin(r.h), T = v => [v[0] * c - v[2] * n, v[1], v[0] * n + v[2] * c], q = { it, j: 9, d: 0, base: false }, lie = it.b.quaternion.vmult(YAX).y < .93;
      this.coneBox(it, true).forEach((k, j) => { const K = { c: T([k.c[0] - r.b.position.x, k.c[1], k.c[2] - r.b.position.z]), h: j ? k.h : k.h.map(v => v + .004), A: k.A.map(T) }; for (const p of S) { let d = sink(K, p); if (!d) continue; if (!j) { q.base = true; d -= .004 } if (HN[1] > -.6) { if (!j || !lie || K.c[1] > p.c[1]) continue; d = p.h[1] + K.A.reduce((m, a, i) => m + Math.abs(a[1]) * K.h[i], 0) - p.c[1] + K.c[1]; if (d > (it.hk && it.hk.side === 3 ? .03 : .012)) continue } if (d > .0005 && d > q.d) { q.d = d; q.j = j } } });
      if ((q.d || q.base) && (!best || q.d > best.d)) best = q;
    } return best;
  }
  // ก้ามกดทับกรวย: รางยกเป็นเชือก กรวยดันก้ามให้ลอยขึ้นได้ ก้ามจึงไถบนผิวกรวยแทนที่จะจมลงไป
  press(r) {
    r.pr = null; if (!r.human || this.phase === 'auto' || r.held || r.rel || r.tow || r.let > 0) return; const q = this.onCone(r, r.lift); if (q && q.d > .002) { r.lift = Math.min(r.max, r.lift + Math.min(q.d - .0015, .007)); if (!(r.manualLift > 0 && r.want < r.lift)) r.want = Math.max(r.want, r.lift) }
    const p = this.onCone(r, r.lift - .004); if (p && (p.d || (p.base && p.it.hk && p.it.hk.side === 3)) && (p.it.hk || p.it.b.quaternion.vmult(YAX).y < .93)) r.pr = p;
  }
  // หุ่นตั้งกรวยที่ล้ม: ใบพัดล่างหน้าหุ่น ล้อปากดูดข้างซ้าย (ตอนกดดูด) หรือก้ามที่กดทับกรวยแล้วลากถอย: ขอบบนของฐานถูกดึงลง กรวยหมุนรอบขอบล่างที่ยันพื้นจนลุกขึ้นตั้ง
  tipUp(r) {
    if (!r.human || this.phase === 'auto' || r.tow) return; const c = Math.cos(r.h), n = Math.sin(r.h), u = r.b.velocity, w = r.b.angularVelocity.y, S = [], arm = this.armAt(r); if (!r.twin && r.intake && r.la < .9) S.push([...arm, ARM.R[0], 0, -.158, .134, .62 * r.tw[0]]); if ((r.suck || r.pass) && !r.twin) S.push([.2575, .128, .028, 1, BF - .105, BF + .105, MOUTH.U]);
    const on = r.pr, [gx, gz] = this.gp(r, armR(r)), mx = u.x + w * (gz - r.z), mz = u.z - w * (gx - r.x);
    for (const it of this.items) {
      if (it.kind !== 'cone' || it.st !== 'free' || it.p.y > .2 || hyp(it.p.x - r.x, it.p.z - r.z) > .62) continue; const K = it.hk && it.hk.r === r ? it.hk : null; it.hk = null; if (!S.length && !on && !K) continue;
      const b = it.b, o = b.position, v = b.velocity, g = b.angularVelocity, P = this.conePts(it), A = b.quaternion.vmult(YAX), h = hyp(A.x, A.z) || 1; let hook = null;
      const J = this.brush(r, it, P, S, 90, .8, 4, (i, p, q) => { const ox = q[3] ? -n : c, oz = q[3] ? -c : -n, e = (A.x * ox + A.z * oz) / h; if (i < 16 && p[1] > .045 && e > .55) hook = [ox, oz, q[3]] });
      // เกาะขอบฐานแล้ว ใบยางยาวและอ่อนจึงเกาะต่อจนฐานราบพื้น ตราบที่ใบพัดยังหมุนและฐานยังอยู่ใต้ใบ
      const drag = -(mx * A.x + mz * A.z) / h; if (K && K.side === 3 ? drag > -.05 && r.t3 > this.t - .1 && !r.held && !r.rel : on && on.it === it && on.base && A.y < .6 && drag > .04 && drag > .8 * hyp(mx, mz)) hook = [A.x / h, A.z / h, 3];
      else if (on && on.it === it && on.base && A.y < .6 && hyp(mx, mz) > .04) {   // นิ้วเกี่ยวขอบฐานแต่ลากเฉียง: ปลายกรวยปัดตามไปอยู่ข้างหลังทิศที่ลาก
        const s = hyp(mx, mz), k = (A.z * mx - A.x * mz) / h / s, [px, pz] = P.slice(0, 16).sort((a, b) => b[1] - a[1]).slice(0, 4).reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[2] / 4], [0, 0]), Q = new C.Quaternion(); Q.setFromAxisAngle(YAX, clamp(s * Math.sign(k || 1) * Math.max(.25, Math.abs(k)) / .07, -7, 7) * DT);
        const e = Q.vmult(V(o.x - px, 0, o.z - pz)); o.x = px + e.x + mx * DT; o.z = pz + e.z + mz * DT; Q.mult(b.quaternion, b.quaternion); b.quaternion.normalize(); g.set(0, 0, 0); v.set(0, 9.81 * DT, 0); b.wakeUp(); it.hk = null; continue;
      }
      else if (!hook && K && K.t > this.t - .7 && S.some(q => q[3] === K.side)) { const [ox, oz] = K.side ? [-n, -c] : [c, -n], near = Math.min(...P.slice(0, 16).map(p => (p[0] - r.x) * ox + (p[2] - r.z) * oz)); if (near < (K.side ? .30 : .37) && (A.x * ox + A.z * oz) / h > .3) hook = [ox, oz, K.side] }
      if (!hook || A.y > .985) { this.shove(it, J); continue } it.hk = { r, side: hook[2], t: K ? K.t : this.t }; if (hook[2] === 3) { r.flip = this.t; if (!K || drag > .02 || r.want < r.lift - .002) r.t3 = this.t } b.wakeUp();
      const [ox, oz, side] = hook, claw = side === 3, top = Math.max(...P.slice(0, 8).map(p => p[1])), W = (claw ? clamp(drag / Math.max(.05, top), A.y > .64 ? 3 : 0, 8) : Math.min(8, 1 + 12 * Math.acos(clamp(A.y, -1, 1)))) * DT, m = P.slice(0, 16).reduce((m, p) => p[1] < m[1] - 1e-4 ? p : m), Q = new C.Quaternion(); Q.setFromAxisAngle(V(-A.z / h, 0, A.x / h), W);
      // กรวยลุกอยู่หน้าใบพัด ไม่ซ้อนกับแกนที่ปัดหรือตัวหุ่น: ขอบฐานไถลออกไปข้างหน้าเท่าที่จำเป็น
      const S1 = p => (p[0] - r.x) * ox + (p[2] - r.z) * oz, need = claw ? 0 : side === 0 ? P.reduce((k, p) => p[1] > arm[1] - .045 && p[1] < arm[1] + .06 ? Math.max(k, arm[0] + .022 - S1(p)) : k, 0) : (side === 1 ? .216 : .165) - Math.min(...P.slice(0, 16).map(S1)), k = clamp(need, 0, .007), go = claw ? 0 : Math.max(0, u.x * ox + u.z * oz), a = 1 - Math.exp(-DT * 40), e = Q.vmult(V(o.x - m[0], o.y - m[1], o.z - m[2]));
      o.x = m[0] + e.x + k * ox; o.y = Math.max(m[1], .001) + e.y; o.z = m[2] + e.z + k * oz; Q.mult(b.quaternion, b.quaternion); b.quaternion.normalize(); g.set(0, 0, 0); v.x += (go * ox - v.x) * a; v.z += (go * oz - v.z) * a; v.y = 9.81 * DT;
    }
  }
  // พื้นเป็นของแข็งที่สุด: กรวยที่ตกแรงหรือถูกหุ่นกดจนจมพื้น ยกกลับมาแตะพื้นพอดีในจังหวะเดียวกัน และหยุดความเร็วขาลงตรงจุดที่แตะ (แรงดลที่จุดนั้น กรวยจึงยังพลิกต่อได้)
  ground() {
    let up = false; for (const it of this.items) {
      if (it.kind !== 'cone' || it.st !== 'free' || it.p.y > .125 || it.b.sleepState === 2) continue; const b = it.b, o = b.position; let m = null; for (const p of this.conePts(it)) if (!m || p[1] < m[1]) m = p; if (m[1] > -.0008) continue;
      const x = m[0] - o.x, y = m[1] - o.y, z = m[2] - o.z, g = b.angularVelocity, v = b.velocity.y + g.z * x - g.x * z; if (m[1] < -.003) up = true; o.y -= m[1] + .0003; it.p.y = o.y; b.aabbNeedsUpdate = true; if (v >= 0) continue;
      const I = b.invInertiaWorld.vmult(V(-z, 0, x)), k = b.invMass + I.z * x - I.x * z; b.applyImpulse(V(0, -v / k, 0), V(x, y, z));
    }
    return up;   // ยกขึ้นมาก: ดันกรวยออกข้างให้พ้นตัวหุ่นซ้ำในจังหวะเดียวกัน
  }
  // กันหุ่นกับกรวย/เสาทะลุกัน: กรวยที่ขยับได้ถูกดันออกจากหุ่น ส่วนเสา กรวยที่เสียบแล้ว และกรวยที่สวมเสาอยู่ ดันหุ่นออกแทน
  evict() {
    for (const r of this.robots) {
      if (r.off) continue; const b = r.b, B = b.position, c = Math.cos(r.h), n = Math.sin(r.h), T = v => [v[0] * c - v[2] * n, v[1], v[0] * n + v[2] * c]; let S = null, rx = 0, rz = 0;
      // ดันหุ่นออกจากของที่ขยับไม่ได้ ในแนวราบเท่านั้น (แนวดิ่งเป็นหน้าที่ของลิฟต์)
      const wall = (K, tol, skip) => { K.c[0] += -rx * c + rz * n; K.c[2] += -rx * n - rz * c; for (let i = 0; i < S.length; i++) { const q = S[i]; if (q.bl || (skip && skip(q, i))) continue; let d = sink(K, q) - tol; if (d <= 0) continue; if (Math.abs(HN[1]) > .5) { if (d < .005) continue; const ex = k => K.A.reduce((m, a, j) => m + Math.abs(a[k]) * K.h[j], 0), u = K.c[0] - q.c[0], v = K.c[2] - q.c[2], F = ex(0) + q.h[0] - Math.abs(u), L = ex(2) + q.h[2] - Math.abs(v); if (F < L) { HN[0] = Math.sign(u) || 1; HN[2] = 0; d = F } else { HN[0] = 0; HN[2] = Math.sign(v) || 1; d = L } HN[1] = 0 } const m = Math.min(d, .012), f = HN[0] * m, l = HN[2] * m; K.c[0] += f; K.c[2] += l; rx -= f * c + l * n; rz -= -f * n + l * c } }, box = (k, h) => ({ c: T([k.c[0] - B.x, k.c[1], k.c[2] - B.z]), h: h || k.h, A: k.A.map(T) });
      const X = Math.sign(B.x) * D.postX, Z = Math.sign(B.z) * D.postZ; if (hyp(X - B.x, Z - B.z) < .56) { S = this.shell(r); const P = { c: [X, D.postY / 2, Z], h: [.02, D.postY / 2, .02], A: I3 }; wall(box(P), .001); this.ease(r, P, S, box); for (const a of this.statics) if (a[1] - a[0] < .3 && a[5] - a[4] < .3 && hyp((a[0] + a[1]) / 2 - X, (a[4] + a[5]) / 2 - Z) < .3 && hyp((a[0] + a[1]) / 2 - X, (a[4] + a[5]) / 2 - Z) > .01) wall(box({ c: [(a[0] + a[1]) / 2, (a[2] + a[3]) / 2, (a[4] + a[5]) / 2], h: [(a[1] - a[0]) / 2, (a[3] - a[2]) / 2, (a[5] - a[4]) / 2], A: I3 }), .001, q => q.g !== 1) }
      for (const it of this.items) {
        if (it.kind !== 'cone' || !it.b || hyp(it.p.x - B.x, it.p.z - B.z) > .56) continue; const mine = r.held === it && !!it.ph; if (it.st !== 'free' && it.st !== 'fixed' && !mine) continue; if (r.rel === it || (it.hk && it.hk.r === r)) continue; S = S || this.shell(r);
        const o = it.b.position, near = this.postAt(o.x, o.z), pin = it.st === 'fixed' || (near && hyp(o.x - near[0], o.z - near[1]) < .034 && o.y < D.postY + .06 && o.y > .1), claw = (q, i) => q.g === 1 && (mine ? i !== 16 && i !== (r.twin ? 17 : 20) : !r.human && it.res === r); if (it.st === 'fixed' && !mine) { const e = this.lean(r, it, S, claw, rx, rz); rx += e[0]; rz += e[1]; continue } if (pin) { for (const k of this.coneBox(it)) wall(box(k), .002, mine ? q => q.g === 1 : claw); if (!mine) continue }
        const over = r.pr && r.pr.it === it; let mx = 0, my = 0, mz = 0; for (const [j, k] of this.coneBox(it).entries()) {
          const K = box({ c: [k.c[0] + mx, k.c[1] + my, k.c[2] + mz], A: k.A }, k.h); for (let i = 0; i < S.length; i++) { const q = S[i]; if (q.bl || claw(q, i) || (pin && q.g !== 1) || (mine && r.twin && !j && q.g === 1)) continue; const d = sink(K, q) - .003; if (d <= 0) continue; if (HN[1] < -.5) { if (q.g === 1 && !(r.let > 0)) continue; const u = K.c[0] - q.c[0], v = K.c[2] - q.c[2], s = Math.abs(u) - q.h[0] > Math.abs(v) - q.h[2]; HN[0] = s ? Math.sign(u) : 0; HN[1] = 0; HN[2] = s ? 0 : Math.sign(v) } if ((over && q.g === 1 && q.h[1] + K.A.reduce((m, a, i) => m + Math.abs(a[1]) * K.h[i], 0) - q.c[1] + K.c[1] < .016)) continue; const m = Math.min(d, .008), f = HN[0] * m, l = HN[2] * m; mx += f * c + l * n; my += Math.max(0, HN[1] * m); mz += -f * n + l * c; K.c[0] += f; K.c[2] += l }
        }
        const d = hyp(mx, my, mz); if (d < 1e-6) continue; const x = mx / d, y = my / d, z = mz / d, u = b.velocity, w = b.angularVelocity.y, v = it.b.velocity, a = (u.x + w * (o.z - B.z) - v.x) * x - v.y * y + (u.z - w * (o.x - B.x) - v.z) * z, e = Math.min(1, .008 / d); o.x += mx * e; o.y += my * e; o.z += mz * e; if (a > 0) { v.x += a * x; v.y += a * y; v.z += a * z } it.b.wakeUp(); it.b.aabbNeedsUpdate = true;
      }
      const d = hyp(rx, rz); if (d < 1e-6) continue; const e = Math.min(1, .012 / d), x = rx / d, z = rz / d, a = b.velocity.x * x + b.velocity.z * z; B.x += rx * e; B.z += rz * e; r.x = B.x; r.z = B.z; if (a < 0) { b.velocity.x -= a * x; b.velocity.z -= a * z } b.aabbNeedsUpdate = true;
    }
  }
  // เข้าหาเสา: ก้ามและโครงหุ่นให้ตัวได้เล็กน้อย หุ่นจึงชะลอในระยะสั้น ๆ ก่อนแตะ และไม่เด้งกลับเหมือนลูกยาง
  ease(r, P, S, box) {
    const u = r.b.velocity, v = r.v0 || [0, 0], m = v[0] * v[0] + v[1] * v[1], e = u.x * v[0] + u.z * v[1]; if (e < 0 && m > 4e-4) { u.x -= e * v[0] / m; u.z -= e * v[1] / m }
    const sp = hyp(u.x, u.z), t = sp / (2 * SOFT); if (sp < .15) return; const c = Math.cos(r.h), n = Math.sin(r.h), K = box({ c: [P.c[0] - u.x * t, P.c[1], P.c[2] - u.z * t], h: P.h, A: P.A });
    for (const q of S) { if (q.bl) continue; const d = sink(K, q); if (d <= 0 || Math.abs(HN[1]) > .5) continue; const x = HN[0] * c + HN[2] * n, z = -HN[0] * n + HN[2] * c, a = u.x * x + u.z * z, lim = .04 + Math.sqrt(2 * SOFT * Math.max(0, a * t - d)); if (a > lim) { u.x -= (a - lim) * x; u.z -= (a - lim) * z } }
  }
  // กรวยที่เสียบแล้วโดนหุ่นดัน: รูกว้างกว่าเสา กรวยจึงเลื่อนและเอียงตามก่อนจนขอบรูชนเสา หุ่นชะลอตามระยะโยกที่เหลือ แล้วค่อยหยุด
  lean(r, it, S, skip, ox, oz) {
    const b = it.b, o = b.position, B = r.b.position, c = Math.cos(r.h), n = Math.sin(r.h), T = v => [v[0] * c - v[2] * n, v[1], v[0] * n + v[2] * c], X = Math.sign(o.x) * D.postX, Z = Math.sign(o.z) * D.postZ, idx = Math.round((it.st === 'fixed' ? it.p.y : o.y) / .172 - .74), y0 = .045 + Math.max(0, idx) * .172, p0 = [o.x, o.z], q0 = b.quaternion.clone();
    const deep = tol => { let D = 0, m = null; for (const k of this.coneBox(it)) { const K = { c: T([k.c[0] - B.x - ox, k.c[1], k.c[2] - B.z - oz]), h: k.h, A: k.A.map(T) }; for (let i = 0; i < S.length; i++) { const q = S[i]; if (skip(q, i)) continue; let d = sink(K, q) - tol; if (d <= 0) continue; let f = HN[0], l = HN[2]; if (Math.abs(HN[1]) > .5) { if (d < .004) continue; const ex = k => K.A.reduce((m, a, j) => m + Math.abs(a[k]) * K.h[j], 0), u = K.c[0] - q.c[0], v = K.c[2] - q.c[2], F = ex(0) + q.h[0] - Math.abs(u), L = ex(2) + q.h[2] - Math.abs(v); if (F < L) { f = Math.sign(u) || 1; l = 0; d = F } else { f = 0; l = Math.sign(v) || 1; d = L } if (d <= D) continue } else { if (d <= D) continue; const e = hyp(f, l); f /= e; l /= e } D = d; m = [f * c + l * n, -f * n + l * c, k.c[1] - o.y] } } return m && [D, ...m] };
    // ดันที่ความสูง h จากกลางกรวย: แบ่งเป็นเลื่อนกับเอียงตามน้ำหนักที่กระจายอยู่
    const nudge = (h, x, z) => { const k = 1 + h * h / .0032, a = h / .0032 / k, w = hyp(x, z) * Math.abs(a); o.x += x / k; o.z += z / k; if (w > 1e-6) { const Q = new C.Quaternion(); Q.setFromAxisAngle(V(z * a / w, 0, -x * a / w), w); Q.mult(b.quaternion, b.quaternion); b.quaternion.normalize() } };
    const axis = () => b.quaternion.vmult(YAX), off = d => { const A = axis(); return [o.x + A.x * d - X, o.z + A.z * d - Z] }, post = () => { for (const [d, L] of SEAT) { const [x, z] = off(d), e = hyp(x, z); if (e > L) nudge(axis().y * d, -x * (1 - L / e), -z * (1 - L / e)) } };
    let hit = deep(0); if (!hit) return [0, 0]; for (const i of this.items) if (i.kind === 'cone' && i.st === 'fixed' && i.post === it.post && it.st === 'fixed') this.loose(i);
    let N = [hit[1], hit[2]], hh = hit[3]; for (let k = 0; k < 6 && hit; k++) { const d = Math.min(hit[0], .012); N = [hit[1], hit[2]]; hh = hit[3]; nudge(hh, N[0] * d, N[1] * d); post(); post(); hit = deep(.0005) }
    const A = quatAx(b.quaternion), low = o.y - .085 * A[1][1] - .06 * (Math.abs(A[0][1]) + Math.abs(A[2][1])); if (low < y0) o.y += Math.min(.004, y0 - low);
    // ความเร็วกรวยตามที่ถูกดันจริง
    const mv = [(o.x - p0[0]) / DT, (o.z - p0[1]) / DT], v = b.velocity, w = b.angularVelocity, Q = b.quaternion.mult(q0.conjugate()), g = (Q.w < 0 ? -2 : 2) / DT, s = Math.min(1, 1.4 / (hyp(...mv) || 1)); v.x += (mv[0] * s - v.x) * .5; v.z += (mv[1] * s - v.z) * .5; w.x += (clamp(Q.x * g, -9, 9) - w.x) * .5; w.z += (clamp(Q.z * g, -9, 9) - w.z) * .5; b.wakeUp(); b.aabbNeedsUpdate = true; it.p.copy(o);
    // ระยะโยกที่เหลือ s0 กับเนื้อกรวยที่ยุบได้ PAD: หุ่นเบรกให้หยุดพอดีในระยะนั้น
    const over = hit ? hit[0] : 0, [x, z] = off(hh > .02 ? SEAT[1][0] : SEAT[0][0]), L = hh > .02 ? SEAT[1][1] : SEAT[0][1], en = x * N[0] + z * N[1], s0 = Math.max(0, -en + Math.sqrt(Math.max(0, en * en - x * x - z * z + L * L))), room = Math.max(0, s0 + PAD - over), u = r.b.velocity, vn = u.x * N[0] + u.z * N[1], lim = Math.sqrt(2 * SOFT * room); const cut = vn > lim ? vn - lim : vn < 0 && r.v0 && r.v0[0] * N[0] + r.v0[1] * N[1] > .02 ? vn : 0; u.x -= cut * N[0]; u.z -= cut * N[1]; const W = r.b.angularVelocity, wr = W.y * ((o.z - B.z) * N[0] - (o.x - B.x) * N[1]); if (wr > lim) W.y *= lim / wr;   // หมุนตัวกวาดใส่กรวยก็โดนต้านเหมือนกัน
   
    const e = Math.min(.012, Math.max(0, over - PAD)); return [-N[0] * e, -N[1] * e];
  }
  // ปลดกรวยที่นิ่งอยู่บนเสาให้โยกได้ พอนิ่งแล้วค่อยกลับไปอยู่กับที่ (tick)
  loose(it) { it.wob = this.t; const b = it.b; if (b.type === C.Body.DYNAMIC) return; b.type = C.Body.DYNAMIC; b.mass = .15; b.updateMassProperties(); for (const s of b.shapes) s.collisionFilterMask = s.collisionFilterGroup === G.PROP ? G.PROP : ~(G.GRIP | G.ROB); b.material = this.mP; b.velocity.setZero(); b.angularVelocity.setZero(); b.wakeUp() }
  settle(it) { const b = it.b, v = b.velocity, w = b.angularVelocity, k = 1 - 3 * DT; w.x *= k; w.y *= 1 - 10 * DT; w.z *= k; if (this.t - it.wob > .35 && (b.sleepState === 2 || (hyp(v.x, v.y, v.z) < .03 && hyp(w.x, w.y, w.z) < .3))) this.stay(it, true) }
  // ผิวหุ่นที่ชนกรวยได้: แขนปัด แกนใบพัด ก้าม ขาหนีบ และล้อ ตามรูปทรงที่วาดจริง (เปิดเฉพาะตอนมีกรวยอยู่ใกล้)
  coat(r) {
    const b = r.b, near = this.items.some(i => i.kind === 'cone' && i.st === 'free' && hyp(i.p.x - r.x, i.p.z - r.z) < .7); if (!near && !r.coated) return; r.coated = near; const pick = !r.human && this.items.some(i => i.kind === 'cone' && i.st === 'free' && i.res === r && i.p.y < .2 && hyp(i.p.x - r.x, i.p.z - r.z) < .6), S = near ? this.shell(r) : [];
    r.cs.forEach((k, i) => { if (!k) return; const q = S[i], hide = !q || (i > 15 && i < 21 && (r.held || r.rel || r.let > 0)); b.shapes[k].collisionFilterMask = hide ? 0 : G.CONE; if (hide || ((r.pr || pick) && q.g === 1)) { b.shapes[k].collisionFilterMask = 0; return } b.shapeOffsets[k].set(...q.c); if (q.rz != null) b.shapeOrientations[k].setFromAxisAngle(ZAX, q.rz); if (q.ry != null) b.shapeOrientations[k].setFromAxisAngle(YAX, q.ry) }); b.aabbNeedsUpdate = true;
  }
  sweepTick(r) {
    this.tipUp(r); if (r.twin && r.human && r.suck && !r.tow && !r.held && !(r.trig > 0) && !(r.aiming > 0) && this.phase !== 'auto' && r.bay.length < BAY2 && this.items.some(i => i.kind !== 'cone' && this.sweepable(r, i) && this.reach(r, i))) r.sweep = Math.max(r.sweep, .15);   // หุ่นแบบ 2: กดดูดตอนจอดหน้าโต๊ะหรือตะกร้า หัวดูดกดลงดึงบล็อกเข้าตัวให้เลย
    // ที่ปัดล่างหมุนตวัดเข้าหาหุ่น: ใบยางที่กดอยู่บนบล็อกดึงบล็อกให้ชิดหน้าหุ่นและพาไปด้วยกัน แรงมีเพดาน ออกตัวแรงไปก็หลุดได้
    // (cannon คิดแรงเสียดทานพื้นซ้ำทุกมุมสัมผัสจนฝืดเกินจริง 4 เท่า ก้อนที่ถูกกดอยู่จึงใช้ผิวลื่นแล้วหักแรงเสียดทานจริงเองในเพดานแรง)
    for (const it of this.items) if (it.lo && it.lo < this.t) { it.lo = 0; if (it.b) it.b.material = this.mP }
    if (r.la < 1 && !r.twin && !r.tow && (r.drag || r.sweep > 0)) for (const it of this.items) {
      if (it.st !== 'free' || (it.kind !== 'bonus' && it.kind !== 'letter') || it.p.y > .1) continue; const [f, l] = this.loc(r, it.p.x, it.p.z); if (f < .12 || f > .40 || l < -.20 || l > .18) continue; const [d, nx, ny] = this.roller(r, it); if (d > ARM.R[0] + .004) continue;
      const b = it.b, v = b.velocity, u = r.b.velocity, w = r.b.angularVelocity.y, C = Math.cos(r.h), N = Math.sin(r.h), dx = it.p.x - r.x, dz = it.p.z - r.z, ex = u.x + w * dz - v.x, ez = u.z - w * dx - v.z, ef = ex * C - ez * N - .6 * r.tw[0] * Math.max(.4, -ny), el = ex * N + ez * C, af = clamp(ef * 60, -10, 10) * DT, al = clamp(el * 90, -8, 8) * DT, g = b.angularVelocity; it.lo = this.t + .05; b.material = this.mL; b.wakeUp(); v.x += af * C + al * N; v.z += -af * N + al * C; v.y -= 8 * DT; g.x *= .8; g.z *= .8; g.y += clamp((w - g.y) * 60, -60, 60) * DT;
    }
    if (r.sweep > 0) r.sweep -= DT; if (r.tow || !(r.sweep > 0 || (r.human && r.intake))) return; const c = Math.cos(r.h), n = Math.sin(r.h);
    for (const it of this.items) {
      if (!this.sweepable(r, it)) continue; if (it.kind === 'cone') { if (hyp(it.p.x - r.x, it.p.z - r.z) < .5) this.shove(it, this.brush(r, it, this.conePts(it), [r.twin ? [HEAD.f, r.ua, HEAD.R + .01, 0, ...HEAD.L, .6 * r.tw[1], true] : [ARM.up.f, r.ua, ARM.R[1] + .01, 0, -.225, .181, .6 * r.tw[1], true]], ...(r.human && this.phase !== 'auto' ? GRAB : [30, 1, 1]))); continue } const N = this.touch(r, it); if (!N || N[1] > -.25) continue; if (r.twin && r.tw[1] > .2 && this.dropIn(r, it)) continue; if (it.st === 'fort') { const { x, y, z } = it.p; this.free(it, x, y + .001, z, it.yaw) }
      const b = it.b, v = b.velocity, u = r.b.velocity, [f, l] = this.loc(r, it.p.x, it.p.z), T = r.twin && r.bay.length < BAY2 && (it.kind === 'bonus' || it.own === r.s), go = (T ? f > .235 ? .75 : .5 : f > .225 ? .8 : .1) * -N[1] * Math.min(1, 2 * r.tw[1]); b.wakeUp(); if (!(it.sw > this.t)) { v.y = r.twin ? .42 : .45 } it.sw = this.t + .4;
      const q = 1 - Math.exp(-DT * 22), tx = u.x - go * c, tz = u.z + go * n; v.x += (tx - v.x) * q; v.z += (tz - v.z) * q; if (T && f < .30) { const k = TWIN.lane - l, e = (clamp(k * 6, -.35, .35) - (v.x - u.x) * n - (v.z - u.z) * c) * q; if (Math.abs(k) < .11) { v.x += e * n; v.z += e * c } }   // แผ่นประคองปากช่องพาบล็อกเข้าแนวช่อง
      // ใบแข็ง: บล็อกที่กระดกขึ้นมาอัดใบลึกถูกใบดันกลับลงไป
      const e = (r.twin ? HEAD.R : ARM.R[1] * r.upR) - .008 - N[2]; if (e > 0) { const X = N[0] * c, Z = -N[0] * n, w = Math.min(e * 18, .5) - ((v.x - u.x) * X + v.y * N[1] + (v.z - u.z) * Z); if (w > 0) { v.x += w * X; v.y += w * N[1]; v.z += w * Z } b.angularVelocity.scale(.9, b.angularVelocity) }
    }
  }
  rodUsed(s, t) { return this.items.some(i => i.kind === 'flag' && i.own === s && i.t === t) }
  cones(s, t) { return this.items.filter(i => i.kind === 'cone' && i.st !== 'gone' && i.post === s * 10 + t).length }
  // เปลือกหุ่นที่บล็อกห้ามผ่าน (พิกัดหุ่น [หน้า0, หน้า1, สูง0, สูง1, ขวา0, ขวา1]) ตามชิ้นส่วนที่วาดจริง: กลุ่ม 0 ติดตัวถัง, 1 ขยับตามก้าม, 2 แขนบน, 3 แขนล่าง
  shell(r) {
    if (r.mega) return megaShell(r);
    if (r.twin) return this.shell2(r);
    const o = [], a = (g, f0, f1, h0, h1, l0, l1, A = I3) => o.push({ g, c: [(f0 + f1) / 2, (h0 + h1) / 2, (l0 + l1) / 2], h: [(f1 - f0) / 2, (h1 - h0) / 2, (l1 - l0) / 2], A }), y = r.lift, u = r.ua;
    a(0, -.162, .160, .004, .332, -.211, .211); a(0, -.162, -.038, .332, .66, -.137, .107); a(0, -.036, .159, .332, .53, -.179, .109); a(0, -.06, .06, .352, .49, .107, .190); a(0, .054, .078, .037, .533, -.211, -.201);
    for (const e of [-1, 1]) for (const f of [-.128, .120]) { const w = .031; a(0, f - w, f + w, .001, 2 * w, e * .1885 - .023, e * .1885 + .023) }
    { a(0, -.161, -.123, .085, .121, -.278, -.2); a(0, -.160, -.128, .107, .134, -.274, -.241) }
    a(1, .013, .093, y + .070, y + .136, -.235, -.2); a(1, .013, .045, y - .007, y + .072, -.233, -.2); a(1, .044, .088, y - .013, y + .028, -.215, -.2); a(1, .018, .242, y - .004, y + .019, -.223, -.2); a(1, .242, .252, y - .013, y + .055, -.234, -.2);
    const wide = r.rel ? (r.gw || .06) + .006 : .077, p = wide + ((r.gw || .06) - wide) * r.close, j = armF(r) - p, k = armF(r) + p;
    a(1, j - .006, j, y - .050, y + .050, -.281, -.21); a(1, j - .041, j - .006, y + .026, y + .050, -.281, -.21); a(1, j - .062, j - .016, y + .029, y + .076, -.271, -.249); a(1, j - .071, j - .032, y + .008, y + .025, -.279, -.240); a(1, k, k + .006, y - .050, y + .050, -.281, -.21);
    this.arms2(r, a, y, u); return this.lowShell(r, o);
  }
  // เปลือกของหุ่นแบบ 2: m = กล่องในพิกัดชุดบน (หอข้างขวา ตะกร้า ชุดยิงสองท่อนเพราะใต้รางเชิดขึ้นไปทางหน้า)
  shell2(r) {
    const o = [], a = (g, f0, f1, h0, h1, l0, l1, x) => o.push({ g, x, c: [(f0 + f1) / 2, (h0 + h1) / 2, (l0 + l1) / 2], h: [(f1 - f0) / 2, (h1 - h0) / 2, (l1 - l0) / 2], A: I3 }), m = (a0, a1, h0, h1, b0, b1, x) => a(0, b0 + MOD[0], b1 + MOD[0], h0, h1, MOD[1] - a1, MOD[1] - a0, x), W = TWIN, G2 = W.gun;
    a(0, -.167, W.back, .004, .345, ...W.body); a(0, -W.well[0], W.well[0], W.well[4], W.top, W.wall[1][0] + .004, W.well[1]); m(-.036, .137, .338, r.rim - .005, -.1525, .109); m(G2 - .0965, G2 + .0965, .3595, .530, .109, .137); a(0, W.post[1] - .008, W.post[1] + .008, .085, .533, W.pl - .004, W.pl + .004);
    for (const [f, l] of FEET) a(0, f - .029, f + .029, .001, .058, l - .0165, l + .0155);
    a(0, W.back, W.lip, .040, .063, W.body[0], W.wall[1][0], 1); m(G2 - .0965, G2 + .0965, .370, .530, .137, .172, 1); this.claw2(r, a, o); this.arms2(r, a, r.lift, r.ua); return this.lowShell(r, o);
  }
  // ก้ามของหุ่นแบบ 2: คานบางพาดระหว่างสองเสา ขาหนีบสองแผ่นหมุนพับไปทางท้ายแนบคานได้ (ลำดับชิ้นเท่ากับแบบ 1: 5 ชิ้นของคาน แล้ว 5 ชิ้นของขาหนีบ)
  claw2(r, a, o) {
    const y = r.lift, P = TWIN.post, w = r.rel ? (r.gw || .06) + .006 : .077, p = w + ((r.gw || .06) - w) * r.close;
    a(1, P[0] - .010, P[1] + .019, y - .004, y + .019, -.136, -.129); for (const f of P) a(1, f - .016, f + .016, y - .010, y + .050, -.136, -.1195); a(1, .020, .075, y + .019, y + .058, -.136, -.121); a(1, P[1] - .008, P[1] + .010, y - .012, y + .026, -.136, -.121);
    const g = (f, s0, s1, h, y0, y1, t) => { const s = (s0 + s1) / 2, C = Math.cos(t), N = Math.sin(t); o.push({ g: 1, t: 1, ry: t, c: [f - N * s, y + (y0 + y1) / 2, TWIN.hinge - C * s], h: [h, (y1 - y0) / 2, (s1 - s0) / 2], A: [[C, 0, -N], [0, 1, 0], [N, 0, C]] }) }, sw = -PI / 2 * r.rk.sw;
    for (const e of [-1, 1]) { const h = e > 0 ? .003 : CONE.t / 2; g(armF(r) + e * (p + h), .008, TWIN.fing, h, -.050, .050, e > 0 ? sw : 0) } for (const e of [-1, 1]) g(armF(r) + e * (p + .003), -.003, .010, .004, -.030, .030, e > 0 ? sw : 0); a(1, armF(r) - .012, armF(r) + .012, y + .019, y + .046, -.136, -.124);
  }
  arms2(r, a, y, u) {
    if (r.twin) { const [p, q] = HEAD.L; a(2, HEAD.b - .018, HEAD.f + .018, u - .020, u + .020, p + .006, q - .006); a(2, .126, .312, u - .009, u + .015, p, p + .004); a(2, .176, .312, u - .009, u + .015, q - .004, q); a(2, .176, .187, u - .009, u + .015, q, .105); a(2, .126, .187, u - .009, u + .025, .101, .131); a(2, .1325, .138, u - .009, u + .025, -.128, p); return }   // หัวดูด: สายพานสองเส้นระหว่างแผ่นข้าง แขนซ้ายขวาเกาะรางตั้ง
    a(2, .257, .293, u - .018, u + .018, -.225, .181); a(2, .223, .306, u - .011, u + .037, .140, .160); a(2, .223, .306, u - .011, u + .037, -.210, -.190); a(2, .126, .256, u + .004, u + .044, .146, .176); a(2, .126, .256, u + .004, u + .044, -.204, -.172); a(2, .176, .187, u + .012, u + .036, -.19, .14);
  }
  lowShell(r, o) {
    if (r.twin) {   // ผนังข้างช่องดูดบล็อก แผ่นเอียงประคองเข้ากลางช่อง (บานออกเฉพาะปากช่อง) เสาก้ามต้นหลัง ท่อนสองของสองเสา และลูกกลิ้งที่ปัดข้างขวา
      const W = TWIN, S = W.side, x = (f0, f1, h0, h1, l0, l1) => o.push({ g: 0, x: 1, c: [(f0 + f1) / 2, (h0 + h1) / 2, (l0 + l1) / 2], h: [(f1 - f0) / 2, (h1 - h0) / 2, (l1 - l0) / 2], A: I3 });
      for (const [i, e] of [[0, -1], [1, 1]]) { const [w0, w1] = W.wall[i].map(Math.abs), E = Math.abs(W.body[i]), s = (a, b) => e > 0 ? [a, b] : [-b, -a]; x(W.back, W.lip, .063, .100, ...s(w0, E)); x(W.back, W.flare, .100, .345, ...s(w0, E - .005)); x(W.flare, W.lip, .160, .345, ...s(w1, E - .005)); x(W.lip, W.nose, .100, .250, ...s(w1 + (e > 0 ? .004 : 0), w1 + .019)); const t = Math.atan2(.06, w1 - w0), C = Math.cos(t), N = Math.sin(t) * e, q = .006; o.push({ g: 0, x: 1, rx: -e * t, c: [(W.flare + W.lip) / 2, .130 - q * C, e * ((w0 + w1) / 2 + q * Math.sin(t))], h: [(W.lip - W.flare) / 2, q, .036], A: [[1, 0, 0], [0, C, -N], [0, N, C]] }) }
      x(-W.well[0], W.well[0], W.well[2], W.well[3], W.body[1], W.well[1] - S.give); const s = this.rise(r, r.lift); o.push({ g: 0, c: [W.post[0], .309, W.pl], h: [.008, .224, .004], A: I3 }); for (const f of W.post) o.push({ g: 0, c: [f, s - .245, W.pl], h: [.008, .245, .004], A: I3 });
      for (const K of r.sd) for (const [q, y] of [this.sideAt(K), this.rollAt(K)]) o.push({ g: 3, K, bl: 1, sl: 1, c: [(S.f[0] + S.f[1]) / 2, y, K.e * q], h: [(S.f[1] - S.f[0]) / 2, .018, .018], A: I3 }); { const [F, H, L] = RACK.fold; o.push({ g: 0, c: [(F[0] + F[1]) / 2, (H[0] + H[1]) / 2, (L[0] + L[1]) / 2], h: [(F[1] - F[0]) / 2, (H[1] - H[0]) / 2, (L[1] - L[0]) / 2], A: I3 }) }
      { const H = r.hd, T = TOP, y = this.topY(r, r.lift), b = (f0, f1, l0, l1) => o.push({ g: 0, c: [(f0 + f1) / 2, y, (l0 + l1) / 2], h: [(f1 - f0) / 2, T.half, (l1 - l0) / 2], A: I3 }), p = H.op, k = armF(r); b(W.post[0] - .014, W.post[1] + .014, H.u > 0 ? -.1420 : -.1455, -.1291); if (H.u > 0) { b(k - p - .014, k - p, -W.side.wide, -.1420); b(k + p, k + p + .013, -W.side.wide, -.1420) } else for (const q of [0, 1]) b(W.post[0] - .014, W.post[1] + .014, -.1455, -.1291) } return o;
    }
    if (r.la < 1.35) { const c = Math.cos(r.la), n = Math.sin(r.la), lo = ARM.low, A = [[c, n, 0], [-n, c, 0], [0, 0, 1]], b = (t0, t1, w, l0, l1) => { const t = (t0 + t1) / 2; o.push({ g: 3, rz: r.la, c: [lo[0] + t * c, lo[1] + t * n, (l0 + l1) / 2], h: [(t1 - t0) / 2, w, (l1 - l0) / 2], A, bl: w > .015 }) }; b(.05, .189, .011, -.147, -.131); b(.05, .189, .011, .112, .119); b(.103, .125, .004, -.131, .112); b(lo[2] - .018, lo[2] + .018, .018, -.16, .137) }
    return o;
  }
  // กันบล็อกทะลุทุกอย่าง: หลังฟิสิกส์แต่ละก้าว หาทุกคู่ที่ยังจมกันแล้วดันออก รอบแรก ๆ บล็อกเป็นฝ่ายหลบ ถ้าโดนหนีบจนหลบไม่ได้ (พิงกำแพง/ป้อม/แถวบล็อก) หุ่นหรือแขนเป็นฝ่ายถอย
  // ผิวหุ่นสำหรับลูกบอล: ช่องหน้ากลางหุ่นเปิดให้ลูกเข้า ใบยางของที่ปัดไม่นับ (ใบพัดลากลูกเอง) thin = ชิ้นส่วนด้านหน้าที่ลูกซึ่งกำลังถูกปัดเข้าต้องลอดผ่าน
  shellB(r) {
    if (r.mega) return megaShellB(r);
    const o = this.shell(r).slice(1).filter(s => !(s.g === 2 && s.c[0] === .275) && !s.bl && !s.x), a = (f0, f1, h0, h1, l0, l1) => o.push({ g: 0, c: [(f0 + f1) / 2, (h0 + h1) / 2, (l0 + l1) / 2], h: [(f1 - f0) / 2, (h1 - h0) / 2, (l1 - l0) / 2], A: I3 });
    if (r.twin) {   // ช่องลูกบอลอยู่ข้างขวา ระหว่างล้อหน้ากับล้อหลัง ขึ้นไปถึงปากหอ
      const m = (a0, a1, h0, h1, b0, b1) => a(b0 + MOD[0], b1 + MOD[0], h0, h1, MOD[1] - a1, MOD[1] - a0); const W = TWIN, w = W.wall[1][0] + .004; a(-.162, .162, .004, .332, W.body[0], w); a(W.well[0], .160, .004, .345, w, W.body[1]); a(-.163, -W.well[0], .004, .345, w, W.body[1]); for (const i of [2, 4]) a(-W.well[0], W.well[0], W.well[i] + .008, W.well[i + 1], W.well[1] - .030, W.well[1]); m(TWIN.gun - .0965, TWIN.gun + .0965, .3595, .530, .109, .172); return o;
    }
    a(-.162, .110, .004, .332, -.211, .211); for (const e of [-1, 1]) a(.110, .162, .004, .332, e * .1585 - .0525, e * .1585 + .0525); a(-.160, .035, .332, .669, .103, .109); a(-.040, .035, .332, .669, -.181, -.175);
    a(.136, .160, .332, .533, .159, .170); a(.116, .167, .485, .533, .106, .170); a(.158, .166, .503, .531, -.177, .107); a(.152, .160, .087, .112, -.105, .105); return o;   // เสามุมขวาหน้า ขอบปากตะกร้า และคานเหนือช่องดูดล่าง
  }
  // กันลูกบอลทะลุ: หลังคิดฟิสิกส์ทุกจังหวะ ดันลูกที่จมเกิน 2 มม. ออกจากหุ่น โครงสนาม ป้อม และพื้น ลูกที่ถูกหุ่นอัดกับกำแพงจะปลิ้นออกด้านข้าง ถ้ายังออกไม่ได้หุ่นต้องหยุด
  unsinkBalls() {
    const R = D.ball, S0 = .002, N = [0, 0, 0], RB = this.robots; for (const r of RB) { r.x = r.b.position.x; r.z = r.b.position.z; r.sb = null }
    const deep = (x, y, z, K) => {
      const d = [x - K.c[0], y - K.c[1], z - K.c[2]], q = [0, 0, 0]; let o = 0, m = 9, mi = 0, ms = 1; for (let i = 0; i < 3; i++) { const A = K.A[i], u = d[0] * A[0] + d[1] * A[1] + d[2] * A[2], e = Math.abs(u) - K.h[i]; if (e >= R) return 0; if (e > 0) { q[i] = Math.sign(u) * e; o += e * e } else if (-e < m) { m = -e; mi = i; ms = Math.sign(u) || 1 } }
      if (o >= R * R) return 0; if (o > 1e-12) { const L = Math.sqrt(o); for (let k = 0; k < 3; k++) N[k] = (K.A[0][k] * q[0] + K.A[1][k] * q[1] + K.A[2][k] * q[2]) / L; return R - L } for (let k = 0; k < 3; k++) N[k] = K.A[mi][k] * ms; return R + m;
    };
    for (const b of this.balls) {
      if (b.st !== 'live' && b.st !== 'in') continue; const B = b.b, p = B.position, v = B.velocity, near = b.st === 'live' && p.y < .75 ? RB.filter(r => Math.abs(r.x - p.x) < .48 && Math.abs(r.z - p.z) < .48) : []; if (B.sleepState === 2 && !near.length) continue;
      const x0 = p.x, y0 = p.y, z0 = p.z, F = b.st === 'in' ? [b.fort] : [-1, 1].map(s => this.fort[s]).filter(f => Math.abs(f.x - p.x) < .56 && Math.abs(f.z - p.z) < .56 && p.y < .72), S = this.statics.filter(a => p.x + .06 > a[0] && p.x - .06 < a[1] && p.y + .06 > a[2] && p.y - .06 < a[3] && p.z + .06 > a[4] && p.z - .06 < a[5]);
      if (!near.length && !F.length && !S.length && p.y > R - S0) continue; let wall = null, by = null, left = 0; const pl = b.pl > this.t - .05, move = d => { p.x += N[0] * d; p.y += N[1] * d; p.z += N[2] * d };
      // ลูกที่เพิ่งยิงออก: หุ่นคันที่ยิงยังไม่นับจนกว่าลูกจะพ้นตัวหุ่นครั้งแรก หลังจากนั้นเด้งกลับมาก็ชนตามปกติ
      if (b.by && !b.clr && near.length) { const i = near.findIndex(r => r.s === b.by && r === b.gun); if (i < 0) b.clr = 1; else { const r = near[i], c = Math.cos(r.h), n = Math.sin(r.h), dx = p.x - r.x, dz = p.z - r.z; r.sb = r.sb || this.shellB(r); if (b.t < .3 && r.sb.some(s => deep(dx * c - dz * n, p.y, dx * n + dz * c, s) > 0)) near.splice(i, 1); else b.clr = 1 } }
      for (let k = 0; k < 6; k++) {
        let w = 0; left = 0; for (const r of near) {
          const c = Math.cos(r.h), n = Math.sin(r.h); r.sb = r.sb || this.shellB(r); for (const s of r.sb) {
            if (pl && s.g > 1) continue; const dx = p.x - r.x, dz = p.z - r.z, d = deep(dx * c - dz * n, p.y, dx * n + dz * c, s); if (d <= S0) continue; const f = N[0], l = N[2]; N[0] = f * c + l * n; N[2] = -f * n + l * c; w = Math.max(w, d); move(d - S0); by = r;
            const q = (v.x - r.b.velocity.x) * N[0] + v.y * N[1] + (v.z - r.b.velocity.z) * N[2]; if (q < 0) { const e = q < -.6 ? 1.3 : 1; v.x -= q * e * N[0]; v.y -= q * e * N[1]; v.z -= q * e * N[2] }
          }
          for (const o of r.load) { const x = p.x - o.p.x, y = p.y - o.p.y, z = p.z - o.p.z, L = hyp(x, y, z); if (L > 2 * R - .004 || L < 1e-6) continue; N[0] = x / L; N[1] = y / L; N[2] = z / L; move(Math.min(.012, 2 * R - .004 - L)) }
        }
        for (const f of F) { const c = Math.cos(f.yaw), n = Math.sin(f.yaw), dx = p.x - f.x, dz = p.z - f.z; for (const [hx, hy, hz, u, y, g] of FORT) { const d = deep(dx * c - dz * n, p.y, dx * n + dz * c, { c: [u, y, g], h: [hx, hy, hz], A: I3 }); if (d <= S0 + .001) continue; const a = N[0], l = N[2]; N[0] = a * c + l * n; N[2] = -a * n + l * c; w = Math.max(w, d); move(d - S0 - .001); break } }
        for (const a of S) { const top = a[3] === D.tableY && a[1] === D.tableX && Math.abs(p.x) < .06 ? D.tableF : a[3], d = deep(p.x, p.y, p.z, { c: [(a[0] + a[1]) / 2, (a[2] + top) / 2, (a[4] + a[5]) / 2], h: [(a[1] - a[0]) / 2, (top - a[2]) / 2, (a[5] - a[4]) / 2], A: I3 }); if (d <= S0) continue; w = Math.max(w, d); move(d - S0); if (Math.abs(N[1]) < .5) wall = [N[0], N[2]] }
        if (p.y < R - S0) { w = Math.max(w, R - p.y); p.y = R - S0 } if (w < S0 + .0015) break; left = w;
      }
      // ยังติดคาระหว่างหุ่นกับของแข็ง: ลูกปลิ้นไปตามผนัง และหุ่นถอยเท่าที่ยังจม
      if (by && wall) { const r = by, tx = -wall[1], tz = wall[0], g = Math.sign((p.x - r.x) * tx + (p.z - r.z) * tz) || 1, q = v.x * tx * g + v.z * tz * g; if (q < 1.1) { const a = Math.min(1.1 - q, 14 * DT); v.x += tx * g * a; v.z += tz * g * a } }
      if (by && left > S0 + .0015) { const r = by, c = Math.cos(r.h), n = Math.sin(r.h); r.sb = r.sb || this.shellB(r); let d = 0, X = 0, Z = 0; for (const s of r.sb) { if (pl && s.g > 1) continue; const dx = p.x - r.x, dz = p.z - r.z, e = deep(dx * c - dz * n, p.y, dx * n + dz * c, s); if (e > d && Math.abs(N[1]) < .7) { d = e; X = N[0] * c + N[2] * n; Z = -N[0] * n + N[2] * c } }
        if (d > S0 && !wall) {   // ค้างอยู่ในซอกตัวหุ่น: พาออกทางด้านที่ใกล้ที่สุด
          const dx = p.x - r.x, dz = p.z - r.z, f = dx * c - dz * n, l = dx * n + dz * c, m = Math.min(f + .197, .246 - l, .246 + l), q = m === f + .197 ? [-1, 0] : m === .246 - l ? [0, 1] : [0, -1]; X = q[0] * c + q[1] * n; Z = -q[0] * n + q[1] * c; p.x += X * .02; p.z += Z * .02; v.x = r.b.velocity.x + X * .8; v.z = r.b.velocity.z + Z * .8;
        } else if (d > S0) { d = Math.min(d - S0, .02); r.nud = 1; const u = r.b.velocity, q = u.x * X + u.z * Z; r.b.position.x -= X * d; r.b.position.z -= Z * d; r.x -= X * d; r.z -= Z * d; if (q > 0) { u.x -= q * X; u.z -= q * Z } if (r.tow) { const f = this.fort[r.s]; f.b.position.x -= X * d; f.b.position.z -= Z * d; f.x -= X * d; f.z -= Z * d } } }
      if (Math.abs(p.x - x0) + Math.abs(p.y - y0) + Math.abs(p.z - z0) > 1e-5) {
        if (B.sleepState === 2) B.wakeUp(); for (const o of this.balls) { if (o === b || (o.st !== 'live' && o.st !== 'in')) continue; const q = o.b.position, x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, L = hyp(x, y, z); if (L > 2 * R - .003 || L < 1e-6) continue; const m = Math.min(.015, 2 * R - .003 - L) / L; q.x += x * m; q.y += y * m; q.z += z * m; o.b.wakeUp() }
      }
    }
    for (const r of RB) if (r.nud) { r.nud = 0; for (const i of r.bay) this.bayPose(r, i); this.carry(r) }
  }
  unsink() {
    const isB = i => i.kind === 'letter' || i.kind === 'bonus', H = [.0594, .0594, .0594], R = this.robots, L = []; for (const r of R) { r.x = r.b.position.x; r.z = r.b.position.z; r.sh = null; r.mv = [0, 0]; for (const i of r.bay) { const [x, z] = this.pt(r, i.X[0], i.X[2]); i.p.x = x; i.p.z = z } }
    const F = [-1, 1].map(s => { const f = this.fort[s], A = yawAx(f.yaw), C = A[0][0], N = -A[0][2]; return { f, A, mv: [0, 0], B: null, C, N, rob: R.find(r => r.tow && r.s === s) } }), boxes = q => q.B = q.B || FORT.map(([hx, hy, hz, u, y, v]) => ({ c: [q.f.x + u * q.C + v * q.N, y, q.f.z - u * q.N + v * q.C], h: [hx, hy, hz], A: q.A }));
    for (const i of this.items) {
      if (i.st === 'gone' || i.kind === 'flag') continue; const b = isB(i), near = R.some(r => hyp(r.x - i.p.x, r.z - i.p.z) < .62), free = i.st === 'free', o = { i, b, free, rob: i.st === 'bay' || i.st === 'held' ? i.rob : null, bay: i.st === 'bay', D: [0, 0, 0], ref: null, on: free ? i.b.sleepState !== 2 || near : true };
      if (!b && i.st !== 'free' && i.st !== 'fixed') continue; if (i.st === 'anim' || (!o.on && !near)) { if (i.st === 'anim') continue }
      if (b) o.K = [{ c: [i.p.x, i.p.y, i.p.z], h: H, A: free ? quatAx(i.b.quaternion) : i.st === 'bay' ? quatAx(i.q) : yawAx(i.yaw) }];
      else { const A = free || (i.kind === 'cone' && i.b) ? quatAx(i.b.quaternion) : yawAx(i.yaw), k = (hx, hy, d) => ({ c: [i.p.x + A[1][0] * d, i.p.y + A[1][1] * d, i.p.z + A[1][2] * d], h: [hx, hy, hx], A }); o.K = i.kind === 'cone' ? [k(.059, .009, -.075), k(.030, .07, .015)] : [k(.034, .05, -.09), k(.024, .09, .05)] } L.push(o);
    }
    const act = L.filter(o => o.b && (o.on || o.rob)); if (!act.length) return; const W = new Map(), shift = (o, x, y, z) => { for (const k of o.K) { k.c[0] += x; k.c[1] += y; k.c[2] += z } o.D[0] += x; o.D[1] += y; o.D[2] += z };
    const push = (r, x, z) => { r.mv[0] += x; r.mv[1] += z; r.x += x; r.z += z; for (const o of L) if (o.rob === r) for (const k of o.K) { k.c[0] += x; k.c[2] += z } if (r.tow) { const t = this.fort[r.s], q = F.find(q => q.f === t); q.mv[0] += x; q.mv[1] += z; if (q.B) for (const k of q.B) { k.c[0] += x; k.c[2] += z } for (const o of L) if (o.i.st === 'fort' && o.i.fort === t) for (const k of o.K) { k.c[0] += x; k.c[2] += z } } };
    const pushF = (q, x, z) => { if (q.rob) return push(q.rob, x, z); q.mv[0] += x; q.mv[1] += z; if (q.B) for (const k of q.B) { k.c[0] += x; k.c[2] += z } for (const o of L) if (o.i.st === 'fort' && o.i.fort === q.f) for (const k of o.K) { k.c[0] += x; k.c[2] += z } };
    // แต่ละบล็อกจดโครงสนามที่อยู่ใกล้ไว้ครั้งเดียว
    for (const o of act) { const [x, y, z] = o.K[0].c; o.S = this.statics.filter(a => x + .14 > a[0] && x - .14 < a[1] && y + .13 > a[2] && y - .13 < a[3] && z + .14 > a[4] && z - .14 < a[5]).map(a => { const t = a[3] === D.tableY && a[1] === D.tableX && Math.abs(x) < .012 ? D.tableF : a[3]; return { c: [(a[0] + a[1]) / 2, (a[2] + t) / 2, (a[4] + a[5]) / 2], h: [(a[1] - a[0]) / 2, (t - a[2]) / 2, (a[5] - a[4]) / 2], A: I3 } }); o.F = F.filter(q => hyp(q.f.x - x, q.f.z - z) < .58 && !(o.rob && o.rob.tow && this.fort[o.rob.s] === q.f) && !(o.i.st === 'fort')); o.N = L.filter(j => j !== o && Math.abs(j.K[0].c[0] - x) < .26 && Math.abs(j.K[0].c[2] - z) < .26 && Math.abs(j.K[0].c[1] - y) < .26 && !(o.rob && j.rob === o.rob)); o.R = R.filter(r => r !== o.rob && hyp(r.x - x, r.z - z) < .5) }
    const S0 = .0006, step = d => Math.min(d - S0, .02);
    for (let k = 0; k < 10; k++) {
      let worst = 0; const ph = k < 4 ? 0 : k < 7 ? 1 : 2;
      for (const o of act) {
        const P = o.K[0], move = (d, w) => { shift(o, HN[0] * d * w, HN[1] * d * w, HN[2] * d * w) };
        // บล็อกกับหุ่น (คิดในพิกัดหุ่น)
        for (const r of o.R) {
          const c = Math.cos(r.h), n = Math.sin(r.h), dx = P.c[0] - r.x, dz = P.c[2] - r.z, T = v => [v[0] * c - v[2] * n, v[1], v[0] * n + v[2] * c], Q = { c: [dx * c - dz * n, P.c[1], dx * n + dz * c], h: P.h, A: P.A.map(T) };
          for (const s of r.sh = r.sh || this.shell(r)) {
            const m = s.t ? hyp(...s.h) : s.g === 3 && !s.K ? s.h[0] + s.h[1] : 0; if (Math.abs(s.c[2] - Q.c[2]) > Math.max(s.h[2], s.t ? m : 0) + .104 || Math.abs(s.c[0] - Q.c[0]) > (m || s.h[0]) + .104 || Math.abs(s.c[1] - Q.c[1]) > (m || s.h[1]) + .104) continue;
            const D = sink(Q, s); if (D <= S0) continue; worst = Math.max(worst, D); const d = step(D), f = HN[0], y = HN[1], l = HN[2]; HN[0] = f * c + l * n; HN[2] = -f * n + l * c; const X = HN[0], Z = HN[2];
            if (o.rob) { push(o.rob, X * d / 2, Z * d / 2); push(r, -X * d / 2, -Z * d / 2) }
            else { const w = !o.free ? 0 : ph === 0 ? 1 : ph === 1 ? .5 : 0; if (w) { move(d, w); o.ref = r } if (w < 1) { if (Math.abs(y) > .7) { if (y < 0) { if (s.g === 1) r.lift += d * (1 - w); else if (s.g === 2) r.ua += d * (1 - w); else if (s.K) s.K.la = Math.min(ARM.fold, s.K.la + d * (1 - w) / .07); else if (s.g === 3) r.la += d * (1 - w) / Math.max(.07, Q.c[0] - ARM.low[0]); if (s.g) r.sh = null } } else push(r, -X * d * (1 - w), -Z * d * (1 - w)) } }
            Q.c[0] = (P.c[0] - r.x) * c - (P.c[2] - r.z) * n; Q.c[1] = P.c[1]; Q.c[2] = (P.c[0] - r.x) * n + (P.c[2] - r.z) * c; if (!r.sh) break;
          }
        }
        // บล็อกกับของชิ้นอื่น
        for (const j of o.N) { if (j.b && j.free && o.free && j.i.id < o.i.id && j.on) continue; for (const K of j.K) { const D = sink(P, K); if (D <= S0) continue; worst = Math.max(worst, D); const d = step(D), n = [...HN];
          if (o.rob) { if (j.free) { const w = ph === 0 ? 1 : ph === 1 ? .5 : 0; shift(j, -n[0] * d * w, -n[1] * d * w, -n[2] * d * w); if (w) j.ref = o.rob; if (w < 1) push(o.rob, n[0] * d * (1 - w), n[2] * d * (1 - w)) } else if (j.rob) { push(o.rob, n[0] * d / 2, n[2] * d / 2); push(j.rob, -n[0] * d / 2, -n[2] * d / 2) } else push(o.rob, n[0] * d, n[2] * d) }
          else if (!o.free) continue; else if (j.free) { shift(o, n[0] * d / 2, n[1] * d / 2, n[2] * d / 2); shift(j, -n[0] * d / 2, -n[1] * d / 2, -n[2] * d / 2) } else if (!j.rob) shift(o, n[0] * d, n[1] * d, n[2] * d) } }
        // บล็อกกับป้อม โครงสนาม และพื้น: ของพวกนี้ไม่ขยับ จึงทำท้ายสุดของรอบ
        if (o.i.fl > 1) continue;   // กำลังพลิกข้ามขอบโต๊ะลงช่อง: เส้นทางคิดจากขอบจริงอยู่แล้ว
        const solid = (K, q) => { const D = sink(P, K); if (D <= S0) return; worst = Math.max(worst, D); const d = step(D); if (!o.rob) { if (!o.free) return; if (q && ph === 2) pushF(q, -HN[0] * d, -HN[2] * d); else shift(o, HN[0] * d, HN[1] * d, HN[2] * d) } else if (!o.bay && HN[1] > .7) { o.rob.lift += d; for (const k of o.K) k.c[1] += d; o.rob.sh = null } else { const w = o.bay && !o.rob.mega && !(o.rob.twin && !o.i.fl) ? .5 : 0, x = HN[0], z = HN[2]; if (w) shift(o, x * d * w, 0, z * d * w); push(o.rob, x * d * (1 - w), z * d * (1 - w)) } };
        for (const q of o.F) for (const K of boxes(q)) solid(K, q); for (const K of o.S) solid(K);
        if (o.free) { const e = P.h[0] * (Math.abs(P.A[0][1]) + Math.abs(P.A[1][1]) + Math.abs(P.A[2][1])) - P.c[1]; if (e > S0) { worst = Math.max(worst, e); shift(o, 0, step(e), 0) } }
      }
      if (worst < .0012) break;
    }
    const cut = (v, x, y, z, u) => { const m = Math.sqrt(x * x + y * y + z * z); if (m < 4e-4) return; x /= m; y /= m; z /= m; const q = (v.x - (u ? u.x : 0)) * x + v.y * y + (v.z - (u ? u.z : 0)) * z; if (q < 0) { v.x -= q * x; v.y -= q * y; v.z -= q * z } };
    for (const o of L) { const [x, y, z] = o.D; if (Math.abs(x) + Math.abs(y) + Math.abs(z) < 2e-4) continue; if (o.free) { const b = o.i.b; b.position.x += x; b.position.y += y; b.position.z += z; b.wakeUp(); cut(b.velocity, x, y, z, o.ref && o.ref.b.velocity); o.i.p.copy(b.position) } else if (o.bay) { const r = o.rob, c = Math.cos(r.h), n = Math.sin(r.h), f = x * c - z * n, l = x * n + z * c, i = o.i; i.X[0] += f; i.X[2] += l; r.still = 0; const m = hyp(f, l), q = (i.V[0] * f + i.V[2] * l) / m; if (q < 0) { i.V[0] -= q * f / m; i.V[2] -= q * l / m } } }
    for (const r of R) { const [x, z] = r.mv; if (x || z) { r.b.position.x += x; r.b.position.z += z; cut(r.b.velocity, x, 0, z) } r.x = r.b.position.x; r.z = r.b.position.z }
    for (const q of F) { const [x, z] = q.mv; if (x || z) { q.f.b.position.x += x; q.f.b.position.z += z; q.f.x += x; q.f.z += z; cut(q.f.b.velocity, x, 0, z) } }
    for (const r of R) { for (const i of r.bay) this.bayPose(r, i); if (r.rk && r.rk.it) this.rackPose(r); if (r.top) this.topPose(r); if (r.held) { const i = r.held, [x, z] = r.mv; i.p.x += x; i.p.z += z; if (i.ph) { i.b.position.x += x; i.b.position.z += z } } }
  }
  // กรวยที่หล่นสวมเสาเองจริง ๆ (รูครอบเสาและตั้งตรง) นับว่าเสียบแล้ว ไม่ว่าจะปล่อยจากก้ามหรือกลิ้งลงมาเอง
  thread(it) {
    const s = Math.sign(it.p.x), t = Math.sign(it.p.z), x = s * D.postX, z = t * D.postZ, b = it.b, n = hyp(it.p.x - x, it.p.z - z) < .032 ? this.cones(s, t) : CONES, y = .127 + n * .172, v = b.velocity, w = b.angularVelocity;
    // รูลื่นไถลลงตามเสา ผนังรูประคองให้หายแกว่ง
    if (n < CONES && it.p.y < D.postY - .05 && it.p.y > y - .02) { if (it.p.y > y + .035) { it.lo = this.t + .02; b.material = this.mL } const e = 1 - 6 * DT; w.x *= e; w.z *= e; w.y *= 1 - 14 * DT }
    if (n >= CONES || Math.abs(it.p.y - y) > .012 || b.quaternion.vmult(YAX).y < .97 || (b.sleepState !== 2 && (hyp(v.x, v.y, v.z) > .03 || hyp(w.x, w.y, w.z) > .4))) { it.sit = 0; return }
    if ((it.sit = (it.sit || 0) + DT) < .25) return; it.sit = 0; it.st = 'fixed'; it.rob = null; it.post = s * 10 + t; this.stay(it, true);
  }
  sockets(r, it) {
    const s = r.s, o = [], [hx, hz] = this.gp(r, armR(r));
    // รูปที่ 4.4-20: เสา 40 มม. ลอดรูกรวย 50 มม. ฐานกรวยใบแรกจึงลงไปวางบนคานโคนเสา ใบที่สองตั้งบนใบแรก (สูงใบละ 170 มม.) เสา 405 มม. จึงรับได้สองใบ ต้องยกให้พ้นยอดเสา 405 มม. ก่อนปล่อย
    if (it.kind === 'cone') for (const t of [-1, 1]) { const n = this.cones(s, t); if (n < CONES) o.push({ x: s * D.postX, z: t * D.postZ, y: .127 + n * .172, hover: .524 - GRIP.cone, fix: s * 10 + t, t }) }
    if (it.kind === 'pin') { const near = clamp(hz, -.43, .43); for (let k = 0; k < 9; k++) { const z = near + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .06; if (Math.abs(z) < .44 && !this.items.some(j => j !== it && j.kind === 'pin' && j.st === 'free' && Math.abs(j.p.x - s * 2.19) < .12 && Math.abs(j.p.z - z) < .108)) { o.push({ x: s * clamp(hx * s, 2.153, 2.20), z, y: D.pinY + .147, hover: .56 - GRIP.pin, pin: 1 }); break } } }
    if (it.kind === 'bonus' && (this.phase === 'auto' || this.phase === 'practice')) for (const t of [-1, 1]) if (!this.items.some(j => j !== it && this.inEx(j, s, t))) o.push({ x: clamp(hx, s * D.exch.x - .1, s * D.exch.x + .1), z: t * clamp(Math.abs(hz), D.exch.z - .08, D.exch.z + .08), y: .061, hover: .08, t });
    return o;
  }
  inEx(it, s, t) { return it.kind === 'bonus' && it.st === 'free' && Math.abs(it.p.x - s * D.exch.x) < D.exch.w / 2 + .055 && Math.abs(it.p.z - t * D.exch.z) < D.exch.d / 2 + .055 && it.p.y < .12 }
  // ผู้เล่นคีบเองไม่มีตัวช่วยเล็ง: ก้ามหุบตรงที่อยู่ ของต้องอยู่ระหว่างขาหนีบและได้ระดับจริงถึงจะติด ติดแล้วก้ามจึงดึงของเข้ากลาง
  pinch(r) {
    if (r.rk && r.rk.q) return false; if (!this.running || r.rel || r.snap > 0 || (r.held && r.held.from[3] < .3)) return false; if (r.tow) { r.tow = null; return true }
    if (r.hd && r.hd.m) return false; if (r.held) return this.letGo(r); let it = null, bq = .052; const wd = .079, A = r.top; if (A) { const o = this.overPost(r); if (o && o[0] < CONE.near && A.p.y - .085 > D.postY + .001) { if (o[0] <= CONE.ok) return this.seat(r, o[1]); this.say('info', { txt: 'รูกรวยยังไม่ตรงเสา ขยับอีกนิดแล้วกดพ่นใหม่' }); return false } }
    for (const i of this.items) { if (!this.usable(r, i) || i.st === 'fixed' || (A && (i.kind !== 'cone' || this.lying(i)))) continue; const [u, v] = this.gl(r, i.p.x, i.p.z), e = Math.abs(u - armR(r)), lie = this.lying(i), hw = lie ? this.girth(r, i) : HALF[i.kind]; if (e < bq && Math.abs(v) < wd - hw && Math.abs(i.p.y - (lie ? 0 : GRIP[i.kind] || 0) - r.lift) < .05) { bq = e; it = i } }
    if (!it && A && !this.items.some(i => { if (i.kind !== 'cone' || i.st !== 'free') return false; const [u, v] = this.gl(r, i.p.x, i.p.z); return hyp(u - armR(r), v) < .26 })) { if (this.topDown(r, 'drop')) return true; this.say('info', { txt: 'ใต้ก้ามไม่ว่าง วางกรวยตรงนี้ไม่ได้' }); return false } if (!it) { r.snap = .5; this.say('miss', { r }); return false } this.catch(r, it); return true;
  }
  // กรวยล้มอยู่ไหม และครึ่งความกว้างที่ขาหนีบต้องอ้าคร่อม
  lying(i) { return i.kind === 'cone' && i.st === 'free' && i.b.quaternion.vmult(YAX).y < .8 }
  girth(r, i) { const f = [Math.cos(r.h), 0, -Math.sin(r.h)]; let m = 0; for (const p of this.conePts(i)) { if (Math.abs(this.gl(r, p[0], p[2])[0] - armR(r)) > .06) continue; m = Math.max(m, Math.abs((p[0] - i.p.x) * f[0] + (p[2] - i.p.z) * f[2])) } return m || .06 }
  // จุดบนผิวกรวยในพิกัดสนาม: ขอบฐานสี่เหลี่ยมและวงรอบตัวกรวย
  conePts(i) { const q = i.b.quaternion, o = i.b.position; return CONE_PTS.map(p => { const v = q.vmult(p); return [v.x + o.x, v.y + o.y, v.z + o.z] }) }
  // ปล่อยตรงที่อยู่: กรวยที่รูตรงยอดเสาสวมลงเสา นอกนั้นหล่นลงตามแรงโน้มถ่วง
  // กรวยในก้ามกับเสาฝั่งเราต้นที่ใกล้ที่สุดและยังว่าง: [ระยะรูถึงเสา, เสา]
  overPost(r) { const it = r.held || r.top; let b = null; if (it && it.kind === 'cone') for (const k of this.sockets(r, it)) { const d = hyp(it.p.x - k.x, it.p.z - k.z); if (!b || d < b[0]) b = [d, k] } return b }
  seat(r, k) {
    const A = r.top, it = r.held || A, p = it.p; if (r.twin && p.y - .085 < D.postY + .001 && !(it.ph && it.ph.on)) { r.want = k.hover; r.pend = .5; return false }
    const two = A && A !== it && this.cones(r.s, k.t) + 2 <= CONES ? A : null; if (it.ph) this.stiff(it); r.held = null; if (two || A === it) { r.top = null; r.hd.m = null } it.st = 'anim'; it.rob = null; it.a = { t: 0, from: [p.x, p.y, p.z], yaw0: it.yaw, k, by: r }; it.post = k.fix; r.rel = it; r.lockZ = .05; if (A === it) { r.gw = TOP.wide - .006; r.close = 0 }
    if (r.twin) { it.a.sp = 1; it.a.v = 0; it.a.gap = Math.max(.012, p.y - .085 - D.postY); if (two) { it.a.two = two; two.st = 'anim'; two.rob = null; two.post = k.fix; two.a = { ride: it, yaw: two.yaw } } if (r.rk.it && r.human && !r.top) r.rk.go = this.t + 6; this.say('spit', { r, n: two ? 2 : 1 }) } return true;
  }
  // กรวยที่ถูกพ่นลงเสา: สายพานเร่งลง รูเข้าศูนย์เสาก่อนถึงหัวเสา ใบบนขี่ลงไปพร้อมกัน พ้นก้ามแล้วตกต่อเองจนกระแทกโคนเสาหรือใบล่าง
  spitFly(it) {
    const a = it.a, k = a.k, r = a.by, W = a.two, ride = () => { if (W) { W.p.set(it.p.x, it.p.y + TOP.step, it.p.z); W.yaw = W.a.yaw } }; a.t += DT; if (a.hit) { a.v += 9.81 * DT; it.p.y -= a.v * DT } else { a.v = r ? Math.min(CONE.V, a.v + CONE.A * DT) : a.v + 9.81 * DT; it.p.y -= a.v * DT }
    const q = clamp((a.from[1] - it.p.y) / a.gap, 0, 1), e = q * q * (3 - 2 * q); it.p.x = a.from[0] + (k.x - a.from[0]) * e; it.p.z = a.from[2] + (k.z - a.from[2]) * e; it.yaw = a.yaw0; ride();
    if (r) { const L = W || it; r.cb = -a.v; r.sq = W && L.p.y - .085 < r.lift + .080 && L.p.y - .060 > r.lift - .050 ? TOP.sq : 0; if (L.p.y + .085 < r.lift - .050 || it.p.y <= k.y) { a.by = null; r.cb = r.sq = 0; if (r.rel === it) r.rel = null; r.lockZ = Math.min(r.lockZ, .02) } }
    if (it.p.y > k.y) return; it.p.y = k.y; ride(); if (!a.hit) { a.hit = 1; a.v = -.16 * a.v; this.say('thud', { v: 1, r }); return } it.p.x = k.x; it.p.z = k.z; it.st = 'fixed'; it.post = k.fix; this.stay(it); if (W) { ride(); W.st = 'fixed'; W.post = k.fix; this.stay(W) }
  }
  letGo(r) {
    const it = r.held, p = it.p; if (it.ph && r.twin) { const o = this.overPost(r), hi = p.y - .085 > D.postY + .001, q = o && o[0] < CONE.near && (hi || it.ph.on); if (q && o[0] <= CONE.ok && !it.ph.home) return this.seat(r, o[1]); if (q && hi) { this.say('info', { txt: 'รูกรวยยังไม่ตรงเสา ขยับอีกนิดแล้วกดพ่นใหม่' }); return false } }
    if (it.ph) { this.slip(r); return true }   // กรวยเป็นวัตถุจริงอยู่แล้ว: อ้าก้ามเฉย ๆ จะตกหรือสวมเสาก็ตามที่อยู่จริง
    const w = .055, q = it.hh; if (this.statics.some(a => p.x + w > a[0] && p.x - w < a[1] && p.y + q > a[2] + .006 && p.y - q < a[3] - .006 && p.z + w > a[4] && p.z - w < a[5])) { this.say('info', { txt: 'ปล่อยไม่ได้ ของค้ำโครงสนามอยู่' }); return false }
    r.held = null; this.free(it, p.x, p.y, p.z, it.yaw); it.b.velocity.set(r.b.velocity.x, 0, r.b.velocity.z); return true;
  }
  catch(r, it) { it.q0 = new C.Quaternion(); if (it.st === 'free') it.q0.copy(it.b.quaternion); else it.q0.setFromEuler(0, it.yaw, 0); const ax = it.q0.vmult(V(1, 0, 0)); it.yaw = Math.atan2(-ax.z, ax.x); it.yo = it.kind === 'cone' ? wrap(it.yaw - r.h) : Math.round(wrap(it.yaw - r.h) / (PI / 2)) * PI / 2; it.k = 0; it.d = null; it.sk = 0; this.take(it); it.st = 'held'; it.rob = r; it.fort = null; it.post = 0; it.done = 0; r.held = it; it.from = [it.p.x, it.p.y, it.p.z, 0]; this.say('grab', { r }) }
  grip(r) {
    if (r.mega) return this.running && megaPut(this, r);
    if (r.human && this.phase !== 'auto') return this.pinch(r);
    if (!this.running || r.rel || (r.held && r.held.from[3] < .45)) return false;
    if (r.tow) { r.tow = null; return true }
    const c = this.find(r); if (c && c.do === 'eject') return this.eject(r); if (c && c.do === 'sweep') { r.sweep = 1.1; return true }
    // ก้ามเลื่อนข้างไม่ได้: ยกให้ถึงระดับก่อน แล้วขยับทั้งคันให้ของอยู่กลางก้าม
    if (c) { const e = hyp(c.eu || 0, c.ev || 0), up = Math.abs(c.y - r.lift) < .07; if (!up || e > .014) { if (!(r.pend > 0)) r.pend = .8 + Math.abs(c.y - r.lift) / LIFT_V; r.want = c.y; if (!(up && r.pend < .3 && e < (!r.human && c.it && c.it.kind === 'cone' && Math.abs(c.it.p.x) < .06 ? .056 : .04))) return false } }
    r.pend = 0;
    if (c && c.do === 'pick') { this.catch(r, c.it); return true }
    if (c && c.do === 'flag') { const it = this.item('flag', r.s, r.s * D.rodX, D.rodY, c.t * D.rodZ, { t: c.t, st: 'fixed', n: r.n }); r.flag = false; this.say('score', { s: r.s, txt: 'แขวนธง +50' }); return true }
    if (c && c.k.fix) return this.seat(r, c.k);
    if (c) { const it = r.held, k = c.k; r.held = null; it.st = 'anim'; it.rob = null; it.a = { t: 0, from: [it.p.x, it.p.y, it.p.z], yaw0: it.yaw, k }; if (k.fix) it.post = k.fix; r.rel = it; r.lockZ = .35; return true }
    if (r.held) {
      const it = r.held, p = it.p, q = it.hh, w = .055;
      if (r.human && it.kind === 'cone') for (const t of [-1, 1]) if (hyp(p.x - r.s * D.postX, p.z - t * D.postZ) < .16 && this.cones(r.s, t) >= CONES) { this.say('info', { txt: 'เสานี้เต็มแล้ว เสียบได้เสาละ 2 กรวย' }); return false }
      if (this.statics.some(a => p.x + w > a[0] && p.x - w < a[1] && p.y + q > a[2] + .004 && p.y - q < a[3] - .004 && p.z + w > a[4] && p.z - w < a[5])) { if (r.human) this.say('info', { txt: 'วางไม่ได้ ติดโครงสร้าง — ถอยหรือยกเสาก่อน' }); return false }
      r.held = null; this.free(it, p.x, p.y, p.z, it.yaw); it.b.velocity.set(r.b.velocity.x, 0, r.b.velocity.z); return true;
    }
    return false;
  }
  towGrab(r) {
    if (r.tow) { r.tow = null; return true } if (r.held || !this.running) return false; if (r.top) { this.say('info', { txt: 'มีกรวยอยู่ในก้าม พ่นลงเสาหรือเก็บเข้าถาดก่อนลากป้อม' }); return false }
    const f = this.fort[r.s], [x, z] = this.pt(r, r.mega ? .26 : .2), c = Math.cos(f.yaw), n = Math.sin(f.yaw), dx = x - f.x, dz = z - f.z;
    if (Math.abs(dx * c - dz * n) < .36 && Math.abs(dx * n + dz * c) < .36) { f.b.wakeUp(); r.tow = { l: this.loc(r, f.x, f.z), dh: wrap(f.yaw - r.h) }; if (r.mega) { const l = r.tow.l, d = hyp(l[0], l[1]) || 1; l[0] += l[0] / d * .006; l[1] += l[1] / d * .006 } return true }   // แบบ 3: เผื่อช่อง 6 มม. ตอนถอยชนกำแพงป้อมจึงไม่หุบเข้าตัวหุ่น
    if (r.human) this.say('info', { txt: 'เข้าใกล้ป้อมของฝั่งตัวเองก่อนลาก' }); return false;
  }
  gate(s, t, by) {
    const g = this.gates.find(g => g.s === s && g.t === t); if (!g || g.open || !['manual', 'final', 'practice'].includes(this.phase)) return false; g.open = true;
    this.say('gate', { s }); return true;
  }
  // แผ่นค่อย ๆ เลื่อนออกนอกสนาม ลูกบอลร่วงเมื่อขอบแผ่นพ้นใต้ลูก (แถวด้านในร่วงก่อน)
  gateTick(g) {
    if (!g.open || g.slide >= 1) return; g.slide = Math.min(1, g.slide + DT / GATE.t);
    const edge = D.resZ - GATE.edge + GATE.travel * gateEase(g.slide);
    for (const b of g.balls) if (b.st === 'gate' && Math.abs(b.p.z) < edge) this.live(b, b.p.x + (Math.random() - .5) * .01, b.p.y, b.p.z, (Math.random() - .5) * .3, 0, g.t * Math.random() * .2);
  }
  // ผู้เล่นกดยิง (ล็อกเป้าเปิด): หุ่นหมุนเข้าหาเป้าเอง ล้อเหวี่ยงหมุนเร็วช้าตามระยะ มุมยิงยังตายตัว 50°
  own(r) { return !!r.human && this.cfg.lock && this.phase !== 'auto' }
  adj(r) { return this.own(r) || (r.human && r.aim !== 'fort' && this.phase !== 'auto') || (!r.human && r.aim === 'fort' && !!r.lv && !!r.lv.gun && this.phase !== 'auto') }   // ปรับแรงยิงตามระยะได้: ผู้เล่นตอนเปิดล็อกเป้าหรือยิง X/บล็อก และคู่แข่งโหมดยากตอนยิงตะกร้า
  // คู่แข่งโหมดยากยิงคลาดได้เหมือนคน: ยิ่งไกล ยิ่งวิ่ง ตะกร้ายิ่งหนี ยิ่งคลาด (ม. ที่ปากตะกร้า) wob = มือตก/มือขึ้นที่ต่อเนื่องจากลูกก่อน
  shake(r) { const f = this.fort[-r.s].b.velocity, u = r.b.velocity; return SHAKE[0] + SHAKE[1] * Math.max(0, r.sol.d - 1.2) + SHAKE[2] * Math.min(1, hyp(u.x, u.z)) + SHAKE[3] * Math.min(1, hyp(f.x, f.z)) }
  // บล็อกที่ยิงได้: อยู่ในช่อง MAKE เลือกก้อนที่หันหาใกล้สุด ก้อนของคู่แข่งมาก่อน
  cube(r) {
    let best = null, bq = 9; for (const i of this.items) {
      if (i.kind !== 'letter' || i.st !== 'free' || this.inSlot(i) < 0) continue;
      const q = Math.abs(wrap(Math.atan2(r.z - i.p.z, i.p.x - r.x) - gunA(r) - r.h)) + .25 * hyp(i.p.x - r.x, i.p.z - r.z) + (i.own === r.s ? .6 : 0) - (r.tgt === i ? .06 : 0); if (q < bq) { bq = q; best = i }
    } return r.tgt = best;
  }
  target(r) { // จุดเล็ง
    if (r.aim === 'fort') { const f = this.fort[-r.s], [x, z] = this.ahead(f); if (!this.adj(r)) return [x, .47, z]; if (!r.human) { const k = clamp(hyp(x - r.x, z - r.z) / 2.45, .6, 1.25); return [f.x + (x - f.x) * k, .575, f.z + (z - f.z) * k] } const k = clamp(hyp(x - r.x, z - r.z) / 3.2 + .12, .4, 1.2) / AIR; return [f.x + (x - f.x) * k, .575, f.z + (z - f.z) * k] }   // ยิงไกลลูกลอยนานกว่า ดักหน้ามากกว่า
    if (r.aim === 'cube') { const i = this.cube(r); if (!i) return null; const e = Math.sign(r.x) || r.s; return [e * (D.tableX + SHOVE.in), SHOVE.y, i.p.z] }   // เล็งปากช่องให้ลูกลอดใต้ขอบโต๊ะเข้าไปหาบล็อก
    if (this.adj(r)) return this.xAim(r); const y = this.xYaw, e = wrap((r.s < 0 ? -PI / 2 : PI / 2) - y); let best = null, bq = -9;                    // เลือกปีกที่หมุนป้ายเข้าหาฝั่งเรา
    for (const m of [-1, 1]) { let x = m * .155 * Math.cos(y), z = -m * .155 * Math.sin(y); const dx = x - r.x, dz = z - r.z, L = hyp(dx, dz); const nx = Math.sin(y), nz = Math.cos(y), d = (dx * nx + dz * nz) / L, tq = z * nx * d - x * nz * d, q = tq * Math.sign(e || 1); x -= Math.sign(d) * nx * .07; z -= Math.sign(d) * nz * .07; if (q > bq) { bq = q; best = [x, D.xY, z] } }
    return best;
  }
  xEnd() { return this.xYaw + this.xb.angularVelocity.y / 2.3 }   // มุมที่ป้ายจะหยุดเมื่อแรงหมุนหมด
  xWon(s) { return Math.sin(this.xEnd()) * s > .62 }
  xAim(r) {
    const y = this.xEnd() - this.xb.angularVelocity.y / 2.3 * .3, e = wrap((r.s < 0 ? -PI / 2 : PI / 2) - this.xEnd()), L = hyp(r.x, r.z) || 1, u = [-r.x / L, -r.z / L], W = [Math.cos(y), -Math.sin(y)], N = [Math.sin(y), Math.cos(y)], S = [];
    for (let o = -.26; o < .265; o += .01) { // ไล่ลูกตามแนวยิงจนแตะป้าย (หนาครึ่งละ 4.3 ซม. กว้างครึ่งละ 23 ซม.) แล้วคิดแรงบิดจากทิศที่ผิวสัมผัสกันจริง รวมตอนเฉี่ยวมุม
      let c = [-.05]; if (r.twin) { // สองลูกคู่กัน: คิดแบบแผ่นเรียบ เล็งกึ่งกลางระหว่างสองลูก
        const x = -u[1] * o - u[0], z = u[0] * o - u[1], a = x * W[0] + z * W[1], b = x * N[0] + z * N[1], uw = u[0] * W[0] + u[1] * W[1], un = u[0] * N[0] + u[1] * N[1], ta = Math.abs(uw) > 1e-4 ? (-Math.sign(uw) * .185 - a) / uw : -9, tb = Math.abs(un) > 1e-4 ? (-Math.sign(un) * .078 - b) / un : -9, t = Math.max(ta, tb), A = a + uw * t, B = b + un * t;
        if (Math.abs(A) < .186 && Math.abs(B) < .079) { const q = ta > tb ? uw * clamp(B, -.043, .043) : -un * A; c = [Math.abs(e) > 2.7 ? Math.abs(q) : q * Math.sign(e || 1), t, D.xY + clamp((Math.abs(A) - .055) * .95, 0, .12)] } S.push(c); continue }
      for (let t = .62; t < 1.3; t += .006) {
        const x = -u[1] * o + u[0] * (t - 1), z = u[0] * o + u[1] * (t - 1), a = x * W[0] + z * W[1], b = x * N[0] + z * N[1], A = clamp(a, -.23, .23), B = clamp(b, -.043, .043), q = hyp(a - A, b - B); if (q > .036) continue;
        const m = (a - A) / (q || 1), k = (b - B) / (q || 1), nx = m * W[0] + k * N[0], nz = m * W[1] + k * N[1], f = -(u[0] * nx + u[1] * nz), X = A * W[0] + B * N[0], Z = A * W[1] + B * N[1], tq = f > 0 ? (X * nz - Z * nx) * f : 0;
        c = [Math.abs(e) > 2.8 ? Math.abs(tq) : tq * Math.sign(e || 1), t, D.xY + clamp((Math.min(Math.abs(A), .185) - .055) * .95, 0, .12)]; break   // ป้ายเป็นกากบาท: ห่างกลางเท่าไรแขนบนก็สูงขึ้นเท่านั้น เล็งที่เนื้อแขน
      } S.push(c);
    }
    // เผื่อลูกคลาดสองเซนติเมตรแล้วยังบิดไปทางเดิม
    let best = [0, D.xY, 0], bq = -9; S.forEach((c, i) => { if (c.length < 2) return; const q = c[0] + Math.min(...[i - 2, i - 1, i + 1, i + 2].map(j => (S[j] || [-.05])[0])); if (q > bq) { bq = q; const o = -.26 + i * .01, t = c[1] - 1; best = [-u[1] * o + u[0] * t, c[2], u[0] * o + u[1] * t] } }); return best;
  }
  // ลูกที่เล็งใส่บล็อกโดนเป้าแล้ว: ส่งแรงให้บล็อกเด้งพ้นขอบหลุม 7 มม. บนโต๊ะ (ลำพังน้ำหนักลูก 30 กรัมดันบล็อกไม่ค่อยไป)
  ballHit() {
    for (const b of this.balls) { if (b.hu && !b.kn && b.st === 'live' && b.p.y > .05 && b.p.y < .5 && Math.abs(b.p.x) < D.tableX + .2) { if (this.t - b.t0 > 2) b.hu = false; else b.kn = this.items.find(i => (i.kind === 'letter' || i.kind === 'bonus') && i.st === 'free' && ((i.p.y > D.tableF && Math.abs(i.p.x) < D.tableX + .05) || this.inSlot(i) >= 0) && hyp(i.p.x - b.p.x, i.p.y - b.p.y, i.p.z - b.p.z) < .14 && !(i.p.y > D.tableF && this.t - i.kt < .25)) || null } const i = b.kn; if (!i) continue; if (b.st !== 'live' || i.st !== 'free' || this.t - b.t0 > 2) { b.kn = null; continue } if (!this.w.contacts.some(c => (c.bi === b.b && c.bj === i.b) || (c.bj === b.b && c.bi === i.b))) continue;
      b.kn = null; b.hu = false; i.kt = this.t; const g = b.gun, x = i.p.x - g.x, z = i.p.z - g.z, L = hyp(x, z) || 1, v = i.b.velocity; if (this.inSlot(i) >= 0) { const e = -Math.sign(g.x); i.b.wakeUp(); i.hit = this.t; i.ej = null; v.x = e * Math.min(SHOVE.max, Math.max(0, v.x * e) + SHOVE.v); continue } if (i.p.y < D.tableF) continue; i.b.wakeUp(); v.x += x / L * KNOCK[0]; v.z += z / L * KNOCK[0]; v.y = Math.max(v.y, KNOCK[1]) }
  }
  // กดยิงหนึ่งครั้งใส่ X หรือบล็อก = ยิงต่อเองจนกว่าจะสำเร็จหรือบอลหมด เว้นจังหวะให้เห็นผลลูกก่อน
  more1(r) { if (!this.own(r) || r.aim === 'fort' || !r.ammo) return; if (r.aim === 'x' ? !this.xWon(r.s) : r.tgt === r.goal) { r.trig = 1.8; r.cool = r.aim === 'x' ? .5 : .55 } }
  // ทายว่าป้อมจะเลื่อนไปอยู่ตรงไหนตอนลูกตกถึงปาก: จำทุกครั้งที่ป้อมเคยอยู่ตรงนี้ เร็วเท่านี้ แล้วอีก AIR วินาทีไปโผล่ที่ไหน
  // เอาเหตุการณ์ที่คล้ายตอนนี้ที่สุดมาเป็นคำทาย เลือกจุดเล็งที่มีโอกาสเข้ามากที่สุด (f.out = [x, z, น้ำหนัก] ของตำแหน่งที่เป็นไปได้)
  track(f) {
    if ((f.tt = (f.tt || 0) - DT) > 0) return; f.tt = .05; while (f.log && f.log.length && this.t - f.log[0][2] > 1.3) { const [b, p] = f.log.shift(), w = f.bias || 0, y = b.st === 'in' && b.fort === f ? 1 : 0; f.bias = clamp(w + .12 * (y - p - w * 4 * p * (1 - p)), -.5, 0); if (p < .85) f.rate = (f.rate ?? (this.robots.some(o => o.s === f.s && !o.human && o.tow) ? .3 : .7)) * .86 + .14 * y } const u = f.b.velocity, s = f.s, H = f.hist ||= [], M = f.mem ||= [], b4 = H[H.length - 2] || [0, 0, 0, 0], v0 = hyp(b4[2], b4[3]), v1 = hyp(u.x, u.z);
    f.age = (v0 > .12) !== (v1 > .12) || (v1 > .12 && (b4[2] * u.x * s + b4[3] * u.z) / v0 / v1 < .8) ? 0 : Math.min(2, (f.age || 0) + .05); const now = [f.x * s, f.z, u.x * s, u.z, f.age, this.balls.some(b => b.st === 'live' && this.t - (b.t0 ?? -9) < .15 && b.b.velocity.x * s > .5) ? 1 : 0]; H.push(now);   // age = ลากทิศเดิมมานานเท่าไรแล้ว
    if (H.length > AIR / .05) { const h = H.shift(); if (this.running && hyp(h[2], h[3]) + hyp(now[0] - h[0], now[1] - h[1]) > .05) { const m = [...h, now[0] - h[0], now[1] - h[1]]; M.push(m); if (this.mind && s === this.cfg.side && this.robots.some(r => r.human && r.tow)) { const O = f.own ||= []; O.push(m); if (O.length > 700) O.shift() } if (M.length > 700) M.shift() } }   // ช่องที่ 6 = ตอนนั้นเพิ่งมีลูกพุ่งเข้าหาหรือเปล่า (ดูว่าตอนโดนยิงชอบหนีไปทางไหน)
    const v = hyp(now[2], now[3]), P = [[1, .8], [.6, .5], [.25, .35]].map(([k, w]) => [now[0] + now[2] * k * AIR, now[1] + now[3] * k * AIR, w]), Q = [], shy = (f.seen = (f.seen || 0) * .999 + now[5]) > 8 ? .9 : 0;
    if (v > .04 || shy || (this.duty[s].hit || -9) > this.t - 2) for (let i = 0; i < M.length; i++) { const m = M[i], e = ((m[2] - now[2]) ** 2 + (m[3] - now[3]) ** 2) / .08 + ((m[0] - now[0]) ** 2 + (m[1] - now[1]) ** 2) / .30 + (m[4] - now[4]) ** 2 / .25 + (m[5] ? 0 : shy); if (e < 5) Q.push([now[0] + m[6], now[1] + m[7], Math.exp(-e) * (.6 + .4 * i / M.length)]) }
    Q.sort((a, b) => b[2] - a[2]); const O = f.out = P.concat(Q.slice(0, 60)).map(o => [s * clamp(o[0], .40, 1.97), clamp(o[1], -1.17, 1.17), o[2]]); f.W = O.reduce((a, o) => a + o[2], 0);
    let best = -1; const mx = O.reduce((a, o) => a + o[0] * o[2], 0) / f.W, mz = O.reduce((a, o) => a + o[1] * o[2], 0) / f.W, old = f.aim && [f.aim[0] + u.x * .05, f.aim[1] + u.z * .05];
    for (const c of [old, [mx, mz], ...O.slice(0, 14)]) if (c) { const p = this.odds(f, c[0], c[1]) + (c === old ? .06 : 0); if (p > best) { best = p; f.aim = [c[0], c[1]] } }   // จุดเล็งเดิมได้แต้มต่อนิดหน่อย หุ่นจะได้ไม่ส่ายไปมา
  }
  // โอกาสที่ลูกซึ่งตกตรง (x, z) จะลงปากป้อม
  odds(f, x, z) { if (!f.out) return 1; const c = Math.cos(f.yaw), n = Math.sin(f.yaw); let q = 0; for (const o of f.out) { const a = x - o[0], b = z - o[1], h = Math.max(Math.abs(a * c - b * n), Math.abs(a * n + b * c)); if (h < .30) q += o[2] * (h < .20 ? 1 : (.30 - h) / .10) } return q / f.W }
  ahead(f) { return f.aim || [f.x, f.z] }
  // ถ้ายิงตอนนี้ลูกจะไปตกตรงไหน และมีโอกาสเข้าเท่าไร
  chance(r) { const m = this.muzzle(r), u = r.b.velocity;
    if (!r.human && this.adj(r) && r.sol && r.sol.v) { const T = this.target(r), f = this.fort[-r.s], A = this.ahead(f), sg = this.shake(r); return this.odds(f, A[0] + m.x + u.x * .05 + Math.cos(m.a) * r.sol.d - T[0], A[1] + m.z + u.z * .05 - Math.sin(m.a) * r.sol.d - T[2]) * (1 - Math.exp(-.045 / sg / sg)) }   // จุดตกจริงเทียบจุดเล็ง แล้วหักโอกาสมือคลาด
    return this.odds(this.fort[-r.s], m.x + u.x * .05 + Math.cos(m.a) * farOf(r), m.z + u.z * .05 - Math.sin(m.a) * farOf(r)) }
  // โอกาสที่คำนวณได้ บวกลบด้วยผลจริงของลูกก่อน ๆ (bias): ป้อมที่หลบเก่งต้องรอจังหวะที่แน่กว่าเดิม
  sure(r) { let p = this.chance(r); if (!r.human && this.adj(r) && r.sol && r.sol.v) p /= 1 - Math.exp(-.045 / this.shake(r) ** 2);   // ไม่รู้ตัวว่ามือจะคลาด จึงไม่ลังเลเพราะเรื่องนี้
    return r.lv && r.lv.fine ? p + (this.fort[-r.s].bias || 0) * 4 * p * (1 - p) : p }
  // ป้อมที่เล็งอยู่หลบเก่งแค่ไหน 0–1 จากผลของลูกที่ยิงแบบไม่ชัวร์ (ยังไม่มีผล: บอตลาก = เก่ง คนลาก = ปกติ) → โอกาสเข้าที่ยอมยิง [เริ่มต้น, ต่ำสุด, รอหนึ่งวิลดลงเท่าไร]
  nerve(r) { if (!r.lv || !r.lv.fine) return [.76, .36, .22]; const f = this.fort[-r.s], w = this.robots.find(o => o.s === f.s && o.tow), bot = w && !w.human, h = Math.max(bot ? .8 : 0, clamp((.52 - (f.rate ?? (bot ? .3 : .7))) / .2, 0, 1)), m = r.ammo > 7 ? .10 * (1 - h) : 0; return [.90 + .02 * h, .58 + .06 * h - m, .12 - .06 * h + m * .5] }   // ลูกเต็มท้องแล้วยอมยิงง่ายขึ้นหน่อย จะได้ไปเก็บลูกใหม่
  // หัวยิงหมุนไม่ได้ ต้องหมุนทั้งตัว: hd = ทิศที่หุ่นต้องหันเพื่อให้ปากลำตรงเป้า (แบบ 1 ข้างขวา แบบ 2 หน้าหุ่น), yaw = ยังเหลือต้องหมุนอีกเท่าไร
  // miss = ไกลเกินระยะยิงกี่เมตร (ลบ = ใกล้ไป), ok = ยืนตรงนี้แล้วยิงถึงเป้า, block = วิถีชนหอกลาง
  solve(r, move = 0) {
    const own = this.own(r), T = this.target(r); if (!T) return { hd: r.h, yaw: 0, pitch: SHOT.p, v: SHOT.v, d: 0, miss: 0, block: false, ok: false, none: true }
    const [x, y, z] = T, dx = x - r.x - move * r.b.velocity.x, dz = z - r.z - move * r.b.velocity.z, L = Math.max(.3, hyp(dx, dz)), d = Math.max(.1, L - gunD(r)), hd = wrap(Math.atan2(-dz, dx) - gunA(r) - Math.asin(gunS(r) / L)), fort = r.aim === 'fort', yg = y - gunUp(r), lo = fort ? 0 : RANGE(yg, -1), miss = d - (fort ? farOf(r) : d < .8 ? lo : RANGE(yg)), block = this.blocked(r, hd, d - (fort ? .3 : .42));
    if (this.adj(r)) { const v = speedFor(d, yg), B = this.blocked(r, hd, d - (fort ? .3 : r.aim === 'cube' ? .1 : .42), v), [v0, v1] = r.human ? [SHOT.min, SHOT.max] : r.lv.gun; return { hd, yaw: wrap(hd - r.h), pitch: SHOT.p, v, d, miss: v > v1 ? r.human ? d - 3.9 : Math.max(.23, (v - v1) * .5) : v < v0 ? r.human ? -.1 : -.23 : 0, block: B, ok: !B && v <= v1 && v >= v0 } }
    return { hd, yaw: wrap(hd - r.h), pitch: SHOT.p, v: SHOT.v, d, miss, block, ok: !block && Math.abs(miss) < (fort ? .22 : .07) };
  }
  // ทิศที่ต้องหันถ้าไปยืนยิงที่ (x, z)
  face(r, x, z) { const q = Object.create(r); q.x = x; q.z = z; return this.solve(q).hd }
  // ป้าย X บางมาก ใช้มุมจริงของป้ายตอนเช็กว่าลูกผ่านได้ไหม (เฉพาะผู้เล่นที่ปรับแรงยิงตามระยะได้)
  blocked(r, hd, d, v = SHOT.v) {
    const own = this.adj(r), xc = Math.cos(this.xYaw), xs = Math.sin(this.xYaw);
    const n = Math.cos(hd + gunA(r)), c = -Math.sin(hd + gunA(r)), x = r.x + gunD(r) * n, z = r.z + gunD(r) * c;
    const K = SK * (SHOT.v / v) ** 2; for (let u = .05; u < d; u += .04) { const X = Math.abs(x + n * u), Z = Math.abs(z + c * u), Y = TURRET_Y + gunUp(r) + u * ST - K * u * u; if ((X < .34 && Z < .38 && Y > .52 && Y < .74) || (X < .28 && Z < .28 && Y > .62 && Y < 1.02 && (!own || (Math.abs((x + n * u) * xs + (z + c * u) * xc) < .10 && Math.abs((x + n * u) * xc - (z + c * u) * xs) < .27)))) return true } return false;
  }
  // จุดยืนที่ยิงถึงเป้าพอดีและใกล้หุ่นที่สุด (บอต): ไล่ตารางฝั่งเรา [x, z, ทิศ]
  stand(r) {
    const fort = r.aim === 'fort', q = Object.create(r); let best = null, bc = 99;
    for (let ax = .44; ax < 2.02; ax += .06) for (let z = -1.2; z < 1.21; z += .06) {
      const az = Math.abs(z); if ((ax < .74 && az < .60) || (ax > 1.74 && az < .74)) continue; q.x = ax * r.s; q.z = z;
      const o = this.solve(q); if (o.block || Math.abs(o.miss) > (fort ? .15 : .035)) continue; q.h = o.hd; if (this.clear(q)[0] < .04 || this.robots.some(m => m !== r && hyp(m.x - q.x, m.z - q.z) < .62)) continue;
      const c = hyp(q.x - r.x, q.z - r.z) + Math.abs(o.miss) + (fort && this.adj(r) ? 1.6 * Math.max(0, o.d - 2.25, 1.25 - o.d) : 0) + (q.z * r.t < 0 ? .35 : 0); if (c < bc) { bc = c; best = [q.x, q.z, o.hd] }
    } return best;
  }
  muzzle(r, o) { if (r.mega) return megaMuzzle(this, r, o); const M = this.mod(r), [x, z] = this.pt(M, laneF(r, o), (r.twin ? FIRE2 : FIRE).at(-1)[0]); return { x, y: TURRET_Y, z, a: M.h - PI / 2 } }
  // กดได้ตลอด: ล้อเหวี่ยงหมุนรอ ลูกแรกที่สายพานส่งมาถึงถูกยิงทันที (จำคำสั่งไว้ .4 วิ)
  shoot(r, odds = 0) {   // odds = โอกาสเข้าขั้นต่ำที่ยอมยิง (บอต)
    if (!this.running || this.phase === 'auto' || (r.mega && r.mega.X)) return false; r.spin = .5; const own = this.own(r); if (r.human) r.trig = own ? 1.8 : 1; if (!r.ammo) return false; if (r.lock) { if (own && (r.sol.none || (r.aim === 'x' && this.xWon(r.s)))) { r.trig = 0; return false } if (own && r.aim === 'cube') { if (!(r.gt0 > this.t)) r.goal = r.tgt; r.gt0 = this.t + .7; if (r.tgt !== r.goal) { r.trig = 0; return false } } r.aiming = .12; if (Math.abs(r.sol.yaw) > (own ? r.aim === 'fort' ? .02 : .008 : .03) || (own && !r.sol.ok)) return false } if (r.cool > 0) return false;
    if (r.mega) return odds && this.sure(r) < odds ? false : this.salvo(r); if (r.human && (!own || r.aim !== 'x')) return this.salvo(r); if (r.twin) return this.shootTwo(r, odds); const b = r.ready; if (!b || (odds && this.sure(r) < odds)) return false; b.pq = !r.human && r.aim === 'fort' ? this.chance(r) : null; r.ready = null; r.cool = .16; r.trig = 0; b.at = 'fire'; b.vf = .8; b.i = 0; this.more1(r); return true;
  }
  // เทหมดตัว: ลูกใกล้ปากลำออกก่อน เว้นระยะในอากาศอย่างน้อยหนึ่งลูกกับอีกหนึ่งเซนติเมตร ถ้าลูกเยอะจนไม่ทันครึ่งวิ ออกทีละหลายลูกเรียงกัน
  salvo(r) {
    if (r.mega) { const own = this.adj(r) && !r.sol.none; return megaSalvo(this, r, own, own ? clamp(r.sol.v, SHOT.min, SHOT.max) : SHOT.v, own ? r.sol.d : FAR_M) }
    const F = r.twin ? FIRE2 : FIRE, [l0, y0] = F[0], c = laneF(r), A = r.load.filter(o => o.at !== 'fire' && o.at !== 'burst').sort((a, b) => hyp(a.L[0] - c, a.L[1] - y0, a.L[2] - l0) - hyp(b.L[0] - c, b.L[1] - y0, b.L[2] - l0)); if (!A.length || (r.twin && r.ua > HEAD.shot)) return false;
    const own = this.adj(r) && !r.sol.none, v0 = own ? clamp(r.sol.v, SHOT.min, SHOT.max) : SHOT.v, [wide, deep] = r.aim === 'fort' ? [1, 1] : r.aim === 'x' ? [.35, .35] : [.25, 0], gap = SALVO.gap / v0, W = r.twin ? 2 : 1; let w = W; while (w < W * 4 && Math.ceil(A.length / w) * gap > SALVO.t) w += W; const q = w / W, n = Math.ceil(A.length / w), step = clamp(SALVO.t / Math.max(1, n - 1), gap, SALVO.max), d = own ? r.sol.d : FAR;
    A.forEach((o, i) => { const k = i % w; o.at = 'burst'; o.L0 = [...o.L]; o.bt = this.t + SALVO.go + Math.floor(i / w) * step; o.ln = r.twin ? k % 2 : o.ln; const m = Math.floor(k / W); o.bo = q < 2 ? [0, 0] : r.twin ? [0, (m - (q - 1) / 2) * SALVO.gap] : [(m % 2 - .5) * SALVO.gap, q > 2 ? (Math.floor(m / 2) - .5) * SALVO.gap : 0]; { const j = Math.floor(i / w), P = SALVO.at[j % SALVO.at.length]; o.bs = [P[0] * wide / d, 1 + P[1] * deep / d / 2] } o.pq = null });
    r.bv = v0; r.ready = null; r.solo = 0; r.trig = 0; r.cool = SALVO.go + n * step; return true;
  }
  // ยิงคู่: รอให้ครบสองรางแล้วปล่อยพร้อมกัน เหลือลูกเดียวหรือรออีกลูกเกินครึ่งวินาทีจึงยิงเดี่ยว
  shootTwo(r, odds) {
    const C = r.load.filter(o => o.at === 'cham'); if (!C.length || r.ua > HEAD.shot || (C.length < 2 && r.ammo > 1 && r.solo < .5) || (odds && this.sure(r) < odds)) return false; const pq = !r.human && r.aim === 'fort' ? this.chance(r) : null;
    for (const b of C) { b.pq = pq; b.at = 'fire'; b.vf = .8; b.i = 0 } r.ready = null; r.solo = 0; r.cool = .16; r.trig = 0; this.more1(r); return true;
  }
  // ลูกพ้นล้อเหวี่ยง: ออกจากปากลำด้วยความเร็วตามคำตอบวิถีล่าสุด
  launch(r, b) {
    r.load.splice(r.load.indexOf(b), 1); r.ammo = r.load.length; this.stat[r.s].shot++;
    const bo = b.bo, own = (this.own(r) && r.sol.ok) || !!bo, m = this.muzzle(r, b), g = () => (Math.random() + Math.random() - 1), er = own ? .002 : r.err, bs = bo ? b.bs : [0, 1]; let v = bs[1] * (own ? bo && !this.own(r) ? r.bv : r.sol.ok ? r.sol.v : r.bv : SHOT.v) * (1 + g() * er); const p = SHOT.p; let a = m.a + bs[0] + g() * er * 1.6, c = v * Math.cos(p);
    const far = !r.human && this.adj(r) && r.sol.ok; if (far) { const G = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * PI * Math.random()), sg = this.shake(r); r.wob = [0, 1].map(i => .55 * ((r.wob || [0, 0])[i]) + .835 * G()); const [l, q] = r.wob.map(w => clamp(w * sg, -.40, .40)); v = r.sol.v * (1 + q / r.sol.d / 2); a = m.a + l / r.sol.d; c = v * Math.cos(p) }
    if (bo) { const u = bo[1] * Math.sin(p); m.x += bo[0] * Math.sin(m.a) - u * Math.cos(m.a); m.z += bo[0] * Math.cos(m.a) + u * Math.sin(m.a); m.y += bo[1] * Math.cos(p); b.bo = null }
    this.live(b, m.x, m.y, m.z, c * Math.cos(a), v * Math.sin(p), -c * Math.sin(a), r.s); b.rob = null; b.gun = r; b.t0 = this.t; b.kn = own && r.aim === 'cube' ? r.tgt : null; b.hu = r.human && !this.own(r); if (b.pq != null) (this.fort[-r.s].log ||= []).push([b, b.pq, this.t]); this.shotBy(r, b); this.say('shot', { r });
  }
  drive(r, vx, vz, w) { r.cmd.vx = vx; r.cmd.vz = vz; r.cmd.w = w }
  // ข้างหุ่นล้ำเข้าไปในช่องวางบล็อกแล้วเลื่อนตามแนวโต๊ะจะติดผนังช่อง: ถอยห่างโต๊ะให้พ้นปากช่องก่อน
  unslot(r) {
    const s = r.s, m = Math.min(...[[-.17, -.29], [-.17, .215], [.25, -.29], [.25, .215]].map(w => this.pt(r, ...w)[0] * s)); if (m > .128 || Math.abs(r.z) > 1.4) return;
    r.cmd.vx = s * Math.max(r.cmd.vx * s, .45); if (m < .112) r.cmd.vz *= .2;
  }
  // รอบสุดท้าย: ห้ามดันบล็อกที่ยังต้องใช้ไปซุกใต้ชั้นหมุด (เข้าไปแล้วไม่มีใครเอาออกได้) ยกเว้นก้อนที่กำลังจะดูด
  spareShelf(r) {
    const s = r.s, v = r.b.velocity, X = r.tow ? 1.4 : 1.55; if (v.x * s < .02 && r.cmd.vx * s < .02) return;
    for (const j of this.items) { if (j.kind !== 'letter' || j.own !== s || j.st !== 'free' || j.res === r || j.p.y > .13 || j.p.x * s < X || Math.abs(j.p.z) > .68) continue; const [f, l] = this.loc(r, j.p.x, j.p.z); if (f > -.26 && f < .43 && l > -.37 && l < .30 && j.p.x * s > r.x * s) { r.cmd.vx = Math.min(r.cmd.vx * s, 0) * s; v.x = Math.min(v.x * s, .05) * s; return } }
  }
  // บอตหลบผู้เล่นฝั่งเดียวกัน: ใกล้เกินให้ถอยออก ผู้เล่นพุ่งเข้าหาให้เบี่ยงข้างเปิดทางตั้งแต่ไกลกว่า
  // ช่องว่างจริงระหว่างตัวหุ่นสองคัน (ลบ = เบียดกันอยู่) และทิศที่ r จะห่างออกจาก o
  gapTo(r, o) {
    const [x, z] = this.pt(r, ...mid(r)), [X, Z] = this.pt(o, ...mid(o)), c = Math.cos(r.h), n = Math.sin(r.h), C = Math.cos(o.h), N = Math.sin(o.h), dx = x - X, dz = z - Z; let best = [-9, 0, 0];
    for (const [a, b] of [[c, -n], [n, c], [C, -N], [N, C]]) { const d = dx * a + dz * b, g = Math.abs(d) - .247 * (Math.abs(a * c - b * n) + Math.abs(a * C - b * N)) - .246 * (Math.abs(a * n + b * c) + Math.abs(a * N + b * C)); if (g > best[0]) best = [g, Math.sign(d) * a, Math.sign(d) * b] } return best;
  }
  // ใครมีทางก่อน: กำลังกลับเขตเริ่มต้น > ลากป้อม > กำลังปัด/คีบ/พ่นของ > ถือของ > ตัวเปล่า
  rank(r) { return (r.hm && this.phase === 'manual' && !this.inStart(r) ? 9 : r.tow ? 8 : r.sweep > 0 || r.push > 0 || r.rel || r.work > this.t ? 6 : r.held || r.bay.length ? 3 : 1) + (r.n ? 0 : .5) }
  // บอตคู่เดียวกันเดินเผื่อกัน: เบรกก่อนถึงตัวเพื่อน เดินอ้อมข้าง คันที่ความสำคัญน้อยกว่าเปิดทางให้ก่อนจะชน
  part(r) {
    const o = this.robots.find(o => o !== r && o.s === r.s), c = r.cmd; r.wx = c.vx; r.wz = c.vz; r.wv = hyp(c.vx, c.vz); if (!o || o.human) return; const [g, nx, nz] = this.gapTo(r, o); if (g > .5) return;
    const park = this.phase === 'manual' && r.hm && o.hm && (this.inStart(r) || this.inStart(o)), low = !park && this.rank(r) < this.rank(o), i = c.vx * nx + c.vz * nz, m = Math.max(0, g - (park ? .006 : .035)) * 4, come = (o.wx || 0) * nx + (o.wz || 0) * nz;
    if (-i > m) { const cut = -i - m; c.vx += cut * nx; c.vz += cut * nz; if (low && r.wv > .3) { const k = Math.sign(c.vx * -nz + c.vz * nx) || (r.n ? 1 : -1); c.vx += -nz * k * cut * .6; c.vz += nx * k * cut * .6 } }
    if (low && come > .1 && g < .3) this.yieldTo(r, o, { x: o.wx, z: o.wz });
    if (g < .05 && !r.tow) { const q = Object.create(r); q.h = r.h + Math.sign(c.w) * .08; if (this.gapTo(q, o)[0] < g - .002) c.w *= clamp(g / .05, 0, 1) }   // หมุนแล้วมุมจะไปเกี่ยวเพื่อน: รอให้ห่างก่อน
  }
  // ผู้เล่นยกหุ่นข้ามมาอยู่ฝั่งนี้: เบรกก่อนถึงตัวแล้วอ้อมข้าง ไม่พุ่งอัดหุ่นเขาเข้าโต๊ะ
  guest(r) {
    const o = this.robots.find(o => o.human && o.mega && o.s !== r.s && (o.y || o.x * r.s > -.12)); if (!o) return; const [g, nx, nz] = this.gapTo(r, o), c = r.cmd; if (g > .6) return;
    const i = c.vx * nx + c.vz * nz, m = Math.max(0, g - .05) * 3; if (-i > m) { const cut = -i - m, k = Math.sign(c.vx * -nz + c.vz * nx) || 1; c.vx += cut * nx - nz * k * cut * .6; c.vz += cut * nz + nx * k * cut * .6 } if (g < .04) { c.vx += nx * .15; c.vz += nz * .15 }
    if (g < .06 && !r.tow) { const q = Object.create(r); q.h = r.h + Math.sign(c.w) * .08; if (this.gapTo(q, o)[0] < g - .002) c.w = 0 }
  }
  yieldTo(r, o = this.robots.find(o => o !== r && o.s === r.s && o.human), u = o && o.b.velocity) {
    if (!o) return;
    const dx = r.x - o.x, dz = r.z - o.z, d = hyp(dx, dz) || .01, nx = dx / d, nz = dz / d, come = u.x * nx + u.z * nz, N = r.held || o.held ? .72 : .66, R = come > .15 ? 1.0 : N; if (d > R) return;   // ก้ามยื่นข้างซ้าย จึงเผื่อระยะมากขึ้นเมื่อถือของ
    if (r.tow) r.tow = null; const c = r.cmd, k = clamp((R - d) / .25, 0, 1), into = c.vx * nx + c.vz * nz; if (into < 0) { c.vx -= into * nx; c.vz -= into * nz }
    // ลองหนี 16 ทิศ เลือกทิศที่ห่างผู้เล่นที่สุดโดยไม่ชนกำแพง โต๊ะ หรือป้อม
    const f = this.fort[r.s], ox = o.x + u.x * .3, oz = o.z + u.z * .3; let best = -9, ex = 0, ez = 0;
    for (let i = 0; i < 16; i++) {
      const a = i * PI / 8, cx = Math.cos(a), cz = Math.sin(a), px = r.x + cx * .4, pz = r.z + cz * .4, ax = px * r.s; let q = hyp(px - ox, pz - oz) + .06 * (cx * r.b.velocity.x + cz * r.b.velocity.z);
      q -= 3 * (Math.max(0, .45 - ax) + Math.max(0, ax - 1.95) + Math.max(0, Math.abs(pz) - 1.2) + Math.max(0, .62 - hyp(px - f.x, pz - f.z))); q -= 1.5 * Math.max(0, .55 - hyp(r.x + cx * .15 - o.x, r.z + cz * .15 - o.z)); if (q > best) { best = q; ex = cx; ez = cz }
    }
    c.vx = c.vx * (1 - k) + ex * 1.2 * k; c.vz = c.vz * (1 - k) + ez * 1.2 * k;
    if (d < N) { c.w *= clamp((d - .52) / .12, 0, 1); const i = c.vx * nx + c.vz * nz; if (i < .1) { c.vx += (.1 - i) * nx; c.vz += (.1 - i) * nz } }   // ชิดกันแล้ว: ห้ามมีแรงดันเข้าหาผู้เล่น ไถลออกข้างแทน
  }
  // บอตสองคันดันกันจนไม่ขยับเกินครึ่งวินาที: คันที่สอง (หรือคันที่ติดหุ่นผู้เล่น) เปิดทางให้ก่อน
  unjam(r) {
    const o = this.robots.find(o => o !== r && o.s === r.s); if (!o) return; const c = r.cmd, v = r.b.velocity; r.jam = (r.wv ?? hyp(c.vx, c.vz)) > .15 && hyp(v.x, v.z) < .05 && hyp(r.x - o.x, r.z - o.z) < .74 ? (r.jam || 0) + DT : Math.max(0, (r.jam || 0) - DT / 2);
    if (r.jam > .5 && (o.human || this.rank(r) < this.rank(o))) { r.jam = 0; r.yld = this.phase === 'manual' && r.hm && this.inStart(r) ? 0 : .8 } if ((r.yld = (r.yld || 0) - DT) > 0) this.yieldTo(r, o);
  }
  // ก้ามจับ: หัวก้ามเลื่อนขึ้นลงอย่างเดียว ขาหนีบสองข้างเลื่อนเข้าหากันดันของมาอยู่กลางก้าม ตอนวางลดของลงจนถึงที่แล้วค่อยคลาย
  hand(r) {
    const grip = d => r.close = clamp(r.close + d * DT / (r.twin && d < 0 ? .12 : .24), 0, 1); r.cb = r.hd ? r.hd.cb : 0;
    const real = r.held && r.held.kind === 'cone' && r.human && this.phase !== 'auto'; if (r.held && r.held.ph && !real) this.stiff(r.held);
    if (real) this.clasp(r, r.held); else if (r.held) {
      const it = r.held, F = it.from; F[3] += DT; r.gw = HALF[it.kind]; if (!it.d) { const [u, v] = this.gl(r, F[0], F[2]); it.d = [u - armR(r), v]; it.y0 = wrap(it.yaw - r.h - it.yo) }
      grip(1); it.k = Math.min(1, it.k + DT * 6); const e = 1 - it.k, [x, z] = this.gp(r, armR(r) + it.d[0], it.d[1] * e); it.p.set(x, F[1] * e + (r.lift + (GRIP[it.kind] || 0)) * it.k, z); it.yaw = r.h + it.yo + it.y0 * e;
    } else if (r.rel) {
      const it = r.rel, a = it.a; if (it.st === 'anim' && a.sp) { r.close = 1; r.lockZ = Math.max(r.lockZ, .02) } else if (it.st === 'anim' && a.by) this.lower(r, it, a); else if (it.st === 'anim' && !a.k.fix && a.t < .98) r.lift = clamp(it.p.y - (GRIP[it.kind] || 0), .07, r.max); else { grip(-1); r.lockZ = Math.max(r.lockZ, .02); if (r.close < .05) r.rel = null }
    } else if (r.snap > 0) { r.snap -= DT; r.gw = .034; grip(1) } else { if (r.close <= 0) r.gw = .06; grip(-1) }
  }
  // ผู้เล่นถือกรวย: กรวยยังเป็นวัตถุในฟิสิกส์ ขาหนีบดึงให้ตามก้ามด้วยแรงจำกัด ชนหัวเสาแล้วจึงค้าง เอียง หรือหลุดได้จริง
  // ph = ท่าของกรวยเทียบก้าม: f, u = เยื้องหน้าหลัง/ยื่นออกข้าง, h = สูงกว่าก้าม, q = ทิศ, jam = กดค้างตอนติดมานานเท่าไร, on = หัวเสาอยู่ในรูกรวยแล้ว
  clasp(r, it) {
    const b = it.b, p = b.position, v = b.velocity, w = b.angularVelocity, F = it.from, Y = new C.Quaternion(); Y.setFromEuler(0, r.h, 0);
    if (!it.ph) {
      const q = new C.Quaternion(); if (it.k > 0) q.setFromEuler(0, it.yaw, 0); else q.copy(it.q0); const [f, l] = this.loc(r, it.p.x, it.p.z), up = q.vmult(YAX).y > .8;
      it.ph = { f: f - armF(r), u: -l, u0: Math.min(-l, .278), h: it.p.y - r.lift, q: Y.conjugate().mult(q), jam: 0, on: false, ey: 0, gw: up ? HALF.cone : Math.min(.072, this.girth(r, it)) };
      p.copy(it.p); b.quaternion.copy(q); v.copy(r.b.velocity); v.y = 0; w.set(0, 0, 0); b.material = this.mP; b.allowSleep = false; for (const s of b.shapes) s.collisionFilterMask = ~(G.GRIP | G.ROB); if (!b.world) this.w.addBody(b); b.wakeUp();
    }
    const P = it.ph; F[3] += DT; r.gw = P.gw; r.close = clamp(r.close + DT / .24, 0, 1); if (r.close > .35) P.f *= 1 - 10 * DT; it.k = 1;
    const c = Math.cos(r.h), n = Math.sin(r.h), [pf, pl] = this.loc(r, p.x, p.z), post = this.postAt(p.x, p.z), d = post ? hyp(p.x - post[0], p.z - post[1]) : 9, up = b.quaternion.vmult(YAX).y, under = p.y - .085;
    P.on = d < .06 && up > .8 && (P.on || under > D.postY - .012); const deck = post ? .042 + (post[2] ? .172 : 0) : 0, home = P.on && under < deck + .008;   // home = ฐานวางสุดเสาแล้ว
    if (P.on && under < D.postY - .004) { const [gf, gl] = this.loc(r, post[0], post[1]), e = v => clamp(v, -.01, .01) * 9 * DT; P.cf = clamp((P.cf || 0) + e(gf - armF(r) - P.f - (P.cf || 0)), -.018, .018); P.u += e(-gl - P.u) } else P.cf = (P.cf || 0) * (1 - 6 * DT);   // รูสวมหัวเสาแล้ว: ยางก้ามให้ตัว ผนังรูพากรวยเข้าศูนย์เสาไม่เกิน 18 มม.
    if (r.twin && r.close >= 1 && !P.on && Math.abs(P.u - RACK.u) > 1e-4 && (r.rk.q || up > .97)) { const k = clamp(RACK.u - P.u, -.16 * DT, .16 * DT); P.u += k; P.u0 = Math.min(P.u0, P.u) }   // สายพานที่หน้าขาหนีบดึงกรวยเข้ามาชิดตัว ทุกใบจึงอยู่ห่างหุ่นเท่ากัน
    r.cb = 0; if (r.twin && r.close >= 1 && !P.on && (!r.rk.q || (r.rk.q === 'feed' && r.rk.s > 3)) && up > .97 && Math.abs(P.h - CONE.h) > 5e-4 && !P.stuck) { P.h += clamp(CONE.h - P.h, -CONE.up * DT, CONE.up * DT); r.cb = CONE.up * Math.sign(CONE.h - P.h) }
    let ef = armF(r) + P.f + P.cf - pf, eu = P.u + pl, ey = r.lift + P.h - p.y; P.ey = ey;
    if (Math.abs(eu) > .003) { P.u = clamp(P.u - eu + Math.sign(eu) * .003, P.u0, .35); eu = P.u + pl } if (P.u > Math.max(.29, P.u1 ||= P.u) + .034) return this.slip(r, 1);   // ดึงออกข้าง: กรวยไถลในก้ามจนหลุดปลายขาหนีบ
    // กรวยค้ำเสาอยู่ หุ่นดันต่อไม่ได้
    const hold = (e, x, z) => { if (Math.abs(e) < (P.on ? .004 : .008)) return; const g = Math.sign(e), u = r.b.velocity, q = (u.x * x + u.z * z) * g, k = Math.min(.004, (Math.abs(e) - .004) * (P.on ? .09 : .5)) * g; if (q > 0) { u.x -= q * g * x; u.z -= q * g * z } r.b.position.x -= k * x; r.b.position.z -= k * z }; hold(ef, c, -n); hold(-eu, n, c);
    // กดลงทั้งที่ติด: ลิฟต์ค้าง กดต่อราวครึ่งวินาทีกรวยดีดหลุดจากก้าม (วางราบบนพื้นหรือสุดโคนเสาแล้วไม่นับ)
    const push = r.want < r.lift - .002 && ey < -.003, flat = home || (up > .998 && !post); P.home = home; P.stuck = ey < -.003 && !flat; P.jam = push && !flat ? P.jam + DT : Math.max(0, P.jam - 2 * DT); if (P.jam > .55) return this.slip(r, 2);
    if (ey > .02) { P.h -= ey - .02; if ((P.lost = (P.lost || 0) + ey - .02) > .03) return this.slip(r, 0) }
    const q = Y.mult(P.q).mult(b.quaternion.conjugate()), g = q.w < 0 ? -2 : 2, tilt = 2 * Math.acos(Math.min(1, Math.abs(q.w))); if (tilt > .5 || hyp(ef, eu, ey) > .06) return this.slip(r, 0);
    if (r.close >= 1) { const e = (q.x * n + q.z * c) * g, y = q.y * g, a = hyp(e, y), s = w.x * n + w.z * c; if (a > 1e-5) { const R = new C.Quaternion(); R.setFromAxisAngle(V(e * n / a, y / a, e * c / a), a * .5); R.mult(b.quaternion, b.quaternion); b.quaternion.normalize() } w.x -= s * n; w.z -= s * c; w.y = r.b.angularVelocity.y; const t = (q.x * c - q.z * n) * g, o = Math.abs(t) - .09; if (o > 0) { const R = new C.Quaternion(), z = Math.sign(t), k = w.x * c - w.z * n; R.setFromAxisAngle(V(z * c, 0, -z * n), o * .5); R.mult(b.quaternion, b.quaternion); b.quaternion.normalize(); if (k * z < 0) { w.x -= k * c; w.z += k * n } } }   // ขอบล่างของนิ้วยันฐานกรวยไว้ กรวยจึงเอียงในระนาบนิ้วได้ราว 5 องศา   // แผ่นนิ้วแบนหนีบหน้าหลังอยู่ กรวยเอียงไปหน้า/หลังหรือบิดในก้ามไม่ได้
    const U = r.b.velocity, W = r.b.angularVelocity.y, dx = p.x - r.x, dz = p.z - r.z, k = 80, ex = ef * c - eu * n, ez = -ef * n - eu * c, add = (o, a, t, m) => { o[a] += clamp(t - o[a], -m, m) };
    const m = P.on ? .08 : .7, ks = P.on ? 22 : k; add(v, 'x', U.x + W * dz + ex * ks, m); add(v, 'z', U.z - W * dx + ez * ks, m);   // รูสวมเสาแล้ว: ยางก้ามยอมให้เสาดันกรวยเข้าศูนย์ได้เล็กน้อย
    const lv = (r.lift - (P.l0 ?? r.lift)) / DT; P.l0 = r.lift; v.y += 9.81 * DT; v.y += clamp(ey * k + lv - v.y, -.22, .5); add(w, 'x', q.x * g * 50, 2.2); add(w, 'y', W + q.y * g * 50, 1.5); add(w, 'z', q.z * g * 50, 2.2);
  }
  /* ---------- ถาดพักกรวย ---------- */
  // ปุ่มฟีดกรวย: ก้ามถือกรวยอยู่ = เอาไปพักบนถาด, ก้ามว่างและถาดมีกรวย = เลื่อนกรวยมาส่งให้ก้าม
  feed(r, quiet) {
    const k = r.rk, no = t => { if (!quiet) this.say('info', { txt: t }); return false }; if (!k) return no(r.mega ? 'หุ่นแบบ 3 ดูดกรวยเก็บไว้ด้านหลังเอง ไม่ต้องใช้ถาด' : 'ถาดพักกรวยมีในหุ่นแบบ 2'); if (!this.running || this.phase === 'auto' || k.q || r.rel || r.hd.m || (r.let > 0 && !(k.go > this.t)) || r.off) return false;
    const it = r.held, P = it && it.ph, T = RACK, A = r.top, N = k.it ? k.top ? 2 : 1 : 0; let join = false;
    if (it && it.kind !== 'cone') return no('ถาดพักได้เฉพาะกรวย');
    if (it || A) {
      const n = (it ? 1 : 0) + (A ? 1 : 0); if (N === 2) return no(n === 2 ? 'กรวยเต็มแล้ว ในก้าม 2 ในถาด 2 — ไปพ่นลงเสาก่อน' : 'ถาดเต็มแล้ว 2 ใบ — คีบอีกใบมาซ้อนในก้ามได้'); if (N && n === 2) return no('ในก้ามมีคู่แล้ว ถาดมีอีก 1 ใบ — ไปพ่นลงเสาก่อน'); if (N && it) return no('รอสายพานดูดกรวยขึ้นชั้นบนก่อน'); join = !!N;
      if (it) { if (!P || r.close < 1) return false; if (P.on) return no('กรวยสวมเสาอยู่ ยกให้พ้นเสาก่อน'); if (it.b.quaternion.vmult(YAX).y < .97) return no('กรวยเอียง เอาไปพักบนถาดไม่ได้ — วางแล้วคีบใหม่'); if (P.h > .034 || T.y + .085 + T.up - P.h > r.max) return no('คีบไม่ถูกระดับ — วางลงแล้วคีบกลางตัวกรวย') }
    } else if (!N) return no('ถาดยังไม่มีกรวย — คีบกรวยก่อนแล้วกดเก็บเข้าถาด');
    if (!this.rackFree(r)) return no('ที่ข้างหุ่นไม่พอให้ถาดเลื่อน — ถอยออกก่อน'); k.q = (it || A) && !join ? 'stow' : 'feed'; k.then = join; k.s = 0; k.t = 0; return true;
  }
  // ขับเลยเข้ามุมลึกไป มุมโครงสนามกันไม่ให้เข้าชิดโต๊ะ: ตอนผู้เล่นกดเข้าหากรวยใบริม ถอยให้พอดีเอง
  // ผู้เล่นกดปัดแล้วดันเข้าหากรวยบนโต๊ะ: ถ้าหุ่นติดเสาหอกลาง หรือกรวยอยู่ปลายใบพอดี หุ่นไถลข้างช้า ๆ จนพ้นเสาและกรวยอยู่ใต้ใบ (คืนความเร็วไปทางขวาหุ่น)
  // ปัดทั้งแถวในจังหวะเดียว (เฉพาะผู้เล่น กดปัดค้างพร้อมดันหน้าเข้าโต๊ะ): ของ 4 ชิ้นบนโต๊ะครึ่งหนึ่งกว้างกว่าหุ่น 50 ซม. หุ่นจึงไล่ปัดบล็อกและกรวยไปตามแถวเองจนหมด ปล่อยปุ่มใดปุ่มหนึ่ง = หยุดทันที
  // แบบ 2: ดูดบล็อกเข้าตัวแล้วยกหัวข้ามไปก้อนถัดไปโดยไม่ถอย กรวยเกี่ยวทีละใบแล้วถอยให้ตก · แบบ 1: เกี่ยวทีละคู่ ถอยให้ตกพื้น แล้วเลื่อนไปคู่ถัดไป — คืนความเร็ว [vx, vz] หรือ null = ขับปกติ
  rowRun(r) {
    const c = Math.cos(r.h), n = Math.sin(r.h), f = r.cmd.vx * c - r.cmd.vz * n, l = r.cmd.vx * n + r.cmd.vz * c, no = () => { r.row = null; return null }; r.hop = 0;
    if (!r.human || this.phase === 'auto' || !(r.jk > this.t) || r.tow || r.rel || r.held || r.pend > 0 || r.aiming > 0 || r.trig > 0 || Math.abs(r.cmd.w) > .01 || f < .1 || Math.abs(l) > .1 || Math.abs(n) > .2 || r.x * c > 0) return no();
    const g = Math.sign(c), X = Math.abs(r.x), tw = r.twin, m = tw ? TWIN.lane : (SPAN[0] + SPAN[1]) / 2, at = r.z + m * g, w = r.row, off = (z, e) => clamp((z - at) * e, -.8, .8), cone = i => i.kind === 'cone'; if (X > (w ? .70 : .62)) return no();
    const A = this.items.filter(i => i.st === 'free' && this.sweepable(r, i) && !(i.kind === 'letter' && i.own !== r.s) && Math.abs(i.p.x) < .19 && i.p.y > .25 && i.p.z * r.z > 0 && !(tw && !cone(i) && r.bay.length >= BAY2) && !(w && w.no[i.id] > 1)).sort((a, b) => a.p.z - b.p.z), back = () => [-g * clamp((.58 - X) * 8, 0, .8), 0];
    if (tw && w && r.bay.some(i => i.fl > 1)) { r.hop = this.t + .03; return [g * .1, 0] }   // บล็อกกำลังพลิกลงช่อง: จอดชิดโต๊ะรอ ถอยตอนนี้บล็อกจะหล่น
    if (!A.length) return w ? w.up ? back() : tw ? null : back() : no();   // หมดแถว: ถอยให้ชิ้นสุดท้ายพ้นโต๊ะแล้วจอดรอ
    const k = A.reduce((b, i, j) => Math.abs(i.p.z - at) < Math.abs(A[b].p.z - at) ? j : b, 0); let a = k, b = k; while (a > 0 && A[a].p.z - A[a - 1].p.z < .32) a--; while (b < A.length - 1 && A[b + 1].p.z - A[b].p.z < .32) b++;
    const G = w ? A : A.slice(a, b + 1), d = Math.abs(A[k].p.z - at); if (!w && (G.length < 2 || d > (tw ? .24 : .36))) return null;
    const W = r.row = w || { n: 0, up: 0, t: 0, no: {}, it: null };
    if (W.up) { if (X < .50 || (X < .62 && W.it.some(i => A.includes(i) && Math.abs(i.p.x) > .05))) return [-g * (tw ? .62 : .5), 0]; W.up = 0; for (const i of W.it) W.no[i.id] = (W.no[i.id] || 0) + (A.includes(i) ? 1 : 0); W.it = null }
    let P = W.it && W.it.filter(i => A.includes(i)); if (!P || !P.length) {
      const end = L => Math.abs(L[0].p.z - at) < Math.abs(L[L.length - 1].p.z - at) ? 0 : 1;
      if (tw) {   // บล็อกก่อนกรวย (เข้าตัวเลย ไม่ขวางทาง) ข้างที่เหลือน้อยกว่าก่อน · กรวยไล่จากซ้ายไปขวาของหุ่นเสมอ ใบที่ตกแล้วจะอยู่นอกแนวตัวหุ่นด้านซ้าย
        const B = G.filter(i => !cone(i)); if (!w) P = [A[k]]; else if (B.length) { const j = B.reduce((b, i, q) => Math.abs(i.p.z - at) < Math.abs(B[b].p.z - at) ? q : b, 0), d = B[j].p.z - at; P = [Math.abs(d) > .05 && d > 0 && j > 0 && j < B.length - j && B[j - 1].p.z > at - .30 ? B[j - 1] : Math.abs(d) > .05 && d < 0 && j < B.length - 1 && B.length - 1 - j < j && B[j + 1].p.z < at + .30 ? B[j + 1] : B[j]] } else P = [g > 0 ? G[0] : G[G.length - 1]];
      }
      else if (!w && G.length > 1) { const q = k - a, u = G.length % 2 ? q === 0 ? 0 : q === G.length - 1 || A[k].p.z < at ? q : q - 1 : q - q % 2, v = Math.min(u, G.length - 2); P = [G[v], G[v + 1]] }   // ชิ้นที่ผู้เล่นเล็งอยู่ต้องอยู่ในคู่แรกเสมอ
      else { const e = end(G), q = e ? G.length - 1 : 0, u = G[q + (e ? -1 : 1)]; P = u && Math.abs(u.p.z - G[q].p.z) < .26 ? [G[q], u] : [G[q]] } W.it = P; W.t = 0;
    }
    // จุดยืน: กึ่งกลางของที่จะปัด ขยับได้ไม่เกิน 6 ซม. เพื่อหลบของที่ตกอยู่บนพื้นหน้าโต๊ะไม่ให้ค้ำหน้าหุ่น
    if (X > .45 || W.z == null || W.zi !== P[0].id) { const z0 = P.reduce((v, i) => v + i.p.z, 0) / P.length, [bl, br] = tw ? [-.129, .138] : [-.215, .215], F = this.items.filter(i => i.st === 'free' && i.p.y < .16 && i.p.x * r.x > 0 && Math.abs(i.p.x) > .1 && Math.abs(i.p.x) < .42 && Math.abs(i.p.z - z0) < .45); let q = 9; for (const u of [0, .015, -.015, .03, -.03, .045, -.045, .06, -.06]) { const v = TABZ(z0 + u - m * g, g, tw), a = v + Math.min(bl * g, br * g), b = v + Math.max(bl * g, br * g), k = F.reduce((n, i) => n + Math.max(0, Math.min(b, i.p.z + .068) - Math.max(a, i.p.z - .068)), 0) * 10 + Math.abs(u); if (k < q - 1e-6) { q = k; W.z = v + m * g } } W.zi = P[0].id }
    const z = W.z, e = z - at, hard = P.some(cone) || !tw;
    if (tw && !hard && !A.some(i => cone(i) && (i.p.z - at) * (i.p.z - z) < .002)) { if (Math.abs(e) > .035) { r.hop = this.t + .03; if (r.ua < HEAD.up.top - .035) return [g * (X > .42 ? Math.min(f, .5) : .1), 0] } return [g * Math.min(f, .5), off(z, 9)] }
    if (Math.abs(e) > .03) { if (tw) r.hop = this.t + .03; if (!W.n && X > .42) return [X > .46 ? g * Math.min(f, .5) : 0, off(z, 9)]; return X < .57 ? [-g, X > .52 ? off(z, 7) : 0] : [0, off(z, 7)] }   // ถอยให้พ้นของที่เพิ่งตกก่อนเลื่อนข้าง
    const on = X < (tw ? .325 : .30) || Math.abs(r.b.velocity.x) < .05 && X < .42; W.t = on && Math.abs(r.ua - r.upTo) < .015 ? W.t + DT : on ? W.t + DT * .4 : 0; if (hard && W.t > (P.some(cone) ? .18 : .10)) { W.up = W.n = 1; W.t = 0 } return [g * Math.min(f, X > .40 ? 1 : .6), off(z, 7)];
  }
  slipBy(r) {
    if (!r.human || this.phase === 'auto' || !(r.sweep > 0) || r.tow || r.rel || Math.abs(r.cmd.w) > .01) return 0; const c = Math.cos(r.h), n = Math.sin(r.h), f = r.cmd.vx * c - r.cmd.vz * n, l = r.cmd.vx * n + r.cmd.vz * c; if (f < .1 || Math.abs(l) > .1 || Math.abs(n) > .2 || r.x * c > 0) return 0;
    const [L0, L1] = r.twin ? HEAD.L : SPAN, [E0, E1] = r.twin ? [-.124, .114] : [-.294, .222]; let t = null, nb = 9; for (const i of this.items) if (i.kind !== 'cone' && this.sweepable(r, i)) { const [u, v] = this.loc(r, i.p.x, i.p.z); if (u > .15 && u < .60) nb = Math.min(nb, Math.abs(v - (L0 + L1) / 2)) } else if (i.kind === 'cone' && this.sweepable(r, i) && i.b.quaternion.vmult(YAX).y > .8) { const [u, v] = this.loc(r, i.p.x, i.p.z); if (u > .15 && u < .60 && v > L0 - .25 && v < L1 + .25 && (t === null || Math.abs(v - (L0 + L1) / 2) < Math.abs(t - (L0 + L1) / 2))) t = v } if (t === null) return 0;   // บล็อกอยู่ตรงกลางกว่ากรวย = ผู้เล่นเล็งบล็อก ไม่ไถลไปหากรวย
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const [u, v] = this.loc(r, a * .1, b * .3), e = .0145; if (u < .12 || u > .52 || v < E0 - e || v > E1 + e) continue; const to = v < t ? v - (E0 - e) : v - (E1 + e), q = t - to; if (Math.abs(to) < .27 && q > L0 - .01 && q < L1 + .01) return clamp(to * 12, -.45, .45) }
    const k = t < L0 + .02 ? t - L0 - .02 : t > L1 - .02 ? t - L1 + .02 : 0; return Math.abs(k) < .06 && nb > Math.abs(t - (L0 + L1) / 2) ? clamp(k * 12, -.25, .25) : 0;
  }
  cornerIn(r) {
    if (!r.twin || !r.human || this.phase === 'auto' || r.held || r.tow || r.rel || r.rk.q || Math.abs(r.cmd.w) > .01) return 0; const c = Math.cos(r.h), n = Math.sin(r.h), f = r.cmd.vx * c - r.cmd.vz * n, l = r.cmd.vx * n + r.cmd.vz * c; if (l > -.15 || Math.abs(f) > -l * .5) return 0;
    for (const i of this.items) { if (i.kind !== 'cone' || i.st !== 'free' || Math.abs(i.p.y - GRIP.cone - r.lift) > .05) continue; const [q, w] = this.loc(r, i.p.x, i.p.z), u = -w, v = q - TWIN.gf, d = u - .240; if (u < .28 || u > .60 || v < -.060 || v > .066 || this.lying(i)) continue; if (this.solid(r, [.20, .3296, .04, .36, -.09 - d, .084 - d]) > 1e-3) return -.30; if (v > -.030 && this.solid(r, [-.1665, -.05, .04, .36, -.125 - d, .125 - d]) > 1e-3) return .30 } return 0;
  }
  // กรวยใบริมโต๊ะที่หุ่นเดินหน้าไปตรงไม่ได้เพราะติดโครงสนาม
  edge(r) {
    let best = null; for (const i of this.items) {
      if (i.kind !== 'cone' || i.st !== 'free' || Math.abs(i.p.y - GRIP.cone - r.lift) > .05 || !this.usable(r, i) || this.lying(i)) continue; const [f, l] = this.loc(r, i.p.x, i.p.z), u = -l, v = f - TWIN.gf, d = u - .240;
      if (u < .17 || u > .46 || v < (r.slx > .01 ? .015 : .030) || v > SLIDE.max + .020 || (best && u > best.u) || this.solid(r, [.20 + v, .3296 + v, .04, .36, -.09 - d, .084 - d]) < .002) continue; best = { it: i, u, v };
    } return best;
  }
  // ขาหนีบจะเบียดของชิ้นอื่นมากขึ้นไหมถ้าก้ามเลื่อนไปอีก d
  squash(r, d) {
    const wide = r.rel ? (r.gw || .06) + .006 : .077, p = wide + ((r.gw || .06) - wide) * r.close, F = r.held ? [[-p - CONE.t, p + .006]] : [[p, p + .006], [-p - CONE.t, -p]], U = r.held ? .252 : .199;
    return this.items.some(i => { if (i === r.held || i === r.top || i.kind === 'flag' || (i.st !== 'free' && i.st !== 'fixed') || Math.abs(i.p.y - r.lift - .02) > .125) return false; const [u, v] = this.gl(r, i.p.x, i.p.z), w = (i.kind === 'cone' ? .055 : i.kind === 'pin' ? .04 : .0605) * (Math.abs(Math.cos(i.yaw - r.h)) + Math.abs(Math.sin(i.yaw - r.h))); if (u - w > U || u + w < .136) return false; return F.some(([a, b]) => { const o = e => Math.min(b, v - e + w) - Math.max(a, v - e - w); return o(d) > -.001 && o(d) > o(0) + 1e-7 }) });
  }
  // เลื่อนก้ามตามคาน: ไปหากรวยใบริมก่อนขาหนีบถึงตัวกรวย คีบติดแล้วเลื่อนกลับกลางหุ่น
  slideTick(r, me) {
    const S = SLIDE, k = r.rk, H = r.hd, P = r.held && r.held.ph, w = i => .055 * (Math.abs(Math.cos(i.yaw - r.h)) + Math.abs(Math.sin(i.yaw - r.h))); r.sln = 0; let g = 0;
    if (!r.slx && !(me && !r.held)) { r.slg = 0; return }
    if (r.let > 0 || (r.held && (r.close < 1 || !P))) g = r.slx;
    else if (me && !r.held && !r.rel && !r.tow && !k.q && !(r.snap > 0) && !H.m && (r.top || !H.u)) {
      const c = this.edge(r), T = r.top; if (c) { g = Math.min(S.max, c.v); if (T) { const q = [.150, .214, .437, .456, -.210, -.145]; if (r.lift < .282 || (!k.it && k.up < 1 && this.solid(r, q) > 1e-4)) g = 0; if (k.it) g = Math.min(g, RACK.park - w(k.it) - w(T) - .003 - TWIN.gf) } if (g < c.v - .021) g = 0 }
    }
    r.slg = g; if (r.top && g > S.tray && (k.up < 1 || H.h < RACK.y + .0865 - r.lift)) g = Math.max(r.slx > S.tray ? 0 : r.slx, S.tray + .001);   // ถาดกางหลบและชั้นบนยกพ้นรางถาดก่อน จึงเลื่อนต่อ
    const d = clamp(g - r.slx, -S.back * DT, S.V * DT); if (Math.abs(d) < 1e-7) { if (!r.slg) r.slx = 0; return }
    const a = r.slx, J = () => this.head2(r, r.lift), j = J(); if (this.squash(r, d)) { r.sln = d > 0 ? 1 : -1; return } r.slx = Math.max(0, a + d); if (J() > j + 1e-5) { r.slx = a; r.sln = d > 0 ? 2 : -2 }
  }
  rackFree(r) { const T = RACK; return this.solid(r, [armF(r) - .062, T.park + .062, T.y - .010, T.y + .175 + (r.rk.top || (r.held && r.top) ? TOP.step : 0), -T.u - .062, -.150]) < 1e-4 }
  rackPose(r) { const k = r.rk, [x, z] = this.pt(r, k.f, -RACK.u); for (const [i, y, yo] of [[k.it, 0, k.yo], [k.top, TOP.step, k.yo2]]) if (i) { i.p.set(x, RACK.y + .085 + y, z); i.yaw = r.h + yo; i.q0.setFromEuler(0, i.yaw, 0); i.b.position.copy(i.p); i.b.quaternion.copy(i.q0) } }
  // กรวยใบบน: เกาะชั้นบนของก้าม พอมีใบล่างก็นั่งบนใบล่างและเอนตามกัน
  topPose(r) {
    const A = r.top, H = r.hd; if (!A) return; const [x, z] = this.pt(r, armF(r) + H.df, -RACK.u - H.du); A.p.set(x, r.lift + H.h, z); A.yaw = r.h + A.yo; A.q0.setFromEuler(0, A.yaw, 0); if (H.tq) H.tq.mult(A.q0, A.q0); A.k = 0; A.b.position.copy(A.p); A.b.quaternion.copy(A.q0);
  }
  topDown(r, go) { const H = r.hd; if (H.m || !r.top || r.held || r.slx > 5e-4) return false; const y = r.lift + CONE.h; if (this.solid(r, this.topBox(r, y, .070)) > 1e-4 || this.items.some(i => i !== r.top && i.st === 'free' && i.kind !== 'flag' && Math.abs(i.p.y - y) < .14 && (([u, v]) => Math.abs(u - RACK.u) < .11 && Math.abs(v) < .11)(this.gl(r, i.p.x, i.p.z)))) return false; H.m = 'down'; H.go = go; H.v = 0; return true }
  topTick(r, live) {
    const H = r.hd, T = TOP, k = r.rk, it = r.held && r.held.kind === 'cone' ? r.held : null, P = it && it.ph, me = live && r.human && this.phase !== 'auto', G = k.q && k.top, wide = i => .06 * (Math.abs(Math.cos(i.yaw - r.h)) + Math.abs(Math.sin(i.yaw - r.h))); H.cb = 0; if (H.m || !r.rel) r.sq = 0;
    const far = i => ![-1, 1].some(t => this.cones(r.s, t) < CONES && hyp(i.p.x - r.s * D.postX, i.p.z - t * D.postZ) < .45), rise = me && P && !r.top && !k.q && !P.on && r.slx < 5e-4 && far(it) && wide(it) < .0735;
    const want = r.top || G || rise, to = want ? G ? k.top.p.y - T.grip : r.lift + (r.top ? H.h : T.h) - T.grip : Math.max(T.park, r.lift + T.up), go = d => H.y += clamp(to - H.y, -d, d);
    if (want) { if (H.u < 1) H.u = Math.min(1, H.u + DT / .10); else if (r.top && Math.abs(to - H.y) < .012) H.y = to; else go(T.VY * DT) } else if (Math.abs(to - H.y) < .004) { H.y = to; H.u = Math.max(0, H.u - DT / .12) } else go(T.VY * DT);
    H.op += clamp((r.top && !H.m ? T.gw : T.wide) - H.op, -.6 * DT, .6 * DT); const at = Math.abs(to - H.y) < .004 && H.u >= 1; H.ok = at;
    // ใบแรกติดก้ามแล้ว: สายพานดูดขึ้นชั้นบน ก้ามล่างว่างรอใบที่สอง
    if (rise && at && r.close >= 1 && it.b.quaternion.vmult(YAX).y > .97 && this.solid(r, [armF(r) - .058, armF(r) + .058, r.lift + .105, r.lift + T.h + .085, -RACK.u - .058, -RACK.u + .058]) < 1e-4) { H.h = P.h; H.df = P.f + (P.cf || 0); H.du = P.u - RACK.u; H.v = 0; H.m = 'up'; H.tq = null; this.stiff(it); r.held = null; r.top = it }
    const A = r.top; if (!A) { H.m = null; return } const B = r.held && r.held.ph ? r.held : null, near = (v, g, d) => v + clamp(g - v, -d * DT, d * DT);
    if (H.m) {
      const up = H.m === 'up', g = up ? T.h : CONE.h; H.v = Math.min(T.V, H.v + T.A * DT); H.h = near(H.h, g, H.v); H.cb = up ? H.v : -H.v; r.sq = H.h - .085 < .055 && H.h - .060 > -.055 ? Math.max(T.sq, wide(A) + .0025) : 0; H.df = near(H.df, 0, .4); H.du = near(H.du, 0, .4);
      if (H.h === g) { const a = H.go; H.m = H.go = null; H.cb = r.sq = 0; if (!up) { this.topPose(r); r.top = null; if (a === 'drop') { this.free(A, A.p.x, A.p.y, A.p.z, A.yaw); r.let = .26 } else { this.catch(r, A); k.t = 0 } return } }
    } else {
      let g = T.h, df = 0, du = 0; H.tq = null; const E = r.slx > SLIDE.tray; if (E) g = Math.max(g, RACK.y + .087 - r.lift, B ? B.b.position.y + T.step + .003 - r.lift : 0); if (B && !E) { g = B.b.position.y + T.step - r.lift; const v = B.b.quaternion.vmult(YAX), [f, l] = this.loc(r, B.b.position.x + v.x * T.step, B.b.position.z + v.z * T.step); if (Math.abs(g - H.h) < .02) { df = f - armF(r); du = -l - RACK.u; H.tq = new C.Quaternion(); H.tq.setFromVectors(YAX, v) } }
      else { const [x, z] = this.pt(r, armF(r), -RACK.u); for (const i of this.items) if (i.kind === 'cone' && i.st === 'free' && hyp(i.p.x - x, i.p.z - z) < .24 && i.p.y - r.lift > -.08 && i.p.y - r.lift < .085) g = Math.max(g, i.p.y + .175 - r.lift) }
      H.h = near(H.h, clamp(g, T.lo, T.hi), 1.3); H.df = near(H.df, df, .4); H.du = near(H.du, du, .4);
    } this.topPose(r);
  }
  rackTick(r, live) {
    const k = r.rk, T = RACK, C = armF(r), S = T.y + .085, to = (v, g, d) => v + clamp(g - v, -d * DT, d * DT), it = r.held, P = it && it.ph; let f = T.park, up = k.it || (r.top && (r.slg > 0 || r.slx > .020)) ? 1 : 0, sw = 0; k.t += DT; k.hold -= DT;
    const next = () => { k.s++; k.t = 0 }, at = y => Math.abs(r.lift - y) < .0015, lift = y => { r.want = y; r.manualLift = Math.max(r.manualLift, .1) };
    if (k.q === 'stow') {
      if (k.s < 3 && !P && !it && !(k.s === 0 && r.top)) k.q = null; else if (k.s === 0 && r.slx > 5e-4) { if (k.t > 2.5) { k.q = null; this.say('info', { txt: 'ก้ามเลื่อนกลับไม่ได้ มีของขวางอยู่ — ขยับหุ่นออกก่อน' }) } } else if (k.s === 0 && !P) { up = 1; lift(S + T.up - CONE.h); if (r.top && !r.hd.m) this.topDown(r, 'stow'); if (k.t > 3) { k.q = null; this.say('info', { txt: 'เก็บกรวยเข้าถาดไม่ได้ ก้ามติดอะไรอยู่' }) } } else if (k.s === 0) { up = 1; const y = S + T.up - P.h; lift(y); if (at(y) && k.up >= 1 && Math.abs(P.u - T.u) < .002 && it.p.y > S + T.peg + .002) { if (this.rackFree(r)) next() } else if (k.t > 2.5) { k.q = null; this.say('info', { txt: 'เก็บกรวยเข้าถาดไม่ได้ ก้ามติดอะไรอยู่' }) } }
      else if (k.s === 1) { up = 1; f = C; lift(r.lift); if (k.f <= C + .0005) next() }
      else if (k.s === 2) { up = 1; f = C; lift(S - P.h); if (it.p.y < S + .0012 || (at(S - P.h) && k.t > .15)) { const q = it.b.quaternion, a = q.vmult(V(1, 0, 0)); this.take(it); it.b.allowSleep = true; for (const s of it.b.shapes) s.collisionFilterMask = ~G.GRIP; it.yaw = Math.atan2(-a.z, a.x); k.yo = wrap(it.yaw - r.h); it.ph = null; it.k = 1; it.q0.copy(q); r.held = null; k.it = it; if (r.top) { k.top = r.top; k.yo2 = r.top.yo; r.top = null } r.let = .3; next() } }
      else if (k.s === 3) { f = C; lift(r.lift); if (r.close < .02) next() }
      else if (k.s === 4) { f = C; sw = 1; lift(r.lift); if (k.sw >= 1) next() }
      else if (k.s === 5) { sw = 1; lift(r.lift); if (k.f >= T.park - .0005) { k.q = null; k.hold = 1.5; k.far = 1; r.want = r.lift; r.manualLift = 2 } }
    } else if (k.q === 'feed') {
      const y = S - .012; if (k.s < 4 && (it || !k.it)) k.q = k.then = null; else if (k.s === 0 && r.slx > 5e-4) { if (k.t > 2.5) { k.q = k.then = null; k.hold = 2 } } else if (k.s === 0) { lift(y); if (at(y) && r.close < .02 && (!k.top || r.hd.ok)) { if (this.rackFree(r)) next() } else if (k.t > 2.5) { k.q = k.then = null; k.hold = 2 } }
      else if (k.s === 1) { sw = 1; lift(y); if (k.sw >= 1) next() }
      else if (k.s === 2) { sw = 1; f = C; lift(y); if (k.f <= C + .0005) next() }
      else if (k.s === 3) { f = C; lift(y); if (k.sw <= 0) { this.rackPose(r); const i = k.it; k.it = null; up = 1; this.catch(r, i); if (k.top) { const H = r.hd; r.top = k.top; k.top = null; r.top.yo = k.yo2; H.h = r.top.p.y - r.lift; H.df = H.du = 0; H.m = null } next() } }
      else if (k.s === 4) { up = 1; f = C; if (!it) k.q = null; else { lift(r.close >= 1 ? Math.min(y + T.up, r.mod ? 9 : TOP.pre) : y); if (it.p.y > S + T.peg + .002) next() } }
      else if (k.s === 5) { up = 1; lift(Math.min(y + T.up, r.mod ? 9 : TOP.pre)); if (!it || k.f > .10) { k.q = null; r.want = r.lift; r.manualLift = 2 } }
      if (!k.q && k.go > this.t && r.held && r.held.ph) { k.go = 0; const o = this.overPost(r); if (o && o[0] <= CONE.ok) this.letGo(r) }
      if (!k.q && k.then) { k.then = null; if (r.held && r.held.ph) this.feed(r) }
    } else if (live && k.it && r.human && this.phase !== 'auto' && k.go > this.t && !it && !r.top && !r.rel) this.feed(r, 1);
    else if (live && k.it && !r.top && r.human && this.phase !== 'auto') {   // ถือกรวยไว้ในถาดแล้วเข้าใกล้เสาที่ยังว่าง: ฟีดมาให้ก้ามเอง
      let q = null; for (const t of [-1, 1]) { const [u, v] = this.gl(r, r.s * D.postX, t * D.postZ); if (this.cones(r.s, t) < CONES && Math.abs(u - T.u) < .70 && Math.abs(v) < .70) q = t } if (!q) k.far = 0; else if (!k.far && !it && !r.rel && !r.tow && !(r.let > 0) && k.hold <= 0 && r.sweep <= 0 && !(r.manualLift > 1.7)) { if (!this.feed(r, 1)) k.hold = .3 }
    }
    k.f = to(k.f, f, T.V); k.sw = to(k.sw, sw, 10); k.up = to(k.up, k.it || k.f < T.park - .002 ? 1 : up, 7); if (k.it) this.rackPose(r);
    const b = r.b, m = k.it ? G.WALL | G.STR | G.FORT | G.ROB | G.PROP | G.BALL : 0; b.shapeOffsets[r.sr + 1].x = b.shapeOffsets[r.sr + 2].x = k.f; b.shapes[r.sr + 2].collisionFilterMask = k.top ? m : 0; if (b.shapes[r.sr + 1].collisionFilterMask !== m) { b.shapes[r.sr + 1].collisionFilterMask = m; b.aabbNeedsUpdate = true }
  }
  // เสาที่ใกล้จุดนี้ที่สุดในระยะ 12 ซม.: [x, z, มีกรวยใบล่างแล้วหรือยัง]
  postAt(x, z) { const s = Math.sign(x) || 1, t = Math.sign(z) || 1, X = s * D.postX, Z = t * D.postZ; return hyp(x - X, z - Z) < .12 ? [X, Z, this.cones(s, t)] : null }
  // กรวยพ้นก้าม: why 0 = หลุดเพราะโดนชน, 1 = ถูกดึงไถลออก, 2 = กดแรงจนดีดออก, ไม่ระบุ = ผู้เล่นอ้าก้ามเอง
  slip(r, why) {
    const it = r.held, b = it.b, c = Math.cos(r.h), n = Math.sin(r.h); r.held = null; r.let = .26; it.ph = null; it.st = 'free'; it.rob = null; it.done = 0; b.allowSleep = true; for (const s of b.shapes) s.collisionFilterMask = ~G.GRIP; b.wakeUp(); it.p.copy(b.position); if (why === undefined) return;
    if (why === 2) { const top = b.position.y > D.postY + .04 ? 2 : 1; b.velocity.x += -n * .45 * top; b.velocity.z += -c * .45 * top; b.velocity.y = 0 } this.say('info', { txt: ['กรวยหลุดจากก้าม', 'กรวยไถลหลุดจากก้าม', 'กดแรงไป กรวยหลุดจากก้าม — รูต้องตรงเสาก่อน'][why] });
  }
  // กลับเป็นของที่ติดไปกับก้าม (สลับไปให้บอตขับ)
  stiff(it) { this.take(it); it.b.allowSleep = true; for (const s of it.b.shapes) s.collisionFilterMask = ~G.GRIP; it.ph = null; it.q0.copy(it.b.quaternion); it.from = [it.p.x, it.p.y, it.p.z, 1]; it.k = 1; it.d = [0, 0]; it.y0 = 0; it.yo = wrap(it.yaw - (it.rob ? it.rob.h : 0)) }
  // กรวยที่เสียบแล้วเป็นของแข็งอยู่กับที่: ใบถัดไปวางซ้อนบนยอดได้จริง
  stay(it, asis) {
    const b = it.b; b.type = C.Body.STATIC; b.mass = 0; b.updateMassProperties(); if (!it.cap) { it.cap = 1; b.addShape(this.shape(new C.Box(V(.055, .002, .055)), G.PROP, G.PROP), V(0, .085, 0)) } for (const s of b.shapes) s.collisionFilterMask = G.PROP; b.velocity.setZero(); b.angularVelocity.setZero(); if (!asis) { b.position.copy(it.p); b.quaternion.setFromEuler(0, it.yaw, 0) } if (!b.world) this.w.addBody(b);
  }
  // เสียบกรวย (บอต): ก้ามหนีบกรวยค้างไว้ ลิฟต์ลดลงพากรวยรูดลงตามเสาจนฐานวางสุด แล้วก้ามจึงอ้าปล่อย (ถ้าก้ามติดโครงสนามก่อนถึงพื้น ปล่อยตรงนั้นให้หล่นต่อเอง)
  lower(r, it, a) {
    const k = a.k, g = GRIP[it.kind], q = Math.min(1, a.t += DT / .16), end = k.y - g, y = Math.max(end, r.lift - LIFT_V * DT), J = y => CLAW.reduce((m, [f0, f1, y0, y1, l0, l1]) => m + this.solid(r, [armF(r) + f0, armF(r) + f1, y + y0, y + y1, l0, l1]), 0), hit = J(y) > J(r.lift) + 1e-5;
    r.close = 1; r.lockZ = .05; if (!hit && q >= 1) r.lift = y; it.p.set(a.from[0] + (k.x - a.from[0]) * q, r.lift + g, a.from[2] + (k.z - a.from[2]) * q); it.yaw = a.yaw0;
    if (q < 1 || (!hit && r.lift > end + .0005)) return; it.a = { t: it.p.y - k.y < .004 ? 1 : .35, from: [it.p.x, it.p.y, it.p.z], yaw0: it.yaw, k }; r.want = r.lift;
  }
  // ช่องว่างกลางก้ามคร่อมเสาอยู่ไหม: เสาลอดระหว่างขาหนีบได้ ใช้รูปทรงจริงของก้ามแทนกล่องกันชนรวม
  slot(r) { if (r.held) return !!(r.held.ph && r.held.ph.on); const [x, z] = this.gp(r, armR(r)), p = this.postAt(x, z); if (!p) return false; const [u, v] = this.gl(r, p[0], p[1]); return u > armR(r) - .025 && Math.abs(v) < .045 }
  claw(r, y) { const q = REACH - armR(r), o = .077 - (.077 - (r.gw || .06)) * r.close - .049; return CLAW.reduce((m, [f0, f1, y0, y1, l0, l1], i) => m + this.solid(r, [armF(r) + f0 + (i === 0 ? -o : i === 1 ? o : 0), armF(r) + f1 + (i === 0 ? -o : i === 1 ? o : 0), y + y0, y + y1, l0 + q, l1 + q]), 0) }
  // หุ่นแบบที่สอง: รางท่อนสองที่ยืดตามก้ามขึ้นไป จะชนโครงสนามลึกเท่าไรถ้าก้ามอยู่สูง y
  topY(r, y) { const H = r.hd; return H.u > 0 || r.top ? H.y + y - r.lift : Math.max(TOP.park, y + TOP.up) }
  rise(r, y) { return Math.max(.533, y + .045, this.topY(r, y) + .007) }
  mast(r, y) { if (!r.twin) return 0; const s = this.rise(r, y); return s < .54 ? 0 : TWIN.post.reduce((m, f) => m + this.solid(r, [f - .008, f + .008, .533, s, TWIN.pl - .004, TWIN.pl + .004]), 0) }
  // หัวก้ามของหุ่นแบบ 2 ที่ความสูง y: คานบนสองเสา และขาหนีบ
  head2(r, y) { return this.head3(r, y) + this.solid(r, [TWIN.post[0] - .016, TWIN.post[1] + .016, y - .010, y + .050, -.136, -.1195]) + this.solid(r, [armF(r) - .077 - CONE.t, armF(r) + .083, y - .050, y + .050, -TWIN.side.wide, -.136]) }
  // ชั้นบนของก้ามและกรวยที่อยู่ในนั้น
  head3(r, y) { const H = r.hd, h = this.topY(r, y), k = armF(r), W = TWIN; return this.solid(r, [W.post[0] - .014, W.post[1] + .014, h - TOP.half, h + TOP.half, H.u > 0 ? -.1420 : -.1455, -.1291]) + (H.u > 0 ? this.solid(r, [k - H.op - .014, k + H.op + .013, h - TOP.half, h + TOP.half, -W.side.wide, -.1420]) : 0) + (r.top ? this.solid(r, this.topBox(r, y + H.h)) : 0) }
  topBox(r, y, a = .083, b = .083) { const f = armF(r); return [f - .056, f + .056, y - a, y + b, -RACK.u - .056, -RACK.u + .056] }
  // ของที่ถืออยู่จะชนโครงสร้างไหมถ้าก้ามอยู่สูง y
  heldHits(r, y) {
    const p = r.held.p, w = .056, f = this.fort[r.s], o = this.fort[-r.s]; y += GRIP[r.held.kind] || 0; if (this.statics.some(a => p.x + w > a[0] && p.x - w < a[1] && y + w > a[2] + .004 && y - w < a[3] - .002 && p.z + w > a[4] && p.z - w < a[5])) return true;
    return [f, o].some(f => hyp(p.x - f.x, p.z - f.z) < .46);
  }
  // ไม่ได้กดหมุน = รักษาทิศเดิมไว้ (เหมือนหุ่นที่ใช้ไจโร) ชนอะไรแล้วตัวหุ่นไม่หมุนเอง ถ้าถูกบิดไปเกิน 17° ให้ยอมรับทิศใหม่แทนการฝืน
  steer(r, live) {
    const w = r.cmd.w; if (!live || !r.human || this.phase === 'auto' || r.tow || Math.abs(w) > .01) { r.hold = null; return w }
    if (r.hold == null) { if (Math.abs(r.b.angularVelocity.y) > .2) return 0; r.hold = r.h }
    const e = wrap(r.hold - r.h); if (Math.abs(e) > .3) { r.hold = r.h; return 0 } return clamp(e * 10, -2.5, 2.5);
  }
  // ผู้เล่นกดเดินหน้าเข้าแท่นกลางแต่เยื้องนิดเดียว หัวก้ามหรือที่ปัดจะไปค้ำหน้าเสา: ไถลข้างเข้าช่องระหว่างเสาให้เองจนพ้น แล้วเข้าได้สุดโดยไม่มีชิ้นไหนทะลุเสา (คืนความเร็วไปทางขวาของหุ่น)
  slideIn(r) {
    if (r.twin && r.wt > 0 && r.wt < .9 && !r.tow) { const d = this.slotAt(r, TWIN.lane); if (Math.abs(d) < .05) return clamp(d * Math.cos(r.h) * 9, -.25, .25) }
    if (!r.human || this.phase === 'auto' || r.tow || r.rel || r.pend > 0 || r.aiming > 0 || Math.abs(r.cmd.w) > .01 || Math.abs(r.x) > .66 || Math.abs(r.x) < .3 || Math.abs(r.z) > .2) return 0;
    const s = Math.sign(r.x), h = s < 0 ? 0 : PI, e = wrap(h - r.h), c = Math.cos(r.h), n = Math.sin(r.h), f = r.cmd.vx * c - r.cmd.vz * n, l = r.cmd.vx * n + r.cmd.vz * c; if (Math.abs(e) > .2 || f < .15 || Math.abs(l) > f * .35) return 0;
    if (r.hold != null) r.hold += clamp(wrap(h - r.hold), -DT, DT);
    const o = -s * r.z, lo = r.held ? .030 : .008, hi = .092, d = o < lo ? lo - o : o > hi ? hi - o : 0; return !d || Math.abs(d) > .085 ? 0 : Math.sign(d) * clamp(Math.abs(d) * 8, .08, .3);
  }
  // ชนผิวเรียบแบบเอียง: แรงที่มุมหุ่นเยื้องจากกลางตัวจึงเกิดโมเมนต์ พาหุ่นหมุนรอบมุมนั้นจนด้านที่ชนแนบกับผิว (r.al = อัตราหมุน)
  // ตะกร้ามีล้อจึงเป็นฝ่ายหมุนมาแนบหุ่นเอง และหุ่นที่เกือบขนานอยู่แล้วไม่ถูกบิดหนีออกจากผิว
  // และจำว่าเพลาที่ปัดบน/ล่างอัดกับของแข็งอยู่หรือไม่ (r.jm)
  square(r) {
    const b = r.b, L = [], me = r.human && this.phase !== 'auto' && !r.tow && !r.rel && !r.held?.ph && !(r.pend > 0) && !(r.aiming > 0) && Math.abs(r.cmd.w) < .15; r.jm[0] -= DT; r.jm[1] -= DT;
    for (const e of this.w.contacts) {
      const i = e.bi === b; if (!i && e.bj !== b) continue; const o = i ? e.bj : e.bi, so = i ? e.sj : e.si, g = so.collisionFilterGroup; if (!(g & (G.WALL | G.STR | G.FORT | G.ROB))) continue;
      const k = i ? -1 : 1, nx = e.ni.x * k, nz = e.ni.z * k; if (Math.abs(e.ni.y) > .5) continue; const id = b.shapes.indexOf(i ? e.si : e.sj); if (id === 4 || id === 8) r.jm[1] = .06; if (id === 13 || (id === 4 && r.la < .5)) r.jm[0] = .06;
      if (!me || !(g & (G.WALL | G.STR)) || !so.halfExtents) continue; const p = i ? e.ri : e.rj, h = so.halfExtents, y = 2 * Math.atan2(o.quaternion.y, o.quaternion.w), c = Math.cos(y), n = Math.sin(y); if (h.x * Math.abs(-nz * c - nx * n) + h.z * Math.abs(-nz * n + nx * c) < .1) continue;   // เสาผอม ๆ ไม่มีผิวให้แนบ
      L.push([nx, nz, p.x, p.z, -(r.tv[0] * nx + r.tv[1] * nz)]);
    }
    let w = 0; const M = L.reduce((a, q) => !a || q[4] > a[4] ? q : a, null);
    if (M && M[4] > .04) {
      let lo = 9, hi = -9; for (const q of L) if (q[0] * M[0] + q[1] * M[1] > .97) { const s = -q[2] * M[1] + q[3] * M[0]; lo = Math.min(lo, s); hi = Math.max(hi, s) }
      let e = wrap(4 * (Math.atan2(M[1], -M[0]) - r.h)) / 4; const one = hi - lo < .03 && Math.abs(lo + hi) < .06, g = one ? Math.sign(e) : lo > .015 ? 1 : hi < -.015 ? -1 : 0, l = one ? .03 : g > 0 ? lo : -hi;   // มุมค้ำตรงกลางตัวพอดี: ล้มไปทางด้านที่ใกล้แนบกว่า
      if (g) { if (Math.abs(e) < .006) e = 0; else if (e * g < 0) { if (Math.abs(e) < .45) e = 0; else e += g * PI / 2 } w = g * Math.min(M[4] * l / (l * l + .0025) * .75, Math.abs(e) * 14, 2.2) }
      if (w && L.some(q => q[0] * M[0] + q[1] * M[1] < .9 && -(w * q[3] * q[0] - w * q[2] * q[1]) > .02)) w = 0;   // หมุนแล้วอีกด้านจะไปอัดของอื่น: ค้างไว้
      r.at = .05;
    } else if ((r.at -= DT) > 0 && me) w = r.aw;
    r.aw = w; r.al = me ? r.al + (w - r.al) * (1 - Math.exp(-DT * 16)) : 0; if (!w && Math.abs(r.al) < .01) r.al = 0;
  }
  penalty(s, txt) { const p = this.pen[s], v = p.length ? 120 : 20; p.push({ v, txt }); this.say('pen', { s, txt: `${txt} −${v}` }) }
  robotTick(r) {
    const b = r.b, q = b.quaternion; r.h = 2 * Math.atan2(q.y, q.w); r.x = b.position.x; r.z = b.position.z; r.cool -= DT; const live = this.running && !r.off; if (r.mega && megaCross(this, r, live)) return;
    if (!live) { this.drive(r, 0, 0, 0) } else if (!r.human || this.phase === 'auto') this.think(r);
    if (live && !r.human && this.phase !== 'auto') this.yieldTo(r); if (live && !r.human && this.phase !== 'auto') { this.part(r); this.guest(r) } if (live && (!r.human || this.phase === 'auto')) this.unjam(r);
    if (live && r.aiming > 0) { r.aiming -= DT; if (r.sol && r.lock) r.cmd.w = clamp(wrap(r.sol.hd - r.h) * 9 + (r.lead || 0), -3.2, 3.2) }   // ล็อกเป้า: หมุนทั้งตัวให้ข้างขวาตรงเป้า
    if (r.rel || (r.held && r.held.from[3] < .28)) { r.cmd.vx *= .25; r.cmd.vz *= .25; r.cmd.w *= .25 } else if (live && r.pend > 0 && r.near && r.near.eu != null) { const a = clamp(r.near.ev * 7, -.35, .35), e = clamp(-r.near.eu * 7, -.35, .35), c = Math.cos(r.h), n = Math.sin(r.h); r.cmd.vx = a * c + e * n; r.cmd.vz = -a * n + e * c; r.cmd.w *= .2 }
    if (r.rel && r.rel.a.by === r) { const k = r.rel.a.k, [x, z] = this.gp(r, armR(r)), dx = k.x - x, dz = k.z - z, d = hyp(dx, dz) || 1, v = Math.min(.4, d * 8) / d; r.cmd.vx = dx * v; r.cmd.vz = dz * v; r.cmd.w = 0 }   // กรวยสวมเสาอยู่ในก้าม: หุ่นยืนตรงเสาจนกว่าจะปล่อย
    if (r.push > 0) { r.cmd.vx *= .15; r.cmd.vz *= .15; r.cmd.w *= .15 }   // กำลังหนีบ/วาง: เคลื่อนช้า และถอยเองถ้าชิดเกิน
    r.auto = !r.human || this.phase === 'auto'; r.lock = !r.human || this.cfg.lock;   // auto: เสายก, lock: ล็อกเป้ายิง
    const heavy = megaLoad(r), cap = r.tow ? SPEED.tow : heavy ? PG.run : SPEED.run, L = hyp(r.cmd.vx, r.cmd.vz) || 1, k = Math.min(1, cap / L); let tx = r.cmd.vx * k, tz = r.cmd.vz * k, tw = clamp(this.steer(r, live), -SPEED.turn, SPEED.turn);
    if (r.tow) { const f = this.fort[r.s], [x, z] = this.pt(r, ...r.tow.l), dx = x - f.x, dz = z - f.z, ox = x - r.x, oz = z - r.z, d = hyp(ox, oz) || 1, g = Math.min(0, (dx * ox + dz * oz) / d) / d, ex = dx - g * ox, ez = dz - g * oz, q = hyp(ex, ez), p = q ? (tx * ex + tz * ez) / q : 0; if (q > .002 && p > 0) { const k = p * Math.min(1, (q - .002) / .003) / q; tx -= ex * k; tz -= ez * k }
      if (q > .002) { const v = b.velocity, w = f.b.velocity, m = (v.x * ex + v.z * ez) / q, k = Math.min(m, m - (w.x * ex + w.z * ez) / q) / q; if (k > 0) { v.x -= ex * k; v.z -= ez * k } }   // ป้อมชนแล้วหยุดกะทันหัน: หุ่นหยุดตามในจังหวะเดียวกัน
      const e = wrap(r.h + r.tow.dh - f.yaw); if (tw * e > 0) tw *= clamp(1 - (Math.abs(e) - .006) / .012, 0, 1);   // ป้อมติดกำแพงแล้วยังดันหรือหมุนต่อ: หยุดแรงทันที ไม่จมเข้าป้อม
      tx -= dx * 16; tz -= dz * 16; tw = clamp(tw * .5, -SPEED.spin, SPEED.spin) - (oz * dx - ox * dz) / (ox * ox + oz * oz) * 8 - wrap(r.h + r.tow.dh - f.yaw) * 8 }   // จับป้อมอยู่ = ก้อนเดียวกัน: ป้อมติดอะไร หุ่นก็ติดด้วย ไม่ไถลจมเข้าหาป้อม
    const rw = r.mega ? megaGuide(this, r, tx, tz, live) : live ? this.rowRun(r) : null; if (rw) [tx, tz] = rw; else { const q = live ? this.cornerIn(r) : 0; if (q) { tx += q * Math.cos(r.h); tz -= q * Math.sin(r.h) } } if (!rw) { const k = live ? this.slideIn(r) || this.slipBy(r) : 0; if (k) { tx += k * Math.sin(r.h); tz += k * Math.cos(r.h) } }
    r.tv = [tx, tz]; if (r.al) { tw += r.al; if (Math.abs(r.al) > .02) r.hold = r.h } if (r.mega && live) [tx, tz, tw] = megaHold(this, r, tx, tz, tw);
    const dvx = tx - b.velocity.x, dvz = tz - b.velocity.z, dl = hyp(dvx, dvz) || 1, m = Math.min(1, (heavy ? PG.acc : SPEED.acc) * DT / dl);
    b.velocity.x += dvx * m; b.velocity.z += dvz * m; b.angularVelocity.y += heavy ? clamp(clamp(tw, -2.4, 2.4) - b.angularVelocity.y, -.08, .08) : clamp(tw - b.angularVelocity.y, -.3, .3);   // มีหมุดห้อยอยู่ข้างบน: เร่ง เบรก และหมุนนุ่มลง
    // เพิ่งปล่อยตะกร้าแล้วกำลังถอยออก: หัวก้ามที่แนบอยู่ข้างเสาตะกร้าต้องไม่เกี่ยวตะกร้าติดมาด้วย
    if (r.tow) r.slip = this.t + .9; const own = this.fort[r.s], off = !r.tow && r.slip > this.t && Math.abs(tw) < 1 && tx * (r.x - own.x) + tz * (r.z - own.z) > -.02 * hyp(r.x - own.x, r.z - own.z); if (!r.tow && !off) r.slip = 0;
    b.pair = r.tow || off ? own.b : null; if (r.tow) for (const o of [b, b.pair]) { const v = o.velocity, k = SPEED.tow / (hyp(v.x, v.z) || 1); if (k < 1) { v.x *= k; v.z *= k } }   // แรงดีดตอนจับป้อมต้องไม่ทำให้ลากเร็วเกินเพดาน
    if (r.mega) {   // กลไกคนละชุดกับหุ่นอื่นทั้งหมด
      r.near = null; r.spin -= DT; if (r.trig > 0) { const t = r.trig - DT; r.trig = 0; if (live && !this.shoot(r)) r.trig = t } const h0 = r.sol ? r.sol.hd : null; r.sol = this.solve(r, .05); r.lead = h0 == null ? 0 : clamp(wrap(r.sol.hd - h0) / DT, -1.5, 1.5); megaTick(this, r, live); this.towPull(r, live); return;
    }
    // เสายก: เลือกความสูงให้เองตามสิ่งที่อยู่ตรงหน้า
    const man = r.human && this.phase !== 'auto'; r.near = live && !man ? this.find(r) : null; r.manualLift -= DT; r.let -= DT;
    if (live && r.auto && r.manualLift <= 0) { const c = r.near || (r.lowTo === ARM.shelf ? null : this.find(r, true)); r.want = r.hi > this.t && r.held ? Math.min(r.max, LIFT_MAX) : r.tall > this.t && !r.held ? Math.max(PARK, r.park) : c && c.do !== 'sweep' && c.do !== 'eject' ? c.y : r.held ? Math.max(.2, r.held.hh + .03) : r.park }
    if (r.twin && live && !r.held && !r.rel && r.lift < .34 && (r.manualLift <= 0 || r.want < r.lift)) { const [x, z] = this.pt(r, armF(r), -.163); if (Math.abs(x) < .47 && Math.abs(Math.abs(z) - 1.30) < .055 && Math.abs(Math.cos(r.h)) > .9) { r.want = Math.max(r.want, .335); r.park = Math.max(r.park, .335) } }   // ก้ามอยู่ข้างขาชั้นปลายโต๊ะ: ยกพ้นคานเอง จะได้ชิดช่องริมสุดได้
    if (r.twin && live && man && r.nf && !r.held && !r.top && !r.rel && r.lift > .30 && r.lift < .46 && (r.manualLift <= 0 || r.sweep > 0)) r.want = PARK;   // ก้ามว่างค้างอยู่ระดับคานบนของป้อม: ลดหลบเอง จะได้จอดชิดปัดบล็อกได้
    if (r.pend > 0) { r.pend -= DT; if (r.near && Math.abs(r.near.y - r.lift) < .05) this.grip(r) }
    if (r.held && !man && r.held.from[3] < .8) r.want = Math.min(r.max, r.held.from[1] + (r.held.from[3] < .28 ? 0 : .035)); else if (r.held && !r.held.ph && !r.near && r.want < r.lift && this.heldHits(r, r.lift - .01)) r.want = r.lift;   // หยิบแล้วยกพ้นที่วางก่อน และไม่ลดของลงไปทะลุโครงสร้าง
    if (r.rk) { this.slideTick(r, live && man); this.rackTick(r, live); this.topTick(r, live) } const limY = r.slx > .010 ? Math.max(SLIDE.top, Math.min(r.lift, r.max)) : !r.hd || !(r.hd.u > 0 || r.top) ? r.max : Math.min(r.max, r.mod ? TOP.max : TOP.pre);
    r.lockZ = (r.lockZ || 0) - DT; if (r.lockZ <= 0) { const y = r.lift + clamp(clamp(r.want, Math.max(0, r.held ? Math.max(.07, r.held.hh - (GRIP[r.held.kind] || 0)) : man ? LOW : .07), limY) - r.lift, -LIFT_V * DT, LIFT_V * DT), H = r.held && r.held.ph, J = y => this.mast(r, y) + (r.twin ? man && this.slot(r) ? this.claw(r, y) : this.head2(r, y) : this.solid(r, [.013, .093, y + .072, y + .134, -.235, -.200]) + (man && this.slot(r) ? this.claw(r, y) : this.solid(r, [armF(r) - .142, armF(r) + .101, y - .051, y + .073, -.283, -.200]))); if (y !== r.lift && !(H && y < r.lift && H.ey < (H.home ? -.002 : -.004)) && !(man && !r.held && !r.rel && y < r.lift && (this.t - (r.flip || -1) < .1 || (this.onCone(r, y) || { d: 0 }).d > .002)) && J(y) <= J(r.lift) + 1e-5) r.lift = y }   // ก้ามไม่กดลงหรือดันขึ้นทะลุโครงสนาม
    if (!r.human && this.phase === 'final') this.spareShelf(r);
    b.shapeOffsets[2].y = r.lift + .012; if (r.twin) b.shapeOffsets[2].x = b.shapeOffsets[5].x = armF(r); const slot = man && this.slot(r); b.shapes[2].collisionFilterMask = slot || (r.rel && r.rel.a.by) ? G.WALL | G.FORT | G.ROB : G.WALL | G.STR | G.FORT | G.ROB; { const w = r.rel ? (r.gw || .06) + .006 : .077, op = w + ((r.gw || .06) - w) * r.close + .004; for (const i of [18, 19]) { b.shapeOffsets[i].x = armF(r) + (i === 18 ? -op : op); b.shapeOffsets[i].y = r.lift; b.shapes[i].collisionFilterMask = (r.held || r.rel || r.pr || r.let > 0 || (r.rk && r.rk.q) ? 0 : G.PROP) | (slot ? G.STR : 0) } } b.shapeOffsets[15].y = r.lift + .020; b.shapeOffsets[16].y = r.lift + .066; { const pin = r.held && r.held.kind === 'pin', q = b.shapes[5], h = pin ? .1015 : .058; if (q.halfExtents.y !== h) { q.halfExtents.y = h; q.updateConvexPolyhedronRepresentation(); q.updateBoundingSphereRadius(); b.updateBoundingRadius(); b.aabbNeedsUpdate = true } b.shapeOffsets[5].y = r.lift + (r.held ? GRIP[r.held.kind] || 0 : 0) + (pin ? .0435 : 0) } b.shapes[5].collisionFilterMask = r.held && r.held.from[3] > .9 && !(r.near && r.near.do === 'place') ? G.WALL | (r.held.ph && r.held.ph.on ? 0 : G.STR) | G.FORT | G.ROB : 0; b.aabbNeedsUpdate = true;
    if (r.twin) { const s = r.st = this.rise(r, r.lift), H = r.hd, i = r.sr + 3, m = r.top && !H.m ? G.WALL | G.STR | G.FORT | G.ROB | G.PROP | G.BALL : 0; b.shapeOffsets[i].set(armF(r) + H.df, r.lift + H.h, -RACK.u - H.du); b.shapes[i].collisionFilterMask = m; b.shapeOffsets[i + 1].y = this.topY(r, r.lift); for (const i of [0, 1]) { b.shapeOffsets[r.sg + i].y = s - .245; b.shapes[r.sg + i].collisionFilterMask = s > .54 ? G.WALL | G.STR | G.FORT | G.ROB : 0 } }   // เสาท่อนสองชนสนามได้จริงเมื่อยืดขึ้น
    // ป้อมปืน
    r.spin = (r.spin || 0) - DT; if (r.trig > 0) { const t = r.trig - DT; r.trig = 0; if (live && !this.shoot(r)) r.trig = t }
    const h0 = r.sol ? r.sol.hd : null; r.sol = this.solve(r, .05); r.lead = h0 == null ? 0 : clamp(wrap(r.sol.hd - h0) / DT, -1.5, 1.5);
    this.arms(r); this.blades(r); if (live && r.intake) this.pull(r); if (live) this.catchTop(r); this.lift(r, live); this.basket(r, live);
    if (live) this.sweepTick(r); else r.sweep = 0; this.bayTick(r, live); this.hand(r); this.press(r); this.coat(r);
    this.towPull(r, live);
    // R24 ห้ามสัมผัสเครื่องหมาย X
    r.xcd = (r.xcd || 0) - DT; if (live && r.lift > .6 && r.xcd <= 0) { const [x, z] = this.gp(r, r.held ? .36 : .29); if (hyp(x, z) < .235 && r.lift < 1.0) { r.xcd = 4; this.penalty(r.s, 'R24 แตะเครื่องหมาย X'); this.xb.quaternion.set(0, 0, 0, 1); this.xb.angularVelocity.setZero() } }
  }
  // ป้อมที่จับอยู่เคลื่อนไปกับหุ่น
  towPull(r, live) {
    const b = r.b; if (r.tow) { const f = this.fort[r.s], [x, z] = this.pt(r, ...r.tow.l), e = wrap(r.h + r.tow.dh - f.yaw); if (!live || hyp(x - f.x, z - f.z) > .15) r.tow = null; else { f.b.wakeUp(); const w = b.angularVelocity.y; f.b.velocity.x = b.velocity.x + w * (z - r.z) + (x - f.x) * 14; f.b.velocity.z = b.velocity.z - w * (x - r.x) + (z - f.z) * 14; f.b.angularVelocity.y = w + e * 14 } }
  }
  /* ---------- วงรอบหลัก ---------- */
  tick() {
    this.t += DT; if (this.phase !== 'practice' && this.phase !== 'done') { this.left -= DT; if (this.left <= 0) this.next() }
    this.watch(); for (const r of this.robots) this.robotTick(r);
    for (const g of this.gates) this.gateTick(g);
    // ไม่ได้กดลาก: ล้อตะกร้าฝืด ชนหรือดันแล้วขยับได้ราว 0.6 ม./วิ (ลากด้วย X เร็วกว่า)
    for (const s of [-1, 1]) if (!this.robots.some(r => r.tow && r.s === s)) { const b = this.fort[s].b, k = Math.exp(-STIFF * DT); b.velocity.x *= k; b.velocity.z *= k; b.angularVelocity.y *= k }
    for (const r of this.robots) r.v0 = [r.b.velocity.x, r.b.velocity.z];   // ความเร็วก่อนชน ใช้ตัดแรงเด้งตอนก้ามกระแทกเสาผ่านกรวย
    // บล็อกที่วางนิ่งในช่องแล้วมีแรงยึดกับพื้นช่อง: อีกฝั่งพ่นบล็อกมาชนก็ไม่ไถลหลุดออกไป
    for (const it of this.items) if (it.kind === 'letter' && it.st === 'free') { if (it.far || this.inSlot(it) < 0 || (it.hit > this.t - .35 && !it.ej)) { it.seat = 0; continue } const v = it.b.velocity, cap = Math.max(0, (it.p.x * it.own - NEAR) * 12); if (-v.x * it.own > cap) v.x = -it.own * cap;   // ไถลลึกได้ถึงเกือบกลางช่อง (ห่างกลางราว 2 ซม.) ไม่ล้ำไปครึ่งของอีกฝั่ง
      if (it.seat >= .2) { v.x *= .5; v.z *= .5 } else it.seat = hyp(v.x, v.z) < .06 ? (it.seat || 0) + DT : 0 }
    for (const it of this.items) { if (it.far) this.farTick(it); if (it.ej) this.ejPush(it) }
    this.w.step(DT); this.ballHit(); this.syncFort(); this.track(this.fort[-1]); this.track(this.fort[1]); for (const r of this.robots) { r.b.angularVelocity.y = clamp(r.b.angularVelocity.y, -3.5, 3.5); this.square(r); this.carry(r) }
    for (const it of this.items) {
      if (it.ph) { it.p.copy(it.b.position); const a = it.b.quaternion.vmult(XAX); it.yaw = Math.atan2(-a.z, a.x) }
      if (it.st === 'fixed' && it.wob && it.b.type === C.Body.DYNAMIC) { it.p.copy(it.b.position); this.settle(it) }
      if (it.st === 'free') { it.p.copy(it.b.position); if (it.b.sleepState !== 2 && (it.kind === 'letter' || it.kind === 'bonus')) { const q = it.b.quaternion, a = q.vmult(XAX), e = Math.abs(a.y) > .5 ? q.vmult(ZAX) : a; it.yaw = Math.atan2(-e.z, e.x); } if (Math.abs(it.p.x) > 2.45 || Math.abs(it.p.z) > 1.62 || it.p.y < -.2) { this.take(it); it.st = 'gone' } }
      else if (it.st === 'anim' && it.a.sp) this.spitFly(it);
      else if (it.st === 'anim' && !it.a.by && !it.a.ride) { const a = it.a, k = a.k; a.t += DT / (k.slide || (k.fix ? .48 : .32)); const e = clamp(a.t, 0, 1), xz = k.slide ? e : Math.min(1, e * (k.fix ? 3 : 1.6)), yy = k.slide ? Math.max(0, (e - .7) / .3) : k.fix ? Math.max(0, (e - .35) / .65) ** 2 : k.pin ? Math.max(0, (e - .35) / .65) : e; it.p.set(a.from[0] + (k.x - a.from[0]) * xz, a.from[1] + (k.y - a.from[1]) * yy, a.from[2] + (k.z - a.from[2]) * xz); if (it.kind !== 'cone') it.yaw = a.yaw0 + wrap(Math.round(a.yaw0 / (PI / 2)) * PI / 2 - a.yaw0) * xz; if (e >= 1) { if (k.fix) { it.st = 'fixed'; it.post = k.fix; if (it.kind === 'cone') this.stay(it) } else { this.free(it, k.x, k.y, k.z, it.yaw); if (k.pin) it.done = 1; if (k.out) it.b.velocity.set(k.out[0], 0, k.out[1]) } } }
    }
    this.unsink(); this.unsinkBalls(); this.evict(); if (this.ground()) for (let k = 0; k < 3; k++) this.evict(); for (const it of this.items) if (it.kind === 'cone' && it.st === 'free' && Math.abs(it.p.x) > 2) this.thread(it);
    for (const b of this.balls) if (b.st === 'in' || b.st === 'live') this.net(b);
    for (const b of this.balls) if (b.st === 'in') { if (b.p.y < D.fortTop || !this.inFort(b, b.fort, .335)) this.leave(b) } else if (b.st === 'live') {
      b.t += DT; const p = b.p; if (b.by && b.t > .3) b.b.shapes[0].collisionFilterMask = ~G.GRIP; b.b.linearDamping = p.y < .05 ? .45 : .01;
      if (Math.abs(p.x) > 2.42 || Math.abs(p.z) > 1.62) { b.out += DT; if (b.out > 1.5) this.dead(b, 'gone'); continue }
      if (p.y > D.fortTop && p.y < D.fortRim - .02 && b.b.velocity.y < 2) for (const s of [-1, 1]) if (this.inFort(b, this.fort[s], .275)) { b.in = (b.in || 0) + DT; if (b.in > .22 || p.y < D.fortTop + .06) this.enter(b, this.fort[s]) }
    }
    this.sc = (this.sc || 0) - DT; if (this.sc <= 0) { this.sc = .2; this.scores = this.score() }
  }
  setPhase(p) { this.phase = p; this.left = PHASES[p] || 0; this.duty = { '-1': {}, '1': {} }; for (const i of this.items) i.res = null; for (const r of this.robots) { r.gulp = r.spew = 0; r.spl = null; r.gen = null; r.tow = null; r.drag = null; r.half = null; r.quick = false; r.td = 0; r.job = null; r.intake = true; r.pend = 0; if (p === 'manual' && r.human && !r.held) r.want = UP } this.say('phase', { p }) }
  next() {
    const p = this.phase, order = ['ready', 'auto', 'exchange', 'pre1', 'manual', 'modify', 'pre2', 'final', 'settle', 'done'];
    if (p === 'auto') this.exchange();
    if (p === 'manual') for (const r of this.robots) { r.ok = this.inStart(r); if (!r.ok && r.human) this.say('info', { txt: 'หุ่นไม่ได้อยู่ในพื้นที่เริ่มต้น (R34) — ปรับแต่งไม่ได้' }) }
    if (p === 'manual') { for (const s of [-1, 1]) { const k = this.robots.filter(r => r.s === s && r.ok).length; if (k) this.say('score', { s, txt: `เข้า start area ${k} ตัว +${k * HOME}` }) } this.scores = this.score() }
    if (p === 'modify') this.modify();
    const n = order[order.indexOf(p) + 1]; this.setPhase(n); if (n === 'done') this.scores = this.score();
  }
  // R34: ล้อข้างใดข้างหนึ่งอยู่ในพื้นที่เริ่มต้นช่องไหนของฝั่งตัวเองก็ได้ เข้าช่องเดียวกันสองตัวก็ได้
  inStart(r) { return (r.mega ? WHEELS3 : r.twin ? WHEELS2 : WHEELS).some(w => { const [x, z] = this.pt(r, ...w); return Math.abs(x - r.s * D.startX) < D.start + .005 && Math.abs(Math.abs(z) - D.startZ) < D.start + .005 }) }
  exchange() {
    this.exch = []; for (const s of [-1, 1]) for (const t of [-1, 1]) { const c = this.items.filter(i => this.inEx(i, s, t)); if (c.length === 1) { const it = c[0]; this.take(it); it.st = 'gone'; const g = this.gates.find(g => g.s === s && g.t === t); this.fill(g, it.val); this.exch.push({ s, val: it.val }); this.say('score', { s, txt: `แลกโบนัส +${it.val} ลูก` }) } }
  }
  modify() { for (const r of this.robots) if (r.ok) { r.mod = true; if (r.mega && megaFit(r) && r.human) this.say('info', { txt: 'ติดรางช้อนหมุด 8 ช่องบนหุ่นแล้ว' }); if (r.twin) r.max = TWIN.max; if (r.held) this.grip(r); if (r.rk) { const k = r.rk, L = [[k.it, 0], [k.top, .13], [r.top, -.13]]; k.it = k.top = k.q = k.then = r.top = null; r.hd.m = r.hd.go = null; for (const [i, d] of L) if (i) this.free(i, i.p.x + d * Math.cos(r.h), Math.min(i.p.y, .56), i.p.z - d * Math.sin(r.h), i.yaw) } if (!r.held && [-1, 1].every(q => hyp(this.fort[q].x - r.home.x, this.fort[q].z - r.home.z) > .6)) { r.b.position.set(r.home.x, 0, r.home.z); r.b.quaternion.setFromEuler(0, r.home.h, 0); r.b.velocity.setZero(); r.b.angularVelocity.setZero() } } }
  skip() { if (['modify', 'exchange', 'pre1', 'pre2', 'ready'].includes(this.phase)) this.left = 0 }
  score() {
    const o = {}, xf = this.xFace();
    for (const s of [-1, 1]) {
      const m = { ball: 0, letter: 0, make: 0, pin: 0, cone: 0, x: 0, flag: 0, home: this.robots.filter(r => r.s === s && r.ok).length * HOME, pen: 0 }, slot = {};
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
    const f = this.fort[s], mate = this.robots.find(o => o !== r && o.s === s), cost = new Float32Array(N * M), A = [], idle = mate && !mate.human && !mate.tow && (mate.wv || 0) < .1 && this.rank(r) > this.rank(mate);   // A = ที่ที่เพื่อนกำลังจะเดินผ่าน, idle = เพื่อนยืนว่างอยู่ เดี๋ยวหลบให้เอง
    if (mate && !mate.human && this.rank(r) < this.rank(mate)) { const G = mate.goal && mate.goal[2] > this.t ? mate.goal : hyp(mate.wx || 0, mate.wz || 0) > .2 ? [mate.x + mate.wx * .8, mate.z + mate.wz * .8] : null; if (G) { const L = hyp(G[0] - mate.x, G[1] - mate.z), n = Math.min(4, Math.ceil(L / .25)); for (let i = 1; i <= n; i++) A.push([mate.x + (G[0] - mate.x) * i * .25 / Math.max(L, .25), mate.z + (G[1] - mate.z) * i * .25 / Math.max(L, .25)]) } }
    const [mf, ml] = mid(r), hc = Math.cos(r.h), hn = Math.sin(r.h), ox = r.tow ? 0 : mf * hc + ml * hn, oz = r.tow ? 0 : -mf * hn + ml * hc, mb = mate && this.pt(mate, ...mid(mate));   // ตัวหุ่นยื่นไปข้างหน้าและข้างซ้าย คิดจากกลางกรอบจริงตามทิศที่หันอยู่
    const heavy = megaLoad(r);   // มีหมุดในราง: อ้อมห่างหอกลางไว้ ชนแรงแล้วหมุดหล่น
    for (let i = 0; i < N; i++)for (let j = 0; j < M; j++) { const x = X(i) + ox, z = Z(j) + oz, ax = x * s, az = Math.abs(z); let c = 1; if (ax > 2.045 || az > 1.245 || ax < .375 || (ax > 1.84 && az < .75) || (r.mega && ((ax < (heavy ? .78 : .54) && (heavy || az < .57)) || (ax < 1.46 && az > 1.03)))) c = 25; const cs = Math.cos(f.yaw), sn = Math.sin(f.yaw), dx = x - f.x, dz = z - f.z, lx = Math.abs(dx * cs - dz * sn), lz = Math.abs(dx * sn + dz * cs); if (lx < .59 && lz < .59) c = Math.max(c, r.tow ? 1 : 30); if (mate && hyp(x - mb[0], z - mb[1]) < (mate.human ? .78 : .64)) c += mate.human ? 30 : idle ? 5 : 16; else if (A.some(a => hyp(x - a[0], z - a[1]) < .56)) c += 6; cost[i * M + j] = c }
    const st = I(r.x) * M + J(r.z), en = I(gx) * M + J(gz), g = new Float32Array(N * M).fill(1e9), from = new Int16Array(N * M).fill(-1), open = [st]; g[st] = 0; const H = k => hyp(Math.floor(k / M) - Math.floor(en / M), k % M - en % M), F = new Float32Array(N * M);
    while (open.length) { let bi = 0; for (let k = 1; k < open.length; k++) if (F[open[k]] < F[open[bi]]) bi = k; const c = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (c === en) break; const ci = Math.floor(c / M), cj = c % M; for (let a = -1; a < 2; a++)for (let b = -1; b < 2; b++) { const i = ci + a, j = cj + b; if ((!a && !b) || i < 0 || j < 0 || i >= N || j >= M) continue; const k = i * M + j, ng = g[c] + (a && b ? 1.414 : 1) * cost[k]; if (ng < g[k] - 1e-4) { g[k] = ng; F[k] = ng + H(k); from[k] = c; if (!open.includes(k)) open.push(k) } } }
    const out = []; for (let k = en; k >= 0 && k !== st; k = from[k]) out.push([X(Math.floor(k / M)), Z(k % M)]); return out.reverse();
  }
  think(r) {
    if (r.human && this.phase !== 'auto') return; if (!r.gen) r.gen = this.brain(r); this.drive(r, 0, 0, 0); let end; try { end = r.gen.next().done } catch (e) { console.error(e); end = true; r.drag = null; for (const i of this.items) if (i.res === r) i.res = null }   // แผนพังกลางทาง: ปล่อยของที่จองไว้แล้วคิดแผนใหม่ เกมไม่สะดุด
    if (end) r.gen = this.phase === 'auto' ? (function* () { while (1) yield })() : null;
  }
  // ช่องว่างระหว่างกรอบสี่เหลี่ยมของหุ่น (รวมที่ปัดหน้าและก้าม) กับป้อมฝั่งเรา และทิศที่ห่างออก
  clear(r) {
    const f = this.fort[r.s], [x, z] = this.pt(r, ...mid(r)), c = Math.cos(r.h), n = Math.sin(r.h), C = Math.cos(f.yaw), N = Math.sin(f.yaw), dx = x - f.x, dz = z - f.z; let best = [-9, 0, 0];
    for (const [a, b] of [[c, -n], [n, c], [C, -N], [N, C]]) { const d = dx * a + dz * b, g = Math.abs(d) - .247 * Math.abs(a * c - b * n) - .246 * Math.abs(a * n + b * c) - .32 * (Math.abs(a * C - b * N) + Math.abs(a * N + b * C)); if (g > best[0]) best = [g, Math.sign(d) * a, Math.sign(d) * b] } return best;
  }
  // หมุนไปทิศที่ต้องการโดยปลายที่ปัดไม่กวาดโดนป้อม: ลองทางสั้นก่อน แล้วทางอ้อม ถ้าไม่พ้นทั้งคู่ให้ขยับห่างป้อมก่อนค่อยหมุน
  // หมุนข้างป้อม: ดูทั้งวงว่าทางไหนไม่ชนป้อม แล้วคงทิศเดิมจนครบ (ถ้าเลือกใหม่ทุกจังหวะ หุ่นจะหมุนกลับไปกลับมาไม่จบ) ถ้าหมุนไม่ได้ทั้งสองทางให้ถอยห่างป้อมก่อน
  turn(r, e) {
    if (r.tow || Math.abs(e) < .1) { r.td = 0; return clamp(e * 5, -3, 3) } const q = Object.create(r), alt = e - Math.sign(e) * 2 * PI;
    const ok = a => { const n = Math.abs(a); for (let u = Math.min(.12, n); ; u = Math.min(u + .14, n)) { q.h = r.h + Math.sign(a) * u; if (this.clear(q)[0] < .005) return false; if (u >= n) return true } };
    if (r.td && this.t < r.tdT) { const a = Math.sign(e) === r.td ? e : alt; if (ok(a)) return clamp(a * 5, -3, 3) }
    for (const a of [e, alt]) if (ok(a)) { r.td = Math.sign(a); r.tdT = this.t + 3; return clamp(a * 5, -3, 3) }
    r.td = 0; const [g, nx, nz] = this.clear(r); if (g < .25) { const i = r.cmd.vx * nx + r.cmd.vz * nz; if (i < .4) { r.cmd.vx += (.4 - i) * nx; r.cmd.vz += (.4 - i) * nz } } return 0;
  }
  // ยังหันไม่ตรงห้ามเบียดเข้าหาป้อม: เว้นระยะไว้พอหมุนก่อน แล้วค่อยเข้าประชิด
  roomy(r, e) { if (r.tow || Math.abs(e) < .2) return; const [g, nx, nz] = this.clear(r), c = r.cmd, i = c.vx * nx + c.vz * nz, m = (g - .2) * 5; if (i < 0 && -i > m) { const k = -Math.max(0, m) - i; c.vx += k * nx; c.vz += k * nz } }
  shy(r) { const [g, nx, nz] = this.clear(r), c = r.cmd; if ((r.quick || r.fast) && g < .3) { const i = c.vx * nx + c.vz * nz, m = Math.max(0, g - .015) * 5; if (-i > m) { c.vx += (-m - i) * nx; c.vz += (-m - i) * nz } } if (g > .03) return;   // วิ่งเร็ว: เบรกก่อนถึงป้อม จะได้ไม่ชนป้อมไถลไปขวางช่อง
 const i = c.vx * nx + c.vz * nz, k = clamp((.03 - g) / .05, 0, 1); if (i < k * .25) { c.vx += (k * .25 - i) * nx; c.vz += (k * .25 - i) * nz } c.w *= 1 - .6 * k }
  *wait(t) { for (let a = 0; a < t; a += DT) yield }
  *go(r, x, z, h, max = 7, tol = .05) {
    let P = null, pt = 0, bl = 0, st = 0, tn = 0, bd = 9, bt = 0; const q = Object.create(r); q.x = x; q.z = z; q.h = h; if (!r.tow && this.clear(q)[0] < -.03) return false;   // ปลายทางทับป้อม
    for (let t = 0; t < max; t += DT) {
      const d = hyp(x - r.x, z - r.z), e = wrap(h - r.h); r.goal = [x, z, this.t + .1]; if (d < tol && Math.abs(e) < .05) return true;
      const gap = r.quick ? d + .25 * Math.abs(e) : d; if (gap < bd - .04) { bd = gap; bt = t } else if (r.quick ? t - bt > 1.2 : d > .4 && t - bt > 2.6) { if (r.fast && r.lv.plan && !r.tow && d < .25 && Math.abs(e) > .3) yield* this.unwedge(r); return false }   // ไม่คืบหน้า ไปทำงานอื่น
      if (this.crowd(r, x, z)) { if ((bl += DT) > .6) return false } else bl = 0;   // ผู้เล่นยืนขวางปลายทาง ไปทำงานอื่นก่อน
      if ((pt -= DT) <= 0) { P = d > .3 ? this.path(r, x, z) : null; pt = .35 } let tx = x, tz = z; if (P && P.length > 4) [tx, tz] = P[3];
      if (r.hm && this.phase === 'manual' && Math.abs(z) > .9 && Math.abs(r.x) > 1.4) { const B = [[-.17, -.285], [-.17, .215], [.345, -.285], [.345, .215]].map(w => this.pt(r, ...w)), g = Math.sign(z); if (Math.min(...B.map(p => p[1] * g)) < .69) tx = r.s * Math.min(tx * r.s, r.x * r.s + 2.07 - Math.max(...B.map(p => p[0] * r.s))) }   // เลียบชั้นหมุดไปเข้ามุม: ให้ท้ายหุ่นพ้นเสาชั้นก่อนค่อยเบี่ยงออกข้าง
      const L = hyp(tx - r.x, tz - r.z) || 1, v = Math.min(r.drag ? .75 : (r.fast && !r.held) || r.quick ? SPEED.run : SPEED.run * .96, d * (r.quick ? 6 : r.fast ? 5 : 4) + .04) * r.k; st = v > .3 && hyp(r.b.velocity.x, r.b.velocity.z) < .06 ? st + DT : 0; if (st > .45) { tn = 1.1; st = 0 }   // ของในก้ามค้ำสิ่งกีดขวาง: หันข้างซ้ายออกแล้วค่อยไปต่อ
      if (r.fast && r.gun && d > .22 && tn <= 0) this.snap(r);
      if ((tn -= DT) > .45 && !r.held) { const q = r.n ? 1 : -1; P = null; pt = 0; this.drive(r, (-(tx - r.x) + q * (tz - r.z) * .6) / L * .4, (-(tz - r.z) - q * (tx - r.x) * .6) / L * .4, 0) } else if (tn > 0 && r.held) { const g = wrap(Math.atan2(tx - r.x, tz - r.z) - r.h); this.drive(r, tn > .75 ? -(tx - r.x) / L * .3 : (tx - r.x) / L * v, tn > .75 ? -(tz - r.z) / L * .3 : (tz - r.z) / L * v, clamp(g * 5, -3, 3)) } else { this.drive(r, (tx - r.x) / L * v, (tz - r.z) / L * v, 0); this.roomy(r, e); const w = this.turn(r, e); r.cmd.w = r.drag ? clamp(w, -1.4, 1.4) : w; if (!r.tow && d > .06) { this.shy(r); if (r.quick && this.phase === 'final') this.unslot(r) } } yield;
    } return false;
  }
  // ติดซอกข้างป้อมจนหมุนตัวไม่ได้: เลื่อนตามแนวยาวสนามให้พ้นป้อมก่อน
  *unwedge(r) { const f = this.fort[r.s], k = Math.abs(r.z) > 1.05 ? -Math.sign(r.z) : Math.sign(r.z - f.z) || r.t, z0 = r.z; for (let t = 0; t < .9 && Math.abs(r.z - z0) < .5 && Math.abs(r.z) < 1.15 + (r.z * k < 0 ? 1 : 0); t += DT) { this.drive(r, 0, k * .9, 0); yield } }
  // โหมดยาก: ระหว่างเดินทาง ถ้าเป้าอยู่ในระยะและหันเกือบตรงแล้ว ยิงไปด้วยเลยไม่ต้องหยุด
  snap(r) { if (!r.ammo || r.held || r.drag || r.tow || r.bay.length || r.push > 0 || r.aim !== 'fort') return; const o = r.sol; if (o && o.ok && Math.abs(o.yaw) < .7) this.shoot(r, .72) }
  *straight(r, x, z, h, v = r.quick ? .95 : .5, max = 2.2) { let still = 0; for (let t = 0; t < max; t += DT) { const d = hyp(x - r.x, z - r.z), e = wrap(h - r.h); if (d < .012) return true; if (t > .3 && hyp(r.b.velocity.x, r.b.velocity.z) < .02) { if ((still += DT) > .25) return d < .08 } else still = 0; const s = Math.min(v, d * (r.quick ? 7 : 5) + .02); this.drive(r, (x - r.x) / d * s, (z - r.z) / d * s, clamp(e * 6, -3, 3)); yield } return hyp(x - r.x, z - r.z) < .035 }   // มีของยื่นมาค้ำไว้นิดเดียวถือว่าถึงแล้ว
  *dock(r, x, z, h, off = .3) { const c = Math.cos(h), n = -Math.sin(h); if (!(yield* this.go(r, x - c * off, z - n * off, h))) return false; return yield* this.straight(r, x, z, h) }
  *back(r, d = .28) { yield* this.straight(r, r.x - Math.cos(r.h) * d, r.z + Math.sin(r.h) * d, r.h, .8, 1) }
  // เข้าหาของทางข้าง: dir −1 = ของอยู่ข้างซ้าย, +1 = ข้างขวา (สไลด์ข้างแบบแมคคานัม) และถอยออกทางตรงข้าม
  *slide(r, x, z, h, dir, off = .2, tol, pick) { const a = Math.sin(h) * dir, c = Math.cos(h) * dir; if (!(yield* this.go(r, x - a * off, z - c * off, h, 7, tol))) return false; if (r.quick && this.phase === 'final') r.up = this.t + 2.6; if (pick) for (let t = 0; t < 1.4 && r.lift < CLEAR; t += DT) { r.tall = this.t + 1.2; yield } return yield* this.straight(r, x, z, h) }   // pick = ยกก้ามให้พ้นปากช่องก่อนค่อยเข้าดูด
  // แนบข้างซ้ายดันบล็อกเข้าหาล้อจนล้อจับและพาเข้าท้องหุ่น
  *suck(r, j) { for (let t = 0; t < 2.8; t += DT) { const f = j.st === 'free', b = j.st === 'bay' && j.rob === r; if (!f && !b) return false; if (b && this.inBay(j) && Math.abs(j.vl) < .3 && (Math.abs(j.sk) < .05 || t > 2.6)) return true; if (r.quick && b && Math.abs(j.sk) < .05 && (j.bl > -.13 || (r.bay.length === BAY && t > .5 && j.bl > -.215 && Math.abs(j.vl) < .03))) return true; r.tall = this.t + .4; const l = b ? j.bl : this.loc(r, j.p.x, j.p.z)[1], v = l < -.25 ? (r.quick ? .28 : .16) : 0; if (f && l < -.46) return false; this.drive(r, -Math.sin(r.h) * v, -Math.cos(r.h) * v, 0); yield } return j.st === 'bay' && this.inBay(j) }
  *away(r, dir, d = .24) { yield* this.straight(r, r.x - Math.sin(r.h) * dir * d, r.z - Math.cos(r.h) * dir * d, r.h, r.quick ? 1.2 : .8, 1) }
  *act(r, max = 2.6) { const had = r.held, fl = r.flag; for (let t = 0; t < max; t += DT) { if (r.near && r.near.do !== 'sweep' && r.near.do !== 'eject') this.grip(r); if (r.held !== had || r.flag !== fl) { yield* this.wait(.5); for (let w = 0; r.rel && w < 2; w += DT) yield; return true } yield } return false }
  // ท่าหน้าหันเข้าด้านป้อมที่บล็อกตัวนี้วางอยู่ เพื่อใช้ลูกกลิ้งปัด
  faceFort(it, q = .488) {
    const f = it.fort, c = Math.cos(f.yaw), n = Math.sin(f.yaw), [lx, , lz] = it.l, u = Math.abs(lx) > Math.abs(lz) ? [Math.sign(lx), 0] : [0, Math.sign(lz)], x = f.x + (u[0] * c + u[1] * n) * q, z = f.z + (-u[0] * n + u[1] * c) * q, wx = u[0] * c + u[1] * n, wz = -u[0] * n + u[1] * c;
    if (Math.abs(x + wx * .15) > 1.86 || Math.abs(x + wx * .1) < .36 || Math.abs(z + wz * .15) > 1.26) return null; return [x, z, Math.atan2(wz, -wx)];
  }
  // ท่าเอาข้างซ้ายเข้าหาของบนพื้น เลือกทิศที่ใกล้และไม่ติดกำแพง/ป้อม: v = แนวตามยาวของก้ามหรือช่องดูด, d = ระยะจากกลางหุ่น
  wall(f, x, z) { const c = Math.cos(f.yaw), n = Math.sin(f.yaw), a = x - f.x, b = z - f.z; return Math.abs(a * c - b * n) < .36 && Math.abs(a * n + b * c) < .36 }   // จุดนี้อยู่ในตัวป้อม: ดูดบล็อกโดยดันเข้าหาป้อมจะพาป้อมไถล
  // ช่องว่างระหว่างกรอบหุ่นกับแท่นกลางสนาม (หอและโต๊ะ)
  gapT(q) { const [x, z] = this.pt(q, ...mid(q)), c = Math.abs(Math.cos(q.h)), n = Math.abs(Math.sin(q.h)), C = Math.cos(q.h), N = -Math.sin(q.h); let g = Math.max(Math.abs(x) - .115 - .247 * c - .246 * n, Math.abs(z) - 1.28 - .247 * n - .246 * c); for (const [a, b, w] of [[C, N, .247], [-N, C, .246]]) g = Math.max(g, Math.abs(x * a + z * b) - w - .115 * Math.abs(a) - 1.28 * Math.abs(b)); return g }
  leftTo(r, p, v, d, yaw, no) {   // no = ทิศที่ลองแล้วไม่สำเร็จ (ส่งมาเมื่อต้องการท่าที่ตัวหุ่นไม่ติดแท่นกลางและตะกร้าด้วย)
    const s = r.s, f = this.fort[s], Q = no && Object.create(r), m = no && this.robots.find(o => o !== r && o.s === s); let best = null, bq = 1e9;
    for (let i = yaw == null ? 0 : -4; i < 16; i++) {
      const H = i < 0 ? wrap(yaw + i * PI / 2) : 0, a = i < 0 ? Math.atan2(-Math.cos(H), -Math.sin(H)) : i * PI / 8, dx = Math.cos(a), dz = Math.sin(a), h = Math.atan2(-dx, -dz), fx = Math.cos(h), fz = -Math.sin(h), x = p.x - dx * d - fx * v, z = p.z - dz * d - fz * v, X = x - dx * .16, Z = z - dz * .16; if (Math.abs(x + fx * .345) > D.ix - .02 || Math.abs(z + fz * .345) > D.iz - .02) continue;   // ที่ปัดหน้าต้องไม่ชนกำแพง
     
      if (x * s < .38 || x * s > 1.93 || Math.abs(z) > 1.2 || X * s < .38 || X * s > 1.98 || Math.abs(Z) > 1.24 || (x * s > 1.76 && Math.abs(z) < .95) || hyp(x - f.x, z - f.z) < .62 || hyp(X - f.x, Z - f.z) < .58) continue;
      if (no) { if (no.some(a => Math.abs(wrap(a - h)) < .2)) continue; Q.h = h; Q.x = x; Q.z = z; if (this.gapT(Q) < .012 || this.clear(Q)[0] < .01) continue; Q.x = x - dx * .2; Q.z = z - dz * .2; if (this.gapT(Q) < .03 || this.clear(Q)[0] < .02) continue }
      const q = hyp(X - r.x, Z - r.z) + (m && hyp(X - m.x, Z - m.z) < .62 ? 1 : 0) + .12 * Math.abs(wrap(h - r.h)) + (yaw != null && i >= 0 ? .5 : 0) + (this.wall(f, p.x + dx * .13, p.z + dz * .13) ? 1.2 : 0); if (q < bq) { bq = q; best = [x, z, h] }
    } return best;
  }
  // ท่าคีบ: ข้างซ้ายหันเข้าหาของ แนวก้ามตรงของ
  poseFor(r, it) {
    const s = r.s, p = it.p;
    if (p.y > .7 || (Math.abs(p.x) < .15 && p.y > .2)) return null;   // ชั้นหมุดสูงเกินลิฟต์ท่อนเดียว และของกลางโต๊ะไกลเกินก้ามที่ยื่นข้างไม่ได้ (ใช้ที่ปัดบนกวาดลงพื้นก่อน)
    if (it.kind !== 'cone' || !r.fast) return this.leftTo(r, p, armF(r), armR(r));
    if (Math.abs(p.x) < .13) { const z = p.z + s * armF(r); return z * s < 1.22 && z * s > -1.13 && p.x * s > .045 ? [s * Math.max(r.twin ? .300 : .328, p.x * s + armR(r)), z, s * PI / 2] : null }   // ล้มอยู่ในช่องใต้โต๊ะ: เอาข้างซ้ายแนบโต๊ะแล้วเอื้อมเข้าไปคีบ (ลึกกว่านี้ก้ามไม่ถึง)
    const o = this.leftTo(r, p, armF(r), armR(r), undefined, it.no || []); if (!o && it.no && it.no.length) it.no = []; return o;
  }
  *fetch(r, it) { const o = this.poseFor(r, it); if (!o) return false; it.res = r; const ok = yield* this.slide(r, ...o, -1); let g = false; if (ok && !r.held && this.usable(r, it)) g = yield* this.act(r); it.res = null; if (hyp(r.x - o[0], r.z - o[1]) < .2) yield* this.away(r, -1); return g && !!r.held }
  *put(r, x, z, h, front = false) {
    // กรวย: ยกขึ้นสุดให้พ้นหัวเสาตั้งแต่จุดตั้งหลัก แล้วค่อยเดินเข้าไปสวม
    const c = Math.cos(h), n = Math.sin(h), cone = r.held && r.held.kind === 'cone'; let ok = yield* this.go(r, front ? x - c * .32 : x + n * .22, front ? z + n * .32 : z + c * .22, h, 7);
    if (ok && cone) for (let t = 0; t < 2 && r.lift < Math.min(r.max, LIFT_MAX) - .012; t += DT) { r.hi = this.t + 3; this.drive(r, 0, 0, 0); yield } if (ok) ok = yield* this.straight(r, x, z, h); r.hi = 0;
    if (!ok) { yield* this.drop(r); return false } const g = yield* this.act(r); yield* (front ? this.back(r) : this.away(r, -1)); if (!g) yield* this.drop(r); return g }
  *drop(r) { for (let i = 0; i < 4 && r.held; i++) { if (!r.near) this.grip(r); if (r.held) yield* this.away(r, -1, .2) } }
  crowd(r, x, z) { const o = !r.human && this.robots.find(o => o !== r && o.s === r.s && o.human); return !!o && this.phase !== 'auto' && hyp(x - o.x, z - o.z) < .58 }
  open(it, r) { return this.usable(r, it) && !this.crowd(r, it.p.x, it.p.z) && (!it.res || it.res === r) }
  // จัดตำแหน่งป้อมใหม่ให้เดินได้รอบและไม่ขวางโต๊ะกลาง: จับป้อมจากด้านที่เข้าถึงได้แล้วลากไปที่ x = 1.25, z = 0
  *towOut(r, X0 = 1.25, Z0) {
    if (!r.quick) return yield* this.towTo(r, X0); const m = this.robots.find(o => o !== r && o.s === r.s);   // โหมดยาก: ลากทีละคัน อีกคันหลีกทางให้ก่อน
    if (m && m.pull > this.t) { const t = this.t + .8; yield* this.aside(r, () => this.t < t); return false } r.pull = this.t + 7; const ok = yield* this.towTo(r, X0, Z0); r.pull = 0; return ok;
  }
  *towTo(r, X0, Z0) {
    const s = r.s, f = this.fort[s], X = s * X0, W = Z0 || 0, ok = () => Z0 != null ? hyp(f.x - X, f.z - W) < .14 : Math.abs(f.x) < X0 + .08 && Math.abs(f.x) > X0 - (X0 < 1.2 ? .05 : .13) && Math.abs(f.z) < .3; if (ok()) return true; const free = (x, z) => x * s > (r.quick ? .33 : .40) && x * s < (r.quick ? 1.80 : 1.74) && Math.abs(z) < (r.quick ? 1.28 : 1.22) && !(x * s > 1.66 && Math.abs(z) < .95), C = [];
    for (let i = 0; i < 4; i++) { const a = f.yaw + i * PI / 2, u = Math.cos(a), v = -Math.sin(a), x = f.x + u * .487, z = f.z + v * .487; if (free(x, z) && free(X + u * .487, W + v * .487) && free(f.x + u * .7, f.z + v * .7) && !this.crowd(r, x, z)) C.push([hyp(x - r.x, z - r.z), x, z, wrap(a + PI), X + u * .487, W + v * .487]) }
    if (!C.length) return false; const [, x, z, h, ex, ez] = C.sort((a, b) => a[0] - b[0])[0]; if (!(yield* this.dock(r, x, z, h, .22)) || !this.towGrab(r)) return false; yield* this.straight(r, ex, ez, h, .5, 4); r.tow = null; yield; yield* this.back(r, .16); return ok();
  }
  // กวาดของบนโต๊ะกลางลงพื้นด้วยที่ปัดบน แล้วถอยออก
  *tSweep(r, it, T = .35) {
    const s = r.s, h = s < 0 ? 0 : PI, z = TABZ(it.p.z + (r.twin ? s * TWIN.lane : 0), -s, r.twin); it.res = r; const ok = yield* this.dock(r, s * .30, z, h, .34); if (ok || Math.abs(r.x) < .34) { r.sweep = T + 1.6; yield* this.wait(T); yield* this.straight(r, r.x + s * .42, r.z, h, .38, 1.7); yield* this.wait(.2) } it.res = null; if (Math.abs(it.p.x) < .15 && it.p.y > .2) this.ban(it, r.s, 8); return ok;
  }
  onTable(r, kind, side = 0) { return this.items.filter(i => i.kind === kind && i.p.z * side >= 0 && i.st === 'free' && Math.abs(i.p.x) < .15 && i.p.y > .2 && Math.abs(i.p.z) < 1.2 && !this.bad(i, r.s) && this.open(i, r) && !this.crowd(r, r.s * .3, i.p.z)).sort((a, b) => (b.val || 0) - (a.val || 0) + (hyp(a.p.x - r.x, a.p.z - r.z) - hyp(b.p.x - r.x, b.p.z - r.z)) * 10)[0] }
  // ท่าเอาหน้าหุ่นเข้าหาบล็อกบนพื้นโดยที่ปัดล่างลงได้ไม่ติดโต๊ะ กำแพง หรือป้อม: คืน [จุดตั้งหลัก, จุดชิดบล็อก, ทิศ]
  hookPose(r, it, d = .302, far = .46) {
    let best = null, bq = 1e9; const p = it.p, q = Object.create(r), o = this.robots.find(o => o !== r && o.s === r.s); for (let i = 0; i < 120; i++) {   // เกี่ยวตรงกลางก่อน ถ้าติดขอบสนามให้เข้าเยื้องข้าง
      const h = wrap(i * PI / 12), e = [0, .07, -.07, .14, -.14][i / 24 | 0], c = Math.cos(h), n = -Math.sin(h), a = p.x - n * e, b = p.z + c * e, x = a - c * d, z = b - n * d, X = a - c * far, Z = b - n * far; if (X * r.s < .42 || X * r.s > 1.98 || Math.abs(Z) > 1.2 || (X * r.s > 1.76 && Math.abs(Z) < .95) || (o && hyp(X - o.x, Z - o.z) < .5)) continue; q.h = h; q.x = x; q.z = z; if (this.solid(q, [-.17, .345, .03, .34, -.285, .215]) > .008) continue; q.x = X; q.z = Z; if (this.clear(q)[0] < .02) continue;
      const k = hyp(X - r.x, Z - r.z) + .16 * Math.abs(wrap(h - r.h)) + Math.abs(e) * 8; if (k < bq) { bq = k; best = [X, Z, x, z, h] }
    } return best;
  }
  // หลบไปจอดรอข้างป้อมจนกว่าเงื่อนไขจะหมด (ถ้าลากบล็อกอยู่ให้หยุดรอตรงนั้น)
  *aside(r, busy, max = 30) {
    let g = null, end = false; for (let t = 0; t < max && busy(); t += DT) { if (!r.drag && !end) { const m = this.robots.find(o => o !== r && o.s === r.s); g = g || this.go(r, r.s * 1.45, (m && m.z * r.z > 0 && r.z * r.t < 0 ? r.t : r.z < 0 ? -1 : 1) * .95, r.h, 5, .08); if (g.next().done) end = true } else this.drive(r, 0, 0, 0); yield }
  }
  autoOf(r) { return r.s === this.cfg.side ? this.cfg.auto : AUTO }
  bad(i, s) { return !!i.skip && i.skip[s] > this.t }
  ban(i, s, t) { i.skip = { ...i.skip, [s]: this.t + t } }
  /* ---------- โปรแกรม auto: เขียนลำดับและพิกัดไว้ครบก่อนออกตัว (รู้แค่การ์ดกับช่องเริ่ม) ระหว่างวิ่งรู้แค่ตำแหน่งตัวเองกับเวลา ไม่มองหาบล็อกหรือลูกบอล จบโปรแกรมแล้วจอดอยู่ตรงนั้น ---------- */
  // จุดกึ่งกลางของคู่ที่จะปัดในแถวสี่อัน: 0 = ตรงกลาง (2 3), -1 = คู่ซ้าย, 1 = คู่ขวา มองจากหุ่นที่หันเข้าโต๊ะ
  spot(r) { return r.t * MID - (this.autoOf(r).at || 0) * r.s * .22 }
  // บล็อกโบนัสในคู่ที่จะปัด: [แต้ม, z] เรียงจากแต้มมาก
  prize(r, m = this.spot(r)) { return CARDS[this.card - 1].map((c, i) => [c, CARD_Z[i]]).filter(([c, z]) => c !== 'c' && Math.abs(z - m) < .2).sort((a, b) => b[0] - a[0]) }
  // คู่ที่จะปัดเป็นกรวยล้วน (เช่น การ์ด 1 อันที่ 2 3): ปัดเสร็จแล้วไปต่อคู่ข้าง ๆ ในครึ่งเดียวกันที่มีโบนัสแต้มมากสุด ถ้าทั้งครึ่งไม่มีโบนัสเลยก็ปัดกรวยที่เหลือลงมาให้หมด
  more(r) {
    const m = this.spot(r); if (this.prize(r)[0]) return []; const C = [-.22, .22].map(d => r.t * (MID + d)).concat(r.t * MID).filter(c => Math.abs(c - m) > .3 || Math.abs(m - r.t * MID) < .01 && c !== m).map(c => [c, (this.prize(r, c)[0] || [0])[0]]).sort((a, b) => b[1] - a[1]); return (C[0][1] ? C.slice(0, 1) : C).map(c => c[0]);
  }
  // ฝั่งละสองคันแบ่งงานกัน: คันที่คู่ที่จะปัดมีบล็อกแต้มมากกว่าเป็นตัวปัด อีกคันดูดบอล คู่แข่งสลับหน้าที่ได้ถ้ามีบล็อกทั้งสองครึ่ง
  baller(s) {
    const R = this.robots.filter(o => o.s === s), q = s === this.cfg.side && Array.isArray(this.cfg.auto.seq) && this.cfg.auto.seq[0], v = R.map(o => (this.prize(o)[0] || [0])[0]); if (R.length < 2) return q === 'mid' || (!q && v[0]) ? null : R[0];
    if (q === 'mid' || q === 'ball') return R[q === 'ball' ? 0 : 1]; this.dice ||= {}; const swap = s !== this.cfg.side && v[0] && v[1] && (this.dice[s] ??= Math.random()) < .4; return R[(v[1] > v[0]) !== !!swap ? 0 : 1];
  }
  program(r) {
    if (r.mega) return megaProgram(this, r);
    const s = r.s, t = r.t, A = this.autoOf(r), F = s < 0 ? 0 : PI, W = -t * PI / 2, P = [], add = (txt, ...q) => P.push({ txt, q }), out = s * .72, X = s * D.exch.x;
    if (this.baller(s) === r) { if (r.twin) { const z = s * TWALK[t * s > 0 ? 1 : 0], h = -s * PI / 2; const z1 = z - Math.sign(z) * .025; add('วิ่งเฉียงพร้อมหันข้างขวาเข้าหอกลาง', 'swing', s * .46, z1, h); add('เลียบหอกลางดูดบอลจนจบ auto', 'feed', s * TDOCK, z1, h); return this.split(r, P) } const z = t * s < 0 ? t * .085 : -t * .015; add('เข้าหอกลาง', 'go', s * .60, z, F); add('ดูดบอลจากหอกลางจนจบ auto', 'feed', s * .31, z, F); return this.split(r, P) }
    const m = this.spot(r), at = A.at || 0, M = [m, ...this.more(r)], last = M[M.length - 1];   // M = คู่ที่ปัดตามลำดับ โบนัสที่จะพาไปวางอยู่ในคู่สุดท้าย
    // หุ่นแบบ 2: ปากช่องกว้างก้อนเดียว ปัดทีละอัน โบนัสสองก้อนเอาก้อนแต้มมากไว้ท้ายจะได้พ่นออกก่อน ถ้าคู่กับกรวยเก็บโบนัสก่อนแล้วค่อยปัดกรวย
    if (r.twin) {
      const [b, o] = this.prize(r, last), Z = [], c = []; (b ? [...M].reverse() : M).forEach(n => CARD_Z.filter(z => Math.abs(z - n) < .2 && !Z.includes(z)).sort((p, q) => b && n === last ? (Math.abs(q - b[1]) - Math.abs(p - b[1])) * (o ? 1 : -1) : p - q).forEach(z => { Z.push(z); c.push(n) })); Z.forEach((z, i) => Z[i] = z - TWIN.lane * Math.cos(F)); const x = X + t * TWIN.lane, mid = s * .44; add('เอียงแล้วพุ่งไปหน้าบล็อกอันแรก', 'dash', out, Z[0], F); Z.forEach((z, i) => { if (i) add(M.length < 2 ? 'เลื่อนไปหน้าบล็อกอันที่สอง' : 'เลื่อนไปหน้าอันถัดไป', 'line', mid, z, F, .8); add('ปัดบล็อกลงช่อง', 'sweep', s * .30, z, F, A.block, i && i === Z.length - 1 ? out : mid); P[P.length - 1].c = c[i] });
      if (!b) return this.split(r, P); add('พาโบนัส ' + b[0] + ' ไปหน้าโซน', 'go', x, t * .80, W); add('เข้าโซนโบนัส', 'line', x, t * (D.exch.z - .27), W, .6); add('พ่นโบนัสลงโซน', 'spew'); add('ถอยพ้นบล็อก', 'line', x, t * .72, W, .9); return this.split(r, P);
    }
    add('เอียงแล้วพุ่งไปหน้า' + (at ? at < 0 ? 'คู่ซ้าย' : 'คู่ขวา' : 'อันที่ 2 3'), 'dash', out, m, F); add(at ? at < 0 ? 'ปัดคู่ซ้าย' : 'ปัดคู่ขวา' : 'ปัด 2 3', 'sweep', s * .30, m, F, A.block, out); P[P.length - 1].c = m; let [b, o] = this.prize(r, last);
    for (const c of M.slice(1)) { add('เลื่อนไปหน้า' + (b ? 'โบนัส ' + b[0] : 'กรวยที่เหลือ'), 'go', out, c, F); add(b ? 'ปัดโบนัส ' + b[0] : 'ปัดกรวยที่เหลือ', 'sweep', s * .30, c, F, A.block, out); P[P.length - 1].c = c } if (!b) return this.split(r, P);
    // หันหน้าตรงเข้าโต๊ะตลอด ไม่หมุนตามบล็อกที่ตก: เลื่อนข้างให้ตรงแนวบล็อกแต้มมากสุด เดินหน้าตรงไปกด แล้วพาไปวาง
    // มีโบนัสสองก้อนติดกัน: เยื้องหนีก้อนข้าง ๆ ไม่ให้ลากไปทั้งคู่ (โซนรับได้ก้อนเดียว) อันริมสุดเยื้องออกไม่ได้เพราะชนโครงกล่องปลายโต๊ะ จึงเอาก้อนถัดเข้ามาแทน
    const q = c => Math.abs(c[1]); if (o && q(b) > 1.1) [b, o] = [o, b]; const z = t * clamp(q(b) + (!o ? 0 : q(o) < q(b) ? .08 : q(b) > .6 ? -.08 : -.03), .44, .99); add('เลื่อนให้ตรงโบนัส ' + b[0], 'go', out, z, F); add('กดโบนัส ' + b[0], 'hook', s * HOOK, z, F); add('ลากออกจากโต๊ะ', 'line', X, z, F, .6); add('หันเข้าโซนโบนัส', 'go', X, t * .76, W); add('ลากเข้าโซนโบนัส', 'line', X, t * (D.exch.z - .235), W, .5);
    add('ยกที่ปัด', 'lift', .5); add('ถอยพ้นบล็อก', 'line', X, t * .72, W, .9); return this.split(r, P);
  }
  // แตกทุกขั้นเป็นท่าที่หุ่นล้อแมคคานัมเขียนโปรแกรมจริง: เดินหน้า ถอยหลัง สไลด์ข้าง หรือหมุนอยู่กับที่ ทีละท่า คิดจากจุดเริ่มต้นไว้ล่วงหน้าทั้งโปรแกรม
  split(r, P) {
    const out = [], n = v => Math.round(Math.abs(v) * 100); let p = [r.home.x, r.home.z, r.home.h];
    const put = (txt, q, v) => { for (const [k, a, x, z, h] of this.moves(r, p, q)) out.push({ txt: (k === 'turn' ? `หมุน${a > 0 ? 'ซ้าย' : 'ขวา'} ${Math.round(Math.abs(a) * 180 / PI)}°` : (k === 'f' ? a > 0 ? 'เดินหน้า' : 'ถอยหลัง' : a > 0 ? 'สไลด์ขวา' : 'สไลด์ซ้าย') + ` ${n(a)} ซม.`) + ' · ' + txt, k, a, q: [k === 'turn' ? 'turn' : 'move', x, z, h, v] }); p = q };
    // ท่าเดิมทิศเดิมต่อกันรวมเป็นท่าเดียว ไม่ต้องหยุดคั่น
    const put2 = (...a) => { const i = out.length; put(...a); const A = out[i - 1], B = out[i]; if (A && B && A.k && A.k !== 'turn' && A.k === B.k && A.a * B.a > 0 && Math.abs((A.q[4] || SPEED.run) - (B.q[4] || SPEED.run)) < .5) { const d = A.a + B.a; B.a = d; B.q[4] = undefined; B.txt = B.txt.replace(/\d+ ซม\./, n(d) + ' ซม.'); out.splice(i - 1, 1) } };
    for (const o of P) { const [op, x, z, h, a, b] = o.q; if (op === 'go') put2(o.txt, [x, z, h]); else if (op === 'line') put2(o.txt, [x, z, h], a); else { out.push(o); if (op !== 'lift' && op !== 'spew' && op !== 'mput') p = op === 'sweep' || op === 'mswp' ? [b, z, h] : op === 'mball' ? [r.s * .62, z, h] : [x, z, h] } } return out;
  }
  // ลองทุกลำดับท่าจากจุดหนึ่งไปอีกจุด (หมุนก่อน หมุนหลัง หรือหมุนคั่นกลาง) เลือกที่ไม่ชนสนามกับป้อมและใช้ท่าน้อย เดินหน้าก่อนสไลด์
  moves(r, [x0, z0, h0], [x1, z1, h1]) {
    const e = wrap(h1 - h0), dx = x1 - x0, dz = z1 - z0, F = h => [Math.cos(h), -Math.sin(h)], R = h => [Math.sin(h), Math.cos(h)], q = Object.create(r), T = Math.abs(e) < .02 ? [] : [['turn', e]]; let best = null, bc = 1e9;
    const hit = () => { const c = this.clear(q)[0], s = this.solid(q, frame(r)); return (c < .01 ? .02 - c : 0) + (s > .008 ? s : 0) + Math.max(0, Math.abs(q.x) - 2.08, Math.abs(q.z) - 1.28) };
    const test = L => {
      let c = 0, x = x0, z = z0, h = h0; const o = []; L = L.filter(a => a[0] === 'turn' || Math.abs(a[1]) > .012);
      for (const [k, a] of L) { const N = Math.ceil(Math.abs(a) / (k === 'turn' ? .15 : .06)), u = k === 'f' ? F(h) : k === 'r' ? R(h) : [0, 0]; for (let i = 1; i <= N; i++) { q.x = x + u[0] * a * i / N; q.z = z + u[1] * a * i / N; q.h = h + (k === 'turn' ? a * i / N : 0); c += hit() * 60 } x += u[0] * a; z += u[1] * a; if (k === 'turn') h += a; c += k === 'turn' ? .3 + Math.abs(a) / 3 : .35 + Math.abs(a) * (k === 'r' ? 1.25 : a < 0 ? 1.1 : 1); o.push([k, a, x, z, h]) }
      if (c < bc) { bc = c; best = o }
    };
    const on = (h, a) => { const f = F(h), s = R(h), A = ['f', dx * f[0] + dz * f[1]], B = ['r', dx * s[0] + dz * s[1]]; for (const L of [[A, B], [B, A]]) test(a ? [...L, ...T] : [...T, ...L]) }; on(h0, 1); on(h1, 0);
    if (T.length) for (const [k, U] of [['f', F(h0)], ['r', R(h0)]]) for (const [j, V] of [['f', F(h1)], ['r', R(h1)]]) { const d = U[0] * V[1] - U[1] * V[0]; if (Math.abs(d) > .2) test([[k, (dx * V[1] - dz * V[0]) / d], ...T, [j, (U[0] * dz - U[1] * dx) / d]]) }
    return best || [];
  }
  // หนึ่งท่าของโปรแกรม: ออกตัวเร่ง วิ่งตรงแกนล้อ แล้วเบรกจนหยุดตรงระยะที่เขียนไว้ ถ้าดันอะไรจนไม่ขยับก็ทำท่าต่อไป
  *move(r, x, z, h, v, max = 5) {
    let u = 0; const A = r.drag ? 1.8 : 3.2; for (let t = 0, still = 0; t < max; t += DT) { const d = hyp(x - r.x, z - r.z), e = wrap(h - r.h); if (d < .008) break; if (t > .3 && hyp(r.b.velocity.x, r.b.velocity.z) < .02) { if ((still += DT) > .3) break } else still = 0; u = Math.min(v, u + A * DT, Math.sqrt(2 * A * d) * .92 + .015); this.drive(r, (x - r.x) / d * u, (z - r.z) / d * u, clamp(e * 6, -1, 1)); yield }
    yield* this.wait(.06);
  }
  *spinTo(r, x, z, h, max = 4) {
    let u = 0; const W = r.drag ? 1.7 : 3, B = r.drag ? 6 : 12; for (let t = 0, still = 0; t < max; t += DT) { const e = wrap(h - r.h), a = Math.abs(e); if (a < .012) break; if (t > .3 && Math.abs(r.b.angularVelocity.y) < .04) { if ((still += DT) > .3) break } else still = 0; u = Math.min(W, u + B * DT, Math.sqrt(2 * B * a) * .85 + .03); this.drive(r, clamp((x - r.x) * 4, -.2, .2), clamp((z - r.z) * 4, -.2, .2), Math.sign(e) * u); yield }
    yield* this.wait(.06);
  }
  // ขยับเข้าออกช้า ๆ ตรงหน้าโต๊ะ บล็อก หรือหอกลาง
  *leg(r, x, z, h, v, max = 5) {
    for (let t = 0, still = 0; t < max; t += DT) { const d = hyp(x - r.x, z - r.z), e = wrap(h - r.h); if (d < .012 && Math.abs(e) < .04) return; if (t > .3 && hyp(r.b.velocity.x, r.b.velocity.z) < .02 && Math.abs(r.b.angularVelocity.y) < .05) { if ((still += DT) > .3) return } else still = 0; const u = Math.min(v, d * 6 + .02) / (d || 1), w = r.drag ? 1.8 : 3; this.drive(r, (x - r.x) * u, (z - r.z) * u, clamp(e * 6, -w, w)); yield }
  }
  // เดินออกจากเขตเริ่มต้นสั้น ๆ เอียงหัวชี้กลางคู่ที่จะปัดพอดี พุ่งตรงตามแนวหัว ใกล้ถึงหน้าโต๊ะค่อยหันหน้าให้ตรง
  *dash(r, x, z, h, v, max = 4) {
    yield* this.leg(r, r.home.x - r.s * .10, r.home.z, r.home.h, .6, .8); const h0 = Math.atan2(-(z - r.z), x - r.x); for (let t = 0; t < .8 && Math.abs(wrap(h0 - r.h)) > .015; t += DT) { this.drive(r, 0, 0, clamp(wrap(h0 - r.h) * 8, -2.6, 2.6)); yield }
    let u = 0; for (let t = 0, still = 0; t < max; t += DT) { const d = hyp(x - r.x, z - r.z), e = wrap(h - r.h); if (d < .02 && Math.abs(e) < .04) break; if (t > .4 && hyp(r.b.velocity.x, r.b.velocity.z) < .02 && Math.abs(e) < .1) { if ((still += DT) > .3) break } else still = 0; u = Math.min(v, u + 3.2 * DT, Math.sqrt(6.4 * d) * .92 + .015); this.drive(r, (x - r.x) / (d || 1) * u, (z - r.z) / (d || 1) * u, d > .55 ? clamp(wrap(h0 - r.h) * 6, -1, 1) : clamp(e * 6, -1.6, 1.6)); yield }
  }
  // หุ่นแบบ 2 ไปหอกลาง: วิ่งเฉียงตรงไปหน้าหอ หมุนเอาข้างขวาเข้าหาหอไประหว่างทาง ถึงแล้วไม่หยุด ไหลต่อเข้าชิดหอเลย
  *swing(r, x, z, h, v, max = 4) {
    const x0 = r.x, z0 = r.z; let u = 0, w = 0; for (let t = 0, still = 0; t < max; t += DT) { const d = hyp(x - r.x, z - r.z), e = wrap(h - r.h); if (d < .03 && Math.abs(e) < .06) return; if (t > .4 && hyp(r.b.velocity.x, r.b.velocity.z) < .02 && Math.abs(e) < .1) { if ((still += DT) > .3) return } else still = 0; u = Math.min(v, u + 3.2 * DT, Math.sqrt(6.4 * d) * .92 + .10); w = hyp(r.x - x0, r.z - z0) < .28 ? 0 : clamp(e * 6, -Math.min(3, w + 12 * DT), Math.min(3, w + 12 * DT)); this.drive(r, (x - r.x) / (d || 1) * u, (z - r.z) / (d || 1) * u, w); w = Math.abs(w); yield }
  }
  *autoRun(r) {
    r.pc = 0; const P = r.prog = this.program(r), run = SPEED.run * (r.fast ? 1 : .96) * r.k, G = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1; r.intake = false;
    // หุ่นจริงไม่เคยวิ่งเหมือนเดิมทุกรอบ: ออกตัวช้าเร็วต่างกัน ล้อลื่นสะสมทีละท่า และบางรอบลื่นแรงจนเพี้ยน e = [x, z, มุม] ที่คลาดจากโปรแกรม
    const e = [0, 0, 0], slip = a => { const k = Math.random() < .07 ? 3 : 1; e[0] += G() * .010 * a * k; e[1] += G() * .014 * a * k; e[2] += G() * .012 * a * k }; yield* this.wait(Math.random() * .35);
    for (r.pc = 0; r.pc < P.length; r.pc++) {
      const Q = P[r.pc].q, op = Q[0], a = Q[4]; let x = Q[1], z, h, b = Q[5]; r.quick = r.fast; if (op !== 'lift' && op !== 'spew' && op !== 'mput') { slip(op === 'dash' || op === 'swing' ? .5 : op === 'move' ? .4 + hyp(Q[1] - r.x, Q[2] - r.z) : op === 'turn' ? 1 : .3); x += e[0]; z = Q[2] + e[1]; h = Q[3] + e[2]; if (b != null) b += e[0] }
      if (op === 'mball' || op === 'mswp' || op === 'mput') yield* megaOp(this, r, op, x, z, h, b);
      if (op === 'dash') yield* this.dash(r, x, z, h, run);
      if (op === 'swing') yield* this.swing(r, x, z, h, run);
      if (op === 'move') yield* this.move(r, x, z, h, a || (r.drag ? .75 : run));
      if (op === 'turn') yield* this.spinTo(r, x, z, h);
      if (op === 'lift') { r.drag = null; yield* this.wait(x) }
      if (op === 'spew') { r.gulp = 0; const o = r.spl = r.bay[0]; r.spew = 1; for (let t = 0; t < 1.4 && r.bay.includes(o); t += DT) { this.drive(r, 0, 0, 0); yield } r.spew = 0; r.spl = null; yield* this.wait(.15) }
      if (op === 'sweep') { yield* this.leg(r, x, z, h, .6, 1.6); const w = a * (1 + G() * .3); r.sweep = w + 1.6; yield* this.wait(w); if (r.twin) { r.gulp = 1; for (let t = 0; t < 1.3 && (r.bay.some(i => i.fl) || this.items.some(i => i.st === 'free' && (i.kind === 'bonus' || i.own === r.s) && i.p.y > .09 && (() => { const [f, l] = this.loc(r, i.p.x, i.p.z); return f < .36 && f > 0 && Math.abs(l - TWIN.lane) < .14 })())); t += DT) yield } yield* this.leg(r, b, z, h, .38, 1.7); r.sweep = r.gulp = 0 }
      if (op === 'hook') { yield* this.leg(r, x, z, h, .4, 1.4); r.drag = true; yield* this.wait(.9) }
      if (op === 'feed') { yield* this.leg(r, x, z, h, .5, 1.6); r.intake = true; let d = -r.t, st = 0, fo = 0; while (this.phase === 'auto') { r.tl = this.left; if (r.twin && (fo = r.sd[0].la > .32 ? fo + DT : 0) > .5) { fo = 0; const z1 = clamp(r.z, -.09, .09); yield* this.leg(r, r.s * .46, z1, h, .5, 1); yield* this.leg(r, x, z1, h, .5, 1) } if (r.twin) { st = Math.abs(r.b.velocity.z) < .03 ? st + DT : 0; if (r.z * d > (d * r.s > 0 ? TWALK[1] : -TWALK[0]) || st > .5) { d = -d; st = 0 } } this.drive(r, -r.s * .12, r.twin ? d * .22 : 0, clamp(wrap(h - r.h) * 4, -.6, .6)); yield } }
    }
  }
  // จอดใต้กล่องบนชั้น ท้ายชิดกำแพง ให้ปากถังด้านบนอยู่ใต้กล่อง แล้วดึงแผ่นเลื่อนให้ลูกบอลร่วงลงถัง
  *tGate(r) {
    const g = this.gates.find(g => g.s === r.s && g.t === r.t); if (!g || g.open) return false; const x = r.s * D.resX, z = r.t * 1.331, h = r.t * PI / 2;
    const ok = !this.crowd(r, x, z) && (yield* this.go(r, x, r.t * .93, h, 5, .04)) && (yield* this.straight(r, x, z, h, .5, 1.6)); if (!this.gate(r.s, r.t)) return false; yield* this.wait(ok ? 1.5 : 1.3); if (ok) yield* this.straight(r, x, r.t * .9, h, .8, 1); return true;
  }
  // ที่ปัดบนยื่นซ้ายมากกว่าขวา และก้ามอยู่ข้างซ้าย จึงเยื้องได้แต่ทางขวาของหุ่นก่อนชนเสาหอ
  lane(r) { return r.twin ? () => 0 : t => t * (t * r.s < 0 ? .085 : -.015) }
  dockAt(r, b, t) { if (r.twin) return b.st === 'dock'; const e = (b.p.z - this.lane(r)(t)) * -r.s; return b.st === 'dock' && b.p.x * r.s > -.03 && e > -.215 && e < .175 }
  // บอลบนพื้นฝั่งเราที่ยังไม่มีใครไปเก็บ
  strays(r) { const s = r.s, f = this.fort[s]; return this.balls.filter(b => b.st === 'live' && b.p.y < .06 && b.p.x * s > .06 && b.b.velocity.length() < .9 && !(b.skip > this.t) && !(b.tg && b.tg[0] !== r && b.tg[1] > this.t) && hyp(b.p.x - f.x, b.p.z - f.z) > .34 && !this.crowd(r, b.p.x, b.p.z)) }
  // ท่าเข้าเก็บบอลพื้น: ลองหันทุก 15 องศา ให้บอลตรงปากช่องดูดโดยตัวหุ่นไม่ชนกำแพง โต๊ะ ชั้นวาง และป้อม เลือกท่าที่ไปถึงง่ายและกวาดได้หลายลูก
  ballPose(r) {
    if (r.twin) return this.poseS(r); const G = [[-.165, -.285], [-.165, .213], [.333, -.285], [.333, .213]], L = this.strays(r), s = r.s, q = Object.create(r), C = [], m = this.robots.find(o => o !== r && o.s === s);
    for (const b of L) for (let i = 0; i < 24; i++) {
      const h = i * PI / 12, c = Math.cos(h), n = Math.sin(h); for (const f of [.24, .295, .322]) for (const l of [0, -.12, .12]) { if (f > .3 && Math.abs(b.p.x) > .3) continue;   // ชิดโต๊ะ: เข้าใกล้กว่านี้แขนปัดล่างจะพับหลบโต๊ะ
        const x = b.p.x - f * c - l * n, z = b.p.z + f * n - l * c; if (x * s < .29 || G.some(([u, v]) => Math.abs(x + u * c + v * n) > D.ix - .002 || Math.abs(z - u * n + v * c) > D.iz - .002)) continue;
        const X = x - c * .2, Z = z + n * .2; let k = 0; for (const o of L) if (o !== b) { const dx = o.p.x - X, dz = o.p.z - Z, u = dx * c - dz * n, v = dx * n + dz * c; if (u > .16 && u < .52 && Math.abs(v) < .12) k++ }
        C.push([hyp(X - r.x, Z - r.z) + .16 * Math.abs(wrap(h - r.h)) + (l ? .12 : 0) + (f > .25 ? .1 : 0) - .3 * k + (b.skip ? .5 : 0) + (m && hyp(m.x - X, m.z - Z) < .62 ? .8 : 0), b, x, z, h, f, l])
      }
    }
    C.sort((a, b) => a[0] - b[0]); let k = 0; const bad = {};
    for (const o of C) { const id = L.indexOf(o[1]); if (++k > 260) break; if (bad[id] > 60) continue; q.h = o[4]; const c = Math.cos(o[4]), n = Math.sin(o[4]); let ok = true; for (const d of [0, .2]) { q.x = o[2] - c * d; q.z = o[3] + n * d; if (this.clear(q)[0] < .012 || this.solid(q, [-.15, .19, .05, .44, -.19, .19]) + this.solid(q, [.19, .32, .04, .13, -.15, .15]) + this.solid(q, [armF(r) - .142, armF(r) + .101, r.lift - .05, r.lift + .07, -.283, -.209]) > .004) { ok = false; break } } if (ok) return o; bad[id] = (bad[id] || 0) + 1 } return null;
  }
  // หุ่นแบบ 2: เอาข้างขวาเข้าหาลูก h = ทิศที่ข้างขวาหันไป คืนทิศหัวหุ่นไว้ท้ายสุด
  poseS(r) {
    if (r.held) return null;   // ถือของอยู่ ของยื่นพ้นก้ามออกไป ไม่เบียดเข้าหาลูก
    const L = this.strays(r), s = r.s, q = Object.create(r), C = [], m = this.robots.find(o => o !== r && o.s === s), f = .252;
    for (const b of L) for (let i = 0; i < 24; i++) for (const e of [0, .055, -.055]) {
      const h = i * PI / 12, H = h + PI / 2, c = Math.cos(h), n = Math.sin(h), l = e, x = b.p.x - f * c - l * n, z = b.p.z + f * n - l * c, C1 = Math.cos(H), N1 = Math.sin(H); if (x * s < .29 || [-.172, .334].flatMap(u => [[u, -.201], [u, .302]]).some(([u, v]) => Math.abs(x + u * C1 + v * N1) > D.ix - .002 || Math.abs(z - u * N1 + v * C1) > D.iz - .002)) continue;
      const X = x - c * .2, Z = z + n * .2; let k = 0; for (const o of L) if (o !== b) { const dx = o.p.x - X, dz = o.p.z - Z, u = dx * c - dz * n, v = dx * n + dz * c; if (u > .16 && u < .56 && Math.abs(v - e) < .10) k++ }
      C.push([(e ? .06 : 0) + hyp(X - r.x, Z - r.z) + .16 * Math.abs(wrap(H - r.h)) - .3 * k + (b.skip ? .5 : 0) + (m && hyp(m.x - X, m.z - Z) < .62 ? .8 : 0), b, x, z, h, f, l, H, e]);
    }
    C.sort((a, b) => a[0] - b[0]); let k = 0; const bad = {};
    for (const o of C) { const id = L.indexOf(o[1]); if (++k > 420) break; if (bad[id] > 90) continue; q.h = o[7]; const c = Math.cos(o[4]), n = Math.sin(o[4]), S = TWIN.side, w = [.05, .13, S.f[0], S.f[1]]; let ok = true; for (const d of [0, .2]) { q.x = o[2] - c * d; q.z = o[3] + n * d; if (this.clear(q)[0] < .012 || this.solid(q, [-.17, .165, .05, .44, -.130, .1685]) + this.solid(q, [w[2], w[3], w[0], w[1], .130, .297]) + this.solid(q, [.20, .332, .28, .47, -.144, .132]) + this.solid(q, [armF(r) - .083, armF(r) + .083, .25, .37, -.1975, -.130]) > .004) { ok = false; break } } if (ok) return o; bad[id] = (bad[id] || 0) + 1 } return null;
  }
  *pickBall(r) {
    const C = this.ballPose(r); if (!C) { yield* this.wait(.1); return false } const [, b, x, z, hv, f, l, h = hv, e] = C, c = Math.cos(hv), n = Math.sin(hv), n0 = r.ammo, bx = b.p.x, bz = b.p.z; b.tg = [r, this.t + 4]; r.intake = true;
    const wall = f > .3, F = wall || r.twin ? f : f - .035; if (yield* this.go(r, x - c * .2, z + n * .2, h, 1.8 + hyp(x - r.x, z - r.z) / .8, .07)) for (let t = 0; t < (wall ? 1.8 : 1.3) && b.st === 'live' && hyp(b.p.x - bx, b.p.z - bz) < .3; t += DT) { const X = b.p.x - F * c - l * n - r.x, Z = b.p.z + F * n - l * c - r.z, L = hyp(X, Z) || 1, v = r.twin && this.loc(r.sd[0], b.p.x, b.p.z)[0] < F + .006 ? 0 : Math.min(.7, L * 6 + .08) / L; this.drive(r, X * v, Z * v, clamp(wrap(h - r.h) * 6, -3, 3)); yield }
    b.tg = null; if (b.st === 'live') b.skip = this.t + (r.ammo > n0 ? 1 : 7); if (Math.abs(r.x) > 1.93 || Math.abs(r.z) > 1.18) yield* (r.twin ? this.away(r, 1, .16) : this.back(r, .16)); return r.ammo > n0;
  }
  // หุ่นแบบ 2 เก็บลูกจากหอกลาง: เอาข้างขวาชิดหอที่ปลายด้านหนึ่ง แล้ววิ่งเลียบไปอีกปลาย ดูดทั้งสองชั้นไปตลอดทาง
  *along(r, h) {
    const s = r.s, d = -Math.sin(h), e = Math.round(Math.sin(h - (s < 0 ? 0 : PI))); r.intake = true; if (!(yield* this.go(r, s * .60, d * TWALK[0], h, 7, .04))) return false; if (!(yield* this.straight(r, s * TDOCK, d * TWALK[0], h, .5, 1.6))) { yield* this.away(r, e, .25); return false }
    for (let t = 0, st = 0, D = d, n = 0; t < 6 && r.ammo < TWIN.cap && n < 2; t += DT) { st = Math.abs(r.b.velocity.z) < .03 ? st + DT : 0; if (r.z * D > (D === d ? TWALK[1] : -TWALK[0]) || st > .45) { D = -D; st = 0; if (++n > 1 || !this.balls.some(b => this.dockAt(r, b, 1) || (b.st === 'live' && b.p.y > .08 && b.p.y < .4 && Math.abs(b.p.z) < .33 && b.p.x * s > -.10 && b.p.x * s < .25))) break } this.drive(r, -s * .12, D * .24, clamp(wrap(h - r.h) * 5, -1, 1)); yield }
    yield* this.wait(.1); yield* this.away(r, e, .25); return true;
  }
  *tBalls(r, n) {
    const lane = this.lane(r), mine = (b, t) => this.dockAt(r, b, t), q = Object.create(r); q.h = r.twin ? -r.s * PI / 2 : r.s < 0 ? 0 : PI;
    for (let k = 0; k < 4 && r.ammo < n; ) {
      yield; q.x = r.s * .5; q.z = 0; const d = this.clear(q)[0] < .03 || (this.crowd(r, r.s * .5, lane(r.t)) && this.crowd(r, r.s * .5, lane(-r.t))) ? [] : this.balls.filter(b => mine(b, 1) || mine(b, -1)), fl = this.strays(r).length;
      if (d.length < 4 && fl < 3 && this.phase !== 'auto' && (yield* this.tGate(r))) continue;
      if (d.length > 2 || (d.length && !fl)) { const mt = this.robots.find(o => o !== r && o.s === r.s), n1 = d.filter(b => mine(b, r.t)).length, z = (n1 >= d.length - n1 || n1 > 5) && !this.crowd(r, r.s * .5, lane(r.t)) ? lane(r.t) : lane(-r.t); if (mt && Math.abs(mt.x) < .6 && Math.abs(mt.z - z) < .4) { if (!(yield* this.pickBall(r))) k++; continue } if (r.twin) { const n0 = r.ammo; if (!(yield* this.along(r, q.h)) || r.ammo === n0) k++; continue } if (!(yield* this.dock(r, r.s * .31, z, q.h, .25))) { k++; continue } const n0 = r.ammo; for (let t = 0, k0 = 0, m = r.ammo; t < 2.2 && r.ammo < CAP && k0 < .7; t += DT) { if (r.ammo > m) { m = r.ammo; k0 = 0 } else k0 += DT; this.drive(r, -r.s * .12, 0, 0); yield } yield* this.back(r, .25); if (r.ammo === n0) k++ }
      else if (fl) { if (!(yield* this.pickBall(r))) k++ }
      else if (!(this.phase !== 'auto' && (yield* this.tGate(r)))) return r.ammo > 0;
    } return r.ammo > 0;
  }
  // ไปเก็บบอลโดยยิงลูกที่ค้างอยู่ระหว่างทางไปด้วย (เฉพาะโหมดยาก)
  *tGun(r, n) { r.gun = true; const ok = yield* this.tBalls(r, n); r.gun = false; return ok }
  *tShoot(r) {
    if (r.ammo < 4) yield* this.tGun(r, r.fast ? CAP : 7); if (!r.ammo) return false; r.aim = 'fort'; let n = 0;
    for (let k = 0; k < 4 && r.ammo; k++) { const P = this.stand(r); if (!P) { yield* this.wait(.4); continue } if (!(yield* this.go(r, P[0], P[1], P[2], 4.5, .06))) continue; const n0 = r.ammo; yield* this.tHunt(r, 7); n += n0 - r.ammo } return n > 0;
  }
  *tX(r) { if (this.xFace() === r.s) return true; if (r.ammo < 3 && !(r.fast && r.lv.plan)) yield* this.tBalls(r, 4); if (!r.ammo) return false; r.aim = 'x'; const P = this.stand(r); if (!P || !(yield* this.go(r, ...P, 4.5, .03))) { r.aim = 'fort'; return false } let c = 0; for (let t = 0; t < 7 && r.ammo && this.xFace() !== r.s; t += DT) { if ((c -= DT) <= 0 && this.shoot(r)) c = .75; yield } yield* this.wait(.4); r.aim = 'fort'; return this.xFace() === r.s }
  // บล็อก MAKE: ปัดลงจากชั้นป้อม → เอาข้างซ้ายดูดเข้าท้องหุ่น → เอาข้างที่มีบล็อกตรงช่องชิดโต๊ะแล้วดันลง
  *tLetters(r) {
    const s = r.s, mine = f => this.items.filter(j => j.kind === 'letter' && j.own === s && !this.bad(j, r.s) && f(j)), need = ch => this.slots(s).some(k => k.ch === ch); let bad = 0, put = 0; if (r.held) yield* this.drop(r);
    for (let n = 0; n < 14 && bad < 3; n++) {
      if (!this.slots(s).length) return true;
      // บล็อกที่เข้ามาเบี้ยวลงช่องไม่ได้: ถอยจากโต๊ะ พ่นทิ้งข้างตัวแล้วค่อยดูดใหม่
      const cr = [r.bay[0], r.bay[r.bay.length - 1]].find(b => b && Math.abs(b.sk || 0) > .06); if (cr) { if (r.x * s < .78) yield* this.go(r, s * .86, clamp(r.z, -.9, .9), r.h, 2, .08); this.eject(r, cr === r.bay[0] ? 1 : -1); yield* this.wait(1.2); if (cr.st === 'bay' && ++bad > 2) break; continue }
      const have = r.bay.map(b => b.ch), left = this.slots(s).map(k => k.ch); for (const c of have) { const i = left.indexOf(c); if (i >= 0) left.splice(i, 1) }
      const floor = r.bay.length < 3 && left.length ? mine(j => j.st === 'free' && j.p.y < .13 && this.inSlot(j) < 0 && left.includes(j.ch) && this.open(j, r)).map(j => [j, this.leftTo(r, j.p, BF, .285, j.yaw)]).filter(a => a[1]).sort((a, b) => hyp(a[1][0] - r.x, a[1][1] - r.z) - hyp(b[1][0] - r.x, b[1][1] - r.z)) : [];
      if (floor.length) { const [j, o] = floor[0], c = r.bay.length; j.res = r; const ok = yield* this.slide(r, ...o, -1, .16, undefined, 1); const got = ok && (yield* this.suck(r, j)); j.res = null; if (!got) { this.ban(j, r.s, 5); bad++; if (ok) yield* this.away(r, -1) } continue }
      const face = r.bay.length < 3 ? mine(j => j.st === 'fort' && left.includes(j.ch) && this.open(j, r)).map(j => [j, this.faceFort(j)]).filter(a => a[1]).sort((a, b) => hyp(a[1][0] - r.x, a[1][1] - r.z) - hyp(b[1][0] - r.x, b[1][1] - r.z)) : [];
      if (face.length) { if (!(yield* this.knock(r, face[0]))) bad++; continue }
      if (r.bay.length) { const g = yield* this.deliver(r); if (g) put++; else bad++; if (!r.bay.length) return put > 0; continue }
      if (n < 12 && mine(j => j.st === 'fort' && need(j.ch)).length) { const f = this.fort[s], u = f.x, v = f.z; if (!(yield* this.towOut(r))) bad++; else if (hyp(f.x - u, f.z - v) < .05) return put > 0; continue }
      return put > 0;
    }
    while (r.bay.length && put < 9) { if (!(yield* this.deliver(r))) break; put++ } return put > 0;
  }
  *deliver(r, half) {
    const s = r.s, C = []; let cut = 0; for (const side of [1, -1]) { const it = side > 0 ? r.bay[0] : r.bay[r.bay.length - 1]; if (it.kind !== 'letter') continue; for (const k of this.slots(s)) { if (half && k.t !== half && this.slots(s).some(o => o.t === half && o.ch === it.ch)) continue; if (k.i < 2 && side !== -k.t * s) continue; const id = k.i + '|' + k.t + '|' + side; if (r.quick && this.left > 18 && k.ch !== it.ch && this.slots(s).some(o => o.ch === it.ch)) continue;   // ยังมีเวลาและช่องที่ถูกตัวอักษรยังว่าง: ไม่วางผิดช่อง
      if (r.miss?.[id] > this.t || (this.plugged(k, s) && !this.pushable(k, s)) || this.items.some(o => o.st === 'free' && o.p.y < .1 && Math.abs(o.p.z - k.z) < .115 && o.p.x * s > .14 && o.p.x * s < .42)) continue; const h = -s * side * PI / 2, jam = this.plugged(k, s), x = s * (side > 0 ? (jam ? .332 : .36) : SIDE), z = k.z - s * side * BF; if (Math.abs(z) > 1.10 || this.crowd(r, x, z)) continue; const q = Object.create(r); q.z = z; q.h = h; const off = [.2, .13, .07].find(d => (q.x = x + s * d, this.clear(q)[0] > (d > .1 ? -.02 : -.005))); if (!off) { cut = 1; continue } C.push([(k.ch === it.ch ? 0 : 4) + (jam && side < 0 ? 1.5 : 0) + hyp(x - r.x, z - r.z) * .3 + (.2 - off) * 3 + (half && side !== -k.t * s ? 1.2 : 0) + (half ? .3 * Math.abs(wrap(h - r.h)) : 0), x, z, h, side, id, off]) } }   // ช่อง M ชิดกำแพง: หันท้ายหุ่นเข้ากำแพงเท่านั้น
    if (!C.length) { if (!cut) return false; const f = this.fort[s], u = f.x, v = f.z; yield* this.towOut(r, Math.abs(u) < 1.3 ? 1.4 : 1.25); yield; return hyp(f.x - u, f.z - v) > .05 } const [, x, z, h, side, id, off] = C.sort((a, b) => a[0] - b[0])[0], n = r.bay.length; (r.miss ||= {})[id] = this.t + (half ? 3 : r.quick ? 4 : 14); if (!(yield* this.slide(r, x, z, h, side, off))) { if (hyp(r.x - x, r.z - z) < .15) yield* this.away(r, side); return false }
    if (r.bay.length < n) return false; const it = side > 0 ? r.bay[0] : r.bay[n - 1], err = () => Math.abs(this.pt(r, BF, side * .39)[1] - (z - Math.sin(h) * BF)) + .3 * Math.abs(wrap(h - r.h));
    for (let t = 0, k = 0; t < 2.2 && r.bay.length === n; t += DT) { if (err() > .006 && r.push <= 0 && k++ < 4) yield* this.straight(r, x, z, h, .3, .6); if (err() < (t > 1 ? .011 : .008) && this.ejFind(r)) this.eject(r, side); yield } const out = r.bay.length < n; if (out) delete r.miss[id];   // ตรงช่องจริงแล้วค่อยพ่น เบี้ยวนิดเดียวบล็อกครูดขอบช่องแล้วค้าง
    for (let t = 0; out && t < (it.ej ? 1 : .45) && (t < .1 || it.ej || hyp(it.b?.velocity.x || 0, it.b?.velocity.z || 0) > .08); t += DT) { this.drive(r, 0, 0, 0); yield }   // รอให้บล็อกไถลจนนิ่งก่อนค่อยถอย
    if (out && side > 0 && it.st === 'free' && it.p.x * s > .10 && it.p.x * s < .24) yield* this.straight(r, s * .335, z, h, .35, .7);   // เข้าไม่สุด: เอาข้างหุ่นดันตาม
    yield* this.away(r, side, .17); return out;
  }
  // ปัดบล็อกบนชั้นป้อมหนึ่งด้านลงพื้น
  *knock(r, [j, o]) {
    const G = this.items.filter(k => k.kind === 'letter' && k.own === r.s && k.st === 'fort' && k.ch === j.ch && !this.bad(k, r.s)); for (const k of G) k.res = r; const X = o[0] * r.s, off = clamp(Math.cos(o[2]) * r.s > .5 ? X - .37 : Math.cos(o[2]) * r.s < -.5 ? 1.88 - X : .3, .08, .3); if (r.quick && Math.cos(o[2]) * r.s > .5 && Math.abs(r.z - o[1]) > .4) yield* this.go(r, o[0] - Math.cos(o[2]) * off, o[1] + Math.sign(r.z - o[1]) * .62, o[2], 3, .06);   // เข้าหน้าช่องแคบให้ตรงก่อน จะได้ไม่เกี่ยวมุมป้อม
    const c = Math.cos(o[2]), n = -Math.sin(o[2]), ok = r.fast && r.lv.plan ? (yield* this.stage(r, ...o)) && (yield* this.go(r, o[0] - c * off, o[1] - n * off, o[2])) && (yield* this.straight(r, ...o, .5)) : yield* this.dock(r, ...o, off);   // เข้าชิดเบา ๆ ไม่กระแทกป้อมไถลไปขวางทางเพื่อน
    if (ok) { r.sweep = 1.9; yield* this.wait(.3); yield* this.straight(r, r.x - Math.cos(r.h) * .42, r.z + Math.sin(r.h) * .42, r.h, .38, 1.7); yield* this.wait(.2) } for (const k of G) { k.res = null; if (k.st === 'fort') this.ban(k, r.s, 6) } if (j.st === 'free' && this.onShelf(j)) this.ban(j, r.s, 6); return ok;
  }
  /* ---------- คู่แข่งโหมดยาก: เริ่มมาเอาบอลจากตะกร้าบนชั้นทั้งสองตัว ตัวหนึ่งยืนยิงและเสียบกรวย อีกตัวลากป้อมหลบลูกของเราตลอดเวลาแล้วยิงไปด้วย รอบสุดท้ายปัดบล็อกลงให้หมดแล้วค่อยไปพ่นลงช่อง ---------- */
  foe(r) { return r.s !== this.cfg.side && !!FOE[this.cfg.opp] && !r.human }
  // ลูกที่กำลังลอยมาทางป้อมฝั่ง s: [อีกกี่วินาทีถึงระดับปากป้อม, จุดตก x, z]
  incoming(s) { const o = [], late = ({ hard: .4, max: .3 }[this.cfg.opp] || .45) * (s === this.cfg.side ? 1 : 1 - .35 * this.know); for (const b of this.balls) { const v = b.b && b.b.velocity; if (b.st !== 'live' || v.x * s < .5 || this.t - (b.t0 ?? -9) < late) continue;   // เห็นลูกออกจากปากแล้วต้องใช้เวลาตอบสนองเหมือนคน
     const q = v.y * v.y + 19.62 * (b.p.y - .56); if (q < 0) continue; const t = (v.y + Math.sqrt(q)) / 9.81; if (t > .02 && t < 1.7) o.push([t, b.p.x + v.x * t, b.p.z + v.z * t]) } return o }
  // จับป้อมของตัวเองจากด้านไหนก็ได้ที่เข้าถึงและลากได้
  *grabFort(r) {
    const s = r.s, f = this.fort[s], sd = r.fast && r.lv.plan ? -s : r.t, C = []; if (r.tow) return true;
    for (let i = 0; i < 4; i++) { const a = f.yaw + i * PI / 2, u = Math.cos(a), v = -Math.sin(a), x = f.x + u * .487, z = f.z + v * .487, X = f.x + u * .72, Z = f.z + v * .72; if (x * s < .42 || X * s < .36 || X * s > 1.96 || Math.abs(Z) > 1.27 || (x * s > 1.60 && Math.abs(z) < .72)) continue; const m = this.robots.find(o => o !== r && o.s === s); C.push([hyp(x - r.x, z - r.z) + (v * sd > .7 ? 0 : .5) + (m && hyp(m.x - x, m.z - z) < .62 ? 2 : 0), i]) }
    for (const [, i] of C.sort((a, b) => a[0] - b[0]).slice(0, 2)) for (let k = 0; k < 2; k++) {   // ป้อมขยับระหว่างทาง: คำนวณจุดจับใหม่แล้วลองอีกครั้ง
      const a = f.yaw + i * PI / 2, x = f.x + Math.cos(a) * .487, z = f.z - Math.sin(a) * .487, fx = f.x, fz = f.z, h = wrap(a + PI); if (r.fast && r.lv.plan) yield* this.stage(r, x, z, h); if (yield* this.dock(r, x, z, h, .2)) if (this.towGrab(r)) return true; if (hyp(f.x - fx, f.z - fz) < .06) break;
    } return false;
  }
  *tDodge(r) {
    const tv = SPEED.tow * r.k, s = r.s, f = this.fort[s], plan = r.fast && r.lv.plan, ply = s !== this.cfg.side && this.mind && this.mind.n ? this.mind : null, rush = ply && ply.fire[0] + ply.fire[1] > .1 * ply.fire.reduce((a, b) => a + b, 0), stop = () => this.phase === 'manual' ? this.left < (plan ? rush ? 9.5 : r.ammo ? 15 : 9 : 14) : this.left < 1, [cl, cq, cT] = ply ? calm(ply) : [LATE, 1, 1], late = !ply ? LATE : rush && cT >= .1 && !(cq < cT * .7) ? 34 : cT < .1 ? 99 : cq < cT * .7 ? cl : LATE, ammo = () => plan && this.left > late ? 0 : r.ammo, foeMe = s !== this.cfg.side && this.mind ? this.robots.find(o => o.human) : null; let jolt = 0;   // late = ปล่อยลูกที่อมไว้ตอนที่ผู้เล่นมักปล่อยตะกร้านิ่ง, rush = ผู้เล่นชอบรัวยิงท้ายช่วง จึงลากหลบจนวินาทีเกือบสุดท้าย
     const megaUp = () => this.robots.some(o => o !== r && o.s === s && o.mega && !o.human && o.pull > this.t);   // หุ่นแบบ 3 ที่คอมขับกำลังเอาบล็อกลงจากชั้น: ยังไม่ลากป้อมหนี
     if (stop()) return false; if (megaUp()) { this.duty[s].calm = this.t + .5; yield; return false } r.aim = 'fort'; if (!(yield* this.grabFort(r))) { r.tow = null; this.duty[r.s].calm = this.t + 1.5; return false }
    let wx = f.x, wz = f.z, roll = 0, dry = 0, last = -1, stuck = 0, hb = r.h; const mate = this.robots.find(o => o !== r && o.s === s);
    // หมุนหุ่นรอบป้อมให้ไปอยู่ข้างเดียวกับช่องเริ่มต้นของตัวเอง ข้างขวาของหุ่นจะหันเข้าหาป้อมฝั่งเราพอดี
    const H0 = plan ? -s * PI / 2 : r.t < 0 ? -PI / 2 : PI / 2, X0 = plan ? 1.12 : .74, X1 = plan ? 1.50 : 1.42, out = r.t, J = this.duty[s], post = () => plan && J.post && J.post[1] > this.t ? J.post[0] : 0, zs = () => { const o = (r.z - f.z) * out, p = post(); if (p) { const near = (r.z - f.z) * p > 0, a = near ? -.28 : .04; return p === out ? [a + .06, near ? .80 : .64] : [(near ? .80 : .64) + .06, a] } return [o > .25 ? .66 : .82, .38] }; let pp = 0;
    while (r.tow && !stop() && !megaUp()) {
      if (post() !== pp) { pp = post(); roll = 0 } const [zo, zi] = zs(), cx = x => s * clamp(x * s, X0, X1), cz = z => out * clamp(z * out, -zi, zo - .06), P = this.target(r), T = this.incoming(s).filter(t => Math.abs(t[1] - f.x) < .75 && Math.abs(t[2] - f.z) < .75); let vx, vz;
      dry = r.ammo ? 0 : dry + DT; if (!plan && !T.length && (dry > 9 || (dry > 1.2 && !this.robots.some(o => o.s === -s && o.ammo > 2)))) break;   // บอลหมดแล้วยังลากหลบต่อ จนฝั่งเราไม่มีลูกยิงหรือได้เวลาไปเติมบอล
      if (T.length) {   // ลองหนีแปดทิศ เลือกทิศที่ห่างจุดตกของทุกลูกที่สุด
        let bs = -9, bd = 8; for (let i = 0; i < 9; i++) { const a = i * PI / 4, ux = i < 8 ? Math.cos(a) : 0, uz = i < 8 ? Math.sin(a) : 0; let q = 9; for (const [t, x, z] of T) { const m = tv * Math.max(0, t - .1); q = Math.min(q, Math.min(.55, Math.max(Math.abs(cx(f.x + ux * m) - x), Math.abs(cz(f.z + uz * m) - z)))) } if (i === last) q += .04; if (mate && hyp(f.x + ux * .3 - mate.x, f.z + uz * .3 - mate.z) < .55) q -= .3; if (q > bs) { bs = q; bd = i } }
        last = bd; vx = bd < 8 ? Math.cos(bd * PI / 4) * tv : 0; vz = bd < 8 ? Math.sin(bd * PI / 4) * tv : 0; roll = 0;
      } else {   // ไม่มีลูกลอยมา: ส่ายไปมาไม่ให้เล็งถูก และเดินอยู่บนระยะยิงพอดี
        last = -1; const K = foeMe ? this.know : 0, tw = K && this.mind.waits ? this.mind.wait / this.mind.waits : 9; if ((jolt -= DT) < 0 && K > .15 && foeMe.ammo && foeMe.lined > Math.max(.15, tw - .3)) { jolt = .9; roll = 0 }   // ผู้เล่นเล็งนานใกล้ถึงจังหวะที่ชอบกดยิง: ขยับหนีก่อนลูกออก
        if ((roll -= DT) <= 0 || hyp(wx - f.x, wz - f.z) < .08) { roll = .8 + Math.random() * .8; const L = FAR + GUN.l, ox = r.x - f.x, oz = r.z - f.z; let bq = -9;
          for (let k = 0; k < 14; k++) { const x = s * (X0 + Math.random() * (X1 - X0)), z = out * (-zi + .04 + Math.random() * (zo + zi - .14)), d = hyp(x - f.x, z - f.z), hot = Math.abs(hyp(x + ox - P[0], z + oz - P[2]) - L), q = Math.min(d, .5) - (K ? 1.1 * K * this.dread(s, x, z) : 0) - (ammo() ? 1.6 * Math.max(0, hot - .1) : 0) - (ammo() && Math.abs(z + oz) < .42 ? .5 : 0) - (mate && hyp(x - mate.x, z - mate.z) < .62 ? .6 : 0) - (mate && hyp(x + ox - mate.x, z + oz - mate.z) < .62 ? .6 : 0); if (q > bq) { bq = q; wx = x; wz = z } } }
        const L = hyp(wx - f.x, wz - f.z) || 1, v = Math.min(tv, L * 7); vx = (wx - f.x) / L * v; vz = (wz - f.z) / L * v;
      }
      if ((f.x * s < X0 && vx * s < 0) || (f.x * s > X1 && vx * s > 0)) vx = 0; if ((f.z * out < -zi && vz * out < 0) || (f.z * out > zo && vz * out > 0)) vz = 0;
      const o = ammo() ? plan ? r.sol : this.solve(r) : null, e = o && !o.block && Math.abs(o.yaw) < .9 ? o.yaw : clamp(wrap(H0 - r.h), -.5, .5); this.drive(r, vx, vz, clamp(e * 6, -2.4, 2.4)); if (o && o.ok) this.shoot(r, .7);
      stuck = hyp(vx, vz) > .3 && hyp(f.b.velocity.x, f.b.velocity.z) < .06 ? stuck + DT : 0; if (stuck > .5) { stuck = 0; roll = 0 } yield;
    }
    // ก่อนไปเติมบอล เอาป้อมกลับมาไว้กลางฝั่ง คนอื่นจะได้เดินผ่านได้ ท้ายช่วงบังคับเองวางให้เข้าปัดได้ครบสี่ด้าน
    const end = plan ? 7 : 1; let XE = this.phase === 'manual' && this.left < 17 ? plan ? 1.14 : 1.18 : 1.25, ZE = 0;
    if (ply && this.phase === 'manual') { let bq = 9; const X0 = XE; for (const x of [X0, X0 - .16, X0 + .1]) for (const z of [0, -.22, .22]) { const q = this.dread(s, s * x, z) + .5 * hyp(s * x - f.x, z - f.z) + (z || x !== X0 ? .05 : 0); if (q < bq) { bq = q; XE = x; ZE = z } } }   // จอดตะกร้าให้พ้นระยะยิงจากจุดที่ผู้เล่นชอบยืน
    for (let t = 0; t < 2.6 && r.tow && this.left > end && hyp(f.x - s * XE, f.z - ZE) > .06; t += DT) { const x = s * XE - f.x, z = ZE - f.z, L = hyp(x, z), v = Math.min(tv, L * 5); this.drive(r, x / L * v, z / L * v, plan ? clamp(wrap(-4 * f.yaw) * 1.2, -2, 2) : 0); yield }
    r.tow = null; yield; yield* this.back(r, .2); return true;
  }
  // บล็อกที่ยังอยู่บนชั้นป้อม รวมก้อนที่ปัดแล้วเลื่อนแต่ยังไม่หล่น: คิดตำแหน่งในป้อมใหม่ให้ปัดซ้ำได้
  onShelf(j) {
    if (j.st === 'fort') return true; if (j.st !== 'free' || j.kind !== 'letter' || j.p.y < .17 || j.p.y > .34) return false; const f = this.fort[j.own]; if (!f || !this.wall(f, j.p.x, j.p.z)) return false;
    const c = Math.cos(f.yaw), n = Math.sin(f.yaw), a = j.p.x - f.x, b = j.p.z - f.z; j.fort = f; j.l = [a * c - b * n, j.p.y, a * n + b * c]; return true;
  }
  *tClearFort(r) {
    let n = 0; const f = this.fort[r.s]; for (let k = 0; k < 7; k++) {
      const L = this.items.filter(j => j.kind === 'letter' && j.own === r.s && this.onShelf(j) && this.open(j, r)); if (!L.length) break;
      const side = a => Math.cos(a[1][2]) * r.s, A = L.map(j => [j, this.faceFort(j)]).filter(a => a[1]), back = this.items.some(j => j.kind === 'letter' && j.own === r.s && j.st === 'fort' && (o => o && Math.cos(o[2]) * r.s > .5)(this.faceFort(j)));   // ด้านที่หันหาโต๊ะกลางแคบสุด ทำก่อนด้านชิดกำแพง ป้อมจะได้ไม่ถูกดันไปบีบทางเข้า
      if (k < 4 && back && A.length && A.every(a => side(a) < -.5)) break;
      const C = A.filter(a => (k > 3 || !back || side(a) > -.5) && (k > 4 || Math.cos(a[1][2]) * r.s < .5 || a[1][0] * r.s > .60)).sort((a, b) => hyp(a[1][0] - r.x, a[1][1] - r.z) - hyp(b[1][0] - r.x, b[1][1] - r.z) + (this.bad(a[0], r.s) - this.bad(b[0], r.s)) * 3);
      if (C.length && r.fast && r.lv.plan && this.bad(C[0][0], r.s)) break; if (C.length) { const N = L.length; if (this.bad(C[0][0], r.s)) for (const j of L) if (j.ch === C[0][0].ch) this.ban(j, r.s, 0); yield* this.knock(r, C[0]); if (this.items.filter(j => L.includes(j) && this.onShelf(j)).length < N) n++; continue }
      const m = this.robots.find(o => o !== r && o.s === r.s), x = f.x, z = f.z; if (m && m.pull > this.t) break;   // เหลือแต่ด้านที่ชิดกำแพง: ลากป้อมออกมากลางฝั่งก่อน แล้วปัดด้านที่เหลือต่อ
      const ok = yield* this.towOut(r, 1.18); if (!ok || hyp(f.x - x, f.z - z) < .05) break;
    } return n > 0;
  }
  // บล็อกที่ติดซอกจนเอาข้างหุ่นเข้าไปดูดไม่ได้: ใช้ที่ปัดล่างเกี่ยวลากออกมาที่โล่ง
  *tPull(r) {
    const [it, o] = this.items.filter(j => j.kind === 'letter' && j.own === r.s && j.st === 'free' && j.p.y < .13 && this.inSlot(j) < 0 && j.p.x * r.s > .05 && !this.bad(j, r.s) && this.open(j, r) && !this.leftTo(r, j.p, BF, .285, j.yaw)).map(j => [j, this.hookPose(r, j)]).filter(a => a[1]).sort((a, b) => hyp(a[1][0] - r.x, a[1][1] - r.z) - hyp(b[1][0] - r.x, b[1][1] - r.z))[0] || []; if (!it) return false;
    const x = it.p.x, z = it.p.z; it.res = r; if (yield* this.go(r, o[0], o[1], o[4], 4, .03)) {
      yield* this.straight(r, o[2], o[3], o[4], .4, 1.2); r.drag = it; for (let k = 0; k < 1.1 && !(r.la < .5 && this.loc(r, it.p.x, it.p.z)[0] < .235); k += DT) { this.drive(r, 0, 0, 0); yield }
      yield* this.straight(r, r.x - Math.cos(r.h) * .42, r.z + Math.sin(r.h) * .42, r.h, .45, 1.6); r.drag = null; for (let k = 0; k < .6 && r.la < 1.1; k += DT) { this.drive(r, 0, 0, 0); yield } yield* this.back(r, .22);
    } it.res = null; const ok = hyp(it.p.x - x, it.p.z - z) > .08; if (!ok) this.ban(it, r.s, 4); return ok;
  }
  // รอบสุดท้าย: ปัดบล็อกลงให้หมดก่อน แล้วช่วยกันดูดไปพ่นลงช่องจนเต็ม ระหว่างรอคิวก็ยิงลูกที่มีอยู่
  // บล็อกบนพื้นที่ป้อมบังจนเข้าไปดูดไม่ได้: ลากป้อมหนีไปอีกด้าน
  // ปัดบล็อกลงจากชั้นหมดแล้ว ป้อมไม่มีประโยชน์กลางสนาม: ลากไปเก็บมุมที่มีบล็อกน้อยสุด พื้นจะโล่งให้เดินเก็บได้ทุกก้อน
  *tStow(r) {
    const s = r.s, f = this.fort[s], J = this.duty[s], m = this.robots.find(o => o !== r && o.s === s), need = this.slots(s).map(k => k.ch), A = this.items.filter(j => j.kind === 'letter' && j.own === s); if (this.left < 16 || J.stow > this.t || (Math.abs(f.x) > 1.72 && Math.abs(f.z) > .9) || (m && (m.tow || m.pull > this.t)) || A.some(j => this.onShelf(j) || j.st === 'fort')) return false;
    const L = A.filter(j => j.st === 'free' && j.p.y < .13 && this.inSlot(j) < 0 && need.includes(j.ch)); if (!L.length) return false; J.stow = this.t + 8;
    const cost = t => { const x = s * 1.93, z = t * 1.12; return L.reduce((q, j) => q + Math.max(0, .62 - hyp(j.p.x - x, j.p.z - z)) * 5 + (hyp(j.p.x - f.x, j.p.z - f.z) > .4 ? Math.max(0, .42 - segD(j.p.x, j.p.z, f.x, f.z, x, z)) * 4 : 0), 0) + .4 * hyp(x - f.x, z - f.z) }, t = cost(1) < cost(-1) ? 1 : -1, u = f.x, v = f.z;
    r.pull = this.t + 6; yield* this.towTo(r, 1.93, t * 1.12); r.pull = 0; yield; return hyp(f.x - u, f.z - v) > .08;
  }
  *tShift(r) {
    const s = r.s, f = this.fort[s], need = this.slots(s).map(k => k.ch), L = this.items.filter(j => j.kind === 'letter' && j.own === s && j.st === 'free' && j.p.y < .13 && this.inSlot(j) < 0 && need.includes(j.ch) && j.p.x * s > .1), m = this.robots.find(o => o !== r && o.s === s); if (!L.length || (m && (m.tow || m.pull > this.t)) || L.every(j => this.leftTo(r, j.p, BF, .285, j.yaw))) return false;
    // เลือกที่จอดป้อมใหม่ให้ห่างบล็อกที่ยังต้องใช้ทุกก้อน และทางลากไม่ทับก้อนอื่น
    const cost = (x, z) => L.reduce((q, j) => q + Math.max(0, .78 - hyp(j.p.x - x, j.p.z - z)) * 4 + (hyp(j.p.x - f.x, j.p.z - f.z) > .5 ? Math.max(0, .45 - segD(j.p.x, j.p.z, f.x, f.z, x, z)) * 3 : 0), 0); let best = null, bc = cost(f.x, f.z) - .35;
    for (let X = .95; X < 1.52; X += .11) for (let Z = -.7; Z < .71; Z += .14) { const c = cost(X * s, Z) + .3 * hyp(X * s - f.x, Z - f.z); if (c < bc) { bc = c; best = [X, Z] } } if (!best) return false;
    const u = f.x, v = f.z; r.pull = this.t + 7; yield* this.towTo(r, best[0], best[1] || .001); r.pull = 0; yield; return hyp(f.x - u, f.z - v) > .08;   // ป้อมไม่ขยับ = ไม่สำเร็จ ไปทำอย่างอื่น
  }
  *tFinal(r) {
    const s = r.s; r.quick = true; yield* this.tClearFort(r);
    while (this.left > 6 && this.slots(s).length) {
      yield;   // ทุกรอบต้องคืนเวลาให้เกมเดิน แม้งานข้างล่างจะจบทันทีโดยไม่ได้ทำอะไร
      r.quick = true; r.park = Math.max(r.park, CLEAR + .06);
      if (!r.bay.length && this.items.some(j => j.kind === 'letter' && j.own === s && this.onShelf(j) && !j.res) && (yield* this.tClearFort(r))) continue;
      const f = this.fort[s], m = this.robots.find(o => o !== r && o.s === s); if ((f.x * s < 1.04 || f.x * s > 1.5 || Math.abs(f.z) > .46) && !(m && m.pull > this.t) && (yield* this.towOut(r, 1.24))) continue;   // ป้อมโดนชนไปขวางหน้าช่อง: ลากกลับกลางฝั่งก่อน
      const J = this.duty[s]; if (r.fast && this.left < 17 && r.ammo && !r.bay.length && this.xFace() !== s && !J.x) { J.x = r; yield* this.tX(r); J.x = this.xFace() === s ? null : J.x; continue }   // ใกล้หมดเวลา: คันที่มีลูกเหลือไปยิงป้าย X กลับมาเป็นฝั่งตัวเอง
      if (yield* this.tLetters(r)) continue; if (yield* this.tPull(r)) continue; if (yield* this.tShift(r)) continue;
      if (r.ammo > 3 || r.fast ? !(yield* this.tShoot(r)) : true) { const t = this.t + .7; yield* this.aside(r, () => this.t < t) } yield;
    } return true;
  }
  /* ---------- โหมดยากมาก: แบ่งหน้าที่ตายตัว ตัวที่ดูดบอลตอน auto เป็นตัวยิง อีกตัวลากป้อมหลบ ---------- */
  *planManual(r) {
    const gun = this.baller(r.s) === r || this.robots.some(o => o.s === r.s && o.human), job = gun ? this.planGun(r) : this.planTow(r); if (r.held) yield* this.drop(r);
    while (this.left > (gun ? 6 : 8) + 2.1 / SPEED.run * this.homeBy(r).c) { if (job.next().done) break; yield }   // ออกเร็วหรือช้าตามทางกลับ
    for (const j of this.items) if (j.res === r) j.res = null; const tow = r.tow; r.tow = r.drag = null; r.hi = r.pull = 0; r.gun = false; r.aim = 'fort'; if (tow) { yield; yield* this.back(r, .2) } if (r.held) yield* this.drop(r); yield* this.tHome(r);
  }
  // เขตเริ่มต้นที่ไปถึงง่ายที่สุด: เอาเขตที่อยู่ฝั่งเดียวกันของป้อมก่อน จะได้ไม่ต้องมุดซอก ถ้าเพื่อนอยู่เขตนั้นแล้วจอดชิดด้านใน ให้ล้อข้างเดียวอยู่ในเขตก็พอ
  homeBy(r, ban = {}) {
    const s = r.s, f = this.fort[s], m = this.robots.find(o => o !== r && o.s === s), a = Math.abs(f.x), q = Object.create(r); let best = null; const out = Math.max(1.82 - a - .59, a - .59 - .375);
    for (const t of [-1, 1]) {
      const z = t * D.startZ, X = s * D.startX, near = m && hyp(m.x - X, m.z - z), inn = m && Math.abs(m.z - z) < .6 && near < hyp(r.x - X, r.z - z), H = (inn ? [s > 0 ? PI : 0] : [s > 0 ? 0 : PI, -s * PI / 2]).map(h => r.h + wrap(h - r.h)).sort((a, b) => Math.abs(a - r.h) - Math.abs(b - r.h))[0];   // หันด้านสั้น (ท้ายหรือข้างขวา) เข้าหากัน จะได้พอจอดสองคัน
     
      q.h = H; q.x = q.z = 0; const W = WHEELS.map(w => this.pt(q, ...w)), B = [[-.17, -.28], [-.17, .215], [.335, -.28], [.335, .215]].map(w => this.pt(q, ...w)), hi = (L, i, g) => Math.max(...L.map(p => p[i] * g));
      const x = s * (inn ? D.startX - D.start + .025 - hi(W, 0, s) : Math.min(2.03, D.ix - .01 - hi(B, 0, s))), zz = t * Math.min(D.startZ, D.iz - .01 - hi(B, 1, t)); q.x = x; q.z = zz;
      const c = hyp(r.x - x, r.z - zz) + ((r.z - f.z) * t < 0 ? (out > .06 ? .9 : 3) : 0) + (inn ? .5 : 0) + (this.clear(q)[0] < -.03 ? 4 : 0) + (ban[t] > this.t ? 5 : 0); if (!best || c < best.c) best = { c, t, x, z: zz, h: H, inn };
    } return best;
  }
  // ใกล้หมดเวลา: เข้าพื้นที่เริ่มต้นพร้อมกันทั้งสองตัว ไปไม่ถึงให้ถอยออกจากเพื่อนหรือป้อมแล้วเปลี่ยนเขต
  *tHome(r) {
    const ban = {}, m = this.robots.find(o => o !== r && o.s === r.s), f = this.fort[r.s]; r.quick = r.hm = true;   // hm = กำลังเข้าจอด: จอดชิดเพื่อนได้ ไม่ต้องหลบให้กัน
    if (Math.abs(f.z) > .3 && r.z * f.z > 0 && Math.abs(r.z) > Math.abs(f.z) && this.towGrab(r)) { for (let t = 0; t < 1.6 && r.tow && Math.abs(f.z) > .15; t += DT) { this.drive(r, clamp((r.s * 1.2 - f.x) * 3, -.5, .5), -Math.sign(f.z) * SPEED.tow, 0); yield } r.tow = null; yield }   // โดนตะกร้าตัวเองขังไว้มุมสนาม: ลากพาออกมากลางฝั่ง
    for (let t = 0; t < .6 && this.clear(r)[0] < .05; t += DT) { const x = r.x - f.x, z = r.z - f.z, L = hyp(x, z); if (L > .78) break; this.drive(r, x / L, z / L, 0); yield }   // ยังชิดตะกร้าอยู่: ถอยให้พ้นก่อน ไม่งั้นลากครูดตะกร้าไปตลอดทางจนกลับไม่ทัน
    while (this.phase === 'manual') {
      const o = this.homeBy(r, ban), g = this.go(r, o.x, o.z, o.h, 4, o.inn ? .02 : .05); let ok = false;
      // เข้าก่อนให้เข้าไปลึกสุด เปิดทางให้เพื่อนตามเข้ามาแค่ล้อข้างเดียว
      const swap = () => { const k = this.homeBy(r, ban); return k.t !== o.t || k.inn !== o.inn }; let w = .4, sw = false;
      while (true) { const n = g.next(); if (n.done) { ok = n.value; break } if (o.inn && this.inStart(r) && m && this.inStart(m)) { ok = true; break } if ((w -= DT) < 0) { w = .4; if (swap()) { sw = true; break } } yield }
      if (sw) { yield; continue }
      if (this.inStart(r) && (ok || this.left < 8)) { while (this.phase === 'manual' && this.inStart(r) && !(o.inn && m && !this.inStart(m) && swap())) { const x = o.x - r.x, z = o.z - r.z, L = hyp(x, z), v = o.inn || L < .004 ? 0 : Math.min(.35, L * 6 + .03) / L; this.drive(r, x * v, z * v, v ? clamp(wrap(o.h - r.h) * 5, -2, 2) : 0); yield } yield; continue }
      ban[o.t] = this.t + 3.5; const d = m ? hyp(r.x - m.x, r.z - m.z) : 9, c = this.clear(r), a = d < .62 ? [(r.x - m.x) / d, (r.z - m.z) / d] : [c[1], c[2]]; for (let t = 0; t < .35; t += DT) { this.drive(r, a[0] * .8, a[1] * .8, 0); yield } yield;
    }
  }
  // ตัวยิง: ของค้างบนโต๊ะกลางรีบปัดมาก่อน → ยิงจนลูกในตัวและในตะกร้าบนชั้นของตัวเองหมด → คีบกรวย → เก็บบอลตามพื้นจนหมดเวลา
  *planGun(r) {
    // คู่แข่งระดับยาก: ยังไม่ยิง รีบแย่งปัดกรวยที่ค้างกลางโต๊ะลงฝั่งตัวเอง แล้วคีบไปเสียบจนหมดก่อน
    if (this.cfg.opp === 'max' && r.s !== this.cfg.side) {
      const o = this.robots.find(o => o !== r && o.s === r.s); for (let bad = 0; bad < 4 && this.left > 25 && this.coneLeft(r);) { const q = (o && this.onTable(r, 'cone', -Math.sign(o.z))) || this.onTable(r, 'cone'); if (!(q ? yield* this.tSweep(r, q) : yield* this.tCones(r))) bad++; yield }   // เริ่มจากครึ่งที่เพื่อนไม่ขวางทาง
    }
    for (let k = 0; k < 6; k++) { const q = this.onTable(r, 'cone'); if (!q) break; yield* this.tSweep(r, q); yield }
    for (let k = 0; k < 4; k++) { if (r.ammo) yield* this.tHunt(r, 22, 4); if (r.ammo > 5 || !(yield* this.tGate(r))) break; yield }
    while (true) {
      yield; if (this.left > 15 && this.coneLeft(r)) { yield* this.tCones(r); continue }   // กรวยทุกอันที่เอื้อมถึงต้องขึ้นเสาก่อน อันที่พลาดกลับมาเก็บใหม่
      if (this.left > 19) yield* this.tBalls(r, CAP); if (r.ammo > 5 || (r.ammo && this.left < 26)) yield* this.tHunt(r, 9, this.left < 24 ? 99 : 4); else if (r.ammo >= CAP || !r.ammo) yield* this.wait(.3);
    }
  }
  // ตัวลาก: เอาลูกจากตะกร้าบนชั้นของตัวเองมาอมไว้ แล้วลากป้อมหลบไปมา ยิงรวดเดียวตอนใกล้หมดเวลา (ไม่ยุ่งกับบอลหอกลาง)
  *planTow(r) {
    yield* this.tGate(r); while (true) { if (this.left < 16 && this.left > 10 && !r.tow && Math.abs(this.fort[r.s].z) > .3) yield* this.tCenter(r);   // หลุดมือไปกองอยู่ริมสนาม: ลากกลับมากลางฝั่งก่อน ไม่งั้นขวางทางกลับเขต
      if (this.left < 16 && r.ammo && !r.tow) yield* this.tHunt(r); if (!(yield* this.tDodge(r))) yield* this.wait(.1); yield }
  }
  // ไล่ยิงป้อมที่กำลังหนี: เดินเข้าระยะของจุดที่ทายไว้ไปเรื่อย ๆ ได้ระยะเมื่อไรหยุดยิงทันที ถ้าป้อมส่ายจนทายไม่ถูกให้รอจังหวะก่อนแป๊บหนึ่ง
  *tHunt(r, max = 22, idle = 99) {   // idle = ไม่มีจังหวะยิงเลยนานเท่านี้ให้เลิกไปทำอย่างอื่นก่อน เก็บลูกไว้
    r.aim = 'fort'; const fine = r.lv && r.lv.fine; let g = null, pt = 0, hold = fine && this.t - (r.ht ?? -9) < 6 ? r.hl : 0, dry = 0; for (let t = 0; t < max && r.ammo; t += DT) { r.hl = hold; r.ht = this.t;
      const o = r.sol, fit = o && o.ok && !o.block, [hi, lo, dec] = this.nerve(r), set = !fine || this.chance(r) > .95 || (Math.abs(o.miss) < (hold < 1.5 ? .07 : .12) && hyp(r.b.velocity.x, r.b.velocity.z) < .25); if (fit && Math.abs(o.yaw) < .06 && set) hold = this.shoot(r, Math.max(this.left < 13 ? Math.min(lo, .5) : lo, hi - hold * dec)) ? Math.max(0, hold - .35) : hold + DT; dry = r.cool > .1 ? 0 : dry + DT; if (dry > idle + (this.robots.some(o => o.s !== r.s && o.tow && !o.human) ? 0 : 4)) return false;   // รอจังหวะที่โอกาสเข้าสูงก่อน รอนานแล้วค่อยยอมเสี่ยงมากขึ้น
      if (fit && Math.abs(o.miss) < .16) { const a = r.h - PI / 2, v = fine && Math.abs(o.yaw) < .3 ? clamp(o.miss * 4, -.5, .5) : 0, c = Math.cos(a) * v, n = -Math.sin(a) * v, X = (r.x + c * .15) * r.s, Z = Math.abs(r.z + n * .15), go = X > .44 && X < 1.96 && Z < 1.2 && !(X > 1.7 && Z < .8); this.drive(r, go ? c : 0, go ? n : 0, 0); if (go && v) this.shy(r); r.aiming = .12; g = null; pt = 0 }   // ได้ระยะแล้วค่อย ๆ ขยับเข้าออกให้ตรงกลางปากป้อมที่สุด
      else { if ((pt -= DT) <= 0 || !g) { pt = .45; const P = this.stand(r); g = P && this.go(r, ...P, 3, .05) } if (!g || g.next().done) g = null }
      yield;
    } return !r.ammo;
  }
  // รอบสุดท้าย: มีลูกให้ยิงป้าย X ก่อน → ปัดบล็อกลงให้หมด → อมบล็อกตัวละ 4 ก้อน ไปวางคนละครึ่งโต๊ะ → ยืนกันหน้าช่องของตัวเอง ก้อนไหนหลุดดูดกลับมาพ่นใหม่
  *planFinal(r) {
    if (r.twin) return yield* this.planTwin(r);
    const s = r.s, J = this.duty[s], m = this.robots.find(o => o !== r && o.s === s), X = function* (S) { if (!r.ammo || r.bay.length || S.xFace() === s || J.x > S.t || (m && m.ammo > r.ammo)) return false; J.x = S.t + 9; yield* S.tX(r); r.aim = 'fort'; J.x = 0; return true };
    r.quick = true; if (r.held) yield* this.drop(r); yield* X(this); yield* this.tRing(r);
    while (true) {
      yield; r.quick = true; r.park = Math.max(r.park, CLEAR + .06); if (yield* this.tFree(r)) continue; const free = this.slots(s), mine = free.some(k => k.t === r.t), half = mine || r.bay.length ? r.t : -r.t;
      if ((yield* X(this)) || (free.length && (this.fort[s].x * s < .92 || this.items.some(j => j.kind === 'letter' && j.own === s && this.onShelf(j))) && (yield* this.tCenter(r, ...(this.items.some(j => j.kind === 'letter' && j.own === s && this.onShelf(j) && !this.faceFort(j)) ? [.04, .1] : [.26, .4]))))) continue; if ((r.bay.length < 3 || r.fail > 2) && free.length && (yield* this.tStow(r))) continue; if (!free.length) { yield* this.tGuard(r, 1); continue }
      if (r.bay.length < 3 && this.items.some(j => j.kind === 'letter' && j.own === s && this.onShelf(j) && !j.res && !this.bad(j, s)) && (yield* this.tShelf(r))) continue;
      if (!r.bay.length && (yield* this.tPress(r))) continue; if (yield* this.tDump(r)) continue; if (this.left > 10 && (yield* this.tClear(r, half))) continue; if (this.left > 3 && (yield* this.tHaul(r, half))) continue; if (yield* this.tPull(r)) continue; if (yield* this.tShift(r)) continue;
      yield* this.tGuard(r, .8);
    }
  }
  // หุ่นแบบที่สองตอนบอตขับรอบสุดท้าย: ยิงบอล แย่งป้าย X และเก็บกรวย
  *planTwin(r) {
    if (r.held) yield* this.drop(r); while (true) { yield; if (r.ammo && this.xFace() !== r.s) { yield* this.tX(r); r.aim = 'fort' } if (this.left > 12) yield* this.tBalls(r, TWIN.cap); if (r.ammo) yield* this.tHunt(r, 9, 4); else if (!(yield* this.tCones(r))) yield* this.wait(.3) }
  }
  // ยืนปัดคนละด้านที่โล่ง (ด้าน z ของป้อม) ปัดเสร็จตัวที่ว่างก่อนจับป้อมหมุน 90 องศา อีกสองด้านก็มาอยู่ที่โล่งให้ปัดต่อ ไม่ต้องมุดเข้าซอกข้างโต๊ะหรือข้างกำแพง
  // จากนั้นสลับฝั่งกันโดยเดินคนละทาง เก็บบล็อกให้ครบตัวละ 4 ก้อน
  *tRing(r) {
    const s = r.s, t = r.t, f = this.fort[s], J = this.duty[s], up = () => this.items.filter(j => j.kind === 'letter' && j.own === s && this.onShelf(j)), face = (j, k) => { const o = this.faceFort(j); return o && (o[1] - f.z) * k > .3 ? o : null };
    const knock = function* (S) { for (let q = 0; q < 3; q++) { const C = up().filter(j => !j.res).map(j => [j, face(j, t)]).filter(a => a[1])[0]; if (!C) return; yield* S.knock(r, C) } }, pick = function* (S, n, side) { for (let q = 0; q < 4 && r.bay.length < n && S.left > 14; q++) { const C = S.spare(r, t).filter(a => !side || (a[0].p.z - f.z) * t > .1)[0]; if (!C || !(yield* S.tPick(r, C))) yield } };
    yield* this.tCenter(r); yield* knock(this); yield* pick(this, 1, true);
    if (up().some(j => !face(j, -t))) {
      if (!J.turn) { J.turn = r; for (let k = 0; k < 6 && up().some(j => face(j, -t)); k += DT) { this.drive(r, 0, 0, 0); yield } yield* this.tTurn(r); J.turned = true } else for (let k = 0; k < 7 && !J.turned; k += DT) { this.drive(r, 0, 0, 0); yield }
    }
    yield* knock(this); yield* pick(this, 2, true); if (r.bay.length < BAY) yield* this.go(r, s * (t * s > 0 ? .52 : 1.78), 0, r.h, 3, .2); yield* pick(this, 4);
  }
  // บล็อกที่ยังเหลือบนชั้น: ปัดจากด้านที่โล่ง ถ้าเหลือแต่ด้านที่หันเข้าโต๊ะหรือกำแพงให้หมุนป้อมมาก่อน
  *tShelf(r) {
    const s = r.s, f = this.fort[s], m = this.robots.find(q => q !== r && q.s === s), A = this.items.filter(j => j.kind === 'letter' && j.own === s && this.onShelf(j) && !j.res && !this.bad(j, s)).map(j => [j, this.faceFort(j)]), C = A.filter(a => a[1] && Math.abs(a[1][1] - f.z) > .3).sort((a, b) => hyp(a[1][0] - r.x, a[1][1] - r.z) - hyp(b[1][0] - r.x, b[1][1] - r.z))[0];
    if (C) { yield* this.knock(r, C); return !this.onShelf(C[0]) } if (!A.length || (m && (m.tow || m.pull > this.t))) return false; return yield* this.tTurn(r);
  }
  // หน้าหุ่นยังหันผิดทาง: ไปหันตัวให้เสร็จห่างป้อมก่อน เพราะชิดป้อมแล้วหมุนไม่พ้น
  *stage(r, x, z, h) { if (Math.abs(wrap(h - r.h)) > .5) yield* this.go(r, r.s * clamp((x - Math.cos(h) * .5) * r.s, .4, 1.88), clamp(z + Math.sin(h) * .5, -1.2, 1.2), h, 3, .14); return true }
  // จับป้อมจากด้าน z แล้วเดินวนไปทางโต๊ะกลาง ป้อมหมุนตาม 90 องศาพอดีและกลับมาอยู่กลางฝั่ง
  *tTurn(r) {
    const s = r.s, f = this.fort[s], X = s * 1.22; r.pull = this.t + 8; if (!(this.towGrab(r) || (yield* this.grabFort(r)))) { r.pull = 0; return false }
    const Y = (Math.round(f.yaw / (PI / 2)) + (Math.sign(r.z - f.z) || r.t) * -s) * PI / 2; for (let t = 0, e; t < 3.5 && r.tow && (Math.abs(e = wrap(Y - f.yaw)) > .06 || hyp(f.x - X, f.z) > .06); t += DT) { const x = X - f.x, z = -f.z, L = hyp(x, z) || 1, v = Math.min(1, L * 5); this.drive(r, x / L * v, z / L * v, clamp(e * 5, -2.4, 2.4)); yield }
    r.tow = null; yield; yield* this.back(r, .3); r.pull = 0; yield* this.go(r, s * .55, r.t * .8, r.h, 2, .1); return true;   // ถอยแล้วเลื่อนข้างเลียบโต๊ะให้พ้นมุมป้อมก่อนค่อยหมุนตัว ไม่เกี่ยวป้อมไถล
  }
  // ป้อมบีบหุ่นไว้กับกำแพงข้างจนออกไม่ได้: ดันป้อมกลับเข้ากลางสนามแล้วค่อยไปต่อ
  *tFree(r) {
    const f = this.fort[r.s], g = Math.sign(r.z), z0 = f.z, s = r.s, x0 = f.x;
    if (!r.tow && this.clear(r)[0] < -.05) {
      const c = Math.cos(r.h), n = -Math.sin(r.h), room = () => { let d = 0; for (; d < .42; d += .03) { const x = (r.x - c * (d + .2)) * s, z = Math.abs(r.z - n * (d + .2)); if (x < .16 || x > 2.2 || z > 1.4) break } return d }; let k = 0;
      for (let t = 0; t < 1.5 && room() < .3; t += DT) { this.drive(r, c * .9, n * .9, 0); yield } const d = Math.min(.36, room()); if (d > .08) { yield* this.straight(r, r.x - c * d, r.z - n * d, r.h, 1, 1.2); k = 1 } if (this.clear(r)[0] > -.03) return true;
    }
    if (!r.tow && r.x * s < .5 && f.x * s < .98 && Math.abs(f.z - r.z) < .55 && this.clear(r)[0] < .06) { for (let t = 0; t < 1.6 && f.x * s < 1.08; t += DT) { this.drive(r, s * .9, clamp((f.z - r.z) * 2, -.3, .3), 0); yield } return Math.abs(f.x - x0) > .08 }   // ถูกบีบกับโต๊ะกลาง: ดันป้อมออกไปทางกำแพงหลัง
    if (r.tow || Math.abs(r.z) < 1.12 || f.z * g < .35 || Math.abs(f.x - r.x) > .56 || this.clear(r)[0] > .1) return false;
    for (let t = 0; t < 1.6 && f.z * g > .3; t += DT) { this.drive(r, clamp((f.x - r.x) * 2, -.3, .3), -g * .9, 0); yield } return Math.abs(f.z - z0) > .1;
  }
  // ป้อมไถลไปเบียดโต๊ะหรือกำแพง: จับแล้วลากกลับมากลางฝั่ง ให้เดินได้รอบ
  *tCenter(r, dx = .17, dz = .24) {
    const s = r.s, f = this.fort[s], X = s * 1.15, m = this.robots.find(q => q !== r && q.s === s); if ((Math.abs(f.x - X) < dx && Math.abs(f.z) < dz) || (m && (m.tow || m.pull > this.t))) return false;
    r.pull = this.t + 6; const u = f.x, v = f.z; if (this.towGrab(r) || (yield* this.grabFort(r))) { for (let t = 0; t < 2 && r.tow && hyp(f.x - X, f.z) > .05; t += DT) { const x = X - f.x, z = -f.z, L = hyp(x, z), q = Math.min(1, L * 5) / L; this.drive(r, x * q, z * q, 0); yield } r.tow = null; yield; yield* this.back(r, .14) } r.pull = 0; return hyp(f.x - u, f.z - v) > .05;
  }
  // เพื่อนยังอยู่ตรงที่จะไป: รอให้พ้นก่อน
  *tClear(r, o, max = 2.5) { const m = this.robots.find(q => q !== r && q.s === r.s); for (let t = 0; t < max && m && hyp(m.x - o[0], m.z - o[1]) < .62; t += DT) { this.drive(r, 0, 0, 0); yield } }
  // บล็อกบนพื้นที่ครึ่งโต๊ะนี้ยังขาด พร้อมท่าดูด เรียงจากใกล้ (ก้อนที่เพื่อนยืนคร่อมอยู่ไว้ทีหลัง)
  spare(r, half) {
    const s = r.s, m = this.robots.find(q => q !== r && q.s === s); let L = this.slots(s).filter(k => k.t === half).map(k => k.ch); for (const b of r.bay) { const i = L.indexOf(b.ch); if (i >= 0) L.splice(i, 1) }
    const q = a => (half === s && L.length > 1 && a[0].ch === 'M' ? 3 : 0) + hyp(a[1][0] - r.x, a[1][1] - r.z) + .15 * Math.abs(wrap(a[1][2] - r.h)) + (m && hyp(m.x - a[1][0], m.z - a[1][1]) < .6 ? 1 : 0);
    return this.items.filter(j => j.kind === 'letter' && j.own === s && j.st === 'free' && j.p.y < .13 && this.inSlot(j) < 0 && L.includes(j.ch) && !this.bad(j, s) && this.open(j, r)).map(j => [j, this.leftTo(r, j.p, BF, .285, j.yaw)]).filter(a => a[1]).sort((a, b) => q(a) - q(b));
  }
  // บล็อกโดนชนเลื่อนไประหว่างเดินเข้าไป: คิดท่าเข้าใหม่จากที่ที่มันอยู่จริง ไม่เดินไปที่เก่าจนสุดก่อน
  *tPick(r, [j, o]) {
    j.res = r; let ok = false; for (let k = 0; k < 3; k++) { const x = j.p.x, z = j.p.z, g = this.slide(r, ...o, -1, .16, undefined, 1); let n, mv = false; while (!(n = g.next()).done) { if (mv = j.st === 'free' && hyp(j.p.x - x, j.p.z - z) > .05 && hyp(r.x - o[0], r.z - o[1]) > .2) break; yield } if (!mv) { ok = !!n.value; break } if (!(o = this.leftTo(r, j.p, BF, .285, j.yaw))) break }
    const got = ok && (yield* this.suck(r, j)); j.res = null; if (!got) { this.ban(j, r.s, 3); if (ok) yield* this.away(r, -1) } return got }
  // ดูดบล็อกที่ครึ่งโต๊ะนี้ยังขาดให้ครบสูงสุด 4 ก้อน แล้วไล่พ่นลงช่องของครึ่งนี้
  *tHaul(r, half) {
    const s = r.s; let bad = 0, put = 0;
    for (let n = 0; n < 8 && bad < 3 && r.bay.length < BAY && this.left > 6 + 2.8 * r.bay.length; n++) {
      const cr = [r.bay[0], r.bay[r.bay.length - 1]].find(b => b && Math.abs(b.sk || 0) > .06); if (cr) { if (r.x * s < .78) yield* this.go(r, s * .86, clamp(r.z, -.9, .9), r.h, 2, .08); this.eject(r, cr === r.bay[0] ? 1 : -1); yield* this.wait(1); bad++; continue }
      const C = this.spare(r, half)[0]; if (!C) break; if (!(yield* this.tPick(r, C))) bad++;
    }
    for (let k = 0; r.bay.length && k < 9; k++) { if (yield* this.deliver(r, r.fail > 2 ? 0 : half)) { put++; r.fail = 0 } else if (r.fail = (r.fail || 0) + 1, (yield* this.tDump(r)) || (this.left > 7 && (yield* this.tClear(r, half)))) continue; else if (++bad > 4) break } return put > 0;
  }
  // กรวยล้มนอนลึกในช่อง ก้ามเอื้อมไม่ถึง แต่บล็อกดันทะลุไปโผล่ฝั่งโน้นได้ถ้าอีกฝั่งยังไม่มีบล็อกค้ำ
  pushable(k, s) { const c = this.plugged(k, s); return c.kind === 'cone' && c.p.x * s < .05 && !this.items.some(o => o !== c && o.kind !== 'ball' && o.st === 'free' && o.p.y > .07 && o.p.y < .2 && Math.abs(o.p.z - k.z) < .1 && o.p.x * s < -.02 && o.p.x * s > -.16) }
  plugged(k, s) { return this.items.find(o => (o.kind === 'cone' || o.kind === 'bonus') && o.st === 'free' && o.p.y > .07 && o.p.y < .2 && Math.abs(o.p.z - k.z) < .1 && o.p.x * s > (o.kind === 'cone' ? -.06 : .03) && o.p.x * s < .16) }
  // กรวยหรือบล็อกโบนัสขวางช่องที่ยังว่างของครึ่งโต๊ะนี้: กรวยคีบออกไปวางกลางสนาม โบนัสดูดเข้าท้องแล้วพ่นทิ้งห่างโต๊ะ
  blockers(r, half) {
    const s = r.s, K = this.slots(s).filter(k => k.t === half); return this.items.filter(j => (j.kind === 'cone' || j.kind === 'bonus' || (j.kind === 'letter' && j.own === s && this.inSlot(j) < 0 && j.p.y < .085)) && j.st === 'free' && !j.res && j.p.y < .2 && j.p.x * s > (j.kind === 'cone' ? .04 : j.kind === 'bonus' ? .03 : .16) && j.p.x * s < .42 && K.some(k => Math.abs(k.z - j.p.z) < .125) && !this.bad(j, s) && this.open(j, r));
  }
  // มีโบนัสอยู่ปลายท้องหุ่น บล็อกตัวอักษรจึงออกข้างนั้นไม่ได้: หาที่โล่งห่างโต๊ะแล้วพ่นโบนัสทิ้งก่อน
  *tDump(r) {
    const s = r.s, n = r.bay.length, f = this.fort[s], side = n && r.bay[n - 1].kind === 'bonus' ? -1 : n && r.bay[0].kind === 'bonus' ? 1 : 0; if (!side || r.dump > this.t) return false; let best = null, bq = 1e9; r.dump = this.t + 2;
    for (const h of [-s * side * -PI / 2, 0, PI, s * side * -PI / 2]) for (let X = .54; X < 1.5; X += .16) for (let z = -.9; z < .95; z += .3) {
      const q = Object.create(r); q.x = X * s; q.z = z; q.h = h; const [x, w] = this.pt(q, BF, side * .43); if (x * s < .98 || x * s > 1.95 || Math.abs(w) > 1.36 || hyp(x - f.x, w - f.z) < .5 || this.clear(q)[0] < .03 || this.items.some(i => i.st === 'free' && i.p.y < .3 && hyp(i.p.x - x, i.p.z - w) < .15)) continue;
      const c = hyp(q.x - r.x, z - r.z) + .3 * Math.abs(wrap(h - r.h)); if (c < bq) { bq = c; best = [q.x, z, h] }
    }
    if (!best || !(yield* this.go(r, ...best, 3, .1))) return false; const b = side < 0 ? r.bay[r.bay.length - 1] : r.bay[0], N = r.bay.length; if (!b || b.kind !== 'bonus') return N < n; for (let t = 0; t < 2.4 && r.bay.includes(b); t += DT) { if (r.push <= 0) this.eject(r, side); this.drive(r, 0, 0, 0); yield } b.cd = this.t + 4; this.ban(b, s, 6); yield* this.wait(.2); yield* this.away(r, side, .1); return !r.bay.includes(b);
  }
  // หันข้างซ้าย (ก้ามกับช่องดูด) เข้าหาโต๊ะตรง ๆ ช่องชิดกำแพงที่หน้าหุ่นเข้าไม่ได้ค่อยเอียงเข้า
  facing(r, j) {
    const s = r.s, cone = j.kind === 'cone', z = j.p.z + s * (cone ? armF(r) : BF), x = s * Math.max(cone ? r.twin ? .300 : .328 : .385, j.p.x * s + (cone ? armR(r) : .285)); if (z * s < 1.22 && z * s > -1.13) return [x, z, s * PI / 2]; return cone ? this.poseFor(r, j) : this.leftTo(r, j.p, BF, .285, 0);
  }
  *tClear(r, half) {
    const s = r.s, L = this.blockers(r, half).filter(j => j.kind === 'cone' ? !r.bay.length || r.x * s > 0 : r.bay.length < BAY).map(j => [j, this.facing(r, j)]).filter(a => a[1]).sort((a, b) => hyp(a[1][0] - r.x, a[1][1] - r.z) - hyp(b[1][0] - r.x, b[1][1] - r.z))[0]; if (!L) return false; const [j, o] = L; j.res = r; let ok;
    const stage = () => {   // จุดตั้งลำก่อนเข้าโต๊ะ: ถ้าตะกร้าจอดขวางให้ตั้งลำใกล้โต๊ะขึ้น หรือเยื้องไปข้าง ๆ แล้วเลียบเข้า
      const X = Math.max(.78, o[0] * s + .16), q = Object.create(r); let b = null, bq = 9; q.h = o[2]; q.x = o[0]; q.z = o[1]; if (this.clear(q)[0] < -.01) return null; for (const [x, d] of [[X, 0], [.64, 0], [.64, .4], [.64, -.4], [.78, .6], [.78, -.6]]) { q.x = s * x; q.z = o[1] + d; if (Math.abs(q.z) > 1.05 && d) continue; const c = this.clear(q)[0]; if (c < .02) continue; if (x === X && !d) return [q.x, q.z]; const k = Math.abs(d) + .4 * hyp(q.x - r.x, q.z - r.z) + (c < .16 && Math.abs(wrap(o[2] - r.h)) > .8 ? .6 : 0); if (k < bq) { bq = k; b = [q.x, q.z] } } return b };
    const near = function* (S) { const g = stage(); if (!g || !(yield* S.go(r, g[0], g[1], o[2], 5, .07))) return false; if (Math.abs(g[1] - o[1]) > .1 && !(yield* S.straight(r, s * Math.max(.6, o[0] * s + .1), o[1], o[2], .95, 1.8))) return false; r.up = S.t + 3; for (let t = 0; t < 1.2 && Math.abs(wrap(o[2] - r.h)) > .1; t += DT) { S.drive(r, 0, 0, clamp(wrap(o[2] - r.h) * 6, -3, 3)); yield } for (let t = 0; t < 1.2 && j.kind !== 'cone' && r.lift < CLEAR; t += DT) { r.tall = S.t + 1.2; S.drive(r, 0, 0, 0); yield } return yield* S.straight(r, ...o) };
    if (j.kind !== 'cone' && j.clr) { const p = this.hookPose(r, j), x = j.p.x; j.clr = 0; if (p) { if (yield* this.go(r, p[0], p[1], p[4], 4, .03)) { yield* this.straight(r, p[2], p[3], p[4], .4, 1.2); r.drag = j; for (let k = 0; k < 1.1 && !(r.la < .5 && this.loc(r, j.p.x, j.p.z)[0] < .235); k += DT) { this.drive(r, 0, 0, 0); yield } yield* this.straight(r, r.x - Math.cos(r.h) * .42, r.z + Math.sin(r.h) * .42, r.h, .45, 1.6); r.drag = null; yield* this.back(r, .22) } j.res = null; return Math.abs(j.p.x - x) > .1 } }
    if (!(yield* near(this))) { j.res = null; this.ban(j, s, 4); yield* this.away(r, -1); return false }
    if (j.kind === 'cone') { ok = this.usable(r, j) && (yield* this.act(r, 1.6)) && !!r.held; yield* this.away(r, -1); if (ok) { yield* this.go(r, s * 1.2, clamp(r.z, -.8, .8), -s * PI / 2, 2.5, .3); yield* this.drop(r) } }
    else { ok = yield* this.suck(r, j); if (!ok) yield* this.away(r, -1); else if (j.kind === 'bonus') yield* this.tDump(r) }
    j.res = null; j.clr = ok ? 0 : 1; this.ban(j, s, ok || j.kind !== 'cone' ? 1 : 6); return ok;
  }
  // บล็อกหลุดออกมาวางอยู่หน้าช่องพอดี: เอาข้างหุ่นดันกลับเข้าไปเลย ไม่ต้องดูดใหม่
  *tPress(r) {
    const s = r.s, C = this.items.filter(j => j.kind === 'letter' && j.own === s && j.st === 'free' && !j.res && j.p.y < .13 && j.p.y > .09 && j.p.x * s > .06 && j.p.x * s < .33 && this.inSlot(j) < 0 && !this.bad(j, s)).map(j => [j, this.slots(s).find(k => Math.abs(k.z - j.p.z) < .05 && (k.ch === j.ch || this.left < 20))]).filter(a => a[1]).sort((a, b) => Math.abs(a[0].p.z - r.z) - Math.abs(b[0].p.z - r.z))[0]; if (!C) return false;
    const [j] = C, h = -s * PI / 2, z = clamp(j.p.z, -1.08, 1.08); j.res = r; if (yield* this.go(r, s * .62, z, h, 3, .05)) { yield* this.straight(r, s * .345, z, h, .5, 1.4); yield* this.wait(.1); yield* this.straight(r, s * .5, z, h, .8, .8) } j.res = null; const ok = this.inSlot(j) >= 0; if (!ok) this.ban(j, s, 5); return ok;
  }
  // กันบล็อกหลุด: เอาข้างขวาแนบหน้าช่องของครึ่งตัวเอง เลื่อนไปบังช่องที่บล็อกกำลังโดนดันออกหรือที่คู่แข่งมาจ่อ
  *tGuard(r, max) {
    const s = r.s, t = r.t, h = -s * PI / 2, B = () => this.items.filter(j => j.kind === 'letter' && j.own === s && this.inSlot(j) >= 0 && j.p.z * t > 0), lost = () => this.items.some(j => j.kind === 'letter' && j.own === s && j.st === 'free' && j.p.y < .13 && this.inSlot(j) < 0 && !this.bad(j, s) && !j.res) && this.slots(s).length, wide = () => this.items.some(j => j.kind === 'letter' && j.own === s && j.st === 'fort'); let zt = t * .8;
    for (let k = 0; k < max; k += DT) {
      if (lost()) return true; const m = this.robots.find(o => o !== r && o.s === s), G = m && !m.human && m.bay.length && m.goal && m.goal[2] > this.t ? m.goal : null; if (G && hyp(G[0] - r.x, G[1] - r.z) < .85) { yield* this.go(r, s * (G[0] * s > 1 ? .5 : 1.7), Math.sign(G[1]) * (G[0] * s > 1 ? -.9 : 1.1), r.h, 1.6, .12); k += .3; yield; continue }   // เพื่อนถือบล็อกมาวางตรงนี้: หลบให้ก่อน
      const o = this.robots.filter(o => o.s !== s && Math.abs(o.x) < .8 && o.z * t > .3).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0], w = B().sort((a, b) => b.p.x * s - a.p.x * s)[0];
      zt = w && w.p.x * s > .075 ? w.p.z : o ? o.z : t * .8; zt = t * clamp(zt * t, wide() ? .86 : .55, 1.05); const x = s * .345, d = hyp(x - r.x, zt - r.z);
      if (d > .35 || Math.abs(wrap(h - r.h)) > .3) { yield* this.go(r, s * .42, zt, h, 1.5, .06); k += .3; continue }
      this.drive(r, clamp((x - r.x) * 5, -.5, .5), clamp((zt - r.z) * 6, -1.4, 1.4), clamp(wrap(h - r.h) * 6, -3, 3)); yield;
    } return true;
  }
  // ยังมีกรวยที่เอื้อมถึงและเสายังว่างอยู่ไหม
  coneLeft(r) { const s = r.s; return [-1, 1].some(t => this.cones(s, t) < CONES) && (!!this.onTable(r, 'cone') || this.items.some(i => i.kind === 'cone' && i.st === 'free' && i.p.y < .2 && i.p.x * s > .045 && !this.bad(i, s) && this.open(i, r) && this.poseFor(r, i))) }
  *tCones(r) {
    const s = r.s, J = this.duty[s], t = [r.t, -r.t].find(t => this.cones(s, t) < CONES); if (!t) return false; let c = null;
    for (let n = 0; n < 4; n++) { c = this.items.filter(i => i.kind === 'cone' && i.st === 'free' && i.p.y < .2 && i.p.x * s > .045 && !this.bad(i, r.s) && this.open(i, r) && this.poseFor(r, i)).sort((a, b) => hyp(a.p.x - r.x, a.p.z - r.z) - hyp(b.p.x - r.x, b.p.z - r.z))[0]; if (c) break; const q = this.onTable(r, 'cone'); if (!q) return false; yield* this.tSweep(r, q) }
    if (!c) return false; const o = this.poseFor(r, c), px = c.p.x, pz = c.p.z; if (!(yield* this.fetch(r, c))) { if (hyp(c.p.x - px, c.p.z - pz) > .06) c.no = []; else if (o) (c.no ||= []).push(o[2]); this.ban(c, r.s, 1.5 * (c.miss = Math.min(4, (c.miss || 0) + 1))); return false }   // คีบไม่ได้: รอบหน้าเข้าอีกทิศ
    J.post = [t, this.t + 14]; const P1 = t * s < 0 ? [s * (D.postX - armR(r)), t * (D.postZ + armF(r)), -s * PI / 2] : [s * (D.postX - armF(r)), t * (D.postZ + armR(r)), t > 0 ? 0 : PI, true], P2 = t * s > 0 ? [s * (D.postX - armR(r)), t * D.postZ - s * armF(r), -s * PI / 2] : [s * (D.postX + armF(r)), t * (D.postZ + armR(r)), s < 0 ? 0 : PI], P = r.twin ? P2 : P1, q = Object.create(r); q.h = P[2]; q.x = P[3] ? P[0] - Math.cos(q.h) * .32 : P[0]; q.z = P[1] + (P[3] ? Math.sin(q.h) * .32 : 0);
    for (let k = 0; k < 2.5 && this.clear(q)[0] < .06; k += DT) { this.drive(r, 0, 0, 0); yield } const ok = yield* this.put(r, ...P); J.post = null; return ok;   // post = จองทางไปเสาข้างนี้ ตัวลากหลบตะกร้าให้
  }
  *tPins(r) { const s = r.s; if (r.max < .95) return false; const c = this.items.filter(i => i.kind === 'pin' && i.own === s && i.p.y > .7 && this.open(i, r) && this.poseFor(r, i)).sort((a, b) => hyp(a.p.x - r.x, a.p.z - r.z) - hyp(b.p.x - r.x, b.p.z - r.z))[0]; if (!c) return false; if (Math.abs(this.fort[s].x) > 1.38) yield* this.towOut(r); if (!(yield* this.fetch(r, c))) return false; return yield* this.put(r, s * 1.845, r.t * .24, -s * PI / 2) }
  *tFlag(r) { if (!r.flag || !r.mod) return false; const s = r.s; if (Math.abs(this.fort[s].x) > 1.38) yield* this.towOut(r); const t = this.rodUsed(s, r.t) ? -r.t : r.t; if (!(yield* this.slide(r, s * 1.845, t * D.rodZ - s * armF(r), -s * PI / 2, -1))) return false; const g = yield* this.act(r); yield* this.away(r, -1); return g }
  *brain(r) {
    if (r.mega && this.phase !== 'auto') { r.err = .002; return yield* megaBrain(this, r) }
    if (this.cfg.mode === 'match' || r.s !== this.cfg.side) { r.fast = true; r.lv = { plan: true, ...FOE[r.s === this.cfg.side ? 'ally' : this.cfg.opp] || FOE.hard }; r.err = r.lv.err; return yield* this.phase === 'auto' ? this.autoRun(r) : this.phase === 'final' ? this.planFinal(r) : this.planManual(r) }
    const T = { x: () => this.tX(r), shoot: () => this.tShoot(r), balls: () => this.tGun(r, CAP), cones: () => this.tCones(r), letters: () => this.tLetters(r), pins: () => this.tPins(r), flag: () => this.tFlag(r), gate: () => this.tGate(r), dodge: () => this.tDodge(r), all: () => this.tFinal(r) };
    const hard = this.foe(r), J = this.duty[r.s]; if (hard && this.phase !== 'auto') { r.fast = true; r.lv = FOE[this.cfg.opp]; r.err = r.lv.err }
    if (this.phase === 'auto') return yield* this.autoRun(r); const once = hard ? [this.phase === 'manual' ? 'gate' : 'all'] : []; if (hard && !J.run) J.run = this.robots.find(o => o.s === r.s && o.t === -o.s) || r;
    const plan = r.twin ? ['shoot', 'cones', 'shoot', 'x', 'cones'] : this.phase === 'final' ? (r.n ? ['flag', 'pins', 'pins', 'x', 'cones', 'shoot'] : ['flag', 'x', 'pins', 'letters', 'shoot', 'x']) : r.n ? ['shoot', 'cones', 'shoot', 'x', 'cones', 'letters'] : ['letters', 'x', 'shoot', 'letters', 'cones'], RUN = ['dodge', 'balls'], GUN2 = ['shoot', 'cones', 'shoot', 'x', 'cones', 'shoot'];
    if (r.held) yield* this.drop(r);
    for (let i = 0, k = 0; ; i++) {
      const L = !hard ? plan : J.run === r ? RUN : GUN2, g = (r.gun = false, T[i < once.length ? once[i] : L[k++ % L.length]]()), wasHome = this.phase === 'manual';
      while (true) {
        if (wasHome && this.phase === 'manual' && this.left < 9) { r.tow = null; if (r.held) yield* this.drop(r); yield* this.go(r, r.home.x, r.home.z, r.home.h, 9, .06); while (this.phase === 'manual' && !r.human) yield; return }
        if (hard && this.alarm(r)) {   // ป้อมโดนยิงตอนไม่มีใครลากอยู่: ทิ้งงานที่ทำ รีบไปจับป้อมโยกหนี แล้วสลับหน้าที่กับเพื่อน
          J.run = r; J.rush = this.t + 5; for (const j of this.items) if (j.res === r) j.res = null; r.drag = null; r.hi = 0; r.pull = 0; if (r.held) yield* this.drop(r); yield* this.tDodge(r); J.rush = 0; k = 1; break
        }
        if (g.next().done) break; yield }
      yield;
    }
  }
  // ป้อมฝั่ง r กำลังโดนยิง (มีลูกลอยมาลงแถวป้อม หรือเพิ่งมีลูกเข้า) ไม่มีใครลากอยู่ และหุ่นคันนี้ไปถึงป้อมเร็วกว่าเพื่อน
  alarm(r) {
    const s = r.s, J = this.duty[s], f = this.fort[s]; if (this.phase !== 'manual' || this.left < 19 || r.tow || J.rush > this.t || J.calm > this.t) return false; const M = this.robots.filter(o => o.s === s); if (M.some(o => o.tow)) return false;
    if (!(J.hit > this.t - .5) && !this.incoming(s).some(([, x, z]) => Math.abs(x - f.x) < .5 && Math.abs(z - f.z) < .5)) return false; const q = o => hyp(o.x - f.x, o.z - f.z) + (o.held ? .8 : 0); return M.every(o => o === r || q(o) >= q(r));
  }
}
