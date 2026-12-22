// สนาม Storm Breaker — ทุกขนาดเป็นเมตร อ้างอิงคู่มือ V1.0 (หัวข้อ 4.2–4.3)
// แกน X = ยาวสนาม (แดง −, น้ำเงิน +)  แกน Z = กว้างสนาม  แกน Y = สูง
export const D = {
  hx: 2.3275, hz: 1.5275, ix: 2.3, iz: 1.5,         // 4655 × 3055 มม.
  wall: .40, frame: .965,
  slotZ: [1.13, .91, .69, .47],                      // ช่อง M A K E จากนอกเข้าใน (ช่อง 140 คั่น 80)
  slotFloor: .0525, tableX: .1075, tableY: .259, tableZ: [.32, 1.28],
  resX: .804, resZ: 1.335, resFront: 1.164, resY: .758, pinDX: [-.395, -.275, .275, .395],
  exch: { x: .804, z: 1.28, w: .318, d: .214 },
  pinX: 2.095, pinY: .388, pinHalf: .4975,
  postX: 2.104, postZ: .66, postY: .405,
  rodX: 2.22, rodZ: .5, rodY: .961,
  fortX: 1.644, fort: .32, fortLow: .171, fortTop: .407, fortRim: .646,
  startX: 1.998, startZ: 1.192, start: .25,
  towerX: .12, towerZ: .32, towerTop: .654, towerLv: [.065, .265],
  ball: .035, cube: .06
};
export const RED = '#e01f26', BLUE = '#1277c9', YEL = '#f7c600';
// การ์ดอุปกรณ์ 6 แบบ (ภาคผนวก 8) อ่านซ้าย→ขวาบนการ์ด: การ์ดวางให้น้ำเงินอยู่บน ซ้ายของการ์ด = z ลบ
export const CARDS = [
  [3, 'c', 'c', 12, 6, 'c', 'c', 9], ['c', 3, 12, 'c', 'c', 9, 6, 'c'], ['c', 6, 'c', 9, 'c', 3, 'c', 12],
  ['c', 'c', 'c', 'c', 9, 3, 6, 12], [9, 6, 3, 12, 'c', 'c', 'c', 'c'], [9, 'c', 6, 'c', 3, 'c', 12, 'c']
];
export const CARD_Z = [-1.13, -.91, -.69, -.47, .47, .69, .91, 1.13];

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c };
const poly = (g, pts, fill, stroke, lw) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); if (fill) { g.closePath(); g.fillStyle = fill; g.fill() } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke() } };
function xmark(g, x, y, s, col) { for (const m of [1, -1]) poly(g, [[.12, 0], [.62, -.6], [1, -.6], [1, -.38], [.62, 0], [1, .38], [1, .6], [.62, .6]].map(([a, b]) => [x + m * a * s, y + b * s]), Array.isArray(col) ? col[m > 0 ? 1 : 0] : col) }
function word(g, x, y, s, col) { g.fillStyle = Array.isArray(col) ? '#fff' : col; g.font = `800 ${s}px "Chakra Petch",sans-serif`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('MAKE', x + s * .75, y + s * .04); xmark(g, x + s * 1.35, y, s * .55, col) }

