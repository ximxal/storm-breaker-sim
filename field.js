// สนาม Storm Breaker — ทุกขนาดเป็นเมตร อ้างอิงคู่มือ V1.0 (หัวข้อ 4.2–4.3)
// แกน X = ยาวสนาม (แดง −, น้ำเงิน +)  แกน Z = กว้างสนาม  แกน Y = สูง
export const D = {
  hx: 2.3275, hz: 1.5275, ix: 2.3, iz: 1.5,         // 4655 × 3055 มม.
  wall: .40, frame: .965,
  slotZ: [1.13, .91, .69, .47],                      // ช่อง M A K E จากนอกเข้าใน (ช่อง 140 คั่น 80)
  slotFloor: .0525, tableX: .1075, tableY: .259, tableF: .252, hole: .0665, tableZ: [.32, 1.28],
  resX: .804, resZ: 1.335, guardZ: 1.426, resFront: 1.164, resY: .758, pinDX: [-.395, -.275, .275, .395], footZ: 1.3275, seatR: .036, seatD: .0075, grid: .0475,   // รูทะลุบนชั้น: ฐานหมุดลอดลงไป 7.5 มม. แล้วท้องหมุดค้างที่ขอบรู, ระยะลวดตะแกรงป้อม (ค่าประมาณ)
  exch: { x: .804, z: 1.28, w: .318, d: .214 },
  pinX: 2.095, pinY: .388, pinHalf: .4975,
  postX: 2.104, postZ: .66, postY: .405,
  rodX: 2.22, rodZ: .5, rodY: .961,
  fortX: 1.644, fort: .32, fortLow: .171, fortTop: .407, fortRim: .646,
  startX: 1.998, startZ: 1.192, start: .25,
  towerX: .12, towerZ: .32, towerTop: .605, towerLv: [.0525, .252], xY: .8005,   // คู่มือรูป 4.2-17: ยอดแท่น 605 ใต้คานบน 550 ป้าย X สูงจาก 654 ถึง 947 มม.
  ball: .035, cube: .06
};
export const RED = '#e01f26', BLUE = '#1277c9', YEL = '#f3dc12';
// การ์ดอุปกรณ์ 6 แบบ (ภาคผนวก 8) อ่านซ้าย→ขวาบนการ์ด: การ์ดวางให้น้ำเงินอยู่บน ซ้ายของการ์ด = z ลบ
export const CARDS = [
  [3, 'c', 'c', 12, 6, 'c', 'c', 9], ['c', 3, 12, 'c', 'c', 9, 6, 'c'], ['c', 6, 'c', 9, 'c', 3, 'c', 12],
  ['c', 'c', 'c', 'c', 9, 3, 6, 12], [9, 6, 3, 12, 'c', 'c', 'c', 'c'], [9, 'c', 6, 'c', 3, 'c', 12, 'c']
];
export const CARD_Z = [-1.13, -.91, -.69, -.47, .47, .69, .91, 1.13];

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c };
const poly = (g, pts, fill, stroke, lw) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); if (fill) { g.closePath(); g.fillStyle = fill; g.fill() } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke() } };
function xmark(g, x, y, s, col, e = .12) { for (const m of [1, -1]) poly(g, [[e, 0], [.62, -.6], [1, -.6], [1, -.38], [.62, 0], [1, .38], [1, .6], [.62, .6]].map(([a, b]) => [x + m * a * s, y + b * s]), Array.isArray(col) ? col[m > 0 ? 1 : 0] : col) }
function word(g, x, y, s, col) { g.fillStyle = Array.isArray(col) ? '#fff' : col; g.font = `800 ${s}px "Chakra Petch",sans-serif`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('MAKE', x + s * .75, y + s * .04); xmark(g, x + s * 1.35, y, s * .55, col) }