// ลายพื้นสนาม วาดด้วยพิกัดพิกเซลเดียวกับรูป 4.2-1 (จุดกลาง 815,533 / 4.069 มม. ต่อพิกเซล)
export function floorCanvas() {
  const K = 4096 / 1144;
  return cv(4096, Math.round(4096 * 3055 / 4655), (g, W, H) => {
    g.fillStyle = '#07070a'; g.fillRect(0, 0, W, H);
    g.translate(W / 2, H / 2); g.scale(K, K); g.lineJoin = 'miter';
    for (const side of [-1, 1]) {
      const c = side < 0 ? { a: '#d81e25', d: '#3b0d10', b: '#4a302d', b2: '#2b1c1b', gl: '70,42,38' } : { a: '#1579cc', d: '#0a2747', b: '#2e3650', b2: '#1c2233', gl: '40,50,82' };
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
        g.fillStyle = '#09080b'; g.fillRect(262, 179, 124, 122);
        for (const m of [1, -1]) for (const n of [1, -1]) { g.save(); g.translate(324, 240); g.scale(m, n); poly(g, [[8, 8], [38, 30], [50, 30], [50, 46], [36, 46], [8, 20]], '#2a2527'); poly(g, [[14, 0], [56, 40]], 0, c.a, 1.4); poly(g, [[0, 30], [14, 44], [14, 58]], 0, c.a, 1.4); g.restore() }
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
      g.fillStyle = '#0b0b0f'; g.fillRect(604, 500, 21, 66);
      g.save(); g.translate(614.5, 533); g.scale(side < 0 ? 1 : -1, 1); g.rotate(side < 0 ? -Math.PI / 2 : Math.PI / 2); word(g, -7, 0, 14, '#8d8488'); g.restore();
      poly(g, [[752, 508], [790, 508], [812, 533], [790, 558], [752, 558], [776, 533]], c.a);
      g.restore();
    }
  });
}
export const wallCanvas = col => cv(1024, 384, (g, W, H) => {
  g.fillStyle = '#121318'; g.fillRect(0, 0, W, H); g.strokeStyle = col; g.lineWidth = 6;
  for (const m of [1, -1]) { g.save(); g.translate(W / 2, H / 2); g.scale(m, 1); poly(g, [[250, -130], [380, -130], [470, -40], [470, 40], [380, 130], [250, 130]], 0, col, 7); poly(g, [[300, -95], [365, -95], [430, -30], [430, 30], [365, 95], [300, 95]], 0, col, 3); poly(g, [[60, 150], [220, 150]], 0, col, 5); poly(g, [[60, -150], [220, -150]], 0, col, 5); g.restore() }
  word(g, W / 2 - 40, H / 2, 84, col);
});
export const meshCanvas = () => cv(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#1a1b1f'; g.lineWidth = 6; g.strokeRect(0, 0, 64, 64) });
const PIX = { M: ['10001', '11011', '10101', '10001', '10001'], A: ['01110', '10001', '11111', '10001', '10001'], K: ['10010', '10100', '11000', '10100', '10010'], E: ['11110', '10000', '11100', '10000', '11110'] };
export const letterCanvas = (ch, col) => cv(128, 128, g => { g.fillStyle = YEL; g.fillRect(0, 0, 128, 128); g.fillStyle = col; g.fillRect(8, 8, 112, 112); g.fillStyle = '#fff'; const w = ch === 'K' || ch === 'E' ? 4 : 5; PIX[ch].forEach((r, y) => [...r].forEach((b, x) => +b && g.fillRect(64 - w * 7 + x * 14, 29 + y * 14, 14.5, 14.5))) });
export const bonusTop = n => cv(128, 128, g => { g.fillStyle = YEL; g.fillRect(0, 0, 128, 128); g.fillStyle = '#0d0e12'; g.fillRect(7, 7, 114, 114); g.lineWidth = 4; g.strokeStyle = '#e01f26'; g.beginPath(); g.arc(64, 64, 42, 1.6, 4.7); g.stroke(); g.strokeStyle = '#1277c9'; g.beginPath(); g.arc(64, 64, 42, 4.8, 7.8); g.stroke(); g.fillStyle = '#fff'; g.font = '700 38px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('X' + n, 64, 67) });
export const bonusSide = n => cv(128, 128, g => { g.fillStyle = YEL; g.fillRect(0, 0, 128, 128); g.fillStyle = '#0d0e12'; g.fillRect(7, 7, 114, 114); g.fillStyle = '#fff'; let s = n * 7919; for (let y = 0; y < 6; y++)for (let x = 0; x < 6; x++) { s = (s * 1103515245 + 12345) & 0x7fffffff; if (s >> 16 & 1) g.fillRect(28 + x * 12, 22 + y * 12, 12.5, 12.5) } g.font = '600 14px sans-serif'; g.textAlign = 'center'; g.fillText(n, 64, 113) });