// โลโก้บนแผ่นดำที่พื้น: วัดความกว้างตัวอักษรจริงแล้วย่อให้พอดีแผ่น จัดกึ่งกลาง ไม่ล้นขอบ
function plate(g, L, H, col) {
  g.fillStyle = '#0b0b0f'; g.fillRect(-L / 2, -H / 2, L, H); const F = s => `700 ${s}px "Chakra Petch",sans-serif`; g.font = F(100); const w = g.measureText('MAKE').width / 100, k = .46, gap = .10, W = w + gap + 2 * k, s = Math.min(L * .84 / W, H * .74), x = -W * s / 2;
  g.font = F(s); g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const m = g.measureText('MAKE'), y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; g.fillText('MAKE', x, y); xmark(g, x + (w + gap + k) * s, 0, k * s, col, .05);
}

// ลายพื้นสนาม วาดด้วยพิกัดพิกเซลเดียวกับรูป 4.2-1 (จุดกลาง 815,533 / 4.069 มม. ต่อพิกเซล)
export function floorCanvas() {
  const K = 4096 / 1144;
  return cv(4096, Math.round(4096 * 3055 / 4655), (g, W, H) => {
    g.fillStyle = '#2a262c'; g.fillRect(0, 0, W, H);
    g.translate(W / 2, H / 2); g.scale(K, K); g.lineJoin = 'miter';
    for (const side of [-1, 1]) {
      const c = side < 0 ? { a: '#d81e25', d: '#3b0d10', b: '#5e4146', b2: '#43313a', gl: '104,66,74' } : { a: '#2f7fe0', d: '#1b2f5c', b: '#504e70', b2: '#393850', gl: '84,82,124' };
      g.save(); g.scale(side < 0 ? 1 : -1, 1); g.translate(-815, -533);
      for (const v of [1, -1]) {
        g.save(); g.translate(0, 533); g.scale(1, v); g.translate(0, -533);
        const rg = g.createRadialGradient(730, 470, 10, 700, 400, 260); rg.addColorStop(0, `rgba(${c.gl},.95)`); rg.addColorStop(1, `rgba(${c.gl},0)`);
        g.save(); g.beginPath(); g.moveTo(815, 533); g.lineTo(815, 163); g.lineTo(500, 163); g.lineTo(480, 533); g.clip(); g.fillStyle = rg; g.fillRect(440, 163, 380, 370); g.restore();
        poly(g, [[440, 247], [480, 247], [600, 342], [622, 342], [750, 445], [750, 492], [722, 492], [560, 352], [545, 352]], c.b);
        poly(g, [[560, 296], [598, 296], [750, 428], [750, 440], [712, 440]], c.b);
        poly(g, [[545, 372], [566, 372], [716, 500], [690, 500], [610, 430], [592, 430], [545, 392]], c.b2);
        poly(g, [[513, 272], [555, 272], [565, 283], [523, 283]], c.a); poly(g, [[565, 272], [578, 272], [587, 283], [574, 283]], c.a);
        g.fillStyle = c.d; g.fillRect(249, 164, 148, 146);
        poly(g, [[249, 310], [249, 322], [330, 322], [342, 310]], c.d); poly(g, [[397, 164], [409, 164], [409, 240], [397, 252]], c.d);
        g.fillStyle = '#201c22'; g.fillRect(262, 179, 124, 122);
        for (const m of [1, -1]) for (const n of [1, -1]) { g.save(); g.translate(324, 240); g.scale(m, n); poly(g, [[8, 8], [38, 30], [50, 30], [50, 46], [36, 46], [8, 20]], '#3a333c'); poly(g, [[14, 0], [56, 40]], 0, c.a, 1.4); poly(g, [[0, 30], [14, 44], [14, 58]], 0, c.a, 1.4); g.restore() }
        xmark(g, 324, 240, 13, c.a);
        g.strokeStyle = c.a; g.lineWidth = 5; g.strokeRect(264.5, 181.5, 119, 117);
        poly(g, [[397, 303], [456, 372], [522, 372], [692, 520], [790, 520]], 0, c.a, 3);
        poly(g, [[403, 177], [492, 177]], 0, c.a, 4); poly(g, [[262, 322], [262, 400]], 0, c.a, 3); poly(g, [[741, 169], [812, 169]], 0, c.a, 2);
        // จุดแลกโบนัส 318 × 214 มม.
        const ew = 78.2, ed = 52.7, ex = 617 - ew / 2, ey = 218.5 - ed / 2;
        g.fillStyle = c.a; g.beginPath(); g.roundRect(ex, ey, ew, ed, 5); g.fill(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = .8; g.strokeRect(ex + 4, ey + 4, ew - 8, ed - 8); xmark(g, 617, 218.5, 9, 'rgba(255,255,255,.55)');
        poly(g, [[540, 262], [560, 250], [674, 250], [694, 262]], 0, c.a, 2);
        g.strokeStyle = c.a; g.lineWidth = 1.5; g.beginPath(); g.arc(310, 410, 9, 0, 7); g.stroke(); poly(g, [[319, 410], [344, 410]], 0, c.a, 2);
        g.restore();
      }
      poly(g, [[575, 470], [603, 470], [628, 500], [628, 566], [603, 596], [575, 596], [588, 566], [588, 500]], c.b2);
      poly(g, [[752, 508], [790, 508], [812, 533], [790, 558], [752, 558], [776, 533]], c.a);
      g.restore();
    }
    // ผิวพรมลายริ้วและรอยใช้งานจาง ๆ เหมือนสนามจริง
    g.setTransform(1, 0, 0, 1, 0, 0); for (let y = 0; y < H; y += 3) { g.fillStyle = y % 6 ? 'rgba(0,0,0,.13)' : 'rgba(255,240,255,.035)'; g.fillRect(0, y, W, 1.5) }
    for (let i = 0; i < 9000; i++) { g.fillStyle = i % 3 ? 'rgba(235,225,240,.07)' : 'rgba(0,0,0,.14)'; g.fillRect(Math.random() * W, Math.random() * H, 4 + Math.random() * 26, 2) }
    for (const a of [-1, 1]) { g.save(); g.translate(W / 2 + a * 200.5 * K, H / 2); g.scale(K, K); g.rotate(a * Math.PI / 2); plate(g, 66, 21, '#d9d4d8'); g.restore() }   // วาดหลังรอยพรม ตัวอักษรจึงไม่แหว่ง
  });
}
// แผ่นกำแพงแบบสนามจริง: พื้นดำอมน้ำตาล โลโก้กลางแผ่น ปลายสองข้างเป็นบั้งและแถบเฉียงเรืองแสง
export const wallCanvas = col => cv(1024, 384, (g, W, H) => {
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#17131a'); q.addColorStop(1, '#2b2224'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const rgb = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)).join();
  for (const m of [1, -1]) {
    g.save(); g.translate(W / 2, H / 2); g.scale(m, 1); const e = g.createRadialGradient(540, 0, 10, 540, 0, 230); e.addColorStop(0, `rgba(${rgb},.75)`); e.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = e; g.fillRect(270, -192, 242, 384);
    for (const [x, w, a] of [[352, 9, .55], [384, 16, .95], [424, 30, .5]]) { g.fillStyle = `rgba(${rgb},${a})`; g.beginPath(); g.moveTo(x + 70, -96); g.lineTo(x + 70 + w, -96); g.lineTo(x + w, 0); g.lineTo(x + 70 + w, 96); g.lineTo(x + 70, 96); g.lineTo(x, 0); g.fill() }
    for (const v of [1, -1]) [[300, 14, 70], [334, 26, 96], [380, 10, 60], [406, 20, 84]].forEach(([x, w, l], i) => { g.fillStyle = `rgba(${rgb},${i % 2 ? .95 : .55})`; g.beginPath(); g.moveTo(x, v * 192); g.lineTo(x + w, v * 192); g.lineTo(x + w + l, v * (192 - l)); g.lineTo(x + l, v * (192 - l)); g.fill() });
    g.restore();
  }
  word(g, W / 2 - 34, H / 2, 84, col);
});
// แผ่นไม้อัดสีน้ำตาลอ่อนมีตราพิมพ์: slit = แผ่นกล่องชั้นวางหมุดที่มีร่องตั้งสองร่อง ตราเขียว
export const kraftCanvas = (slit, col) => cv(256, 256, g => {
  g.fillStyle = '#c4a472'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 500; i++) { g.fillStyle = i % 2 ? 'rgba(255,235,190,.10)' : 'rgba(110,75,30,.09)'; g.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 30, 1.5) }
  g.save(); g.translate(slit ? 205 : 128, 118); g.rotate(-.7); g.strokeStyle = g.fillStyle = col; g.globalAlpha = .75; g.lineWidth = 4; g.beginPath(); g.ellipse(-30, 34, 34, 20, 0, 0, 7); g.stroke(); g.font = '700 17px sans-serif'; g.textAlign = 'center'; g.fillText('MDF', -30, 40); g.font = '700 13px sans-serif'; for (let i = 0; i < 3; i++) g.fillText('QUALITY BOARD', 0, -34 + i * 17); g.restore();
  if (slit) { g.fillStyle = '#5b4524'; g.fillRect(127, 0, 2, 256); g.fillStyle = '#1b1510'; for (const x of [62, 190]) g.fillRect(x, 82, 5, 96) }
});
export const meshCanvas = () => cv(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#1a1b1f'; g.lineWidth = 6; g.strokeRect(0, 0, 64, 64) });
const PIX = { M: ['10001', '11011', '10101', '10001', '10001'], A: ['01110', '10001', '11111', '10001', '10001'], K: ['10010', '10100', '11000', '10100', '10010'], E: ['11110', '10000', '11100', '10000', '11110'] };
// ลูกบอล: ตรา X ดำสองด้านตรงข้าม (พิกัดแบบแผนที่โลก กว้าง 2 ต่อ สูง 1)
export const ballCanvas = () => cv(512, 256, g => { g.fillStyle = YEL; g.fillRect(0, 0, 512, 256); for (const x of [128, 384]) xmark(g, x, 128, 34, '#1b1a12') });
export const plusCanvas = () => cv(128, 128, g => { g.fillStyle = YEL; g.fillRect(0, 0, 128, 128); g.fillStyle = '#a89c12'; g.beginPath(); g.roundRect(50, 30, 28, 68, 5); g.roundRect(30, 50, 68, 28, 5); g.fill() });
export const letterCanvas = (ch, col) => cv(128, 128, g => { g.fillStyle = YEL; g.fillRect(0, 0, 128, 128); g.fillStyle = col; g.fillRect(8, 8, 112, 112); g.fillStyle = '#fff'; const w = ch === 'K' || ch === 'E' ? 4 : 5; PIX[ch].forEach((r, y) => [...r].forEach((b, x) => +b && g.fillRect(64 - w * 7 + x * 14, 29 + y * 14, 14.5, 14.5))) });
export const bonusTop = n => cv(128, 128, g => { g.fillStyle = YEL; g.fillRect(0, 0, 128, 128); g.fillStyle = '#0d0e12'; g.fillRect(7, 7, 114, 114); g.lineWidth = 4; g.strokeStyle = '#e01f26'; g.beginPath(); g.arc(64, 64, 42, 1.6, 4.7); g.stroke(); g.strokeStyle = '#1277c9'; g.beginPath(); g.arc(64, 64, 42, 4.8, 7.8); g.stroke(); g.fillStyle = '#fff'; g.font = '700 38px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('X' + n, 64, 67) });
export const bonusSide = n => cv(128, 128, g => { g.fillStyle = YEL; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f4f3ee'; g.fillRect(7, 7, 114, 114); g.fillStyle = '#101114'; g.fillRect(22, 14, 84, 84); g.fillStyle = '#f4f3ee'; let s = n * 7919; for (let y = 0; y < 5; y++)for (let x = 0; x < 5; x++) { s = (s * 1103515245 + 12345) & 0x7fffffff; if (s >> 16 & 1) g.fillRect(34 + x * 12, 26 + y * 12, 12.5, 12.5) } g.fillStyle = '#101114'; g.font = '600 12px sans-serif'; g.textAlign = 'center'; g.fillText({ 3: 'THREE', 6: 'SIX', 9: 'NINE', 12: 'TWELVE' }[n] || n, 64, 114) });
